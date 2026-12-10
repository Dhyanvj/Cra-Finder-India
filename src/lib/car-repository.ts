import cars from "../data/generated/cars.json";
import settings from "../data/generated/settings.json";
import comparison from "../data/generated/comparison.json";
import glossary from "../data/generated/glossary.json";
import metadata from "../data/generated/metadata.json";
import gallery from "../data/generated/gallery.json";
import manifest from "../../public/assets-manifest.json";
import { photoApplies, type Photo } from "../domain/catalogue";
import { photoSchema } from "../domain/catalogue-schema";
import { z } from "zod";
import {
  catalogSchema,
  settingsSchema,
  comparisonSchema,
  glossarySchema,
  metadataSchema,
  manifestSchema,
  type Car,
} from "../domain/schemas";

export function getCatalog() {
  const catalogMetadata = metadataSchema.parse(metadata);
  return {
    cars: catalogSchema.parse(cars),
    settings: settingsSchema.parse(settings),
    comparison: comparisonSchema.parse(comparison),
    glossary: glossarySchema.parse(glossary),
    metadata: catalogMetadata,
    gallery: z.array(photoSchema).parse(gallery),
    photos: manifestSchema
      .parse(manifest)
      .filter((asset) => "filename" in asset)
      .filter(({ filename }) =>
        catalogMetadata.availableImages.includes(filename),
      ),
  };
}

export function photosFor(
  car: Pick<Car, "id" | "model" | "variant">,
  gallery: readonly Photo[],
) {
  return gallery
    .filter((photo) => photoApplies(photo, car))
    .sort(
      (a, b) =>
        Number(b.variant === car.variant) - Number(a.variant === car.variant),
    );
}

export function interactiveCatalogue(cars: Car[]): Car[] {
  return cars
    .filter((car) => car.availabilityStatus !== "unavailable")
    .map(({ specifications, ...car }) => ({
      ...car,
      notes: null,
      specifications: specifications && {
        ...specifications,
        provenance: {},
        features: [],
      },
    }));
}
