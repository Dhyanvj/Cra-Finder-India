"use client";

import { Bookmark } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";
import {
  shortlistKey,
  notifyPreferences,
  subscribePreferences,
} from "@/lib/preferences";

const empty = "[]";
let tabShortlist = empty;

function getSaved() {
  try {
    return window.localStorage.getItem(shortlistKey) ?? empty;
  } catch {
    return tabShortlist;
  }
}

export function saveShortlist(ids: string[]) {
  tabShortlist = JSON.stringify(ids);
  try {
    if (ids.length) window.localStorage.setItem(shortlistKey, tabShortlist);
    else window.localStorage.removeItem(shortlistKey);
  } catch {
    /* Keep the selection in memory when storage is blocked. */
  }
  notifyPreferences();
}

function decode(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed))
      return [
        ...new Set(
          parsed.filter(
            (id): id is string =>
              typeof id === "string" && /^[a-z\d-]{1,160}$/.test(id),
          ),
        ),
      ];
  } catch {
    /* Ignore malformed browser storage. */
  }
  return [];
}

export function useShortlist() {
  const value = useSyncExternalStore(
    subscribePreferences,
    getSaved,
    () => empty,
  );
  return useMemo(() => decode(value), [value]);
}

export function ShortlistButton({
  car,
  compact = false,
}: {
  car: { id: string; model: string; variant?: string };
  compact?: boolean;
}) {
  const saved = useShortlist();
  const selected = saved.includes(car.id);
  const action = selected ? "Saved" : "Save";
  return (
    <button
      type="button"
      className="button button-outline"
      aria-pressed={selected}
      aria-label={`${action} ${car.model}${car.variant ? ` ${car.variant}` : ""}`}
      onClick={() =>
        saveShortlist(
          selected ? saved.filter((id) => id !== car.id) : [...saved, car.id],
        )
      }
    >
      <Bookmark
        size={16}
        aria-hidden="true"
        fill={selected ? "currentColor" : "none"}
      />
      {!compact && action}
    </button>
  );
}
