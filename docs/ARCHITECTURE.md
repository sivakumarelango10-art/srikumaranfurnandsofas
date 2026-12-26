# Technical Architecture — Sri Kumaran Furn and Sofas

> **Document Scope:** System architecture, technology choices, rendering/caching model, 3D visualiser & media architecture, Supabase infrastructure, environments, CI/CD, and performance design.
> **Related Docs:** [README.md](../README.md) · [TEAM_RESPONSIBILITIES.md](./TEAM_RESPONSIBILITIES.md) · [API_AND_DATABASE_CONTRACTS.md](./API_AND_DATABASE_CONTRACTS.md) · [TESTING_AND_SECURITY.md](./TESTING_AND_SECURITY.md)
> **Status:** Proposed architecture — **not yet implemented.**

---

## 1. Architectural Goals & Constraints

1. **Enquiry-first, non-e-commerce:** Optimised for visual storytelling, material confidence, 3D exploration, and reliable WhatsApp enquiry handoff — zero cart, checkout, or payment complexity.
2. **Strict layer separation:** **Elango** owns the complete frontend, visual experience, and interactive 3D runtime; **Dhakshatha** owns the complete backend, PostgreSQL database, Supabase Auth/RBAC/RLS, Storage, APIs, security, deployment, and CI/CD.
3. **Contract-first parallel delivery:** Shared TypeScript contracts and API definitions allow frontend and backend work to progress simultaneously without blocking or tight coupling.
4. **Security by default:** Authorisation is enforced on the backend and inside PostgreSQL Row Level Security (RLS), never merely hidden in the UI.
5. **Mobile performance first:** Rich photography, Framer Motion, and real-time Three.js/R3F 3D models must never degrade initial page speed or mid-range mobile responsiveness.
6. **Authenticity & configurability:** Categories, models, availability, materials, colours, 3D manifests, "Our Creations", testimonials, featured collections, and public copy are database-driven — never hardcoded in production.

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    Customer["Customer Browser (Mobile / Tablet / Desktop)"]
    Admin["Authorised Admin Browser"]

    subgraph NextApp["Next.js Application"]
        subgraph Frontend["Frontend Layer — Elango"]
            PublicUI["Public Pages: Home, About, Catalogue, Materials, Creations, Testimonials, Contact"]
            AdminUI["Admin Dashboard UI (Protected Views)"]
            Motion["Framer Motion Interaction Layer"]
            Viewer3D["3D Sofa Visualiser (Dynamic: Three.js + R3F)"]
            WAUI["WhatsApp Enquiry UI & Preview"]
        end

        subgraph BackendEdge["Server / API Layer — Dhakshatha"]
            APIs["Versioned APIs / Server Operations (/api/v1/*)"]
            AuthGuard["Session, RBAC & Input Validation Layer"]
            WAContract["WhatsApp Payload Validation & URL Builder"]
            CacheControl["Revalidation & Cache Policy"]
        end
    end

    subgraph Supabase["Supabase Platform — Dhakshatha"]
        Auth["Supabase Auth (Admin + Optional Customer — D2)"]
        PG[("PostgreSQL + Row Level Security (RLS)")]
        Storage["Supabase Storage (Photos, Textures, GLB/PBR)"]
    end

    WhatsApp["WhatsApp Click-to-Chat (wa.me)"]
    Obs["Logging, Error Monitoring & CI/CD"]

    Customer --> PublicUI
    Customer --> Viewer3D
    PublicUI --> Motion
    PublicUI --> WAUI
    Viewer3D --> WAUI
    WAUI -->|"Manual review & send"| WhatsApp

    Admin --> AdminUI
    AdminUI --> APIs
    PublicUI --> APIs
    Viewer3D --> APIs
    WAUI -->|"Validated enquiry URL / optional log"| APIs

    APIs --> AuthGuard
    AuthGuard --> Auth
    AuthGuard --> PG
    AuthGuard --> Storage
    APIs --> WAContract
    APIs --> CacheControl

    PublicUI -.->|"Published immutable media CDN"| Storage
    Viewer3D -.->|"Stream GLB & PBR maps"| Storage
    BackendEdge -.-> Obs
```

---

## 3. Technology Stack & Decision Status

| Layer | Technology | Owner | Decision Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router recommended) | Elango (UI) · Dhakshatha (server/API config) | Proposed — confirm version in `D1` | Enables server-first rendering, route splitting, ISR/revalidation, and API route handlers |
| **UI Library** | React | Elango | Proposed — match Next.js version | Server Components by default; Client Components only at interactive leaves |
| **Language** | TypeScript (`strict: true`) | Shared | Proposed baseline | Single source of contract types shared across frontend and backend |
| **Styling** | Tailwind CSS | Elango | Proposed — confirm v3 vs v4 in `D1` | Bespoke design tokens; avoid generic library defaults |
| **UI Primitives & Icons** | TBD (custom vs headless Radix/React Aria) | Elango | Open (`D12`) | Must support keyboard nav, focus traps, ARIA, and editorial aesthetic |
| **Animations** | Framer Motion | Elango | Preferred direction | Global `<MotionConfig reducedMotion="user">` |
| **3D Engine** | Three.js + React Three Fiber | Elango | Preferred direction | Dynamically imported only on visualiser routes/triggers |
| **3D Asset Standard** | GLB / glTF 2.0 + PBR textures | Dhakshatha (storage/prep) · Elango (render/load) | Preferred direction | Compression (Draco/Meshopt, KTX2/WebP) TBD in `D6` |
| **Offline 3D Prep** | Blender | Dhakshatha / 3D Modeller | Optional tool | Topology cleanup, UV unwrapping, material slot naming, export optimisation |
| **Marketing Visuals** | Higgsfield | Business Owners / Creative | Optional tool | **Never** replaces real product photos, "Our Creations", or 3D models |
| **Backend Platform** | Supabase | Dhakshatha | Proposed baseline | Region & environment count TBD in `D3` |
| **Database** | PostgreSQL (via Supabase) | Dhakshatha | Proposed baseline | SQL migrations via Supabase CLI; ORM choice TBD in `D4` |
| **Authentication** | Supabase Auth | Dhakshatha | Proposed baseline | Admin-mandatory; optional customer accounts TBD in `D2` |
| **Access Control** | Role-Based Access Control + PostgreSQL RLS | Dhakshatha | Mandatory baseline | Default-deny on all tables & buckets |
| **Object Storage** | Supabase Storage | Dhakshatha | Proposed baseline | Dedicated buckets with MIME/size validation & immutable cache headers |
| **Unit / Component Tests** | Vitest | Shared (per layer) | Proposed baseline | Fast isolated unit/contract tests |
| **E2E Tests** | Playwright | Shared | Proposed baseline | Customer flows, mobile viewports, 3D fallback, admin auth gating |
| **Linting & Checks** | ESLint, `tsc --noEmit`, security scans | Shared | Proposed baseline | Formatter (Prettier vs Biome) TBD in `D1` |
| **Hosting & CI/CD** | TBD (e.g., Vercel + GitHub Actions) | Dhakshatha | Open (`D3`) | Preview deploys on PRs, protected prod env vars |
| **Monitoring & Rate Limit** | TBD (e.g., Sentry, edge limiter) | Dhakshatha | Open (`D11`) | Zero sensitive PII logged |

---

## 4. Layer Boundaries & Request Flows

### 4.1 Frontend Layer (Elango)

- Owns `src/app/` public & admin visual pages, layouts, `src/components/`, styles, animations, responsive grids, skeletons, loading/error states, accessibility, and the complete Three.js/R3F 3D visualiser runtime.
- **Never** queries PostgreSQL with privileged keys, disables RLS, hardcodes production catalogue data, or constructs ad-hoc SQL.
- Consumes backend functionality strictly through agreed typed interfaces (`src/types/*` + documented API endpoints/data adapters).

### 4.2 Backend & Infrastructure Layer (Dhakshatha)

- Owns `supabase/`, database migrations, RLS policies, Storage buckets/policies, server-side API route handlers (`/api/v1/*`) / server operations, Auth/RBAC middleware, validation schemas, WhatsApp integration/validation, caching/revalidation hooks, security hardening, CI/CD, deployment, and observability.
- Exposes versioned, validated, typed contracts so frontend components stay decoupled from database table internals.

### 4.3 Rendering & Caching Strategy (Proposed — confirm in `D1`, `D4`, `D10`)

| Route / Data Type | Rendering Strategy | Cache / Revalidation Strategy |
| :--- | :--- | :--- |
| Homepage, About, Contact, Materials Index | Server-rendered / ISR | Cached with on-demand revalidation on admin publish (`revalidateTag` / `revalidatePath`) |
| Sofa Categories, Catalogue, Product Details | Server-rendered / ISR | Revalidated when category/model/availability/image changes |
| "Our Creations" & Testimonials | Server-rendered / ISR | Revalidated when project/testimonial publish state changes |
| 3D Visualiser Route | Server shell + **Dynamic Client Import** (`ssr: false`) | Manifest fetched cleanly; GLB/PBR served with immutable versioned cache headers |
| Admin Dashboard (`/admin/*`) | Dynamic authenticated (no public cache) | `Cache-Control: no-store`; verified server-side per request |
| Public Read APIs (`/api/v1/*`) | Dynamic/edge cacheable where safe | Public published records only; strict DTO shaping |
| Admin Mutation APIs (`/api/v1/admin/*`) | Dynamic server-only | Auth + RBAC + Zod validation + `no-store` |

---

## 5. 3D Sofa Visualiser Architecture

The 3D visualiser is a **genuine real-time 3D experience** — never fake image recolouring or 2D sprite rotation.

```mermaid
flowchart LR
    Blender["Blender / Real Model Specs"] --> Opt["Optimise GLB + PBR Maps (D6)"]
    Opt --> Upload["Admin Upload & Validation (Dhakshatha)"]
    Upload --> Bucket["Supabase Storage: sofa-3d-models & material-textures"]
    Upload --> Meta["PostgreSQL: visualizer_models"]
    Meta --> ManifestAPI["GET /api/v1/visualiser/models/:slug"]
    ManifestAPI --> R3F["Elango: Three.js / R3F Dynamic Viewer"]
    Bucket --> R3F
    R3F --> Fallback["Error Boundary + 2D Real Photo Fallback"]
    R3F --> WA["Selected Config → WhatsApp Enquiry"]
```

### Ownership Split

- **Dhakshatha (Backend & Asset Ops):** Asset prep guidelines & Blender export coordination, GLB/PBR upload validation, Storage bucket & CORS/cache configuration, `visualizer_models` database schema, versioning, and manifest API.
- **Elango (Frontend 3D):** Dynamic lazy-loaded canvas mount, Three.js / React Three Fiber scene setup, lighting/environment rig, damped orbit & bounded zoom controls, mesh-slot PBR texture/colour swapping, reset action, loading progress indicator, GPU resource disposal on switch/unmount, mobile DPR capping/performance tuning, shareable query-param state (`D7`), approximate-colour notice, and WebGL-unavailable / context-loss fallback to authentic 2D sofa photos.

### Asset & Rollout Standards

- **Start small:** Launch with a small set of priority sofa models first; expand incrementally after mobile performance benchmarks pass.
- **Consistent material slots:** Standardise GLB mesh/material slot names (e.g., `upholstery_primary`, `cushions_accent`, `piping`, `frame_legs`) so any compatible material/colour maps cleanly without per-model hacks.
- **Real-world UV scale:** Unwrap UVs consistently so fabric weaves tile naturally across cushions and armrests.
- **Compression & budgets:** Finalise exact Draco/Meshopt and KTX2/WebP choices and per-model triangle/MB ceilings in `D6`.
- **Media distinction:**
  - Authentic sofa & customer photos → Owner-supplied real photographs.
  - Material swatches & textures → High-res photos/scans of actual physical business samples.
  - 3D visualiser models → Optimised GLB/glTF 2.0 assets.
  - Campaign mood visuals → Optional Higgsfield assets only (explicitly **not** product/project proof).

---

## 6. Storage & Media Architecture

| Bucket (Planned) | Visibility | Contents | Upload Rule |
| :--- | :--- | :--- | :--- |
| `product-images` | Public read (published) / Admin write | Ready-made & custom sofa model photos | MIME + extension + size check; versioned paths |
| `material-textures` | Public read (published) / Admin write | Swatch photos, close-up macros & PBR maps | Power-of-two guidance for PBR maps |
| `customer-projects` | Public read (published) / Admin write | Owner-supplied "Our Creations" project photos | Safe raster formats only |
| `sofa-3d-models` | Public read (published) / Admin write | Optimised `.glb`/`.gltf` model files | Versioned immutable paths; CORS configured |
| `brand-assets` | Public read (approved) / Admin write | Logos, OpenGraph covers & approved editorial imagery | Safe raster formats only |

Detailed paths, caching, and Storage RLS rules are specified in [API_AND_DATABASE_CONTRACTS.md](./API_AND_DATABASE_CONTRACTS.md#6-supabase-storage-architecture).

---

## 7. Environments, Deployment & CI/CD

### Isolated Environments (confirm count in `D3`)

| Environment | Purpose | Supabase Instance | Access |
| :--- | :--- | :--- | :--- |
| **Local** | Developer feature work & migration testing | Local Supabase CLI stack (or dev branch) | Developers |
| **Development / Staging** | Integration branch (`develop`) & PR previews | Dedicated non-prod Supabase project | Developers + Owners (review) |
| **Production** | Live public site (`main`) | Dedicated production Supabase project with backups | Public read; restricted admin |

- **Never** point local development or automated tests at the production Supabase database or Storage buckets.
- Production migrations run via controlled CI/CD or reviewed CLI release steps — never ad-hoc edits in the production dashboard without capturing the SQL migration file in `supabase/migrations/`.

### CI/CD Pipeline Gates (Planned)

1. Lint & formatting check.
2. Strict TypeScript check (`tsc --noEmit`).
3. Unit & contract tests (Vitest).
4. Database migration & RLS policy smoke tests (on backend/schema PRs).
5. Security & dependency audit checks.
6. Production build verification (`next build`).
7. Playwright E2E checks (critical customer, fallback & admin auth flows) before `develop` → `main` promotion.

---

## 8. Repository Directory Structure (Updated Root Split)

> **Backend & database foundations are created offline** (Supabase NOT connected). `frontend/` is reserved strictly for **Elango** and has not been created or modified yet.

```text
srikumaranfurnandsofas/
├── .gitignore                         # Ignores all real .env files, node_modules, secrets
├── README.md                          # Master hub, discrepancy notice & sign-off
├── frontend/                          # [Owner: Elango — NOT YET CREATED / DO NOT MODIFY]
├── backend/                           # [Owner: Dhakshatha — PREPARED, DATA_SOURCE=stub]
│   ├── .env.example                   # Private backend env template (no real credentials)
│   ├── package.json / tsconfig.json
│   ├── scripts/validate-sql.mjs       # Offline static SQL hygiene validator
│   ├── src/                           # config, types, utils, middleware, repositories, services, routes, server
│   └── tests/backend.test.ts          # node:test unit & HTTP integration tests
├── database/                          # [Owner: Dhakshatha — PREPARED, NOT APPLIED TO LIVE DB]
│   ├── README.md / SCHEMA.md / STORAGE_POLICY_PLAN.md
│   ├── migrations/                    # 0001..0004 (14 tables, indexes, RLS, 5 Storage buckets)
│   ├── seeds/dev_seed.sql             # DEV-ONLY placeholders (never run in prod)
│   └── tests/schema_and_rls_tests.sql # Transactional SQL/RLS verification script
└── docs/                              # Architecture, responsibilities, contracts, roadmap, checklists
    ├── ARCHITECTURE.md
    ├── TEAM_RESPONSIBILITIES.md
    ├── API_AND_DATABASE_CONTRACTS.md
    ├── SUPABASE_CONNECTION_CHECKLIST.md
    ├── PRODUCTION_MIGRATION_PLAN.md
    ├── ROADMAP.md
    ├── GIT_COLLABORATION.md
    └── TESTING_AND_SECURITY.md
```

---

## 9. Non-Functional & Performance Targets

| Dimension | Target / Standard | Primary Owner |
| :--- | :--- | :--- |
| **Core Web Vitals** | `LCP ≤ 2.5 s`, `INP ≤ 200 ms`, `CLS ≤ 0.1` | Elango (frontend) · Dhakshatha (API/CDN latency) |
| **3D Bundle Isolation** | Zero Three.js/R3F bytes loaded on non-visualiser routes | Elango |
| **Image Delivery** | Modern formats (AVIF/WebP), responsive `sizes`, aspect-ratio reservations, below-fold lazy loading | Elango (markup) · Dhakshatha (upload sizing/CDN) |
| **Database Queries** | Indexed filter/slug/status columns, bounded pagination, zero N+1 fetches | Dhakshatha |
| **Accessibility** | WCAG 2.1 AA, keyboard navigation, focus rings, ARIA labels, `prefers-reduced-motion` | Elango |
| **Availability & Recovery** | Graceful error boundaries, WebGL fallback, automated DB backups (prod) | Both |

---

## 10. Open Architecture Decisions

All architectural questions (`D1`–`D14`) are tracked centrally in **[README.md — Section 9](../README.md#9-outstanding-decisions--questions)** to prevent drift. Key items to lock before Phase 2/3 scaffolding: **`D1`, `D2`, `D3`, `D4`, `D5`, `D6`, `D8`, `D10`**.
