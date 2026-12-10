import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { z } from "../src/domain/validation";
import { cataloguePriceLimit, fuels } from "../src/domain/config";
import {
  archiveEvidenceSchema,
  evidenceSchema,
  specificationsSchema,
  type Specifications,
} from "../src/domain/catalogue-schema";
import { manufacturer, transmissionMode } from "../src/domain/catalogue";
import {
  baselineEfficiency,
  energyRates,
  exShowroomPrice,
} from "../src/domain/metrics";
import { catalogSchema, type Car, type Settings } from "../src/domain/schemas";

const id = z.string().regex(/^[a-z\d-]+$/);
const positive = z.number().finite().positive();
const fields = z
  .object({
    model: z.string().trim().min(1),
    variant: z.string().trim().min(1),
    fuel: z.enum(fuels),
    powertrainSubtype: z.literal("mild hybrid").nullable(),
    onRoadLakh: positive.max(cataloguePriceLimit),
    seats: z.number().int().min(2).max(9),
    officialEfficiency: positive.nullable(),
    testedEfficiency: positive.nullable(),
    batteryKwh: positive.nullable(),
  })
  .partial()
  .strict();
const spec = specificationsSchema.omit({ provenance: true }).partial().strict();
const revisionsSchema = z
  .object({
    version: z.literal(1),
    records: z.array(
      z
        .object({
          id,
          fields,
          specifications: spec,
          provenance: z.record(z.string(), evidenceSchema),
        })
        .strict(),
    ),
    archive: z.array(archiveEvidenceSchema.extend({ id })),
  })
  .strict();

const emptySpecs = (car: Car): Specifications => ({
  make: manufacturer(car.model),
  modelYear: null,
  bodyStyle: null,
  transmission: null,
  exShowroomLakh: null,
  priceDate: null,
  onRoadBasis: "workbook snapshot estimate",
  engineCc: null,
  powerKw: null,
  torqueNm: null,
  bootLitres: null,
  charging: null,
  testConditions: null,
  warranty: null,
  features: [],
  safety: null,
  provenance: {},
});

function keyed<T extends { id: string }>(list: T[], cars: Map<string, Car>) {
  const result = new Map<string, T>();
  for (const entry of list) {
    if (!cars.has(entry.id))
      throw new Error(`Unknown catalogue revision ${entry.id}`);
    if (result.has(entry.id))
      throw new Error(`Duplicate catalogue revision ${entry.id}`);
    result.set(entry.id, entry);
  }
  return result;
}
function modelId(model: string) {
  const key = model
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${key || "vehicle"}-${createHash("sha256").update(model.normalize("NFKC").toLowerCase()).digest("hex").slice(0, 8)}`;
}

export async function applyCatalogueRevisions(
  base: Car[],
  settings: Settings,
  file?: string,
) {
  const revision = file
    ? revisionsSchema.parse(JSON.parse(await readFile(file, "utf8")))
    : { records: [], archive: [] };
  const original = new Map(base.map((car) => [car.id, car]));
  const patches = keyed(revision.records, original);
  const archives = keyed(revision.archive, original);
  let completedFields = 0;
  let correctedFields = 0;
  const changed = new Set<string>();

  const cars = base.map((car): Car => {
    const patch = patches.get(car.id);
    const archive = archives.get(car.id);
    const normalized = {
      ...car,
      modelId: modelId(car.model),
      transmissionMode: transmissionMode(car.specifications?.transmission),
    };
    if (!patch && !archive) return normalized;
    if (archive) changed.add(car.id);
    if (!patch)
      return {
        ...normalized,
        availabilityStatus: "unavailable",
        archiveEvidence: archive,
      };
    if (
      patch.specifications.safety &&
      patch.provenance.safety?.type !== "crash-test"
    )
      throw new Error(
        `${car.id} safety stars need attributable crash-test evidence`,
      );

    const numericChanges = { ...patch.fields, ...patch.specifications };
    for (const [key, value] of Object.entries(numericChanges)) {
      const evidenceKey =
        key === "priceDate"
          ? "exShowroomLakh"
          : key === "onRoadBasis"
            ? "onRoadLakh"
            : key;
      if (!patch.provenance[evidenceKey])
        throw new Error(
          `${car.id} revision ${key} needs attributable evidence`,
        );
      const before = Object.hasOwn(patch.fields, key)
        ? car[key as keyof Car]
        : car.specifications?.[key as keyof Specifications];
      if (
        JSON.stringify(before) === JSON.stringify(value) ||
        (before == null && value == null)
      )
        continue;
      if (before == null || (Array.isArray(before) && before.length === 0))
        completedFields++;
      else correctedFields++;
      changed.add(car.id);
    }

    const specifications = specificationsSchema.parse({
      ...(car.specifications ?? emptySpecs(car)),
      ...patch.specifications,
      provenance: { ...car.specifications?.provenance, ...patch.provenance },
    });
    const fuel = patch.fields.fuel ?? car.fuel;
    const newCar: Car = {
      ...normalized,
      ...patch.fields,
      specifications,
      modelId: modelId(patch.fields.model ?? car.model),
      transmissionMode: transmissionMode(specifications.transmission),
      efficiencyUnit: fuel === "E" ? "km" : "km/l",
      priceSource: patch.provenance.onRoadLakh?.url ?? car.priceSource,
      efficiencySource:
        patch.provenance.officialEfficiency?.url ?? car.efficiencySource,
      safetyVerified:
        patch.specifications.safety === undefined
          ? car.safetyVerified
          : patch.specifications.safety?.stars === 5,
      safetyScore:
        patch.specifications.safety === undefined
          ? car.safetyScore
          : patch.specifications.safety?.stars === 5
            ? 9
            : 7,
      archiveEvidence: archive ?? car.archiveEvidence,
      availabilityStatus:
        archive || car.availabilityStatus === "unavailable"
          ? "unavailable"
          : patch.provenance.marketStatus?.type === "manufacturer"
            ? "listed"
            : car.availabilityStatus,
      verifiedAt: patch.provenance.marketStatus?.retrievedAt ?? car.verifiedAt,
    };
    const baseline = baselineEfficiency(newCar, settings).value;
    const rates = energyRates(newCar, settings, baseline, settings.homeTariff);
    return {
      ...newCar,
      baselineExShowroomLakh: exShowroomPrice(newCar, settings),
      baselineEfficiency: baseline,
      baselineCostPerKm: rates.costPerKm,
      baselineCo2GPerKm: rates.co2GPerKm,
    };
  });
  return {
    cars: catalogSchema.parse(cars),
    audit: {
      modifiedRecords: changed.size,
      completedFields,
      correctedFields,
      archiveDecisions: revision.archive.length,
    },
  };
}
