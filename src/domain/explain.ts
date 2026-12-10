import { factorLabels, rules, type Answers } from "./config";
import type { RankedCar } from "./scoring";
import { perKm, numeric } from "../lib/format";

export function buildExplanation(
  result: RankedCar,
  answers: Answers,
  overall: boolean,
) {
  const { car, metrics, fallback, costOrigin } = result;
  const scope = overall
    ? "across the eligible comparison pools"
    : "in this powertrain’s comparison pool";
  const summary = `This variant earned the highest weighted match score ${scope}. ${factorLabels[answers.prio]} carries ${rules.priorityWeight * 100}% of the score.`;
  const notes: string[] = [];
  if (metrics.efficiency.status === "estimated")
    notes.push(
      "The workbook’s official figure was scaled to estimate real-world efficiency or range.",
    );
  if (metrics.efficiency.status === "tested")
    notes.push("The estimate starts with a tested figure from the workbook.");
  if (metrics.efficiency.usageAdjusted)
    notes.push(
      car.fuel === "E"
        ? "Range was adjusted for highway driving."
        : "Mileage was adjusted for city driving and traffic.",
    );
  if (costOrigin !== "calculated") {
    const origin =
      costOrigin === "same-fuel"
        ? "the average of known scores in this powertrain"
        : costOrigin === "all-fuels"
          ? "the average of all known scores in the comparison pools"
          : "a neutral 5 out of 10";
    notes.push(
      `Running-cost score uses ${origin} because the energy-cost estimate is unavailable.`,
    );
  }
  if (fallback)
    notes.push(
      "The standard budget band was empty for this powertrain. Up to three closest cheaper variants were considered.",
    );
  if (metrics.charging === "home")
    notes.push(
      `Home charging is modelled at ₹${numeric(metrics.tariff!)}/kWh.`,
    );
  if (metrics.charging === "conditional-home") {
    const alternate =
      metrics.publicOnlyCostPerKm === null
        ? ""
        : ` Public-only charging would cost about ${perKm(metrics.publicOnlyCostPerKm)}.`;
    notes.push(
      `Home charging is assumed available at ₹${numeric(metrics.tariff!)}/kWh for “Maybe”.${alternate}`,
    );
  }
  if (metrics.charging === "public")
    notes.push(
      `Public fast charging is modelled at ₹${numeric(metrics.tariff!)}/kWh.`,
    );
  if (
    car.fuel === "E" &&
    metrics.efficiency.adjusted !== null &&
    answers.km >= metrics.efficiency.adjusted
  ) {
    notes.push(
      "Estimated range is at or below your daily distance. Review charging stops and allow a range buffer.",
    );
  }
  if (car.fuel === "E" && answers.trips > 0)
    notes.push("Plan charger stops and allow a range buffer on long trips.");
  if (answers.prio === "env")
    notes.push(
      "The environment score reflects a fixed powertrain preference. Estimated CO₂ is shown separately.",
    );
  return { summary, notes };
}
