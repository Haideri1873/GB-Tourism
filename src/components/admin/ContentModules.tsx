"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Star,
  Copy,
  ExternalLink,
  X,
} from "lucide-react";
import type { CmsSettings, LiveBlogPost } from "@/lib/publicData";

export function CmsModule({
  darkMode,
  mode = "cms",
}: {
  darkMode: boolean;
  mode?: "cms" | "seo";
}) {
  const [settings, setSettings] = useState<CmsSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/cms")
      .then((r) => r.json())
      .then((d) => setSettings(d.settings || null));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) setSavedMsg("Published to live website successfully.");
    } finally {
      setSaving(false);
    }
  };

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  if (!settings) {
    return (
      <div className="py-12 text-center text-xs text-slate-400">
        Loading CMS configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">
            {mode === "seo" ? "SEO & Sitemap Management" : "Website Content Management (CMS)"}
          </h1>
          <p className="text-xs text-slate-400">
            Published changes update the live public website immediately.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer disabled:opacity-60"
        >
          {saving ? "Publishing..." : "Publish Live Changes"}
        </button>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[#38b058] font-bold">
          {savedMsg}
        </div>
      )}

      {mode === "seo" ? (
        <div className={`rounded-2xl border p-6 space-y-4 ${cardCls}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold mb-1">Global Site Title</label>
              <input
                type="text"
                value={settings.seo.siteTitle}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, siteTitle: e.target.value },
                  })
                }
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Canonical Base URL</label>
              <input
                type="text"
                value={settings.seo.canonicalBase}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    seo: { ...settings.seo, canonicalBase: e.target.value },
                  })
                }
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">Global Meta Description</label>
            <textarea
              rows={2}
              value={settings.seo.metaDescription}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seo: { ...settings.seo, metaDescription: e.target.value },
                })
              }
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Default Open Graph (OG) Image URL</label>
            <input
              type="text"
              value={settings.seo.ogImage}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seo: { ...settings.seo, ogImage: e.target.value },
                })
              }
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.seo.robotsAllowAll}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  seo: { ...settings.seo, robotsAllowAll: e.target.checked },
                })
              }
            />
            Allow Search Engine Indexing (robots.txt)
          </label>
          <div className="pt-4 border-t border-inherit flex flex-wrap gap-4">
            <a
              href="/sitemap.xml"
              target="_blank"
              className="inline-flex items-center gap-1 font-bold text-[#38b058] hover:underline"
            >
              Inspect Live sitemap.xml <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              className="inline-flex items-center gap-1 font-bold text-[#38b058] hover:underline"
            >
              Inspect Live robots.txt <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Hero & Banner */}
          <div className={`rounded-2xl border p-6 space-y-4 ${cardCls}`}>
            <h2 className="text-base font-extrabold">Homepage Hero & Banner</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold mb-1">Hero Headline Line 1</label>
                <input
                  type="text"
                  value={settings.heroTitleLine1}
                  onChange={(e) =>
                    setSettings({ ...settings, heroTitleLine1: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Hero Headline Highlight</label>
                <input
                  type="text"
                  value={settings.heroTitleLine2}
                  onChange={(e) =>
                    setSettings({ ...settings, heroTitleLine2: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1">Hero Subtitle</label>
              <input
                type="text"
                value={settings.heroSubtitle}
                onChange={(e) =>
                  setSettings({ ...settings, heroSubtitle: e.target.value })
                }
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold mb-1">Hero Banner Image URL</label>
                <input
                  type="text"
                  value={settings.heroImage}
                  onChange={(e) =>
                    setSettings({ ...settings, heroImage: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Banner Badge Top</label>
                <input
                  type="text"
                  value={settings.heroBadgeTop}
                  onChange={(e) =>
                    setSettings({ ...settings, heroBadgeTop: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Banner Badge Bottom</label>
                <input
                  type="text"
                  value={settings.heroBadgeBottom}
                  onChange={(e) =>
                    setSettings({ ...settings, heroBadgeBottom: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
            </div>
          </div>

          {/* Branding, Header, Footer & Socials */}
          <div className={`rounded-2xl border p-6 space-y-4 ${cardCls}`}>
            <h2 className="text-base font-extrabold">Header, Footer, Brand & Social Links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold mb-1">Site Name</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) =>
                    setSettings({ ...settings, siteName: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Tagline</label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) =>
                    setSettings({ ...settings, tagline: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Footer Copyright</label>
                <input
                  type="text"
                  value={settings.footerCopyright}
                  onChange={(e) =>
                    setSettings({ ...settings, footerCopyright: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold mb-1">Custom Logo URL</label>
                <input
                  type="text"
                  value={settings.logoUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, logoUrl: e.target.value })
                  }
                  placeholder="Optional custom logo URL"
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Favicon URL</label>
                <input
                  type="text"
                  value={settings.faviconUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, faviconUrl: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Newsletter Heading</label>
                <input
                  type="text"
                  value={settings.newsletterTitle}
                  onChange={(e) =>
                    setSettings({ ...settings, newsletterTitle: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold mb-1">Facebook URL</label>
                <input
                  type="text"
                  value={settings.socialFacebook}
                  onChange={(e) =>
                    setSettings({ ...settings, socialFacebook: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">YouTube URL</label>
                <input
                  type="text"
                  value={settings.socialYoutube}
                  onChange={(e) =>
                    setSettings({ ...settings, socialYoutube: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Instagram URL</label>
                <input
                  type="text"
                  value={settings.socialInstagram}
                  onChange={(e) =>
                    setSettings({ ...settings, socialInstagram: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
            </div>
          </div>

          {/* About, Contact & FAQs */}
          <div className={`rounded-2xl border p-6 space-y-4 ${cardCls}`}>
            <h2 className="text-base font-extrabold">About Us, Contact Info & FAQs</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold mb-1">Contact Email</label>
                <input
                  type="text"
                  value={settings.contactEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, contactEmail: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">24/7 Helpline</label>
                <input
                  type="text"
                  value={settings.contactPhone}
                  onChange={(e) =>
                    setSettings({ ...settings, contactPhone: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1">About Us Heading</label>
              <input
                type="text"
                value={settings.aboutTitle}
                onChange={(e) =>
                  setSettings({ ...settings, aboutTitle: e.target.value })
                }
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">About Us Body</label>
              <textarea
                rows={3}
                value={settings.aboutParagraph1}
                onChange={(e) =>
                  setSettings({ ...settings, aboutParagraph1: e.target.value })
                }
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-inherit">
              <div className="flex items-center justify-between">
                <span className="font-bold">Frequently Asked Questions</span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      faqs: [...settings.faqs, { q: "", a: "" }],
                    })
                  }
                  className="text-[#38b058] font-bold cursor-pointer"
                >
                  + Add FAQ
                </button>
              </div>
              {settings.faqs.map((faq, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Question"
                    value={faq.q}
                    onChange={(e) => {
                      const next = [...settings.faqs];
                      next[idx] = { ...next[idx], q: e.target.value };
                      setSettings({ ...settings, faqs: next });
                    }}
                    className={`sm:col-span-5 px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                  <input
                    type="text"
                    placeholder="Answer"
                    value={faq.a}
                    onChange={(e) => {
                      const next = [...settings.faqs];
                      next[idx] = { ...next[idx], a: e.target.value };
                      setSettings({ ...settings, faqs: next });
                    }}
                    className={`sm:col-span-6 px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        faqs: settings.faqs.filter((_, i) => i !== idx),
                      })
                    }
                    className="sm:col-span-1 text-red-500 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </form>
  );
}

export function BlogsModule({
  darkMode,
  globalQuery,
}: {
  darkMode: boolean;
  globalQuery: string;
}) {
  const [posts, setPosts] = useState<LiveBlogPost[]>([]);
  const [editing, setEditing] = useState<Partial<LiveBlogPost> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/blogs");
    if (res.ok) {
      const d = await res.json();
      setPosts(d.posts || []);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/blogs", {
        method: editing.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      if (res.ok) {
        setEditing(null);
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this blog post?")) return;
    await fetch(`/api/admin/blogs?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    load();
  };

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  const filtered = posts.filter((p) => {
    const q = globalQuery.trim().toLowerCase();
    return !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Blog Management</h1>
          <p className="text-xs text-slate-400">
            Write, schedule, and publish SEO-friendly articles directly to /blog.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: "",
              slug: "",
              excerpt: "",
              content: "",
              featuredImage: "/images/dest-hunza.jpg",
              category: "Travel Guides",
              tags: ["Gilgit-Baltistan"],
              status: "Published",
            })
          }
          className="px-4 py-2.5 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#9ee84b]" />
          New Blog Post
        </button>
      </div>

      <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No blog posts created yet. Click &ldquo;New Blog Post&rdquo; to publish one.
          </div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-inherit text-slate-400">
                <th className="p-4">Title</th>
                <th className="p-4">Category</th>
                <th className="p-4">Status</th>
                <th className="p-4">Publish Date</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-bold">
                    <div>{p.title}</div>
                    <div className="text-[11px] text-slate-400 font-normal">
                      /blog/{p.slug}
                    </div>
                  </td>
                  <td className="p-4">{p.category}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
                        p.status === "Published"
                          ? "bg-emerald-500/15 text-[#38b058]"
                          : p.status === "Scheduled"
                            ? "bg-amber-500/15 text-amber-500"
                            : "bg-slate-500/15 text-slate-400"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400">
                    {p.publishedAt ? new Date(p.publishedAt).toLocaleDateString() : "—"}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditing(p)}
                      className="px-3 py-1.5 rounded-lg border border-inherit font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="px-3 py-1.5 rounded-lg border border-inherit text-red-500 font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-6 my-8 max-h-[90vh] overflow-y-auto ${cardCls}`}>
            <div className="flex items-center justify-between pb-3 border-b border-inherit mb-4">
              <h2 className="text-lg font-extrabold">
                {editing.id ? "Edit Blog Post" : "Create Blog Post"}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Title</label>
                  <input
                    required
                    type="text"
                    value={editing.title || ""}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={editing.slug || ""}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Category</label>
                  <input
                    type="text"
                    value={editing.category || ""}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Status</label>
                  <select
                    value={editing.status || "Draft"}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        status: e.target.value as LiveBlogPost["status"],
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                    <option value="Scheduled">Scheduled</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Publish / Schedule Date</label>
                  <input
                    type="datetime-local"
                    value={editing.publishedAt ? editing.publishedAt.slice(0, 16) : ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        publishedAt: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : null,
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Featured Image URL</label>
                <input
                  type="text"
                  value={editing.featuredImage || ""}
                  onChange={(e) => setEditing({ ...editing, featuredImage: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Excerpt</label>
                <textarea
                  required
                  rows={2}
                  value={editing.excerpt || ""}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Article Content</label>
                <textarea
                  required
                  rows={6}
                  value={editing.content || ""}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">SEO Meta Title</label>
                  <input
                    type="text"
                    value={editing.seoTitle || ""}
                    onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={(editing.tags || []).join(", ")}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        tags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-inherit">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-inherit font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Article"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface ReviewRow {
  id: string;
  customer_name: string;
  location: string;
  trip_title: string;
  rating: number;
  quote: string;
  status: "Pending" | "Approved" | "Rejected" | "Reported";
  featured_testimonial: number;
}

export function ReviewsModule({ darkMode }: { darkMode: boolean }) {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/reviews");
    if (res.ok) {
      const d = await res.json();
      setReviews(d.reviews || []);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const updateReview = async (
    id: string,
    payload: { status?: string; featuredTestimonial?: boolean }
  ) => {
    await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    load();
  };

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Reviews & Testimonials</h1>
        <p className="text-xs text-slate-400">
          Approve customer reviews to publish them in the live Homepage testimonials carousel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reviews.map((r) => (
          <div key={r.id} className={`rounded-2xl border p-5 space-y-3 text-xs ${cardCls}`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-extrabold text-sm">{r.customer_name}</div>
                <div className="text-slate-400">
                  {r.location} • {r.trip_title} • {r.rating}★
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold ${
                  r.status === "Approved"
                    ? "bg-emerald-500/15 text-[#38b058]"
                    : r.status === "Rejected" || r.status === "Reported"
                      ? "bg-red-500/15 text-red-500"
                      : "bg-amber-500/15 text-amber-500"
                }`}
              >
                {r.status}
              </span>
            </div>
            <p className="italic text-slate-400">&ldquo;{r.quote}&rdquo;</p>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-inherit">
              <button
                type="button"
                onClick={() => updateReview(r.id, { status: "Approved" })}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-[#38b058] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                type="button"
                onClick={() => updateReview(r.id, { status: "Rejected" })}
                className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-500 font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
              <button
                type="button"
                onClick={() => updateReview(r.id, { status: "Reported" })}
                className="px-2.5 py-1 rounded-lg border border-inherit text-amber-500 font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Report
              </button>
              <button
                type="button"
                onClick={() =>
                  updateReview(r.id, {
                    featuredTestimonial: r.featured_testimonial !== 1,
                  })
                }
                className={`ml-auto px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                  r.featured_testimonial === 1
                    ? "bg-amber-400/20 text-amber-500"
                    : "border border-inherit text-slate-400"
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                {r.featured_testimonial === 1 ? "Featured" : "Feature"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface InquiryRow {
  id: string;
  inquiry_type: string;
  full_name: string;
  email: string;
  phone: string | null;
  valley: string | null;
  subject: string;
  message: string;
  is_read: number;
  reply_status: "Open" | "Replied" | "Closed";
  internal_notes: string | null;
  created_at: string;
}

export function InquiriesModule({
  darkMode,
  globalQuery,
}: {
  darkMode: boolean;
  globalQuery: string;
}) {
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<InquiryRow | null>(null);
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/admin/inquiries?status=${encodeURIComponent(filter)}&q=${encodeURIComponent(globalQuery)}`
    );
    if (res.ok) {
      const d = await res.json();
      setInquiries(d.inquiries || []);
    }
  }, [filter, globalQuery]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const updateInquiry = async (
    id: string,
    payload: { isRead?: boolean; replyStatus?: string; internalNotes?: string }
  ) => {
    await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    load();
  };

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Contact & Partner Inquiries</h1>
        <p className="text-xs text-slate-400">
          Review contact form and hospitality partner applications submitted on /contact.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {["All", "Unread", "Open", "Replied", "Closed"].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              filter === f ? "bg-[#0b4635] text-white" : `border ${cardCls}`
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className={`rounded-2xl border divide-y divide-inherit ${cardCls}`}>
        {inquiries.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No inquiries in this view.
          </div>
        ) : (
          inquiries.map((iq) => (
            <div
              key={iq.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {iq.is_read === 0 && (
                    <span className="w-2 h-2 rounded-full bg-[#38b058]" />
                  )}
                  <span className="font-extrabold">{iq.subject}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-[#38b058] font-bold">
                    {iq.reply_status}
                  </span>
                </div>
                <div className="text-slate-400 mt-0.5">
                  {iq.full_name} ({iq.email}) • {iq.valley || "GB"}
                </div>
                <p className="text-slate-500 mt-1 line-clamp-1">{iq.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(iq);
                    setNotes(iq.internal_notes || "");
                    if (iq.is_read === 0) updateInquiry(iq.id, { isRead: true });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0b4635] text-white font-bold cursor-pointer"
                >
                  Inspect
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 text-xs ${cardCls}`}>
            <div className="flex items-center justify-between pb-3 border-b border-inherit">
              <h2 className="text-base font-extrabold">{selected.subject}</h2>
              <button type="button" onClick={() => setSelected(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <div className="font-bold">{selected.full_name}</div>
              <div className="text-slate-400">
                {selected.email} {selected.phone ? `• ${selected.phone}` : ""}
              </div>
              <p className="mt-3 p-3 rounded-xl border border-inherit leading-relaxed">
                {selected.message}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {["Open", "Replied", "Closed"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    updateInquiry(selected.id, { replyStatus: st, internalNotes: notes });
                    setSelected({ ...selected, reply_status: st as InquiryRow["reply_status"] });
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    selected.reply_status === st
                      ? "bg-[#0b4635] text-white"
                      : "border border-inherit"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div>
              <label className="block font-bold mb-1">Internal Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
              <button
                type="button"
                onClick={() =>
                  updateInquiry(selected.id, { internalNotes: notes })
                }
                className="mt-2 px-4 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MediaItem {
  id: string;
  original_name: string;
  folder: string;
  mime_type: string;
  size_bytes: number;
  url: string;
  alt_text: string | null;
}

export function MediaLibraryModule({
  darkMode,
  globalQuery,
}: {
  darkMode: boolean;
  globalQuery: string;
}) {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [activeFolder, setActiveFolder] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [targetFolder, setTargetFolder] = useState("uploads");

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/admin/media?folder=${encodeURIComponent(activeFolder)}&q=${encodeURIComponent(globalQuery)}`
    );
    if (res.ok) {
      const d = await res.json();
      setMedia(d.media || []);
      setFolders(d.folders || []);
    }
  }, [activeFolder, globalQuery]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadErr(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", targetFolder);
      const res = await fetch("/api/admin/media", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setUploadErr(data.error || "Upload failed");
        return;
      }
      await load();
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this file from the media library?")) return;
    await fetch(`/api/admin/media?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    load();
  };

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Media Library</h1>
          <p className="text-xs text-slate-400">
            Validated JPEG, PNG, WebP, and PDF uploads (max 5 MB, magic-byte checked).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={targetFolder}
            onChange={(e) => setTargetFolder(e.target.value)}
            placeholder="Folder name"
            className={`w-28 px-3 py-2 rounded-xl border text-xs ${inputCls}`}
          />
          <label className="px-4 py-2 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#9ee84b]" />
            <span>{uploading ? "Uploading..." : "Upload File"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {uploadErr && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-500">
          {uploadErr}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {["all", ...folders].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFolder(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
              activeFolder === f ? "bg-[#0b4635] text-white" : `border ${cardCls}`
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {media.map((m) => (
          <div key={m.id} className={`rounded-2xl border overflow-hidden ${cardCls}`}>
            {m.mime_type.startsWith("image/") ? (
              <img src={m.url} alt={m.alt_text || m.original_name} className="w-full h-32 object-cover" />
            ) : (
              <div className="h-32 flex items-center justify-center text-xs font-bold text-slate-400">
                PDF Document
              </div>
            )}
            <div className="p-3 text-[11px] space-y-2">
              <div className="font-bold truncate">{m.original_name}</div>
              <div className="text-slate-400">
                {m.folder} • {Math.round(m.size_bytes / 1024)} KB
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(m.url)}
                  className="inline-flex items-center gap-1 font-bold text-[#38b058] cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy URL
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m.id)}
                  className="text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
