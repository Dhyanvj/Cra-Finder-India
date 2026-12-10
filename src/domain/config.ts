export const fuels = ["P", "H", "E"] as const;
export const factors = ["cost", "perf", "safety", "comfort", "env"] as const;

export const fuelLabels = {
  P: "Petrol",
  H: "Strong hybrid",
  E: "Electric",
} as const;

export const factorLabels = {
  cost: "Running cost",
  perf: "Performance",
  safety: "Safety",
  comfort: "Comfort",
  env: "Environment",
} as const;

export const cataloguePriceLimit = 1000;

export const rangeFields = {
  budget: { min: 5, max: 100, step: 1 },
  km: { min: 5, max: 200, step: 5 },
  city: { min: 0, max: 100, step: 10 },
} as const;

export const choices = {
  btype: ["on", "ex"],
  seats: [4, 5, 6, 7],
  traffic: [0.3, 0.6, 1],
  trips: [0, 1, 2],
  years: [3, 5, 8],
  home: [2, 1, 0],
  pub: [2, 1, 0],
  prio: factors,
} as const;

type ChoiceAnswers = {
  [K in keyof typeof choices]: (typeof choices)[K][number];
};
export type Answers = ChoiceAnswers & Record<keyof typeof rangeFields, number>;
export type Fuel = (typeof fuels)[number];
export type Factor = (typeof factors)[number];

export const defaults: Readonly<Answers> = {
  budget: 20,
  btype: "on",
  seats: 5,
  km: 40,
  city: 70,
  traffic: 0.6,
  trips: 1,
  years: 5,
  home: 2,
  pub: 1,
  prio: "cost",
};

export const rules = {
  version: "1.0.0",
  budgetFloor: 0.55,
  daysPerYear: 365,
  hybridCityGain: 0.3,
  evHighwayLoss: 0.2,
  fallbackCount: 3,
  priorityWeight: 0.4,
  otherWeight: 0.15,
  neutralSafety: 7,
  verifiedSafety: 9,
  environment: { P: 4, H: 6, E: 9 },
  defaultCostScore: 5,
  evComfort: {
    trips: { 0: 0, 1: 1, 2: 2 },
    limitedAccess: 1,
    noHome: 1,
    min: 1,
  },
  scoreMax: 10,
} as const;

export const lakh = 100_000;
