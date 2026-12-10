import { lakh } from "./config";
import type { RankedCar } from "./scoring";

export type ComparisonCar = Pick<RankedCar["car"], "onRoadLakh"> &
  Pick<RankedCar["metrics"], "costPerKm">;

export function getBreakEven(
  ev: ComparisonCar | null,
  petrol: ComparisonCar | null,
  annualKm: number,
  horizon: number,
) {
  if (!ev || !petrol)
    return {
      kind: "unavailable",
      reason: "Both an electric and a petrol recommendation are needed.",
    } as const;
  if (ev.costPerKm === null || petrol.costPerKm === null) {
    return {
      kind: "unavailable",
      reason: "Energy-cost estimates are needed for both recommendations.",
    } as const;
  }
  const extra = (ev.onRoadLakh - petrol.onRoadLakh) * lakh;
  const annualSaving = (petrol.costPerKm - ev.costPerKm) * annualKm;
  const summary = { extra, annualSaving };
  if (!Number.isFinite(extra) || !Number.isFinite(annualSaving)) {
    return {
      kind: "unavailable",
      reason: "The supplied values exceed the calculation range.",
    } as const;
  }
  if (extra > 0 && annualSaving > 0) {
    const years = extra / annualSaving;
    if (Number.isFinite(years))
      return {
        ...summary,
        kind: "payback",
        years,
        withinHorizon: years <= horizon,
      } as const;
    return { ...summary, kind: "no-payback" } as const;
  }
  if (extra > 0) return { ...summary, kind: "no-payback" } as const;
  if (annualSaving >= 0)
    return { ...summary, kind: "no-higher-from-start" } as const;
  const years = extra < 0 ? extra / annualSaving : 0;
  return {
    ...summary,
    kind: "running-cost-overtakes",
    years: Number.isFinite(years) ? years : null,
  } as const;
}
