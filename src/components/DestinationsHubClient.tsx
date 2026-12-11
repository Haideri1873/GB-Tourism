"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Search,
  Compass,
  BedDouble,
  Mountain,
  Calendar,
  ArrowRight,
  Sparkles,
  BookOpen,
} from "lucide-react";
import type { LiveDestination, LivePlace } from "@/lib/publicData";

interface DestinationsHubClientProps {
  destinations: LiveDestination[];
  places: LivePlace[];
  initialSearch?: string;
}

export function DestinationsHubClient({
  destinations,
  places,
  initialSearch = "",
}: DestinationsHubClientProps) {
  const [search, setSearch] = useState(initialSearch);
  const [selectedRegion, setSelectedRegion] = useState<string>("all");

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const d of destinations) {
      if (d.region) set.add(d.region);
    }
    return ["all", ...Array.from(set)];
  }, [destinations]);

  const filteredDestinations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      if (selectedRegion !== "all" && d.region !== selectedRegion) return false;
      if (!q) return true;
      const matchesDest =
        d.name.toLowerCase().includes(q) ||
        d.tagline.toLowerCase().includes(q) ||
        d.shortIntro.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q);
      if (matchesDest) return true;
      return places.some(
        (p) =>
          p.destinationId === d.id &&
          (p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.shortIntro.toLowerCase().includes(q))
      );
    });
  }, [destinations, places, search, selectedRegion]);

  const matchingPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return places
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.shortIntro.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.destinationName.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [places, search]);

  return (
    <div className="min-h-screen bg-[#f6f9f7] pb-20">
      {/* Hero Banner */}
      <section className="relative bg-[#07261d] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_top_right,#9ee84b,transparent_55%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#9ee84b] text-xs font-bold uppercase tracking-wider mb-4">
                <Compass className="w-3.5 h-3.5" />
                Geographical Destination Guide
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                Destinations Across{" "}
                <span className="text-[#9ee84b]">Gilgit-Baltistan</span>
              </h1>
              <p className="mt-3 text-emerald-100/90 text-base sm:text-lg max-w-2xl leading-relaxed">
                Select any valley or district below to explore its curated
                historical forts, alpine lakes, waterfalls, hotels, restaurants,
                and mountain adventures—strictly organized by destination.
              </p>
            </div>

            <Link
              href="/places"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs sm:text-sm font-bold text-white transition shrink-0 self-start lg:self-end"
            >
              <BookOpen className="w-4 h-4 text-[#9ee84b]" />
              Browse Full GB Directory (/places)
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Search & Quick Stats Bar */}
          <div className="mt-8 bg-white rounded-2xl p-3 sm:p-4 shadow-xl shadow-emerald-950/25 flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search destinations, forts, lakes, waterfalls, or valleys (e.g. Khaplu, Attabad Lake)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f6f9f7] border border-slate-200 text-sm text-[#0f241d] placeholder:text-slate-400 focus:outline-none focus:border-[#0b4635]"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="px-3 py-2 rounded-xl bg-[#e9f5ee] text-[#0b4635] text-xs font-bold">
                {destinations.length} Destinations
              </div>
              <div className="px-3 py-2 rounded-xl bg-[#f2f7f4] text-slate-700 text-xs font-bold">
                {places.length} Curated Places
              </div>
            </div>
          </div>

          {/* Division Filter Pills */}
          {regions.length > 2 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {regions.map((reg) => {
                const active = selectedRegion === reg;
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setSelectedRegion(reg)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      active
                        ? "bg-[#9ee84b] text-[#06241b]"
                        : "bg-white/10 text-emerald-50 hover:bg-white/20"
                    }`}
                  >
                    {reg === "all" ? "All Divisions" : reg}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
        {/* Live Place Search Hits when Searching */}
        {search.trim() && matchingPlaces.length > 0 && (
          <section className="rounded-3xl bg-white border border-emerald-950/10 p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-lg font-extrabold text-[#0f241d] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0b4635]" />
                Matching Places & Attractions ({matchingPlaces.length})
              </h2>
              <span className="text-xs text-slate-500">
                Click any place to open its destination page
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matchingPlaces.map((p) => (
                <Link
                  key={p.id}
                  href={`/destinations/${p.destinationSlug}/${p.slug}`}
                  className="flex items-center gap-3.5 p-3 rounded-2xl border border-slate-100 hover:border-[#0b4635]/30 hover:bg-[#f6f9f7] transition group"
                >
                  <img
                    src={p.featuredImage}
                    alt={p.name}
                    loading="lazy"
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-extrabold text-[#0f241d] group-hover:text-[#0b4635] truncate">
                      {p.name}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-[#e9f5ee] text-[#0b4635] font-bold">
                        {p.destinationName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                        {p.category}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Destinations Grid */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-[#0f241d]">
                Main Destinations
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Showing {filteredDestinations.length} geographical{" "}
                {filteredDestinations.length === 1 ? "destination" : "destinations"}
              </p>
            </div>
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedRegion("all");
                }}
                className="text-xs font-bold text-[#0b4635] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredDestinations.length === 0 ? (
            <div className="rounded-3xl bg-white border border-emerald-950/10 p-12 text-center">
              <Mountain className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-extrabold text-[#0f241d]">
                No destinations match &ldquo;{search}&rdquo;
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Try another valley name or explore our complete 1,281+ GB places
                encyclopedia.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedRegion("all");
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0b4635] text-white text-xs font-bold cursor-pointer"
                >
                  Show All Destinations
                </button>
                <Link
                  href="/places"
                  className="px-4 py-2 rounded-xl border border-[#0b4635]/20 text-[#0b4635] text-xs font-bold"
                >
                  Search Full Places Directory
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDestinations.map((dest) => (
                <Link
                  key={dest.id}
                  href={`/destinations/${dest.slug}`}
                  className="group rounded-3xl bg-white border border-emerald-950/10 overflow-hidden shadow-xs hover:shadow-xl hover:shadow-emerald-950/10 hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
                >
                  <div className="relative h-52 overflow-hidden bg-slate-100">
                    <img
                      src={dest.image}
                      alt={dest.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#07261d]/85 via-[#07261d]/15 to-transparent" />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {dest.featuredOnHome && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#9ee84b] text-[#06241b] text-[10px] font-extrabold uppercase tracking-wider">
                          Featured
                        </span>
                      )}
                      {dest.elevation && (
                        <span className="px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-sm text-white text-[10px] font-semibold">
                          {dest.elevation}
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <div className="text-[11px] font-semibold text-emerald-200 uppercase tracking-wider">
                        {dest.region}
                      </div>
                      <h3 className="text-xl font-extrabold leading-tight group-hover:text-[#9ee84b] transition-colors">
                        {dest.name}
                      </h3>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {dest.shortIntro || dest.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#e9f5ee] text-[#0b4635]">
                          <MapPin className="w-3.5 h-3.5" />
                          {dest.placesCount}{" "}
                          {dest.placesCount === 1 ? "Place" : "Places"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                          <BedDouble className="w-3.5 h-3.5 text-[#38b058]" />
                          {dest.hotelsCount}{" "}
                          {dest.hotelsCount === 1 ? "Hotel" : "Hotels"}
                        </span>
                        {dest.bestSeason && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800">
                            <Calendar className="w-3 h-3" />
                            {dest.bestSeason}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold text-[#0b4635]">
                      <span>Explore {dest.name}</span>
                      <span className="w-7 h-7 rounded-full bg-[#e9f5ee] group-hover:bg-[#0b4635] group-hover:text-white flex items-center justify-center transition-colors">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
