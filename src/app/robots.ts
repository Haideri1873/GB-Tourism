import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getLiveCmsSettings } from "@/lib/publicData";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const cms = await getLiveCmsSettings();
  const baseUrl = (cms.seo?.canonicalBase || "https://exploregb.pk").replace(/\/+$/, "");
  const allowAll = cms.seo?.robotsAllowAll !== false;

  return {
    rules: [
      {
        userAgent: "*",
        allow: allowAll ? "/" : undefined,
        disallow: allowAll ? ["/admin", "/api/"] : ["/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
