import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, getClientIp, recordAuditLog } from "@/lib/auth";
import { checkRateLimit, sanitizeText } from "@/lib/security";
import {
  createStripeCheckoutSession,
  getGatewayCapabilities,
  getPaymentGatewayConfig,
  retrieveStripeCheckoutSession,
} from "@/lib/payments";
import { sendPaymentReceiptEmail } from "@/lib/mailer";
import { resolveReceiptProofUrl } from "@/lib/mediaStorage";

function maskEmail(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) return "***";
  const local = parts[0];
  const maskedLocal =
    local.length <= 2 ? `${local[0] || "*"}*` : `${local.slice(0, 2)}***`;
  return `${maskedLocal}@${parts[1]}`;
}

export async function GET(request: NextRequest) {
  const ref = sanitizeText(request.nextUrl.searchParams.get("ref"), 40);
  const stripeSessionId = sanitizeText(
    request.nextUrl.searchParams.get("session_id"),
    160
  );

  if (!ref) {
    return NextResponse.json(
      { error: "Booking reference code is required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const row = await db.queryOne<Record<string, unknown>>(
    `
      SELECT
        b.id AS booking_id, b.reference_code, b.booking_type, b.item_title,
        b.travelers, b.nights, b.travel_date, b.total_price, b.booking_status,
        b.payment_status AS booking_payment_status, b.created_at AS booking_created_at,
        c.full_name AS customer_name, c.email AS customer_email,
        p.id AS payment_id, p.transaction_ref, p.amount, p.currency,
        p.payment_method, p.payment_status, p.refund_status, p.gateway_provider,
        p.gateway_session_id, p.sender_account, p.customer_reference,
        p.proof_url, p.verification_status, p.webhook_verified, p.paid_at
      FROM public.bookings b
      JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.payments p ON p.booking_id = b.id
      WHERE b.reference_code = $1
      LIMIT 1
    `,
    [ref]
  );

  if (!row) {
    return NextResponse.json(
      { error: "Booking reference not found." },
      { status: 404 }
    );
  }

  if (
    stripeSessionId &&
    row.payment_status !== "Paid" &&
    row.gateway_session_id === stripeSessionId
  ) {
    const verified = await retrieveStripeCheckoutSession(stripeSessionId);
    if (
      verified.ok &&
      verified.paymentStatus === "paid" &&
      verified.clientReferenceId === ref
    ) {
      const now = new Date().toISOString();
      await db.execute(
        `
        UPDATE public.payments
        SET payment_status = 'Paid',
            verification_status = 'Verified',
            gateway_provider = 'Stripe',
            webhook_verified = TRUE,
            paid_at = $1,
            transaction_ref = COALESCE(NULLIF($2, ''), transaction_ref)
        WHERE booking_id = $3
      `,
        [now, verified.paymentIntent || "", String(row.booking_id)]
      );

      await db.execute(
        `
        UPDATE public.bookings
        SET payment_status = 'Paid',
            booking_status = CASE WHEN booking_status = 'Pending' THEN 'Confirmed' ELSE booking_status END,
            updated_at = $1
        WHERE id = $2
      `,
        [now, String(row.booking_id)]
      );

      row.payment_status = "Paid";
      row.booking_payment_status = "Paid";
      row.verification_status = "Verified";
      row.paid_at = now;
      if (row.booking_status === "Pending") row.booking_status = "Confirmed";

      await createNotification({
        type: "payment_success",
        title: "Stripe Payment Completed",
        message: `Booking ${ref} (${row.item_title}) paid online via Stripe.`,
        link: "/admin?tab=payments",
      });
      if (row.customer_email) {
        await sendPaymentReceiptEmail({
          to: String(row.customer_email),
          customerName: String(row.customer_name || "Traveler"),
          referenceCode: ref,
          transactionRef: String(
            verified.paymentIntent || row.transaction_ref || ""
          ),
          itemTitle: String(row.item_title),
          amount: Number(row.total_price),
          paymentMethod: "Online Card (Stripe)",
          paidAt: now,
          receiptUrl: `${request.nextUrl.origin}/checkout/${encodeURIComponent(ref)}`,
        });
      }
      await recordAuditLog({
        action: "STRIPE_SESSION_VERIFIED",
        resourceType: "payment",
        resourceId: String(row.payment_id || row.booking_id),
        details: { ref, stripeSessionId },
        request,
      });
    }
  }

  const config = await getPaymentGatewayConfig();
  const capabilities = getGatewayCapabilities();
  const resolvedProofUrl = await resolveReceiptProofUrl(
    typeof row.proof_url === "string" ? row.proof_url : null
  );

  return NextResponse.json({
    checkout: {
      referenceCode: row.reference_code,
      bookingType: row.booking_type,
      itemTitle: row.item_title,
      travelers: row.travelers,
      nights: row.nights,
      travelDate: row.travel_date,
      totalPrice: row.total_price,
      currency: row.currency || config.currency,
      bookingStatus: row.booking_status,
      customerFirstName: String(row.customer_name || "Traveler").split(" ")[0],
      maskedEmail: maskEmail(String(row.customer_email || "")),
      transactionRef: row.transaction_ref,
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status || "Pending",
      refundStatus: row.refund_status || "None",
      verificationStatus: row.verification_status || "Unverified",
      customerReference: row.customer_reference || "",
      senderAccount: row.sender_account || "",
      proofUrl: resolvedProofUrl,
      paidAt: row.paid_at,
    },
    gatewayConfig: {
      ...config,
      stripeAvailable: config.stripeEnabled && capabilities.stripeKeyConfigured,
    },
  });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`checkout-init:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const referenceCode = sanitizeText(body.referenceCode, 40);
  const gateway = sanitizeText(body.gateway, 40);
  const allowedGateways = new Set([
    "stripe",
    "bank_transfer",
    "jazzcash",
    "easypaisa",
    "pay_on_arrival",
  ]);

  if (!referenceCode || !allowedGateways.has(gateway)) {
    return NextResponse.json(
      { error: "Valid booking reference and payment gateway selection required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const row = await db.queryOne<{
    booking_id: string;
    reference_code: string;
    item_title: string;
    total_price: number;
    booking_status: string;
    customer_email: string;
    payment_id: string | null;
    payment_status: string | null;
  }>(
    `
      SELECT b.id AS booking_id, b.reference_code, b.item_title, b.total_price,
             b.booking_status, c.email AS customer_email, p.id AS payment_id,
             p.payment_status
      FROM public.bookings b
      JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.payments p ON p.booking_id = b.id
      WHERE b.reference_code = $1
      LIMIT 1
    `,
    [referenceCode]
  );

  if (!row) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }
  if (row.booking_status === "Cancelled") {
    return NextResponse.json(
      { error: "Cancelled bookings cannot be paid." },
      { status: 400 }
    );
  }
  if (row.payment_status === "Paid") {
    return NextResponse.json(
      { error: "This booking is already paid." },
      { status: 409 }
    );
  }

  const config = await getPaymentGatewayConfig();

  if (gateway === "stripe") {
    if (!config.stripeEnabled) {
      return NextResponse.json(
        { error: "Online card checkout is currently disabled by administrator." },
        { status: 400 }
      );
    }
    const baseUrl = request.nextUrl.origin;
    const session = await createStripeCheckoutSession({
      amountPkr: row.total_price,
      itemTitle: row.item_title,
      referenceCode: row.reference_code,
      bookingId: row.booking_id,
      customerEmail: row.customer_email,
      successUrl: `${baseUrl}/checkout/${encodeURIComponent(row.reference_code)}?stripe=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${baseUrl}/checkout/${encodeURIComponent(row.reference_code)}?cancelled=1`,
    });
    if ("error" in session) {
      return NextResponse.json({ error: session.error }, { status: 503 });
    }

    await db.execute(
      `UPDATE public.payments SET payment_method = 'Online Card (Stripe)', gateway_provider = 'Stripe', gateway_session_id = $1 WHERE booking_id = $2`,
      [session.id, row.booking_id]
    );

    return NextResponse.json({
      ok: true,
      mode: "redirect",
      redirectUrl: session.url,
      sessionId: session.id,
    });
  }

  const methodLabels: Record<string, { label: string; provider: string }> = {
    bank_transfer: { label: "Bank Transfer (IBFT)", provider: "Bank Transfer" },
    jazzcash: { label: "JazzCash Mobile Wallet", provider: "JazzCash" },
    easypaisa: { label: "Easypaisa Mobile Wallet", provider: "Easypaisa" },
    pay_on_arrival: { label: "Pay on Arrival", provider: "Manual POS" },
  };
  const chosen = methodLabels[gateway];

  await db.execute(
    `UPDATE public.payments SET payment_method = $1, gateway_provider = $2 WHERE booking_id = $3`,
    [chosen.label, chosen.provider, row.booking_id]
  );

  return NextResponse.json({
    ok: true,
    mode: gateway,
    paymentMethod: chosen.label,
  });
}
