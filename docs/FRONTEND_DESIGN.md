# Frontend Design — Sri Kumaran Furn and Sofas

| | |
| :--- | :--- |
| **Status** | Public pages built. Admin screens, privacy and terms are not. |
| **Date** | 26 December 2026 |
| **Written for** | Elango (frontend) and Dhakshatha (backend) |
| **Builds on** | [README](../README.md) · [Architecture](./ARCHITECTURE.md) · [API contracts](./API_AND_DATABASE_CONTRACTS.md) · [Roadmap](./ROADMAP.md) |

Items marked **Proposed** are suggestions made while writing this document. Nobody has agreed to them yet, so please challenge them.

---

## 1. What we are building and why

A premium showcase website for a sofa manufacturer. Customers look at sofas, explore fabrics, try combinations in 3D, and then send an enquiry on WhatsApp. That enquiry is the one result the site exists to produce.

**The site must**

- feel like an established furniture brand, not a template;
- work very well on a mid-range phone;
- show only real sofas, real fabrics and real customer projects;
- make a WhatsApp enquiry easy from every product, fabric, project and 3D view.

**The site will not have**

- a cart, checkout, payments or prices;
- customer accounts;
- an "Our Manufacturing Process" section;
- any wording that calls the business a retail showroom.

**It has failed, even if everything works, if** it shows invented facts, passes stock photos off as the company's work, or feels slow on a phone.

---

## 2. Decisions needed

### From the family

| # | Question | Until it is answered |
| :---: | :--- | :--- |
| F1 | **Which founding year is correct?** | Answered: 1999, as in the logo. |
| F2 | Is +91 99940 93379 on WhatsApp? Are the address and hours right? | The site shows what the business's own Google listing shows. All of it is in `frontend/src/content/business.ts`, and settings saved in the backend replace it. |
| F3 | Can every shape, size range, arm, leg and fabric in the design tool really be made? | They are drawn as designs to start from, never as stock. Ranges are in `frontend/src/lib/sofa/options.ts`. |
| F4 | Real photos of sofas, fabrics and finished projects | Pictures are 3D drawings, and the site says so. Our Creations links to the Google page. |
| F5 | Photos and measurements of real models, to compare with the 3D drawing | The 3D sofa follows common upholstery sizes |
| F6 | Is the family comfortable with how the vel is used (section 5.5)? | We follow the careful rules in that section |

### From Dhakshatha

| # | Question | Proposed answer |
| :---: | :--- | :--- |
| T1 | Can the frontend live in `/frontend` instead of the shared root `src/`? | Yes (section 3) |
| T2 | If so, where do the `/api/v1` endpoints run? The current plan puts them inside the same Next.js app. | Dhakshatha's choice. The frontend only needs one base address. |
| T3 | Will you create the `develop` branch? It does not exist yet. | Yes, before the first code pull request |
| T4 | Can you define the seven missing response types in section 7.3? | Elango drafts them, both approve |
| T5 | Is the Supabase browser key called `PUBLISHABLE_KEY` or `ANON_KEY`? The prompt and the Git guide differ. | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |

---

## 3. Approaches considered

| Approach | Good | Costs |
| :--- | :--- | :--- |
| **A. Separate app in `/frontend`** (chosen by Elango) | Clear ownership, few merge conflicts, frontend can start on sample data | The API needs its own home, and shared types must be kept in step |
| B. One Next.js app at the root, as in the current docs | One deployment, types shared automatically | Both developers edit the same `package.json`, config and build |
| C. Monorepo with a shared types package | Clean type sharing | More tooling than a two-person project needs |

**If A is approved, these shared docs need a small update**, in one pull request that both developers approve:

- `ARCHITECTURE.md` sections 2, 4 and 8: folder layout and where the API runs
- `TEAM_RESPONSIBILITIES.md` section 4: ownership paths
- `ROADMAP.md` P2.2 and P2.4: Elango sets up `/frontend`; Dhakshatha sets up the backend and CI
- `GIT_COLLABORATION.md` section 7: setup steps and environment variables

This document does not change those files.

---

## 4. Technology

Published versions checked on 26 December 2026.

| Part | Choice | Note |
| :--- | :--- | :--- |
| Framework | Next.js 16.5, App Router | |
| UI library | React 19.3 | React Three Fiber 9.8 requires React below 19.4 |
| Language | TypeScript **6.0**, strict | Not 7.1: Next.js's lint tooling supports versions below 6.1 |
| Styling | Tailwind CSS 4.3 | Colours and type sizes defined once as tokens |
| Animation | Motion 15, imported from `motion/react` | The current name for Framer Motion |
| 3D | Three.js 0.188, React Three Fiber 9.8, Drei 10.7 | Loaded only on 3D pages |
| Tests | Vitest 5, Playwright 1.66 | |
| Packages | npm, Node.js 24 | **Proposed** |

**Proposed:** use the browser's own `<dialog>` element for drawers and the photo viewer, and the browser's own scrolling. Neither then needs an extra library. No scroll effect may take control away from the visitor.

---

## 5. Visual design

### 5.1 Direction

Calm ivory rooms, deep teal for authority, and gold used the way a craftsman uses brass: thin, and only where it matters. Photographs of sofas and fabric carry the pages, so the interface around them stays quiet.

Three ideas make the site recognisably this brand:

1. **The gold line.** The logo has a fine gold rule with a small diamond. That line opens major sections and draws itself in once.
2. **The fabric band.** A full-width, close-up fabric photograph on the homepage. Choosing another fabric changes the whole band, so visitors feel the material before they read about it.
3. **The tape measure.** The homepage asks how much wall the visitor has. Moving the marker redraws a 3D sofa to fill it. Every size on the site is set with the same control.

### 5.2 Colours

All taken from the logo file, except linen, the slightly darker ivory, and the error red.

| Token | Value | Use | Contrast |
| :--- | :--- | :--- | :--- |
| Ivory | `#FBF7EE` | Main background | – |
| Linen | `#F3EBDC` | Alternate sections | – |
| Teal | `#0D3B40` | Headings, text, buttons | 11.4 on ivory |
| Deep teal | `#072428` | Footer, 3D backdrop | 15.2 with ivory text |
| Champagne | `#E2BC74` | Lines and text **on teal only** | 6.8 on teal |
| Antique gold | `#8A5D1E` | Gold text **on ivory** | 5.4 on ivory |
| Walnut | `#4B2B0A` | Small warm accents | 11.9 on ivory |
| Stone | `#5B4A3E` | Secondary text | 7.9 on ivory |
| Error | `#9F2A1D` | Form errors only | 7.0 on ivory |

Normal text needs at least 4.5. Champagne on ivory scores only 1.7, so it must never be used for text there. The logo's ruby red stays inside the logo.

### 5.3 Type

- **Bodoni Moda** for headings, as in the logo. Its thin strokes break up at small sizes, so never below 28 px.
- **Jost** for everything else, at 17–18 px for reading text.
- Wide-spaced capitals belong to the logo. Section headings use normal sentence case.

### 5.4 Layout and motion

- 12-column grid on desktop, 4 on phones. Content is at most 1280 px wide; photographs may run full width.
- Square or barely rounded corners. Thin lines separate content, not shadows and boxes.
- Images reveal once as they enter. Buttons and links respond within 200 ms.
- With reduced motion turned on, movement stops and content simply appears.

### 5.5 Logo use

- Light horizontal logo in the header, dark version in the footer, simplified mark for the browser icon and small sizes.
- The animated logo plays once per visit in the homepage introduction, without its repeating shine. It never delays the page.
- **Proposed:** the vel is a sacred symbol, so it appears only as part of the logo. It is never cropped, and never used as a pattern, bullet point or loading spinner.

---

## 6. Pages

| Address | Page |
| :--- | :--- |
| `/` | Homepage |
| `/about` | About us |
| `/sofas` | Full catalogue with filters |
| `/sofas/category/[slug]` | One sofa category |
| `/sofas/[slug]` | One sofa |
| `/materials` | Fabric and Material Studio |
| `/visualiser` and `/visualiser/[slug]` | Choose a 3D sofa, then customise it |
| `/creations` and `/creations/[slug]` | Our Creations |
| `/contact` | Contact |
| `/admin/...` | Admin screens, built last |

Privacy and Terms pages are added when the family approves the text. Testimonials are a homepage section, not a page.

### 6.1 Homepage

In order: hero, the wall slider with a live 3D sofa, shapes, fabric band, introduction with what the business does, finished sofas, testimonials, link to Google reviews, enquiry.

Finished sofas and testimonials come only from the backend. Without them, those sections are left out.

### 6.2 Sofa categories and one sofa

Categories come from the API, so the family can add or remove them: L-shaped, U-shaped, two-seater, three-seater, recliner, designer and custom. Only the types the business really supplies are shown.

**Two kinds of sofa share these pages.** Models from the backend have photographs and come first. The designs in `frontend/src/content/designs.ts` are drawn in 3D and are always there to start from. If both use the same address, the drawn design wins, so product slugs must differ from the ones in that file.

**One sofa page:** pictures, a 3D view for drawn designs, description, details, fabrics and the enquiry. A drawn design can be opened in the design tool to change it.

### 6.3 Fabric and Material Studio

A list of fabrics beside one large close-up photograph of the real material. The planned fabrics are velvet, chenille, bouclé, linen, leather, leatherette and suede, plus any others the family adds. Only available ones are shown.

Choosing a fabric shows its description, care notes and colours. A note always says that colours on a screen are approximate.

### 6.4 3D visualiser

```text
┌───────────────────────────────┬──────────────┐
│                               │ Sofa         │
│                               │ Fabric       │
│       [ rotating sofa ]       │ Colour       │
│                               │              │
│ Front  Side  Back  Top  Reset │ Enquire      │
└───────────────────────────────┴──────────────┘
 On phones the choices move below the sofa.
```

- The sofa is built from its measurements in the browser (`frontend/src/lib/sofa/geometry.ts`), so shape and size can change, not only colour. No model files are needed.
- Fabrics are real surface materials with their own relief and sheen. This is not image recolouring.
- The still pictures are rendered in Blender from the same geometry (`frontend/scripts/render/`), so a picture and the 3D view always show the same sofa.
- Drag to turn. Buttons give the front, side, back and top views and move closer, so no gesture is required. The page still scrolls when a finger moves over the sofa.
- The whole design is kept in the page address, so it can be shared without an account and is still there on going back.
- Sizes can also be set one centimetre at a time, and "Start again" can be undone.
- Where 3D cannot run, a still picture takes its place and every choice still works. If it only failed to load, it can be tried again.
- The API can also describe GLB models. Nothing on the site uses them yet.

### 6.5 WhatsApp enquiry

1. The visitor taps "Ask about this sofa". A drawer opens with their choices already in the message.
2. They can add a question of up to 500 characters and their name. The message updates as they type.
3. They tap "Open WhatsApp", which is an ordinary link.
4. They press send themselves, inside WhatsApp.

The message is written in the browser, so an enquiry never depends on the API. When the backend is on, the site also records which sofa was asked about. The name and question are not sent to it.

---

## 7. How it connects to the backend

### 7.1 Data flow

```text
Pages rendered on the server ────────────→ API base address
Browser (enquiry, 3D) → /api/v1 on our site → API base address
```

Browser requests go through the website's own address, which Next.js forwards to the API. This avoids cross-site permission problems and keeps admin login cookies on one site.

All requests go through one typed client. Pages never call Supabase tables directly.

**Freshness (Proposed):** public pages are cached for a few minutes, so an admin change appears shortly after saving. This avoids giving the frontend a private refresh key.

### 7.2 Without the backend

- `NEXT_PUBLIC_USE_SAMPLE_DATA=true` runs the site on its own content, without calling the backend. Search engines are then told not to index it. No invented products, projects or reviews exist anywhere in the site.
- With the backend on but failing, pages still appear with the site's own content, and the failure is logged. Only the page of a single backend product shows an error.

### 7.3 Gaps in the current API contract

`docs/API_REQUIREMENTS.md` lists only what is missing and links to the existing contract for everything else, so there are never two versions of the same rule.

### 7.4 Environment variables

`frontend/.env.example` lists them. `BACKEND_URL` is read only on the server, while the site runs. On Vercel the service binding provides it, so nobody sets it there. Browser requests use `/api/v1/...` on the same domain.

Search and sharing links use the address Vercel gives the project. The frontend never holds a secret key.

---

## 8. Folder layout

```text
frontend/
├── public/                Logo, pictures, fabric textures for 3D
├── scripts/render/        Makes the pictures and textures (Blender and Python)
├── src/
│   ├── app/               Pages
│   ├── components/        Grouped by page, plus ui/, layout/ and three/
│   ├── content/           Business facts, designs, fabrics, picture list
│   ├── lib/api/           Typed API client
│   ├── lib/sofa/          The sofa: options, geometry, surfaces
│   └── types/             Types matching the API contract
└── tests/                 Browser tests with a stand-in backend
```

To redo the pictures after changing the geometry, from `frontend/`:

```text
python scripts/render/textures.py public/fabrics
node scripts/render/export.mts <models>
blender -b --factory-startup -P scripts/render/render.py -- <models> <renders>
python scripts/render/pack.py <renders> public/images
```

---

## 9. Quality bar

| Area | Requirement |
| :--- | :--- |
| Speed | Largest content within 2.5 s, response to taps within 200 ms, layout shift below 0.1 |
| 3D | Loaded only when a 3D view comes into sight, and never needed to read a page |
| Accessibility | WCAG 2.1 AA, full keyboard use, visible focus, reduced motion |
| Screens | Checked from 320 to 1920 px with no sideways scrolling |
| Browsers | Chrome, Safari and Firefox engines, plus one real mid-range phone |
| States | Every data view has loading, empty and error versions. If the API fails during a refresh, visitors keep seeing the last good page |

**Automated tests cover:** browsing from home to a sofa, filtering, fabric choice, the full enquiry flow, every link, the site without a backend, the mobile menu by keyboard, and phone use (touch sizes, the way back, the keyboard, slow and failed loading). The results of the last full check are in [audit-2026-12](audit-2026-12/README.md).

---

## 10. Build order

Each stage ends with a pull request, screenshots at phone and desktop size, and passing checks.

| Stage | Work | Finished when |
| :---: | :--- | :--- |
| 1 | App setup, design tokens, logo files, header, footer, mobile menu | The shell works by keyboard at all four widths |
| 2 | Homepage, About, Contact | Elango approves the homepage look **before** later pages copy it |
| 3 | Catalogue, categories, sofa pages | Browsing works, including empty and error states |
| 4 | Material Studio, Our Creations, testimonials | Fabric choice and photo viewer work by touch and keyboard |
| 5 | WhatsApp enquiry on every relevant page | The previewed message matches what opens in WhatsApp |
| 6 | 3D visualiser | Works on a real phone, and every fallback in 6.4 is tested |
| 7 | Admin screens, then final checks | Needs Dhakshatha's login and admin APIs |

Stages 1–6 are built. A stage is not "live" until it runs on the real API with real content.

**Branches:** work happens on `feature/elango-frontend`, with pull requests into `develop`. Nothing is pushed straight to `main`.

---

## 11. Main risks

| Risk | Response |
| :--- | :--- |
| Real photos arrive late | Pages are designed to hide empty sections. Photos are the biggest influence on whether the site feels premium, so start collecting them now. |
| API and frontend types drift apart | Contract changes need both approvals |

---

## 12. Left to the builder

Exact spacing values, animation timings within section 5.4, component names, filter layout, and the wording of helper text, provided it adds no business claims.

---

## 13. Approval

Website code starts after both approvals.

| Reviewer | Approving | Status | Date |
| :--- | :--- | :---: | :---: |
| **Elango** | The whole document | Pending | |
| **Dhakshatha** | Sections 2, 3, 6.4 limits, 6.5 and 7 | Pending | |
