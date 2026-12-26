# Backend Foundation — Sri Kumaran Furn and Sofas

> **Status:** `READY FOR CONTROLLED SUPABASE CONNECTION` — **Live Supabase is NOT connected.**
> **Owner:** Dhakshatha (Backend, Database, Infrastructure & Security)
> **Framework Choice:** Standalone, zero-dependency TypeScript HTTP API built on native Node.js (`node:http`, `fetch`, `crypto`, `node:test`) with strict repository/service/route/validation separation. Chosen to avoid unnecessary framework bloat during offline preparation while allowing effortless future hosting or wrapping (e.g., Fastify/Express/Next Route Handlers) without changing domain services or contracts.

---

## Folder Structure

```text
backend/
├── .env.example                       # Private backend env template (no real credentials)
├── package.json                       # Zero runtime deps; Node >= 22.18 native TS execution
├── tsconfig.json                      # Strict erasable-TS config
├── scripts/
│   └── validate-sql.mjs               # Offline static SQL validator for ../database/
├── src/
│   ├── server.ts                      # HTTP entrypoint (defaults to DATA_SOURCE=stub)
│   ├── config/env.ts                  # Typed env loader (fails closed in prod)
│   ├── types/
│   │   ├── database.ts                # Exact row types for all 14 Postgres tables
│   │   └── api.ts                     # Shared frontend ↔ backend API DTO contracts
│   ├── utils/
│   │   ├── errors.ts                  # Safe API error envelope (no SQL/stack leaks)
│   │   ├── logger.ts                  # Structured JSON logger with secret/PII redaction
│   │   ├── whatsapp.ts                # Encoded click-to-chat URL builder & sanitiser
│   │   └── validation.ts              # Strict UUID/slug/hex/pagination/upload/enquiry validators
│   ├── middleware/
│   │   ├── security.ts                # Security headers, strict CORS, body cap, rate limiter
│   │   └── auth.ts                    # Fail-closed Bearer verification + RBAC guards
│   ├── repositories/
│   │   ├── contracts.ts               # BackendRepository interface
│   │   ├── inMemoryStub.ts            # Isolated dev/test stub (clearly tagged [DEV EXAMPLE])
│   │   └── supabaseRest.ts            # Server-only PostgREST adapter (inactive until connected)
│   ├── services/
│   │   ├── catalogueService.ts        # Categories, products, materials, projects, testimonials, 3D, settings
│   │   ├── enquiryService.ts          # Controlled enquiry submission + admin enquiry workflow
│   │   └── storageService.ts          # Safe UUID path planning & upload validation
│   └── routes/router.ts               # /api/v1/* HTTP routing
└── tests/
    └── backend.test.ts                # Isolated node:test unit & HTTP integration suite
```

## Local Commands (Zero Install, Zero Live Supabase)

```powershell
cd backend
node scripts/validate-sql.mjs
node --test tests/backend.test.ts
node src/server.ts                     # Starts in DATA_SOURCE=stub on http://127.0.0.1:4000
```

## Switching to Supabase Later

Do **not** switch `DATA_SOURCE=supabase` until every gate in **[docs/SUPABASE_CONNECTION_CHECKLIST.md](../docs/SUPABASE_CONNECTION_CHECKLIST.md)** is completed on an isolated non-production Supabase project first.

## Production Hardening Notes Before Launch

- Replace the in-memory sliding-window rate limiter with a distributed store (e.g., Redis/Upstash) if running multiple server instances.
- Wire full remaining admin CRUD routes (product/material/project/image/3D-model/site-settings updates & deletes) and live Storage `createSignedUploadUrl` once Supabase is connected.
- Add `audit_logs` table/writes if operational compliance logging is requested by the owners.
