import { bodyStyles } from "./catalogue";
import { z } from "./validation";

const label = z.string().trim().min(1);
const positive = z.number().positive().finite();
export const httpsUrl = z.url({ protocol: /^https$/ }).refine((value) => {
  const url = new URL(value);
  return (
    value.startsWith("https://") &&
    !url.username &&
    !url.password &&
    !/\s/.test(value)
  );
});
export const evidenceSchema = z.object({
  url: httpsUrl,
  retrievedAt: z.iso.date(),
  type: z.enum([
    "manufacturer",
    "listing",
    "road-test",
    "crash-test",
    "estimate",
  ]),
  confidence: z.enum(["high", "medium"]),
  detail: label.optional(),
  organisation: label.optional(),
  publicationDate: z.iso.date().optional(),
  market: z.literal("India").optional(),
  applicability: label.optional(),
  originalValue: z.union([z.number().finite(), label]).optional(),
  originalUnit: label.optional(),
});

export const legacySafetySchema = z.object({
  url: httpsUrl,
  year: z.number().int().min(1990).max(2100),
  programme: label,
  testedTrim: label,
  scope: label,
  stars: z.number().int().min(0).max(5),
  adultStars: z.number().int().min(0).max(5).optional(),
  childStars: z.number().int().min(0).max(5).optional(),
});
export const archiveEvidenceSchema = z.object({
  url: httpsUrl,
  reason: label,
  hideBattery: z.boolean().optional(),
});

export const specificationsSchema = z.object({
  make: label,
  modelYear: z.number().int().min(1990).max(2100).nullable(),
  bodyStyle: z.enum(bodyStyles).nullable(),
  transmission: label.nullable(),
  exShowroomLakh: positive.nullable(),
  priceDate: z.iso.date().nullable(),
  onRoadBasis: z.enum([
    "Ahmedabad listing estimate",
    "modelled from ex-showroom",
    "workbook snapshot estimate",
  ]),
  engineCc: positive.nullable(),
  powerKw: positive.nullable(),
  torqueNm: positive.nullable(),
  bootLitres: positive.nullable(),
  charging: label.nullable(),
  testConditions: label.nullable(),
  warranty: label.nullable(),
  features: z.array(label),
  safety: z
    .object({
      programme: label,
      year: z.number().int().min(1990).max(2100),
      trim: label,
      stars: z.number().int().min(0).max(5),
    })
    .nullable(),
  generation: label.nullish(),
  doors: z.number().int().min(2).max(6).nullish(),
  cylinders: z.number().int().min(1).max(16).nullish(),
  gears: z.number().int().min(1).max(12).nullish(),
  drivetrain: label.nullish(),
  accelerationSeconds: positive.nullish(),
  topSpeedKph: positive.nullish(),
  fuelTankLitres: positive.nullish(),
  batteryTechnology: label.nullish(),
  electricMotor: label.nullish(),
  acChargingKw: positive.nullish(),
  dcChargingKw: positive.nullish(),
  connector: label.nullish(),
  homeChargeHours: positive.nullish(),
  fastChargeMinutes: positive.nullish(),
  batteryWarranty: label.nullish(),
  lengthMm: positive.nullish(),
  widthMm: positive.nullish(),
  heightMm: positive.nullish(),
  wheelbaseMm: positive.nullish(),
  groundClearanceMm: positive.nullish(),
  kerbKg: positive.nullish(),
  airbags: z.number().int().min(0).max(20).nullish(),
  abs: z.boolean().nullish(),
  stabilityControl: z.boolean().nullish(),
  adas: label.nullish(),
  infotainment: label.nullish(),
  appleCarPlay: z.boolean().nullish(),
  androidAuto: z.boolean().nullish(),
  digitalCluster: label.nullish(),
  climateControl: label.nullish(),
  sunroof: z.boolean().nullish(),
  ventilatedSeats: z.boolean().nullish(),
  parkingSensors: label.nullish(),
  parkingCamera: label.nullish(),
  cruiseControl: label.nullish(),
  provenance: z.record(z.string(), evidenceSchema),
});

export const photoPath = z
  .string()
  .regex(/^\/images\/[a-z\d]+(?:-[a-z\d]+)*\.(?:webp|avif|png|jpe?g)$/i);
const photoDetails = z.object({
  id: label.regex(/^[a-z\d-]+$/),
  path: photoPath,
  alt: label,
  angle: label,
  model: label,
  year: z.number().int().min(1990).max(2100).nullable(),
  variant: label.nullable(),
  variantIds: z
    .array(label.regex(/^[a-z\d-]+$/))
    .min(1)
    .optional(),
  historical: z.boolean().optional(),
  permission: label,
  attribution: label,
  date: z.iso.date(),
  illustrative: z.boolean(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  responsive: z
    .array(z.object({ path: photoPath, width: z.number().int().positive() }))
    .optional(),
});

export const photoSchema = z.union([
  photoDetails.extend({
    origin: z.literal("user-supplied"),
    sourceFilename: label.regex(
      /^[^/\\\u0000-\u001f]+\.(?:png|jpe?g|webp|avif)$/i,
    ),
    source: z.null(),
    licenseUrl: z.null(),
  }),
  photoDetails.extend({
    origin: z.undefined().optional(),
    source: httpsUrl,
    licenseUrl: httpsUrl,
  }),
]);

export type Photo = z.infer<typeof photoSchema>;

export type Specifications = z.infer<typeof specificationsSchema>;
