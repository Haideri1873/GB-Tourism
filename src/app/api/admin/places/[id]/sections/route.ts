import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { safeDeleteUnreferencedUpload } from "@/lib/mediaStorage";
import { getLivePlaceById } from "@/lib/publicData";
import { revalidateDestinationCache } from "@/lib/revalidateCache";
import {
  isValidUuid,
  sanitizeRichText,
  sanitizeText,
  sanitizeUrl,
} from "@/lib/security";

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

  const maxOrderRow = await db.queryOne<{ max_order: number }>(
    `SELECT COALESCE(MAX(section_order), -1)::int AS max_order FROM public.place_content_sections WHERE place_id = $1`,
    [placeId]
  );
  const sectionOrder =
    body.sectionOrder !== undefined && Number.isFinite(Number(body.sectionOrder))
      ? Number(body.sectionOrder)
      : Number(maxOrderRow?.max_order ?? -1) + 1;

  const imageUrl = sanitizeUrl(body.imageUrl) || null;
  const imageCaption = sanitizeText(body.imageCaption, 250) || null;

  const secId = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.execute(
    `INSERT INTO public.place_content_sections (
      id, place_id, heading, content, image_url, image_caption, section_order, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      secId,
      placeId,
      heading,
      content,
      imageUrl,
      imageCaption,
      sectionOrder,
      now,
      now,
    ]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_PLACE_SECTION",
    resourceType: "place_content_section",
    resourceId: secId,
    details: { placeId, heading },
    request,
  });

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = await getLivePlaceById(placeId);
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

  const now = new Date().toISOString();

  if (Array.isArray(body.orderedIds)) {
    for (let index = 0; index < body.orderedIds.length; index++) {
      const secId = body.orderedIds[index];
      if (isValidUuid(secId)) {
        await db.execute(
          `UPDATE public.place_content_sections SET section_order = $1, updated_at = $2 WHERE id = $3 AND place_id = $4`,
          [index, now, secId, placeId]
        );
      }
    }
  }

  if (typeof body.sectionId === "string" && body.sectionId) {
    if (!isValidUuid(body.sectionId)) {
      return NextResponse.json({ error: "Section not found" }, { status: 404 });
    }
    const existing = await db.queryOne<Record<string, unknown>>(
      `SELECT * FROM public.place_content_sections WHERE id = $1 AND place_id = $2`,
      [body.sectionId, placeId]
    );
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

    await db.execute(
      `UPDATE public.place_content_sections
       SET heading = $1, content = $2, image_url = $3, image_caption = $4, updated_at = $5
       WHERE id = $6 AND place_id = $7`,
      [heading, content, nextImg, imageCaption, now, body.sectionId, placeId]
    );

    if (oldImg && oldImg !== nextImg) {
      await safeDeleteUnreferencedUpload(db, oldImg);
    }
  }

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = await getLivePlaceById(placeId);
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
  const { db, place } = await getPlaceContext(placeId);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const sectionId = sanitizeText(
    request.nextUrl.searchParams.get("sectionId"),
    80
  );
  if (!isValidUuid(sectionId)) {
    return NextResponse.json({ error: "sectionId required" }, { status: 400 });
  }

  const target = await db.queryOne<{
    id: string;
    heading: string;
    image_url: string | null;
  }>(
    `SELECT id, heading, image_url FROM public.place_content_sections WHERE id = $1 AND place_id = $2`,
    [sectionId, placeId]
  );
  if (!target) {
    return NextResponse.json({ error: "Section not found" }, { status: 404 });
  }

  await db.execute(
    `DELETE FROM public.place_content_sections WHERE id = $1 AND place_id = $2`,
    [sectionId, placeId]
  );

  if (target.image_url) {
    await safeDeleteUnreferencedUpload(db, target.image_url);
  }

  const remaining = await db.query<{ id: string }>(
    `SELECT id FROM public.place_content_sections WHERE place_id = $1 ORDER BY section_order ASC, created_at ASC`,
    [placeId]
  );
  for (let idx = 0; idx < remaining.length; idx++) {
    await db.execute(
      `UPDATE public.place_content_sections SET section_order = $1 WHERE id = $2`,
      [idx, remaining[idx].id]
    );
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_PLACE_SECTION",
    resourceType: "place_content_section",
    resourceId: sectionId,
    details: { placeId, heading: target.heading },
    request,
  });

  revalidateDestinationCache(place.dest_slug, place.slug);
  const updated = await getLivePlaceById(placeId);
  return NextResponse.json({
    ok: true,
    sections: updated?.sections ?? [],
    place: updated,
  });
}
