import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  attachSessionCookie,
  createAdminSession,
  hasAnyAdminUser,
  recordAuditLog,
  verifyCsrfOrigin,
} from "@/lib/auth";
import {
  generateOpaqueToken,
  hashPassword,
  sanitizeText,
  validateEmail,
} from "@/lib/security";

export async function GET() {
  return NextResponse.json({ needsSetup: !(await hasAnyAdminUser()) });
}

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  if (await hasAnyAdminUser()) {
    return NextResponse.json(
      { error: "Admin setup is already complete. Please sign in." },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const fullName = sanitizeText(body.fullName, 120);
  const email = validateEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  if (!fullName || !email || password.length < 8) {
    return NextResponse.json(
      {
        error:
          "Full name, valid email, and strong password (min 8 chars) are required.",
      },
      { status: 400 }
    );
  }

  const db = await getDb();
  const now = new Date().toISOString();
  const adminId = crypto.randomUUID();

  await db.execute(
    `
    INSERT INTO public.admin_users (
      id, email, full_name, password_hash, role_id, is_active, email_verified,
      two_factor_enabled, failed_attempts, last_login_at, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, 'super_admin', TRUE, TRUE, FALSE, 0, $5, $6, $7)
  `,
    [adminId, email, fullName, hashPassword(password), now, now, now]
  );

  const rawToken = generateOpaqueToken();
  const expiresAt = await createAdminSession(adminId, rawToken, request);

  await recordAuditLog({
    adminId,
    adminEmail: email,
    action: "BOOTSTRAP_SUPER_ADMIN",
    resourceType: "admin_user",
    resourceId: adminId,
    request,
  });

  const res = NextResponse.json(
    { ok: true, admin: { id: adminId, email, fullName, role: "super_admin" } },
    { status: 201 }
  );
  attachSessionCookie(res, rawToken, expiresAt);
  return res;
}
