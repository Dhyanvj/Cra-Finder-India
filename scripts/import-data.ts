import { applyCatalogueRevisions } from "./catalog-revisions";
import {
  bodyStyles,
  budgetBands,
  inBand,
  photoApplies,
  manufacturer,
} from "../src/domain/catalogue";
import { specificationsSchema } from "../src/domain/catalogue-schema";
import {
  approvedGallery,
  mergeReviewed,
  applyLegacyReview,
} from "./catalog-v2";
import { createHash, randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
  mkdtemp,
} from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import readWorkbook, { type Row } from "read-excel-file/node";
import { factors, fuels, rules } from "../src/domain/config";
import { baselineEfficiency, energyRates } from "../src/domain/metrics";
import { specificationGroups } from "../src/domain/specification-fields";
import {
  catalogSchema,
  carSchema,
  comparisonSchema,
  filenameSchema,
  glossarySchema,
  manifestSchema,
  metadataSchema,
  safeSource,
  settingsSchema,
  workbookRowsSchema,
  type Car,
  type Settings,
} from "../src/domain/schemas";
import {
  carHeaders,
  originalWorkbookHash,
  workbookSettings,
} from "./workbook-contract";
import { auditCellTypes } from "./workbook-cells";

const defaultWorkbook = "sources/Car_Finder_Website_Data.xlsx";
const defaultPrototype = "sources/car-finder-guide.html";
const defaultReport = "reports/data-quality.json";
const defaultOutput = "src/data/generated";
const sheetNames = [
  "Cars",
  "Questions",
  "Scoring rules",
  "Comparison table",
  "Glossary",
] as const;
const sourceFuel = { Petrol: "P", Hybrid: "H", EV: "E" } as const;
const sha = (data: string | Buffer) =>
  createHash("sha256").update(data).digest("hex");
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const numericMatch = (a: unknown, b: unknown, tolerance: number) =>
  typeof a === "number" && typeof b === "number"
    ? Math.abs(a - b) <= tolerance
    : a === b;
const blank = (value: unknown) =>
  value == null || (typeof value === "string" && value.trim() === "");

function text(value: unknown) {
  return typeof value === "string" ? value.trim().normalize("NFC") : value;
}

function nullable(value: unknown) {
  return blank(value) ? null : text(value);
}

function requiredText(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim())
    throw new Error(`${label} must contain text`);
  return value.trim().normalize("NFC");
}

export function variantId(model: string, variant: string, fuel: string) {
  const normalize = (value: string) =>
    value
      .normalize("NFKD")
      .toLowerCase()
      .replace(/\p{M}/gu, "")
      .trim()
      .replace(/\s+/g, " ");
  const identity = [normalize(model), normalize(variant), fuel];
  const slug = identity
    .join("-")
    .replace(/[^a-z\d]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug}-${sha(JSON.stringify(identity)).slice(0, 12)}`;
}

function header(row: Row | undefined, values: readonly string[], name: string) {
  values.forEach((expected, index) => {
    if (text(row?.[index]) !== expected)
      throw new Error(`${name} column ${index + 1} must be “${expected}”`);
  });
}

function readSettings(rows: Row[], version: string) {
  if (text(rows[0][22]) !== "SETTINGS used by the website (edit blue cells)") {
    throw new Error("Cars!W1 settings header has moved or changed");
  }

  const provenance = workbookSettings.map(([key, label], index) => {
    const [actual, value, notes] = rows[index + 1]?.slice(22, 25) ?? [];
    if (text(actual) !== label)
      throw new Error(`Cars!W${index + 2} must be “${label}”`);
    return { key, cell: `X${index + 2}`, label, value, notes: nullable(notes) };
  });
  if (
    rows
      .slice(10)
      .some((row) => row.slice(22, 25).some((value) => !blank(value)))
  ) {
    throw new Error(
      "Unexpected settings below Cars!W2:Y10. Review the settings mapping.",
    );
  }
  const weightSum =
    rules.priorityWeight + (factors.length - 1) * rules.otherWeight;
  if (Math.abs(weightSum - 1) > Number.EPSILON)
    throw new Error("Scoring weights must sum to one");
  return {
    settings: settingsSchema.parse({
      version,
      ...Object.fromEntries(provenance.map(({ key, value }) => [key, value])),
    }),
    provenance,
  };
}

type Issue = { code: string; message: string; row?: number; field?: string };

function readCar(
  row: Row,
  sourceRow: number,
  settings: Settings,
  issues: Issue[],
  cacheErrors: Set<string>,
) {
  const [
    modelCell,
    variantCell,
    fuelCell,
    price,
    official,
    tested,
    battery,
    seats,
    performanceScore,
    comfortScore,
    safetyScore,
    safetyFlag,
    ...rest
  ] = row;
  const [
    cachedEx,
    cachedEfficiency,
    cachedCost,
    cachedCo2,
    photo,
    priceLink,
    efficiencyLink,
    notes,
  ] = rest;
  const model = requiredText(modelCell, "Car");
  const variant = requiredText(variantCell, "Variant");
  const source = text(fuelCell);
  if (typeof source !== "string" || !Object.hasOwn(sourceFuel, source))
    throw new Error("Fuel must be Petrol, Hybrid or EV");
  const fuel = sourceFuel[source as keyof typeof sourceFuel];
  if (text(safetyFlag) !== "Yes" && text(safetyFlag) !== "No")
    throw new Error("Safety verified must be Yes or No");
  if (typeof price !== "number")
    throw new Error("On-road price must be numeric");

  function issue(code: string, field: string, message: string) {
    issues.push({ code, row: sourceRow, field, message });
  }

  function link(value: unknown, field: string) {
    if (blank(value)) {
      issue("missing-source", field, "Workbook link not supplied.");
      return null;
    }
    if (typeof value !== "string" || !safeSource(value.trim())) {
      issue(
        "unsafe-source",
        field,
        "Workbook value withheld from result links.",
      );
      return null;
    }
    const trimmed = value.trim();
    const url = new URL(trimmed);
    if (model.startsWith("Audi ") && /\/volvo-cars\/xc40/.test(url.pathname)) {
      issue(
        "mismatched-source",
        field,
        "Workbook link points to Volvo XC40 and is withheld from results.",
      );
      return null;
    }
    if (
      url.pathname === "/" ||
      /(?:best-|\/search-by\/|\/new-hybrid\+cars|\/hybrid-cars\/?$|^\/cars\/?$)/i.test(
        url.pathname,
      )
    ) {
      issue(
        "generic-source",
        field,
        "Broad listing or editorial link; variant-level evidence needs review.",
      );
    }
    return trimmed;
  }

  const filename = filenameSchema.safeParse(nullable(photo));
  if (!filename.success && !blank(photo))
    issue("unsafe-image", "Q", "Filename withheld from image URLs.");
  const raw = {
    id: variantId(model, variant, fuel),
    sourceRow,
    model,
    variant,
    fuel,
    onRoadLakh: price,
    officialEfficiency: nullable(official),
    testedEfficiency: nullable(tested),
    batteryKwh: nullable(battery),
    efficiencyUnit: fuel === "E" ? "km" : "km/l",
    powertrainSubtype:
      fuel === "P" && /mild hybrid/i.test(variant) ? "mild hybrid" : null,
    seats,
    performanceScore,
    comfortScore,
    safetyScore,
    safetyVerified: text(safetyFlag) === "Yes",
    imageFilename: filename.success ? filename.data : null,
    priceSource: link(priceLink, "R"),
    efficiencySource: link(efficiencyLink, "S"),
    notes: nullable(notes),
    dataStatus: "workbook snapshot",
    verifiedAt: null,
    availabilityStatus: "unverified",
  };
  const preliminary = carSchema.parse({
    ...raw,
    baselineExShowroomLakh:
      price /
      (fuel === "E" ? settings.onRoadFactorEV : settings.onRoadFactorPH),
    baselineEfficiency: null,
    baselineCostPerKm: null,
    baselineCo2GPerKm: null,
  });
  const efficiency = baselineEfficiency(preliminary, settings).value;
  const rates = energyRates(
    preliminary,
    settings,
    efficiency,
    settings.homeTariff,
  );
  const car = carSchema.parse({
    ...preliminary,
    baselineEfficiency: efficiency,
    baselineCostPerKm: rates.costPerKm,
    baselineCo2GPerKm: rates.co2GPerKm,
  });

  const baseline = [
    car.baselineExShowroomLakh,
    efficiency,
    rates.costPerKm,
    rates.co2GPerKm,
  ];
  for (const [index, cached] of [
    cachedEx,
    cachedEfficiency,
    cachedCost,
    cachedCo2,
  ].entries()) {
    const field = "MNOP"[index];
    if (cacheErrors.has(`${field}${sourceRow}`))
      issue(
        "formula-error",
        field,
        "Workbook cache contains a formula error; the value is recalculated.",
      );
    else if (blank(cached) && baseline[index] !== null)
      issue(
        "missing-cache",
        field,
        "No cached value; the value is recalculated.",
      );
    else if (
      !blank(cached) &&
      !numericMatch(cached, baseline[index], index === 0 ? 0.005000001 : 1e-6)
    ) {
      issue(
        "cache-discrepancy",
        field,
        `Cached ${String(cached)} differs from recomputed ${baseline[index]}.`,
      );
    }
  }
  if (efficiency === null)
    issue(
      "missing-efficiency",
      "E:F",
      "Official and tested values are unavailable.",
    );
  if (car.safetyVerified)
    issue(
      "unverified-safety-evidence",
      "K:L",
      "Workbook safety flag has no separate protocol, date or citation.",
    );
  return {
    car,
    raw: {
      row: sourceRow,
      priceLink: priceLink ?? null,
      efficiencyLink: efficiencyLink ?? null,
      notes: notes ?? null,
    },
  };
}

function reconcilePrototype(prototype: string, cars: Car[], issues: Issue[]) {
  const literal = /const\s+C\s*=\s*(\[[\s\S]*?\]);/.exec(prototype)?.[1];
  if (!literal)
    throw new Error("Prototype vehicle tuple array could not be found");
  const tuples: unknown = JSON.parse(literal);
  if (
    !Array.isArray(tuples) ||
    tuples.some((tuple) => !Array.isArray(tuple) || tuple.length !== 11)
  ) {
    throw new Error("Prototype tuples must be 11-column arrays");
  }
  const index = new Map(
    tuples.map((tuple) => [variantId(tuple[0], tuple[1], tuple[2]), tuple]),
  );
  let matched = 0;
  for (const car of cars) {
    const values = [
      car.model,
      car.variant,
      car.fuel,
      car.onRoadLakh,
      car.officialEfficiency,
      car.testedEfficiency,
      car.batteryKwh ?? 0,
      car.seats,
      car.performanceScore,
      car.comfortScore,
      car.safetyVerified ? car.safetyScore : null,
    ];
    const tuple = index.get(car.id);
    if (
      tuple &&
      values.every((value, column) => numericMatch(value, tuple[column], 1e-10))
    )
      matched++;
    else
      issues.push({
        code: "prototype-drift",
        row: car.sourceRow,
        message:
          "Prototype tuple missing or different; workbook remains canonical.",
      });
    index.delete(car.id);
  }
  for (const tuple of index.values())
    issues.push({
      code: "prototype-only",
      message: `${tuple[0]} ${tuple[1]} is absent from the workbook.`,
    });
  return { matched, total: tuples.length };
}

async function present(path: string) {
  try {
    return (await lstat(path)).isFile();
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw cause;
  }
}

export async function parseWorkbook(
  input: string,
  prototype = defaultPrototype,
  assetsDirectory = "public",
) {
  if (!input.toLowerCase().endsWith(".xlsx"))
    throw new Error("Use an .xlsx workbook");
  const bytes = await readFile(input);
  const hash = sha(bytes);
  const sheets = await readWorkbook(bytes, { trim: false });
  for (const name of sheetNames) {
    if (!sheets.some((sheet) => sheet.sheet === name))
      throw new Error(`Missing workbook sheet “${name}”`);
  }
  const audit = auditCellTypes(bytes);
  for (const name of sheetNames) {
    const formulas = audit.rawFormulas.get(name) ?? [];
    if (formulas.length)
      throw new Error(
        `${name} contains formulas outside Cars!M:P at ${formulas.join(", ")}`,
      );
    const errors = (audit.errors.get(name) ?? []).filter(
      (cell) => name !== "Cars" || !/^[M-P]\d+$/.test(cell),
    );
    if (errors.length)
      throw new Error(`${name} contains cell errors at ${errors.join(", ")}`);
  }
  const rowsByName = new Map(sheets.map(({ sheet, data }) => [sheet, data]));
  const rows = rowsByName.get("Cars")!;
  header(rows[0], carHeaders, "Cars");
  const { settings, provenance } = readSettings(
    rows,
    `workbook-${hash.slice(0, 12)}`,
  );
  const issues: Issue[] = [];
  const rawAudit = [];
  const cars: Car[] = [];
  const cacheErrors = new Set(audit.errors.get("Cars"));
  for (const [index, row] of rows.slice(1).entries()) {
    if (row.slice(0, 20).every(blank)) continue;
    try {
      const { car, raw } = readCar(
        row,
        index + 2,
        settings,
        issues,
        cacheErrors,
      );
      cars.push(car);
      rawAudit.push(raw);
    } catch (cause) {
      throw new Error(
        `Rejected Cars row ${index + 2}: ${(cause as Error).message}`,
        { cause },
      );
    }
  }
  catalogSchema.parse(cars);
  function content(name: string, headers: string[]) {
    const data = rowsByName.get(name)!;
    header(data[0], headers, name);
    return data
      .slice(1)
      .filter((row) => row.some((value) => !blank(value)))
      .map((row) => row.map(text));
  }
  const contract = workbookRowsSchema.parse({
    questions: content("Questions", [
      "#",
      "Question",
      "Answer options",
      "Used for",
    ]).map(([number, question, options, purpose]) => ({
      number,
      question,
      options,
      purpose,
    })),
    scoring: content("Scoring rules", ["Step", "Rule"]).map(([step, rule]) => ({
      step,
      rule,
    })),
  });
  if (contract.questions.some(({ number }, index) => number !== index + 1))
    throw new Error("Questions must retain their 1–11 numbering");
  const comparison = comparisonSchema.parse(
    content("Comparison table", ["Factor", "Petrol", "Hybrid", "Electric"]).map(
      ([factor, P, H, E]) => ({ factor, P, H, E }),
    ),
  );
  const glossary = glossarySchema.parse(
    content("Glossary", ["Term", "Meaning"]).map(([term, meaning]) => ({
      term,
      meaning,
    })),
  );
  const contentHash = sha(json({ contract, comparison, glossary }));
  const prototypeText = await readFile(prototype, "utf8");
  const parity = reconcilePrototype(prototypeText, cars, issues);
  const manifest = manifestSchema.parse(
    JSON.parse(
      await readFile(join(assetsDirectory, "assets-manifest.json"), "utf8"),
    ),
  );
  const availableImages: string[] = [];
  const imageNames = [
    ...new Set(
      cars.flatMap(({ imageFilename }) =>
        imageFilename ? [imageFilename] : [],
      ),
    ),
  ];
  for (const filename of imageNames) {
    if (
      manifest.some(
        (asset) => "filename" in asset && asset.filename === filename,
      ) &&
      (await present(join(assetsDirectory, "images", filename)))
    ) {
      availableImages.push(filename);
    } else
      issues.push({
        code: "missing-photo",
        message: `No approved local photo for ${filename}.`,
      });
  }
  const metadata = metadataSchema.parse({
    datasetAsOf: "late 2026",
    exactDate: null,
    sha256: hash,
    count: cars.length,
    byFuel: Object.fromEntries(
      fuels.map((fuel) => [
        fuel,
        cars.filter((car) => car.fuel === fuel).length,
      ]),
    ),
    distinctImageCount: imageNames.length,
    missingEfficiencyCount: cars.filter(
      (car) => car.baselineEfficiency === null,
    ).length,
    testedCount: cars.filter((car) => car.testedEfficiency !== null).length,
    safetyFlagCount: cars.filter((car) => car.safetyVerified).length,
    availableImages,
  });
  if (hash === originalWorkbookHash) {
    const expected = [39, 16, 7, 16, 38, 5, 5, 5, 39];
    const actual = [
      metadata.count,
      ...fuels.map((fuel) => metadata.byFuel[fuel]),
      imageNames.length,
      metadata.missingEfficiencyCount,
      metadata.testedCount,
      metadata.safetyFlagCount,
      parity.matched,
    ];
    if (expected.some((count, index) => count !== actual[index]))
      throw new Error("Original workbook/HTML fixture mismatch");
  }
  if (
    contentHash !==
    "fadc1e0f2c5f41b0798e17a82aeb5aa4ed8a0b33168b9372c2b9c3a5078bb97a"
  ) {
    issues.push({
      code: "content-review",
      message:
        "Question, scoring, comparison or glossary text differs from the reviewed source. Review typed controls, formulas and editorial supplements.",
    });
  }
  const report = {
    status: "valid",
    source: { file: basename(input), sha256: hash, verifiedAt: null },
    prototype: {
      file: basename(prototype),
      sha256: sha(prototypeText),
      ...parity,
    },
    contentHash,
    metadata,
    settings: provenance,
    issueCount: issues.length,
    rejectedRows: [],
    limitations: [
      "All availability is unconfirmed. The source gives no exact catalog date or independent verification date.",
      "Volvo XC40 source prose quotes ₹43.20 lakh ex-showroom; the model derives about ₹43.16 lakh.",
      "Victoris comparison example quotes ₹16.43 lakh ex-showroom; the model derives about ₹16.58 lakh.",
      "Comparison, questionnaire and scoring prose is source content; the PDF supplements and typed rules are separately reviewed.",
    ],
    issues,
    rawAudit,
  };
  return {
    data: { cars, settings, comparison, glossary, metadata, contract },
    report,
  };
}

export async function importCatalog(
  input: string,
  output = defaultOutput,
  reportPath = defaultReport,
  expansion?: string,
  legacyReview?: string,
  additions?: string,
  revisions?: string,
) {
  const { data: original, report } = await parseWorkbook(input);
  const baseline = expansion
    ? await mergeReviewed(
        original.cars,
        original.settings,
        expansion,
        variantId,
      )
    : original.cars;
  const historical = legacyReview
    ? await applyLegacyReview(baseline, legacyReview)
    : baseline;
  const withAdditions = additions
    ? await mergeReviewed(historical, original.settings, additions, variantId)
    : historical;
  const { cars: live, audit } = await applyCatalogueRevisions(
    withAdditions,
    original.settings,
    revisions,
  );
  const gallery = await approvedGallery("public", live, {
    partial: !additions,
  });
  const data = {
    ...original,
    cars: live,
    gallery,
    metadata: metadataSchema.parse({
      ...original.metadata,
      count: live.length,
      byFuel: Object.fromEntries(
        fuels.map((fuel) => [
          fuel,
          live.filter((car) => car.fuel === fuel).length,
        ]),
      ),
      missingEfficiencyCount: live.filter(
        (car) => car.baselineEfficiency === null,
      ).length,
      testedCount: live.filter((car) => car.testedEfficiency !== null).length,
      safetyFlagCount: live.filter((car) => car.safetyVerified).length,
    }),
  };
  const active = live.filter((car) => car.availabilityStatus !== "unavailable");
  const covered = (car: Car) =>
    gallery.some((photo) => photoApplies(photo, car));
  const licensed = gallery.filter((photo) => photo.origin !== "user-supplied");
  const missingPhotos = (photos: typeof gallery) =>
    active
      .filter((car) => !photos.some((photo) => photoApplies(photo, car)))
      .map(({ id, model, variant }) => ({ id, model, variant }));
  const specificationApplicability = new Map<
    string,
    (typeof specificationGroups)[number]["applies"]
  >(
    specificationGroups.flatMap(({ applies, fields }) =>
      fields.map(([field]) => [field, applies] as const),
    ),
  );
  const missingSpecifications = Object.fromEntries(
    Object.keys(specificationsSchema.shape)
      .filter((field) => !["provenance", "features"].includes(field))
      .map((field) => {
        const fieldKey = field as keyof typeof specificationsSchema.shape;
        const scope = specificationApplicability.get(field);
        const applicable = active.filter((car) => {
          if (field === "testConditions") return car.testedEfficiency !== null;
          if (!scope) return true;
          return scope === "electric" ? car.fuel === "E" : car.fuel !== "E";
        });
        return [
          field,
          {
            applicable: applicable.length,
            missing: applicable.filter((car) =>
              field === "safety"
                ? !car.legacySafety && !car.specifications?.safety
                : car.specifications?.[fieldKey] == null,
            ).length,
          },
        ];
      }),
  );
  const expandedReport = {
    ...report,
    metadata: data.metadata,
    currentCatalogue: {
      workbook: original.cars.length,
      reviewed: live.length - original.cars.length,
      v3Additions: withAdditions.length - historical.length,
      revisionAudit: audit,
      activeMakes: [
        ...new Set(
          active.map((car) => manufacturer(car.model, car.specifications)),
        ),
      ].sort(),
      missingSpecifications,
      activePhotoCount: gallery.filter((photo) =>
        active.some((car) => photoApplies(photo, car)),
      ).length,
      additionsSha256: additions ? sha(await readFile(additions)) : null,
      revisionsSha256: revisions ? sha(await readFile(revisions)) : null,
      expansionSha256: expansion ? sha(await readFile(expansion)) : null,
      legacyReviewSha256: legacyReview
        ? sha(await readFile(legacyReview))
        : null,
      active: active.length,
      archived: live.length - active.length,
      manufacturerListings: active.filter(
        (car) => car.availabilityStatus === "listed",
      ).length,
      legacyAvailabilityUnverified: active.filter(
        (car) => car.availabilityStatus === "unverified",
      ).length,
      distinctActiveModels: new Set(active.map((car) => car.modelId)).size,
      activeByFuel: Object.fromEntries(
        fuels.map((fuel) => [
          fuel,
          active.filter((car) => car.fuel === fuel).length,
        ]),
      ),
      activeByOnRoadBand: Object.fromEntries(
        budgetBands.map((band) => [
          band.id,
          active.filter((car) => inBand(car.onRoadLakh, band)).length,
        ]),
      ),
      activeByBody: Object.fromEntries(
        [...bodyStyles, "Unknown"].map((style) => [
          style,
          active.filter(
            (car) => (car.specifications?.bodyStyle ?? "Unknown") === style,
          ).length,
        ]),
      ),
      sevenSeatCount: active.filter((car) => car.seats >= 7).length,
      activeBySeats: Object.fromEntries(
        [2, 4, 5, 6, 7, 8, 9].map((seats) => [
          seats,
          active.filter((car) => car.seats === seats).length,
        ]),
      ),
      officialEfficiencyMissing: active.filter(
        (car) => car.officialEfficiency === null,
      ).length,
      independentEfficiencyAvailable: active.filter(
        (car) => car.testedEfficiency !== null,
      ).length,
      activeMildHybrids: active.filter(
        (car) => car.powertrainSubtype === "mild hybrid",
      ).length,
      missingEvBatteryCapacity: active.filter(
        (car) => car.fuel === "E" && car.batteryKwh === null,
      ).length,
      missingEfficiencyActive: active.filter(
        (car) => car.baselineEfficiency === null,
      ).length,
      activeSafetyEvidence: active.filter(
        (car) => car.legacySafety || car.specifications?.safety,
      ).length,
      photoCount: gallery.length,
      suppliedPhotoCount: gallery.length - licensed.length,
      coveredVariants: live.filter(covered).length,
      activePhotoCoverage: active.filter(covered).length,
      missingPhotos: missingPhotos(gallery),
      missingApprovedPhotos: missingPhotos(licensed),
    },
  };
  const parent = dirname(output);
  await mkdir(parent, { recursive: true });
  await mkdir(dirname(reportPath), { recursive: true });
  const lock = `${output}.lock`;
  await mkdir(lock);
  const temporaryReport = `${reportPath}.${randomUUID()}.tmp`;
  let stage: string | undefined;
  let backup: string | undefined;
  let installed = false;
  try {
    stage = await mkdtemp(join(parent, ".car-catalog-"));
    for (const [name, value] of Object.entries(data))
      await writeFile(join(stage, `${name}.json`), json(value));
    await writeFile(temporaryReport, json(expandedReport));
    const previous = `${stage}-previous`;
    try {
      await rename(output, previous);
      backup = previous;
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code !== "ENOENT") throw cause;
    }
    await rename(stage, output);
    installed = true;
    await rename(temporaryReport, reportPath);
  } catch (cause) {
    if (installed) await rename(output, stage!);
    if (backup) await rename(backup, output);
    throw cause;
  } finally {
    if (stage) await rm(stage, { force: true, recursive: true });
    await rm(temporaryReport, { force: true });
    await rm(lock, { recursive: true });
  }
  if (backup) await rm(backup, { recursive: true });
  return expandedReport;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    const { values } = parseArgs({
      options: {
        input: { type: "string", default: defaultWorkbook },
        expansion: {
          type: "string",
          default: "sources/catalog-expansion.v2.json",
        },
      },
    });
    const result = await importCatalog(
      values.input,
      defaultOutput,
      defaultReport,
      values.expansion,
      "sources/catalog-legacy-review.v2.json",
      "sources/catalog-expansion.v3.json",
      "sources/catalog-corrections.v3.json",
    );
    const {
      count,
      byFuel,
      distinctImageCount,
      missingEfficiencyCount,
      testedCount,
      safetyFlagCount,
    } = result.metadata;
    console.log(
      `Imported ${count} variants (${byFuel.P} petrol, ${byFuel.H} strong hybrid, ${byFuel.E} EV). ${distinctImageCount} legacy photo names, ${missingEfficiencyCount} missing baseline efficiency, ${testedCount} independent efficiency records, ${safetyFlagCount} scoring safety flags.`,
    );
    console.log(
      `${result.prototype.matched}/${result.prototype.total} prototype tuples match. Review ${result.issueCount} notices in ${defaultReport}.`,
    );
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
