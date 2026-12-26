-- ============================================================================
-- File:    database/tests/schema_and_rls_tests.sql
-- Purpose: Isolated local/dev transactional test suite for schema integrity,
--          CHECK constraints, triggers, and RLS enforcement.
-- Usage:   Run ONLY against an isolated local/staging Supabase database AFTER
--          applying 0001..0004 and seeds/dev_seed.sql. Rolls back all changes.
-- ============================================================================

BEGIN;

-- 1. Confirm all 14 application tables exist and have RLS enabled
DO $$
DECLARE
  v_expected text[] := ARRAY[
    'profiles','categories','products','product_images','materials',
    'material_colors','material_images','product_materials','customer_projects',
    'project_images','testimonials','enquiries','visualizer_models','site_settings'
  ];
  v_tbl text;
  v_rls boolean;
BEGIN
  FOREACH v_tbl IN ARRAY v_expected LOOP
    SELECT c.relrowsecurity
      INTO v_rls
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = v_tbl;

    IF v_rls IS NULL THEN
      RAISE EXCEPTION 'FAIL: Missing table public.%', v_tbl;
    END IF;
    IF NOT v_rls THEN
      RAISE EXCEPTION 'FAIL: RLS is NOT enabled on public.%', v_tbl;
    END IF;
  END LOOP;
  RAISE NOTICE 'PASS: All 14 tables exist with RLS enabled.';
END $$;

-- 2. Confirm CHECK constraint rejects invalid hex_code
DO $$
BEGIN
  INSERT INTO public.material_colors (material_id, name, slug, hex_code)
  VALUES ('30000000-0000-4000-8000-000000000001', 'Bad Hex', 'bad-hex', 'not-a-hex');
  RAISE EXCEPTION 'FAIL: Invalid hex_code was allowed';
EXCEPTION
  WHEN check_violation THEN
    RAISE NOTICE 'PASS: Invalid hex_code rejected by CHECK constraint.';
END $$;

-- 3. Confirm testimonial cannot be published without verified_consent = true
DO $$
BEGIN
  INSERT INTO public.testimonials (quote, verified_consent, status)
  VALUES ('Test unconsented review quote.', false, 'published');
  RAISE EXCEPTION 'FAIL: Unconsented testimonial was published';
EXCEPTION
  WHEN check_violation THEN
    RAISE NOTICE 'PASS: Unconsented testimonial publish rejected.';
END $$;

-- 4. Confirm cross-table colour/material mismatch trigger blocks invalid pair
DO $$
BEGIN
  INSERT INTO public.product_materials (product_id, material_id, material_color_id)
  VALUES (
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000002', -- Linen
    '40000000-0000-4000-8000-000000000001'  -- Velvet colour (mismatch!)
  );
  RAISE EXCEPTION 'FAIL: Mismatched material/color combo was allowed';
EXCEPTION
  WHEN check_violation THEN
    RAISE NOTICE 'PASS: Mismatched material/color rejected by trigger.';
END $$;

-- 5. Confirm anonymous role sees ONLY published categories/products & zero private data
SET LOCAL ROLE anon;

DO $$
DECLARE
  v_draft_cats integer;
  v_draft_prods integer;
  v_priv_settings integer;
BEGIN
  SELECT count(*) INTO v_draft_cats FROM public.categories WHERE status <> 'published';
  IF v_draft_cats > 0 THEN
    RAISE EXCEPTION 'FAIL: anon could read % draft categories', v_draft_cats;
  END IF;

  SELECT count(*) INTO v_draft_prods FROM public.products WHERE status <> 'published';
  IF v_draft_prods > 0 THEN
    RAISE EXCEPTION 'FAIL: anon could read % draft products', v_draft_prods;
  END IF;

  SELECT count(*) INTO v_priv_settings FROM public.site_settings WHERE is_public = false;
  IF v_priv_settings > 0 THEN
    RAISE EXCEPTION 'FAIL: anon could read % private site_settings', v_priv_settings;
  END IF;

  RAISE NOTICE 'PASS: anon read policies hide drafts and private site_settings.';
END $$;

-- 6. Confirm anonymous role CANNOT read or insert enquiries
DO $$
BEGIN
  PERFORM 1 FROM public.enquiries LIMIT 1;
  RAISE EXCEPTION 'FAIL: anon was permitted to SELECT enquiries';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: anon blocked from reading enquiries.';
END $$;

DO $$
BEGIN
  INSERT INTO public.enquiries (customer_message) VALUES ('direct anon insert');
  RAISE EXCEPTION 'FAIL: anon was permitted to INSERT enquiries directly';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: anon blocked from direct INSERT into enquiries.';
END $$;

-- 7. Confirm anonymous role CANNOT insert categories
DO $$
BEGIN
  INSERT INTO public.categories (name, slug, status) VALUES ('Hacked', 'hacked', 'published');
  RAISE EXCEPTION 'FAIL: anon was permitted to INSERT categories';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: anon blocked from writing categories.';
END $$;

RESET ROLE;

-- 8. Privilege-escalation test for non-admin authenticated user
--    (Requires a local auth.users fixture row; uncomment when running inside local Supabase Auth stack)
/*
INSERT INTO auth.users (id, email) VALUES ('90000000-0000-4000-8000-000000000001', 'user@example.invalid');
INSERT INTO public.profiles (id, email, role, is_active)
VALUES ('90000000-0000-4000-8000-000000000001', 'user@example.invalid', 'user', true);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '90000000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

DO $$
BEGIN
  UPDATE public.profiles SET role = 'admin' WHERE id = '90000000-0000-4000-8000-000000000001';
  RAISE EXCEPTION 'FAIL: regular user self-promoted to admin';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: profile privilege escalation blocked.';
END $$;

RESET ROLE;
*/

ROLLBACK;
