"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Users,
  Star,
  MapPin,
  CheckCircle2,
  Compass,
  ShieldCheck,
} from "lucide-react";
import { TourPackage, formatPKR } from "@/data/tourismData";
import type { LiveTourPackage } from "@/lib/publicData";
import { Reveal } from "./MotionPrimitives";
import { BookingModal, BookingItem } from "./BookingModal";

export function PackageDetailClient({
  pkg,
}: {
  pkg: TourPackage | LiveTourPackage;
}) {
  const [bookingItem, setBookingItem] = useState<BookingItem | null>(null);
  const live = pkg as Partial<LiveTourPackage>;
  const effectivePrice =
    live.discountPrice && live.discountPrice > 0 ? live.discountPrice : pkg.price;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: pkg.title,
    description: pkg.description,
    touristType: pkg.difficulty,
    itinerary: pkg.itinerary.map((step) => ({
      "@type": "Place",
      name: `Day ${step.day}: ${step.title}`,
      description: step.summary,
    })),
    offers: {
      "@type": "Offer",
      priceCurrency: "PKR",
      price: effectivePrice,
      availability:
        typeof live.availableSeats === "number" && live.availableSeats <= 0
          ? "https://schema.org/SoldOut"
          : "https://schema.org/InStock",
    },
  };

  return (
    <div className="topo-pattern pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="relative min-h-[380px] sm:min-h-[430px] flex items-end overflow-hidden bg-[#083326]">
        <img
          src={pkg.image}
          alt={pkg.title}
          className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06241b] via-[#06241b]/45 to-black/20" />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Link
            href="/packages"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-[#9ee84b] mb-4 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Tour Packages
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-2">
            <span className="px-3 py-1 rounded-full bg-[#9ee84b] text-[#083326] text-xs font-extrabold uppercase tracking-wider">
              {pkg.difficulty} • {pkg.duration}
            </span>
            <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {pkg.rating} ({pkg.reviewsCount} reviews)
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {pkg.title}
          </h1>
          <div className="flex flex-wrap items-center gap-5 text-sm text-emerald-100 mt-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#9ee84b]" />
              {pkg.destination}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#9ee84b]" />
              {pkg.groupSize}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#9ee84b]" />
              {pkg.duration}
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <Reveal className="bg-white rounded-3xl p-7 border border-emerald-950/10 shadow-sm">
              <h2 className="text-2xl font-extrabold text-[#0f241d] mb-3">
                Expedition Overview
              </h2>
              <p className="text-slate-600 leading-relaxed">{pkg.description}</p>

              <h3 className="text-lg font-bold text-[#0f241d] mt-6 mb-3">
                Trip Highlights
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pkg.highlights.map((hl) => (
                  <div
                    key={hl}
                    className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#f2f7f4] text-sm font-semibold text-[#0b4635]"
                  >
                    <Compass className="w-4 h-4 text-[#38b058] shrink-0" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </Reveal>

            {/* Day-by-day animated itinerary */}
            <Reveal className="bg-white rounded-3xl p-7 border border-emerald-950/10 shadow-sm">
              <h2 className="text-2xl font-extrabold text-[#0f241d] mb-5">
                Day-by-Day Itinerary
              </h2>
              <div className="space-y-5 relative before:absolute before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-emerald-900/15">
                {pkg.itinerary.map((step) => (
                  <div key={step.day} className="relative pl-12">
                    <div className="absolute left-0 top-0.5 w-8 h-8 rounded-full bg-[#0b4635] text-[#9ee84b] text-xs font-extrabold flex items-center justify-center shadow-sm">
                      D{step.day}
                    </div>
                    <h4 className="font-bold text-base text-[#0f241d]">
                      Day {step.day}: {step.title}
                    </h4>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      {step.summary}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1} className="lg:col-span-5">
            <div className="sticky top-24 bg-[#0b4635] text-white rounded-3xl p-7 shadow-xl space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#9ee84b]">
                  Package Price
                </span>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-white">
                    {formatPKR(effectivePrice)}
                  </span>
                  {live.discountPrice && live.discountPrice > 0 && (
                    <span className="text-base text-emerald-200/70 line-through">
                      {formatPKR(pkg.price)}
                    </span>
                  )}
                  <span className="text-sm text-emerald-100/80">/ traveler</span>
                </div>
                {live.availableSeats != null && (
                  <p className="text-xs text-[#9ee84b] font-semibold mt-1">
                    {live.availableSeats} seats currently available
                    {live.departureDate ? ` • Next departure: ${live.departureDate}` : ""}
                  </p>
                )}
              </div>

              <div>
                <h4 className="text-sm font-bold text-[#9ee84b] uppercase tracking-wider mb-3">
                  What&apos;s Included
                </h4>
                <ul className="space-y-2.5 text-sm text-emerald-50">
                  {pkg.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#9ee84b] shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 flex items-center gap-2.5 text-xs text-emerald-100">
                <ShieldCheck className="w-5 h-5 text-[#9ee84b] shrink-0" />
                <span>
                  Customizable dates & private family departures available year-round.
                </span>
              </div>

              <button
                onClick={() =>
                  setBookingItem({
                    type: "package",
                    slug: pkg.slug,
                    title: pkg.title,
                    location: pkg.destination,
                    price: effectivePrice,
                    unitLabel: "/ traveler",
                    image: pkg.image,
                  })
                }
                className="w-full py-4 rounded-xl bg-[#9ee84b] hover:brightness-105 text-[#083326] font-extrabold text-sm shadow-lg transition cursor-pointer"
              >
                Book This Tour Package
              </button>
            </div>
          </Reveal>
        </div>
      </div>

      <BookingModal item={bookingItem} onClose={() => setBookingItem(null)} />
    </div>
  );
}
