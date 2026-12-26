-- ============================================================================
-- File:    database/seeds/dev_seed.sql
-- Purpose: SAFE DEVELOPMENT-ONLY SEED DATA (NOT FOR PRODUCTION!)
-- Rules:
--   - All rows are clearly prefixed with "DEV EXAMPLE" / "dev-example-".
--   - Zero fake customer names, zero fabricated testimonials, zero real phone
--     numbers, zero addresses, zero prices, and zero fake company statistics.
--   - Do NOT execute this file against production or live hosted Supabase.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- Site settings placeholders (values pending owner confirmation)
-- NOTE: Established year discrepancy flagged: 2000 (latest prompt) vs 2018 (prior docs).
-- ----------------------------------------------------------------------------
INSERT INTO public.site_settings (key, value, description, is_public)
VALUES
  (
    'business.name',
    '"Sri Kumaran Furn and Sofas"'::jsonb,
    'Confirmed official business name',
    true
  ),
  (
    'business.established_year',
    '"[CONFIRM: 2000 OR 2018]"'::jsonb,
    'PENDING OWNER CONFIRMATION — conflict between 2000 (backend prompt) and 2018 (earlier README)',
    false
  ),
  (
    'business.tagline',
    '"Crafting Comfort Since [CONFIRM: 2000 OR 2018]"'::jsonb,
    'PENDING OWNER CONFIRMATION alongside business.established_year',
    false
  ),
  (
    'business.type',
    '"Sofa manufacturing and customisation business (not a retail showroom)"'::jsonb,
    'Internal copy guardrail',
    false
  ),
  (
    'contact.whatsapp_number',
    '"[PLACEHOLDER_SET_IN_PROD]"'::jsonb,
    'Public WhatsApp click-to-chat number (digits only with country code). Replace before launch.',
    false
  ),
  (
    'ui.colour_disclaimer',
    '"On-screen fabric colours and 3D lighting previews are approximate. Actual upholstery appearance may vary slightly with lighting and display calibration."'::jsonb,
    'Displayed in Material Studio and 3D Visualiser',
    true
  )
ON CONFLICT (key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Example sofa categories (DEV ONLY — availability configurable)
-- ----------------------------------------------------------------------------
INSERT INTO public.categories (
  id, name, slug, description, availability_status, status, is_featured, sort_order
)
VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    '[DEV EXAMPLE] L-Shaped Sofas',
    'dev-example-l-shaped-sofas',
    'Development placeholder category for L-shaped sofa configurations.',
    'available',
    'published',
    true,
    1
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    '[DEV EXAMPLE] Three-Seater Sofas',
    'dev-example-three-seater-sofas',
    'Development placeholder category for three-seater sofa models.',
    'available',
    'published',
    true,
    2
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    '[DEV EXAMPLE] Custom Sofa Models',
    'dev-example-custom-sofa-models',
    'Development placeholder category for custom sofa enquiries.',
    'enquiry_only',
    'published',
    false,
    3
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    '[DEV EXAMPLE] Draft Category (Hidden)',
    'dev-example-draft-category',
    'Must NOT be visible to anonymous users (verifies RLS).',
    'unavailable',
    'draft',
    false,
    4
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Example sofa products (DEV ONLY — no prices or invented specs)
-- ----------------------------------------------------------------------------
INSERT INTO public.products (
  id, category_id, reference_code, name, slug, short_description,
  is_customizable, is_featured, featured_order, availability_status, status, sort_order
)
VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'DEV-L-001',
    '[DEV EXAMPLE] Modular L-Shape Model',
    'dev-example-modular-l-shape',
    'Placeholder model record for frontend/backend integration testing.',
    true,
    true,
    1,
    'available',
    'published',
    1
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    'DEV-3S-001',
    '[DEV EXAMPLE] Classic Three-Seater Model',
    'dev-example-classic-three-seater',
    'Placeholder three-seater record for API contract testing.',
    true,
    false,
    0,
    'enquiry_only',
    'published',
    2
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000002',
    'DEV-DRAFT-001',
    '[DEV EXAMPLE] Unpublished Draft Model',
    'dev-example-unpublished-draft',
    'Must NOT be visible to anonymous callers.',
    true,
    false,
    0,
    'unavailable',
    'draft',
    3
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Example materials (DEV ONLY)
-- ----------------------------------------------------------------------------
INSERT INTO public.materials (
  id, name, slug, material_type, description, is_active, status, sort_order
)
VALUES
  (
    '30000000-0000-4000-8000-000000000001',
    '[DEV EXAMPLE] Velvet',
    'dev-example-velvet',
    'velvet',
    'Development placeholder material entry for Material Studio testing.',
    true,
    'published',
    1
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    '[DEV EXAMPLE] Linen',
    'dev-example-linen',
    'linen',
    'Development placeholder woven fabric entry.',
    true,
    'published',
    2
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Example material colour variants (DEV ONLY)
-- ----------------------------------------------------------------------------
INSERT INTO public.material_colors (
  id, material_id, name, slug, hex_code, color_code, is_available, status, sort_order
)
VALUES
  (
    '40000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    '[DEV] Warm Taupe',
    'warm-taupe',
    '#8B7D6B',
    'DEV-VLV-01',
    true,
    'published',
    1
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000001',
    '[DEV] Deep Forest',
    'deep-forest',
    '#2E4035',
    'DEV-VLV-02',
    true,
    'published',
    2
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000002',
    '[DEV] Natural Sand',
    'natural-sand',
    '#C9BFA8',
    'DEV-LIN-01',
    true,
    'published',
    1
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Product-material compatibility (proves selective mapping, not all-to-all)
-- ----------------------------------------------------------------------------
INSERT INTO public.product_materials (
  id, product_id, material_id, material_color_id, is_default, is_available, sort_order
)
VALUES
  (
    '50000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    true,
    true,
    1
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000002',
    false,
    true,
    2
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000003',
    true,
    true,
    1
  )
ON CONFLICT (id) DO NOTHING;

-- NOTE: Intentionally NO fake customer_projects, NO fake testimonials,
-- NO fake enquiries, NO fake 3D GLB binaries, and NO fake admin accounts.

COMMIT;
