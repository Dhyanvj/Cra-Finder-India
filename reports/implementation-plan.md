# Implementation plan and acceptance matrix

## Source audit

The workspace contains the four inputs and an unrelated macOS metadata file. No application or Git checkout exists. The supplied filenames in `sources/` omit the duplicate-download suffix shown in the brief. The current request authorizes implementation following the planning stage described in section 0 of the spec.

- Excel is canonical. Independent read-only XML inspection found 39 variants (16 petrol, 7 hybrid, 16 EV), 38 image names, and matched all 39 prototype tuples, with floating-point tolerance on workbook values. The two XEV 9e rows have separate trims and one shared asset name.
- The HTML supplies artwork direction, control defaults, ordering, and algorithm details. Preserve the core ranking and apply the tested-only, tie-order, explanation, and break-even corrections in the spec.
- Both PDF pages were extracted with PDFKit. Add powertrain operation, example trims, home charger advice, tailpipe emissions, and environmental caveats. Keep comparison examples distinct from the calculation catalog.
- Preserve raw sources and prices. Retain missing efficiency as null. Audit missing and generic links and withhold the known Audi-to-Volvo mismatches from result links. Since no car photos were supplied, use a neutral graphic. Use local fonts and an abstract road-sign composition.

## Implementation order

1. Scaffold Next.js static export, strict TypeScript, modular CSS and QA commands, then verify baseline build.
2. Implement the validated workbook importer and repository. Reconcile the workbook, prototype tuples, formula caches and reviewed source content.
3. Implement and test the pure recommendation engine, including the default fixture and edge cases.
4. Build education, glossary, comparison, theme and methodology. Integrate the eleven-control finder and detailed result states.
5. Verify the production export with browser, accessibility, security and performance checks. Document data updates, QA findings and deployment without publishing.

## Traceability

| Acceptance criteria     | Verification                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| F01–F04, F14            | Browser navigation, educational headings, 15 comparison factors, seven glossary entries, methodology, source statuses                          |
| F05, F11–F13, F16–F18   | UI integration and browser flows for defaults, submission, stale results, reset, focus, empty states, theme persistence and local-only answers |
| F06, F08                | Domain tests for budget boundaries, seats, charging, fallback, weighting, normalisation, stable ranking and seeded invariants                  |
| F07, F10                | Domain tests for efficiency, tariffs, energy, CO₂, ownership periods, break-even signs and all default fixture quantities                      |
| F09, F13–F14            | Result browser checks for full metrics, provenance, explanation, score breakdown and fallback images                                           |
| F15, F19, N04, N06, N08 | Import integration tests for headers, numbers, formulas, parity, duplicate IDs, malicious URLs/paths and rollback; typecheck and lint          |
| N01–N02, N09            | Production Playwright viewport/keyboard/zoom/theme checks, axe and browser coverage                                                            |
| N03, N07                | Lighthouse mobile and synthetic 1,000-variant workload                                                                                         |
| N05, N10–N11            | Request capture, static HTML inspection and India-specific formatting checks                                                                   |

## Current upgrade

The current work is tracked in the [version 3 implementation plan](v3-plan.md). The [release QA report](v3-release.md) records the implemented changes and checks against that plan.
