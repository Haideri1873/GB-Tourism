"use client";

import React from "react";

export function PageHero({
  badge,
  title,
  highlight,
  subtitle,
  image,
}: {
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  image: string;
}) {
  return (
    <section className="relative min-h-[260px] sm:min-h-[300px] flex items-center overflow-hidden bg-[#083326]">
      <img
        src={image}
        alt={`${title} ${highlight}`}
        loading="eager"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#06241b]/92 via-[#083326]/72 to-[#083326]/35" />

      <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#9ee84b] mb-3">
          <span className="w-6 h-0.5 bg-[#9ee84b]" />
          <span>{badge}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl leading-tight">
          {title} <span className="text-[#9ee84b]">{highlight}</span>
        </h1>

        <p className="mt-3 text-sm sm:text-base text-emerald-100/90 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </div>
    </section>
  );
}
