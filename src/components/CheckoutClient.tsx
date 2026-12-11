"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  CreditCard,
  Landmark,
  Smartphone,
  Banknote,
  CheckCircle2,
  Clock,
  AlertCircle,
  Upload,
  Copy,
  Printer,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { formatPKR } from "@/data/tourismData";

interface CheckoutSummary {
  referenceCode: string;
  bookingType: string;
  itemTitle: string;
  travelers: number;
  nights: number;
  travelDate: string;
  totalPrice: number;
  currency: string;
  bookingStatus: string;
  customerFirstName: string;
  maskedEmail: string;
  transactionRef: string;
  paymentMethod: string;
  paymentStatus: "Pending" | "Paid" | "Failed" | "Refunded";
  refundStatus: string;
  verificationStatus: "Unverified" | "Submitted" | "Verified" | "Rejected";
  customerReference: string;
  senderAccount: string;
  proofUrl: string | null;
  paidAt: string | null;
}

interface GatewayConfigPublic {
  currency: string;
  stripeEnabled: boolean;
  stripeAvailable: boolean;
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
}

type GatewayChoice =
  | "bank_transfer"
  | "jazzcash"
  | "easypaisa"
  | "stripe"
  | "pay_on_arrival";

export function CheckoutClient({ referenceCode }: { referenceCode: string }) {
  const searchParams = useSearchParams();
  const stripeSessionId = searchParams.get("session_id") || "";
  const cancelledFlag = searchParams.get("cancelled") === "1";

  const [checkout, setCheckout] = useState<CheckoutSummary | null>(null);
  const [config, setConfig] = useState<GatewayConfigPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(
    cancelledFlag
      ? "Card checkout was cancelled. You can choose another payment method below."
      : null
  );

  const [selectedGateway, setSelectedGateway] =
    useState<GatewayChoice>("bank_transfer");
  const [senderAccount, setSenderAccount] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadCheckout = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const url = `/api/payments/checkout?ref=${encodeURIComponent(referenceCode)}${
        stripeSessionId
          ? `&session_id=${encodeURIComponent(stripeSessionId)}`
          : ""
      }`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to load reservation checkout.");
        return;
      }
      setCheckout(data.checkout);
      setConfig(data.gatewayConfig);
      if (data.checkout?.senderAccount) setSenderAccount(data.checkout.senderAccount);
      if (data.checkout?.customerReference)
        setTransactionId(data.checkout.customerReference);
    } catch {
      setErrorMsg("Network error loading payment details.");
    } finally {
      setLoading(false);
    }
  }, [referenceCode, stripeSessionId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadCheckout();
    }, 0);
    return () => clearTimeout(t);
  }, [loadCheckout]);

  const handleCopy = (label: string, val: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleStripeCheckout = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referenceCode, gateway: "stripe" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to start online card checkout.");
        return;
      }
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      }
    } catch {
      setErrorMsg("Network error starting checkout session.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayOnArrival = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referenceCode, gateway: "pay_on_arrival" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to save payment preference.");
        return;
      }
      setInfoMsg(
        "Pay on Arrival selected. Present your Booking Reference upon check-in or pickup."
      );
      await loadCheckout();
    } finally {
      setSubmitting(false);
    }
  };

  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const form = new FormData();
      form.append("referenceCode", referenceCode);
      form.append("gateway", selectedGateway);
      form.append("senderAccount", senderAccount);
      form.append("transactionId", transactionId);
      if (receiptFile) {
        form.append("receipt", receiptFile);
      }
      const res = await fetch("/api/payments/submit-proof", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to submit payment confirmation.");
        return;
      }
      setInfoMsg(
        "Payment proof submitted! Our finance team will verify and confirm your booking shortly."
      );
      await loadCheckout();
    } catch {
      setErrorMsg("Network error submitting payment proof.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !checkout) {
    return (
      <div className="min-h-screen bg-[#f7f9f7] flex items-center justify-center p-6 text-sm font-semibold text-[#0b4635]">
        Loading secure payment details...
      </div>
    );
  }

  if (!checkout || !config) {
    return (
      <div className="min-h-screen bg-[#f7f9f7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-emerald-950/10 shadow-sm text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <h1 className="text-xl font-extrabold text-[#0f241d]">
            Reservation Not Found
          </h1>
          <p className="text-sm text-slate-600">
            {errorMsg || "We could not locate that booking reference code."}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b4635] text-white text-sm font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Return to ExploreGB
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = checkout.paymentStatus === "Paid";
  const isRefunded = checkout.paymentStatus === "Refunded";
  const isCancelled = checkout.bookingStatus === "Cancelled";

  const allMethods: {
    id: GatewayChoice;
    label: string;
    desc: string;
    enabled: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "bank_transfer",
      label: "Bank Transfer (IBFT)",
      desc: "HBL / Local Bank IBAN",
      enabled: config.bankTransferEnabled,
      icon: Landmark,
    },
    {
      id: "jazzcash",
      label: "JazzCash Wallet",
      desc: "Instant Mobile Transfer",
      enabled: config.jazzcashEnabled,
      icon: Smartphone,
    },
    {
      id: "easypaisa",
      label: "Easypaisa Wallet",
      desc: "Instant Mobile Transfer",
      enabled: config.easypaisaEnabled,
      icon: Smartphone,
    },
    {
      id: "stripe",
      label: "Online Card (Visa / Mastercard)",
      desc: config.stripeAvailable
        ? "Hosted Stripe Checkout"
        : "Requires STRIPE_SECRET_KEY",
      enabled: config.stripeEnabled,
      icon: CreditCard,
    },
    {
      id: "pay_on_arrival",
      label: "Pay on Arrival",
      desc: "Cash or POS at Check-In",
      enabled: config.payOnArrivalEnabled,
      icon: Banknote,
    },
  ];
  const methods = allMethods.filter((m) => m.enabled);

  return (
    <div className="min-h-screen bg-[#f7f9f7] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b4635] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to ExploreGB
          </Link>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1.5 rounded-full">
            <ShieldCheck className="w-4 h-4 text-[#0b4635]" />
            Verified ExploreGB Payment Gateway
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {infoMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Booking Invoice Summary */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-emerald-950/10 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Booking Reference
                </div>
                <div className="text-2xl font-mono font-extrabold text-[#0b4635]">
                  {checkout.referenceCode}
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  isPaid
                    ? "bg-emerald-100 text-emerald-800"
                    : isRefunded || isCancelled
                      ? "bg-red-100 text-red-700"
                      : checkout.verificationStatus === "Submitted"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-700"
                }`}
              >
                {isPaid
                  ? "Paid"
                  : isRefunded
                    ? "Refunded"
                    : isCancelled
                      ? "Cancelled"
                      : checkout.verificationStatus === "Submitted"
                        ? "Pending Verification"
                        : "Payment Pending"}
              </span>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Reservation</span>
                <span className="font-bold text-right text-[#0f241d]">
                  {checkout.itemTitle}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Traveler</span>
                <span className="font-medium">
                  {checkout.customerFirstName} ({checkout.maskedEmail})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Check-in Date</span>
                <span className="font-medium">{checkout.travelDate}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Party / Stay</span>
                <span className="font-medium">
                  {checkout.travelers} Guest{checkout.travelers > 1 ? "s" : ""}
                  {checkout.bookingType === "hotel"
                    ? ` · ${checkout.nights} Night${checkout.nights > 1 ? "s" : ""}`
                    : ""}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Transaction ID</span>
                <span className="font-mono text-xs">{checkout.transactionRef}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Selected Method</span>
                <span className="font-medium">{checkout.paymentMethod}</span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0b4635] text-white p-5 flex items-center justify-between">
              <div>
                <div className="text-xs text-emerald-200">Total Payable</div>
                <div className="text-2xl font-extrabold mt-0.5">
                  {formatPKR(checkout.totalPrice)}
                </div>
              </div>
              {isPaid && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-white text-[#0b4635] text-xs font-bold inline-flex items-center gap-1.5 print:hidden cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print Receipt
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Gateway Selection & Execution */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-emerald-950/10 shadow-sm space-y-6 print:hidden">
            {isPaid ? (
              <div className="text-center py-8 space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#0b4635] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h2 className="text-2xl font-extrabold text-[#0f241d]">
                  Payment Confirmed
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Thank you! Your payment of{" "}
                  <strong>{formatPKR(checkout.totalPrice)}</strong> via{" "}
                  <strong>{checkout.paymentMethod}</strong> has been verified.
                </p>
                {checkout.paidAt && (
                  <p className="text-xs text-slate-400">
                    Settled on {new Date(checkout.paidAt).toLocaleString()}
                  </p>
                )}
              </div>
            ) : isCancelled || isRefunded ? (
              <div className="text-center py-8 space-y-2">
                <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
                <h2 className="text-lg font-extrabold text-[#0f241d]">
                  Payment Closed
                </h2>
                <p className="text-sm text-slate-600">
                  This reservation is currently marked as{" "}
                  <strong>{checkout.bookingStatus}</strong> ({checkout.paymentStatus}).
                </p>
              </div>
            ) : (
              <>
                <div>
                  <h2 className="text-xl font-extrabold text-[#0f241d]">
                    Choose Payment Method
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Select a gateway below to complete your reservation payment.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {methods.map((m) => {
                    const Icon = m.icon;
                    const active = selectedGateway === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedGateway(m.id)}
                        className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition cursor-pointer ${
                          active
                            ? "border-[#0b4635] bg-[#f2f7f4] ring-2 ring-[#0b4635]/20"
                            : "border-slate-200 hover:border-emerald-950/30"
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            active
                              ? "bg-[#0b4635] text-[#9ee84b]"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-[#0f241d]">
                            {m.label}
                          </div>
                          <div className="text-xs text-slate-500">{m.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Gateway Panels */}
                {selectedGateway === "stripe" && (
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-4 bg-slate-50">
                    <div className="text-sm font-bold text-[#0f241d]">
                      PCI-Compliant Card Checkout (Stripe)
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      For your security, card details are never entered or stored on
                      ExploreGB servers. You will be redirected to Stripe&apos;s
                      encrypted checkout page.
                    </p>
                    {config.stripeAvailable ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleStripeCheckout}
                        className="w-full py-3.5 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                      >
                        {submitting
                          ? "Creating Secure Session..."
                          : `Pay ${formatPKR(checkout.totalPrice)} via Stripe`}
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800">
                        Online card checkout is awaiting <code>STRIPE_SECRET_KEY</code>{" "}
                        configuration by the site administrator. Please use Bank Transfer,
                        JazzCash, Easypaisa, or Pay on Arrival.
                      </div>
                    )}
                  </div>
                )}

                {selectedGateway === "pay_on_arrival" && (
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-4 bg-slate-50">
                    <div className="text-sm font-bold text-[#0f241d]">
                      Reserve Now &amp; Pay on Arrival
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Confirm your booking with Cash or POS Card directly at check-in or
                      departure pickup in Gilgit / Skardu / Hunza.
                    </p>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handlePayOnArrival}
                      className="w-full py-3.5 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {submitting
                        ? "Saving Preference..."
                        : "Confirm Pay on Arrival Method"}
                    </button>
                  </div>
                )}

                {(selectedGateway === "bank_transfer" ||
                  selectedGateway === "jazzcash" ||
                  selectedGateway === "easypaisa") && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-emerald-950/15 bg-[#f2f7f4] p-5 space-y-3 text-xs">
                      <div className="font-bold text-sm text-[#0b4635]">
                        {selectedGateway === "bank_transfer"
                          ? "Bank Transfer (IBFT / Raast) Account Details"
                          : selectedGateway === "jazzcash"
                            ? "JazzCash Mobile Wallet Details"
                            : "Easypaisa Mobile Wallet Details"}
                      </div>

                      {selectedGateway === "bank_transfer" ? (
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Bank Name</span>
                            <span className="font-bold">{config.bankName || "-"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Account Title</span>
                            <span className="font-bold">
                              {config.bankAccountTitle || "-"}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-500">Account / IBAN</span>
                            {config.bankIban || config.bankAccountNumber ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    "bank",
                                    config.bankIban || config.bankAccountNumber
                                  )
                                }
                                className="font-mono font-bold text-[#0b4635] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {config.bankIban || config.bankAccountNumber}
                                <Copy className="w-3.5 h-3.5" />
                                {copiedField === "bank" && (
                                  <span className="text-[10px] text-emerald-700">
                                    Copied
                                  </span>
                                )}
                              </button>
                            ) : (
                              <span className="text-amber-700 font-semibold">
                                Set account details in Admin Gateway Settings
                              </span>
                            )}
                          </div>
                          {config.bankInstructions && (
                            <p className="text-slate-600 pt-1 border-t border-emerald-950/10">
                              {config.bankInstructions}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Account Title</span>
                            <span className="font-bold">
                              {selectedGateway === "jazzcash"
                                ? config.jazzcashTitle
                                : config.easypaisaTitle}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-500">Wallet Number</span>
                            {(selectedGateway === "jazzcash"
                              ? config.jazzcashNumber
                              : config.easypaisaNumber) ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    "wallet",
                                    selectedGateway === "jazzcash"
                                      ? config.jazzcashNumber
                                      : config.easypaisaNumber
                                  )
                                }
                                className="font-mono font-bold text-[#0b4635] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {selectedGateway === "jazzcash"
                                  ? config.jazzcashNumber
                                  : config.easypaisaNumber}
                                <Copy className="w-3.5 h-3.5" />
                                {copiedField === "wallet" && (
                                  <span className="text-[10px] text-emerald-700">
                                    Copied
                                  </span>
                                )}
                              </button>
                            ) : (
                              <span className="text-amber-700 font-semibold">
                                Set wallet number in Admin Gateway Settings
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {checkout.verificationStatus === "Submitted" && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 flex items-center gap-2">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>
                          Verification submitted for TID{" "}
                          <strong className="font-mono">
                            {checkout.customerReference}
                          </strong>
                          . You can update the TID or receipt below if needed.
                        </span>
                      </div>
                    )}

                    <form onSubmit={handleProofSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">
                            Sender Account / Mobile Number
                          </label>
                          <input
                            type="text"
                            required
                            value={senderAccount}
                            onChange={(e) => setSenderAccount(e.target.value)}
                            placeholder="e.g. 03001234567 or Account Name"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b4635]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">
                            Transaction Reference / TID
                          </label>
                          <input
                            type="text"
                            required
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            placeholder="e.g. TID-99201841"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#0b4635]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          Payment Receipt Screenshot or PDF (Optional, max 4 MB)
                        </label>
                        <label className="flex items-center justify-between px-4 py-3 rounded-xl border border-dashed border-slate-300 hover:border-[#0b4635] cursor-pointer text-xs text-slate-600">
                          <span className="flex items-center gap-2">
                            <Upload className="w-4 h-4 text-[#0b4635]" />
                            {receiptFile
                              ? receiptFile.name
                              : "Upload receipt image (JPG, PNG, WEBP, PDF)"}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            onChange={(e) =>
                              setReceiptFile(e.target.files?.[0] || null)
                            }
                            className="hidden"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3.5 rounded-xl bg-[#0b4635] hover:bg-[#083326] text-white text-sm font-bold disabled:opacity-60 transition cursor-pointer"
                      >
                        {submitting
                          ? "Submitting Payment Proof..."
                          : "Submit Payment Confirmation for Verification"}
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
