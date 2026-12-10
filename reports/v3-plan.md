# Catalogue and experience upgrade

9 December 2026. The existing Next.js site exports static pages from one validated catalogue. Current routes use a shared gallery, compact interactive records, an in-memory comparison tray and a local theme preference. The existing 3D showroom is already opt-in and renders on demand. The baseline is 111 records, including 106 active variants, with 12 licensed photos covering five active variants. The original workbook fixture is independent of the live catalogue.

A rollback archive of the working version 2 source and production output is in `.rollback/v2-before-catalogue-upgrade.tar.gz`. SHA-256 `91087ed057492fb59924e1fc5c1ad6d3426e2e82d572f56599f63f1d2a482325`. The workspace has no Git history.

1. Preserve the calculator and existing routes. Add a pre-paint theme preference, clearer comparison layout, shortlist and a dedicated privacy page grounded in actual storage and network behaviour.
2. Make catalogue filtering accessible and composable. Use typed specification filters, compatible efficiency units, verified safety, clear chips and responsive controls.
3. Extend the existing importer with scoped corrections, normalized identifiers, richer specifications and higher documented price bands. Accept evidence-reviewed rows and explicitly licensed photos only. Retain historical source files and catalogue parity tests.
4. Improve the gallery component on all catalogue surfaces. Maintain generation and variant applicability, optimized renditions, attribution and meaningful missing states.
5. Rerun the browser and data release checks, inspect mobile through 4K layouts in both themes, and report actual coverage and performance.
