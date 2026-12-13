import { readFile, lstat } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { cataloguePriceLimit, fuels } from "../src/domain/config";
import {
  photoSchema,
  httpsUrl,
  specificationsSchema,
  legacySafetySchema,
  archiveEvidenceSchema,
} from "../src/domain/catalogue-schema";
import { photoApplies, transmissionMode } from "../src/domain/catalogue";
import { baselineEfficiency, energyRates } from "../src/domain/metrics";
import {
  catalogSchema,
  type Car,
  type Settings,
  manifestSchema,
} from "../src/domain/schemas";

export const reviewedRecordSchema = z
  .object({
    model: z.string().trim().min(1),
    variant: z.string().trim().min(1),
    fuel: z.enum(fuels),
    powertrainSubtype: z.literal("mild hybrid").nullable().optional(),
    onRoadLakh: z.number().positive().max(cataloguePriceLimit),
    seats: z.number().int().min(2).max(9),
    officialEfficiency: z.number().positive().nullable(),
    testedEfficiency: z.number().positive().nullable(),
    batteryKwh: z.number().positive().nullable(),
    performanceScore: z.number().min(1).max(10),
    comfortScore: z.number().min(1).max(10),
    scoreNotes: z.string().trim().min(10),
    specifications: specificationsSchema,
  })
  .strict()
  .superRefine((record, ctx) => {
    const { provenance } = record.specifications;
    const required = [
      "marketStatus",
      "exShowroomLakh",
      "onRoadLakh",
      "seats",
      "fuel",
      "bodyStyle",
    ];
    if (record.officialEfficiency !== null) required.push("officialEfficiency");
    if (record.testedEfficiency !== null) required.push("testedEfficiency");
    for (const field of [
      "transmission",
      "engineCc",
      "powerKw",
      "torqueNm",
      "bootLitres",
      "charging",
      "warranty",
      "safety",
      "modelYear",
    ] as const) {
      if (record.specifications[field] !== null) required.push(field);
    }
    const already = new Set([
      ...required,
      "provenance",
      "features",
      "priceDate",
      "onRoadBasis",
    ]);
    for (const [key, value] of Object.entries(record.specifications)) {
      if (!already.has(key) && value != null) required.push(key);
    }
    if (record.powertrainSubtype) required.push("powertrainSubtype");
    if (record.batteryKwh !== null) required.push("batteryKwh");
    if (record.specifications.features.length) required.push("features");
    for (const field of required)
      if (!provenance[field])
        ctx.addIssue({
          code: "custom",
          path: ["specifications", "provenance", field],
          message: "Field needs attributable evidence",
        });
    if (provenance.marketStatus?.type !== "manufacturer")
      ctx.addIssue({
        code: "custom",
        path: ["specifications", "provenance", "marketStatus"],
        message: "Active market status needs an India manufacturer source",
      });
    if (
      record.specifications.safety &&
      provenance.safety?.type !== "crash-test"
    )
      ctx.addIssue({
        code: "custom",
        path: ["specifications", "provenance", "safety"],
        message: "Safety stars need attributable crash-test evidence",
      });
    if (
      record.specifications.exShowroomLakh === null ||
      record.specifications.priceDate === null
    )
      ctx.addIssue({
        code: "custom",
        path: ["specifications"],
        message: "Reviewed price and evidence date required",
      });
  });

const expansionSchema = z
  .object({ version: z.literal(1), records: z.array(reviewedRecordSchema) })
  .strict();

export async function mergeReviewed(
  base: Car[],
  settings: Settings,
  file: string,
  identity: (model: string, variant: string, fuel: string) => string,
) {
  const { records } = expansionSchema.parse(
    JSON.parse(await readFile(file, "utf8")),
  );
  const appended = records.map((record, index): Car => {
    const { specifications, scoreNotes, ...values } = record;
    const evidence = specifications.provenance;
    const efficiency = baselineEfficiency(record, settings).value;
    const rates = energyRates(
      record,
      settings,
      efficiency,
      settings.homeTariff,
    );
    return {
      ...values,
      specifications,
      id: identity(record.model, record.variant, record.fuel),
      sourceRow:
        Math.max(...base.map(({ sourceRow }) => sourceRow)) + 1 + index,
      powertrainSubtype: record.powertrainSubtype ?? null,
      transmissionMode: transmissionMode(specifications.transmission),
      efficiencyUnit: record.fuel === "E" ? "km" : "km/l",
      baselineExShowroomLakh: specifications.exShowroomLakh!,
      baselineEfficiency: efficiency,
      baselineCostPerKm: rates.costPerKm,
      baselineCo2GPerKm: rates.co2GPerKm,
      safetyScore: specifications.safety?.stars === 5 ? 9 : 7,
      safetyVerified: specifications.safety?.stars === 5,
      imageFilename: null,
      priceSource: evidence.onRoadLakh.url,
      efficiencySource:
        evidence.officialEfficiency?.url ??
        evidence.testedEfficiency?.url ??
        null,
      notes: scoreNotes,
      dataStatus: "reviewed expansion",
      verifiedAt: evidence.marketStatus.retrievedAt,
      availabilityStatus: "listed",
    };
  });
  return catalogSchema.parse([...base, ...appended]);
}

const lookup = { model: z.string().min(1), variant: z.string().min(1) };
const legacyReviewSchema = z
  .object({
    version: z.literal(1),
    archive: z.array(archiveEvidenceSchema.extend(lookup)),
    safety: z.array(legacySafetySchema.extend(lookup)),
  })
  .strict();

export async function applyLegacyReview(base: Car[], file: string) {
  const { archive, safety } = legacyReviewSchema.parse(
    JSON.parse(await readFile(file, "utf8")),
  );
  for (const group of [archive, safety]) {
    const keys = new Set<string>();
    for (const { model, variant } of group) {
      const key = JSON.stringify([model, variant]);
      if (keys.has(key))
        throw new Error(`Duplicate legacy review for ${model} ${variant}`);
      keys.add(key);
      if (
        !base.some(
          (car) =>
            car.model === model &&
            car.variant === variant &&
            car.dataStatus === "workbook snapshot",
        )
      )
        throw new Error(`Unknown legacy record ${model} ${variant}`);
    }
  }
  return catalogSchema.parse(
    base.map((car) => {
      const archiveEvidence = archive.find(
        (record) =>
          record.model === car.model && record.variant === car.variant,
      );
      const legacySafety = safety.find(
        (record) =>
          record.model === car.model && record.variant === car.variant,
      );
      return {
        ...car,
        legacySafety,
        archiveEvidence,
        availabilityStatus: archiveEvidence
          ? "unavailable"
          : car.availabilityStatus,
      };
    }),
  );
}

export async function approvedGallery(
  directory: string,
  cars: Car[],
  { partial = false } = {},
) {
  const manifest = manifestSchema.parse(
    JSON.parse(await readFile(join(directory, "assets-manifest.json"), "utf8")),
  );
  const gallery = [];
  const ids = new Set<string>();
  const paths = new Set<string>();
  const hashes = new Set<string>();
  async function inspect(path: string) {
    const file = join(directory, path.slice(1));
    if (!(await lstat(file)).isFile())
      throw new Error(`Missing photo file ${path}`);
    const bytes = await readFile(file);
    const metadata = await sharp(bytes).metadata();
    if (!["jpeg", "png", "webp", "heif"].includes(metadata.format))
      throw new Error(`Unsupported photo format ${path}`);
    return {
      width: metadata.width,
      height: metadata.height,
      hash: createHash("sha256").update(bytes).digest("hex"),
    };
  }
  for (const asset of manifest) {
    const legacy = "filename" in asset;
    let photo;
    if (legacy) {
      const car = cars.find(
        ({ imageFilename }) => imageFilename === asset.filename,
      );
      if (!car || !httpsUrl.safeParse(asset.source).success) continue;
      const path = `/images/${asset.filename}`;
      const size = await inspect(path);
      photo = photoSchema.parse({
        id: `legacy-${asset.filename.split(".")[0]}`,
        path,
        alt: asset.vehicle,
        angle: "Model view",
        model: car.model,
        year: null,
        variant: null,
        source: asset.source,
        licenseUrl: asset.source,
        permission: asset.permission,
        attribution: asset.attribution,
        date: asset.date,
        illustrative: true,
        width: size.width,
        height: size.height,
      });
    } else photo = photoSchema.parse(asset);

    if (
      partial &&
      !cars.some((car) =>
        photo.variantIds
          ? photo.variantIds.includes(car.id)
          : car.model === photo.model,
      )
    )
      continue;
    if (ids.has(photo.id)) throw new Error(`Duplicate photo ID ${photo.id}`);
    ids.add(photo.id);
    if (
      !partial &&
      photo.variantIds?.some((id) => !cars.some((car) => car.id === id))
    )
      throw new Error(`Unknown variant ID for ${photo.id}`);
    if (
      photo.historical
        ? !cars.some((car) => car.model === photo.model)
        : !cars.some((car) => photoApplies(photo, car))
    ) {
      throw new Error(`No applicable variant for ${photo.id}`);
    }
    if (photo.variant === null && !photo.illustrative)
      throw new Error(
        `Model-level photo ${photo.id} must be labelled illustrative`,
      );
    const variantIds = photo.variantIds;
    if (
      photo.origin === "user-supplied" &&
      (!variantIds ||
        new Set(variantIds).size !== variantIds.length ||
        cars.some(
          (car) => variantIds.includes(car.id) && car.model !== photo.model,
        ))
    ) {
      throw new Error(`Invalid model or variant scope for ${photo.id}`);
    }

    const actual = await inspect(photo.path);
    if (actual.width !== photo.width || actual.height !== photo.height)
      throw new Error(`Manifest dimensions do not match photo ${photo.id}`);
    if (hashes.has(actual.hash))
      throw new Error(`Duplicate image content ${photo.id}`);
    hashes.add(actual.hash);
    const renditions = [photo, ...(photo.responsive ?? [])];
    for (const rendition of renditions) {
      if (paths.has(rendition.path))
        throw new Error(`Duplicate photo path ${rendition.path}`);
      paths.add(rendition.path);
      if (rendition.path === photo.path) continue;
      const size = await inspect(rendition.path);
      if (
        size.width !== rendition.width ||
        size.width >= photo.width ||
        Math.abs(size.width / size.height - photo.width / photo.height) > 0.02
      )
        throw new Error(`Invalid responsive dimensions for ${rendition.path}`);
    }
    gallery.push(photo);
  }
  return gallery;
}
