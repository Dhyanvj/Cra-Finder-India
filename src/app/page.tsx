import Link from "next/link";
import { Fuel, Workflow, Zap, IndianRupee } from "lucide-react";
import { Hero } from "@/components/education/Hero";
import { Showroom } from "@/components/showroom/Showroom";
import { VehicleCard } from "@/components/catalog/VehicleCard";
import catalogueStyles from "@/components/catalog/catalog.module.css";
import { getCatalog, photosFor } from "@/lib/car-repository";
import { budgetBands, inBand } from "@/domain/catalogue";
import { fuelLabels, fuels } from "@/domain/config";
import styles from "./home.module.css";

const descriptions = {
  P: "Quick refuelling for everyday and longer routes.",
  H: "Petrol and electric assistance for stop-start traffic.",
  E: "Battery power for drivers with reliable places to charge.",
};
const icons = { P: Fuel, H: Workflow, E: Zap };

export default function Home() {
  const { cars, gallery } = getCatalog();
  const active = cars.filter((car) => car.availabilityStatus !== "unavailable");
  const featured = fuels.flatMap((fuel) => {
    const examples = active.filter((car) => car.fuel === fuel);
    const car =
      examples.find((item) => photosFor(item, gallery).length > 0) ??
      examples[0];
    return car ? [car] : [];
  });
  return (
    <main id="main" tabIndex={-1}>
      <Hero count={active.length} />
      <div className="shell">
        <section className="section" aria-labelledby="segments">
          <div className="section-split">
            <div className="section-heading">
              <p className="kicker">Explore the catalogue</p>
              <h2 id="segments">Shop by budget.</h2>
            </div>
            <Link href="/cars/" prefetch={false}>
              Browse all price bands
            </Link>
          </div>
          <div className={styles.segments}>
            {budgetBands
              .filter(({ id }) =>
                [
                  "under-5",
                  "5-10",
                  "10-15",
                  "15-20",
                  "20-30",
                  "30-50",
                ].includes(id),
              )
              .map((band) => (
                <Link
                  key={band.id}
                  className={styles.segment}
                  href={`/cars/?band=${band.id}`}
                  prefetch={false}
                >
                  <IndianRupee size={19} aria-hidden="true" />
                  <b>{band.label}</b>
                  <span>
                    {
                      active.filter(({ onRoadLakh }) =>
                        inBand(onRoadLakh, band),
                      ).length
                    }{" "}
                    variants
                  </span>
                </Link>
              ))}
          </div>
        </section>
        <section className="section" aria-labelledby="featured">
          <div className="section-split">
            <div className="section-heading">
              <p className="kicker">From the catalogue</p>
              <h2 id="featured">Three to explore.</h2>
              <p>One representative variant from each powertrain.</p>
            </div>
            <Link href="/cars/" prefetch={false}>
              Explore all cars
            </Link>
          </div>
          <div className={catalogueStyles.grid}>
            {featured.map((car) => (
              <VehicleCard
                key={car.id}
                car={car}
                photos={photosFor(car, gallery)}
              />
            ))}
          </div>
        </section>
        <Showroom />
        <section className="section" id="learn" aria-labelledby="learn-preview">
          <div className="section-split">
            <div className="section-heading">
              <h2 id="learn-preview">Which powertrain fits?</h2>
            </div>
            <Link href="/learn/" prefetch={false}>
              Read the guide
            </Link>
          </div>
          <div className={styles.types}>
            {fuels.map((fuel) => {
              const Icon = icons[fuel];
              return (
                <article key={fuel} data-fuel={fuel}>
                  <Icon size={24} aria-hidden="true" />
                  <h3>{fuelLabels[fuel]}</h3>
                  <p>{descriptions[fuel]}</p>
                </article>
              );
            })}
          </div>
          <p className={styles.compareLink} id="compare">
            <Link href="/compare/" prefetch={false}>
              Compare powertrains and vehicles
            </Link>
          </p>
        </section>
        <section
          className={styles.finder}
          id="finder"
          aria-labelledby="finder-preview"
        >
          <div>
            <h2 id="finder-preview">Your next car starts here.</h2>
            <p>
              Tell us your budget, driving habits and charging access in four
              steps.
            </p>
          </div>
          <Link
            className="button button-primary"
            href="/finder/"
            prefetch={false}
          >
            Find my car
          </Link>
        </section>
      </div>
    </main>
  );
}
