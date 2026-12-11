import { getDb, DEFAULT_CMS_SETTINGS } from "./db";
import type {
  Destination,
  Hotel,
  HotelRoomType,
  TourPackage,
  Testimonial,
} from "@/data/tourismData";

export type CmsSettings = typeof DEFAULT_CMS_SETTINGS;

export function getLiveCmsSettings(): CmsSettings {
  const db = getDb();
  const row = db
    .prepare(`SELECT value_json FROM website_settings WHERE key = 'cms'`)
    .get() as { value_json: string } | undefined;
  if (!row) return DEFAULT_CMS_SETTINGS;
  try {
    return { ...DEFAULT_CMS_SETTINGS, ...JSON.parse(row.value_json) };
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

export function getLiveTours(options?: { includeUnpublished?: boolean }): LiveTourPackage[] {
  const db = getDb();
  const where = options?.includeUnpublished ? "" : "WHERE is_published = 1";
  const rows = db
    .prepare(`SELECT * FROM tours ${where} ORDER BY featured_on_home DESC, created_at DESC`)
    .all() as Record<string, unknown>[];

  const itinStmt = db.prepare(
    `SELECT day_number, title, summary FROM tour_itineraries WHERE tour_id = ? ORDER BY day_number ASC`
  );

  return rows.map((r) => {
    const itinRows = itinStmt.all(String(r.id)) as {
      day_number: number;
      title: string;
      summary: string;
    }[];
    return {
      id: String(r.id),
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
      featuredOnHome: Number(r.featured_on_home) === 1,
      rating: Number(r.rating ?? 4.8),
      reviewsCount: Number(r.reviews_count ?? 0),
      viewCount: Number(r.view_count ?? 0),
      inclusions: safeJsonArray(r.inclusions_json),
      exclusions: safeJsonArray(r.exclusions_json),
      highlights: safeJsonArray(r.highlights_json),
      itinerary: itinRows.map((i) => ({
        day: i.day_number,
        title: i.title,
        summary: i.summary,
      })),
      description: String(r.description || ""),
      isPublished: Number(r.is_published) === 1,
      seoTitle: r.seo_title ? String(r.seo_title) : null,
      seoDescription: r.seo_description ? String(r.seo_description) : null,
    };
  });
}

export function getLiveTourBySlug(slug: string): LiveTourPackage | null {
  const all = getLiveTours({ includeUnpublished: false });
  return all.find((t) => t.slug === slug) ?? null;
}

export function incrementTourView(slug: string) {
  try {
    const db = getDb();
    db.prepare(`UPDATE tours SET view_count = view_count + 1 WHERE slug = ?`).run(slug);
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
    featuredOnHome: Number(r.featured_on_home) === 1,
    rating: Number(r.rating ?? 4.8),
    highlights: safeJsonArray(r.highlights_json),
    description: String(r.description || ""),
    travelGuide: r.travel_guide ? String(r.travel_guide) : null,
    coordinates: String(r.coordinates || ""),
    isPublished: Number(r.is_published) === 1,
    seoTitle: r.seo_title ? String(r.seo_title) : null,
    seoDescription: r.seo_description ? String(r.seo_description) : null,
  };
}

export function getLiveDestinations(options?: {
  includeUnpublished?: boolean;
}): LiveDestination[] {
  const db = getDb();
  const where = options?.includeUnpublished ? "" : "WHERE is_published = 1";
  const rows = db
    .prepare(
      `SELECT * FROM destinations ${where} ORDER BY display_order ASC, featured_on_home DESC, name ASC`
    )
    .all() as Record<string, unknown>[];

  const placeCounts = new Map<string, number>();
  const placeHotelCounts = new Map<string, number>();
  for (const pc of db
    .prepare(
      `SELECT destination_id, category, COUNT(*) AS cnt FROM places WHERE status = 'Published' GROUP BY destination_id, category`
    )
    .all() as { destination_id: string; category: string; cnt: number }[]) {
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

  const hotelRows = db
    .prepare(
      `SELECT destination_id, destination_slug FROM hotels WHERE is_published = 1`
    )
    .all() as { destination_id: string | null; destination_slug: string | null }[];

  return rows.map((r) => {
    const id = String(r.id);
    const slug = String(r.slug);
    const directHotels = hotelRows.filter(
      (h) =>
        h.destination_id === id ||
        (!h.destination_id && (h.destination_slug || "").toLowerCase() === slug.toLowerCase())
    ).length;
    const totalHotels = directHotels + (placeHotelCounts.get(id) ?? 0);
    return mapDestinationRow(r, placeCounts.get(id) ?? 0, totalHotels);
  });
}

export function getLiveHotels(options?: { includeUnpublished?: boolean }): LiveHotel[] {
  const db = getDb();
  const where = options?.includeUnpublished ? "" : "WHERE is_published = 1";
  const rows = db
    .prepare(`SELECT * FROM hotels ${where} ORDER BY featured_on_home DESC, rating DESC`)
    .all() as Record<string, unknown>[];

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
    featuredOnHome: Number(r.featured_on_home) === 1,
    amenities: safeJsonArray(r.amenities_json),
    roomTypes: safeJsonRoomTypes(r.room_types_json),
    description: String(r.description || ""),
    address: String(r.address || ""),
    isPublished: Number(r.is_published) === 1,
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
    isFeatured: Number(r.is_featured) === 1,
    status: String(r.status || "Published") === "Draft" ? "Draft" : "Published",
    createdAt: String(r.created_at || ""),
    updatedAt: String(r.updated_at || ""),
  };
}

function loadPlaceRelations(db: ReturnType<typeof getDb>) {
  const imagesMap = new Map<string, LivePlaceImage[]>();
  const sectionsMap = new Map<string, LivePlaceContentSection[]>();

  const imgRows = db
    .prepare(
      `SELECT * FROM place_images ORDER BY display_order ASC, created_at ASC`
    )
    .all() as Record<string, unknown>[];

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
      isCover: Number(row.is_cover) === 1,
      displayOrder: Number(row.display_order ?? 0),
      createdAt: String(row.created_at || ""),
    });
    imagesMap.set(placeId, arr);
  }

  const secRows = db
    .prepare(
      `SELECT * FROM place_content_sections ORDER BY section_order ASC, created_at ASC`
    )
    .all() as Record<string, unknown>[];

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

export function getLivePlaces(options?: {
  destinationId?: string;
  destinationSlug?: string;
  category?: string;
  includeDrafts?: boolean;
  search?: string;
}): LivePlace[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: string[] = [];

  if (!options?.includeDrafts) {
    clauses.push(`p.status = 'Published'`);
  }
  if (options?.destinationId && options.destinationId !== "all") {
    clauses.push(`p.destination_id = ?`);
    params.push(options.destinationId);
  }
  if (options?.destinationSlug && options.destinationSlug !== "all") {
    clauses.push(`LOWER(d.slug) = LOWER(?)`);
    params.push(options.destinationSlug);
  }
  if (options?.category && options.category !== "all") {
    clauses.push(`p.category = ?`);
    params.push(options.category);
  }
  if (options?.search && options.search.trim()) {
    const q = `%${options.search.trim().toLowerCase()}%`;
    clauses.push(
      `(LOWER(p.name) LIKE ? OR LOWER(COALESCE(p.short_intro, '')) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(COALESCE(p.address, '')) LIKE ?)`
    );
    params.push(q, q, q, q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db
    .prepare(
      `SELECT p.*, d.name AS destination_name, d.slug AS destination_slug, d.image AS destination_image
       FROM places p
       INNER JOIN destinations d ON d.id = p.destination_id
       ${where}
       ORDER BY p.is_featured DESC, p.created_at DESC, p.name ASC`
    )
    .all(...params) as Record<string, unknown>[];

  const { imagesMap, sectionsMap } = loadPlaceRelations(db);
  return rows.map((r) => mapPlaceRow(r, imagesMap, sectionsMap));
}

export function getLivePlaceById(placeId: string): LivePlace | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, d.name AS destination_name, d.slug AS destination_slug, d.image AS destination_image
       FROM places p
       INNER JOIN destinations d ON d.id = p.destination_id
       WHERE p.id = ?`
    )
    .get(placeId) as Record<string, unknown> | undefined;
  if (!row) return null;
  const { imagesMap, sectionsMap } = loadPlaceRelations(db);
  return mapPlaceRow(row, imagesMap, sectionsMap);
}

export function getLivePlaceDetail(
  destinationSlug: string,
  placeSlug: string,
  options?: { includeDrafts?: boolean }
) {
  const destinations = getLiveDestinations({
    includeUnpublished: Boolean(options?.includeDrafts),
  });
  const destination =
    destinations.find(
      (d) => d.slug.toLowerCase() === destinationSlug.toLowerCase()
    ) ?? null;

  if (!destination) {
    return null;
  }

  const placesInDest = getLivePlaces({
    destinationId: destination.id,
    includeDrafts: Boolean(options?.includeDrafts),
  });

  const targetLower = placeSlug.toLowerCase();
  const place =
    placesInDest.find((p) => p.slug.toLowerCase() === targetLower) ??
    placesInDest.find(
      (p) => p.slug.toLowerCase() === `${targetLower}-${destination.slug.toLowerCase()}`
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

  const hotels = getLiveHotels({ includeUnpublished: false }).filter(
    (h) =>
      h.destinationId === destination.id ||
      (!h.destinationId &&
        h.destinationSlug.toLowerCase() === destination.slug.toLowerCase())
  );

  const tours = getLiveTours({ includeUnpublished: false }).filter(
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

export function getLiveDestinationBundle(slugOrId: string) {
  const allDestinations = getLiveDestinations({ includeUnpublished: false });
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

  const places = getLivePlaces({
    destinationId: destination.id,
    includeDrafts: false,
  });

  const allHotels = getLiveHotels({ includeUnpublished: false });
  const hotels = allHotels.filter(
    (h) =>
      h.destinationId === destination.id ||
      (!h.destinationId &&
        h.destinationSlug.toLowerCase() === destination.slug.toLowerCase())
  );

  const allTours = getLiveTours({ includeUnpublished: false });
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

export function getLiveTestimonials(): Testimonial[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM reviews WHERE status = 'Approved' ORDER BY featured_testimonial DESC, created_at DESC`
    )
    .all() as Record<string, unknown>[];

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

export function getLiveBlogPosts(options?: {
  includeDrafts?: boolean;
}): LiveBlogPost[] {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const where = options?.includeDrafts
    ? ""
    : `WHERE (status = 'Published' OR (status = 'Scheduled' AND published_at IS NOT NULL AND published_at <= ?))`;
  const stmt = db.prepare(
    `SELECT * FROM blog_posts ${where} ORDER BY COALESCE(published_at, created_at) DESC`
  );
  const rows = (
    options?.includeDrafts ? stmt.all() : stmt.all(nowIso)
  ) as Record<string, unknown>[];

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
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function safeJsonRoomTypes(raw: unknown): HotelRoomType[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
