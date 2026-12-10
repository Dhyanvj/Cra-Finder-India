import type { Specifications } from "./catalogue";

type FieldKey = Exclude<
  keyof Specifications,
  | "provenance"
  | "safety"
  | "features"
  | "make"
  | "bodyStyle"
  | "transmission"
  | "exShowroomLakh"
  | "priceDate"
  | "onRoadBasis"
  | "testConditions"
>;
type Field = readonly [FieldKey, string, string?];

export const specificationGroups: {
  name: string;
  applies?: "vehicle with engine" | "electric";
  fields: readonly Field[];
}[] = [
  {
    name: "Vehicle and drivetrain",
    fields: [
      ["generation", "Generation"],
      ["modelYear", "Model year"],
      ["doors", "Doors"],
      ["drivetrain", "Drivetrain"],
      ["gears", "Gears"],
      ["powerKw", "Published power", "kW"],
      ["torqueNm", "Published torque", "Nm"],
      ["accelerationSeconds", "0–100 km/h", "s"],
      ["topSpeedKph", "Top speed", "km/h"],
    ],
  },
  {
    name: "Combustion engine",
    applies: "vehicle with engine",
    fields: [
      ["engineCc", "Displacement", "cc"],
      ["cylinders", "Cylinders"],
      ["fuelTankLitres", "Fuel tank", "L"],
    ],
  },
  {
    name: "Electric motor and charging",
    applies: "electric",
    fields: [
      ["batteryTechnology", "Battery technology"],
      ["electricMotor", "Motor"],
      ["acChargingKw", "AC charging", "kW"],
      ["dcChargingKw", "DC charging", "kW"],
      ["connector", "Connector"],
      ["homeChargeHours", "Home charging", "hours"],
      ["fastChargeMinutes", "Fast charging", "minutes"],
      ["charging", "Charging conditions"],
      ["batteryWarranty", "Battery warranty"],
    ],
  },
  {
    name: "Dimensions and practicality",
    fields: [
      ["lengthMm", "Length", "mm"],
      ["widthMm", "Width", "mm"],
      ["heightMm", "Height", "mm"],
      ["wheelbaseMm", "Wheelbase", "mm"],
      ["groundClearanceMm", "Ground clearance", "mm"],
      ["bootLitres", "Boot volume", "L"],
      ["kerbKg", "Kerb weight", "kg"],
    ],
  },
  {
    name: "Safety equipment",
    fields: [
      ["airbags", "Airbags"],
      ["abs", "ABS"],
      ["stabilityControl", "Electronic stability control"],
      ["adas", "Driver assistance"],
    ],
  },
  {
    name: "Comfort and ownership",
    fields: [
      ["infotainment", "Infotainment"],
      ["appleCarPlay", "Apple CarPlay"],
      ["androidAuto", "Android Auto"],
      ["digitalCluster", "Digital cluster"],
      ["climateControl", "Climate control"],
      ["sunroof", "Sunroof"],
      ["ventilatedSeats", "Ventilated seats"],
      ["parkingSensors", "Parking sensors"],
      ["parkingCamera", "Parking camera"],
      ["cruiseControl", "Cruise control"],
      ["warranty", "Manufacturer warranty"],
    ],
  },
];

export const specificationLabels = Object.fromEntries(
  specificationGroups.flatMap(({ fields }) =>
    fields.map(([id, label]) => [id, label]),
  ),
);
