import type { Metadata } from "next";
import { getCatalog, interactiveCatalogue } from "@/lib/car-repository";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { photoApplies } from "@/domain/catalogue";
import {
  catalogueMatches,
  cataloguePageSize,
  defaultFilters,
} from "@/domain/catalogue-filters";

export const metadata: Metadata = {
  title: "Explore cars",
  description:
    "Search the India-market vehicle catalogue by price, powertrain, brand, body style, seating and transmission.",
};
export default function CarsPage() {
  const { cars, settings, gallery } = getCatalog();
  const active = interactiveCatalogue(cars);
  const firstPage = catalogueMatches(active, settings, defaultFilters).slice(
    0,
    cataloguePageSize,
  );
  const initialPhotos = gallery.filter((photo) =>
    firstPage.some((car) => photoApplies(photo, car)),
  );
  return (
    <main id="main" tabIndex={-1} className="shell">
      <div className="page-heading">
        <p className="kicker">India catalogue</p>
        <h1>Explore cars</h1>
        <p className="lede">
          Search {active.length} petrol, strong hybrid and electric variants.
          Prices are Ahmedabad estimates unless the ex-showroom basis is
          selected.
        </p>
      </div>
      <CatalogFilters
        cars={active}
        settings={settings}
        initialPhotos={initialPhotos}
      />
    </main>
  );
}
