import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  ADMIN_COOKIE_NAME,
  recordAuditLog,
  requireAdmin,
} from "@/lib/auth";
import {
  buildTotpOtpAuthUri,
  generateTotpSecret,
  hashPassword,
  hashToken,
  sanitizeText,
  verifyPassword,
  verifyTotpCode,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const db = getDb();
  const rawToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const currentHash = rawToken ? hashToken(rawToken) : "";

  const sessions = db
    .prepare(
      `
      SELECT id, token_hash, ip_address, user_agent, expires_at, revoked, created_at
      FROM admin_sessions
      WHERE admin_id = ? AND revoked = 0 AND expires_at > ?
      ORDER BY created_at DESC
    `
    )
    .all(auth.admin.id, new Date().toISOString()) as {
    id: string;
    token_hash: string;
    ip_address: string;
    user_agent: string;
    expires_at: string;
    created_at: string;
  }[];

  return NextResponse.json({
    admin: auth.admin,
    sessions: sessions.map((s) => ({
      id: s.id,
      ipAddress: s.ip_address,
      userAgent: s.user_agent,
      expiresAt: s.expires_at,
      createdAt: s.created_at,
      isCurrent: s.token_hash === currentHash,
    })),
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();

  // Action 1: Update Profile Name
  if (body.action === "update_profile") {
    const fullName = sanitizeText(body.fullName, 120);
    if (!fullName) {
      return NextResponse.json({ error: "Full name required" }, { status: 400 });
    }
    db.prepare(`UPDATE admin_users SET full_name = ?, updated_at = ? WHERE id = ?`).run(
      fullName,
      now,
      auth.admin.id
    );
    recordAuditLog({
      adminId: auth.admin.id,
      adminEmail: auth.admin.email,
      action: "UPDATE_PROFILE",
      resourceType: "admin_user",
      resourceId: auth.admin.id,
      request,
    });
    return NextResponse.json({ ok: true });
  }

  // Action 2: Change Password
  if (body.action === "change_password") {
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }
    const userRow = db
      .prepare(`SELECT password_hash FROM admin_users WHERE id = ?`)
      .get(auth.admin.id) as { password_hash: string };
    if (!verifyPassword(currentPassword, userRow.password_hash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }
    db.prepare(`UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
      hashPassword(newPassword),
      now,
      auth.admin.id
    );
    recordAuditLog({
      adminId: auth.admin.id,
      adminEmail: auth.admin.email,
      action: "CHANGE_PASSWORD",
      resourceType: "admin_user",
      resourceId: auth.admin.id,
      request,
    });
    return NextResponse.json({ ok: true });
  }

  // Action 3: Begin 2FA Enrollment
  if (body.action === "init_2fa") {
    const secret = generateTotpSecret();
    db.prepare(`UPDATE admin_users SET two_factor_secret = ?, updated_at = ? WHERE id = ?`).run(
      secret,
      now,
      auth.admin.id
    );
    return NextResponse.json({
      ok: true,
      secret,
      otpAuthUri: buildTotpOtpAuthUri(auth.admin.email, secret),
    });
  }

  // Action 4: Verify & Enable 2FA
  if (body.action === "enable_2fa") {
    const code = String(body.code || "");
    const row = db
      .prepare(`SELECT two_factor_secret FROM admin_users WHERE id = ?`)
      .get(auth.admin.id) as { two_factor_secret: string | null };
    if (!row?.two_factor_secret || !verifyTotpCode(row.two_factor_secret, code)) {
      return NextResponse.json(
        { error: "Invalid 6-digit authenticator code." },
        { status: 400 }
      );
    }
    db.prepare(`UPDATE admin_users SET two_factor_enabled = 1, updated_at = ? WHERE id = ?`).run(
      now,
      auth.admin.id
    );
    recordAuditLog({
      adminId: auth.admin.id,
      adminEmail: auth.admin.email,
      action: "ENABLE_2FA",
      resourceType: "admin_user",
      resourceId: auth.admin.id,
      request,
    });
    return NextResponse.json({ ok: true });
  }

  // Action 5: Disable 2FA
  if (body.action === "disable_2fa") {
    db.prepare(
      `UPDATE admin_users SET two_factor_enabled = 0, two_factor_secret = NULL, updated_at = ? WHERE id = ?`
    ).run(now, auth.admin.id);
    recordAuditLog({
      adminId: auth.admin.id,
      adminEmail: auth.admin.email,
      action: "DISABLE_2FA",
      resourceType: "admin_user",
      resourceId: auth.admin.id,
      request,
    });
    return NextResponse.json({ ok: true });
  }

  // Action 6: Revoke a specific session
  if (body.action === "revoke_session") {
    const sessionId = sanitizeText(body.sessionId, 80);
    db.prepare(
      `UPDATE admin_sessions SET revoked = 1 WHERE id = ? AND admin_id = ?`
    ).run(sessionId, auth.admin.id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
