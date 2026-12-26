-- ============================================================================
-- Migration: 0001_initial_schema.sql
-- Project:   Sri Kumaran Furn and Sofas
-- Purpose:   Initial PostgreSQL / Supabase-compatible schema (14 core tables)
-- Status:    PREPARED ONLY — DO NOT RUN AGAINST LIVE/PRODUCTION SUPABASE YET
-- Notes:
--   - UUID primary keys generated via pgcrypto's gen_random_uuid().
--   - File binaries (images, textures, 3D GLB/glTF) are NEVER stored in Postgres;
--     only metadata and Supabase Storage object paths are stored.
--   - Non-e-commerce business model: zero cart, checkout, payment, or order tables.
--   - Established year & tagline are stored in site_settings (configurable) so
--     the 2000 vs 2018 discrepancy can be confirmed with the business owners.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared trigger helper: maintain updated_at timestamp
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles
--    Application profile linked 1:1 with Supabase auth.users.
--    Default role is strictly least-privilege ('user').
--    Privilege-escalation guard trigger is installed in 0003_rls_enable_and_policies.sql.
-- ----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name text,
  email text,
  role text NOT NULL DEFAULT 'user',
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_role_check CHECK (role IN ('user', 'admin', 'super_admin')),
  CONSTRAINT profiles_email_length_check CHECK (email IS NULL OR char_length(email) <= 320),
  CONSTRAINT profiles_full_name_length_check CHECK (full_name IS NULL OR char_length(full_name) <= 160)
);

CREATE TRIGGER trg_profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. categories
--    Extensible sofa categories (availability & publish state configurable).
-- ----------------------------------------------------------------------------
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  cover_image_bucket text DEFAULT 'product-images',
  cover_image_path text,
  cover_image_alt text,
  availability_status text NOT NULL DEFAULT 'available',
  status text NOT NULL DEFAULT 'draft',
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  seo_title text,
  seo_description text,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT categories_name_not_blank CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT categories_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT categories_cover_bucket_check CHECK (
    cover_image_bucket IS NULL OR cover_image_bucket IN ('product-images', 'brand-assets')
  ),
  CONSTRAINT categories_availability_check CHECK (
    availability_status IN ('available', 'enquiry_only', 'unavailable')
  ),
  CONSTRAINT categories_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT categories_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_categories_set_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. products
--    Ready-made & customisable sofa models (no pricing/cart/checkout columns).
-- ----------------------------------------------------------------------------
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories (id) ON DELETE RESTRICT,
  reference_code text NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  short_description text,
  description text,
  dimensions jsonb,
  specifications jsonb,
  configuration_options jsonb,
  is_customizable boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  featured_order integer NOT NULL DEFAULT 0,
  availability_status text NOT NULL DEFAULT 'available',
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  seo_title text,
  seo_description text,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT products_name_not_blank CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT products_ref_code_not_blank CHECK (char_length(btrim(reference_code)) BETWEEN 2 AND 64),
  CONSTRAINT products_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT products_dimensions_object CHECK (dimensions IS NULL OR jsonb_typeof(dimensions) = 'object'),
  CONSTRAINT products_specs_object CHECK (specifications IS NULL OR jsonb_typeof(specifications) = 'object'),
  CONSTRAINT products_config_opts_valid CHECK (
    configuration_options IS NULL OR jsonb_typeof(configuration_options) IN ('object', 'array')
  ),
  CONSTRAINT products_availability_check CHECK (
    availability_status IN ('available', 'enquiry_only', 'unavailable')
  ),
  CONSTRAINT products_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT products_featured_order_check CHECK (featured_order >= 0),
  CONSTRAINT products_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_products_set_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. product_images
--    Image metadata & Supabase Storage paths for sofa products.
-- ----------------------------------------------------------------------------
CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  storage_bucket text NOT NULL DEFAULT 'product-images',
  storage_path text NOT NULL,
  optimized_path text,
  alt_text text NOT NULL,
  width integer,
  height integer,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_images_bucket_check CHECK (storage_bucket = 'product-images'),
  CONSTRAINT product_images_path_not_blank CHECK (char_length(btrim(storage_path)) > 0),
  CONSTRAINT product_images_alt_not_blank CHECK (char_length(btrim(alt_text)) > 0),
  CONSTRAINT product_images_dimensions_check CHECK (
    (width IS NULL OR width > 0) AND (height IS NULL OR height > 0)
  ),
  CONSTRAINT product_images_mime_check CHECK (
    mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif')
  ),
  CONSTRAINT product_images_size_check CHECK (file_size_bytes > 0 AND file_size_bytes <= 15728640),
  CONSTRAINT product_images_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT product_images_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_product_images_set_updated_at
  BEFORE UPDATE ON public.product_images
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. materials
--    Upholstery fabric & material catalogue (velvet, chenille, bouclé, etc.).
-- ----------------------------------------------------------------------------
CREATE TABLE public.materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL,
  material_type text NOT NULL,
  description text,
  care_instructions text,
  pbr_tiling_scale jsonb,
  is_active boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT materials_name_not_blank CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT materials_type_not_blank CHECK (char_length(btrim(material_type)) > 0),
  CONSTRAINT materials_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT materials_pbr_tiling_object CHECK (
    pbr_tiling_scale IS NULL OR jsonb_typeof(pbr_tiling_scale) = 'object'
  ),
  CONSTRAINT materials_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT materials_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_materials_set_updated_at
  BEFORE UPDATE ON public.materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. material_colors
--    Available colour variants belonging to a specific material.
-- ----------------------------------------------------------------------------
CREATE TABLE public.material_colors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid NOT NULL REFERENCES public.materials (id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  hex_code text NOT NULL,
  color_code text,
  is_available boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT material_colors_name_not_blank CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT material_colors_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT material_colors_hex_format CHECK (hex_code ~ '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT material_colors_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT material_colors_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_material_colors_set_updated_at
  BEFORE UPDATE ON public.material_colors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. material_images
--    Authentic fabric swatches, macro close-ups, and optional PBR texture maps.
-- ----------------------------------------------------------------------------
CREATE TABLE public.material_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid NOT NULL REFERENCES public.materials (id) ON DELETE CASCADE,
  material_color_id uuid REFERENCES public.material_colors (id) ON DELETE CASCADE,
  storage_bucket text NOT NULL DEFAULT 'material-textures',
  storage_path text NOT NULL,
  optimized_path text,
  image_role text NOT NULL DEFAULT 'swatch',
  alt_text text NOT NULL,
  width integer,
  height integer,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT material_images_bucket_check CHECK (storage_bucket = 'material-textures'),
  CONSTRAINT material_images_path_not_blank CHECK (char_length(btrim(storage_path)) > 0),
  CONSTRAINT material_images_alt_not_blank CHECK (char_length(btrim(alt_text)) > 0),
  CONSTRAINT material_images_role_check CHECK (
    image_role IN ('swatch', 'closeup', 'pbr_albedo', 'pbr_normal', 'pbr_roughness', 'pbr_ao', 'pbr_sheen')
  ),
  CONSTRAINT material_images_dimensions_check CHECK (
    (width IS NULL OR width > 0) AND (height IS NULL OR height > 0)
  ),
  CONSTRAINT material_images_mime_check CHECK (
    mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif')
  ),
  CONSTRAINT material_images_size_check CHECK (file_size_bytes > 0 AND file_size_bytes <= 15728640),
  CONSTRAINT material_images_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT material_images_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_material_images_set_updated_at
  BEFORE UPDATE ON public.material_images
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. product_materials
--    Compatibility mapping between products, materials & optional colour variants.
--    Ensures we never assume every sofa supports every material or colour.
-- ----------------------------------------------------------------------------
CREATE TABLE public.product_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  material_id uuid NOT NULL REFERENCES public.materials (id) ON DELETE RESTRICT,
  material_color_id uuid REFERENCES public.material_colors (id) ON DELETE RESTRICT,
  is_default boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  notes text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_materials_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_product_materials_set_updated_at
  BEFORE UPDATE ON public.product_materials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. customer_projects
--    "Our Creations" — genuine completed sofas manufactured for real customers.
-- ----------------------------------------------------------------------------
CREATE TABLE public.customer_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL,
  category_id uuid REFERENCES public.categories (id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products (id) ON DELETE SET NULL,
  model_name_label text,
  material_id uuid REFERENCES public.materials (id) ON DELETE SET NULL,
  material_label text,
  material_color_id uuid REFERENCES public.material_colors (id) ON DELETE SET NULL,
  color_label text,
  description text,
  completion_date date,
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_projects_title_not_blank CHECK (char_length(btrim(title)) > 0),
  CONSTRAINT customer_projects_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT customer_projects_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT customer_projects_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_customer_projects_set_updated_at
  BEFORE UPDATE ON public.customer_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. project_images
--     Ordered real photographs belonging to customer_projects.
-- ----------------------------------------------------------------------------
CREATE TABLE public.project_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.customer_projects (id) ON DELETE CASCADE,
  storage_bucket text NOT NULL DEFAULT 'customer-projects',
  storage_path text NOT NULL,
  optimized_path text,
  alt_text text NOT NULL,
  width integer,
  height integer,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_images_bucket_check CHECK (storage_bucket = 'customer-projects'),
  CONSTRAINT project_images_path_not_blank CHECK (char_length(btrim(storage_path)) > 0),
  CONSTRAINT project_images_alt_not_blank CHECK (char_length(btrim(alt_text)) > 0),
  CONSTRAINT project_images_dimensions_check CHECK (
    (width IS NULL OR width > 0) AND (height IS NULL OR height > 0)
  ),
  CONSTRAINT project_images_mime_check CHECK (
    mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif')
  ),
  CONSTRAINT project_images_size_check CHECK (file_size_bytes > 0 AND file_size_bytes <= 15728640),
  CONSTRAINT project_images_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT project_images_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_project_images_set_updated_at
  BEFORE UPDATE ON public.project_images
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. testimonials
--     Genuine, consented customer reviews only (enforced by CHECK constraint).
-- ----------------------------------------------------------------------------
CREATE TABLE public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.customer_projects (id) ON DELETE SET NULL,
  customer_display_name text,
  quote text NOT NULL,
  verified_consent boolean NOT NULL DEFAULT false,
  recorded_date date,
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT testimonials_quote_not_blank CHECK (char_length(btrim(quote)) BETWEEN 5 AND 2000),
  CONSTRAINT testimonials_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT testimonials_consent_required_to_publish CHECK (
    status <> 'published' OR verified_consent = true
  ),
  CONSTRAINT testimonials_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_testimonials_set_updated_at
  BEFORE UPDATE ON public.testimonials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 12. enquiries
--     Customer enquiries submitted strictly via controlled server-side endpoint.
--     Never exposed to anonymous or non-admin authenticated users.
-- ----------------------------------------------------------------------------
CREATE TABLE public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products (id) ON DELETE SET NULL,
  material_id uuid REFERENCES public.materials (id) ON DELETE SET NULL,
  material_color_id uuid REFERENCES public.material_colors (id) ON DELETE SET NULL,
  reference_code text,
  category_name text,
  model_name text,
  material_name text,
  color_name text,
  configuration_summary text,
  product_url text,
  customer_name text,
  customer_phone text,
  customer_message text,
  enquiry_channel text NOT NULL DEFAULT 'whatsapp',
  enquiry_status text NOT NULL DEFAULT 'new',
  whatsapp_url_generated boolean NOT NULL DEFAULT true,
  source_path text,
  admin_notes text,
  assigned_to uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT enquiries_channel_check CHECK (enquiry_channel IN ('whatsapp', 'manual')),
  CONSTRAINT enquiries_status_check CHECK (
    enquiry_status IN ('new', 'contacted', 'in_progress', 'closed', 'spam')
  ),
  CONSTRAINT enquiries_message_length_check CHECK (
    customer_message IS NULL OR char_length(customer_message) <= 1000
  ),
  CONSTRAINT enquiries_phone_length_check CHECK (
    customer_phone IS NULL OR char_length(customer_phone) <= 32
  ),
  CONSTRAINT enquiries_name_length_check CHECK (
    customer_name IS NULL OR char_length(customer_name) <= 160
  ),
  CONSTRAINT enquiries_product_url_scheme_check CHECK (
    product_url IS NULL OR product_url ~ '^https?://'
  )
);

CREATE TRIGGER trg_enquiries_set_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 13. visualizer_models
--     Metadata & Supabase Storage object paths for GLB/glTF 3D sofa models.
-- ----------------------------------------------------------------------------
CREATE TABLE public.visualizer_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  version text NOT NULL,
  storage_bucket text NOT NULL DEFAULT 'sofa-3d-models',
  glb_storage_path text NOT NULL,
  fallback_image_bucket text DEFAULT 'product-images',
  fallback_image_path text,
  file_size_bytes bigint NOT NULL,
  triangle_count integer,
  compression_type text NOT NULL DEFAULT 'none',
  camera_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  material_slots jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT visualizer_models_bucket_check CHECK (storage_bucket = 'sofa-3d-models'),
  CONSTRAINT visualizer_models_fallback_bucket_check CHECK (
    fallback_image_bucket IS NULL OR fallback_image_bucket IN ('product-images', 'brand-assets')
  ),
  CONSTRAINT visualizer_models_path_not_blank CHECK (char_length(btrim(glb_storage_path)) > 0),
  CONSTRAINT visualizer_models_version_not_blank CHECK (char_length(btrim(version)) BETWEEN 1 AND 32),
  CONSTRAINT visualizer_models_size_check CHECK (file_size_bytes > 0 AND file_size_bytes <= 52428800),
  CONSTRAINT visualizer_models_triangles_check CHECK (triangle_count IS NULL OR triangle_count > 0),
  CONSTRAINT visualizer_models_compression_check CHECK (
    compression_type IN ('none', 'draco', 'meshopt')
  ),
  CONSTRAINT visualizer_models_camera_object CHECK (jsonb_typeof(camera_config) = 'object'),
  CONSTRAINT visualizer_models_slots_array CHECK (jsonb_typeof(material_slots) = 'array'),
  CONSTRAINT visualizer_models_status_check CHECK (status IN ('draft', 'published', 'archived')),
  CONSTRAINT visualizer_models_sort_order_check CHECK (sort_order >= 0)
);

CREATE TRIGGER trg_visualizer_models_set_updated_at
  BEFORE UPDATE ON public.visualizer_models
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 14. site_settings
--     Key-value configuration table for editable public/private site settings.
--     NEVER store secrets, API keys, or passwords in this table.
-- ----------------------------------------------------------------------------
CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  is_public boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT site_settings_key_format CHECK (key ~ '^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$')
);

CREATE TRIGGER trg_site_settings_set_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Cross-table data integrity trigger:
-- Ensure material_color_id (when specified) belongs to the referenced material_id.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_material_color_matches_material()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_actual_material_id uuid;
BEGIN
  IF NEW.material_color_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT mc.material_id
    INTO v_actual_material_id
    FROM public.material_colors mc
   WHERE mc.id = NEW.material_color_id;

  IF v_actual_material_id IS NULL OR v_actual_material_id <> NEW.material_id THEN
    RAISE EXCEPTION 'material_color_id (%) does not belong to material_id (%)',
      NEW.material_color_id, NEW.material_id
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_material_images_color_match
  BEFORE INSERT OR UPDATE OF material_id, material_color_id ON public.material_images
  FOR EACH ROW EXECUTE FUNCTION public.enforce_material_color_matches_material();

CREATE TRIGGER trg_product_materials_color_match
  BEFORE INSERT OR UPDATE OF material_id, material_color_id ON public.product_materials
  FOR EACH ROW EXECUTE FUNCTION public.enforce_material_color_matches_material();
