// What stands on the bare lots along the Boulevard, worked out from their outlines (data/street/lots.json, scripts/bare-lots.mjs): the fence with its two ways
// in, the ruts between them, scrub, dirt piles, and on a building site the stores. A pure function of the lot and the roads; nothing in a lane, on pavement,
// in a building or on another thing. World metres. No three.js (checks/unit/barelots.test.mjs reads it).
import { DEUCE_STOPS_REAL } from '../realMap/deuceStops.ts';
import { REAL_PLACES } from '../realMap/places.ts';
import { nearestBoulevard } from '../world/boulevardLine.ts';
import { centroid, hash32, inRing, rng, ringArea } from '../world/buildingGen.ts';

export type Pt = [number, number];
export interface Lot {
  id: string;
  kind: string;
  acres: number;
  name: string;
  /** Not on the Boulevard. */
  off?: 1;
  /** No other district lays its ground. */
  lay?: 1;
  out: Pt[];
  /** What the map has on it or against it. */
  no: Pt[][];
}
/** The questions it asks of the roads (laneClear.ts). */
export interface Roads {
  blocks(x: number, z: number, radius?: number): boolean;
  paved(x: number, z: number, reach?: number): boolean;
}
export type Store = 'container' | 'pipes' | 'barriers' | 'blocks' | 'spools' | 'lumber';
export interface LotPlan {
  /** Runs of fence posts, 3 m apart. */
  fence: Pt[][];
  gates: Pt[];
  /** x, z, reach, seed. */
  plants: [number, number, number, number][];
  /** x, z, radius, height, seed. */
  piles: [number, number, number, number, number][];
  stores: { kind: Store; x: number; z: number; turned: boolean; seed: number }[];
  /** Middle lines of the ruts. */
  tracks: Pt[][];
  /** The board that says the land is to be had: where, and which way it looks. */
  board: { x: number; z: number; yaw: number } | null;
}

/** Half extents of each store, and how far apart they stay. */
export const STORE_HALF: Record<Store, readonly [number, number]> = { container: [3.05, 2.6], pipes: [2, 1.9], barriers: [4.2, 0.5], blocks: [2.6, 1.3], spools: [2.4, 1.1], lumber: [2.6, 1.4] };
/** Where a district of its own stands on a lot: the guitar tower's site on the Hard Rock's. */
const TAKEN = [{ x0: -88, x1: 58, z0: -738, z1: -638 }];
export const POST_M = 3;
/** From the fence to the pavement: the sidewalk's room. */
const WALK_M = 4.2;

/** What must stay open on a lot besides the roads: where the game sets him down (his car, the camera behind him, the view ahead), and the Deuce's stops. */
const OPEN: readonly (readonly [ax: number, az: number, bx: number, bz: number, r: number])[] = [
  ...REAL_PLACES.map((p) => {
    const [fx, fz] = [Math.sin(p.face), Math.cos(p.face)];
    return [p.lou[0] - fx * 10, p.lou[1] - fz * 10, p.lou[0] + fx * 26, p.lou[1] + fz * 26, 7] as const;
  }),
  // the car points north, and needs a run-up (checks/startSpots.mjs)
  ...REAL_PLACES.map((p) => [p.car[0], p.car[1], p.car[0], p.car[1] - 20, 7] as const),
  ...DEUCE_STOPS_REAL.map((s) => [s.x, s.z, s.x, s.z, 6] as const),
];
/** The roads, and the places above as if they were road too. */
function withOpen(road: Roads): Roads {
  const open = (x: number, z: number, reach: number): boolean =>
    OPEN.some(([ax, az, bx, bz, r]) => {
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - ax - dx * t, z - az - dz * t) < r + reach;
    });
  return { blocks: (x, z, r = 0.3) => road.blocks(x, z, r) || open(x, z, r), paved: (x, z, r = 0) => road.paved(x, z, r) || open(x, z, r) };
}

const toEdge = (x: number, z: number, ring: readonly Pt[]): number => {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

export function* planLot(lot: Lot, roads: Roads): Generator<string, LotPlan, void> {
  const road = withOpen(roads);
  const { out, no } = lot;
  const rnd = rng(hash32(lot.id));
  const xs = out.map((p) => p[0]), zs = out.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const built = (x: number, z: number, r: number): boolean => TAKEN.some((t) => x > t.x0 - r && x < t.x1 + r && z > t.z0 - r && z < t.z1 + r) || no.some((n) => inRing([x, z], n) || toEdge(x, z, n) < r);
  const free = (x: number, z: number, r: number): boolean => inRing([x, z], out) && toEdge(x, z, out) > r + 2.5 && !road.blocks(x, z, r + 0.5) && !road.paved(x, z, r + 1) && !built(x, z, r + 1);

  // the fence: in from the outline until it is off the pavement and its sidewalk
  const side = ringArea(out) > 0 ? -1 : 1;
  const posts: Pt[] = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[i], b = out[(i + 1) % out.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.5) continue;
    const n: Pt = [(side * (b[1] - a[1])) / len, (-side * (b[0] - a[0])) / len];
    const k = Math.max(1, Math.round(len / POST_M));
    for (let j = 0; j < k; j++) {
      const px = a[0] + ((b[0] - a[0]) * (j + 0.5)) / k, pz = a[1] + ((b[1] - a[1]) * (j + 0.5)) / k;
      for (let t = 1.2; t < 16; t += 0.6) {
        const x = px + n[0] * t, z = pz + n[1] * t;
        if (road.paved(x, z, WALK_M) || road.blocks(x, z, 1.5) || built(x, z, 0.8)) continue;
        if (inRing([x, z], out) && toEdge(x, z, out) > t * 0.85) posts.push([x, z]);
        break;
      }
    }
    if (i % 3 === 2) yield 'fence line';
  }
  // two ways in, at the post nearest the Boulevard and the one farthest from it, so nobody is shut in
  const gates: Pt[] = [];
  if (posts.length > 12) {
    const near = posts.reduce((m, p) => (nearestBoulevard(...p).d < nearestBoulevard(...m).d ? p : m));
    gates.push(near, posts.reduce((m, p) => (Math.hypot(p[0] - near[0], p[1] - near[1]) > Math.hypot(m[0] - near[0], m[1] - near[1]) ? p : m)));
  }
  const fence: Pt[][] = [];
  let run: Pt[] = [];
  const end = (): void => {
    if (run.length > 3) fence.push(run);
    run = [];
  };
  for (const p of [...posts, posts[0]].filter(Boolean)) {
    if (gates.some((g) => Math.hypot(p[0] - g[0], p[1] - g[1]) < 4.4)) end();
    else {
      const last = run[run.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > POST_M * 2.4) end();
      run.push(p);
    }
  }
  end();
  yield 'fence line';

  // the ruts: from gate to gate by way of the middle, and round
  const tracks: Pt[][] = [];
  const [mx, mz] = centroid(out);
  const span = Math.min(x1 - x0, z1 - z0);
  const lines: Pt[][] = gates.length ? [[gates[0], [mx + (rnd() - 0.5) * span * 0.3, mz + (rnd() - 0.5) * span * 0.3], gates[1]]] : [];
  if (lot.acres > 2) lines.push(Array.from({ length: 9 }, (_, i): Pt => [mx + Math.cos((i * Math.PI) / 4) * span * (0.24 + rnd() * 0.05), mz + Math.sin((i * Math.PI) / 4) * span * (0.24 + rnd() * 0.05)]));
  for (const line of lines) {
    let part: Pt[] = [];
    for (let i = 0; i + 1 < line.length; i++) {
      const at = (k: number): Pt => line[Math.max(0, Math.min(line.length - 1, k))];
      const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const n = Math.max(2, Math.round(Math.hypot(r[0] - q[0], r[1] - q[1]) / 4));
      for (let j = 0; j < n; j++) {
        const t = j / n;
        const c = [0, 1].map((k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3)) as Pt;
        if (inRing(c, out) && !road.paved(c[0], c[1], 1.4) && !built(c[0], c[1], 1.4)) part.push(c);
        else {
          if (part.length > 3) tracks.push(part);
          part = [];
        }
      }
    }
    if (part.length > 3) tracks.push(part);
    yield 'ruts';
  }

  const taken: [number, number, number][] = [];
  const clear = (x: number, z: number, r: number, apart = 1): boolean =>
    free(x, z, r) && !taken.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + r + apart) && !gates.some((g) => Math.hypot(g[0] - x, g[1] - z) < r + 8) && !tracks.some((t) => t.some((q) => Math.hypot(q[0] - x, q[1] - z) < r + 3));
  /** A spot with room for `r`, nearer `by` than anywhere when it is given; null when a few dozen tries find none. */
  const spot = (r: number, by?: readonly [Pt, number]): Pt | null => {
    for (let i = 0; i < 36; i++) {
      const x = by ? by[0][0] + (rnd() - 0.5) * 2 * by[1] : x0 + rnd() * (x1 - x0), z = by ? by[0][1] + (rnd() - 0.5) * 2 * by[1] : z0 + rnd() * (z1 - z0);
      if (clear(x, z, r)) return [x, z];
    }
    return null;
  };

  let board: LotPlan['board'] = null;
  if (lot.kind === 'vacant' && !lot.name && gates.length) {
    const street = nearestBoulevard(...gates[0]);
    const p = spot(1.6, [gates[0], 26]);
    if (p) {
      taken.push([p[0], p[1], 2.4]);
      board = { x: p[0], z: p[1], yaw: Math.atan2(street.x - p[0], street.z - p[1]) };
    }
  }
  const works = lot.kind === 'works';
  const stores: LotPlan['stores'] = [];
  const list: Store[] = works ? ['container', 'container', 'pipes', 'barriers', 'blocks', 'spools', 'lumber', 'container', 'pipes', 'barriers'] : ['barriers', 'blocks', 'barriers'];
  const yards = works ? Math.max(1, Math.min(4, Math.round(lot.acres / 6))) : 1;
  for (let y = 0; y < yards; y++) {
    const yard = spot(6, y === 0 && gates.length ? [gates[0], 70] : undefined);
    if (!yard) continue;
    for (const kind of works ? list : list.slice(0, 1 + Math.floor(rnd() * 3))) {
      const r = Math.hypot(...STORE_HALF[kind]);
      const p = spot(r, [yard, 26]);
      if (!p) continue;
      taken.push([p[0], p[1], r]);
      stores.push({ kind, x: p[0], z: p[1], turned: rnd() < 0.5, seed: Math.floor(rnd() * 1e9) });
    }
    yield 'stores';
  }
  const piles: LotPlan['piles'] = [];
  for (let i = 0, n = works ? Math.min(16, 3 + Math.round(lot.acres * 0.8)) : Math.min(6, 1 + Math.round(lot.acres * 0.3)); i < n; i++) {
    const r = works ? 2.6 + rnd() * 4 : 1.4 + rnd() * 1.8;
    const last = piles[piles.length - 1];
    const p = spot(r * 0.8, last && rnd() < 0.6 ? [[last[0], last[1]], 14] : undefined);
    if (!p) continue;
    taken.push([p[0], p[1], r * 0.8]);
    piles.push([p[0], p[1], r, r * (0.36 + rnd() * 0.12), Math.floor(rnd() * 1e9)]);
  }
  yield 'piles';

  // scrub grows in drifts, and along the foot of the fence
  const plants: LotPlan['plants'] = [];
  const most = Math.min(works ? 300 : 700, Math.round(lot.acres * (works ? 14 : 42)));
  for (let i = 0; i < most / 7; i++) {
    const c = spot(1);
    if (c) for (let j = 0; j < 7; j++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 11, r = 0.34 + rnd() ** 2 * 1.05;
      const [x, z] = [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d];
      if (clear(x, z, r, 0.2)) plants.push([x, z, r, Math.floor(rnd() * 1e9)]);
    }
    if (i % 6 === 5) yield 'scrub';
  }
  for (const f of fence) for (let i = 1; i < f.length; i += 2) {
    const [x, z] = [f[i][0] + (rnd() - 0.5) * 1.2, f[i][1] + (rnd() - 0.5) * 1.2], r = 0.2 + rnd() * 0.28;
    if (rnd() < 0.7 && !road.paved(x, z, 3) && !built(x, z, r)) plants.push([x, z, r, Math.floor(rnd() * 1e9)]);
  }
  yield 'scrub';
  return { fence, gates, plants, piles, stores, tracks, board };
}
