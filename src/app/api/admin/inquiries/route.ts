import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { isValidUuid, sanitizeText } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "inquiries:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const status = request.nextUrl.searchParams.get("status") || "All";
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

  const rows = await db.query<Record<string, unknown>>(
    `SELECT id, inquiry_type, full_name, email, phone, valley, property_name,
            subject, message, is_read::int AS is_read, reply_status, internal_notes, created_at
     FROM public.inquiries
     ORDER BY created_at DESC`
  );

  const filtered = rows.filter((r) => {
    if (status === "Unread" && Number(r.is_read) === 1) return false;
    if (status === "Open" && r.reply_status !== "Open") return false;
    if (status === "Replied" && r.reply_status !== "Replied") return false;
    if (status === "Closed" && r.reply_status !== "Closed") return false;
    if (q) {
      const hay =
        `${r.full_name} ${r.email} ${r.subject} ${r.message} ${r.valley || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({ inquiries: filtered });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "inquiries:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Inquiry id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT * FROM public.inquiries WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
  }

  const isRead =
    body.isRead !== undefined ? Boolean(body.isRead) : Boolean(existing.is_read);
  const allowedReplies = new Set(["Open", "Replied", "Closed"]);
  const replyStatus =
    typeof body.replyStatus === "string" && allowedReplies.has(body.replyStatus)
      ? body.replyStatus
      : String(existing.reply_status);
  const internalNotes =
    body.internalNotes !== undefined
      ? sanitizeText(body.internalNotes, 2000)
      : (existing.internal_notes as string | null);

  await db.execute(
    `UPDATE public.inquiries SET is_read = $1, reply_status = $2, internal_notes = $3 WHERE id = $4`,
    [isRead, replyStatus, internalNotes, id]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_INQUIRY",
    resourceType: "inquiry",
    resourceId: id,
    details: { isRead: isRead ? 1 : 0, replyStatus },
    request,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "inquiries:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Inquiry id required" }, { status: 400 });
  }

  const db = await getDb();
  await db.execute(`DELETE FROM public.inquiries WHERE id = $1`, [id]);

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_INQUIRY",
    resourceType: "inquiry",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
