import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog } from "@/lib/auth";
import { hashToken } from "@/lib/security";

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token) {
    return NextResponse.json({ error: "Verification token required" }, { status: 400 });
  }

  const db = getDb();
  const tokenHash = hashToken(token);
  const user = db
    .prepare(`SELECT id, email FROM admin_users WHERE verification_token = ? LIMIT 1`)
    .get(tokenHash) as { id: string; email: string } | undefined;

  if (!user) {
    return NextResponse.json({ error: "Invalid verification token" }, { status: 400 });
  }

  db.prepare(
    `UPDATE admin_users SET email_verified = 1, verification_token = NULL, updated_at = ? WHERE id = ?`
  ).run(new Date().toISOString(), user.id);

  recordAuditLog({
    adminId: user.id,
    adminEmail: user.email,
    action: "VERIFY_EMAIL",
    resourceType: "admin_user",
    resourceId: user.id,
    request,
  });

  return NextResponse.json({ ok: true });
}
