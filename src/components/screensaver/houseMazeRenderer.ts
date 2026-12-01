import { tour } from "./houseMazeScene";
import type { Color, Pose, Room, Scene, Wall } from "./houseMazeScene";

const DITHER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

type Camera = {
  x: number;
  z: number;
  eye: number;
  yaw: number;
};

type Frame = {
  camera: Camera;
  scene: Scene;
  exposure: number;
};

const durations = tour.map(scene => scene.poses[scene.poses.length - 1][0]);
const tourDuration = durations.reduce((sum, duration) => sum + duration, 0);

function cameraAt(poses: readonly Pose[], seconds: number): Camera {
  const end = poses.findIndex(pose => pose[0] > seconds);
  const a = poses[end === -1 ? poses.length - 2 : end - 1];
  const b = poses[end === -1 ? poses.length - 1 : end];
  const portion = (seconds - a[0]) / (b[0] - a[0]);
  const eased = portion * portion * (3 - 2 * portion);
  return {
    x: a[1] + (b[1] - a[1]) * eased,
    z: a[2] + (b[2] - a[2]) * eased,
    eye: a[3] + (b[3] - a[3]) * eased,
    yaw: a[4] + (b[4] - a[4]) * eased,
  };
}

function frameAt(elapsed: number): Frame {
  let seconds = elapsed % tourDuration;
  let index = 0;
  while (seconds >= durations[index]) {
    seconds -= durations[index];
    index += 1;
  }
  const scene = tour[index];
  // The fixture only models a continuous doorway between A and B. Short fades
  // separate the otherwise unconnected floor and closet views.
  const exposure = elapsed < 0.55
    ? 1
    : Math.min(1, seconds / 0.55, (durations[index] - seconds) / 0.55);
  return { camera: cameraAt(scene.poses, seconds), scene, exposure };
}

function inside(room: Room, x: number, z: number): boolean {
  if (room.hole) {
    const [left, top, right, bottom] = room.hole;
    if (x >= left && z >= top && x <= right && z <= bottom) return false;
  }
  const points = room.outline;
  for (let i = 0; i < points.length; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[(i + 1) % points.length];
    // All fixture outlines used here are clockwise convex rings.
    if ((bx - ax) * (z - az) - (bz - az) * (x - ax) < 0) return false;
  }
  return true;
}

function lightAt(distance: number): number {
  return Math.max(0.42, 1 - distance * 0.112);
}

function tileLight(x: number, z: number, floor: boolean): number {
  const tile = floor ? 3.2 : 1.85;
  const u = x * tile;
  const v = z * tile;
  const ix = Math.floor(u);
  const iz = Math.floor(v);
  if (u - ix < 0.023 || v - iz < 0.023) return floor ? 0.57 : 0.83;
  return floor && ((ix + iz) & 1) ? 0.76 : 0.96;
}

function wallLight(wall: Wall, along: number, vertical: number): number {
  if (wall.material === "trim") return 0.94;
  if (wall.material === "glass") {
    const edge = along < 0.055 || along > 1.145 || vertical < 0.06 || vertical > 1.08;
    const mullion = Math.abs(along - 0.6) < 0.035 || Math.abs(vertical - 0.56) < 0.025;
    return edge || mullion ? 0.46 : 0.98 + (Math.floor(vertical * 18) % 4) * 0.036;
  }
  if (vertical < 0.09) return 0.52;
  if (vertical < 0.105) return 0.88;

  const row = Math.floor(vertical * (wall.material === "brick" ? 9 : 5));
  const verticalBand = vertical * (wall.material === "brick" ? 9 : 5) - row;
  const column = along * (wall.material === "brick" ? 4.35 : 2.35) + (row & 1) * 0.5;
  if (verticalBand < 0.046 || column - Math.floor(column) < 0.025) {
    return wall.material === "brick" ? 0.71 : 0.82;
  }
  return 0.91 + ((Math.floor(column) * 7 + row * 3) & 3) * 0.023;
}

export function paintMaze(
  frame: ImageData,
  depth: Float32Array,
  elapsed: number,
) {
  const { width, height, data } = frame;
  const { camera, scene, exposure } = frameAt(elapsed);
  const horizon = height * 0.48;
  const focal = Math.min(height * 0.9, width * 0.76);
  const forwardX = Math.cos(camera.yaw);
  const forwardZ = Math.sin(camera.yaw);
  const rightX = -forwardZ;
  const rightZ = forwardX;
  depth.fill(Infinity);

  function colorAt(pixel: number, color: Color, brightness: number, dither: number) {
    const offset = pixel * 4;
    const shade = brightness * exposure;
    const variation = (dither - 7) * 0.49 * exposure;
    data[offset] = Math.round((color[0] * shade + variation) / 5) * 5;
    data[offset + 1] = Math.round((color[1] * shade + variation) / 5) * 5;
    data[offset + 2] = Math.round((color[2] * shade + variation) / 5) * 5;
    data[offset + 3] = 255;
  }

  for (let y = 0; y < height; y++) {
    const floor = y + 0.5 > horizon;
    const vertical = (y + 0.5 - horizon) / focal;
    const planes = scene.rooms.map(room => {
      const surface = floor ? room.floor : room.ceiling;
      const distance = (camera.eye - surface.elevation) / vertical;
      const left = -width / (2 * focal);
      return {
        room, distance, color: surface.color, lighting: lightAt(distance),
        startX: camera.x + (forwardX + left * rightX) * distance,
        startZ: camera.z + (forwardZ + left * rightZ) * distance,
        stepX: rightX * distance / focal,
        stepZ: rightZ * distance / focal,
      };
    });

    for (let x = 0; x < width; x++) {
      const pixel = y * width + x;
      let color: Color = [23, 31, 32];
      let brightness = 0.7;
      for (const plane of planes) {
        if (plane.distance < 0.025 || plane.distance >= depth[pixel]) continue;
        const worldX = plane.startX + (x + 0.5) * plane.stepX;
        const worldZ = plane.startZ + (x + 0.5) * plane.stepZ;
        if (!inside(plane.room, worldX, worldZ)) continue;
        depth[pixel] = plane.distance;
        color = plane.color;
        brightness = plane.lighting * tileLight(worldX, worldZ, floor);
      }
      colorAt(pixel, color, brightness, DITHER[y & 3][x & 3]);
    }
  }

  for (let x = 0; x < width; x++) {
    const offset = (x + 0.5 - width / 2) / focal;
    const rayX = forwardX + rightX * offset;
    const rayZ = forwardZ + rightZ * offset;
    for (const wall of scene.walls) {
      const dx = wall.to[0] - wall.from[0];
      const dz = wall.to[1] - wall.from[1];
      const determinant = rayX * dz - rayZ * dx;
      if (Math.abs(determinant) < 1e-8) continue;

      const localX = wall.from[0] - camera.x;
      const localZ = wall.from[1] - camera.z;
      const distance = (localX * dz - localZ * dx) / determinant;
      const edge = (localX * rayZ - localZ * rayX) / determinant;
      if (distance < 0.025 || edge < 0 || edge > 1) continue;

      const projection = focal / distance;
      const start = Math.max(0, Math.ceil(horizon + (camera.eye - wall.top) * projection - 0.5));
      const end = Math.min(height, Math.ceil(horizon + (camera.eye - wall.bottom) * projection - 0.5));
      const along = Math.hypot(dx, dz) * edge;
      const directional = Math.abs(dx) > Math.abs(dz) ? 1 : 0.83;
      const light = wall.material === "glass" ? 0.95 : lightAt(distance) * directional;

      for (let y = start; y < end; y++) {
        const pixel = y * width + x;
        if (distance >= depth[pixel]) continue;
        depth[pixel] = distance;
        const vertical = camera.eye - wall.bottom - (y + 0.5 - horizon) / projection;
        colorAt(pixel, wall.color, light * wallLight(wall, along, vertical), DITHER[y & 3][x & 3]);
      }
    }
  }
}
