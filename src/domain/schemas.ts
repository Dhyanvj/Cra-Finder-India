import {
  specificationsSchema,
  photoSchema,
  legacySafetySchema,
  archiveEvidenceSchema,
} from "./catalogue-schema";
import { z } from "./validation";
import {
  cataloguePriceLimit,
  choices,
  fuels,
  rangeFields,
  type Answers,
} from "./config";

const positive = z.number().finite().positive();
const score = z.number().min(1).max(10);
const line = z.string().trim().min(1);
const nullablePositive = positive.nullable();

export function safeSource(value: string) {
  try {
    const url = new URL(value);
    return (
      /^https:\/\//i.test(value) &&
      /^https:$/.test(url.protocol) &&
      !url.username &&
      !url.password &&
      !/\s|[\u0000-\u001f\u007f]/.test(value)
    );
  } catch {
    return false;
  }
}

export const filenameSchema = line.regex(
  /^[a-z\d]+(?:-[a-z\d]+)*\.(?:jpe?g|webp|avif|png)$/i,
);
const source = z.string().refine(safeSource).nullable();

export const carSchema = z
  .object({
    id: line.regex(/^[a-z\d-]+$/),
    sourceRow: z.number().int().min(2),
    modelId: line.regex(/^[a-z\d-]+$/).optional(),
    transmissionMode: z.enum(["Manual", "Automatic"]).nullable().optional(),
    model: line,
    variant: line,
    fuel: z.enum(fuels),
    powertrainSubtype: z.literal("mild hybrid").nullable(),
    onRoadLakh: positive,
    officialEfficiency: nullablePositive,
    testedEfficiency: nullablePositive,
    efficiencyUnit: z.enum(["km", "km/l"]),
    batteryKwh: nullablePositive,
    seats: z.number().int().positive(),
    performanceScore: score,
    comfortScore: score,
    safetyScore: score,
    safetyVerified: z.boolean(),
    baselineExShowroomLakh: positive,
    baselineEfficiency: nullablePositive,
    baselineCostPerKm: nullablePositive,
    baselineCo2GPerKm: nullablePositive,
    imageFilename: filenameSchema.nullable(),
    priceSource: source,
    efficiencySource: source,
    notes: line.nullable(),
    dataStatus: z.enum(["workbook snapshot", "reviewed expansion"]),
    specifications: specificationsSchema.optional(),
    legacySafety: legacySafetySchema.optional(),
    archiveEvidence: archiveEvidenceSchema.optional(),
    verifiedAt: z.iso.date().nullable(),
    availabilityStatus: z.enum(["unverified", "unavailable", "listed"]),
  })
  .superRefine((car, context) => {
    const ev = car.fuel === "E";
    if (
      (!ev && car.batteryKwh !== null) ||
      (ev &&
        car.batteryKwh === null &&
        car.dataStatus === "workbook snapshot" &&
        !car.specifications?.provenance.batteryKwh)
    ) {
      context.addIssue({
        code: "custom",
        path: ["batteryKwh"],
        message:
          "Battery capacity must be positive when known. The legacy workbook requires a value for EVs.",
      });
    }
    if (car.powertrainSubtype && car.fuel !== "P") {
      context.addIssue({
        code: "custom",
        path: ["powertrainSubtype"],
        message: "Mild hybrids belong to petrol",
      });
    }
    if (car.efficiencyUnit !== (ev ? "km" : "km/l")) {
      context.addIssue({
        code: "custom",
        path: ["efficiencyUnit"],
        message: "Unit must match fuel",
      });
    }
  });

export const catalogSchema = z
  .array(carSchema)
  .min(1)
  .superRefine((cars, context) => {
    const ids = new Set<string>();
    const rows = new Set<number>();
    const variantKeys = new Set<string>();
    for (const [index, car] of cars.entries()) {
      if (ids.has(car.id))
        context.addIssue({
          code: "custom",
          path: [index, "id"],
          message: `Duplicate variant ${car.id} on row ${car.sourceRow}`,
        });
      if (rows.has(car.sourceRow))
        context.addIssue({
          code: "custom",
          path: [index, "sourceRow"],
          message: "Duplicate source row",
        });
      ids.add(car.id);
      rows.add(car.sourceRow);
      const key = [car.model, car.variant, car.fuel]
        .map((value) =>
          value
            .normalize("NFKC")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ""),
        )
        .join("|");
      if (variantKeys.has(key))
        context.addIssue({
          code: "custom",
          path: [index, "variant"],
          message: "Duplicate normalized model and trim",
        });
      variantKeys.add(key);
    }
  });

export const settingsSchema = z.object({
  version: line,
  petrolPrice: positive,
  homeTariff: positive,
  petrolCo2KgPerL: positive,
  gridCo2KgPerKwh: positive,
  onRoadFactorPH: z.number().finite().min(1),
  onRoadFactorEV: z.number().finite().min(1),
  realSharePH: positive.max(1),
  realShareEV: positive.max(1),
  publicTariff: positive,
});

export const comparisonSchema = z
  .array(z.object({ factor: line, P: line, H: line, E: line }))
  .min(1);
export const glossarySchema = z
  .array(z.object({ term: line, meaning: line }))
  .min(1);
export const workbookRowsSchema = z.object({
  questions: z
    .array(
      z.object({
        number: z.number().int().positive(),
        question: line,
        options: line,
        purpose: line,
      }),
    )
    .length(11),
  scoring: z.array(z.object({ step: line, rule: line })).length(15),
});
const counts = z.object({
  P: z.number().int().nonnegative(),
  H: z.number().int().nonnegative(),
  E: z.number().int().nonnegative(),
});
export const metadataSchema = z.object({
  datasetAsOf: line,
  exactDate: z.iso.date().nullable(),
  sha256: line.regex(/^[a-f0-9]{64}$/),
  count: z.number().int().positive(),
  byFuel: counts,
  distinctImageCount: z.number().int().nonnegative(),
  missingEfficiencyCount: z.number().int().nonnegative(),
  testedCount: z.number().int().nonnegative(),
  safetyFlagCount: z.number().int().nonnegative(),
  availableImages: z.array(filenameSchema),
});

export const legacyImageSchema = z.object({
  filename: filenameSchema,
  vehicle: line,
  source: line,
  permission: line,
  attribution: line,
  date: z.iso.date(),
  illustrative: z.boolean(),
});
export const manifestSchema = z.array(
  z.union([photoSchema, legacyImageSchema]),
);

function slider(key: keyof typeof rangeFields, unit: string, upper?: number) {
  const { min, max: originalMax, step } = rangeFields[key];
  const max = upper ?? originalMax;
  const message = `Choose ${min}–${max}${unit} in steps of ${step}.`;
  return z
    .number({ error: message })
    .min(min, message)
    .max(max, message)
    .multipleOf(step, message);
}

export const answersSchema: z.ZodType<Answers> = z.object({
  budget: slider("budget", " lakh", cataloguePriceLimit),
  btype: z.enum(choices.btype),
  seats: z.literal(choices.seats),
  km: slider("km", " km"),
  city: slider("city", "%"),
  traffic: z.literal(choices.traffic),
  trips: z.literal(choices.trips),
  years: z.literal(choices.years),
  home: z.literal(choices.home),
  pub: z.literal(choices.pub),
  prio: z.enum(choices.prio),
});

export function validateAnswers(input: unknown) {
  return answersSchema.safeParse(input);
}

export type Car = z.infer<typeof carSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type ComparisonRow = z.infer<typeof comparisonSchema>[number];
export type GlossaryEntry = z.infer<typeof glossarySchema>[number];
export type CatalogMetadata = z.infer<typeof metadataSchema>;
export type ImageAsset = z.infer<typeof legacyImageSchema>;
