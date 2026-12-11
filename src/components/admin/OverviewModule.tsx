"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  CalendarCheck,
  CreditCard,
  Compass,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  Printer,
  RefreshCw,
  TrendingUp,
} from "lucide-react";

interface OverviewData {
  kpis: {
    totalVisitors: number;
    totalBookings: number;
    totalRevenue: number;
    expectedRevenue: number;
    totalCustomers: number;
    activeTours: number;
    pendingBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    completedBookings: number;
    unreadInquiries: number;
    conversionRate: number;
  };
  monthlyStats: {
    month: string;
    bookings: number;
    bookedAmount: number;
    paidRevenue: number;
  }[];
  dailyBookings: { day: string; count: number; amount: number }[];
  customerGrowth: { month: string; count: number }[];
  mostViewedTours: {
    id: string;
    slug: string;
    title: string;
    destination: string;
    price: number;
    available_seats: number;
    view_count: number;
    rating: number;
  }[];
  popularDestinations: {
    id: string;
    slug: string;
    name: string;
    region: string;
    rating: number;
    booking_hits: number;
  }[];
  recentBookings: {
    id: string;
    reference_code: string;
    item_title: string;
    travelers: number;
    total_price: number;
    booking_status: string;
    payment_status: string;
    customer_name: string;
    created_at: string;
  }[];
  recentActivities: {
    kind: string;
    actor: string;
    detail: string;
    created_at: string;
  }[];
}

export function OverviewModule({
  darkMode,
  mode = "overview",
}: {
  darkMode: boolean;
  mode?: "overview" | "analytics";
}) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview");
      if (!res.ok) throw new Error("Failed to load analytics");
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error loading data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => clearTimeout(t);
  }, [loadOverview]);

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        Loading live database statistics...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-sm text-red-500">
        {error || "Unable to load dashboard overview."}
      </div>
    );
  }

  const { kpis } = data;
  const maxMonthRev = Math.max(
    1,
    ...data.monthlyStats.map((m) => Math.max(m.bookedAmount, m.paidRevenue))
  );
  const maxDailyCount = Math.max(1, ...data.dailyBookings.map((d) => d.count));

  const kpiCards = [
    { label: "Total Website Visitors", value: kpis.totalVisitors.toLocaleString("en-US"), icon: Eye, accent: "text-emerald-500" },
    { label: "Total Bookings", value: kpis.totalBookings.toLocaleString("en-US"), icon: CalendarCheck, accent: "text-blue-500" },
    { label: "Total Paid Revenue", value: `PKR ${kpis.totalRevenue.toLocaleString("en-US")}`, icon: CreditCard, accent: "text-amber-500" },
    { label: "Total Customers", value: kpis.totalCustomers.toLocaleString("en-US"), icon: Users, accent: "text-teal-500" },
    { label: "Active Tour Packages", value: kpis.activeTours.toLocaleString("en-US"), icon: Compass, accent: "text-emerald-500" },
    { label: "Pending Bookings", value: kpis.pendingBookings.toLocaleString("en-US"), icon: Clock, accent: "text-amber-500" },
    { label: "Confirmed Bookings", value: kpis.confirmedBookings.toLocaleString("en-US"), icon: CheckCircle2, accent: "text-green-500" },
    { label: "Cancelled Bookings", value: kpis.cancelledBookings.toLocaleString("en-US"), icon: XCircle, accent: "text-red-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === "analytics" ? "Reports & Analytics" : "Dashboard Overview"}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Live SQL metrics computed directly from bookings, payments, customers, tours, and tracked visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={loadOverview}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${cardCls}`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <a
            href="/api/admin/overview?format=csv"
            className="px-3.5 py-2 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#083326] transition"
          >
            <Download className="w-3.5 h-3.5 text-[#9ee84b]" />
            Export CSV Report
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${cardCls}`}
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className={`rounded-2xl border p-5 shadow-xs ${cardCls}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  {k.label}
                </span>
                <Icon className={`w-4 h-4 ${k.accent}`} />
              </div>
              <div className="text-2xl font-extrabold mt-2">{k.value}</div>
            </div>
          );
        })}
      </div>

      {/* Interactive Revenue & Daily Bookings Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-7 rounded-2xl border p-6 ${cardCls}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold">Monthly Revenue & Booked Value</h2>
              <p className="text-xs text-slate-400">
                Paid revenue vs total non-cancelled bookings (PKR)
              </p>
            </div>
            <span className="text-xs font-bold text-[#38b058] inline-flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              Conv. {kpis.conversionRate}%
            </span>
          </div>

          {data.monthlyStats.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400 border border-dashed border-inherit rounded-xl">
              No monthly booking records yet. New bookings appear here automatically.
            </div>
          ) : (
            <div className="h-56 flex items-end gap-3 pt-4">
              {data.monthlyStats.map((m) => {
                const bookedPct = Math.max(8, Math.round((m.bookedAmount / maxMonthRev) * 100));
                const paidPct = Math.max(4, Math.round((m.paidRevenue / maxMonthRev) * 100));
                return (
                  <div
                    key={m.month}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                  >
                    <div className="w-full flex items-end justify-center gap-1 h-40">
                      <div
                        title={`Booked: PKR ${m.bookedAmount.toLocaleString("en-US")}`}
                        style={{ height: `${bookedPct}%` }}
                        className="w-4 sm:w-5 rounded-t-md bg-emerald-500/35 transition-all group-hover:bg-emerald-500/55"
                      />
                      <div
                        title={`Paid: PKR ${m.paidRevenue.toLocaleString("en-US")}`}
                        style={{ height: `${paidPct}%` }}
                        className="w-4 sm:w-5 rounded-t-md bg-[#0b4635] transition-all group-hover:bg-[#38b058]"
                      />
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {m.month}
                    </div>
                    <div className="text-[10px] font-semibold">
                      {m.bookings} bkg
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Daily Bookings & Status Summary */}
        <div className={`lg:col-span-5 rounded-2xl border p-6 space-y-5 ${cardCls}`}>
          <div>
            <h2 className="text-base font-extrabold">Daily Bookings Activity</h2>
            <p className="text-xs text-slate-400">Recent 14-day booking volume</p>
          </div>

          {data.dailyBookings.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs text-slate-400 border border-dashed border-inherit rounded-xl">
              No daily booking data recorded yet.
            </div>
          ) : (
            <div className="h-32 flex items-end gap-1.5">
              {data.dailyBookings.map((d) => (
                <div
                  key={d.day}
                  title={`${d.day}: ${d.count} booking(s) — PKR ${d.amount.toLocaleString("en-US")}`}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-1"
                >
                  <div
                    style={{
                      height: `${Math.max(12, Math.round((d.count / maxDailyCount) * 100))}%`,
                    }}
                    className="w-full rounded-t bg-[#38b058]/80 hover:bg-[#0b4635] transition"
                  />
                  <span className="text-[9px] text-slate-400">
                    {d.day.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-inherit grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-emerald-500/10">
              <div className="text-slate-400">Booked Pipeline</div>
              <div className="font-extrabold text-sm mt-0.5">
                PKR {kpis.expectedRevenue.toLocaleString("en-US")}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10">
              <div className="text-slate-400">Unread Inquiries</div>
              <div className="font-extrabold text-sm mt-0.5">
                {kpis.unreadInquiries} open
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Destinations & Most Viewed Tour Packages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-2xl border p-6 ${cardCls}`}>
          <h2 className="text-base font-extrabold mb-4">Most Viewed Tour Packages</h2>
          <div className="space-y-3">
            {data.mostViewedTours.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 text-xs pb-2.5 border-b border-inherit last:border-0"
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">{t.title}</div>
                  <div className="text-slate-400">
                    {t.destination} • {t.available_seats} seats left
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-[#38b058]">
                    {t.view_count} views
                  </div>
                  <div className="text-slate-400">
                    PKR {t.price.toLocaleString("en-US")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`rounded-2xl border p-6 ${cardCls}`}>
          <h2 className="text-base font-extrabold mb-4">Popular Destinations</h2>
          <div className="space-y-3">
            {data.popularDestinations.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 text-xs pb-2.5 border-b border-inherit last:border-0"
              >
                <div>
                  <div className="font-bold">{d.name}</div>
                  <div className="text-slate-400">{d.region}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-[#38b058]">
                    {d.booking_hits} bookings
                  </div>
                  <div className="text-slate-400">Rating {d.rating}★</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings & Recent Customer Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`lg:col-span-7 rounded-2xl border p-6 overflow-x-auto ${cardCls}`}>
          <h2 className="text-base font-extrabold mb-4">Recent Bookings</h2>
          {data.recentBookings.length === 0 ? (
            <p className="text-xs text-slate-400">
              No bookings submitted yet. Bookings made on the public site appear here immediately.
            </p>
          ) : (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-400 border-b border-inherit">
                  <th className="pb-2">Ref</th>
                  <th className="pb-2">Customer</th>
                  <th className="pb-2">Item</th>
                  <th className="pb-2">Total</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-inherit">
                {data.recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 font-mono font-bold">{b.reference_code}</td>
                    <td className="py-2.5">{b.customer_name}</td>
                    <td className="py-2.5 truncate max-w-[180px]">{b.item_title}</td>
                    <td className="py-2.5 font-bold">
                      PKR {b.total_price.toLocaleString("en-US")}
                    </td>
                    <td className="py-2.5">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-[#38b058] font-bold">
                        {b.booking_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-6 ${cardCls}`}>
          <h2 className="text-base font-extrabold mb-4">Recent Customer Activities</h2>
          {data.recentActivities.length === 0 ? (
            <p className="text-xs text-slate-400">No recent customer activity yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentActivities.map((act, idx) => (
                <div
                  key={`${act.kind}-${idx}`}
                  className="text-xs pb-2.5 border-b border-inherit last:border-0"
                >
                  <div className="flex justify-between font-bold">
                    <span>{act.actor}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(act.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-slate-400 mt-0.5">{act.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
