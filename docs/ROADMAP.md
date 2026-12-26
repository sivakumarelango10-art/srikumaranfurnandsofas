# Implementation Roadmap — Sri Kumaran Furn and Sofas

> **Status Honesty Rule:** Do **not** mark any task or phase complete without verified evidence (merged PR, passing tests, or documented sign-off). Currently **no application code or Supabase setup exists**.
>
> **Parallel Track Rule:** Once Phase 1 locks the shared contracts (`src/types/` & `docs/API_AND_DATABASE_CONTRACTS.md`), **Elango** (`feature/elango-*`) and **Dhakshatha** (`feature/backend-*`) progress independently in parallel.
>
> **Related Docs:** [README.md](../README.md) · [TEAM_RESPONSIBILITIES.md](./TEAM_RESPONSIBILITIES.md) · [API_AND_DATABASE_CONTRACTS.md](./API_AND_DATABASE_CONTRACTS.md) · [TESTING_AND_SECURITY.md](./TESTING_AND_SECURITY.md)

---

## Roadmap Overview (Phases 0–12)

| Phase | Title | Status | Depends On | Primary Owners |
| :---: | :--- | :---: | :--- | :--- |
| **0** | Existing project audit and documentation | `IN PROGRESS` *(drafted; pending approval)* | — | Shared |
| **1** | Architecture and shared contracts | `NOT STARTED` | Phase 0 sign-off | Shared (lead: Dhakshatha) |
| **2** | Design system and project foundation | `NOT STARTED` | Phase 1 | Elango (design system) · Dhakshatha (repo/CI/env) |
| **3** | Backend and Supabase foundation | `NOT STARTED` | Phase 1 | Dhakshatha |
| **4** | Homepage and company pages | `NOT STARTED` | Phase 2 (+ Phase 3 content API for live data) | Elango · Dhakshatha (API) |
| **5** | Sofa catalogue and product details | `NOT STARTED` | Phase 2, 3 | Elango · Dhakshatha (APIs) |
| **6** | Fabric and Material Studio | `NOT STARTED` | Phase 2, 3 | Elango · Dhakshatha (APIs/Storage) |
| **7** | Completed customer project gallery ("Our Creations") & Testimonials | `NOT STARTED` | Phase 2, 3 | Elango · Dhakshatha (APIs/Storage) |
| **8** | 3D sofa visualiser | `NOT STARTED` | Phase 2, 3, 6 (+ owner 3D inputs `B6`) | Elango (R3F frontend) · Dhakshatha (asset/manifest API) |
| **9** | WhatsApp enquiry integration | `NOT STARTED` | Phase 5, 6, 8 (+ owner number `B2`) | Elango (UI) · Dhakshatha (builder/validation) |
| **10** | Admin dashboard | `NOT STARTED` | Phase 3–9 (+ `D5`, `B8`) | Elango (UI) · Dhakshatha (Auth/RBAC/RLS/APIs) |
| **11** | Security, testing and performance | `NOT STARTED` | Phases 4–10 | Shared (lead: Dhakshatha security/DB; Elango UI/CWV/a11y) |
| **12** | Production deployment | `NOT STARTED` | Phase 11 evidence + owner content sign-off | Dhakshatha (infra/deploy) · Elango (live QA) |

---

## Detailed Phase Breakdown

### Phase 0 — Existing Project Audit and Documentation
- **Status:** `IN PROGRESS` *(docs written; awaiting review, decision alignment & sign-off)*
- **Tasks:**
  - `P0.1` Inspect repository, Git history (`2a5dc90`), and existing `README.md` — *Drafted*
  - `P0.2` Produce restructured 7-document suite (`README.md` + 6 `docs/*.md` files) — *Drafted*
  - `P0.3` Joint review & sign-off by Elango and Dhakshatha — *Pending*
  - `P0.4` Initial owner alignment on business guardrails & pending inputs (`B1`–`B9`) — *Pending*
- **Completion Criteria:** Both developers approve all 7 docs and record sign-off in `README.md`.

### Phase 1 — Architecture and Shared Contracts
- **Status:** `NOT STARTED` | **Depends On:** Phase 0
- **Tasks:**
  - `P1.1` *(Both)* Resolve technical decisions `D1`–`D14` (versions, package manager, customer accounts `D2`, data access `D4`, admin UI `D5`, 3D compression `D6`, enquiry logging `D14`).
  - `P1.2` *(Dhakshatha)* Finalise ER design, exact SQL enums, Storage buckets, RLS rules, and `/api/v1/*` signatures.
  - `P1.3` *(Both)* Freeze initial `src/types/` contract spec (`domain.ts`, `api.ts`, `visualiser.ts`, `whatsapp.ts`).
  - `P1.4` *(Dhakshatha)* Define Blender export, UV, material-slot naming & asset-size spec (`docs/adr/` or addendum).
- **Completion Criteria:** Decisions logged (ADRs as needed), contracts approved by both developers, ready for parallel Phase 2/3 start.

### Phase 2 — Design System and Project Foundation
- **Status:** `NOT STARTED` | **Depends On:** Phase 1
- **Parallel Tracks:**
  - **Dhakshatha (`feature/backend-foundation`):** `P2.1` Create `develop` branch & GitHub protection rules; `P2.2` Scaffold Next.js/TS/ESLint/Vitest/Playwright config & `.env.example`; `P2.3` Configure CI pipeline checks (lint, type-check, unit test, build); `P2.4` Create `src/types/` baseline & typed env config helper.
  - **Elango (`feature/elango-design-system`):** `P2.5` Configure Tailwind design tokens (warm editorial palette, typography scale, restrained radii, spacing); `P2.6` Build base UI primitives (buttons, links, dividers, drawers, modals, skeletons, error boundary); `P2.7` Build Framer Motion wrappers + global `<MotionConfig reducedMotion="user">`; `P2.8` Prepare contract-accurate `src/mocks/` adapters for unblocked UI work.
- **Completion Criteria:** Clean `develop` build passing CI; zero template-like visuals; design tokens & reduced-motion verified in isolation.

### Phase 3 — Backend and Supabase Foundation
- **Status:** `NOT STARTED` | **Depends On:** Phase 1 *(runs in parallel with Phase 2/4 UI)*
- **Tasks (Dhakshatha — `feature/backend-supabase-core`):**
  - `P3.1` Provision local Supabase CLI + isolated dev/staging projects (`D3`).
  - `P3.2` Author initial SQL migrations for all tables, constraints, triggers & indexes (`supabase/migrations/`).
  - `P3.3` Implement `profiles`, `public.is_admin()`, RBAC & strict RLS policies on all 14 tables (migrations `0001`–`0003` prepared offline; execution pending local/staging Supabase).
  - `P3.4` Configure Storage buckets (`product-images`, `material-textures`, `customer-projects`, `sofa-3d-models`, `brand-assets`), CORS, cache headers & Storage RLS (`0004` prepared offline).
  - `P3.5` Create non-sensitive dev-only `supabase/seed.sql` (explicitly marked fixtures — never fake production claims).
  - `P3.6` Generate `src/types/database.types.ts` and implement server clients, validation helpers, error envelope & structured logger.
  - `P3.7` Write automated RLS/DB verification tests (anonymous cannot read drafts or mutate anything).
- **Completion Criteria:** Clean migration reset succeeds; generated types committed; RLS tests pass green against local/dev Supabase.

### Phase 4 — Homepage and Company Pages
- **Status:** `NOT STARTED` | **Depends On:** Phase 2 *(live data needs Phase 3)*
- **Parallel Tracks:**
  - **Dhakshatha:** `P4.1` Build `GET /api/v1/site-content` & public config repository (verified business info only, no showroom defaults).
  - **Elango:** `P4.2` Root layout, header, responsive navigation & footer; `P4.3` Premium editorial homepage (featured collections, Material Studio & 3D teasers, CTAs); `P4.4` About Us page (since 2018 — strictly factual, **no** manufacturing process section); `P4.5` Contact Information page (rendered cleanly from configurable owner data); `P4.6` Page transitions, scroll/reveal animations & responsive polish.
- **Completion Criteria:** All public shell pages load with zero CLS, pass keyboard/a11y checks, and contain zero unverified or prohibited claims.

### Phase 5 — Sofa Catalogue and Product Details
- **Status:** `NOT STARTED` | **Depends On:** Phase 2, Phase 3
- **Parallel Tracks:**
  - **Dhakshatha:** `P5.1` Build `GET /api/v1/categories`, `GET /api/v1/models` (filtering + bounded pagination), `GET /api/v1/models/:slug` with query index verification & unit tests.
  - **Elango:** `P5.2` Dynamic category navigation & catalogue hub (hiding/handling unavailable categories cleanly); `P5.3` Filterable sofa listing pages with skeletons & empty states; `P5.4` Sofa model detail pages (verified specs only, compatible material links, config summary); `P5.5` Responsive product photography gallery with smooth transitions & zoom.
- **Completion Criteria:** End-to-end catalogue reads work against dev Supabase; unavailable/empty states render cleanly; zero hardcoded production models.

### Phase 6 — Fabric and Material Studio
- **Status:** `NOT STARTED` | **Depends On:** Phase 2, Phase 3
- **Parallel Tracks:**
  - **Dhakshatha:** `P6.1` Build `GET /api/v1/materials` (variants, availability, optional PBR map metadata) + Storage verification for sample/close-up assets.
  - **Elango:** `P6.2` Dedicated Fabric & Material Studio page (velvet, chenille, bouclé, linen, leather, leatherette, suede & admin-defined); `P6.3` Animated texture & macro close-up inspection sliders/galleries; `P6.4` Interactive colour variant selector with availability handling & approximate-colour disclaimer.
- **Completion Criteria:** Smooth mobile touch sliders, accurate colour disclaimer visible, authentic-sample-ready media slots verified.

### Phase 7 — Completed Customer Project Gallery ("Our Creations") & Testimonials
- **Status:** `NOT STARTED` | **Depends On:** Phase 2, Phase 3
- **Parallel Tracks:**
  - **Dhakshatha:** `P7.1` Build `GET /api/v1/creations`, `/creations/:slug`, and `/testimonials` (DB-enforced `verified_consent = true`).
  - **Elango:** `P7.2` "Our Creations" responsive gallery (filters by category/material/featured, multi-photo aspect-ratio-safe grid); `P7.3` Full-screen image zoom lightbox (pinch-to-zoom, keyboard Escape/arrows); `P7.4` Genuine Customer Testimonials component (auto-hidden when zero verified reviews exist); `P7.5` Enquiry CTA linking project config into WhatsApp flow.
- **Completion Criteria:** Zero invented names/dates/testimonials; empty testimonials render gracefully with no placeholder quotes.

### Phase 8 — 3D Sofa Visualiser
- **Status:** `NOT STARTED` | **Depends On:** Phase 2, Phase 3, Phase 6 (+ owner priority models `B6`)
- **Parallel Tracks:**
  - **Dhakshatha:** `P8.1` Coordinate Blender preparation/optimisation for initial priority GLB models (`D6`); `P8.2` Upload/validate assets & PBR maps in `sofa-3d-models` / `material-textures` buckets with CORS + immutable caching; `P8.3` Wire `GET /api/v1/visualizer-models` live manifest API with `material_slots` metadata.
  - **Elango:** `P8.4` Dynamically import Three.js/R3F visualiser bundle (`ssr: false`); `P8.5` Implement orbit/bounded zoom camera, PBR material & colour switching by slot name, texture variation preview & reset; `P8.6` Implement GPU resource disposal, mobile DPR capping, loading progress bar & shareable query state (`D7`); `P8.7` Implement React Error Boundary + WebGL-unavailable/context-loss fallback to authentic 2D photos + approximate-colour notice.
- **Completion Criteria:** Real-time 3D verified on desktop & mid-range mobile; zero 3D bytes loaded on homepage/catalogue; fallback tested cleanly.

### Phase 9 — WhatsApp Enquiry Integration
- **Status:** `NOT STARTED` | **Depends On:** Phase 5, Phase 6, Phase 8 (+ owner number `B2`)
- **Parallel Tracks:**
  - **Dhakshatha:** `P9.1` Implement `POST /api/v1/enquiries/whatsapp` (and shared URL builder utility), strict payload validation/sanitisation, canonical link construction, configurable business number (`D8`), rate limiting & optional logging (`D14`); `P9.2` Unit tests covering encoding, missing fields, special chars & injection attempts.
  - **Elango:** `P9.3` Build customer-facing WhatsApp enquiry drawer/modal/CTAs across model details, Material Studio, "Our Creations" & 3D Visualiser; `P9.4` Show clear human-readable message preview so customer manually reviews and sends in WhatsApp; `P9.5` Handle validation errors & unavailable-config notices gracefully.
- **Completion Criteria:** Encoded `wa.me` URLs verified with Playwright & manual device checks; zero `undefined`/`null` leaks; zero frontend secrets.

### Phase 10 — Admin Dashboard
- **Status:** `NOT STARTED` | **Depends On:** Phases 3–9 (+ `D5`, `B8`)
- **Parallel Tracks:**
  - **Dhakshatha:** `P10.1` Build Supabase Auth login/logout/session guards, MFA support check & RBAC middleware; `P10.2` Build all `/api/v1/admin/*` CRUD endpoints, signed upload validation, cover uniqueness & audit logging; `P10.3` Wire cache revalidation (`D10`) on publish/update/delete; `P10.4` Admin API auth/privilege-escalation test suite.
  - **Elango:** `P10.5` Build protected `/admin` login & dashboard shell; `P10.6` Build CRUD management screens for categories, models, specs, galleries (upload/reorder), materials, colours, 3D assets/slots, "Our Creations", featured collections, testimonials (consent toggle) & site content; `P10.7` Inline validation, draft/publish indicators, loading/error states.
- **Completion Criteria:** Unauthenticated/non-admin requests fail at API + RLS layers (`401`/`403`); full CRUD updates reflected live after revalidation; audit logs recorded.

### Phase 11 — Security, Testing and Performance
- **Status:** `NOT STARTED` | **Depends On:** Phases 4–10
- **Tasks:**
  - `P11.1` *(Dhakshatha)* Complete all 13 security audit areas in [TESTING_AND_SECURITY.md](./TESTING_AND_SECURITY.md) (auth, privilege escalation, RLS, storage, uploads, secrets, validation, rate limiting, dependency audit, DB query plans).
  - `P11.2` *(Elango)* Core Web Vitals & bundle audit (ensure 3D isolation), WCAG 2.1 AA review, keyboard & `prefers-reduced-motion` audit, cross-browser & real mid-range mobile QA (including 3D visualiser & fallback).
  - `P11.3` *(Shared)* Full Playwright E2E suite passing on staging; fix all critical/high defects and verify zero console/server errors.
  - `P11.4` *(Shared + Owners)* Content authenticity audit (real photos only, zero stock misrepresentation, no showroom copy, no manufacturing process section, zero fabricated stats/testimonials).
- **Completion Criteria:** Every mandatory release gate checked with recorded evidence (reports, test output, screenshots).

### Phase 12 — Production Deployment
- **Status:** `NOT STARTED` | **Depends On:** Phase 11 sign-off + owner launch approval
- **Tasks:**
  - `P12.1` *(Dhakshatha)* Configure production hosting, DNS/TLS, production secrets/env vars, production Supabase project, automated backups & monitoring/alerts.
  - `P12.2` *(Dhakshatha)* Apply reviewed SQL migrations to production; provision approved admin accounts (`B8`) with MFA; verify public signup disabled.
  - `P12.3` *(Owners + Admin)* Load final authentic owner-approved catalogue, fabric samples, "Our Creations", verified testimonials (if any), priority 3D assets, contact details & legal pages (`B1`–`B9`).
  - `P12.4` *(Shared)* Promote `develop` → `main` via release PR, tag release, deploy, and run post-launch smoke checks (homepage, catalogue, materials, Our Creations, 3D + fallback, WhatsApp URL, admin login, anonymous RLS denial check).
- **Completion Criteria:** Live smoke tests pass, monitoring active, backup verified, and rollback plan documented.
