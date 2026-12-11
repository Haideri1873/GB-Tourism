"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  Menu,
  X,
  MapPin,
  BedDouble,
  Compass,
  ArrowRight,
} from "lucide-react";
import { destinations, hotels, tourPackages, formatPKR } from "@/data/tourismData";
import { TOTAL_GB_PLACES, GBPlaceSummary } from "@/data/gbMeta";

export function BrandLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5 shrink-0">
      <div className="relative w-10 h-10 flex items-center justify-center">
        <svg
          viewBox="0 0 48 48"
          className="w-10 h-10 transition-transform duration-300 group-hover:scale-105"
          fill="none"
        >
          {/* Snow-capped mountains */}
          <path
            d="M4 36L16 14L25 28L33 17L44 36H4Z"
            fill={dark ? "#9ee84b" : "#0b4635"}
          />
          <path
            d="M16 14L20.5 21L17.5 22L15 19.5L12.5 22L10 20.5L16 14Z"
            fill={dark ? "#083326" : "#ffffff"}
          />
          <path
            d="M33 17L37 23L34.5 23.5L33 21.5L30.5 23.5L28.5 22.5L33 17Z"
            fill={dark ? "#083326" : "#ffffff"}
          />
          {/* Pin accent */}
          <circle cx="24" cy="11" r="4.5" fill="#f59e0b" />
          <circle cx="24" cy="11" r="1.8" fill="#ffffff" />
        </svg>
      </div>
      <div className="leading-tight">
        <div
          className={`text-lg font-extrabold tracking-tight ${
            dark ? "text-white" : "text-[#0b4635]"
          }`}
        >
          Explore<span className={dark ? "text-[#9ee84b]" : "text-[#1e6b52]"}>GB</span>
        </div>
        <div
          className={`text-[10px] font-semibold tracking-wide ${
            dark ? "text-emerald-200/80" : "text-slate-500"
          }`}
        >
          Explore • Stay • Discover
        </div>
      </div>
    </Link>
  );
}

const hotelNavLocations = [
  { name: "Khaplu", slug: "khaplu", subtitle: "Heritage Inns & Shyok Stays" },
  { name: "Skardu", slug: "skardu", subtitle: "Lakeside Resorts & Lodges" },
  { name: "Gilgit", slug: "gilgit", subtitle: "Riverfront & Naltar Stays" },
  { name: "Hunza", slug: "hunza", subtitle: "Karimabad & Cliffside Chalets" },
  { name: "Nagar", slug: "nagar", subtitle: "Rakaposhi & Hopar Stays" },
] as const;

const navLinks = [
  { label: "Home", href: "/", hasDropdown: false },
  { label: "Destinations", href: "/destinations", hasDropdown: true, key: "destinations" },
  { label: "Hotels", href: "/hotels", hasDropdown: true, key: "hotels" },
  { label: "Tour Packages", href: "/packages", hasDropdown: true, key: "packages" },
  { label: "About Us", href: "/about", hasDropdown: false },
  { label: "Contact", href: "/contact", hasDropdown: false },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileHotelsOpen, setMobileHotelsOpen] = useState(false);
  const [mobileState, setMobileState] = useState<{ path: string; open: boolean }>({
    path: "",
    open: false,
  });
  const [searchState, setSearchState] = useState<{ path: string; open: boolean }>({
    path: "",
    open: false,
  });
  const [query, setQuery] = useState("");
  const [apiPlaces, setApiPlaces] = useState<GBPlaceSummary[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [navDestinations, setNavDestinations] = useState<
    Array<{
      slug: string;
      name: string;
      tagline: string;
      image: string;
      placesCount?: number;
    }>
  >(() =>
    destinations.map((d) => ({
      slug: d.slug,
      name: d.name,
      tagline: d.tagline,
      image: d.image,
    }))
  );

  const mobileOpen = mobileState.open && mobileState.path === pathname;
  const setMobileOpen = (updater: boolean | ((prev: boolean) => boolean)) => {
    setMobileState((prev) => {
      const current = prev.open && prev.path === pathname;
      const next = typeof updater === "function" ? updater(current) : updater;
      return { path: pathname, open: next };
    });
  };

  const searchOpen = searchState.open && searchState.path === pathname;
  const setSearchOpen = (open: boolean) =>
    setSearchState({ path: pathname, open });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/destinations", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.destinations) && data.destinations.length > 0) {
          setNavDestinations(
            data.destinations.map(
              (d: {
                slug: string;
                name: string;
                tagline?: string;
                shortIntro?: string;
                image?: string;
                placesCount?: number;
              }) => ({
                slug: d.slug,
                name: d.name,
                tagline: d.shortIntro || d.tagline || "Gilgit-Baltistan",
                image: d.image || "/images/dest-hunza.jpg",
                placesCount: d.placesCount,
              })
            )
          );
        }
      } catch {
        // ignore abort or offline fallback
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const res = await fetch(
          `/api/places?q=${encodeURIComponent(query.trim())}&limit=6`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setApiPlaces(data.items || []);
        }
      } catch {
        // ignore abort
      } finally {
        setSearchingPlaces(false);
      }
    }, query ? 120 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchOpen, query]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        places: apiPlaces,
        hotels: hotels.slice(0, 3),
        pkgs: tourPackages.slice(0, 3),
      };
    }
    return {
      places: apiPlaces,
      hotels: hotels
        .filter(
          (h) =>
            h.name.toLowerCase().includes(q) ||
            h.location.toLowerCase().includes(q)
        )
        .slice(0, 4),
      pkgs: tourPackages
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.destination.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [query, apiPlaces]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-shadow duration-200 bg-white/95 ${
          scrolled
            ? "shadow-md shadow-emerald-950/5 border-b border-emerald-950/10"
            : "border-b border-emerald-950/5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <BrandLogo />

          {/* Desktop 6-menu Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <div
                  key={item.href}
                  className="relative"
                  onMouseEnter={() =>
                    item.hasDropdown && setOpenDropdown(item.key)
                  }
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      if (item.hasDropdown && item.key === "hotels") {
                        e.preventDefault();
                        setOpenDropdown((prev) =>
                          prev === "hotels" ? null : "hotels"
                        );
                      } else {
                        setOpenDropdown(null);
                      }
                    }}
                    className={`relative px-3.5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1 transition-colors ${
                      active
                        ? "text-white"
                        : "text-slate-700 hover:text-[#0b4635]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#0b4635] shadow-sm shadow-emerald-950/20 -z-10"
                      />
                    )}
                    <span>{item.label}</span>
                    {item.hasDropdown && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          openDropdown === item.key ? "rotate-180" : ""
                        }`}
                      />
                    )}
                  </Link>

                  {/* Animated Hover Dropdown */}
                  <AnimatePresence>
                    {item.hasDropdown && openDropdown === item.key && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.18 }}
                        className="absolute left-0 top-full pt-2 w-72 z-50"
                      >
                        <div className="rounded-2xl bg-white shadow-xl shadow-emerald-950/15 border border-emerald-950/10 p-2.5 overflow-hidden">
                          {item.key === "destinations" && (
                            <>
                              <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Geographical Destinations
                              </div>
                              <div className="max-h-72 overflow-y-auto pr-0.5 space-y-0.5">
                                {navDestinations.slice(0, 11).map((d) => (
                                  <Link
                                    key={d.slug}
                                    href={`/destinations/${d.slug}`}
                                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#f2f7f4] transition group"
                                  >
                                    <img
                                      src={d.image}
                                      alt={d.name}
                                      className="w-9 h-9 rounded-lg object-cover shrink-0"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="text-sm font-bold text-[#0f241d] group-hover:text-[#0b4635] truncate">
                                        {d.name}
                                      </div>
                                      <div className="text-xs text-slate-500 truncate">
                                        {d.tagline}
                                      </div>
                                    </div>
                                    {typeof d.placesCount === "number" && d.placesCount > 0 && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-[#0b4635] shrink-0">
                                        {d.placesCount}
                                      </span>
                                    )}
                                  </Link>
                                ))}
                              </div>
                              <div className="mt-1.5 pt-1.5 border-t border-slate-100 space-y-1">
                                <Link
                                  href="/destinations"
                                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0b4635] text-xs font-bold text-white hover:bg-[#09382a] transition"
                                >
                                  <span>Explore All Destinations</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                                <Link
                                  href="/places"
                                  className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#0b4635]/5 text-[11px] font-bold text-[#0b4635] hover:bg-[#e9f5ee] transition"
                                >
                                  <span>All {TOTAL_GB_PLACES.toLocaleString("en-US")} Places Directory</span>
                                  <ArrowRight className="w-3 h-3" />
                                </Link>
                              </div>
                            </>
                          )}

                          {item.key === "hotels" && (
                            <>
                              <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Hotels by Location
                              </div>
                              {hotelNavLocations.map((loc) => {
                                const locCount = hotels.filter(
                                  (h) =>
                                    h.location.toLowerCase() ===
                                    loc.name.toLowerCase()
                                ).length;
                                const previewImg = hotels.find(
                                  (h) =>
                                    h.location.toLowerCase() ===
                                    loc.name.toLowerCase()
                                )?.image;
                                return (
                                  <Link
                                    key={loc.slug}
                                    href={`/hotels?location=${loc.slug}`}
                                    onClick={() => setOpenDropdown(null)}
                                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#f2f7f4] transition group"
                                  >
                                    {previewImg ? (
                                      <img
                                        src={previewImg}
                                        alt={loc.name}
                                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 rounded-lg bg-[#e9f5ee] text-[#0b4635] flex items-center justify-center shrink-0">
                                        <MapPin className="w-4 h-4" />
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="text-sm font-bold text-[#0f241d] group-hover:text-[#0b4635] flex items-center justify-between">
                                        <span>{loc.name}</span>
                                        <span className="text-[11px] font-semibold text-[#0b4635]">
                                          {locCount} {locCount === 1 ? "stay" : "stays"}
                                        </span>
                                      </div>
                                      <div className="text-xs text-slate-500 truncate">
                                        {loc.subtitle}
                                      </div>
                                    </div>
                                  </Link>
                                );
                              })}
                              <Link
                                href="/hotels"
                                onClick={() => setOpenDropdown(null)}
                                className="mt-1 flex items-center justify-between px-3 py-2 rounded-xl bg-[#0b4635]/5 text-xs font-bold text-[#0b4635] hover:bg-[#0b4635] hover:text-white transition"
                              >
                                <span>View All {hotels.length} Hotels</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </>
                          )}

                          {item.key === "packages" && (
                            <>
                              <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Recommended Tours
                              </div>
                              {tourPackages.slice(0, 5).map((p) => (
                                <Link
                                  key={p.slug}
                                  href={`/packages/${p.slug}`}
                                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#f2f7f4] transition group"
                                >
                                  <img
                                    src={p.image}
                                    alt={p.title}
                                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-sm font-bold text-[#0f241d] group-hover:text-[#0b4635] truncate">
                                      {p.title}
                                    </div>
                                    <div className="text-xs text-slate-500 flex items-center justify-between">
                                      <span>{p.duration}</span>
                                      <span className="font-semibold text-[#0b4635]">
                                        {formatPKR(p.price)}
                                      </span>
                                    </div>
                                  </div>
                                </Link>
                              ))}
                              <Link
                                href="/packages"
                                className="mt-1 flex items-center justify-between px-3 py-2 rounded-xl bg-[#0b4635]/5 text-xs font-bold text-[#0b4635] hover:bg-[#0b4635] hover:text-white transition"
                              >
                                <span>Explore All {tourPackages.length} Packages</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          {/* Right actions: Search + Login + Sign Up */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="w-9 h-9 rounded-xl border border-slate-200/80 bg-white/80 flex items-center justify-center text-slate-700 hover:text-[#0b4635] hover:border-[#0b4635]/40 transition cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <Link
              href="/login"
              className="hidden sm:inline-flex px-4 py-2 rounded-xl border border-[#0b4635]/20 bg-white text-sm font-semibold text-[#0b4635] hover:bg-[#f2f7f4] transition"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="hidden sm:inline-flex px-4 py-2 rounded-xl bg-[#0b4635] text-sm font-semibold text-white shadow-sm shadow-emerald-950/20 hover:bg-[#083326] transition"
            >
              Sign Up
            </Link>

            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle mobile menu"
              className="lg:hidden w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-[#0b4635] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:hidden overflow-hidden border-t border-emerald-950/10 bg-white"
            >
              <div className="px-4 py-4 space-y-1.5">
                {navLinks.map((item) =>
                  item.hasDropdown && item.key === "hotels" ? (
                    <div key={item.href} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setMobileHotelsOpen((prev) => !prev)}
                        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                          isActive(item.href)
                            ? "bg-[#0b4635] text-white"
                            : "text-slate-700 hover:bg-[#f2f7f4]"
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            mobileHotelsOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      <AnimatePresence>
                        {mobileHotelsOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden pl-3 space-y-1"
                          >
                            {hotelNavLocations.map((loc) => (
                              <Link
                                key={loc.slug}
                                href={`/hotels?location=${loc.slug}`}
                                className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-[#f6f9f7] hover:bg-[#e9f5ee] hover:text-[#0b4635] transition"
                              >
                                <span className="flex items-center gap-2">
                                  <MapPin className="w-3.5 h-3.5 text-[#38b058]" />
                                  {loc.name}
                                </span>
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            ))}
                            <Link
                              href="/hotels"
                              className="block px-3.5 py-2 rounded-xl text-xs font-bold text-[#0b4635] hover:bg-[#e9f5ee] transition"
                            >
                              View All {hotels.length} Hotels →
                            </Link>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`block px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                        isActive(item.href)
                          ? "bg-[#0b4635] text-white"
                          : "text-slate-700 hover:bg-[#f2f7f4]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                )}
                <div className="pt-3 flex gap-2.5 border-t border-slate-100">
                  <Link
                    href="/login"
                    className="flex-1 text-center py-2.5 rounded-xl border border-[#0b4635]/25 text-sm font-semibold text-[#0b4635]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className="flex-1 text-center py-2.5 rounded-xl bg-[#0b4635] text-sm font-semibold text-white"
                  >
                    Sign Up
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Global Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 p-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-emerald-950/10 overflow-hidden"
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
                <Search className="w-5 h-5 text-[#0b4635]" />
                <input
                  id="global-search-input"
                  name="globalSearch"
                  aria-label="Search any Gilgit-Baltistan city, village, lake, mountain, hotel, or package"
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 1,281+ places (villages, lakes, forts, glaciers), hotels, or tours..."
                  className="flex-1 text-sm sm:text-base text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  onClick={() => setSearchOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
                {searchResults.places.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2 px-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-[#38b058]" />
                        Places Across 10 Districts
                      </div>
                      <Link
                        href={query.trim() ? `/destinations?q=${encodeURIComponent(query.trim())}` : "/destinations"}
                        className="text-xs font-bold text-[#0b4635] hover:underline"
                      >
                        Browse All {TOTAL_GB_PLACES.toLocaleString("en-US")} Places →
                      </Link>
                    </div>
                    {searchingPlaces ? (
                      <div className="py-4 px-2 text-xs text-slate-400">
                        Searching places...
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {searchResults.places.map((p) => (
                          <Link
                            key={p.id}
                            href={`/places/${p.slug}`}
                            className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#f2f7f4] transition"
                          >
                            {p.leadPhoto ? (
                              <img
                                src={p.leadPhoto.url}
                                alt={p.name}
                                className="w-11 h-11 rounded-lg object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-[#e9f5ee] text-[#0b4635] flex items-center justify-center shrink-0">
                                <MapPin className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#0f241d] truncate">
                                {p.name}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {p.category} • {p.district}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {searchResults.hotels.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-2">
                      <BedDouble className="w-3.5 h-3.5 text-[#38b058]" />
                      Hotels & Resorts
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.hotels.map((h) => (
                        <Link
                          key={h.slug}
                          href={`/hotels/${h.slug}`}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#f2f7f4] transition"
                        >
                          <img
                            src={h.image}
                            alt={h.name}
                            className="w-11 h-11 rounded-lg object-cover"
                          />
                          <div>
                            <div className="text-sm font-bold text-[#0f241d]">
                              {h.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {h.location} • {formatPKR(h.pricePerNight)}/night
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.pkgs.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-2">
                      <Compass className="w-3.5 h-3.5 text-[#38b058]" />
                      Tour Packages
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.pkgs.map((p) => (
                        <Link
                          key={p.slug}
                          href={`/packages/${p.slug}`}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#f2f7f4] transition"
                        >
                          <img
                            src={p.image}
                            alt={p.title}
                            className="w-11 h-11 rounded-lg object-cover"
                          />
                          <div>
                            <div className="text-sm font-bold text-[#0f241d]">
                              {p.title}
                            </div>
                            <div className="text-xs text-slate-500">
                              {p.duration} • {formatPKR(p.price)}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.places.length === 0 &&
                  searchResults.hotels.length === 0 &&
                  searchResults.pkgs.length === 0 && (
                    <div className="py-10 text-center text-sm text-slate-500">
                      No matching Gilgit-Baltistan places, hotels, or tours found for &ldquo;{query}&rdquo;.
                    </div>
                  )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
