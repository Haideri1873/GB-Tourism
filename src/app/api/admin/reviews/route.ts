import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { isValidUuid, sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "reviews:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const reviews = await db.query(
    `SELECT id, customer_name, location, trip_title, tour_id, rating, quote, avatar, status,
            featured_testimonial::int AS featured_testimonial, created_at
     FROM public.reviews
     ORDER BY created_at DESC`
  );

  return NextResponse.json({ reviews });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "reviews:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const customerName = sanitizeText(body.customerName, 100);
  const location = sanitizeText(body.location, 100) || "Pakistan";
  const tripTitle =
    sanitizeText(body.tripTitle, 140) || "Gilgit-Baltistan Tour";
  const quote = sanitizeText(body.quote, 1000);
  const rating = Math.min(Math.max(Math.round(Number(body.rating) || 5), 1), 5);
  const status =
    body.status === "Approved" || body.status === "Pending"
      ? body.status
      : "Approved";

  if (!customerName || !quote) {
    return NextResponse.json(
      { error: "Customer name and review quote are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO public.reviews (id, customer_name, location, trip_title, rating, quote, status, featured_testimonial, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      customerName,
      location,
      tripTitle,
      rating,
      quote,
      status,
      body.featuredTestimonial !== false,
      new Date().toISOString(),
    ]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_REVIEW",
    resourceType: "review",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "reviews:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Review id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT * FROM public.reviews WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const allowedStatuses = new Set([
    "Pending",
    "Approved",
    "Rejected",
    "Reported",
  ]);
  const nextStatus =
    typeof body.status === "string" && allowedStatuses.has(body.status)
      ? body.status
      : String(existing.status);

  const featured =
    body.featuredTestimonial !== undefined
      ? Boolean(body.featuredTestimonial)
      : Boolean(existing.featured_testimonial);

  const rating =
    body.rating !== undefined
      ? Math.min(Math.max(Math.round(Number(body.rating) || 5), 1), 5)
      : Number(existing.rating);

  await db.execute(
    `UPDATE public.reviews SET status = $1, featured_testimonial = $2, rating = $3 WHERE id = $4`,
    [nextStatus, featured, rating, id]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "MODERATE_REVIEW",
    resourceType: "review",
    resourceId: id,
    details: { status: nextStatus, featured: featured ? 1 : 0 },
    request,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "reviews:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Review id required" }, { status: 400 });
  }

  const db = await getDb();
  await db.execute(`DELETE FROM public.reviews WHERE id = $1`, [id]);

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_REVIEW",
    resourceType: "review",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
