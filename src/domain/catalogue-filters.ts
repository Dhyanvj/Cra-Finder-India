import {
  bodyStyles,
  budgetBands,
  inBand,
  manufacturer,
  transmissionMode,
} from "./catalogue";
import { fuels } from "./config";
import { exShowroomPrice } from "./metrics";
import type { Car, Settings } from "./schemas";

export const cataloguePageSize = 12;

export const sorts = {
  price: "Price, low to high",
  high: "Price, high to low",
  name: "Make and model",
  energy: "Modelled energy cost",
  mileage: "Official petrol / hybrid mileage",
  range: "Official EV range",
  safety: "Verified safety stars",
  power: "Published power",
} as const;

export const defaultFilters = {
  query: "",
  make: "",
  model: "",
  fuel: "",
  basis: "on",
  band: "",
  minimum: "",
  maximum: "",
  body: "",
  seats: "",
  transmission: "",
  engine: "",
  power: "",
  safety: "",
  range: "",
  battery: "",
  saved: false,
  sort: "price",
};
export type CatalogueFilters = typeof defaultFilters;
export type FilterKey = keyof CatalogueFilters;

export function verifiedStars(car: Car) {
  return car.specifications?.safety?.stars ?? car.legacySafety?.stars ?? null;
}
export function vehiclePrice(car: Car, settings: Settings, basis: string) {
  return basis === "ex" ? exShowroomPrice(car, settings) : car.onRoadLakh;
}
const textOrder = new Intl.Collator("en-IN", {
  sensitivity: "base",
  numeric: true,
});
const normalize = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const threshold = (available: number | null | undefined, filter: string) =>
  !filter || (available != null && available >= Number(filter));

export function catalogueMatches(
  cars: Car[],
  settings: Settings,
  filter: CatalogueFilters,
  saved: readonly string[] = [],
) {
  const words = normalize(filter.query.trim()).split(/\s+/u).filter(Boolean);
  const band = budgetBands.find(({ id }) => id === filter.band);
  const wallet = new Set(saved);
  const matches = cars.filter((car) => {
    const spec = car.specifications;
    const price = vehiclePrice(car, settings, filter.basis);
    const fullName = normalize(
      `${manufacturer(car.model, spec)} ${car.model} ${car.variant}`,
    );
    return (
      car.availabilityStatus !== "unavailable" &&
      (!filter.saved || wallet.has(car.id)) &&
      words.every((word) => fullName.includes(word)) &&
      (!filter.make || manufacturer(car.model, spec) === filter.make) &&
      (!filter.model ||
        car.modelId === filter.model ||
        (!car.modelId && car.model === filter.model)) &&
      (!filter.fuel ||
        (filter.fuel === "M"
          ? car.powertrainSubtype === "mild hybrid"
          : car.fuel === filter.fuel)) &&
      (!filter.body || (spec?.bodyStyle ?? "Unknown") === filter.body) &&
      (!filter.seats || car.seats === Number(filter.seats)) &&
      (!filter.transmission ||
        (car.transmissionMode ??
          transmissionMode(spec?.transmission) ??
          "Unknown") === filter.transmission) &&
      (!band || inBand(price, band)) &&
      threshold(price, filter.minimum) &&
      (!filter.maximum || price <= Number(filter.maximum)) &&
      threshold(spec?.engineCc, filter.engine) &&
      threshold(spec?.powerKw, filter.power) &&
      threshold(verifiedStars(car), filter.safety) &&
      threshold(
        car.fuel === "E" ? car.officialEfficiency : null,
        filter.range,
      ) &&
      threshold(car.batteryKwh, filter.battery)
    );
  });

  const metric = (car: Car) => {
    switch (filter.sort) {
      case "range":
        return car.fuel === "E" ? car.officialEfficiency : null;
      case "mileage":
        return car.fuel !== "E" ? car.officialEfficiency : null;
      case "power":
        return car.specifications?.powerKw ?? null;
      case "energy":
        return car.baselineCostPerKm;
      case "safety":
        return verifiedStars(car);
      default:
        return null;
    }
  };
  return matches.sort((a, b) => {
    const byName = textOrder.compare(
      `${manufacturer(a.model, a.specifications)} ${a.model} ${a.variant}`,
      `${manufacturer(b.model, b.specifications)} ${b.model} ${b.variant}`,
    );
    if (filter.sort === "name") return byName;
    if (filter.sort === "price" || filter.sort === "high") {
      return (
        (vehiclePrice(a, settings, filter.basis) -
          vehiclePrice(b, settings, filter.basis)) *
          (filter.sort === "price" ? 1 : -1) || byName
      );
    }
    const left = metric(a),
      right = metric(b);
    if (left === null) return right === null ? byName : 1;
    if (right === null) return -1;
    return (left - right) * (filter.sort === "energy" ? 1 : -1) || byName;
  });
}

export function initialCatalogueFilters(search: string) {
  const params = new URLSearchParams(search),
    fuel = params.get("fuel"),
    band = params.get("band"),
    body = params.get("body");
  return {
    ...defaultFilters,
    fuel: fuels.find((item) => item === fuel) ?? (fuel === "M" ? "M" : ""),
    band: budgetBands.find(({ id }) => id === band)?.id ?? "",
    body: bodyStyles.find((style) => style === body) ?? "",
    saved: params.get("saved") === "1",
  };
}
