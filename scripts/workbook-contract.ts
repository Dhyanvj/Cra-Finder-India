export const carHeaders = [
  "Car",
  "Variant",
  "Fuel",
  "On-road price, est. (₹ lakh)",
  "Official efficiency (km/l, or km for EV)",
  "Real-world efficiency (tested)",
  "Battery (kWh)",
  "Seats",
  "Performance score (1-10)",
  "Comfort score (1-10)",
  "Safety score (1-10, 9 = verified 5-star)",
  "Safety verified?",
  "Ex-showroom approx. (₹ lakh) [formula]",
  "Efficiency used (real, else official × factor) [formula]",
  "Running cost ₹/km, home charging, no usage adjustments [formula]",
  "CO₂ g/km, calculated [formula]",
  "Image file name (put in 'images' folder)",
  "Price source",
  "Efficiency source",
  "Notes",
];

export const workbookSettings = [
  ["petrolPrice", "Petrol price, Ahmedabad (₹/litre)"],
  ["homeTariff", "Home charging tariff (₹/kWh)"],
  ["petrolCo2KgPerL", "Petrol CO₂ (kg per litre)"],
  ["gridCo2KgPerKwh", "Grid CO₂ (kg per kWh)"],
  ["onRoadFactorPH", "On-road factor, petrol/hybrid"],
  ["onRoadFactorEV", "On-road factor, EV"],
  ["realSharePH", "Real-world share of official, petrol/hybrid"],
  ["realShareEV", "Real-world share of official, EV"],
  ["publicTariff", "Public fast-charging price (₹/kWh)"],
] as const;

export const originalWorkbookHash =
  "2425f2b9eb8da6890a3a532ccfd18ad638fac0554fc19f18879c4ff5c19a8e84";
