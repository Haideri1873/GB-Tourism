import fs from "node:fs";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb, getDbFilePath } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  sanitizeText,
  validateEmail,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "users:read");
  if (!auth.ok) return auth.response;

  const db = getDb();

  if (request.nextUrl.searchParams.get("backup") === "sqlite") {
    const dbPath = getDbFilePath();
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ error: "Database file missing" }, { status: 404 });
    }
    const buffer = fs.readFileSync(dbPath);
    recordAuditLog({
      adminId: auth.admin.id,
      adminEmail: auth.admin.email,
      action: "DOWNLOAD_DATABASE_BACKUP",
      resourceType: "database",
      request,
    });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="exploregb-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.db"`,
      },
    });
  }

  const users = db
    .prepare(
      `
      SELECT u.id, u.email, u.full_name, u.role_id, r.name as role_name,
             u.is_active, u.email_verified, u.two_factor_enabled,
             u.last_login_at, u.created_at
      FROM admin_users u
      JOIN roles r ON r.id = u.role_id
      ORDER BY u.created_at ASC
    `
    )
    .all();

  const roles = db.prepare(`SELECT * FROM roles`).all();
  const auditLogs = db
    .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 80`)
    .all();
  const loginHistory = db
    .prepare(`SELECT * FROM login_history ORDER BY created_at DESC LIMIT 50`)
    .all();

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
  const allowedRoles = new Set(["super_admin", "manager", "editor", "support_staff"]);

  if (!fullName || !email || password.length < 8 || !allowedRoles.has(roleId)) {
    return NextResponse.json(
      { error: "Valid name, email, role, and password (min 8 chars) required." },
      { status: 400 }
    );
  }

  const db = getDb();
  if (db.prepare(`SELECT id FROM admin_users WHERE email = ?`).get(email)) {
    return NextResponse.json(
      { error: "An administrator with that email already exists." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const requireVerification = Boolean(body.requireEmailVerification);
  const rawVerifyToken = requireVerification ? generateOpaqueToken() : null;

  db.prepare(
    `
    INSERT INTO admin_users (
      id, email, full_name, password_hash, role_id, is_active, email_verified,
      verification_token, two_factor_enabled, failed_attempts, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, 0, 0, ?, ?)
  `
  ).run(
    id,
    email,
    fullName,
    hashPassword(password),
    roleId,
    requireVerification ? 0 : 1,
    rawVerifyToken ? hashToken(rawVerifyToken) : null,
    now,
    now
  );

  recordAuditLog({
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
  if (!id) {
    return NextResponse.json({ error: "User id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM admin_users WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Admin user not found" }, { status: 404 });
  }

  // Prevent Super Admin from disabling or demoting themselves accidentally
  if (id === auth.admin.id && (body.isActive === false || (body.roleId && body.roleId !== "super_admin"))) {
    return NextResponse.json(
      { error: "You cannot deactivate or demote your own Super Admin account." },
      { status: 400 }
    );
  }

  const allowedRoles = new Set(["super_admin", "manager", "editor", "support_staff"]);
  const roleId =
    typeof body.roleId === "string" && allowedRoles.has(body.roleId)
      ? body.roleId
      : String(existing.role_id);
  const isActive =
    body.isActive !== undefined ? (body.isActive ? 1 : 0) : Number(existing.is_active);
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE admin_users SET role_id = ?, is_active = ?, updated_at = ? WHERE id = ?`
  ).run(roleId, isActive, now, id);

  if (isActive === 0) {
    db.prepare(`UPDATE admin_sessions SET revoked = 1 WHERE admin_id = ?`).run(id);
  }

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_ADMIN_USER",
    resourceType: "admin_user",
    resourceId: id,
    details: { roleId, isActive },
    request,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "users:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!id || id === auth.admin.id) {
    return NextResponse.json(
      { error: "Cannot delete current logged-in admin." },
      { status: 400 }
    );
  }

  const db = getDb();
  db.prepare(`DELETE FROM admin_users WHERE id = ?`).run(id);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_ADMIN_USER",
    resourceType: "admin_user",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
