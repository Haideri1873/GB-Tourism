"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Download, CheckCircle2, XCircle, Eye, X, RefreshCw } from "lucide-react";

interface BookingRow {
  id: string;
  reference_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  booking_type: string;
  item_title: string;
  travelers: number;
  nights: number;
  travel_date: string;
  total_price: number;
  booking_status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
  payment_status: "Unpaid" | "Paid" | "Refunded" | "Failed";
  admin_notes: string | null;
  created_at: string;
}

export function BookingsModule({
  darkMode,
  globalQuery,
}: {
  darkMode: boolean;
  globalQuery: string;
}) {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"newest" | "price-desc" | "price-asc">("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<BookingRow | null>(null);
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const PAGE_SIZE = 10;

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/admin/bookings?status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(globalQuery)}`
    );
    if (res.ok) {
      const d = await res.json();
      setBookings(d.bookings || []);
    }
  }, [statusFilter, globalQuery]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  const sorted = [...bookings].sort((a, b) => {
    if (sortBy === "price-desc") return b.total_price - a.total_price;
    if (sortBy === "price-asc") return a.total_price - b.total_price;
    return b.created_at.localeCompare(a.created_at);
  });

  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));

  const updateBooking = async (
    id: string,
    payload: { bookingStatus?: string; paymentStatus?: string; adminNotes?: string }
  ) => {
    setFeedback(null);
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    const d = await res.json();
    if (d.notificationNote) setFeedback(d.notificationNote);
    await load();
    if (selected?.id === id) {
      setSelected((prev) => (prev ? { ...prev, ...payload } as BookingRow : null));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Booking Management</h1>
          <p className="text-xs text-slate-400">
            Approve, reject, cancel, add internal notes, and export CSV booking reports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${cardCls}`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <a
            href={`/api/admin/bookings?status=${encodeURIComponent(statusFilter)}&format=csv`}
            className="px-4 py-2 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#9ee84b]" />
            Export CSV
          </a>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-[#38b058]">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["All", "Pending", "Confirmed", "Cancelled", "Completed"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                statusFilter === st
                  ? "bg-[#0b4635] text-white"
                  : `border ${cardCls}`
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${inputCls}`}
        >
          <option value="newest">Sort: Newest First</option>
          <option value="price-desc">Sort: Highest Price</option>
          <option value="price-asc">Sort: Lowest Price</option>
        </select>
      </div>

      <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
        {paged.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No bookings found for this filter.
          </div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-inherit text-slate-400">
                <th className="p-4">Reference</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Package / Hotel</th>
                <th className="p-4">Travel Date</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit">
              {paged.map((b) => (
                <tr key={b.id}>
                  <td className="p-4 font-mono font-bold">{b.reference_code}</td>
                  <td className="p-4">
                    <div className="font-bold">{b.customer_name}</div>
                    <div className="text-[11px] text-slate-400">{b.customer_email}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-semibold">{b.item_title}</div>
                    <div className="text-[11px] text-slate-400">
                      {b.travelers} guest(s) • {b.booking_type}
                    </div>
                  </td>
                  <td className="p-4">{b.travel_date}</td>
                  <td className="p-4 font-bold">
                    PKR {b.total_price.toLocaleString("en-US")}
                  </td>
                  <td className="p-4">{b.payment_status}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
                        b.booking_status === "Confirmed" || b.booking_status === "Completed"
                          ? "bg-emerald-500/15 text-[#38b058]"
                          : b.booking_status === "Cancelled"
                            ? "bg-red-500/15 text-red-500"
                            : "bg-amber-500/15 text-amber-500"
                      }`}
                    >
                      {b.booking_status}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                    {b.booking_status === "Pending" && (
                      <>
                        <button
                          type="button"
                          title="Approve & Confirm"
                          onClick={() => updateBooking(b.id, { bookingStatus: "Confirmed" })}
                          className="p-1.5 rounded-lg bg-emerald-500/15 text-[#38b058] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Reject / Cancel"
                          onClick={() => updateBooking(b.id, { bookingStatus: "Cancelled" })}
                          className="p-1.5 rounded-lg bg-red-500/15 text-red-500 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(b);
                        setNotes(b.admin_notes || "");
                      }}
                      className="p-1.5 rounded-lg border border-inherit cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-inherit disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-inherit disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 text-xs ${cardCls}`}>
            <div className="flex items-center justify-between pb-3 border-b border-inherit">
              <h2 className="text-base font-extrabold">
                Booking {selected.reference_code}
              </h2>
              <button type="button" onClick={() => setSelected(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-slate-400">Customer</div>
                <div className="font-bold">{selected.customer_name}</div>
                <div>{selected.customer_email}</div>
                <div>{selected.customer_phone}</div>
              </div>
              <div>
                <div className="text-slate-400">Reservation</div>
                <div className="font-bold">{selected.item_title}</div>
                <div>Travel Date: {selected.travel_date}</div>
                <div>
                  {selected.travelers} traveler(s) • PKR{" "}
                  {selected.total_price.toLocaleString("en-US")}
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Booking Status</label>
              <div className="flex flex-wrap gap-2">
                {["Pending", "Confirmed", "Completed", "Cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      updateBooking(selected.id, {
                        bookingStatus: st,
                        adminNotes: notes,
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      selected.booking_status === st
                        ? "bg-[#0b4635] text-white"
                        : "border border-inherit"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Internal Admin Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  updateBooking(selected.id, { adminNotes: notes })
                }
                className="px-4 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface CustomerRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  total_bookings: number;
  total_spending: number;
  notes: string | null;
  last_activity_at: string | null;
}

export function CustomersModule({
  darkMode,
  globalQuery,
}: {
  darkMode: boolean;
  globalQuery: string;
}) {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [detail, setDetail] = useState<{
    profile: CustomerRow;
    bookings: Record<string, unknown>[];
    inquiries: Record<string, unknown>[];
  } | null>(null);
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/admin/customers?q=${encodeURIComponent(globalQuery)}`
    );
    if (res.ok) {
      const d = await res.json();
      setCustomers(d.customers || []);
    }
  }, [globalQuery]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const openProfile = async (id: string) => {
    const res = await fetch(`/api/admin/customers?id=${encodeURIComponent(id)}`);
    if (res.ok) {
      const d = await res.json();
      setDetail(d);
      setNotes(d.profile?.notes || "");
    }
  };

  const saveNotes = async () => {
    if (!detail) return;
    await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: detail.profile.id, notes }),
    });
    load();
  };

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Customer Management</h1>
        <p className="text-xs text-slate-400">
          Verified traveler profiles, total spending, booking history, and support interactions.
        </p>
      </div>

      <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
        {customers.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No registered or booking customers yet.
          </div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-inherit text-slate-400">
                <th className="p-4">Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Total Bookings</th>
                <th className="p-4">Total Spending</th>
                <th className="p-4">Last Activity</th>
                <th className="p-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inherit">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-4 font-bold">{c.full_name}</td>
                  <td className="p-4">
                    <div>{c.email}</div>
                    <div className="text-[11px] text-slate-400">{c.phone || "No phone"}</div>
                  </td>
                  <td className="p-4 font-bold">{c.total_bookings}</td>
                  <td className="p-4 font-bold text-[#38b058]">
                    PKR {Number(c.total_spending).toLocaleString("en-US")}
                  </td>
                  <td className="p-4 text-slate-400">
                    {c.last_activity_at
                      ? new Date(c.last_activity_at).toLocaleDateString()
                      : "—"}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => openProfile(c.id)}
                      className="px-3 py-1.5 rounded-lg border border-inherit font-bold cursor-pointer"
                    >
                      View History
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-6 space-y-4 text-xs max-h-[85vh] overflow-y-auto ${cardCls}`}>
            <div className="flex items-center justify-between pb-3 border-b border-inherit">
              <div>
                <h2 className="text-lg font-extrabold">{detail.profile.full_name}</h2>
                <p className="text-slate-400">{detail.profile.email}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="font-bold mb-2">Booking History ({detail.bookings.length})</h3>
              {detail.bookings.length === 0 ? (
                <p className="text-slate-400">No bookings yet.</p>
              ) : (
                <div className="space-y-2">
                  {detail.bookings.map((b) => (
                    <div
                      key={String(b.id)}
                      className="p-3 rounded-xl border border-inherit flex justify-between"
                    >
                      <div>
                        <span className="font-mono font-bold mr-2">
                          {String(b.reference_code)}
                        </span>
                        <span>{String(b.item_title)}</span>
                      </div>
                      <span className="font-bold">
                        PKR {Number(b.total_price).toLocaleString("en-US")} ({String(b.booking_status)})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-bold mb-2">Support Inquiries ({detail.inquiries.length})</h3>
              {detail.inquiries.length === 0 ? (
                <p className="text-slate-400">No support inquiries recorded.</p>
              ) : (
                <div className="space-y-2">
                  {detail.inquiries.map((iq) => (
                    <div key={String(iq.id)} className="p-3 rounded-xl border border-inherit">
                      <div className="font-bold">{String(iq.subject)}</div>
                      <p className="text-slate-400 mt-1">{String(iq.message)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold mb-1">Admin Support Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
              <button
                type="button"
                onClick={saveNotes}
                className="mt-2 px-4 py-2 rounded-xl bg-[#0b4635] text-white font-bold cursor-pointer"
              >
                Save Customer Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface PaymentRow {
  id: string;
  transaction_ref: string;
  booking_reference: string;
  item_title: string;
  customer_name: string;
  amount: number;
  payment_method: string;
  payment_status: "Pending" | "Paid" | "Failed" | "Refunded";
  refund_status: "None" | "Requested" | "Processed";
  verification_status?: "Unverified" | "Submitted" | "Verified" | "Rejected";
  customer_reference?: string | null;
  sender_account?: string | null;
  proof_url?: string | null;
  gateway_provider?: string | null;
  webhook_verified: number;
  paid_at: string | null;
  created_at: string;
}

interface GatewayConfig {
  currency: string;
  stripeEnabled: boolean;
  bankTransferEnabled: boolean;
  bankName: string;
  bankAccountTitle: string;
  bankAccountNumber: string;
  bankIban: string;
  bankInstructions: string;
  jazzcashEnabled: boolean;
  jazzcashTitle: string;
  jazzcashNumber: string;
  easypaisaEnabled: boolean;
  easypaisaTitle: string;
  easypaisaNumber: string;
  payOnArrivalEnabled: boolean;
  taxPercent: number;
}

interface GatewayCapabilities {
  stripeKeyConfigured: boolean;
  stripeWebhookConfigured: boolean;
  customWebhookConfigured: boolean;
}

interface EmailLogRow {
  id: string;
  recipient_email: string;
  subject: string;
  template_type: string;
  related_ref: string | null;
  status: "sent" | "logged_unconfigured" | "failed";
  provider: string;
  error_message: string | null;
  created_at: string;
}

interface MailCapabilities {
  smtpConfigured: boolean;
  resendConfigured: boolean;
  mailReady: boolean;
}

export function PaymentsModule({ darkMode }: { darkMode: boolean }) {
  const [subTab, setSubTab] = useState<"transactions" | "settings" | "emails">(
    "transactions"
  );
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [capabilities, setCapabilities] = useState<GatewayCapabilities>({
    stripeKeyConfigured: false,
    stripeWebhookConfigured: false,
    customWebhookConfigured: false,
  });
  const [config, setConfig] = useState<GatewayConfig | null>(null);
  const [emailLogs, setEmailLogs] = useState<EmailLogRow[]>([]);
  const [mailCaps, setMailCaps] = useState<MailCapabilities>({
    smtpConfigured: false,
    resendConfigured: false,
    mailReady: false,
  });
  const [statusFilter, setStatusFilter] = useState("All");
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [payRes, emailRes] = await Promise.all([
      fetch(`/api/admin/payments?status=${encodeURIComponent(statusFilter)}`),
      fetch("/api/admin/emails"),
    ]);
    if (payRes.ok) {
      const d = await payRes.json();
      setPayments(d.payments || []);
      if (d.capabilities) setCapabilities(d.capabilities);
      if (d.config) setConfig(d.config);
    }
    if (emailRes.ok) {
      const eData = await emailRes.json();
      setEmailLogs(eData.emails || []);
      if (eData.capabilities) setMailCaps(eData.capabilities);
    }
  }, [statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const updatePayment = async (
    id: string,
    payload: {
      paymentStatus?: string;
      refundStatus?: string;
      verificationStatus?: string;
    }
  ) => {
    await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    load();
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    setConfigMsg(null);
    try {
      const res = await fetch("/api/admin/payments/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (res.ok) {
        setConfig(data.config);
        setCapabilities(data.capabilities);
        setConfigMsg("Payment gateway configuration saved.");
      } else {
        setConfigMsg(data.error || "Failed to save gateway config.");
      }
    } finally {
      setSavingConfig(false);
    }
  };

  const cardCls = darkMode
    ? "bg-[#111c19] border-white/10"
    : "bg-white border-emerald-950/10";
  const inputCls = darkMode
    ? "bg-white/5 border-white/15 text-white"
    : "bg-white border-slate-200 text-slate-900";

  const webhookActive =
    capabilities.customWebhookConfigured || capabilities.stripeWebhookConfigured;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Payment Gateway &amp; Revenue</h1>
          <p className="text-xs text-slate-400">
            Manage Stripe Checkout, IBFT Bank Transfers, JazzCash, Easypaisa, proof verification, and webhooks (zero card/CVV storage).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("transactions")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              subTab === "transactions"
                ? "bg-[#0b4635] text-white"
                : `border ${cardCls}`
            }`}
          >
            Transactions &amp; Proofs
          </button>
          <button
            type="button"
            onClick={() => setSubTab("settings")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              subTab === "settings"
                ? "bg-[#0b4635] text-white"
                : `border ${cardCls}`
            }`}
          >
            Gateway Settings
          </button>
          <button
            type="button"
            onClick={() => setSubTab("emails")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              subTab === "emails"
                ? "bg-[#0b4635] text-white"
                : `border ${cardCls}`
            }`}
          >
            Email Logs ({emailLogs.length})
          </button>
          <a
            href="/api/admin/payments?format=csv"
            className="px-4 py-2 rounded-xl bg-[#0b4635] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#9ee84b]" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Live Environment Gateway Capabilities Banner */}
      <div
        className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
          webhookActive && capabilities.stripeKeyConfigured
            ? "bg-emerald-500/10 border-emerald-500/30 text-[#38b058]"
            : "bg-amber-500/10 border-amber-500/30 text-amber-500"
        }`}
      >
        <div>
          {webhookActive
            ? "Signed server-side webhooks active on /api/webhooks/payments."
            : "Stripe / Gateway Webhook Secrets not set in environment yet. IBFT, JazzCash & Easypaisa proof verification are active; set STRIPE_SECRET_KEY & STRIPE_WEBHOOK_SECRET or PAYMENT_WEBHOOK_SECRET for automated card webhooks."}
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span
            className={`px-2 py-0.5 rounded ${
              capabilities.stripeKeyConfigured
                ? "bg-emerald-500/20 text-emerald-500"
                : "bg-slate-500/20 text-slate-400"
            }`}
          >
            Stripe Key: {capabilities.stripeKeyConfigured ? "Ready" : "Not Set"}
          </span>
          <span
            className={`px-2 py-0.5 rounded ${
              capabilities.stripeWebhookConfigured
                ? "bg-emerald-500/20 text-emerald-500"
                : "bg-slate-500/20 text-slate-400"
            }`}
          >
            Stripe Webhook: {capabilities.stripeWebhookConfigured ? "Ready" : "Not Set"}
          </span>
        </div>
      </div>

      {subTab === "emails" ? (
        <div className="space-y-4">
          <div
            className={`p-3.5 rounded-xl border text-xs ${
              mailCaps.mailReady
                ? "bg-emerald-500/10 border-emerald-500/30 text-[#38b058]"
                : "bg-amber-500/10 border-amber-500/30 text-amber-500"
            }`}
          >
            {mailCaps.mailReady
              ? `Live email dispatch active via ${mailCaps.smtpConfigured ? "SMTP" : "Resend"}. Customers automatically receive booking, inquiry, and payment receipt emails.`
              : "Mailer Notice: Set SMTP_HOST, SMTP_USER, SMTP_PASS (or RESEND_API_KEY) in .env.local to send live emails directly to customer inboxes. All triggered booking, inquiry, and payment emails are logged below."}
          </div>

          <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
            {emailLogs.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No confirmation or receipt emails logged yet.
              </div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-inherit text-slate-400">
                    <th className="p-4">Recipient</th>
                    <th className="p-4">Subject</th>
                    <th className="p-4">Type / Ref</th>
                    <th className="p-4">Delivery Status</th>
                    <th className="p-4">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-inherit">
                  {emailLogs.map((em) => (
                    <tr key={em.id}>
                      <td className="p-4 font-medium">{em.recipient_email}</td>
                      <td className="p-4">{em.subject}</td>
                      <td className="p-4">
                        <div className="font-mono text-[11px]">{em.template_type}</div>
                        {em.related_ref && (
                          <div className="text-[11px] text-slate-400 font-mono">
                            {em.related_ref}
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            em.status === "sent"
                              ? "bg-emerald-500/15 text-[#38b058]"
                              : em.status === "failed"
                                ? "bg-red-500/15 text-red-500"
                                : "bg-amber-500/15 text-amber-500"
                          }`}
                        >
                          {em.status} ({em.provider})
                        </span>
                      </td>
                      <td className="p-4 text-slate-400 whitespace-nowrap">
                        {new Date(em.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : subTab === "transactions" ? (
        <>
          <div className="flex gap-2">
            {["All", "Pending", "Paid", "Refunded", "Failed"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  statusFilter === st ? "bg-[#0b4635] text-white" : `border ${cardCls}`
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
            {payments.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No transactions recorded yet.
              </div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-inherit text-slate-400">
                    <th className="p-4">Transaction / Ref</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Method</th>
                    <th className="p-4">Customer TID / Proof</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-inherit">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="p-4">
                        <div className="font-mono font-bold">{p.transaction_ref}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {p.booking_reference} · {p.item_title}
                        </div>
                      </td>
                      <td className="p-4">{p.customer_name}</td>
                      <td className="p-4 font-bold">
                        PKR {p.amount.toLocaleString("en-US")}
                      </td>
                      <td className="p-4">{p.payment_method}</td>
                      <td className="p-4">
                        {p.customer_reference ? (
                          <div className="space-y-0.5">
                            <div className="font-mono font-bold text-[#38b058]">
                              TID: {p.customer_reference}
                            </div>
                            {p.sender_account && (
                              <div className="text-[11px] text-slate-400">
                                From: {p.sender_account}
                              </div>
                            )}
                            {p.proof_url && (
                              <a
                                href={p.proof_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block text-[11px] text-blue-500 underline font-semibold"
                              >
                                View Receipt
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            {p.verification_status || "Unverified"}
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className="font-bold block">{p.payment_status}</span>
                        {p.verification_status === "Submitted" && (
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[10px] font-bold">
                            Proof Submitted
                          </span>
                        )}
                        {p.refund_status !== "None" && (
                          <span className="block text-[10px] text-red-500">
                            Refund: {p.refund_status}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                        {p.payment_status !== "Paid" && (
                          <button
                            type="button"
                            onClick={() =>
                              updatePayment(p.id, {
                                paymentStatus: "Paid",
                                verificationStatus: "Verified",
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#0b4635] text-white font-bold cursor-pointer"
                          >
                            {p.verification_status === "Submitted"
                              ? "Verify & Mark Paid"
                              : "Mark Paid"}
                          </button>
                        )}
                        {p.verification_status === "Submitted" &&
                          p.payment_status !== "Paid" && (
                            <button
                              type="button"
                              onClick={() =>
                                updatePayment(p.id, {
                                  verificationStatus: "Rejected",
                                  paymentStatus: "Failed",
                                })
                              }
                              className="px-2.5 py-1 rounded-lg border border-red-500/30 text-red-500 font-bold cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                        {p.payment_status === "Paid" &&
                          p.refund_status !== "Processed" && (
                            <button
                              type="button"
                              onClick={() =>
                                updatePayment(p.id, {
                                  paymentStatus: "Refunded",
                                  refundStatus: "Processed",
                                })
                              }
                              className="px-2.5 py-1 rounded-lg border border-red-500/30 text-red-500 font-bold cursor-pointer"
                            >
                              Refund
                            </button>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        config && (
          <form onSubmit={handleSaveConfig} className={`rounded-2xl border p-6 space-y-6 ${cardCls}`}>
            {configMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-[#38b058]">
                {configMsg}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.bankTransferEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, bankTransferEnabled: e.target.checked })
                  }
                />
                Enable Bank Transfer (IBFT)
              </label>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.jazzcashEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, jazzcashEnabled: e.target.checked })
                  }
                />
                Enable JazzCash Wallet
              </label>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.easypaisaEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, easypaisaEnabled: e.target.checked })
                  }
                />
                Enable Easypaisa Wallet
              </label>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.stripeEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, stripeEnabled: e.target.checked })
                  }
                />
                Enable Online Card (Stripe Hosted)
              </label>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.payOnArrivalEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, payOnArrivalEnabled: e.target.checked })
                  }
                />
                Enable Pay on Arrival
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border-t border-inherit pt-5">
              <div>
                <label className="block font-bold mb-1">Bank Name</label>
                <input
                  value={config.bankName}
                  onChange={(e) => setConfig({ ...config, bankName: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Bank Account Title</label>
                <input
                  value={config.bankAccountTitle}
                  onChange={(e) =>
                    setConfig({ ...config, bankAccountTitle: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Account Number</label>
                <input
                  value={config.bankAccountNumber}
                  onChange={(e) =>
                    setConfig({ ...config, bankAccountNumber: e.target.value })
                  }
                  placeholder="Enter merchant bank account number"
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">IBAN</label>
                <input
                  value={config.bankIban}
                  onChange={(e) => setConfig({ ...config, bankIban: e.target.value })}
                  placeholder="PK..."
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-bold mb-1">Bank Transfer Instructions</label>
                <textarea
                  rows={2}
                  value={config.bankInstructions}
                  onChange={(e) =>
                    setConfig({ ...config, bankInstructions: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border-t border-inherit pt-5">
              <div>
                <label className="block font-bold mb-1">JazzCash Account Title</label>
                <input
                  value={config.jazzcashTitle}
                  onChange={(e) =>
                    setConfig({ ...config, jazzcashTitle: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">JazzCash Mobile Number</label>
                <input
                  value={config.jazzcashNumber}
                  onChange={(e) =>
                    setConfig({ ...config, jazzcashNumber: e.target.value })
                  }
                  placeholder="03XX-XXXXXXX"
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Easypaisa Account Title</label>
                <input
                  value={config.easypaisaTitle}
                  onChange={(e) =>
                    setConfig({ ...config, easypaisaTitle: e.target.value })
                  }
                  className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Easypaisa Mobile Number</label>
                <input
                  value={config.easypaisaNumber}
                  onChange={(e) =>
                    setConfig({ ...config, easypaisaNumber: e.target.value })
                  }
                  placeholder="03XX-XXXXXXX"
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputCls}`}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="px-5 py-2.5 rounded-xl bg-[#0b4635] text-white text-xs font-bold hover:bg-[#083326] disabled:opacity-60 cursor-pointer"
              >
                {savingConfig ? "Saving Gateway Config..." : "Save Gateway Configuration"}
              </button>
            </div>
          </form>
        )
      )}
    </div>
  );
}
