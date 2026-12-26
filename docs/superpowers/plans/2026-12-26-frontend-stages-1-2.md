# Frontend Stages 1–2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A working site shell plus homepage, About and Contact in `/frontend`, running on labelled sample data.

**Architecture:** One Next.js App Router app. Pages are Server Components that read through typed functions in `src/lib/api`. Those functions return sample data or call `/api/v1`, depending on environment settings. Only the mobile menu, fabric band and logo animation are Client Components.

**Tech Stack:** Next.js 16.5, React 19.3, TypeScript 6.0, Tailwind CSS 4.3, Motion 15, Vitest 5, Playwright 1.66, npm.

**Spec:** [docs/FRONTEND_DESIGN.md](../../FRONTEND_DESIGN.md)

## Global Constraints

- Only files under `/frontend` and frontend docs change. `/backend`, `/database` and shared docs are untouched.
- No founding year anywhere until the family confirms it. Logo files carry no "Since" line.
- No invented facts, phone numbers, addresses, statistics or testimonials. Never call the business a showroom. No manufacturing-process section.
- Sample mode shows a "Sample content" ribbon and sends `noindex`.
- Champagne `#E2BC74` is never text on ivory. Bodoni Moda is never below 28 px.
- No Three.js in these stages.
- WCAG 2.1 AA, checked at 375, 768, 1280 and 1536 px.

## Decisions made while planning

- **Caching:** pages use `revalidate = 300`. If the API fails during a refresh, the error is thrown so Next.js keeps serving the last good page.
- **3D preview:** left out of the homepage until stage 6, because the spec forbids 3D links while no models exist.
- **Unbuilt pages:** Sofas, Materials and Creations show "being built" in sample mode and 404 otherwise.
- **Enquire button:** opens WhatsApp once a number exists. Until then it leads to Contact.

## Review Focus

1. API address missing in a production build: the build fails with a clear message (Task 1).
2. No WhatsApp number: no broken `wa.me` link is ever produced (Task 2).
3. API returns an error or a non-JSON page: a readable error, not a crash on `undefined` (Task 2).
4. Empty lists: the whole section disappears, heading included (Task 4).
5. Mobile menu: Escape closes it, focus returns to the button, and choosing a link closes it (Task 3).

---

### Task 1: App setup, design tokens and settings

**Files:** `frontend/package.json`, `next.config.ts`, `.env.example`, `src/app/globals.css`, `src/app/layout.tsx`, `src/lib/config.ts`, `src/lib/config.test.ts`

**Produces:** `resolveDataSource(env): { kind: 'sample' } | { kind: 'api'; baseUrl: string }`

- [ ] Tests: sample flag `"true"` gives `sample`; a URL gives `api` with trailing slash removed; the flag wins if both are set; neither throws naming both variables; a non-http URL throws.
- [ ] Implement, and call it from `next.config.ts` so a bad setup fails the build.
- [ ] Add colour, type and spacing tokens from spec sections 5.2–5.4.

### Task 2: Types, API client and sample data

**Files:** `src/types/{domain,api}.ts`, `src/lib/api/{client,index}.ts`, `src/lib/enquiry.ts`, `src/mocks/*.ts`, matching tests, `docs/API_REQUIREMENTS.md`

**Produces:** `apiGet<T>(path)`, `ApiError { status, code, requestId }`, `getSiteContent()`, `getCategories()`, `getFeaturedModels()`, `getMaterials()`, `getFeaturedCreations()`, `getTestimonials()`, `getEnquiryLink(content): { href, label, external }`

- [ ] Tests: envelope is unwrapped; an error envelope becomes `ApiError`; an HTML error body becomes `ApiError` with code `INTERNAL_ERROR`; the enquiry link strips non-digits, and falls back to `/contact` when the number is null or too short.
- [ ] Implement, and draft the seven missing response types.

### Task 3: Logo files, header, footer and mobile menu

**Files:** `public/brand/*.svg`, `src/app/icon.svg`, `src/components/layout/*`, `src/components/ui/*`

- [ ] Export light, dark and simplified logos without the year; export the animated mark without its repeating shine.
- [ ] Build header, footer, sample ribbon, skip link and a `<dialog>` mobile menu.
- [ ] Browser tests: Review Focus 5; no sideways scrolling at the four widths.

### Task 4: Homepage, About and Contact

**Files:** `src/app/{page,about/page,contact/page,not-found,error}.tsx`, `src/components/home/*`

- [ ] Build the sections in spec 6.1, except the 3D preview.
- [ ] Tests: empty categories, creations and testimonials render nothing; choosing a fabric changes the band and is announced; copy never contains "showroom", "1999", "2000" or "2018".
- [ ] Type check, lint, unit tests, production build, browser tests, then a visual check at each width.
