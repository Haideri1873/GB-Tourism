"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  GripVertical,
  Images,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { LivePlaceImage } from "@/lib/publicData";

interface PlaceImageManagerProps {
  placeId: string;
  placeName: string;
  images: LivePlaceImage[];
  darkMode: boolean;
  onImagesChanged: (nextImages: LivePlaceImage[]) => void;
}

export function PlaceImageManager({
  placeId,
  placeName,
  images,
  darkMode,
  onImagesChanged,
}: PlaceImageManagerProps) {
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");
  const [altInput, setAltInput] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [previewImg, setPreviewImg] = useState<LivePlaceImage | null>(null);
  const [draftMeta, setDraftMeta] = useState<
    Record<string, { caption: string; altText: string }>
  >({});

  const cardCls = darkMode
    ? "bg-[#0d1614] border-white/10"
    : "bg-slate-50/70 border-slate-200";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  const flashSuccess = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("files", f));
      fd.append("altText", altInput.trim() || `${placeName} — ExploreGB`);
      fd.append("caption", captionInput.trim() || placeName);
      const res = await fetch(`/api/admin/places/${placeId}/images`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed uploading images.");
        return;
      }
      onImagesChanged(data.images || []);
      flashSuccess(`Uploaded ${files.length} image(s) successfully.`);
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setUploading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/places/${placeId}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: trimmed,
          caption: captionInput.trim() || placeName,
          altText: altInput.trim() || `${placeName} — ExploreGB`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed adding image URL.");
        return;
      }
      setUrlInput("");
      setCaptionInput("");
      setAltInput("");
      onImagesChanged(data.images || []);
      flashSuccess("Image added to gallery.");
    } finally {
      setUploading(false);
    }
  };

  const handleSetCover = async (imageId: string) => {
    setBusyId(imageId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/places/${placeId}/images`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setCoverImageId: imageId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update main cover image.");
        return;
      }
      onImagesChanged(data.images || []);
      flashSuccess("Main cover image updated across public pages.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReplaceFile = async (imageId: string, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setBusyId(imageId);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("replaceImageId", imageId);
      const res = await fetch(`/api/admin/places/${placeId}/images`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed replacing image.");
        return;
      }
      onImagesChanged(data.images || []);
      flashSuccess("Image replaced cleanly (old unused file cleaned up).");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveMeta = async (img: LivePlaceImage) => {
    const draft = draftMeta[img.id] ?? {
      caption: img.caption,
      altText: img.altText,
    };
    setBusyId(img.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/places/${placeId}/images`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageId: img.id,
          caption: draft.caption,
          altText: draft.altText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update image caption/alt.");
        return;
      }
      onImagesChanged(data.images || []);
      flashSuccess("Saved caption and alt text.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteImage = async (img: LivePlaceImage) => {
    if (!confirm("Delete this image permanently from gallery and storage?")) return;
    setBusyId(img.id);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/places/${placeId}/images?imageId=${encodeURIComponent(img.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed deleting image.");
        return;
      }
      onImagesChanged(data.images || []);
      flashSuccess("Image removed from gallery.");
    } finally {
      setBusyId(null);
    }
  };

  const commitOrder = async (reordered: LivePlaceImage[]) => {
    onImagesChanged(reordered);
    const res = await fetch(`/api/admin/places/${placeId}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((r) => r.id) }),
    });
    if (res.ok) {
      const data = await res.json();
      onImagesChanged(data.images || reordered);
      flashSuccess("Gallery order saved.");
    }
  };

  const handleDropOnCard = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const fromIdx = images.findIndex((i) => i.id === draggedId);
    const toIdx = images.findIndex((i) => i.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...images];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setDraggedId(null);
    await commitOrder(next);
  };

  const moveByStep = async (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(nextIdx, 0, moved);
    await commitOrder(next);
  };

  return (
    <div className="space-y-4 text-xs">
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 font-semibold">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[#38b058] font-bold flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusMsg}
        </div>
      )}

      {/* Upload Box */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) {
            void handleUploadFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-2xl border border-dashed p-4 space-y-3 ${cardCls}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-extrabold text-sm flex items-center gap-1.5">
              <Images className="w-4 h-4 text-[#38b058]" />
              Image Gallery Management ({images.length})
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Drag &amp; drop files here, upload multiple images at once, drag cards to reorder, replace files, or set the main cover photo.
            </p>
          </div>
          <label className="px-4 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer inline-flex items-center gap-1.5 shrink-0">
            <Upload className="w-3.5 h-3.5 text-[#9ee84b]" />
            {uploading ? "Uploading..." : "Upload Multiple Images"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              className="hidden"
              onChange={(e) => handleUploadFiles(e.target.files)}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            placeholder="Paste image URL (/images/... or https://...)"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            className={`px-3 py-1.5 rounded-xl border ${inputCls}`}
          />
          <input
            type="text"
            placeholder="Optional default caption"
            value={captionInput}
            onChange={(e) => setCaptionInput(e.target.value)}
            className={`px-3 py-1.5 rounded-xl border ${inputCls}`}
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Optional alt text"
              value={altInput}
              onChange={(e) => setAltInput(e.target.value)}
              className={`flex-1 px-3 py-1.5 rounded-xl border ${inputCls}`}
            />
            <button
              type="button"
              disabled={uploading || !urlInput.trim()}
              onClick={handleAddUrl}
              className="px-3 py-1.5 rounded-xl border border-inherit font-bold cursor-pointer disabled:opacity-50"
            >
              Add URL
            </button>
          </div>
        </div>
      </div>

      {/* Gallery Grid */}
      {images.length === 0 ? (
        <div className={`rounded-2xl border p-8 text-center text-slate-400 ${cardCls}`}>
          No images uploaded yet for {placeName}. Upload photos above to populate the gallery.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {images.map((img, idx) => {
            const meta = draftMeta[img.id] ?? {
              caption: img.caption,
              altText: img.altText,
            };
            const isDirty =
              meta.caption !== img.caption || meta.altText !== img.altText;

            return (
              <div
                key={img.id}
                draggable
                onDragStart={() => setDraggedId(img.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnCard(img.id)}
                className={`rounded-2xl border overflow-hidden flex flex-col transition ${cardCls} ${
                  draggedId === img.id ? "opacity-50 ring-2 ring-[#9ee84b]" : ""
                }`}
              >
                <div className="relative h-40 bg-slate-900/10">
                  <img
                    src={img.imageUrl}
                    alt={img.altText || placeName}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span className="p-1 rounded-lg bg-black/55 text-white cursor-grab">
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                    {img.isCover ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#9ee84b] text-[#06241b] text-[10px] font-extrabold inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current" />
                        Main Cover
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-black/55 text-white text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                    )}
                  </div>

                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewImg(img)}
                      className="p-1.5 rounded-lg bg-black/55 text-white hover:bg-black cursor-pointer"
                      title="Preview photo"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveByStep(idx, -1)}
                      className="p-1.5 rounded-lg bg-black/55 text-white disabled:opacity-40 cursor-pointer"
                      title="Move earlier"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => moveByStep(idx, 1)}
                      className="p-1.5 rounded-lg bg-black/55 text-white disabled:opacity-40 cursor-pointer"
                      title="Move later"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      placeholder="Caption..."
                      value={meta.caption}
                      onChange={(e) =>
                        setDraftMeta((prev) => ({
                          ...prev,
                          [img.id]: { ...meta, caption: e.target.value },
                        }))
                      }
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] ${inputCls}`}
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Alt text (SEO / Accessibility)..."
                        value={meta.altText}
                        onChange={(e) =>
                          setDraftMeta((prev) => ({
                            ...prev,
                            [img.id]: { ...meta, altText: e.target.value },
                          }))
                        }
                        className={`flex-1 px-2.5 py-1.5 rounded-lg border text-[11px] ${inputCls}`}
                      />
                      {isDirty && (
                        <button
                          type="button"
                          disabled={busyId === img.id}
                          onClick={() => handleSaveMeta(img)}
                          className="px-2.5 py-1 rounded-lg bg-[#0b4635] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-inherit flex flex-wrap items-center justify-between gap-1.5">
                    {!img.isCover ? (
                      <button
                        type="button"
                        disabled={busyId === img.id}
                        onClick={() => handleSetCover(img.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#0b4635]/10 text-[#0b4635] dark:text-[#9ee84b] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Star className="w-3 h-3" />
                        Set as Cover
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-[#38b058]">
                        Featured Cover
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <label className="px-2.5 py-1 rounded-lg border border-inherit text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 hover:bg-black/5">
                        <RefreshCw className="w-3 h-3" />
                        Replace
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={busyId === img.id}
                          className="hidden"
                          onChange={(e) => handleReplaceFile(img.id, e.target.files)}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={busyId === img.id}
                        onClick={() => handleDeleteImage(img)}
                        className="p-1.5 rounded-lg border border-inherit text-red-500 hover:bg-red-500/10 cursor-pointer"
                        title="Delete image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewImg && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex flex-col items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImg(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <img
            src={previewImg.imageUrl}
            alt={previewImg.altText || placeName}
            className="max-h-[80vh] max-w-[90vw] object-contain rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          {previewImg.caption && (
            <div className="mt-3 text-sm font-bold text-white">
              {previewImg.caption}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
