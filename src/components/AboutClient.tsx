"use client";

import React from "react";
import Link from "next/link";
import {
  Mountain,
  ShieldCheck,
  HeartHandshake,
  Leaf,
  Award,
  ArrowRight,
  Compass,
} from "lucide-react";
import { PageHero } from "@/components/PageHero";
import {
  Reveal,
  StaggerContainer,
  StaggerItem,
  AnimatedCounter,
} from "@/components/MotionPrimitives";
import type { CmsSettings } from "@/lib/publicData";

const team = [
  {
    name: "Ghulam Haider Haideri",
    role: "CEO",
    valley: "Gilgit-Baltistan",
    bio: "Chief Executive Officer of ExploreGB, leading hospitality partnerships and destination discovery across all 10 districts of Gilgit-Baltistan.",
    initials: "GH",
  },
];

export function AboutClient({ cms }: { cms?: CmsSettings }) {
  const siteName = cms?.siteName || "ExploreGB";
  const aboutTitle =
    cms?.aboutTitle || "Built by Local Hosts for Dependable Travel in the North";
  const aboutParagraph1 =
    cms?.aboutParagraph1 ||
    "Gilgit-Baltistan spans five 8,000-meter peaks, 700-year-old fortresses, and high-altitude valleys connected by dramatic mountain roads. Planning a trip here used to mean scattered phone calls, unclear seasonal availability, and last-minute room surprises.";
  const aboutParagraph2 =
    cms?.aboutParagraph2 ||
    "ExploreGB brings together family-run hotels, 4x4 operators, and regional guides from Hunza, Skardu, and Gilgit with clear PKR rates and direct ground support when weather or road plans shift.";

  return (
    <div className="topo-pattern pb-20">
      <PageHero
        badge="Gilgit • Skardu • Hunza"
        title="About"
        highlight={siteName}
        subtitle="Connecting travelers with verified mountain lodges, local Balti and Burusho guides, and dependable overland routes across Gilgit-Baltistan."
        image="/images/testimonial-fort.jpg"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        {/* Animated Metrics Strip */}
        <Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-emerald-950/10 border border-emerald-950/10">
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0b4635]">
                <AnimatedCounter target={10} />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
                GB Districts Covered
              </p>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0b4635]">
                <AnimatedCounter target={48} suffix="+" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
                Verified Stays & Lodges
              </p>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0b4635]">
                <AnimatedCounter target={12400} suffix="+" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
                Happy Travelers Hosted
              </p>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0b4635]">
                <AnimatedCounter target={99} suffix="%" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
                On-Time Trip Satisfaction
              </p>
            </div>
          </div>
        </Reveal>

        {/* Story Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-14 items-center">
          <Reveal direction="left" className="lg:col-span-6">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#38b058]">
              Our Story
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0f241d] mt-1 leading-tight">
              {aboutTitle}
            </h2>
            <p className="text-slate-600 mt-4 leading-relaxed">{aboutParagraph1}</p>
            <p className="text-slate-600 mt-3 leading-relaxed">{aboutParagraph2}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/destinations"
                className="px-5 py-3 rounded-xl bg-[#0b4635] text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-[#083326] transition"
              >
                Explore Destinations
                <ArrowRight className="w-4 h-4 text-[#9ee84b]" />
              </Link>
              <Link
                href="/contact?type=partner"
                className="px-5 py-3 rounded-xl border border-[#0b4635]/25 bg-white text-[#0b4635] text-sm font-bold hover:bg-[#f2f7f4] transition"
              >
                Become a Partner
              </Link>
            </div>
          </Reveal>

          <Reveal direction="right" className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-4">
              <img
                src="/images/dest-khaplu.jpg"
                alt="Khaplu Palace Heritage"
                className="rounded-3xl h-56 w-full object-cover shadow-md"
              />
              <img
                src="/images/hotel-lake-view.jpg"
                alt="Skardu Lakeside Resort"
                className="rounded-3xl h-56 w-full object-cover shadow-md mt-6"
              />
            </div>
          </Reveal>
        </div>

        {/* Values */}
        <div className="mt-16">
          <Reveal className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-extrabold text-[#0f241d]">
              Our Core Pillars
            </h2>
            <p className="text-slate-600 mt-2 text-sm sm:text-base">
              Every hotel listing and itinerary on {siteName} is vetted personally by
              our regional field teams.
            </p>
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: "Verified Stays Only",
                desc: "In-person inspection of heating, hygiene, mountain views, and host hospitality.",
              },
              {
                icon: Leaf,
                title: "Eco-First Travel",
                desc: "We prioritize solar eco-lodges, reusable water stations, and Leave No Trace trails.",
              },
              {
                icon: HeartHandshake,
                title: "Community Powered",
                desc: "Over 85% of every booking flows directly to local valley hoteliers, drivers, and guides.",
              },
              {
                icon: Award,
                title: "24/7 Local Concierge",
                desc: "Real humans in Gilgit and Skardu monitor road weather and flight schedules for you.",
              },
            ].map((val) => {
              const Icon = val.icon;
              return (
                <StaggerItem key={val.title}>
                  <div className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm h-full">
                    <div className="w-12 h-12 rounded-2xl bg-[#e9f5ee] text-[#0b4635] flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-extrabold text-lg text-[#0f241d]">
                      {val.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {val.desc}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>

        {/* Regional Team */}
        <div className="mt-16">
          <Reveal className="mb-8 flex items-center justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-3xl font-extrabold text-[#0f241d]">
                Meet Our Regional Leads
              </h2>
              <p className="text-slate-600 text-sm mt-1">
                Local experts rooted in the valleys you&apos;ll explore.
              </p>
            </div>
            <Compass className="w-8 h-8 text-[#38b058]" />
          </Reveal>

          <StaggerContainer className="grid grid-cols-1 max-w-xl gap-6">
            {team.map((member) => (
              <StaggerItem key={member.name}>
                <div className="bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-[#0b4635] text-[#9ee84b] font-extrabold text-lg flex items-center justify-center shrink-0">
                        {member.initials}
                      </div>
                      <div>
                        <h3 className="font-extrabold text-lg text-[#0f241d]">
                          {member.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#38b058]">
                          {member.role}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mt-4 leading-relaxed">
                      {member.bio}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                    <Mountain className="w-3.5 h-3.5 text-[#0b4635]" />
                    Based in {member.valley}
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    </div>
  );
}
