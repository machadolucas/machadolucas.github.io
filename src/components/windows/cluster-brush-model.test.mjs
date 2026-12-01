import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  lloydStep,
  sampleDrawing,
  spray,
} from "./cluster-brush-model.ts";

const dot = (x, y, ink = 0) => ({ x, y, ink });

test("empty, coincident and two-position drawings keep only available centers", () => {
  assert.equal(lloydStep([]), null);
  const coincident = [dot(4, 5), dot(4, 5, 1), dot(4, 5, 2)];
  const first = lloydStep(coincident);
  assert.deepEqual(first.centers, [{ x: 4, y: 5 }, null, null]);
  assert.deepEqual(first.counts, [3, 0, 0]);
  assert(lloydStep(coincident, first).converged);

  const two = [dot(4, 5), dot(4, 5, 2), dot(60, 25, 1)];
  assert.deepEqual(lloydStep(two).centers, [{ x: 4, y: 5 }, { x: 60, y: 25 }, null]);
  assert.deepEqual(lloydStep(two).counts, [2, 1, 0]);
});

test("one Lloyd step finds means using positions regardless of ink", () => {
  const dots = [dot(2, 3, 0), dot(4, 7, 2), dot(50, 40, 2), dot(52, 42, 0), dot(103, 140, 0)];
  const result = lloydStep(dots);
  assert.deepEqual(result.centers, [{ x: 3, y: 5 }, { x: 103, y: 140 }, { x: 51, y: 41 }]);
  assert.deepEqual(result.assignments, [0, 0, 2, 2, 1]);
  assert.deepEqual(lloydStep(dots.map(point => ({ ...point, ink: 1 }))), result);
});

test("an empty live group reseeds at a poorly represented point", () => {
  const dots = [dot(0, 0), dot(10, 0), dot(20, 0), dot(20, 0)];
  const previous = {
    centers: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 13, y: 0 }],
    assignments: [0, 0, 2, 2],
    counts: [2, 0, 2],
    iteration: 1,
    converged: false,
  };
  const repaired = lloydStep(dots, previous);
  assert.deepEqual(repaired.counts, [1, 0, 3]);
  assert.deepEqual(repaired.centers[1], { x: 10, y: 0 });
  assert.equal(repaired.converged, false);
  assert.deepEqual(lloydStep(dots, repaired).counts, [1, 1, 2]);
});

test("the playable sample moves centers and settles with all dots assigned", () => {
  const dots = sampleDrawing();
  let current = lloydStep(dots);
  const first = current;
  let previousError = Infinity;
  for (let index = 0; index < 8; index++) {
    const score = dots.reduce((sum, point, index) => {
      const center = current.centers[current.assignments[index]];
      return sum + (center.x - point.x) ** 2 + (center.y - point.y) ** 2;
    }, 0);
    assert(score <= previousError + 1e-8);
    assert.equal(current.counts.reduce((sum, count) => sum + count, 0), dots.length);
    previousError = score;
    if (current.converged) break;
    current = lloydStep(dots, current);
  }
  assert(current.converged);
  assert.notDeepEqual(current.centers, first.centers);
  assert.notDeepEqual(current.assignments, first.assignments);
  assert(current.counts.every(count => count > 0));
  assert.equal(lloydStep(dots, current), current);
});

test("a spray fills a drag path and clips its edge dots inside the board", () => {
  const from = { x: 2, y: 2 };
  const to = { x: BOARD_WIDTH - 2, y: BOARD_HEIGHT - 2 };
  const dots = spray(from, to, 2);
  assert(dots.length > 10);
  assert(dots.some(({ x, y }) => x === to.x && y === to.y));
  assert(dots.every(({ x, y, ink }) => (
    x >= 2 && x <= BOARD_WIDTH - 2 && y >= 2 && y <= BOARD_HEIGHT - 2 && ink === 2
  )));
});
