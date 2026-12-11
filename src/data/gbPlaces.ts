import rawPlaces from "./gbPlaces.json";
import { hotels, Hotel } from "./tourismData";
import {
  GBPlace,
  GBPlaceSummary,
  GBDistrict,
  ALL_DISTRICTS,
  ALL_CATEGORIES,
  getDistrictMeta,
  getTravelGuidance,
} from "./gbMeta";

export * from "./gbMeta";

export const gbPlaces: GBPlace[] = rawPlaces as GBPlace[];

export function toPlaceSummary(place: GBPlace): GBPlaceSummary {
  return {
    id: place.id,
    slug: place.slug,
    name: place.name,
    district: place.district,
    category: place.category,
    lat: place.lat,
    lng: place.lng,
    elevationMeters: place.elevationMeters,
    introSnippet: place.intro
      ? place.intro.slice(0, 165)
      : `Documented ${place.category.toLowerCase()} in ${place.district} District, Gilgit-Baltistan.`,
    photoCount: place.gallery.length,
    leadPhoto: place.gallery[0] ?? null,
  };
}

export function queryPlaces({
  district = "All",
  category = "All",
  q = "",
  photosOnly = false,
  offset = 0,
  limit = 24,
}: {
  district?: string;
  category?: string;
  q?: string;
  photosOnly?: boolean;
  offset?: number;
  limit?: number;
}) {
  const query = q.trim().toLowerCase();
  const filtered = gbPlaces.filter((place) => {
    if (district !== "All" && place.district !== district) return false;
    if (category !== "All" && place.category !== category) return false;
    if (photosOnly && place.gallery.length === 0) return false;
    if (query) {
      const match =
        place.name.toLowerCase().includes(query) ||
        place.district.toLowerCase().includes(query) ||
        place.category.toLowerCase().includes(query) ||
        place.intro.toLowerCase().includes(query);
      if (!match) return false;
    }
    return true;
  });

  const safeOffset = Math.max(0, offset);
  const safeLimit = Math.min(Math.max(1, limit), 60);
  const items = filtered
    .slice(safeOffset, safeOffset + safeLimit)
    .map(toPlaceSummary);

  return {
    total: filtered.length,
    items,
    hasMore: safeOffset + items.length < filtered.length,
  };
}

export function getPlaceBySlug(slug: string): GBPlace | undefined {
  return gbPlaces.find((p) => p.slug === slug);
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function getNearbyPlaces(
  place: GBPlace,
  limit = 6
): { place: GBPlace; distanceKm: number | null }[] {
  if (place.lat != null && place.lng != null) {
    const withDist: { place: GBPlace; distanceKm: number }[] = [];
    for (const candidate of gbPlaces) {
      if (candidate.slug === place.slug) continue;
      if (candidate.lat == null || candidate.lng == null) continue;
      const d = haversineKm(place.lat, place.lng, candidate.lat, candidate.lng);
      withDist.push({ place: candidate, distanceKm: Math.round(d * 10) / 10 });
    }
    withDist.sort((a, b) => a.distanceKm - b.distanceKm);
    return withDist.slice(0, limit);
  }

  return gbPlaces
    .filter((p) => p.slug !== place.slug && p.district === place.district)
    .slice(0, limit)
    .map((p) => ({ place: p, distanceKm: null }));
}

const DISTRICT_FALLBACK_HOTEL_MAP: Record<GBDistrict, string[]> = {
  Gilgit: ["Gilgit"],
  Skardu: ["Skardu"],
  Hunza: ["Hunza", "Passu"],
  Nagar: ["Nagar", "Hunza", "Gilgit"],
  Ghanche: ["Khaplu", "Skardu"],
  Ghizer: ["Gilgit"],
  Astore: ["Astore", "Fairy Meadows"],
  Diamer: ["Fairy Meadows", "Gilgit"],
  Shigar: ["Skardu"],
  Kharmang: ["Skardu"],
};

export function getNearbyHotelsForDistrict(district: GBDistrict): {
  inDistrict: Hotel[];
  nearestRegional: Hotel[];
} {
  const directLocations = DISTRICT_FALLBACK_HOTEL_MAP[district] || ["Gilgit"];
  const primaryLoc = directLocations[0].toLowerCase();

  const inDistrict = hotels.filter((h) => {
    const loc = h.location.toLowerCase();
    if (district === "Hunza") return loc === "hunza" || loc === "passu";
    if (district === "Ghanche") return loc === "khaplu";
    if (district === "Diamer") return loc === "fairy meadows";
    return loc === district.toLowerCase() || loc === primaryLoc;
  });

  if (inDistrict.length > 0) {
    return { inDistrict, nearestRegional: [] };
  }

  const nearestRegional = hotels.filter((h) =>
    directLocations.some((dl) => h.location.toLowerCase() === dl.toLowerCase())
  );
  return { inDistrict: [], nearestRegional };
}

export { ALL_DISTRICTS, ALL_CATEGORIES, getDistrictMeta, getTravelGuidance };
