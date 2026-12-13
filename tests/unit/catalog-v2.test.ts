import { describe, expect, it } from "vitest";
import { defaults, fuels } from "@/domain/config";
import { budgetBands, inBand } from "@/domain/catalogue";
import { photoSchema } from "@/domain/catalogue-schema";
import {
  getCatalog,
  interactiveCatalogue,
  photosFor,
} from "@/lib/car-repository";
import { recommend } from "@/domain/recommend";
import { exShowroomPrice } from "@/domain/metrics";

describe("version 2 catalogue contract", () => {
  const { cars, settings, gallery } = getCatalog();
  it("has one non-overlapping band for every supported price boundary", () => {
    for (const price of [0, 3.9, 4.999, 5, 10, 15, 20, 30, 50, 75, 100]) {
      expect(budgetBands.filter((band) => inBand(price, band))).toHaveLength(1);
    }
    expect(budgetBands.filter((band) => inBand(1000.001, band))).toHaveLength(
      0,
    );
  });

  it("calculates the expanded results from the live pools and excludes archived trims", () => {
    const full = recommend(cars, settings, defaults);
    expect(full.count).toBeGreaterThan(5);
    expect(full.overall?.score).toBe(
      Math.max(...full.candidates.map(({ score }) => score)),
    );
    const larger = recommend(cars, settings, {
      ...defaults,
      budget: 100,
      seats: 7,
    });
    expect(
      larger.candidates.some(
        ({ car }) => car.availabilityStatus === "unavailable" || car.seats < 7,
      ),
    ).toBe(false);
    const cheap = recommend(cars, settings, { ...defaults, budget: 5 });
    expect(cheap.winners.P?.car.dataStatus).toBe("reviewed expansion");
    expect(cheap.winners.H).toBeNull();
    expect(cheap.winners.E).toBeNull();
    for (const fuel of fuels)
      if (full.winners[fuel]) {
        expect(
          full.pools[fuel].entries.some(
            ({ car }) => car.id === full.winners[fuel]?.car.id,
          ),
        ).toBe(true);
      }
  });

  it("keeps matching and displayed sources intact in the smaller interactive payload", () => {
    const compact = interactiveCatalogue(cars);
    const full = recommend(cars, settings, defaults);
    const same = recommend(compact, settings, defaults);
    expect(same.overall?.car.id).toBe(full.overall?.car.id);
    expect(same.overall?.score).toBe(full.overall?.score);
    expect(same.overall?.car.priceSource).toBe(full.overall?.car.priceSource);
    expect(same.breakEven).toEqual(full.breakEven);
    expect(JSON.stringify(compact).length).toBeLessThan(
      JSON.stringify(cars).length / 2,
    );
  });

  it("uses sourced ex-showroom prices for reviewed variants and preserves estimated prices for legacy", () => {
    const reviewed = cars.find((car) => car.specifications?.exShowroomLakh)!;
    expect(exShowroomPrice(reviewed, settings)).toBe(
      reviewed.specifications!.exShowroomLakh,
    );
    const original = cars.find(
      (car) =>
        car.dataStatus === "workbook snapshot" &&
        car.fuel === "P" &&
        car.specifications?.exShowroomLakh == null,
    )!;
    expect(exShowroomPrice(original, settings)).toBe(
      original.onRoadLakh / settings.onRoadFactorPH,
    );
    expect(original.specifications?.exShowroomLakh ?? null).toBeNull();
  });

  it("keeps original archived safety evidence within its declared applicability", () => {
    const xev = cars.filter((car) => car.model === "Mahindra XEV 9e");
    expect(xev).toHaveLength(2);
    expect(xev.every((car) => car.availabilityStatus === "unavailable")).toBe(
      true,
    );
    expect(
      xev.find((car) => car.variant === "79 kWh")?.legacySafety,
    ).toBeUndefined();
    expect(
      xev.find((car) => car.variant === "Pack One 59 kWh")?.legacySafety?.url,
    ).toMatch(/^https:\/\//);
  });

  it("matches illustrative photos by model and refuses unsafe assets", () => {
    const ev = cars.find((car) => car.model === "Tata Punch EV")!;
    expect(
      photosFor(ev, gallery).some((photo) => photo.id.startsWith("punch-ev-")),
    ).toBe(false);
    const camry = cars.find((car) => car.model === "Toyota Camry")!;
    const photos = photosFor(camry, gallery);
    expect(photos.length).toBeGreaterThanOrEqual(2);
    expect(
      photos.every(
        (photo) => photo.model === camry.model && photo.illustrative,
      ),
    ).toBe(true);
    for (const path of [
      "/images/../file.webp",
      "https://example.com/photo.webp",
      "/images/car.svg",
    ]) {
      expect(photoSchema.safeParse({ ...photos[0], path }).success).toBe(false);
    }
  });

  it("scopes supplied photos to reviewed model and powertrain IDs", () => {
    const supplied = gallery.filter(
      (photo) => photo.origin === "user-supplied",
    );
    const byModel = (model: string) =>
      cars.filter((car) => car.model === model);
    expect(supplied.length).toBeGreaterThan(0);
    for (const photo of supplied) {
      expect(photo.source).toBeNull();
      expect(photo.licenseUrl).toBeNull();
      expect(photo.illustrative).toBe(true);
      expect(photo.variantIds?.length).toBeGreaterThan(0);
      const assigned = cars.filter((car) => photo.variantIds?.includes(car.id));
      expect(assigned.every((car) => car.model === photo.model)).toBe(true);
    }
    for (const car of byModel("Tata Punch EV")) {
      expect(photosFor(car, supplied).map((photo) => photo.id)).toContain(
        "supplied-tata-punch-ev",
      );
    }
    expect(photosFor(byModel("Honda City")[0], supplied)).toEqual([]);
    expect(photosFor(byModel("Honda City e:HEV")[0], supplied)[0]?.id).toBe(
      "supplied-honda-city-e-hev",
    );
    expect(photosFor(byModel("Aston Martin Vantage")[0], gallery)).toEqual([]);
  });
});
