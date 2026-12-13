"use client";

import { useEffect, useState } from "react";
import type { Photo } from "@/domain/catalogue";

const empty: Photo[] = [];

export function useVehicleGallery(needed: boolean, initial = empty) {
  const [gallery, setGallery] = useState<Photo[] | null>(null);
  useEffect(() => {
    if (!needed || gallery) return;
    let active = true;
    // The export's data validator checks this generated catalogue before release.
    void import("../data/generated/gallery.json").then(
      ({ default: photos }) => {
        if (active) setGallery(photos as Photo[]);
      },
      () => {
        // Keep the initial images and normal fallbacks if the chunk fails.
      },
    );
    return () => {
      active = false;
    };
  }, [needed, gallery]);
  return gallery ?? initial;
}
