# Database Schema & ER Diagram — Sri Kumaran Furn and Sofas

> **Target Engine:** PostgreSQL 15+ (Supabase compatible)
> **Total Core Tables:** 14 (`public` schema)
> **Source of Truth SQL:** [0001_initial_schema.sql](./migrations/0001_initial_schema.sql) · [0002_indexes_and_constraints.sql](./migrations/0002_indexes_and_constraints.sql) · [0003_rls_enable_and_policies.sql](./migrations/0003_rls_enable_and_policies.sql)
> **Critical Rule:** Zero binary images or 3D GLB files stored in PostgreSQL — metadata & Supabase Storage object paths only. Zero cart, checkout, payment, or order tables.

---

## Entity Relationship Diagram

```mermaid
erDiagram
    profiles ||--o{ categories : "audits"
    profiles ||--o{ products : "audits"
    profiles ||--o{ materials : "audits"
    profiles ||--o{ customer_projects : "audits"
    profiles ||--o{ testimonials : "audits"
    profiles ||--o{ enquiries : "assigned_to"
    profiles ||--o{ visualizer_models : "audits"
    profiles ||--o{ site_settings : "updates"

    categories ||--o{ products : "contains"
    products ||--o{ product_images : "has_images"
    products ||--o{ product_materials : "supports"
    products ||--o{ visualizer_models : "has_3d_versions"

    materials ||--o{ material_colors : "has_colors"
    materials ||--o{ material_images : "has_textures"
    material_colors ||--o{ material_images : "optional_color_img"
    materials ||--o{ product_materials : "mapped_to"
    material_colors ||--o{ product_materials : "optional_variant"

    categories ||--o{ customer_projects : "optional_category"
    products ||--o{ customer_projects : "optional_product"
    materials ||--o{ customer_projects : "optional_material"
    material_colors ||--o{ customer_projects : "optional_color"
    customer_projects ||--o{ project_images : "has_photos"
    customer_projects ||--o{ testimonials : "optional_project"

    products ||--o{ enquiries : "optional_product"
    materials ||--o{ enquiries : "optional_material"
    material_colors ||--o{ enquiries : "optional_color"
```

---

## Soft-Deletion Justification

| Soft Delete (`deleted_at`) Used? | Tables | Rationale |
| :---: | :--- | :--- |
| **Yes** | `categories`, `products`, `materials`, `customer_projects` | Preserves historical references from `enquiries`, `customer_projects`, and URL audit trails; allows restoring archived items without breaking FKs. Partial unique indexes let slugs be reused after soft-delete. |
| **No** (hard delete or `status = 'archived'` / `is_active = false`) | `profiles`, `product_images`, `material_colors`, `material_images`, `product_materials`, `project_images`, `testimonials`, `enquiries`, `visualizer_models`, `site_settings` | Join/media rows, child variants, and versioned 3D entries are cleaner without soft-delete complexity. `profiles` cascades from `auth.users`; `enquiries` retains rows via `enquiry_status` (only `super_admin` may delete). |

---

## Field-by-Field Table Specifications

### 1. `profiles`
- **Purpose:** Application user profiles linked 1:1 to `auth.users`; stores RBAC roles (`user`, `admin`, `super_admin`) and active flag.
- **Access:** `anon` = none · `authenticated` = `SELECT` own row, `UPDATE` own safe fields only (trigger blocks `role`/`is_active`!) · `admin` = `SELECT` all · `super_admin` = `UPDATE` roles/active status.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | — | PK, FK → `auth.users(id) ON DELETE CASCADE` |
| `full_name` | `text` | YES | `null` | `char_length <= 160` |
| `email` | `text` | YES | `null` | `char_length <= 320` |
| `role` | `text` | NO | `'user'` | CHECK `('user','admin','super_admin')`; escalation-guarded by trigger |
| `is_active` | `boolean` | NO | `true` | Escalation-guarded by trigger |
| `last_login_at` | `timestamptz` | YES | `null` | Optional sign-in timestamp |
| `created_at` | `timestamptz` | NO | `now()` | Audit |
| `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `idx_profiles_role_active (role, is_active)`.

### 2. `categories`
- **Purpose:** Extensible, admin-managed sofa categories (e.g., L-shaped, U-shaped, 2-seater, 3-seater, recliner, designer, custom). Availability is configurable per category.
- **Access:** Public (`anon`/`authenticated`) = `SELECT` where `status='published' AND deleted_at IS NULL` · Admin = full CRUD.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `name` | `text` | NO | — | Non-blank CHECK |
| `slug` | `text` | NO | — | Lowercase hyphen format; partial unique (`deleted_at IS NULL`) |
| `description` | `text` | YES | `null` | Customer-facing description |
| `cover_image_bucket` | `text` | YES | `'product-images'` | CHECK `('product-images','brand-assets')` |
| `cover_image_path` | `text` | YES | `null` | Storage object path |
| `cover_image_alt` | `text` | YES | `null` | Accessibility alt text |
| `availability_status` | `text` | NO | `'available'` | CHECK `('available','enquiry_only','unavailable')` |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `is_featured` | `boolean` | NO | `false` | Homepage highlight flag |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `seo_title`, `seo_description` | `text` | YES | `null` | Optional SEO metadata |
| `created_by`, `updated_by` | `uuid` | YES | `null` | FK → `profiles(id) ON DELETE SET NULL` |
| `deleted_at` | `timestamptz` | YES | `null` | Soft delete |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Maintained by trigger |

- **Indexes:** `uq_categories_slug_active`, `idx_categories_public_listing`, `idx_categories_featured`.

### 3. `products`
- **Purpose:** Ready-made and customised sofa models. No pricing, cart, checkout, or inventory-payment columns.
- **Access:** Public = `SELECT` where published, not deleted, and parent category published & not deleted · Admin = full CRUD.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `category_id` | `uuid` | NO | — | FK → `categories(id) ON DELETE RESTRICT` |
| `reference_code` | `text` | NO | — | 2–64 chars; partial unique (`deleted_at IS NULL`) |
| `name` | `text` | NO | — | Non-blank CHECK |
| `slug` | `text` | NO | — | Lowercase hyphen format; partial unique (`deleted_at IS NULL`) |
| `short_description`, `description` | `text` | YES | `null` | Editorial copy |
| `dimensions` | `jsonb` | YES | `null` | JSON object only; verified dimensions only |
| `specifications` | `jsonb` | YES | `null` | JSON object only; verified specs only |
| `configuration_options` | `jsonb` | YES | `null` | JSON object or array (e.g., seating layouts) |
| `is_customizable` | `boolean` | NO | `true` | Supports custom upholstery/sizing enquiry |
| `is_featured` | `boolean` | NO | `false` | Featured showcase flag |
| `featured_order`, `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `availability_status` | `text` | NO | `'available'` | CHECK `('available','enquiry_only','unavailable')` |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `seo_title`, `seo_description` | `text` | YES | `null` | Optional SEO |
| `created_by`, `updated_by` | `uuid` | YES | `null` | FK → `profiles(id) ON DELETE SET NULL` |
| `deleted_at` | `timestamptz` | YES | `null` | Soft delete |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `uq_products_slug_active`, `uq_products_reference_code_active`, `idx_products_category_id`, `idx_products_public_listing`, `idx_products_featured`, `idx_products_search_fts` (GIN full-text).

### 4. `product_images`
- **Purpose:** Ordered product photography metadata referencing `product-images` bucket.
- **Access:** Public = `SELECT` published images of published, non-deleted products · Admin = full CRUD.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `product_id` | `uuid` | NO | — | FK → `products(id) ON DELETE CASCADE` |
| `storage_bucket` | `text` | NO | `'product-images'` | CHECK `= 'product-images'` |
| `storage_path` | `text` | NO | — | Unique with bucket; non-blank |
| `optimized_path` | `text` | YES | `null` | WebP/AVIF derivative path |
| `alt_text` | `text` | NO | — | Required non-blank accessibility description |
| `width`, `height` | `integer` | YES | `null` | CHECK `> 0` when present |
| `mime_type` | `text` | NO | — | CHECK `image/jpeg`, `png`, `webp`, `avif` |
| `file_size_bytes` | `bigint` | NO | — | CHECK `1..15728640` (15 MiB) |
| `is_primary` | `boolean` | NO | `false` | Partial unique max 1 non-archived primary per product |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_by` | `uuid` | YES | `null` | FK → `profiles(id) ON DELETE SET NULL` |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `idx_product_images_product_sort`, `uq_product_images_storage_path`, `uq_product_images_one_primary`.

### 5. `materials`
- **Purpose:** Upholstery material catalogue (velvet, chenille, bouclé, linen, leather, leatherette, suede, or admin-added).
- **Access:** Public = `SELECT` where `status='published' AND is_active=true AND deleted_at IS NULL` · Admin = full CRUD.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `name`, `material_type` | `text` | NO | — | Non-blank CHECK |
| `slug` | `text` | NO | — | Partial unique (`deleted_at IS NULL`) |
| `description`, `care_instructions` | `text` | YES | `null` | Material feel & verified care guidance |
| `pbr_tiling_scale` | `jsonb` | YES | `null` | JSON object (e.g., `{"u": 2, "v": 2}`) |
| `is_active` | `boolean` | NO | `true` | Admin availability switch |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_by`, `updated_by` | `uuid` | YES | `null` | FK → `profiles(id)` |
| `deleted_at` | `timestamptz` | YES | `null` | Soft delete |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `uq_materials_slug_active`, `idx_materials_public_listing`, `idx_materials_type`.

### 6. `material_colors`
- **Purpose:** Colour variants belonging to a material family.
- **Access:** Public = `SELECT` available, published colours whose parent material is active, published & non-deleted · Admin = full CRUD.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `material_id` | `uuid` | NO | — | FK → `materials(id) ON DELETE CASCADE` |
| `name`, `slug` | `text` | NO | — | Unique `(material_id, slug)` |
| `hex_code` | `text` | NO | — | CHECK `^#[0-9A-Fa-f]{6}$` |
| `color_code` | `text` | YES | `null` | Optional supplier/internal swatch code |
| `is_available` | `boolean` | NO | `true` | Configurable availability |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_by`, `updated_by` | `uuid` | YES | `null` | FK → `profiles(id)` |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `uq_material_colors_material_slug`, `idx_material_colors_material_sort`.

### 7. `material_images`
- **Purpose:** Physical sample swatch photos, macro close-ups, and optional PBR texture maps (`albedo`, `normal`, `roughness`, `ao`, `sheen`).
- **Access:** Public = `SELECT` published images whose parent material (and optional colour) are published & active · Admin = full CRUD.
- **Integrity Trigger:** `trg_material_images_color_match` verifies `material_color_id` belongs to `material_id`.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `material_id` | `uuid` | NO | — | FK → `materials(id) ON DELETE CASCADE` |
| `material_color_id` | `uuid` | YES | `null` | FK → `material_colors(id) ON DELETE CASCADE` |
| `storage_bucket` | `text` | NO | `'material-textures'` | CHECK `= 'material-textures'` |
| `storage_path`, `optimized_path` | `text` | NO/YES | —/`null` | Unique `(storage_bucket, storage_path)` |
| `image_role` | `text` | NO | `'swatch'` | CHECK `('swatch','closeup','pbr_albedo','pbr_normal','pbr_roughness','pbr_ao','pbr_sheen')` |
| `alt_text` | `text` | NO | — | Non-blank |
| `width`, `height` | `integer` | YES | `null` | CHECK `> 0` |
| `mime_type`, `file_size_bytes` | `text`/`bigint` | NO | — | Safe raster MIME; `1..15728640` |
| `is_primary` | `boolean` | NO | `false` | Max 1 primary per `(material, colour, role)` |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_by`, `created_at`, `updated_at` | `uuid`/`timestamptz` | YES/NO | —/`now()` | Audit |

- **Indexes:** `idx_material_images_material_role`, `idx_material_images_color_id`, `uq_material_images_storage_path`, `uq_material_images_one_primary_swatch`.

### 8. `product_materials`
- **Purpose:** Explicit compatibility matrix — defines **which** materials (and optional colour variants) apply to each sofa product. Never assumes every sofa supports every material/colour.
- **Access:** Public = `SELECT` available rows where product, material (and optional colour) are published & active · Admin = full CRUD.
- **Integrity Trigger:** `trg_product_materials_color_match` verifies `material_color_id` belongs to `material_id`.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `product_id` | `uuid` | NO | — | FK → `products(id) ON DELETE CASCADE` |
| `material_id` | `uuid` | NO | — | FK → `materials(id) ON DELETE RESTRICT` |
| `material_color_id` | `uuid` | YES | `null` | FK → `material_colors(id) ON DELETE RESTRICT` |
| `is_default` | `boolean` | NO | `false` | Partial unique max 1 default per product |
| `is_available` | `boolean` | NO | `true` | Compatibility toggle |
| `notes` | `text` | YES | `null` | Optional internal/display note |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `uq_product_materials_combo`, `idx_product_materials_product`, `idx_product_materials_material`, `idx_product_materials_color`, `uq_product_materials_one_default`.

### 9. `customer_projects`
- **Purpose:** "Our Creations" — genuine sofas manufactured/customised for real customers.
- **Access:** Public = `SELECT` where `status='published' AND deleted_at IS NULL` · Admin = full CRUD.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `title`, `slug` | `text` | NO | — | Non-blank title; partial unique slug |
| `category_id`, `product_id`, `material_id`, `material_color_id` | `uuid` | YES | `null` | Optional FKs (`ON DELETE SET NULL`) |
| `model_name_label`, `material_label`, `color_label` | `text` | YES | `null` | Optional display labels for custom one-off builds |
| `description` | `text` | YES | `null` | Factual project summary |
| `completion_date` | `date` | YES | `null` | Populate **only** when verified |
| `is_featured` | `boolean` | NO | `false` | Showcase highlight |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_by`, `updated_by`, `deleted_at`, `created_at`, `updated_at` | — | — | — | Audit + soft delete |

- **Indexes:** `uq_customer_projects_slug_active`, `idx_customer_projects_public_listing`, `idx_customer_projects_category_id`, `idx_customer_projects_product_id`, `idx_customer_projects_material_id`, `idx_customer_projects_featured`.

### 10. `project_images`
- **Purpose:** Real multi-angle photographs for `customer_projects` stored in `customer-projects` bucket.
- **Access:** Public = `SELECT` published images of published, non-deleted projects · Admin = full CRUD.
- **Columns & Indexes:** Mirrors `product_images` with `project_id` FK (`ON DELETE CASCADE`) and `storage_bucket = 'customer-projects'`.

### 11. `testimonials`
- **Purpose:** Genuine, consented customer reviews only.
- **Access:** Public = `SELECT` where `status='published' AND verified_consent=true` · Admin = full CRUD (DB prevents publishing without consent).

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `project_id` | `uuid` | YES | `null` | FK → `customer_projects(id) ON DELETE SET NULL` |
| `customer_display_name` | `text` | YES | `null` | Consented display name only |
| `quote` | `text` | NO | — | CHECK `char_length BETWEEN 5 AND 2000` |
| `verified_consent` | `boolean` | NO | `false` | CHECK: `status <> 'published' OR verified_consent = true` |
| `recorded_date` | `date` | YES | `null` | Optional verified date |
| `is_featured` | `boolean` | NO | `false` | Highlight toggle |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_by`, `updated_by`, `created_at`, `updated_at` | — | — | — | Audit |

- **Indexes:** `idx_testimonials_public_listing`, `idx_testimonials_project_id`.

### 12. `enquiries`
- **Purpose:** Private customer WhatsApp/manual enquiry records submitted **exclusively** through the controlled backend endpoint (`service_role` after validation + rate limiting).
- **Access:** `anon` = **NONE** · regular `authenticated` = **NONE** · `admin` = `SELECT`, `UPDATE` · `super_admin` = `DELETE`.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `product_id`, `material_id`, `material_color_id` | `uuid` | YES | `null` | Optional FKs (`ON DELETE SET NULL`) |
| `reference_code`, `category_name`, `model_name`, `material_name`, `color_name` | `text` | YES | `null` | Snapshot at enquiry time |
| `configuration_summary`, `source_path`, `admin_notes` | `text` | YES | `null` | Context & internal tracking |
| `product_url` | `text` | YES | `null` | CHECK `^https?://` when present |
| `customer_name`, `customer_phone`, `customer_message` | `text` | YES | `null` | Length-bounded (`160`, `32`, `1000`) |
| `enquiry_channel` | `text` | NO | `'whatsapp'` | CHECK `('whatsapp','manual')` |
| `enquiry_status` | `text` | NO | `'new'` | CHECK `('new','contacted','in_progress','closed','spam')` |
| `whatsapp_url_generated` | `boolean` | NO | `true` | Tracks click-to-chat handoff |
| `assigned_to` | `uuid` | YES | `null` | FK → `profiles(id) ON DELETE SET NULL` |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `idx_enquiries_status_created`, `idx_enquiries_product_id`, `idx_enquiries_assigned_to`, `idx_enquiries_reference_code`.

### 13. `visualizer_models`
- **Purpose:** Metadata & Supabase Storage paths for real GLB/glTF 3D sofa models (zero binary storage in Postgres).
- **Access:** Public = `SELECT` where `status='published' AND is_active=true` and parent product published & non-deleted · Admin = full CRUD.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `uuid` | NO | `gen_random_uuid()` | PK |
| `product_id` | `uuid` | NO | — | FK → `products(id) ON DELETE CASCADE` |
| `version` | `text` | NO | — | 1–32 chars; unique `(product_id, version)` |
| `storage_bucket` | `text` | NO | `'sofa-3d-models'` | CHECK `= 'sofa-3d-models'` |
| `glb_storage_path` | `text` | NO | — | Unique with bucket; non-blank |
| `fallback_image_bucket`, `fallback_image_path` | `text` | YES | `'product-images'`/`null` | Authentic 2D fallback photo |
| `file_size_bytes` | `bigint` | NO | — | CHECK `1..52428800` (50 MiB ceiling) |
| `triangle_count` | `integer` | YES | `null` | CHECK `> 0` when provided |
| `compression_type` | `text` | NO | `'none'` | CHECK `('none','draco','meshopt')` |
| `camera_config` | `jsonb` | NO | `'{}'` | JSON object (position/target/min/max distance) |
| `material_slots` | `jsonb` | NO | `'[]'` | JSON array defining GLB mesh slots |
| `is_active` | `boolean` | NO | `false` | Partial unique max 1 active published model per product |
| `status` | `text` | NO | `'draft'` | CHECK `('draft','published','archived')` |
| `sort_order` | `integer` | NO | `0` | CHECK `>= 0` |
| `created_by`, `updated_by`, `created_at`, `updated_at` | — | — | — | Audit |

- **Indexes:** `uq_visualizer_models_product_version`, `uq_visualizer_models_storage_path`, `uq_visualizer_models_one_active`, `idx_visualizer_models_public`.

### 14. `site_settings`
- **Purpose:** Key-value configurable website settings (brand copy, `business.established_year` & `business.tagline` pending `2000` vs `2018` confirmation, configurable WhatsApp number, colour disclaimer, public contact info). **Never store secrets or API keys here.**
- **Access:** Public = `SELECT` where `is_public=true` · Admin = `SELECT`, `UPDATE`.

| Column | Type | Null | Default | Constraints / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `key` | `text` | NO | — | PK; CHECK `^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*$` |
| `value` | `jsonb` | NO | — | Schema-validated by backend per key |
| `description` | `text` | YES | `null` | Internal admin hint |
| `is_public` | `boolean` | NO | `false` | Must be explicitly `true` for public exposure |
| `updated_by` | `uuid` | YES | `null` | FK → `profiles(id) ON DELETE SET NULL` |
| `created_at`, `updated_at` | `timestamptz` | NO | `now()` | Trigger maintained |

- **Indexes:** `idx_site_settings_public`.
