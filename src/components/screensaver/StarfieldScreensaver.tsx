"use client";
import { useEffect, useRef } from "react";

type Props = {
  enabled: boolean;
  active: boolean;
  onChange: (active: boolean) => void;
};

export default function StarfieldScreensaver({
  enabled,
  active,
  onChange,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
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
    if (!active) idle();
    const events = [
      "pointermove",
      "pointerdown",
      "keydown",
      "wheel",
      "touchstart",
      "scroll",
    ];
    events.forEach((event) =>
      window.addEventListener(event, idle, { passive: true, capture: true }),
    );
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, idle, true));
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [enabled, active, onChange]);
  useEffect(() => {
    const node = canvas.current;
    if (!active || !node) return;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stars = Array.from({ length: 220 }, () => ({
      x: Math.random() - 0.5,
      y: Math.random() - 0.5,
      z: Math.random(),
    }));
    let frame = 0,
      last = 0;
    function draw(now: number) {
      if (!node || !ctx) return;
      if (
        node.width !== node.clientWidth ||
        node.height !== node.clientHeight
      ) {
        node.width = node.clientWidth;
        node.height = node.clientHeight;
      }
      const { width, height } = node;
      const elapsed = last ? Math.min(60, now - last) : 0;
      last = now;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, width, height);
      for (const star of stars) {
        star.z -= reduced.matches ? 0 : elapsed * 0.00016;
        if (star.z <= 0.01) star.z = 1;
        const size = Math.max(1, Math.round(2.5 * (1 - star.z)));
        ctx.fillStyle = `rgb(${Math.round(235 - star.z * 100)} ${Math.round(235 - star.z * 100)} 240)`;
        ctx.fillRect(
          width / 2 + (star.x * width) / star.z,
          height / 2 + (star.y * height) / star.z,
          size,
          size,
        );
      }
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    function restart() {
      cancelAnimationFrame(frame);
      last = 0;
      draw(performance.now());
    }
    restart();
    reduced.addEventListener("change", restart);
    window.addEventListener("resize", restart);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", restart);
      window.removeEventListener("resize", restart);
    };
  }, [active]);
  return active ? (
    <div
      className="starfield"
      role="button"
      tabIndex={0}
      aria-label="Wake desktop"
      onClick={() => onChange(false)}
    >
      <canvas ref={canvas} />
    </div>
  ) : null;
}
