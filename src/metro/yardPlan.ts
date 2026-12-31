// What stands outdoors in the valley's warehouse districts: which walls have loading docks, where trailers wait in rows and containers are stacked. Arithmetic only; yards.ts
// builds it, scripts/metro-map.mjs chooses the ground.
import { hash32 } from '../world/buildingGen.ts';

export type Ring = readonly (readonly [number, number])[];
/** On the wall (a dock) or in its own middle (a trailer); `yaw` as rotation.y: a dock looks away from its wall, a trailer to its nose. */
export interface Placed { x: number; z: number; yaw: number; seed: number }
export interface Stack extends Placed { high: number }

/** One dock to the next, and how far in front of the wall the trucks need the ground: a trailer, its tractor and room to swing. */
export const DOCK_M = 4.1;
export const COURT_M = 34;
/** A 53 ft trailer, a 40 ft container. */
export const TRAILER = { long: 16.15, wide: 2.6, high: 4.1 } as const;
export const BOX = { long: 12.19, wide: 2.44, high: 2.59 } as const;
const ACROSS = [-1.7, 1.7];
const OUT = [1.6, 6, 11, 16, 21, 26, COURT_M - 1];
const MOST = 36;

const seedAt = (x: number, z: number): number => hash32(`yard@${Math.round(x * 2)},${Math.round(z * 2)}`);

/** The docks of one warehouse: the wall that has room for the most of them (a big one has them on two), none where the ground in front is not free. */
export function docksOf(o: Ring, area: number, inside: (x: number, z: number) => boolean, free: (x: number, z: number) => boolean): Placed[] {
  const walls: Placed[][] = [];
  for (let i = 0; i < o.length; i++) {
    const [a, b] = [o[i], o[(i + 1) % o.length]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 26) continue;
    const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const side = inside((a[0] + b[0]) / 2 + uz * 1.2, (a[1] + b[1]) / 2 - ux * 1.2) ? -1 : 1;
    const [nx, nz] = [uz * side, -ux * side];
    const n = Math.min(MOST, Math.floor((long - 8) / DOCK_M));
    const from = (long - (n - 1) * DOCK_M) / 2;
    let run: Placed[] = [];
    let best: Placed[] = [];
    for (let k = 0; k < n; k++) {
      const [x, z] = [a[0] + ux * (from + k * DOCK_M), a[1] + uz * (from + k * DOCK_M)];
      if (OUT.every((d) => ACROSS.every((w) => free(x + nx * d + ux * w, z + nz * d + uz * w)))) run.push({ x, z, yaw: Math.atan2(nx, nz), seed: seedAt(x, z) });
      else run = [];
      if (run.length > best.length) best = run;
    }
    if (best.length > 2) walls.push([...best]);
  }
  walls.sort((p, q) => q.length - p.length);
  return walls.slice(0, area > 9000 ? 2 : 1).flat();
}

/** How full a stretch of a yard is: some are packed, some empty. */
const packed = (key: string): number => { const h = hash32(key) % 100; return h < 24 ? 0.12 : h < 58 ? 0.55 : 0.9; };

/** A block's own frame: where it begins, its long way and the way across, metres. */
function frameOf(o: Ring): { at: (s: number, t: number) => [number, number]; long: number; deep: number; across: number } {
  const [[ax, az], [bx, bz], [cx, cz]] = o;
  const [p, q] = [Math.hypot(bx - ax, bz - az), Math.hypot(cx - bx, cz - bz)];
  const flip = q > p;
  const [ux, uz] = flip ? [(cx - bx) / q, (cz - bz) / q] : [(bx - ax) / p, (bz - az) / p];
  const [vx, vz] = flip ? [(ax - bx) / p, (az - bz) / p] : [(cx - bx) / q, (cz - bz) / q];
  const [ox, oz] = flip ? [bx, bz] : [ax, az];
  return { at: (s, t) => [ox + ux * s + vx * t, oz + uz * s + vz * t], long: Math.max(p, q), deep: Math.min(p, q), across: Math.atan2(vx, vz) };
}

const [ROW, AISLE] = [17, 18];
/** Trailers in rows, noses to the aisle between, back to back with the next pair of rows; and the painted line on each one's left. */
export function trailerRows(o: Ring): { trailers: Placed[]; lines: Placed[] } {
  const f = frameOf(o);
  const pairs = Math.max(0, Math.floor((f.deep + 0.5) / (2 * ROW + AISLE)));
  const single = f.deep - pairs * (2 * ROW + AISLE) >= ROW + 12 ? 1 : 0;
  const rows: [number, number][] = [];
  for (let k = 0; k < pairs; k++) rows.push([k * (2 * ROW + AISLE) + ROW / 2, 1], [k * (2 * ROW + AISLE) + ROW * 1.5 + AISLE, -1]);
  if (single) rows.push([pairs * (2 * ROW + AISLE) + ROW / 2, 1]);
  const [trailers, lines]: [Placed[], Placed[]] = [[], []];
  const n = Math.floor((f.long - 6) / 4);
  for (const [t, to] of rows) {
    const [kx, kz] = f.at(0, t).map(Math.round);
    for (let i = 0; i <= n; i++) {
      const [lx, lz] = f.at((f.long - n * 4) / 2 + i * 4, t);
      lines.push({ x: lx, z: lz, yaw: f.across, seed: 0 });
      if (i === n) continue;
      const [x, z] = f.at((f.long - n * 4) / 2 + i * 4 + 2, t);
      const seed = seedAt(x, z);
      if ((seed % 1000) / 1000 < packed(`row@${kx},${kz},${Math.floor(i / 7)}`)) trailers.push({ x, z, yaw: f.across + (to > 0 ? 0 : Math.PI), seed });
    }
  }
  return { trailers, lines };
}

/** Lights on poles round a block, just off it, in the drives between. */
export function yardLamps(o: Ring): Placed[] {
  const f = frameOf(o);
  const out: Placed[] = [];
  const n = Math.max(1, Math.round(f.long / 48));
  for (let i = 0; i <= n; i++) for (const t of [-2.6, f.deep + 2.6]) {
    const [x, z] = f.at((f.long * i) / n, t);
    out.push({ x, z, yaw: f.across + Math.PI / 2, seed: 0 });
  }
  return out;
}

/** Containers in rows three wide, one to three high, room for the machine that lifts them between. */
export function containerStacks(o: Ring): Stack[] {
  const f = frameOf(o);
  const out: Stack[] = [];
  const along = Math.floor((f.long - 4) / (BOX.long + 0.35));
  const rows = Math.max(1, Math.floor((f.deep + 9) / 21));
  for (let r = 0; r < rows; r++) for (let i = 0; i < along; i++) {
    const [kx, kz] = f.at(i * 12.5, r * 21).map(Math.round);
    const fill = packed(`stack@${kx},${kz}`);
    for (let w = 0; w < 3; w++) {
      const [x, z] = f.at(2 + (i + 0.5) * (BOX.long + 0.35), 4 + r * 21 + (w - 1) * 2.62 + (f.deep - 8 - (rows - 1) * 21) / 2);
      const seed = seedAt(x, z);
      if ((seed % 1000) / 1000 >= fill) continue;
      out.push({ x, z, yaw: f.across + Math.PI / 2 + (seed & 1024 ? Math.PI : 0), seed, high: 1 + ((seed >>> 11) % 7 < 3 ? 1 : (seed >>> 11) % 7 < 5 ? 2 : 0) });
    }
  }
  return out;
}
