import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog, photosFor } from "@/lib/car-repository";
import { CarGallery } from "@/components/catalog/CarGallery";
import { ShortlistButton } from "@/components/catalog/Shortlist";
import { verifiedStars } from "@/domain/catalogue-filters";
import {
  specificationGroups,
  specificationLabels,
} from "@/domain/specification-fields";
import { CompareButton } from "@/components/catalog/CompareContext";
import { TrimSelector } from "@/components/catalog/TrimSelector";
import { fuelLabels } from "@/domain/config";
import { exShowroomPrice } from "@/domain/metrics";
import { numeric, lakhPrice, perKm } from "@/lib/format";
import styles from "@/components/catalog/catalog.module.css";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return getCatalog().cars.map(({ id }) => ({ slug: id }));
}
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const car = getCatalog().cars.find(({ id }) => id === slug);
  return car
    ? {
        title: `${car.model} ${car.variant}`,
        description: `Explore ${car.model} ${car.variant}, its Ahmedabad price estimate, specifications, photos and sources.`,
      }
    : { title: "Vehicle" };
}

const labels: Record<string, string> = {
  ...specificationLabels,
  marketStatus: "Market listing",
  exShowroomLakh: "Ex-showroom price",
  onRoadLakh: "Ahmedabad price estimate",
  officialEfficiency: "Official efficiency",
  testedEfficiency: "Tested efficiency",
  seats: "Seats",
  fuel: "Powertrain",
  bodyStyle: "Body style",
  transmission: "Transmission",
  engineCc: "Engine displacement",
  powerKw: "Power",
  torqueNm: "Torque",
  bootLitres: "Boot space",
  batteryKwh: "Battery capacity",
  charging: "Charging",
  safety: "Safety",
  warranty: "Warranty",
  features: "Features",
  modelYear: "Model year",
};
const value = (number: number | null | undefined, unit: string) =>
  number == null ? "Unavailable" : `${numeric(number)} ${unit}`;

export default async function CarPage({ params }: PageProps) {
  const { slug } = await params;
  const { cars, settings, gallery } = getCatalog();
  const car = cars.find(({ id }) => id === slug);
  if (!car) notFound();
  const spec = car.specifications;
  const archived = car.availabilityStatus === "unavailable";
  const rows = [
    ["Ahmedabad on-road estimate", lakhPrice(car.onRoadLakh)],
    [
      spec?.exShowroomLakh ? "Listed ex-showroom" : "Estimated ex-showroom",
      lakhPrice(exShowroomPrice(car, settings)),
    ],
    ["Seats", String(car.seats)],
    [
      "Verified safety",
      verifiedStars(car) === null
        ? "Unavailable"
        : `${verifiedStars(car)} stars · ${spec?.safety?.programme ?? car.legacySafety?.programme}`,
    ],
    ["Body style", spec?.bodyStyle ?? "Unavailable"],
    ["Transmission", spec?.transmission ?? "Unavailable"],
    [
      car.fuel === "E" ? "Official range" : "Official mileage",
      value(car.officialEfficiency, car.efficiencyUnit),
    ],
    [
      car.fuel === "E" ? "Tested range" : "Tested mileage",
      value(car.testedEfficiency, car.efficiencyUnit),
    ],
    [
      "Baseline energy cost",
      car.baselineCostPerKm === null
        ? "Unavailable"
        : perKm(car.baselineCostPerKm),
    ],
    ...(car.fuel === "E"
      ? [
          [
            "Battery",
            value(
              car.archiveEvidence?.hideBattery ? null : car.batteryKwh,
              "kWh",
            ),
          ],
        ]
      : []),
  ];
  return (
    <main id="main" tabIndex={-1} className="shell">
      <header className="page-heading">
        <Link href="/cars/" prefetch={false}>
          Explore cars
        </Link>
        <h1>{car.model}</h1>
        <p className="lede">
          {car.variant} ·{" "}
          {car.powertrainSubtype
            ? "Petrol · mild hybrid"
            : fuelLabels[car.fuel]}{" "}
          ·{" "}
          {archived
            ? "Archived research record"
            : car.dataStatus === "reviewed expansion"
              ? "Manufacturer listing reviewed"
              : "Original research snapshot"}
        </p>
        <TrimSelector
          selected={car.id}
          trims={cars.filter((entry) =>
            entry.modelId && car.modelId
              ? entry.modelId === car.modelId
              : entry.model === car.model,
          )}
        />
      </header>
      {car.archiveEvidence && (
        <p className="lede">
          {car.archiveEvidence.reason}{" "}
          <a href={car.archiveEvidence.url} target="_blank" rel="noreferrer">
            Market source
          </a>
        </p>
      )}
      <div className={styles.detail}>
        <CarGallery
          key={car.id}
          name={car.model}
          photos={photosFor(car, gallery)}
          priority
        />
        <section className={styles.detailsPanel} aria-labelledby="key-specs">
          <h2 id="key-specs">At a glance</h2>
          <dl className={styles.specs}>
            {rows.map(([name, measure]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{measure}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.panelActions}>
            {!archived && (
              <>
                <CompareButton car={car} />
                <ShortlistButton car={car} />
              </>
            )}
            <Link
              href="/finder/"
              className="button button-primary"
              prefetch={false}
            >
              Find my match
            </Link>
          </div>
          <details className={styles.specDetails}>
            <summary>Specifications and trade-offs</summary>
            {specificationGroups.map(({ name, applies, fields }) => {
              const applicable =
                !applies ||
                (applies === "electric" ? car.fuel === "E" : car.fuel !== "E");
              return (
                <details key={name} className={styles.specGroup}>
                  <summary>{name}</summary>
                  {applicable ? (
                    <dl className={styles.specs}>
                      {fields.map(([field, label, unit]) => {
                        const datum = spec?.[field];
                        const formatted =
                          datum == null
                            ? "Not available"
                            : typeof datum === "boolean"
                              ? datum
                                ? "Yes"
                                : "No"
                              : typeof datum === "number"
                                ? `${numeric(datum)}${unit ? ` ${unit}` : ""}`
                                : datum;
                        return (
                          <div key={field}>
                            <dt>{label}</dt>
                            <dd>{formatted}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  ) : (
                    <p>Not applicable to this powertrain.</p>
                  )}
                </details>
              );
            })}
            {spec?.features.length ? (
              <ul>
                {spec.features.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            <p>
              {car.fuel === "E"
                ? "Check charging access, highway range and route stops."
                : car.fuel === "H"
                  ? "City driving can improve modelled efficiency. It refuels at a petrol station."
                  : "Refuelling is straightforward. Energy cost depends on mileage and petrol price."}
            </p>
            {spec?.testConditions && (
              <p>Test conditions. {spec.testConditions}</p>
            )}
            {car.legacySafety && (
              <p>
                {car.legacySafety.programme} · {car.legacySafety.year} ·{" "}
                {car.legacySafety.stars} stars. Tested trim:{" "}
                {car.legacySafety.testedTrim}. {car.legacySafety.scope}{" "}
                <a href={car.legacySafety.url} target="_blank" rel="noreferrer">
                  Crash-test evidence
                </a>
              </p>
            )}
            {spec?.safety && (
              <p>
                {spec.safety.programme} · {spec.safety.year} ·{" "}
                {spec.safety.stars} stars for applicable trim {spec.safety.trim}
                . See the scope in the source below.
              </p>
            )}
          </details>
          <details className={styles.specDetails}>
            <summary>Sources, dates and estimates</summary>
            <p>
              {car.verifiedAt
                ? `Listing evidence retrieved ${car.verifiedAt}.`
                : "Original research snapshot with unconfirmed exact date and availability."}{" "}
              {spec?.priceDate
                ? `Price evidence retrieved ${spec.priceDate}. `
                : ""}
              {spec?.onRoadBasis === "modelled from ex-showroom"
                ? "The Ahmedabad price uses the catalogue multiplier. "
                : ""}
              Energy-only cost uses baseline efficiency and a home tariff for
              EVs.
            </p>
            {car.notes && <p>{car.notes}</p>}
            <ul>
              {Object.entries(spec?.provenance ?? {}).map(([key, source]) => (
                <li key={key}>
                  <a href={source.url} rel="noreferrer" target="_blank">
                    {labels[key] ?? key}
                  </a>{" "}
                  · {source.organisation ? `${source.organisation}, ` : ""}
                  {source.type} · Accessed {source.retrievedAt}
                  {source.publicationDate
                    ? ` · Published ${source.publicationDate}`
                    : ""}
                  {source.applicability ? ` · ${source.applicability}` : ""}
                  {source.originalValue != null
                    ? ` · Source value ${source.originalValue}${source.originalUnit ? ` ${source.originalUnit}` : ""}`
                    : ""}
                  {source.detail ? ` · ${source.detail}` : ""}
                </li>
              ))}
              {!spec?.provenance.onRoadLakh && car.priceSource && (
                <li>
                  <a href={car.priceSource} rel="noreferrer" target="_blank">
                    Workbook price reference
                  </a>
                </li>
              )}
              {!spec?.provenance.officialEfficiency && car.efficiencySource && (
                <li>
                  <a
                    href={car.efficiencySource}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Workbook efficiency reference
                  </a>
                </li>
              )}
            </ul>
            <Link href="/methodology/" prefetch={false}>
              Calculation methodology
            </Link>
          </details>
        </section>
      </div>
    </main>
  );
}
