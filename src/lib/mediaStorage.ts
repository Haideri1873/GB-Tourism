import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { sanitizeSlug, sanitizeText, verifyFileMagicBytes } from "@/lib/security";

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function extForImageMime(mime: string): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export async function saveUploadedImageFile(options: {
  db: DatabaseSync;
  file: File;
  folder?: string;
  altText?: string;
  uploadedBy?: string;
}): Promise<{ id: string; url: string; fileName: string; sizeBytes: number; mimeType: string }> {
  const { db, file } = options;

  if (!ALLOWED_IMAGE_MIME.has(file.type)) {
    throw new Error("Unsupported image format. Allowed: JPEG, PNG, WebP.");
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error("Image file size must be between 1 byte and 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyFileMagicBytes(buffer, file.type)) {
    throw new Error("Uploaded file content does not match declared image format.");
  }

  const folder = sanitizeSlug(options.folder || "places") || "places";
  const ext = extForImageMime(file.type);
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(uploadDir, fileName);
  fs.writeFileSync(fullPath, buffer);
  const publicUrl = `/uploads/${folder}/${fileName}`;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const altText = sanitizeText(options.altText || file.name, 200);

  db.prepare(
    `INSERT INTO media (id, file_name, original_name, folder, mime_type, size_bytes, url, alt_text, uploaded_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    fileName,
    file.name,
    folder,
    file.type,
    file.size,
    publicUrl,
    altText,
    options.uploadedBy ?? null,
    now
  );

  return {
    id,
    url: publicUrl,
    fileName,
    sizeBytes: file.size,
    mimeType: file.type,
  };
}

/**
 * Counts all active DB references to an uploaded URL before deleting any stored file,
 * ensuring shared assets are never unlinked while another place, destination, tour, or post still uses them.
 */
export function countUrlReferences(db: DatabaseSync, url: string): number {
  if (!url) return 0;
  const pattern = `%${url}%`;

  const row = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM place_images WHERE image_url = ? OR thumbnail_url = ?) +
        (SELECT COUNT(*) FROM place_content_sections WHERE image_url = ?) +
        (SELECT COUNT(*) FROM places WHERE featured_image = ? OR gallery_json LIKE ?) +
        (SELECT COUNT(*) FROM destinations WHERE image = ? OR gallery_json LIKE ?) +
        (SELECT COUNT(*) FROM hotels WHERE image = ?) +
        (SELECT COUNT(*) FROM tours WHERE image = ? OR gallery_json LIKE ?) +
        (SELECT COUNT(*) FROM blog_posts WHERE featured_image = ?) +
        (SELECT COUNT(*) FROM reviews WHERE avatar = ?) +
        (SELECT COUNT(*) FROM website_settings WHERE value_json LIKE ?) AS refs`
    )
    .get(
      url,
      url,
      url,
      url,
      pattern,
      url,
      pattern,
      url,
      url,
      pattern,
      url,
      url,
      pattern
    ) as { refs: number } | undefined;

  return Number(row?.refs ?? 0);
}

/**
 * Safely deletes a file inside `public/uploads/` and its `media` row ONLY when zero DB records reference it.
 */
export function safeDeleteUnreferencedUpload(
  db: DatabaseSync,
  fileUrl: string | null | undefined
): boolean {
  if (!fileUrl || !fileUrl.startsWith("/uploads/")) return false;
  const refs = countUrlReferences(db, fileUrl);
  if (refs > 0) return false;

  const normalized = path.normalize(fileUrl).replace(/^(\.\.(\/|\\|$))+/, "");
  const absPath = path.join(process.cwd(), "public", normalized);
  const uploadsRoot = path.join(process.cwd(), "public", "uploads");
  if (!absPath.startsWith(uploadsRoot)) return false;

  try {
    if (fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
    db.prepare(`DELETE FROM media WHERE url = ?`).run(fileUrl);
    return true;
  } catch (err) {
    console.warn("[safeDeleteUnreferencedUpload] failed:", err);
    return false;
  }
}

/**
 * Keeps `places.featured_image` and `places.gallery_json` synchronized with `place_images`.
 */
export function syncPlaceImageColumns(db: DatabaseSync, placeId: string): void {
  const rows = db
    .prepare(
      `SELECT id, image_url, is_cover, display_order FROM place_images WHERE place_id = ? ORDER BY display_order ASC, created_at ASC`
    )
    .all(placeId) as Array<{
    id: string;
    image_url: string;
    is_cover: number;
    display_order: number;
  }>;

  if (rows.length === 0) {
    const destRow = db
      .prepare(
        `SELECT d.image FROM places p LEFT JOIN destinations d ON d.id = p.destination_id WHERE p.id = ?`
      )
      .get(placeId) as { image?: string | null } | undefined;
    const fallback = destRow?.image || "/images/dest-hunza.jpg";
    db.prepare(
      `UPDATE places SET featured_image = ?, gallery_json = ? WHERE id = ?`
    ).run(fallback, JSON.stringify([]), placeId);
    return;
  }

  let coverRow = rows.find((r) => Number(r.is_cover) === 1);
  if (!coverRow) {
    coverRow = rows[0];
    db.prepare(`UPDATE place_images SET is_cover = 1 WHERE id = ?`).run(coverRow.id);
  }

  const galleryUrls = rows.map((r) => r.image_url);
  db.prepare(
    `UPDATE places SET featured_image = ?, gallery_json = ?, updated_at = ? WHERE id = ?`
  ).run(
    coverRow.image_url,
    JSON.stringify(galleryUrls),
    new Date().toISOString(),
    placeId
  );
}
