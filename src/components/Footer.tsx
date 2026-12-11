"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "./Navbar";
import { MessageCircle, ShieldAlert, X } from "lucide-react";

const footerLinks = [
  { label: "Home", href: "/" },
  { label: "Destinations", href: "/destinations" },
  { label: "Hotels", href: "/hotels" },
  { label: "Tour Packages", href: "/packages" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function Footer() {
  const [adminAlertOpen, setAdminAlertOpen] = useState(false);

  return (
    <footer className="bg-[#083326] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <BrandLogo dark />

          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-emerald-100/90">
            {footerLinks.map((link, index) => (
              <React.Fragment key={link.href}>
                <Link
                  href={link.href}
                  className="hover:text-[#9ee84b] transition-colors font-medium"
                >
                  {link.label}
                </Link>
                {index < footerLinks.length - 1 && (
                  <span className="hidden sm:inline text-white/25">|</span>
                )}
              </React.Fragment>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#9ee84b] hover:text-[#083326] flex items-center justify-center transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.5l.5-3H13v-1.5c0-.28.22-.5.5-.5Z" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#9ee84b] hover:text-[#083326] flex items-center justify-center transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.2 28.6 28.6 0 0 0 2 12a28.6 28.6 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.6 28.6 0 0 0 22 12a28.6 28.6 0 0 0-.42-4.81ZM10 15.25v-6.5L15.75 12 10 15.25Z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#9ee84b] hover:text-[#083326] flex items-center justify-center transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="18" height="18" x="3" y="3" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r=".75" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="/contact"
                aria-label="WhatsApp Support"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#9ee84b] hover:text-[#083326] flex items-center justify-center transition-all"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-200/70">
          <p>© 2026 ExploreGB. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/blog" className="hover:text-[#9ee84b] transition-colors">
              Travel Blog
            </Link>
            <button
              type="button"
              onClick={() => setAdminAlertOpen(true)}
              className="hover:text-[#9ee84b] transition-colors cursor-pointer"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </div>

      {adminAlertOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="admin-restricted-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setAdminAlertOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white text-[#0f241d] p-6 shadow-2xl border border-emerald-950/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="admin-restricted-title"
                    className="text-base font-extrabold text-[#0f241d]"
                  >
                    Restricted Access — Super Admin Only
                  </h3>
                  <p className="text-xs font-semibold text-red-600">
                    Protected Management Area
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close alert"
                onClick={() => setAdminAlertOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              This portal is restricted to the ExploreGB Super Admin only. Public
              visitors cannot access or open the admin dashboard from here.
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setAdminAlertOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white text-xs font-bold transition cursor-pointer"
              >
                Okay, Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
