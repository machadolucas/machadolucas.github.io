import { useSyncExternalStore } from "react";

export type SaverStyle = "Starfield" | "3D Maze";
type Preference = "sound" | "saver" | "saver-style";
const changeEvent = "desktop-settings-changed";
const sessionValues = new Map<Preference, string>();

function read(name: Preference) {
  if (sessionValues.has(name)) return sessionValues.get(name);
  try {
    return localStorage.getItem("desktop-" + name);
  } catch {
    return null;
  }
}

function write(name: Preference, value: string) {
  try {
    localStorage.setItem("desktop-" + name, value);
    sessionValues.delete(name);
  } catch {
    sessionValues.set(name, value);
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
    () => read("sound") !== "off",
    () => true,
  );
  const saver = useSyncExternalStore(
    subscribe,
    () => read("saver") !== "off",
    () => true,
  );
  const saverStyle = useSyncExternalStore<SaverStyle>(
    subscribe,
    () => (read("saver-style") === "3D Maze" ? "3D Maze" : "Starfield"),
    () => "Starfield",
  );
  return {
    sound,
    saver,
    saverStyle,
    save: (name: "sound" | "saver", enabled: boolean) =>
      write(name, enabled ? "on" : "off"),
    setSaverStyle: (style: SaverStyle) => write("saver-style", style),
  };
}
