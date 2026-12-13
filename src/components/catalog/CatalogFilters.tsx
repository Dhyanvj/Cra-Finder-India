"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Bookmark,
  CircleHelp,
  Fuel,
  Search,
  SlidersHorizontal,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import {
  bodyStyles,
  budgetBands,
  manufacturer,
  photosFor,
  type Photo,
} from "@/domain/catalogue";
import {
  catalogueMatches,
  cataloguePageSize,
  defaultFilters,
  initialCatalogueFilters,
  sorts,
  vehiclePrice,
  type CatalogueFilters,
  type FilterKey,
} from "@/domain/catalogue-filters";
import type { Car, Settings } from "@/domain/schemas";
import { lakhPrice } from "@/lib/format";
import { useVehicleGallery } from "@/lib/use-vehicle-gallery";
import { VehicleCard } from "./VehicleCard";
import { useShortlist } from "./Shortlist";
import styles from "./filters.module.css";
import catalogStyles from "./catalog.module.css";

const categories = [
  { id: "", label: "All" },
  { id: "P", label: "Petrol", icon: Fuel },
  { id: "H", label: "Strong hybrid", icon: Workflow },
  { id: "E", label: "Electric", icon: Zap },
  { id: "M", label: "Mild hybrid" },
] as const;

function subscribeToUrl(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}
const options = (values: readonly string[]) =>
  values.map((value) => [value, value] as const);
const thresholds = (list: number[], unit: string) =>
  list.map((number) => [String(number), `${number} ${unit} or more`] as const);
type SelectKey = Exclude<FilterKey, "saved" | "query" | "minimum" | "maximum">;

export function CatalogFilters({
  cars,
  settings,
  initialPhotos,
}: {
  cars: Car[];
  settings: Settings;
  initialPhotos: Photo[];
}) {
  const search = useSyncExternalStore(
    subscribeToUrl,
    () => window.location.search,
    () => "",
  );
  const [changes, setChanges] = useState<Partial<CatalogueFilters>>({});
  const [visible, setVisible] = useState(cataloguePageSize);
  const [drawerUsed, setDrawerUsed] = useState(false);
  const saved = useShortlist();
  const photos = useVehicleGallery(
    Boolean(search) ||
      Object.keys(changes).length > 0 ||
      visible > cataloguePageSize,
    initialPhotos,
  );
  const filters = useMemo(
    () => ({ ...initialCatalogueFilters(search), ...changes }),
    [search, changes],
  );
  const matches = useMemo(
    () => catalogueMatches(cars, settings, filters, saved),
    [cars, settings, filters, saved],
  );
  const byId = useMemo(
    () => new Map(cars.map((car) => [car.id, photosFor(car, photos)])),
    [cars, photos],
  );
  const makes = useMemo(
    () =>
      [
        ...new Set(
          cars.map((car) => manufacturer(car.model, car.specifications)),
        ),
      ].sort(),
    [cars],
  );
  const models = new Map(
    cars
      .filter(
        (car) =>
          !filters.make ||
          manufacturer(car.model, car.specifications) === filters.make,
      )
      .map((car) => [car.modelId ?? car.model, car.model]),
  );
  const maxPrice = Math.max(
    10,
    ...cars.map((car) => Math.ceil(vehiclePrice(car, settings, filters.basis))),
  );
  const advanced = useRef<HTMLDialogElement>(null);
  const advancedButton = useRef<HTMLButtonElement>(null);

  function change<K extends FilterKey>(key: K, value: CatalogueFilters[K]) {
    setChanges((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "make" ? { model: "" } : {}),
    }));
    setVisible(cataloguePageSize);
  }
  function clear() {
    setChanges(defaultFilters);
    setVisible(cataloguePageSize);
  }
  function choose(
    key: SelectKey,
    label: string,
    list: readonly (readonly [string, string])[],
  ) {
    return (
      <div className={styles.field}>
        <label htmlFor={`car-filter-${key}`}>{label}</label>
        <select
          id={`car-filter-${key}`}
          value={filters[key]}
          onChange={(event) => change(key, event.target.value)}
        >
          {list.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </div>
    );
  }
  const chips: { key: FilterKey; text: string }[] = [];
  if (filters.query.trim())
    chips.push({ key: "query", text: filters.query.trim() });
  if (filters.make) chips.push({ key: "make", text: filters.make });
  if (filters.model)
    chips.push({
      key: "model",
      text: models.get(filters.model) ?? filters.model,
    });
  if (filters.fuel)
    chips.push({
      key: "fuel",
      text:
        categories.find(({ id }) => id === filters.fuel)?.label ?? filters.fuel,
    });
  if (filters.basis === "ex") chips.push({ key: "basis", text: "Ex-showroom" });
  if (filters.band)
    chips.push({
      key: "band",
      text:
        budgetBands.find(({ id }) => id === filters.band)?.label ??
        filters.band,
    });
  if (filters.minimum)
    chips.push({
      key: "minimum",
      text: `From ${lakhPrice(Number(filters.minimum))}`,
    });
  if (filters.maximum)
    chips.push({
      key: "maximum",
      text: `Up to ${lakhPrice(Number(filters.maximum))}`,
    });
  if (filters.body)
    chips.push({
      key: "body",
      text:
        filters.body === "Unknown" ? "Body style unspecified" : filters.body,
    });
  if (filters.seats)
    chips.push({ key: "seats", text: `${filters.seats} seats` });
  if (filters.transmission)
    chips.push({
      key: "transmission",
      text:
        filters.transmission === "Unknown"
          ? "Transmission unspecified"
          : filters.transmission,
    });
  if (filters.engine)
    chips.push({ key: "engine", text: `${filters.engine}+ cc` });
  if (filters.power) chips.push({ key: "power", text: `${filters.power}+ kW` });
  if (filters.safety)
    chips.push({ key: "safety", text: `${filters.safety}+ verified stars` });
  if (filters.range)
    chips.push({ key: "range", text: `${filters.range}+ km EV range` });
  if (filters.battery)
    chips.push({ key: "battery", text: `${filters.battery}+ kWh battery` });
  if (filters.saved) chips.push({ key: "saved", text: "Saved vehicles" });

  return (
    <>
      <section className={styles.console} aria-label="Catalogue filters">
        <div className={styles.tools}>
          <div className={styles.search}>
            <label htmlFor="car-search">Search models, makes or trims</label>
            <div>
              <Search size={20} aria-hidden="true" />
              <input
                id="car-search"
                type="search"
                placeholder="Search by name or trim"
                value={filters.query}
                onChange={(event) => change("query", event.target.value)}
              />
            </div>
          </div>
          <button
            ref={advancedButton}
            className="button button-outline"
            type="button"
            onClick={() => {
              setDrawerUsed(true);
              advanced.current?.showModal();
            }}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            Advanced filters
          </button>
          <button
            className="button button-outline"
            type="button"
            aria-pressed={filters.saved}
            onClick={() => change("saved", !filters.saved)}
          >
            <Bookmark size={17} aria-hidden="true" />
            Saved vehicles {saved.length ? `(${saved.length})` : ""}
          </button>
        </div>
        <fieldset className={styles.segment}>
          <legend>Powertrain</legend>
          {categories.map((category) => {
            const Icon = "icon" in category ? category.icon : null;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={filters.fuel === category.id}
                onClick={() => change("fuel", category.id)}
              >
                {Icon && <Icon size={16} aria-hidden="true" />}
                {category.label}
              </button>
            );
          })}
        </fieldset>
        <div className={styles.quick}>
          {choose("make", "Make", [["", "All makes"], ...options(makes)])}
          {choose("body", "Body style", [
            ["", "All body styles"],
            ...options(bodyStyles),
            ["Unknown", "Unspecified"],
          ])}
          {choose("basis", "Price basis", [
            ["on", "On-road estimate"],
            ["ex", "Ex-showroom"],
          ])}
          {choose("band", "Price band", [
            ["", "All prices"],
            ...budgetBands.map(({ id, label }) => [id, label] as const),
          ])}
        </div>
        <dialog
          ref={advanced}
          className={styles.drawer}
          aria-labelledby="advanced-heading"
          onClose={() => advancedButton.current?.focus()}
        >
          <div className={styles.drawerHeader}>
            <div>
              <p className="kicker">Explore cars</p>
              <h2 id="advanced-heading">Advanced filters</h2>
            </div>
            <button
              type="button"
              autoFocus
              className="button button-outline"
              aria-label="Close filters"
              onClick={() => advanced.current?.close()}
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          {drawerUsed && (
            <>
              <p className={styles.note}>
                Specification filters match records with a supported value.
                Range and battery filters only match EVs.
              </p>
              <div className={styles.advancedGrid}>
                {choose("model", "Model", [
                  ["", "All models"],
                  ...[...models].sort((a, b) => a[1].localeCompare(b[1])),
                ])}
                {choose("seats", "Seats", [
                  ["", "Any seating"],
                  ...options(["2", "4", "5", "6", "7", "8"]),
                ])}
                {choose("transmission", "Transmission", [
                  ["", "Any transmission"],
                  ["Automatic", "Automatic"],
                  ["Manual", "Manual"],
                  ["Unknown", "Unspecified"],
                ])}
                {choose("engine", "Engine capacity", [
                  ["", "Any capacity"],
                  ...thresholds([1000, 1500, 2000, 2500, 3000], "cc"),
                ])}
                {choose("power", "Published power", [
                  ["", "Any rated power"],
                  ...thresholds([60, 100, 150, 200, 300], "kW"),
                ])}
                {choose("safety", "Verified safety stars", [
                  ["", "Any rating"],
                  ...thresholds([3, 4, 5], "stars"),
                ])}
                {choose("range", "Official EV range", [
                  ["", "Any range"],
                  ...thresholds([200, 300, 400, 500, 600], "km"),
                ])}
                {choose("battery", "Battery capacity", [
                  ["", "Any battery"],
                  ...thresholds([25, 40, 55, 70, 90], "kWh"),
                ])}
              </div>
              <div className={styles.priceControl}>
                <h3>Custom price range</h3>
                <p>Inclusive limits in ₹ lakh on the selected price basis.</p>
                <div className={styles.advancedGrid}>
                  {(["minimum", "maximum"] as const).map((bound) => (
                    <div className={styles.field} key={bound}>
                      <label htmlFor={`filter-${bound}`}>
                        {bound === "minimum"
                          ? "Minimum price (₹ lakh)"
                          : "Maximum price (₹ lakh)"}
                      </label>
                      <input
                        id={`filter-${bound}`}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        value={filters[bound]}
                        onChange={(event) => change(bound, event.target.value)}
                      />
                    </div>
                  ))}
                </div>
                <label htmlFor="budget-limit">
                  Maximum budget{" "}
                  <output>
                    {lakhPrice(Number(filters.maximum || maxPrice))}
                  </output>
                </label>
                <input
                  id="budget-limit"
                  type="range"
                  min={0}
                  max={maxPrice}
                  step={1}
                  value={Math.min(
                    maxPrice,
                    Number(filters.maximum || maxPrice),
                  )}
                  aria-valuetext={lakhPrice(
                    Number(filters.maximum || maxPrice),
                  )}
                  onChange={(event) => change("maximum", event.target.value)}
                />
                {filters.minimum &&
                  filters.maximum &&
                  Number(filters.minimum) > Number(filters.maximum) && (
                    <p className={styles.note}>
                      The minimum price is higher than the maximum price.
                    </p>
                  )}
              </div>
              <div className={styles.drawerFooter}>
                <button
                  className="button button-outline"
                  type="button"
                  onClick={clear}
                >
                  Reset filters
                </button>
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => advanced.current?.close()}
                >
                  Show {matches.length}{" "}
                  {matches.length === 1 ? "vehicle" : "vehicles"}
                </button>
              </div>
            </>
          )}
        </dialog>
      </section>
      <div className={styles.resultBar}>
        <p role="status">
          <strong>{matches.length}</strong>{" "}
          {matches.length === 1 ? "variant" : "variants"} · Showing{" "}
          {Math.min(visible, matches.length)}
        </p>
        {choose("sort", "Sort by", Object.entries(sorts))}
      </div>
      {chips.length > 0 && (
        <div className={styles.activeFilters} aria-label="Active filters">
          {chips.map(({ key, text }) => (
            <button
              key={key}
              type="button"
              onClick={() => change(key, defaultFilters[key])}
              aria-label={`Remove filter ${text}`}
            >
              {text}
              <X size={15} aria-hidden="true" />
            </button>
          ))}
          <button type="button" className={styles.clear} onClick={clear}>
            Clear all filters
          </button>
        </div>
      )}
      {!chips.length && (
        <div className={styles.utility}>
          <button type="button" className={styles.clear} onClick={clear}>
            Clear all filters
          </button>
          <details>
            <summary>
              <CircleHelp size={15} aria-hidden="true" /> How filters work
            </summary>
            <p>
              Unknown values appear when no filter requires them. Range is
              measured in kilometres for EVs, mileage in km/l for petrol and
              strong hybrids.
            </p>
          </details>
        </div>
      )}
      {matches.length > 0 ? (
        <section aria-labelledby="vehicle-list-title">
          <h2 id="vehicle-list-title" className="sr-only">
            Matching vehicle variants
          </h2>
          <div className={catalogStyles.grid}>
            {matches.slice(0, visible).map((car) => (
              <VehicleCard
                key={car.id}
                car={car}
                photos={byId.get(car.id)}
                price={vehiclePrice(car, settings, filters.basis)}
                basis={
                  filters.basis === "ex"
                    ? car.specifications?.exShowroomLakh
                      ? "Listed ex-showroom"
                      : "Estimated ex-showroom"
                    : "Ahmedabad on-road estimate"
                }
              />
            ))}
          </div>
        </section>
      ) : (
        <div className={catalogStyles.empty}>
          <h2>No matching variants</h2>
          <p>
            {filters.saved
              ? "Use Save on a vehicle card to add it here, or remove other active filters."
              : "Try a wider budget, a different powertrain or fewer specification filters."}
          </p>
          <button
            className="button button-outline"
            type="button"
            onClick={clear}
          >
            Clear filters
          </button>
        </div>
      )}
      {matches.length > visible && (
        <div className={catalogStyles.more}>
          <button
            className="button button-outline"
            type="button"
            onClick={() => setVisible((count) => count + cataloguePageSize)}
          >
            Show more cars
          </button>
        </div>
      )}
    </>
  );
}
