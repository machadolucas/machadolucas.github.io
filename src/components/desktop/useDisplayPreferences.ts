import { useSyncExternalStore } from "react";

type Preference = "sound" | "saver";
const changeEvent = "desktop-settings-changed";
const sessionValues = new Map<Preference, boolean>();

function read(name: Preference) {
  try {
    const value = localStorage.getItem("desktop-" + name);
    if (value !== null) return value === "on";
  } catch {
    // Private browsing can restrict storage.
  }
  return sessionValues.get(name) ?? true;
}

function save(name: Preference, enabled: boolean) {
  sessionValues.set(name, enabled);
  try {
    localStorage.setItem("desktop-" + name, enabled ? "on" : "off");
  } catch {
    // The preference still applies for this session.
  }
  window.dispatchEvent(new Event(changeEvent));
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changeEvent, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changeEvent, notify);
  };
}

export function useDisplayPreferences() {
  const sound = useSyncExternalStore(
    subscribe,
    () => read("sound"),
    () => true,
  );
  const saver = useSyncExternalStore(
    subscribe,
    () => read("saver"),
    () => true,
  );
  return { sound, saver, save };
}
