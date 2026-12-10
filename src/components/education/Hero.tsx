import Link from "next/link";
import { MapPin, ShieldCheck } from "lucide-react";
import styles from "./hero.module.css";

export function Hero({ count }: { count: number }) {
  return (
    <section className={styles.hero} aria-labelledby="hero-heading">
      <picture className={styles.picture}>
        <source
          media="(max-width:720px)"
          srcSet="/art/concept-drive-mobile.webp"
        />
        <img
          src="/art/concept-drive.webp"
          alt=""
          width={1859}
          height={846}
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <div className={styles.shade} />
      <div className={`shell ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Petrol · Strong hybrid · Electric</p>
          <h1 id="hero-heading">
            Find your <span>drive.</span>
          </h1>
          <p className={styles.lede}>
            Find a car that fits your budget, your routes and the way you drive.
          </p>
          <div className={styles.actions}>
            <Link
              className="button button-primary"
              href="/finder/"
              prefetch={false}
            >
              Find my car
            </Link>
            <Link
              className={`button ${styles.secondary}`}
              href="/cars/"
              prefetch={false}
            >
              Explore cars
            </Link>
          </div>
        </div>
        <div className={styles.bottom}>
          <span>
            <MapPin size={16} aria-hidden="true" /> Ahmedabad price estimates
          </span>
          <span>
            <ShieldCheck size={16} aria-hidden="true" /> {count} India catalogue
            variants
          </span>
          <span className={styles.artLabel}>Concept illustration</span>
        </div>
      </div>
    </section>
  );
}
