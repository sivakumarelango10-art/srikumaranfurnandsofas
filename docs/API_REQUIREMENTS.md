# What the frontend still needs from the API

Written by the frontend owner for the backend owner. **Status: requests, not agreed.**

[API_AND_DATABASE_CONTRACTS.md](API_AND_DATABASE_CONTRACTS.md) is the source of truth. The frontend now follows it:
`frontend/src/types/api.ts` copies the response types it uses, and `frontend/src/lib/api/from-api.ts` turns them into
what the pages show. If a response type changes, both files need the same change.

## Used now

| Request | Used for |
| --- | --- |
| `GET /site-settings` | Contact details, WhatsApp number, founding year |
| `GET /categories` | Homepage sofa types, and category names on projects |
| `GET /products?featured=true&pageSize=4` | Homepage sofas |
| `GET /materials` | Homepage fabric band. Only fabrics with a `closeup` image appear |
| `GET /projects?featured=true&pageSize=2` | Homepage and About projects. Projects without a photo are left out |
| `GET /testimonials?featured=true` | Homepage quotes |

Answers are reused for five minutes. If a refresh fails, visitors keep seeing the last good answer. An empty list is
normal: the section is left out.

## Requests

1. **Contact details in `site-settings`.** Please agree these keys, and make each one public once the owners confirm it:

   | Key | Value |
   | --- | --- |
   | `contact.whatsapp_number` (exists, private) | Digits only, with country code |
   | `business.established_year` (exists, private) | Four-digit year |
   | `contact.phone`, `contact.email`, `contact.opening_hours` (new) | Text |
   | `contact.address_lines` (new) | List of text lines |

   The frontend hides anything missing, empty or starting with `[`, so a placeholder never reaches a visitor.
2. **Hero photo.** The homepage needs two crops of one sofa: wide (about 2400x1200) and tall (about 1080x1920), each with
   alt text. The API has no place for them yet. Until then the hero shows the logo.
3. **Public Supabase address.** Images arrive as a bucket and a path, so the frontend needs `NEXT_PUBLIC_SUPABASE_URL` to
   show them. It is needed when the site is built, not only when it runs.
