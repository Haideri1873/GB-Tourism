-- ============================================================================
-- ExploreGB — Supabase Storage Bucket Configuration (Phase 1 Staging)
-- Target Buckets:
--   1. exploregb-media    (public images / uploaded editorial assets, max 5 MB)
--   2. exploregb-receipts (strictly private payment proof receipts, max 4 MB)
-- NOTE: Staging SQL — apply in Supabase SQL Editor during Phase 2 provisioning.
-- ============================================================================

-- 1. Create / Reconcile Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exploregb-media',
  'exploregb-media',
  TRUE,
  5242880, -- 5 MB (matches MAX_UPLOAD_BYTES in src/app/api/admin/media/route.ts)
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exploregb-receipts',
  'exploregb-receipts',
  FALSE, -- Private bucket: never publicly browseable; served via short-lived signed URLs to verified admins
  4194304, -- 4 MB (matches MAX_RECEIPT_BYTES in src/app/api/payments/submit-proof/route.ts)
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Object RLS Policies
-- Public read-only access for exploregb-media objects
DROP POLICY IF EXISTS "Public read exploregb-media" ON storage.objects;
CREATE POLICY "Public read exploregb-media"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'exploregb-media');

-- Server-only uploads/deletes on exploregb-media (enforced via API route + service_role after magic-byte validation)
DROP POLICY IF EXISTS "Service role manage exploregb-media" ON storage.objects;
CREATE POLICY "Service role manage exploregb-media"
  ON storage.objects FOR ALL TO service_role
  USING (bucket_id = 'exploregb-media')
  WITH CHECK (bucket_id = 'exploregb-media');

-- Private server-only read/write/delete on exploregb-receipts
-- Zero public or authenticated client policies: all proof uploads go through
-- /api/payments/submit-proof (with rate limit + magic-byte inspection) using service_role,
-- and verified admins inspect proofs via short-lived createSignedUrl().
DROP POLICY IF EXISTS "Service role manage exploregb-receipts" ON storage.objects;
CREATE POLICY "Service role manage exploregb-receipts"
  ON storage.objects FOR ALL TO service_role
  USING (bucket_id = 'exploregb-receipts')
  WITH CHECK (bucket_id = 'exploregb-receipts');
