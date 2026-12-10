import type { Metadata } from "next";
import { ShieldCheck, Monitor, Link2 } from "lucide-react";
import { ClearPreferences } from "./ClearPreferences";
import styles from "./privacy.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Car Finder India uses device storage and processes your answers in your browser.",
};

export default function PrivacyPage() {
  return (
    <main id="main" tabIndex={-1} className={`shell ${styles.main}`}>
      <header className="page-heading">
        <p className="kicker">Car Finder India</p>
        <h1>Privacy Policy</h1>
        <p className="lede">
          Your driving profile is calculated in your browser. This page explains
          what remains on your device and what a website host may see.
        </p>
        <p className={styles.updated}>
          Last updated <time dateTime="2026-12-10">10 December 2026</time>
        </p>
      </header>
      <div className={styles.grid}>
        <section>
          <ShieldCheck size={22} aria-hidden="true" />
          <h2>Information you enter</h2>
          <p>
            The finder uses your budget, seating, driving habits, charging
            access and preferences to calculate recommendations on your device.
            The website has no account, payment or contact form. It does not ask
            for your name, email, phone number or precise location.
          </p>
          <p>
            Answers and comparison selections are held in the open tab.
            Reloading or closing it clears them.
          </p>
        </section>
        <section>
          <Monitor size={22} aria-hidden="true" />
          <h2>What stays on your device</h2>
          <p>
            Your manual theme selection and saved vehicle IDs are stored in this
            browser’s local storage. They can remain after you close the site.
            They are not synced to a server or account. If storage is
            unavailable, those choices work for the current tab where supported.
          </p>
          <p>
            Use the button below or clear this site’s data in your browser
            settings. To start the questionnaire over, reload the finder or use
            its reset control.
          </p>
          <ClearPreferences />
        </section>
        <section>
          <Link2 size={22} aria-hidden="true" />
          <h2>External links and hosting</h2>
          <p>
            The site does not use cookies, analytics or tracking scripts. Fonts,
            images and the showroom assets are served with the site. Source
            links open external websites where their own privacy policies apply.
            Those sites receive ordinary connection information if you visit
            them.
          </p>
          <p>
            Netlify serves the hosted site over HTTPS and may log standard
            request information such as the requested path, time, IP address and
            browser information. See the{" "}
            <a href="https://www.netlify.com/privacy/" rel="noreferrer">
              Netlify Privacy Statement
            </a>{" "}
            for more about its handling of personal information.
          </p>
        </section>
        <section>
          <h2>Security and privacy contact</h2>
          <p>
            The static app processes recommendations without an account or a
            backend holding your answers. The site’s serving configuration
            restricts scripts to allowed resources and blocks form submissions.
          </p>
          <p>
            For privacy questions, contact Mekal Patel at{" "}
            <a href="mailto:mekal.patel@cois.edu.in">mekal.patel@cois.edu.in</a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
