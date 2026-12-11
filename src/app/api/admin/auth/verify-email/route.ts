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
    return NextResponse.json(
      { error: "Verification token required" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const tokenHash = hashToken(token);
  const user = await db.queryOne<{ id: string; email: string }>(
    `SELECT id, email FROM public.admin_users WHERE verification_token = $1 LIMIT 1`,
    [tokenHash]
  );

  if (!user) {
    return NextResponse.json(
      { error: "Invalid verification token" },
      { status: 400 }
    );
  }

  await db.execute(
    `UPDATE public.admin_users SET email_verified = TRUE, verification_token = NULL, updated_at = $1 WHERE id = $2`,
    [new Date().toISOString(), user.id]
  );

  await recordAuditLog({
    adminId: user.id,
    adminEmail: user.email,
    action: "VERIFY_EMAIL",
    resourceType: "admin_user",
    resourceId: user.id,
    request,
  });

  return NextResponse.json({ ok: true });
}
