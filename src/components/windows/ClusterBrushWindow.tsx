"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import ClassicSelect from "@/components/desktop/ClassicSelect";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  DOT_LIMIT,
  GROUPS,
  lloydStep,
  sampleDrawing,
  spray,
  withinBoard,
} from "./cluster-brush-model";
import type { Clustering, Dot, Group, Position } from "./cluster-brush-model";
import styles from "./cluster-brush.module.css";

const PALETTE = {
  Cobalt: "#1749aa",
  Brick: "#a32942",
  Pine: "#087153",
  Violet: "#65429b",
  Ochre: "#8a5009",
  Lagoon: "#006976",
  Graphite: "#343949",
} as const;

type InkName = keyof typeof PALETTE;
type Inks = [InkName, InkName, InkName];

const names = Object.keys(PALETTE) as InkName[];
const letters = ["A", "B", "C"] as const;
const initialCursor = { x: BOARD_WIDTH / 2, y: BOARD_HEIGHT / 2 };
const backingScale = 2;

type Drawing = {
  dots: Dot[];
  clusters: Clustering | null;
};

function paintInk(context: CanvasRenderingContext2D, { dots, clusters }: Drawing, inks: Inks) {
  context.setTransform(backingScale, 0, 0, backingScale, 0, 0);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
  dots.forEach(({ x, y, ink }, index) => {
    context.fillStyle = PALETTE[inks[clusters?.assignments[index] ?? ink]];
    context.beginPath();
    context.arc(x, y, 1.55, 0, Math.PI * 2);
    context.fill();
  });
}

function paintCenters(context: CanvasRenderingContext2D, clusters: Clustering, inks: Inks) {
  for (const group of GROUPS) {
    const center = clusters.centers[group];
    if (!center) continue;
    const { x, y } = center;
    const color = PALETTE[inks[group]];
    context.beginPath();
    context.arc(x, y, 5, 0, Math.PI * 2);
    context.moveTo(x - 8, y);
    context.lineTo(x + 8, y);
    context.moveTo(x, y - 8);
    context.lineTo(x, y + 8);
    context.strokeStyle = "#fff";
    context.lineWidth = 3.6;
    context.stroke();
    context.strokeStyle = color;
    context.lineWidth = 1.4;
    context.stroke();
    const labelX = x > BOARD_WIDTH - 18 ? x - 14 : x + 7;
    const labelY = Math.max(9, y - 6);
    context.font = "bold 8px monospace";
    context.strokeStyle = "#fff";
    context.lineWidth = 2.4;
    context.strokeText(letters[group], labelX, labelY);
    context.fillStyle = color;
    context.fillText(letters[group], labelX, labelY);
  }
}

function paintCursor(context: CanvasRenderingContext2D, { x, y }: Position) {
  context.beginPath();
  context.arc(x, y, 6, 0, Math.PI * 2);
  context.strokeStyle = "#fff";
  context.lineWidth = 3;
  context.stroke();
  context.setLineDash([2, 1]);
  context.strokeStyle = "#121212";
  context.lineWidth = 1;
  context.stroke();
  context.setLineDash([]);
}

export default function ClusterBrushWindow({
  onSetWallpaper,
}: {
  onSetWallpaper: (pngDataUrl: string) => void;
}) {
  const panelTitle = useId();
  const drawingHelp = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ id: number; position: Position; ink: Group } | null>(null);
  const [ink, setInk] = useState<Group>(0);
  const [inks, setInks] = useState<Inks>(["Cobalt", "Brick", "Pine"]);
  const [drawing, setDrawing] = useState<Drawing>({ dots: [], clusters: null });
  const [cursor, setCursor] = useState(initialCursor);
  const [showCursor, setShowCursor] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const context = canvas.current?.getContext("2d", { alpha: false });
    if (!context) return;
    paintInk(context, drawing, inks);
    if (drawing.clusters) paintCenters(context, drawing.clusters, inks);
    if (showCursor) paintCursor(context, cursor);
  }, [drawing, inks, cursor, showCursor]);

  const { dots, clusters } = drawing;

  function addSpray(from: Position, to: Position, color: Group) {
    const additions = spray(from, to, color);
    setNotice("");
    setDrawing(current => {
      if (current.dots.length >= DOT_LIMIT) return current;
      return {
        dots: current.dots.concat(additions.slice(0, DOT_LIMIT - current.dots.length)),
        clusters: null,
      };
    });
  }

  function pointerPosition(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return withinBoard(
      (event.clientX - rect.left) * BOARD_WIDTH / rect.width,
      (event.clientY - rect.top) * BOARD_HEIGHT / rect.height,
    );
  }

  function startStroke(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0 || dots.length >= DOT_LIMIT) return;
    const position = pointerPosition(event);
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = { id: event.pointerId, position, ink };
    setCursor(position);
    setShowCursor(false);
    addSpray(position, position, ink);
  }

  function continueStroke(event: PointerEvent<HTMLCanvasElement>) {
    const previous = stroke.current;
    if (!previous || previous.id !== event.pointerId || dots.length >= DOT_LIMIT) return;
    const position = pointerPosition(event);
    if (Math.hypot(position.x - previous.position.x, position.y - previous.position.y) < 3) return;
    stroke.current = { ...previous, position };
    setCursor(position);
    addSpray(previous.position, position, previous.ink);
  }

  function endStroke(event: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.id === event.pointerId) stroke.current = null;
  }

  function drawWithKeyboard(event: KeyboardEvent<HTMLCanvasElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const offsets: Record<string, readonly [number, number] | undefined> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const offset = offsets[event.key];
    if (offset) {
      event.preventDefault();
      const pace = event.shiftKey ? 20 : 6;
      setShowCursor(true);
      setCursor(({ x, y }) => withinBoard(x + offset[0] * pace, y + offset[1] * pace));
    } else if (event.code === "Space" || event.key === " ") {
      event.preventDefault();
      setShowCursor(true);
      if (dots.length < DOT_LIMIT) addSpray(cursor, cursor, ink);
    }
  }

  function chooseColor(group: Group, value: InkName) {
    setNotice("");
    setInks(current => {
      const next: Inks = [...current];
      if (!current.includes(value)) next[group] = value;
      return next;
    });
  }

  function replaceDrawing(replacement: Dot[]) {
    setNotice("");
    setDrawing({ dots: replacement, clusters: null });
  }

  function step() {
    setNotice("");
    setDrawing(current => ({
      ...current,
      clusters: lloydStep(current.dots, current.clusters),
    }));
  }

  function resetCenters() {
    setNotice("");
    setDrawing(current => ({ ...current, clusters: null }));
  }

  function setWallpaper() {
    // A separate canvas keeps center markers and the keyboard cursor out of the image.
    const image = document.createElement("canvas");
    image.width = BOARD_WIDTH * backingScale;
    image.height = BOARD_HEIGHT * backingScale;
    const context = image.getContext("2d", { alpha: false });
    if (!context) {
      setNotice("Wallpaper preview is unavailable in this browser.");
      return;
    }
    paintInk(context, drawing, inks);
    onSetWallpaper(image.toDataURL("image/png"));
    setNotice("Drawing set as wallpaper.");
  }

  const count = `${dots.length} ${dots.length === 1 ? "dot" : "dots"}`;
  const stepStatus = clusters
    ? `Step ${clusters.iteration}. ${GROUPS.map(group => `${letters[group]} ${clusters.counts[group]}`).join(", ")}.`
    : "";
  const result = clusters?.converged ? "Converged." : "";

  return (
    <section className={styles.paint} aria-labelledby={panelTitle}>
      <div className={styles.header}>
        <h2 id={panelTitle}>Cluster Brush</h2>
        <div className={styles.actions}>
          <button type="button" className="win-button" onClick={() => replaceDrawing(sampleDrawing())}>Load sample</button>
          <button type="button" className="win-button" onClick={() => replaceDrawing([])} disabled={!dots.length}>Clear</button>
        </div>
      </div>
      <fieldset className={styles.palette}>
        <legend>Brush ink and center colors</legend>
        {GROUPS.map(group => (
          <div className={styles.color} key={group}>
            <button
              type="button"
              className={`win-button ${styles.swatchButton}`}
              aria-label={`Use ink ${letters[group]}`}
              aria-pressed={ink === group}
              onClick={() => setInk(group)}
            >
              <span className={styles.swatch} style={{ backgroundColor: PALETTE[inks[group]] }} />
              {letters[group]}
            </button>
            <ClassicSelect
              className={styles.centerSelect}
              aria-label={`Center ${letters[group]} color`}
              value={inks[group]}
              onChange={event => chooseColor(group, event.target.value as InkName)}
            >
              {names.map(color => (
                <option key={color} value={color} disabled={color !== inks[group] && inks.includes(color)}>{color}</option>
              ))}
            </ClassicSelect>
          </div>
        ))}
      </fieldset>
      <div className={styles.canvasFrame}>
        <canvas
          ref={canvas}
          width={BOARD_WIDTH * backingScale}
          height={BOARD_HEIGHT * backingScale}
          role="application"
          aria-label="Cluster Brush drawing area"
          tabIndex={0}
          aria-describedby={drawingHelp}
          onPointerDown={startStroke}
          onPointerMove={continueStroke}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          onLostPointerCapture={endStroke}
          onFocus={() => setShowCursor(true)}
          onBlur={() => setShowCursor(false)}
          onKeyDown={drawWithKeyboard}
        />
      </div>
      <div className={styles.actions}>
        <button type="button" className="win-button" onClick={step} disabled={!dots.length || clusters?.converged}>Step</button>
        <button type="button" className="win-button" onClick={resetCenters} disabled={!clusters}>Reset centers</button>
        <button type="button" className="win-button" onClick={setWallpaper} disabled={!dots.length}>Set wallpaper</button>
      </div>
      <p className={styles.status} role="status">
        {[count + ".", stepStatus, result, dots.length >= DOT_LIMIT ? "Drawing limit reached." : "", notice].filter(Boolean).join(" ")}
      </p>
      <p className={styles.help} id={drawingHelp}>
        Drag or use arrow keys and Space to spray. Step groups nearby dots and moves centers to their averages.{" "}
        <a href="/responsive/projects/k-means-simulator" target="_blank" rel="noopener">K-means project</a>
      </p>
    </section>
  );
}
