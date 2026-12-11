import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getLiveDestinations } from "@/lib/publicData";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { revalidateDestinationCache } from "@/lib/revalidateCache";
import { sanitizeSlug, sanitizeText, sanitizeUrl } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "destinations:read");
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    destinations: getLiveDestinations({ includeUnpublished: true }),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = sanitizeText(body.name, 120);
  const slug = sanitizeSlug(body.slug || name);
  const region = sanitizeText(body.region, 120) || "Gilgit-Baltistan";
  const description = sanitizeText(body.description, 4000);

  if (!name || !slug || !description) {
    return NextResponse.json(
      { error: "Name, slug, and description are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  if (db.prepare(`SELECT id FROM destinations WHERE slug = ?`).get(slug)) {
    return NextResponse.json(
      { error: `Destination '${slug}' already exists.` },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const highlights = Array.isArray(body.highlights)
    ? body.highlights.map((h) => sanitizeText(h, 160)).filter(Boolean)
    : [];
  const image = sanitizeUrl(body.image) || "/images/dest-hunza.jpg";
  const gallery = Array.isArray(body.gallery)
    ? Array.from(
        new Set(body.gallery.map((g) => sanitizeUrl(g)).filter(Boolean) as string[])
      )
    : image
      ? [image]
      : [];
  const shortIntro =
    sanitizeText(body.shortIntro, 300) ||
    sanitizeText(body.tagline, 120) ||
    "Explore Gilgit-Baltistan";
  const displayOrder = Number.isFinite(Number(body.displayOrder))
    ? Number(body.displayOrder)
    : 50;

  db.prepare(
    `
    INSERT INTO destinations (
      id, slug, name, tagline, short_intro, country, region, city_or_valley, elevation,
      best_season, travel_time, coordinates, image, gallery_json, display_order,
      description, travel_guide, highlights_json, rating, featured_on_home,
      is_published, seo_title, seo_description, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4.8, ?, ?, ?, ?, ?, ?)
  `
  ).run(
    id,
    slug,
    name,
    sanitizeText(body.tagline, 120) || "Scenic Valley",
    shortIntro,
    sanitizeText(body.country, 80) || "Pakistan",
    region,
    sanitizeText(body.cityOrValley, 120) || name,
    sanitizeText(body.elevation, 40) || "2,200 m",
    sanitizeText(body.bestSeason, 80) || "April – October",
    sanitizeText(body.travelTime, 120) || "Road access via KKH",
    sanitizeText(body.coordinates, 60) || "",
    image,
    JSON.stringify(gallery),
    displayOrder,
    description,
    sanitizeText(body.travelGuide, 3000) || null,
    JSON.stringify(highlights),
    body.featuredOnHome ? 1 : 0,
    body.isPublished !== false ? 1 : 0,
    sanitizeText(body.seoTitle, 160) || `${name} Travel Guide — ExploreGB`,
    sanitizeText(body.seoDescription, 300) || description.slice(0, 155),
    now,
    now
  );

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_DESTINATION",
    resourceType: "destination",
    resourceId: id,
    details: { name, slug },
    request,
  });

  revalidateDestinationCache(slug);
  return NextResponse.json({ ok: true, id, slug }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!id) {
    return NextResponse.json({ error: "Destination id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM destinations WHERE id = ?`).get(id) as
    | Record<string, string | number | null>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const nextSlug =
    body.slug !== undefined
      ? sanitizeSlug(body.slug) || String(existing.slug)
      : String(existing.slug);
  if (nextSlug !== String(existing.slug)) {
    const slugConflict = db
      .prepare(`SELECT id FROM destinations WHERE slug = ? AND id != ?`)
      .get(nextSlug, id);
    if (slugConflict) {
      return NextResponse.json(
        { error: "Another destination already uses this slug." },
        { status: 409 }
      );
    }
  }

  const nextImage =
    body.image !== undefined
      ? sanitizeUrl(body.image) || existing.image
      : existing.image;
  const nextGallery = Array.isArray(body.gallery)
    ? JSON.stringify(
        Array.from(
          new Set(body.gallery.map((g) => sanitizeUrl(g)).filter(Boolean) as string[])
        )
      )
    : existing.gallery_json ?? "[]";

  const now = new Date().toISOString();
  db.prepare(
    `
    UPDATE destinations
    SET slug = ?, name = ?, tagline = ?, short_intro = ?, country = ?, region = ?, elevation = ?,
        best_season = ?, travel_time = ?, coordinates = ?, image = ?, gallery_json = ?,
        display_order = ?, description = ?, travel_guide = ?, highlights_json = ?,
        featured_on_home = ?, is_published = ?, seo_title = ?, seo_description = ?,
        updated_at = ?
    WHERE id = ?
  `
  ).run(
    nextSlug,
    body.name !== undefined ? sanitizeText(body.name, 120) : existing.name,
    body.tagline !== undefined ? sanitizeText(body.tagline, 120) : existing.tagline,
    body.shortIntro !== undefined
      ? sanitizeText(body.shortIntro, 300)
      : existing.short_intro ?? existing.tagline,
    body.country !== undefined ? sanitizeText(body.country, 80) : existing.country,
    body.region !== undefined ? sanitizeText(body.region, 120) : existing.region,
    body.elevation !== undefined ? sanitizeText(body.elevation, 40) : existing.elevation,
    body.bestSeason !== undefined ? sanitizeText(body.bestSeason, 80) : existing.best_season,
    body.travelTime !== undefined ? sanitizeText(body.travelTime, 120) : existing.travel_time,
    body.coordinates !== undefined ? sanitizeText(body.coordinates, 60) : existing.coordinates,
    nextImage,
    nextGallery,
    body.displayOrder !== undefined && Number.isFinite(Number(body.displayOrder))
      ? Number(body.displayOrder)
      : Number(existing.display_order ?? 100),
    body.description !== undefined ? sanitizeText(body.description, 4000) : existing.description,
    body.travelGuide !== undefined ? sanitizeText(body.travelGuide, 3000) : existing.travel_guide,
    Array.isArray(body.highlights)
      ? JSON.stringify(body.highlights.map((h) => sanitizeText(h, 160)).filter(Boolean))
      : existing.highlights_json,
    body.featuredOnHome !== undefined ? (body.featuredOnHome ? 1 : 0) : existing.featured_on_home,
    body.isPublished !== undefined ? (body.isPublished ? 1 : 0) : existing.is_published,
    body.seoTitle !== undefined ? sanitizeText(body.seoTitle, 160) : existing.seo_title,
    body.seoDescription !== undefined ? sanitizeText(body.seoDescription, 300) : existing.seo_description,
    now,
    id
  );

  if (nextSlug !== String(existing.slug)) {
    db.prepare(
      `UPDATE hotels SET destination_slug = ? WHERE destination_id = ?`
    ).run(nextSlug, id);
  }

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_DESTINATION",
    resourceType: "destination",
    resourceId: id,
    request,
  });

  if (nextSlug !== String(existing.slug)) {
    revalidateDestinationCache(String(existing.slug));
  }
  revalidateDestinationCache(nextSlug);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!id) {
    return NextResponse.json({ error: "Destination id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare(`SELECT slug FROM destinations WHERE id = ?`)
    .get(id) as { slug: string } | undefined;
  db.prepare(`DELETE FROM destinations WHERE id = ?`).run(id);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_DESTINATION",
    resourceType: "destination",
    resourceId: id,
    request,
  });

  revalidateDestinationCache(existing?.slug);
  return NextResponse.json({ ok: true });
}
