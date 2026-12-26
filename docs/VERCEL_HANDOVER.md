# Vercel setup: handover to Dhakshatha

Elango confirmed this setup on 26 December 2026. **Status: not added to the project and not deployed.** The file belongs
to the infrastructure owner, so please review it, then add it as `vercel.json` in the repository root.

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "services": {
    "frontend": {
      "root": "frontend/",
      "framework": "nextjs",
      "bindings": [
        { "type": "service", "service": "backend", "format": "url", "env": "BACKEND_URL" }
      ]
    },
    "backend": {
      "root": "backend/",
      "entrypoint": "src/server.ts"
    }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "backend" } },
    { "source": "/(.*)", "destination": { "service": "frontend" } }
  ]
}
```

- `/api/...` reaches the backend with its path unchanged, so `/api/v1/health` works as it does now. The order of the two
  rewrites matters: the first match wins.
- Both services are public. The backend's own checks still protect `/api/v1/admin/*`.
- The frontend's server calls the backend through `BACKEND_URL`. Vercel sets it while the site runs, not during the build.
- Vercel Services is in beta. See the [Vercel Services documentation](https://vercel.com/docs/services).

## Environment variables

Set these in the Vercel project settings, never in the repository. **Do not set `BACKEND_URL`**: the binding provides it.

| Variable | Used by | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_USE_SAMPLE_DATA` | Frontend | `true` only for a preview before Supabase is connected. Leave it out in production |
| `NEXT_PUBLIC_SUPABASE_URL` | Frontend | Public project address, needed when the site is built |
| `DATA_SOURCE` | Backend | `supabase` |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Backend | The key is secret. Never give it a `NEXT_PUBLIC_` name |
| `PUBLIC_SITE_URL`, `CORS_ALLOWED_ORIGINS` | Backend | The site's address. Both default to `http://localhost:3000` |
| `WHATSAPP_BUSINESS_NUMBER` | Backend | Leave out until the owners confirm it |

## Please settle before the first deployment

1. **Supabase.** With `NODE_ENV=production` and `DATA_SOURCE=stub`, the backend refuses to start. Until Supabase is
   connected, a preview can only show the frontend's own content (`NEXT_PUBLIC_USE_SAMPLE_DATA=true`): no products,
   photographs of finished sofas or testimonials.
2. **Rate limit.** The backend allows 60 requests a minute per address, and counts every request. Calls made by the
   frontend's server do not carry the visitor's address, so all visitors may share one limit. Answers are reused for five
   minutes, which keeps the number low today, but it will grow with the product pages. The count is also kept in memory,
   so each running copy of the backend has its own.
3. **Listening address.** The backend listens on `127.0.0.1` unless `HOST` is set. Whether Vercel accepts that is not
   known yet.

## What has been tested

| Check | Result |
| --- | --- |
| File against Vercel's published schema | Passed. The same check rejects a deliberately broken copy |
| Backend packaged alone with `vercel build` (CLI 63.1.2) | Passed |
| Both services packaged together | Not proven. The frontend compiled, then packaging stopped because Windows refused to create a file link |
| Frontend using the backend's test data, without Vercel | Passed at desktop and phone sizes |
| `vercel dev` | Does not work: it cannot start a plain Node server |
| A real deployment | Not done |

For local work, run the two apps separately: start the backend with `npm start`, and put
`BACKEND_URL=http://127.0.0.1:4000` and `NEXT_PUBLIC_USE_SAMPLE_DATA=false` in `frontend/.env.local`.

## After the first preview deployment

- [ ] `/api/v1/health` answers with status 200, and shows `supabase` as its data source once connected.
- [ ] `/`, `/sofas`, `/visualiser`, `/materials`, `/creations`, `/about` and `/contact` load.
- [ ] After an enquiry, one new row without a name or message appears in the enquiries.
- [ ] `/api/v1/admin/me` refuses a request without a sign-in.
- [ ] No secret appears in the page source or the browser's network list.
- [ ] Production is deployed only after both developers and the owners approve.
