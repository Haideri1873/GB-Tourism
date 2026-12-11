import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, recordAuditLog, requireAdmin } from "@/lib/auth";
import { escapeCsvCell, isValidUuid, sanitizeText } from "@/lib/security";
import {
  getGatewayCapabilities,
  getPaymentGatewayConfig,
} from "@/lib/payments";
import { sendPaymentReceiptEmail } from "@/lib/mailer";
import { resolveReceiptProofUrl } from "@/lib/mediaStorage";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "payments:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const status = request.nextUrl.searchParams.get("status") || "All";
  const format = request.nextUrl.searchParams.get("format");

  const rows = await db.query<Record<string, unknown>>(
    `
      SELECT
        p.id, p.booking_id, p.transaction_ref, p.amount, p.currency,
        p.payment_method, p.payment_status, p.refund_status, p.gateway_provider,
        p.gateway_session_id, p.sender_account, p.customer_reference,
        p.proof_url, p.verification_status, p.webhook_verified::int AS webhook_verified,
        p.paid_at, p.created_at,
        b.reference_code AS booking_reference,
        b.item_title,
        b.booking_status,
        c.full_name AS customer_name,
        c.email AS customer_email
      FROM public.payments p
      JOIN public.bookings b ON b.id = p.booking_id
      JOIN public.customers c ON c.id = b.customer_id
      ORDER BY p.created_at DESC
    `
  );

  const filtered =
    status === "All" ? rows : rows.filter((r) => r.payment_status === status);

  if (format === "csv") {
    const header = [
      "Transaction Ref",
      "Booking Ref",
      "Customer",
      "Item",
      "Amount (PKR)",
      "Method",
      "Payment Status",
      "Refund Status",
      "Webhook Verified",
      "Paid At",
    ];
    const lines = [
      header.map(escapeCsvCell).join(","),
      ...filtered.map((r) =>
        [
          r.transaction_ref,
          r.booking_reference,
          r.customer_name,
          r.item_title,
          r.amount,
          r.payment_method,
          r.payment_status,
          r.refund_status,
          r.webhook_verified ? "Yes" : "No",
          r.paid_at || "",
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];
    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="exploregb-payments.csv"`,
      },
    });
  }

  const resolvedPayments = await Promise.all(
    filtered.map(async (r) => ({
      ...r,
      proof_url: await resolveReceiptProofUrl(
        typeof r.proof_url === "string" ? r.proof_url : null
      ),
    }))
  );

  const capabilities = getGatewayCapabilities();
  return NextResponse.json({
    payments: resolvedPayments,
    gatewayConfigured: Boolean(
      capabilities.customWebhookConfigured || capabilities.stripeKeyConfigured
    ),
    capabilities,
    config: await getPaymentGatewayConfig(),
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "payments:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Payment id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT p.*, b.reference_code, b.item_title, c.full_name AS customer_name, c.email AS customer_email
     FROM public.payments p
     JOIN public.bookings b ON b.id = p.booking_id
     JOIN public.customers c ON c.id = b.customer_id
     WHERE p.id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json(
      { error: "Payment record not found" },
      { status: 404 }
    );
  }

  const allowedPay = new Set(["Pending", "Paid", "Failed", "Refunded"]);
  const allowedRefund = new Set(["None", "Requested", "Processed"]);
  const allowedVerify = new Set([
    "Unverified",
    "Submitted",
    "Verified",
    "Rejected",
  ]);

  const nextVerifyStatus =
    typeof body.verificationStatus === "string" &&
    allowedVerify.has(body.verificationStatus)
      ? body.verificationStatus
      : String(existing.verification_status || "Unverified");

  const nextPayStatus =
    typeof body.paymentStatus === "string" && allowedPay.has(body.paymentStatus)
      ? body.paymentStatus
      : nextVerifyStatus === "Verified"
        ? "Paid"
        : String(existing.payment_status);

  const nextRefundStatus =
    typeof body.refundStatus === "string" && allowedRefund.has(body.refundStatus)
      ? body.refundStatus
      : String(existing.refund_status);

  const paymentMethod =
    body.paymentMethod !== undefined
      ? sanitizeText(body.paymentMethod, 80)
      : String(existing.payment_method);

  const finalVerifyStatus =
    nextPayStatus === "Paid" ? "Verified" : nextVerifyStatus;

  const now = new Date().toISOString();
  const paidAt =
    nextPayStatus === "Paid"
      ? (existing.paid_at as string | null) || now
      : existing.paid_at;

  await db.execute(
    `UPDATE public.payments
     SET payment_status = $1, refund_status = $2, payment_method = $3, verification_status = $4, paid_at = $5
     WHERE id = $6`,
    [nextPayStatus, nextRefundStatus, paymentMethod, finalVerifyStatus, paidAt, id]
  );

  const mappedBookingPayStatus =
    nextPayStatus === "Pending" ? "Unpaid" : nextPayStatus;
  await db.execute(
    `UPDATE public.bookings
     SET payment_status = $1,
         booking_status = CASE WHEN $2 = 'Paid' AND booking_status = 'Pending' THEN 'Confirmed' ELSE booking_status END,
         updated_at = $3
     WHERE id = $4`,
    [mappedBookingPayStatus, mappedBookingPayStatus, now, String(existing.booking_id)]
  );

  if (nextPayStatus === "Paid" && existing.payment_status !== "Paid") {
    await createNotification({
      type: "payment_success",
      title: "Payment Recorded",
      message: `${existing.reference_code} (${existing.item_title}) marked Paid — PKR ${Number(existing.amount).toLocaleString("en-US")}.`,
      link: "/admin?tab=payments",
    });
    if (existing.customer_email) {
      await sendPaymentReceiptEmail({
        to: String(existing.customer_email),
        customerName: String(existing.customer_name || "Traveler"),
        referenceCode: String(existing.reference_code),
        transactionRef: String(existing.transaction_ref),
        itemTitle: String(existing.item_title),
        amount: Number(existing.amount),
        paymentMethod,
        paidAt: String(paidAt || now),
        receiptUrl: `${request.nextUrl.origin}/checkout/${encodeURIComponent(String(existing.reference_code))}`,
      });
    }
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_PAYMENT",
    resourceType: "payment",
    resourceId: id,
    details: { nextPayStatus, nextRefundStatus, paymentMethod },
    request,
  });

  return NextResponse.json({ ok: true });
}
