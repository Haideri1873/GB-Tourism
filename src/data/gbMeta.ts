export type GBDistrict =
  | "Gilgit"
  | "Skardu"
  | "Hunza"
  | "Nagar"
  | "Ghanche"
  | "Ghizer"
  | "Astore"
  | "Diamer"
  | "Shigar"
  | "Kharmang";

export type GBCategory =
  | "Cities"
  | "Towns"
  | "Villages"
  | "Valleys"
  | "Lakes"
  | "Waterfalls"
  | "Mountains"
  | "Glaciers"
  | "Meadows"
  | "Historical Places"
  | "Forts"
  | "Mosques"
  | "Cultural & Heritage Sites"
  | "Viewpoints"
  | "Tourist Spots"
  | "Trekking Destinations"
  | "Rivers & Bridges"
  | "National Parks"
  | "Other Local Places";

export interface GBPhoto {
  url: string;
  caption: string;
  attribution: string;
  license: string;
}

export interface GBPlace {
  id: string;
  slug: string;
  name: string;
  district: GBDistrict;
  category: GBCategory;
  lat: number | null;
  lng: number | null;
  elevationMeters: number | null;
  intro: string;
  historyAndCulture: string | null;
  gallery: GBPhoto[];
  source: string;
  wikiUrl: string | null;
  wikidataId: string | null;
}

export interface GBPlaceSummary {
  id: string;
  slug: string;
  name: string;
  district: GBDistrict;
  category: GBCategory;
  lat: number | null;
  lng: number | null;
  elevationMeters: number | null;
  introSnippet: string;
  photoCount: number;
  leadPhoto: GBPhoto | null;
}

export const TOTAL_GB_PLACES = 1281;

export const ALL_DISTRICTS: {
  id: GBDistrict;
  label: string;
  seat: string;
  accessSummary: string;
  bestSeason: string;
  division: string;
  count: number;
}[] = [
  {
    id: "Gilgit",
    label: "Gilgit",
    seat: "Gilgit City",
    accessSummary:
      "Direct domestic flights to Gilgit Airport (GIL) from Islamabad, or via the Karakoram Highway (N-35).",
    bestSeason: "March – November",
    division: "Gilgit Division",
    count: 148,
  },
  {
    id: "Skardu",
    label: "Skardu",
    seat: "Skardu City",
    accessSummary:
      "Direct flights to Skardu International Airport (KDU) from Islamabad/Lahore, or via the Jaglot–Skardu Road (S-1) off the Karakoram Highway.",
    bestSeason: "April – October",
    division: "Baltistan Division",
    count: 75,
  },
  {
    id: "Hunza",
    label: "Hunza",
    seat: "Karimabad / Aliabad",
    accessSummary:
      "2 to 2.5 hours north of Gilgit along the paved Karakoram Highway (N-35); Upper Hunza (Gojal) continues via the Attabad tunnels toward Khunjerab Pass.",
    bestSeason: "March – November",
    division: "Gilgit Division",
    count: 138,
  },
  {
    id: "Nagar",
    label: "Nagar",
    seat: "Nagarkhas",
    accessSummary:
      "Accessed directly off the Karakoram Highway across the Hunza River via Chalt, Ghulmet, Minapin, or Hoper Valley roads.",
    bestSeason: "April – October",
    division: "Gilgit Division",
    count: 153,
  },
  {
    id: "Ghanche",
    label: "Ghanche (Khaplu)",
    seat: "Khaplu",
    accessSummary:
      "Approx. 2.5 to 3 hours east of Skardu following the Indus and Shyok river valleys.",
    bestSeason: "May – October",
    division: "Baltistan Division",
    count: 132,
  },
  {
    id: "Ghizer",
    label: "Ghizer",
    seat: "Gahkuch",
    accessSummary:
      "West of Gilgit via the Gilgit–Shandur Road through Punial, Gupis, Phander, Yasin, and Ishkoman valleys.",
    bestSeason: "May – October",
    division: "Gilgit Division",
    count: 193,
  },
  {
    id: "Astore",
    label: "Astore",
    seat: "Eidgah (Astore)",
    accessSummary:
      "Turn east off the Karakoram Highway near Jaglot/Thalichi onto the Astore Valley Road (approx. 3 hours from Gilgit).",
    bestSeason: "May – September",
    division: "Diamer Division",
    count: 130,
  },
  {
    id: "Diamer",
    label: "Diamer (Chilas)",
    seat: "Chilas",
    accessSummary:
      "Gateway to Gilgit-Baltistan via the Karakoram Highway (N-35) along the Indus gorge, or seasonally over Babusar Pass (N-15) from Naran/Kaghan.",
    bestSeason: "May – October (Babusar Pass typically June – October)",
    division: "Diamer Division",
    count: 88,
  },
  {
    id: "Shigar",
    label: "Shigar",
    seat: "Shigar",
    accessSummary:
      "45 minutes northeast of Skardu across the Indus; paved road to Shigar and jeep tracks continuing toward Askole and the Braldo Gorge.",
    bestSeason: "April – October",
    division: "Baltistan Division",
    count: 188,
  },
  {
    id: "Kharmang",
    label: "Kharmang",
    seat: "Tolti",
    accessSummary:
      "Southeast of Skardu along the Skardu–Kargil/Kharmang Valley road following the Indus gorge (approx. 2 hours from Skardu).",
    bestSeason: "April – October",
    division: "Baltistan Division",
    count: 36,
  },
];

export const ALL_CATEGORIES: GBCategory[] = [
  "Cities",
  "Towns",
  "Villages",
  "Valleys",
  "Lakes",
  "Waterfalls",
  "Mountains",
  "Glaciers",
  "Meadows",
  "Historical Places",
  "Forts",
  "Mosques",
  "Cultural & Heritage Sites",
  "Viewpoints",
  "Tourist Spots",
  "Trekking Destinations",
  "Rivers & Bridges",
  "National Parks",
  "Other Local Places",
];

export const CATEGORY_COUNTS: Record<GBCategory, number> = {
  Cities: 12,
  Towns: 18,
  Villages: 95,
  Valleys: 53,
  Lakes: 28,
  Waterfalls: 2,
  Mountains: 385,
  Glaciers: 180,
  Meadows: 4,
  "Historical Places": 2,
  Forts: 8,
  Mosques: 3,
  "Cultural & Heritage Sites": 12,
  Viewpoints: 5,
  "Tourist Spots": 9,
  "Trekking Destinations": 4,
  "Rivers & Bridges": 271,
  "National Parks": 19,
  "Other Local Places": 171,
};

export function getDistrictMeta(district: GBDistrict) {
  return ALL_DISTRICTS.find((d) => d.id === district) ?? ALL_DISTRICTS[0];
}

export function getTravelGuidance(place: GBPlace): {
  howToReach: string;
  bestSeason: string;
  travelTips: string[];
  visitorInfo: string[];
} {
  const distMeta = getDistrictMeta(place.district);
  const elevText =
    place.elevationMeters != null
      ? `${place.elevationMeters.toLocaleString("en-US")} m`
      : null;

  let howToReach = `${distMeta.accessSummary} Specific local trail or village road conditions for ${place.name} should be confirmed with regional transport in ${distMeta.seat} prior to departure.`;
  if (
    place.category === "Mountains" ||
    place.category === "Glaciers" ||
    place.category === "Trekking Destinations"
  ) {
    howToReach = `${distMeta.accessSummary} Reaching ${place.name} typically requires onward 4x4 jeep transport and/or multi-day trekking with a licensed mountain guide from the nearest roadhead in ${place.district}.`;
  } else if (place.category === "Cities" || place.category === "Towns") {
    howToReach = `${distMeta.accessSummary} ${place.name} is accessible via regional road links within ${place.district} District.`;
  }

  let bestSeason = distMeta.bestSeason;
  if (place.elevationMeters != null && place.elevationMeters >= 3500) {
    bestSeason = "June – September (high-altitude snow-free window)";
  } else if (place.category === "Glaciers" || place.category === "Mountains") {
    bestSeason = "June – September (expedition & trekking window)";
  }

  const travelTips: string[] = [
    `Verify current road and weather updates in ${distMeta.seat} before setting out—mountain landslides or seasonal snow can alter travel times.`,
    `Carry sufficient PKR cash, as ATMs and mobile data coverage are primarily concentrated in major towns like ${distMeta.seat}.`,
  ];
  if (place.elevationMeters != null && place.elevationMeters >= 3000) {
    travelTips.push(
      `Acclimatize gradually and pack layered cold-weather gear; elevation is documented at ${elevText}.`
    );
  } else {
    travelTips.push(
      "Pack layered clothing for cool mountain evenings even during peak summer months."
    );
  }
  if (
    place.category === "Mosques" ||
    place.category === "Cultural & Heritage Sites" ||
    place.category === "Villages"
  ) {
    travelTips.push(
      "Dress modestly and ask permission before photographing local residents or inside active places of worship."
    );
  }

  const visitorInfo: string[] = [
    `Administrative District: ${distMeta.label} (${distMeta.division})`,
    place.lat != null && place.lng != null
      ? `Verified Coordinates: ${place.lat.toFixed(4)}° N, ${place.lng.toFixed(4)}° E`
      : "Verified Coordinates: Not documented in public geo-records",
    elevText
      ? `Documented Elevation: ${elevText}`
      : "Documented Elevation: Not documented in available records",
    "Entry Fees / Permits: Local municipal, fort, or national park fees (where applicable) are collected on-site; verify current rates locally.",
  ];

  return { howToReach, bestSeason, travelTips, visitorInfo };
}
