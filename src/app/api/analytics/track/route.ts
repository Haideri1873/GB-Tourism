import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getClientIp } from "@/lib/auth";
import { checkRateLimit, sanitizeText } from "@/lib/security";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`track:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  try {
    const body = (await request.json()) as { path?: string; referrer?: string };
    const cleanPath = sanitizeText(body.path, 240) || "/";
    if (cleanPath.startsWith("/admin")) {
      return NextResponse.json({ ok: true });
    }
    const referrer = sanitizeText(body.referrer, 240);
    const db = await getDb();
    await db.execute(
      `INSERT INTO public.page_views (id, path, referrer, created_at) VALUES ($1, $2, $3, $4)`,
      [
        crypto.randomUUID(),
        cleanPath,
        referrer || null,
        new Date().toISOString(),
      ]
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
