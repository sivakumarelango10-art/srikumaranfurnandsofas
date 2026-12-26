# Database Foundation — Sri Kumaran Furn and Sofas

> **Status:** `PREPARED ONLY` — Live Supabase is **NOT** connected, modified, or migrated.
> **Owner:** Dhakshatha (Backend, Database & Security Lead)
> **Related Docs:** [SCHEMA.md](./SCHEMA.md) · [STORAGE_POLICY_PLAN.md](./STORAGE_POLICY_PLAN.md) · [SUPABASE_CONNECTION_CHECKLIST.md](../docs/SUPABASE_CONNECTION_CHECKLIST.md) · [PRODUCTION_MIGRATION_PLAN.md](../docs/PRODUCTION_MIGRATION_PLAN.md)

---

## Directory Layout

```text
database/
├── README.md                              # Setup, migration order, admin provisioning & recovery
├── SCHEMA.md                              # Complete ER diagram & field-by-field design (14 tables)
├── STORAGE_POLICY_PLAN.md                 # 5 Supabase Storage buckets, paths, MIME/size & caching
├── migrations/
│   ├── 0001_initial_schema.sql            # pgcrypto, triggers & all 14 tables with CHECK/FK constraints
│   ├── 0002_indexes_and_constraints.sql   # Unique, partial unique, FK, composite & FTS indexes
│   ├── 0003_rls_enable_and_policies.sql   # RBAC helpers, escalation guard, grants & RLS on all 14 tables
│   └── 0004_storage_policies.sql          # Storage buckets & storage.objects RLS policies
├── seeds/
│   └── dev_seed.sql                       # Clearly labelled DEV-ONLY sample records (never prod data)
└── tests/
    └── schema_and_rls_tests.sql           # Transactional SQL test script (rolls back cleanly)
```

---

## Critical Data Notice: Established Year Discrepancy (`2018` vs `2000`)

Earlier project documents (`2a5dc90`, `8b56f77`) stated **Established: 2018** (*"Crafting Comfort Since 2018"*), while the latest backend specification stated **Established: 2000** (*"Crafting Comfort Since 2000"*).

- **Action taken:** Neither year is hardcoded in schema constraints or backend logic. Both `business.established_year` and `business.tagline` live inside configurable `site_settings` and carry an explicit `[CONFIRM: 2000 OR 2018]` placeholder in `seeds/dev_seed.sql` until the owners confirm the verified year.

---

## Migration Execution Order (Local / Isolated Dev Only)

1. `0001_initial_schema.sql` — Extensions, `set_updated_at()`, all 14 tables, cross-table colour/material match triggers.
2. `0002_indexes_and_constraints.sql` — All performance indexes, soft-delete-aware unique indexes, partial unique indexes, and FTS GIN index.
3. `0003_rls_enable_and_policies.sql` — `is_admin()`, `is_super_admin()`, `prevent_profile_privilege_escalation()`, `handle_new_auth_user()`, minimal grants, RLS enabled on all 14 tables, least-privilege policies.
4. `0004_storage_policies.sql` — 5 planned buckets and `storage.objects` policies *(review Supabase-specific `storage` schema availability before running on vanilla Postgres)*.
5. *(Optional, **DEV ONLY**)* `seeds/dev_seed.sql` — Never run against production!

> **Never edit an already-applied migration.** Create a new numbered migration (`0005_*.sql`) for every subsequent change.

---

## Local Isolated Environment Setup

Currently on this machine: `node v26.14.0` and `docker` are installed, while `psql` and the `supabase` CLI are **not** installed locally.

When ready to execute SQL tests locally (without touching hosted Supabase):

1. Start Docker Desktop.
2. Install the Supabase CLI (or run a disposable Postgres 15/16 container for `0001`–`0002` checks).
3. Inside an isolated local Supabase project:
   - Apply migrations `0001` through `0004` against the **local** instance only.
   - Attach the `on_auth_user_created` trigger commented in `0003_rls_enable_and_policies.sql`.
   - Run `database/tests/schema_and_rls_tests.sql` inside a rolled-back transaction.
   - Confirm zero errors and expected denial/allow outcomes.

---

## Secure Provisioning of the First Administrator

Follow this exact procedure only when connecting to a real Supabase project (never expose admin creation to any public endpoint):

1. **Disable public self-signup** in Supabase Auth settings (or confirm explicitly if customer accounts are later approved).
2. Invite the owner/admin email through the **Supabase Auth Dashboard** (or server-side Admin Invite API) using a verified email address owned by the authorised administrator.
3. Have the administrator set a strong unique password and **enable MFA (TOTP)** immediately.
4. Retrieve the new user's UUID from `auth.users` (never hardcode credentials or emails in SQL migrations).
5. Run a one-time controlled SQL promotion as database owner (`postgres`) in the Supabase SQL Editor (outside versioned migrations):

```sql
INSERT INTO public.profiles (id, email, full_name, role, is_active)
VALUES ('<ADMIN_AUTH_USER_UUID>', '<ADMIN_VERIFIED_EMAIL>', '<ADMIN_NAME>', 'super_admin', true)
ON CONFLICT (id) DO UPDATE
SET role = 'super_admin',
    is_active = true,
    updated_at = now();
```

6. Verify via an authenticated non-admin test user that `UPDATE public.profiles SET role = 'admin'` raises `42501` (privilege escalation blocked).
7. Record the admin provisioning event in operational notes (without storing passwords or MFA seeds).

---

## Rollback & Recovery Notes

Because migrations are additive and non-destructive, follow forward-fix migrations in production whenever possible. For full disaster recovery before launch or schema rollbacks on staging:

- Always take a full backup/snapshot **before** running migrations in production.
- See **[docs/PRODUCTION_MIGRATION_PLAN.md](../docs/PRODUCTION_MIGRATION_PLAN.md)** for full rollback SQL guidance per migration (`0001`–`0004`), backup verification, and post-migration checks.
