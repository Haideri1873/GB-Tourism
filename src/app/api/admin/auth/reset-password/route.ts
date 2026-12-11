import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, verifyCsrfOrigin } from "@/lib/auth";
import { hashPassword, hashToken } from "@/lib/security";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const rawToken = typeof body.token === "string" ? body.token.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!rawToken || newPassword.length < 8) {
    return NextResponse.json(
      { error: "Valid reset token and password (min 8 chars) are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const nowIso = new Date().toISOString();
  const resetRow = db
    .prepare(
      `SELECT id, admin_id, expires_at, used FROM password_resets WHERE token_hash = ? LIMIT 1`
    )
    .get(hashToken(rawToken)) as
    | { id: string; admin_id: string; expires_at: string; used: number }
    | undefined;

  if (!resetRow || resetRow.used === 1 || resetRow.expires_at <= nowIso) {
    return NextResponse.json(
      { error: "Invalid or expired password reset token." },
      { status: 400 }
    );
  }

  db.prepare(
    `UPDATE admin_users SET password_hash = ?, failed_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?`
  ).run(hashPassword(newPassword), nowIso, resetRow.admin_id);
  db.prepare(`UPDATE password_resets SET used = 1 WHERE id = ?`).run(resetRow.id);
  db.prepare(`UPDATE admin_sessions SET revoked = 1 WHERE admin_id = ?`).run(
    resetRow.admin_id
  );

  recordAuditLog({
    adminId: resetRow.admin_id,
    action: "COMPLETE_PASSWORD_RESET",
    resourceType: "admin_user",
    resourceId: resetRow.admin_id,
    request,
  });

  return NextResponse.json({ ok: true });
}
