import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, recordAuditLog, requireAdmin } from "@/lib/auth";
import { escapeCsvCell, sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "bookings:read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const status = request.nextUrl.searchParams.get("status") || "All";
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const format = request.nextUrl.searchParams.get("format");

  const rows = db
    .prepare(
      `
      SELECT
        b.*,
        c.full_name as customer_name,
        c.email as customer_email,
        c.phone as customer_phone
      FROM bookings b
      JOIN customers c ON c.id = b.customer_id
      ORDER BY b.created_at DESC
    `
    )
    .all() as Record<string, unknown>[];

  const filtered = rows.filter((r) => {
    if (status !== "All" && r.booking_status !== status) return false;
    if (q) {
      const hay = `${r.reference_code} ${r.customer_name} ${r.customer_email} ${r.item_title}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (format === "csv") {
    const header = [
      "Reference",
      "Customer",
      "Email",
      "Phone",
      "Type",
      "Package / Hotel",
      "Travelers",
      "Nights",
      "Travel Date",
      "Total (PKR)",
      "Booking Status",
      "Payment Status",
      "Created At",
    ];
    const lines = [
      header.map(escapeCsvCell).join(","),
      ...filtered.map((r) =>
        [
          r.reference_code,
          r.customer_name,
          r.customer_email,
          r.customer_phone,
          r.booking_type,
          r.item_title,
          r.travelers,
          r.nights,
          r.travel_date,
          r.total_price,
          r.booking_status,
          r.payment_status,
          r.created_at,
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];
    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="exploregb-bookings.csv"`,
      },
    });
  }

  return NextResponse.json({ bookings: filtered });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "bookings:status");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!id) {
    return NextResponse.json({ error: "Booking id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare(
      `SELECT b.*, c.full_name as customer_name, c.email as customer_email FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const allowedStatuses = new Set(["Pending", "Confirmed", "Cancelled", "Completed"]);
  const nextStatus =
    typeof body.bookingStatus === "string" && allowedStatuses.has(body.bookingStatus)
      ? body.bookingStatus
      : String(existing.booking_status);

  const allowedPayStatuses = new Set(["Unpaid", "Paid", "Refunded", "Failed"]);
  const nextPayStatus =
    typeof body.paymentStatus === "string" && allowedPayStatuses.has(body.paymentStatus)
      ? body.paymentStatus
      : String(existing.payment_status);

  const adminNotes =
    body.adminNotes !== undefined
      ? sanitizeText(body.adminNotes, 1500)
      : (existing.admin_notes as string | null);

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE bookings SET booking_status = ?, payment_status = ?, admin_notes = ?, updated_at = ? WHERE id = ?`
  ).run(nextStatus, nextPayStatus, adminNotes, now, id);

  if (nextStatus === "Cancelled" && existing.booking_status !== "Cancelled") {
    createNotification({
      type: "booking_cancelled",
      title: "Booking Cancelled",
      message: `Booking ${existing.reference_code} (${existing.item_title}) was cancelled.`,
      link: "/admin?tab=bookings",
    });
  } else if (nextStatus === "Confirmed" && existing.booking_status !== "Confirmed") {
    createNotification({
      type: "booking_confirmed",
      title: "Booking Confirmation Logged",
      message: `Booking ${existing.reference_code} for ${existing.customer_name} (${existing.customer_email}) confirmed.`,
      link: "/admin?tab=bookings",
    });
  }

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_BOOKING",
    resourceType: "booking",
    resourceId: id,
    details: {
      referenceCode: existing.reference_code,
      bookingStatus: nextStatus,
      paymentStatus: nextPayStatus,
    },
    request,
  });

  return NextResponse.json({
    ok: true,
    notificationNote:
      nextStatus === "Confirmed"
        ? process.env.SMTP_HOST
          ? "Confirmation queued via SMTP."
          : "Status marked Confirmed and logged (configure SMTP_HOST to send live customer emails)."
        : undefined,
  });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "bookings:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!id) {
    return NextResponse.json({ error: "Booking id required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare(`DELETE FROM bookings WHERE id = ?`).run(id);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_BOOKING",
    resourceType: "booking",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
