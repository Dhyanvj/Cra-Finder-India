"use client";

import { useState } from "react";
import { useCompare } from "@/components/catalog/CompareContext";
import { saveShortlist } from "@/components/catalog/Shortlist";
import { saveTheme } from "@/components/layout/ThemeToggle";

export function ClearPreferences() {
  const [cleared, setCleared] = useState(false);
  const { clear } = useCompare();
  return (
    <>
      <button
        type="button"
        className="button button-outline"
        onClick={() => {
          saveShortlist([]);
          saveTheme("system");
          clear();
          setCleared(true);
        }}
      >
        Reset preferences and selections
      </button>
      <p role="status">
        {cleared
          ? "Theme and shortlist reset on this browser. Comparison cleared in this tab."
          : ""}
      </p>
    </>
  );
}
