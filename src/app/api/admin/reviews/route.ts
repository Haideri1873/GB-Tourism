import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "reviews:read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const reviews = db
    .prepare(`SELECT * FROM reviews ORDER BY created_at DESC`)
    .all();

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
  const tripTitle = sanitizeText(body.tripTitle, 140) || "Gilgit-Baltistan Tour";
  const quote = sanitizeText(body.quote, 1000);
  const rating = Math.min(Math.max(Math.round(Number(body.rating) || 5), 1), 5);
  const status =
    body.status === "Approved" || body.status === "Pending" ? body.status : "Approved";

  if (!customerName || !quote) {
    return NextResponse.json(
      { error: "Customer name and review quote are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO reviews (id, customer_name, location, trip_title, rating, quote, status, featured_testimonial, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    customerName,
    location,
    tripTitle,
    rating,
    quote,
    status,
    body.featuredTestimonial !== false ? 1 : 0,
    new Date().toISOString()
  );

  recordAuditLog({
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
  if (!id) {
    return NextResponse.json({ error: "Review id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM reviews WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const allowedStatuses = new Set(["Pending", "Approved", "Rejected", "Reported"]);
  const nextStatus =
    typeof body.status === "string" && allowedStatuses.has(body.status)
      ? body.status
      : String(existing.status);

  const featured =
    body.featuredTestimonial !== undefined
      ? body.featuredTestimonial
        ? 1
        : 0
      : Number(existing.featured_testimonial);

  const rating =
    body.rating !== undefined
      ? Math.min(Math.max(Math.round(Number(body.rating) || 5), 1), 5)
      : Number(existing.rating);

  db.prepare(
    `UPDATE reviews SET status = ?, featured_testimonial = ?, rating = ? WHERE id = ?`
  ).run(nextStatus, featured, rating, id);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "MODERATE_REVIEW",
    resourceType: "review",
    resourceId: id,
    details: { status: nextStatus, featured },
    request,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "reviews:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!id) {
    return NextResponse.json({ error: "Review id required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare(`DELETE FROM reviews WHERE id = ?`).run(id);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_REVIEW",
    resourceType: "review",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
