import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const globalForSupabase = globalThis as {
  __exploregb_supabase?: SupabaseClient;
};

export function getMediaBucketName(): string {
  return process.env.SUPABASE_MEDIA_BUCKET?.trim() || "exploregb-media";
}

export function getReceiptsBucketName(): string {
  return process.env.SUPABASE_RECEIPTS_BUCKET?.trim() || "exploregb-receipts";
}

export function isSupabaseStorageConfigured(): boolean {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(url && serviceKey);
}

export function getSupabaseAdmin(): SupabaseClient {
  if (globalForSupabase.__exploregb_supabase) {
    return globalForSupabase.__exploregb_supabase;
  }

  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!url || !serviceKey) {
    throw new Error(
      "Supabase Storage is not configured. Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const client = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  globalForSupabase.__exploregb_supabase = client;
  return client;
}
