"use client";

import Link from "next/link";
import { CarGallery, VehicleThumbnail } from "../catalog/CarGallery";
import { ShortlistButton } from "../catalog/Shortlist";
import { CompareButton } from "../catalog/CompareContext";
import { MetricChart } from "./MetricChart";
import { photosFor, type Photo } from "@/domain/catalogue";
import type { RefObject } from "react";
import { Trophy } from "lucide-react";
import {
  factorLabels,
  fuelLabels,
  fuels,
  rules,
  type Answers,
} from "@/domain/config";
import { exShowroomPrice } from "@/domain/metrics";
import { buildExplanation } from "@/domain/explain";
import type { Settings } from "@/domain/schemas";
import type { EmptyReason } from "@/domain/eligibility";
import type { RankedCar } from "@/domain/scoring";
import type { Recommendation } from "@/domain/recommend";
import {
  inr,
  lakhPrice,
  numeric,
  oneDecimal,
  perKm,
  rounded,
} from "@/lib/format";
import styles from "./results.module.css";

function SourceLinks({ car }: { car: RankedCar["car"] }) {
  return (
    <details className={styles.details}>
      <summary>Sources and assumptions</summary>
      <ul>
        {(
          [
            ["Price", car.priceSource],
            ["Efficiency", car.efficiencySource],
          ] as const
        ).map(([kind, url]) => (
          <li key={kind}>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer">
                {kind} reference (new tab)
              </a>
            ) : (
              `${kind} reference unavailable or flagged for review.`
            )}
          </li>
        ))}
      </ul>
      <p>
        {car.dataStatus === "reviewed expansion"
          ? "See the detail page for dated variant-level evidence."
          : "Original workbook references may be general listings. Confirm availability and prices independently."}
      </p>
    </details>
  );
}

function ScoreBreakdown({ result }: { result: RankedCar }) {
  return (
    <details className={styles.details}>
      <summary>Score breakdown</summary>
      <table className={styles.scoreRows}>
        <caption className="sr-only">
          Weighted match score for {result.car.model}
        </caption>
        <thead>
          <tr>
            <th scope="col">Factor</th>
            <th scope="col">Score</th>
            <th scope="col">Weight</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {result.breakdown.map(({ factor, score, weight, contribution }) => (
            <tr key={factor}>
              <th scope="row">{factorLabels[factor]}</th>
              <td>{oneDecimal(score)}</td>
              <td>{rounded(weight * 100)}%</td>
              <td>{numeric(contribution)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <label>
        Running-cost score {oneDecimal(result.scores.cost)} / {rules.scoreMax}
        <meter
          className={styles.costBar}
          min={0}
          max={rules.scoreMax}
          value={result.scores.cost}
        />
      </label>
      <p>
        Running-cost scores depend on the cars compared. Performance and comfort
        are judgement-based. Environment scores use fixed values by powertrain.
      </p>
    </details>
  );
}

const unavailable = "Unavailable";

function CarResultCard({
  result,
  answers,
  settings,
  overall,
  alternatives,
  gallery,
}: {
  result: RankedCar;
  answers: Answers;
  settings: Settings;
  overall: boolean;
  alternatives: RankedCar[];
  gallery: Photo[];
}) {
  const { car, metrics } = result;
  const photos = photosFor(car, gallery);
  const explanation = buildExplanation(result, answers, overall);
  const metricRows = [
    {
      label: "Est. Ahmedabad on-road",
      value: lakhPrice(car.onRoadLakh),
      selected: answers.btype === "on",
    },
    {
      label: "Approx. ex-showroom",
      value: lakhPrice(exShowroomPrice(car, settings)),
      selected: answers.btype === "ex",
    },
    {
      label: "Estimated energy cost",
      value:
        metrics.costPerKm === null ? unavailable : perKm(metrics.costPerKm),
    },
    {
      label: `Energy cost over ${answers.years} years`,
      value:
        metrics.ownershipEnergyCost === null
          ? unavailable
          : inr(metrics.ownershipEnergyCost),
    },
    {
      label: car.fuel === "E" ? "Official range" : "Official mileage",
      value:
        car.officialEfficiency === null
          ? unavailable
          : `${numeric(car.officialEfficiency)} ${car.efficiencyUnit}`,
    },
    {
      label: car.fuel === "E" ? "Modelled range" : "Modelled mileage",
      value:
        metrics.efficiency.adjusted === null
          ? unavailable
          : `${numeric(metrics.efficiency.adjusted)} ${car.efficiencyUnit}`,
    },
    {
      label: car.fuel === "E" ? "Estimated grid CO₂" : "Estimated exhaust CO₂",
      value:
        metrics.co2GPerKm === null
          ? unavailable
          : `${rounded(metrics.co2GPerKm)} g/km`,
    },
    {
      label: "Safety evidence",
      value:
        car.legacySafety || car.specifications?.safety
          ? "Crash-test source linked"
          : result.safetySourceFlag
            ? "Workbook flag only (9/10)"
            : "Unverified (neutral 7/10)",
    },
  ];
  return (
    <article className={styles.card} data-fuel={car.fuel} data-winner={overall}>
      <div className={styles.cardHead}>
        <span className={styles.tag}>{fuelLabels[car.fuel]}</span>
        <span className={styles.score}>
          {oneDecimal(result.score)}/10 match
        </span>
      </div>
      <h3>{car.model}</h3>
      <p className={styles.variant}>
        {car.variant} · {car.seats} seats{overall && " · Overall match"}
        {car.availabilityStatus === "unverified" && " · Verify availability"}
      </p>
      {!overall && photos.length > 0 && (
        <CarGallery name={car.model} photos={photos} compact />
      )}

      <dl className={styles.metrics}>
        {metricRows.map(({ label, value, selected }) => (
          <div
            key={label}
            className={selected ? styles.metricSelected : undefined}
          >
            <dt>
              {label}
              {selected && " · budget basis"}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {car.fuel === "E" && (
        <p className={styles.notice}>Tailpipe CO₂: 0 g/km.</p>
      )}
      <p className={styles.fit}>{explanation.summary}</p>
      {explanation.notes.length > 0 && (
        <ul className={styles.notes}>
          {explanation.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      <div className={styles.links}>
        <Link href={`/cars/${car.id}/`} prefetch={false}>
          View vehicle
        </Link>
        <CompareButton car={car} photo={photos[0]} />
        <ShortlistButton car={car} compact />
      </div>
      <ScoreBreakdown result={result} />
      <SourceLinks car={car} />
      {alternatives.length > 0 && (
        <details className={styles.details}>
          <summary>Eligible alternatives</summary>
          <ul>
            {alternatives.map(({ car: alt, score, comparisonPrice }) => {
              const photo = photosFor(alt, gallery)[0];
              return (
                <li key={alt.id} className={styles.alternative}>
                  {photo && <VehicleThumbnail photo={photo} />}
                  <div>
                    <Link href={`/cars/${alt.id}/`} prefetch={false}>
                      {alt.model} {alt.variant}
                    </Link>{" "}
                    · {lakhPrice(comparisonPrice)} · {oneDecimal(score)}/10{" "}
                    <CompareButton car={alt} photo={photo} />
                  </div>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </article>
  );
}

const reasons: Record<EmptyReason, string> = {
  charging:
    "An electric car is excluded when neither home nor public charging is available.",
  seats:
    "The research dataset has no variant of this powertrain with enough seats.",
  budget: "No variant with enough seats fits this budget and price basis.",
  catalog: "This powertrain has no eligible research records.",
};

function BreakEvenCard({ result }: { result: Recommendation }) {
  const value = result.breakEven;
  let text: string;
  switch (value.kind) {
    case "unavailable":
      text = value.reason;
      break;
    case "payback":
      text = `The EV costs about ${inr(value.extra)} more to buy and saves about ${inr(value.annualSaving)} a year in energy. The estimated payback is ${numeric(value.years)} years, ${value.withinHorizon ? "within" : "beyond"} your ${result.answers.years}-year horizon.`;
      break;
    case "no-payback":
      text = `The EV costs about ${inr(value.extra)} more to buy. There is no energy-cost payback at the modelled rates.`;
      break;
    case "no-higher-from-start":
      text =
        value.extra === 0 && value.annualSaving === 0
          ? "The estimates give both picks the same purchase price and energy cost."
          : "The EV purchase price and estimated energy cost are both equal to or below the petrol pick from day one.";
      break;
    case "running-cost-overtakes":
      text =
        value.extra < 0
          ? `The EV costs about ${inr(-value.extra)} less to buy and about ${inr(-value.annualSaving)} more a year in energy.${value.years === null ? "" : ` That uses up the initial saving after about ${numeric(value.years)} years.`}`
          : `The estimated purchase prices are equal. The EV costs about ${inr(-value.annualSaving)} more a year in energy.`;
      break;
  }
  return (
    <aside className={styles.breakEven} aria-labelledby="break-even-heading">
      <h3 id="break-even-heading">Electric vs petrol break-even</h3>
      <p>{text}</p>
      {(value.kind === "payback" || value.kind === "running-cost-overtakes") &&
        value.years !== null &&
        value.years > 0 && (
          <MetricChart
            title={
              value.kind === "payback"
                ? "Payback timeline"
                : "Time until running cost offsets purchase savings"
            }
            rows={[
              { label: "Estimated crossover", value: value.years },
              { label: "Planned ownership", value: result.answers.years },
            ]}
            format={(amount) => `${numeric(amount)} years`}
          />
        )}
      <p>
        Uses estimated Ahmedabad on-road prices and energy for{" "}
        {rounded(result.annualKm)} km/year. Excludes servicing, insurance
        renewals, finance and resale.
      </p>
    </aside>
  );
}

function resultRows(
  result: Recommendation,
  metric: "annualEnergyCost" | "ownershipEnergyCost" | "co2GPerKm",
) {
  return fuels.map((fuel) => ({
    label: fuelLabels[fuel],
    value: result.winners[fuel]?.metrics[metric] ?? null,
  }));
}

export function ResultsRegion({
  result,
  stale,
  onEdit,
  settings,
  gallery,
  headingRef,
}: {
  result: Recommendation | null;
  stale: boolean;
  onEdit: () => void;
  settings: Settings;
  gallery: Photo[];
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const overall = result?.overall;
  const resultSummary = result
    ? overall
      ? `${Object.values(result.winners).filter(Boolean).length} recommendations. Overall match: ${overall.car.model}.`
      : "No matches within your answers."
    : stale
      ? "Answers changed. Run the finder again to update recommendations."
      : "";
  return (
    <section
      id="results"
      className={result || stale ? styles.results : undefined}
      aria-label="Finder results"
    >
      <p className="sr-only" role="status" aria-atomic="true">
        {resultSummary}
      </p>
      {stale && (
        <div className={styles.empty}>
          <h2>Answers updated</h2>
          <p>
            Review and submit your updated profile to see new recommendations.
          </p>
        </div>
      )}
      {result && (
        <>
          <h2 ref={headingRef} tabIndex={-1}>
            Your recommendations
          </h2>
          {overall ? (
            <div className={styles.winner}>
              <CarGallery
                key={overall.car.id}
                name={overall.car.model}
                photos={photosFor(overall.car, gallery)}
              />
              <div className={styles.matchCopy}>
                <span className={styles.winnerLabel}>
                  <Trophy size={18} aria-hidden="true" /> Overall match ·{" "}
                  {fuelLabels[overall.car.fuel]}
                </span>
                <h3>{overall.car.model}</h3>
                <p>
                  {overall.car.variant} · {overall.car.seats} seats
                  {overall.car.availabilityStatus === "unverified" &&
                    " · Verify availability"}
                </p>
                <p className={styles.matchScore}>
                  {oneDecimal(overall.score)} / 10 <small>weighted match</small>
                </p>
                <p>
                  {lakhPrice(overall.comparisonPrice)} ·{" "}
                  {result.answers.btype === "on"
                    ? "Ahmedabad on-road estimate"
                    : "Ex-showroom budget basis"}
                </p>
                <p>
                  {overall.metrics.costPerKm === null
                    ? "Energy cost unavailable"
                    : `${perKm(overall.metrics.costPerKm)} estimated energy`}{" "}
                  ·{" "}
                  {overall.metrics.efficiency.adjusted === null
                    ? "Efficiency unavailable"
                    : `${numeric(overall.metrics.efficiency.adjusted)} ${overall.car.efficiencyUnit} modelled`}
                </p>
                <p>
                  Highest weighted score across {result.count} eligible
                  variants. {factorLabels[result.answers.prio]} carries{" "}
                  {rules.priorityWeight * 100}% of the score.
                </p>
                <div className={styles.matchActions}>
                  <Link
                    className="button button-primary"
                    href={`/cars/${overall.car.id}/`}
                    prefetch={false}
                  >
                    Explore this car
                  </Link>
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={onEdit}
                  >
                    Edit answers
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.empty}>
              <h3>No matches for these answers</h3>
              <p>
                {fuels.some(
                  (fuel) => result.pools[fuel].emptyReason === "budget",
                )
                  ? "Try raising your budget or checking the price basis."
                  : "Review the category details below."}{" "}
                Keep your required seats and available charging in mind.
              </p>
              <button
                className="button button-outline"
                type="button"
                onClick={onEdit}
              >
                Edit answers
              </button>
            </div>
          )}
          <div className={styles.grid}>
            {fuels.map((fuel) => {
              const item = result.winners[fuel];
              const reason = result.pools[fuel].emptyReason;
              return item ? (
                <CarResultCard
                  key={item.car.id}
                  result={item}
                  answers={result.answers}
                  settings={settings}
                  overall={item.car.id === overall?.car.id}
                  gallery={gallery}
                  alternatives={result.candidates
                    .filter(
                      (candidate) =>
                        candidate.car.fuel === fuel &&
                        candidate.car.id !== item.car.id,
                    )
                    .sort(
                      (a, b) =>
                        b.score - a.score || a.car.sourceRow - b.car.sourceRow,
                    )
                    .slice(0, 3)}
                />
              ) : (
                <article key={fuel} className={styles.card} data-fuel={fuel}>
                  <h3>{fuelLabels[fuel]}</h3>
                  <p>{reason && reasons[reason]}</p>
                </article>
              );
            })}
          </div>
          {overall && (
            <section
              className={styles.charts}
              aria-label="Estimated energy and emissions charts"
            >
              <MetricChart
                title="Annual energy only"
                rows={resultRows(result, "annualEnergyCost")}
                format={inr}
              />
              <MetricChart
                title={`Energy over ${result.answers.years} years`}
                rows={resultRows(result, "ownershipEnergyCost")}
                format={inr}
              />
              <MetricChart
                title="Use-phase CO₂"
                rows={resultRows(result, "co2GPerKm")}
                format={(value) => `${rounded(value)} g/km`}
              />
            </section>
          )}
          <BreakEvenCard result={result} />
          <p className={styles.notice}>
            Estimates use a research snapshot and assume driving 365 days a
            year. Energy costs cover petrol or electricity only. CO₂ covers
            exhaust or grid electricity during use.{" "}
            <Link href="/methodology/" prefetch={false}>
              Read the calculation methodology
            </Link>
            .
          </p>
        </>
      )}
    </section>
  );
}
