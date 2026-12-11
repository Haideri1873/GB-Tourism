import React, { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Calendar, Tag } from "lucide-react";
import { getLiveBlogPosts } from "@/lib/publicData";

async function BlogPostLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const posts = await getLiveBlogPosts({ includeDrafts: false });
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <article className="bg-[#f7f9f7] pb-20">
      <section className="relative min-h-[320px] flex items-end bg-[#083326] overflow-hidden">
        <img
          src={post.featuredImage}
          alt={post.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06241b] via-[#06241b]/55 to-black/20" />
        <div className="relative z-10 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 text-white">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-[#9ee84b] mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blog
          </Link>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#9ee84b] font-bold mb-2">
            <span className="inline-flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              {post.category}
            </span>
            {post.publishedAt && (
              <span className="inline-flex items-center gap-1 text-emerald-100">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(post.publishedAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
            {post.title}
          </h1>
          <p className="mt-3 text-sm text-emerald-100">By {post.authorName}</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="bg-white rounded-3xl p-7 sm:p-10 border border-emerald-950/10 shadow-sm space-y-5">
          <p className="text-lg font-semibold text-[#0b4635] leading-relaxed border-l-4 border-[#9ee84b] pl-4">
            {post.excerpt}
          </p>
          <div className="text-slate-700 leading-relaxed whitespace-pre-line text-base">
            {post.content}
          </div>
          {post.tags.length > 0 && (
            <div className="pt-5 border-t border-slate-100 flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="px-3 py-1 rounded-full bg-[#f2f7f4] text-xs font-bold text-[#0b4635]"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading article...
        </div>
      }
    >
      <BlogPostLoader params={params} />
    </Suspense>
  );
}
