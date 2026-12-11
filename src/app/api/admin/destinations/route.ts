import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getLiveDestinations } from "@/lib/publicData";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { revalidateDestinationCache } from "@/lib/revalidateCache";
import {
  isValidUuid,
  sanitizeSlug,
  sanitizeText,
  sanitizeUrl,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "destinations:read");
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    destinations: await getLiveDestinations({ includeUnpublished: true }),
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

  const db = await getDb();
  if (
    await db.queryOne(`SELECT id FROM public.destinations WHERE slug = $1`, [
      slug,
    ])
  ) {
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

  await db.execute(
    `
    INSERT INTO public.destinations (
      id, slug, name, tagline, short_intro, country, region, city_or_valley, elevation,
      best_season, travel_time, coordinates, image, gallery_json, display_order,
      description, travel_guide, highlights_json, rating, featured_on_home,
      is_published, seo_title, seo_description, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb, $15, $16, $17, $18::jsonb, 4.8, $19, $20, $21, $22, $23, $24)
  `,
    [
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
      Boolean(body.featuredOnHome),
      body.isPublished !== false,
      sanitizeText(body.seoTitle, 160) || `${name} Travel Guide — ExploreGB`,
      sanitizeText(body.seoDescription, 300) || description.slice(0, 155),
      now,
      now,
    ]
  );

  await recordAuditLog({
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
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Destination id required" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT * FROM public.destinations WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const nextSlug =
    body.slug !== undefined
      ? sanitizeSlug(body.slug) || String(existing.slug)
      : String(existing.slug);
  if (nextSlug !== String(existing.slug)) {
    const slugConflict = await db.queryOne(
      `SELECT id FROM public.destinations WHERE slug = $1 AND id != $2`,
      [nextSlug, id]
    );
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
          new Set(
            body.gallery.map((g) => sanitizeUrl(g)).filter(Boolean) as string[]
          )
        )
      )
    : typeof existing.gallery_json === "string"
      ? existing.gallery_json
      : JSON.stringify(existing.gallery_json ?? []);

  const nextHighlights = Array.isArray(body.highlights)
    ? JSON.stringify(
        body.highlights.map((h) => sanitizeText(h, 160)).filter(Boolean)
      )
    : typeof existing.highlights_json === "string"
      ? existing.highlights_json
      : JSON.stringify(existing.highlights_json ?? []);

  const now = new Date().toISOString();
  await db.execute(
    `
    UPDATE public.destinations
    SET slug = $1, name = $2, tagline = $3, short_intro = $4, country = $5, region = $6, elevation = $7,
        best_season = $8, travel_time = $9, coordinates = $10, image = $11, gallery_json = $12::jsonb,
        display_order = $13, description = $14, travel_guide = $15, highlights_json = $16::jsonb,
        featured_on_home = $17, is_published = $18, seo_title = $19, seo_description = $20,
        updated_at = $21
    WHERE id = $22
  `,
    [
      nextSlug,
      body.name !== undefined ? sanitizeText(body.name, 120) : existing.name,
      body.tagline !== undefined
        ? sanitizeText(body.tagline, 120)
        : existing.tagline,
      body.shortIntro !== undefined
        ? sanitizeText(body.shortIntro, 300)
        : existing.short_intro ?? existing.tagline,
      body.country !== undefined
        ? sanitizeText(body.country, 80)
        : existing.country,
      body.region !== undefined
        ? sanitizeText(body.region, 120)
        : existing.region,
      body.elevation !== undefined
        ? sanitizeText(body.elevation, 40)
        : existing.elevation,
      body.bestSeason !== undefined
        ? sanitizeText(body.bestSeason, 80)
        : existing.best_season,
      body.travelTime !== undefined
        ? sanitizeText(body.travelTime, 120)
        : existing.travel_time,
      body.coordinates !== undefined
        ? sanitizeText(body.coordinates, 60)
        : existing.coordinates,
      nextImage,
      nextGallery,
      body.displayOrder !== undefined &&
      Number.isFinite(Number(body.displayOrder))
        ? Number(body.displayOrder)
        : Number(existing.display_order ?? 100),
      body.description !== undefined
        ? sanitizeText(body.description, 4000)
        : existing.description,
      body.travelGuide !== undefined
        ? sanitizeText(body.travelGuide, 3000)
        : existing.travel_guide,
      nextHighlights,
      body.featuredOnHome !== undefined
        ? Boolean(body.featuredOnHome)
        : Boolean(existing.featured_on_home),
      body.isPublished !== undefined
        ? Boolean(body.isPublished)
        : Boolean(existing.is_published),
      body.seoTitle !== undefined
        ? sanitizeText(body.seoTitle, 160)
        : existing.seo_title,
      body.seoDescription !== undefined
        ? sanitizeText(body.seoDescription, 300)
        : existing.seo_description,
      now,
      id,
    ]
  );

  if (nextSlug !== String(existing.slug)) {
    await db.execute(
      `UPDATE public.hotels SET destination_slug = $1 WHERE destination_id = $2`,
      [nextSlug, id]
    );
  }

  await recordAuditLog({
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
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Destination id required" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const existing = await db.queryOne<{ slug: string }>(
    `SELECT slug FROM public.destinations WHERE id = $1`,
    [id]
  );
  await db.execute(`DELETE FROM public.destinations WHERE id = $1`, [id]);

  await recordAuditLog({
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
