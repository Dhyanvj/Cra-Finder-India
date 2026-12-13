import { cataloguePriceLimit } from "./config";
import type { Photo } from "./catalogue-schema";
export type { Photo, Specifications } from "./catalogue-schema";

export const bodyStyles = [
  "Hatchback",
  "Sedan",
  "SUV",
  "MPV",
  "Coupe",
  "Wagon",
  "Convertible",
  "Crossover",
  "Pickup",
] as const;
export const budgetBands = [
  { id: "under-5", label: "Under ₹5 lakh", min: 0, max: 5 },
  { id: "5-10", label: "₹5–10 lakh", min: 5, max: 10 },
  { id: "10-15", label: "₹10–15 lakh", min: 10, max: 15 },
  { id: "15-20", label: "₹15–20 lakh", min: 15, max: 20 },
  { id: "20-30", label: "₹20–30 lakh", min: 20, max: 30 },
  { id: "30-50", label: "₹30–50 lakh", min: 30, max: 50 },
  { id: "50-75", label: "₹50–75 lakh", min: 50, max: 75 },
  { id: "75-100", label: "₹75 lakh–₹1 crore", min: 75, max: 100 },
  { id: "100-200", label: "₹1–2 crore", min: 100, max: 200 },
  {
    id: "200-plus",
    label: "₹2 crore and above",
    min: 200,
    max: cataloguePriceLimit,
  },
] as const;

export function inBand(price: number, band: (typeof budgetBands)[number]) {
  return (
    price >= band.min &&
    (price < band.max ||
      (band.max === cataloguePriceLimit && price === cataloguePriceLimit))
  );
}

export function manufacturer(model: string, reviewed?: { make: string }) {
  if (reviewed) return reviewed.make;
  if (model.startsWith("Maruti ")) return "Maruti Suzuki";
  return model.split(" ")[0];
}

export type TransmissionMode = "Manual" | "Automatic";
export function transmissionMode(
  transmission?: string | null,
): TransmissionMode | null {
  if (!transmission) return null;
  if (
    /\b(automatic|amt|ags|cv[tt]|ivt|e[- ]?drive|dct|dsg|tiptronic|steptronic|at|single[- ]speed|direct[- ]drive)\b|[0-9](?:at|amt|dct)\b/i.test(
      transmission,
    )
  )
    return "Automatic";
  if (/\b(manual|mt|imt|intelligent manual)\b|[0-9]mt\b/i.test(transmission))
    return "Manual";
  return null;
}

export function photoApplies(
  photo: Photo,
  car: { id: string; model: string; variant?: string },
) {
  if (photo.historical) return false;
  if (photo.variantIds) return photo.variantIds.includes(car.id);
  return (
    photo.model === car.model &&
    (photo.variant === null ||
      photo.variant === car.variant ||
      photo.illustrative)
  );
}

export function photosFor(
  car: { id: string; model: string; variant?: string },
  gallery: readonly Photo[],
) {
  return gallery
    .filter((photo) => photoApplies(photo, car))
    .sort(
      (a, b) =>
        Number(b.variant === car.variant) - Number(a.variant === car.variant),
    );
}
