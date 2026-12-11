"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Calendar,
  Users,
  Search,
  Star,
  Clock,
  ArrowRight,
  Mountain,
  BedDouble,
  ShieldCheck,
  Headset,
  ChevronLeft,
  ChevronRight,
  Mail,
  CheckCircle2,
} from "lucide-react";
import {
  destinations as defaultDestinations,
  hotels as defaultHotels,
  tourPackages as defaultTourPackages,
  testimonials as defaultTestimonials,
  whyChooseFeatures,
  formatPKR,
  Destination,
  Hotel,
  TourPackage,
  Testimonial,
} from "@/data/tourismData";
import { TOTAL_GB_PLACES } from "@/data/gbMeta";
import type { CmsSettings } from "@/lib/publicData";
import {
  Reveal,
  StaggerContainer,
  StaggerItem,
  SectionHeader,
} from "./MotionPrimitives";
import { BookingModal, BookingItem } from "./BookingModal";

export interface HomeClientProps {
  cms?: CmsSettings;
  liveDestinations?: Destination[];
  liveHotels?: Hotel[];
  liveTours?: TourPackage[];
  liveTestimonials?: Testimonial[];
}

export function HomeClient({
  cms,
  liveDestinations,
  liveHotels,
  liveTours,
  liveTestimonials,
}: HomeClientProps) {
  const router = useRouter();
  const [searchDest, setSearchDest] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("1");

  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [bookingItem, setBookingItem] = useState<BookingItem | null>(null);

  const destList = liveDestinations?.length ? liveDestinations : defaultDestinations;
  const hotelList = liveHotels?.length ? liveHotels : defaultHotels;
  const tourList = liveTours?.length ? liveTours : defaultTourPackages;
  const reviewList = liveTestimonials?.length ? liveTestimonials : defaultTestimonials;

  const featuredDestFiltered = destList.filter((d) => d.featuredOnHome);
  const featuredDestinations = (
    featuredDestFiltered.length > 0 ? featuredDestFiltered : destList
  ).slice(0, 6);
  const featuredHotels = hotelList.filter((h) => h.featuredOnHome);
  const featuredPackages = tourList.filter((p) => p.featuredOnHome);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchDest) params.set("destination", searchDest);
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    if (guests) params.set("guests", guests);
    router.push(`/hotels${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail("");
  };

  const safeIdx = activeTestimonial % reviewList.length;
  const currentTestimonial = reviewList[safeIdx];

  const prevTestimonial = () => {
    setActiveTestimonial((prev) =>
      prev === 0 ? reviewList.length - 1 : prev - 1
    );
  };

  const nextTestimonial = () => {
    setActiveTestimonial((prev) =>
      prev === reviewList.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <div className="topo-pattern">
      {/* ==================== HERO SECTION ==================== */}
      <section className="relative min-h-[540px] lg:min-h-[600px] flex flex-col justify-between overflow-hidden bg-[#083326]">
        {/* Background Image with gentle Ken Burns motion */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={cms?.heroImage || "/images/hero-gb.jpg"}
            alt="Gilgit-Baltistan Alpine Lake & Karakoram Peaks"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06241b]/85 via-[#072b20]/55 to-[#06241b]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06241b]/85 via-transparent to-black/20" />
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-white leading-[1.08]">
                {cms?.heroTitleLine1 || "Discover the Beauty of"}
                <span className="block text-[#9ee84b] drop-shadow-[0_4px_24px_rgba(158,232,75,0.28)]">
                  {cms?.heroTitleLine2 || "Gilgit-Baltistan"}
                </span>
              </h1>

              <p className="mt-4 text-base sm:text-lg text-emerald-50/90 max-w-xl leading-relaxed">
                {cms?.heroSubtitle ||
                  "Find beautiful destinations, comfortable stays, and unforgettable travel experiences."}
              </p>
            </div>

            {/* Calligraphic Explore Pakistan Badge matching reference */}
            <div className="hidden sm:flex flex-col items-end self-end lg:self-center select-none pr-4 -rotate-3">
              <div className="relative">
                <span
                  style={{ fontFamily: "var(--font-caveat)" }}
                  className="block text-4xl lg:text-5xl font-bold text-[#f4f9e8] drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)] leading-none"
                >
                  {cms?.heroBadgeTop || "Explore"}
                </span>
                <span
                  style={{ fontFamily: "var(--font-caveat)" }}
                  className="block text-5xl lg:text-6xl font-bold text-[#9ee84b] drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)] -mt-1 ml-6 leading-none"
                >
                  {cms?.heroBadgeBottom || "Pakistan"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Search Bar */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-8 sm:pb-10">
          <form
            onSubmit={handleHeroSearch}
            className="rounded-2xl sm:rounded-3xl bg-white/95 backdrop-blur-xl shadow-2xl shadow-black/25 border border-white/60 p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.15fr_1.15fr_0.95fr_auto] gap-3 items-center"
          >
            {/* Destination */}
            <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-emerald-50/70 transition border border-transparent focus-within:border-emerald-900/20">
              <div className="w-9 h-9 rounded-xl bg-[#e9f5ee] text-[#0b4635] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="hero-destination"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
                >
                  Destination
                </label>
                <select
                  id="hero-destination"
                  name="destination"
                  value={searchDest}
                  onChange={(e) => setSearchDest(e.target.value)}
                  className="w-full text-sm font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">e.g. Hunza</option>
                  {destList.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Check-in */}
            <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-emerald-50/70 transition lg:border-l lg:border-slate-200/80">
              <div className="w-9 h-9 rounded-xl bg-[#e9f5ee] text-[#0b4635] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="hero-checkin"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
                >
                  Check-in
                </label>
                <input
                  id="hero-checkin"
                  name="checkIn"
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full text-[13px] font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                />
              </div>
            </div>

            {/* Check-out */}
            <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-emerald-50/70 transition lg:border-l lg:border-slate-200/80">
              <div className="w-9 h-9 rounded-xl bg-[#e9f5ee] text-[#0b4635] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="hero-checkout"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
                >
                  Check-out
                </label>
                <input
                  id="hero-checkout"
                  name="checkOut"
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full text-[13px] font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                />
              </div>
            </div>

            {/* Guests */}
            <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-emerald-50/70 transition lg:border-l lg:border-slate-200/80">
              <div className="w-9 h-9 rounded-xl bg-[#e9f5ee] text-[#0b4635] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="hero-guests"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
                >
                  Guests
                </label>
                <select
                  id="hero-guests"
                  name="guests"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="w-full text-sm font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="1">1 Guest</option>
                  <option value="2">2 Guests</option>
                  <option value="3">3 Guests</option>
                  <option value="4">4 Guests</option>
                  <option value="6">6+ Guests</option>
                </select>
              </div>
            </div>

            {/* Search CTA */}
            <div className="sm:col-span-2 lg:col-span-1">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full py-3.5 px-6 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/25 transition cursor-pointer whitespace-nowrap"
              >
                <Search className="w-4 h-4 text-[#9ee84b]" />
                <span>Search Hotels</span>
              </motion.button>
            </div>
          </form>
        </div>
      </section>

      {/* ==================== POPULAR DESTINATIONS ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <SectionHeader
          title="Popular Destinations"
          subtitle="Explore the most breathtaking places in GB"
          actionLabel="View All Destinations"
          actionHref="/destinations"
        />

        <StaggerContainer className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {featuredDestinations.map((dest) => (
            <StaggerItem key={dest.slug}>
              <Link
                href={`/destinations/${dest.slug}`}
                className="group relative block h-44 sm:h-48 rounded-2xl overflow-hidden shadow-md shadow-emerald-950/10 border border-white/60"
              >
                <img
                  src={dest.image}
                  alt={dest.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07261d]/90 via-[#07261d]/25 to-transparent" />
                <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/35 backdrop-blur-md text-[10px] font-semibold text-white/95 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  {dest.elevation}
                </div>
                <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 text-white">
                  <span className="w-6 h-6 rounded-full bg-white text-[#0b4635] flex items-center justify-center shrink-0 shadow-sm transition-transform duration-300 group-hover:scale-110">
                    <MapPin className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm leading-tight truncate group-hover:text-[#9ee84b] transition-colors">
                      {dest.name}
                    </div>
                    <div className="text-[11px] text-emerald-100/85 truncate">
                      {dest.tagline}
                    </div>
                  </div>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Dynamic Destinations Strip */}
        <Reveal delay={0.05} className="mt-6">
          <div className="rounded-2xl bg-white border border-emerald-950/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-[#0b4635] mr-1.5">
                Explore All Destinations:
              </span>
              {destList.map((d) => (
                <Link
                  key={d.slug}
                  href={`/destinations/${d.slug}`}
                  className="px-2.5 py-1 rounded-lg bg-[#f2f7f4] hover:bg-[#0b4635] text-xs font-semibold text-[#0f241d] hover:text-white transition"
                >
                  {d.name}
                </Link>
              ))}
            </div>
            <Link
              href="/places"
              className="text-xs font-extrabold text-[#0b4635] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Browse {TOTAL_GB_PLACES.toLocaleString("en-US")} Places
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ==================== FEATURED HOTELS ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <SectionHeader
          title="Featured Hotels"
          subtitle="Stay in the best hotels across Gilgit-Baltistan"
          actionLabel="View All Hotels"
          actionHref="/hotels"
        />

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {featuredHotels.map((hotel) => (
            <StaggerItem key={hotel.slug}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ duration: 0.28 }}
                className="group bg-white rounded-2xl overflow-hidden border border-emerald-950/10 shadow-sm hover:shadow-xl hover:shadow-emerald-950/10 transition-all duration-300 flex flex-col h-full"
              >
                <Link
                  href={`/hotels/${hotel.slug}`}
                  className="relative h-40 overflow-hidden block"
                >
                  <img
                    src={hotel.image}
                    alt={hotel.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#117a53] text-white text-[10px] font-bold tracking-wider uppercase shadow-sm">
                    {hotel.badge}
                  </span>
                </Link>

                <div className="p-4 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-slate-900 font-bold">{hotel.rating}</span>
                      <span className="text-slate-400">
                        ({hotel.reviewsCount} reviews)
                      </span>
                    </div>

                    <Link href={`/hotels/${hotel.slug}`}>
                      <h3 className="mt-1.5 font-bold text-base text-[#0f241d] group-hover:text-[#0b4635] transition-colors line-clamp-1">
                        {hotel.name}
                      </h3>
                    </Link>

                    <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#38b058]" />
                      {hotel.location}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="text-xs text-slate-500">
                      <span className="text-sm font-extrabold text-[#0f241d]">
                        {formatPKR(hotel.pricePerNight)}
                      </span>{" "}
                      / night
                    </div>
                    <Link
                      href={`/hotels/${hotel.slug}#rooms`}
                      className="px-3 py-1.5 rounded-lg bg-[#0b4635] hover:bg-[#083326] text-white text-xs font-bold transition shrink-0"
                    >
                      View Rooms
                    </Link>
                  </div>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Dynamic Destinations Strip */}
        <Reveal delay={0.05} className="mt-6">
          <div className="rounded-2xl bg-white border border-emerald-950/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-[#0b4635] mr-1.5">
                Explore All Destinations:
              </span>
              {destList.map((d) => (
                <Link
                  key={d.slug}
                  href={`/destinations/${d.slug}`}
                  className="px-2.5 py-1 rounded-lg bg-[#f2f7f4] hover:bg-[#0b4635] text-xs font-semibold text-[#0f241d] hover:text-white transition"
                >
                  {d.name}
                </Link>
              ))}
            </div>
            <Link
              href="/places"
              className="text-xs font-extrabold text-[#0b4635] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Browse {TOTAL_GB_PLACES.toLocaleString("en-US")} Places
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ==================== RECOMMENDED TOUR PACKAGES ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <SectionHeader
          title="Recommended Tour Packages"
          subtitle="Plan your perfect trip with our curated packages"
          actionLabel="View All Packages"
          actionHref="/packages"
        />

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {featuredPackages.map((pkg) => (
            <StaggerItem key={pkg.slug}>
              <Link
                href={`/packages/${pkg.slug}`}
                className="group bg-white rounded-2xl overflow-hidden border border-emerald-950/10 shadow-sm hover:shadow-xl hover:shadow-emerald-950/10 transition-all duration-300 flex flex-col h-full"
              >
                <div className="relative h-32 overflow-hidden">
                  <img
                    src={pkg.image}
                    alt={pkg.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between">
                  <h3 className="font-bold text-sm sm:text-[15px] text-[#0f241d] group-hover:text-[#0b4635] transition-colors">
                    {pkg.title}
                  </h3>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-[#38b058]" />
                      {pkg.duration}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#0f241d]">
                        {formatPKR(pkg.price)}
                      </span>
                      <span className="w-6 h-6 rounded-full bg-[#0b4635] text-white flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Dynamic Destinations Strip */}
        <Reveal delay={0.05} className="mt-6">
          <div className="rounded-2xl bg-white border border-emerald-950/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-[#0b4635] mr-1.5">
                Explore All Destinations:
              </span>
              {destList.map((d) => (
                <Link
                  key={d.slug}
                  href={`/destinations/${d.slug}`}
                  className="px-2.5 py-1 rounded-lg bg-[#f2f7f4] hover:bg-[#0b4635] text-xs font-semibold text-[#0f241d] hover:text-white transition"
                >
                  {d.name}
                </Link>
              ))}
            </div>
            <Link
              href="/places"
              className="text-xs font-extrabold text-[#0b4635] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Browse {TOTAL_GB_PLACES.toLocaleString("en-US")} Places
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ==================== WHY CHOOSE EXPLOREGB ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Reveal>
          <div className="rounded-3xl bg-gradient-to-r from-[#e7f3ec] via-[#eef6f1] to-[#e2f0e8] border border-emerald-900/10 px-6 py-7 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="shrink-0 text-center lg:text-left">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b4635] leading-tight">
                {cms?.whyChooseTitle || "Why Choose ExploreGB?"}
              </h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 lg:gap-0 flex-1 w-full">
              {whyChooseFeatures.map((feat, idx) => {
                const Icon =
                  feat.icon === "mountain"
                    ? Mountain
                    : feat.icon === "hotel"
                      ? BedDouble
                      : feat.icon === "shield"
                        ? ShieldCheck
                        : Headset;
                return (
                  <div
                    key={feat.title}
                    className={`flex flex-col items-center text-center px-3 ${
                      idx > 0 ? "lg:border-l lg:border-emerald-950/15" : ""
                    }`}
                  >
                    <div className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[#0b4635] mb-2.5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#0f241d] leading-snug max-w-[140px]">
                      {feat.title}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="shrink-0 text-center">
              <Link
                href="/contact?type=partner"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white font-bold text-sm shadow-md shadow-emerald-950/20 transition-all hover:-translate-y-0.5"
              >
                <span>{cms?.partnerCtaLabel || "Become a Partner"}</span>
                <ArrowRight className="w-4 h-4 text-[#9ee84b]" />
              </Link>
              <p className="text-[11px] font-medium text-slate-600 mt-1.5">
                {cms?.partnerCtaSubtext || "Grow Your Business with Us"}
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ==================== TESTIMONIALS + NEWSLETTER ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* What Our Travelers Say */}
          <Reveal direction="left" className="lg:col-span-7">
            <div className="relative h-full min-h-[260px] rounded-3xl overflow-hidden bg-white border border-emerald-950/10 shadow-md flex flex-col justify-between p-6 sm:p-7">
              {/* Right decorative Fort background */}
              <div className="absolute inset-y-0 right-0 w-1/2 hidden sm:block pointer-events-none">
                <img
                  src="/images/testimonial-fort.jpg"
                  alt="Baltit Fort Hunza"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-transparent" />
              </div>

              <div className="relative z-10 max-w-lg">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0f241d]">
                  What Our Travelers Say
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Real stories from our happy customers
                </p>

                <div className="mt-5 flex items-center gap-3">
                  <button
                    onClick={prevTestimonial}
                    aria-label="Previous testimonial"
                    className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-600 hover:bg-[#0b4635] hover:text-white transition cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex-1 bg-white/95 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-emerald-950/10 shadow-sm min-h-[126px] flex items-center">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentTestimonial.id}
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -16 }}
                        transition={{ duration: 0.28 }}
                        className="flex items-center gap-4"
                      >
                        {currentTestimonial.avatar ? (
                          <img
                            src={currentTestimonial.avatar}
                            alt={currentTestimonial.name}
                            className="w-14 h-14 rounded-full object-cover border-2 border-[#9ee84b] shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-[#0b4635] text-[#9ee84b] font-bold flex items-center justify-center shrink-0 text-base">
                            {currentTestimonial.initials}
                          </div>
                        )}
                        <div>
                          <p className="text-xs sm:text-sm italic text-slate-700 leading-relaxed">
                            &ldquo;{currentTestimonial.quote}&rdquo;
                          </p>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-sm font-bold text-[#0f241d]">
                                {currentTestimonial.name}
                              </span>
                              <span className="text-[11px] text-slate-400 ml-2">
                                {currentTestimonial.trip}
                              </span>
                            </div>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: currentTestimonial.rating }).map(
                                (_, i) => (
                                  <Star
                                    key={i}
                                    className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                                  />
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <button
                    onClick={nextTestimonial}
                    aria-label="Next testimonial"
                    className="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-600 hover:bg-[#0b4635] hover:text-white transition cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Pagination Dots */}
                <div className="mt-4 flex items-center justify-center gap-1.5">
                  {reviewList.map((t, i) => (
                    <button
                      key={t.id}
                      onClick={() => setActiveTestimonial(i)}
                      aria-label={`View testimonial by ${t.name}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        i === safeIdx
                          ? "w-6 bg-[#0b4635]"
                          : "w-2 bg-slate-300 hover:bg-slate-400"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          {/* Subscribe to Our Newsletter */}
          <Reveal direction="right" className="lg:col-span-5">
            <div className="relative h-full min-h-[260px] rounded-3xl overflow-hidden bg-[#0b4635] text-white p-6 sm:p-8 flex flex-col justify-between shadow-xl shadow-emerald-950/20">
              {/* Mountain Line Art SVG */}
              <svg
                viewBox="0 0 240 120"
                className="absolute right-0 bottom-0 w-56 h-28 text-white/15 pointer-events-none"
                fill="none"
              >
                <path
                  d="M10 115L72 34L114 82L156 24L235 115"
                  stroke="currentColor"
                  strokeWidth="2.5"
                />
                <path
                  d="M52 115L108 55L146 95L188 46L240 115"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>

              <div className="relative z-10">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#dfc25b] text-[#083326] flex items-center justify-center shrink-0 shadow-md">
                    <Mail className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
                      {cms?.newsletterTitle || "Subscribe to Our Newsletter"}
                    </h2>
                    <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
                      {cms?.newsletterSubtitle ||
                        "Get the latest travel updates, special offers and more."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-6">
                {subscribed ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center gap-3 p-4 rounded-2xl bg-white/15 border border-white/20 text-sm font-semibold text-[#9ee84b]"
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      Welcome aboard! Check your inbox for seasonal GB travel
                      guides & early-bird hotel deals.
                    </span>
                  </motion.div>
                ) : (
                  <form
                    onSubmit={handleSubscribe}
                    className="flex flex-col sm:flex-row gap-2.5"
                  >
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="flex-1 px-4 py-3 rounded-xl bg-white text-slate-800 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#9ee84b]"
                    />
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      className="px-6 py-3 rounded-xl bg-[#dfc25b] hover:bg-[#eab308] text-[#083326] font-extrabold text-sm shadow-md transition cursor-pointer shrink-0"
                    >
                      Subscribe
                    </motion.button>
                  </form>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Booking Modal */}
      <BookingModal item={bookingItem} onClose={() => setBookingItem(null)} />
    </div>
  );
}
