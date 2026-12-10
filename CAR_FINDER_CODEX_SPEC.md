# Car Finder India — Codex Development Specification

**Version:** 1.0 | **Prepared:** 8 December 2026 | **Status:** implementation brief, not an implemented website

## 0. Instructions for Codex

Act as a senior full-stack engineer, UI/UX designer, data engineer and QA engineer. Build a production-quality, accessible, responsive educational car finder for India, using the supplied sources. Do not turn it into an e-commerce platform, a chatbot, a live inventory service or a generic car directory. The user has requested the planning stage only; this document is for a subsequent, explicitly initiated Codex implementation session.

Read this entire file and all three source files before editing the project. Inspect the current workspace and existing git changes. Preserve the original files and unrelated work. Create a short implementation plan and a requirements-to-tests traceability matrix. Then implement the phases below, run the tests and production build, and report actual results, remaining issues, assumptions and instructions to run/deploy. Do not claim tests passed unless executed. Do not invent data, source URLs, images, credentials or live pricing. If information is missing, use the safe defaults specified here and record it in the data-quality report; do not stop for non-blocking questions. Never deploy publicly or purchase services without user approval.

### 0.1 Source files and authority

| Input (exact supplied name) | Role |
|---|---|
| `Car_Finder_Website_Data(1).xlsx` | Canonical car records, settings, questionnaire, scoring rules, comparison copy and glossary |
| `car-finder-guide(1).html` | Functional prototype: visual identity, input defaults, concrete algorithm and original user journey |
| `Untitled document(1).pdf` | Supplementary comparison content, including environmental caveats and home-charger needs |

Use Excel as the primary data source; HTML for default control values and algorithm details not explicit in Excel; PDF for supplementary educational copy. This specification defines proposed bug fixes, technical architecture and UX improvements. Preserve source values, record discrepancies instead of silently resolving them, and distinguish verified source facts from design assumptions. The supplied data is a research snapshot, not a verified current market feed. No external verification of vehicle specs, tariffs, listings or URLs has been performed in preparing this specification.

**Scope labels:** CORE = original source requirement; IMPROVEMENT = proposed for release 1, adopt as specified unless owner rejects; FUTURE = do not implement without a new request.

## 1. Product definition

- Working name: **Car Finder India** (branding subject to owner approval). Hero headline: **Which car fits you?**
- Purpose: teach buyers about petrol, strong hybrid and battery electric vehicles; compare the categories; recommend one affordable, suitable variant per powertrain and one overall winner using personalised driving patterns and weighted scoring.
- Audience: Indian car buyers, including people with no automotive knowledge; the source HTML describes a school project. Support everyday users on mobile, tablet and desktop. English and INR (`en-IN`) in release 1.
- Geographic scope: educational material for India, estimated on-road prices and input fuel prices benchmarked to Ahmedabad. Do not imply nationwide local-price accuracy. No real-time prices, live dealer stock, charger map, payments, bookings or accounts.
- Algorithm: transparent deterministic rules and weighted multi-criteria decision analysis, not ML or generative AI. No LLM keys or paid APIs.
- Success: users can learn, compare, answer eleven questions, view one recommendation per available category, understand reasons and uncertainties, and change inputs without losing context. The site is useful even if some category results or photos are unavailable.

### 1.1 Source audit (as inspected)

Workbook has five sheets:

| Sheet | Range | Contents |
|---|---|---|
| Cars | A1:Y40 | 39 variants; A:T vehicle data, U:V blank separation, W:Y settings |
| Questions | A1:D12 | 11 questions, choices and purpose |
| Scoring rules | A1:B16 | 15 rules, eligibility through break-even |
| Comparison table | A1:D11 | 10 comparison factors |
| Glossary | A1:B8 | 7 terms |

39 variants = 16 Petrol, 7 Hybrid, 16 EV; 38 unique model-image filenames (Mahindra XEV 9e appears as two distinct variants). On-road price range ₹9–88 lakh. All 39 HTML tuples match the equivalent workbook raw inputs when Excel EV is mapped to E, non-EV battery blanks to 0 in the legacy tuple only, and unverified safety to null in the legacy tuple. Five tested efficiency/range values: Maruti Dzire 14 km/l, Maruti Victoris 14.78 km/l, Tata Tiago EV 215 km, Tata Curvv EV 425 km, BYD Sealion 7 374.5 km. Five variants lack official and tested efficiency (Audi Q3, BMW X1, Skoda Kodiaq RS, BMW M340i, Kia Sorento Hybrid). Five rows have safety verified = Yes in the source; verification evidence is not supplied as a separate safety source. Only Maruti Dzire has both price and efficiency URL fields blank. Some other links are generic or inappropriate (e.g., Audi A4 and Audi Q3 link to a Volvo XC40 page). Source flags are not equivalent to independent verification.

## 2. Functional requirements and acceptance criteria

| ID | Requirement | Acceptance criterion |
|---|---|---|
| F01 CORE | Educational home and navigation | Learn, Compare, Find my car anchors work; explanations accessible without running finder |
| F02 CORE | Powertrain education | Three cards describe how it works, good/not-so-good, practicality and emissions; distinguish mild from strong hybrid |
| F03 CORE | Comparison | All ten workbook factors plus PDF additions available with labelled columns and responsive layout |
| F04 CORE | Glossary | All seven workbook terms readable with accessible definitions |
| F05 CORE | Questionnaire | All 11 controls, defaults, choices and validation in section 4 |
| F06 CORE | Eligibility | Correct seats, charging exclusion, inclusive 55–100% budget, per-category fallback, never over budget |
| F07 CORE | Calculation | Efficiency, cost, ownership energy cost and emissions match section 6 |
| F08 CORE | Ranking | Correct weights, missing-value handling, comfort adjustments, winner per type and overall |
| F09 CORE | Result cards | Variant, fuel, score, prices, energy cost, emissions, official efficiency, safety status, photo/fallback, explanation |
| F10 CORE | Break-even | EV vs petrol comparison when sufficient values exist; safe outcomes for all signs |
| F11 CORE | No results | Helpful empty states per fuel and globally; results never stale after edits |
| F12 IMPROVEMENT | Edit/reset | Keep answers when editing; reset restores source defaults and clears results |
| F13 IMPROVEMENT | Explanation | Factor contributions, estimates, fallback reason and limitations displayed without false superlatives |
| F14 IMPROVEMENT | Data provenance | Price/efficiency sources, methodology, dataset status and assumptions visible |
| F15 IMPROVEMENT | Repeatable import | Workbook conversion is deterministic, validates input, reports anomalies, fails on invalid critical fields |
| F16 IMPROVEMENT | Theme | System light/dark and accessible manual toggle, persistence only for theme |
| F17 IMPROVEMENT | Accessibility | Keyboard controls, semantic elements, screen reader results and focus management |
| F18 IMPROVEMENT | Privacy | No accounts, tracking, or submission of personal driving answers to a server in MVP |
| F19 IMPROVEMENT | Data maintenance | Document commands to update workbook and publish validated catalog; no public upload endpoint |

## 3. Information architecture and UI design

### 3.1 Routes and navigation

Retain the source single-page journey at `/`. Use `#learn`, `#compare`, `#finder`, and a results region `#results` (legacy `#out` may be supported if useful). Add a compact `/methodology` route as a proposed improvement for formulas, limitations, source disclosures, dataset provenance and scoring rationale. It must link back to the finder. Include a privacy note in footer or `/privacy` if separate content is needed. No unnecessary pages or accounts. Results need not have a separate URL; never encode personal answers into share URLs by default.

Home order: header/logo wordmark and section navigation → hero/CTA → powertrain education → glossary → comparison table → finder CTA → grouped questionnaire → results → assumptions/footer. Use a skip link, semantic landmark regions and a logical heading hierarchy. On desktop, expand the original 720px single-column prototype to a max-width ~1200px (proposed), maintain narrower reading widths, three powertrain cards and three result cards when space permits. Questionnaire two columns where readable; on mobile one column and horizontally scrollable comparison table with label/caption; do not cause page-level overflow. Keep the original straightforward four fieldsets rather than forcing a wizard; a stepper is not required. Navigation may be sticky only if anchors and keyboard focus are not obscured.

### 3.2 Design tokens (original HTML)

| Token | Light | Dark |
|---|---|---|
| Background | #f1f4f2 | #0f1713 |
| Card | #ffffff | #18231d |
| Text | #14231c | #e8f0eb |
| Muted text | #5a6b62 | #9bb0a4 |
| Border | #d5ddd8 | #2b3b33 |
| Primary road-sign green | #0a6c3b | #0e8a4b |
| Primary on-color | #ffffff | #ffffff |
| Amber accent | #f2a900 | #f2a900 |
| Error | #aa3333 | #e07a7a |
| EV accent | #2a7fd4 | #2a7fd4 |

Use Barlow for body (400/500/600) and Barlow Condensed for headings (600/700), preferably locally hosted licensed font files or build-time font integration, with system fallbacks. Keep the road-sign visual motif, warm amber CTA, clean cards, modest rounded corners (8–12px), consistent spacing (4/8/12/16/24/32/48px), clear typography and subtle shadows. Adjust exact token combinations where necessary to meet WCAG contrast (especially white on dark-theme green, green text on dark backgrounds). Colour alone cannot convey fuel type, error or winner. No gratuitous animation, auto-playing video or 3D. Respect reduced-motion preferences, including scrolling. Aim for 44px touch controls, visible focus outlines and readable text at 200% zoom. Use descriptive icon labels, not icon-only navigation.

### 3.3 Component inventory

`SiteHeader`, `ThemeToggle`, `Hero`, `SectionNav`, `PowertrainCard`, `Glossary`, `ComparisonTable`, `FinderForm`, `RangeInput`, `SelectField`, `FormActions`, `ResultsRegion`, `WinnerSummary`, `CarResultCard`, `ScoreBreakdown`, `EstimateNotice`, `EmptyState`, `BreakEvenCard`, `SourceLinks`, `MethodologySummary`, `SiteFooter`, `CarImage`.

Each result card: model and exact variant, powertrain badge, seats, match score out of 10 (not probability), winner indicator, image or neutral placeholder, estimated on-road and approximate ex-showroom prices (label the basis selected and Ahmedabad), ₹/km, energy-only cost over chosen years, official and adjusted efficiency/range with units, calculated use-phase CO₂, source safety status (not verified here if missing), score components and contributing weights, estimate and fallback notices, available source links. Keep score bar labelled as cost score if it represents cost rather than overall score. Show optional expandable details to reduce clutter. Use `<dl>` for metrics and a semantic table for comparison. Results order petrol, hybrid, electric, with separate overall summary; never use only colour to mark winner. Show assumptions and limitations near calculations, not only in footer.

## 4. Questionnaire contract

Use typed values, native accessible form controls or equally accessible controls, field labels, `fieldset`/`legend`, controlled state and validation. All 11 answers required; defaults are valid. Input IDs may retain prototype names.

| ID | Label | Allowed values | Default |
|---|---|---|---|
| budget | Your budget | 5–100 lakh, step 1 | 20 |
| btype | Does this budget mean | on = Ahmedabad on-road; ex = ex-showroom | on |
| seats | Seats you need | 4 = up to 4; 5; 7 = 6 to 7 (legacy minimum 7) | 5 |
| km | Kilometres per day | 5–200, step 5 | 40 |
| city | Share of city driving | 0–100%, step 10; convert to fraction once | 70 |
| traffic | Traffic where you drive | light 0.3; moderate 0.6; heavy 1.0 | 0.6 |
| trips | Long trips of 300 km or more | never 0; few/year 1; monthly or more 2 | 1 |
| years | Years you will keep the car | 3 (under 3), 5 (about 5), 8 (8 or more) | 5 |
| home | Can you install a charger where you park? | yes 2; maybe 1; no 0 | 2 |
| pub | Public fast chargers nearby/on routes | plenty 2; few 1; none 0 | 1 |
| prio | Top priority | cost, perf, safety, comfort, env | cost |

Groups: Budget and people (first 3); How you drive (next 5); Charging access (next 2); What matters most (last 1). Show slider values with Indian units and paired min/max labels. Form button “Find my cars”. Use submit event (keyboard works), no form network action. Validate numbers/enums and steps at boundary; reject NaN, negative, infinity and out-of-range values. Show inline errors and focus invalid control; preserve other answers. On submit, derive results from a snapshot of answers; on edit mark results out of date or clear them, offer re-run; Reset restores defaults. Focus results heading and announce concise result summary using polite live region, not the entire cards. Use conditional explanatory notes: Maybe home charger is assumed available at home tariff for legacy scoring; no home or public chargers excludes EV. “Under 3” and “8 or more” are representative durations, not exact actual ownership. If user needs six seats, legacy option requires seven; current catalog has no six-seaters, but revisit if a six-seater is added. Do not silently change inputs/weights.

## 5. Data model, workbook import and management

### 5.1 Architecture decision (proposed)

MVP: Next.js App Router + React + TypeScript strict mode, using static export where compatible, or statically rendered hosting. Node.js LTS for build tooling, npm with committed lockfile. CSS Modules or ordinary modular CSS plus CSS custom properties for source design tokens (choose CSS Modules and global tokens; do not add a second styling framework). Lucide React for optional icons. Zod for runtime input and data schema validation. Use a maintained XLSX parser (e.g., ExcelJS, read-only at build time; check current security and licensing before pinning) and `tsx` for scripts. Use pure TypeScript recommendation modules shared by tests and the interactive finder. Vitest, React Testing Library, Playwright and axe for quality assurance. ESLint and Prettier. No chart library needed; simple accessible SVG/CSS or HTML bars.

**Backend:** no runtime API required initially: all data is public, dataset small, calculations deterministic, and no submissions need persistence. Node build-time importer is the data backend. Use Next.js client component for finder; keep educational sections static. No database server in MVP: validated versioned JSON generated from Excel is the canonical runtime store. This avoids overengineering, API calls, hosting costs and privacy exposure. Do not load the workbook or parse XLSX in browser. Do not expose raw workbook in `public` by default. Use static assets and no secrets. If static export selected, use local optimized images or compatible image strategy rather than relying on unsupported runtime image optimisation.

FUTURE: if editor accounts, large catalog, live price imports, region-specific prices or saved profiles become required, introduce Next.js route handlers or an independent API, PostgreSQL (e.g. managed Supabase/Neon), Prisma or Drizzle, auth with role-based access, migrations, audit trails, pagination, rate limits and backups. Do not build this now. Use repository interface now so data storage can change later. For future DB: VehicleVariant(id), Model, PriceEstimate(region, price, basis, source, asOf), EfficiencyObservation(kind, units, value, source), SafetyAssessment(protocol, stars, source, asOf), Asset(license, path), Settings(version), ImportRun(report); unique variant identity and foreign keys.

### 5.2 Canonical data mapping (Cars A:T, rows 2–40)

| Column | Canonical field | Type / interpretation |
|---|---|---|
| A | model | nonempty string |
| B | variant | nonempty string |
| C | fuel | Petrol→P, Hybrid→H, EV→E; optional subtype e.g. mild hybrid is P |
| D | onRoadLakh | positive finite number; estimated Ahmedabad price |
| E | officialEfficiency | positive number or null; km/l for P/H, km for E |
| F | testedEfficiency | positive number or null, same unit |
| G | batteryKwh | positive for E; null for non-EV |
| H | seats | positive integer |
| I | performanceScore | 1–10, judgement-based |
| J | comfortScore | 1–10, judgement-based |
| K | safetyScore | 1–10; legacy 9 if verified, neutral 7 otherwise |
| L | safetyVerified | Yes/No → boolean; source flag, not independent verification |
| M | baselineExShowroomLakh | derived, rounded to 2 decimals in workbook; do not use as primary filter |
| N | baselineEfficiency | derived real or estimated; no user adjustments |
| O | baselineCostPerKm | derived using home tariff, no usage adjustments |
| P | baselineCo2GPerKm | derived, no usage adjustments |
| Q | imageFilename | safe local basename, from workbook, not dynamically guessed |
| R | priceSource | nullable HTTP(S) URL; only use safe valid URLs |
| S | efficiencySource | nullable HTTP(S) URL |
| T | notes | nullable plain text |

Add stable `id` based on normalized model + variant + fuel (not model alone), `sourceRow`, optional `powertrainSubtype`, explicit `efficiencyUnit`, `dataStatus`/provenance, nullable `verifiedAt`, `availabilityStatus` (unverified by default), optional future actual ex-showroom amount and safety evidence. Do not silently overwrite duplicate IDs: fail and report. Shared image filename for two XEV 9e variants allowed. Preserve original spelling. Store original numeric precision; format only for display. Prefer INR integers/paise for future monetary storage, but legacy lakh decimals for input and calculation parity. Do not round eligibility price. One lakh = 100,000 INR; one crore = 100 lakh.

Settings in `Cars!W2:Y10`, labels W, numeric values X, notes Y:

| Cell | Key | Value / unit |
|---|---|---|
| X2 | petrolPrice | 102.15 INR/litre |
| X3 | homeTariff | 4.20 INR/kWh |
| X4 | petrolCo2KgPerL | 2.31 kg/litre |
| X5 | gridCo2KgPerKwh | 0.72 kg/kWh (assumed) |
| X6 | onRoadFactorPH | 1.17 |
| X7 | onRoadFactorEV | 1.10 |
| X8 | realSharePH | 0.60 |
| X9 | realShareEV | 0.75 |
| X10 | publicTariff | 18 INR/kWh (assumption) |

Other algorithm settings (from Scoring rules + HTML): 0.55 lower budget fraction, 365 days/year, 0.30 hybrid city coefficient, 0.20 EV highway coefficient, fallback count 3, primary weight 0.40, other weight 0.15, safety neutral 7, verified score 9, environment P=4/H=6/E=9, empty cost score 5; comfort penalties in section 6. Store in typed versioned config, not duplicated magic numbers. Validate settings positivity, factors/ranges and weights summing to 1. Settings must match workbook labels, fail if moved/renamed until mapping explicitly updated. Do not use `eval` or execute formulas/macros. Read raw inputs and recalculate derived values in TypeScript.

### 5.3 Import workflow

1. Copy originals into `sources/` unchanged; read by explicit path (support CLI `--input`); keep outside public. Parse sheets by exact names and validate headers, not arbitrary rows. Map only A:T vehicle columns and W:Y settings separately; ignore U/V and entirely blank car rows. Preserve source row number. Read text using parser cell value safely; do not interpret arbitrary HTML or formulas as executable code.
2. Normalize whitespace, enums and blanks; retain nulls; reject critical malformed numbers, invalid enum, invalid seats, missing required model/variant/price, EV without positive battery, duplicate variant identity. Missing efficiency is allowed, not zero. Unverified safety score 7 is imputation. Preserve original raw notes and URL values in a local audit; only validated links rendered.
3. Read formula cached values in M:P if available for audit (not authoritative). Recompute baseline from raw fields and settings. Workbook M rounds to 2 decimals; compare with tolerance 0.005 lakh. Compare N:P numerically (e.g. tolerance 1e-6); report blank/missing cached results as warnings, not fake data. Dynamic results MUST use user-specific engine, not cached O/P. Flag formula error values. Reconcile all HTML tuples with workbook on first import; the initial files agree, report unexpected future drift without using HTML as runtime data.
4. Import `Questions`, `Scoring rules`, `Comparison table`, `Glossary` content. Use reviewed typed question/config definitions with tests checking source contract (do not render uncontrolled question text as executable UI). Store comparison and glossary data in JSON or typed data, supplement with PDF content via reviewed copy. On subsequent changes, report semantic changes requiring code/content review, not automatic rule reinterpretation.
5. Validate with Zod and custom cross-field rules. Produce `src/data/generated/cars.json`, `settings.json`, `comparison.json`, `glossary.json`, `metadata.json`; `reports/data-quality.json` with count, issues, missing links/photos, source hash/version, rejected rows, provenance and import status. Separate deterministic generated data from timestamped import logs (avoid unnecessary build diffs). Metadata datasetAsOf is source description “late 2026” with exact date unknown; distinguish import time from verification time. No automatic fetch or scrape of source URLs. Flag obvious mismatch, generic links, missing dates and unconfirmed market availability. Preserve all 39 source variants in research mode; exclude only invalid or explicitly confirmed unavailable records, with report. Before describing as current sale listings, owner must verify availability; otherwise use “in our research dataset”.
6. Fail nonzero on schema/critical errors; do not overwrite last valid generated data with partial import. Write validated outputs atomically or staged. Print expected initial counts (39/16/7/16, 38 distinct image filenames, 5 missing efficiency, 5 tested, 5 source safety-verified). Add checks for those initial fixtures; don't hardcode counts as future schema limits. Missing images and sources are nonfatal; visibly disclose.
7. Document `npm run data:import -- --input "sources/Car_Finder_Website_Data(1).xlsx"`, `npm run data:validate`, review report/diff, run tests, rebuild, deploy after approval. For release 1, workbook edits plus re-import are the maintenance workflow, not admin UI. Import report may remain local/private if it contains original workbook internals; public UI shows safe summary/provenance only.

## 6. Recommendation engine — exact source algorithm and corrections

Implement pure functions: `validateAnswers`, `filterEligible`, `buildPools`, `adjustEfficiency`, `computeMetrics`, `scoreCandidates`, `rankByFuel`, `getBreakEven`, `buildExplanation`, `recommend`. Keep `recommend(cars, settings, answers)` pure, no DOM/network/time dependence; return typed structured data, exclusions, fallback flags, nulls and diagnostics. Preserve stable source order for ties, explicit tie-breaker by sourceRow (then ID if needed); do not tie on rounded display scores. All raw calculations full precision, finite and positive checks; clamp scores to valid bounds only where specified. Add `algorithmVersion` and settings version to results.

### 6.1 Eligibility (CORE)

- annualKm = kmPerDay × 365; cityShare = cityPercent / 100; highwayShare = 1 − cityShare.
- Price comparison: if basis on-road, price = onRoadLakh; if ex-showroom, price = onRoadLakh / (EV ? 1.10 : 1.17). Use configurable factors and unrounded values. Do not use displayed M rounding for threshold checks. Use a very small comparison tolerance only to handle floating-point equality; never materially exceed budget.
- Filter base: car.seats >= requiredSeats; exclude EV if home=0 and pub=0. No daily distance hard cutoff in source, no extra hidden filter. Unknown market availability: retain but flag research snapshot. Optional advisory for insufficient adjusted EV range is not a hard filter.
- For each P/H/E independently: select all base records with 0.55 × budget <= comparisonPrice <= budget. If empty, take up to three highest comparisonPrice records <= budget (descending price, stable tie order), mark fallback for that category. If no affordable record, no winner. Ranking then chooses among those three, so “closest cheaper options considered” is accurate; do not claim selected car is literally closest in price.
- If no pooled cars return global empty state. Never relax seats or charging exclusion. Provide suggestion to change only relevant inputs. Return no EV when charging unavailable even if cheapest.

### 6.2 Efficiency and energy cost (CORE)

Use tested efficiency where available, else official × realSharePH (0.60) or realShareEV (0.75), else null. Source HTML has an outer `off==null` guard; recommended correction uses tested value even if official absent (consistent with workbook; existing rows unchanged). Track `tested`, `estimated`, `missing` and `usageAdjusted`. If H, multiply base by `1 + 0.30 * cityShare * trafficFactor`. If E, multiply base by `1 - 0.20 * highwayShare`. P unchanged. Adjustments apply to tested and estimated values, heuristic not calibrated. All positive; invalid zero/nonfinite cannot be divided by.

Tariff = home>0 ? homeTariff : publicTariff (legacy). If home=Maybe, clearly say home tariff assumed, show optional public-only cost scenario but do not silently change ranking. If home=No and public=Few/Plenty, use public rate. No network location or charger search.

- P/H: `costPerKm = petrolPrice / adjustedEfficiency`.
- E: `costPerKm = tariff * batteryKwh / adjustedRangeKm`.
- `annualEnergyCost = costPerKm * annualKm`.
- `ownershipEnergyCost = annualEnergyCost * years`.
- P/H: `co2GPerKm = petrolCo2KgPerL * 1000 / adjustedEfficiency`.
- E: `co2GPerKm = gridCo2KgPerKwh * 1000 * batteryKwh / adjustedRangeKm`.
- Missing data → null metrics, never zero, NaN or infinity. EV tailpipe CO₂ = zero; grid estimate distinct. Excludes charging losses, manufacturing, fuel upstream, servicing, finance, depreciation, taxes beyond estimated purchase price, resale, replacement and electricity/fuel price changes. It is energy cost, not total cost of ownership or lifecycle emissions.

### 6.3 Weighted scores (CORE)

All pools combined for cost normalisation. Find minimum positive known costPerKm across pooled eligible cars; for each known `costScore = 10 * minCost / costPerKm`. For unknown cost, use average known costScore of same fuel in pool, else average known costScore globally, else 5. Do not average already-imputed scores. Distinguish imputation from monetary calculation; keep cost/CO2 null. `performanceScore` and raw `comfortScore` from workbook (judgement-based). EV comfort adjustment: subtract 2 for trips=2 or 1 for trips=1; subtract 1 once if home=1 OR pub=1 (not twice if both); subtract 1 if home=0; clamp at minimum 1. Safety: if source flag verified and score 9 use 9; otherwise 7; flag verification as dataset-reported, not independently verified. Environment: E=9, H=6, P=4 fixed design assumption, NOT calculated CO2 rank. Scores are relative to pooled cars, not absolute probability or universal vehicle ratings.

Weights: selected priority 0.40, each other factor 0.15. `finalScore = sum(weight_i * score_i)` for cost/performance/safety/comfort/environment. Weights sum to 1. Rank descending full precision, deterministic source-order tie. Highest per type and highest across type winners is overall. Display match score to 1 decimal and factor contributions/weights clearly, optional same-score rounded tie explanation. Budget or priority changes may alter relative cost score even for same car; disclose.

### 6.4 Break-even (CORE + correctness improvement)

Compute only if E and P winners have known costs and comparable estimated on-road purchase prices. Use on-road price even for ex-showroom filtering (label this). `extra = (ev.onRoadLakh - petrol.onRoadLakh) * 100000`, `annualSaving = (petrol.costPerKm - ev.costPerKm) * annualKm`.

| Case | Output |
|---|---|
| extra > 0 and annualSaving > 0 | extra / annualSaving years, annual saving, price gap, whether within ownership horizon |
| extra > 0 and annualSaving <= 0 | No energy-cost payback under assumptions |
| extra <= 0 and annualSaving >= 0 | EV purchase price no higher and energy cost no higher from day one; equality is not a saving |
| extra <= 0 and annualSaving < 0 | EV may cost less initially but costs more to run; do not say cheaper forever; if extra < 0, show when initial saving is exhausted (`-extra / -annualSaving`) |
| missing E/P winner or missing cost | Explain comparison unavailable, no divide by zero |

Also display purchase + modeled energy cost for both at chosen horizon only if useful, explicitly not full ownership cost. Do not conflate annual and total savings. Source prototype incorrectly treats all extra<=0 as cheaper from day one, even if EV energy cost higher; fix as above.

### 6.5 Accurate explanation (IMPROVEMENT)

Use facts computed for that result, not HTML's unconditional `why()` superlatives. Example: “This variant has the highest weighted match score in our eligible set; running cost is weighted at 40%. Its estimated energy cost is ₹0.51/km and charging is assumed available at home.” Only say lowest cost/strongest performance/least CO₂ if checked against known metrics and scope explicitly stated. Environment is a fixed category preference; do not assert calculated CO₂ minimum. If EV selected without home access say public charging assumed, if Maybe say conditional. Safety unknown must not be described as 5-star. Avoid recommending impossible long trips: when adjusted daily range is insufficient or trips frequent, show caveat, not a hidden scoring rule. Explain budget fallback accurately. All marketing copy must make estimates and scope clear.

### 6.6 Regression fixture (original source defaults, computed independently)

Inputs: ₹20 lakh on-road, 5 seats, 40 km/day, 70% city, moderate traffic (0.6), a few long trips/year, 5 years, home Yes, public A few, priority cost. Pool P: Hyundai Creta, Honda Elevate; H: Maruti Victoris; E: Tata Punch EV, Tata Curvv EV. Default winner overall Tata Punch EV. Expected approximate values (round for UI only):

| Winner | ₹/km | Score | Ownership energy cost INR |
|---|---:|---:|---:|
| Hyundai Creta E 1.5 petrol | 9.7844827586 | 3.9581595933 | 714267.2414 |
| Maruti Victoris VXI Strong Hybrid | 6.1379810939 | 4.8318247353 | 448072.6199 |
| Tata Punch EV 40 kWh | 0.5091834879 | 8.05 | 37170.3946 |

EV comfort score 5 (7 − 1 trips − 1 public few), effective range 329.94 km. Annual distance 14600 km; estimated EV extra price 100000 INR; annual savings ~135419.37 INR; break-even ~0.7384 years (display 0.7 or 0.74). Use approximate numeric assertions and exact identities. Source displays one decimal via JS `toFixed`, which may show 8.1 or 8.0 depending on floating-point representation; test unrounded numeric value, choose consistent documented formatting.

## 7. Educational content and assets

### 7.1 Content requirements

Use HTML Learn cards for petrol (purchase price/refuelling/choice vs fuel cost/exhaust/service), hybrid (engine+motor self-charging, city benefit, no plug vs cost/complexity), EV (battery, home/public charging, running cost/quiet/maintenance vs purchase/charging/range). Add distinction strong vs mild hybrid per workbook glossary; classify Volvo XC40 mild-hybrid as petrol per dataset. Do not imply all hybrids drive electrically or never plug in outside scope (PHEV not included). Treat general claims as typical, not universal.

Comparison table starts with workbook's 10 rows: purchase price, running cost, official efficiency, real-world efficiency, refuelling, performance feel, maintenance, calculated CO₂, long trips, best for. Supplement PDF rows: how it works, representative vehicle/variant, home charger needed, tailpipe emissions, environmental caveat. Keep price basis explicit (PDF typical ex-showroom vs dynamic Ahmedabad on-road) and label examples, not category-wide guarantees. Use original example models Tiago EV, Victoris VXI strong hybrid, Dzire VXi AMT; PDF mentions Tiago 19.2 or 24 kWh, Victoris 1.5L/e-CVT, Dzire 1.2L/80 bhp; treat as source claims, not independently verified, and do not add extra variant records. Show illustrative EV 20–80% ~26 min and nominal 5 min refuelling with qualifiers. Explain official ARAI vs actual efficiency, kWh, tailpipe vs grid, ex-showroom/on-road, strong/mild hybrid. Source comparison CO₂ ranges are illustrative and may differ from dynamic settings (e.g. some calculated petrol figures exceed stated range); do not present them as exhaustive or certified.

### 7.2 Images and licensing

The uploaded inputs include no actual car photo assets. Workbook lists 38 unique image filenames (Q), all match HTML slug naming. Use `public/images/<filename>` after obtaining appropriate rights. Provide neutral local placeholder SVG with labelled alt text; never show incorrect car/variant photo or broken icon. A model-level photo shared between variants should be labelled illustrative if not exact. Do not scrape Google images or hotlink third-party images. Original optional image-search link may be retained with safe URL construction and explicit external-link label, but is not a substitute for image license. Only use approved rights-holder photos or owner-supplied images; store `assets-manifest.json` with filename, model/variant, source, license/permission, attribution, date. If no image, render placeholder without waiting. Optimise dimensions/format, reserve aspect ratio 16:9, lazy-load offscreen, use alt text and no layout shift. No brand logo required; use text wordmark pending brand rights.

## 8. Proposed repository structure

```text
car-finder-india/
  AGENTS.md                     # optional repo guide pointing to this spec
  CAR_FINDER_CODEX_SPEC.md
  README.md
  sources/                      # unchanged inputs, not public
    Car_Finder_Website_Data(1).xlsx
    car-finder-guide(1).html
    Untitled document(1).pdf
  public/images/                # licensed car photos and placeholder
  public/assets-manifest.json   # public-safe attribution only
  scripts/import-data.ts
  scripts/validate-data.ts
  reports/data-quality.json
  src/app/layout.tsx
  src/app/page.tsx
  src/app/methodology/page.tsx
  src/app/globals.css
  src/components/{education,finder,results,layout}/
  src/data/generated/{cars,settings,comparison,glossary,metadata}.json
  src/domain/{types,schemas,config,eligibility,metrics,scoring,recommend,break-even,explain}.ts
  src/lib/{format,car-repository}.ts
  tests/unit/
  tests/integration/
  tests/e2e/
  package.json
  package-lock.json
  tsconfig.json
  next.config.ts
  eslint.config.mjs
  vitest.config.ts
  playwright.config.ts
  .gitignore
  .github/workflows/ci.yml       # if GitHub used
```

Use exact paths or document equivalent framework conventions. Configure `dev`, `build`, `lint`, `format:check`, `typecheck`, `test`, `test:e2e`, `data:import`, `data:validate`; static export preview command if applicable. Pin compatible stable versions in lockfile after checking official docs; no arbitrary canary versions. Avoid unnecessary env files; if future secrets needed provide `.env.example` with placeholders and never commit actual keys. Document Node version in `.nvmrc` or equivalent. Source files may be excluded from public repository depending on owner permissions; generated public data may be committed for reproducible deployment, document source availability. No source workbook downloadable by default.

## 9. Implementation sequence

1. Audit files and existing workspace; write requirements matrix, confirm 39-row parity and source discrepancies, log decisions. No code changes to original inputs.
2. Scaffold framework, TypeScript strict config, lint/format, testing, CI, accessible global theme tokens, README and commands. Verify baseline build.
3. Implement typed schemas, settings, import script, source provenance, deterministic generated JSON and quality report. Validate counts and baseline formula fixtures. Ensure invalid import cannot replace valid data.
4. Implement pure recommendation engine exactly per section 6; add unit tests before UI, including missing data and fallback. Compare default regression fixture and representative source prototype outputs. Document intended bug fixes vs legacy output differences.
5. Build responsive header/hero, educational cards, comparison table, glossary, methodology and footer. Use source content with qualified claims and PDF additions. Build accessible dark/light theme and navigation.
6. Implement validated questionnaire, inputs and state, reset, stale-results indication and keyboard flows. Hook to pure recommendation engine; keep computation local. Integrate result components, source notices, missing data, break-even and image fallback. Avoid runtime Excel parsing.
7. Refine mobile/desktop UI and compare actual screenshots at target viewport widths. Verify no broken images, clipping, inaccessible charts or horizontal page overflow. Check dark theme contrast and reduced motion.
8. Run unit/integration/end-to-end/accessibility tests, typecheck, lint and production build; record results and known warnings. Fix failures rather than disabling tests or suppressing type errors. Review data quality and content labels. Use production preview for smoke testing.
9. Write README (setup, commands, architecture, data refresh, image licensing, scoring, deployment, limitations). Produce release summary and owner checklist. Provide static deployment instructions for suitable hosting (e.g. Cloudflare Pages, Netlify, Vercel or equivalent) according to selected output; don't deploy without consent. Add cache policy for immutable hashed assets and short freshness for HTML/catalog on redeploy; HTTPS, CI, preview/staging and rollback to prior build.

## 10. Non-functional requirements

| ID | Requirement / proposed target |
|---|---|
| N01 | Responsive at 320, 375/390, 768, 1024, 1440px; 200% zoom; no unintended horizontal scrolling |
| N02 | WCAG 2.2 AA target, semantic controls, labels, keyboard, focus, skip link, reduced motion, meaningful alt text, minimum contrast 4.5:1 for normal text, 3:1 for large text and applicable controls; manually test, automated checks alone do not certify compliance |
| N03 | Performance: target mobile Lighthouse performance >=90 under documented test conditions, LCP <=2.5s, INP <=200ms, CLS <=0.1 (field targets; report lab proxy limitations), engine <100ms on representative device for 39 records; no runtime network for scoring |
| N04 | Security: no unsafe `innerHTML`, eval, arbitrary file upload, client secrets, unvalidated URLs or executable spreadsheet content; React text escaping; safe external links with rel=noopener noreferrer; sanitize image names and block path traversal |
| N05 | Privacy: no user answers sent to server, no PII/account/analytics in MVP; theme stored locally only, optional static host access logs disclosed accurately; no unnecessary cookies |
| N06 | Maintainability: single source of config, strict types, modular pure domain, importer, reproducible build, lint, tests, documented decisions; no duplicated car arrays in UI |
| N07 | Scalability: static CDN, avoid per-user backend cost; repository boundary for future DB, no runtime parsing or blocking external queries; test 1,000 synthetic valid variants separately, not production data |
| N08 | Reliability: missing sources/photos/metrics gracefully handled, deterministic scores and stable IDs, no crashes, errors surfaced, versioned imports and rollback |
| N09 | Compatibility: modern Chrome, Firefox, Safari, Edge, iOS/Android; Playwright Chromium/Firefox/WebKit where available and manual touch check |
| N10 | SEO: descriptive title/meta, semantic headings, indexable educational content, canonical URL/sitemap only once domain known, social preview with approved image; no invented review ratings/schema or misleading claims |
| N11 | Internationalisation readiness: en-IN, INR lakh/crore, km, km/l, kWh, g/km; no US currency defaults; isolate content/format helpers for future languages |

Security deployment: dependency audit and resolve actionable high/critical issues; document exceptions; configure HTTPS and appropriate CSP, frame-ancestors, Referrer-Policy, X-Content-Type-Options, Permissions-Policy on hosting. Test CSP against actual framework output; avoid unsafe-inline/eval as feasible, use framework-compatible hashes/nonces or suitable policy rather than breaking hydration; static host header rules vary. No broad external connection allowlist. Use local fonts/photos when possible. Do not promise regulatory compliance without review. If live data/uploads/accounts later, re-evaluate threat model, privacy and applicable Indian legal requirements before release.

## 11. Testing and QA — required

### 11.1 Automated test matrix

| Test | Expected |
|---|---|
| Workbook initial import | 39 variants, 16 P / 7 H / 16 E, 38 image names; settings and fields match, original files unchanged |
| Import corrupt/missing sheet, invalid numbers/enum/ID, duplicate variant | Clear error, no replacement of valid generated dataset |
| Nulls and formula handling | Blank efficiency remains null; invalid cached formula warning; baseline recompute matches M:P tolerance |
| Price boundaries | Exactly 55% and 100% included; just above excluded; ex-showroom uses unrounded factor; no over-budget fallback |
| Fallback | Only if category band empty; closest up to three cheaper, same seats and charging checks; explicit label |
| Seats | 4/5/7 correctly filter; 7 includes appropriate rows, no undersized car |
| Charging | home=0/public=0 EV excluded; no home + some public uses ₹18; maybe uses ₹4.20 with conditional warning |
| Efficiency | Tested precedence; official × factor; missing both → null; tested-only synthetic fixture works |
| City/highway/traffic | city 0/100%; hybrid adjustment only H; EV highway loss only E; petrol unchanged |
| EV comfort | all trip penalties, OR penalty only once, no-home penalty, min 1 |
| Cost normalisation | Known cheapest =10; missing same-fuel average, then global, then 5 when all unknown; no NaN |
| Scores | weights sum 1; each priority tested; safety neutral, env constants; per-fuel and overall stable tie |
| Baseline fixture | Section 6.6 exact winners and numeric tolerances |
| Ownership | km ×365×years; selected 3/5/8; no fuel cost fabricated |
| Break-even | all sign cases including zero saving, equal cost, negative extra and negative saving, missing data |
| Explanation | no untrue superlatives; correct public/home charging language; imputation and fallback notices |
| All-empty | ₹5 lakh on-road yields no affordable cars; no crash; helpful suggestion |
| Partial empty | some category absent, other winners still shown; specific reasons |
| Result state | submit by click/Enter, input values retained, edit invalidates, reset defaults, repeat deterministic |
| XSS/path/URL | synthetic text markup escaped; javascript/data URL rejected; path traversal filenames rejected |
| Missing photo/source | accessible neutral placeholder, source unavailable message, no 404 image loop |
| Accessibility | keyboard sequence, labels, slider updates, error focus, live result announcement, contrast/light/dark, reduced motion |
| E2E | learn→compare→finder→recommend→edit→rerun; desktop/mobile; no JS errors or unintended network |

Add property/invariant tests for random valid answers: winner always from eligible pool; no invalid numbers; no duplicate winners; overall equals max of per-fuel winners; cost score 0–10; no EV with both charging unavailable; all price comparisons within budget; exact ties deterministic. Use seeded random tests. Include synthetic data for edge cases not present in workbook. Test all five priorities, empty known costs, multiple missing same-fuel records and repeated XEV variant IDs. Keep fixtures separate from production generated data.

### 11.2 Manual and release QA

Inspect 320/390/768/1024/1440 viewports, portrait and landscape, zoom and theme. Use real keyboard and screen reader (VoiceOver or NVDA where available); ensure comparison table headers, inputs and results read correctly. Verify every result card metric, Indian currency grouping, price-basis labels, sources and disclaimers. Check network panel that answers not transmitted; production build contains only public data, no workbook/secrets. Run Lighthouse on production preview and record device/network settings; report unavailable browsers/tools rather than claiming success. Check image manifest and licensing. Test deployment preview over HTTPS, direct `/methodology`, anchor links and caching; verify no console errors. User acceptance with representative low-budget commuter, family with 7 seats, no charging access, public-only EV scenario, high budget and missing efficiency. Record actual findings, test counts, pass/fail, unresolved issues and exact run commands.

## 12. Missing information and decisions before public launch

| Priority | Issue | Safe action/default |
|---|---|---|
| High | No independent market availability confirmation, exact dates or variant-level source verification; some links generic/mismatched | Keep research snapshot label; owner verify India availability and Ahmedabad prices, especially questionable rows; do not fabricate or silently delete |
| High | Maruti Dzire source URLs blank; Audi A4/Q3 links point to Volvo; source safety flags lack separate citation/protocol/year | Show source not supplied/not verified; collect manufacturer/dealer/NCAP evidence and as-of dates before public claims |
| High | 5 missing official/tested efficiency; only 5 tested figures | Keep nulls and imputation label; verify variant-specific data, test cycle, units and dates; don't invent figures |
| High | No actual photos or rights provided | Use placeholder until licensed files supplied; no Google scraping |
| High | Assumed home tariff, public tariff, grid factor, on-road factors and real-world percentages | Show assumptions, collect verified current rates and regional evidence; preserve source config until explicitly updated |
| High | HTML winner reason uses unconditional superlatives, EV home-charge claim, and break-even edge bug | Adopt corrections section 6 without changing core scoring model |
| Medium | Source price M rounded, HTML filter unrounded; Volvo note ex ₹43.20 vs workbook derived ₹43.16; Victoris comparison ₹16.43 vs derived ₹16.58 | Use unrounded derived values for scoring; label example prices as separately sourced illustrations; collect actual ex-showroom and avoid silent replacement |
| Medium | “Maybe” home assumes cheaper rate; charging loss and range practicality not modelled | Disclose and offer public-only sensitivity note; future revised model only with owner approval |
| Medium | Environment fixed score not measured CO2; safety 7 neutral, performance/comfort subjective | Display methodology and caveats; future evidence-based ratings and sensitivity analysis |
| Medium | Ownership calculation excludes most costs, distance assumes 365 days | Label energy-only; optional full TCO/variable annual days future |
| Medium | PDF and HTML comparisons overlap but differ in factor order/details | Merge unique rows and preserve units/example scope; log editorial changes |
| Medium | Source title says cars on sale in India; source snapshot includes unverified availability | Avoid live-sale claims pending validation |
| Low | Branding, domain, hosting, analytics, languages not specified | Working name, source palette, English, static host, no tracking; confirm before public deployment |

Release 1 can be built and tested locally with these safe defaults; data verification, rights clearance and final owner approval are public-launch gates. This document is not a claim of current automotive prices or independent safety verification. No website has been built at planning stage.

## 13. Required resources and asset checklist

Required for Codex now: this Markdown, original XLSX, original HTML, supplementary PDF, a writable local project folder, Node LTS/npm, VS Code with Codex access, internet access only if needed to install dependencies (or cached dependencies), git optional but recommended. No paid API, API key, database credential, map key, or OpenAI key necessary. The Codex extension/model access itself depends on the user's setup. If PDF cannot be parsed by Codex in environment, use a local PDF text extraction utility or owner-supplied text copy; this spec captures its requirements, but do not claim it was read if unavailable.

Optional before visual polish: licensed photos, logo SVG/PNG, favicon, local licensed Barlow/Barlow Condensed fonts or fallbacks, asset manifest. Before public launch: verified car/variant price & efficiency references and dates, safety sources, tariff/grid references, confirmed availability, project name/domain/host, privacy/attribution review, owner approval.

Expected photo filenames (38 distinct, not supplied):

- [ ] `public/images/maruti-dzire.jpg`
- [ ] `public/images/hyundai-creta.jpg`
- [ ] `public/images/honda-elevate.jpg`
- [ ] `public/images/skoda-kushaq.jpg`
- [ ] `public/images/mahindra-thar-roxx.jpg`
- [ ] `public/images/toyota-fortuner.jpg`
- [ ] `public/images/skoda-kodiaq.jpg`
- [ ] `public/images/bmw-2-series-gran-coupe.jpg`
- [ ] `public/images/bmw-x3.jpg`
- [ ] `public/images/volvo-xc40.jpg`
- [ ] `public/images/audi-a4.jpg`
- [ ] `public/images/audi-q3.jpg`
- [ ] `public/images/bmw-x1.jpg`
- [ ] `public/images/mercedes-benz-gla.jpg`
- [ ] `public/images/skoda-kodiaq-rs.jpg`
- [ ] `public/images/bmw-m340i.jpg`
- [ ] `public/images/kia-sorento-hybrid.jpg`
- [ ] `public/images/maruti-victoris.jpg`
- [ ] `public/images/honda-city-e-hev.jpg`
- [ ] `public/images/maruti-invicto.jpg`
- [ ] `public/images/toyota-camry.jpg`
- [ ] `public/images/lexus-es-350h.jpg`
- [ ] `public/images/lexus-nx-350h.jpg`
- [ ] `public/images/tata-tiago-ev.jpg`
- [ ] `public/images/tata-punch-ev.jpg`
- [ ] `public/images/tata-curvv-ev.jpg`
- [ ] `public/images/mahindra-xev-9e.jpg`
- [ ] `public/images/mahindra-be-6.jpg`
- [ ] `public/images/byd-seal.jpg`
- [ ] `public/images/byd-sealion-7.jpg`
- [ ] `public/images/bmw-ix1-lwb.jpg`
- [ ] `public/images/hyundai-ioniq-5.jpg`
- [ ] `public/images/volvo-ec40.jpg`
- [ ] `public/images/kia-ev6.jpg`
- [ ] `public/images/mg-m9.jpg`
- [ ] `public/images/bmw-i4.jpg`
- [ ] `public/images/bmw-i5-lwb.jpg`
- [ ] `public/images/mercedes-benz-glc-electric.jpg`

## 14. Definition of done and handover

- Original inputs untouched; generated data and quality report traceable; no invented facts.
- All CORE and IMPROVEMENT items implemented or explicitly documented as unresolved with reason.
- 11 controls and all result states operate; algorithm matches regression tests with intentional fixes documented.
- Responsive, accessible, clear uncertainty and price scope; no broken images or unsafe external links.
- Tests, lint, typecheck and production build executed and results reported; no fake success.
- README explains installation, scripts, architecture, data refresh, config, design, limitations, deployment and rollback.
- Owner receives local run instructions, changed files summary, assumptions, QA evidence and remaining public-launch checks. No public deployment or paid services without consent.

## 15. Copy/paste prompt for Codex

> Read `CAR_FINDER_CODEX_SPEC.md` completely and inspect the three supplied source files in `sources/`. Treat Excel as canonical data, HTML as the working prototype, and PDF as supplementary comparison requirements. Build Car Finder India as specified, preserving the rule-based recommendation model and implementing the explicitly documented correctness/UX improvements. Use Next.js, React, strict TypeScript, static deployment, validated build-time workbook-to-JSON import and modular CSS. Do not add a database, account system, paid APIs, AI service, or unnecessary backend in release 1. Preserve originals and existing unrelated work. Start with a source audit and plan, then implement the full specification in phases, including responsive design, all 11 inputs, recommendations by powertrain and overall, calculations, explanations, missing-data handling, source disclosures and image fallbacks. Do not invent prices, specs, images, sources or credentials. Use safe defaults for non-blocking gaps and document them. Run unit, integration, browser, accessibility, lint, typecheck and production build checks; fix issues and report actual test results and any blockers. Provide README, data-import commands, quality report, local run and deployment instructions. Do not deploy publicly or purchase services without my explicit approval. Follow the acceptance criteria and definition of done in the specification.

---
End of development specification.
