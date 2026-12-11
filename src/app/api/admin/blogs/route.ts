import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getLiveBlogPosts } from "@/lib/publicData";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import {
  sanitizeRichText,
  sanitizeSlug,
  sanitizeText,
  sanitizeUrl,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "blogs:read");
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    posts: getLiveBlogPosts({ includeDrafts: true }),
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

  const db = getDb();
  if (db.prepare(`SELECT id FROM blog_posts WHERE slug = ?`).get(slug)) {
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

  db.prepare(
    `
    INSERT INTO blog_posts (
      id, slug, title, excerpt, content, featured_image, category, tags_json,
      status, published_at, author_name, seo_title, seo_description, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `
  ).run(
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
    now
  );

  recordAuditLog({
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
  if (!id) {
    return NextResponse.json({ error: "Post id required" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM blog_posts WHERE id = ?`).get(id) as
    | Record<string, string | number | null>
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const status =
    body.status === "Published" || body.status === "Scheduled" || body.status === "Draft"
      ? body.status
      : String(existing.status);

  const publishedAt =
    status === "Published"
      ? sanitizeText(body.publishedAt, 40) || String(existing.published_at || now)
      : status === "Scheduled"
        ? sanitizeText(body.publishedAt, 40) || String(existing.published_at || now)
        : null;

  db.prepare(
    `
    UPDATE blog_posts
    SET title = ?, excerpt = ?, content = ?, featured_image = ?, category = ?,
        tags_json = ?, status = ?, published_at = ?, seo_title = ?, seo_description = ?,
        updated_at = ?
    WHERE id = ?
  `
  ).run(
    body.title !== undefined ? sanitizeText(body.title, 200) : existing.title,
    body.excerpt !== undefined ? sanitizeText(body.excerpt, 500) : existing.excerpt,
    body.content !== undefined ? sanitizeRichText(body.content, 20000) : existing.content,
    body.featuredImage !== undefined
      ? sanitizeUrl(body.featuredImage) || existing.featured_image
      : existing.featured_image,
    body.category !== undefined ? sanitizeText(body.category, 80) : existing.category,
    Array.isArray(body.tags)
      ? JSON.stringify(body.tags.map((t) => sanitizeText(t, 40)).filter(Boolean))
      : existing.tags_json,
    status,
    publishedAt,
    body.seoTitle !== undefined ? sanitizeText(body.seoTitle, 160) : existing.seo_title,
    body.seoDescription !== undefined
      ? sanitizeText(body.seoDescription, 300)
      : existing.seo_description,
    now,
    id
  );

  recordAuditLog({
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
  if (!id) {
    return NextResponse.json({ error: "Post id required" }, { status: 400 });
  }

  const db = getDb();
  db.prepare(`DELETE FROM blog_posts WHERE id = ?`).run(id);

  recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "DELETE_BLOG_POST",
    resourceType: "blog_post",
    resourceId: id,
    request,
  });

  return NextResponse.json({ ok: true });
}
