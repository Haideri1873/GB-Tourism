"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Clock,
  Users,
  Star,
  MapPin,
  ArrowRight,
  Compass,
  Search,
} from "lucide-react";
import { tourPackages as defaultTours, formatPKR } from "@/data/tourismData";
import type { LiveTourPackage } from "@/lib/publicData";
import { PageHero } from "@/components/PageHero";
import { StaggerContainer, StaggerItem } from "@/components/MotionPrimitives";
import { BookingModal, BookingItem } from "@/components/BookingModal";

export function PackagesClient({
  initialPackages,
}: {
  initialPackages?: LiveTourPackage[];
}) {
  const [difficulty, setDifficulty] = useState("All");
  const [durationFilter, setDurationFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [bookingItem, setBookingItem] = useState<BookingItem | null>(null);

  const sourcePackages = useMemo(
    () =>
      initialPackages && initialPackages.length > 0
        ? initialPackages
        : (defaultTours as unknown as LiveTourPackage[]),
    [initialPackages]
  );

  const filtered = useMemo(() => {
    return sourcePackages.filter((pkg) => {
      const matchesDiff =
        difficulty === "All" || pkg.difficulty === difficulty;
      const matchesDur =
        durationFilter === "All" ||
        (durationFilter === "short" && pkg.days <= 4) ||
        (durationFilter === "medium" && pkg.days >= 5 && pkg.days <= 6) ||
        (durationFilter === "long" && pkg.days >= 7);
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        pkg.title.toLowerCase().includes(q) ||
        pkg.destination.toLowerCase().includes(q) ||
        pkg.highlights.some((h) => h.toLowerCase().includes(q));
      return matchesDiff && matchesDur && matchesQuery;
    });
  }, [sourcePackages, difficulty, durationFilter, query]);

  return (
    <div className="topo-pattern pb-20">
      <PageHero
        badge={`${sourcePackages.length} Gilgit-Baltistan Tour Packages`}
        title="Recommended Tour"
        highlight="Packages"
        subtitle="Private 4x4 transport, verified mountain lodges, and local Karakoram guides across Gilgit-Baltistan."
        image="/images/dest-hunza.jpg"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {/* Filter Controls */}
        <div className="rounded-3xl bg-white p-5 shadow-sm border border-emerald-950/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-2">
            {["All", "Easy", "Moderate", "Adventure"].map((level) => (
              <button
                key={level}
                onClick={() => setDifficulty(level)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  difficulty === level
                    ? "bg-[#0b4635] text-white shadow-sm"
                    : "bg-[#f2f7f4] text-slate-700 hover:bg-emerald-100/70"
                }`}
              >
                {level === "All" ? "All Levels" : level}
              </button>
            ))}

            <select
              aria-label="Filter by duration"
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value)}
              className="ml-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-[#0b4635] cursor-pointer"
            >
              <option value="All">Any Duration</option>
              <option value="short">Short Escape (3–4 Days)</option>
              <option value="medium">Classic Valley (5–6 Days)</option>
              <option value="long">Grand Expedition (7+ Days)</option>
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Skardu, Hunza, Fairy Meadows..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
            />
          </div>
        </div>

        {/* Packages Grid */}
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((pkg) => {
            const effectivePrice =
              pkg.discountPrice && pkg.discountPrice > 0
                ? pkg.discountPrice
                : pkg.price;
            return (
              <StaggerItem key={pkg.slug}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="group bg-white rounded-3xl overflow-hidden border border-emerald-950/10 shadow-sm hover:shadow-xl hover:shadow-emerald-950/10 transition-all flex flex-col h-full"
                >
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="relative h-52 overflow-hidden block"
                  >
                    <img
                      src={pkg.image}
                      alt={pkg.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#083326]/75 via-transparent to-black/10" />
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#9ee84b] text-[#083326] text-[11px] font-extrabold uppercase tracking-wider">
                      {pkg.difficulty}
                    </span>
                    <div className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full bg-white/90 text-xs font-bold text-[#0f241d] flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {pkg.rating}
                    </div>
                    <div className="absolute bottom-3.5 left-4 right-4 text-white flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-100">
                        <MapPin className="w-3.5 h-3.5 text-[#9ee84b]" />
                        {pkg.destination}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold bg-black/40 px-2.5 py-1 rounded-full">
                        <Clock className="w-3 h-3 text-[#9ee84b]" />
                        {pkg.duration}
                      </span>
                    </div>
                  </Link>

                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <Link href={`/packages/${pkg.slug}`}>
                        <h2 className="text-xl font-extrabold text-[#0f241d] group-hover:text-[#0b4635] transition-colors">
                          {pkg.title}
                        </h2>
                      </Link>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-2">
                        {pkg.description}
                      </p>

                      <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#38b058]" />
                          {pkg.groupSize}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Compass className="w-3.5 h-3.5 text-[#38b058]" />
                          {pkg.availableSeats ?? 12} seats open
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-slate-400 font-semibold">
                          Starting from
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-extrabold text-[#0b4635]">
                            {formatPKR(effectivePrice)}
                          </span>
                          {pkg.discountPrice && pkg.discountPrice > 0 && (
                            <span className="text-xs text-slate-400 line-through">
                              {formatPKR(pkg.price)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/packages/${pkg.slug}`}
                          className="px-3.5 py-2 rounded-xl border border-emerald-950/15 text-xs font-bold text-[#0b4635] hover:bg-[#f2f7f4] transition"
                        >
                          Itinerary
                        </Link>
                        <button
                          onClick={() =>
                            setBookingItem({
                              type: "package",
                              slug: pkg.slug,
                              title: pkg.title,
                              location: pkg.destination,
                              price: effectivePrice,
                              unitLabel: "/ person",
                              image: pkg.image,
                            })
                          }
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white text-xs font-bold transition cursor-pointer"
                        >
                          Book
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-white rounded-3xl border border-emerald-950/10">
            <p className="text-slate-600 font-semibold">
              No tour packages match that filter. Try switching difficulty or duration!
            </p>
          </div>
        )}
      </div>

      <BookingModal item={bookingItem} onClose={() => setBookingItem(null)} />
    </div>
  );
}
