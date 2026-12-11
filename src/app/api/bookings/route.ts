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
  const bookingType = body.type === "package" || body.type === "tour" ? "tour" : "hotel";
  const slug = sanitizeText(body.slug, 140);
  const rawTitle = sanitizeText(body.title, 180);
  const travelDate = sanitizeText(body.checkIn, 30) || new Date().toISOString().slice(0, 10);
  const guests = Math.min(Math.max(Number(body.guests) || 1, 1), 30);
  const nights = Math.min(Math.max(Number(body.nights) || 1, 1), 30);

  if (!fullName || !email || !phone || !rawTitle) {
    return NextResponse.json(
      { error: "Full name, valid email, phone, and item selection are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date().toISOString();

  // Compute authoritative server-side price from DB (fallback to validated client unit price if room variant)
  let tourId: string | null = null;
  let hotelId: string | null = null;
  let itemTitle = rawTitle;
  let totalPrice = 0;

  if (bookingType === "tour") {
    const tourRow = (slug
      ? db.prepare(`SELECT id, title, price, discount_price, available_seats FROM tours WHERE slug = ?`).get(slug)
      : db.prepare(`SELECT id, title, price, discount_price, available_seats FROM tours WHERE title = ?`).get(rawTitle)) as
      | { id: string; title: string; price: number; discount_price: number | null; available_seats: number }
      | undefined;

    if (tourRow) {
      if (tourRow.available_seats < guests) {
        return NextResponse.json(
          { error: `Only ${tourRow.available_seats} seats remaining for ${tourRow.title}.` },
          { status: 409 }
        );
      }
      tourId = tourRow.id;
      itemTitle = tourRow.title;
      const unitPrice = tourRow.discount_price && tourRow.discount_price > 0 ? tourRow.discount_price : tourRow.price;
      totalPrice = unitPrice * guests;
      const newSeats = Math.max(0, tourRow.available_seats - guests);
      db.prepare(`UPDATE tours SET available_seats = ?, updated_at = ? WHERE id = ?`).run(newSeats, now, tourRow.id);

      if (newSeats <= 3) {
        createNotification({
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
    const hotelRow = (slug
      ? db.prepare(`SELECT id, name, price_per_night, room_types_json FROM hotels WHERE slug = ?`).get(slug)
      : db.prepare(`SELECT id, name, price_per_night, room_types_json FROM hotels WHERE name = ?`).get(rawTitle.split(" — ")[0])) as
      | { id: string; name: string; price_per_night: number; room_types_json: string }
      | undefined;

    if (hotelRow) {
      hotelId = hotelRow.id;
      let unitPrice = hotelRow.price_per_night;
      const roomPart = rawTitle.includes(" — ") ? rawTitle.split(" — ")[1] : null;
      if (roomPart) {
        try {
          const rooms = JSON.parse(hotelRow.room_types_json) as { name: string; price: number }[];
          const matchedRoom = rooms.find((r) => r.name === roomPart);
          if (matchedRoom && matchedRoom.price > 0) unitPrice = matchedRoom.price;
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

  // Upsert customer record
  let customer = db
    .prepare(`SELECT id FROM customers WHERE email = ?`)
    .get(email) as { id: string } | undefined;

  if (!customer) {
    const custId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO customers (id, full_name, email, phone, last_activity_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(custId, fullName, email, phone, now, now, now);
    customer = { id: custId };
  } else {
    db.prepare(
      `UPDATE customers SET full_name = ?, phone = ?, last_activity_at = ?, updated_at = ? WHERE id = ?`
    ).run(fullName, phone, now, now, customer.id);
  }

  const bookingId = crypto.randomUUID();
  const referenceCode = `EGB-${crypto.randomInt(100000, 999999)}`;

  db.prepare(
    `
    INSERT INTO bookings (
      id, reference_code, customer_id, booking_type, tour_id, hotel_id,
      item_title, travelers, nights, travel_date, total_price,
      booking_status, payment_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'Unpaid', ?, ?)
  `
  ).run(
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
    now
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

  // Create linked payment record (Unpaid / Pending until settled or webhook-verified)
  const transactionRef = `TXN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  db.prepare(
    `
    INSERT INTO payments (
      id, booking_id, transaction_ref, amount, currency, payment_method, gateway_provider, payment_status, refund_status, verification_status, created_at
    ) VALUES (?, ?, ?, ?, 'PKR', ?, ?, 'Pending', 'None', 'Unverified', ?)
  `
  ).run(
    crypto.randomUUID(),
    bookingId,
    transactionRef,
    totalPrice,
    chosenPayment.label,
    chosenPayment.provider,
    now
  );

  createNotification({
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
