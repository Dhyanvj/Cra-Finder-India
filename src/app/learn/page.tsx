import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/car-repository";
import { Education } from "@/components/education/Education";
export const metadata: Metadata = {
  title: "Learn about powertrains",
  description:
    "Compare how petrol, strong hybrid and electric cars move, refuel and fit daily life.",
};
export default function LearnPage() {
  const { glossary } = getCatalog();
  return (
    <main id="main" tabIndex={-1} className="shell">
      <header className="page-heading">
        <h1>Learn what moves you.</h1>
        <p className="lede">
          Get to know the three powertrains before choosing a car.
        </p>
      </header>
      <Education glossary={glossary} />
      <Link className="button button-primary" href="/finder/" prefetch={false}>
        Find my car
      </Link>
    </main>
  );
}
