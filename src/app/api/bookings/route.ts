import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, getClientIp } from "@/lib/auth";
import { checkRateLimit, sanitizeText, validateEmail } from "@/lib/security";
import { sendBookingConfirmationEmail } from "@/lib/mailer";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`booking:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many booking requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const fullName = sanitizeText(body.fullName, 120);
  const email = validateEmail(body.email);
  const phone = sanitizeText(body.phone, 40);
  const bookingType =
    body.type === "package" || body.type === "tour" ? "tour" : "hotel";
  const slug = sanitizeText(body.slug, 140);
  const rawTitle = sanitizeText(body.title, 180);
  const travelDate =
    sanitizeText(body.checkIn, 30) || new Date().toISOString().slice(0, 10);
  const guests = Math.min(Math.max(Number(body.guests) || 1, 1), 30);
  const nights = Math.min(Math.max(Number(body.nights) || 1, 1), 30);

  if (!fullName || !email || !phone || !rawTitle) {
    return NextResponse.json(
      { error: "Full name, valid email, phone, and item selection are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const now = new Date().toISOString();

  let tourId: string | null = null;
  let hotelId: string | null = null;
  let itemTitle = rawTitle;
  let totalPrice = 0;

  if (bookingType === "tour") {
    const tourRow = slug
      ? await db.queryOne<{
          id: string;
          title: string;
          price: number;
          discount_price: number | null;
          available_seats: number;
        }>(
          `SELECT id, title, price, discount_price, available_seats FROM public.tours WHERE slug = $1`,
          [slug]
        )
      : await db.queryOne<{
          id: string;
          title: string;
          price: number;
          discount_price: number | null;
          available_seats: number;
        }>(
          `SELECT id, title, price, discount_price, available_seats FROM public.tours WHERE title = $1`,
          [rawTitle]
        );

    if (tourRow) {
      if (tourRow.available_seats < guests) {
        return NextResponse.json(
          {
            error: `Only ${tourRow.available_seats} seats remaining for ${tourRow.title}.`,
          },
          { status: 409 }
        );
      }
      tourId = tourRow.id;
      itemTitle = tourRow.title;
      const unitPrice =
        tourRow.discount_price && tourRow.discount_price > 0
          ? tourRow.discount_price
          : tourRow.price;
      totalPrice = unitPrice * guests;
      const newSeats = Math.max(0, tourRow.available_seats - guests);
      await db.execute(
        `UPDATE public.tours SET available_seats = $1, updated_at = $2 WHERE id = $3`,
        [newSeats, now, tourRow.id]
      );

      if (newSeats <= 3) {
        await createNotification({
          type: "low_availability",
          title: "Low Tour Availability",
          message: `${tourRow.title} has only ${newSeats} seats left.`,
          link: "/admin?tab=tours",
        });
      }
    } else {
      const clientUnit = Math.max(0, Number(body.unitPrice) || 0);
      totalPrice = clientUnit * guests;
    }
  } else {
    const hotelRow = slug
      ? await db.queryOne<{
          id: string;
          name: string;
          price_per_night: number;
          room_types_json: unknown;
        }>(
          `SELECT id, name, price_per_night, room_types_json FROM public.hotels WHERE slug = $1`,
          [slug]
        )
      : await db.queryOne<{
          id: string;
          name: string;
          price_per_night: number;
          room_types_json: unknown;
        }>(
          `SELECT id, name, price_per_night, room_types_json FROM public.hotels WHERE name = $1`,
          [rawTitle.split(" — ")[0]]
        );

    if (hotelRow) {
      hotelId = hotelRow.id;
      let unitPrice = hotelRow.price_per_night;
      const roomPart = rawTitle.includes(" — ") ? rawTitle.split(" — ")[1] : null;
      if (roomPart) {
        try {
          const rooms = Array.isArray(hotelRow.room_types_json)
            ? (hotelRow.room_types_json as { name: string; price: number }[])
            : (JSON.parse(String(hotelRow.room_types_json || "[]")) as {
                name: string;
                price: number;
              }[]);
          const matchedRoom = rooms.find((r) => r.name === roomPart);
          if (matchedRoom && matchedRoom.price > 0)
            unitPrice = matchedRoom.price;
        } catch {
          // keep default hotel price
        }
      }
      totalPrice = unitPrice * nights;
    } else {
      const clientUnit = Math.max(0, Number(body.unitPrice) || 0);
      totalPrice = clientUnit * nights;
    }
  }

  let customer = await db.queryOne<{ id: string }>(
    `SELECT id FROM public.customers WHERE email = $1`,
    [email]
  );

  if (!customer) {
    const custId = crypto.randomUUID();
    await db.execute(
      `INSERT INTO public.customers (id, full_name, email, phone, last_activity_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [custId, fullName, email, phone, now, now, now]
    );
    customer = { id: custId };
  } else {
    await db.execute(
      `UPDATE public.customers SET full_name = $1, phone = $2, last_activity_at = $3, updated_at = $4 WHERE id = $5`,
      [fullName, phone, now, now, customer.id]
    );
  }

  const bookingId = crypto.randomUUID();
  const referenceCode = `EGB-${crypto.randomInt(100000, 999999)}`;

  await db.execute(
    `
    INSERT INTO public.bookings (
      id, reference_code, customer_id, booking_type, tour_id, hotel_id,
      item_title, travelers, nights, travel_date, total_price,
      booking_status, payment_status, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'Pending', 'Unpaid', $12, $13)
  `,
    [
      bookingId,
      referenceCode,
      customer.id,
      bookingType,
      tourId,
      hotelId,
      itemTitle,
      guests,
      nights,
      travelDate,
      totalPrice,
      now,
      now,
    ]
  );

  const gatewaySelected = sanitizeText(body.paymentMethod, 40);
  const methodLabels: Record<string, { label: string; provider: string }> = {
    stripe: { label: "Online Card (Stripe)", provider: "Stripe" },
    bank_transfer: { label: "Bank Transfer (IBFT)", provider: "Bank Transfer" },
    jazzcash: { label: "JazzCash Mobile Wallet", provider: "JazzCash" },
    easypaisa: { label: "Easypaisa Mobile Wallet", provider: "Easypaisa" },
    pay_on_arrival: { label: "Pay on Arrival", provider: "Manual POS" },
  };
  const chosenPayment = methodLabels[gatewaySelected] || {
    label: "Pay on Arrival / Bank Transfer",
    provider: "Manual",
  };

  const transactionRef = `TXN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  await db.execute(
    `
    INSERT INTO public.payments (
      id, booking_id, transaction_ref, amount, currency, payment_method, gateway_provider, payment_status, refund_status, verification_status, created_at
    ) VALUES ($1, $2, $3, $4, 'PKR', $5, $6, 'Pending', 'None', 'Unverified', $7)
  `,
    [
      crypto.randomUUID(),
      bookingId,
      transactionRef,
      totalPrice,
      chosenPayment.label,
      chosenPayment.provider,
      now,
    ]
  );

  await createNotification({
    type: "new_booking",
    title: "New Booking Received",
    message: `${fullName} booked ${itemTitle} (${guests} guest${guests > 1 ? "s" : ""}) — PKR ${totalPrice.toLocaleString("en-US")}.`,
    link: "/admin?tab=bookings",
  });

  const checkoutPath = `/checkout/${referenceCode}`;
  const mailRes = await sendBookingConfirmationEmail({
    to: email,
    customerName: fullName,
    referenceCode,
    itemTitle,
    travelDate,
    guests,
    nights,
    bookingType,
    totalPrice,
    paymentMethod: chosenPayment.label,
    checkoutUrl: `${request.nextUrl.origin}${checkoutPath}`,
  });

  return NextResponse.json(
    {
      ok: true,
      referenceCode,
      transactionRef,
      totalPrice,
      status: "Pending",
      checkoutUrl: checkoutPath,
      emailSent: mailRes.sent,
      emailStatus: mailRes.status,
    },
    { status: 201 }
  );
}
