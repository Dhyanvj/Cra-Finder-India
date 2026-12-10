import { rules, type Answers } from "./config";
import type { Car, Settings } from "./schemas";

export function exShowroomPrice(car: Car, settings: Settings) {
  return (
    car.specifications?.exShowroomLakh ??
    car.onRoadLakh /
      (car.fuel === "E" ? settings.onRoadFactorEV : settings.onRoadFactorPH)
  );
}

type EfficiencyInputs = Pick<
  Car,
  "fuel" | "testedEfficiency" | "officialEfficiency" | "batteryKwh"
>;

function positiveOrNull(value: number | null) {
  return value !== null && Number.isFinite(value) && value > 0 ? value : null;
}

export function baselineEfficiency(car: EfficiencyInputs, settings: Settings) {
  const tested = positiveOrNull(car.testedEfficiency);
  const official = positiveOrNull(car.officialEfficiency);
  if (tested !== null) return { value: tested, status: "tested" } as const;
  if (official !== null) {
    return {
      value:
        official *
        (car.fuel === "E" ? settings.realShareEV : settings.realSharePH),
      status: "estimated",
    } as const;
  }
  return { value: null, status: "missing" } as const;
}

export function adjustEfficiency(
  car: EfficiencyInputs,
  settings: Settings,
  answers: Answers,
) {
  const baseline = baselineEfficiency(car, settings);
  const city = answers.city / 100;
  const multiplier =
    car.fuel === "H"
      ? 1 + rules.hybridCityGain * city * answers.traffic
      : car.fuel === "E"
        ? 1 - rules.evHighwayLoss * (1 - city)
        : 1;
  return {
    base: baseline.value,
    status: baseline.status,
    adjusted:
      baseline.value === null
        ? null
        : positiveOrNull(baseline.value * multiplier),
    usageAdjusted: baseline.value !== null && multiplier !== 1,
  };
}

export function energyRates(
  car: EfficiencyInputs,
  settings: Settings,
  efficiency: number | null,
  tariff: number,
) {
  if (efficiency === null) return { costPerKm: null, co2GPerKm: null };
  if (car.fuel === "E") {
    const battery = positiveOrNull(car.batteryKwh);
    if (battery === null) return { costPerKm: null, co2GPerKm: null };
    return {
      costPerKm: positiveOrNull((tariff * battery) / efficiency),
      co2GPerKm: positiveOrNull(
        (settings.gridCo2KgPerKwh * 1000 * battery) / efficiency,
      ),
    };
  }
  return {
    costPerKm: positiveOrNull(settings.petrolPrice / efficiency),
    co2GPerKm: positiveOrNull((settings.petrolCo2KgPerL * 1000) / efficiency),
  };
}

export function computeMetrics(car: Car, settings: Settings, answers: Answers) {
  const efficiency = adjustEfficiency(car, settings, answers);
  const annualKm = answers.km * rules.daysPerYear;
  const charging =
    car.fuel !== "E"
      ? null
      : answers.home === 2
        ? "home"
        : answers.home === 1
          ? "conditional-home"
          : "public";
  const tariff =
    charging === null
      ? null
      : charging === "public"
        ? settings.publicTariff
        : settings.homeTariff;
  const rates = energyRates(
    car,
    settings,
    efficiency.adjusted,
    tariff ?? settings.homeTariff,
  );
  const annualEnergyCost =
    rates.costPerKm === null
      ? null
      : positiveOrNull(rates.costPerKm * annualKm);
  return {
    ...rates,
    efficiency,
    annualKm,
    charging,
    tariff,
    annualEnergyCost,
    ownershipEnergyCost:
      annualEnergyCost === null
        ? null
        : positiveOrNull(annualEnergyCost * answers.years),
    publicOnlyCostPerKm:
      charging === "conditional-home"
        ? energyRates(car, settings, efficiency.adjusted, settings.publicTariff)
            .costPerKm
        : null,
    tailpipeCo2GPerKm: car.fuel === "E" ? 0 : rates.co2GPerKm,
  };
}

export type Metrics = ReturnType<typeof computeMetrics>;
