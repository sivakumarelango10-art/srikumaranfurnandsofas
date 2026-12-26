-- ============================================================================
-- Migration: 0003_rls_enable_and_policies.sql
-- Project:   Sri Kumaran Furn and Sofas
-- Purpose:   RBAC helper functions, privilege-escalation guards & RLS policies
--            for all 14 tables (least-privilege default-deny).
-- Status:    PREPARED ONLY — DO NOT RUN AGAINST LIVE/PRODUCTION SUPABASE YET
-- Notes:
--   - Anonymous visitors read ONLY published, non-deleted, public content.
--   - Enquiries are submitted exclusively through controlled server-side logic
--     (backend API using SUPABASE_SECRET_KEY / service_role after validation &
--     rate limiting). Anonymous & regular users have ZERO access to enquiries.
--   - Users can NEVER promote themselves to admin or super_admin.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- RBAC helper functions (SECURITY DEFINER with locked empty search_path)
-- Always read from public.profiles — NEVER trust editable user_metadata claims.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.profiles p
     WHERE p.id = auth.uid()
       AND p.is_active = true
       AND p.role IN ('admin', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.profiles p
     WHERE p.id = auth.uid()
       AND p.is_active = true
       AND p.role = 'super_admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- ----------------------------------------------------------------------------
-- Defense-in-depth trigger: block self-promotion on public.profiles
-- Only super_admin or privileged database role (service_role / postgres)
-- may change role or is_active.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active) THEN
    IF current_user NOT IN ('postgres', 'supabase_admin')
       AND v_jwt_role <> 'service_role'
       AND NOT public.is_super_admin() THEN
      RAISE EXCEPTION 'Insufficient privileges to modify role or active status'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_prevent_escalation
  BEFORE UPDATE OF role, is_active ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- ----------------------------------------------------------------------------
-- Provision safe default profile on Supabase Auth signup (role = 'user' ONLY)
-- Attach trigger on auth.users when connected to Supabase.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, is_active)
  VALUES (
    NEW.id,
    NEW.email,
    nullif(btrim(coalesce(NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    'user',
    true
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Uncomment when applying directly on Supabase (requires auth.users privilege):
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- Base table grants: revoke broad defaults, grant minimum required
-- (RLS further filters every row.)
-- ----------------------------------------------------------------------------
REVOKE ALL ON public.profiles, public.categories, public.products,
  public.product_images, public.materials, public.material_colors,
  public.material_images, public.product_materials, public.customer_projects,
  public.project_images, public.testimonials, public.enquiries,
  public.visualizer_models, public.site_settings
FROM anon, authenticated;

GRANT SELECT ON public.categories, public.products, public.product_images,
  public.materials, public.material_colors, public.material_images,
  public.product_materials, public.customer_projects, public.project_images,
  public.testimonials, public.visualizer_models, public.site_settings
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.products,
  public.product_images, public.materials, public.material_colors,
  public.material_images, public.product_materials, public.customer_projects,
  public.project_images, public.testimonials, public.visualizer_models
TO authenticated;

GRANT SELECT, UPDATE ON public.profiles, public.site_settings TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.enquiries TO authenticated;

-- ----------------------------------------------------------------------------
-- Enable Row Level Security on ALL 14 tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visualizer_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. profiles policies
-- ============================================================================
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

-- Regular users may update only their own non-privileged profile fields
-- (trigger trg_profiles_prevent_escalation blocks role / is_active changes)
CREATE POLICY profiles_update_own_safe
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Only super_admin may update another user's profile (e.g., role/is_active)
CREATE POLICY profiles_update_super_admin
  ON public.profiles FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- ============================================================================
-- 2. categories policies
-- ============================================================================
CREATE POLICY categories_public_read
  ON public.categories FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

CREATE POLICY categories_admin_select_all
  ON public.categories FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY categories_admin_insert
  ON public.categories FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY categories_admin_update
  ON public.categories FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY categories_admin_delete
  ON public.categories FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 3. products policies
-- ============================================================================
CREATE POLICY products_public_read
  ON public.products FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.categories c
       WHERE c.id = products.category_id
         AND c.status = 'published'
         AND c.deleted_at IS NULL
    )
  );

CREATE POLICY products_admin_select_all
  ON public.products FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY products_admin_insert
  ON public.products FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY products_admin_update
  ON public.products FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY products_admin_delete
  ON public.products FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 4. product_images policies
-- ============================================================================
CREATE POLICY product_images_public_read
  ON public.product_images FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM public.products p
       WHERE p.id = product_images.product_id
         AND p.status = 'published'
         AND p.deleted_at IS NULL
    )
  );

CREATE POLICY product_images_admin_select_all
  ON public.product_images FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY product_images_admin_insert
  ON public.product_images FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY product_images_admin_update
  ON public.product_images FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY product_images_admin_delete
  ON public.product_images FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 5. materials policies
-- ============================================================================
CREATE POLICY materials_public_read
  ON public.materials FOR SELECT TO anon, authenticated
  USING (status = 'published' AND is_active = true AND deleted_at IS NULL);

CREATE POLICY materials_admin_select_all
  ON public.materials FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY materials_admin_insert
  ON public.materials FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY materials_admin_update
  ON public.materials FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY materials_admin_delete
  ON public.materials FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 6. material_colors policies
-- ============================================================================
CREATE POLICY material_colors_public_read
  ON public.material_colors FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND is_available = true
    AND EXISTS (
      SELECT 1 FROM public.materials m
       WHERE m.id = material_colors.material_id
         AND m.status = 'published'
         AND m.is_active = true
         AND m.deleted_at IS NULL
    )
  );

CREATE POLICY material_colors_admin_select_all
  ON public.material_colors FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY material_colors_admin_insert
  ON public.material_colors FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY material_colors_admin_update
  ON public.material_colors FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY material_colors_admin_delete
  ON public.material_colors FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 7. material_images policies
-- ============================================================================
CREATE POLICY material_images_public_read
  ON public.material_images FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM public.materials m
       WHERE m.id = material_images.material_id
         AND m.status = 'published'
         AND m.is_active = true
         AND m.deleted_at IS NULL
    )
    AND (
      material_images.material_color_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.material_colors mc
         WHERE mc.id = material_images.material_color_id
           AND mc.status = 'published'
           AND mc.is_available = true
      )
    )
  );

CREATE POLICY material_images_admin_select_all
  ON public.material_images FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY material_images_admin_insert
  ON public.material_images FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY material_images_admin_update
  ON public.material_images FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY material_images_admin_delete
  ON public.material_images FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 8. product_materials policies
-- ============================================================================
CREATE POLICY product_materials_public_read
  ON public.product_materials FOR SELECT TO anon, authenticated
  USING (
    is_available = true
    AND EXISTS (
      SELECT 1 FROM public.products p
       WHERE p.id = product_materials.product_id
         AND p.status = 'published'
         AND p.deleted_at IS NULL
    )
    AND EXISTS (
      SELECT 1 FROM public.materials m
       WHERE m.id = product_materials.material_id
         AND m.status = 'published'
         AND m.is_active = true
         AND m.deleted_at IS NULL
    )
    AND (
      product_materials.material_color_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.material_colors mc
         WHERE mc.id = product_materials.material_color_id
           AND mc.status = 'published'
           AND mc.is_available = true
      )
    )
  );

CREATE POLICY product_materials_admin_select_all
  ON public.product_materials FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY product_materials_admin_insert
  ON public.product_materials FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY product_materials_admin_update
  ON public.product_materials FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY product_materials_admin_delete
  ON public.product_materials FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 9. customer_projects policies
-- ============================================================================
CREATE POLICY customer_projects_public_read
  ON public.customer_projects FOR SELECT TO anon, authenticated
  USING (status = 'published' AND deleted_at IS NULL);

CREATE POLICY customer_projects_admin_select_all
  ON public.customer_projects FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY customer_projects_admin_insert
  ON public.customer_projects FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY customer_projects_admin_update
  ON public.customer_projects FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY customer_projects_admin_delete
  ON public.customer_projects FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 10. project_images policies
-- ============================================================================
CREATE POLICY project_images_public_read
  ON public.project_images FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM public.customer_projects cp
       WHERE cp.id = project_images.project_id
         AND cp.status = 'published'
         AND cp.deleted_at IS NULL
    )
  );

CREATE POLICY project_images_admin_select_all
  ON public.project_images FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY project_images_admin_insert
  ON public.project_images FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY project_images_admin_update
  ON public.project_images FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY project_images_admin_delete
  ON public.project_images FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 11. testimonials policies
-- ============================================================================
CREATE POLICY testimonials_public_read
  ON public.testimonials FOR SELECT TO anon, authenticated
  USING (status = 'published' AND verified_consent = true);

CREATE POLICY testimonials_admin_select_all
  ON public.testimonials FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY testimonials_admin_insert
  ON public.testimonials FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY testimonials_admin_update
  ON public.testimonials FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY testimonials_admin_delete
  ON public.testimonials FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 12. enquiries policies
--     ZERO anon/regular-user SELECT/INSERT/UPDATE/DELETE policies!
--     Submissions go exclusively through the controlled backend API
--     (validates, sanitises, rate-limits, then inserts via service_role).
-- ============================================================================
CREATE POLICY enquiries_admin_select
  ON public.enquiries FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY enquiries_admin_update
  ON public.enquiries FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY enquiries_super_admin_delete
  ON public.enquiries FOR DELETE TO authenticated
  USING (public.is_super_admin());

-- ============================================================================
-- 13. visualizer_models policies
-- ============================================================================
CREATE POLICY visualizer_models_public_read
  ON public.visualizer_models FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND is_active = true
    AND EXISTS (
      SELECT 1 FROM public.products p
       WHERE p.id = visualizer_models.product_id
         AND p.status = 'published'
         AND p.deleted_at IS NULL
    )
  );

CREATE POLICY visualizer_models_admin_select_all
  ON public.visualizer_models FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY visualizer_models_admin_insert
  ON public.visualizer_models FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY visualizer_models_admin_update
  ON public.visualizer_models FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY visualizer_models_admin_delete
  ON public.visualizer_models FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 14. site_settings policies
-- ============================================================================
CREATE POLICY site_settings_public_read
  ON public.site_settings FOR SELECT TO anon, authenticated
  USING (is_public = true);

CREATE POLICY site_settings_admin_select_all
  ON public.site_settings FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY site_settings_admin_update
  ON public.site_settings FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
