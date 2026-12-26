# Team Responsibilities & Ownership — Sri Kumaran Furn and Sofas

> **Mandatory Ownership Rule:** **Elango** owns the **entire frontend and visual experience**. **Dhakshatha** owns the **complete backend, Supabase database, security, infrastructure, and supporting technical systems**. Do **not** mix ownership or modify the other developer's modules without explicit coordination.
>
> **Related Docs:** [README.md](../README.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [API_AND_DATABASE_CONTRACTS.md](./API_AND_DATABASE_CONTRACTS.md) · [GIT_COLLABORATION.md](./GIT_COLLABORATION.md)

---

## 1. Change Notice (vs Initial Commit `2a5dc90`)

In the original `README.md` (`2a5dc90`), roles were assigned in reverse (Dhakshatha = Frontend, Elango = Backend). Following project restructuring, responsibilities are **permanently swapped and clarified**:

| Developer | Role | Feature Branch Prefix |
| :--- | :--- | :--- |
| **Elango** | Complete Frontend Development & Visual Experience | `feature/elango-*` |
| **Dhakshatha** | Complete Backend, Database, Infrastructure & Technical Operations | `feature/backend-*` |

---

## 2. Developer 1 — Elango (Complete Frontend & Visual Experience)

Elango is accountable for the **entire visual quality, interactivity, responsiveness, accessibility, and frontend performance** of the website.

### Assigned Responsibilities (1–20)

1. Complete website frontend architecture.
2. Homepage and landing page.
3. Navigation and page layouts.
4. About Us page (verified facts since 2018; no showroom wording, no manufacturing process section).
5. Sofa categories and collections UI.
6. Sofa listing / catalogue pages (filters, sorting, empty & unavailable states).
7. Individual sofa product detail pages.
8. Product image galleries (responsive framing, zoom, transitions).
9. Fabric and Material Studio exploration interface.
10. Colour and texture selection interface (including approximate-colour disclaimer).
11. Interactive 3D sofa visualiser **frontend** (Three.js / React Three Fiber canvas, dynamic lazy loading, WebGL fallback UI).
12. 3D model interactions and controls (orbit, zoom, material/colour/texture switching, reset, shareable state UI).
13. Customer project gallery ("Our Creations") and verified testimonials UI.
14. WhatsApp enquiry interface (triggers, preview drawer/modal, form UX, feedback states).
15. Responsive mobile, tablet, and desktop experiences.
16. Loading screens, progress indicators, and skeleton states.
17. Animations, transitions, and micro-interactions (Framer Motion + `prefers-reduced-motion`).
18. Accessibility (WCAG 2.1 AA, keyboard navigation, ARIA, contrast) and frontend performance (CWV, lazy loading, bundle discipline).
19. Frontend error handling, React Error Boundaries, and user feedback states.
20. Integration with backend APIs and Supabase services strictly through agreed contracts/interfaces.

*(Plus: Admin dashboard frontend UI views in `src/app/admin/` and `src/components/admin/` consuming Dhakshatha's protected backend APIs — confirm any interim tooling exception under decision `D5`.)*

### Frontend Guardrails (Must Not Do Independently)

- Do **not** create, alter, or bypass PostgreSQL tables, SQL migrations, Auth rules, RBAC roles, or RLS policies.
- Do **not** expose privileged keys (e.g., `SUPABASE_SERVICE_ROLE_KEY`) or call Supabase directly in ways that bypass agreed contracts/security policies.
- Do **not** hardcode fake product data, prices, testimonials, or stock imagery in production paths.
- Do **not** rename shared DTO/API fields without updating the contract with Dhakshatha first.

---

## 3. Developer 2 — Dhakshatha (Complete Backend, Database, Infrastructure & Technical Operations)

Dhakshatha is accountable for the **complete backend, database, security posture, storage, infrastructure, reliability, and technical operations** supporting the platform.

### Assigned Responsibilities (1–25)

1. Backend architecture and implementation.
2. Supabase project configuration and environment integration.
3. PostgreSQL database architecture.
4. Database schema design (normalisation, constraints, indexes).
5. Database migrations (timestamped SQL in `supabase/migrations/`).
6. Supabase Authentication setup and session management.
7. Admin account management (and optional customer accounts if approved in `D2`).
8. Role-based access control (RBAC).
9. Row Level Security (RLS) policies on every table and bucket.
10. Supabase Storage configuration, buckets, CORS, caching, and Storage RLS.
11. Product and sofa category APIs.
12. Material and fabric data management and APIs.
13. Colour and texture metadata management and APIs.
14. Customer project gallery ("Our Creations") and testimonials data management and APIs.
15. Admin dashboard **backend** functionality and server-side guards.
16. Product, category, material, project, testimonial, and content CRUD operations.
17. 3D asset preparation coordination (Blender guidelines), Storage hosting, versioning, and model/slot metadata management & APIs.
18. WhatsApp enquiry integration (contract, validation, sanitisation, URL builder, configurable business number, optional logging if `D14` approved).
19. API validation (strict schemas) and structured error handling.
20. Security hardening (OWASP checks, upload validation, rate limiting, headers, dependency audits).
21. Environment variables and secrets management.
22. Database performance and query optimisation (indexes, pagination, profiling).
23. Deployment configuration (hosting, DNS/TLS coordination, environment isolation).
24. CI/CD pipelines and backend/database/RLS automated testing.
25. Logging, monitoring, backups, and reliability operations.

### Backend Guardrails (Must Not Do Independently)

- Do **not** modify frontend visual design, layout styling, Tailwind tokens, animations, or 3D UI controls without coordinating with Elango.
- Do **not** make breaking API/JSON field changes or remove contract properties without prior agreement, versioning, and contract doc updates.
- Do **not** commit real secrets, service-role keys, or production credentials anywhere in Git.
- Do **not** push unreviewed migrations directly to production.

---

## 4. Directory & File Ownership Matrix

| Path (Proposed) | Primary Owner | Mandatory Reviewer | Rule |
| :--- | :--- | :--- | :--- |
| `src/app/(public)/**` | **Elango** | Dhakshatha (if data fetching/caching headers change) | Public UI routes |
| `src/app/admin/**` *(UI pages)* | **Elango** *(confirm `D5`)* | Dhakshatha (auth/security integration) | Never rely on UI hiding for security |
| `src/app/api/v1/**` | **Dhakshatha** | Elango (when response contracts affect UI) | Versioned API endpoints |
| `src/components/**` (incl. `visualiser/`, `whatsapp/`, `admin/`) | **Elango** | Dhakshatha (for contract/security props) | All UI & visual craft |
| `src/hooks/**`, `src/mocks/**` | **Elango** | Dhakshatha (confirm mocks mirror contracts) | Dev mocks never ship to prod |
| `src/lib/visualiser/**` | **Elango** | — | Three.js/R3F runtime, disposers, WebGL fallback |
| `src/lib/api-client/**` | **Shared** (Elango consumes; Dhakshatha defines endpoint signatures) | Both | Single typed API wrapper |
| `src/lib/server/**` | **Dhakshatha** | — | Server-only code; never imported in Client Components |
| `src/lib/config/**` | **Dhakshatha** | Elango (if `NEXT_PUBLIC_*` changes) | Typed env validation |
| `supabase/**` | **Dhakshatha** | — (notify Elango on schema impact) | Never rewrite merged migrations |
| `src/types/**` | **Shared** | **Both (mandatory)** | Contract changes require dual approval |
| `package.json` & lockfile | **Co-ordinated** (Dhakshatha for backend/CI deps; Elango for frontend/3D deps) | **Both** | One dependency PR at a time to avoid lockfile conflicts |
| `next.config.*`, `tsconfig.json`, `.env.example`, CI workflows | **Dhakshatha** (infra lead) | **Both** | Coordinate changes affecting builds/images/routes |
| `tests/unit/` (UI vs Backend) | Owner of module under test | Other developer | Co-authored with features |
| `tests/e2e/` | **Shared** | Both | Elango: UX/a11y/3D · Dhakshatha: Auth/RBAC/API/security |
| `README.md` & `docs/*.md` | **Shared** | **Both (mandatory)** | Keep single source of truth current |

---

## 5. Cross-Boundary Handoff Contracts

| Feature Boundary | What **Dhakshatha (Backend)** Delivers | What **Elango (Frontend)** Delivers | Shared Contract |
| :--- | :--- | :--- | :--- |
| **Catalogue & Materials** | Published read APIs, filtering, pagination, availability flags, Storage media URLs, image dimensions/alt fields | Listing/detail pages, galleries, Material Studio, colour/texture swatches, empty/unavailable states | `src/types/domain.ts` + `GET /api/v1/categories`, `/models`, `/materials` |
| **3D Sofa Visualiser** | GLB/PBR Storage hosting (CORS + immutable cache), Blender prep specs, `visualizer_models` metadata & manifest API | Dynamic Three.js/R3F canvas, orbit/zoom, PBR texture/colour swapping, reset, progress UI, mobile tuning, 2D photo fallback | `VisualizerModelDto` (`backend/src/types/api.ts`) |
| **WhatsApp Enquiries** | Payload schema, server validation/sanitisation, canonical URL builder, configurable WhatsApp number, optional enquiry logging (`D14`) | Enquiry modal/drawer, preview message view, validation feedback, manual-send handoff button | `WhatsAppEnquiryRequest` / `Result` (`src/types/whatsapp.ts`) |
| **Our Creations & Testimonials** | Project/image/testimonial APIs, publish & verified-consent flags, Storage hosting | Responsive project gallery, zoom lightbox, filters, genuine testimonials section (auto-hidden when empty) | `CustomerProject`, `Testimonial` DTOs |
| **Admin Dashboard** | Supabase Auth, RBAC, RLS, Storage upload validation/presign, CRUD APIs, revalidation triggers, audit logging | Protected `/admin` screens, forms, gallery reorder UX, upload progress, error/success feedback | `/api/v1/admin/*` + `src/types/api.ts` |
| **Contact & Site Settings** | Configurable public `site_settings` API (no unverified/showroom defaults) | Homepage/About/Contact rendering strictly from verified published content | `PublicSiteSettingDto` (`backend/src/types/api.ts`) |

---

## 6. Coordination & Escalation Protocol

1. **Before coding a shared feature:** Review the relevant section of [API_AND_DATABASE_CONTRACTS.md](./API_AND_DATABASE_CONTRACTS.md) and confirm field names, nullability, and error shapes.
2. **Parallel unblocking:** If backend endpoints are still in progress, Elango develops against `src/mocks/` conforming **1:1** to `src/types/`. Once endpoints land on `develop`, swap the adapter — do not rewrite components.
3. **Contract change request:** Any breaking change (rename, type change, removal, auth change) must be raised in a short PR/discussion updating `docs/API_AND_DATABASE_CONTRACTS.md` and `src/types/` **before** implementation merges.
4. **Disagreements / blockers:** Technical trade-offs are resolved together and recorded as a brief ADR under `docs/adr/`; business/content ambiguities (e.g., showroom wording, testimonials, customer accounts) are escalated directly to the **Sri Kumaran Furn and Sofas owners**.
