"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  ChevronDown,
  Send,
  Handshake,
  MessageSquare,
} from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { Reveal } from "@/components/MotionPrimitives";
import type { CmsSettings } from "@/lib/publicData";

const defaultFaqs = [
  {
    q: "What is the best time to visit Hunza and Skardu?",
    a: "Spring (April–May) brings apricot blossoms, summer (June–August) opens high passes like Deosai and Khunjerab, and autumn (October–November) brings crisp weather and autumn colors across the valleys.",
  },
  {
    q: "Are flights to Skardu and Gilgit included in packages?",
    a: "Our tour packages start upon arrival at Gilgit or Skardu airports, or via private Karakoram Highway overland transfer from Islamabad. Our concierge can assist with PIA/Airblue domestic ticketing on request.",
  },
  {
    q: "How can my hotel or guesthouse join ExploreGB as a partner?",
    a: "Switch the form tab to 'Become a Partner', share your property location and room count, and our regional quality team in Gilgit or Skardu will schedule an onboarding visit within 48 hours.",
  },
  {
    q: "Can I customize a family or corporate group itinerary?",
    a: "Yes! Every itinerary on ExploreGB can be tailored for private families, honeymooners, photography groups, or corporate retreats.",
  },
];

export function ContactClient({ cms }: { cms?: CmsSettings }) {
  const faqs = cms?.faqs && cms.faqs.length > 0 ? cms.faqs : defaultFaqs;
  const gilgitAddress =
    cms?.gilgitAddress || "River View Avenue, Jutial, Gilgit, Gilgit-Baltistan";
  const skarduAddress = cms?.skarduAddress || "Yadgar Chowk, Main Bazaar Road, Skardu";
  const contactPhone = cms?.contactPhone || "+92 5811 450920 • +92 300 8492011";
  const contactEmail = cms?.contactEmail || "concierge@exploregb.pk";
  const officeHours = cms?.officeHours || "Mon – Sun: 8:00 AM – 10:00 PM PKT";

  const searchParams = useSearchParams();
  const urlMode: "traveler" | "partner" =
    searchParams.get("type") === "partner" ? "partner" : "traveler";

  const [modeOverride, setModeOverride] = useState<{
    forType: string | null;
    value: "traveler" | "partner";
  } | null>(null);
  const typeParam = searchParams.get("type");
  const mode =
    modeOverride && modeOverride.forType === typeParam
      ? modeOverride.value
      : urlMode;
  const setMode = (value: "traveler" | "partner") =>
    setModeOverride({ forType: typeParam, value });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [propertyName, setPropertyName] = useState("");
  const [valley, setValley] = useState("Hunza");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          name,
          email,
          phone,
          valley,
          propertyName,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not send inquiry. Please try again.");
        return;
      }
      setEmailStatus(data.emailStatus || null);
      setSubmitted(true);
    } catch {
      setErrorMsg("Network error sending inquiry. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="topo-pattern pb-20">
      <PageHero
        badge="24/7 Gilgit & Skardu Ground Desk"
        title="Get in Touch With"
        highlight="ExploreGB"
        subtitle="Whether you are planning a custom mountain itinerary or partnering your hotel with us, our local hospitality team responds within hours."
        image="/images/dest-gilgit.jpg"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Interactive Form */}
          <Reveal className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-950/10 shadow-sm">
              {/* Toggle Tabs */}
              <div className="inline-flex p-1.5 rounded-2xl bg-[#f1f7f3] border border-emerald-900/10 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode("traveler");
                    setSubmitted(false);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    mode === "traveler"
                      ? "bg-[#0b4635] text-white shadow-sm"
                      : "text-slate-600 hover:text-[#0b4635]"
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  Traveler Inquiry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("partner");
                    setSubmitted(false);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    mode === "partner"
                      ? "bg-[#0b4635] text-white shadow-sm"
                      : "text-slate-600 hover:text-[#0b4635]"
                  }`}
                >
                  <Handshake className="w-4 h-4" />
                  Become a Partner
                </button>
              </div>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-12 text-center"
                >
                  <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-[#0b4635] flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-[#0f241d]">
                    {mode === "partner"
                      ? "Partnership Application Received!"
                      : "Message Sent Successfully!"}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
                    Thank you,{" "}
                    <span className="font-bold text-[#0b4635]">
                      {name || "Traveler"}
                    </span>
                    . Our {valley} regional coordinator will reach out at{" "}
                    <span className="font-semibold">{email}</span> shortly.
                  </p>
                  <p className="text-xs text-slate-500 mt-2 max-w-md mx-auto">
                    {emailStatus === "sent"
                      ? `Confirmation email delivered to ${email}.`
                      : "Confirmation email logged for your submission (set SMTP_HOST, SMTP_USER, SMTP_PASS or RESEND_API_KEY in .env.local for live inbox delivery)."}
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                    }}
                    className="mt-6 px-6 py-2.5 rounded-xl bg-[#0b4635] text-white text-sm font-bold hover:bg-[#083326] transition cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="text-2xl font-extrabold text-[#0f241d]">
                    {mode === "partner"
                      ? "Grow Your Hospitality Business With Us"
                      : "Ask Us Anything About Gilgit-Baltistan"}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {mode === "partner"
                      ? "List your hotel, guesthouse, or guided tour service on ExploreGB."
                      : "Need custom trip dates, flight advice, or group pricing? Drop us a note."}
                  </p>
                  {errorMsg && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Full Name
                      </label>
                      <input
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Tariq Mahmood"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Email Address
                      </label>
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Phone / WhatsApp
                      </label>
                      <input
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 345 0000000"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Primary Valley of Interest
                      </label>
                      <select
                        value={valley}
                        onChange={(e) => setValley(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#0b4635]"
                      >
                        <option>Hunza</option>
                        <option>Skardu</option>
                        <option>Khaplu</option>
                        <option>Gilgit</option>
                        <option>Passu</option>
                        <option>Astore</option>
                        <option>Fairy Meadows</option>
                      </select>
                    </div>
                  </div>

                  {mode === "partner" && (
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Hotel / Property / Tour Operator Name
                      </label>
                      <input
                        required
                        type="text"
                        value={propertyName}
                        onChange={(e) => setPropertyName(e.target.value)}
                        placeholder="e.g. Karakoram Cedar Chalets"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Message
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        mode === "partner"
                          ? "Tell us about your rooms, amenities, and seasonal availability..."
                          : "Share your preferred dates, group size, or questions..."
                      }
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#0b4635] hover:bg-[#083326] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 transition cursor-pointer"
                  >
                    <Send className="w-4 h-4 text-[#9ee84b]" />
                    <span>
                      {submitting
                        ? "Sending..."
                        : mode === "partner"
                          ? "Submit Partner Request"
                          : "Send Inquiry"}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </Reveal>

          {/* Regional Offices & FAQs */}
          <div className="lg:col-span-5 space-y-6">
            <Reveal
              delay={0.1}
              className="bg-[#0b4635] text-white rounded-3xl p-7 shadow-xl space-y-5"
            >
              <h3 className="text-xl font-extrabold">Regional Support Offices</h3>
              <div className="space-y-4 text-sm text-emerald-100">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#9ee84b] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Gilgit Head Office</p>
                    <p>{gilgitAddress}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#9ee84b] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Skardu Concierge Hub</p>
                    <p>{skarduAddress}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[#9ee84b] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">24/7 Traveler Helpline</p>
                    <p>{contactPhone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#9ee84b] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Email</p>
                    <p>{contactEmail}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#9ee84b] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Office Hours</p>
                    <p>{officeHours}</p>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* FAQ Accordion */}
            <Reveal
              delay={0.15}
              className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm"
            >
              <h3 className="text-lg font-extrabold text-[#0f241d] mb-4">
                Frequently Asked Questions
              </h3>
              <div className="space-y-2.5">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={faq.q}
                      className="rounded-2xl border border-slate-200/80 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 text-sm font-bold text-[#0f241d] hover:bg-[#f2f7f4] transition cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#0b4635] shrink-0 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <p className="px-4 pb-3.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                              {faq.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </div>
  );
}
