import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  safeDeleteUnreferencedUpload,
  saveUploadedImageFile,
  syncPlaceImageColumns,
} from "@/lib/mediaStorage";
import { getLivePlaceById } from "@/lib/publicData";
import { revalidateDestinationCache } from "@/lib/revalidateCache";
import { isValidUuid, sanitizeText, sanitizeUrl } from "@/lib/security";

async function getPlaceContext(placeId: string) {
  const db = await getDb();
  if (!isValidUuid(placeId)) {
    return { db, place: undefined };
  }
  const row = await db.queryOne<{
    id: string;
    name: string;
    slug: string;
    dest_slug: string | null;
  }>(
    `SELECT p.id, p.name, p.slug, d.slug AS dest_slug
     FROM public.places p
     LEFT JOIN public.destinations d ON d.id = p.destination_id
     WHERE p.id = $1`,
    [placeId]
  );
  return { db, place: row };
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  const { id: placeId } = await context.params;
  const { db, place } = await getPlaceContext(placeId);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const contentType = request.headers.get("content-type") || "";
  const now = new Date().toISOString();

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart form data" },
        { status: 400 }
      );
    }

    const files = formData
      .getAll("files")
      .concat(formData.getAll("file"))
      .filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please attach at least one valid image file." },
        { status: 400 }
      );
    }

    const replaceImageId = sanitizeText(formData.get("replaceImageId"), 80);
    const caption = sanitizeText(formData.get("caption"), 250);
    const altText = sanitizeText(formData.get("altText"), 200);
    const makeCover = String(formData.get("isCover") || "") === "true";

    try {
      if (replaceImageId) {
        if (!isValidUuid(replaceImageId)) {
          return NextResponse.json(
            { error: "Target image record not found." },
            { status: 404 }
          );
        }
        const target = await db.queryOne<{
          id: string;
          image_url: string;
          thumbnail_url: string | null;
          is_cover: boolean;
        }>(
          `SELECT * FROM public.place_images WHERE id = $1 AND place_id = $2`,
          [replaceImageId, placeId]
        );
        if (!target) {
          return NextResponse.json(
            { error: "Target image record not found." },
            { status: 404 }
          );
        }

        const saved = await saveUploadedImageFile({
          db,
          file: files[0],
          folder: "places",
          altText: altText || `${place.name} — ExploreGB`,
          uploadedBy: auth.admin.id,
        });

        const oldUrl = target.image_url;
        const oldThumb = target.thumbnail_url;

        await db.execute(
          `UPDATE public.place_images
           SET image_url = $1, thumbnail_url = $2, alt_text = COALESCE(NULLIF($3, ''), alt_text)
           WHERE id = $4 AND place_id = $5`,
          [saved.url, saved.url, altText, replaceImageId, placeId]
        );

        if (oldUrl && oldUrl !== saved.url) {
          await db.execute(
            `UPDATE public.place_content_sections SET image_url = $1 WHERE place_id = $2 AND image_url = $3`,
            [saved.url, placeId, oldUrl]
          );
        }

        await syncPlaceImageColumns(db, placeId);

        if (oldUrl && oldUrl !== saved.url) {
          await safeDeleteUnreferencedUpload(db, oldUrl);
        }
        if (oldThumb && oldThumb !== oldUrl && oldThumb !== saved.url) {
          await safeDeleteUnreferencedUpload(db, oldThumb);
        }

        await recordAuditLog({
          adminId: auth.admin.id,
          adminEmail: auth.admin.email,
          action: "REPLACE_PLACE_IMAGE",
          resourceType: "place_image",
          resourceId: replaceImageId,
          details: { placeId, oldUrl, newUrl: saved.url },
          request,
        });
      } else {
        const maxOrderRow = await db.queryOne<{ max_order: number }>(
          `SELECT COALESCE(MAX(display_order), -1)::int AS max_order FROM public.place_images WHERE place_id = $1`,
          [placeId]
        );
        let nextOrder = Number(maxOrderRow?.max_order ?? -1) + 1;

        const existingCover = await db.queryOne(
          `SELECT id FROM public.place_images WHERE place_id = $1 AND is_cover = TRUE`,
          [placeId]
        );

        if (makeCover) {
          await db.execute(
            `UPDATE public.place_images SET is_cover = FALSE WHERE place_id = $1`,
            [placeId]
          );
        }

        for (let i = 0; i < files.length; i++) {
          const saved = await saveUploadedImageFile({
            db,
            file: files[i],
            folder: "places",
            altText: altText || `${place.name} photo`,
            uploadedBy: auth.admin.id,
          });
          const isCover =
            (makeCover && i === 0) || (!existingCover && !makeCover && i === 0);
          await db.execute(
            `INSERT INTO public.place_images (
              id, place_id, image_url, thumbnail_url, caption, alt_text, is_cover, display_order, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              crypto.randomUUID(),
              placeId,
              saved.url,
              saved.url,
              caption || `${place.name}`,
              altText || `${place.name} gallery photo`,
              isCover,
              nextOrder++,
              now,
            ]
          );
        }

        await syncPlaceImageColumns(db, placeId);

        await recordAuditLog({
          adminId: auth.admin.id,
          adminEmail: auth.admin.email,
          action: "UPLOAD_PLACE_IMAGES",
          resourceType: "place",
          resourceId: placeId,
          details: { count: files.length },
          request,
        });
      }
    } catch (err) {
      return NextResponse.json(
        {
          error: err instanceof Error ? err.message : "Image upload failed.",
        },
        { status: 400 }
      );
    }
  } else {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    const imageUrl = sanitizeUrl(body.imageUrl);
    if (!imageUrl) {
      return NextResponse.json(
        { error: "Valid imageUrl is required." },
        { status: 400 }
      );
    }

    const caption = sanitizeText(body.caption, 250);
    const altText = sanitizeText(body.altText, 200) || `${place.name} view`;
    const makeCover = Boolean(body.isCover);

    if (makeCover) {
      await db.execute(
        `UPDATE public.place_images SET is_cover = FALSE WHERE place_id = $1`,
        [placeId]
      );
    }

    const existingCover = await db.queryOne(
      `SELECT id FROM public.place_images WHERE place_id = $1 AND is_cover = TRUE`,
      [placeId]
    );

    const maxOrderRow = await db.queryOne<{ max_order: number }>(
      `SELECT COALESCE(MAX(display_order), -1)::int AS max_order FROM public.place_images WHERE place_id = $1`,
      [placeId]
    );

    await db.execute(
      `INSERT INTO public.place_images (
        id, place_id, image_url, thumbnail_url, caption, alt_text, is_cover, display_order, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        crypto.randomUUID(),
        placeId,
        imageUrl,
        imageUrl,
        caption || `${place.name}`,
        altText,
        makeCover || !existingCover,
        Number(maxOrderRow?.max_order ?? -1) + 1,
        now,
      ]
    );

    await syncPlaceImageColumns(db, placeId);
  }

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = await getLivePlaceById(placeId);
  return NextResponse.json(
    { ok: true, images: updated?.images ?? [], place: updated },
    { status: 201 }
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  const { id: placeId } = await context.params;
  const { db, place } = await getPlaceContext(placeId);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (Array.isArray(body.orderedIds)) {
    for (let index = 0; index < body.orderedIds.length; index++) {
      const imgId = body.orderedIds[index];
      if (isValidUuid(imgId)) {
        await db.execute(
          `UPDATE public.place_images SET display_order = $1 WHERE id = $2 AND place_id = $3`,
          [index, imgId, placeId]
        );
      }
    }
  }

  if (typeof body.setCoverImageId === "string" && body.setCoverImageId) {
    if (!isValidUuid(body.setCoverImageId)) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }
    const coverTarget = await db.queryOne(
      `SELECT id FROM public.place_images WHERE id = $1 AND place_id = $2`,
      [body.setCoverImageId, placeId]
    );
    if (!coverTarget) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }
    await db.execute(
      `UPDATE public.place_images SET is_cover = FALSE WHERE place_id = $1`,
      [placeId]
    );
    await db.execute(
      `UPDATE public.place_images SET is_cover = TRUE WHERE id = $1 AND place_id = $2`,
      [body.setCoverImageId, placeId]
    );
  }

  if (typeof body.imageId === "string" && body.imageId) {
    if (!isValidUuid(body.imageId)) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }
    const existing = await db.queryOne<Record<string, unknown>>(
      `SELECT * FROM public.place_images WHERE id = $1 AND place_id = $2`,
      [body.imageId, placeId]
    );
    if (!existing) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }
    const caption =
      body.caption !== undefined
        ? sanitizeText(body.caption, 250)
        : String(existing.caption || "");
    const altText =
      body.altText !== undefined
        ? sanitizeText(body.altText, 200)
        : String(existing.alt_text || "");
    await db.execute(
      `UPDATE public.place_images SET caption = $1, alt_text = $2 WHERE id = $3 AND place_id = $4`,
      [caption, altText, body.imageId, placeId]
    );
  }

  await syncPlaceImageColumns(db, placeId);
  revalidateDestinationCache(place.dest_slug, place.slug);

  const updated = await getLivePlaceById(placeId);
  return NextResponse.json({
    ok: true,
    images: updated?.images ?? [],
    place: updated,
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  const { id: placeId } = await context.params;
  const { db, place } = await getPlaceContext(placeId);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const imageId = sanitizeText(request.nextUrl.searchParams.get("imageId"), 80);
  if (!isValidUuid(imageId)) {
    return NextResponse.json({ error: "imageId required" }, { status: 400 });
  }

  const target = await db.queryOne<{
    id: string;
    image_url: string;
    thumbnail_url: string | null;
  }>(`SELECT * FROM public.place_images WHERE id = $1 AND place_id = $2`, [
    imageId,
    placeId,
  ]);
  if (!target) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  await db.execute(
    `DELETE FROM public.place_images WHERE id = $1 AND place_id = $2`,
    [imageId, placeId]
  );

  const remaining = await db.query<{ id: string }>(
    `SELECT id FROM public.place_images WHERE place_id = $1 ORDER BY display_order ASC, created_at ASC`,
    [placeId]
  );
  for (let idx = 0; idx < remaining.length; idx++) {
    await db.execute(
      `UPDATE public.place_images SET display_order = $1 WHERE id = $2`,
      [idx, remaining[idx].id]
    );
  }

  await syncPlaceImageColumns(db, placeId);

  await safeDeleteUnreferencedUpload(db, target.image_url);
  if (target.thumbnail_url && target.thumbnail_url !== target.image_url) {
    await safeDeleteUnreferencedUpload(db, target.thumbnail_url);
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_PLACE_IMAGE",
    resourceType: "place_image",
    resourceId: imageId,
    details: { placeId, imageUrl: target.image_url },
    request,
  });

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = await getLivePlaceById(placeId);
  return NextResponse.json({
    ok: true,
    images: updated?.images ?? [],
    place: updated,
  });
}
