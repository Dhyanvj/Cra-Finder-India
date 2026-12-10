import { describe, expect, it } from "vitest";
import { defaults, factors, fuels, rules, type Answers } from "@/domain/config";
import { recommend } from "@/domain/recommend";
import { getBreakEven } from "@/domain/break-even";
import { buildExplanation } from "@/domain/explain";
import { buildPools } from "@/domain/eligibility";
import { adjustEfficiency, computeMetrics } from "@/domain/metrics";
import { comfortScore, getWeights } from "@/domain/scoring";
import {
  filenameSchema,
  safeSource,
  validateAnswers,
  type Car,
} from "@/domain/schemas";
import originalCars from "../fixtures/original-cars.json";
import originalSettings from "../fixtures/original-settings.json";
import { catalogSchema, settingsSchema } from "@/domain/schemas";
import { inr } from "@/lib/format";

const cars = catalogSchema.parse(originalCars);
const settings = settingsSchema.parse(originalSettings);
const petrol = cars[1];
const ev = cars.find((car) => car.model === "Tata Punch EV")!;
const hybrid = cars.find((car) => car.model === "Maruti Victoris")!;
const withAnswers = (answers: Partial<Answers> = {}, catalog: Car[] = cars) =>
  recommend(catalog, settings, { ...defaults, ...answers });
const example = (i: number, changes: Partial<Car> = {}): Car => ({
  ...petrol,
  id: `synthetic-${i}`,
  sourceRow: i + 100,
  ...changes,
});

describe("source methodology", () => {
  it("matches the specification's default fixture at full precision", () => {
    const result = withAnswers();
    expect(result.annualKm).toBe(14600);
    expect(result.pools.P.entries.map(({ car }) => car.model)).toEqual([
      "Hyundai Creta",
      "Honda Elevate",
    ]);
    expect(result.pools.H.entries.map(({ car }) => car.model)).toEqual([
      "Maruti Victoris",
    ]);
    expect(result.pools.E.entries.map(({ car }) => car.model)).toEqual([
      "Tata Punch EV",
      "Tata Curvv EV",
    ]);
    expect(result.overall?.car.model).toBe("Tata Punch EV");
    const fixtures = [
      ["P", "Hyundai Creta", 9.7844827586, 3.9581595933, 714267.2414],
      ["H", "Maruti Victoris", 6.1379810939, 4.8318247353, 448072.6199],
      ["E", "Tata Punch EV", 0.5091834879, 8.05, 37170.3946],
    ] as const;
    for (const [fuel, model, cost, score, total] of fixtures) {
      const winner = result.winners[fuel]!;
      expect(winner.car.model).toBe(model);
      expect(winner.metrics.costPerKm).toBeCloseTo(cost, 9);
      expect(winner.score).toBeCloseTo(score, 9);
      expect(winner.metrics.ownershipEnergyCost).toBeCloseTo(total, 3);
    }
    expect(result.winners.E?.scores.comfort).toBe(5);
    expect(result.winners.E?.metrics.efficiency.adjusted).toBeCloseTo(
      329.94,
      8,
    );
    expect(result.breakEven).toMatchObject({
      kind: "payback",
      extra: 100000,
      withinHorizon: true,
    });
    if (result.breakEven.kind !== "payback")
      throw new Error("Expected payback");
    expect(result.breakEven.annualSaving).toBeCloseTo(135419.37, 2);
    expect(result.breakEven.years).toBeCloseTo(0.7384, 4);
  });

  it("uses inclusive boundaries, the unrounded ex-showroom factor and strict upper budgets", () => {
    const catalog = [
      example(1, { onRoadLakh: 11 }),
      example(2, { onRoadLakh: 20 }),
      example(3, { onRoadLakh: 20.0001 }),
    ];
    expect(
      withAnswers({}, catalog).pools.P.entries.map(({ car }) => car.id),
    ).toEqual(["synthetic-1", "synthetic-2"]);
    const result = withAnswers({ budget: 10, btype: "ex" }, [
      example(4, { onRoadLakh: 11.7 }),
      example(5, { onRoadLakh: 11.701 }),
    ]);
    expect(result.pools.P.entries.map(({ car }) => car.id)).toEqual([
      "synthetic-4",
    ]);
  });

  it("limits fallback to the three closest cheaper records per fuel and keeps seat rules", () => {
    const catalog = [12, 13, 14, 15, 16].map((price, i) =>
      example(i, { onRoadLakh: price, seats: i === 4 ? 5 : 7 }),
    );
    const result = withAnswers({ budget: 30, seats: 7 }, catalog);
    expect(result.pools.P.fallback).toBe(true);
    expect(
      result.pools.P.entries.map(({ comparisonPrice }) => comparisonPrice),
    ).toEqual([15, 14, 13]);
    expect(result.pools.H.emptyReason).toBe("catalog");
    expect(
      buildExplanation(result.winners.P!, result.answers, true).notes.join(" "),
    ).toContain("closest cheaper variants");
    expect(withAnswers({ budget: 5 }).overall).toBeNull();
  });

  it.each([4, 5, 7] as const)("treats %i seats as a minimum", (seats) => {
    const result = withAnswers({ seats, budget: 100 });
    expect(result.candidates.every(({ car }) => car.seats >= seats)).toBe(true);
  });

  it("handles home, conditional home, public-only and excluded EVs", () => {
    const maybe = withAnswers({ home: 1 }).winners.E!;
    expect(maybe.metrics.tariff).toBe(4.2);
    expect(maybe.metrics.publicOnlyCostPerKm).toBeCloseTo(
      (maybe.metrics.costPerKm! * 18) / 4.2,
    );
    const publicOnly = withAnswers({ home: 0 }).winners.E!;
    expect(publicOnly.metrics.tariff).toBe(18);
    expect(
      buildExplanation(publicOnly, { ...defaults, home: 0 }, false).notes.join(
        " ",
      ),
    ).toContain("Public fast charging");
    expect(withAnswers({ home: 0, pub: 0 }).pools.E.emptyReason).toBe(
      "charging",
    );
  });

  it("uses tested-only values and adjusts only the appropriate powertrain", () => {
    const testedOnly = {
      ...ev,
      testedEfficiency: 300,
      officialEfficiency: null,
    };
    expect(
      adjustEfficiency(testedOnly, settings, { ...defaults, city: 0 }),
    ).toMatchObject({ base: 300, adjusted: 240, status: "tested" });
    expect(
      adjustEfficiency(testedOnly, settings, { ...defaults, city: 100 })
        .adjusted,
    ).toBe(300);
    expect(
      adjustEfficiency(hybrid, settings, { ...defaults, city: 100, traffic: 1 })
        .adjusted,
    ).toBeCloseTo(14.78 * 1.3);
    expect(
      adjustEfficiency(hybrid, settings, { ...defaults, city: 0 }).adjusted,
    ).toBe(14.78);
    expect(
      adjustEfficiency(petrol, settings, { ...defaults, city: 100, traffic: 1 })
        .adjusted,
    ).toBeCloseTo(17.4 * 0.6);
    expect(
      adjustEfficiency({ ...ev, officialEfficiency: 0 }, settings, defaults)
        .adjusted,
    ).toBeNull();
  });

  it.each([3, 5, 8] as const)(
    "calculates %i years of energy and distinguishes EV grid and tailpipe CO₂",
    (years) => {
      const metrics = computeMetrics(ev, settings, { ...defaults, years });
      expect(metrics.ownershipEnergyCost).toBeCloseTo(
        metrics.costPerKm! * defaults.km * 365 * years,
        8,
      );
      expect(metrics.co2GPerKm).toBeCloseTo((720 * 40) / 329.94);
      expect(metrics.tailpipeCo2GPerKm).toBe(0);
      expect(inr(714267.24)).toBe("₹7,14,267");
    },
  );

  it("applies each comfort penalty including the access OR exactly once", () => {
    expect(comfortScore(ev, { ...defaults, trips: 0, home: 2, pub: 2 })).toBe(
      7,
    );
    expect(comfortScore(ev, { ...defaults, trips: 0, home: 1, pub: 1 })).toBe(
      6,
    );
    expect(comfortScore(ev, { ...defaults, trips: 2, home: 0, pub: 1 })).toBe(
      3,
    );
    expect(
      comfortScore(
        { ...ev, comfortScore: 2 },
        { ...defaults, trips: 2, home: 0, pub: 1 },
      ),
    ).toBe(1);
  });

  it("imputes same-fuel, global and neutral scores while keeping money and emissions null", () => {
    const unknown = { officialEfficiency: null, testedEfficiency: null };
    const unknownHybrid = example(2, { ...unknown, fuel: "H" });
    const knownPetrol = example(1);
    const oldPetrol = example(3, {
      ...unknown,
      safetyVerified: true,
      safetyScore: 8,
    });
    const newPetrol = example(4, unknown);
    const mixed = withAnswers({}, [
      knownPetrol,
      unknownHybrid,
      oldPetrol,
      newPetrol,
      ev,
    ]);
    expect(mixed.winners.E?.scores.cost).toBe(10);
    const global =
      (10 +
        mixed.candidates.find(({ car }) => car.id === knownPetrol.id)!.scores
          .cost) /
      2;
    for (const item of mixed.candidates.filter(
      ({ metrics }) => metrics.costPerKm === null,
    )) {
      expect(item.metrics).toMatchObject({
        costPerKm: null,
        ownershipEnergyCost: null,
        co2GPerKm: null,
      });
      expect(item.costOrigin).toBe(
        item.car.fuel === "H" ? "all-fuels" : "same-fuel",
      );
      expect(item.scores.cost).toBeCloseTo(
        item.car.fuel === "H" ? global : 2 * global - 10,
      );
      expect(item.scores.safety).toBe(7);
    }
    expect(withAnswers({}, [oldPetrol]).winners.P).toMatchObject({
      costOrigin: "neutral",
      scores: { cost: 5 },
    });
  });

  it.each(factors)(
    "changes weights for priority %s and resolves stable source-order ties",
    (prio) => {
      const weights = getWeights(prio);
      expect(weights[prio]).toBe(0.4);
      expect(Object.values(weights).reduce((a, b) => a + b)).toBeCloseTo(1);
      const result = withAnswers({ prio }, [example(2), example(1)]);
      expect(result.overall?.car.id).toBe("synthetic-1");
      expect(
        result.overall?.breakdown.reduce((a, b) => a + b.contribution, 0),
      ).toBe(result.overall?.score);
      expect(
        withAnswers({ prio }, [{ ...example(1), fuel: "H" }]).overall?.scores
          .env,
      ).toBe(6);
    },
  );
});

describe("boundary checks", () => {
  it.each([
    { budget: NaN },
    { km: Infinity },
    { city: 45 },
    { budget: 1001 },
    { km: -5 },
    { home: 3 },
    { trips: 1.5 },
    { prio: "fast" },
  ])("rejects invalid input %j", (change) => {
    expect(validateAnswers({ ...defaults, ...change }).success).toBe(false);
  });

  it("rejects unsafe asset names and links", () => {
    for (const filename of [
      "../../a.jpg",
      "car.svg",
      "name%2fa.jpg",
      "/car.jpg",
    ])
      expect(filenameSchema.safeParse(filename).success).toBe(false);
    for (const url of [
      "javascript:alert(1)",
      "data:text/html,hi",
      "//other.test/a",
      "https://name:secret@example.com",
    ])
      expect(safeSource(url)).toBe(false);
    expect(safeSource("https://example.com/a")).toBe(true);
  });

  it.each([
    [11, 1, "payback"],
    [11, 2, "no-payback"],
    [11, 3, "no-payback"],
    [10, 2, "no-higher-from-start"],
    [9, 2, "no-higher-from-start"],
    [10, 1, "no-higher-from-start"],
    [10, 3, "running-cost-overtakes"],
    [9, 3, "running-cost-overtakes"],
  ] as const)(
    "handles break-even signs for price %i and cost %i",
    (onRoadLakh, costPerKm, kind) => {
      const result = getBreakEven(
        { onRoadLakh, costPerKm },
        { onRoadLakh: 10, costPerKm: 2 },
        10_000,
        5,
      );
      expect(result.kind).toBe(kind);
      if (result.kind === "payback")
        expect(result).toMatchObject({ years: 10, withinHorizon: false });
      if (result.kind === "running-cost-overtakes")
        expect(result.years === 0 ? 0 : result.years).toBe(
          onRoadLakh === 9 ? 10 : 0,
        );
    },
  );

  it("reports break-even unavailability", () => {
    expect(getBreakEven(null, null, 100, 5).kind).toBe("unavailable");
    expect(
      getBreakEven(
        { onRoadLakh: 10, costPerKm: null },
        { onRoadLakh: 11, costPerKm: 3 },
        100,
        5,
      ).kind,
    ).toBe("unavailable");
  });

  it("preserves seeded eligibility and ranking invariants", () => {
    let seed = 64721;
    function random(max: number) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed % max;
    }
    for (let i = 0; i < 300; i++) {
      const answers: Answers = {
        ...defaults,
        budget: 5 + random(96),
        seats: ([4, 5, 7] as const)[random(3)],
        km: 5 + 5 * random(40),
        city: 10 * random(11),
        btype: random(2) ? "on" : "ex",
        home: ([0, 1, 2] as const)[random(3)],
        pub: ([0, 1, 2] as const)[random(3)],
        prio: factors[random(5)],
      };
      const result = withAnswers(answers);
      const winners = fuels.flatMap((fuel) => result.winners[fuel] ?? []);
      expect(new Set(winners.map(({ car }) => car.id)).size).toBe(
        winners.length,
      );
      expect(result.overall?.score).toBe(
        winners.length
          ? Math.max(...winners.map(({ score }) => score))
          : undefined,
      );
      for (const winner of winners)
        expect(
          result.pools[winner.car.fuel].entries.some(
            ({ car }) => car.id === winner.car.id,
          ),
        ).toBe(true);
      for (const candidate of result.candidates) {
        expect(candidate.comparisonPrice).toBeLessThanOrEqual(
          answers.budget + 1e-12,
        );
        expect(candidate.car.seats).toBeGreaterThanOrEqual(answers.seats);
        expect(candidate.scores.cost).toBeGreaterThanOrEqual(0);
        expect(candidate.scores.cost).toBeLessThanOrEqual(10);
        expect(Number.isFinite(candidate.score)).toBe(true);
        expect(
          candidate.car.fuel === "E" && answers.home === 0 && answers.pub === 0,
        ).toBe(false);
      }
    }
  });

  it("scores a 1,000-variant synthetic catalog deterministically and measures the real workload", () => {
    const synthetic = Array.from({ length: 1000 }, (_, index) =>
      example(index, { onRoadLakh: 11 + (index % 9) }),
    );
    expect(withAnswers({}, synthetic).count).toBe(1000);
    expect(withAnswers({}, synthetic).overall?.car.id).toBe("synthetic-0");
    const before = performance.now();
    withAnswers();
    expect(performance.now() - before).toBeLessThan(100);
  });

  it("returns the requested algorithm and settings versions", () => {
    expect(withAnswers()).toMatchObject({
      algorithmVersion: rules.version,
      settingsVersion: settings.version,
    });
    expect(buildPools(cars, settings, defaults).count).toBe(5);
  });
});
