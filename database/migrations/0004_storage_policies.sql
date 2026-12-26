-- ============================================================================
-- Migration: 0004_storage_policies.sql
-- Project:   Sri Kumaran Furn and Sofas
-- Purpose:   Supabase Storage buckets & RLS policies (5 planned buckets)
-- Status:    PREPARED ONLY — DO NOT RUN AGAINST LIVE/PRODUCTION SUPABASE YET
-- Buckets:
--   1. product-images     (public read for published objects / admin write)
--   2. material-textures  (public read for published objects / admin write)
--   3. customer-projects  (public read for published objects / admin write)
--   4. sofa-3d-models     (public read for published objects / admin write)
--   5. brand-assets       (public read for approved brand files / admin write)
-- Security Notes:
--   - All writes/updates/deletes restricted strictly to public.is_admin().
--   - IMPORTANT: On Supabase Storage, objects in `public = true` buckets are
--     readable via the `/object/public/` CDN URL regardless of SELECT RLS.
--     Therefore, store ONLY approved public/published files in these 5 public
--     buckets. Never upload confidential drafts or unapproved customer photos
--     into a public bucket — use a separate `public = false` staging bucket if
--     server-side draft previews are required.
--   - SVG uploads intentionally excluded from raster buckets to prevent stored XSS.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'product-images',
    'product-images',
    true,
    15728640, -- 15 MiB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'material-textures',
    'material-textures',
    true,
    15728640, -- 15 MiB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'customer-projects',
    'customer-projects',
    true,
    15728640, -- 15 MiB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'sofa-3d-models',
    'sofa-3d-models',
    true,
    52428800, -- 50 MiB (lower runtime budget enforced at API/upload layer)
    ARRAY['model/gltf-binary', 'application/octet-stream']
  ),
  (
    'brand-assets',
    'brand-assets',
    true,
    5242880, -- 5 MiB (strictly curated admin uploads; sanitised SVGs reviewed manually if ever added)
    ARRAY['image/png', 'image/webp', 'image/jpeg', 'image/avif']
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Public READ policies: published paths only (exclude drafts/ & private/)
-- ----------------------------------------------------------------------------
CREATE POLICY storage_public_read_published_assets
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (
    bucket_id IN (
      'product-images',
      'material-textures',
      'customer-projects',
      'sofa-3d-models',
      'brand-assets'
    )
    AND name NOT LIKE 'drafts/%'
    AND name NOT LIKE 'private/%'
    AND name NOT LIKE '%..%'
  );

-- ----------------------------------------------------------------------------
-- Admin READ policy: view all paths including drafts/ and originals/
-- ----------------------------------------------------------------------------
CREATE POLICY storage_admin_read_all_assets
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN (
      'product-images',
      'material-textures',
      'customer-projects',
      'sofa-3d-models',
      'brand-assets'
    )
    AND public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- Admin INSERT / UPDATE / DELETE policies (strictly least-privilege)
-- ----------------------------------------------------------------------------
CREATE POLICY storage_admin_insert_assets
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN (
      'product-images',
      'material-textures',
      'customer-projects',
      'sofa-3d-models',
      'brand-assets'
    )
    AND public.is_admin()
    AND name NOT LIKE '%..%'
  );

CREATE POLICY storage_admin_update_assets
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN (
      'product-images',
      'material-textures',
      'customer-projects',
      'sofa-3d-models',
      'brand-assets'
    )
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN (
      'product-images',
      'material-textures',
      'customer-projects',
      'sofa-3d-models',
      'brand-assets'
    )
    AND public.is_admin()
    AND name NOT LIKE '%..%'
  );

CREATE POLICY storage_admin_delete_assets
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN (
      'product-images',
      'material-textures',
      'customer-projects',
      'sofa-3d-models',
      'brand-assets'
    )
    AND public.is_admin()
  );
