# API & Database Contracts — Sri Kumaran Furn and Sofas

> **Canonical Sources of Truth (keep in lockstep):**
> - PostgreSQL Schema & ER Diagram: **[database/SCHEMA.md](../database/SCHEMA.md)**
> - SQL Migrations (`0001`–`0004`): **[database/migrations/](../database/migrations/)**
> - Storage Buckets & Policy Plan: **[database/STORAGE_POLICY_PLAN.md](../database/STORAGE_POLICY_PLAN.md)**
> - Shared TypeScript Interfaces: **[backend/src/types/database.ts](../backend/src/types/database.ts)** & **[backend/src/types/api.ts](../backend/src/types/api.ts)**
> - HTTP Router Implementation (stub mode): **[backend/src/routes/router.ts](../backend/src/routes/router.ts)**
>
> **Status:** Foundation prepared offline (`DATA_SOURCE=stub`) — **live Supabase is NOT yet connected.** Coordinate breaking changes between **Elango** (`frontend/`) and **Dhakshatha** (`backend/`, `database/`) before editing shared DTOs.

---

## 1. Contract Conventions

- **PostgreSQL:** `snake_case` tables/columns, UUID PKs (except `site_settings.key`), explicit CHECK constraints, least-privilege RLS on **all 14 tables**.
- **JSON API / TypeScript DTOs:** `camelCase` fields mapped strictly inside `backend/src/services/`.
- **Error Envelope:** Every non-2xx response returns `{ error: { code, message, fieldErrors?, requestId } }` — zero raw SQL or stack traces.
- **Pagination:** `?page=1&pageSize=12` (bounded `1..48`), returning `{ data: T[], meta: { page, pageSize, total, totalPages } }`.
- **Sorting:** Strict allowlist per endpoint (`sort_order`, `newest`, `name_asc`).
- **Non-e-commerce:** Zero cart, checkout, payment, or order endpoints/fields.

---

## 2. Database Table Summary (14 Core Tables)

Full column-by-column definitions, constraints, indexes, triggers, and Mermaid ER diagram live in **[database/SCHEMA.md](../database/SCHEMA.md)**.

| # | Table | Storage Bucket | Public Read? | Admin Write? |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `profiles` | — | No (own row only if authenticated) | Role changes: `super_admin` / server only |
| 2 | `categories` | `product-images` / `brand-assets` | Published & not soft-deleted | Yes |
| 3 | `products` | — | Published, not deleted, parent category published | Yes |
| 4 | `product_images` | `product-images` | Published & parent product published | Yes |
| 5 | `materials` | — | Published, active & not deleted | Yes |
| 6 | `material_colors` | — | Published, available & parent material active | Yes |
| 7 | `material_images` | `material-textures` | Published & parent material/color active | Yes |
| 8 | `product_materials` | — | Available & linked entities published/active | Yes |
| 9 | `customer_projects` | — | Published & not deleted | Yes |
| 10 | `project_images` | `customer-projects` | Published & parent project published | Yes |
| 11 | `testimonials` | — | Published **AND** `verified_consent = true` | Yes (consent required by CHECK) |
| 12 | `enquiries` | — | **NONE** (controlled `POST` endpoint only) | Read/update: admin · Delete: `super_admin` |
| 13 | `visualizer_models` | `sofa-3d-models` | Published, `is_active = true`, parent product published | Yes |
| 14 | `site_settings` | — | `is_public = true` keys only (**zero secrets**) | Update: admin |

---

## 3. API Endpoints (`/api/v1`) — Implemented in Stub Mode & Contract

Base local dev URL (offline stub): `http://127.0.0.1:4000/api/v1`

### 3.1 Public Endpoints

| Method | Endpoint | Auth | Query / Body | Response (`200` / `201`) | Validation & Notes |
| :---: | :--- | :---: | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | — | `{ data: { status, service, dataSource, supabaseConnected, environment } }` | Zero secrets or DB URLs |
| `GET` | `/api/v1/categories` | Public | `?includeUnavailable=false` | `{ data: CategoryDto[] }` | Published, non-deleted only |
| `GET` | `/api/v1/products` | Public | `?category=<slug>&featured=true&customizable=true&availability=...&q=...&sort=sort_order\|newest\|name_asc&page=1&pageSize=12` | `PaginatedResponse<ProductSummaryDto>` | Bounded `pageSize <= 48`; strict sort allowlist |
| `GET` | `/api/v1/products/:slug` | Public | — | `{ data: ProductDetailDto }` | `400` invalid slug, `404` missing/draft |
| `GET` | `/api/v1/materials` | Public | `?type=<materialType>` | `{ data: MaterialDto[] }` | Nested `colors[]` and `images[]` (swatch/closeup/PBR) |
| `GET` | `/api/v1/projects` | Public | `?categoryId=<uuid>&materialId=<uuid>&featured=true&page=1&pageSize=12` | `PaginatedResponse<CustomerProjectDto>` | "Our Creations" real projects only |
| `GET` | `/api/v1/testimonials` | Public | `?featured=true` | `{ data: TestimonialDto[] }` | Empty array if zero consented reviews |
| `GET` | `/api/v1/visualizer-models` | Public | — | `{ data: VisualizerModelDto[] }` | Active published GLB/glTF manifests only |
| `GET` | `/api/v1/site-settings` | Public | `?keys=business.name,ui.colour_disclaimer` | `{ data: PublicSiteSettingDto[] }` | `is_public = true` keys only |
| `POST` | `/api/v1/enquiries` | Public *(rate-limited)* | `CreateEnquiryRequest` | `201` `{ data: CreateEnquiryResponse }` | Validates UUIDs/paths/phone/message, enriches refs from DB, builds encoded `wa.me` URL (if configured), persists privately — **never exposes other enquiries** |

### 3.2 Protected Admin Endpoints (`Authorization: Bearer <supabase-jwt>`)

All `/api/v1/admin/*` endpoints fail closed (`503` when auth verifier is disconnected in offline stub, `401` missing/invalid token, `403` non-admin or inactive profile) and return `Cache-Control: no-store`.

| Method | Endpoint | Status | Notes |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/me` | Implemented (stub + Supabase verifier ready) | Returns verified `AuthUserContext` |
| `POST` | `/api/v1/admin/categories` | Implemented | Validates name/slug/enums |
| `POST` | `/api/v1/admin/product-materials` | Implemented | Verifies product, material, and material↔colour ownership |
| `POST` | `/api/v1/admin/testimonials` | Implemented | Rejects `status='published'` unless `verifiedConsent=true` |
| `GET` | `/api/v1/admin/enquiries` | Implemented | Paginated, optional `?status=` allowlist |
| `PATCH` | `/api/v1/admin/enquiries/:id` | Implemented | Status, notes, `assignedTo` UUID |
| `POST` | `/api/v1/admin/uploads/plan` | Implemented (offline plan; live signing disabled until connected) | Validates bucket, extension, MIME, size cap, UUID object path |
| `PATCH/DELETE` | Remaining CRUD for `products`, `categories`, `materials`, `material_colors`, `images`, `projects`, `visualizer_models`, `site_settings`, `testimonials` | **Planned (Phase 5–10 / Supabase connection)** | Complete once live non-prod Supabase is connected |

---

## 4. Shared Error Codes (`backend/src/types/api.ts`)

`VALIDATION_ERROR` (`400`) · `UNAUTHENTICATED` (`401`) · `FORBIDDEN` (`403`) · `NOT_FOUND` (`404`) · `CONFLICT` (`409`) · `PAYLOAD_TOO_LARGE` (`413`) · `UNSUPPORTED_MEDIA_TYPE` (`415`) · `RATE_LIMITED` (`429`) · `SERVICE_UNAVAILABLE` (`503`) · `INTERNAL_ERROR` (`500`).

---

## 5. Security & Contract Guarantees for Elango (`frontend/`)

- **Frontend never receives:** `SUPABASE_SECRET_KEY`, `DATABASE_URL`, admin secrets, or raw SQL errors.
- **Public-only frontend settings:** Only the backend base URL (plus any approved public Supabase Storage CDN base URL / public publishable key if later agreed).
- **WhatsApp flow:** Frontend displays `previewMessage` so the customer reviews and manually clicks `whatsappUrl` (`https://wa.me/<digits>?text=<encoded>`). If `whatsappUrl` is `null` (business number not yet configured), disable the external send button gracefully and display a neutral notice.
- **Approximate colour notice:** Render `ui.colour_disclaimer` from `/api/v1/site-settings` inside Material Studio and the 3D visualiser.
