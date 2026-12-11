import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  attachSessionCookie,
  createAdminSession,
  createNotification,
  getClientIp,
  getUserAgent,
  recordAuditLog,
  verifyCsrfOrigin,
} from "@/lib/auth";
import {
  checkRateLimit,
  generateOpaqueToken,
  validateEmail,
  verifyPassword,
  verifyTotpCode,
} from "@/lib/security";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin-login:${ip}`, 12, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Retry in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = validateEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const ua = getUserAgent(request);

  const user = await db.queryOne<{
    id: string;
    email: string;
    full_name: string;
    password_hash: string;
    role_id: string;
    is_active: boolean;
    email_verified: boolean;
    two_factor_enabled: boolean;
    two_factor_secret: string | null;
    failed_attempts: number;
    locked_until: string | null;
  }>(
    `
      SELECT id, email, full_name, password_hash, role_id, is_active, email_verified,
             two_factor_enabled, two_factor_secret, failed_attempts, locked_until
      FROM public.admin_users
      WHERE email = $1
      LIMIT 1
    `,
    [email]
  );

  const logAttempt = async (
    success: boolean,
    suspicious: boolean,
    reason: string,
    adminId: string | null = null
  ) => {
    await db.execute(
      `INSERT INTO public.login_history (id, admin_id, email, success, suspicious, ip_address, user_agent, reason, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        crypto.randomUUID(),
        adminId,
        email,
        success,
        suspicious,
        ip,
        ua,
        reason,
        nowIso,
      ]
    );
  };

  if (!user) {
    await logAttempt(false, true, "Unknown admin email");
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  if (!user.is_active) {
    await logAttempt(false, true, "Disabled account login attempt", user.id);
    return NextResponse.json(
      { error: "This administrator account has been deactivated." },
      { status: 403 }
    );
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > now.getTime()) {
    await logAttempt(false, true, "Locked out brute-force attempt", user.id);
    return NextResponse.json(
      {
        error:
          "Account temporarily locked due to repeated failed logins. Try again later.",
      },
      { status: 423 }
    );
  }

  if (!verifyPassword(password, user.password_hash)) {
    const nextFails = (user.failed_attempts || 0) + 1;
    const lockUntil =
      nextFails >= 5
        ? new Date(now.getTime() + 15 * 60 * 1000).toISOString()
        : null;
    await db.execute(
      `UPDATE public.admin_users SET failed_attempts = $1, locked_until = $2, updated_at = $3 WHERE id = $4`,
      [nextFails, lockUntil, nowIso, user.id]
    );

    const isSuspicious = nextFails >= 3;
    await logAttempt(
      false,
      isSuspicious,
      `Invalid password (${nextFails} failed)`,
      user.id
    );

    if (isSuspicious) {
      await createNotification({
        type: "suspicious_login",
        title: "Suspicious Admin Login Alert",
        message: `${nextFails} failed login attempts for ${email} from IP ${ip}.`,
        link: "/admin?tab=security",
      });
    }

    return NextResponse.json(
      {
        error: lockUntil
          ? "Too many failed attempts. Account locked for 15 minutes."
          : "Invalid email or password.",
      },
      { status: lockUntil ? 423 : 401 }
    );
  }

  if (!user.email_verified) {
    return NextResponse.json(
      { error: "Please verify your email address before signing in." },
      { status: 403 }
    );
  }

  // Check 2FA if enabled
  if (user.two_factor_enabled && user.two_factor_secret) {
    if (!totpCode) {
      return NextResponse.json({
        requiresTwoFactor: true,
        message: "Enter your 6-digit authenticator code.",
      });
    }
    if (!verifyTotpCode(user.two_factor_secret, totpCode)) {
      await logAttempt(false, true, "Invalid 2FA code", user.id);
      return NextResponse.json(
        { error: "Invalid 6-digit two-factor code.", requiresTwoFactor: true },
        { status: 401 }
      );
    }
  }

  // Reset failed attempts & issue session
  await db.execute(
    `UPDATE public.admin_users SET failed_attempts = 0, locked_until = NULL, last_login_at = $1, updated_at = $2 WHERE id = $3`,
    [nowIso, nowIso, user.id]
  );

  const rawToken = generateOpaqueToken();
  const expiresAt = await createAdminSession(user.id, rawToken, request);
  await logAttempt(true, false, "Authenticated successfully", user.id);

  await recordAuditLog({
    adminId: user.id,
    adminEmail: user.email,
    action: "ADMIN_LOGIN",
    resourceType: "session",
    request,
  });

  const res = NextResponse.json({
    ok: true,
    admin: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role_id,
    },
  });
  attachSessionCookie(res, rawToken, expiresAt);
  return res;
}
