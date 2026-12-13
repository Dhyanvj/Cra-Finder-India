# Car Finder India

Car Finder India is a local-first automotive guide and recommendation app for India. The app combines a cinematic home page, an interactive 3D showroom, a searchable catalogue, individual variant pages, licensed photo galleries, side-by-side comparison and a four-step finder. Version 3 expands the catalogue and adds advanced filters, a shortlist and browser privacy controls. Prices use Ahmedabad on-road estimates or an explicitly labelled ex-showroom basis.

## Run locally

Use Node.js 24 LTS and npm.

```sh
nvm use
npm ci
npm run dev
```

Open [the development site on localhost](http://127.0.0.1:3000/). For an equivalent production preview, run the commands below and open [the static preview on localhost](http://127.0.0.1:4173/).

```sh
npm run build
npm run preview
```

The dev and preview servers bind to loopback. Override the preview port with `npm run preview -- --port 4180`.

| Route           | Purpose                                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------------------- |
| `/`             | Concept hero, budget segments, featured cars, showroom and quick guide                                    |
| `/finder/`      | Four-step questionnaire, review, eligibility, matches, alternatives and energy charts                     |
| `/cars/`        | Search, powertrain, make, style, seats, transmission, price basis and bands, sort and incremental loading |
| `/cars/[slug]/` | Stable variant URL, specification evidence, gallery and related trims                                     |
| `/compare/`     | Visual powertrain guide, all 15 source factors and up to three selected variants                          |
| `/learn/`       | Practical powertrain examples, energy-flow illustrations and seven glossary entries                       |
| `/methodology/` | Scoring, energy, CO₂, payback assumptions and provenance                                                  |
| `/privacy/`     | On-device data, external links, hosting considerations and a browser preferences reset                    |

Home retains the `#learn`, `#compare` and `#finder` anchors. The finder and comparison keep their selections in tab memory. The theme follows the operating system until explicitly set. A manual theme selection and shortlisted IDs persist in browser local storage. The privacy page can clear these preferences and the open comparison. App pages use no runtime data APIs, cookies or analytics.

## Architecture

- `src/app/` renders Next.js App Router routes to static output. Variant segments are generated from stable, normalised identifiers. Theme tokens and shared layout live alongside modular component CSS.
- `src/components/` contains the presentation, catalogue, gallery, comparison, wizard, results and showroom components. React Three Fiber, Three.js and Drei provide drag orbit, preset views and reset after the visitor opens the showroom. The scene renders on demand, caps pixel density and unmounts offscreen. A still is available for unavailable WebGL, reduced motion or data-saving mode.
- `src/domain/` contains the strict TypeScript and Zod schemas and pure calculator. The wizard retains all 11 original inputs, default settings and scoring weights. It adds a six-seat minimum and an optional range above the original ₹100-lakh ceiling for shopping the luxury catalogue. New verified ex-showroom values supply the ex-showroom comparison basis. Original records still use the original approximation. On-road energy and payback logic retain the original model.
- `src/lib/car-repository.ts` reads the generated catalogue. `tests/fixtures/` holds an independent, unchanged 39-record regression set. Tests exercise live expanded results separately.
- `scripts/` handles read-only workbook import, reviewed additions and historical evidence, the asset contract, static preview security and validation. Raw inputs and research queues stay outside the public export.
- `public/art/` includes the original SVG brand assets, cinematic concept artwork, mobile crop and social preview JPG. `src/app/` includes the favicon and app icon. Manrope and Space Grotesk are self-hosted through Fontsource under the SIL Open Font License.

## Catalogue updates

Leave the original workbook, HTML and PDFs intact. Keep reviewed additions and historical updates in the separate source files.

| File                                    | Use                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `sources/Car_Finder_Website_Data.xlsx`  | Immutable original records, settings, questions, rules, glossary and comparison                                    |
| `sources/catalog-expansion.v2.json`     | Versioned reviewed additions with exact India listing, price, seats, fuel and per-field evidence                   |
| `sources/catalog-legacy-review.v2.json` | Evidence-backed availability overrides and crash-test references for named original variants                       |
| `sources/catalog-expansion.v3.json`     | Reviewed additional Indian-market trims, powertrain metadata, score rationale and price and specification evidence |
| `sources/catalog-corrections.v3.json`   | Stable-ID specification and efficiency patches with per-field evidence, plus archive decisions                     |
| `public/assets-manifest.json`           | Licensed photo applicability, credit, rights, dimensions and responsive derivatives                                |
| `reports/data-quality.json`             | Generated diagnostics and active/archived/coverage summary                                                         |
| `reports/photo-coverage.md`             | Photo request list and coverage limitations                                                                        |

1. Review a variant against an India manufacturer listing. Record the price basis and retrieval date. Label a modelled Ahmedabad estimate if the price source only provides an ex-showroom figure. Use null for an unsupported detail and keep unresolved candidates in the research queue.
2. Record each supported field with an HTTPS URL, evidence type, access date and confidence. For test results, cite applicable trim and conditions. Scores and rubric notes are separate from evidence. Keep the same currency and unit definitions. The finder starts in the original ₹5–100 lakh budget range. Buyers can opt into a higher range. Cars below ₹5 lakh can be surfaced by the existing eligible fallback rule.
3. Run the commands below, then review the generated changes and report. The Node-only parser does not execute spreadsheet formulas. Staging validates the full candidate dataset before replacement. A rejected import leaves the prior output and report intact.

   ```sh
   npm run data:import
   npm run data:validate
   npm run data:import -- --input "sources/Car_Finder_Website_Data.xlsx" --expansion "sources/catalog-expansion.v2.json"
   ```

4. Run tests and build. The original rule and source parity check remains scoped to the original workbook. New verified prices, archive corrections and eligible additions can change the winner and relative cost scores.

Independent availability review is incomplete for inherited research records. Their snapshots are labelled. The catalogue marks known replaced or discontinued original variants as archived while preserving their static historical pages and evidence. Crash-test applicability is disclosed separately from historical scoring. See the [methodology page](src/app/methodology/page.tsx) for pricing, tariffs, mileage adjustments, 365-day distance, use-phase CO₂, relative match weights and the energy-only nature of the cost and payback calculations.

### Licensed images

Keep one underlying file per view and share expressly illustrative model photos across applicable trims. Modern entries use a stable `id`, local `path`, `alt`, angle, model, known model year and pictured trim, HTTPS source and licence URLs, credited author, retrieval date, illustrative flag and physical dimensions. Include optimized local responsive derivatives with widths. Add `variantIds` for narrower applicability than the model label and flag out-of-scope older generations as `historical`. Count photographs once per distinct view regardless of file dimensions. When rights or trim applicability are uncertain, retain the missing-photo display. A concept illustration represents the showroom vehicle only.

The [gallery coverage report](reports/photo-coverage.md) and the [photo research intake](reports/photo-research-v3.md) document photo rights, generation applicability and missing assets. Earlier field sources and verification gaps are in the [legacy audit](reports/vehicle-research-v3.md). The concept hero was generated with the built-in ImageGen tool using the [creative brief in the implementation plan](reports/v2-plan.md).

Locally supplied review images use `origin: "user-supplied"`, the original `sourceFilename`, and explicit `variantIds`. Store the optimized renditions in `public/images/` and keep the supplied originals outside the static export. Confirm redistribution rights before publication. The [supplied image audit](reports/supplied-image-audit.md) records the current intake and coverage gaps.

## Tests and release

```sh
npm ci
npx playwright install chromium firefox webkit
npm run data:import
npm run data:validate
npm test
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run test:e2e
npm audit --audit-level=high
```

Playwright uses the production export and tests the wizard, result updates, gallery, catalogue, comparison, static routes, theme, keyboard navigation, accessibility and WebGL. The Lighthouse mobile command uses the production preview with Chrome.

```sh
npx lighthouse http://127.0.0.1:4173/ --chrome-flags="--headless=new" \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output-path=/tmp/car-finder-v3-lighthouse.json
```

The [current release QA report](reports/v3-release.md) records cross-browser results, screenshot coverage, measured performance and outstanding owner checks. The [version 2 release report](reports/v2-release.md) remains the historical comparator.

### Static deployment and rollback

The deployable artifact is the complete `out/` directory. On an approved HTTPS host, use directory indexes and correct content types for images, scripts and Next.js segment files. Apply the preview server’s per-page script hashes and other security headers. Asset reads and WebGL work with the same policy. Recompute HTML hashes on each release. Cache hashed Next assets as immutable and revalidate HTML and replaceable assets. Test deep links, CSP, HTTPS and rollback in staging. Publication requires explicit owner approval.

For Netlify, run `npm run build:netlify` with Node.js 24. This builds the static export and generates `out/_headers` from the exact inline scripts in every HTML page. The checked-in Netlify configuration uses `out/` as its publish directory and disables post-processing so it preserves those hashes. The local Netlify state directory is ignored by Git.

The local rollback archive `.rollback/v2-before-catalogue-upgrade.tar.gz` contains the version 2 source, lockfile and export. Its SHA-256 is `91087ed057492fb59924e1fc5c1ad6d3426e2e82d572f56599f63f1d2a482325`. The earlier version 1 archive remains in the same directory. Extract it into a separate checkout or review the archive before restoring selected files. If a data import is interrupted at the rename stage, inspect `src/data/.car-catalog-*-previous` and `src/data/generated/`, restore the last valid directory if needed, and clear `src/data/generated.lock` only once no importer is running.
