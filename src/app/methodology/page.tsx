import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/car-repository";
import { numeric } from "@/lib/format";
import { rules } from "@/domain/config";

export const metadata: Metadata = {
  title: "Methodology and sources",
  description:
    "How Car Finder India filters vehicles, calculates energy and CO₂ estimates, and ranks research variants.",
};

export default function Methodology() {
  const { metadata: catalog, settings, cars, gallery } = getCatalog();
  return (
    <main id="main" tabIndex={-1} className="shell methodology">
      <Link href="/finder/" prefetch={false}>
        Back to the car finder
      </Link>
      <h1>Methodology and sources</h1>
      <p className="intro">
        The finder compares{" "}
        {cars.filter((car) => car.availabilityStatus !== "unavailable").length}{" "}
        active research and reviewed variants. Original workbook records date to
        a {catalog.datasetAsOf} snapshot. Reviewed records link to India
        manufacturer listings and variant-level evidence.
      </p>

      <h2>Which cars enter the comparison?</h2>
      <p>
        We require at least the selected seat count. A six-seat choice accepts
        six seats or more. The default budget range ends at ₹1 crore, with a
        control for higher reviewed price bands. EVs require some home or public
        charging access. For each powertrain, we consider prices from{" "}
        {rules.budgetFloor * 100}% to 100% of your budget. If its band is empty,
        we compare up to {rules.fallbackCount} closest cheaper variants that
        meet the same seat and charging requirements.
      </p>
      <p>
        On-road figures are workbook or reviewed Ahmedabad estimates. The finder
        uses a listed ex-showroom price when sourced. Otherwise, approximate
        ex-showroom price divides the on-road price by{" "}
        {numeric(settings.onRoadFactorPH)} for petrol and strong hybrids and{" "}
        {numeric(settings.onRoadFactorEV)} for EVs. The full-precision price
        determines eligibility. Illustrative prices in the comparison table are
        separate source examples.
      </p>

      <h2>Efficiency, energy and CO₂</h2>
      <ul>
        <li>
          Start with an applicable independent test figure where available.
          Otherwise multiply the official figure by{" "}
          {numeric(settings.realSharePH * 100)}% for petrol or strong hybrids
          and {numeric(settings.realShareEV * 100)}% for EVs.
        </li>
        <li>
          Hybrid mileage multiplies by (1 + {numeric(rules.hybridCityGain)} ×
          city share × traffic factor). EV range multiplies by (1 −{" "}
          {numeric(rules.evHighwayLoss)} × highway share). Petrol stays at its
          baseline. Traffic factors are 0.3 light, 0.6 moderate and 1.0 heavy.
        </li>
        <li>
          Petrol or hybrid energy cost per km is ₹
          {numeric(settings.petrolPrice)} per litre divided by modelled km/L. EV
          energy cost per km is battery size in kWh × tariff ÷ modelled range.
          Tariffs are ₹{numeric(settings.homeTariff)}/kWh at home and ₹
          {numeric(settings.publicTariff)}/kWh at public fast chargers.
        </li>
        <li>
          “Maybe” assumes home charging for scoring. Results can also show the
          public-only cost estimate. Electricity tariffs vary and the model
          excludes charging losses.
        </li>
        <li>
          Annual distance is daily kilometres × {rules.daysPerYear}. Annual
          energy cost is cost per km × annual distance. The ownership estimate
          multiplies that result by the selected 3, 5 or 8 years.
        </li>
        <li>
          For petrol or strong hybrids, estimated exhaust CO₂ in g/km is{" "}
          {numeric(settings.petrolCo2KgPerL * 1000)} g per litre divided by
          modelled km/L. For EVs, estimated grid CO₂ is{" "}
          {numeric(settings.gridCo2KgPerKwh * 1000)} g per kWh × battery size ÷
          modelled range. EV tailpipe CO₂ is zero.
        </li>
      </ul>
      <p>
        {catalog.testedCount} variants have a tested figure and{" "}
        {catalog.missingEfficiencyCount} lack both official and tested
        efficiency. Unavailable mileage or range leaves energy cost and
        use-phase CO₂ unavailable. The CO₂ calculation excludes vehicle and
        battery production and upstream fuel emissions.
      </p>

      <h2>How match scores work</h2>
      <p>
        Your priority carries {numeric(rules.priorityWeight * 100)}%. Each of
        the other four factors carries {numeric(rules.otherWeight * 100)}%. The
        match score adds the five weighted values out of 10. The strongest
        scores win within each powertrain and overall. Ties use workbook order
        and then variant ID.
      </p>
      <p>
        Running-cost score is 10 × the cheapest known cost per km across the
        pooled vehicles ÷ the variant’s cost per km. With missing efficiency,
        scoring uses the average of known scores within the powertrain, then all
        pooled vehicles, then a neutral {rules.defaultCostScore}.
      </p>
      <p>
        Performance and comfort use editorial scores. Reviewed performance
        scores consider the powertrain and available evidence for acceleration
        or torque. Comfort considers seating, cabin space and evidenced
        equipment. Variant pages link the rationale alongside the sources. EV
        comfort loses up to two points for long trips, one point if home
        charging is uncertain or public chargers are few, and one point if home
        charging is unavailable. The minimum is one. Safety uses workbook flags
        or reviewed evidence, otherwise a neutral score. Exact crash-test
        applicability is linked on detail pages where established. The original
        calculator scores and test fixture are retained. Environment uses fixed
        values of {rules.environment.P} for petrol, {rules.environment.H} for
        strong hybrid and {rules.environment.E} for EV.
      </p>

      <h2>Electric vs petrol break-even</h2>
      <p>
        We compare the estimated Ahmedabad on-road gap with annual energy
        savings between the two winning variants. A higher EV purchase price
        divided by positive annual savings gives years to payback. A higher
        purchase price with flat or higher running costs gives no energy
        payback. An initially cheaper EV with higher running costs can lose its
        initial price advantage over time.
      </p>
      <p>
        Energy costs exclude servicing, depreciation, repairs, insurance
        renewal, finance, changing tariffs and resale.
      </p>

      <h2>Dataset and references</h2>
      <p>
        The supplied Excel workbook provides the original variant records,
        assumptions, comparison examples and glossary. The HTML prototype
        provides the form defaults and original scoring order. The supplementary
        PDF adds charging and environmental context to the comparison.
      </p>
      <p>
        Available price and efficiency references appear with each
        recommendation. Some link to broad listings. Links known to point to
        another vehicle are flagged and withheld. The catalog has{" "}
        {gallery.length} licensed model photographs. Where a photo is
        unavailable, results show a neutral illustration.
      </p>
      <Link
        href="/finder/"
        className="button button-primary back"
        prefetch={false}
      >
        Find my car
      </Link>
    </main>
  );
}
