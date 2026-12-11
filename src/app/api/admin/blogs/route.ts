import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getLiveBlogPosts } from "@/lib/publicData";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  isValidUuid,
  sanitizeRichText,
  sanitizeSlug,
  sanitizeText,
  sanitizeUrl,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "blogs:read");
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    posts: await getLiveBlogPosts({ includeDrafts: true }),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "blogs:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const title = sanitizeText(body.title, 200);
  const slug = sanitizeSlug(body.slug || title);
  const excerpt = sanitizeText(body.excerpt, 500);
  const content = sanitizeRichText(body.content, 20000);
  const status =
    body.status === "Published" || body.status === "Scheduled"
      ? body.status
      : "Draft";

  if (!title || !slug || !excerpt || !content) {
    return NextResponse.json(
      { error: "Title, slug, excerpt, and content are required." },
      { status: 400 }
    );
  }

  const db = await getDb();
  if (
    await db.queryOne(`SELECT id FROM public.blog_posts WHERE slug = $1`, [slug])
  ) {
    return NextResponse.json(
      { error: `A post with slug '${slug}' already exists.` },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const tags = Array.isArray(body.tags)
    ? body.tags.map((t) => sanitizeText(t, 40)).filter(Boolean)
    : [];

  const publishedAt =
    status === "Published"
      ? sanitizeText(body.publishedAt, 40) || now
      : status === "Scheduled"
        ? sanitizeText(body.publishedAt, 40) || now
        : null;

  await db.execute(
    `
    INSERT INTO public.blog_posts (
      id, slug, title, excerpt, content, featured_image, category, tags_json,
      status, published_at, author_name, seo_title, seo_description, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, $14, $15)
  `,
    [
      id,
      slug,
      title,
      excerpt,
      content,
      sanitizeUrl(body.featuredImage) || "/images/dest-hunza.jpg",
      sanitizeText(body.category, 80) || "Travel Guides",
      JSON.stringify(tags),
      status,
      publishedAt,
      auth.admin.full_name,
      sanitizeText(body.seoTitle, 160) || `${title} — ExploreGB Blog`,
      sanitizeText(body.seoDescription, 300) || excerpt.slice(0, 155),
      now,
      now,
    ]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "CREATE_BLOG_POST",
    resourceType: "blog_post",
    resourceId: id,
    details: { title, slug, status },
    request,
  });

  return NextResponse.json({ ok: true, id, slug }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(request, "blogs:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = sanitizeText(body.id, 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Post id required" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT * FROM public.blog_posts WHERE id = $1`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const status =
    body.status === "Published" ||
    body.status === "Scheduled" ||
    body.status === "Draft"
      ? body.status
      : String(existing.status);

  const publishedAt =
    status === "Published"
      ? sanitizeText(body.publishedAt, 40) ||
        (existing.published_at ? String(existing.published_at) : now)
      : status === "Scheduled"
        ? sanitizeText(body.publishedAt, 40) ||
          (existing.published_at ? String(existing.published_at) : now)
        : null;

  const tagsJson = Array.isArray(body.tags)
    ? JSON.stringify(body.tags.map((t) => sanitizeText(t, 40)).filter(Boolean))
    : typeof existing.tags_json === "string"
      ? existing.tags_json
      : JSON.stringify(existing.tags_json ?? []);

  await db.execute(
    `
    UPDATE public.blog_posts
    SET title = $1, excerpt = $2, content = $3, featured_image = $4, category = $5,
        tags_json = $6::jsonb, status = $7, published_at = $8, seo_title = $9, seo_description = $10,
        updated_at = $11
    WHERE id = $12
  `,
    [
      body.title !== undefined
        ? sanitizeText(body.title, 200)
        : existing.title,
      body.excerpt !== undefined
        ? sanitizeText(body.excerpt, 500)
        : existing.excerpt,
      body.content !== undefined
        ? sanitizeRichText(body.content, 20000)
        : existing.content,
      body.featuredImage !== undefined
        ? sanitizeUrl(body.featuredImage) || existing.featured_image
        : existing.featured_image,
      body.category !== undefined
        ? sanitizeText(body.category, 80)
        : existing.category,
      tagsJson,
      status,
      publishedAt,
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

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_BLOG_POST",
    resourceType: "blog_post",
    resourceId: id,
    details: { status },
    request,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "blogs:write");
  if (!auth.ok) return auth.response;

  const id = sanitizeText(request.nextUrl.searchParams.get("id"), 80);
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Post id required" }, { status: 400 });
  }

  const db = await getDb();
  await db.execute(`DELETE FROM public.blog_posts WHERE id = $1`, [id]);

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_BLOG_POST",
    resourceType: "blog_post",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
