/**
 * The ground under Lou inside the Sphere. The building is round and has 103 rows of steps: as fixed boxes it would take tens of thousands, and every one
 * is looked at every time he moves. So the plan (plan.ts) is asked, cell by cell, what is solid round him, and a small fixed set of boxes in the world's list
 * is moved to where he is.
 */
import type { PlatformBox } from '../../builder.ts';
import { spansAt, toTS } from './plan.ts';
import type { Span } from './plan.ts';

/** A cell of the grid (m). A row of seats is 0.52 to 0.73 m deep. */
export const CELL = 0.25;
const spans: Span[] = [];
/** Below and above his feet: what is farther cannot matter in one frame. */
const DOWN = 3;
const UP = 4;

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  topY: number;
  isWall?: boolean;
}

/** What is solid at a point (offsets from the building's axis), into `out`. */
export type Solid = (x: number, z: number, out: Span[]) => void;
const inside: Solid = (x, z, out) => {
  const [t, s] = toTS(x, z);
  spansAt(t, s, out);
};

/** Fills `out` with the solids of the cells within `reach` of a point (offsets from the building's axis); its old entries are used again. Runs of equal cells along x are one box. */
export function cellBoxes(x: number, y: number, z: number, out: Box[], reach: number, solid: Solid = inside): Box[] {
  const i0 = Math.floor((x - reach) / CELL);
  const i1 = Math.floor((x + reach) / CELL);
  const j0 = Math.floor((z - reach) / CELL);
  const j1 = Math.floor((z + reach) / CELL);
  let n = 0;
  for (let j = j0; j <= j1; j++) {
    let last = n;
    for (let i = i0; i <= i1; i++) {
      solid((i + 0.5) * CELL, (j + 0.5) * CELL, spans);
      const from = n;
      for (const [a, b, wall] of spans) {
        if (b < y - DOWN || a > y + UP) continue;
        // the same solid as in the cell before: make that one longer
        let grown = false;
        for (let k = last; k < from; k++) {
          const p = out[k];
          if (p.minY === a && p.topY === b && p.isWall === wall && p.maxX === i * CELL) {
            p.maxX = (i + 1) * CELL;
            grown = true;
            break;
          }
        }
        if (grown) continue;
        const o = (out[n] ??= { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, topY: 0, isWall: false });
        o.minX = i * CELL;
        o.maxX = (i + 1) * CELL;
        o.minZ = j * CELL;
        o.maxZ = (j + 1) * CELL;
        o.minY = a;
        o.topY = b;
        o.isWall = wall;
        n++;
      }
      while (last < n && out[last].maxX < i * CELL) last++;
    }
  }
  out.length = n;
  return out;
}

/** The boxes in the world's list: `follow` puts them round a point (world metres). */
export function footing(cx: number, cz: number, y0: number, collider: () => PlatformBox, solid: Solid = inside, spare = SPARE): { follow(x: number, y: number, z: number): void; rest(): void; boxes: PlatformBox[] } {
  const boxes: PlatformBox[] = [];
  for (let i = 0; i < spare; i++) boxes.push(collider());
  const near: Box[] = [];
  let ax = Infinity;
  let ay = 0;
  let az = 0;
  return {
    boxes,
    /** He is nowhere near: every box waits out of the way. */
    rest() {
      if (ax === Infinity) return;
      ax = Infinity;
      for (const o of boxes) o.minY = o.topY = AWAY;
    },
    follow(x, y, z) {
      if (Math.abs(x - ax) < CELL && Math.abs(z - az) < CELL && Math.abs(y - ay) < 0.5) return;
      ax = x;
      ay = y;
      az = z;
      cellBoxes(x - cx, y - y0, z - cz, near, REACH, solid);
      if (near.length > spare) console.warn(`Sphere: ${near.length} solids round Lou, room for ${spare}`);
      for (let i = 0; i < spare; i++) {
        const o = boxes[i];
        const n = near[i];
        if (!n) {
          o.minY = o.topY = AWAY;
          continue;
        }
        o.minX = n.minX + cx;
        o.maxX = n.maxX + cx;
        o.minZ = n.minZ + cz;
        o.maxZ = n.maxZ + cz;
        o.minY = n.minY + y0;
        o.topY = n.topY + y0;
        o.isWall = n.isWall;
      }
    },
  };
}
/** How far round him the solids are kept (m), how many boxes there is room for, and where the unused ones wait. */
const REACH = 2.2;
const SPARE = 420;
const AWAY = -10000;

const hit: Span[] = [];
/**
 * What stops the camera. Its own test skips anything as small as a cell, so one block of the right size is put where the line from Lou to the camera
 * meets something solid (a thin rail does not count), and one more where the line a little to each side does.
 */
export function stoppers(cx: number, cz: number, y0: number, collider: () => PlatformBox): { aim(cat: { x: number; y: number; z: number }, cam: { x: number; y: number; z: number }, on: boolean): void } {
  const boxes = [collider(), collider(), collider()];
  const HALF = 0.48;
  return {
    aim(cat, cam, on) {
      const y = cat.y + 0.8;
      let dx = cam.x - cat.x;
      let dy = cam.y - y;
      let dz = cam.z - cat.z;
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      boxes.forEach((o, i) => {
        o.minY = o.topY = AWAY;
        if (!on) return;
        const side = [0, 0.3, -0.3][i];
        const flat = Math.hypot(dx, dz) || 1;
        for (let k = 0.3; k < 11; k += 0.12) {
          const open = Math.min(1, k); // (the side lines start at Lou too)
          const px = cat.x + dx * k - (dz / flat) * side * open;
          const py = y + dy * k;
          const pz = cat.z + dz * k + (dx / flat) * side * open;
          const [t, s] = toTS(px - cx, pz - cz);
          spansAt(t, s, hit);
          const h = py - y0;
          if (!hit.some(([a, b, wall]) => h > a && h < b && !(wall && b - a < 1.3))) continue;
          const mx = px + dx * (HALF + 0.12);
          const my = py + dy * (HALF + 0.12);
          const mz = pz + dz * (HALF + 0.12);
          o.minX = mx - HALF;
          o.maxX = mx + HALF;
          o.minZ = mz - HALF;
          o.maxZ = mz + HALF;
          o.minY = my - HALF;
          o.topY = my + HALF;
          o.isWall = true;
          return;
        }
      });
    },
  };
}
