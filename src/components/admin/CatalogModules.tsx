"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus, Edit2, Trash2, Eye, EyeOff, Star, X, Upload, Images, MapPin } from "lucide-react";
import type { LiveTourPackage, LiveDestination } from "@/lib/publicData";

export function ToursModule({
  darkMode,
  globalQuery,
}: {
  darkMode: boolean;
  globalQuery: string;
}) {
  const [tours, setTours] = useState<LiveTourPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<LiveTourPackage> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/tours");
      if (res.ok) {
        const d = await res.json();
        setTours(d.tours || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  const filtered = tours.filter((t) => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.destination.toLowerCase().includes(q)
    );
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const method = editing.id ? "PATCH" : "POST";
      const res = await fetch("/api/admin/tours", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save tour package");
        return;
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const toggleFlag = async (
    t: LiveTourPackage,
    field: "isPublished" | "featuredOnHome"
  ) => {
    await fetch("/api/admin/tours", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: t.id, [field]: !t[field] }),
    });
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this tour package permanently?")) return;
    await fetch(`/api/admin/tours?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Tours & Packages Manager</h1>
          <p className="text-xs text-slate-400">
            Changes sync automatically to the public Home and Tour Packages pages.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: "",
              slug: "",
              destination: "Hunza",
              days: 4,
              duration: "4 Days",
              price: 35000,
              discountPrice: null,
              availableSeats: 12,
              difficulty: "Easy",
              groupSize: "2 – 12 Guests",
              image: "/images/dest-hunza.jpg",
              gallery: ["/images/dest-hunza.jpg"],
              inclusions: ["Hotel accommodation", "Private 4x4 transport", "Breakfast"],
              exclusions: ["Personal expenses", "Airfare"],
              highlights: ["Valley sightseeing", "Fort tour"],
              itinerary: [
                { day: 1, title: "Arrival", summary: "Check in and evening orientation." },
              ],
              description: "",
              isPublished: true,
              featuredOnHome: false,
            })
          }
          className="px-4 py-2.5 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#083326]"
        >
          <Plus className="w-4 h-4 text-[#9ee84b]" />
          Add Tour Package
        </button>
      </div>

      <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Loading tour packages...
          </div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-inherit text-slate-400">
                <th className="p-4">Tour</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Duration</th>
                <th className="p-4">Price (PKR)</th>
                <th className="p-4">Seats</th>
                <th className="p-4">Status</th>
                <th className="p-4">Featured</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit">
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td className="p-4 font-bold">
                    <div className="flex items-center gap-3">
                      <img
                        src={t.image}
                        alt={t.title}
                        className="w-11 h-9 rounded-lg object-cover shrink-0"
                      />
                      <div>
                        <div>{t.title}</div>
                        <div className="text-[10px] text-slate-400 font-normal">
                          /{t.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">{t.destination}</td>
                  <td className="p-4">{t.duration}</td>
                  <td className="p-4 font-bold">
                    {t.discountPrice ? (
                      <div>
                        <span className="text-[#38b058]">
                          PKR {t.discountPrice.toLocaleString("en-US")}
                        </span>
                        <span className="ml-1.5 line-through text-slate-400 font-normal">
                          {t.price.toLocaleString("en-US")}
                        </span>
                      </div>
                    ) : (
                      `PKR ${t.price.toLocaleString("en-US")}`
                    )}
                  </td>
                  <td className="p-4">{t.availableSeats}</td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggleFlag(t, "isPublished")}
                      className={`px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 cursor-pointer ${
                        t.isPublished
                          ? "bg-emerald-500/15 text-[#38b058]"
                          : "bg-slate-500/15 text-slate-400"
                      }`}
                    >
                      {t.isPublished ? (
                        <>
                          <Eye className="w-3 h-3" /> Published
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" /> Draft
                        </>
                      )}
                    </button>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggleFlag(t, "featuredOnHome")}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        t.featuredOnHome
                          ? "text-amber-400"
                          : "text-slate-400 opacity-40"
                      }`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditing(t)}
                      className="p-1.5 rounded-lg border border-inherit hover:border-[#38b058] cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t.id)}
                      className="p-1.5 rounded-lg border border-inherit text-red-500 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Tour Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className={`w-full max-w-3xl rounded-2xl border p-6 my-8 max-h-[90vh] overflow-y-auto ${cardCls}`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-inherit mb-4">
              <h2 className="text-lg font-extrabold">
                {editing.id ? "Edit Tour Package" : "Create Tour Package"}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg hover:bg-slate-500/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-500">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Tour Title</label>
                  <input
                    required
                    type="text"
                    value={editing.title || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, title: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Destination</label>
                  <input
                    required
                    type="text"
                    value={editing.destination || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, destination: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold mb-1">Price (PKR)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editing.price ?? 0}
                    onChange={(e) =>
                      setEditing({ ...editing, price: Number(e.target.value) })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Discount Price</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.discountPrice ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        discountPrice: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                    placeholder="Optional"
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Days</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editing.days ?? 3}
                    onChange={(e) => {
                      const d = Number(e.target.value) || 1;
                      setEditing({
                        ...editing,
                        days: d,
                        duration: `${d} Days`,
                      });
                    }}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Available Seats</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.availableSeats ?? 12}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        availableSeats: Number(e.target.value),
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Departure Date</label>
                  <input
                    type="date"
                    value={editing.departureDate || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, departureDate: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Return Date</label>
                  <input
                    type="date"
                    value={editing.returnDate || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, returnDate: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Difficulty</label>
                  <select
                    value={editing.difficulty || "Easy"}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        difficulty: e.target.value as LiveTourPackage["difficulty"],
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Adventure">Adventure</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Cover Image URL</label>
                  <input
                    type="text"
                    value={editing.image || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, image: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Gallery URLs (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(editing.gallery || []).join(", ")}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        gallery: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Hotel Details</label>
                  <input
                    type="text"
                    value={editing.hotelDetails || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, hotelDetails: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Transportation Details
                  </label>
                  <input
                    type="text"
                    value={editing.transportDetails || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        transportDetails: e.target.value,
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={editing.description || ""}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">
                    Included Services (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={(editing.inclusions || []).join("\n")}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        inclusions: e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    Excluded Services (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={(editing.exclusions || []).join("\n")}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        exclusions: e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>

              {/* Day-by-Day Itinerary */}
              <div className="space-y-2 pt-2 border-t border-inherit">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Day-by-Day Itinerary</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        itinerary: [
                          ...(editing.itinerary || []),
                          {
                            day: (editing.itinerary?.length || 0) + 1,
                            title: "",
                            summary: "",
                          },
                        ],
                      })
                    }
                    className="text-[#38b058] font-bold cursor-pointer"
                  >
                    + Add Day
                  </button>
                </div>
                {(editing.itinerary || []).map((step, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start"
                  >
                    <input
                      type="text"
                      placeholder={`Day ${idx + 1} Title`}
                      value={step.title}
                      onChange={(e) => {
                        const next = [...(editing.itinerary || [])];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setEditing({ ...editing, itinerary: next });
                      }}
                      className={`sm:col-span-4 px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                    <input
                      type="text"
                      placeholder="Day summary..."
                      value={step.summary}
                      onChange={(e) => {
                        const next = [...(editing.itinerary || [])];
                        next[idx] = { ...next[idx], summary: e.target.value };
                        setEditing({ ...editing, itinerary: next });
                      }}
                      className={`sm:col-span-7 px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = (editing.itinerary || []).filter(
                          (_, i) => i !== idx
                        );
                        setEditing({ ...editing, itinerary: next });
                      }}
                      className="sm:col-span-1 py-2 text-red-500 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isPublished !== false}
                    onChange={(e) =>
                      setEditing({ ...editing, isPublished: e.target.checked })
                    }
                    className="accent-[#0b4635]"
                  />
                  Published on Website
                </label>
                <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featuredOnHome)}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        featuredOnHome: e.target.checked,
                      })
                    }
                    className="accent-[#0b4635]"
                  />
                  Featured on Homepage
                </label>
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
                  className="px-5 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Tour Package"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function DestinationsModule({
  darkMode,
  globalQuery,
  onManagePlaces,
}: {
  darkMode: boolean;
  globalQuery: string;
  onManagePlaces?: (destinationId: string) => void;
}) {
  const [list, setList] = useState<LiveDestination[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<LiveDestination> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/destinations", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setList(d.destinations || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  const filtered = list.filter((d) => {
    const q = globalQuery.trim().toLowerCase();
    return !q || d.name.toLowerCase().includes(q) || d.region.toLowerCase().includes(q);
  });

  const uploadDestinationMedia = async (files: FileList | null, target: "cover" | "gallery") => {
    if (!files || files.length === 0 || !editing) return;
    setUploading(true);
    setError(null);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "destinations");
        fd.append("altText", editing.name || file.name);
        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || `Failed uploading ${file.name}`);
          continue;
        }
        if (data.url) urls.push(String(data.url));
      }
      if (urls.length > 0) {
        if (target === "cover") {
          setEditing((prev) =>
            prev
              ? {
                  ...prev,
                  image: urls[0],
                  gallery: Array.from(new Set([...(prev.gallery || []), ...urls])),
                }
              : null
          );
        } else {
          setEditing((prev) =>
            prev
              ? {
                  ...prev,
                  image: prev.image || urls[0],
                  gallery: Array.from(new Set([...(prev.gallery || []), ...urls])),
                }
              : null
          );
        }
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/destinations", {
        method: editing.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save destination");
        return;
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this destination and its linked places?")) return;
    await fetch(`/api/admin/destinations?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Destination Management</h1>
          <p className="text-xs text-slate-400">
            Manage geographical destinations, gallery photos, coordinates, visiting seasons, and featured visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setGalleryUrlInput("");
            setEditing({
              name: "",
              slug: "",
              tagline: "Scenic Valley",
              shortIntro: "",
              country: "Pakistan",
              region: "Gilgit-Baltistan",
              elevation: "2,400 m",
              bestSeason: "April – October",
              coordinates: "",
              image: "/images/dest-hunza.jpg",
              gallery: [],
              highlights: [],
              description: "",
              travelGuide: "",
              isPublished: true,
              featuredOnHome: false,
            });
          }}
          className="px-4 py-2.5 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#9ee84b]" />
          Add Destination
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-xs text-slate-400">
            Loading destinations...
          </div>
        ) : (
          filtered.map((d) => (
            <div key={d.id} className={`rounded-2xl border overflow-hidden ${cardCls}`}>
              <img src={d.image} alt={d.name} className="w-full h-36 object-cover" />
              <div className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm">{d.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      d.isPublished
                        ? "bg-emerald-500/15 text-[#38b058]"
                        : "bg-slate-500/15 text-slate-400"
                    }`}
                  >
                    {d.isPublished ? "Published" : "Hidden"}
                  </span>
                </div>
                <div className="text-slate-400">
                  {d.region} • {d.bestSeason}
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-[#38b058]">
                    {d.placesCount ?? 0} Places
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-500/10 text-slate-400">
                    {d.hotelsCount ?? 0} Hotels
                  </span>
                </div>
                <p className="line-clamp-2 text-slate-500">{d.shortIntro || d.description}</p>
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                  {onManagePlaces ? (
                    <button
                      type="button"
                      onClick={() => onManagePlaces(d.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0b4635]/10 text-[#0b4635] dark:text-[#9ee84b] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" />
                      Places
                    </button>
                  ) : (
                    <span />
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setGalleryUrlInput("");
                        setEditing(d);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-inherit font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(d.id)}
                      className="px-3 py-1.5 rounded-lg border border-inherit text-red-500 font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl border p-6 my-8 max-h-[90vh] overflow-y-auto ${cardCls}`}>
            <div className="flex items-center justify-between pb-3 border-b border-inherit mb-4">
              <h2 className="text-lg font-extrabold">
                {editing.id ? "Edit Destination" : "Add Destination"}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {error && (
              <div className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-500">
                {error}
              </div>
            )}
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Destination Name *</label>
                  <input
                    required
                    type="text"
                    value={editing.name || ""}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">URL Slug</label>
                  <input
                    type="text"
                    placeholder="auto-generated if blank"
                    value={editing.slug || ""}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Region / Division *</label>
                  <input
                    required
                    type="text"
                    value={editing.region || ""}
                    onChange={(e) => setEditing({ ...editing, region: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Short Introduction</label>
                  <input
                    type="text"
                    value={editing.shortIntro || ""}
                    onChange={(e) => setEditing({ ...editing, shortIntro: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Coordinates (lat, lng)</label>
                  <input
                    type="text"
                    placeholder="e.g. 35.1610, 76.3370"
                    value={editing.coordinates || ""}
                    onChange={(e) => setEditing({ ...editing, coordinates: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Best Visiting Season</label>
                  <input
                    type="text"
                    value={editing.bestSeason || ""}
                    onChange={(e) => setEditing({ ...editing, bestSeason: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Elevation</label>
                  <input
                    type="text"
                    value={editing.elevation || ""}
                    onChange={(e) => setEditing({ ...editing, elevation: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Cover Image URL</label>
                  <input
                    type="text"
                    value={editing.image || ""}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <label className="px-3 py-2 rounded-xl border border-[#0b4635]/30 bg-[#0b4635]/5 text-[#0b4635] font-bold text-center cursor-pointer inline-flex items-center justify-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Uploading..." : "Upload Cover"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => uploadDestinationMedia(e.target.files, "cover")}
                  />
                </label>
              </div>
              <div className="rounded-xl border border-inherit p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold inline-flex items-center gap-1.5">
                    <Images className="w-3.5 h-3.5 text-[#38b058]" />
                    Gallery Photos ({(editing.gallery || []).length})
                  </span>
                  <label className="px-3 py-1.5 rounded-lg bg-[#0b4635] text-white font-bold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3 h-3 text-[#9ee84b]" />
                    Upload Multiple Images
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => uploadDestinationMedia(e.target.files, "gallery")}
                    />
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Or paste gallery image URL..."
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    className={`flex-1 px-3 py-1.5 rounded-lg border ${inputCls}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = galleryUrlInput.trim();
                      if (!trimmed) return;
                      setEditing({
                        ...editing,
                        gallery: Array.from(new Set([...(editing.gallery || []), trimmed])),
                      });
                      setGalleryUrlInput("");
                    }}
                    className="px-3 py-1.5 rounded-lg border border-inherit font-bold cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>
                {(editing.gallery || []).length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {(editing.gallery || []).map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative">
                        <img
                          src={url}
                          alt={`Gallery ${idx + 1}`}
                          className="w-full h-14 object-cover rounded-lg border border-inherit"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              gallery: (editing.gallery || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block font-bold mb-1">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={editing.description || ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Travel Guide Notes</label>
                <textarea
                  rows={2}
                  value={editing.travelGuide || ""}
                  onChange={(e) => setEditing({ ...editing, travelGuide: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Famous Attractions (one per line)</label>
                <textarea
                  rows={3}
                  value={(editing.highlights || []).join("\n")}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      highlights: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">SEO Title</label>
                  <input
                    type="text"
                    value={editing.seoTitle || ""}
                    onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">SEO Meta Description</label>
                  <input
                    type="text"
                    value={editing.seoDescription || ""}
                    onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>
              </div>
              <div className="flex items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isPublished !== false}
                    onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                  />
                  Published
                </label>
                <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featuredOnHome)}
                    onChange={(e) => setEditing({ ...editing, featuredOnHome: e.target.checked })}
                  />
                  Featured on Home
                </label>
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
                  disabled={saving || uploading}
                  className="px-5 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Destination"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
