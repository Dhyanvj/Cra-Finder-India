import Link from "next/link";
import { fuelLabels } from "@/domain/config";
import { lakhPrice } from "@/lib/format";
import type { Car } from "@/domain/schemas";
import type { Photo } from "@/domain/catalogue";
import { CompareButton } from "./CompareContext";
import { CarGallery } from "./CarGallery";
import { ShortlistButton } from "./Shortlist";
import styles from "./catalog.module.css";

export function VehicleCard({
  car,
  photos = [],
  price = car.onRoadLakh,
  basis = "Ahmedabad on-road estimate",
}: {
  car: Car;
  photos?: Photo[];
  price?: number;
  basis?: string;
}) {
  return (
    <article className={styles.vehicle} data-fuel={car.fuel}>
      <CarGallery name={car.model} photos={photos} compact />
      <div className={styles.vehicleBody}>
        <div className={styles.vehicleMeta}>
          <span className={styles.fuel}>
            {car.powertrainSubtype
              ? "Petrol · mild hybrid"
              : fuelLabels[car.fuel]}
          </span>
          <span>{car.seats} seats</span>
        </div>
        <h3>
          <Link href={`/cars/${car.id}/`} prefetch={false}>
            {car.model}
          </Link>
        </h3>
        <p className={styles.trim}>
          {car.variant}
          {car.availabilityStatus === "unverified" && " · Verify availability"}
        </p>
        <div className={styles.vehicleBottom}>
          <div>
            <strong>{lakhPrice(price)}</strong>
            <small>{basis}</small>
          </div>
          <CompareButton car={car} photo={photos[0]} />
          <ShortlistButton car={car} compact />
        </div>
      </div>
    </article>
  );
}
