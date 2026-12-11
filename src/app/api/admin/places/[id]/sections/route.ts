import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { safeDeleteUnreferencedUpload } from "@/lib/mediaStorage";
import { getLivePlaceById } from "@/lib/publicData";
import { revalidateDestinationCache } from "@/lib/revalidateCache";
import { sanitizeRichText, sanitizeText, sanitizeUrl } from "@/lib/security";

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

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const heading = sanitizeText(body.heading, 180);
  const content = sanitizeRichText(body.content, 20000);
  if (!heading || !content) {
    return NextResponse.json(
      { error: "Section heading and content are required." },
      { status: 400 }
    );
  }

  const maxOrderRow = db
    .prepare(
      `SELECT COALESCE(MAX(section_order), -1) AS max_order FROM place_content_sections WHERE place_id = ?`
    )
    .get(placeId) as { max_order: number };
  const sectionOrder =
    body.sectionOrder !== undefined && Number.isFinite(Number(body.sectionOrder))
      ? Number(body.sectionOrder)
      : Number(maxOrderRow.max_order) + 1;

  const imageUrl = sanitizeUrl(body.imageUrl) || null;
  const imageCaption = sanitizeText(body.imageCaption, 250) || null;

  const secId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO place_content_sections (
      id, place_id, heading, content, image_url, image_caption, section_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    secId,
    placeId,
    heading,
    content,
    imageUrl,
    imageCaption,
    sectionOrder,
    now,
    now
  );

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_PLACE_SECTION",
    resourceType: "place_content_section",
    resourceId: secId,
    details: { placeId, heading },
    request,
  });

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = getLivePlaceById(placeId);
  return NextResponse.json(
    { ok: true, id: secId, sections: updated?.sections ?? [], place: updated },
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

  const now = new Date().toISOString();

  if (Array.isArray(body.orderedIds)) {
    const upd = db.prepare(
      `UPDATE place_content_sections SET section_order = ?, updated_at = ? WHERE id = ? AND place_id = ?`
    );
    body.orderedIds.forEach((secId, index) => {
      if (typeof secId === "string" && secId) {
        upd.run(index, now, secId, placeId);
      }
    });
  }

  if (typeof body.sectionId === "string" && body.sectionId) {
    const existing = db
      .prepare(
        `SELECT * FROM place_content_sections WHERE id = ? AND place_id = ?`
      )
      .get(body.sectionId, placeId) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Section not found" }, { status: 404 });
    }

    const heading =
      body.heading !== undefined
        ? sanitizeText(body.heading, 180)
        : String(existing.heading);
    const content =
      body.content !== undefined
        ? sanitizeRichText(body.content, 20000)
        : String(existing.content);
    const oldImg = existing.image_url ? String(existing.image_url) : null;
    const nextImg =
      body.imageUrl !== undefined
        ? sanitizeUrl(body.imageUrl) || null
        : oldImg;
    const imageCaption =
      body.imageCaption !== undefined
        ? sanitizeText(body.imageCaption, 250) || null
        : existing.image_caption
          ? String(existing.image_caption)
          : null;

    if (!heading || !content) {
      return NextResponse.json(
        { error: "Heading and content cannot be empty." },
        { status: 400 }
      );
    }

    db.prepare(
      `UPDATE place_content_sections
       SET heading = ?, content = ?, image_url = ?, image_caption = ?, updated_at = ?
       WHERE id = ? AND place_id = ?`
    ).run(heading, content, nextImg, imageCaption, now, body.sectionId, placeId);

    if (oldImg && oldImg !== nextImg) {
      safeDeleteUnreferencedUpload(db, oldImg);
    }
  }

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = getLivePlaceById(placeId);
  return NextResponse.json({
    ok: true,
    sections: updated?.sections ?? [],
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
  const { db, place } = getPlaceContext(placeId);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const sectionId = sanitizeText(request.nextUrl.searchParams.get("sectionId"), 80);
  if (!sectionId) {
    return NextResponse.json({ error: "sectionId required" }, { status: 400 });
  }

  const target = db
    .prepare(
      `SELECT id, heading, image_url FROM place_content_sections WHERE id = ? AND place_id = ?`
    )
    .get(sectionId, placeId) as
    | { id: string; heading: string; image_url: string | null }
    | undefined;
  if (!target) {
    return NextResponse.json({ error: "Section not found" }, { status: 404 });
  }

  db.prepare(
    `DELETE FROM place_content_sections WHERE id = ? AND place_id = ?`
  ).run(sectionId, placeId);

  if (target.image_url) {
    safeDeleteUnreferencedUpload(db, target.image_url);
  }

  const remaining = db
    .prepare(
      `SELECT id FROM place_content_sections WHERE place_id = ? ORDER BY section_order ASC, created_at ASC`
    )
    .all(placeId) as Array<{ id: string }>;
  const updOrder = db.prepare(
    `UPDATE place_content_sections SET section_order = ? WHERE id = ?`
  );
  remaining.forEach((row, idx) => updOrder.run(idx, row.id));

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_PLACE_SECTION",
    resourceType: "place_content_section",
    resourceId: sectionId,
    details: { placeId, heading: target.heading },
    request,
  });

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = getLivePlaceById(placeId);
  return NextResponse.json({
    ok: true,
    sections: updated?.sections ?? [],
    place: updated,
  });
}
