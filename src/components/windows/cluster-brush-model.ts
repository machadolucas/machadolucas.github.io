export const BOARD_WIDTH = 320;
export const BOARD_HEIGHT = 170;
export const DOT_LIMIT = 1800;
export const GROUPS = [0, 1, 2] as const;

export type Group = (typeof GROUPS)[number];
export type Position = { x: number; y: number };
export type Dot = Position & { ink: Group };
type Center = Position | null;
type Centers = [Center, Center, Center];

export type Clustering = {
  centers: Centers;
  assignments: Group[];
  counts: [number, number, number];
  iteration: number;
  converged: boolean;
};

const EPSILON = 1e-8;

function distance(a: Position, b: Position) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

function nearest(position: Position, centers: Centers) {
  let index: Group = 0;
  let error = Infinity;
  for (const group of GROUPS) {
    const center = centers[group];
    if (!center) continue;
    const candidate = distance(position, center);
    if (candidate < error) {
      index = group;
      error = candidate;
    }
  }
  return { index, error };
}

function initialCenters(dots: readonly Dot[]): Centers {
  const centers: Centers = [dots[0], null, null];
  for (const group of [1, 2] as const) {
    let farthest = EPSILON;
    let position: Position | undefined;
    for (const dot of dots) {
      const error = nearest(dot, centers).error;
      if (error > farthest) {
        position = dot;
        farthest = error;
      }
    }
    if (position) centers[group] = position;
  }
  return centers;
}

export function lloydStep(dots: readonly Dot[], previous?: Clustering | null): Clustering | null {
  if (!dots.length) return null;
  if (previous?.converged) return previous;

  const start = previous?.centers ?? initialCenters(dots);
  const counts: Clustering["counts"] = [0, 0, 0];
  const sums = GROUPS.map(() => ({ x: 0, y: 0 }));
  const assignments: Group[] = [];
  for (const dot of dots) {
    const { index } = nearest(dot, start);
    assignments.push(index);
    counts[index]++;
    sums[index].x += dot.x;
    sums[index].y += dot.y;
  }

  const centers: Centers = [null, null, null];
  for (const group of GROUPS) {
    if (counts[group]) {
      centers[group] = { x: sums[group].x / counts[group], y: sums[group].y / counts[group] };
    }
  }

  // Repair a lost center with a point far from all the live centers. If all
  // distinct positions are already represented, leave the spare center hidden.
  for (const group of GROUPS) {
    if (counts[group] || !start[group]) continue;
    let farthest = EPSILON;
    let position: Position | undefined;
    for (const [index, dot] of dots.entries()) {
      if (counts[assignments[index]] < 2) continue;
      const error = nearest(dot, centers).error;
      if (error > farthest) {
        position = dot;
        farthest = error;
      }
    }
    if (position) centers[group] = { x: position.x, y: position.y };
  }

  const converged = Boolean(previous)
    && assignments.every((group, index) => group === previous?.assignments[index])
    && GROUPS.every(group => {
      const before = start[group];
      const after = centers[group];
      return before && after ? distance(before, after) <= EPSILON : before === after;
    });

  return { centers, assignments, counts, converged, iteration: (previous?.iteration ?? 0) + 1 };
}

export function withinBoard(x: number, y: number): Position {
  return {
    x: Math.max(2, Math.min(BOARD_WIDTH - 2, x)),
    y: Math.max(2, Math.min(BOARD_HEIGHT - 2, y)),
  };
}

export function spray(from: Position, to: Position, ink: Group): Dot[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const stops = Math.max(1, Math.ceil(length / 6));
  const dots: Dot[] = [];

  for (let stop = 1; stop <= stops; stop++) {
    const t = stop / stops;
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    dots.push({ ...withinBoard(x, y), ink });
    for (let index = 0; index < 4; index++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * 6;
      dots.push({ ...withinBoard(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius), ink });
    }
  }

  return dots;
}

export function sampleDrawing(): Dot[] {
  const clouds = [
    { x: 66, y: 62, rx: 30, ry: 28 },
    { x: 245, y: 49, rx: 35, ry: 27 },
    { x: 163, y: 124, rx: 39, ry: 22 },
  ];
  const sample = clouds.flatMap(({ x, y, rx, ry }, number) =>
    Array.from({ length: 44 }, (_, index): Dot => {
      const angle = index * 2.399963;
      const radius = Math.sqrt((index + 0.6) / 44);
      return {
        x: x + Math.cos(angle) * radius * rx,
        y: y + Math.sin(angle) * radius * ry,
        ink: GROUPS[(number + index) % GROUPS.length],
      };
    }),
  );

  sample.push(
    { x: 110, y: 94, ink: 2 },
    { x: 208, y: 91, ink: 0 },
    { x: 204, y: 84, ink: 2 },
    { x: 94, y: 103, ink: 1 },
  );
  return sample;
}
