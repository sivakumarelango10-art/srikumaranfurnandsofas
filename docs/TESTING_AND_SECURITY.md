# Testing Strategy & Security Checklist — Sri Kumaran Furn and Sofas

> **Release Integrity Rule:** **Never claim production readiness without recorded evidence** (CI logs, RLS test output, security audit notes, Lighthouse/CWV reports, and device QA screenshots). All items below are currently **`NOT STARTED`** pending implementation.
>
> **Related Docs:** [README.md](../README.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [API_AND_DATABASE_CONTRACTS.md](./API_AND_DATABASE_CONTRACTS.md) · [ROADMAP.md](./ROADMAP.md)

---

## 1. Security Audit Checklist (13 Mandatory Areas)

Owner: **Dhakshatha** (lead, server/DB/infra) with **Elango** verifying client-side boundaries.

| # | Area | Verification Requirements | Status |
| :---: | :--- | :--- | :---: |
| **1** | **Authentication & Session Handling** | Public self-signup disabled (unless `D2` explicitly approves customer auth). Server-side session verification on every `/admin` route & `/api/v1/admin/*` handler (never client redirect alone). HttpOnly/Secure/SameSite cookies properly configured. Admin MFA enabled (`B8`). Session expiry & logout invalidate tokens cleanly. | `NOT STARTED` |
| **2** | **Admin Privilege Escalation** | Roles stored in protected `profiles` table — never trusted from client input or user-editable `user_metadata`. Trigger `trg_profiles_prevent_escalation` blocks non-super-admin mutation of `role`/`is_active`. `public.is_admin()` uses locked `search_path = ''`. | `PREPARED` *(offline SQL; verify on live/local Postgres)* |
| **3** | **Supabase RLS Policies** | RLS **enabled on all 14 tables** in `public` schema. Default-deny verified. Anonymous users can read **only** `published` records (`testimonials` additionally require `verified_consent = true`; `site_settings` requires `is_public = true`; `enquiries` has zero anon policies). Zero `USING (true)` policies. | `PREPARED` *(static check passed; verify on local Postgres)* |
| **4** | **Storage Permissions** | Separate 5 buckets (`product-images`, `material-textures`, `customer-projects`, `sofa-3d-models`, `brand-assets`) with explicit Storage RLS. Anonymous users read published public assets only — zero upload/overwrite/delete. Keep drafts/private originals out of `public = true` buckets. CORS scoped on `sofa-3d-models`. | `PREPARED` *(verify after Supabase setup)* |
| **5** | **API Authorisation** | Every `/api/v1/admin/*` route enforces Auth + RBAC server-side before parsing heavy payloads or touching DB/Storage. Revalidation endpoint verifies `REVALIDATION_SECRET` (constant-time compare). No IDOR across admin/optional-customer endpoints. | `NOT STARTED` |
| **6** | **Input Validation** | Strict server-side schema validation (e.g., Zod) on every API query param, path param, and body (`slug`, UUID, `#RRGGBB` hex, bounded `pageSize`, URLs, `customerMessage` length & control chars). Safe output encoding — zero `dangerouslySetInnerHTML` with untrusted input. | `NOT STARTED` |
| **7** | **File Upload Validation** | Allowlist safe MIME types & extensions; verify magic bytes / real file type where feasible; enforce max byte limits; block executable scripts, HTML, and unsanitised SVG uploads; store under generated UUID paths (never user-supplied filenames/path traversal). | `NOT STARTED` |
| **8** | **Secrets Exposure** | `SUPABASE_SERVICE_ROLE_KEY`, `REVALIDATION_SECRET`, and admin tokens **never** prefixed with `NEXT_PUBLIC_`, never imported in Client Components, never committed to Git. Run secret scanning in CI & inspect compiled client bundles before launch. | `NOT STARTED` |
| **9** | **Database Access** | Zero raw SQL string concatenation (parameterised queries only). Least-privilege DB roles. Service-role usage restricted strictly to isolated server operations with explicit rationale. Automated backups & restore test configured for production. | `NOT STARTED` |
| **10** | **Error Handling** | Consistent `ApiErrorResponse` envelope with correlation `requestId`. Never leak SQL errors, table/column names, stack traces, internal paths, or secrets to clients. Full context logged safely server-side without sensitive PII. | `NOT STARTED` |
| **11** | **Rate Limiting** | Rate limits applied to authentication attempts, `POST /api/v1/enquiries/whatsapp`, signed upload generation, and public query endpoints where abuse could cause egress/cost spikes (provider selected in `D11`). | `NOT STARTED` |
| **12** | **Dependency Vulnerabilities** | Lockfile committed; run automated dependency audits (e.g., `npm audit` / `pnpm audit` + Dependabot/Renovate) in CI; triage high/critical advisories before release; remove unused packages. | `NOT STARTED` |
| **13** | **Performance Bottlenecks** | Verify PostgreSQL query plans (`EXPLAIN ANALYZE`) on filtered catalogue/project queries (indexes hit, no N+1). Bounded payload sizes. Immutable cache headers on media/GLB. Confirm zero Three.js/R3F bytes leak outside visualiser routes. Verify HTTP security headers (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). | `NOT STARTED` |

---

## 2. Testing Strategy

### 2.1 Static Quality Gates (Every PR)
- ESLint (including React Hooks & accessibility rules such as `jsx-a11y`).
- Strict TypeScript check (`tsc --noEmit`).
- Formatter check (`D1`).
- Production build (`next build`).
- Secret scan & dependency audit.

### 2.2 Unit & Contract Tests — Vitest

| Layer | Owner | Priority Test Cases |
| :--- | :--- | :--- |
| **WhatsApp Builder & Validation** | Dhakshatha | Encoding special chars/Unicode/emojis, omitting empty optional fields (no `undefined`/`null`), length limits, canonical URL construction, digits-only phone normalisation |
| **API Validation & Error Shaping** | Dhakshatha | Invalid UUIDs, huge `pageSize`, bad hex swatches, invalid `publish_status` transitions, unconsented testimonial publish rejection, consistent `ApiErrorResponse` |
| **Cache / Config / Env Parsers** | Dhakshatha | Fail-fast on missing required env vars; never expose server keys |
| **Frontend Utilities & Components** | Elango | Availability badges/filtering, colour disclaimer rendering, empty/unavailable category states, WhatsApp preview text sync, reduced-motion hook behaviour, error boundary fallback |
| **3D Helper Logic** | Elango | Material-slot lookup, missing-slot resilience, query-param config serialise/deserialise (`D7`), WebGL feature-detection branch |

### 2.3 Database & RLS Tests (Supabase CLI / pgTAP or SQL Suite)

Owner: **Dhakshatha** (runs against isolated local/dev DB only — never prod).

- Confirm RLS enabled on every table in `public`.
- `anon` role: can read published rows only; **cannot** read `draft`/`archived` models, unconsented testimonials, private `site_settings` keys, `profiles`, or `enquiries`; **cannot** `INSERT`/`UPDATE`/`DELETE` any table (enquiries submit exclusively via the rate-limited backend API).
- Authenticated non-admin *(if `D2` enabled)*: cannot self-promote `role` to `'admin'`, cannot read another user's saved configs, cannot mutate public catalogue.
- Admin role: succeeds on intended CRUD; `testimonials` publish constraint rejects `verified_consent = false`; `is_cover` uniqueness holds; `audit_logs` rejects `UPDATE`/`DELETE`.

### 2.4 End-to-End Tests — Playwright

| Flow | Owner | Assertions |
| :--- | :--- | :--- |
| **Core Customer Journey** | Elango | Homepage → About (no showroom/process wording) → Category → Sofa Model Detail → Gallery zoom → Material Studio close-up slider → "Our Creations" filter & lightbox |
| **WhatsApp Enquiry Flow** | Shared | Preview shows exact selected category/model/material/colour/ref ID/canonical URL; generated `wa.me` link is properly encoded; customer controls manual send |
| **3D Visualiser & Fallback** | Elango | Dynamic load progress renders; model interactions/material switch/reset work; simulated WebGL failure shows authentic 2D photo fallback + WhatsApp CTA without crashing |
| **Non-Visualiser Bundle Check** | Elango | Homepage & catalogue do not download Three.js/R3F chunks |
| **Responsive Mobile Viewports** | Elango | Zero horizontal overflow, touch-friendly sliders, usable navigation & drawers on mobile/tablet/desktop |
| **Admin Auth & CRUD Protection** | Dhakshatha | Unauthenticated `/admin` redirects/denies; `/api/v1/admin/*` returns `401` (anon) / `403` (non-admin); valid admin CRUD updates public view post-revalidation |
| **Accessibility Smoke** | Elango | Keyboard navigation, focus management in drawers/lightboxes, Escape dismissal, visible focus rings, `prefers-reduced-motion` honoured |

---

## 3. Manual Visual, 3D & Content QA Checklist (Phase 11)

- [ ] **Design integrity:** Editorial furniture aesthetic achieved — zero generic AI template look, excessive gradients/glassmorphism/shadows, or broken spacing.
- [ ] **Authentic photography:** Every product & "Our Creations" photo is owner-supplied real photography; zero stock images disguised as company work.
- [ ] **Copy compliance:** Zero retail-showroom references for the manufacturing unit; zero "Our Manufacturing Process" section; zero invented addresses, phone numbers, stats, specs, pricing, dates, or testimonials.
- [ ] **Colour disclaimer:** Clearly visible inside Material Studio and 3D Visualiser.
- [ ] **Real-device mobile QA:** Tested smooth scrolling, image zoom, swipe sliders, and 3D orbit/pinch performance on at least one mid-range physical smartphone (plus Safari iOS & Chrome Android where available).
- [ ] **Core Web Vitals evidence:** Measured Lighthouse/field metrics recorded (`LCP ≤ 2.5 s`, `INP ≤ 200 ms`, `CLS ≤ 0.1` target).

---

## 4. Pre-Launch Evidence Gate (Required Before Phase 12 Deploy)

Do **not** deploy to production until all evidence links/artifacts are recorded in the release PR:

- [ ] Green CI run link (lint, type-check, Vitest, build, Playwright, security/dep audit).
- [ ] Passing RLS & Storage policy test output from staging Supabase.
- [ ] Completed 13-area security checklist with zero unresolved High/Critical findings.
- [ ] Lighthouse / Web Vitals reports for Homepage, Catalogue, Product Detail, Material Studio, "Our Creations", and 3D Visualiser.
- [ ] Verified database backup + recovery notes for production Supabase.
- [ ] Sign-off from **Elango**, **Dhakshatha**, and **Sri Kumaran Furn and Sofas owners**.
