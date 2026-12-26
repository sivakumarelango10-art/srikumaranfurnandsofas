-- ============================================================================
-- Migration: 0002_indexes_and_constraints.sql
-- Project:   Sri Kumaran Furn and Sofas
-- Purpose:   Unique constraints, partial unique indexes & performance indexes
-- Status:    PREPARED ONLY — DO NOT RUN AGAINST LIVE/PRODUCTION SUPABASE YET
-- ============================================================================

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
CREATE INDEX idx_profiles_role_active
  ON public.profiles (role, is_active);

-- ----------------------------------------------------------------------------
-- categories
-- ----------------------------------------------------------------------------
-- Slug uniqueness scoped to non-deleted rows (allows archiving/soft-deleting & reusing)
CREATE UNIQUE INDEX uq_categories_slug_active
  ON public.categories (slug)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_categories_public_listing
  ON public.categories (status, availability_status, sort_order, name)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_categories_featured
  ON public.categories (sort_order)
  WHERE deleted_at IS NULL AND status = 'published' AND is_featured = true;

-- ----------------------------------------------------------------------------
-- products
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX uq_products_slug_active
  ON public.products (slug)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX uq_products_reference_code_active
  ON public.products (reference_code)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_products_category_id
  ON public.products (category_id);

CREATE INDEX idx_products_public_listing
  ON public.products (category_id, status, availability_status, sort_order, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_products_featured
  ON public.products (featured_order, sort_order)
  WHERE deleted_at IS NULL AND status = 'published' AND is_featured = true;

CREATE INDEX idx_products_search_fts
  ON public.products
  USING gin (to_tsvector('english', coalesce(name, '') || ' ' || coalesce(short_description, '') || ' ' || coalesce(reference_code, '')))
  WHERE deleted_at IS NULL;

-- ----------------------------------------------------------------------------
-- product_images
-- ----------------------------------------------------------------------------
CREATE INDEX idx_product_images_product_sort
  ON public.product_images (product_id, status, sort_order);

CREATE UNIQUE INDEX uq_product_images_storage_path
  ON public.product_images (storage_bucket, storage_path);

CREATE UNIQUE INDEX uq_product_images_one_primary
  ON public.product_images (product_id)
  WHERE is_primary = true AND status <> 'archived';

-- ----------------------------------------------------------------------------
-- materials
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX uq_materials_slug_active
  ON public.materials (slug)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_materials_public_listing
  ON public.materials (status, is_active, sort_order, name)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_materials_type
  ON public.materials (material_type)
  WHERE deleted_at IS NULL AND status = 'published' AND is_active = true;

-- ----------------------------------------------------------------------------
-- material_colors
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX uq_material_colors_material_slug
  ON public.material_colors (material_id, slug);

CREATE INDEX idx_material_colors_material_sort
  ON public.material_colors (material_id, status, is_available, sort_order);

-- ----------------------------------------------------------------------------
-- material_images
-- ----------------------------------------------------------------------------
CREATE INDEX idx_material_images_material_role
  ON public.material_images (material_id, image_role, sort_order);

CREATE INDEX idx_material_images_color_id
  ON public.material_images (material_color_id)
  WHERE material_color_id IS NOT NULL;

CREATE UNIQUE INDEX uq_material_images_storage_path
  ON public.material_images (storage_bucket, storage_path);

CREATE UNIQUE INDEX uq_material_images_one_primary_swatch
  ON public.material_images (material_id, coalesce(material_color_id, '00000000-0000-0000-0000-000000000000'::uuid), image_role)
  WHERE is_primary = true AND status <> 'archived';

-- ----------------------------------------------------------------------------
-- product_materials
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX uq_product_materials_combo
  ON public.product_materials (
    product_id,
    material_id,
    coalesce(material_color_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

CREATE INDEX idx_product_materials_product
  ON public.product_materials (product_id, is_available, sort_order);

CREATE INDEX idx_product_materials_material
  ON public.product_materials (material_id);

CREATE INDEX idx_product_materials_color
  ON public.product_materials (material_color_id)
  WHERE material_color_id IS NOT NULL;

CREATE UNIQUE INDEX uq_product_materials_one_default
  ON public.product_materials (product_id)
  WHERE is_default = true;

-- ----------------------------------------------------------------------------
-- customer_projects
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX uq_customer_projects_slug_active
  ON public.customer_projects (slug)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_customer_projects_public_listing
  ON public.customer_projects (status, sort_order, completion_date DESC NULLS LAST, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_customer_projects_category_id
  ON public.customer_projects (category_id)
  WHERE category_id IS NOT NULL;

CREATE INDEX idx_customer_projects_product_id
  ON public.customer_projects (product_id)
  WHERE product_id IS NOT NULL;

CREATE INDEX idx_customer_projects_material_id
  ON public.customer_projects (material_id)
  WHERE material_id IS NOT NULL;

CREATE INDEX idx_customer_projects_featured
  ON public.customer_projects (sort_order)
  WHERE deleted_at IS NULL AND status = 'published' AND is_featured = true;

-- ----------------------------------------------------------------------------
-- project_images
-- ----------------------------------------------------------------------------
CREATE INDEX idx_project_images_project_sort
  ON public.project_images (project_id, status, sort_order);

CREATE UNIQUE INDEX uq_project_images_storage_path
  ON public.project_images (storage_bucket, storage_path);

CREATE UNIQUE INDEX uq_project_images_one_primary
  ON public.project_images (project_id)
  WHERE is_primary = true AND status <> 'archived';

-- ----------------------------------------------------------------------------
-- testimonials
-- ----------------------------------------------------------------------------
CREATE INDEX idx_testimonials_public_listing
  ON public.testimonials (status, is_featured, sort_order, recorded_date DESC NULLS LAST)
  WHERE status = 'published' AND verified_consent = true;

CREATE INDEX idx_testimonials_project_id
  ON public.testimonials (project_id)
  WHERE project_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- enquiries
-- ----------------------------------------------------------------------------
CREATE INDEX idx_enquiries_status_created
  ON public.enquiries (enquiry_status, created_at DESC);

CREATE INDEX idx_enquiries_product_id
  ON public.enquiries (product_id)
  WHERE product_id IS NOT NULL;

CREATE INDEX idx_enquiries_assigned_to
  ON public.enquiries (assigned_to)
  WHERE assigned_to IS NOT NULL;

CREATE INDEX idx_enquiries_reference_code
  ON public.enquiries (reference_code)
  WHERE reference_code IS NOT NULL;

-- ----------------------------------------------------------------------------
-- visualizer_models
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX uq_visualizer_models_product_version
  ON public.visualizer_models (product_id, version);

CREATE UNIQUE INDEX uq_visualizer_models_storage_path
  ON public.visualizer_models (storage_bucket, glb_storage_path);

CREATE UNIQUE INDEX uq_visualizer_models_one_active
  ON public.visualizer_models (product_id)
  WHERE is_active = true AND status = 'published';

CREATE INDEX idx_visualizer_models_public
  ON public.visualizer_models (sort_order)
  WHERE is_active = true AND status = 'published';

-- ----------------------------------------------------------------------------
-- site_settings
-- ----------------------------------------------------------------------------
CREATE INDEX idx_site_settings_public
  ON public.site_settings (is_public)
  WHERE is_public = true;
