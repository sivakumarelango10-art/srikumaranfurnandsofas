# Supabase Connection Checklist — Sri Kumaran Furn and Sofas

> **Current State:** `NOT CONNECTED` — All SQL, policies, backend adapters, and tests are prepared offline only.
> **Rule:** Connect to an **isolated staging/development Supabase project FIRST**. Never connect straight to production or run unreviewed SQL in production.

---

## Gate 0 — Owner & Team Pre-Requisites
- [ ] Confirm **established year discrepancy**: `2000` (*"Crafting Comfort Since 2000"*) vs `2018` (*"Crafting Comfort Since 2018"*).
- [ ] Obtain verified business **WhatsApp number** (digits only with country code).
- [ ] Obtain authorised **administrator email(s)** for initial `super_admin` provisioning.
- [ ] Confirm whether public customer accounts (`profiles.role = 'user'`) are enabled or if **public Auth signup stays disabled** (recommended for v1).
- [ ] Confirm frontend deployment domain(s) for `CORS_ALLOWED_ORIGINS` and `PUBLIC_SITE_URL`.

## Gate 1 — Isolated Local Verification (Before Any Cloud Connection)
- [ ] Start Docker Desktop and install Supabase CLI locally.
- [ ] Initialise isolated local Supabase stack and apply migrations `0001` → `0004`.
- [ ] Attach `on_auth_user_created` trigger from `0003_rls_enable_and_policies.sql`.
- [ ] Load `database/seeds/dev_seed.sql` (local only — never prod).
- [ ] Run `database/tests/schema_and_rls_tests.sql` (including uncommenting Section 8 privilege-escalation test against local `auth.users`).
- [ ] Confirm **all** checks PASS (zero draft leakage, zero anon `enquiries` access, zero self-promotion).

## Gate 2 — Non-Production Hosted Supabase Project Setup
- [ ] Create dedicated **staging/dev** Supabase project in the closest region.
- [ ] Record project ref & configure `backend/.env` locally (**never commit!**).
- [ ] Keep `SUPABASE_SECRET_KEY` and `DATABASE_URL` strictly in backend/server env — **never** in `frontend/` or `NEXT_PUBLIC_*`.
- [ ] Disable public self-signup in Supabase Auth settings (unless explicitly approved).
- [ ] Review and apply `0001` → `0004` via Supabase CLI / reviewed SQL runner.
- [ ] Verify all 14 tables appear in `public` with `RLS ENABLED` indicator active.
- [ ] Verify all 5 Storage buckets exist with exact MIME & byte limits (`product-images`, `material-textures`, `customer-projects`, `sofa-3d-models`, `brand-assets`).
- [ ] Configure CORS allowlist on `sofa-3d-models` & `material-textures` for approved frontend origins only.

## Gate 3 — First Administrator Provisioning
- [ ] Invite verified owner/admin email via Supabase Auth dashboard.
- [ ] Admin completes password setup and enables **MFA (TOTP)**.
- [ ] Run the one-time SQL promotion documented in [database/README.md](../database/README.md#secure-provisioning-of-the-first-administrator) (`role = 'super_admin'`).
- [ ] Verify admin JWT succeeds on `GET /api/v1/admin/me` and `GET /api/v1/admin/enquiries`.
- [ ] Verify a separate non-admin test user receives `403` on admin routes and `42501` attempting to modify `profiles.role`.

## Gate 4 — Backend Connection Switch
- [ ] Set `DATA_SOURCE=supabase`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `CORS_ALLOWED_ORIGINS`, `PUBLIC_SITE_URL`, and `WHATSAPP_BUSINESS_NUMBER` in staging backend env.
- [ ] Verify `GET /api/v1/health` reports `dataSource: "supabase"`, `supabaseConnected: true` (zero secrets in payload).
- [ ] Wire live Storage `createSignedUploadUrl` inside `storageService.ts` and remaining admin CRUD endpoints (delete/update/reorder/images/3D/settings).
- [ ] Regenerate exact TypeScript types via Supabase CLI (`supabase gen types typescript`) and reconcile with `backend/src/types/database.ts`.
- [ ] Run full integration & Playwright E2E suite against staging.

## Gate 5 — Frontend Hand-off to Elango
- [ ] Confirm staging API base URL and approved **public-only** frontend config (zero secret keys).
- [ ] Confirm Elango switches off mocks only after Gate 4 passes green.
- [ ] Verify `POST /api/v1/enquiries` produces accurate encoded `wa.me` links reviewed manually before send.

---

## Private Configuration Values (NEVER Share Publicly or Send to Frontend)
- `SUPABASE_SECRET_KEY` (legacy alias: `SUPABASE_SERVICE_ROLE_KEY`)
- `DATABASE_URL` (contains PostgreSQL password)
- Supabase dashboard/CLI access tokens
- Admin passwords, recovery codes, and MFA TOTP seeds
