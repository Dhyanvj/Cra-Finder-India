import { themeKey } from "@/lib/preferences";
import { CompareProvider } from "@/components/catalog/CompareContext";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/space-grotesk/wght.css";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/layout/SiteLayout";
import metadataSource from "@/data/generated/metadata.json";

export const metadata: Metadata = {
  title: {
    default: "Car Finder India | Find your drive",
    template: "%s | Car Finder India",
  },
  description:
    "Compare petrol, strong hybrid and electric cars in India and find a match for your budget, driving and charging needs.",
};

// The hosting edge can add whitespace to <head> before React hydrates it.
// Keep the bootstrap constant so the export can hash it for CSP.
const documentStartup = `
for (const node of Array.from(document.head.childNodes)) {
  if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
}
try {
  const value = localStorage.getItem(${JSON.stringify(themeKey)});
  if (value === "light" || value === "dark") document.documentElement.dataset.theme = value;
} catch {}
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: documentStartup }} />
      </head>
      <body>
        <CompareProvider>
          <SiteHeader />
          {children}
          <SiteFooter snapshot={metadataSource.datasetAsOf} />
        </CompareProvider>
      </body>
    </html>
  );
}
