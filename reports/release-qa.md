# Release verification

8 December 2026, local macOS workspace. Node.js 24.23.0. The release artifact is the Next.js static export in `out/`.

| Check                                                       | Result                                                                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci --offline --no-audit --no-fund`                     | Clean locked install from cache                                                                                                 |
| `npm run data:import` and `npm run data:validate`           | 39 variants (16 petrol, 7 strong hybrid, 16 EV), 38 distinct photo names, 39/39 prototype tuple matches                         |
| `npm test`                                                  | 56 passed across domain, workbook import and React integration                                                                  |
| `npm run typecheck`, `npm run lint`, `npm run format:check` | Passed                                                                                                                          |
| `npm run build`                                             | Passed, including `/`, `/methodology/`, the icon and 404 output                                                                 |
| `npm run test:e2e`                                          | 21 passed. The Chromium-only viewport matrix was skipped in the other three profiles                                            |
| `npm audit --audit-level=high`                              | 0 vulnerabilities reported                                                                                                      |
| Source hashes and public bundle inspection                  | All four source hashes match. Export contains no source XLSX, HTML prototype, PDF, raw data-quality report or environment files |

## Browser and accessibility

Playwright 1.65.2 ran in Chromium, Firefox, WebKit and iPhone 13 WebKit emulation. The production preview applied per-page script hashes and a native form submission block. The main journey passed with keyboard submission, result focus and status, edit and reset, and no answer parameters, outbound requests or console errors. The browser suite includes low budget, required seven seats, both chargers unavailable, public-only EVs, a conditional home charger, budget fallback and missing efficiency. It also checks theme persistence and direct methodology navigation.

Axe reported zero violations on the home page with glossary and expanded result details in both themes, and on the methodology page, across all four profiles. Chromium checked 320, 390, 768, 1024 and 1440 px widths, an 844 × 390 landscape viewport, 200% CSS zoom, skip-link focus and keyboard table scrolling. The desktop and mobile hero and dark mobile results screenshots in Playwright's `test-results/` directory were inspected. The narrow comparison scrolls within its own labelled region.

Physical phone, branded Edge, VoiceOver and NVDA checks remain for release review. Automated accessibility checks and browser emulation cover a limited set of issues. Hosted HTTPS, CDN caching and rollback should be tested on the approved deployment host.

## Performance

Lighthouse 13.7.0 with headless Chrome 158 returned **99 performance**, **100 accessibility**, **100 best practices** and **100 SEO** on the final export. LCP and FCP were 1.4 s, total blocking time was 40 ms, and CLS was 0.065. The mobile navigation profile used 412 × 823 px emulation, 150 ms simulated RTT, 1,638.4 Kbps simulated throughput and 4× CPU slowdown. These are lab metrics. Field INP and real-user Core Web Vitals require deployed traffic.

The local recommendation-engine benchmark used 101 calls per catalog with the source defaults. For 39 records, the initial call took 0.669 ms, median 0.016 ms and p95 0.057 ms. A separate synthetic set of 1,000 eligible records took 2.018 ms initially, median 0.527 ms and p95 0.862 ms. Running cost, score and result generation require no external data requests.

## Data and release decisions

The original workbook has five tested efficiency figures, five variants missing efficiency and five safety flags without independent evidence. The 112 catalog notices cover two missing source links, four known mismatched links, 58 broad/general source links, five missing efficiency rows, five safety evidence gaps and 38 unavailable approved photos. The two XEV 9e variants have distinct IDs and share a workbook image filename. There are no missing baseline caches where a value is expected, formula-cache failures or baseline discrepancies in the original workbook. Synthetic import tests cover those cases.

The initial dependency audit found vulnerabilities in the ExcelJS dependency tree. The project uses the MIT-licensed read-only `read-excel-file` reader and inspects workbook XML for cell-error and formula metadata. The audited final dependency tree has no reported vulnerabilities. ESLint 9 emits an end-of-support install notice and remains pinned for the peer range of the current Next.js lint plugins. Playwright emitted an informational environment warning when both `NO_COLOR` and `FORCE_COLOR` were set.

The supplied data supports an educational research snapshot. Independent vehicle availability, prices, safety ratings, tariff and emissions evidence remain owner review items. No approved vehicle photos were provided, so results use the locally included neutral illustration. The implementation and production preview remained local.

## Subsequent releases

See the [version 2 results](v2-release.md) and the [current browser and release results](v3-release.md). The figures above remain the historical baseline for the first implementation.
