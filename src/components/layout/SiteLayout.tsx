import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

export function Wordmark() {
  return (
    <Link
      className="brand"
      href="/"
      aria-label="Car Finder India home"
      prefetch={false}
    >
      <span className="brand-mark">
        <BrandMark />
      </span>
      <span>
        Car Finder <span className="brand-india">India</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="shell header-inner">
          <Wordmark />
          <nav aria-label="Main navigation">
            <Link href="/cars/" prefetch={false}>
              Explore
            </Link>
            <Link href="/compare/" prefetch={false}>
              Compare
            </Link>
            <Link href="/learn/" prefetch={false}>
              Learn
            </Link>
            <Link className="mobile-finder" href="/finder/" prefetch={false}>
              Find my car
            </Link>
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            <Link
              className="button button-primary desktop-finder"
              href="/finder/"
              prefetch={false}
            >
              Find my car
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ snapshot }: { snapshot: string }) {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div>
          <Wordmark />
          <p>
            Explore India-market petrol, strong hybrid and electric cars with
            Ahmedabad price estimates.
          </p>
        </div>
        <nav aria-label="Footer">
          <Link href="/cars/" prefetch={false}>
            Explore cars
          </Link>
          <Link href="/learn/#glossary" prefetch={false}>
            Glossary
          </Link>
          <Link href="/methodology/" prefetch={false}>
            Methodology and sources
          </Link>
          <Link href="/privacy/" prefetch={false}>
            Privacy Policy
          </Link>
        </nav>
        <p id="privacy">
          Driving answers and comparisons stay in this tab. Theme and shortlist
          are saved in this browser. Original price research snapshot:{" "}
          {snapshot}. A hosting provider may keep standard request logs.
        </p>
      </div>
    </footer>
  );
}
