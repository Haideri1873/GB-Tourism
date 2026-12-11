"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Star,
  CheckCircle2,
  ArrowLeft,
  BedDouble,
  ShieldCheck,
  Users,
  Eye,
  Calendar,
} from "lucide-react";
import { Hotel, HotelRoomType, formatPKR } from "@/data/tourismData";
import { Reveal } from "./MotionPrimitives";
import { BookingModal, BookingItem } from "./BookingModal";

const FALLBACK_ROOM_IMAGES = [
  "/images/hotel-mountain-pearl.jpg",
  "/images/hotel-hunza-horizon.jpg",
  "/images/hotel-lake-view.jpg",
  "/images/hotel-gilgit-grand.jpg",
];

function resolveRoomImage(
  hotel: Hotel,
  room: HotelRoomType | undefined,
  idx: number
): string {
  if (room?.image) return room.image;
  if (idx === 0 && hotel.image) return hotel.image;
  return FALLBACK_ROOM_IMAGES[idx % FALLBACK_ROOM_IMAGES.length] || hotel.image;
}

export function HotelDetailClient({ hotel }: { hotel: Hotel }) {
  const rooms: HotelRoomType[] =
    hotel.roomTypes && hotel.roomTypes.length > 0
      ? hotel.roomTypes
      : [
          {
            name: "Standard Valley Room",
            price: hotel.pricePerNight,
            capacity: 2,
            image: hotel.image,
            bedType: "1 Queen Bed",
            view: hotel.location,
            features: ["Breakfast Included", "Hot Water 24/7"],
          },
        ];

  const [selectedRoomIdx, setSelectedRoomIdx] = useState(0);
  const [nightsCount, setNightsCount] = useState(2);
  const [bookingItem, setBookingItem] = useState<BookingItem | null>(null);

  const safeIdx = Math.min(selectedRoomIdx, rooms.length - 1);
  const selectedRoom = rooms[safeIdx];
  const selectedRoomImage = resolveRoomImage(hotel, selectedRoom, safeIdx);
  const estimatedStayTotal = selectedRoom.price * nightsCount;

  const openConfirmBooking = (roomIndex: number) => {
    const targetRoom = rooms[roomIndex] ?? selectedRoom;
    const roomImg = resolveRoomImage(hotel, targetRoom, roomIndex);
    setSelectedRoomIdx(roomIndex);
    setBookingItem({
      type: "hotel",
      slug: hotel.slug,
      title: `${hotel.name} — ${targetRoom.name}`,
      location: hotel.location,
      price: targetRoom.price,
      unitLabel: "/ night",
      image: roomImg,
      initialNights: nightsCount,
    });
  };

  return (
    <div className="topo-pattern pb-20">
      <section className="relative min-h-[380px] sm:min-h-[430px] flex items-end overflow-hidden bg-[#083326]">
        <img
          src={hotel.image}
          alt={hotel.name}
          className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06241b] via-[#06241b]/45 to-black/20" />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Link
            href="/hotels"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-[#9ee84b] mb-4 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Hotels
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-2">
            <span className="px-3 py-1 rounded-md bg-[#117a53] text-white text-xs font-bold uppercase tracking-wider">
              {hotel.badge}
            </span>
            <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {hotel.rating} ({hotel.reviewsCount} verified reviews)
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {hotel.name}
          </h1>
          <p className="text-sm sm:text-base text-emerald-100 flex items-center gap-1.5 mt-2">
            <MapPin className="w-4 h-4 text-[#9ee84b]" />
            {hotel.address}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <Reveal className="lg:col-span-7 space-y-6">
            {/* Available Rooms Gallery & Selection */}
            <div
              id="rooms"
              className="bg-white rounded-3xl p-6 sm:p-7 border border-emerald-950/10 shadow-sm scroll-mt-24"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#38b058]">
                    Step 1 • Room Selection
                  </span>
                  <h2 className="text-2xl font-extrabold text-[#0f241d]">
                    Available Rooms &amp; Suites ({rooms.length})
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Select a room below to confirm your stay
                </span>
              </div>

              <div className="space-y-4">
                {rooms.map((room, idx) => {
                  const isSelected = safeIdx === idx;
                  const roomImg = resolveRoomImage(hotel, room, idx);
                  return (
                    <div
                      key={room.name}
                      onClick={() => setSelectedRoomIdx(idx)}
                      className={`group rounded-2xl border overflow-hidden transition cursor-pointer grid grid-cols-1 sm:grid-cols-12 ${
                        isSelected
                          ? "border-[#0b4635] bg-[#f2f8f4] ring-2 ring-[#0b4635]/20 shadow-sm"
                          : "border-slate-200 hover:border-emerald-900/30 bg-white"
                      }`}
                    >
                      {/* Room Photograph */}
                      <div className="sm:col-span-5 relative h-44 sm:h-full min-h-[160px] overflow-hidden bg-slate-100">
                        <img
                          src={roomImg}
                          alt={`${hotel.name} — ${room.name}`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {isSelected && (
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#9ee84b] text-[#083326] text-[10px] font-extrabold uppercase tracking-wider shadow">
                            Selected Room
                          </span>
                        )}
                      </div>

                      {/* Room Details & Actions */}
                      <div className="sm:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-extrabold text-lg text-[#0f241d] leading-snug">
                              {room.name}
                            </h3>
                            <div className="text-right shrink-0">
                              <div className="text-base font-extrabold text-[#0b4635]">
                                {formatPKR(room.price)}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                per night
                              </div>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <BedDouble className="w-3.5 h-3.5 text-[#38b058]" />
                              {room.bedType || "King / Twin Bed"}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Users className="w-3.5 h-3.5 text-[#38b058]" />
                              Up to {room.capacity} Guests
                            </span>
                            {room.view && (
                              <span className="inline-flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5 text-[#38b058]" />
                                {room.view}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {(
                              room.features && room.features.length > 0
                                ? room.features
                                : ["Heating Included", "Breakfast Included"]
                            ).map((feat) => (
                              <span
                                key={feat}
                                className="px-2 py-0.5 rounded-md bg-white border border-emerald-950/10 text-[11px] font-medium text-[#0b4635]"
                              >
                                {feat}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRoomIdx(idx);
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                              isSelected
                                ? "bg-[#0b4635]/10 text-[#0b4635]"
                                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {isSelected ? "Room Selected" : "Select Room"}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openConfirmBooking(idx);
                            }}
                            className="px-4 py-2 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white text-xs font-bold transition cursor-pointer"
                          >
                            Confirm &amp; Book
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-emerald-950/10 shadow-sm">
              <h2 className="text-2xl font-extrabold text-[#0f241d] mb-3">
                About This Stay
              </h2>
              <p className="text-slate-600 leading-relaxed">{hotel.description}</p>

              <h3 className="text-lg font-bold text-[#0f241d] mt-7 mb-3">
                Property Amenities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {hotel.amenities.map((am) => (
                  <div
                    key={am}
                    className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#f2f7f4] text-sm font-semibold text-[#0b4635]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#38b058] shrink-0" />
                    <span>{am}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-5">
            <div className="sticky top-24 bg-[#0b4635] text-white rounded-3xl overflow-hidden shadow-xl">
              <div className="relative h-44 overflow-hidden bg-[#06241b]">
                <img
                  src={selectedRoomImage}
                  alt={selectedRoom.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b4635] via-[#0b4635]/30 to-transparent" />
                <span className="absolute top-3 left-4 px-2.5 py-1 rounded-full bg-[#9ee84b] text-[#083326] text-[10px] font-extrabold uppercase tracking-wider">
                  Step 2 • Selected Room
                </span>
              </div>

              <div className="p-6 sm:p-7 space-y-5">
                <div>
                  <h3 className="text-2xl font-extrabold">{selectedRoom.name}</h3>
                  <p className="text-xs text-emerald-100/80 mt-1">
                    {selectedRoom.bedType || "King / Twin Bed"} • Up to{" "}
                    {selectedRoom.capacity} Guests
                  </p>
                  <div className="mt-2.5 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-[#9ee84b]">
                      {formatPKR(selectedRoom.price)}
                    </span>
                    <span className="text-sm text-emerald-100/80">/ night</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-emerald-100">
                      <Calendar className="w-4 h-4 text-[#9ee84b]" />
                      Stay Duration
                    </span>
                    <select
                      aria-label="Number of nights"
                      value={nightsCount}
                      onChange={(e) => setNightsCount(Number(e.target.value))}
                      className="px-3 py-1.5 rounded-lg bg-[#083326] border border-white/20 text-white text-xs font-bold focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Night" : "Nights"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/15">
                    <span className="text-emerald-100 font-semibold">
                      Estimated Total
                    </span>
                    <span className="text-lg font-extrabold text-[#9ee84b]">
                      {formatPKR(estimatedStayTotal)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-emerald-50">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#9ee84b]" />
                    <span>Booking &amp; Payment Confirmation Sent by Email</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#9ee84b]" />
                    <span>Free Rescheduling up to 48 hours prior</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openConfirmBooking(safeIdx)}
                  className="w-full py-4 rounded-xl bg-[#9ee84b] hover:brightness-105 text-[#083326] font-extrabold text-sm shadow-lg transition cursor-pointer"
                >
                  Confirm Room &amp; Book — {formatPKR(estimatedStayTotal)}
                </button>

                <Link
                  href={`/destinations/${hotel.destinationSlug}`}
                  className="block text-center text-xs font-semibold text-emerald-100 hover:text-[#9ee84b] underline"
                >
                  Explore {hotel.location} Valley Guide →
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      <BookingModal item={bookingItem} onClose={() => setBookingItem(null)} />
    </div>
  );
}
