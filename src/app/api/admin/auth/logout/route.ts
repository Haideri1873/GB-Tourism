import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  ADMIN_COOKIE_NAME,
  getCurrentAdmin,
  recordAuditLog,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { hashToken } from "@/lib/security";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const rawToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const admin = await getCurrentAdmin(request);

  if (rawToken) {
    const db = await getDb();
    await db.execute(
      `UPDATE public.admin_sessions SET revoked = TRUE WHERE token_hash = $1`,
      [hashToken(rawToken)]
    );
  }

  if (admin) {
    await recordAuditLog({
      adminId: admin.id,
      adminEmail: admin.email,
      action: "ADMIN_LOGOUT",
      resourceType: "session",
      request,
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
