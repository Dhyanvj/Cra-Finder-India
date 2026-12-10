import { getBreakEven } from "./break-even";
import { rules, type Answers } from "./config";
import { buildPools } from "./eligibility";
import { rankByFuel, scoreCandidates, type RankedCar } from "./scoring";
import { validateAnswers, type Car, type Settings } from "./schemas";

function comparisonCar(result: RankedCar | null) {
  if (result === null) return null;
  return {
    onRoadLakh: result.car.onRoadLakh,
    costPerKm: result.metrics.costPerKm,
  };
}

export function recommend(
  cars: readonly Car[],
  settings: Settings,
  input: Answers,
) {
  const parsed = validateAnswers(input);
  if (!parsed.success) throw parsed.error;
  const answers = parsed.data;
  const { pools, count } = buildPools(cars, settings, answers);
  const candidates = scoreCandidates(pools, settings, answers);
  const { winners, overall } = rankByFuel(candidates);
  const annualKm = answers.km * rules.daysPerYear;
  return {
    answers,
    pools,
    count,
    candidates,
    winners,
    overall,
    annualKm,
    algorithmVersion: rules.version,
    settingsVersion: settings.version,
    breakEven: getBreakEven(
      comparisonCar(winners.E),
      comparisonCar(winners.P),
      annualKm,
      answers.years,
    ),
  };
}

export type Recommendation = ReturnType<typeof recommend>;
