import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, recordAuditLog, requireAdmin } from "@/lib/auth";
import { escapeCsvCell, sanitizeText } from "@/lib/security";
import {
  getGatewayCapabilities,
  getPaymentGatewayConfig,
} from "@/lib/payments";
import { sendPaymentReceiptEmail } from "@/lib/mailer";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "payments:read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const status = request.nextUrl.searchParams.get("status") || "All";
  const format = request.nextUrl.searchParams.get("format");

  const rows = db
    .prepare(
      `
      SELECT
        p.*,
        b.reference_code as booking_reference,
        b.item_title,
        b.booking_status,
        c.full_name as customer_name,
        c.email as customer_email
      FROM payments p
      JOIN bookings b ON b.id = p.booking_id
      JOIN customers c ON c.id = b.customer_id
      ORDER BY p.created_at DESC
    `
    )
    .all() as Record<string, unknown>[];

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

  const capabilities = getGatewayCapabilities();
  return NextResponse.json({
    payments: filtered,
    gatewayConfigured: Boolean(
      capabilities.customWebhookConfigured || capabilities.stripeKeyConfigured
    ),
    capabilities,
    config: getPaymentGatewayConfig(),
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
  if (!id) {
    return NextResponse.json({ error: "Payment id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare(
      `SELECT p.*, b.reference_code, b.item_title, c.full_name as customer_name, c.email as customer_email
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN customers c ON c.id = b.customer_id
       WHERE p.id = ?`
    )
    .get(id) as Record<string, string | number | null> | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
  }

  const allowedPay = new Set(["Pending", "Paid", "Failed", "Refunded"]);
  const allowedRefund = new Set(["None", "Requested", "Processed"]);
  const allowedVerify = new Set(["Unverified", "Submitted", "Verified", "Rejected"]);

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
    nextPayStatus === "Paid" ? (existing.paid_at as string | null) || now : existing.paid_at;

  db.prepare(
    `UPDATE payments SET payment_status = ?, refund_status = ?, payment_method = ?, verification_status = ?, paid_at = ? WHERE id = ?`
  ).run(nextPayStatus, nextRefundStatus, paymentMethod, finalVerifyStatus, paidAt, id);

  const mappedBookingPayStatus =
    nextPayStatus === "Pending" ? "Unpaid" : nextPayStatus;
  db.prepare(
    `UPDATE bookings SET payment_status = ?, booking_status = CASE WHEN ? = 'Paid' AND booking_status = 'Pending' THEN 'Confirmed' ELSE booking_status END, updated_at = ? WHERE id = ?`
  ).run(mappedBookingPayStatus, mappedBookingPayStatus, now, String(existing.booking_id));

  if (nextPayStatus === "Paid" && existing.payment_status !== "Paid") {
    createNotification({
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

  recordAuditLog({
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
