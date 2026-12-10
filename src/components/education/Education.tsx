import Link from "next/link";
import { Fuel, Workflow, Zap } from "lucide-react";
import type { ComparisonRow, GlossaryEntry, Settings } from "@/domain/schemas";
import { numeric } from "@/lib/format";
import styles from "./education.module.css";

const powertrains = [
  {
    fuel: "P",
    title: "Petrol",
    Icon: Fuel,
    description:
      "A petrol engine drives the wheels. You refill the tank at a fuel pump.",
    strengths: [
      "Typically lower purchase price",
      "Quick refuelling and a broad choice of models",
    ],
    tradeoffs: [
      "Typically higher fuel cost per kilometre",
      "Exhaust emissions and regular oil changes",
    ],
  },
  {
    fuel: "H",
    title: "Strong hybrid",
    Icon: Workflow,
    description:
      "A petrol engine works with an electric motor and a small battery. It recharges while driving and braking and can move on electric power alone at low speeds.",
    strengths: [
      "Typically better mileage in city traffic",
      "Refuels at a pump and needs no plug",
    ],
    tradeoffs: [
      "Can cost more than a similar petrol car",
      "Still burns petrol and has both an engine and an electric system",
    ],
  },
  {
    fuel: "E",
    title: "Electric",
    Icon: Zap,
    description:
      "A rechargeable battery powers an electric motor. Plug in at home or at a public charger.",
    strengths: [
      "Home charging can lower energy costs",
      "Quiet drive, immediate torque and zero tailpipe CO₂",
      "Fewer moving parts and no engine oil changes",
    ],
    tradeoffs: [
      "Purchase price can be higher than a similar petrol car",
      "Charging access and highway range need planning",
      "Battery production and grid electricity contribute to emissions",
    ],
  },
] as const;

const pdfRows: ComparisonRow[] = [
  {
    factor: "How it works",
    P: "Petrol engine drives the wheels.",
    H: "Petrol engine and electric motor. Recharges while driving and braking.",
    E: "Battery powers an electric motor. Plug in to recharge.",
  },
  {
    factor: "Illustrative vehicle",
    P: "Maruti Dzire VXi AMT, 1.2 L, 80 bhp.",
    H: "Maruti Victoris VXI Strong Hybrid, 1.5 L, e-CVT.",
    E: "Tata Tiago EV, 19.2 or 24 kWh. The catalog includes the 24 kWh trim.",
  },
  {
    factor: "Home charger needed?",
    P: "No.",
    H: "No for the strong hybrids in this guide.",
    E: "Strongly recommended. Public-only charging depends on access and routes.",
  },
  {
    factor: "Tailpipe emissions",
    P: "CO₂ from burning petrol.",
    H: "CO₂ when the engine burns petrol. It can use less fuel in city traffic.",
    E: "Zero tailpipe emissions.",
  },
  {
    factor: "Environmental caveat",
    P: "Burning petrol produces CO₂. Fuel production also has an impact.",
    H: "Still burns petrol and uses a battery.",
    E: "Battery production and the electricity mix affect total emissions.",
  },
];

export function Education({ glossary }: { glossary: GlossaryEntry[] }) {
  const flows = {
    P: ["Fuel tank", "Engine", "Wheels"],
    H: ["Petrol + battery", "Engine + motor", "Wheels"],
    E: ["Battery", "Electric motor", "Wheels"],
  };
  const everyday = {
    P: "Useful for occasional driving or routes with easy access to petrol.",
    H: "Consider it for busy city commutes when you can’t plug in at home.",
    E: "Consider it for a regular commute with dependable charging.",
  };
  return (
    <section className="section" id="learn" aria-labelledby="learn-heading">
      <div className="section-heading">
        <p className="kicker">Powertrain guide</p>
        <h2 id="learn-heading">Three ways to drive.</h2>
        <p>
          Start with the way you refuel, where you drive and whether you can
          plug in.
        </p>
      </div>
      <div className={styles.cards}>
        {powertrains.map(
          ({ fuel, title, Icon, description, strengths, tradeoffs }) => (
            <article key={fuel} className={styles.type} data-fuel={fuel}>
              <span className={styles.typeIcon}>
                <Icon size={22} aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <ol className={styles.flow} aria-label={`${title} energy flow`}>
                {flows[fuel].map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p>{everyday[fuel]}</p>
              <details>
                <summary>How it works and trade-offs</summary>
                <p>{description}</p>
                <h4>Advantages</h4>
                <ul>
                  {strengths.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <h4>Trade-offs</h4>
                <ul>
                  {tradeoffs.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
            </article>
          ),
        )}
      </div>
      <details className={styles.glossary} id="glossary">
        <summary>Car-buying glossary</summary>
        <dl>
          {glossary.map(({ term, meaning }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>
                {term === "kWh"
                  ? "Kilowatt-hour, a unit of energy. A bigger battery can store more energy. Driving range also depends on efficiency and conditions."
                  : term === "Mild hybrid"
                    ? `${meaning} This guide groups mild hybrids with petrol cars.`
                    : meaning}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}

function qualifyComparison(row: ComparisonRow): ComparisonRow {
  if (row.factor === "Purchase price")
    return {
      factor: "Example ex-showroom prices",
      P: `${row.P.replace(/^Lowest \(/, "").replace(/\)$/, "")}.`,
      H: `${row.H.replace(/^Higher \(/, "").replace(/\)$/, "")}.`,
      E: `${row.E.replace(/^Highest for the size \(/, "").replace(/\)$/, "")}.`,
    };
  if (row.factor === "Refuelling")
    return {
      ...row,
      E: "Tiago EV example: about 26 min from 20–80% on a fast charger under suitable conditions, or overnight at home. Times vary.",
    };
  if (row.factor === "Real-world efficiency")
    return {
      ...row,
      E: `${row.E}. Motorway speeds and air conditioning can reduce range further.`,
    };
  return row;
}

export function Comparison({
  rows,
  settings,
}: {
  rows: ComparisonRow[];
  settings: Settings;
}) {
  const comparison = [...rows.map(qualifyComparison), ...pdfRows];
  const summary = [
    {
      fuel: "P",
      title: "Petrol",
      Icon: Fuel,
      cost: "About ₹7/km",
      costMax: 7,
      efficiency: "25.7 km/l official",
      time: "Around 5 min at a pump",
      practical: "Infrequent driving and quick refuelling",
      co2: "90–165 g/km exhaust",
    },
    {
      fuel: "H",
      title: "Strong hybrid",
      Icon: Workflow,
      cost: "About ₹5–7/km",
      costMax: 7,
      efficiency: "28.65 km/l official",
      time: "Around 5 min at a pump",
      practical: "City traffic without plugging in",
      co2: "80–160 g/km exhaust",
    },
    {
      fuel: "E",
      title: "Electric",
      Icon: Zap,
      cost: "About ₹0.40–0.50/km at home",
      costMax: 0.5,
      efficiency: "226–285 km per charge official",
      time: "Around 26 min, 20–80% illustrative",
      practical: "Reliable charging and predictable trips",
      co2: "About 80 g/km grid, no tailpipe CO₂",
    },
  ];
  return (
    <section className="section" id="compare" aria-labelledby="compare-heading">
      <div className="section-heading">
        <h2 id="compare-heading">Powertrains at a glance</h2>
        <p>
          Illustrative Dzire, Victoris and Tiago EV figures. Range and mileage
          use different units. Charging time and costs vary.
        </p>
      </div>
      <div className={styles.cards}>
        {summary.map(
          ({
            fuel,
            title,
            Icon,
            cost,
            costMax,
            efficiency,
            time,
            practical,
            co2,
          }) => (
            <article className={styles.type} key={fuel} data-fuel={fuel}>
              <span className={styles.typeIcon}>
                <Icon size={21} aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <meter
                className={styles.costMeter}
                min={0}
                max={7}
                value={costMax}
                aria-label={`${title}, upper end of example energy cost in rupees per kilometre`}
              />
              <dl className={styles.quickMetrics}>
                {[
                  ["Energy cost", cost],
                  ["Efficiency", efficiency],
                  ["Refuel or charge", time],
                  ["Practical fit", practical],
                  ["Use-phase CO₂", co2],
                ].map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ),
        )}
      </div>
      <details className={styles.glossary}>
        <summary>Full comparison · 15 factors</summary>
        <p className={styles.scrollHint}>
          Scroll sideways for all powertrains.
        </p>
        <div
          className={styles.tableFrame}
          role="region"
          aria-label="Scrollable powertrain comparison"
          tabIndex={0}
        >
          <table className={styles.table}>
            <caption className="sr-only">
              Petrol, strong hybrid and electric powertrain examples
            </caption>
            <thead>
              <tr>
                <th scope="col">Factor</th>
                <th scope="col">Petrol</th>
                <th scope="col">Strong hybrid</th>
                <th scope="col">Electric</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.factor}>
                  <th scope="row">{row.factor}</th>
                  <td>{row.P}</td>
                  <td>{row.H}</td>
                  <td>{row.E}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.tableHints}>
          In the source examples, petrol is ₹{numeric(settings.petrolPrice)}/L
          and home electricity ₹{numeric(settings.homeTariff)}/kWh. Use-phase
          CO₂ includes estimated grid emissions for EVs.{" "}
          <Link href="/methodology/" prefetch={false}>
            See the assumptions
          </Link>
          .
        </p>
      </details>
    </section>
  );
}
