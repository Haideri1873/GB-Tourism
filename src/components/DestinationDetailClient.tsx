"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Mountain,
  Calendar,
  Navigation,
  Star,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Clock,
  Search,
  BedDouble,
  Utensils,
  Compass,
  Images,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { formatPKR } from "@/data/tourismData";
import type {
  LiveDestination,
  LiveHotel,
  LivePlace,
  LiveTourPackage,
} from "@/lib/publicData";

const CATEGORY_FILTERS = [
  "All",
  "Historical Places",
  "Lakes",
  "Mountains",
  "Waterfalls",
  "Hotels",
  "Restaurants",
  "Adventure Activities",
  "Cultural Places",
] as const;

interface DestinationDetailClientProps {
  destination: LiveDestination;
  places: LivePlace[];
  hotels: LiveHotel[];
  tours: LiveTourPackage[];
  relatedDestinations: LiveDestination[];
  initialCategory?: string;
}

function buildMapQuery(coordinates: string | null | undefined, fallbackText: string): string {
  if (coordinates) {
    const nums = coordinates.match(/-?\d+(?:\.\d+)?/g);
    if (nums && nums.length >= 2) {
      let lat = Number(nums[0]);
      let lng = Number(nums[1]);
      if (/\bS\b/i.test(coordinates)) lat = -Math.abs(lat);
      if (/\bW\b/i.test(coordinates)) lng = -Math.abs(lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return `${lat},${lng}`;
      }
    }
  }
  return `${fallbackText}, Gilgit-Baltistan, Pakistan`;
}

export function DestinationDetailClient({
  destination,
  places,
  hotels,
  tours,
  relatedDestinations,
  initialCategory = "All",
}: DestinationDetailClientProps) {
  const validInitial = CATEGORY_FILTERS.find(
    (c) => c.toLowerCase() === initialCategory.trim().toLowerCase()
  );
  const [activeCategory, setActiveCategory] = useState<string>(validInitial ?? "All");
  const [searchQuery, setSearchQuery] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const hotelPlaces = useMemo(
    () => places.filter((p) => p.category === "Hotels"),
    [places]
  );
  const restaurantPlaces = useMemo(
    () => places.filter((p) => p.category === "Restaurants"),
    [places]
  );
  const activityPlaces = useMemo(
    () => places.filter((p) => p.category === "Adventure Activities"),
    [places]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: places.length };
    for (const cat of CATEGORY_FILTERS) {
      if (cat === "All") continue;
      if (cat === "Hotels") {
        counts[cat] = hotels.length + hotelPlaces.length;
      } else {
        counts[cat] = places.filter((p) => p.category === cat).length;
      }
    }
    return counts;
  }, [places, hotels.length, hotelPlaces.length]);

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return places.filter((p) => {
      if (activeCategory !== "All" && p.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortIntro.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
      );
    });
  }, [places, activeCategory, searchQuery]);

  const attractionPlaces = useMemo(() => {
    if (activeCategory !== "All") return filteredPlaces;
    const primary = filteredPlaces.filter(
      (p) => p.category !== "Hotels" && p.category !== "Restaurants"
    );
    return primary.length > 0 ? primary : filteredPlaces;
  }, [filteredPlaces, activeCategory]);

  const galleryImages = useMemo(() => {
    const urls = new Set<string>();
    if (destination.image) urls.add(destination.image);
    for (const g of destination.gallery) {
      if (g) urls.add(g);
    }
    for (const p of places) {
      if (p.featuredImage) urls.add(p.featuredImage);
      for (const g of p.gallery) {
        if (g) urls.add(g);
      }
    }
    return Array.from(urls);
  }, [destination, places]);

  const mapQuery = useMemo(
    () => buildMapQuery(destination.coordinates, destination.name),
    [destination.coordinates, destination.name]
  );
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    mapQuery
  )}`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapQuery
  )}&z=11&output=embed`;

  const openLightbox = (index: number) => {
    setLightboxIdx(index);
  };

  const featuredRelatedPlaces = useMemo(() => {
    return [...places]
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
      .slice(0, 6);
  }, [places]);

  return (
    <div className="topo-pattern pb-20">
      {/* ==================== HERO COVER ==================== */}
      <section className="relative h-[400px] sm:h-[460px] bg-[#07261d] overflow-hidden">
        <img
          src={destination.image}
          alt={destination.name}
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06241b] via-[#06241b]/45 to-black/25" />

        <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-between py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/destinations"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold text-white hover:bg-white/25 transition w-fit"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Destinations
            </Link>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-black/35 backdrop-blur-md text-xs font-bold text-white">
                {places.length} {places.length === 1 ? "Place" : "Places"} in{" "}
                {destination.name}
              </span>
              <span className="px-3 py-1 rounded-full bg-black/35 backdrop-blur-md text-xs font-bold text-[#9ee84b]">
                {hotels.length + hotelPlaces.length} Hotels
              </span>
            </div>
          </div>

          <div className="max-w-3xl text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#9ee84b] text-[#06241b] text-xs font-extrabold uppercase tracking-wider mb-3">
              <MapPin className="w-3.5 h-3.5" /> {destination.region}
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight">
              {destination.name}
            </h1>
            <p className="mt-2.5 text-lg sm:text-xl text-emerald-100 font-medium leading-relaxed">
              {destination.shortIntro || destination.tagline}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 space-y-12">
        {/* ==================== QUICK STATS ==================== */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              icon: Mountain,
              label: "Elevation",
              value: destination.elevation || "Gilgit-Baltistan",
            },
            {
              icon: Calendar,
              label: "Best Season",
              value: destination.bestSeason || "April – October",
            },
            {
              icon: Clock,
              label: "Travel Access",
              value: destination.travelTime || "Road Access via KKH",
            },
            {
              icon: Navigation,
              label: "Coordinates",
              value: destination.coordinates || destination.region,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl bg-white p-4 sm:p-5 border border-emerald-950/10 shadow-lg shadow-emerald-950/5"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <Icon className="w-4 h-4 text-[#38b058]" />
                  {stat.label}
                </div>
                <div className="mt-1.5 text-sm sm:text-base font-extrabold text-[#0f241d]">
                  {stat.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* ==================== ABOUT & PLAN VISIT ==================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 rounded-3xl bg-white p-7 sm:p-9 border border-emerald-950/10 shadow-sm space-y-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                About This Destination
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f241d]">
                Discover {destination.name}
              </h2>
              <p className="mt-3 text-slate-600 leading-relaxed text-base whitespace-pre-line">
                {destination.description}
              </p>
            </div>

            {destination.travelGuide && (
              <div className="rounded-2xl bg-[#f6f9f7] border border-emerald-950/10 p-5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635] mb-1.5">
                  Visitor Travel Guide
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {destination.travelGuide}
                </p>
              </div>
            )}

            {destination.highlights.length > 0 && (
              <div>
                <h3 className="text-base font-extrabold text-[#0f241d] mb-3">
                  Key Highlights in {destination.name}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {destination.highlights.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#f6f9f7] border border-emerald-950/5"
                    >
                      <CheckCircle2 className="w-5 h-5 text-[#38b058] shrink-0" />
                      <span className="text-sm font-bold text-[#0f241d]">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-[#0b4635] text-white p-7 flex flex-col justify-between shadow-xl shadow-emerald-950/15">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#9ee84b] text-xs font-bold uppercase tracking-wider">
                Plan Your Visit
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">
                Visit {destination.name} with ExploreGB
              </h3>
              <p className="mt-2.5 text-sm text-emerald-100/85 leading-relaxed">
                Explore {places.length} curated attractions and stays dedicated
                strictly to {destination.name}, or request a custom itinerary.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white/10 p-3">
                  <div className="text-emerald-200 font-semibold">Attractions</div>
                  <div className="text-lg font-extrabold text-white mt-0.5">
                    {places.filter((p) => p.category !== "Hotels").length}
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <div className="text-emerald-200 font-semibold">Accommodations</div>
                  <div className="text-lg font-extrabold text-white mt-0.5">
                    {hotels.length + hotelPlaces.length}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <Link
                href={`/hotels?location=${encodeURIComponent(destination.slug)}`}
                className="w-full py-3 rounded-xl bg-[#9ee84b] text-[#06241b] text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-[#b0f261] transition"
              >
                Find Hotels in {destination.name}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-xl bg-white/10 text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-white/20 transition"
              >
                Open in Google Maps
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        {/* ==================== PLACES & CATEGORY FILTER ==================== */}
        <section id="places-section" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                Explore {destination.name}
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f241d]">
                Popular Tourist Attractions & Local Places
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Showing entries exclusively located in{" "}
                <span className="font-bold text-[#0b4635]">{destination.name}</span>.
              </p>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter within ${destination.name}...`}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-emerald-950/10 text-sm text-[#0f241d] placeholder:text-slate-400 focus:outline-none focus:border-[#0b4635]"
              />
            </div>
          </div>

          {/* 8 Category Filter Pills + All */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_FILTERS.map((cat) => {
              const active = activeCategory === cat;
              const count = categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-[#0b4635] text-white shadow-sm"
                      : "bg-white border border-emerald-950/10 text-slate-700 hover:bg-[#e9f5ee] hover:text-[#0b4635]"
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      active
                        ? "bg-white/20 text-[#9ee84b]"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Attractions Grid */}
          {activeCategory === "Hotels" && hotels.length > 0 && attractionPlaces.length === 0 ? (
            <div className="rounded-2xl bg-white border border-emerald-950/10 p-6 text-sm text-slate-600">
              See the <a href="#hotels-section" className="font-bold text-[#0b4635] underline">Hotels & Accommodations</a> section directly below for {hotels.length} verified stays in {destination.name}.
            </div>
          ) : attractionPlaces.length === 0 ? (
            <div className="rounded-3xl bg-white border border-emerald-950/10 p-10 text-center">
              <MapPin className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <h3 className="text-base font-extrabold text-[#0f241d]">
                No {activeCategory === "All" ? "places" : activeCategory.toLowerCase()} listed yet in {destination.name}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Administrators can add new attractions, lakes, hotels, or restaurants under{" "}
                <strong>{destination.name}</strong> from the Admin Dashboard and they appear here automatically.
              </p>
              {activeCategory !== "All" && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("All");
                    setSearchQuery("");
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-[#0b4635] text-white text-xs font-bold cursor-pointer"
                >
                  Show All Categories in {destination.name}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {attractionPlaces.map((place) => (
                <article
                  key={place.id}
                  id={`place-${place.slug}`}
                  className="group rounded-3xl bg-white border border-emerald-950/10 overflow-hidden shadow-xs hover:shadow-xl hover:shadow-emerald-950/10 transition-all duration-300 flex flex-col"
                >
                  <Link
                    href={`/destinations/${destination.slug}/${place.slug}`}
                    className="relative h-52 overflow-hidden bg-slate-100 block"
                  >
                    <img
                      src={place.featuredImage}
                      alt={place.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#0b4635] text-[11px] font-extrabold shadow-xs">
                        {place.category}
                      </span>
                      {place.isFeatured && (
                        <span className="px-2.5 py-1 rounded-full bg-[#9ee84b] text-[#06241b] text-[10px] font-extrabold uppercase">
                          Top Pick
                        </span>
                      )}
                    </div>
                    {place.gallery.length > 1 && (
                      <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-black/55 text-white text-[10px] font-bold flex items-center gap-1">
                        <Images className="w-3 h-3" />
                        {place.gallery.length}
                      </div>
                    )}
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <h3 className="text-lg font-extrabold leading-snug group-hover:text-[#9ee84b] transition-colors">
                        {place.name}
                      </h3>
                      <div className="text-xs text-emerald-100/90 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 shrink-0 text-[#9ee84b]" />
                        {place.address || destination.name}
                      </div>
                    </div>
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {place.shortIntro || place.description}
                      </p>
                      {place.pricePerNight && place.pricePerNight > 0 && (
                        <div className="mt-3 text-sm font-extrabold text-[#0b4635]">
                          {formatPKR(place.pricePerNight)}{" "}
                          <span className="text-xs font-medium text-slate-500">
                            / night
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Link
                        href={`/destinations/${destination.slug}/${place.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0b4635] hover:underline"
                      >
                        Explore Full Guide &amp; Photos
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      {place.coordinates && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            buildMapQuery(place.coordinates, `${place.name}, ${destination.name}`)
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-slate-500 hover:text-[#0b4635] inline-flex items-center gap-1"
                        >
                          Map <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ==================== HOTELS & ACCOMMODATIONS ==================== */}
        <section id="hotels-section" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                Verified Stays
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0f241d] flex items-center gap-2">
                <BedDouble className="w-6 h-6 text-[#38b058]" />
                Hotels & Accommodations in {destination.name}
              </h2>
            </div>
            <Link
              href={`/hotels?location=${encodeURIComponent(destination.slug)}`}
              className="text-xs font-extrabold text-[#0b4635] hover:underline inline-flex items-center gap-1"
            >
              View Hotels Page <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {hotels.length === 0 && hotelPlaces.length === 0 ? (
            <div className="rounded-2xl bg-white border border-emerald-950/10 p-6 text-sm text-slate-500">
              No hotels are directly linked to {destination.name} yet. Browse{" "}
              <Link href="/hotels" className="font-bold text-[#0b4635] underline">
                all Gilgit-Baltistan hotels
              </Link>{" "}
              or add a property under {destination.name} from the Admin Dashboard.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {hotels.map((hotel) => (
                <Link
                  key={hotel.slug}
                  href={`/hotels/${hotel.slug}`}
                  className="group rounded-3xl bg-white border border-emerald-950/10 overflow-hidden shadow-sm hover:shadow-xl transition"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={hotel.image}
                      alt={hotel.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#0b4635] text-white text-[10px] font-bold">
                      {hotel.badge || "VERIFIED STAY"}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#38b058]" />
                        {hotel.location}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0f241d]">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {hotel.rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-lg font-extrabold text-[#0f241d] group-hover:text-[#0b4635]">
                      {hotel.name}
                    </h3>
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-base font-extrabold text-[#0b4635]">
                        {formatPKR(hotel.pricePerNight)}
                        <span className="text-xs font-medium text-slate-400">
                          {" "}
                          / night
                        </span>
                      </span>
                      <span className="px-3 py-1.5 rounded-xl bg-[#e9f5ee] text-[#0b4635] text-xs font-extrabold">
                        Select Rooms →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}

              {hotelPlaces.map((hp) => (
                <Link
                  key={hp.id}
                  href={`/destinations/${destination.slug}/${hp.slug}`}
                  className="group rounded-3xl bg-white border border-emerald-950/10 overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={hp.featuredImage}
                      alt={hp.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#9ee84b] text-[#06241b] text-[10px] font-extrabold">
                      HOTEL / RESORT
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#38b058]" />
                        {hp.address || destination.name}
                      </div>
                      <h3 className="mt-1.5 text-lg font-extrabold text-[#0f241d] group-hover:text-[#0b4635]">
                        {hp.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                        {hp.shortIntro || hp.description}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-[#0b4635]">
                        {hp.pricePerNight
                          ? `${formatPKR(hp.pricePerNight)} / night`
                          : "Rates on inquiry"}
                      </span>
                      <span className="px-3 py-1.5 rounded-xl bg-[#e9f5ee] text-[#0b4635] text-xs font-extrabold">
                        Explore Stay →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* ==================== RESTAURANTS (IF AVAILABLE) ==================== */}
        {restaurantPlaces.length > 0 && (
          <section className="space-y-5">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                Local Cuisine
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0f241d] flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#38b058]" />
                Restaurants & Dining in {destination.name}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {restaurantPlaces.map((rest) => (
                <Link
                  key={rest.id}
                  href={`/destinations/${destination.slug}/${rest.slug}`}
                  className="rounded-3xl bg-white border border-emerald-950/10 p-4 flex items-center gap-4 hover:shadow-md transition group"
                >
                  <img
                    src={rest.featuredImage}
                    alt={rest.name}
                    loading="lazy"
                    className="w-20 h-20 rounded-2xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-[#0f241d] group-hover:text-[#0b4635] truncate">
                      {rest.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                      {rest.shortIntro || rest.description}
                    </p>
                    <span className="mt-1.5 inline-block text-[11px] font-bold text-[#0b4635]">
                      {rest.address || destination.name}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ==================== ACTIVITIES & TOUR PACKAGES ==================== */}
        {(activityPlaces.length > 0 || tours.length > 0) && (
          <section className="space-y-5">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                Experiences & Trips
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0f241d] flex items-center gap-2">
                <Compass className="w-6 h-6 text-[#38b058]" />
                Activities & Tour Packages in {destination.name}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {activityPlaces.map((act) => (
                <Link
                  key={act.id}
                  href={`/destinations/${destination.slug}/${act.slug}`}
                  className="group rounded-3xl bg-white border border-emerald-950/10 overflow-hidden shadow-sm hover:shadow-lg transition"
                >
                  <div className="h-40 overflow-hidden relative">
                    <img
                      src={act.featuredImage}
                      alt={act.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#9ee84b] text-[#06241b] text-[10px] font-extrabold">
                      Adventure Activity
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-extrabold text-[#0f241d] group-hover:text-[#0b4635]">
                      {act.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                      {act.shortIntro || act.description}
                    </p>
                  </div>
                </Link>
              ))}

              {tours.map((pkg) => (
                <Link
                  key={pkg.slug}
                  href={`/packages/${pkg.slug}`}
                  className="group rounded-3xl bg-white border border-emerald-950/10 overflow-hidden shadow-sm hover:shadow-xl transition"
                >
                  <div className="h-44 overflow-hidden">
                    <img
                      src={pkg.image}
                      alt={pkg.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  </div>
                  <div className="p-5">
                    <div className="text-xs font-bold text-[#0b4635]">
                      {pkg.duration} • {pkg.difficulty}
                    </div>
                    <h3 className="mt-1 text-lg font-extrabold text-[#0f241d] group-hover:text-[#0b4635]">
                      {pkg.title}
                    </h3>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-base font-extrabold text-[#0f241d]">
                        {formatPKR(pkg.discountPrice ?? pkg.price)}
                      </span>
                      <span className="text-xs font-bold text-[#0b4635] inline-flex items-center gap-1">
                        View Package <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ==================== IMAGE GALLERY & GOOGLE MAPS ==================== */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Multi-Image Gallery */}
          <div className="rounded-3xl bg-white border border-emerald-950/10 p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                  Visual Showcase
                </span>
                <h2 className="text-xl font-extrabold text-[#0f241d] flex items-center gap-2">
                  <Images className="w-5 h-5 text-[#38b058]" />
                  {destination.name} Image Gallery
                </h2>
              </div>
              <span className="text-xs font-bold text-slate-400">
                {galleryImages.length} Photos
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {galleryImages.slice(0, 9).map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => openLightbox(idx)}
                  className={`relative overflow-hidden rounded-2xl bg-slate-100 group cursor-pointer ${
                    idx === 0 ? "col-span-2 sm:col-span-2 h-44" : "h-28 sm:h-32"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${destination.name} photo ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition" />
                </button>
              ))}
            </div>
          </div>

          {/* Google Maps Integration */}
          <div className="rounded-3xl bg-white border border-emerald-950/10 p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                  Interactive Location
                </span>
                <h2 className="text-xl font-extrabold text-[#0f241d]">
                  {destination.name} on Google Maps
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {destination.coordinates || `${destination.name}, ${destination.region}`}
                </p>
              </div>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#e9f5ee] text-[#0b4635] text-xs font-extrabold hover:bg-[#0b4635] hover:text-white transition shrink-0"
              >
                Full Map <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 h-64 sm:h-72 bg-slate-100">
              <iframe
                title={`${destination.name} Google Map`}
                src={googleMapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>

        {/* ==================== RELATED PLACES IN SAME DESTINATION ==================== */}
        {featuredRelatedPlaces.length > 0 && (
          <section className="rounded-3xl bg-white border border-emerald-950/10 p-6 sm:p-7 shadow-xs">
            <h2 className="text-xl font-extrabold text-[#0f241d] flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-[#38b058]" />
              Quick Guide to Highlights Within {destination.name}
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {featuredRelatedPlaces.map((rp) => (
                <Link
                  key={rp.id}
                  href={`/destinations/${destination.slug}/${rp.slug}`}
                  className="px-3.5 py-2 rounded-xl bg-[#f6f9f7] hover:bg-[#0b4635] text-xs font-bold text-[#0f241d] hover:text-white border border-emerald-950/10 transition inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#38b058]" />
                  <span>{rp.name}</span>
                  <span className="opacity-65">({rp.category})</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ==================== EXPLORE OTHER DESTINATIONS ==================== */}
        {relatedDestinations.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-extrabold text-[#0f241d]">
                Explore Other Gilgit-Baltistan Destinations
              </h2>
              <Link
                href="/destinations"
                className="text-xs font-extrabold text-[#0b4635] hover:underline"
              >
                All Destinations →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {relatedDestinations.map((rd) => (
                <Link
                  key={rd.id}
                  href={`/destinations/${rd.slug}`}
                  className="group relative h-32 rounded-2xl overflow-hidden border border-emerald-950/10"
                >
                  <img
                    src={rd.image}
                    alt={rd.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06241b]/90 via-[#06241b]/20 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <div className="text-sm font-extrabold truncate group-hover:text-[#9ee84b]">
                      {rd.name}
                    </div>
                    <div className="text-[10px] text-emerald-100/80 truncate">
                      {rd.placesCount} places
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ==================== GALLERY LIGHTBOX ==================== */}
      {lightboxIdx !== null && galleryImages[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
            aria-label="Close gallery"
          >
            <X className="w-5 h-5" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null
                      ? 0
                      : (prev - 1 + galleryImages.length) % galleryImages.length
                  );
                }}
                className="absolute left-4 sm:left-8 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null ? 0 : (prev + 1) % galleryImages.length
                  );
                }}
                className="absolute right-4 sm:right-8 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <img
            src={galleryImages[lightboxIdx]}
            alt={`${destination.name} gallery item ${lightboxIdx + 1}`}
            className="max-h-[85vh] max-w-[92vw] object-contain rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
