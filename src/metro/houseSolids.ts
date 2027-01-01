// What is solid of a house and its lot, and where a car stands in its driveway. Arithmetic only: houseKit.ts draws the same house from the same numbers.
import type { Home } from './cells.ts';
import { BASE_SIDES, H, fromHouse, houseLook } from './houseKit.ts';

const { half: HALF, front: FRONT, back: BACK, door: DOOR } = BASE_SIDES;
/** How thick the walls of a house are to whoever runs into them, half of it: nobody is ever inside. */
const THICK = 0.5;
/** Half a block wall. */
const BLOCK = 0.1;
/** The walls of a house go up out of reach of any jump from the ground; a yard wall is what it is. */
const [HOUSE_TOP, YARD_TOP] = [5, 1.8];

/** Adds a house's walls to a list of world/raisedRoads.ts's kind. */
export function yardWalls(h: Home, out: number[]): void {
  const l = houseLook(h);
  const side = HALF + l.ex;
  const [front, back, door] = [FRONT - l.ez, BACK + l.ez, DOOR - l.ez];
  const put = (x0: number, z0: number, x1: number, z1: number, half: number, top: number): void => {
    out.push(...fromHouse(h, x0, z0), ...fromHouse(h, x1, z1), half, -1, top, -1, top);
  };
  const i = THICK;
  put(-side + i, front + i, side - i, front + i, i, HOUSE_TOP);
  put(-side + i, back - i, side - i, back - i, i, HOUSE_TOP);
  put(-side + i, front + i, -side + i, back - i, i, HOUSE_TOP);
  put(side - i, front + i, side - i, back - i, i, HOUSE_TOP);
  // the garage before it
  const [a, b] = l.bits & H.left ? [-side, 0.1 - l.ex] : [-0.1 + l.ex, side];
  put(a + i, door + i, b - i, door + i, i, HOUSE_TOP);
  put(a + i, door + i, a + i, front, i, HOUSE_TOP);
  put(b - i, door + i, b - i, front, i, HOUSE_TOP);
  // the yard's
  const [west, east, rear, across] = [-side - l.left, side + l.right, back + l.back, front + 0.6];
  put(east, across, east, rear, BLOCK, YARD_TOP);
  put(west, rear, east, rear, BLOCK, YARD_TOP);
  if (l.right > 0.4) put(side, across, east, across, BLOCK, YARD_TOP);
  if (l.left > 0.4) put(west, across, -side, across, BLOCK, YARD_TOP);
  if (l.bits & H.leftWall) put(west, across, west, rear, BLOCK, YARD_TOP);
}

/** Whether something `r` across from its middle, planted at (x, z), would grow through the house or a yard wall, or stand in the driveway or the pool. */
export function inTheWay(h: Home, x: number, z: number, r: number): boolean {
  const l = houseLook(h);
  const turn = (h.deg * Math.PI) / 180;
  const [dx, dz] = [x - h.x, z - h.z];
  const s = dx * Math.cos(turn) + dz * Math.sin(turn);
  const t = dz * Math.cos(turn) - dx * Math.sin(turn); // (to the back)
  const side = HALF + l.ex;
  const [front, back, door] = [FRONT - l.ez, BACK + l.ez, DOOR - l.ez];
  const [west, east, rear, across] = [-side - l.left, side + l.right, back + l.back, front + 0.6];
  if (s < west - r || s > east + r || t > rear + r || t < door - l.front - r) return false;
  if (s > -side - r && s < side + r && t > door - r && t < back + r) return true;
  if (t > across - r && (s < west + r || s > east - r || t > rear - r || t < across + r)) return true;
  if (l.bits & H.pool && t > back) return true;
  return t < door && (l.bits & H.left ? s < 1 + r : s > -1 - r);
}

/** The middle of a car nose in before the garage, or null where the driveway is too short for one. */
export function drivewayOf(h: Home): { x: number; z: number; yaw: number } | null {
  const l = houseLook(h);
  if (l.front < 5.9) return null;
  const [x, z] = fromHouse(h, (l.bits & H.left ? -1 : 1) * (3 + l.ex), DOOR - l.ez - 3.1);
  return { x, z, yaw: (-h.deg * Math.PI) / 180 };
}
