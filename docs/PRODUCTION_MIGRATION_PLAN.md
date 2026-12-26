# Production Migration Plan — Sri Kumaran Furn and Sofas

> **Status:** `NOT EXECUTED` — Do **not** run production migrations until [SUPABASE_CONNECTION_CHECKLIST.md](./SUPABASE_CONNECTION_CHECKLIST.md) Gates 0–4 pass on staging and owners approve launch content.

---

## 1. Golden Rules

1. **Never edit an already-applied migration** to hide or retroactively alter a schema change. Always create a new timestamped/numbered migration file (`0005_*.sql`).
2. **Never run `database/seeds/dev_seed.sql` against production.**
3. **Always back up before applying migrations** and verify backup restorability.
4. **Test every migration on staging first** with identical PostgreSQL major version.
5. **Keep secrets out of migration files** (zero passwords, tokens, API keys, or personal emails in SQL).

---

## 2. Pre-Flight Checklist

- [ ] Staging database matches current migration target (`0001`–`0004`) and passes `database/tests/schema_and_rls_tests.sql`.
- [ ] Production Supabase project backup / PITR snapshot confirmed and timestamp recorded.
- [ ] Production maintenance notice agreed (minimal impact for initial empty database; brief read-only window for future breaking schema changes).
- [ ] Both **Dhakshatha** (backend/DB) and **Elango** (frontend contract impact) approve the release PR.
- [ ] Verified `business.established_year` & `business.tagline` (`2000` vs `2018`) confirmed by owners.

---

## 3. Execution Order

1. `database/migrations/0001_initial_schema.sql`
2. `database/migrations/0002_indexes_and_constraints.sql`
3. `database/migrations/0003_rls_enable_and_policies.sql` *(plus attach `on_auth_user_created` trigger on `auth.users`)*
4. `database/migrations/0004_storage_policies.sql`
5. Load **verified production** `site_settings` values (business name, confirmed established year/tagline, verified WhatsApp number, colour disclaimer, approved contact info).
6. Provision first `super_admin` securely (see [database/README.md](../database/README.md#secure-provisioning-of-the-first-administrator)).

---

## 4. Post-Migration Verification Queries

Run read-only checks immediately after applying:

```sql
-- 1. Confirm all 14 tables exist and have RLS enabled
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
ORDER BY c.relname;

-- 2. Confirm all 5 storage buckets exist
SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
ORDER BY id;

-- 3. Confirm policy count per public table
SELECT tablename, count(*) AS policy_count
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

-- 4. Smoke-check public anon cannot query private tables via API
--    (Test externally using only anon key — expect 0 rows / 401/403 on enquiries & profiles!)
```

---

## 5. Rollback & Recovery Strategy

### For Initial Deployment (Empty Database, Pre-Traffic)
If any migration fails mid-run or fails post-migration checks before real data is loaded:

- Restore from the pre-flight snapshot, **or** execute targeted teardown in reverse dependency order inside a reviewed recovery window:
  - `0004`: `DROP POLICY IF EXISTS ... ON storage.objects;` (drop empty buckets if unpopulated).
  - `0003`: Drop policies & RBAC helper functions; keep RLS enabled until re-applied cleanly.
  - `0002`: Drop added indexes (`DROP INDEX IF EXISTS ...`).
  - `0001`: `DROP TABLE IF EXISTS public.site_settings, public.visualizer_models, public.enquiries, public.testimonials, public.project_images, public.customer_projects, public.product_materials, public.material_images, public.material_colors, public.materials, public.product_images, public.products, public.categories, public.profiles;`

### Post-Launch (With Live Data)
- **Never run destructive `DROP TABLE` rollbacks on live data.**
- Prefer **forward-fix migrations** (`0005_*.sql`) tested on staging, OR **Point-in-Time Recovery (PITR) / snapshot restore** to a new recovery project before cutting traffic over.
- Keep `backend` deployments backward-compatible with `N-1` schema versions during expand/contract migrations (add nullable column → backfill → switch code → enforce `NOT NULL` in a later release).
