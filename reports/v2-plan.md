# Version 2 implementation plan

The baseline source hashes match the December 8 release. The two-page reference PDF was located in Downloads and inspected visually. It shows the narrow green hero, extended education and comparison blocks, and single-page form described in the brief. The local version 1 browser suite passed 21 cases and the unit/integration suite passed 56. The repository has no Git history. A version 1 source and static-output archive is in `.rollback/v1-2026-12-09.tar.gz` (SHA-256 `3b28dbcfd3f1ab15e569829f71caf6dfb6509f91ee2cc144aa3c84102367ece2`).

1. Establish the cinematic design, original brand and route hierarchy. Retain old anchors as entry points to the redesigned sections.
2. Replace the long form with a guided wizard and show the ranked matches, comparable metrics and assumptions. Keep version 1 engine fixtures isolated.
3. Add static variant routes, a searchable catalogue and a shared in-memory comparison tray. Retain the complete powertrain comparison behind summary views.
4. Load the original 3D concept only on request. Add licensed model galleries and a reviewed evidence-based expansion through the existing staged import.
5. Check version 2 against the production preview with domain, browser, security, accessibility and performance tests. Preserve screenshots and report actual data, media coverage and remaining research.

The raster cover is an original concept illustration created with built-in ImageGen for this project. The prompt requested a generic graphite crossover on the right side of a charcoal mountain-road scene with space for page copy on the left and without logos or typography. This illustration conveys the brand and is distinct from the model photos used as evidence.

## Image generation prompt

Built-in ImageGen produced the landscape art saved as `public/art/concept-drive.webp`. The mobile crop is `public/art/concept-drive-mobile.webp`. The supplied screenshot pages were used to audit the existing design, separate from the cover image generation.

> Premium automotive website editorial hero, ultra wide 2.2:1 composition. Cinematic photographic rendering of ONE original unbranded fictional titanium graphite sport crossover concept, viewed from low front three-quarter angle, facing left, positioned squarely on the RIGHT half, all of vehicle including wheels visible. Empty near-black asphalt and deep charcoal gradient negative space on LEFT 42% for white website text, no actual text in image. Dusk mountain pass with subtly visible alpine ridge silhouettes inspired by Indian high mountain roads, teal atmospheric horizon and overhead low pewter clouds, a narrow band of dusty tan light on horizon, black pavement with very subtle reflection. Restrained slim neutral-white headlights, all-black trim, beautifully shaped clear metallic surfaces with silver reflections, expensive automotive editorial visual, premium Leica campaign look. The car should read at small sizes with high silhouette contrast. No logos, no licence plate text, no watermarks, no people, no typography, no crowds, no generic heavy neon. Original concept must not resemble any specific identifiable marque. Horizontal film framing.
