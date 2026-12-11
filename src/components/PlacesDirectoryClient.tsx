"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  MapPin,
  Search,
  Mountain,
  Camera,
  ArrowRight,
  Compass,
  Filter,
  X,
} from "lucide-react";
import {
  ALL_DISTRICTS,
  ALL_CATEGORIES,
  CATEGORY_COUNTS,
  TOTAL_GB_PLACES,
  GBDistrict,
  GBCategory,
  GBPlaceSummary,
} from "@/data/gbMeta";
import { PageHero } from "./PageHero";

const PAGE_SIZE = 24;

export function PlacesDirectoryClient({
  initialItems,
  initialTotal,
}: {
  initialItems: GBPlaceSummary[];
  initialTotal: number;
}) {
  const searchParams = useSearchParams();
  return (
    <PlacesDirectoryInner
      key={searchParams.toString()}
      initialItems={initialItems}
      initialTotal={initialTotal}
    />
  );
}

function PlacesDirectoryInner({
  initialItems,
  initialTotal,
}: {
  initialItems: GBPlaceSummary[];
  initialTotal: number;
}) {
  const searchParams = useSearchParams();
  const paramDistrict = (searchParams.get("district") as GBDistrict) || "All";
  const paramCategory = (searchParams.get("category") as GBCategory) || "All";
  const paramQuery = searchParams.get("q") || "";

  const validInitialDistrict = ALL_DISTRICTS.some((d) => d.id === paramDistrict)
    ? paramDistrict
    : "All";
  const validInitialCategory = ALL_CATEGORIES.includes(paramCategory as GBCategory)
    ? paramCategory
    : "All";

  const hasInitialUrlFilters =
    validInitialDistrict !== "All" ||
    validInitialCategory !== "All" ||
    paramQuery.trim() !== "";

  const [selectedDistrict, setSelectedDistrict] = useState<string>(
    validInitialDistrict
  );
  const [selectedCategory, setSelectedCategory] = useState<string>(
    validInitialCategory
  );
  const [searchQuery, setSearchQuery] = useState(paramQuery);
  const [photosOnly, setPhotosOnly] = useState(false);

  const [items, setItems] = useState<GBPlaceSummary[]>(initialItems);
  const [total, setTotal] = useState<number>(initialTotal);
  const [hasMore, setHasMore] = useState<boolean>(
    initialItems.length < initialTotal
  );
  const [loading, setLoading] = useState<boolean>(hasInitialUrlFilters);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const isFirstRender = useRef(true);

  useEffect(() => {
    // Skip redundant fetch on clean /destinations or /places mount since SSR passed initialItems
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!hasInitialUrlFilters) return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          district: selectedDistrict,
          category: selectedCategory,
          q: searchQuery.trim(),
          photosOnly: String(photosOnly),
          offset: "0",
          limit: String(PAGE_SIZE),
        });
        const res = await fetch(`/api/places?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setItems(data.items || []);
          setTotal(data.total ?? 0);
          setHasMore(Boolean(data.hasMore));
        }
      } catch {
        // ignore aborted fetch
      } finally {
        setLoading(false);
      }
    }, searchQuery ? 140 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    selectedDistrict,
    selectedCategory,
    searchQuery,
    photosOnly,
    hasInitialUrlFilters,
  ]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        district: selectedDistrict,
        category: selectedCategory,
        q: searchQuery.trim(),
        photosOnly: String(photosOnly),
        offset: String(items.length),
        limit: String(PAGE_SIZE),
      });
      const res = await fetch(`/api/places?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => [...prev, ...(data.items || [])]);
        setTotal(data.total ?? total);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const resetFilters = () => {
    setSelectedDistrict("All");
    setSelectedCategory("All");
    setSearchQuery("");
    setPhotosOnly(false);
  };

  return (
    <div className="bg-[#f7f9f7] pb-20">
      <PageHero
        badge="10 Districts • 19 Place Categories"
        title="Gilgit-Baltistan"
        highlight="Places Directory"
        subtitle={`Explore ${TOTAL_GB_PLACES.toLocaleString("en-US")} documented cities, towns, villages, valleys, lakes, waterfalls, mountains, glaciers, forts, mosques, bridges, and national parks across Gilgit-Baltistan.`}
        image="/images/dest-passu.jpg"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-8">
        {/* 10 Districts Selector Grid */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0f241d]">
                Browse by District (All 10 Districts)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Select any district to inspect all documented settlements and landmarks inside it.
              </p>
            </div>
            {selectedDistrict !== "All" && (
              <button
                type="button"
                onClick={() => setSelectedDistrict("All")}
                className="text-xs font-bold text-[#0b4635] underline cursor-pointer self-start"
              >
                Show All 10 Districts
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
            {ALL_DISTRICTS.map((dist) => {
              const active = selectedDistrict === dist.id;
              return (
                <button
                  key={dist.id}
                  type="button"
                  onClick={() => setSelectedDistrict(active ? "All" : dist.id)}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    active
                      ? "bg-[#0b4635] text-white border-[#0b4635] shadow-md"
                      : "bg-white text-[#0f241d] border-emerald-950/10 hover:border-[#0b4635]/40 hover:bg-[#f2f7f4]"
                  }`}
                >
                  <div className="text-xs font-extrabold leading-tight truncate">
                    {dist.label}
                  </div>
                  <div
                    className={`text-[11px] mt-1 font-semibold ${
                      active ? "text-[#9ee84b]" : "text-slate-500"
                    }`}
                  >
                    {dist.count} places
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search + Category Controls */}
        <section className="rounded-2xl bg-white p-5 border border-emerald-950/10 shadow-sm space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="places-search-input"
                name="q"
                aria-label="Search any city, village, valley, lake, waterfall, mountain, or fort"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any city, village, valley, lake, waterfall, glacier, fort..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="lg:col-span-3">
              <select
                id="places-category-select"
                name="category"
                aria-label="Filter by place category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:border-[#0b4635] cursor-pointer"
              >
                <option value="All">
                  All 19 Categories ({TOTAL_GB_PLACES})
                </option>
                {ALL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} ({CATEGORY_COUNTS[cat]})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3 flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={photosOnly}
                  onChange={(e) => setPhotosOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#0b4635] rounded cursor-pointer"
                />
                <span>Verified Photos Only</span>
              </label>

              {(selectedDistrict !== "All" ||
                selectedCategory !== "All" ||
                searchQuery ||
                photosOnly) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-bold text-[#0b4635] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Quick 19-Category Pill Strip */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              <Filter className="w-3 h-3" />
              Categories:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                selectedCategory === "All"
                  ? "bg-[#0b4635] text-white"
                  : "bg-[#f2f7f4] text-slate-600 hover:bg-emerald-100/70"
              }`}
            >
              All
            </button>
            {ALL_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(active ? "All" : cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#0b4635] text-white"
                      : "bg-[#f2f7f4] text-slate-600 hover:bg-emerald-100/70"
                  }`}
                >
                  {cat} ({CATEGORY_COUNTS[cat]})
                </button>
              );
            })}
          </div>
        </section>

        {/* Results Count Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="font-semibold text-slate-600">
            {loading ? (
              "Filtering locations..."
            ) : (
              <>
                Showing{" "}
                <span className="font-extrabold text-[#0b4635]">
                  {items.length}
                </span>{" "}
                of{" "}
                <span className="font-extrabold text-[#0f241d]">
                  {total.toLocaleString("en-US")}
                </span>{" "}
                verified locations
                {selectedDistrict !== "All" && ` in ${selectedDistrict} District`}
                {selectedCategory !== "All" && ` • ${selectedCategory}`}
              </>
            )}
          </p>
        </div>

        {/* Places Grid */}
        {items.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((place) => {
              const leadPhoto = place.leadPhoto;
              return (
                <Link
                  key={place.id}
                  href={`/places/${place.slug}`}
                  className="group bg-white rounded-2xl overflow-hidden border border-emerald-950/10 shadow-sm hover:shadow-xl hover:shadow-emerald-950/10 transition-all duration-200 flex flex-col h-full"
                >
                  {leadPhoto ? (
                    <div className="relative h-48 overflow-hidden bg-slate-100">
                      <img
                        src={leadPhoto.url}
                        alt={place.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/90 text-[#0b4635] text-[10px] font-extrabold uppercase tracking-wider">
                        {place.category}
                      </span>
                      {place.photoCount > 1 && (
                        <span className="absolute top-3 right-3 px-2 py-1 rounded-md bg-black/55 text-white text-[10px] font-bold inline-flex items-center gap-1">
                          <Camera className="w-3 h-3 text-[#9ee84b]" />
                          {place.photoCount} photos
                        </span>
                      )}
                      <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                        <div className="text-[11px] font-semibold text-[#9ee84b]">
                          {place.district} District • {place.id}
                        </div>
                        <h3 className="text-lg font-extrabold leading-snug line-clamp-1">
                          {place.name}
                        </h3>
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-48 bg-[#eef4f0] border-b border-emerald-950/10 p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-[#0b4635] text-white text-[10px] font-extrabold uppercase tracking-wider">
                          {place.category}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-slate-500">
                          {place.id}
                        </span>
                      </div>
                      <div className="my-auto text-center px-3">
                        <Compass className="w-7 h-7 text-[#0b4635]/40 mx-auto mb-1.5" />
                        <p className="text-[11px] font-semibold text-slate-500">
                          Verified Geographic Record
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          No verified public-archive photo linked yet
                        </p>
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-[#38b058]">
                          {place.district} District
                        </div>
                        <h3 className="text-lg font-extrabold text-[#0f241d] leading-snug line-clamp-1">
                          {place.name}
                        </h3>
                      </div>
                    </div>
                  )}

                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {place.introSnippet}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 inline-flex items-center gap-1">
                        {place.elevationMeters != null ? (
                          <>
                            <Mountain className="w-3.5 h-3.5 text-[#38b058]" />
                            {place.elevationMeters.toLocaleString("en-US")} m
                          </>
                        ) : place.lat != null && place.lng != null ? (
                          <>
                            <MapPin className="w-3.5 h-3.5 text-[#38b058]" />
                            {place.lat.toFixed(2)}°N, {place.lng.toFixed(2)}°E
                          </>
                        ) : (
                          <span>{place.district}</span>
                        )}
                      </span>

                      <span className="inline-flex items-center gap-1 font-bold text-[#0b4635] group-hover:text-[#38b058] transition">
                        Place Details
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : !loading ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-emerald-950/10">
            <p className="text-slate-600 font-semibold">
              No places match your current filter. Try clearing the search or category filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#0b4635] text-white text-xs font-bold cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : null}

        {/* Load More Pagination */}
        {hasMore && (
          <div className="text-center pt-4">
            <button
              type="button"
              disabled={loadingMore}
              onClick={handleLoadMore}
              className="px-7 py-3.5 rounded-xl bg-[#0b4635] hover:bg-[#083326] disabled:opacity-60 text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              {loadingMore
                ? "Loading more..."
                : `Load More Places (${(total - items.length).toLocaleString("en-US")} remaining)`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
