import type { Metadata } from "next";
import { getCatalog, interactiveCatalogue } from "@/lib/car-repository";
import { Comparison } from "@/components/education/Education";
import { VehicleCompare } from "@/components/catalog/VehicleCompare";
export const metadata: Metadata = {
  title: "Compare cars and powertrains",
  description:
    "Compare petrol, strong hybrid and electric powertrains, then compare up to three India-market vehicle variants.",
};
export default function ComparePage() {
  const { cars, settings, comparison, gallery } = getCatalog();
  return (
    <main id="main" tabIndex={-1} className="shell">
      <header className="page-heading">
        <h1>Compare cars.</h1>
        <p className="lede">
          Start with fuel types or go straight to{" "}
          <a href="#vehicle-compare">a vehicle comparison</a>.
        </p>
      </header>
      <Comparison rows={comparison} settings={settings} />
      <VehicleCompare
        cars={interactiveCatalogue(cars)}
        settings={settings}
        gallery={gallery}
      />
    </main>
  );
}
