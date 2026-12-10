export const themeKey = "car-finder-theme";
export const shortlistKey = "car-finder-shortlist";
export const preferenceEvent = "car-finder-preference";

export function subscribePreferences(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferenceEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferenceEvent, callback);
  };
}

export function notifyPreferences() {
  window.dispatchEvent(new Event(preferenceEvent));
}
