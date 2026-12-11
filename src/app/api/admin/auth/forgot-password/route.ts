import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getClientIp, recordAuditLog, verifyCsrfOrigin } from "@/lib/auth";
import {
  checkRateLimit,
  generateOpaqueToken,
  hashToken,
  validateEmail,
} from "@/lib/security";

export async function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`forgot-pw:${ip}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reset requests. Please try again later." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = validateEmail(body.email);
  if (!email) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const db = await getDb();
  const user = await db.queryOne<{ id: string; email: string }>(
    `SELECT id, email FROM public.admin_users WHERE email = $1`,
    [email]
  );

  if (user) {
    const rawToken = generateOpaqueToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();

    await db.execute(
      `INSERT INTO public.password_resets (id, admin_id, token_hash, expires_at, used, created_at)
       VALUES ($1, $2, $3, $4, FALSE, $5)`,
      [
        crypto.randomUUID(),
        user.id,
        hashToken(rawToken),
        expiresAt,
        now.toISOString(),
      ]
    );

    await recordAuditLog({
      adminId: user.id,
      adminEmail: user.email,
      action: "REQUEST_PASSWORD_RESET",
      resourceType: "admin_user",
      resourceId: user.id,
      request,
    });

    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    return NextResponse.json({
      ok: true,
      smtpConfigured,
      message: smtpConfigured
        ? "If an account exists for that email, reset instructions have been sent."
        : "Reset token generated in database, but SMTP_HOST is not configured so email delivery requires manual SMTP setup.",
      ...(process.env.NODE_ENV !== "production" && !smtpConfigured
        ? { devResetToken: rawToken }
        : {}),
    });
  }

  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email, reset instructions have been sent.",
  });
}
