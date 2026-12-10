import styles from "./results.module.css";

export function MetricChart({
  title,
  rows,
  format,
  max: provided,
}: {
  title: string;
  rows: { label: string; value: number | null }[];
  format: (value: number) => string;
  max?: number;
}) {
  const max = provided ?? Math.max(1, ...rows.map(({ value }) => value ?? 0));
  return (
    <figure className={styles.chart}>
      <figcaption>{title}</figcaption>
      <ul>
        {rows.map(({ label, value }) => (
          <li key={label}>
            <div>
              <span>{label}</span>
              <b>{value === null ? "Unavailable" : format(value)}</b>
            </div>
            {value !== null && (
              <meter min={0} max={max} value={value} aria-hidden="true" />
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}
