import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "notifications:read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const notifications = db
    .prepare(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50`)
    .all();

  const unreadCount = (
    db
      .prepare(`SELECT COUNT(*) as c FROM notifications WHERE is_read = 0`)
      .get() as { c: number }
  ).c;

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "notifications:read");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const db = getDb();
  if (body.markAll) {
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE is_read = 0`).run();
  } else if (body.id) {
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ?`).run(
      sanitizeText(body.id, 80)
    );
  }

  return NextResponse.json({ ok: true });
}
