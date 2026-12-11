import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "customers:read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const customerId = request.nextUrl.searchParams.get("id");

  if (customerId) {
    const profile = db
      .prepare(`SELECT id, full_name, email, phone, city, country, notes, last_activity_at, created_at FROM customers WHERE id = ?`)
      .get(customerId) as Record<string, unknown> | undefined;

    if (!profile) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const bookings = db
      .prepare(
        `SELECT id, reference_code, item_title, booking_type, travelers, total_price, booking_status, payment_status, travel_date, created_at FROM bookings WHERE customer_id = ? ORDER BY created_at DESC`
      )
      .all(customerId);

    const inquiries = db
      .prepare(
        `SELECT id, subject, message, reply_status, created_at FROM inquiries WHERE email = ? ORDER BY created_at DESC`
      )
      .all(String(profile.email));

    return NextResponse.json({ profile, bookings, inquiries });
  }

  const rows = db
    .prepare(
      `
      SELECT
        c.id, c.full_name, c.email, c.phone, c.city, c.country, c.notes, c.last_activity_at, c.created_at,
        COUNT(b.id) as total_bookings,
        COALESCE(SUM(CASE WHEN b.booking_status != 'Cancelled' THEN b.total_price ELSE 0 END), 0) as total_spending
      FROM customers c
      LEFT JOIN bookings b ON b.customer_id = c.id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `
    )
    .all() as Record<string, unknown>[];

  const filtered = q
    ? rows.filter((r) =>
        `${r.full_name} ${r.email} ${r.phone || ""} ${r.city || ""}`
          .toLowerCase()
          .includes(q)
      )
    : rows;

  return NextResponse.json({ customers: filtered });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "customers:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  const notes = sanitizeText(body.notes, 2000);
  const city = sanitizeText(body.city, 100);
  if (!id) {
    return NextResponse.json({ error: "Customer id required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare(
    `UPDATE customers SET notes = ?, city = COALESCE(NULLIF(?, ''), city), updated_at = ? WHERE id = ?`
  ).run(notes, city, new Date().toISOString(), id);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_CUSTOMER_NOTES",
    resourceType: "customer",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
