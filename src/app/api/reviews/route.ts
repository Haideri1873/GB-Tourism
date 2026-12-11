import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, getClientIp } from "@/lib/auth";
import { checkRateLimit, sanitizeText } from "@/lib/security";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`review:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many submissions" }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const customerName = sanitizeText(body.name, 100);
  const location = sanitizeText(body.location, 100) || "Pakistan";
  const tripTitle = sanitizeText(body.tripTitle, 140) || "Gilgit-Baltistan Trip";
  const quote = sanitizeText(body.quote, 1000);
  const rating = Math.min(Math.max(Math.round(Number(body.rating) || 5), 1), 5);

  if (!customerName || !quote) {
    return NextResponse.json(
      { error: "Name and review message are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(
    `
    INSERT INTO reviews (
      id, customer_name, location, trip_title, tour_id, rating, quote, status, featured_testimonial, created_at
    ) VALUES (?, ?, ?, ?, NULL, ?, ?, 'Pending', 0, ?)
  `
  ).run(id, customerName, location, tripTitle, rating, quote, new Date().toISOString());

  createNotification({
    type: "new_review",
    title: "New Review Pending Approval",
    message: `${customerName} submitted a ${rating}-star review for ${tripTitle}.`,
    link: "/admin?tab=reviews",
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
