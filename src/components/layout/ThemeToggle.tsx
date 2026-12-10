"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun, Monitor } from "lucide-react";
import {
  notifyPreferences,
  subscribePreferences,
  themeKey,
} from "@/lib/preferences";

type Theme = "system" | "light" | "dark";
const systemQuery = "(prefers-color-scheme: dark)";
let unavailablePreference: Theme | undefined;

function preference(): Theme {
  try {
    const value = window.localStorage.getItem(themeKey);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return unavailablePreference ?? "system";
  }
}

function subscribe(callback: () => void) {
  const unsubscribe = subscribePreferences(callback);
  const media = window.matchMedia(systemQuery);
  media.addEventListener("change", callback);
  return () => {
    unsubscribe();
    media.removeEventListener("change", callback);
  };
}

function applyTheme(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme: Theme) {
  try {
    if (theme === "system") window.localStorage.removeItem(themeKey);
    else window.localStorage.setItem(themeKey, theme);
  } catch {
    unavailablePreference = theme;
  }
  applyTheme(theme);
  notifyPreferences();
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(
    subscribe,
    preference,
    () => "system" as Theme,
  );
  const systemDark = useSyncExternalStore(
    subscribe,
    () => matchMedia(systemQuery).matches,
    () => false,
  );
  const dark = mode === "dark" || (mode === "system" && systemDark);
  useEffect(() => applyTheme(mode), [mode]);

  return (
    <div className="theme-actions" aria-label="Appearance">
      <button
        type="button"
        role="switch"
        className="theme-switch"
        aria-label="Dark theme"
        aria-checked={dark}
        onClick={() => saveTheme(dark ? "light" : "dark")}
      >
        <span className="theme-track">
          <Sun size={16} aria-hidden="true" />
          <Moon size={15} aria-hidden="true" />
        </span>
      </button>
      <button
        type="button"
        className="theme-system"
        aria-label="Use system theme"
        aria-pressed={mode === "system"}
        title="Use system theme"
        onClick={() => saveTheme("system")}
      >
        <Monitor size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
