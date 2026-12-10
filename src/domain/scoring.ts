import {
  factors,
  fuels,
  rules,
  type Answers,
  type Factor,
  type Fuel,
} from "./config";
import { bySource, type Pool } from "./eligibility";
import { computeMetrics } from "./metrics";
import type { Car, Settings } from "./schemas";

export function getWeights(priority: Factor): Record<Factor, number> {
  return {
    cost: priority === "cost" ? rules.priorityWeight : rules.otherWeight,
    perf: priority === "perf" ? rules.priorityWeight : rules.otherWeight,
    safety: priority === "safety" ? rules.priorityWeight : rules.otherWeight,
    comfort: priority === "comfort" ? rules.priorityWeight : rules.otherWeight,
    env: priority === "env" ? rules.priorityWeight : rules.otherWeight,
  };
}

export function comfortScore(car: Car, answers: Answers) {
  if (car.fuel !== "E") return car.comfortScore;
  const { trips, limitedAccess, noHome, min } = rules.evComfort;
  return Math.max(
    min,
    car.comfortScore -
      trips[answers.trips] -
      (answers.home === 1 || answers.pub === 1 ? limitedAccess : 0) -
      (answers.home === 0 ? noHome : 0),
  );
}

export function scoreCandidates(
  pools: Record<Fuel, Pool>,
  settings: Settings,
  answers: Answers,
) {
  const candidates = fuels.flatMap((fuel) => {
    const { entries, fallback } = pools[fuel];
    return entries.map((entry) => ({
      ...entry,
      fallback,
      metrics: computeMetrics(entry.car, settings, answers),
    }));
  });

  let minimum = Infinity;
  for (const { metrics } of candidates) {
    if (metrics.costPerKm !== null)
      minimum = Math.min(minimum, metrics.costPerKm);
  }
  const groups = {
    P: { total: 0, n: 0 },
    H: { total: 0, n: 0 },
    E: { total: 0, n: 0 },
  };
  const global = { total: 0, n: 0 };
  const known = candidates.map(({ metrics, car }) => {
    if (metrics.costPerKm === null) return null;
    const score = rules.scoreMax * (minimum / metrics.costPerKm);
    const group = groups[car.fuel];
    group.total += score;
    group.n++;
    global.total += score;
    global.n++;
    return score;
  });

  const weights = getWeights(answers.prio);
  return candidates.map((candidate, index) => {
    const { car } = candidate;
    const group = groups[car.fuel];
    const knownScore = known[index];
    const costOrigin =
      knownScore !== null
        ? "calculated"
        : group.n
          ? "same-fuel"
          : global.n
            ? "all-fuels"
            : "neutral";
    const safetySourceFlag =
      car.safetyVerified && car.safetyScore === rules.verifiedSafety;
    const scores = {
      cost:
        knownScore ??
        (group.n
          ? group.total / group.n
          : global.n
            ? global.total / global.n
            : rules.defaultCostScore),
      perf: car.performanceScore,
      safety: safetySourceFlag ? rules.verifiedSafety : rules.neutralSafety,
      comfort: comfortScore(car, answers),
      env: rules.environment[car.fuel],
    };
    const breakdown = factors.map((factor) => ({
      factor,
      score: scores[factor],
      weight: weights[factor],
      contribution: scores[factor] * weights[factor],
    }));
    const score = breakdown.reduce(
      (sum, { contribution }) => sum + contribution,
      0,
    );
    return {
      ...candidate,
      score,
      breakdown,
      scores,
      costOrigin,
      safetySourceFlag,
    };
  });
}

export type RankedCar = ReturnType<typeof scoreCandidates>[number];

export function rankByFuel(candidates: RankedCar[]) {
  const sorted = [...candidates].sort(
    (a, b) => b.score - a.score || bySource(a.car, b.car),
  );
  return {
    winners: {
      P: sorted.find(({ car }) => car.fuel === "P") ?? null,
      H: sorted.find(({ car }) => car.fuel === "H") ?? null,
      E: sorted.find(({ car }) => car.fuel === "E") ?? null,
    },
    overall: sorted[0] ?? null,
  };
}
