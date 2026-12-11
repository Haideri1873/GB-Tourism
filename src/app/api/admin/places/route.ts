import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  DESTINATION_PLACE_CATEGORIES,
  getLivePlaceById,
  getLivePlaces,
} from "@/lib/publicData";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  safeDeleteUnreferencedUpload,
  syncPlaceImageColumns,
} from "@/lib/mediaStorage";
import { revalidateDestinationCache } from "@/lib/revalidateCache";
import {
  isValidUuid,
  sanitizeRichText,
  sanitizeSlug,
  sanitizeText,
  sanitizeUrl,
} from "@/lib/security";

function parseCoordinatePair(raw: unknown): {
  lat: number | null;
  lng: number | null;
} {
  if (typeof raw !== "string" || !raw.trim()) return { lat: null, lng: null };
  const matches = raw.match(/-?\d+(?:\.\d+)?/g);
  if (!matches || matches.length < 2) return { lat: null, lng: null };
  let lat = Number(matches[0]);
  let lng = Number(matches[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng))
    return { lat: null, lng: null };
  if (/\bS\b/i.test(raw)) lat = -Math.abs(lat);
  if (/\bW\b/i.test(raw)) lng = -Math.abs(lng);
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180)
    return { lat: null, lng: null };
  return { lat, lng };
}

function sanitizeCategory(raw: unknown): string {
  const input = sanitizeText(raw, 80);
  const found = DESTINATION_PLACE_CATEGORIES.find(
    (c) => c.toLowerCase() === input.toLowerCase()
  );
  return found ?? "Cultural Places";
}

function sanitizeStringArray(raw: unknown, maxLen = 80): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => sanitizeText(item, maxLen)).filter(Boolean);
}

function sanitizeUrlArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(raw.map((item) => sanitizeUrl(item)).filter(Boolean) as string[])
  );
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "destinations:read");
  if (!auth.ok) return auth.response;

  const destinationId =
    request.nextUrl.searchParams.get("destinationId") ?? undefined;
  const category = request.nextUrl.searchParams.get("category") ?? undefined;
  const search = request.nextUrl.searchParams.get("search") ?? undefined;

  const places = await getLivePlaces({
    destinationId,
    category,
    search,
    includeDrafts: true,
  });

  return NextResponse.json({
    places,
    categories: DESTINATION_PLACE_CATEGORIES,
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

  const name = sanitizeText(body.name, 160);
  const destinationId = sanitizeText(body.destinationId, 80);
  const category = sanitizeCategory(body.category);
  const shortIntro = sanitizeText(body.shortIntro, 300);
  const description = sanitizeText(body.description, 5000);
  const address = sanitizeText(body.address, 250);
  const coordinates = sanitizeText(body.coordinates, 100);

  if (!name || !isValidUuid(destinationId) || !description) {
    return NextResponse.json(
      { error: "Name, destination division, and description are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const dest = await db.queryOne<{
    id: string;
    name: string;
    slug: string;
    image: string | null;
  }>(`SELECT id, name, slug, image FROM public.destinations WHERE id = $1`, [
    destinationId,
  ]);
  if (!dest) {
    return NextResponse.json(
      { error: "Selected destination does not exist." },
      { status: 400 }
    );
  }

  const duplicateInDest = await db.queryOne(
    `SELECT id FROM public.places WHERE destination_id = $1 AND LOWER(name) = LOWER($2)`,
    [destinationId, name]
  );
  if (duplicateInDest) {
    return NextResponse.json(
      {
        error: `"${name}" already exists under ${dest.name}. Edit the existing entry instead.`,
      },
      { status: 409 }
    );
  }

  let slug = sanitizeSlug(body.slug || name);
  if (!slug) slug = `place-${crypto.randomUUID().slice(0, 8)}`;
  const slugConflict = await db.queryOne(
    `SELECT id FROM public.places WHERE slug = $1`,
    [slug]
  );
  if (slugConflict) {
    slug = `${slug}-${dest.slug}`;
  }
  const slugConflict2 = await db.queryOne(
    `SELECT id FROM public.places WHERE slug = $1`,
    [slug]
  );
  if (slugConflict2) {
    slug = `${slug}-${crypto.randomUUID().slice(0, 5)}`;
  }

  let latitude =
    body.latitude !== undefined && body.latitude !== null && body.latitude !== ""
      ? Number(body.latitude)
      : null;
  let longitude =
    body.longitude !== undefined &&
    body.longitude !== null &&
    body.longitude !== ""
      ? Number(body.longitude)
      : null;
  if (latitude !== null && !Number.isFinite(latitude)) latitude = null;
  if (longitude !== null && !Number.isFinite(longitude)) longitude = null;
  if ((latitude === null || longitude === null) && coordinates) {
    const parsed = parseCoordinatePair(coordinates);
    latitude = latitude ?? parsed.lat;
    longitude = longitude ?? parsed.lng;
  }
  const finalCoordinates =
    coordinates ||
    (latitude !== null && longitude !== null
      ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
      : "");

  const featuredImage =
    sanitizeUrl(body.featuredImage) || dest.image || "/images/dest-hunza.jpg";
  const galleryInput = sanitizeUrlArray(body.gallery);
  const gallery =
    galleryInput.length > 0
      ? galleryInput
      : featuredImage
        ? [featuredImage]
        : [];
  const amenities = sanitizeStringArray(body.amenities);
  const activities = sanitizeStringArray(body.activities);
  const pricePerNight =
    body.pricePerNight !== undefined &&
    body.pricePerNight !== null &&
    Number(body.pricePerNight) > 0
      ? Math.round(Number(body.pricePerNight))
      : null;
  const bestTimeToVisit = sanitizeText(body.bestTimeToVisit, 500);
  const visitorInformation = sanitizeText(body.visitorInformation, 3000);
  const isFeatured = Boolean(body.isFeatured);
  const status = body.status === "Draft" ? "Draft" : "Published";

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.execute(
    `INSERT INTO public.places (
      id, destination_id, name, slug, category, short_intro, description,
      address, latitude, longitude, coordinates, best_time_to_visit, visitor_information,
      featured_image, gallery_json, amenities_json, activities_json, price_per_night,
      is_featured, status, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, $16::jsonb, $17::jsonb, $18, $19, $20, $21, $22)`,
    [
      id,
      dest.id,
      name,
      slug,
      category,
      shortIntro || `${category} in ${dest.name}, Gilgit-Baltistan.`,
      description,
      address || `${dest.name}, Gilgit-Baltistan`,
      latitude,
      longitude,
      finalCoordinates,
      bestTimeToVisit ||
        "April to October for clear mountain roads and mild alpine weather.",
      visitorInformation || `Located in ${dest.name}, Gilgit-Baltistan.`,
      featuredImage,
      JSON.stringify(gallery),
      JSON.stringify(amenities),
      JSON.stringify(activities),
      pricePerNight,
      isFeatured,
      status,
      now,
      now,
    ]
  );

  // Sync place_images records
  const uniqueUrls = Array.from(
    new Set([featuredImage, ...gallery].filter(Boolean))
  );
  for (let idx = 0; idx < uniqueUrls.length; idx++) {
    const imgUrl = uniqueUrls[idx];
    await db.execute(
      `INSERT INTO public.place_images (
        id, place_id, image_url, thumbnail_url, caption, alt_text, is_cover, display_order, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        crypto.randomUUID(),
        id,
        imgUrl,
        imgUrl,
        idx === 0 ? `${name} cover view` : `${name} gallery view ${idx + 1}`,
        `${name} in ${dest.name}, Gilgit-Baltistan`,
        imgUrl === featuredImage,
        idx,
        now,
      ]
    );
  }
  await syncPlaceImageColumns(db, id);

  // Create initial content sections
  if (Array.isArray(body.sections) && body.sections.length > 0) {
    for (let idx = 0; idx < body.sections.length; idx++) {
      const sec = body.sections[idx] as Record<string, unknown>;
      const heading = sanitizeText(sec.heading, 160);
      const content = sanitizeRichText(sec.content, 20000);
      if (heading && content) {
        await db.execute(
          `INSERT INTO public.place_content_sections (
            id, place_id, heading, content, image_url, image_caption, section_order, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            crypto.randomUUID(),
            id,
            heading,
            content,
            sanitizeUrl(sec.imageUrl) || null,
            sanitizeText(sec.imageCaption, 250) || null,
            idx,
            now,
            now,
          ]
        );
      }
    }
  } else {
    await db.execute(
      `INSERT INTO public.place_content_sections (
        id, place_id, heading, content, image_url, image_caption, section_order, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, NULL, NULL, 0, $5, $6)`,
      [
        crypto.randomUUID(),
        id,
        "Historical & Cultural Background",
        `<p>${description}</p>`,
        now,
        now,
      ]
    );
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_PLACE",
    resourceType: "place",
    resourceId: id,
    details: {
      name,
      slug,
      category,
      destinationId: dest.id,
      destinationName: dest.name,
    },
    request,
  });

  revalidateDestinationCache(dest.slug, slug);
  const createdPlace = await getLivePlaceById(id);

  return NextResponse.json(
    { ok: true, id, slug, place: createdPlace },
    { status: 201 }
  );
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
    return NextResponse.json({ error: "Place id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT * FROM public.places WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const targetDestinationId =
    body.destinationId !== undefined
      ? sanitizeText(body.destinationId, 80)
      : String(existing.destination_id);
  if (!isValidUuid(targetDestinationId)) {
    return NextResponse.json(
      { error: "Selected destination does not exist." },
      { status: 400 }
    );
  }

  const dest = await db.queryOne<{ id: string; name: string; slug: string }>(
    `SELECT id, name, slug FROM public.destinations WHERE id = $1`,
    [targetDestinationId]
  );
  if (!dest) {
    return NextResponse.json(
      { error: "Selected destination does not exist." },
      { status: 400 }
    );
  }

  const name =
    body.name !== undefined ? sanitizeText(body.name, 160) : String(existing.name);
  if (!name) {
    return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
  }

  const duplicateInDest = await db.queryOne(
    `SELECT id FROM public.places WHERE destination_id = $1 AND LOWER(name) = LOWER($2) AND id != $3`,
    [dest.id, name, id]
  );
  if (duplicateInDest) {
    return NextResponse.json(
      { error: `"${name}" already exists under ${dest.name}.` },
      { status: 409 }
    );
  }

  const category =
    body.category !== undefined
      ? sanitizeCategory(body.category)
      : String(existing.category);
  const shortIntro =
    body.shortIntro !== undefined
      ? sanitizeText(body.shortIntro, 300)
      : String(existing.short_intro || "");
  const description =
    body.description !== undefined
      ? sanitizeText(body.description, 5000)
      : String(existing.description);
  const address =
    body.address !== undefined
      ? sanitizeText(body.address, 250)
      : String(existing.address || "");
  const coordinates =
    body.coordinates !== undefined
      ? sanitizeText(body.coordinates, 100)
      : String(existing.coordinates || "");

  let latitude =
    body.latitude !== undefined
      ? body.latitude !== null && body.latitude !== ""
        ? Number(body.latitude)
        : null
      : existing.latitude != null
        ? Number(existing.latitude)
        : null;
  let longitude =
    body.longitude !== undefined
      ? body.longitude !== null && body.longitude !== ""
        ? Number(body.longitude)
        : null
      : existing.longitude != null
        ? Number(existing.longitude)
        : null;
  if (latitude !== null && !Number.isFinite(latitude)) latitude = null;
  if (longitude !== null && !Number.isFinite(longitude)) longitude = null;
  if ((latitude === null || longitude === null) && coordinates) {
    const parsed = parseCoordinatePair(coordinates);
    latitude = latitude ?? parsed.lat;
    longitude = longitude ?? parsed.lng;
  }

  let slug =
    body.slug !== undefined ? sanitizeSlug(body.slug) : String(existing.slug);
  if (!slug) slug = String(existing.slug);
  const slugConflict = await db.queryOne(
    `SELECT id FROM public.places WHERE slug = $1 AND id != $2`,
    [slug, id]
  );
  if (slugConflict) {
    slug = `${slug}-${id.slice(0, 5)}`;
  }

  const featuredImage =
    body.featuredImage !== undefined
      ? sanitizeUrl(body.featuredImage) || String(existing.featured_image || "")
      : String(existing.featured_image || "");

  const toJsonStr = (arr: unknown, existingVal: unknown) =>
    arr !== undefined
      ? JSON.stringify(arr)
      : typeof existingVal === "string"
        ? existingVal
        : JSON.stringify(existingVal ?? []);

  const gallery = toJsonStr(
    body.gallery !== undefined ? sanitizeUrlArray(body.gallery) : undefined,
    existing.gallery_json
  );
  const amenities = toJsonStr(
    body.amenities !== undefined
      ? sanitizeStringArray(body.amenities)
      : undefined,
    existing.amenities_json
  );
  const activities = toJsonStr(
    body.activities !== undefined
      ? sanitizeStringArray(body.activities)
      : undefined,
    existing.activities_json
  );

  const pricePerNight =
    body.pricePerNight !== undefined
      ? body.pricePerNight !== null && Number(body.pricePerNight) > 0
        ? Math.round(Number(body.pricePerNight))
        : null
      : existing.price_per_night != null
        ? Number(existing.price_per_night)
        : null;
  const bestTimeToVisit =
    body.bestTimeToVisit !== undefined
      ? sanitizeText(body.bestTimeToVisit, 500)
      : String(existing.best_time_to_visit || "");
  const visitorInformation =
    body.visitorInformation !== undefined
      ? sanitizeText(body.visitorInformation, 3000)
      : String(existing.visitor_information || "");
  const isFeatured =
    body.isFeatured !== undefined
      ? Boolean(body.isFeatured)
      : Boolean(existing.is_featured);
  const status =
    body.status !== undefined
      ? body.status === "Draft"
        ? "Draft"
        : "Published"
      : String(existing.status);

  const oldDest = await db.queryOne<{ slug: string }>(
    `SELECT slug FROM public.destinations WHERE id = $1`,
    [String(existing.destination_id)]
  );

  await db.execute(
    `UPDATE public.places SET
      destination_id = $1, name = $2, slug = $3, category = $4, short_intro = $5,
      description = $6, address = $7, latitude = $8, longitude = $9, coordinates = $10,
      best_time_to_visit = $11, visitor_information = $12,
      featured_image = $13, gallery_json = $14::jsonb, amenities_json = $15::jsonb, activities_json = $16::jsonb,
      price_per_night = $17, is_featured = $18, status = $19, updated_at = $20
     WHERE id = $21`,
    [
      dest.id,
      name,
      slug,
      category,
      shortIntro,
      description,
      address,
      latitude,
      longitude,
      coordinates ||
        (latitude !== null && longitude !== null
          ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
          : ""),
      bestTimeToVisit,
      visitorInformation,
      featuredImage,
      gallery,
      amenities,
      activities,
      pricePerNight,
      isFeatured,
      status,
      new Date().toISOString(),
      id,
    ]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_PLACE",
    resourceType: "place",
    resourceId: id,
    details: {
      name,
      slug,
      destinationId: dest.id,
      destinationName: dest.name,
      status,
    },
    request,
  });

  if (oldDest?.slug && oldDest.slug !== dest.slug) {
    revalidateDestinationCache(oldDest.slug, String(existing.slug));
  }
  revalidateDestinationCache(dest.slug, slug);
  const updatedPlace = await getLivePlaceById(id);

  return NextResponse.json({ ok: true, place: updatedPlace });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "destinations:write");
  if (!auth.ok) return auth.response;

  let id = request.nextUrl.searchParams.get("id") ?? "";
  if (!id) {
    try {
      const body = (await request.json()) as { id?: string };
      id = sanitizeText(body.id, 80);
    } catch {
      // ignore empty body
    }
  }
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Place id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<{
    id: string;
    name: string;
    slug: string;
    destination_id: string;
    featured_image: string | null;
    gallery_json: unknown;
    dest_slug: string | null;
  }>(
    `SELECT p.id, p.name, p.slug, p.destination_id, p.featured_image, p.gallery_json, d.slug AS dest_slug
     FROM public.places p
     LEFT JOIN public.destinations d ON d.id = p.destination_id
     WHERE p.id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const [placeImgs, secImgs] = await Promise.all([
    db.query<{ image_url: string; thumbnail_url: string | null }>(
      `SELECT image_url, thumbnail_url FROM public.place_images WHERE place_id = $1`,
      [id]
    ),
    db.query<{ image_url: string }>(
      `SELECT image_url FROM public.place_content_sections WHERE place_id = $1 AND image_url IS NOT NULL`,
      [id]
    ),
  ]);

  const candidateUrls = new Set<string>();
  if (existing.featured_image) candidateUrls.add(existing.featured_image);
  if (Array.isArray(existing.gallery_json)) {
    existing.gallery_json.forEach((u) => candidateUrls.add(String(u)));
  } else if (typeof existing.gallery_json === "string") {
    try {
      const g = JSON.parse(existing.gallery_json);
      if (Array.isArray(g)) g.forEach((u) => candidateUrls.add(String(u)));
    } catch {
      // ignore
    }
  }
  placeImgs.forEach((pi) => {
    candidateUrls.add(pi.image_url);
    if (pi.thumbnail_url) candidateUrls.add(pi.thumbnail_url);
  });
  secImgs.forEach((si) => candidateUrls.add(si.image_url));

  await db.execute(`DELETE FROM public.places WHERE id = $1`, [id]);

  for (const url of candidateUrls) {
    await safeDeleteUnreferencedUpload(db, url);
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_PLACE",
    resourceType: "place",
    resourceId: id,
    details: { name: existing.name, destinationId: existing.destination_id },
    request,
  });

  revalidateDestinationCache(existing.dest_slug, existing.slug);

  return NextResponse.json({ ok: true });
}
