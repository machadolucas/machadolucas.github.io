"use client";

import { useEffect, useRef } from "react";
import { paintMaze } from "./houseMazeRenderer";

export default function HouseMaze() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = canvas.current;
    const painter = target?.getContext("2d", { alpha: false });
    if (!target || !painter) return;
    const node = target;
    const context = painter;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    let frame: ImageData | undefined;
    let depth = new Float32Array();
    let animation = 0;
    let previous = 0;
    let elapsed = 0;

    function paint(seconds: number) {
      if (!frame) return;
      paintMaze(frame, depth, seconds);
      context.putImageData(frame, 0, 0);
    }

    function animate(now: number) {
      if (!previous) previous = now;
      const delta = now - previous;
      if (delta >= 32) {
        elapsed += Math.min(delta, 90) / 1000;
        previous = now;
        paint(elapsed);
      }
      animation = window.requestAnimationFrame(animate);
    }

    function refresh() {
      window.cancelAnimationFrame(animation);
      previous = 0;
      const physicalWidth = Math.max(1, node.clientWidth * window.devicePixelRatio);
      const physicalHeight = Math.max(1, node.clientHeight * window.devicePixelRatio);
      // Cap the drawing buffer while keeping the pixel grid proportional to the viewport.
      const scale = Math.max(4, physicalWidth / 384, physicalHeight / 240);
      const width = Math.max(1, Math.round(physicalWidth / scale));
      const height = Math.max(1, Math.round(physicalHeight / scale));
      if (!frame || frame.width !== width || frame.height !== height) {
        node.width = width;
        node.height = height;
        frame = context.createImageData(width, height);
        depth = new Float32Array(width * height);
      }
      if (document.hidden) return;
      paint(motion.matches ? 0 : elapsed);
      if (!motion.matches) animation = window.requestAnimationFrame(animate);
    }

    function trackResolution() {
      resolution.removeEventListener("change", trackResolution);
      resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      resolution.addEventListener("change", trackResolution);
      refresh();
    }

    const layout = new ResizeObserver(refresh);
    layout.observe(node);
    refresh();
    motion.addEventListener("change", refresh);
    resolution.addEventListener("change", trackResolution);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.cancelAnimationFrame(animation);
      layout.disconnect();
      motion.removeEventListener("change", refresh);
      resolution.removeEventListener("change", trackResolution);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%", imageRendering: "pixelated" }}
    />
  );
}
