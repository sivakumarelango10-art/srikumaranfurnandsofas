# Supabase Next.js SSR Helper Templates (Handoff for Elango — `frontend/`)

> **Status:** `TEMPLATE ONLY — NOT ACTIVE.`
> Stored here instead of root `page.tsx` / `utils/supabase/` so we **do not conflict** with Elango's `frontend/` implementation when pulling from GitHub later.

## When Elango's `frontend/` Is Pulled

1. Install `@supabase/supabase-js` and `@supabase/ssr` inside `frontend/` (they are already pre-installed in `backend/node_modules/` as requested).
2. Copy the three helpers below into `frontend/src/utils/supabase/` (or `frontend/utils/supabase/` matching Elango's chosen structure).
3. Put **only** the public browser-safe env vars into `frontend/.env.local` (never `SUPABASE_SECRET_KEY` or `DATABASE_URL`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. **Do NOT query a `todos` table** — Sri Kumaran Furn and Sofas uses the 14 schema tables in `database/migrations/` and the backend API contracts in `docs/API_AND_DATABASE_CONTRACTS.md` (`/api/v1/*`).
5. **Security fix already applied in `middleware.ts`:** The copied Supabase quickstart snippet omitted `await supabase.auth.getUser()`, which is required for `@supabase/ssr` to actually refresh auth session cookies. It is included in [middleware.ts](./middleware.ts) below.
