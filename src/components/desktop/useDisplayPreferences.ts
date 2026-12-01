import { useSyncExternalStore } from "react";

export type SaverStyle = "Starfield" | "3D Maze";
type Preference = "sound" | "saver" | "saver-style" | "wallpaper";
const changeEvent = "desktop-settings-changed";
const sessionValues = new Map<Preference, string | null>();

function read(name: Preference) {
  if (sessionValues.has(name)) return sessionValues.get(name);
  try {
    return localStorage.getItem("desktop-" + name);
  } catch {
    return null;
  }
}

function write(name: Preference, value: string | null) {
  try {
    if (value === null) localStorage.removeItem("desktop-" + name);
    else localStorage.setItem("desktop-" + name, value);
    sessionValues.delete(name);
  } catch {
    sessionValues.set(name, value);
  }
  window.dispatchEvent(new Event(changeEvent));
}

function readWallpaper() {
  const image = read("wallpaper");
  return image && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(image)
    ? image
    : null;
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
  const wallpaper = useSyncExternalStore(subscribe, readWallpaper, () => null);
  return {
    sound,
    saver,
    saverStyle,
    wallpaper,
    setWallpaper: (image: string | null) => write("wallpaper", image),
    save: (name: "sound" | "saver", enabled: boolean) =>
      write(name, enabled ? "on" : "off"),
    setSaverStyle: (style: SaverStyle) => write("saver-style", style),
  };
}
