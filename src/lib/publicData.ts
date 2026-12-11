import { getDb, DEFAULT_CMS_SETTINGS, type PgDb } from "./db";
import type {
  Destination,
  Hotel,
  HotelRoomType,
  TourPackage,
  Testimonial,
} from "@/data/tourismData";
import { isValidUuid } from "./security";

export type CmsSettings = typeof DEFAULT_CMS_SETTINGS;

export async function getLiveCmsSettings(): Promise<CmsSettings> {
  const db = await getDb();
  const row = await db.queryOne<{ value_json: unknown }>(
    `SELECT value_json FROM public.website_settings WHERE key = 'cms'`
  );
  if (!row) return DEFAULT_CMS_SETTINGS;
  try {
    const parsed =
      typeof row.value_json === "string"
        ? JSON.parse(row.value_json)
        : row.value_json;
    return {
      ...DEFAULT_CMS_SETTINGS,
      ...(typeof parsed === "object" && parsed !== null ? parsed : {}),
    };
  } catch {
    return DEFAULT_CMS_SETTINGS;
  }
}

export interface LiveTourPackage extends TourPackage {
  id: string;
  discountPrice: number | null;
  availableSeats: number;
  departureDate: string | null;
  returnDate: string | null;
  hotelDetails: string | null;
  transportDetails: string | null;
  exclusions: string[];
  categorySlug: string;
  gallery: string[];
  isPublished: boolean;
  viewCount: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

export async function getLiveTours(options?: {
  includeUnpublished?: boolean;
}): Promise<LiveTourPackage[]> {
  const db = await getDb();
  const where = options?.includeUnpublished ? "" : "WHERE is_published = TRUE";
  const rows = await db.query<Record<string, unknown>>(
    `SELECT * FROM public.tours ${where} ORDER BY featured_on_home DESC, created_at DESC`
  );

  if (rows.length === 0) return [];

  const allItinRows = await db.query<{
    tour_id: string;
    day_number: number;
    title: string;
    summary: string;
  }>(
    `SELECT tour_id, day_number, title, summary FROM public.tour_itineraries ORDER BY day_number ASC`
  );

  const itinMap = new Map<
    string,
    { day: number; title: string; summary: string }[]
  >();
  for (const i of allItinRows) {
    const list = itinMap.get(i.tour_id) ?? [];
    list.push({ day: i.day_number, title: i.title, summary: i.summary });
    itinMap.set(i.tour_id, list);
  }

  return rows.map((r) => {
    const id = String(r.id);
    return {
      id,
      slug: String(r.slug),
      title: String(r.title),
      duration: String(r.duration),
      days: Number(r.days),
      price: Number(r.price),
      discountPrice: r.discount_price != null ? Number(r.discount_price) : null,
      destination: String(r.destination),
      destinationSlug: String(r.destination_slug || ""),
      categorySlug: String(r.category_slug || "cultural-adventure"),
      difficulty: (String(r.difficulty) as TourPackage["difficulty"]) || "Easy",
      groupSize: String(r.group_size || "2 – 12 Guests"),
      availableSeats: Number(r.available_seats ?? 12),
      departureDate: r.departure_date ? String(r.departure_date) : null,
      returnDate: r.return_date ? String(r.return_date) : null,
      hotelDetails: r.hotel_details ? String(r.hotel_details) : null,
      transportDetails: r.transport_details ? String(r.transport_details) : null,
      image: String(r.image || "/images/dest-hunza.jpg"),
      gallery: safeJsonArray(r.gallery_json),
      featuredOnHome: Boolean(r.featured_on_home),
      rating: Number(r.rating ?? 4.8),
      reviewsCount: Number(r.reviews_count ?? 0),
      viewCount: Number(r.view_count ?? 0),
      inclusions: safeJsonArray(r.inclusions_json),
      exclusions: safeJsonArray(r.exclusions_json),
      highlights: safeJsonArray(r.highlights_json),
      itinerary: itinMap.get(id) ?? [],
      description: String(r.description || ""),
      isPublished: Boolean(r.is_published),
      seoTitle: r.seo_title ? String(r.seo_title) : null,
      seoDescription: r.seo_description ? String(r.seo_description) : null,
    };
  });
}

export async function getLiveTourBySlug(
  slug: string
): Promise<LiveTourPackage | null> {
  const all = await getLiveTours({ includeUnpublished: false });
  return all.find((t) => t.slug === slug) ?? null;
}

export async function incrementTourView(slug: string): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      `UPDATE public.tours SET view_count = view_count + 1 WHERE slug = $1`,
      [slug]
    );
  } catch {
    // ignore non-critical counter failure
  }
}

export const DESTINATION_PLACE_CATEGORIES = [
  "Historical Places",
  "Lakes",
  "Mountains",
  "Waterfalls",
  "Hotels",
  "Restaurants",
  "Adventure Activities",
  "Cultural Places",
] as const;

export type DestinationPlaceCategory =
  (typeof DESTINATION_PLACE_CATEGORIES)[number];

export interface LiveDestination extends Destination {
  id: string;
  country: string;
  shortIntro: string;
  gallery: string[];
  displayOrder: number;
  placesCount: number;
  hotelsCount: number;
  travelGuide: string | null;
  isPublished: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface LivePlaceImage {
  id: string;
  placeId: string;
  imageUrl: string;
  thumbnailUrl: string;
  caption: string;
  altText: string;
  isCover: boolean;
  displayOrder: number;
  createdAt: string;
}

export interface LivePlaceContentSection {
  id: string;
  placeId: string;
  heading: string;
  content: string;
  imageUrl: string | null;
  imageCaption: string | null;
  sectionOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface LivePlace {
  id: string;
  destinationId: string;
  destinationName: string;
  destinationSlug: string;
  name: string;
  slug: string;
  category: string;
  shortIntro: string;
  description: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  coordinates: string;
  bestTimeToVisit: string;
  visitorInformation: string;
  featuredImage: string;
  gallery: string[];
  images: LivePlaceImage[];
  sections: LivePlaceContentSection[];
  amenities: string[];
  activities: string[];
  pricePerNight: number | null;
  isFeatured: boolean;
  status: "Published" | "Draft";
  createdAt: string;
  updatedAt: string;
}

export interface LiveHotel extends Hotel {
  id: string;
  destinationId: string | null;
  isPublished: boolean;
}

function mapDestinationRow(
  r: Record<string, unknown>,
  placesCount = 0,
  hotelsCount = 0
): LiveDestination {
  const image = String(r.image || "/images/dest-hunza.jpg");
  const parsedGallery = safeJsonArray(r.gallery_json);
  const gallery = parsedGallery.length > 0 ? parsedGallery : [image];
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    tagline: String(r.tagline || ""),
    shortIntro: String(r.short_intro || r.tagline || ""),
    country: String(r.country || "Pakistan"),
    region: String(r.region || "Gilgit-Baltistan"),
    elevation: String(r.elevation || ""),
    bestSeason: String(r.best_season || "April – October"),
    travelTime: String(r.travel_time || ""),
    image,
    gallery,
    displayOrder: Number(r.display_order ?? 100),
    placesCount,
    hotelsCount,
    featuredOnHome: Boolean(r.featured_on_home),
    rating: Number(r.rating ?? 4.8),
    highlights: safeJsonArray(r.highlights_json),
    description: String(r.description || ""),
    travelGuide: r.travel_guide ? String(r.travel_guide) : null,
    coordinates: String(r.coordinates || ""),
    isPublished: Boolean(r.is_published),
    seoTitle: r.seo_title ? String(r.seo_title) : null,
    seoDescription: r.seo_description ? String(r.seo_description) : null,
  };
}

export async function getLiveDestinations(options?: {
  includeUnpublished?: boolean;
}): Promise<LiveDestination[]> {
  const db = await getDb();
  const where = options?.includeUnpublished ? "" : "WHERE is_published = TRUE";
  const rows = await db.query<Record<string, unknown>>(
    `SELECT * FROM public.destinations ${where} ORDER BY display_order ASC, featured_on_home DESC, name ASC`
  );

  const placeCounts = new Map<string, number>();
  const placeHotelCounts = new Map<string, number>();
  const pcRows = await db.query<{
    destination_id: string;
    category: string;
    cnt: number;
  }>(
    `SELECT destination_id, category, COUNT(*)::int AS cnt
     FROM public.places
     WHERE status = 'Published'
     GROUP BY destination_id, category`
  );
  for (const pc of pcRows) {
    placeCounts.set(
      pc.destination_id,
      (placeCounts.get(pc.destination_id) ?? 0) + Number(pc.cnt)
    );
    if (pc.category === "Hotels") {
      placeHotelCounts.set(
        pc.destination_id,
        (placeHotelCounts.get(pc.destination_id) ?? 0) + Number(pc.cnt)
      );
    }
  }

  const hotelRows = await db.query<{
    destination_id: string | null;
    destination_slug: string | null;
  }>(
    `SELECT destination_id, destination_slug FROM public.hotels WHERE is_published = TRUE`
  );

  return rows.map((r) => {
    const id = String(r.id);
    const slug = String(r.slug);
    const directHotels = hotelRows.filter(
      (h) =>
        h.destination_id === id ||
        (!h.destination_id &&
          (h.destination_slug || "").toLowerCase() === slug.toLowerCase())
    ).length;
    const totalHotels = directHotels + (placeHotelCounts.get(id) ?? 0);
    return mapDestinationRow(r, placeCounts.get(id) ?? 0, totalHotels);
  });
}

export async function getLiveHotels(options?: {
  includeUnpublished?: boolean;
}): Promise<LiveHotel[]> {
  const db = await getDb();
  const where = options?.includeUnpublished ? "" : "WHERE is_published = TRUE";
  const rows = await db.query<Record<string, unknown>>(
    `SELECT * FROM public.hotels ${where} ORDER BY featured_on_home DESC, rating DESC`
  );

  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    location: String(r.location),
    destinationId: r.destination_id ? String(r.destination_id) : null,
    destinationSlug: String(r.destination_slug || ""),
    rating: Number(r.rating ?? 4.7),
    reviewsCount: Number(r.reviews_count ?? 0),
    pricePerNight: Number(r.price_per_night ?? 0),
    badge: String(r.badge || "VERIFIED STAY"),
    image: String(r.image || "/images/hotel-mountain-pearl.jpg"),
    featuredOnHome: Boolean(r.featured_on_home),
    amenities: safeJsonArray(r.amenities_json),
    roomTypes: safeJsonRoomTypes(r.room_types_json),
    description: String(r.description || ""),
    address: String(r.address || ""),
    isPublished: Boolean(r.is_published),
  }));
}

function mapPlaceRow(
  r: Record<string, unknown>,
  imagesMap: Map<string, LivePlaceImage[]>,
  sectionsMap: Map<string, LivePlaceContentSection[]>
): LivePlace {
  const id = String(r.id);
  const images = imagesMap.get(id) ?? [];
  const sections = sectionsMap.get(id) ?? [];
  const coverImageRow = images.find((img) => img.isCover) ?? images[0];
  const featuredImage =
    coverImageRow?.imageUrl ||
    String(r.featured_image || r.destination_image || "/images/dest-hunza.jpg");
  const parsedGallery = safeJsonArray(r.gallery_json);
  const gallery =
    images.length > 0
      ? images.map((img) => img.imageUrl)
      : parsedGallery.length > 0
        ? parsedGallery
        : [featuredImage];

  return {
    id,
    destinationId: String(r.destination_id),
    destinationName: String(r.destination_name || ""),
    destinationSlug: String(r.destination_slug || ""),
    name: String(r.name),
    slug: String(r.slug),
    category: String(r.category || "Cultural Places"),
    shortIntro: String(r.short_intro || ""),
    description: String(r.description || ""),
    address: String(r.address || ""),
    latitude: r.latitude != null ? Number(r.latitude) : null,
    longitude: r.longitude != null ? Number(r.longitude) : null,
    coordinates: String(r.coordinates || ""),
    bestTimeToVisit: String(r.best_time_to_visit || ""),
    visitorInformation: String(r.visitor_information || ""),
    featuredImage,
    gallery,
    images,
    sections,
    amenities: safeJsonArray(r.amenities_json),
    activities: safeJsonArray(r.activities_json),
    pricePerNight: r.price_per_night != null ? Number(r.price_per_night) : null,
    isFeatured: Boolean(r.is_featured),
    status: String(r.status || "Published") === "Draft" ? "Draft" : "Published",
    createdAt: String(r.created_at || ""),
    updatedAt: String(r.updated_at || ""),
  };
}

async function loadPlaceRelations(db: PgDb) {
  const imagesMap = new Map<string, LivePlaceImage[]>();
  const sectionsMap = new Map<string, LivePlaceContentSection[]>();

  const [imgRows, secRows] = await Promise.all([
    db.query<Record<string, unknown>>(
      `SELECT * FROM public.place_images ORDER BY display_order ASC, created_at ASC`
    ),
    db.query<Record<string, unknown>>(
      `SELECT * FROM public.place_content_sections ORDER BY section_order ASC, created_at ASC`
    ),
  ]);

  for (const row of imgRows) {
    const placeId = String(row.place_id);
    const arr = imagesMap.get(placeId) ?? [];
    arr.push({
      id: String(row.id),
      placeId,
      imageUrl: String(row.image_url),
      thumbnailUrl: String(row.thumbnail_url || row.image_url),
      caption: String(row.caption || ""),
      altText: String(row.alt_text || ""),
      isCover: Boolean(row.is_cover),
      displayOrder: Number(row.display_order ?? 0),
      createdAt: String(row.created_at || ""),
    });
    imagesMap.set(placeId, arr);
  }

  for (const row of secRows) {
    const placeId = String(row.place_id);
    const arr = sectionsMap.get(placeId) ?? [];
    arr.push({
      id: String(row.id),
      placeId,
      heading: String(row.heading),
      content: String(row.content),
      imageUrl: row.image_url ? String(row.image_url) : null,
      imageCaption: row.image_caption ? String(row.image_caption) : null,
      sectionOrder: Number(row.section_order ?? 0),
      createdAt: String(row.created_at || ""),
      updatedAt: String(row.updated_at || ""),
    });
    sectionsMap.set(placeId, arr);
  }

  return { imagesMap, sectionsMap };
}

export async function getLivePlaces(options?: {
  destinationId?: string;
  destinationSlug?: string;
  category?: string;
  includeDrafts?: boolean;
  search?: string;
}): Promise<LivePlace[]> {
  const db = await getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (!options?.includeDrafts) {
    clauses.push(`p.status = 'Published'`);
  }
  if (options?.destinationId && options.destinationId !== "all") {
    if (!isValidUuid(options.destinationId)) return [];
    clauses.push(`p.destination_id = $${idx++}`);
    params.push(options.destinationId);
  }
  if (options?.destinationSlug && options.destinationSlug !== "all") {
    clauses.push(`LOWER(d.slug) = LOWER($${idx++})`);
    params.push(options.destinationSlug);
  }
  if (options?.category && options.category !== "all") {
    clauses.push(`p.category = $${idx++}`);
    params.push(options.category);
  }
  if (options?.search && options.search.trim()) {
    const q = `%${options.search.trim()}%`;
    clauses.push(
      `(p.name ILIKE $${idx} OR COALESCE(p.short_intro, '') ILIKE $${idx} OR p.description ILIKE $${idx} OR COALESCE(p.address, '') ILIKE $${idx})`
    );
    idx += 1;
    params.push(q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await db.query<Record<string, unknown>>(
    `SELECT p.*, d.name AS destination_name, d.slug AS destination_slug, d.image AS destination_image
     FROM public.places p
     INNER JOIN public.destinations d ON d.id = p.destination_id
     ${where}
     ORDER BY p.is_featured DESC, p.created_at DESC, p.name ASC`,
    params
  );

  const { imagesMap, sectionsMap } = await loadPlaceRelations(db);
  return rows.map((r) => mapPlaceRow(r, imagesMap, sectionsMap));
}

export async function getLivePlaceById(
  placeId: string
): Promise<LivePlace | null> {
  if (!isValidUuid(placeId)) return null;
  const db = await getDb();
  const row = await db.queryOne<Record<string, unknown>>(
    `SELECT p.*, d.name AS destination_name, d.slug AS destination_slug, d.image AS destination_image
     FROM public.places p
     INNER JOIN public.destinations d ON d.id = p.destination_id
     WHERE p.id = $1`,
    [placeId]
  );
  if (!row) return null;
  const { imagesMap, sectionsMap } = await loadPlaceRelations(db);
  return mapPlaceRow(row, imagesMap, sectionsMap);
}

export async function getLivePlaceDetail(
  destinationSlug: string,
  placeSlug: string,
  options?: { includeDrafts?: boolean }
) {
  const destinations = await getLiveDestinations({
    includeUnpublished: Boolean(options?.includeDrafts),
  });
  const destination =
    destinations.find(
      (d) => d.slug.toLowerCase() === destinationSlug.toLowerCase()
    ) ?? null;

  if (!destination) {
    return null;
  }

  const placesInDest = await getLivePlaces({
    destinationId: destination.id,
    includeDrafts: Boolean(options?.includeDrafts),
  });

  const targetLower = placeSlug.toLowerCase();
  const place =
    placesInDest.find((p) => p.slug.toLowerCase() === targetLower) ??
    placesInDest.find(
      (p) =>
        p.slug.toLowerCase() === `${targetLower}-${destination.slug.toLowerCase()}`
    ) ??
    null;

  if (!place) {
    return null;
  }

  const publishedSiblings = placesInDest.filter(
    (p) => p.id !== place.id && p.status === "Published"
  );
  const nearbyPlaces = publishedSiblings
    .filter((p) => p.category !== "Hotels")
    .slice(0, 4);
  const relatedPlaces = publishedSiblings.slice(0, 6);

  const [allHotels, allTours] = await Promise.all([
    getLiveHotels({ includeUnpublished: false }),
    getLiveTours({ includeUnpublished: false }),
  ]);

  const hotels = allHotels.filter(
    (h) =>
      h.destinationId === destination.id ||
      (!h.destinationId &&
        h.destinationSlug.toLowerCase() === destination.slug.toLowerCase())
  );

  const tours = allTours.filter(
    (t) =>
      t.destinationSlug.toLowerCase() === destination.slug.toLowerCase() ||
      t.destination.toLowerCase().includes(destination.name.toLowerCase())
  );

  return {
    destination,
    place,
    nearbyPlaces,
    relatedPlaces,
    hotels: hotels.slice(0, 3),
    tours: tours.slice(0, 3),
  };
}

export async function getLiveDestinationBundle(slugOrId: string) {
  const allDestinations = await getLiveDestinations({
    includeUnpublished: false,
  });
  const destination =
    allDestinations.find(
      (d) =>
        d.slug.toLowerCase() === slugOrId.toLowerCase() ||
        d.id.toLowerCase() === slugOrId.toLowerCase()
    ) ?? null;

  if (!destination) {
    return {
      destination: null,
      places: [] as LivePlace[],
      hotels: [] as LiveHotel[],
      tours: [] as LiveTourPackage[],
      relatedDestinations: allDestinations.slice(0, 6),
    };
  }

  const [places, allHotels, allTours] = await Promise.all([
    getLivePlaces({ destinationId: destination.id, includeDrafts: false }),
    getLiveHotels({ includeUnpublished: false }),
    getLiveTours({ includeUnpublished: false }),
  ]);

  const hotels = allHotels.filter(
    (h) =>
      h.destinationId === destination.id ||
      (!h.destinationId &&
        h.destinationSlug.toLowerCase() === destination.slug.toLowerCase())
  );

  const destNameLower = destination.name.toLowerCase();
  const destSlugLower = destination.slug.toLowerCase();
  const tours = allTours.filter(
    (t) =>
      t.destinationSlug.toLowerCase() === destSlugLower ||
      t.destination.toLowerCase().includes(destNameLower)
  );

  const relatedDestinations = allDestinations
    .filter((d) => d.id !== destination.id)
    .slice(0, 6);

  return {
    destination,
    places,
    hotels,
    tours,
    relatedDestinations,
  };
}

export async function getLiveTestimonials(): Promise<Testimonial[]> {
  const db = await getDb();
  const rows = await db.query<Record<string, unknown>>(
    `SELECT * FROM public.reviews WHERE status = 'Approved' ORDER BY featured_testimonial DESC, created_at DESC`
  );

  return rows.map((r) => {
    const name = String(r.customer_name || "Traveler");
    const parts = name.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
    return {
      id: String(r.id),
      name,
      location: String(r.location || "Gilgit-Baltistan"),
      trip: String(r.trip_title || "Verified Stay"),
      rating: Number(r.rating ?? 5),
      quote: String(r.quote || ""),
      avatar: r.avatar ? String(r.avatar) : undefined,
      initials: initials || "TR",
      date: new Date(String(r.created_at)).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
    };
  });
}

export interface LiveBlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  category: string;
  tags: string[];
  status: "Draft" | "Published" | "Scheduled";
  publishedAt: string | null;
  authorName: string;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt: string;
}

export async function getLiveBlogPosts(options?: {
  includeDrafts?: boolean;
}): Promise<LiveBlogPost[]> {
  const db = await getDb();
  const nowIso = new Date().toISOString();
  const rows = options?.includeDrafts
    ? await db.query<Record<string, unknown>>(
        `SELECT * FROM public.blog_posts ORDER BY COALESCE(published_at, created_at) DESC`
      )
    : await db.query<Record<string, unknown>>(
        `SELECT * FROM public.blog_posts
         WHERE (status = 'Published' OR (status = 'Scheduled' AND published_at IS NOT NULL AND published_at <= $1))
         ORDER BY COALESCE(published_at, created_at) DESC`,
        [nowIso]
      );

  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    excerpt: String(r.excerpt),
    content: String(r.content),
    featuredImage: String(r.featured_image || "/images/dest-hunza.jpg"),
    category: String(r.category || "Travel Guides"),
    tags: safeJsonArray(r.tags_json),
    status: String(r.status) as LiveBlogPost["status"],
    publishedAt: r.published_at ? String(r.published_at) : null,
    authorName: String(r.author_name || "ExploreGB Editorial"),
    seoTitle: r.seo_title ? String(r.seo_title) : null,
    seoDescription: r.seo_description ? String(r.seo_description) : null,
    createdAt: String(r.created_at),
  }));
}

function safeJsonArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function safeJsonRoomTypes(raw: unknown): HotelRoomType[] {
  if (Array.isArray(raw)) return raw as HotelRoomType[];
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
