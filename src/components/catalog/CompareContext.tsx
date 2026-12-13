"use client";

import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Scale, X } from "lucide-react";
import { photosFor, type Photo } from "@/domain/catalogue";
import { useVehicleGallery } from "@/lib/use-vehicle-gallery";
import { VehicleThumbnail } from "./CarGallery";
import styles from "./catalog.module.css";

type Vehicle = { id: string; model: string; variant?: string };
type Selection = Vehicle & { photo?: Photo };
type CompareState = {
  selection: Selection[];
  toggle: (car: Vehicle, photo?: Photo) => void;
  clear: () => void;
};
const CompareContext = createContext<CompareState | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection[]>([]);
  const [status, setStatus] = useState("");
  const gallery = useVehicleGallery(selection.some(({ photo }) => !photo));
  function toggle(car: Vehicle, photo?: Photo) {
    if (selection.some(({ id }) => id === car.id)) {
      setSelection((list) => list.filter(({ id }) => id !== car.id));
      setStatus(`${car.model} removed from comparison.`);
    } else if (selection.length < 3) {
      setSelection((list) => [
        ...list,
        { id: car.id, model: car.model, variant: car.variant, photo },
      ]);
      setStatus(`${car.model} added to comparison.`);
    } else
      setStatus("Comparison is full. Remove a vehicle before adding another.");
  }
  function clear() {
    setSelection([]);
    setStatus("Comparison cleared.");
  }
  return (
    <CompareContext value={{ selection, toggle, clear }}>
      {children}
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
      {selection.length > 0 && (
        <aside className={styles.tray} aria-label="Comparison tray">
          <span>
            <Scale size={17} aria-hidden="true" /> {selection.length}/3 selected
          </span>
          <ul>
            {selection.map((car) => {
              const photo = car.photo ?? photosFor(car, gallery)[0];
              return (
                <li key={car.id}>
                  <button
                    type="button"
                    className={styles.trayRemove}
                    aria-label={`Remove ${car.model}${selection.filter((item) => item.model === car.model).length > 1 ? ` ${car.variant}` : ""} from comparison`}
                    onClick={() => toggle(car)}
                  >
                    {photo && <VehicleThumbnail photo={photo} />}
                    {car.model}
                    {selection.filter((item) => item.model === car.model)
                      .length > 1
                      ? ` · ${car.variant}`
                      : ""}
                    <X size={14} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          <Link
            href="/compare/#vehicle-compare"
            className="button button-primary"
            prefetch={false}
          >
            Compare
          </Link>
        </aside>
      )}
    </CompareContext>
  );
}

export function useCompare() {
  const value = useContext(CompareContext);
  if (!value) throw new Error("Comparison controls require CompareProvider");
  return value;
}

export function CompareButton({ car, photo }: { car: Vehicle; photo?: Photo }) {
  const { selection, toggle } = useCompare();
  const selected = selection.some(({ id }) => id === car.id);
  return (
    <button
      type="button"
      className="button button-outline"
      aria-label={`${selected ? "Added to compare" : "Compare"} ${car.model}${car.variant ? ` ${car.variant}` : ""}`}
      aria-pressed={selected}
      onClick={() => toggle(car, photo)}
    >
      {selected ? "Added to compare" : "Compare"}
    </button>
  );
}
