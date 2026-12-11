import crypto from "node:crypto";
import type { PgDb } from "@/lib/db";
import { isValidUuid, sanitizeSlug, sanitizeText, verifyFileMagicBytes } from "@/lib/security";
import {
  getMediaBucketName,
  getReceiptsBucketName,
  getSupabaseAdmin,
  isSupabaseStorageConfigured,
} from "@/lib/supabase";

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function extForMime(mime: string): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "application/pdf") return "pdf";
  return "jpg";
}

export async function uploadToMediaBucket(options: {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
  folder?: string;
}): Promise<{ fileName: string; objectPath: string; publicUrl: string }> {
  const folder = sanitizeSlug(options.folder || "uploads") || "uploads";
  const ext = extForMime(options.mimeType);
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const objectPath = `${folder}/${fileName}`;

  const supabase = getSupabaseAdmin();
  const bucket = getMediaBucketName();

  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, options.buffer, {
      contentType: options.mimeType,
      upsert: false,
      cacheControl: "31536000",
    });

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  if (!data?.publicUrl) {
    throw new Error("Failed to resolve public URL from Supabase Storage.");
  }

  return {
    fileName,
    objectPath,
    publicUrl: data.publicUrl,
  };
}

export async function saveUploadedImageFile(options: {
  db: PgDb;
  file: File;
  folder?: string;
  altText?: string;
  uploadedBy?: string;
  allowedMime?: Set<string>;
  insertMediaRow?: boolean;
}): Promise<{
  id: string;
  url: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
}> {
  const { db, file } = options;
  const allowed = options.allowedMime ?? ALLOWED_IMAGE_MIME;

  if (!allowed.has(file.type)) {
    throw new Error("Unsupported file format. Allowed: JPEG, PNG, WebP.");
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error("File size must be between 1 byte and 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyFileMagicBytes(buffer, file.type)) {
    throw new Error("Uploaded file content does not match declared file format.");
  }

  const folder = sanitizeSlug(options.folder || "places") || "places";
  const { fileName, publicUrl } = await uploadToMediaBucket({
    buffer,
    mimeType: file.type,
    originalName: file.name,
    folder,
  });

  const id = crypto.randomUUID();
  if (options.insertMediaRow !== false) {
    const now = new Date().toISOString();
    const altText = sanitizeText(options.altText || file.name, 200);
    const uploadedBy = isValidUuid(options.uploadedBy) ? options.uploadedBy : null;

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
        uploadedBy,
        now,
      ]
    );
  }

  return {
    id,
    url: publicUrl,
    fileName,
    sizeBytes: file.size,
    mimeType: file.type,
  };
}

export async function uploadPrivateReceiptFile(options: {
  buffer: Buffer;
  mimeType: string;
}): Promise<{ storedRef: string; signedUrl: string | null }> {
  const ext = extForMime(options.mimeType);
  const objectPath = `receipts/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

  const supabase = getSupabaseAdmin();
  const bucket = getReceiptsBucketName();

  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, options.buffer, {
      contentType: options.mimeType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Receipt upload failed: ${error.message}`);
  }

  const { data: signed } = await supabase.storage
    .from(bucket)
    .createSignedUrl(objectPath, 3600);

  return {
    storedRef: `sb-receipt://${objectPath}`,
    signedUrl: signed?.signedUrl ?? null,
  };
}

export async function resolveReceiptProofUrl(
  rawProofUrl: string | null | undefined
): Promise<string | null> {
  if (!rawProofUrl) return null;
  if (!rawProofUrl.startsWith("sb-receipt://")) {
    return rawProofUrl;
  }
  if (!isSupabaseStorageConfigured()) {
    return null;
  }
  const objectPath = rawProofUrl.slice("sb-receipt://".length);
  if (!objectPath) return null;
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(getReceiptsBucketName())
      .createSignedUrl(objectPath, 3600);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}

/**
 * Counts all active DB references to an uploaded URL before deleting any stored file,
 * ensuring shared assets are never unlinked while another place, destination, tour, or post still uses them.
 */
export async function countUrlReferences(
  db: PgDb,
  url: string
): Promise<number> {
  if (!url) return 0;
  const pattern = `%${url}%`;

  const row = await db.queryOne<{ refs: number }>(
    `SELECT (
      (SELECT COUNT(*)::int FROM public.place_images WHERE image_url = $1 OR thumbnail_url = $1) +
      (SELECT COUNT(*)::int FROM public.place_content_sections WHERE image_url = $1) +
      (SELECT COUNT(*)::int FROM public.places WHERE featured_image = $1 OR gallery_json::text ILIKE $2) +
      (SELECT COUNT(*)::int FROM public.destinations WHERE image = $1 OR gallery_json::text ILIKE $2) +
      (SELECT COUNT(*)::int FROM public.hotels WHERE image = $1) +
      (SELECT COUNT(*)::int FROM public.tours WHERE image = $1 OR gallery_json::text ILIKE $2) +
      (SELECT COUNT(*)::int FROM public.blog_posts WHERE featured_image = $1) +
      (SELECT COUNT(*)::int FROM public.reviews WHERE avatar = $1) +
      (SELECT COUNT(*)::int FROM public.website_settings WHERE value_json::text ILIKE $2)
    )::int AS refs`,
    [url, pattern]
  );

  return Number(row?.refs ?? 0);
}

function extractStoragePathFromPublicUrl(url: string, bucket: string): string | null {
  try {
    const parsed = new URL(url);
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
  } catch {
    return null;
  }
}

/**
 * Safely deletes a file from Supabase Storage and its `media` row ONLY when zero DB records reference it.
 */
export async function safeDeleteUnreferencedUpload(
  db: PgDb,
  fileUrl: string | null | undefined
): Promise<boolean> {
  if (!fileUrl) return false;
  const bucket = getMediaBucketName();
  const objectPath = extractStoragePathFromPublicUrl(fileUrl, bucket);
  if (!objectPath) return false;

  const refs = await countUrlReferences(db, fileUrl);
  if (refs > 0) return false;

  try {
    if (isSupabaseStorageConfigured()) {
      const supabase = getSupabaseAdmin();
      await supabase.storage.from(bucket).remove([objectPath]);
    }
    await db.execute(`DELETE FROM public.media WHERE url = $1`, [fileUrl]);
    return true;
  } catch (err) {
    console.warn("[safeDeleteUnreferencedUpload] failed:", err);
    return false;
  }
}

/**
 * Keeps `places.featured_image` and `places.gallery_json` synchronized with `place_images`.
 */
export async function syncPlaceImageColumns(
  db: PgDb,
  placeId: string
): Promise<void> {
  const rows = await db.query<{
    id: string;
    image_url: string;
    is_cover: boolean;
    display_order: number;
  }>(
    `SELECT id, image_url, is_cover, display_order
     FROM public.place_images
     WHERE place_id = $1
     ORDER BY display_order ASC, created_at ASC`,
    [placeId]
  );

  if (rows.length === 0) {
    const destRow = await db.queryOne<{ image: string | null }>(
      `SELECT d.image
       FROM public.places p
       LEFT JOIN public.destinations d ON d.id = p.destination_id
       WHERE p.id = $1`,
      [placeId]
    );
    const fallback = destRow?.image || "/images/dest-hunza.jpg";
    await db.execute(
      `UPDATE public.places SET featured_image = $1, gallery_json = $2::jsonb WHERE id = $3`,
      [fallback, JSON.stringify([]), placeId]
    );
    return;
  }

  let coverRow = rows.find((r) => Boolean(r.is_cover));
  if (!coverRow) {
    coverRow = rows[0];
    await db.execute(
      `UPDATE public.place_images SET is_cover = TRUE WHERE id = $1`,
      [coverRow.id]
    );
  }

  const galleryUrls = rows.map((r) => r.image_url);
  await db.execute(
    `UPDATE public.places SET featured_image = $1, gallery_json = $2::jsonb, updated_at = $3 WHERE id = $4`,
    [
      coverRow.image_url,
      JSON.stringify(galleryUrls),
      new Date().toISOString(),
      placeId,
    ]
  );
}
