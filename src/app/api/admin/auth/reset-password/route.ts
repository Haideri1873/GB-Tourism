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

  const db = await getDb();
  const nowIso = new Date().toISOString();
  const resetRow = await db.queryOne<{
    id: string;
    admin_id: string;
    expires_at: string;
    used: boolean;
  }>(
    `SELECT id, admin_id, expires_at, used FROM public.password_resets WHERE token_hash = $1 LIMIT 1`,
    [hashToken(rawToken)]
  );

  if (
    !resetRow ||
    resetRow.used ||
    new Date(resetRow.expires_at).getTime() <= Date.now()
  ) {
    return NextResponse.json(
      { error: "Invalid or expired password reset token." },
      { status: 400 }
    );
  }

  await db.execute(
    `UPDATE public.admin_users SET password_hash = $1, failed_attempts = 0, locked_until = NULL, updated_at = $2 WHERE id = $3`,
    [hashPassword(newPassword), nowIso, resetRow.admin_id]
  );
  await db.execute(
    `UPDATE public.password_resets SET used = TRUE WHERE id = $1`,
    [resetRow.id]
  );
  await db.execute(
    `UPDATE public.admin_sessions SET revoked = TRUE WHERE admin_id = $1`,
    [resetRow.admin_id]
  );

  await recordAuditLog({
    adminId: resetRow.admin_id,
    action: "COMPLETE_PASSWORD_RESET",
    resourceType: "admin_user",
    resourceId: resetRow.admin_id,
    request,
  });

  return NextResponse.json({ ok: true });
}
