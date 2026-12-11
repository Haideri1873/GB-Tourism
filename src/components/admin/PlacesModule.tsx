"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Star,
  X,
  Upload,
  MapPin,
  ExternalLink,
  Images,
  BookOpen,
  FileText,
  ArrowUp,
  ArrowDown,
  GripVertical,
  CheckCircle2,
} from "lucide-react";
import type {
  LiveDestination,
  LivePlace,
  LivePlaceContentSection,
} from "@/lib/publicData";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { PlaceImageManager } from "@/components/admin/PlaceImageManager";

const PLACE_CATEGORIES = [
  "Historical Places",
  "Lakes",
  "Mountains",
  "Waterfalls",
  "Hotels",
  "Restaurants",
  "Adventure Activities",
  "Cultural Places",
] as const;

const SECTION_PRESETS = [
  "Historical Background",
  "Architecture",
  "Cultural Importance",
  "Historical Facts",
  "Visitor Information",
] as const;

type EditorTab = "details" | "history" | "gallery";

export function PlacesModule({
  darkMode,
  globalQuery,
  initialDestinationId = "all",
}: {
  darkMode: boolean;
  globalQuery: string;
  initialDestinationId?: string;
}) {
  const [places, setPlaces] = useState<LivePlace[]>([]);
  const [destinations, setDestinations] = useState<LiveDestination[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDestId, setFilterDestId] = useState<string>(initialDestinationId);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const [editing, setEditing] = useState<Partial<LivePlace> | null>(null);
  const [editorTab, setEditorTab] = useState<EditorTab>("details");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New section composer state
  const [newSecHeading, setNewSecHeading] = useState("Historical Background");
  const [newSecContent, setNewSecContent] = useState("<p></p>");
  const [newSecImageUrl, setNewSecImageUrl] = useState("");
  const [newSecImageCaption, setNewSecImageCaption] = useState("");
  const [sectionBusy, setSectionBusy] = useState(false);
  const [dragSecId, setDragSecId] = useState<string | null>(null);

  useEffect(() => {
    if (initialDestinationId && initialDestinationId !== "all") {
      const t = setTimeout(() => setFilterDestId(initialDestinationId), 0);
      return () => clearTimeout(t);
    }
  }, [initialDestinationId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [placesRes, destRes] = await Promise.all([
        fetch("/api/admin/places", { cache: "no-store" }),
        fetch("/api/admin/destinations", { cache: "no-store" }),
      ]);
      if (placesRes.ok) {
        const pd = await placesRes.json();
        setPlaces(pd.places || []);
      }
      if (destRes.ok) {
        const dd = await destRes.json();
        setDestinations(dd.destinations || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";
  const selectOptionCls = darkMode
    ? "bg-[#111c19] text-white"
    : "bg-white text-slate-900";

  const flashSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const syncPlaceState = (nextPlace: LivePlace) => {
    setEditing(nextPlace);
    setPlaces((prev) => {
      const idx = prev.findIndex((p) => p.id === nextPlace.id);
      if (idx === -1) return [nextPlace, ...prev];
      const clone = [...prev];
      clone[idx] = nextPlace;
      return clone;
    });
  };

  const filtered = places.filter((p) => {
    if (filterDestId !== "all" && p.destinationId !== filterDestId) return false;
    if (filterCategory !== "all" && p.category !== filterCategory) return false;
    if (filterStatus !== "all" && p.status !== filterStatus) return false;
    const q = globalQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.destinationName.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q)
    );
  });

  const openNewPlaceModal = () => {
    const defaultDestId =
      filterDestId !== "all" ? filterDestId : destinations[0]?.id ?? "";
    const matchedDest = destinations.find((d) => d.id === defaultDestId);
    setError(null);
    setSuccessMsg(null);
    setEditorTab("details");
    setEditing({
      destinationId: defaultDestId,
      destinationName: matchedDest?.name ?? "",
      destinationSlug: matchedDest?.slug ?? "",
      name: "",
      slug: "",
      category: "Historical Places",
      shortIntro: "",
      description: "",
      address: "",
      coordinates: "",
      latitude: null,
      longitude: null,
      bestTimeToVisit: "April to October for mild mountain weather and clear scenic roads.",
      visitorInformation: "",
      featuredImage: matchedDest?.image || "/images/dest-khaplu.jpg",
      gallery: [],
      images: [],
      sections: [],
      pricePerNight: null,
      isFeatured: false,
      status: "Published",
    });
  };

  const openEditModal = async (place: LivePlace, initialTab: EditorTab = "details") => {
    setError(null);
    setSuccessMsg(null);
    setEditorTab(initialTab);
    setEditing(place);
    const res = await fetch(`/api/admin/places/${encodeURIComponent(place.id)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (data.place) syncPlaceState(data.place);
    }
  };

  const savePlaceDetails = async (options?: {
    overrideStatus?: "Published" | "Draft";
    nextTabAfterCreate?: EditorTab;
    closeOnSuccess?: boolean;
  }) => {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...editing,
        status: options?.overrideStatus ?? editing.status ?? "Published",
      };
      const isUpdate = Boolean(editing.id);
      const res = await fetch("/api/admin/places", {
        method: isUpdate ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save tourist place.");
        return;
      }

      if (data.place) {
        syncPlaceState(data.place);
      } else {
        await loadData();
      }

      if (!isUpdate && options?.nextTabAfterCreate) {
        setEditorTab(options.nextTabAfterCreate);
        flashSuccess(
          `Place created! You can now edit history sections and upload images.`
        );
      } else if (options?.closeOnSuccess) {
        setEditing(null);
        await loadData();
      } else {
        flashSuccess(
          payload.status === "Draft"
            ? "Saved as Draft."
            : "Changes published to live website."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const quickUpdate = async (
    place: LivePlace,
    patch: Partial<{ status: "Published" | "Draft"; isFeatured: boolean }>
  ) => {
    await fetch("/api/admin/places", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: place.id, ...patch }),
    });
    await loadData();
  };

  const handleDelete = async (place: LivePlace) => {
    if (
      !confirm(
        `Delete "${place.name}" from ${place.destinationName}? All its gallery images and history sections will also be removed.`
      )
    ) {
      return;
    }
    await fetch(`/api/admin/places?id=${encodeURIComponent(place.id)}`, {
      method: "DELETE",
    });
    await loadData();
  };

  const uploadSingleMediaUrl = async (file: File): Promise<string | null> => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "places");
      fd.append("altText", editing?.name || file.name);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Image upload failed.");
        return null;
      }
      return data.url ? String(data.url) : null;
    } finally {
      setUploading(false);
    }
  };

  const handleAddSection = async () => {
    if (!editing?.id) return;
    if (!newSecHeading.trim() || !newSecContent.trim()) {
      setError("Please provide both section heading and content.");
      return;
    }
    setSectionBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/places/${editing.id}/sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heading: newSecHeading.trim(),
          content: newSecContent,
          imageUrl: newSecImageUrl.trim() || null,
          imageCaption: newSecImageCaption.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed adding content section.");
        return;
      }
      if (data.place) syncPlaceState(data.place);
      setNewSecHeading("");
      setNewSecContent("<p></p>");
      setNewSecImageUrl("");
      setNewSecImageCaption("");
      flashSuccess("Content section added & synced.");
    } finally {
      setSectionBusy(false);
    }
  };

  const handleUpdateSection = async (sec: LivePlaceContentSection) => {
    if (!editing?.id) return;
    setSectionBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/places/${editing.id}/sections`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionId: sec.id,
          heading: sec.heading,
          content: sec.content,
          imageUrl: sec.imageUrl,
          imageCaption: sec.imageCaption,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed updating section.");
        return;
      }
      if (data.place) syncPlaceState(data.place);
      flashSuccess(`Saved "${sec.heading}".`);
    } finally {
      setSectionBusy(false);
    }
  };

  const handleDeleteSection = async (sec: LivePlaceContentSection) => {
    if (!editing?.id) return;
    if (!confirm(`Delete section "${sec.heading}"?`)) return;
    setSectionBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/places/${editing.id}/sections?sectionId=${encodeURIComponent(sec.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed deleting section.");
        return;
      }
      if (data.place) syncPlaceState(data.place);
      flashSuccess("Section deleted.");
    } finally {
      setSectionBusy(false);
    }
  };

  const commitSectionOrder = async (nextSections: LivePlaceContentSection[]) => {
    if (!editing?.id) return;
    setEditing((prev) => (prev ? { ...prev, sections: nextSections } : null));
    const res = await fetch(`/api/admin/places/${editing.id}/sections`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: nextSections.map((s) => s.id) }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.place) syncPlaceState(data.place);
      flashSuccess("Section order updated.");
    }
  };

  const moveSectionStep = async (index: number, delta: -1 | 1) => {
    const list = editing?.sections || [];
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    await commitSectionOrder(next);
  };

  const handleDropSection = async (targetId: string) => {
    const list = editing?.sections || [];
    if (!dragSecId || dragSecId === targetId) return;
    const fromIdx = list.findIndex((s) => s.id === dragSecId);
    const toIdx = list.findIndex((s) => s.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...list];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDragSecId(null);
    await commitSectionOrder(next);
  };

  const updateLocalSection = (
    sectionId: string,
    patch: Partial<LivePlaceContentSection>
  ) => {
    setEditing((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        sections: (prev.sections || []).map((s) =>
          s.id === sectionId ? { ...s, ...patch } : s
        ),
      };
    });
  };

  const selectedDestSlug =
    destinations.find((d) => d.id === editing?.destinationId)?.slug ||
    editing?.destinationSlug ||
    "khaplu";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">
            Tourist Places, History &amp; Image CMS
          </h1>
          <p className="text-xs text-slate-400">
            Manage dedicated tourist place pages (/destinations/[destination]/[place]), historical rich-text sections, and image galleries.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewPlaceModal}
          className="px-4 py-2.5 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#9ee84b]" />
          Add Tourist Place
        </button>
      </div>

      {/* Filters Bar */}
      <div
        className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs ${cardCls}`}
      >
        <div>
          <label className="block font-bold mb-1 text-slate-400">
            Destination / Division
          </label>
          <select
            value={filterDestId}
            onChange={(e) => setFilterDestId(e.target.value)}
            className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
          >
            <option value="all" className={selectOptionCls}>
              All Destinations ({destinations.length})
            </option>
            {destinations.map((d) => (
              <option key={d.id} value={d.id} className={selectOptionCls}>
                {d.name} ({d.placesCount} places)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold mb-1 text-slate-400">Category</label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
          >
            <option value="all" className={selectOptionCls}>
              All Categories
            </option>
            {PLACE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className={selectOptionCls}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold mb-1 text-slate-400">Status</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
          >
            <option value="all" className={selectOptionCls}>
              All Statuses
            </option>
            <option value="Published" className={selectOptionCls}>
              Published
            </option>
            <option value="Draft" className={selectOptionCls}>
              Draft
            </option>
          </select>
        </div>
      </div>

      {/* Places Table */}
      <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-inherit text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Tourist Place</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">Content &amp; Photos</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Loading tourist places...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No places match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.featuredImage}
                          alt={p.name}
                          className="w-14 h-11 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold truncate">{p.name}</div>
                          <div className="text-[10px] font-mono text-slate-400 truncate max-w-[260px]">
                            /destinations/{p.destinationSlug}/{p.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-[#38b058] font-bold">
                        <MapPin className="w-3 h-3" />
                        {p.destinationName}
                      </span>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {p.category}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(p, "history")}
                          className="px-2 py-1 rounded-lg bg-slate-500/10 hover:bg-[#0b4635]/15 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3 text-[#38b058]" />
                          {p.sections?.length ?? 0} Sections
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p, "gallery")}
                          className="px-2 py-1 rounded-lg bg-slate-500/10 hover:bg-[#0b4635]/15 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Images className="w-3 h-3 text-[#38b058]" />
                          {p.images?.length ?? p.gallery.length} Photos
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            quickUpdate(p, {
                              status: p.status === "Published" ? "Draft" : "Published",
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold cursor-pointer ${
                            p.status === "Published"
                              ? "bg-emerald-500/15 text-[#38b058]"
                              : "bg-amber-500/15 text-amber-500"
                          }`}
                        >
                          {p.status === "Published" ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                          {p.status}
                        </button>
                        <button
                          type="button"
                          onClick={() => quickUpdate(p, { isFeatured: !p.isFeatured })}
                          title="Toggle featured attraction"
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              p.isFeatured
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-400"
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={`/destinations/${p.destinationSlug}/${p.slug}${
                            p.status === "Draft" ? "?preview=1" : ""
                          }`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg border border-inherit text-slate-400 hover:text-[#0b4635]"
                          title="Open place page"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEditModal(p, "details")}
                          className="p-1.5 rounded-lg border border-inherit hover:bg-emerald-500/10 cursor-pointer"
                          title="Edit details, history & images"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded-lg border border-inherit text-red-500 hover:bg-red-500/10 cursor-pointer"
                          title="Delete place"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== PLACE CMS STUDIO MODAL ==================== */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div
            className={`w-full max-w-4xl rounded-2xl border p-5 sm:p-6 my-4 max-h-[92vh] overflow-y-auto flex flex-col ${cardCls}`}
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-inherit mb-4">
              <div>
                <h2 className="text-lg font-extrabold">
                  {editing.id ? `Edit Place: ${editing.name}` : "Add New Tourist Place"}
                </h2>
                <div className="text-[11px] font-mono text-slate-400">
                  URL: /destinations/{selectedDestSlug}/
                  {editing.slug ||
                    (editing.name || "place-slug")
                      .toLowerCase()
                      .replace(/[^a-z0-9-]+/g, "-")
                      .replace(/(^-|-$)/g, "")}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg border border-inherit cursor-pointer"
                aria-label="Close studio"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Studio Tabs */}
            <div className="flex flex-wrap items-center gap-2 mb-4 border-b border-inherit pb-3">
              {[
                { id: "details" as const, label: "Details & Visitor Info", icon: FileText },
                {
                  id: "history" as const,
                  label: `History & Sections (${editing.sections?.length ?? 0})`,
                  icon: BookOpen,
                  requiresSaved: true,
                },
                {
                  id: "gallery" as const,
                  label: `Image Gallery (${editing.images?.length ?? 0})`,
                  icon: Images,
                  requiresSaved: true,
                },
              ].map((t) => {
                const Icon = t.icon;
                const disabled = Boolean(t.requiresSaved && !editing.id);
                const active = editorTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setEditorTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      active
                        ? "bg-[#0b4635] text-white"
                        : "border border-inherit hover:bg-black/5"
                    }`}
                    title={
                      disabled
                        ? "Save basic details first to manage history sections and multi-image gallery"
                        : undefined
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-500">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-[#38b058] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {successMsg}
              </div>
            )}

            {/* TAB 1: DETAILS & VISITOR INFO */}
            {editorTab === "details" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void savePlaceDetails({ closeOnSuccess: false });
                }}
                className="space-y-3.5 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Place Name *</label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. Chaqchan Mosque"
                      value={editing.name || ""}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      Destination / Division *
                    </label>
                    <select
                      required
                      value={editing.destinationId || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, destinationId: e.target.value })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    >
                      <option value="" disabled className={selectOptionCls}>
                        Select destination...
                      </option>
                      {destinations.map((d) => (
                        <option key={d.id} value={d.id} className={selectOptionCls}>
                          {d.name} ({d.region})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">URL Slug</label>
                    <input
                      type="text"
                      placeholder="auto-generated (e.g. chaqchan-mosque)"
                      value={editing.slug || ""}
                      onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Category *</label>
                    <select
                      value={editing.category || "Historical Places"}
                      onChange={(e) =>
                        setEditing({ ...editing, category: e.target.value })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    >
                      {PLACE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat} className={selectOptionCls}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">Status</label>
                    <select
                      value={editing.status || "Published"}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          status: e.target.value === "Draft" ? "Draft" : "Published",
                        })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    >
                      <option value="Published" className={selectOptionCls}>
                        Published (Visible Live)
                      </option>
                      <option value="Draft" className={selectOptionCls}>
                        Draft (Admin Preview Only)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">
                      Nightly Rate (PKR, Hotels only)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Optional"
                      value={editing.pricePerNight ?? ""}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          pricePerNight: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold mb-1">Short Description</label>
                  <input
                    type="text"
                    placeholder="Concise introduction shown in hero banner and destination cards..."
                    value={editing.shortIntro || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, shortIntro: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">
                    Detailed Overview Description *
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Main overview displayed on the place page..."
                    value={editing.description || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, description: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Location / Address</label>
                    <input
                      type="text"
                      placeholder="e.g. Old Town, Khaplu, Ghanche"
                      value={editing.address || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, address: e.target.value })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">
                      Google Maps Coordinates (lat, lng)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 35.1619, 76.3389"
                      value={editing.coordinates || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, coordinates: e.target.value })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Best Time to Visit</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. April to October for blossoms & clear skies..."
                      value={editing.bestTimeToVisit || ""}
                      onChange={(e) =>
                        setEditing({ ...editing, bestTimeToVisit: e.target.value })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Visitor Information</label>
                    <textarea
                      rows={2}
                      placeholder="Timings, entry etiquette, access notes..."
                      value={editing.visitorInformation || ""}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          visitorInformation: e.target.value,
                        })
                      }
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                </div>

                {!editing.id && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div className="sm:col-span-2">
                      <label className="block font-bold mb-1">
                        Initial Cover Image URL
                      </label>
                      <input
                        type="text"
                        value={editing.featuredImage || ""}
                        onChange={(e) =>
                          setEditing({ ...editing, featuredImage: e.target.value })
                        }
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
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadSingleMediaUrl(file);
                          if (url) {
                            setEditing((prev) =>
                              prev ? { ...prev, featuredImage: url } : null
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                )}

                <label className="inline-flex items-center gap-2 font-bold cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isFeatured)}
                    onChange={(e) =>
                      setEditing({ ...editing, isFeatured: e.target.checked })
                    }
                  />
                  Feature this place on destination highlights
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-inherit">
                  <div className="flex items-center gap-2">
                    {editing.id && (
                      <a
                        href={`/destinations/${selectedDestSlug}/${
                          editing.slug || ""
                        }?preview=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl border border-inherit font-bold inline-flex items-center gap-1.5 hover:bg-black/5"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#38b058]" />
                        Preview Page
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="px-4 py-2 rounded-xl border border-inherit font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving || uploading}
                      onClick={() =>
                        savePlaceDetails({
                          overrideStatus: "Draft",
                          nextTabAfterCreate: editing.id ? undefined : "history",
                        })
                      }
                      className="px-4 py-2 rounded-xl border border-amber-500/40 text-amber-600 dark:text-amber-400 font-bold cursor-pointer disabled:opacity-60"
                    >
                      Save as Draft
                    </button>
                    {!editing.id && (
                      <button
                        type="button"
                        disabled={saving || uploading}
                        onClick={() =>
                          savePlaceDetails({
                            overrideStatus: editing.status || "Published",
                            nextTabAfterCreate: "gallery",
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-60"
                      >
                        Save &amp; Add Photos/History →
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={saving || uploading}
                      onClick={() =>
                        setEditing((prev) =>
                          prev ? { ...prev, status: "Published" } : null
                        )
                      }
                      className="px-5 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer disabled:opacity-60"
                    >
                      {saving
                        ? "Saving..."
                        : editing.id
                          ? "Save & Publish"
                          : "Publish Place"}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* TAB 2: HISTORY & CONTENT SECTIONS */}
            {editorTab === "history" && editing.id && (
              <div className="space-y-5 text-xs">
                {/* Existing Sections List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-sm">
                      Historical &amp; Informational Sections (
                      {editing.sections?.length ?? 0})
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Drag cards or use arrows to reorder sections publicly
                    </span>
                  </div>

                  {(editing.sections || []).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-inherit p-6 text-center text-slate-400">
                      No custom history sections yet. Add sections like Historical Background, Architecture, or Cultural Importance below.
                    </div>
                  ) : (
                    (editing.sections || []).map((sec, idx) => (
                      <div
                        key={sec.id}
                        draggable
                        onDragStart={() => setDragSecId(sec.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropSection(sec.id)}
                        className={`rounded-2xl border p-4 space-y-3 ${
                          dragSecId === sec.id ? "opacity-50 ring-2 ring-[#9ee84b]" : ""
                        } ${darkMode ? "bg-white/[0.02] border-white/10" : "bg-slate-50/60 border-slate-200"}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                            <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                            <input
                              type="text"
                              value={sec.heading}
                              onChange={(e) =>
                                updateLocalSection(sec.id, { heading: e.target.value })
                              }
                              className={`flex-1 px-3 py-1.5 rounded-lg border font-bold ${inputCls}`}
                            />
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSectionStep(idx, -1)}
                              className="p-1.5 rounded-lg border border-inherit disabled:opacity-40 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === (editing.sections?.length ?? 0) - 1}
                              onClick={() => moveSectionStep(idx, 1)}
                              className="p-1.5 rounded-lg border border-inherit disabled:opacity-40 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={sectionBusy}
                              onClick={() => handleUpdateSection(sec)}
                              className="px-3 py-1.5 rounded-lg bg-[#0b4635] text-white font-bold cursor-pointer"
                            >
                              Save Section
                            </button>
                            <button
                              type="button"
                              disabled={sectionBusy}
                              onClick={() => handleDeleteSection(sec)}
                              className="p-1.5 rounded-lg border border-inherit text-red-500 hover:bg-red-500/10 cursor-pointer"
                              title="Delete section"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <RichTextEditor
                          value={sec.content}
                          onChange={(html) => updateLocalSection(sec.id, { content: html })}
                          darkMode={darkMode}
                        />

                        {/* Optional Inline Image Between Historical Paragraphs */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              placeholder="Inline photo URL (optional)"
                              value={sec.imageUrl || ""}
                              onChange={(e) =>
                                updateLocalSection(sec.id, {
                                  imageUrl: e.target.value || null,
                                })
                              }
                              className={`flex-1 px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                            />
                            <label className="px-2.5 py-1.5 rounded-lg border border-inherit font-bold cursor-pointer shrink-0">
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const url = await uploadSingleMediaUrl(f);
                                  if (url) {
                                    updateLocalSection(sec.id, { imageUrl: url });
                                  }
                                }}
                              />
                            </label>
                          </div>

                          <input
                            type="text"
                            placeholder="Inline photo caption (optional)"
                            value={sec.imageCaption || ""}
                            onChange={(e) =>
                              updateLocalSection(sec.id, {
                                imageCaption: e.target.value || null,
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                          />

                          {(editing.images || []).length > 0 && (
                            <select
                              value=""
                              onChange={(e) => {
                                if (e.target.value) {
                                  updateLocalSection(sec.id, {
                                    imageUrl: e.target.value,
                                  });
                                }
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                            >
                              <option value="" className={selectOptionCls}>
                                Pick from gallery...
                              </option>
                              {(editing.images || []).map((img, i) => (
                                <option
                                  key={img.id}
                                  value={img.imageUrl}
                                  className={selectOptionCls}
                                >
                                  Photo #{i + 1}: {img.caption || img.imageUrl}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Add New Section Composer */}
                <div className="rounded-2xl border border-dashed border-[#38b058]/50 p-4 space-y-3">
                  <div className="font-extrabold text-sm text-[#38b058]">
                    + Add New History or Information Section
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {SECTION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setNewSecHeading(preset)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          newSecHeading === preset
                            ? "bg-[#0b4635] text-white border-[#0b4635]"
                            : "border-inherit hover:bg-black/5"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    placeholder="Section heading (e.g. Architecture & Craftsmanship)"
                    value={newSecHeading}
                    onChange={(e) => setNewSecHeading(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border font-bold ${inputCls}`}
                  />

                  <RichTextEditor
                    value={newSecContent}
                    onChange={setNewSecContent}
                    darkMode={darkMode}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Optional inline image URL"
                        value={newSecImageUrl}
                        onChange={(e) => setNewSecImageUrl(e.target.value)}
                        className={`flex-1 px-3 py-1.5 rounded-lg border ${inputCls}`}
                      />
                      <label className="px-3 py-1.5 rounded-lg border border-inherit font-bold cursor-pointer shrink-0">
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadSingleMediaUrl(f);
                            if (url) setNewSecImageUrl(url);
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      placeholder="Optional image caption"
                      value={newSecImageCaption}
                      onChange={(e) => setNewSecImageCaption(e.target.value)}
                      className={`px-3 py-1.5 rounded-lg border ${inputCls}`}
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={sectionBusy || uploading}
                      onClick={handleAddSection}
                      className="px-4 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer disabled:opacity-60"
                    >
                      {sectionBusy ? "Adding..." : "Add Section to Place Page"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: IMAGE GALLERY MANAGER */}
            {editorTab === "gallery" && editing.id && (
              <PlaceImageManager
                placeId={editing.id}
                placeName={editing.name || "Tourist Place"}
                images={editing.images || []}
                darkMode={darkMode}
                onImagesChanged={(nextImages) => {
                  const cover =
                    nextImages.find((i) => i.isCover) ?? nextImages[0];
                  setEditing((prev) =>
                    prev
                      ? {
                          ...prev,
                          images: nextImages,
                          featuredImage:
                            cover?.imageUrl || prev.featuredImage || "",
                          gallery: nextImages.map((i) => i.imageUrl),
                        }
                      : null
                  );
                  void loadData();
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
