import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { gbPlaces } from "@/data/gbPlaces";
import {
  getLiveBlogPosts,
  getLiveCmsSettings,
  getLiveDestinations,
  getLiveHotels,
  getLivePlaces,
  getLiveTours,
} from "@/lib/publicData";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const cms = getLiveCmsSettings();
  const baseUrl = (cms.seo?.canonicalBase || "https://exploregb.pk").replace(/\/+$/, "");
  const now = new Date();

  const staticRoutes = [
    "",
    "/destinations",
    "/hotels",
    "/packages",
    "/places",
    "/blog",
    "/about",
    "/contact",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1.0 : 0.85,
  }));

  const tourRoutes = getLiveTours({ includeUnpublished: false }).map((t) => ({
    url: `${baseUrl}/packages/${t.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const destRoutes = getLiveDestinations({ includeUnpublished: false }).map((d) => ({
    url: `${baseUrl}/destinations/${d.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const hotelRoutes = getLiveHotels({ includeUnpublished: false }).map((h) => ({
    url: `${baseUrl}/hotels/${h.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));

  const blogRoutes = getLiveBlogPosts({ includeDrafts: false }).map((b) => ({
    url: `${baseUrl}/blog/${b.slug}`,
    lastModified: new Date(b.publishedAt || b.createdAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const placeRoutes = gbPlaces.map((p) => ({
    url: `${baseUrl}/places/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.65,
  }));

  const cmsPlaceRoutes = getLivePlaces({ includeDrafts: false }).map((p) => ({
    url: `${baseUrl}/destinations/${p.destinationSlug}/${p.slug}`,
    lastModified: new Date(p.updatedAt || now),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [
    ...staticRoutes,
    ...tourRoutes,
    ...destRoutes,
    ...cmsPlaceRoutes,
    ...hotelRoutes,
    ...blogRoutes,
    ...placeRoutes,
  ];
}
