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
import { sanitizeRichText, sanitizeSlug, sanitizeText, sanitizeUrl } from "@/lib/security";

function parseCoordinatePair(raw: unknown): { lat: number | null; lng: number | null } {
  if (typeof raw !== "string" || !raw.trim()) return { lat: null, lng: null };
  const matches = raw.match(/-?\d+(?:\.\d+)?/g);
  if (!matches || matches.length < 2) return { lat: null, lng: null };
  let lat = Number(matches[0]);
  let lng = Number(matches[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { lat: null, lng: null };
  if (/\bS\b/i.test(raw)) lat = -Math.abs(lat);
  if (/\bW\b/i.test(raw)) lng = -Math.abs(lng);
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return { lat: null, lng: null };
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
  return raw
    .map((item) => sanitizeText(item, maxLen))
    .filter(Boolean);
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

  const destinationId = request.nextUrl.searchParams.get("destinationId") ?? undefined;
  const category = request.nextUrl.searchParams.get("category") ?? undefined;
  const search = request.nextUrl.searchParams.get("search") ?? undefined;

  const places = getLivePlaces({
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

  if (!name || !destinationId || !description) {
    return NextResponse.json(
      { error: "Name, destination division, and description are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const dest = db
    .prepare(`SELECT id, name, slug, image FROM destinations WHERE id = ?`)
    .get(destinationId) as
    | { id: string; name: string; slug: string; image: string | null }
    | undefined;
  if (!dest) {
    return NextResponse.json(
      { error: "Selected destination does not exist." },
      { status: 400 }
    );
  }

  const duplicateInDest = db
    .prepare(
      `SELECT id FROM places WHERE destination_id = ? AND LOWER(name) = LOWER(?)`
    )
    .get(destinationId, name);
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
  const slugConflict = db
    .prepare(`SELECT id FROM places WHERE slug = ?`)
    .get(slug);
  if (slugConflict) {
    slug = `${slug}-${dest.slug}`;
  }
  const slugConflict2 = db
    .prepare(`SELECT id FROM places WHERE slug = ?`)
    .get(slug);
  if (slugConflict2) {
    slug = `${slug}-${crypto.randomUUID().slice(0, 5)}`;
  }

  let latitude =
    body.latitude !== undefined && body.latitude !== null && body.latitude !== ""
      ? Number(body.latitude)
      : null;
  let longitude =
    body.longitude !== undefined && body.longitude !== null && body.longitude !== ""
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
  const isFeatured = body.isFeatured ? 1 : 0;
  const status = body.status === "Draft" ? "Draft" : "Published";

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO places (
      id, destination_id, name, slug, category, short_intro, description,
      address, latitude, longitude, coordinates, best_time_to_visit, visitor_information,
      featured_image, gallery_json, amenities_json, activities_json, price_per_night,
      is_featured, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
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
    bestTimeToVisit || "April to October for clear mountain roads and mild alpine weather.",
    visitorInformation || `Located in ${dest.name}, Gilgit-Baltistan.`,
    featuredImage,
    JSON.stringify(gallery),
    JSON.stringify(amenities),
    JSON.stringify(activities),
    pricePerNight,
    isFeatured,
    status,
    now,
    now
  );

  // Sync place_images records
  const insImg = db.prepare(
    `INSERT INTO place_images (
      id, place_id, image_url, thumbnail_url, caption, alt_text, is_cover, display_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const uniqueUrls = Array.from(new Set([featuredImage, ...gallery].filter(Boolean)));
  uniqueUrls.forEach((imgUrl, idx) => {
    insImg.run(
      crypto.randomUUID(),
      id,
      imgUrl,
      imgUrl,
      idx === 0 ? `${name} cover view` : `${name} gallery view ${idx + 1}`,
      `${name} in ${dest.name}, Gilgit-Baltistan`,
      imgUrl === featuredImage ? 1 : 0,
      idx,
      now
    );
  });
  syncPlaceImageColumns(db, id);

  // Create initial content sections if provided, or starter Historical Background section
  const insSec = db.prepare(
    `INSERT INTO place_content_sections (
      id, place_id, heading, content, image_url, image_caption, section_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  if (Array.isArray(body.sections) && body.sections.length > 0) {
    body.sections.forEach((sec: Record<string, unknown>, idx: number) => {
      const heading = sanitizeText(sec.heading, 160);
      const content = sanitizeRichText(sec.content, 20000);
      if (heading && content) {
        insSec.run(
          crypto.randomUUID(),
          id,
          heading,
          content,
          sanitizeUrl(sec.imageUrl) || null,
          sanitizeText(sec.imageCaption, 250) || null,
          idx,
          now,
          now
        );
      }
    });
  } else {
    insSec.run(
      crypto.randomUUID(),
      id,
      "Historical & Cultural Background",
      `<p>${description}</p>`,
      null,
      null,
      0,
      now,
      now
    );
  }

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_PLACE",
    resourceType: "place",
    resourceId: id,
    details: { name, slug, category, destinationId: dest.id, destinationName: dest.name },
    request,
  });

  revalidateDestinationCache(dest.slug, slug);
  const createdPlace = getLivePlaceById(id);

  return NextResponse.json({ ok: true, id, slug, place: createdPlace }, { status: 201 });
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
    return NextResponse.json({ error: "Place id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM places WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const targetDestinationId =
    body.destinationId !== undefined
      ? sanitizeText(body.destinationId, 80)
      : String(existing.destination_id);
  const dest = db
    .prepare(`SELECT id, name, slug FROM destinations WHERE id = ?`)
    .get(targetDestinationId) as
    | { id: string; name: string; slug: string }
    | undefined;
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

  const duplicateInDest = db
    .prepare(
      `SELECT id FROM places WHERE destination_id = ? AND LOWER(name) = LOWER(?) AND id != ?`
    )
    .get(dest.id, name, id);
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
  const slugConflict = db
    .prepare(`SELECT id FROM places WHERE slug = ? AND id != ?`)
    .get(slug, id);
  if (slugConflict) {
    slug = `${slug}-${id.slice(0, 5)}`;
  }

  const featuredImage =
    body.featuredImage !== undefined
      ? sanitizeUrl(body.featuredImage) || String(existing.featured_image || "")
      : String(existing.featured_image || "");
  const gallery =
    body.gallery !== undefined
      ? JSON.stringify(sanitizeUrlArray(body.gallery))
      : String(existing.gallery_json || "[]");
  const amenities =
    body.amenities !== undefined
      ? JSON.stringify(sanitizeStringArray(body.amenities))
      : String(existing.amenities_json || "[]");
  const activities =
    body.activities !== undefined
      ? JSON.stringify(sanitizeStringArray(body.activities))
      : String(existing.activities_json || "[]");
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
      ? body.isFeatured
        ? 1
        : 0
      : Number(existing.is_featured);
  const status =
    body.status !== undefined
      ? body.status === "Draft"
        ? "Draft"
        : "Published"
      : String(existing.status);

  const oldDest = db
    .prepare(`SELECT slug FROM destinations WHERE id = ?`)
    .get(String(existing.destination_id)) as { slug: string } | undefined;

  db.prepare(
    `UPDATE places SET
      destination_id = ?, name = ?, slug = ?, category = ?, short_intro = ?,
      description = ?, address = ?, latitude = ?, longitude = ?, coordinates = ?,
      best_time_to_visit = ?, visitor_information = ?,
      featured_image = ?, gallery_json = ?, amenities_json = ?, activities_json = ?,
      price_per_night = ?, is_featured = ?, status = ?, updated_at = ?
     WHERE id = ?`
  ).run(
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
    id
  );

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_PLACE",
    resourceType: "place",
    resourceId: id,
    details: { name, slug, destinationId: dest.id, destinationName: dest.name, status },
    request,
  });

  if (oldDest?.slug && oldDest.slug !== dest.slug) {
    revalidateDestinationCache(oldDest.slug, String(existing.slug));
  }
  revalidateDestinationCache(dest.slug, slug);
  const updatedPlace = getLivePlaceById(id);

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
  if (!id) {
    return NextResponse.json({ error: "Place id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare(
      `SELECT p.id, p.name, p.slug, p.destination_id, p.featured_image, p.gallery_json, d.slug AS dest_slug
       FROM places p
       LEFT JOIN destinations d ON d.id = p.destination_id
       WHERE p.id = ?`
    )
    .get(id) as
    | {
        id: string;
        name: string;
        slug: string;
        destination_id: string;
        featured_image: string | null;
        gallery_json: string | null;
        dest_slug: string | null;
      }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  const placeImgs = db
    .prepare(`SELECT image_url, thumbnail_url FROM place_images WHERE place_id = ?`)
    .all(id) as Array<{ image_url: string; thumbnail_url: string | null }>;
  const secImgs = db
    .prepare(`SELECT image_url FROM place_content_sections WHERE place_id = ? AND image_url IS NOT NULL`)
    .all(id) as Array<{ image_url: string }>;

  const candidateUrls = new Set<string>();
  if (existing.featured_image) candidateUrls.add(existing.featured_image);
  try {
    const g = JSON.parse(existing.gallery_json || "[]");
    if (Array.isArray(g)) g.forEach((u) => candidateUrls.add(String(u)));
  } catch {
    // ignore malformed json
  }
  placeImgs.forEach((pi) => {
    candidateUrls.add(pi.image_url);
    if (pi.thumbnail_url) candidateUrls.add(pi.thumbnail_url);
  });
  secImgs.forEach((si) => candidateUrls.add(si.image_url));

  db.prepare(`DELETE FROM places WHERE id = ?`).run(id);

  for (const url of candidateUrls) {
    safeDeleteUnreferencedUpload(db, url);
  }

  recordAuditLog({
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
