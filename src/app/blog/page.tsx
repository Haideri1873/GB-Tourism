import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Calendar, ArrowRight, Tag } from "lucide-react";
import { getLiveBlogPosts } from "@/lib/publicData";
import { PageHero } from "@/components/PageHero";

async function BlogListLoader() {
  await connection();
  const posts = await getLiveBlogPosts({ includeDrafts: false });

  return (
    <div className="bg-[#f7f9f7] pb-20">
      <PageHero
        badge="ExploreGB Journal"
        title="Stories & Travel"
        highlight="Guides"
        subtitle="Seasonal road updates, mountain heritage features, and practical tips across Gilgit-Baltistan."
        image="/images/dest-khaplu.jpg"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {posts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-emerald-950/10">
            <h2 className="text-xl font-extrabold text-[#0f241d]">
              No blog posts published yet
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Articles published in the ExploreGB Admin Dashboard will appear here automatically.
            </p>
            <Link
              href="/destinations"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b4635] text-white text-sm font-bold"
            >
              Explore All GB Places
              <ArrowRight className="w-4 h-4 text-[#9ee84b]" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group bg-white rounded-3xl overflow-hidden border border-emerald-950/10 shadow-sm hover:shadow-xl transition flex flex-col h-full"
              >
                <div className="h-52 overflow-hidden bg-slate-100">
                  <img
                    src={post.featuredImage}
                    alt={post.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="inline-flex items-center gap-1 font-bold text-[#0b4635]">
                        <Tag className="w-3.5 h-3.5 text-[#38b058]" />
                        {post.category}
                      </span>
                      {post.publishedAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(post.publishedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-extrabold text-[#0f241d] group-hover:text-[#0b4635] transition">
                      {post.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0b4635]">
                    <span>By {post.authorName}</span>
                    <span className="inline-flex items-center gap-1">
                      Read Article <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function BlogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading ExploreGB Journal...
        </div>
      }
    >
      <BlogListLoader />
    </Suspense>
  );
}
