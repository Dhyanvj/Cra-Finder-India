"use client";
import { useRouter } from "next/navigation";
import styles from "./catalog.module.css";
export function TrimSelector({
  selected,
  trims,
}: {
  selected: string;
  trims: { id: string; variant: string }[];
}) {
  const router = useRouter();
  if (trims.length < 2) return null;
  return (
    <div className={styles.variantPicker}>
      <label htmlFor="trim">Variant</label>
      <select
        id="trim"
        value={selected}
        onChange={(e) => router.push(`/cars/${e.target.value}/`)}
      >
        {trims.map(({ id, variant }) => (
          <option key={id} value={id}>
            {variant}
          </option>
        ))}
      </select>
    </div>
  );
}
