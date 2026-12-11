import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getLiveTours } from "@/lib/publicData";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  isValidUuid,
  sanitizeSlug,
  sanitizeText,
  sanitizeUrl,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "tours:read");
  if (!auth.ok) return auth.response;

  const tours = await getLiveTours({ includeUnpublished: true });
  return NextResponse.json({ tours });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "tours:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const title = sanitizeText(body.title, 180);
  const slug = sanitizeSlug(body.slug || title);
  const destination = sanitizeText(body.destination, 120);
  const days = Math.max(1, Number(body.days) || 3);
  const duration = sanitizeText(body.duration, 40) || `${days} Days`;
  const price = Math.max(0, Number(body.price) || 0);
  const discountPrice =
    body.discountPrice != null && Number(body.discountPrice) > 0
      ? Number(body.discountPrice)
      : null;
  const description = sanitizeText(body.description, 4000);

  if (!title || !slug || !destination || !description) {
    return NextResponse.json(
      { error: "Title, slug, destination, and description are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const existing = await db.queryOne(
    `SELECT id FROM public.tours WHERE slug = $1`,
    [slug]
  );
  if (existing) {
    return NextResponse.json(
      { error: `A tour with slug '${slug}' already exists.` },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const image = sanitizeUrl(body.image) || "/images/dest-hunza.jpg";
  const gallery = Array.isArray(body.gallery)
    ? body.gallery.map((u) => sanitizeUrl(u)).filter(Boolean)
    : [image];
  const inclusions = Array.isArray(body.inclusions)
    ? body.inclusions.map((i) => sanitizeText(i, 200)).filter(Boolean)
    : [];
  const exclusions = Array.isArray(body.exclusions)
    ? body.exclusions.map((i) => sanitizeText(i, 200)).filter(Boolean)
    : [];
  const highlights = Array.isArray(body.highlights)
    ? body.highlights.map((i) => sanitizeText(i, 200)).filter(Boolean)
    : [];

  await db.execute(
    `
    INSERT INTO public.tours (
      id, slug, title, duration, days, price, discount_price, destination,
      destination_slug, category_slug, difficulty, group_size, available_seats,
      departure_date, return_date, hotel_details, transport_details, image,
      gallery_json, inclusions_json, exclusions_json, highlights_json,
      description, rating, reviews_count, view_count, featured_on_home,
      is_published, seo_title, seo_description, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19::jsonb, $20::jsonb, $21::jsonb, $22::jsonb, $23, 4.9, 0, 0, $24, $25, $26, $27, $28, $29)
  `,
    [
      id,
      slug,
      title,
      duration,
      days,
      price,
      discountPrice,
      destination,
      sanitizeSlug(body.destinationSlug || destination),
      sanitizeSlug(body.categorySlug || "cultural-adventure"),
      sanitizeText(body.difficulty, 30) || "Easy",
      sanitizeText(body.groupSize, 40) || "2 – 12 Guests",
      Math.max(0, Number(body.availableSeats ?? 12)),
      sanitizeText(body.departureDate, 30) || null,
      sanitizeText(body.returnDate, 30) || null,
      sanitizeText(body.hotelDetails, 500) || null,
      sanitizeText(body.transportDetails, 500) || null,
      image,
      JSON.stringify(gallery),
      JSON.stringify(inclusions),
      JSON.stringify(exclusions),
      JSON.stringify(highlights),
      description,
      Boolean(body.featuredOnHome),
      body.isPublished !== false,
      sanitizeText(body.seoTitle, 160) || `${title} — ExploreGB`,
      sanitizeText(body.seoDescription, 300) || description.slice(0, 155),
      now,
      now,
    ]
  );

  if (Array.isArray(body.itinerary)) {
    for (let idx = 0; idx < body.itinerary.length; idx++) {
      const step = body.itinerary[idx] as Record<string, unknown>;
      const sTitle = sanitizeText(step.title, 180);
      const sSum = sanitizeText(step.summary, 1000);
      if (sTitle && sSum) {
        await db.execute(
          `INSERT INTO public.tour_itineraries (id, tour_id, day_number, title, summary)
           VALUES ($1, $2, $3, $4, $5)`,
          [crypto.randomUUID(), id, Number(step.day) || idx + 1, sTitle, sSum]
        );
      }
    }
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_TOUR",
    resourceType: "tour",
    resourceId: id,
    details: { title, slug, price },
    request,
  });

  return NextResponse.json({ ok: true, id, slug }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "tours:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Tour id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT * FROM public.tours WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Tour not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const title =
    body.title !== undefined
      ? sanitizeText(body.title, 180)
      : String(existing.title);
  const days =
    body.days !== undefined
      ? Math.max(1, Number(body.days) || 3)
      : Number(existing.days);
  const duration =
    body.duration !== undefined
      ? sanitizeText(body.duration, 40)
      : String(existing.duration);
  const price =
    body.price !== undefined
      ? Math.max(0, Number(body.price) || 0)
      : Number(existing.price);
  const discountPrice =
    body.discountPrice !== undefined
      ? body.discountPrice != null && Number(body.discountPrice) > 0
        ? Number(body.discountPrice)
        : null
      : (existing.discount_price as number | null);
  const destination =
    body.destination !== undefined
      ? sanitizeText(body.destination, 120)
      : String(existing.destination);
  const description =
    body.description !== undefined
      ? sanitizeText(body.description, 4000)
      : String(existing.description);
  const image =
    body.image !== undefined
      ? sanitizeUrl(body.image) || String(existing.image)
      : String(existing.image);
  const availableSeats =
    body.availableSeats !== undefined
      ? Math.max(0, Number(body.availableSeats) || 0)
      : Number(existing.available_seats);
  const isPublished =
    body.isPublished !== undefined
      ? Boolean(body.isPublished)
      : Boolean(existing.is_published);
  const featuredOnHome =
    body.featuredOnHome !== undefined
      ? Boolean(body.featuredOnHome)
      : Boolean(existing.featured_on_home);

  const jsonOrExisting = (arr: unknown, existingVal: unknown) =>
    Array.isArray(arr)
      ? JSON.stringify(arr)
      : typeof existingVal === "string"
        ? existingVal
        : JSON.stringify(existingVal ?? []);

  await db.execute(
    `
    UPDATE public.tours
    SET title = $1, duration = $2, days = $3, price = $4, discount_price = $5,
        destination = $6, difficulty = $7, group_size = $8, available_seats = $9,
        departure_date = $10, return_date = $11, hotel_details = $12, transport_details = $13,
        image = $14, gallery_json = $15::jsonb, inclusions_json = $16::jsonb, exclusions_json = $17::jsonb,
        highlights_json = $18::jsonb, description = $19, featured_on_home = $20, is_published = $21,
        seo_title = $22, seo_description = $23, updated_at = $24
    WHERE id = $25
  `,
    [
      title,
      duration,
      days,
      price,
      discountPrice,
      destination,
      body.difficulty !== undefined
        ? sanitizeText(body.difficulty, 30)
        : String(existing.difficulty),
      body.groupSize !== undefined
        ? sanitizeText(body.groupSize, 40)
        : String(existing.group_size || ""),
      availableSeats,
      body.departureDate !== undefined
        ? sanitizeText(body.departureDate, 30) || null
        : existing.departure_date,
      body.returnDate !== undefined
        ? sanitizeText(body.returnDate, 30) || null
        : existing.return_date,
      body.hotelDetails !== undefined
        ? sanitizeText(body.hotelDetails, 500) || null
        : existing.hotel_details,
      body.transportDetails !== undefined
        ? sanitizeText(body.transportDetails, 500) || null
        : existing.transport_details,
      image,
      jsonOrExisting(
        Array.isArray(body.gallery)
          ? body.gallery.map((u) => sanitizeUrl(u)).filter(Boolean)
          : null,
        existing.gallery_json
      ),
      jsonOrExisting(
        Array.isArray(body.inclusions)
          ? body.inclusions.map((i) => sanitizeText(i, 200)).filter(Boolean)
          : null,
        existing.inclusions_json
      ),
      jsonOrExisting(
        Array.isArray(body.exclusions)
          ? body.exclusions.map((i) => sanitizeText(i, 200)).filter(Boolean)
          : null,
        existing.exclusions_json
      ),
      jsonOrExisting(
        Array.isArray(body.highlights)
          ? body.highlights.map((i) => sanitizeText(i, 200)).filter(Boolean)
          : null,
        existing.highlights_json
      ),
      description,
      featuredOnHome,
      isPublished,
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

  if (Array.isArray(body.itinerary)) {
    await db.execute(
      `DELETE FROM public.tour_itineraries WHERE tour_id = $1`,
      [id]
    );
    for (let idx = 0; idx < body.itinerary.length; idx++) {
      const step = body.itinerary[idx] as Record<string, unknown>;
      const sTitle = sanitizeText(step.title, 180);
      const sSum = sanitizeText(step.summary, 1000);
      if (sTitle && sSum) {
        await db.execute(
          `INSERT INTO public.tour_itineraries (id, tour_id, day_number, title, summary)
           VALUES ($1, $2, $3, $4, $5)`,
          [crypto.randomUUID(), id, Number(step.day) || idx + 1, sTitle, sSum]
        );
      }
    }
  }

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_TOUR",
    resourceType: "tour",
    resourceId: id,
    details: { title, price, isPublished: isPublished ? 1 : 0 },
    request,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "tours:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Tour id required" }, { status: 400 });
  }

  const db = await getDb();
  await db.execute(`DELETE FROM public.tours WHERE id = $1`, [id]);

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_TOUR",
    resourceType: "tour",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
