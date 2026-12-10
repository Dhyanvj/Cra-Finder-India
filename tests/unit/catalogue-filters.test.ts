import { describe, expect, it } from "vitest";
import {
  catalogueMatches,
  defaultFilters,
  initialCatalogueFilters,
  verifiedStars,
  vehiclePrice,
  type CatalogueFilters,
} from "@/domain/catalogue-filters";
import {
  budgetBands,
  inBand,
  manufacturer,
  photoApplies,
  transmissionMode,
} from "@/domain/catalogue";
import { getCatalog, interactiveCatalogue } from "@/lib/car-repository";
import { defaults } from "@/domain/config";
import { recommend } from "@/domain/recommend";

const { cars, settings, gallery } = getCatalog();
const active = interactiveCatalogue(cars);
const match = (values: Partial<CatalogueFilters>, saved: string[] = []) =>
  catalogueMatches(active, settings, { ...defaultFilters, ...values }, saved);

describe("catalogue filters use the shared typed fields", () => {
  it("searches by manufacturer, model and variant and groups matching variants", () => {
    const found = match({ query: "Maruti Swift" });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every(({ model }) => model.includes("Swift"))).toBe(true);
    const model = found[0].modelId!;
    expect(match({ model }).every((item) => item.modelId === model)).toBe(true);
    expect(
      match({ make: "Maruti Suzuki" }).every(
        (car) =>
          manufacturer(car.model, car.specifications) === "Maruti Suzuki",
      ),
    ).toBe(true);
  });
  it("applies fuel, body style and exact seating independently and together", () => {
    for (const fuel of ["P", "H", "E"]) {
      const result = match({ fuel });
      expect(result.length).toBeGreaterThan(0);
      expect(result.every((car) => car.fuel === fuel)).toBe(true);
    }
    const ev = match({ fuel: "E", seats: "7", body: "MPV" });
    expect(ev.length).toBeGreaterThan(0);
    expect(
      ev.every(
        (car) =>
          car.fuel === "E" &&
          car.seats === 7 &&
          car.specifications?.bodyStyle === "MPV",
      ),
    ).toBe(true);
    expect(match({ fuel: "H" }).some((car) => car.powertrainSubtype)).toBe(
      false,
    );
    expect(
      match({ fuel: "M" }).every(
        (car) => car.powertrainSubtype === "mild hybrid" && car.fuel === "P",
      ),
    ).toBe(true);
    expect(match({ seats: "6" }).some((car) => car.seats === 6)).toBe(true);
  });
  it("uses inclusive custom ranges and non-overlapping preset bands for both price bases", () => {
    for (const price of [0, 5, 10, 15, 20, 30, 50, 75, 100, 200, 1000])
      expect(budgetBands.filter((band) => inBand(price, band))).toHaveLength(1);
    for (const basis of ["on", "ex"]) {
      const matches = match({ basis, minimum: "10", maximum: "20" });
      expect(matches.length).toBeGreaterThan(0);
      expect(
        matches.every(
          (car) =>
            vehiclePrice(car, settings, basis) >= 10 &&
            vehiclePrice(car, settings, basis) <= 20,
        ),
      ).toBe(true);
      const car = matches[0],
        boundary = String(vehiclePrice(car, settings, basis));
      expect(
        match({ basis, minimum: boundary, maximum: boundary }).some(
          ({ id }) => id === car.id,
        ),
      ).toBe(true);
    }
    expect(match({ minimum: "20", maximum: "10" })).toEqual([]);
  });
  it("ignores missing values for requested specifications and uses normalized transmission", () => {
    expect(transmissionMode("6-speed DCT")).toBe("Automatic");
    expect(transmissionMode("5-speed MT")).toBe("Manual");
    const manuals = match({
      transmission: "Manual",
      engine: "1000",
      power: "60",
    });
    expect(manuals.length).toBeGreaterThan(0);
    expect(
      manuals.every(
        (car) =>
          car.transmissionMode === "Manual" &&
          car.specifications!.engineCc! >= 1000 &&
          car.specifications!.powerKw! >= 60,
      ),
    ).toBe(true);
    expect(
      match({ transmission: "Automatic" }).every(
        (car) => car.transmissionMode === "Automatic",
      ),
    ).toBe(true);
    const range = match({ range: "300", battery: "40" });
    expect(range.length).toBeGreaterThan(0);
    expect(
      range.every(
        (car) =>
          car.fuel === "E" &&
          car.officialEfficiency! >= 300 &&
          car.batteryKwh! >= 40,
      ),
    ).toBe(true);
    expect(
      match({ safety: "5" }).every((car) => verifiedStars(car) === 5),
    ).toBe(true);
  });
  it("sorts applicable metrics ahead of missing values and scopes the shortlist by ID", () => {
    const known = [
      match({ sort: "range" })[0],
      match({ sort: "mileage" })[0],
      match({ sort: "safety" })[0],
    ];
    expect(known[0].fuel).toBe("E");
    expect(known[1].fuel).not.toBe("E");
    expect(verifiedStars(known[2])).toBe(5);
    expect(match({ sort: "energy" })[0].baselineCostPerKm).not.toBeNull();
    for (const sort of ["name", "power", "high"]) {
      expect(match({ sort })).toHaveLength(active.length);
    }
    const descending = match({ sort: "high" });
    expect(
      descending.every(
        (car, index) =>
          index === 0 || descending[index - 1].onRoadLakh >= car.onRoadLakh,
      ),
    ).toBe(true);
    expect(
      match({ saved: true }, [known[0].id, "unknown"]).map(({ id }) => id),
    ).toEqual([known[0].id]);
    expect(
      initialCatalogueFilters("?fuel=H&band=100-200&saved=1"),
    ).toMatchObject({ fuel: "H", band: "100-200", saved: true });
  });
  it("does not force legacy winners on the new inventory and validates scoped photo and luxury eligibility", () => {
    const photo = gallery.find((img) => img.variantIds?.length)!;
    expect(
      photoApplies(
        photo,
        cars.find(({ id }) => id === photo.variantIds![0])!,
      ),
    ).toBe(true);
    expect(
      photoApplies(photo, {
        id: "different",
        model: photo.model,
        variant: photo.variant ?? "",
      }),
    ).toBe(false);
    const luxury = recommend(active, settings, {
      ...defaults,
      budget: 350,
      seats: 6,
    });
    expect(
      luxury.candidates.some(({ comparisonPrice }) => comparisonPrice > 100),
    ).toBe(true);
    expect(
      luxury.candidates.every(
        ({ car, comparisonPrice }) => car.seats >= 6 && comparisonPrice <= 350,
      ),
    ).toBe(true);
    expect(
      recommend(active, settings, defaults).candidates.every(
        ({ comparisonPrice }) => comparisonPrice <= defaults.budget,
      ),
    ).toBe(true);
  });
});
