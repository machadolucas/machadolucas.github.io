"use client";
import { useEffect, useRef } from "react";

export default function Starfield() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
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
  }, []);
  return <canvas ref={canvas} />;
}
