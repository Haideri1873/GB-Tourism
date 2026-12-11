import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  safeDeleteUnreferencedUpload,
  uploadToMediaBucket,
} from "@/lib/mediaStorage";
import {
  ALLOWED_UPLOAD_MIME,
  isValidUuid,
  sanitizeSlug,
  sanitizeText,
  verifyFileMagicBytes,
} from "@/lib/security";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "media:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const folder = request.nextUrl.searchParams.get("folder") || "all";
  const q = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

  const rows = await db.query<Record<string, unknown>>(
    `SELECT * FROM public.media ORDER BY created_at DESC`
  );

  const filtered = rows.filter((m) => {
    if (folder !== "all" && m.folder !== folder) return false;
    if (q) {
      const hay =
        `${m.original_name} ${m.alt_text || ""} ${m.folder}`.toLowerCase();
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
    return NextResponse.json(
      { error: "Invalid multipart form data" },
      { status: 400 }
    );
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

  let uploaded: { fileName: string; objectPath: string; publicUrl: string };
  try {
    uploaded = await uploadToMediaBucket({
      buffer,
      mimeType: file.type,
      originalName: file.name,
      folder,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to upload file to Supabase Storage.",
      },
      { status: 500 }
    );
  }

  const { fileName, publicUrl } = uploaded;
  const db = await getDb();
  const now = new Date().toISOString();

  if (replaceId && isValidUuid(replaceId)) {
    const existing = await db.queryOne<Record<string, unknown>>(
      `SELECT * FROM public.media WHERE id = $1`,
      [replaceId]
    );
    if (existing) {
      const oldUrl = String(existing.url || "");
      await db.execute(
        `UPDATE public.media
         SET file_name = $1, original_name = $2, mime_type = $3, size_bytes = $4, url = $5, alt_text = $6
         WHERE id = $7`,
        [fileName, file.name, file.type, file.size, publicUrl, altText, replaceId]
      );
      if (oldUrl && oldUrl !== publicUrl) {
        await db.execute(
          `UPDATE public.place_images SET image_url = $1, thumbnail_url = $2 WHERE image_url = $3`,
          [publicUrl, publicUrl, oldUrl]
        );
        await db.execute(
          `UPDATE public.place_content_sections SET image_url = $1 WHERE image_url = $2`,
          [publicUrl, oldUrl]
        );
        await db.execute(
          `UPDATE public.places SET featured_image = $1 WHERE featured_image = $2`,
          [publicUrl, oldUrl]
        );
        await db.execute(
          `UPDATE public.destinations SET image = $1 WHERE image = $2`,
          [publicUrl, oldUrl]
        );
        await safeDeleteUnreferencedUpload(db, oldUrl);
      }
      await recordAuditLog({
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
  await db.execute(
    `INSERT INTO public.media (id, file_name, original_name, folder, mime_type, size_bytes, url, alt_text, uploaded_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      id,
      fileName,
      file.name,
      folder,
      file.type,
      file.size,
      publicUrl,
      altText,
      isValidUuid(auth.admin.id) ? auth.admin.id : null,
      now,
    ]
  );

  await recordAuditLog({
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
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Media id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<{ url: string }>(
    `SELECT url FROM public.media WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }

  const urlToDelete = existing.url;
  await db.execute(`DELETE FROM public.media WHERE id = $1`, [id]);
  await safeDeleteUnreferencedUpload(db, urlToDelete);

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_MEDIA",
    resourceType: "media",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
