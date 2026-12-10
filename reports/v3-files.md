# Version 3 source changes

The inventory is based on content digests from the Version 2 rollback archive. It excludes compiler caches, dependencies and the generated static export.

| Action  | Path                                                            |
| ------- | --------------------------------------------------------------- |
| Updated | `README.md`                                                     |
| Updated | `playwright.config.ts`                                          |
| Updated | `public/assets-manifest.json`                                   |
| Added   | `public/images/v3-alto-front-640.webp`                          |
| Added   | `public/images/v3-alto-front.webp`                              |
| Added   | `public/images/v3-be6-front-640.webp`                           |
| Added   | `public/images/v3-be6-front.webp`                               |
| Added   | `public/images/v3-celerio-front-640.webp`                       |
| Added   | `public/images/v3-celerio-front.webp`                           |
| Added   | `public/images/v3-cla-c174-640.webp`                            |
| Added   | `public/images/v3-cla-c174.webp`                                |
| Added   | `public/images/v3-ev-vitara-front-640.webp`                     |
| Added   | `public/images/v3-ev-vitara-front.webp`                         |
| Added   | `public/images/v3-fronx-front-640.webp`                         |
| Added   | `public/images/v3-fronx-front.webp`                             |
| Added   | `public/images/v3-hyryder-front-640.webp`                       |
| Added   | `public/images/v3-hyryder-front.webp`                           |
| Added   | `public/images/v3-kia-ev9-front-640.webp`                       |
| Added   | `public/images/v3-kia-ev9-front.webp`                           |
| Added   | `public/images/v3-s-presso-front-640.webp`                      |
| Added   | `public/images/v3-s-presso-front.webp`                          |
| Added   | `public/images/v3-seltos-us-front-640.webp`                     |
| Added   | `public/images/v3-seltos-us-front.webp`                         |
| Added   | `public/images/v3-thar-roxx-dirt-640.webp`                      |
| Added   | `public/images/v3-thar-roxx-dirt.webp`                          |
| Added   | `public/images/v3-triber-rear-640.webp`                         |
| Added   | `public/images/v3-triber-rear.webp`                             |
| Added   | `public/images/v3-xuv-3xo-front-640.webp`                       |
| Added   | `public/images/v3-xuv-3xo-front.webp`                           |
| Updated | `reports/data-quality.json`                                     |
| Updated | `reports/implementation-plan.md`                                |
| Updated | `reports/photo-coverage.md`                                     |
| Added   | `reports/photo-research-v3.md`                                  |
| Updated | `reports/release-qa.md`                                         |
| Added   | `reports/v3-plan.md`                                            |
| Added   | `reports/vehicle-research-v3.md`                                |
| Added   | `scripts/catalog-revisions.ts`                                  |
| Updated | `scripts/catalog-v2.ts`                                         |
| Updated | `scripts/import-data.ts`                                        |
| Updated | `scripts/validate-data.ts`                                      |
| Added   | `sources/catalog-corrections.v3.json`                           |
| Added   | `sources/catalog-expansion.v3.json`                             |
| Updated | `src/app/cars/[slug]/page.tsx`                                  |
| Updated | `src/app/compare/page.tsx`                                      |
| Updated | `src/app/globals.css`                                           |
| Updated | `src/app/layout.tsx`                                            |
| Updated | `src/app/methodology/page.tsx`                                  |
| Updated | `src/app/page.tsx`                                              |
| Added   | `src/app/privacy/ClearPreferences.tsx`                          |
| Added   | `src/app/privacy/page.tsx`                                      |
| Added   | `src/app/privacy/privacy.module.css`                            |
| Updated | `src/components/catalog/CarGallery.tsx`                         |
| Updated | `src/components/catalog/CatalogFilters.tsx`                     |
| Updated | `src/components/catalog/CompareContext.tsx`                     |
| Added   | `src/components/catalog/Shortlist.tsx`                          |
| Updated | `src/components/catalog/VehicleCard.tsx`                        |
| Updated | `src/components/catalog/VehicleCompare.tsx`                     |
| Updated | `src/components/catalog/catalog.module.css`                     |
| Added   | `src/components/catalog/filters.module.css`                     |
| Updated | `src/components/finder/Finder.tsx`                              |
| Updated | `src/components/layout/SiteLayout.tsx`                          |
| Updated | `src/components/layout/ThemeToggle.tsx`                         |
| Updated | `src/components/results/Results.tsx`                            |
| Updated | `src/components/showroom/Showroom.tsx`                          |
| Updated | `src/components/showroom/VehicleScene.tsx`                      |
| Updated | `src/components/showroom/showroom.module.css`                   |
| Updated | `src/data/generated/cars.json`                                  |
| Updated | `src/data/generated/gallery.json`                               |
| Updated | `src/data/generated/metadata.json`                              |
| Added   | `src/domain/catalogue-filters.ts`                               |
| Added   | `src/domain/catalogue-schema.ts`                                |
| Updated | `src/domain/catalogue.ts`                                       |
| Updated | `src/domain/config.ts`                                          |
| Updated | `src/domain/schemas.ts`                                         |
| Added   | `src/domain/specification-fields.ts`                            |
| Updated | `src/lib/car-repository.ts`                                     |
| Updated | `src/lib/format.ts`                                             |
| Added   | `src/lib/preferences.ts`                                        |
| Updated | `tests/e2e/journey.spec.ts`                                     |
| Updated | `tests/integration/catalog-v2-import.test.ts`                   |
| Updated | `tests/integration/finder.test.tsx`                             |
| Updated | `tests/unit/catalog-v2.test.ts`                                 |
| Added   | `tests/unit/catalogue-filters.test.ts`                          |
| Updated | `tests/unit/recommend.test.ts`                                  |
| Added   | `reports/v3-release.md`                                         |
| Added   | `reports/v3-files.md`                                           |
| Added   | `reports/v3-screenshots/` (64 screenshots and an index)         |
| Added   | `.rollback/v2-before-catalogue-upgrade.tar.gz` (local rollback) |

The optimized middle WebP renditions added after the initial inventory are listed below. Each rendition belongs to a photograph already listed in the manifest.

- `public/images/v2-camry-front-768.webp`
- `public/images/v2-camry-rear-768.webp`
- `public/images/v2-creta-front-768.webp`
- `public/images/v2-dzire-front-768.webp`
- `public/images/v2-xev-9e-cabin-768.webp`
- `public/images/v2-xev-9e-dashboard-768.webp`
- `public/images/v2-xev-9e-front-768.webp`
- `public/images/v2-xev-9e-side-768.webp`
- `public/images/v3-alto-front-768.webp`
- `public/images/v3-be6-front-768.webp`
- `public/images/v3-celerio-front-768.webp`
- `public/images/v3-cla-c174-768.webp`
- `public/images/v3-ev-vitara-front-768.webp`
- `public/images/v3-fronx-front-768.webp`
- `public/images/v3-hyryder-front-768.webp`
- `public/images/v3-kia-ev9-front-768.webp`
- `public/images/v3-s-presso-front-768.webp`
- `public/images/v3-seltos-us-front-768.webp`
- `public/images/v3-thar-roxx-dirt-768.webp`
- `public/images/v3-triber-rear-768.webp`
- `public/images/v3-xuv-3xo-front-768.webp`
