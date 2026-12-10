import { fuels, rules, type Answers, type Fuel } from "./config";
import { exShowroomPrice } from "./metrics";
import type { Car, Settings } from "./schemas";

export type PoolEntry = { car: Car; comparisonPrice: number };
export type EmptyReason = "charging" | "seats" | "budget" | "catalog";
type EligiblePool = { entries: PoolEntry[]; emptyReason: EmptyReason | null };
export type Pool = EligiblePool & { fallback: boolean };

export function bySource(a: Car, b: Car) {
  return a.sourceRow - b.sourceRow || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

function budgetTolerance(budget: number) {
  return Number.EPSILON * budget * 4;
}

export function filterEligible(
  cars: readonly Car[],
  settings: Settings,
  answers: Answers,
): Record<Fuel, EligiblePool> {
  const available = cars.filter(
    (car) => car.availabilityStatus !== "unavailable",
  );
  const ceiling = answers.budget + budgetTolerance(answers.budget);

  function forFuel(fuel: Fuel): EligiblePool {
    if (fuel === "E" && answers.home === 0 && answers.pub === 0) {
      return { entries: [], emptyReason: "charging" };
    }
    const catalog = available.filter((car) => car.fuel === fuel);
    if (catalog.length === 0) return { entries: [], emptyReason: "catalog" };
    const seated = catalog.filter((car) => car.seats >= answers.seats);
    if (seated.length === 0) return { entries: [], emptyReason: "seats" };
    const entries = seated
      .map((car) => ({
        car,
        comparisonPrice:
          answers.btype === "on"
            ? car.onRoadLakh
            : exShowroomPrice(car, settings),
      }))
      .filter(({ comparisonPrice }) => comparisonPrice <= ceiling);
    return { entries, emptyReason: entries.length ? null : "budget" };
  }

  return { P: forFuel("P"), H: forFuel("H"), E: forFuel("E") };
}

export function buildPools(
  cars: readonly Car[],
  settings: Settings,
  answers: Answers,
) {
  const eligible = filterEligible(cars, settings, answers);
  const floor =
    rules.budgetFloor * answers.budget - budgetTolerance(answers.budget);

  function forFuel(fuel: Fuel): Pool {
    const pool = eligible[fuel];
    if (pool.emptyReason !== null) return { ...pool, fallback: false };
    const band = pool.entries.filter(
      ({ comparisonPrice }) => comparisonPrice >= floor,
    );
    if (band.length > 0)
      return { entries: band, fallback: false, emptyReason: null };
    const entries = [...pool.entries]
      .sort(
        (a, b) =>
          b.comparisonPrice - a.comparisonPrice || bySource(a.car, b.car),
      )
      .slice(0, rules.fallbackCount);
    return { entries, fallback: true, emptyReason: null };
  }

  const pools = { P: forFuel("P"), H: forFuel("H"), E: forFuel("E") };
  return {
    pools,
    count: fuels.reduce((sum, fuel) => sum + pools[fuel].entries.length, 0),
  };
}
