"use client";

import Link from "next/link";
import { useState } from "react";
import { CarGallery, VehicleThumbnail } from "./CarGallery";
import { ShortlistButton } from "./Shortlist";
import { photosFor } from "@/domain/catalogue";
import { verifiedStars } from "@/domain/catalogue-filters";
import { useCompare } from "./CompareContext";
import { fuelLabels } from "@/domain/config";
import { exShowroomPrice } from "@/domain/metrics";
import type { Car, Settings } from "@/domain/schemas";
import { lakhPrice, numeric, perKm, rounded } from "@/lib/format";
import { useVehicleGallery } from "@/lib/use-vehicle-gallery";
import styles from "./catalog.module.css";

const value = (amount: number | null | undefined, unit: string) =>
  amount == null ? "Unavailable" : `${numeric(amount)} ${unit}`;
export function VehicleCompare({
  cars,
  settings,
}: {
  cars: Car[];
  settings: Settings;
}) {
  const { selection, toggle, clear } = useCompare();
  const [choice, setChoice] = useState("");
  const [term, setTerm] = useState("");
  const [basis, setBasis] = useState<"on" | "ex">("on");
  const gallery = useVehicleGallery(Boolean(choice) || selection.length > 0);
  const selected = selection.flatMap(
    ({ id }) => cars.find((car) => car.id === id) ?? [],
  );
  const options = cars
    .filter(
      (car) =>
        !selected.some(({ id }) => id === car.id) &&
        `${car.model} ${car.variant}`
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
    )
    .sort((a, b) => a.model.localeCompare(b.model));
  const chosen = options.find(({ id }) => id === choice);
  const chosenPhoto = chosen && photosFor(chosen, gallery)[0];
  const rows: {
    name: string;
    read: (car: Car) => string;
  }[] = [
    {
      name: "Powertrain",
      read: (car) =>
        car.powertrainSubtype ? "Petrol · mild hybrid" : fuelLabels[car.fuel],
    },
    {
      name: basis === "on" ? "Ahmedabad on-road estimate" : "Ex-showroom price",
      read: (car) =>
        basis === "on"
          ? lakhPrice(car.onRoadLakh)
          : `${lakhPrice(exShowroomPrice(car, settings))} · ${car.specifications?.exShowroomLakh ? "listed" : "estimate"}`,
    },
    { name: "Seats", read: (car) => String(car.seats) },
    {
      name: "Verified safety rating",
      read: (car) => {
        const rating = verifiedStars(car);
        return rating === null
          ? "Unavailable"
          : `${rating} stars · ${car.specifications?.safety?.programme ?? car.legacySafety?.programme}`;
      },
    },
    {
      name: "Published power",
      read: (car) => value(car.specifications?.powerKw, "kW"),
    },
    {
      name: "Engine displacement",
      read: (car) =>
        car.fuel === "E"
          ? "Not applicable"
          : value(car.specifications?.engineCc, "cc"),
    },
    {
      name: "Boot space",
      read: (car) => value(car.specifications?.bootLitres, "L"),
    },
    {
      name: "Body style",
      read: (car) => car.specifications?.bodyStyle ?? "Unavailable",
    },
    {
      name: "Transmission",
      read: (car) => car.specifications?.transmission ?? "Unavailable",
    },
    {
      name: "Official petrol mileage",
      read: (car) =>
        car.fuel === "E"
          ? "Not applicable"
          : value(car.officialEfficiency, "km/l"),
    },
    {
      name: "Official electric range",
      read: (car) =>
        car.fuel !== "E"
          ? "Not applicable"
          : value(car.officialEfficiency, "km/charge"),
    },
    {
      name: "Baseline energy cost",
      read: (car) =>
        car.baselineCostPerKm === null
          ? "Unavailable"
          : perKm(car.baselineCostPerKm),
    },
    {
      name: "Baseline use-phase CO₂",
      read: (car) =>
        car.baselineCo2GPerKm === null
          ? "Unavailable"
          : `${rounded(car.baselineCo2GPerKm)} g/km`,
    },
    {
      name: "Battery capacity",
      read: (car) =>
        car.fuel !== "E" ? "Not applicable" : value(car.batteryKwh, "kWh"),
    },
    {
      name: "Record status",
      read: (car) =>
        car.dataStatus === "reviewed expansion"
          ? "Manufacturer listing reviewed"
          : "Original research snapshot",
    },
  ];
  return (
    <section
      className="section"
      id="vehicle-compare"
      aria-labelledby="vehicle-compare-heading"
    >
      <div className="section-heading">
        <h2 id="vehicle-compare-heading">Compare vehicles</h2>
        <p>
          Choose up to three variants. Energy uses baseline efficiency and home
          charging for EVs. CO₂ includes grid emissions for EVs.
        </p>
      </div>
      <div className={styles.compareControls}>
        <div className={styles.compareSearch}>
          <label htmlFor="compare-search">Find a model or trim</label>
          <input
            id="compare-search"
            type="search"
            value={term}
            placeholder="e.g. Camry or Creta"
            onChange={(event) => {
              setTerm(event.target.value);
              setChoice("");
            }}
          />
        </div>
        <div className={styles.tablePicker}>
          <label htmlFor="compare-car">Add vehicle</label>
          <select
            id="compare-car"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
          >
            <option value="">Choose a vehicle</option>
            {options.map((car) => (
              <option key={car.id} value={car.id}>
                {car.model} · {car.variant}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="button button-primary"
            disabled={!chosen || selected.length === 3}
            onClick={() => {
              if (chosen) {
                toggle(chosen, chosenPhoto);
                setChoice("");
                setTerm("");
              }
            }}
          >
            Add
          </button>
          <label htmlFor="compare-price">Price basis</label>
          <select
            id="compare-price"
            value={basis}
            onChange={(e) => setBasis(e.target.value as typeof basis)}
          >
            <option value="on">Ahmedabad on-road</option>
            <option value="ex">Ex-showroom</option>
          </select>
          {selected.length > 0 && (
            <button
              type="button"
              className="button button-outline"
              onClick={clear}
            >
              Clear comparison
            </button>
          )}
        </div>
        {chosen && chosenPhoto && (
          <div
            className={styles.choicePreview}
            role="group"
            aria-label="Vehicle preview"
          >
            <VehicleThumbnail photo={chosenPhoto} />
            <span>
              {chosen.model} · {chosen.variant}
            </span>
          </div>
        )}
      </div>
      {selected.length ? (
        <>
          <div
            className={styles.compareVisuals}
            aria-label="Selected vehicle photos"
          >
            {selected.map((car) => (
              <section key={car.id} aria-label={`${car.model} ${car.variant}`}>
                <h3>{car.model}</h3>
                <p>{car.variant}</p>
                <CarGallery
                  photos={photosFor(car, gallery)}
                  name={`${car.model} ${car.variant}`}
                  compact
                />
                <ShortlistButton car={car} />
              </section>
            ))}
          </div>
          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="Scrollable side-by-side vehicle comparison"
          >
            <table className={styles.compareTable}>
              <caption className="sr-only">Selected vehicle comparison</caption>
              <thead>
                <tr>
                  <th scope="col">Specification</th>
                  {selected.map((car) => (
                    <th scope="col" key={car.id}>
                      <Link href={`/cars/${car.id}/`} prefetch={false}>
                        {car.model}
                      </Link>
                      <p>{car.variant}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ name, read }) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {selected.map((car) => (
                      <td key={car.id}>{read(car)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className={`${styles.empty} ${styles.compareEmpty}`}>
          <h3>Choose your first vehicle</h3>
          <p>Select a vehicle above or add one while browsing the catalogue.</p>
          <Link href="/cars/" prefetch={false}>
            Explore cars
          </Link>
        </div>
      )}
    </section>
  );
}
