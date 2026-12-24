// Where the trees and the lamps of the LINQ Promenade stand: numbers only, so a test can read them (heroLinqWalk.ts draws them).
import { FOUNTAIN, IN_N_OUT, PROMENADE_ROUNDS, SHOPS, WALK } from './heroLinqPlan.ts';

/** The two edges of the walk at x (world metres): [north, south]. */
export function edgesAt(x: number): [number, number] | null {
  const r = WALK.find((w) => x >= w[0] && x < w[1]);
  return r ? [r[2], r[3]] : null;
}

/** Whether a door he can go in by is within `r` metres along that side: nothing is put in front of one. */
const doorAt = (side: 'N' | 'S', x: number, r: number) => SHOPS.some((t) => t.enter && t.side === side && Math.abs((t.x0 + t.x1) / 2 - x) < r);

/** Where the lamps stand (world metres). */
export function lampSpots(): [number, number][] {
  const spots: [number, number][] = [];
  let side = 0;
  for (let x = 18; x < 408; x += 16.5) {
    const e = edgesAt(x);
    if (!e || (x > 222 && x < 252)) continue;
    side ^= 1;
    // clear of the patios where the walk is wide, and out of the middle where it is not; never before a door he can go in by
    const d = e[1] - e[0] < 13 ? 2.6 : 5.2;
    if (doorAt(side ? 'N' : 'S', x, 3)) continue;
    const z = side ? e[0] + d : e[1] - d;
    spots.push([x, z]);
  }
  return spots;
}

export interface Tree {
  x: number;
  z: number;
  kind: 'date' | 'fan' | 'leafy';
}

/** How far (x, z) is from the line where people walk, past half its width. */
function offRounds(x: number, z: number): number {
  let near = Infinity;
  for (const { points: r, width } of PROMENADE_ROUNDS) {
    for (let i = 0; i + 3 < r.length; i += 2) {
      const [dx, dz] = [r[i + 2] - r[i], r[i + 3] - r[i + 1]];
      const t = Math.min(1, Math.max(0, ((x - r[i]) * dx + (z - r[i + 1]) * dz) / (dx * dx + dz * dz)));
      near = Math.min(near, Math.hypot(r[i] + dx * t - x, r[i + 1] + dz * t - z) - width / 2);
    }
  }
  return near;
}

/** Every tree of the walk (world metres): one wherever two shops meet, then down both sides in front of them, outside the patios. */
export function treeSpots(): Tree[] {
  const trees: Tree[] = [];
  // tall ones only where the zipline is still high over the roofs
  const kindOf = (n: number, x: number): Tree['kind'] => (n % 3 === 0 ? 'leafy' : n % 3 === 1 || x > 262 ? 'date' : 'fan');
  for (const t of SHOPS) {
    if (t.x0 < 33 || (t.x0 > 215 && t.x0 < 253)) continue;
    const e = edgesAt(t.x0 + 0.1);
    if (!e) continue;
    const z = t.side === 'N' ? Math.max(t.z, e[0]) + 2.7 : Math.min(t.z, e[1]) - 2.7;
    if (doorAt(t.side, t.x0, 3)) continue;
    trees.push({ x: t.x0, z, kind: kindOf(trees.length + 1, t.x0) });
  }
  // the two old date palms before the Flamingo's door
  trees.push({ x: 94.6, z: -280.4, kind: 'date' }, { x: 110.4, z: -280.6, kind: 'date' });
  const lamp = lampSpots();
  let n = 0;
  for (const side of ['N', 'S'] as const) {
    for (let x = side === 'N' ? 117 : 121; x < 347; x += 8) {
      const t = SHOPS.find((s) => s.side === side && x >= s.x0 && x < s.x1);
      if (!t || t.enter || doorAt(side, x, 14) || (side === 'S' && x > 221 && x < IN_N_OUT.x1 + 4)) continue; // (nothing in the way to a door that opens)
      const off = t.patio ? t.patio + 1.3 : 2.7;
      const z = t.side === 'N' ? t.z + off : t.z - off;
      const clear = offRounds(x, z) > 1.2 && trees.every((o) => Math.hypot(o.x - x, o.z - z) > 3.6) && lamp.every(([lx, lz]) => Math.hypot(lx - x, lz - z) > 1.9) && FOUNTAIN.every(([fx, fz]) => Math.hypot(fx - x, fz - z) > 2.6);
      if (clear) trees.push({ x, z, kind: kindOf(n++, x) });
    }
  }
  return trees;
}
