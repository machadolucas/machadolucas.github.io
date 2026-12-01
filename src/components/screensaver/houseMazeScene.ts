// Adapted from Lucas Machado's public synthetic Virtual Home test fixture:
// https://github.com/machadolucas/virtual-home/blob/c5357e3a2b54f05c1154b3a12aacb286bbd4e3f1/tests/fixtures/model/house-model/model.json
// Opening positions were checked against scripts/make-fixture-model.ts at that commit.
// This scene uses the manifest's room boundaries, elevations and colors, interpreted
// as closed interiors. Bricks, tiles and window shading are drawn by this screensaver.

type Point = readonly [x: number, z: number];
export type Color = readonly [number, number, number];

export type Wall = {
  from: Point;
  to: Point;
  bottom: number;
  top: number;
  color: Color;
  material: "plaster" | "brick" | "trim" | "glass";
};

type Surface = {
  elevation: number;
  color: Color;
};

export type Room = {
  outline: readonly Point[];
  floor: Surface;
  ceiling: Surface;
  wall: Color;
  hole?: readonly [minX: number, minZ: number, maxX: number, maxZ: number];
};

export type Pose = readonly [
  seconds: number,
  x: number,
  z: number,
  eye: number,
  yaw: number,
];

export type Scene = {
  rooms: readonly Room[];
  walls: readonly Wall[];
  poses: readonly Pose[];
};

function rectangle(left: number, upper: number, right: number, lower: number): Point[] {
  return [[left, upper], [right, upper], [right, lower], [left, lower]];
}

const roomA: Room = {
  outline: rectangle(0.2, 0.2, 3, 3.8),
  floor: { elevation: 0, color: [138, 122, 99] },
  ceiling: { elevation: 2.5, color: [242, 236, 224] },
  wall: [217, 195, 165],
  hole: [1, 1, 1.6, 1.6],
};

const roomB: Room = {
  outline: rectangle(3.1, 0.2, 4.6, 3.8),
  floor: { elevation: -0.2, color: [127, 143, 154] },
  ceiling: { elevation: 2.5, color: [238, 242, 244] },
  wall: [191, 216, 230],
};

const closet: Room = {
  outline: rectangle(4.7, 0.2, 5.8, 3.8),
  floor: { elevation: 0, color: [148, 133, 108] },
  ceiling: { elevation: 2.2, color: [244, 239, 228] },
  wall: [232, 220, 196],
};

const upper: Room = {
  outline: [[0.2, 0.2], [5.8, 0.2], [5.8, 3], [4, 3.8], [0.2, 3.8]],
  floor: { elevation: 2.7, color: [143, 128, 105] },
  ceiling: { elevation: 5, color: [242, 236, 224] },
  wall: [223, 215, 198],
};

function roomWalls(room: Room, omit = -1): Wall[] {
  return room.outline.flatMap((from, index) => index === omit ? [] : [{
    from,
    to: room.outline[(index + 1) % room.outline.length],
    bottom: room.floor.elevation,
    top: room.ceiling.elevation,
    color: room.wall,
    material: "plaster",
  }]);
}

const doorStart = 1.4;
const doorEnd = 2.3;
const doorHead = 2.04;
const doorTrim: Color = [230, 226, 216];

function doorWall(x: number, room: Room): Wall[] {
  return [
    [0.2, doorStart, room.floor.elevation],
    [doorEnd, 3.8, room.floor.elevation],
    [doorStart, doorEnd, doorHead],
  ].map(([from, to, bottom]) => ({
    from: [x, from],
    to: [x, to],
    bottom,
    top: room.ceiling.elevation,
    color: room.wall,
    material: "plaster",
  }));
}

const threshold: Room = {
  outline: rectangle(3, doorStart, 3.1, doorEnd),
  floor: { elevation: 0, color: [175, 154, 119] },
  ceiling: { elevation: doorHead, color: doorTrim },
  wall: doorTrim,
};

const flue = rectangle(1, 1, 1.6, 1.6);

const lowerWalls: Wall[] = [
  ...roomWalls(roomA, 1),
  ...roomWalls(roomB, 3),
  ...doorWall(3, roomA),
  ...doorWall(3.1, roomB),
  ...[doorStart, doorEnd].map((z): Wall => ({
    from: [3, z], to: [3.1, z], bottom: 0, top: doorHead, color: doorTrim, material: "trim",
  })),
  { from: [3.1, doorStart], to: [3.1, doorEnd], bottom: -0.2, top: 0, color: threshold.floor.color, material: "trim" },
  ...flue.map((from, i): Wall => ({
    from, to: flue[(i + 1) % flue.length], bottom: 0, top: 2.5, color: [165, 111, 92], material: "brick",
  })),
];

const windowWalls: Wall[] = [
  { from: [0.2, 0.2], to: [2, 0.2], bottom: 2.7, top: 5, color: upper.wall, material: "plaster" },
  { from: [3.2, 0.2], to: [5.8, 0.2], bottom: 2.7, top: 5, color: upper.wall, material: "plaster" },
  { from: [2, 0.2], to: [3.2, 0.2], bottom: 2.7, top: 3.7, color: upper.wall, material: "plaster" },
  { from: [2, 0.2], to: [3.2, 0.2], bottom: 4.84, top: 5, color: upper.wall, material: "plaster" },
  { from: [2, 0.2], to: [3.2, 0.2], bottom: 3.7, top: 4.84, color: [139, 192, 209], material: "glass" },
];

export const tour: readonly Scene[] = [
  {
    rooms: [roomA, roomB, threshold],
    walls: lowerWalls,
    poses: [
      [0, 0.48, 3.42, 1.63, -0.83],
      [2, 0.48, 3.42, 1.63, -0.78],
      [6, 1.9, 2.62, 1.63, -0.56],
      [9.1, 2.73, 1.86, 1.63, -0.03],
      [10.7, 3.12, 1.86, 1.43, 0.39],
      [13, 3.66, 2.18, 1.43, 1.36],
      [15.8, 3.78, 2.96, 1.43, 2.4],
      [18, 3.79, 3.08, 1.43, 4.12],
    ],
  },
  {
    rooms: [closet],
    walls: roomWalls(closet),
    poses: [
      [0, 5.18, 3.44, 1.54, -1.52],
      [2, 5.18, 3.44, 1.54, -1.52],
      [7, 5.35, 1.45, 1.54, -1.87],
      [8.5, 5.35, 1.45, 1.54, -2.29],
    ],
  },
  {
    rooms: [upper],
    walls: [...roomWalls(upper, 0), ...windowWalls],
    poses: [
      [0, 2.15, 3.04, 4.33, -1.32],
      [2.5, 2.24, 2.86, 4.33, -1.31],
      [6.8, 3.82, 2.28, 4.33, 0.68],
      [11.5, 4.13, 2.4, 4.33, -1.81],
      [13, 4.13, 2.4, 4.33, -2.14],
    ],
  },
];
