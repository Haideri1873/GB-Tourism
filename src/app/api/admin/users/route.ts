import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  isValidUuid,
  sanitizeText,
  validateEmail,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "users:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const backupParam = request.nextUrl.searchParams.get("backup");

  if (backupParam === "json" || backupParam === "sqlite") {
    const [
      roles,
      destinations,
      places,
      placeSections,
      placeImages,
      hotels,
      tours,
      tourItineraries,
      customers,
      bookings,
      payments,
      reviews,
      inquiries,
      blogPosts,
      media,
      websiteSettings,
    ] = await Promise.all([
      db.query(`SELECT * FROM public.roles`),
      db.query(`SELECT * FROM public.destinations`),
      db.query(`SELECT * FROM public.places`),
      db.query(`SELECT * FROM public.place_content_sections`),
      db.query(`SELECT * FROM public.place_images`),
      db.query(`SELECT * FROM public.hotels`),
      db.query(`SELECT * FROM public.tours`),
      db.query(`SELECT * FROM public.tour_itineraries`),
      db.query(
        `SELECT id, full_name, email, phone, city, country, notes, last_activity_at, created_at, updated_at FROM public.customers`
      ),
      db.query(`SELECT * FROM public.bookings`),
      db.query(`SELECT * FROM public.payments`),
      db.query(`SELECT * FROM public.reviews`),
      db.query(`SELECT * FROM public.inquiries`),
      db.query(`SELECT * FROM public.blog_posts`),
      db.query(`SELECT * FROM public.media`),
      db.query(
        `SELECT key, value_json, updated_at FROM public.website_settings`
      ),
    ]);

    const snapshot = {
      exportedAt: new Date().toISOString(),
      database: "postgresql",
      tables: {
        roles,
        destinations,
        places,
        place_content_sections: placeSections,
        place_images: placeImages,
        hotels,
        tours,
        tour_itineraries: tourItineraries,
        customers,
        bookings,
        payments,
        reviews,
        inquiries,
        blog_posts: blogPosts,
        media,
        website_settings: websiteSettings,
      },
    };

    await recordAuditLog({
      adminId: auth.admin.id,
      adminEmail: auth.admin.email,
      action: "DOWNLOAD_DATABASE_BACKUP",
      resourceType: "database",
      request,
    });

    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="exploregb-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  }

  const [users, roles, auditLogs, loginHistory] = await Promise.all([
    db.query(
      `
      SELECT u.id, u.email, u.full_name, u.role_id, r.name AS role_name,
             u.is_active::int AS is_active, u.email_verified::int AS email_verified,
             u.two_factor_enabled::int AS two_factor_enabled,
             u.last_login_at, u.created_at
      FROM public.admin_users u
      JOIN public.roles r ON r.id = u.role_id
      ORDER BY u.created_at ASC
    `
    ),
    db.query(`SELECT * FROM public.roles`),
    db.query(
      `SELECT * FROM public.audit_logs ORDER BY created_at DESC LIMIT 80`
    ),
    db.query(
      `SELECT id, admin_id, email, success::int AS success, suspicious::int AS suspicious,
              ip_address, user_agent, reason, created_at
       FROM public.login_history
       ORDER BY created_at DESC
       LIMIT 50`
    ),
  ]);

  return NextResponse.json({ users, roles, auditLogs, loginHistory });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "users:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const fullName = sanitizeText(body.fullName, 120);
  const email = validateEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const roleId = sanitizeText(body.roleId, 40);
  const allowedRoles = new Set([
    "super_admin",
    "manager",
    "editor",
    "support_staff",
  ]);

  if (!fullName || !email || password.length < 8 || !allowedRoles.has(roleId)) {
    return NextResponse.json(
      { error: "Valid name, email, role, and password (min 8 chars) required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  if (
    await db.queryOne(`SELECT id FROM public.admin_users WHERE email = $1`, [
      email,
    ])
  ) {
    return NextResponse.json(
      { error: "An administrator with that email already exists." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const requireVerification = Boolean(body.requireEmailVerification);
  const rawVerifyToken = requireVerification ? generateOpaqueToken() : null;

  await db.execute(
    `
    INSERT INTO public.admin_users (
      id, email, full_name, password_hash, role_id, is_active, email_verified,
      verification_token, two_factor_enabled, failed_attempts, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, TRUE, $6, $7, FALSE, 0, $8, $9)
  `,
    [
      id,
      email,
      fullName,
      hashPassword(password),
      roleId,
      !requireVerification,
      rawVerifyToken ? hashToken(rawVerifyToken) : null,
      now,
      now,
    ]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_ADMIN_USER",
    resourceType: "admin_user",
    resourceId: id,
    details: { email, roleId },
    request,
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "users:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "User id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT * FROM public.admin_users WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json(
      { error: "Admin user not found" },
      { status: 404 }
    );
  }

  if (
    id === auth.admin.id &&
    (body.isActive === false ||
      (body.roleId && body.roleId !== "super_admin"))
  ) {
    return NextResponse.json(
      { error: "You cannot deactivate or demote your own Super Admin account." },
      { status: 400 }
    );
  }

  const allowedRoles = new Set([
    "super_admin",
    "manager",
    "editor",
    "support_staff",
  ]);
  const roleId =
    typeof body.roleId === "string" && allowedRoles.has(body.roleId)
      ? body.roleId
      : String(existing.role_id);
  const isActive =
    body.isActive !== undefined
      ? Boolean(body.isActive)
      : Boolean(existing.is_active);
  const now = new Date().toISOString();

  await db.execute(
    `UPDATE public.admin_users SET role_id = $1, is_active = $2, updated_at = $3 WHERE id = $4`,
    [roleId, isActive, now, id]
  );

  if (!isActive) {
    await db.execute(
      `UPDATE public.admin_sessions SET revoked = TRUE WHERE admin_id = $1`,
      [id]
    );
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_ADMIN_USER",
    resourceType: "admin_user",
    resourceId: id,
    details: { roleId, isActive: isActive ? 1 : 0 },
    request,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "users:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!isValidUuid(id) || id === auth.admin.id) {
    return NextResponse.json(
      { error: "Cannot delete current logged-in admin." },
      { status: 400 }
    );
  }

  const db = await getDb();
  await db.execute(`DELETE FROM public.admin_users WHERE id = $1`, [id]);

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_ADMIN_USER",
    resourceType: "admin_user",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
