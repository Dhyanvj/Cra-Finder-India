# Car Finder India 2.0 release report

9 December 2026. Local Next.js App Router static export verified on macOS with Node 24.23.0. The production artifact is `out/`. The [implementation plan](v2-plan.md) records the screenshot audit, art prompt and version 1 rollback archive.

## Release scope and decisions

- A full-width original concept cover, SVG brand family, favicon, app icon and social artwork replace the original road-loop hero. The budget segments and curated powertrains link into the catalogue and shorter educational pages.
- The original low-poly car in the showroom is built from procedural Three.js meshes. It orbits with pointer or touch drag, has accessible camera presets and reset, caps pixel density, renders on demand and releases its canvas outside the viewport. The still is available without WebGL, under reduced motion or when data saver is detected. The 3D chunk is loaded when the visitor opens the showroom.
- The four-step wizard retains all 11 original inputs, a review and reset, keyboard selection and in-memory answers. Results show eligible alternatives, three comparable energy and emissions charts, payback when the winning pair has enough information, and explicit missing-data states. The original numerical regression remains separate from the live catalogue.
- The asset manifest records explicit licence and applicability for 12 distinct real photographs. The locally generated concept art is used for editorial and showroom context. Galleries label earlier-generation or different-trim images where applicable and show fallback wording for unavailable vehicle photos. Current coverage details are in the [photo report](photo-coverage.md).
- Per-field evidence and the original data stay outside public raw downloads. Reviewed ex-showroom prices replace the derived value only where sourced. The new cost estimates in the expanded catalogue can change candidate scores. Review scopes, suspected duplicates, availability corrections and additional candidates are recorded in the [research queue](catalogue-research-queue.md).

## Catalogue and coverage

| Status                                                    |      Records |
| --------------------------------------------------------- | -----------: |
| Original workbook records retained                        |           39 |
| Reviewed additions                                        |           72 |
| Total static variant records                              |          111 |
| Active recommendation and catalogue records               |          106 |
| Archived legacy variants                                  |            5 |
| Active petrol / strong hybrid / electric                  | 59 / 12 / 35 |
| Active variants with at least seven seats                 |           17 |
| Active variants without usable efficiency                 |           32 |
| Active variants with independently scoped safety evidence |            3 |
| Distinct model photographs                                |           12 |
| Models with licensed photos, including archived models    |            6 |
| Active variants with at least one licensed model photo    |            5 |
| Active variants awaiting approved photos                  |          101 |

The five archived variants include the Volvo XC40 mild hybrid, two original XEV 9e trims, the BMW i4 eDrive35 and the Ioniq 5 72.6 kWh. Their historical pages retain traceability. The 34 other original records are research snapshots with gaps in exact trim, availability, price, or specifications. The target of 100–150 verified variants remains open. The total exceeds 100 active variants with reviewed additions and inherited research records combined.

| Ahmedabad on-road price band | Active |
| ---------------------------- | -----: |
| Under ₹5 lakh                |      2 |
| ₹5–10 lakh                   |     28 |
| ₹10–15 lakh                  |     19 |
| ₹15–20 lakh                  |     14 |
| ₹20–30 lakh                  |     11 |
| ₹30–50 lakh                  |      8 |
| ₹50–75 lakh                  |     16 |
| ₹75 lakh–₹1 crore            |      8 |

Lower bounds are inclusive. The upper bound is exclusive except ₹1 crore in the final band. Active body style coverage is 43 SUV, 14 hatchback, 9 sedan, 6 MPV and 34 unspecified. These counts and photo intake details are independently tracked in the [generated data-quality report](data-quality.json). The 112 original workbook notices are retained for archival accountability.

The independent original fixture produces Tata Punch EV, Hyundai Creta and Maruti Victoris with a modelled EV payback of 0.74 years. The expanded default profile scores 32 variants and gives Tata Punch EV, Hyundai Alcazar and Maruti Victoris. Its petrol pick has missing efficiency, so payback is explicitly unavailable. A ₹5 lakh budget and five seats now returns eligible petrol variants. Requiring seven seats at the same budget produces an empty result.

## Verification

| Check                                          | Version 1 rerun                                                                      | Version 2                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------- |
| Unit and integration                           | 56 passed                                                                            | 64 passed                                |
| Production browser tests                       | 21 passed                                                                            | 34 passed                                |
| Workbook/source parity                         | 39/39                                                                                | 39/39 on unchanged original workbook     |
| TypeScript, lint, formatting, production build | Prior release and static export                                                      | Passed                                   |
| Dependency audit                               | Prior release zero advisories                                                        | Zero advisories reported                 |
| Lighthouse mobile                              | 99 performance, 100 accessibility, 100 best practices, 100 SEO, 1.4 s LCP, 0.065 CLS | Completed, with route measurements below |

The Playwright suite passed in desktop Chromium, Firefox, WebKit and iPhone 13 WebKit emulation. The screenshot/reflow matrix and real WebGL test run in Chromium only, accounting for six browser-profile skips. All profiles checked static deep links, keyboard operation, reset and edit, gallery thumbnail/fullscreen controls and failures, theme, reduced motion, WebGL fallback, browser-side privacy, and automated axe checks, with zero axe violations in the audited states. Chromium tested a rendered WebGL canvas, pointer-driven scene movement, controls and reset. Viewport checks covered 320, 390, 768, 1024 and 1440 px, landscape and a 200% CSS zoom check. [Desktop and mobile screenshot overview](screenshots/overview.png)

The public build uses local assets and a per-page hashed-script CSP with the original evaluation and form-post restrictions. Raw spreadsheets, PDFs, local audit files and the unverified research queue are outside the export. Dynamic code generation is disabled for Zod before schema initialization. Three.js 0.187.0, React Three Fiber 9.8.2 and Drei 10.7.9 are pinned for React 19. Sharp 0.35.6 checks local asset dimensions and file signatures during data intake. Manrope and Space Grotesk replaced the version 1 font packages. [React Three Fiber compatibility guide](https://r3f.docs.pmnd.rs/getting-started/introduction)

## Mobile Lighthouse

| Route     | Performance | Accessibility | Best practices | SEO |   LCP |   CLS |   TBT |
| --------- | ----------: | ------------: | -------------: | --: | ----: | ----: | ----: |
| Home      |          99 |           100 |            100 | 100 | 2.2 s | 0.002 | 10 ms |
| Finder    |          99 |           100 |            100 | 100 | 1.7 s |     0 | 20 ms |
| Catalogue |          99 |           100 |            100 | 100 | 1.7 s |     0 |  0 ms |

Lighthouse 13.7.0 ran in local headless Chrome with the mobile navigation profile. The emulated display was 412 × 823 px with 150 ms simulated round-trip time, 1,638.4 Kbps throughput and 4× CPU slowdown. The initial catalogue rendered its filters after hydration. The final build renders the first catalogue view in static HTML and sends compact data to interactive routes. This reduced finder HTML from about 400 KB to 148 KB and catalogue HTML from about 388 KB to 160 KB before compression. Full field-by-field evidence stays on the individual variant pages. These are lab observations, and field INP remains unmeasured.

## Before a public release

Complete physical-phone and manual screen-reader checks, verify selected host headers and cache/rollback behaviour under HTTPS, and review the remaining original-market records and missing assets. Lab performance does not measure real-user INP. The version 2 implementation and test servers remained local.
