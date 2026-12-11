import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { isValidUuid, sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "customers:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const customerId = request.nextUrl.searchParams.get("id");

  if (customerId) {
    if (!isValidUuid(customerId)) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    const profile = await db.queryOne<Record<string, unknown>>(
      `SELECT id, full_name, email, phone, city, country, notes, last_activity_at, created_at
       FROM public.customers
       WHERE id = $1`,
      [customerId]
    );

    if (!profile) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const [bookings, inquiries] = await Promise.all([
      db.query(
        `SELECT id, reference_code, item_title, booking_type, travelers, total_price, booking_status, payment_status, travel_date, created_at
         FROM public.bookings
         WHERE customer_id = $1
         ORDER BY created_at DESC`,
        [customerId]
      ),
      db.query(
        `SELECT id, subject, message, reply_status, created_at
         FROM public.inquiries
         WHERE email = $1
         ORDER BY created_at DESC`,
        [String(profile.email)]
      ),
    ]);

    return NextResponse.json({ profile, bookings, inquiries });
  }

  const rows = await db.query<Record<string, unknown>>(
    `
      SELECT
        c.id, c.full_name, c.email, c.phone, c.city, c.country, c.notes, c.last_activity_at, c.created_at,
        COUNT(b.id)::int as total_bookings,
        COALESCE(SUM(CASE WHEN b.booking_status != 'Cancelled' THEN b.total_price ELSE 0 END), 0)::int as total_spending
      FROM public.customers c
      LEFT JOIN public.bookings b ON b.customer_id = c.id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `
  );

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
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Customer id required" }, { status: 400 });
  }

  const db = await getDb();
  await db.execute(
    `UPDATE public.customers SET notes = $1, city = COALESCE(NULLIF($2, ''), city), updated_at = $3 WHERE id = $4`,
    [notes, city, new Date().toISOString(), id]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_CUSTOMER_NOTES",
    resourceType: "customer",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
