import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordAuditLog, requireAdmin } from "@/lib/auth";
import { sanitizeText } from "@/lib/security";
import {
  getGatewayCapabilities,
  getPaymentGatewayConfig,
} from "@/lib/payments";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "payments:read");
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    config: await getPaymentGatewayConfig(),
    capabilities: getGatewayCapabilities(),
  });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request, "payments:write");
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const current = await getPaymentGatewayConfig();
  const s = (k: string, max = 160) =>
    body[k] !== undefined
      ? sanitizeText(body[k], max)
      : String((current as Record<string, unknown>)[k] ?? "");

  const b = (k: string) =>
    body[k] !== undefined
      ? Boolean(body[k])
      : Boolean((current as Record<string, unknown>)[k]);

  const taxRaw =
    body.taxPercent !== undefined ? Number(body.taxPercent) : current.taxPercent;

  const updated = {
    currency: "PKR",
    stripeEnabled: b("stripeEnabled"),
    bankTransferEnabled: b("bankTransferEnabled"),
    bankName: s("bankName", 120),
    bankAccountTitle: s("bankAccountTitle", 120),
    bankAccountNumber: s("bankAccountNumber", 80),
    bankIban: s("bankIban", 60),
    bankInstructions: s("bankInstructions", 500),
    jazzcashEnabled: b("jazzcashEnabled"),
    jazzcashTitle: s("jazzcashTitle", 120),
    jazzcashNumber: s("jazzcashNumber", 40),
    easypaisaEnabled: b("easypaisaEnabled"),
    easypaisaTitle: s("easypaisaTitle", 120),
    easypaisaNumber: s("easypaisaNumber", 40),
    payOnArrivalEnabled: b("payOnArrivalEnabled"),
    taxPercent: Number.isFinite(taxRaw) ? Math.min(Math.max(taxRaw, 0), 30) : 0,
  };

  const db = await getDb();
  const now = new Date().toISOString();
  await db.execute(
    `
    INSERT INTO public.website_settings (key, value_json, updated_at)
    VALUES ('payment_gateway', $1::jsonb, $2)
    ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at
  `,
    [JSON.stringify(updated), now]
  );

  await recordAuditLog({
    adminId: auth.admin.id,
    adminEmail: auth.admin.email,
    action: "UPDATE_PAYMENT_GATEWAY_CONFIG",
    resourceType: "payment_gateway",
    resourceId: "payment_gateway",
    details: {
      stripeEnabled: updated.stripeEnabled,
      bankTransferEnabled: updated.bankTransferEnabled,
      jazzcashEnabled: updated.jazzcashEnabled,
      easypaisaEnabled: updated.easypaisaEnabled,
      payOnArrivalEnabled: updated.payOnArrivalEnabled,
    },
    request,
  });

  return NextResponse.json({
    ok: true,
    config: updated,
    capabilities: getGatewayCapabilities(),
  });
}
