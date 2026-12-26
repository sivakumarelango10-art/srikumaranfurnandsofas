# Frontend audit, 26 December 2026

Written for Elango (frontend) and Dhakshatha (backend). Section 23 is for Dhakshatha.

Status words: **FIXED AND VERIFIED** (failed before, passes now), **FIXED, VERIFICATION PENDING**, **NOT FIXED**, **BLOCKED**, **NOT APPLICABLE**.

## 1. Summary

The public site was audited page by page and the faults found in it were repaired. Thirty-six new regression checks were run on the unchanged build in two browsers first: 63 of 72 runs failed. All of them pass now, with three more checks added along the way.

- The most serious frontend faults were lost input on slow phones, a design that was lost on going back, and form fields hidden behind a button on small screens.
- The home page no longer loads 3D until the visitor reaches it. It sends 58% less script, and start-up blocks a slowed phone 86% less.
- One backend fault is critical: a single request can stop the server (section 23).
- The admin dashboard does not exist, so it was not audited.
- Everything ran on emulated phones. No physical iPhone or Android phone was used.

## 2. What was inspected

| Area | Covered |
| --- | --- |
| Pages | Home, sofas, sofa kind, drawn sofa, backend sofa, design tool, fabrics, creations, one creation, about, contact, not found, error |
| Parts | Header, menu, footer, gallery, 3D view, wall slider, fabric studio, catalogue filters, enquiry form, all links and buttons |
| Code | All of `frontend/src`, `frontend/tests`, `frontend/scripts`, build and test configuration, environment examples |
| Backend | Read only, and run locally against a stand-in database: router, limits, validation, enquiry endpoint, access rules, storage rules |
| Not present | `/admin` screens, sign-in, customer accounts, privacy and terms pages |

## 3. Critical problems

| Problem | Where | Status |
| --- | --- | --- |
| One kind of malformed address stops the backend process | `backend/src/routes/router.ts` | NOT FIXED, backend-owned |

No critical fault was found in the frontend.

## 4 and 5. Faults reproduced and fixed

Each one has a regression test in `frontend/tests/phone.spec.ts` unless another place is named.

| Severity | Where | Cause | Fix | Status |
| --- | --- | --- | --- | --- |
| High | Every slider and choice | A choice made before the page's code had loaded was thrown away when it did | Early choices are repeated once the page is ready (`early-choices.tsx`). The slider's demonstration no longer overwrites them | FIXED AND VERIFIED |
| High | `/visualiser` | Going back restored the first design and overwrote the address with it | The design is read from the address on return | FIXED AND VERIFIED |
| High | `/visualiser` | Updating the address through the router could cancel the page just asked for | Only the address is changed; the router takes no part | FIXED AND VERIFIED |
| High | Enquiry form | On short screens and with the keyboard open, the name field sat behind the WhatsApp button | Smaller button area, scroll margins, and no fixed button below 320 px of height | FIXED AND VERIFIED |
| High | `/visualiser` in some in-app browsers | "Copy the link" crashed where there is no clipboard | The failure is handled and explained | FIXED AND VERIFIED |
| High | 3D view | A failed download could not be tried again, and its message lay behind the view buttons | "Try 3D again", with the message in the clear. A device without 3D gets its own message | FIXED AND VERIFIED |
| Medium | Enquiry form | Three taps on "Open WhatsApp" recorded three enquiries | One record for each different enquiry | FIXED AND VERIFIED |
| Medium | Creations and models | Only the first page of a long list was read, so later entries gave "not found" | All pages are read | FIXED AND VERIFIED |
| Medium | 3D view on slow devices | Each step of the opening turn was capped for 30 pictures a second. A device drawing 5 a second needed over 8 seconds, and the page was sluggish all the while | Steps follow the real time passed. It settles in about 2 seconds (measured by counting drawings, no automatic test) | FIXED AND VERIFIED |
| Medium | `lib/api/client.ts` | A backend that hangs would hold a page up without limit | Given up after 8 seconds (unit test in `client.test.ts`) | FIXED AND VERIFIED |
| Medium | Backend sofa without photographs | An empty space at the top | An explanation and a way to ask | FIXED AND VERIFIED |
| Low | Whole site | If the page frame itself failed, visitors saw the framework's plain error page | `global-error.tsx` with the phone number | FIXED, VERIFICATION PENDING: not forced to happen |

## 6. Interface

- A thin line shows that the next page is on its way when the connection is slow. FIXED AND VERIFIED
- "Start again" appears in the design tool once something has changed, followed by "Undo". FIXED AND VERIFIED
- A filter without results and a fabric without colours now say what to do next. FIXED, VERIFICATION PENDING: seen in the code, not with real data.
- The founding year comes from `content/business.ts` alone.

## 7. Phones

- "Show sizes" and the zoom buttons were missing from the design tool on phones. They are there now. FIXED AND VERIFIED
- Sizes can be set one centimetre at a time with − and + buttons. FIXED AND VERIFIED
- On a phone held sideways the sofa and its choices stand side by side, and the menu fits without scrolling. FIXED AND VERIFIED, by eye on 844 × 390.

## 8. iPhone

- Pages use the whole screen, and nothing sits under the notch or the home bar. FIXED AND VERIFIED in Chrome with simulated edges. Safari's engine cannot simulate them, so that one test is skipped there.
- The iPhone keyboard lies over the page. The enquiry form now fits the part that stays visible. FIXED, VERIFICATION PENDING: tested by simulating the covered height, not with a real keyboard.
- Home-screen icon added. FIXED AND VERIFIED

## 9. Android

- The enquiry form fits the part of the screen that the keyboard leaves free, as on the iPhone. FIXED, VERIFICATION PENDING on a real phone.
- The tests now also run as a Pixel 7. FIXED AND VERIFIED

## 10. Forms

The only form is the WhatsApp enquiry. No field is required and no account is needed. Text is 16 px or larger, so iPhones do not zoom in. What was typed stays after closing. The name field starts with a capital letter and offers a Done key. The site never claims that a message was sent; it says that nothing is sent until the visitor presses send in WhatsApp.

## 11. Navigation and touch

- Sofa, sofa kind, creation and design tool pages have a way back at the top. In the design tool it returns to the previous page, or to all sofas when there is none. Pages in the main menu have none on purpose. FIXED AND VERIFIED
- Footer links "Sofas" and "About", and the fabric choices "Velvet" and "Linen", were 39 to 43 px wide. Everything is now at least 44 × 44 px. FIXED AND VERIFIED

## 12. Accessibility

Lighthouse accessibility is 100 on the home page, a sofa page and the design tool (mobile) and on the contact page (desktop). Keyboard use of the menu, form and design tool is tested. Reduced motion is respected. No screen reader was used: VERIFICATION PENDING.

## 13. Performance

Pixel 7 emulation, 9 Mbit/s, processor slowed four times, local production build.

| Page | Main content shown | Layout shift | Script before → after | Pictures before → after |
| --- | --- | --- | --- | --- |
| Home | 0.75 s | 0 | 499 → 210 KB | 214 → 52 KB |
| Design tool | 0.53 s | 0 | 490 → 490 KB | 176 → 176 KB |
| Sofas | 0.60 s | 0 | 201 → 201 KB | 12 → 12 KB |
| Contact | 0.57 s | 0 | 194 → 194 KB | 2 → 2 KB |

Time during which the page cannot answer, with a real graphics chip and the processor slowed four times:

| Page | Before | After | Longest freeze before → after |
| --- | --- | --- | --- |
| Home | 2,128 ms | 288 ms | 789 → 200 ms |
| Design tool | 2,220 ms | 1,605 ms | 756 → 507 ms |

The 3D library is 285 KB of the script, and starting it is still the slowest moment of the design tool. The still picture is shown meanwhile. These are single measurements on one computer, not figures from visitors.

Opening and closing a 3D view 20 times leaves memory steady at 10.8 MB, so nothing leaks.

## 14. Code changes

- `SiteLink` and `BackLink` replace repeated link code.
- The 3D view loads its own code, so that loading can fail and be repeated.
- No framework, service or package was added in this audit, and none was upgraded.
- There is no `loading.tsx` on purpose: with it, missing sofas would answer 200 instead of 404.

## 15. Security

| Finding | Status |
| --- | --- |
| The site could be shown inside another site's frame, and sent no protective headers | FIXED AND VERIFIED in `next.config.ts` |
| Scripts are not restricted by the content policy. That needs a new code on every request, which would end page caching | NOT FIXED, accepted for a site without accounts |
| Browser files searched for keys, database addresses and backend settings | None found |
| `npm audit`, frontend | 0 vulnerabilities |
| Backend findings | Section 23 |

This was a review, not a penetration test. It does not prove that the site is secure.

## 16 and 17. Tests

| Check | Result |
| --- | --- |
| Type check (`tsc --noEmit`) | No errors |
| Lint (`eslint .`) | No errors, no warnings |
| Unit tests (`npm test`) | 85 of 85 passed |
| Browser tests, desktop Chrome, Pixel 7 and iPhone 14 emulation (`npx playwright test`) | 257 passed, 1 skipped, 0 failed, in three full runs in a row |

The skipped test simulates a notch, which Safari's engine does not offer.

Added: `phone.spec.ts` with 39 checks on each device, a unit test for a backend that never answers, and the Pixel 7.

Earlier full runs each had one or two failing checks, a different one nearly every time. (The first of them also showed a console message in Safari, caused by a setting that has been removed.) Two causes were found:

- The 3D view kept a slow device busy for too long. This was a real fault and is repaired (section 5).
- The test browsers drew 3D with the processor instead of the graphics chip. Leaving a page while its 3D was starting then kept the next page blank for over 4 seconds, and longer under load. With a graphics chip the next page appears in about 0.3 seconds, in 31 of 31 tries. The tests now use the chip where there is one. No check was removed or loosened, and failed checks are not repeated.

Not covered by tests: the admin area (NOT APPLICABLE), real WhatsApp delivery, and a real Supabase project.

## 18. Screens checked

Twelve pages, the menu and the enquiry form were opened at 21 sizes: 320×568, 360×640, 375×667, 384×832, 390×844, 393×852, 412×915, 430×932, 440×956, sideways 667×375, 844×390 and 932×430, tablets 768×1024, 820×1180, 1024×768 and 1180×820, and computers 1280×800, 1366×768, 1440×900, 1920×1080 and 2560×1440.

Checked for: sideways scrolling, cut-off or off-screen controls, controls under 44 px, and form text under 16 px. Before: small controls on every page. After: nothing found. All sizes are emulated.

## 19. Pictures

Before and after on a phone. The round "N" in the older pictures belongs to the development server. The recliner is missing afterwards because the test backend marks it as unavailable.

![Phone, before and after](phone.webp)

![Computer, before and after](desktop.webp)

![Phone held sideways](sideways.webp)

Tablet and special states, after only. No tablet pictures were taken before the changes.

![Tablet and special states](tablet-and-states.webp)

## 20. Build

`next build` succeeds. Type check and lint report nothing.

## 21. Branch

`feature/mobile-ux-audit`, from `main` at `a3f9b43`. It also contains the complete frontend that had not been committed before. Nothing was pushed to `main`, and nothing was deployed.

## 22. Still open

| Item | Status |
| --- | --- |
| Admin dashboard screens | Missing. Decision D5 is open |
| Privacy and terms pages | Missing. The text must come from the business |
| Real photographs, and which shapes and fabrics are really made | BLOCKED: needs the business (F2 to F5 in `FRONTEND_DESIGN.md`) |
| Physical iPhone and Android phone, screen reader | NOT FIXED: not available here |
| Console note about `THREE.Clock` | NOT FIXED: comes from React Three Fiber and is harmless |

## 23. For Dhakshatha

Nothing in `/backend` or `/database` was changed. Each finding was reproduced on a local copy, except where noted. This repository is public, so the exact requests are not written here. Elango has them.

| Severity | Finding | Proposed fix |
| --- | --- | --- |
| **Critical** | One kind of malformed address stops the process, because `backend/src/routes/router.ts` reads the address outside its error handling | Read it inside the error handling and answer 400 |
| High | The request limit can be avoided, because it trusts an address that the caller supplies. The count is also kept separately in each running copy (from reading the code) | Trust only the address the platform sets, and keep the count in one place |
| High | The limit of 60 requests a minute also counts the site's own server. All its requests share one address, so a busy moment can leave pages without content (from reading the code) | Exempt the internal service connection, or give it a higher limit |
| Medium | A badly encoded address answers 500 | Catch the decoding error and answer 400 |
| Low | The enquiry endpoint accepts repeats and unknown sofas | Ignore repeats within a short time |
| Low | Files in public storage can be read by anyone with the address | Keep drafts out of those buckets, as your notes already say |

In good order: access rules on all 14 tables, roles kept where users cannot edit them, admin closed by default, no secrets exposed, all 6 backend tests passing.

The frontend needs no change to the API contract. It now relies on `meta.totalPages` in lists, which the contract already describes.

## 24. Ready to deploy?

**The frontend is ready for a preview deployment.** For production, these come first: the critical backend fix, the request limit for the site's own server, a connected Supabase project, the facts and photographs from the business, and a check on one real iPhone and one real Android phone.
