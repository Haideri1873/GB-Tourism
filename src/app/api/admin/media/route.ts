import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { safeDeleteUnreferencedUpload } from "@/lib/mediaStorage";
import {
  ALLOWED_UPLOAD_MIME,
  sanitizeSlug,
  sanitizeText,
  verifyFileMagicBytes,
} from "@/lib/security";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "media:read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const folder = request.nextUrl.searchParams.get("folder") || "all";
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

  const rows = db
    .prepare(`SELECT * FROM media ORDER BY created_at DESC`)
    .all() as Record<string, unknown>[];

  const filtered = rows.filter((m) => {
    if (folder !== "all" && m.folder !== folder) return false;
    if (q) {
      const hay = `${m.original_name} ${m.alt_text || ""} ${m.folder}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const folders = Array.from(new Set(rows.map((r) => String(r.folder))));
  return NextResponse.json({ media: filtered, folders });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "media:write");
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  if (!ALLOWED_UPLOAD_MIME.has(file.type)) {
    return NextResponse.json(
      { error: "Unsupported file type. Allowed: JPEG, PNG, WebP, PDF." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File size must be between 1 byte and 5 MB." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyFileMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { error: "File contents do not match declared file signature." },
      { status: 400 }
    );
  }

  const folder = sanitizeSlug(formData.get("folder") || "uploads") || "uploads";
  const altText = sanitizeText(formData.get("altText"), 200) || file.name;
  const replaceId = sanitizeText(formData.get("replaceId"), 80);

  const ext =
    file.type === "image/jpeg"
      ? "jpg"
      : file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "pdf";

  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(uploadDir, fileName);
  fs.writeFileSync(fullPath, buffer);
  const publicUrl = `/uploads/${folder}/${fileName}`;

  const db = getDb();
  const now = new Date().toISOString();

  if (replaceId) {
    const existing = db.prepare(`SELECT * FROM media WHERE id = ?`).get(replaceId) as
      | Record<string, unknown>
      | undefined;
    if (existing) {
      const oldUrl = String(existing.url || "");
      db.prepare(
        `UPDATE media SET file_name = ?, original_name = ?, mime_type = ?, size_bytes = ?, url = ?, alt_text = ? WHERE id = ?`
      ).run(fileName, file.name, file.type, file.size, publicUrl, altText, replaceId);
      if (oldUrl && oldUrl !== publicUrl) {
        db.prepare(`UPDATE place_images SET image_url = ?, thumbnail_url = ? WHERE image_url = ?`).run(
          publicUrl,
          publicUrl,
          oldUrl
        );
        db.prepare(`UPDATE place_content_sections SET image_url = ? WHERE image_url = ?`).run(
          publicUrl,
          oldUrl
        );
        db.prepare(`UPDATE places SET featured_image = ? WHERE featured_image = ?`).run(
          publicUrl,
          oldUrl
        );
        db.prepare(`UPDATE destinations SET image = ? WHERE image = ?`).run(
          publicUrl,
          oldUrl
        );
        safeDeleteUnreferencedUpload(db, oldUrl);
      }
      recordAuditLog({
        adminId: auth.admin.id,
        adminEmail: auth.admin.email,
        action: "REPLACE_MEDIA",
        resourceType: "media",
        resourceId: replaceId,
        details: { publicUrl },
        request,
      });
      return NextResponse.json({ ok: true, id: replaceId, url: publicUrl });
    }
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO media (id, file_name, original_name, folder, mime_type, size_bytes, url, alt_text, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, fileName, file.name, folder, file.type, file.size, publicUrl, altText, auth.admin.id, now);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPLOAD_MEDIA",
    resourceType: "media",
    resourceId: id,
    details: { folder, fileName, size: file.size },
    request,
  });

  return NextResponse.json({ ok: true, id, url: publicUrl }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "media:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!id) {
    return NextResponse.json({ error: "Media id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM media WHERE id = ?`).get(id) as
    | { url: string }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }

  const urlToDelete = existing.url;
  db.prepare(`DELETE FROM media WHERE id = ?`).run(id);
  safeDeleteUnreferencedUpload(db, urlToDelete);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_MEDIA",
    resourceType: "media",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
