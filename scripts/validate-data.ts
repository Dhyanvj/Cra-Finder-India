import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { getCatalog } from "../src/lib/car-repository";
import {
  baselineEfficiency,
  energyRates,
  exShowroomPrice,
} from "../src/domain/metrics";
import { workbookRowsSchema } from "../src/domain/schemas";
import { fuels } from "../src/domain/config";
import contract from "../src/data/generated/contract.json";
import { approvedGallery } from "./catalog-v2";
import { budgetBands, inBand, photoApplies } from "../src/domain/catalogue";

const { cars, settings, metadata, photos, gallery } = getCatalog();
const check = (valid: boolean, message: string) => {
  if (!valid) throw new Error(message);
};
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
workbookRowsSchema.parse(contract);
check(cars.length === metadata.count, "Catalog count mismatch");
for (const fuel of fuels)
  check(
    cars.filter((car) => car.fuel === fuel).length === metadata.byFuel[fuel],
    `Wrong ${fuel} count`,
  );
check(
  new Set(cars.flatMap((car) => car.imageFilename ?? [])).size ===
    metadata.distinctImageCount,
  "Image name count mismatch",
);
check(
  cars.filter((car) => car.baselineEfficiency === null).length ===
    metadata.missingEfficiencyCount,
  "Missing efficiency count mismatch",
);
check(
  cars.filter((car) => car.testedEfficiency !== null).length ===
    metadata.testedCount,
  "Tested count mismatch",
);
check(
  cars.filter((car) => car.safetyVerified).length === metadata.safetyFlagCount,
  "Safety flag count mismatch",
);
check(
  new Set(photos.map((photo) => photo.filename)).size === photos.length &&
    photos.length === metadata.availableImages.length,
  "Image manifest mismatch",
);
for (const car of cars) {
  const efficiency = baselineEfficiency(car, settings).value;
  const rates = energyRates(car, settings, efficiency, settings.homeTariff);
  check(
    car.baselineExShowroomLakh === exShowroomPrice(car, settings) &&
      car.baselineEfficiency === efficiency &&
      car.baselineCostPerKm === rates.costPerKm &&
      car.baselineCo2GPerKm === rates.co2GPerKm,
    `Baseline mismatch for ${car.id}`,
  );
}
const report = JSON.parse(await readFile("reports/data-quality.json", "utf8"));
const validatedGallery = await approvedGallery("public", cars);
check(
  JSON.stringify(validatedGallery) === JSON.stringify(gallery),
  "Generated gallery differs from the manifest and local files",
);
const active = cars.filter((car) => car.availabilityStatus !== "unavailable");
check(
  report.currentCatalogue.active === active.length,
  "Active count mismatch",
);
for (const car of active) {
  check(
    budgetBands.filter((band) => inBand(car.onRoadLakh, band)).length === 1,
    `On-road price must fit one budget band for ${car.id}`,
  );
}
check(
  active.filter((car) => gallery.some((photo) => photoApplies(photo, car)))
    .length === report.currentCatalogue.activePhotoCoverage,
  "Active gallery coverage mismatch",
);
check(
  active.length - report.currentCatalogue.activePhotoCoverage ===
    report.currentCatalogue.missingPhotos.length &&
    gallery.filter((photo) => photo.origin === "user-supplied").length ===
      report.currentCatalogue.suppliedPhotoCount,
  "Supplied photo report mismatch",
);
check(
  report.source.sha256 === metadata.sha256,
  "Data report belongs to a different import",
);
const { comparison, glossary } = getCatalog();
check(
  report.contentHash ===
    digest(JSON.stringify({ contract, comparison, glossary }, null, 2) + "\n"),
  "Source content digest mismatch",
);
console.log(
  `Validated ${cars.length} vehicles, ${metadata.distinctImageCount} image names, workbook settings and source content.`,
);
