import crypto from "node:crypto";
import { DEFAULT_PAYMENT_GATEWAY_SETTINGS, getDb } from "./db";

export type PaymentGatewaySettings = typeof DEFAULT_PAYMENT_GATEWAY_SETTINGS;

export async function getPaymentGatewayConfig(): Promise<PaymentGatewaySettings> {
  const db = await getDb();
  const row = await db.queryOne<{ value_json: unknown }>(
    `SELECT value_json FROM public.website_settings WHERE key = 'payment_gateway'`
  );

  if (!row) return DEFAULT_PAYMENT_GATEWAY_SETTINGS;
  try {
    const parsed =
      typeof row.value_json === "string"
        ? JSON.parse(row.value_json)
        : row.value_json;
    return {
      ...DEFAULT_PAYMENT_GATEWAY_SETTINGS,
      ...(typeof parsed === "object" && parsed !== null ? parsed : {}),
    };
  } catch {
    return DEFAULT_PAYMENT_GATEWAY_SETTINGS;
  }
}

export function getGatewayCapabilities() {
  return {
    stripeKeyConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    stripeWebhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    customWebhookConfigured: Boolean(process.env.PAYMENT_WEBHOOK_SECRET),
  };
}

/**
 * Verifies Stripe's `stripe-signature` header (`t=<ts>,v1=<hmac>`) using
 * constant-time comparison and a 5-minute replay tolerance window.
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const idx = kv.indexOf("=");
      if (idx === -1) return [kv.trim(), ""];
      return [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()];
    })
  );

  const timestamp = Number(parts.t);
  const v1 = parts.v1;
  if (!Number.isFinite(timestamp) || !v1) return false;

  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
  if (ageSec > 300) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(v1, "hex"),
      Buffer.from(expected, "hex")
    );
  } catch {
    return false;
  }
}

/**
 * Creates a PCI-compliant Stripe Hosted Checkout Session via Stripe's REST API
 * using server-side STRIPE_SECRET_KEY. Never collects or stores raw card numbers.
 */
export async function createStripeCheckoutSession(params: {
  amountPkr: number;
  itemTitle: string;
  referenceCode: string;
  bookingId: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ id: string; url: string } | { error: string }> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return {
      error:
        "Stripe Hosted Checkout requires STRIPE_SECRET_KEY in your server environment.",
    };
  }

  // Stripe treats PKR as zero-decimal? No, Stripe PKR uses paisa (2 decimal places -> * 100)
  const unitAmount = Math.max(100, Math.round(params.amountPkr * 100));
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", params.successUrl);
  form.set("cancel_url", params.cancelUrl);
  form.set("client_reference_id", params.referenceCode);
  form.set("customer_email", params.customerEmail);
  form.set("metadata[booking_id]", params.bookingId);
  form.set("metadata[reference_code]", params.referenceCode);
  form.set("line_items[0][price_data][currency]", "pkr");
  form.set("line_items[0][price_data][unit_amount]", String(unitAmount));
  form.set("line_items[0][price_data][product_data][name]", params.itemTitle);
  form.set(
    "line_items[0][price_data][product_data][description]",
    `ExploreGB Reservation ${params.referenceCode}`
  );
  form.set("line_items[0][quantity]", "1");

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  const data = (await res.json()) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.id || !data.url) {
    return { error: data.error?.message || "Stripe session creation failed." };
  }

  return { id: data.id, url: data.url };
}

export async function retrieveStripeCheckoutSession(sessionId: string): Promise<{
  ok: boolean;
  paymentStatus?: string;
  clientReferenceId?: string;
  paymentIntent?: string;
}> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || !sessionId) return { ok: false };

  const res = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
    }
  );
  if (!res.ok) return { ok: false };
  const data = (await res.json()) as {
    payment_status?: string;
    client_reference_id?: string;
    payment_intent?: string;
  };
  return {
    ok: true,
    paymentStatus: data.payment_status,
    clientReferenceId: data.client_reference_id,
    paymentIntent: data.payment_intent,
  };
}
