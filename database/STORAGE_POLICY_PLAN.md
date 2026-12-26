# Supabase Storage Policy Plan — Sri Kumaran Furn and Sofas

> **Status:** `PREPARED ONLY` — No buckets created and no test assets uploaded to any live Supabase project.
> **SQL Reference:** [0004_storage_policies.sql](./migrations/0004_storage_policies.sql)

---

## 1. Planned Storage Buckets (5 Buckets)

| Bucket | Public? | Purpose | Allowed MIME Types | Max Size Ceiling | Recommended Runtime Target |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **`product-images`** | Yes *(published only)* | Ready-made & custom sofa model photos | `image/jpeg`, `image/png`, `image/webp`, `image/avif` | 15 MiB | ≤ 1.5 MiB optimised WebP/AVIF |
| **`material-textures`** | Yes *(published only)* | Physical swatch photos, macro close-ups & PBR maps | `image/jpeg`, `image/png`, `image/webp`, `image/avif` | 15 MiB | ≤ 1–2 MiB per PBR map (power-of-two) |
| **`customer-projects`** | Yes *(published only)* | "Our Creations" authentic customer delivery photos | `image/jpeg`, `image/png`, `image/webp`, `image/avif` | 15 MiB | ≤ 1.5 MiB optimised WebP/AVIF |
| **`sofa-3d-models`** | Yes *(published only)* | Optimised GLB/glTF 2.0 sofa models | `model/gltf-binary`, `application/octet-stream` *(verify `.glb` magic bytes `glTF`)* | 50 MiB | Target ≤ 5–10 MiB compressed (mobile!) |
| **`brand-assets`** | Yes *(approved only)* | Logos, OpenGraph covers & approved editorial imagery | `image/png`, `image/webp`, `image/jpeg`, `image/avif` | 5 MiB | ≤ 1 MiB |

> **Important Security Note on Public Buckets:** On Supabase Storage, objects inside a `public = true` bucket are accessible via `/storage/v1/object/public/<bucket>/<path>` CDN URLs directly (bypassing `storage.objects` SELECT RLS). **Never store private drafts, unconsented customer photos, or confidential originals inside a public bucket.** If draft/original staging is needed before publishing, add a dedicated `public = false` private bucket (e.g., `admin-staging`) accessed only via short-lived signed URLs for authenticated admins.

---

## 2. File Naming & Originals vs Optimised Layout

Never use raw user-supplied filenames (prevents collisions, cache bugs, and path traversal). Use generated UUIDs + version suffixes:

```text
product-images/
  originals/{productId}/{uuid}-v{n}.{ext}       # Move to private bucket if sensitive
  optimized/{productId}/{uuid}-w{width}.webp    # Web/CDN delivery derivative

material-textures/
  originals/{materialId}/{role}-{uuid}.{ext}
  optimized/{materialId}/{role}-{uuid}.webp     # swatch / closeup / pbr_albedo / pbr_normal / etc.

customer-projects/
  originals/{projectId}/{uuid}.{ext}
  optimized/{projectId}/{uuid}-w{width}.webp

sofa-3d-models/
  models/{productId}/v{version}-{uuid}.glb      # Versioned immutable GLB path

brand-assets/
  approved/{assetKey}-{uuid}.{ext}
```

**Backend validation enforced before signing uploads:**
- Lowercase extensions allowlist only.
- Reject `..`, leading `/`, null bytes, backslashes, or whitespace control chars.
- Verify MIME type against bucket allowlist **and** magic bytes on server-side ingestion where supported.
- **No unsanitised SVG uploads** in public buckets (stored-XSS risk).

---

## 3. Access Rules & RLS Policies

| Operation | `anon` | `authenticated` (non-admin) | `admin` / `super_admin` (`public.is_admin()`) |
| :--- | :---: | :---: | :---: |
| `SELECT` published objects | Allowed | Allowed | Allowed (including all prefixes) |
| `INSERT` (upload) | **Denied** | **Denied** | Allowed (validated path & MIME) |
| `UPDATE` (overwrite/metadata) | **Denied** | **Denied** | Allowed |
| `DELETE` | **Denied** | **Denied** | Allowed (coordinated with DB cleanup) |

---

## 4. Image Optimisation & 3D Asset Delivery

- **Images:** Generate responsive optimised WebP/AVIF derivatives (e.g., 640px, 1280px, 1920px widths) before publishing or use Supabase Image Transformations (verify plan tier before relying on it). Store both `storage_path` and `optimized_path` in PostgreSQL.
- **3D Models:** Export from Blender with clean UV unwrap, real-world texel density, stripped unused lights/cameras, standardised material slot names, and Draco/Meshopt compression.
- **Caching:** Apply `Cache-Control: public, max-age=31536000, immutable` on versioned UUID paths. Never overwrite an existing published filename — upload a new version and flip `is_active` / path atomically in PostgreSQL.
- **CORS (`sofa-3d-models` & `material-textures`):** Restrict cross-origin headers to approved frontend domain(s) + local dev origins so WebGL textures/GLB files load cleanly without opening unrestricted abuse.
