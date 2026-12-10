# Car Finder India release QA

10 December 2026. This release is a local static Next.js export. The [implementation plan](v3-plan.md) and [Version 2 release](v2-release.md) record the starting point and prior measurements.

## Experience

- Explore Cars has a powertrain selector, make and model filters, exact seating and transmission filters, price-basis controls, inclusive custom bounds, active filter chips and an advanced drawer. Engine displacement, published power, verified safety, official EV range and battery capacity filter only supported values. Sorts use compatible units and place missing values last. The result count updates before incremental paging.
- Comparison has a separate selection panel and empty state with additional spacing. The picker searches exact records. Two trims of the same model can be compared with distinct labels and gallery applicability. The comparison tray is held in the current tab.
- The galleries share controls for pointer and touch swipes, arrows, thumbnails, fullscreen, keyboard navigation, loading, and photo failure. Credit, licence and illustrative trim labels stay with each image. Approved files are locally served WebP with fixed aspect ratios and responsive sizes.
- A sun-and-moon switch uses a pre-paint local preference and supports returning to the device theme. Shortlisted variant IDs and manual theme choices are stored locally. The privacy page explains and clears these preferences, and clears the comparison selection for the open tab.
- The opt-in showroom retains real WebGL, drag orbit, a reset view and a static fallback. Device pixel ratio is capped, with a lower cap and fewer antialiasing samples on the constrained-device path. Rendering is on demand and the scene is unloaded offscreen. Reduced-motion and unavailable WebGL keep the still view available.
- The finder retains the 11 original inputs and calculation weights. It has a six-seat minimum choice and an optional higher price range. The original ₹5–100 lakh controls and defaults remain the starting profile.

## Catalogue and evidence

| Measure                                                          | Version 2 | This release |
| ---------------------------------------------------------------- | --------: | -----------: |
| Total variant records                                            |       111 |          165 |
| Active in catalogue                                              |       106 |          158 |
| Archived records with static pages                               |         5 |            7 |
| Active with a reviewed manufacturer listing                      |        72 |          143 |
| Active snapshot records with unresolved availability             |        34 |           15 |
| Active makes                                                     |        21 |           26 |
| Distinct active model IDs                                        |         — |          147 |
| Active seats of seven or more                                    |        17 |           25 |
| Active without usable modelled efficiency                        |        32 |           59 |
| Active with scoped crash-test evidence                           |         3 |            4 |
| Distinct approved photographs, including archived and historical |        12 |           25 |
| Photographs applicable to active variants                        |         — |           17 |
| Active variants with an applicable photo                         |         5 |           16 |
| Active variants waiting for a matching photo                     |       101 |          142 |

The new makes are Aston Martin, Jeep, Maserati, Porsche and Tesla. The import adds 54 reviewed records and applies revisions to 28 existing records, including 27 patch entries and an archive-only change to the old generic Kodiaq base record. The combined audit recorded 230 completed values and 26 corrected values, including corrections that cleared unsupported readings. Three archive directives include one already archived historical record. Thirty-nine workbook entries and their original scoring fixture remain separate from the live expansion.

| Active powertrain                   | Count |
| ----------------------------------- | ----: |
| Petrol including seven mild hybrids |    95 |
| Strong hybrid                       |    15 |
| Battery electric                    |    48 |

| Ahmedabad on-road band | Active variants |
| ---------------------- | --------------: |
| Under ₹5 lakh          |               2 |
| ₹5–10 lakh             |              37 |
| ₹10–15 lakh            |              34 |
| ₹15–20 lakh            |              16 |
| ₹20–30 lakh            |              15 |
| ₹30–50 lakh            |               9 |
| ₹50–75 lakh            |              20 |
| ₹75 lakh–₹1 crore      |               9 |
| ₹1–2 crore             |               8 |
| ₹2 crore and above     |               8 |

Each band includes its lower boundary, and each upper boundary belongs to the next band. The final band includes the ₹10 crore supported data ceiling. The active catalogue includes 92 SUVs, 18 hatchbacks, 18 sedans, 15 MPVs, four coupes, two convertibles and nine with unknown body style. Seating counts are two 2-seat, seven 4-seat, 121 5-seat, three 6-seat and 25 7-seat variants. The exact catalogue seat filter differs from the finder’s minimum-seat requirement.

The [generated data audit](data-quality.json) records the full per-field missing counts and eligible population. Across active records, 59 lack an official range or mileage, one has independent test data, 31 lack a dated price, 19 lack a transmission classification, 106 lack published power and 145 lack verified boot capacity. Of 110 combustion-engine vehicles, 34 lack verified displacement. Of 48 EVs, one lacks an attributable battery capacity and 47 lack battery warranty details. There are 154 active variants without scoped crash-test evidence. Ratings and mileage use the stated programme, cycle, trim and source. Unavailable values are excluded from applicable specification filters, with neutral or unavailable calculation treatment preserved.

The expansion and corrections files carry field-level evidence from manufacturer India sites and brochures, Bharat and Global NCAP where applicable, and secondary pricing and road-test evidence from sources including Autocar India, CarWale, Carandbike and V3Cars. Ahmedabad listing prices are estimates. Modelled city amounts and inherited snapshots are labelled. Case notes cover superseded model generations, the 2026 Q3 and Kodiaq replacements, incompatible independent tests and gross versus usable EV capacity. The market label indicates a product listing, with individual dealer stock unverified. [Legacy audit](vehicle-research-v3.md) · [Expansion evidence](../sources/catalog-expansion.v3.json) · [Corrections evidence](../sources/catalog-corrections.v3.json)

The 13 new photos were sourced with explicit CC0, CC BY or CC BY-SA terms, checked visually and converted to responsive WebP. International-market examples state their applicability and illustrative status, while older-generation Punch EV and Elevate assets are excluded from active galleries. Of the 158 active variants, 15 have one approved view and one has two. This release did not reach the four-to-eight view target. Any exact-variant photo without independently verified rights remains excluded. [Photo research and credits](photo-research-v3.md) · [Licence and applicability manifest](../public/assets-manifest.json) · [Coverage and missing assets](photo-coverage.md)

## Verification

- The unchanged original workbook passed 39/39 prototype checks. The production output contains all 165 detail routes. Every active record was retrieved using a combined model, trim, fuel and seat query, and 156 were eligible for the four-seat finder within the audited luxury ceiling. The remaining two are catalogue-only two-seaters. All original source hashes and regression fixtures passed. The 112 original import notices remain available for audit.
- Data import and validation, 71 unit and integration tests, TypeScript, ESLint, formatting and the static production build passed. The import verifies variant identity, HTTPS and attributable field evidence, safe paths, photo applicability, distinct content and rendition dimensions. Failure tests preserve the prior generated output and audit.
- Playwright passed 62 cases with 10 Chromium-only profile skips. It exercised desktop Chromium, Firefox and WebKit, plus iPhone 13 WebKit, Pixel 7 Chromium and iPad WebKit emulations. It covers the four-step recommendation flow, charging cases, storage, theme before hydration, combined filters, stable variant routes, duplicate prevention, same-model comparisons and gallery controls. A Chromium touch swipe navigated the gallery. The real WebGL and all-width matrices run in Chromium. The tests included gallery failure, reduced motion, WebGL fallback and axe scans in both themes.
- The width matrix covered 320, 375, 390, 430, 600, 768, 834, 1024, 1280, 1440, 1920, 2560 and 3840 px, landscape at 844 × 390 and CSS zoom at 200%. Internal comparison tables remain keyboard-scrollable. Screenshot review covered the home page, catalogue, compare, vehicle details, privacy and recommendations in two themes across 390, 834, 1280 and 1920 px. It also covered the filter drawer and comparison empty state. [Screenshot index](v3-screenshots/README.md)
- The npm lockfile audited with zero reported vulnerabilities. The release adds no dependencies, backend services, analytics or remote asset requests. Static route testing retains hashed script CSP, no unsafe evaluation and excluded raw sources.

## Performance

The catalogue keeps filters separate from the runtime schema library. The initial priority vehicle photo can paint before hydration. A 768-pixel WebP rendition avoids transferring the full-size image to suitable high-density mobile displays. Other gallery images retain their short reveal transitions. The static page omits advanced filter fields until the drawer is first opened to reduce transfer and initial rendering work. The Version 2 Lighthouse baseline was 99 performance and 100 accessibility, best practices and SEO across the home, finder and catalogue. Its mobile LCP was 2.2, 1.7 and 1.7 seconds respectively. The tests use a controlled local run. Browser hardware variation, WebGL frame rate on physical devices, real-user INP and field performance remain unmeasured. The Node-only workload check compares the same current functions on the 106 and 158 active inventories. It ran 500 samples after 100 warmups. Filter and sort p95 rose from 0.145 ms to 0.210 ms. Finder p95 rose from 0.025 ms to 0.026 ms. This excludes network, hydration and presentation. In a separate 320-pixel Chromium touch emulation with 4× CPU slowdown, 37 filter interactions met the sample’s 16 ms Event Timing threshold. The slowest observed interaction was 56 ms. In both themes, axe found no violations in the catalogue, open filter drawer and fullscreen gallery. The keyboard-focused budget slider remained visible. This synthetic distribution is separate from field INP.

| Route               | Performance | Accessibility | Best practices | SEO |    LCP |    CLS |     TBT |
| ------------------- | ----------: | ------------: | -------------: | --: | -----: | -----: | ------: |
| Home                |          99 |           100 |            100 | 100 | 2.18 s | 0.0023 |    1 ms |
| Finder              |          96 |           100 |            100 | 100 | 2.25 s | 0.0003 | 14.5 ms |
| Catalogue           |          95 |           100 |            100 | 100 | 2.40 s | 0.0004 |    1 ms |
| Compare             |          95 |           100 |            100 | 100 | 2.40 s | 0.0006 |    1 ms |
| Privacy             |         100 |           100 |            100 | 100 | 1.20 s | 0.0002 |    0 ms |
| Toyota Camry detail |          99 |           100 |            100 | 100 | 2.10 s | 0.0000 |  6.5 ms |

Lighthouse 13.7.0 used local headless Google Chrome and the same mobile navigation profile as the previous release. The simulated display was 412 × 823 px with 150 ms round-trip latency, 1,638.4 Kbps throughput and 4× CPU slowdown. The Camry’s final image painted before hydration and the mobile test loaded the middle WebP size.

## Remaining work before publication

- The catalogue is below the 200–300 variant target. Fifteen active historical snapshots still lack independently resolved availability. The inherited additions were inventoried for completeness, with a full independent recheck of each field still open. Prioritise exact-trim official range and mileage, crash-test applicability, dated city pricing and pricing refreshes.
- Request additional rights-cleared model-year and trim-specific exterior, cabin and luggage views. Confirm EV charging conditions and warranty details at the variant level. The asset report includes the current request list.
- A verified privacy contact, public hosting provider and server-log practices are pending owner information. Complete physical phone, tablet, browser and screen-reader checks before a public release. Playwright WebKit and device emulation cover relevant engines and submitted interactions. The installed Safari WebDriver did not return a session. Branded Safari, Edge, Samsung Internet and physical Android, iOS and iPadOS remain unverified.
- Use HTTPS plus the preview’s per-page script-hash policy on any approved host. Verify static deep links, serving headers and rollback before publishing.

## Files and rollback

Changes are in catalogue and layout components, detail and privacy routes, finder and results components, showroom styling, domain and schema modules, the import and validation scripts, tests, source overlays, the image manifest and licensed WebP files. Updated generated data contains the authoritative live records and gallery. The original source workbook, prototype HTML, supplementary PDF and baseline fixture were preserved. The earlier two-page capture is referenced in the prior plan. The capture file itself was unavailable in the current project directory. [Changed files](v3-files.md)

Extract `.rollback/v2-before-catalogue-upgrade.tar.gz` into a separate directory before restoring selected files. Its verified SHA-256 is `91087ed057492fb59924e1fc5c1ad6d3426e2e82d572f56599f63f1d2a482325`. The archive contains the prior source, package lockfile and static export.
