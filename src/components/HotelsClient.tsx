"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  MapPin,
  Star,
  SlidersHorizontal,
  Search,
  BedDouble,
} from "lucide-react";
import { hotels, Hotel, formatPKR } from "@/data/tourismData";
import { PageHero } from "@/components/PageHero";
import { StaggerContainer, StaggerItem } from "@/components/MotionPrimitives";

const PRIMARY_HOTEL_LOCATIONS = [
  "Khaplu",
  "Skardu",
  "Gilgit",
  "Hunza",
  "Nagar",
] as const;

function normalizeLocationParam(raw: string | null): string {
  if (!raw) return "all";
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "nagar-valley") return "nagar";
  if (cleaned === "shigar-valley") return "shigar";
  if (cleaned === "phander-valley") return "phander";
  return cleaned;
}

export function HotelsClient({ liveHotels }: { liveHotels?: Hotel[] }) {
  const activeHotels = liveHotels && liveHotels.length > 0 ? liveHotels : hotels;
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawLocParam =
    searchParams.get("location") ?? searchParams.get("destination");
  const initialLoc = normalizeLocationParam(rawLocParam);
  const checkInParam = searchParams.get("checkIn");
  const checkOutParam = searchParams.get("checkOut");
  const guestsParam = searchParams.get("guests");

  const [locationOverride, setLocationOverride] = useState<{
    forParam: string;
    value: string;
  } | null>(null);
  const locationFilter =
    locationOverride && locationOverride.forParam === initialLoc
      ? locationOverride.value
      : initialLoc;

  const setLocationFilter = (value: string) => {
    setLocationOverride({ forParam: initialLoc, value });
  };

  const selectLocationAndSyncUrl = (locSlug: string) => {
    setLocationOverride({ forParam: locSlug, value: locSlug });
    if (locSlug === "all") {
      router.push("/hotels");
    } else {
      router.push(`/hotels?location=${encodeURIComponent(locSlug)}`);
    }
  };

  const [maxPrice, setMaxPrice] = useState(25000);
  const [sortBy, setSortBy] = useState<"rating" | "price-asc" | "price-desc">(
    "rating"
  );
  const [query, setQuery] = useState("");

  const allLocations = useMemo(() => {
    const dynamicLocs = Array.from(new Set(activeHotels.map((h) => h.location)));
    const ordered: string[] = [...PRIMARY_HOTEL_LOCATIONS];
    for (const loc of dynamicLocs) {
      if (!ordered.some((o) => o.toLowerCase() === loc.toLowerCase())) {
        ordered.push(loc);
      }
    }
    return ordered;
  }, [activeHotels]);

  const filteredHotels = useMemo(() => {
    return activeHotels
      .filter((h) => {
        const matchesLoc =
          locationFilter === "all" ||
          h.location.toLowerCase() === locationFilter.toLowerCase() ||
          h.destinationSlug.toLowerCase() === locationFilter.toLowerCase();
        const priceValue = typeof h.pricePerNight === "number" ? h.pricePerNight : 0;
        const matchesPrice = priceValue <= maxPrice;
        const q = query.trim().toLowerCase();
        const matchesQuery =
          !q ||
          h.name.toLowerCase().includes(q) ||
          h.location.toLowerCase().includes(q) ||
          h.amenities.some((a) => a.toLowerCase().includes(q));
        return matchesLoc && matchesPrice && matchesQuery;
      })
      .sort((a, b) => {
        if (sortBy === "rating") return b.rating - a.rating;
        const priceA = a.pricePerNight ?? 0;
        const priceB = b.pricePerNight ?? 0;
        if (sortBy === "price-asc") return priceA - priceB;
        return priceB - priceA;
      });
  }, [activeHotels, locationFilter, maxPrice, sortBy, query]);

  const activeLocationLabel =
    locationFilter === "all"
      ? null
      : allLocations.find(
          (l) => l.toLowerCase() === locationFilter.toLowerCase()
        ) ?? locationFilter.replace(/-/g, " ");

  const activeHeroImage =
    filteredHotels[0]?.image || "/images/hotel-hunza-horizon.jpg";

  return (
    <div className="topo-pattern pb-20">
      <PageHero
        badge={
          activeLocationLabel
            ? `${activeLocationLabel} • ${filteredHotels.length} ${
                filteredHotels.length === 1 ? "Hotel" : "Hotels"
              }`
            : "Verified Stays Across GB"
        }
        title={activeLocationLabel ? "Hotels in" : "Hotels &"}
        highlight={activeLocationLabel ?? "Mountain Lodges"}
        subtitle={
          activeLocationLabel
            ? `Browse verified hotels, resorts, and guesthouses located exclusively in ${activeLocationLabel}.`
            : "Lakefront cottages in Skardu, terraced chalets in Hunza, and stone-and-cedar heritage inns in Khaplu."
        }
        image={activeHeroImage}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {/* Active Search Banner if redirected from Home Search or Location link */}
        {(checkInParam ||
          checkOutParam ||
          guestsParam ||
          locationFilter !== "all") && (
          <div className="mb-6 px-5 py-3.5 rounded-2xl bg-[#e7f3ec] border border-emerald-900/15 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-[#0b4635] font-semibold">
              <MapPin className="w-4 h-4 text-[#38b058]" />
              <span>
                Showing {filteredHotels.length}{" "}
                {filteredHotels.length === 1 ? "stay" : "stays"}
              </span>
              {activeLocationLabel && (
                <span className="px-2.5 py-0.5 rounded-full bg-white text-xs font-bold capitalize">
                  {activeLocationLabel}
                </span>
              )}
              {checkInParam && (
                <span className="px-2.5 py-0.5 rounded-full bg-white text-xs font-bold">
                  Check-in: {checkInParam}
                </span>
              )}
              {checkOutParam && (
                <span className="px-2.5 py-0.5 rounded-full bg-white text-xs font-bold">
                  Check-out: {checkOutParam}
                </span>
              )}
              {guestsParam && (
                <span className="px-2.5 py-0.5 rounded-full bg-white text-xs font-bold">
                  {guestsParam} Guest(s)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setMaxPrice(25000);
                setQuery("");
                selectLocationAndSyncUrl("all");
              }}
              className="text-xs font-bold text-[#0b4635] underline cursor-pointer"
            >
              Show All Locations
            </button>
          </div>
        )}

        {/* Quick Location Tabs matching Navbar Dropdown */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <button
            type="button"
            onClick={() => selectLocationAndSyncUrl("all")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              locationFilter === "all"
                ? "bg-[#0b4635] text-white shadow-sm"
                : "bg-white text-slate-700 border border-emerald-950/10 hover:bg-[#f2f7f4]"
            }`}
          >
            All Locations ({activeHotels.length})
          </button>
          {PRIMARY_HOTEL_LOCATIONS.map((loc) => {
            const slug = loc.toLowerCase();
            const isSelected = locationFilter.toLowerCase() === slug;
            const count = activeHotels.filter(
              (h) => h.location.toLowerCase() === slug
            ).length;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => selectLocationAndSyncUrl(slug)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  isSelected
                    ? "bg-[#0b4635] text-white shadow-sm"
                    : "bg-white text-slate-700 border border-emerald-950/10 hover:bg-[#f2f7f4]"
                }`}
              >
                {loc} ({count})
              </button>
            );
          })}
        </div>

        {/* Filter Controls */}
        <div className="rounded-3xl bg-white p-5 shadow-sm border border-emerald-950/10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-center mb-8">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="hotels-search"
              name="q"
              aria-label="Search hotels"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hotel name, valley, or amenity..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              id="hotels-location"
              name="location"
              aria-label="Filter by location"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:border-[#0b4635] cursor-pointer"
            >
              <option value="all">All GB Locations</option>
              {allLocations.map((loc) => (
                <option key={loc} value={loc.toLowerCase()}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex flex-col">
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
              <span className="flex items-center gap-1">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#0b4635]" />
                Max Price
              </span>
              <span className="text-[#0b4635] font-bold">
                {formatPKR(maxPrice)}/night
              </span>
            </div>
            <input
              id="hotels-max-price"
              name="maxPrice"
              aria-label="Maximum nightly price"
              type="range"
              min={9000}
              max={25000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="accent-[#0b4635] cursor-pointer"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              id="hotels-sort"
              name="sort"
              aria-label="Sort hotels"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "rating" | "price-asc" | "price-desc"
                )
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:border-[#0b4635] cursor-pointer"
            >
              <option value="rating">Top Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Hotels Grid */}
        <StaggerContainer
          key={locationFilter}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredHotels.map((hotel) => (
            <StaggerItem key={hotel.slug}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ duration: 0.28 }}
                className="group bg-white rounded-3xl overflow-hidden border border-emerald-950/10 shadow-sm hover:shadow-xl hover:shadow-emerald-950/10 transition-all flex flex-col h-full"
              >
                <Link
                  href={`/hotels/${hotel.slug}`}
                  className="relative h-52 overflow-hidden block bg-[#eef4f0]"
                >
                  {hotel.image ? (
                    <img
                      src={hotel.image}
                      alt={hotel.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <BedDouble className="w-10 h-10 mb-1.5 text-[#0b4635]/40" />
                      <span className="text-xs font-semibold">
                        Cover image unavailable
                      </span>
                    </div>
                  )}
                  <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-lg bg-[#117a53] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                    {hotel.badge}
                  </span>
                  <div className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-xs font-bold text-[#0f241d] flex items-center gap-1 shadow-xs">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {hotel.rating}
                    <span className="text-slate-400 font-normal">
                      ({hotel.reviewsCount})
                    </span>
                  </div>
                </Link>

                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#38b058] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {hotel.location}, Gilgit-Baltistan
                    </p>
                    <Link href={`/hotels/${hotel.slug}`}>
                      <h2 className="mt-1 text-xl font-extrabold text-[#0f241d] group-hover:text-[#0b4635] transition-colors">
                        {hotel.name}
                      </h2>
                    </Link>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2">
                      {hotel.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {hotel.amenities.slice(0, 3).map((am) => (
                        <span
                          key={am}
                          className="px-2.5 py-1 rounded-lg bg-[#f2f7f4] text-[11px] font-semibold text-[#0b4635]"
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      {typeof hotel.pricePerNight === "number" &&
                      hotel.pricePerNight > 0 ? (
                        <>
                          <span className="text-lg font-extrabold text-[#0f241d]">
                            {formatPKR(hotel.pricePerNight)}
                          </span>
                          <span className="text-xs text-slate-500">
                            {" "}
                            / night
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-bold text-slate-500">
                          Price on request
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/hotels/${hotel.slug}#rooms`}
                        className="px-4 py-2 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white text-xs font-bold transition"
                      >
                        Select Room &amp; Book
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {filteredHotels.length === 0 && (
          <div className="text-center py-16 bg-white rounded-3xl border border-emerald-950/10">
            <p className="text-slate-600 font-semibold">
              No stays found matching your filters. Try adjusting the location or price range.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
