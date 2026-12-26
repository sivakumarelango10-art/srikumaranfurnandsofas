# Sri Kumaran Furn and Sofas

> **Crafting Comfort Since 1999**

**Business website: sofa catalogue, fabrics, 3D design tool and WhatsApp enquiries**

![Gold velvet sofa beside a brass lamp, against a deep teal wall](./frontend/src/app/opengraph-image.jpg)

| Field | Value |
| :--- | :--- |
| **Business** | Sri Kumaran Furn and Sofas |
| **Tagline** | Crafting Comfort Since `1999` |
| **Established** | `1999` |
| **Business Type** | Sofa Manufacturing & Customisation Business (**not** a retail showroom) |
| **Product Model** | Premium Digital Showcase, 3D Customisation Experience & WhatsApp Enquiry Platform |
| **Root Structure** | `frontend/` (Elango) · `backend/` (Dhakshatha) · `database/` (Dhakshatha) · `docs/` (Shared) |
| **Frontend Owner** | **Elango** — Complete Frontend Development & Visual Experience (`feature/elango-*`) |
| **Backend Owner** | **Dhakshatha** — Complete Backend, Database, Infrastructure & Technical Operations (`feature/backend-*`) |
| **Repository** | `https://github.com/sivakumarelango10-art/srikumaranfurnandsofas` |
| **Backend & DB State** | **`READY FOR CONTROLLED SUPABASE CONNECTION`** — **NOT** production-ready; live Supabase is **NOT** connected |
| **Frontend State** | All public pages built and audited; admin screens not started. See the [frontend audit report](./docs/audit-2026-12/README.md) |
| **Deployment** | Nothing is deployed yet |

---

> **Confirmed Business Detail — Established Year: 1999**
>
> The business owner has confirmed **1999** as the official establishment year. Use **“Crafting Comfort Since 1999”** consistently in website copy, metadata, documentation, and brand assets.

> **Live Supabase Gate:** The hosted Supabase project has **NOT** been connected, modified, or migrated. Do **not** run production SQL or deploy `DATA_SOURCE=supabase` until [docs/SUPABASE_CONNECTION_CHECKLIST.md](./docs/SUPABASE_CONNECTION_CHECKLIST.md) and [docs/PRODUCTION_MIGRATION_PLAN.md](./docs/PRODUCTION_MIGRATION_PLAN.md) gates pass.

---

## Run It Locally

You need Node.js 22.18 or newer.

**Website on its own** (built-in content, no backend needed):

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Then open http://localhost:3000.

**Website with the backend** (example data, no Supabase needed). Start the backend in a second terminal:

```powershell
cd backend
node src/server.ts
```

In `frontend/.env.local`, set these two values and restart the website:

```text
NEXT_PUBLIC_USE_SAMPLE_DATA=false
BACKEND_URL=http://127.0.0.1:4000
```

Never set `BACKEND_URL` on Vercel, where the service binding provides it. Never put a secret in a `NEXT_PUBLIC_` value or commit `.env.local`.

### Checks

| Where | Command | What it checks |
| :--- | :--- | :--- |
| `frontend/` | `npm run typecheck` | Types |
| `frontend/` | `npm run lint` | Code rules |
| `frontend/` | `npm test` | Unit tests |
| `frontend/` | `npm run test:e2e` | Every page in desktop Chrome, an emulated Android phone and an emulated iPhone. Run `npx playwright install chromium webkit` once first |
| `backend/` | `npm run check` | SQL files and API tests, offline |

---

## Documentation & Foundation Index

| Path | Purpose | Primary Audience |
| :--- | :--- | :--- |
| **[README.md](./README.md)** *(this file)* | Executive overview, ownership split, discrepancy notice, modules, open decisions & sign-off | Both developers & business owners |
| **[backend/README.md](./backend/README.md)** | Zero-dependency TypeScript backend foundation, `.env.example`, commands & offline test suite | Dhakshatha + Elango (API integration) |
| **[database/README.md](./database/README.md)** | Migration order, isolated local testing, first-admin provisioning & recovery | Dhakshatha |
| **[database/SCHEMA.md](./database/SCHEMA.md)** | Complete ER diagram & field-by-field design for all **14 PostgreSQL tables** | Both developers |
| **[database/STORAGE_POLICY_PLAN.md](./database/STORAGE_POLICY_PLAN.md)** | All **5 Supabase Storage buckets**, paths, MIME/size rules, public-bucket caveat & delivery | Dhakshatha + Elango |
| **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** | System architecture, stack choices, 3D visualiser & media architecture, environments & CI/CD | Both developers |
| **[docs/TEAM_RESPONSIBILITIES.md](./docs/TEAM_RESPONSIBILITIES.md)** | Mandatory Elango (Frontend) vs Dhakshatha (Backend/Infra) ownership & handoffs | Both developers |
| **[docs/API_AND_DATABASE_CONTRACTS.md](./docs/API_AND_DATABASE_CONTRACTS.md)** | API contract summary aligned to `backend/src/types/` and `database/migrations/` | Both developers |
| **[docs/SUPABASE_CONNECTION_CHECKLIST.md](./docs/SUPABASE_CONNECTION_CHECKLIST.md)** | Controlled step-by-step gates before connecting to a hosted Supabase project | Dhakshatha + Owners |
| **[docs/PRODUCTION_MIGRATION_PLAN.md](./docs/PRODUCTION_MIGRATION_PLAN.md)** | Pre-flight backup, migration execution order, verification queries & rollback plan | Dhakshatha |
| **[docs/FRONTEND_DESIGN.md](./docs/FRONTEND_DESIGN.md)** | How the website looks and behaves, and why | Elango |
| **[docs/audit-2026-12/README.md](./docs/audit-2026-12/README.md)** | December 2026 frontend audit: findings, fixes, test results and what is still open | Both developers & owners |
| **[docs/API_REQUIREMENTS.md](./docs/API_REQUIREMENTS.md)** | What the website still needs from the API | Dhakshatha |
| **[docs/VERCEL_HANDOVER.md](./docs/VERCEL_HANDOVER.md)** | Proposed Vercel setup, waiting for review; not added or deployed | Dhakshatha |
| **[docs/ROADMAP.md](./docs/ROADMAP.md)** | Staged Phase 0–12 plan with parallel tracks & completion criteria | Both developers & owners |
| **[docs/GIT_COLLABORATION.md](./docs/GIT_COLLABORATION.md)** | Branching (`main`, `develop`, `feature/elango-*`, `feature/backend-*`), PRs & secret hygiene | Both developers |
| **[docs/TESTING_AND_SECURITY.md](./docs/TESTING_AND_SECURITY.md)** | 13-point security checklist, RLS/DB testing, Vitest/Playwright strategy & release evidence gate | Both developers |

---

## 1. Current State (26 December 2026)

| Part | Done | Still to do |
| :--- | :--- | :--- |
| **Website** (`frontend/`) | Home, sofas, sofa shapes, sofa details, 3D design tool, fabrics, our creations, about, contact and the WhatsApp enquiry | Admin screens; privacy and terms pages; photo zoom; filters on our creations |
| **Backend** (`backend/`) | Public reading endpoints, enquiries and the first admin endpoints, running on example data | Remaining admin endpoints; the backend findings in the [audit report](./docs/audit-2026-12/README.md) |
| **Database** (`database/`) | Schema, access rules and storage plan, checked offline | Connecting and testing a real Supabase project |
| **Content** | Business name and founding year confirmed | Real sofa and project photos; the owners' confirmation of shapes, fabrics and contact details |
| **Deployment** | Vercel setup proposed | Review, then a first preview deployment |

Sofa pictures on the website are drawn from the same 3D model as the design tool. They are not photos of finished work, and the site says so.

The first plan, from before any code existed, is in the Git history (`8b56f77`).

---

## 2. Project Overview

**Sri Kumaran Furn and Sofas** (established **1999**) is a sofa manufacturing and customisation business offering:

- Sofa manufacturing.
- Customised sofa manufacturing.
- Ready-made sofa collections.
- Diverse sofa models, sizes, and seating configurations.
- Upholstery materials, fabrics, textures, and colour options.

### Non-E-Commerce Product Model

This website is **not** a conventional furniture e-commerce store. Its sole conversion goal is guiding customers to explore, customise preferences, visualise in 3D, and send structured **WhatsApp enquiries**.

| In Scope | Explicitly Out of Scope |
| :--- | :--- |
| Editorial brand storytelling & company pages | Shopping cart |
| Sofa categories, catalogue & model detail galleries | Online checkout flow |
| Fabric & Material Studio (textures & colour variants) | Online payment gateway or payment processing |
| Interactive 3D sofa visualiser (real GLB/glTF + PBR) | Order tracking, invoicing, or shipping engine |
| "Our Creations" real customer projects & genuine testimonials | "Our Manufacturing Process" / workshop process showcase (deferred) |
| Structured WhatsApp click-to-chat enquiry workflow | Stock photos misrepresented as real company work |
| Secure admin dashboard & backend CMS | Unapproved AI-generated template layouts |

---

## 3. Company Information & Content Guardrails

### Confirmed Facts

| Attribute | Confirmed Value |
| :--- | :--- |
| **Business Name** | Sri Kumaran Furn and Sofas |
| **Tagline** | Crafting Comfort Since 1999 |
| **Year Established** | 1999 |
| **Business Type** | Manufacturing business (**not** a retail showroom) |
| **Core Services** | Sofa manufacturing, customised sofa manufacturing, ready-made sofa collections |
| **Photography Policy** | Authentic business photographs supplied by the owner |

### Mandatory Restrictions

- **Do NOT describe the manufacturing unit as a retail showroom** in UI copy, metadata, structured data, or documentation. Use accurate terms such as *manufacturing business*, *workshop/unit*, and *physical fabric samples supplied by the business*.
- **Do NOT add an "Our Manufacturing Process" or workshop production-process showcase section** at this stage.
- **Do NOT invent unconfirmed details:** addresses, cities, service areas, map coordinates, phone/WhatsApp numbers, emails, social links, operating hours, customer counts, sofas delivered, years of individual experience, product specifications, pricing, warranties, lead times, customer names, project dates, or testimonials.
- **Do NOT use generic stock photos** as actual company sofas or completed customer projects.
- **Colour accuracy disclaimer:** Always clearly communicate that on-screen fabric colours and 3D lighting previews are approximate and actual fabric appearance can vary with lighting and display calibration.

---

## 4. Updated Team Ownership Summary

> **Mandatory Rule:** Elango owns the **entire frontend and visual experience**. Dhakshatha owns the **complete backend, Supabase database, security, infrastructure, and supporting technical systems**. Do not mix ownership or bypass agreed contracts.

| Area | **Elango** — Frontend & Visual Experience | **Dhakshatha** — Backend, Database & Infrastructure |
| :--- | :--- | :--- |
| **Core Ownership** | Complete frontend architecture, all public & admin UI, responsive design, animations, accessibility, frontend error handling & performance | Backend architecture, Supabase setup, PostgreSQL schema/migrations, Auth, RBAC, RLS, Storage, APIs, security, CI/CD, deployment & monitoring |
| **3D Sofa Visualiser** | Complete 3D frontend (Three.js / R3F viewer, camera controls, orbit/zoom, material/colour/texture switching, reset, mobile tuning, WebGL fallback UI) | 3D model preparation coordination (Blender specs), Supabase Storage hosting, GLB/PBR metadata schema, asset versioning & manifest APIs |
| **WhatsApp Enquiries** | Customer-facing enquiry interface (form, preview drawer/modal, CTA buttons, UX feedback) | WhatsApp enquiry integration contract, server/validation logic, configurable business number, optional enquiry logging & URL security |
| **Admin Dashboard** | Admin dashboard frontend UI built strictly against agreed API contracts | Admin backend functionality, CRUD APIs, Auth/RBAC enforcement, RLS policies, Storage uploads, validation & auditability |
| **Git Feature Branches** | `feature/elango-*` | `feature/backend-*` |

See **[docs/TEAM_RESPONSIBILITIES.md](./docs/TEAM_RESPONSIBILITIES.md)** for the full 20 + 25 responsibility breakdown and directory ownership matrix.

---

## 5. Website Modules

The status is for the website. `BUILT` means it works on the website today, with built-in content or the backend's example data. No module has run against a live Supabase project yet.

| # | Module | Description | Frontend | Backend | Status |
| :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | **Premium Homepage** | Editorial brand presentation, featured collections, material/3D highlights, CTAs | Elango | Dhakshatha (featured/content APIs) | `BUILT` · needs live data |
| 2 | **Company Introduction & About Us** | Verified story since 1999 (no showroom phrasing, no manufacturing process section) | Elango | Dhakshatha (site content API) | `BUILT` |
| 3 | **Sofa Categories** | Extensible, admin-managed categories with configurable availability | Elango | Dhakshatha (schema, API, RLS) | `BUILT` · needs live data |
| 4 | **Sofa Catalogue** | Category/filter listings for ready-made and custom sofa models | Elango | Dhakshatha (query/filter API) | `BUILT` · needs live data |
| 5 | **Individual Product Details** | Specifications (verified only), configurations, material compatibility, WhatsApp CTA | Elango | Dhakshatha (detail API) | `BUILT` · needs live data |
| 6 | **Product Photography Galleries** | Ordered authentic multi-angle photography, responsive zoom & transitions | Elango | Dhakshatha (Storage, image metadata) | `PARTLY BUILT` · photo zoom missing; needs real photos |
| 7 | **Fabric & Material Studio** | Velvet, chenille, bouclé, linen, leather, leatherette, suede & admin-defined fabrics | Elango | Dhakshatha (material APIs, textures) | `BUILT` · fabrics to be confirmed |
| 8 | **Colour & Texture Selection** | Close-up macro texture inspection, colour swatches & approximate-colour disclaimer | Elango | Dhakshatha (variant metadata, availability) | `BUILT` · fabrics to be confirmed |
| 9 | **Interactive 3D Sofa Visualiser** | Three.js/R3F design tool: shape, size, arms, legs, fabric and colour. The sofa is built in code; GLB models are not used yet | Elango | Dhakshatha (asset prep, Storage, metadata API) | `BUILT` |
| 10 | **Our Creations** | Real completed customer projects with filtering, multi-photo zoom & optional verified dates | Elango | Dhakshatha (project APIs, Storage) | `PARTLY BUILT` · filters and photo zoom missing; needs real projects |
| 11 | **Customer Testimonials** | Genuine, owner-verified & consented customer reviews only (hidden if empty) | Elango | Dhakshatha (testimonials API, publish gate) | `BUILT` · hidden until there are reviews |
| 12 | **WhatsApp Enquiry System** | Pre-filled, encoded click-to-chat enquiry reviewed and manually sent by customer | Elango | Dhakshatha (payload/URL contract, config, validation) | `BUILT` · number to be confirmed |
| 13 | **Contact Information** | Configurable owner-supplied details only (manufacturing business wording) | Elango | Dhakshatha (public config API) | `BUILT` · details to be confirmed |
| 14 | **Secure Admin Dashboard** | Protected management UI backed by server-side Auth, RBAC & PostgreSQL RLS | Elango | Dhakshatha (Auth, RBAC, RLS, CRUD APIs) | `NOT STARTED` (screens) |
| 15 | **Content & Product Management** | Manage categories, models, specs, images, fabrics, colours, 3D models, projects, featured collections, testimonials & copy | Elango | Dhakshatha (Storage, validation, auditability) | `NOT STARTED` (screens) |

---

## 6. Technology Stack Summary

| Layer | Technology | Owner | Status |
| :--- | :--- | :--- | :--- |
| **Frontend & UI** | Next.js 16, React 19, TypeScript 6, Tailwind CSS 4, npm | Elango | In use |
| **Motion & 3D** | Motion (formerly Framer Motion), Three.js, React Three Fiber | Elango (UI/engine) · Dhakshatha (asset prep/storage) | In use; GLB/glTF models planned |
| **Offline Media Tooling** | Blender (sofa pictures, 3D asset prep) · Higgsfield (optional marketing visuals only) | Co-ordinated with owners | Blender in use; Higgsfield optional |
| **Backend & Database** | TypeScript API on Node.js; Supabase (PostgreSQL, Auth, Storage, RLS) | Dhakshatha | API runs on example data; Supabase not connected |
| **Testing & Quality** | Vitest, Playwright, ESLint, `tsc --noEmit`, security & DB/RLS tests | Shared (per layer) | In use; live database tests not started |

Full architectural rationale, rendering strategy, and open technology choices live in **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**.

---

## 7. Design & Visual Quality Principles

- **Original, editorial furniture brand aesthetic** — never generic or AI-generated template layouts.
- Bespoke design system: refined typography, warm restrained palette, crisp hairline geometry, generous whitespace, and authentic high-resolution photography.
- **Avoid:** excessive gradients, heavy glassmorphism, excessive shadows, pill/card overload, random animations, overloaded sections, inconsistent typography, and fake stock imagery.
- **Intentional motion:** Framer Motion with smooth page transitions, image reveals, gallery/fabric transitions, touch-friendly sliders, and global `prefers-reduced-motion` support.
- **Responsive, fast, accessible:** Mobile-first usability, WCAG 2.1 AA contrast and keyboard navigation, and Core Web Vitals targets (`LCP ≤ 2.5 s`, `INP ≤ 200 ms`, `CLS ≤ 0.1`).

---

## 8. Implementation Roadmap Snapshot

Detailed tasks, dependencies, parallel tracks, and completion criteria live in **[docs/ROADMAP.md](./docs/ROADMAP.md)**.

| Phase | Milestone | Parallel Track | Status |
| :---: | :--- | :--- | :--- |
| **0** | Existing project audit and documentation | Shared (Elango + Dhakshatha) | `IN PROGRESS` *(drafted; pending sign-off)* |
| **1** | Architecture and shared contracts | Shared (lead: Dhakshatha) | `NOT STARTED` |
| **2** | Design system and project foundation | Elango (design system) + Dhakshatha (repo/CI/env) | `DONE` (design system) · no CI yet |
| **3** | Backend and Supabase foundation | Dhakshatha (Elango builds UI against mocks) | `IN PROGRESS` · Supabase not connected |
| **4** | Homepage and company pages | Elango + Dhakshatha (content API) | `BUILT` · needs live data |
| **5** | Sofa catalogue and product details | Elango + Dhakshatha (catalogue APIs) | `BUILT` · needs live data |
| **6** | Fabric and Material Studio | Elango + Dhakshatha (material APIs/Storage) | `BUILT` · needs live data |
| **7** | Completed customer project gallery ("Our Creations") & Testimonials | Elango + Dhakshatha (project/testimonial APIs) | `PARTLY BUILT` · filters and photo zoom missing; needs real projects and reviews |
| **8** | 3D sofa visualiser | Elango (R3F frontend) + Dhakshatha (GLB/PBR Storage & manifest API) | `BUILT` · GLB models not used yet |
| **9** | WhatsApp enquiry integration | Elango (UI) + Dhakshatha (contract/validation/config) | `BUILT` · WhatsApp number to be confirmed |
| **10** | Admin dashboard | Elango (UI) + Dhakshatha (Auth/RBAC/RLS/CRUD APIs) | `NOT STARTED` |
| **11** | Security, testing and performance | Shared (lead: Dhakshatha for security/DB; Elango for frontend/CWV/a11y) | `IN PROGRESS` · frontend audited; live database not tested |
| **12** | Production deployment | Dhakshatha (infra/deploy) + Elango (live visual QA) | `NOT STARTED` |

---

## 9. Outstanding Decisions & Questions

The website already works with these choices, until both developers agree otherwise: npm, Next.js 16 and Tailwind CSS 4 (`D1`), a design saved in the page address (`D7`), English and `/visualiser` (`D9`), and its own interface components (`D12`). Everything else below is still open. Owner inputs are required before launch content is populated.

### Technical & Scope Decisions (Elango + Dhakshatha)

| ID | Decision Topic | Open Question | Required From |
| :---: | :--- | :--- | :--- |
| **D1** | Repo Tooling & Versions | Package manager (`pnpm` vs `npm`), Node LTS version, Next.js version, Tailwind v3 vs v4, formatter (Prettier vs Biome), merge strategy? | Both |
| **D2** | Customer Accounts Scope | Are **customer accounts** actually needed at launch (e.g., saved 3D configs/enquiries — still no cart/checkout), or **admin-only Auth** in v1? *(Conflict flagged vs `2a5dc90`)* | Both + Owners |
| **D3** | Hosting, Region & CI/CD | Hosting provider (e.g., Vercel), Supabase cloud region, dev/staging/prod environment count, CI runner (e.g., GitHub Actions)? | Dhakshatha + Owners |
| **D4** | Backend Data Access Pattern | REST route handlers (`/api/v1/*`), Server Actions, direct RLS-guarded `supabase-js` reads for public data, or hybrid? Use ORM (e.g., Drizzle) or pure Supabase SQL migrations? | Both (lead: Dhakshatha) |
| **D5** | Admin Dashboard UI Scope | Confirm Elango designs & builds the full `/admin` frontend UI consuming backend APIs (recommended per ownership rule), or agree any interim internal tooling exception? | Both |
| **D6** | 3D Asset & Compression Pipeline | Draco vs Meshopt geometry compression, KTX2 vs WebP PBR maps, polygon/MB budgets per model, and who executes Blender modelling/optimisation? | Both + Owners |
| **D7** | 3D Config Sharing | Shareable visualiser state via URL query parameters only (stateless) or short saved-config rows in PostgreSQL? | Both |
| **D8** | WhatsApp Number Source | Environment variable only, admin-managed `site_settings` entry (`contact.whatsapp_number`), or DB setting with env fallback? | Both + Owners |
| **D9** | Language & Locale | English only at launch, or schema readiness for multi-language (e.g., Tamil + English)? Canonical URL spelling (`/visualiser` vs `/visualizer`)? | Both + Owners |
| **D10** | Caching & Draft Preview | Next.js ISR/revalidation tags (`revalidateTag`) vs SSR dynamic reads; how admins preview unpublished drafts? | Both |
| **D11** | Monitoring, Logging & Rate Limiting | Error tracking (e.g., Sentry), structured server logging, and rate-limiting provider (e.g., Upstash/edge middleware) for public APIs/auth? | Dhakshatha |
| **D12** | UI Primitives & Icons | Custom bespoke primitives vs headless Radix/React Aria + icon set? | Elango |
| **D13** | Test Coverage & Browsers | Unit coverage expectations, Playwright browser/device matrix, Lighthouse CI gates? | Both |
| **D14** | Enquiry Logging & Privacy | Backend `enquiries` table is prepared for controlled server-side submissions; confirm whether live WhatsApp click-to-chat intents should persist in `enquiries` (requires Privacy Policy disclosure & rate limiting) or stay stateless URL generation only. | Both + Owners |

### Business & Owner Inputs Required (`B1`–`B9`)

| ID | Needed From Sri Kumaran Furn and Sofas Owners |
| :---: | :--- |
| **B1** | Official vector logo, colour/typography guidance, and brand approval rules. |
| **B2** | Verified business WhatsApp number and any public contact info (confirming manufacturing unit wording, **not** retail showroom). |
| **B3** | Launch sofa categories, availability status per category/model, verified specifications, and product reference ID format. |
| **B4** | Authentic high-resolution sofa photography, physical fabric/material samples, and "Our Creations" project photos with verified metadata. |
| **B5** | Genuine customer testimonials (exact wording + explicit consent to publish), if available. |
| **B6** | Priority sofa models for initial 3D visualiser launch + reference dimensions/photos (or existing CAD/Blender files). |
| **B7** | Production domain, Privacy Policy, and Terms (colour variance notice, non-binding enquiry notice, enquiry logging notice if `D14` is enabled). |
| **B8** | Authorised administrator email list and MFA onboarding plan. |
| **B9** | Final approval of About narrative (since 1999), Higgsfield visual usage approval (if any), and confirmation that "Our Manufacturing Process" stays excluded. |

---

## 10. Document Approval & Sign-Off

Implementation begins **only after** both developers review the complete documentation suite (`README.md` + `docs/*.md`), resolve Phase 1 blockers (`D1`–`D6`, `D8`, `D10`), and record approval below.

| Reviewer | Role | Branch Prefix | Status | Date |
| :--- | :--- | :--- | :---: | :---: |
| **Elango** | Complete Frontend Development & Visual Experience | `feature/elango-*` | Pending Review | TBD |
| **Dhakshatha** | Complete Backend, Database, Infrastructure & Technical Operations | `feature/backend-*` | Pending Review | TBD |

---

*Sri Kumaran Furn and Sofas — Crafting Comfort Since 1999*
