import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getMailCapabilities } from "@/lib/mailer";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "payments:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const logs = await db.query(
    `SELECT id, recipient_email, subject, template_type, related_ref, status, provider, error_message, created_at
     FROM public.email_logs
     ORDER BY created_at DESC
     LIMIT 80`
  );

  return NextResponse.json({
    emails: logs,
    capabilities: getMailCapabilities(),
  });
}
