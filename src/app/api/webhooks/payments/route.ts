import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, recordAuditLog } from "@/lib/auth";
import { sanitizeText, verifyWebhookHmac } from "@/lib/security";
import { verifyStripeWebhookSignature } from "@/lib/payments";
import { sendPaymentReceiptEmail } from "@/lib/mailer";

export async function POST(request: NextRequest) {
  const stripeSig = request.headers.get("stripe-signature");
  const customSig = request.headers.get("x-webhook-signature");
  const rawBody = await request.text();

  const stripeSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const customSecret = process.env.PAYMENT_WEBHOOK_SECRET;

  // Path A: Stripe Signed Webhook Event
  if (stripeSig && !customSig) {
    if (!stripeSecret) {
      return NextResponse.json(
        { error: "STRIPE_WEBHOOK_SECRET is not configured on the server." },
        { status: 503 }
      );
    }
    if (!verifyStripeWebhookSignature(rawBody, stripeSig, stripeSecret)) {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature" },
        { status: 401 }
      );
    }

    let event: {
      type?: string;
      data?: {
        object?: {
          id?: string;
          client_reference_id?: string;
          payment_intent?: string;
          metadata?: Record<string, string>;
        };
      };
    };
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const obj = event.data?.object || {};
    const refCode = sanitizeText(
      obj.client_reference_id || obj.metadata?.reference_code,
      60
    );
    const db = getDb();
    const now = new Date().toISOString();

    if (event.type === "checkout.session.completed" && refCode) {
      const booking = db
        .prepare(
          `SELECT b.id, b.item_title, b.total_price, c.full_name as customer_name, c.email as customer_email, p.transaction_ref
           FROM bookings b
           JOIN customers c ON c.id = b.customer_id
           LEFT JOIN payments p ON p.booking_id = b.id
           WHERE b.reference_code = ?`
        )
        .get(refCode) as
        | { id: string; item_title: string; total_price: number; customer_name: string; customer_email: string; transaction_ref: string | null }
        | undefined;
      if (!booking) {
        return NextResponse.json({ error: "Booking not found" }, { status: 404 });
      }

      db.prepare(
        `UPDATE bookings SET payment_status = 'Paid', booking_status = CASE WHEN booking_status = 'Pending' THEN 'Confirmed' ELSE booking_status END, updated_at = ? WHERE id = ?`
      ).run(now, booking.id);

      db.prepare(
        `UPDATE payments SET payment_status = 'Paid', verification_status = 'Verified', gateway_provider = 'Stripe', gateway_session_id = COALESCE(NULLIF(?, ''), gateway_session_id), transaction_ref = COALESCE(NULLIF(?, ''), transaction_ref), webhook_verified = 1, paid_at = ? WHERE booking_id = ?`
      ).run(
        sanitizeText(obj.id, 120),
        sanitizeText(obj.payment_intent, 120),
        now,
        booking.id
      );

      createNotification({
        type: "payment_success",
        title: "Stripe Webhook Verified",
        message: `Booking ${refCode} (${booking.item_title}) paid via Stripe.`,
        link: "/admin?tab=payments",
      });
      if (booking.customer_email) {
        await sendPaymentReceiptEmail({
          to: booking.customer_email,
          customerName: booking.customer_name || "Traveler",
          referenceCode: refCode,
          transactionRef: sanitizeText(obj.payment_intent, 120) || booking.transaction_ref || refCode,
          itemTitle: booking.item_title,
          amount: booking.total_price,
          paymentMethod: "Online Card (Stripe)",
          paidAt: now,
          receiptUrl: `${request.nextUrl.origin}/checkout/${encodeURIComponent(refCode)}`,
        });
      }
      recordAuditLog({
        action: "STRIPE_WEBHOOK_PAID",
        resourceType: "payment",
        resourceId: booking.id,
        details: { refCode, sessionId: obj.id },
        request,
      });
    } else if (event.type === "charge.refunded") {
      const paymentIntent = sanitizeText(obj.payment_intent, 120);
      if (paymentIntent || refCode) {
        const payRow = (refCode
          ? db
              .prepare(
                `SELECT p.id, p.booking_id FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE b.reference_code = ?`
              )
              .get(refCode)
          : db
              .prepare(`SELECT id, booking_id FROM payments WHERE transaction_ref = ?`)
              .get(paymentIntent)) as
          | { id: string; booking_id: string }
          | undefined;
        if (payRow) {
          db.prepare(
            `UPDATE payments SET payment_status = 'Refunded', refund_status = 'Processed', webhook_verified = 1 WHERE id = ?`
          ).run(payRow.id);
          db.prepare(
            `UPDATE bookings SET payment_status = 'Refunded', updated_at = ? WHERE id = ?`
          ).run(now, payRow.booking_id);
        }
      }
    }

    return NextResponse.json({ received: true });
  }

  // Path B: Custom Gateway HMAC Webhook (`x-webhook-signature`)
  if (!customSecret) {
    return NextResponse.json(
      {
        error:
          "Payment gateway webhook is not configured. Set PAYMENT_WEBHOOK_SECRET or STRIPE_WEBHOOK_SECRET in your server environment variables.",
      },
      { status: 503 }
    );
  }

  if (!verifyWebhookHmac(rawBody, customSig, customSecret)) {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 401 }
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const bookingRef = sanitizeText(payload.bookingReference, 60);
  const transactionRef = sanitizeText(payload.transactionRef, 80);
  const status =
    payload.status === "paid"
      ? "Paid"
      : payload.status === "refunded"
        ? "Refunded"
        : "Failed";
  const provider = sanitizeText(payload.provider, 60) || "Gateway Webhook";

  if (!bookingRef) {
    return NextResponse.json(
      { error: "bookingReference required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const booking = db
    .prepare(
      `SELECT b.id, b.item_title, b.total_price, c.full_name as customer_name, c.email as customer_email, p.transaction_ref
       FROM bookings b
       JOIN customers c ON c.id = b.customer_id
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE b.reference_code = ?`
    )
    .get(bookingRef) as
    | { id: string; item_title: string; total_price: number; customer_name: string; customer_email: string; transaction_ref: string | null }
    | undefined;

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE bookings SET payment_status = ?, booking_status = CASE WHEN ? = 'Paid' AND booking_status = 'Pending' THEN 'Confirmed' ELSE booking_status END, updated_at = ? WHERE id = ?`
  ).run(status, status, now, booking.id);

  db.prepare(
    `
    UPDATE payments
    SET payment_status = ?,
        verification_status = CASE WHEN ? = 'Paid' THEN 'Verified' ELSE verification_status END,
        transaction_ref = COALESCE(NULLIF(?, ''), transaction_ref),
        gateway_provider = ?,
        webhook_verified = 1,
        paid_at = CASE WHEN ? = 'Paid' THEN ? ELSE paid_at END
    WHERE booking_id = ?
  `
  ).run(status, status, transactionRef, provider, status, now, booking.id);

  if (status === "Paid") {
    createNotification({
      type: "payment_success",
      title: "Webhook Payment Verified",
      message: `Booking ${bookingRef} (${booking.item_title}) marked Paid via ${provider}.`,
      link: "/admin?tab=payments",
    });
    if (booking.customer_email) {
      await sendPaymentReceiptEmail({
        to: booking.customer_email,
        customerName: booking.customer_name || "Traveler",
        referenceCode: bookingRef,
        transactionRef: transactionRef || booking.transaction_ref || bookingRef,
        itemTitle: booking.item_title,
        amount: booking.total_price,
        paymentMethod: provider,
        paidAt: now,
        receiptUrl: `${request.nextUrl.origin}/checkout/${encodeURIComponent(bookingRef)}`,
      });
    }
  }

  recordAuditLog({
    action: "WEBHOOK_PAYMENT_UPDATE",
    resourceType: "payment",
    resourceId: booking.id,
    details: { bookingRef, status, provider },
    request,
  });

  return NextResponse.json({ ok: true, status });
}
