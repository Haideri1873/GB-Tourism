import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { isValidUuid, sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "notifications:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const [notifications, unreadRow] = await Promise.all([
    db.query(
      `SELECT id, type, title, message, link, is_read::int AS is_read, created_at
       FROM public.notifications
       ORDER BY created_at DESC
       LIMIT 50`
    ),
    db.queryOne<{ c: number }>(
      `SELECT COUNT(*)::int AS c FROM public.notifications WHERE is_read = FALSE`
    ),
  ]);

  return NextResponse.json({
    notifications,
    unreadCount: unreadRow?.c ?? 0,
  });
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

  const db = await getDb();
  if (body.markAll) {
    await db.execute(
      `UPDATE public.notifications SET is_read = TRUE WHERE is_read = FALSE`
    );
  } else if (body.id) {
    const id = sanitizeText(body.id, 80);
    if (isValidUuid(id)) {
      await db.execute(
        `UPDATE public.notifications SET is_read = TRUE WHERE id = $1`,
        [id]
      );
    }
  }

  return NextResponse.json({ ok: true });
}
