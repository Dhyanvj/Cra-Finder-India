import type { Metadata } from "next";
import { Finder } from "@/components/finder/Finder";
import { getCatalog, interactiveCatalogue } from "@/lib/car-repository";

export const metadata: Metadata = {
  title: "Find my car",
  description:
    "Match your budget, routes and charging access with petrol, strong hybrid and electric vehicles.",
};
export default function FinderPage() {
  const { cars, settings, gallery } = getCatalog();
  return (
    <main id="main" tabIndex={-1} className="shell">
      <header className="page-heading">
        <p className="kicker">Driving profile</p>
        <h1>Find my car.</h1>
        <p className="lede">
          Answer four short steps to compare eligible cars. See why each match
          fits and what it may cost to drive.
        </p>
      </header>
      <noscript>
        <p>Enable JavaScript to calculate recommendations in your browser.</p>
      </noscript>
      <Finder
        cars={interactiveCatalogue(cars)}
        settings={settings}
        gallery={gallery}
      />
    </main>
  );
}
