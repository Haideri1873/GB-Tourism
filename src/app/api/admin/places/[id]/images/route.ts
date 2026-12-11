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
import { sanitizeText, sanitizeUrl } from "@/lib/security";

function getPlaceContext(placeId: string) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.id, p.name, p.slug, d.slug AS dest_slug
       FROM places p
       LEFT JOIN destinations d ON d.id = p.destination_id
       WHERE p.id = ?`
    )
    .get(placeId) as
    | { id: string; name: string; slug: string; dest_slug: string | null }
    | undefined;
  return { db, place: row };
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  const { id: placeId } = await context.params;
  const { db, place } = getPlaceContext(placeId);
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
        const target = db
          .prepare(
            `SELECT * FROM place_images WHERE id = ? AND place_id = ?`
          )
          .get(replaceImageId, placeId) as
          | { id: string; image_url: string; thumbnail_url: string | null; is_cover: number }
          | undefined;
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

        db.prepare(
          `UPDATE place_images
           SET image_url = ?, thumbnail_url = ?, alt_text = COALESCE(NULLIF(?, ''), alt_text)
           WHERE id = ? AND place_id = ?`
        ).run(saved.url, saved.url, altText, replaceImageId, placeId);

        if (oldUrl && oldUrl !== saved.url) {
          db.prepare(
            `UPDATE place_content_sections SET image_url = ? WHERE place_id = ? AND image_url = ?`
          ).run(saved.url, placeId, oldUrl);
        }

        syncPlaceImageColumns(db, placeId);

        if (oldUrl && oldUrl !== saved.url) {
          safeDeleteUnreferencedUpload(db, oldUrl);
        }
        if (oldThumb && oldThumb !== oldUrl && oldThumb !== saved.url) {
          safeDeleteUnreferencedUpload(db, oldThumb);
        }

        recordAuditLog({
          adminId: auth.admin.id,
          adminEmail: auth.admin.email,
          action: "REPLACE_PLACE_IMAGE",
          resourceType: "place_image",
          resourceId: replaceImageId,
          details: { placeId, oldUrl, newUrl: saved.url },
          request,
        });
      } else {
        const maxOrderRow = db
          .prepare(
            `SELECT COALESCE(MAX(display_order), -1) AS max_order FROM place_images WHERE place_id = ?`
          )
          .get(placeId) as { max_order: number };
        let nextOrder = Number(maxOrderRow.max_order) + 1;

        const existingCover = db
          .prepare(
            `SELECT id FROM place_images WHERE place_id = ? AND is_cover = 1`
          )
          .get(placeId);

        if (makeCover) {
          db.prepare(`UPDATE place_images SET is_cover = 0 WHERE place_id = ?`).run(
            placeId
          );
        }

        const insImg = db.prepare(
          `INSERT INTO place_images (
            id, place_id, image_url, thumbnail_url, caption, alt_text, is_cover, display_order, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );

        for (let i = 0; i < files.length; i++) {
          const saved = await saveUploadedImageFile({
            db,
            file: files[i],
            folder: "places",
            altText: altText || `${place.name} photo`,
            uploadedBy: auth.admin.id,
          });
          const isCover =
            (makeCover && i === 0) || (!existingCover && !makeCover && i === 0)
              ? 1
              : 0;
          insImg.run(
            crypto.randomUUID(),
            placeId,
            saved.url,
            saved.url,
            caption || `${place.name}`,
            altText || `${place.name} gallery photo`,
            isCover,
            nextOrder++,
            now
          );
        }

        syncPlaceImageColumns(db, placeId);

        recordAuditLog({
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
          error:
            err instanceof Error ? err.message : "Image upload failed.",
        },
        { status: 400 }
      );
    }
  } else {
    // JSON URL addition
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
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
      db.prepare(`UPDATE place_images SET is_cover = 0 WHERE place_id = ?`).run(
        placeId
      );
    }

    const existingCover = db
      .prepare(`SELECT id FROM place_images WHERE place_id = ? AND is_cover = 1`)
      .get(placeId);

    const maxOrderRow = db
      .prepare(
        `SELECT COALESCE(MAX(display_order), -1) AS max_order FROM place_images WHERE place_id = ?`
      )
      .get(placeId) as { max_order: number };

    db.prepare(
      `INSERT INTO place_images (
        id, place_id, image_url, thumbnail_url, caption, alt_text, is_cover, display_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      placeId,
      imageUrl,
      imageUrl,
      caption || `${place.name}`,
      altText,
      makeCover || !existingCover ? 1 : 0,
      Number(maxOrderRow.max_order) + 1,
      now
    );

    syncPlaceImageColumns(db, placeId);
  }

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = getLivePlaceById(placeId);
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
  const { db, place } = getPlaceContext(placeId);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Reorder gallery images cleanly
  if (Array.isArray(body.orderedIds)) {
    const upd = db.prepare(
      `UPDATE place_images SET display_order = ? WHERE id = ? AND place_id = ?`
    );
    body.orderedIds.forEach((imgId, index) => {
      if (typeof imgId === "string" && imgId) {
        upd.run(index, imgId, placeId);
      }
    });
  }

  // Set featured / main cover image
  if (typeof body.setCoverImageId === "string" && body.setCoverImageId) {
    const coverTarget = db
      .prepare(`SELECT id FROM place_images WHERE id = ? AND place_id = ?`)
      .get(body.setCoverImageId, placeId);
    if (!coverTarget) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }
    db.prepare(`UPDATE place_images SET is_cover = 0 WHERE place_id = ?`).run(
      placeId
    );
    db.prepare(
      `UPDATE place_images SET is_cover = 1 WHERE id = ? AND place_id = ?`
    ).run(body.setCoverImageId, placeId);
  }

  // Update metadata (caption / alt_text) for a single image
  if (typeof body.imageId === "string" && body.imageId) {
    const existing = db
      .prepare(`SELECT * FROM place_images WHERE id = ? AND place_id = ?`)
      .get(body.imageId, placeId) as Record<string, unknown> | undefined;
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
    db.prepare(
      `UPDATE place_images SET caption = ?, alt_text = ? WHERE id = ? AND place_id = ?`
    ).run(caption, altText, body.imageId, placeId);
  }

  syncPlaceImageColumns(db, placeId);
  revalidateDestinationCache(place.dest_slug, place.slug);

  const updated = getLivePlaceById(placeId);
  return NextResponse.json({ ok: true, images: updated?.images ?? [], place: updated });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  const { id: placeId } = await context.params;
  const { db, place } = getPlaceContext(placeId);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const imageId = sanitizeText(request.nextUrl.searchParams.get("imageId"), 80);
  if (!imageId) {
    return NextResponse.json({ error: "imageId required" }, { status: 400 });
  }

  const target = db
    .prepare(`SELECT * FROM place_images WHERE id = ? AND place_id = ?`)
    .get(imageId, placeId) as
    | { id: string; image_url: string; thumbnail_url: string | null }
    | undefined;
  if (!target) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  db.prepare(`DELETE FROM place_images WHERE id = ? AND place_id = ?`).run(
    imageId,
    placeId
  );

  // Re-index remaining display orders
  const remaining = db
    .prepare(
      `SELECT id FROM place_images WHERE place_id = ? ORDER BY display_order ASC, created_at ASC`
    )
    .all(placeId) as Array<{ id: string }>;
  const updOrder = db.prepare(
    `UPDATE place_images SET display_order = ? WHERE id = ?`
  );
  remaining.forEach((row, idx) => updOrder.run(idx, row.id));

  syncPlaceImageColumns(db, placeId);

  // Remove stored upload file ONLY if zero other records still reference it
  safeDeleteUnreferencedUpload(db, target.image_url);
  if (target.thumbnail_url && target.thumbnail_url !== target.image_url) {
    safeDeleteUnreferencedUpload(db, target.thumbnail_url);
  }

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_PLACE_IMAGE",
    resourceType: "place_image",
    resourceId: imageId,
    details: { placeId, imageUrl: target.image_url },
    request,
  });

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = getLivePlaceById(placeId);
  return NextResponse.json({ ok: true, images: updated?.images ?? [], place: updated });
}
