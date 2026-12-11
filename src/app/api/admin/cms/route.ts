import { NextRequest, NextResponse } from "next/server";
import { getDb, DEFAULT_CMS_SETTINGS } from "@/lib/db";
import { getLiveCmsSettings } from "@/lib/publicData";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { sanitizeText, sanitizeUrl } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "cms:read");
  if (!auth.ok) return auth.response;

  return NextResponse.json({ settings: await getLiveCmsSettings() });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request, "cms:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const current = await getLiveCmsSettings();
  const s = (key: keyof typeof DEFAULT_CMS_SETTINGS, max = 500) =>
    body[key] !== undefined
      ? sanitizeText(body[key], max)
      : String(current[key] ?? "");

  const u = (key: keyof typeof DEFAULT_CMS_SETTINGS) =>
    body[key] !== undefined
      ? sanitizeUrl(body[key]) || String(current[key] ?? "")
      : String(current[key] ?? "");

  const nextSettings = {
    ...current,
    siteName: s("siteName", 60) || current.siteName,
    tagline: s("tagline", 100),
    logoUrl:
      body.logoUrl !== undefined ? sanitizeUrl(body.logoUrl) : current.logoUrl,
    faviconUrl:
      body.faviconUrl !== undefined
        ? sanitizeUrl(body.faviconUrl) || "/favicon.ico"
        : current.faviconUrl,
    heroTitleLine1: s("heroTitleLine1", 120),
    heroTitleLine2: s("heroTitleLine2", 120),
    heroSubtitle: s("heroSubtitle", 300),
    heroImage: u("heroImage"),
    heroBadgeTop: s("heroBadgeTop", 40),
    heroBadgeBottom: s("heroBadgeBottom", 40),
    whyChooseTitle: s("whyChooseTitle", 120),
    partnerCtaLabel: s("partnerCtaLabel", 60),
    partnerCtaSubtext: s("partnerCtaSubtext", 120),
    newsletterTitle: s("newsletterTitle", 120),
    newsletterSubtitle: s("newsletterSubtitle", 200),
    aboutTitle: s("aboutTitle", 160),
    aboutParagraph1: s("aboutParagraph1", 1500),
    aboutParagraph2: s("aboutParagraph2", 1500),
    contactEmail: s("contactEmail", 140),
    contactPhone: s("contactPhone", 140),
    gilgitAddress: s("gilgitAddress", 240),
    skarduAddress: s("skarduAddress", 240),
    officeHours: s("officeHours", 120),
    footerCopyright: s("footerCopyright", 160),
    footerNote: s("footerNote", 240),
    socialFacebook: u("socialFacebook"),
    socialYoutube: u("socialYoutube"),
    socialInstagram: u("socialInstagram"),
    socialWhatsapp: u("socialWhatsapp"),
    services: Array.isArray(body.services)
      ? body.services
          .map((item: Record<string, unknown>) => ({
            title: sanitizeText(item.title, 100),
            description: sanitizeText(item.description, 300),
          }))
          .filter((x) => x.title)
      : current.services,
    faqs: Array.isArray(body.faqs)
      ? body.faqs
          .map((item: Record<string, unknown>) => ({
            q: sanitizeText(item.q, 240),
            a: sanitizeText(item.a, 1200),
          }))
          .filter((x) => x.q && x.a)
      : current.faqs,
    seo:
      body.seo && typeof body.seo === "object"
        ? {
            siteTitle:
              sanitizeText(
                (body.seo as Record<string, unknown>).siteTitle,
                140
              ) || current.seo.siteTitle,
            metaDescription:
              sanitizeText(
                (body.seo as Record<string, unknown>).metaDescription,
                300
              ) || current.seo.metaDescription,
            ogImage:
              sanitizeUrl((body.seo as Record<string, unknown>).ogImage) ||
              current.seo.ogImage,
            canonicalBase:
              sanitizeUrl(
                (body.seo as Record<string, unknown>).canonicalBase
              ) || current.seo.canonicalBase,
            robotsAllowAll:
              (body.seo as Record<string, unknown>).robotsAllowAll !== undefined
                ? Boolean((body.seo as Record<string, unknown>).robotsAllowAll)
                : current.seo.robotsAllowAll,
          }
        : current.seo,
  };

  const db = await getDb();
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO public.website_settings (key, value_json, updated_at)
     VALUES ('cms', $1::jsonb, $2)
     ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
    [JSON.stringify(nextSettings), now]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_WEBSITE_CMS",
    resourceType: "website_settings",
    resourceId: "cms",
    request,
  });

  return NextResponse.json({ ok: true, settings: nextSettings });
}
