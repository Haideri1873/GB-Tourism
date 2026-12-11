import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, getClientIp } from "@/lib/auth";
import { checkRateLimit, sanitizeText, validateEmail } from "@/lib/security";
import { sendInquiryConfirmationEmail } from "@/lib/mailer";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`inquiry:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many inquiry submissions. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const inquiryType = body.mode === "partner" ? "partner" : "traveler";
  const fullName = sanitizeText(body.name, 120);
  const email = validateEmail(body.email);
  const phone = sanitizeText(body.phone, 40);
  const valley = sanitizeText(body.valley, 80) || "Hunza";
  const propertyName = sanitizeText(body.propertyName, 140);
  const message = sanitizeText(body.message, 3000);
  const subject =
    sanitizeText(body.subject, 180) ||
    (inquiryType === "partner"
      ? `Partner Application: ${propertyName || fullName} (${valley})`
      : `Travel Inquiry: ${valley}`);

  if (!fullName || !email || !message) {
    return NextResponse.json(
      { error: "Name, valid email, and message are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  await db.execute(
    `
    INSERT INTO public.inquiries (
      id, inquiry_type, full_name, email, phone, valley, property_name,
      subject, message, is_read, reply_status, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE, 'Open', $10)
  `,
    [
      id,
      inquiryType,
      fullName,
      email,
      phone || null,
      valley,
      propertyName || null,
      subject,
      message,
      now,
    ]
  );

  await createNotification({
    type: "new_inquiry",
    title:
      inquiryType === "partner" ? "New Partner Inquiry" : "New Contact Inquiry",
    message: `${fullName} (${email}) sent: ${subject}`,
    link: "/admin?tab=inquiries",
  });

  const mailRes = await sendInquiryConfirmationEmail({
    to: email,
    name: fullName,
    subject,
    inquiryType,
  });

  return NextResponse.json(
    { ok: true, id, emailSent: mailRes.sent, emailStatus: mailRes.status },
    { status: 201 }
  );
}
