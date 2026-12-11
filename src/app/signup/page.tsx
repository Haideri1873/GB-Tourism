"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { User, Mail, Lock, ArrowRight, CheckCircle2 } from "lucide-react";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [created, setCreated] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/customer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "signup", name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not create account.");
        return;
      }
      setCreated(true);
    } catch {
      setErrorMsg("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:block lg:col-span-6 relative overflow-hidden bg-[#083326]">
        <img
          src="/images/dest-fairy-meadows.jpg"
          alt="Fairy Meadows Nanga Parbat"
          className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06241b]/90 via-[#06241b]/35 to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-end p-12 text-white">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#9ee84b]">
            Join ExploreGB
          </span>
          <h2 className="text-4xl font-extrabold mt-2 leading-tight">
            Book verified mountain resorts & tours across Gilgit-Baltistan.
          </h2>
          <p className="text-sm text-emerald-100/85 mt-3 max-w-md">
            Get instant PKR booking confirmations, flexible seasonal passes,
            and priority concierge support.
          </p>
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 topo-pattern">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-md bg-white rounded-3xl p-8 border border-emerald-950/10 shadow-xl shadow-emerald-950/5"
        >
          {created ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-[#0b4635] flex items-center justify-center mb-4">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h1 className="text-2xl font-extrabold text-[#0f241d]">
                Account Created!
              </h1>
              <p className="text-sm text-slate-600 mt-2">
                Welcome to ExploreGB,{" "}
                <span className="font-semibold text-[#0b4635]">{name}</span>!
              </p>
              <Link
                href="/packages"
                className="mt-6 w-full py-3 rounded-xl bg-[#0b4635] text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                Browse Tour Packages
                <ArrowRight className="w-4 h-4 text-[#9ee84b]" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#0f241d]">
                  Create Your Account
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Start planning your Gilgit-Baltistan adventure in seconds.
                </p>
                {errorMsg && (
                  <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {errorMsg}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sarah Khan"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="traveler@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#0b4635] hover:bg-[#083326] disabled:opacity-60 text-white font-bold text-sm transition shadow-lg shadow-emerald-950/20 cursor-pointer"
              >
                {submitting ? "Creating account..." : "Sign Up Free"}
              </button>

              <p className="text-center text-xs text-slate-500 pt-2">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-bold text-[#0b4635] hover:underline"
                >
                  Login here
                </Link>
              </p>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}
