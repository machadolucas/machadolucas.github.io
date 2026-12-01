"use client";
import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Starfield from "./Starfield";
import type { SaverStyle } from "../desktop/useDisplayPreferences";

const HouseMaze = dynamic(() => import("./HouseMaze"));

type Props = {
  style: SaverStyle;
  enabled: boolean;
  active: boolean;
  onChange: (active: boolean) => void;
};

export default function DesktopScreensaver({
  style,
  enabled,
  active,
  onChange,
}: Props) {
  const wakeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!active) return;
    const previous = document.activeElement;
    wakeButton.current?.focus({ preventScroll: true });
    return () => {
      if (
        previous instanceof HTMLElement &&
        previous.isConnected &&
        document.activeElement === document.body
      )
        previous.focus({ preventScroll: true });
    };
  }, [active]);

  useEffect(() => {
    let timer: number;
    function idle() {
      window.clearTimeout(timer);
      if (active) onChange(false);
      else if (enabled && document.visibilityState === "visible")
        timer = window.setTimeout(() => onChange(true), 300_000);
    }
    function visibility() {
      if (document.hidden) {
        clearTimeout(timer);
        onChange(false);
      } else idle();
    }
    function keyActivity(event: KeyboardEvent) {
      if (active) {
        event.preventDefault();
        event.stopPropagation();
      }
      idle();
    }
    if (!active) idle();
    const events = [
      "pointermove",
      "pointerdown",
      "wheel",
      "touchstart",
      "scroll",
    ];
    window.addEventListener("keydown", keyActivity, true);
    events.forEach((event) =>
      window.addEventListener(event, idle, { passive: true, capture: true }),
    );
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, idle, true));
      window.removeEventListener("keydown", keyActivity, true);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [enabled, active, onChange]);
  return active ? (
    <button
      type="button"
      ref={wakeButton}
      className={
        style === "Starfield"
          ? "screensaver starfield"
          : "screensaver house-maze"
      }
      aria-label="Wake desktop"
      onClick={() => onChange(false)}
    >
      {style === "3D Maze" ? <HouseMaze /> : <Starfield />}
    </button>
  ) : null;
}
