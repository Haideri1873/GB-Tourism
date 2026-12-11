"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Calendar,
  Users,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  BedDouble,
  Compass,
  CreditCard,
} from "lucide-react";
import { formatPKR } from "@/data/tourismData";

export interface BookingItem {
  type: "hotel" | "package";
  slug?: string;
  title: string;
  location: string;
  price: number;
  unitLabel: string;
  image: string;
  initialNights?: number;
}

export function BookingModal({
  item,
  onClose,
}: {
  item: BookingItem | null;
  onClose: () => void;
}) {
  if (!item) return null;

  return <BookingModalInner key={item.title} item={item} onClose={onClose} />;
}

function BookingModalInner({
  item,
  onClose,
}: {
  item: BookingItem;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [checkIn, setCheckIn] = useState("2026-06-15");
  const [nightsOrUnits, setNightsOrUnits] = useState(
    item.initialNights ?? (item.type === "hotel" ? 2 : 1)
  );
  const [guests, setGuests] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState("bank_transfer");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [confirmedTotal, setConfirmedTotal] = useState<number>(0);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);

  const estimatedTotal =
    item.type === "hotel"
      ? item.price * nightsOrUnits
      : item.price * guests;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          checkIn,
          nights: nightsOrUnits,
          guests,
          type: item.type,
          slug: item.slug,
          title: item.title,
          unitPrice: item.price,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not submit booking. Please try again.");
        return;
      }
      setConfirmedRef(data.referenceCode);
      setCheckoutUrl(data.checkoutUrl || `/checkout/${data.referenceCode}`);
      setConfirmedTotal(data.totalPrice ?? estimatedTotal);
      setEmailStatus(data.emailStatus || null);
    } catch {
      setErrorMsg("Network error submitting booking. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-emerald-950/10 overflow-hidden"
        >
          {/* Header visual */}
          <div className="relative h-36 overflow-hidden">
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#083326] via-[#083326]/50 to-transparent" />
            <button
              onClick={onClose}
              aria-label="Close booking dialog"
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 text-[#083326] flex items-center justify-center shadow-md hover:bg-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3.5 left-5 right-5 text-white">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#9ee84b] text-[#083326] text-[11px] font-bold uppercase tracking-wider mb-1">
                {item.type === "hotel" ? (
                  <BedDouble className="w-3 h-3" />
                ) : (
                  <Compass className="w-3 h-3" />
                )}
                {item.type === "hotel" ? "Hotel Reservation" : "Tour Booking"}
              </span>
              <h3 className="text-xl font-bold leading-tight">{item.title}</h3>
              <p className="text-xs text-emerald-100 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#9ee84b]" />
                {item.location} • {formatPKR(item.price)} {item.unitLabel}
              </p>
            </div>
          </div>

          {confirmedRef ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-7 text-center"
            >
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-[#0b4635] flex items-center justify-center mb-4">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h4 className="text-2xl font-extrabold text-[#0f241d]">
                Booking Submitted!
              </h4>
              <p className="text-sm text-slate-600 mt-2">
                Your reservation for{" "}
                <span className="font-semibold text-[#0b4635]">{item.title}</span>{" "}
                has been saved in our system and sent to the admin team for confirmation.
              </p>
              <div className="mt-5 p-4 rounded-2xl bg-[#f4f8f5] border border-emerald-900/10 text-left space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Booking Reference</span>
                  <span className="font-mono font-bold text-[#0b4635]">
                    {confirmedRef}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Guest</span>
                  <span className="font-semibold text-slate-800">
                    {fullName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Arrival Date</span>
                  <span className="font-semibold text-slate-800">{checkIn}</span>
                </div>
                <div className="flex justify-between border-t border-emerald-900/10 pt-2">
                  <span className="text-slate-600 font-semibold">Total</span>
                  <span className="font-extrabold text-[#0b4635]">
                    {formatPKR(confirmedTotal)}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {emailStatus === "sent"
                  ? `Confirmation email sent to ${email}.`
                  : "Confirmation email logged for your reservation (live inbox delivery activates when SMTP / Resend credentials are configured in .env.local)."}
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link
                  href={checkoutUrl || `/checkout/${confirmedRef}`}
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl bg-[#0b4635] text-white font-bold text-sm hover:bg-[#083326] transition inline-flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4 text-[#9ee84b]" />
                  Proceed to Payment Gateway
                </Link>
                <button
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition cursor-pointer"
                >
                  Pay Later
                </button>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ayesha Siddiqui"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4635]/30 focus:border-[#0b4635]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4635]/30 focus:border-[#0b4635]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="traveler@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0b4635]/30 focus:border-[#0b4635]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0b4635]" />
                    Check-in
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                  />
                </div>

                {item.type === "hotel" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nights
                    </label>
                    <select
                      value={nightsOrUnits}
                      onChange={(e) => setNightsOrUnits(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#0b4635]"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Night" : "Nights"}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={item.type === "package" ? "sm:col-span-2" : ""}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#0b4635]" />
                    Guests
                  </label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#0b4635]"
                  >
                    {[1, 2, 3, 4, 5, 6, 8].map((g) => (
                      <option key={g} value={g}>
                        {g} {g === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Preferred Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#0b4635]"
                >
                  <option value="bank_transfer">Bank Transfer (IBFT / Raast)</option>
                  <option value="jazzcash">JazzCash Mobile Wallet</option>
                  <option value="easypaisa">Easypaisa Mobile Wallet</option>
                  <option value="stripe">Online Card (Stripe Checkout)</option>
                  <option value="pay_on_arrival">Pay on Arrival (Cash / POS)</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#f1f7f3] border border-emerald-900/10">
                <div>
                  <p className="text-xs text-slate-500">Total Payable Estimate</p>
                  <p className="text-xl font-extrabold text-[#0b4635]">
                    {formatPKR(estimatedTotal)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-[#38b058]" />
                  Free Cancellation 48h
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#0b4635] text-white font-bold text-sm shadow-lg shadow-emerald-950/20 hover:bg-[#083326] disabled:opacity-60 transition-all cursor-pointer"
              >
                {submitting ? "Submitting Reservation..." : "Confirm Reservation Now"}
              </button>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
