import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, getClientIp } from "@/lib/auth";
import {
  checkRateLimit,
  hashPassword,
  sanitizeText,
  validateEmail,
  verifyPassword,
} from "@/lib/security";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`cust-auth:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const mode = body.mode === "signup" ? "signup" : "login";
  const email = validateEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || password.length < 6) {
    return NextResponse.json(
      { error: "Valid email and password (min 6 chars) are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date().toISOString();

  if (mode === "signup") {
    const fullName = sanitizeText(body.name, 120);
    if (!fullName) {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }
    const existing = db
      .prepare(`SELECT id, password_hash FROM customers WHERE email = ?`)
      .get(email) as { id: string; password_hash: string | null } | undefined;

    if (existing && existing.password_hash) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const pwHash = hashPassword(password);
    if (existing) {
      db.prepare(
        `UPDATE customers SET full_name = ?, password_hash = ?, last_activity_at = ?, updated_at = ? WHERE id = ?`
      ).run(fullName, pwHash, now, now, existing.id);
    } else {
      db.prepare(
        `INSERT INTO customers (id, full_name, email, password_hash, last_activity_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(crypto.randomUUID(), fullName, email, pwHash, now, now, now);
    }

    createNotification({
      type: "new_customer",
      title: "New Customer Registration",
      message: `${fullName} (${email}) registered an account.`,
      link: "/admin?tab=customers",
    });

    return NextResponse.json({ ok: true, customer: { fullName, email } }, { status: 201 });
  }

  // Login
  const customer = db
    .prepare(`SELECT id, full_name, email, password_hash FROM customers WHERE email = ?`)
    .get(email) as
    | { id: string; full_name: string; email: string; password_hash: string | null }
    | undefined;

  if (!customer || !customer.password_hash || !verifyPassword(password, customer.password_hash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  db.prepare(`UPDATE customers SET last_activity_at = ? WHERE id = ?`).run(now, customer.id);
  return NextResponse.json({
    ok: true,
    customer: { fullName: customer.full_name, email: customer.email },
  });
}
