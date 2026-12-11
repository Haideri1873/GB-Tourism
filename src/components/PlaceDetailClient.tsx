"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Mountain,
  Calendar,
  Navigation,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Camera,
  Info,
  Clock,
  ShieldAlert,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  X,
  Compass,
  BookOpen,
} from "lucide-react";
import {
  GBPlace,
  getDistrictMeta,
  getTravelGuidance,
} from "@/data/gbMeta";
import { Hotel, formatPKR } from "@/data/tourismData";

export function PlaceDetailClient({
  place,
  nearbyPlaces,
  nearbyHotels,
}: {
  place: GBPlace;
  nearbyPlaces: { place: GBPlace; distanceKm: number | null }[];
  nearbyHotels: { inDistrict: Hotel[]; nearestRegional: Hotel[] };
}) {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const distMeta = getDistrictMeta(place.district);
  const guidance = getTravelGuidance(place);
  const hasPhotos = place.gallery.length > 0;
  const activePhoto = hasPhotos ? place.gallery[activePhotoIdx] : null;

  const mapQuery =
    place.lat != null && place.lng != null
      ? `${place.lat},${place.lng}`
      : encodeURIComponent(`${place.name}, ${place.district}, Gilgit-Baltistan`);

  const googleMapsLink =
    place.lat != null && place.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${place.name}, ${place.district}, Gilgit-Baltistan`
        )}`;

  const hotelsToShow =
    nearbyHotels.inDistrict.length > 0
      ? nearbyHotels.inDistrict
      : nearbyHotels.nearestRegional;

  return (
    <div className="bg-[#f7f9f7] pb-20">
      {/* Header / Breadcrumb Banner */}
      <section className="bg-[#083326] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-200/90 mb-4">
            <Link
              href="/destinations"
              className="inline-flex items-center gap-1.5 font-semibold hover:text-[#9ee84b] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Gilgit-Baltistan Places
            </Link>
            <span>/</span>
            <Link
              href={`/destinations?district=${encodeURIComponent(place.district)}`}
              className="hover:text-[#9ee84b] font-semibold"
            >
              {distMeta.label} District
            </Link>
            <span>/</span>
            <Link
              href={`/destinations?category=${encodeURIComponent(place.category)}`}
              className="hover:text-[#9ee84b] font-semibold"
            >
              {place.category}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span className="px-2.5 py-1 rounded-md bg-[#9ee84b] text-[#083326] text-xs font-extrabold uppercase tracking-wider">
              {place.category}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white/12 text-emerald-100 text-xs font-mono font-bold">
              ID: {place.id}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white/12 text-emerald-100 text-xs font-semibold">
              {distMeta.label} • {distMeta.division}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            {place.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-emerald-100/90">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#9ee84b]" />
              {place.lat != null && place.lng != null
                ? `${place.lat.toFixed(4)}° N, ${place.lng.toFixed(4)}° E`
                : `Located in ${distMeta.label} District`}
            </span>
            {place.elevationMeters != null && (
              <span className="inline-flex items-center gap-1.5">
                <Mountain className="w-4 h-4 text-[#9ee84b]" />
                Elevation: {place.elevationMeters.toLocaleString("en-US")} m
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#9ee84b]" />
              Best Season: {guidance.bestSeason}
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Authentic Photograph Gallery */}
        <section className="bg-white rounded-2xl border border-emerald-950/10 shadow-sm overflow-hidden">
          {hasPhotos && activePhoto ? (
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-extrabold text-[#0f241d] flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#0b4635]" />
                  Verified Photographs ({place.gallery.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="text-xs font-bold text-[#0b4635] hover:underline cursor-pointer"
                >
                  View Fullscreen
                </button>
              </div>

              <div
                onClick={() => setLightboxOpen(true)}
                className="relative h-[280px] sm:h-[420px] rounded-xl overflow-hidden bg-slate-100 cursor-zoom-in group"
              >
                <img
                  src={activePhoto.url}
                  alt={activePhoto.caption || place.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                {place.gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhotoIdx((prev) =>
                          prev === 0 ? place.gallery.length - 1 : prev - 1
                        );
                      }}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhotoIdx((prev) =>
                          prev === place.gallery.length - 1 ? 0 : prev + 1
                        );
                      }}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75 transition cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 bg-[#f4f7f5] px-4 py-2.5 rounded-xl">
                <span className="font-medium text-slate-700">
                  {activePhoto.caption}
                </span>
                <span className="shrink-0">
                  Photo: {activePhoto.attribution} ({activePhoto.license})
                </span>
              </div>

              {place.gallery.length > 1 && (
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {place.gallery.map((photo, idx) => (
                    <button
                      key={photo.url}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`relative w-24 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                        idx === activePhotoIdx
                          ? "border-[#0b4635] ring-2 ring-[#0b4635]/20"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center bg-[#f3f7f4]">
              <Compass className="w-10 h-10 text-[#0b4635]/50 mx-auto mb-3" />
              <h2 className="text-base font-bold text-[#0f241d]">
                Authentic Photograph Currently Unavailable in Public Archive
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto mt-1.5">
                To ensure accuracy, ExploreGB does not substitute unrelated stock
                photos or AI-generated imagery for real Gilgit-Baltistan places.
                Geographic coordinates and official district classification for{" "}
                <span className="font-semibold text-[#0f241d]">{place.name}</span>{" "}
                are verified below.
              </p>
            </div>
          )}
        </section>

        {/* Main Two-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 7 Columns: Intro, History, How to Reach, Travel Tips */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-emerald-950/10 shadow-sm">
              <h2 className="text-xl font-extrabold text-[#0f241d] mb-3 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#0b4635]" />
                Introduction & Overview
              </h2>
              <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
                {place.intro ||
                  `${place.name} is a documented ${place.category.toLowerCase()} situated in ${distMeta.label} District, Gilgit-Baltistan. Extended descriptive records are currently limited in public encyclopedic archives.`}
              </p>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <h3 className="text-lg font-extrabold text-[#0f241d] mb-2">
                  History & Cultural Importance
                </h3>
                {place.historyAndCulture ? (
                  <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
                    {place.historyAndCulture}
                  </p>
                ) : (
                  <p className="text-sm text-slate-500 italic">
                    Specific historical or cultural records for {place.name} are
                    not separately documented in the available public archives.
                    Regional heritage context belongs to {distMeta.label}{" "}
                    District ({distMeta.division}).
                  </p>
                )}
              </div>

              {(place.wikiUrl || place.wikidataId) && (
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span>Source: {place.source}</span>
                  {place.wikiUrl && (
                    <a
                      href={place.wikiUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#0b4635] hover:underline"
                    >
                      Wikipedia Reference
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* How to Reach & Season */}
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-emerald-950/10 shadow-sm space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-[#0f241d] mb-2 flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-[#0b4635]" />
                  How to Reach {place.name}
                </h2>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {guidance.howToReach}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#f4f7f5] border border-emerald-950/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0b4635] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Best Visiting Season
                  </div>
                  <p className="text-sm font-bold text-[#0f241d] mt-1">
                    {guidance.bestSeason}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#f4f7f5] border border-emerald-950/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0b4635] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    District Headquarters
                  </div>
                  <p className="text-sm font-bold text-[#0f241d] mt-1">
                    {distMeta.seat} ({distMeta.label})
                  </p>
                </div>
              </div>
            </div>

            {/* Travel Tips & Important Visitor Info */}
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-emerald-950/10 shadow-sm space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-[#0f241d] mb-3 flex items-center gap-2">
                  <Info className="w-5 h-5 text-[#0b4635]" />
                  Important Visitor Information
                </h2>
                <ul className="space-y-2 text-sm text-slate-700">
                  {guidance.visitorInfo.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#f7f9f7]"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0b4635] mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-lg font-extrabold text-[#0f241d] mb-3 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-[#0b4635]" />
                  Practical Travel Tips
                </h3>
                <ul className="space-y-2 text-sm text-slate-700">
                  {guidance.travelTips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#38b058] mt-2 shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Google Map, Nearby Places, Nearby Hotels */}
          <div className="lg:col-span-5 space-y-6">
            {/* Google Maps Integration */}
            <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[#0f241d] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#0b4635]" />
                  Exact Location & Map
                </h2>
                <a
                  href={googleMapsLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0b4635] hover:underline"
                >
                  Open in Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="rounded-xl overflow-hidden border border-slate-200 h-64 bg-slate-100">
                <iframe
                  title={`Google Map of ${place.name}`}
                  src={`https://maps.google.com/maps?q=${mapQuery}&z=11&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <div className="text-xs text-slate-600 flex items-center justify-between bg-[#f4f7f5] px-3.5 py-2.5 rounded-xl">
                <span>
                  {place.lat != null && place.lng != null
                    ? `GPS: ${place.lat.toFixed(5)}, ${place.lng.toFixed(5)}`
                    : `District: ${distMeta.label}, Gilgit-Baltistan`}
                </span>
                <span className="font-bold text-[#0b4635]">
                  {distMeta.label}
                </span>
              </div>
            </div>

            {/* Nearby Villages & Attractions */}
            <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm">
              <h2 className="text-lg font-extrabold text-[#0f241d] mb-3">
                Nearby Villages & Attractions
              </h2>
              {nearbyPlaces.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {nearbyPlaces.map(({ place: np, distanceKm }) => (
                    <Link
                      key={np.id}
                      href={`/places/${np.slug}`}
                      className="py-3 flex items-center justify-between gap-3 group hover:bg-[#f7f9f7] px-2 -mx-2 rounded-lg transition"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0f241d] group-hover:text-[#0b4635] truncate">
                          {np.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {np.category} • {np.district}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-xs font-semibold text-[#0b4635]">
                        {distanceKm != null && <span>{distanceKm} km</span>}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No nearby coordinates documented within range.
                </p>
              )}
            </div>

            {/* Nearby Hotels & Guest Houses */}
            <div className="bg-white rounded-2xl p-5 border border-emerald-950/10 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-extrabold text-[#0f241d] flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-[#0b4635]" />
                  {nearbyHotels.inDistrict.length > 0
                    ? `Stays in ${distMeta.label}`
                    : "Nearest Verified Regional Stays"}
                </h2>
                <Link
                  href="/hotels"
                  className="text-xs font-bold text-[#0b4635] hover:underline"
                >
                  All Hotels
                </Link>
              </div>

              {nearbyHotels.inDistrict.length === 0 && (
                <p className="text-xs text-slate-500 mb-3 bg-[#f7f9f7] p-2.5 rounded-lg">
                  No verified hotel listing is directly on file for this
                  specific site; nearest verified regional properties are shown
                  below:
                </p>
              )}

              <div className="space-y-3">
                {hotelsToShow.slice(0, 3).map((hotel) => (
                  <Link
                    key={hotel.slug}
                    href={`/hotels/${hotel.slug}`}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100 hover:border-emerald-900/25 hover:bg-[#f7f9f7] transition"
                  >
                    <img
                      src={hotel.image}
                      alt={hotel.name}
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#0f241d] truncate">
                        {hotel.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {hotel.location} • {formatPKR(hotel.pricePerNight)}/night
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close gallery"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl w-full text-center space-y-3"
            >
              <img
                src={activePhoto.url}
                alt={activePhoto.caption}
                className="max-h-[80vh] mx-auto rounded-xl object-contain"
              />
              <p className="text-xs sm:text-sm text-white/85">
                {activePhoto.caption} — {activePhoto.attribution} (
                {activePhoto.license})
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
