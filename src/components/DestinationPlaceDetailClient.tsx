"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Images,
  Info,
  MapPin,
  Navigation,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { formatPKR } from "@/data/tourismData";
import type {
  LiveDestination,
  LiveHotel,
  LivePlace,
  LiveTourPackage,
} from "@/lib/publicData";

interface PlaceDetailClientProps {
  destination: LiveDestination;
  place: LivePlace;
  nearbyPlaces: LivePlace[];
  relatedPlaces: LivePlace[];
  hotels: LiveHotel[];
  tours: LiveTourPackage[];
  isDraftPreview?: boolean;
}

function buildMapQuery(
  lat: number | null,
  lng: number | null,
  coordinates: string | null | undefined,
  fallbackText: string
): string {
  if (lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `${lat},${lng}`;
  }
  if (coordinates) {
    const nums = coordinates.match(/-?\d+(?:\.\d+)?/g);
    if (nums && nums.length >= 2) {
      let cLat = Number(nums[0]);
      let cLng = Number(nums[1]);
      if (/\bS\b/i.test(coordinates)) cLat = -Math.abs(cLat);
      if (/\bW\b/i.test(coordinates)) cLng = -Math.abs(cLng);
      if (Number.isFinite(cLat) && Number.isFinite(cLng)) {
        return `${cLat},${cLng}`;
      }
    }
  }
  return `${fallbackText}, Gilgit-Baltistan, Pakistan`;
}

export function DestinationPlaceDetailClient({
  destination,
  place,
  nearbyPlaces,
  relatedPlaces,
  hotels,
  tours,
  isDraftPreview = false,
}: PlaceDetailClientProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const galleryItems = useMemo(() => {
    if (place.images.length > 0) {
      return place.images;
    }
    const urls = Array.from(new Set([place.featuredImage, ...place.gallery].filter(Boolean)));
    return urls.map((url, idx) => ({
      id: `fallback-${idx}`,
      placeId: place.id,
      imageUrl: url,
      thumbnailUrl: url,
      caption: idx === 0 ? `${place.name} cover view` : `${place.name} photo ${idx + 1}`,
      altText: `${place.name} in ${destination.name}`,
      isCover: idx === 0,
      displayOrder: idx,
      createdAt: place.createdAt,
    }));
  }, [place, destination.name]);

  const coverItem =
    galleryItems.find((img) => img.isCover) ?? galleryItems[0] ?? null;
  const heroImageUrl = coverItem?.imageUrl || place.featuredImage;
  const heroAltText = coverItem?.altText || `${place.name} — ${destination.name}`;

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIdx((prev) =>
          prev === null ? 0 : (prev + 1) % galleryItems.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIdx((prev) =>
          prev === null
            ? 0
            : (prev - 1 + galleryItems.length) % galleryItems.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, galleryItems.length]);

  const mapQuery = useMemo(
    () =>
      buildMapQuery(
        place.latitude,
        place.longitude,
        place.coordinates,
        `${place.name}, ${destination.name}`
      ),
    [place.latitude, place.longitude, place.coordinates, place.name, destination.name]
  );

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    mapQuery
  )}`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapQuery
  )}&z=13&output=embed`;

  return (
    <div className="topo-pattern pb-20">
      {isDraftPreview && (
        <div className="bg-amber-400 text-[#06241b] px-4 py-2 text-center text-xs font-extrabold">
          ADMIN DRAFT PREVIEW — This tourist place is currently saved as a Draft and hidden from public visitors.
        </div>
      )}

      {/* ==================== HERO / MAIN COVER ==================== */}
      <section className="relative h-[420px] sm:h-[500px] bg-[#07261d] overflow-hidden">
        <img
          src={heroImageUrl}
          alt={heroAltText}
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06241b] via-[#06241b]/45 to-black/30" />

        <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-between py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-xs font-bold text-white"
            >
              <Link
                href={`/destinations/${destination.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md hover:bg-white/25 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to {destination.name}
              </Link>
              <span className="hidden sm:inline text-white/50">/</span>
              <Link
                href="/destinations"
                className="hidden sm:inline hover:text-[#9ee84b] transition"
              >
                Destinations
              </Link>
              <span className="hidden sm:inline text-white/50">/</span>
              <Link
                href={`/destinations/${destination.slug}`}
                className="hidden sm:inline hover:text-[#9ee84b] transition"
              >
                {destination.name}
              </Link>
            </nav>

            {galleryItems.length > 0 && (
              <button
                type="button"
                onClick={() => setLightboxIdx(0)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-xs font-bold text-white transition cursor-pointer"
              >
                <Images className="w-3.5 h-3.5 text-[#9ee84b]" />
                View All {galleryItems.length} Photos
              </button>
            )}
          </div>

          <div className="max-w-3xl text-white">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Link
                href={`/destinations/${destination.slug}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#9ee84b] text-[#06241b] text-xs font-extrabold uppercase tracking-wider hover:bg-[#b0f261] transition"
              >
                <MapPin className="w-3.5 h-3.5" /> {destination.name}
              </Link>
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-bold">
                {place.category}
              </span>
              {place.isFeatured && (
                <span className="px-3 py-1 rounded-full bg-amber-400/90 text-[#06241b] text-xs font-extrabold">
                  Featured Highlight
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              {place.name}
            </h1>

            <p className="mt-3 text-base sm:text-lg text-emerald-50/90 font-medium leading-relaxed">
              {place.shortIntro || `${place.category} in ${destination.name}, Gilgit-Baltistan.`}
            </p>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 space-y-12">
        {/* ==================== QUICK INFO CARDS ==================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-emerald-950/10 shadow-lg shadow-emerald-950/5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <MapPin className="w-4 h-4 text-[#38b058]" />
              Location
            </div>
            <div className="mt-1.5 text-sm font-extrabold text-[#0f241d]">
              {place.address || `${destination.name}, Gilgit-Baltistan`}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-emerald-950/10 shadow-lg shadow-emerald-950/5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Calendar className="w-4 h-4 text-[#38b058]" />
              Best Time to Visit
            </div>
            <div className="mt-1.5 text-sm font-extrabold text-[#0f241d] line-clamp-2">
              {place.bestTimeToVisit || destination.bestSeason || "April – October"}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-emerald-950/10 shadow-lg shadow-emerald-950/5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Navigation className="w-4 h-4 text-[#38b058]" />
              GPS Coordinates
            </div>
            <div className="mt-1.5 text-sm font-extrabold text-[#0f241d]">
              {place.coordinates || `${destination.name}, GB`}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-emerald-950/10 shadow-lg shadow-emerald-950/5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Compass className="w-4 h-4 text-[#38b058]" />
              Destination Region
            </div>
            <Link
              href={`/destinations/${destination.slug}`}
              className="mt-1.5 text-sm font-extrabold text-[#0b4635] hover:underline inline-flex items-center gap-1"
            >
              {destination.name} ({destination.region})
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* ==================== MAIN CONTENT + SIDEBAR ==================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left 2 Columns: Overview + Dynamic Historical Sections */}
          <div className="lg:col-span-2 space-y-8">
            <section className="rounded-3xl bg-white p-7 sm:p-9 border border-emerald-950/10 shadow-sm space-y-4">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635] inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Detailed Overview
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f241d]">
                About {place.name}
              </h2>
              <p className="text-slate-700 leading-relaxed text-base whitespace-pre-line">
                {place.description}
              </p>
            </section>

            {/* Dynamic History, Architecture & Custom Content Sections */}
            {place.sections.map((section) => (
              <section
                key={section.id}
                className="rounded-3xl bg-white p-7 sm:p-9 border border-emerald-950/10 shadow-sm space-y-4"
              >
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0f241d]">
                  {section.heading}
                </h2>
                <div
                  className="prose prose-emerald max-w-none text-slate-700 leading-relaxed text-sm sm:text-base [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#0f241d] [&_h3]:mt-4 [&_h3]:mb-2 [&_blockquote]:border-l-4 [&_blockquote]:border-[#38b058] [&_blockquote]:pl-4 [&_blockquote]:italic [&_a]:text-[#0b4635] [&_a]:underline"
                  dangerouslySetInnerHTML={{ __html: section.content }}
                />
                {section.imageUrl && (
                  <figure className="pt-2">
                    <div className="rounded-2xl overflow-hidden border border-slate-100 bg-slate-100">
                      <img
                        src={section.imageUrl}
                        alt={section.imageCaption || section.heading}
                        loading="lazy"
                        className="w-full max-h-96 object-cover"
                      />
                    </div>
                    {section.imageCaption && (
                      <figcaption className="mt-2 text-xs text-slate-500 font-medium text-center">
                        {section.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}
              </section>
            ))}

            {/* Gallery Section */}
            {galleryItems.length > 0 && (
              <section className="rounded-3xl bg-white p-7 sm:p-9 border border-emerald-950/10 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                      Photo Showcase
                    </span>
                    <h2 className="mt-1 text-2xl font-extrabold text-[#0f241d] flex items-center gap-2">
                      <Images className="w-5 h-5 text-[#38b058]" />
                      {place.name} Image Gallery
                    </h2>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    Click any photo to open lightbox ({galleryItems.length})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {galleryItems.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className="group text-left rounded-2xl overflow-hidden border border-emerald-950/10 bg-[#f6f9f7] cursor-pointer flex flex-col"
                    >
                      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                        <img
                          src={img.imageUrl}
                          alt={img.altText || `${place.name} photo ${idx + 1}`}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {img.isCover && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#9ee84b] text-[#06241b] text-[10px] font-extrabold">
                            Main Cover
                          </span>
                        )}
                      </div>
                      {img.caption && (
                        <div className="px-3.5 py-2.5 text-xs font-semibold text-slate-700 line-clamp-2">
                          {img.caption}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: Visitor Info, Best Season, Map, Back CTA */}
          <aside className="space-y-6">
            {/* Best Time & Visitor Information */}
            <div className="rounded-3xl bg-[#0b4635] text-white p-6 sm:p-7 shadow-xl shadow-emerald-950/15 space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#9ee84b] text-xs font-bold uppercase tracking-wider">
                  <Info className="w-3.5 h-3.5" />
                  Visitor Guide
                </span>
                <h3 className="mt-3 text-xl font-extrabold">
                  Essential Visitor Information
                </h3>
              </div>

              <div className="space-y-4 text-sm">
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#9ee84b] mb-1">
                    Best Time to Visit
                  </div>
                  <p className="text-emerald-50/95 leading-relaxed">
                    {place.bestTimeToVisit || destination.bestSeason || "April – October"}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#9ee84b] mb-1">
                    Visitor Information & Tips
                  </div>
                  <p className="text-emerald-50/95 leading-relaxed whitespace-pre-line">
                    {place.visitorInformation ||
                      `Located in ${destination.name}. Carry comfortable walking footwear and weather-appropriate layers.`}
                  </p>
                </div>

                {place.pricePerNight && place.pricePerNight > 0 && (
                  <div className="rounded-2xl bg-white/10 p-4">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#9ee84b] mb-1">
                      Indicative Stay Rate
                    </div>
                    <p className="text-lg font-extrabold text-white">
                      {formatPKR(place.pricePerNight)}{" "}
                      <span className="text-xs font-normal text-emerald-100">/ night</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-2 space-y-2.5">
                <Link
                  href={`/hotels?location=${encodeURIComponent(destination.slug)}`}
                  className="w-full py-3 rounded-xl bg-[#9ee84b] text-[#06241b] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 hover:bg-[#b0f261] transition"
                >
                  Browse Hotels in {destination.name}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={`/destinations/${destination.slug}`}
                  className="w-full py-3 rounded-xl bg-white/10 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 hover:bg-white/20 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to {destination.name} Destination Page
                </Link>
              </div>
            </div>

            {/* Interactive Google Map Card */}
            <div className="rounded-3xl bg-white border border-emerald-950/10 p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                    Map Location
                  </span>
                  <h3 className="text-lg font-extrabold text-[#0f241d]">
                    {place.name} on Google Maps
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {place.address || destination.name}
                  </p>
                </div>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#e9f5ee] text-[#0b4635] text-xs font-extrabold hover:bg-[#0b4635] hover:text-white transition shrink-0"
                >
                  Directions <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="rounded-2xl overflow-hidden border border-slate-200 h-60 bg-slate-100">
                <iframe
                  title={`${place.name} Map`}
                  src={googleMapsEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </aside>
        </div>

        {/* ==================== NEARBY ATTRACTIONS IN SAME DESTINATION ==================== */}
        {nearbyPlaces.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                  Nearby in {destination.name}
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#0f241d] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#38b058]" />
                  Nearby Tourist Attractions
                </h2>
              </div>
              <Link
                href={`/destinations/${destination.slug}`}
                className="text-xs font-extrabold text-[#0b4635] hover:underline"
              >
                Explore All in {destination.name} →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {nearbyPlaces.map((np) => (
                <Link
                  key={np.id}
                  href={`/destinations/${destination.slug}/${np.slug}`}
                  className="group rounded-3xl bg-white border border-emerald-950/10 overflow-hidden shadow-xs hover:shadow-xl transition flex flex-col"
                >
                  <div className="relative h-40 overflow-hidden bg-slate-100">
                    <img
                      src={np.featuredImage}
                      alt={np.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#0b4635] text-[10px] font-extrabold">
                      {np.category}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h3 className="font-extrabold text-[#0f241d] group-hover:text-[#0b4635]">
                        {np.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                        {np.shortIntro || np.description}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-[#0b4635] inline-flex items-center gap-1">
                      Read Guide <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ==================== RELATED PLACES & STAYS ==================== */}
        {(relatedPlaces.length > 0 || hotels.length > 0 || tours.length > 0) && (
          <section className="rounded-3xl bg-white border border-emerald-950/10 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0b4635]">
                  Same Destination Collection
                </span>
                <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0f241d]">
                  More Places & Verified Stays in {destination.name}
                </h2>
              </div>
              <Link
                href={`/destinations/${destination.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e9f5ee] text-[#0b4635] text-xs font-extrabold hover:bg-[#0b4635] hover:text-white transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to {destination.name}
              </Link>
            </div>

            {relatedPlaces.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {relatedPlaces.map((rp) => (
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
            )}

            {hotels.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {hotels.map((hotel) => (
                  <Link
                    key={hotel.slug}
                    href={`/hotels/${hotel.slug}`}
                    className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:border-[#0b4635]/30 hover:bg-[#f6f9f7] transition"
                  >
                    <img
                      src={hotel.image}
                      alt={hotel.name}
                      loading="lazy"
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#38b058] flex items-center gap-1">
                        <BedDouble className="w-3 h-3" /> Hotel in {destination.name}
                      </div>
                      <div className="font-extrabold text-sm text-[#0f241d] truncate">
                        {hotel.name}
                      </div>
                      <div className="text-xs font-bold text-slate-600 flex items-center gap-2 mt-0.5">
                        <span>{formatPKR(hotel.pricePerNight)}/night</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {hotel.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ==================== INTERACTIVE LIGHTBOX ==================== */}
      {lightboxIdx !== null && galleryItems[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-white">
            <span className="text-xs font-bold bg-white/15 px-3 py-1.5 rounded-full">
              {lightboxIdx + 1} / {galleryItems.length} — {place.name}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
              aria-label="Close photo lightbox"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {galleryItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null
                      ? 0
                      : (prev - 1 + galleryItems.length) % galleryItems.length
                  );
                }}
                className="absolute left-4 sm:left-8 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
                aria-label="Previous gallery image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) =>
                    prev === null ? 0 : (prev + 1) % galleryItems.length
                  );
                }}
                className="absolute right-4 sm:right-8 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
                aria-label="Next gallery image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <img
            src={galleryItems[lightboxIdx].imageUrl}
            alt={
              galleryItems[lightboxIdx].altText ||
              `${place.name} photo ${lightboxIdx + 1}`
            }
            className="max-h-[78vh] max-w-[92vw] object-contain rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          />

          {(galleryItems[lightboxIdx].caption ||
            galleryItems[lightboxIdx].altText) && (
            <div
              className="mt-4 max-w-2xl text-center text-white"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryItems[lightboxIdx].caption && (
                <p className="text-sm font-bold">
                  {galleryItems[lightboxIdx].caption}
                </p>
              )}
              {galleryItems[lightboxIdx].altText && (
                <p className="text-xs text-slate-300 mt-0.5">
                  {galleryItems[lightboxIdx].altText}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
