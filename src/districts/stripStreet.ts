// The street furniture of the true-size Boulevard (MAP-FIRST, 12-21): the dark green bollards with two white bands that line the Strip's curbs, the black
// rail at the corners that have footbridges (so people use them), the concrete walk behind the curb, green street-name signs on the signal mast arms, and shrubs in the planted medians.
// Placement is worked out from the generator's own surfaces; all coordinates below are district-local unless they say world.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Chunk, District } from '../world/roadGen.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import { hash32 } from '../world/hash.ts';
import * as R from '../world/realScale.ts';
import type { Rect } from './s1Median.ts';
import { BRIDGE_SETS, inSpan } from './stripBridges.ts';

/** A point on a curb, just off the carriageway, with the road's direction there. */
export interface CurbSpot {
  x: number;
  y: number;
  z: number;
  ux: number;
  uz: number;
  /** Unit vector away from the road. */
  nx: number;
  nz: number;
  /** How far the paving reaches behind this point before another road. */
  w: number;
  /** A post or a rail stands here (not under a stair, where only the paving goes on). */
  post: boolean;
  /** Which curb run it belongs to and its place in it: rail panels join neighbours of one run. */
  run: string;
  k: number;
}

/** Curb points are taken this far apart; a bollard stands at every second one. */
export const CURB_STEP = 1.2;
/** From the carriageway's edge to the post's middle. */
const OUT = 0.45;
/** Nothing stands where the curb point, or the curb this far before or after it, is on a road: that leaves the mouths of side streets and the corners open. */
const MOUTH = 2.5;
/** Widths of paving behind a curb, widest first: the Boulevard's walks are broad. */
const PAVE = [4.2, 2.8, 1.6];
/** Curbs this near a footbridge's end have the rail instead of bollards. */
const RAIL_R = 34;

const BOULEVARD = /las vegas boulevard/i;
const CROSS = /(tropicana|harmon|flamingo|spring mountain|sands|desert inn|d\.i\.|park) /i;

const carriageway = (m: string) => m === 'shoulder' || m === 'deck' || m.startsWith('road/');

/** Whether a district-local point is on one of the surfaces `take` accepts: the generator's own triangles, filed in squares so that a few thousand
 *  questions a tile cost a few milliseconds. */
function roadGrid(d: District, take: (material: string) => boolean): (x: number, z: number) => boolean {
  const CELL = 6;
  const cells = new Map<number, number[][]>();
  const key = (i: number, j: number) => i * 4096 + j;
  for (const p of d.parts) {
    if (!take(p.material)) continue;
    const v = p.positions;
    const ix = p.indices;
    for (let n = 0; n + 2 < ix.length; n += 3) {
      const t = [0, 1, 2].flatMap((c) => [v[ix[n + c] * 3], v[ix[n + c] * 3 + 2]]);
      for (let i = Math.floor(Math.min(t[0], t[2], t[4]) / CELL); i <= Math.floor(Math.max(t[0], t[2], t[4]) / CELL); i++)
        for (let j = Math.floor(Math.min(t[1], t[3], t[5]) / CELL); j <= Math.floor(Math.max(t[1], t[3], t[5]) / CELL); j++) {
          const list = cells.get(key(i, j));
          if (list) list.push(t);
          else cells.set(key(i, j), [t]);
        }
    }
  }
  return (x, z) =>
    !!cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some(([ax, az, bx, bz, cx, cz]) => {
      const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
      const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
      const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    });
}

/** A strip is cut into slices this long, and how far inside a carriageway a point must be to count (an edge's own curb does not). */
const CUT = 0.8;
const INSIDE = 0.3;

/** The district as it is drawn: a street's raised walks, curbs and medians stop where they reach another carriageway, instead of lying across the
 *  Boulevard at every crossing. The generator sweeps each of them as a strip (two vertices a section), so it is cut straight across. Only the
 *  drawing: the palms, shrubs and curb posts are placed from the uncut parts. */
export function clipAcross(d: District): District {
  const inside = (on: (x: number, z: number) => boolean) => (x: number, z: number) =>
    on(x + INSIDE, z + INSIDE) && on(x - INSIDE, z - INSIDE) && on(x + INSIDE, z - INSIDE) && on(x - INSIDE, z + INSIDE);
  const onCar = inside(roadGrid(d, carriageway));
  const onCarOrMedian = inside(roadGrid(d, (m) => m === 'median' || carriageway(m))); // a walk stops at a median too
  const parts = d.parts.map((p) => {
    if (p.material !== 'sidewalk' && p.material !== 'curb' && p.material !== 'median') return p;
    const n = p.positions.length / 6;
    if (!Number.isInteger(n) || p.indices.length !== (n - 1) * 6) return p; // not a two-vertex strip: drawn as it is
    const gone = p.material === 'sidewalk' ? onCarOrMedian : onCar;
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    let cut = false;
    for (let q = 0; q + 6 <= p.indices.length; q += 6) {
      const tris = Array.from(p.indices.subarray(q, q + 6));
      const low = Math.min(...tris) - (Math.min(...tris) % 2); // the quad's first vertex: two of one section, two of the next
      const at = (v: number, f: number, o: number, size: number, from: Float32Array) => from[(low + v) * size + o] * (1 - f) + from[(low + v + 2) * size + o] * f;
      const len = Math.hypot(at(0, 1, 0, 3, p.positions) - at(0, 0, 0, 3, p.positions), at(0, 1, 2, 3, p.positions) - at(0, 0, 2, 3, p.positions));
      const slices = Math.max(1, Math.ceil(len / CUT));
      for (let k = 0; k < slices; k++) {
        const f0 = k / slices;
        const f1 = (k + 1) / slices;
        const fm = (f0 + f1) / 2;
        const x = (at(0, fm, 0, 3, p.positions) + at(1, fm, 0, 3, p.positions)) / 2;
        const z = (at(0, fm, 2, 3, p.positions) + at(1, fm, 2, 3, p.positions)) / 2;
        if (gone(x, z)) {
          cut = true;
          continue;
        }
        // the slice keeps the quad's own winding
        const base = pos.length / 3;
        for (const [v, f] of [[0, f0], [1, f0], [0, f1], [1, f1]]) {
          pos.push(at(v, f, 0, 3, p.positions), at(v, f, 1, 3, p.positions), at(v, f, 2, 3, p.positions));
          uv.push(at(v, f, 0, 2, p.uvs), at(v, f, 1, 2, p.uvs));
        }
        for (const i of tris) index.push(base + i - low);
      }
    }
    return cut ? { ...p, positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: Uint32Array.from(index) } : p;
  });
  return { ...d, parts: parts.filter((p) => p.indices.length) };
}

/** The curbs of the Boulevard and its big cross streets: the right-hand edge of a one-way carriageway, both edges of a two-way road. */
export function curbSpots(d: District, sets: Chunk[], keepOut: readonly Rect[]): CurbSpot[] {
  const ways = new Map(sets.flatMap((c) => c.ways).map((w) => [w.id, w]));
  const onRoad = roadGrid(d, (m) => m === 'median' || carriageway(m));
  const out: CurbSpot[] = [];
  for (const p of d.parts) {
    if (!p.material.startsWith('road/')) continue;
    const way = ways.get(Number(p.id.split('/')[1]));
    const name = String((way?.tags as Record<string, string> | undefined)?.name ?? '');
    if (!way || !(BOULEVARD.test(name) || CROSS.test(name))) continue;
    const v = p.positions;
    const n = Math.floor(v.length / 6); // sections: the two edges
    const oneway = (way.tags as Record<string, string>).oneway === 'yes';
    for (const side of oneway ? [1] : [1, -1]) {
      let walked = 0;
      let k = 0;
      for (let i = 0; i + 1 < n; i++) {
        // this side's edge of the two sections: the vertex to the right (or left) of the way the road runs
        const tx0 = (v[(i + 1) * 6] + v[(i + 1) * 6 + 3] - v[i * 6] - v[i * 6 + 3]) / 2;
        const tz0 = (v[(i + 1) * 6 + 2] + v[(i + 1) * 6 + 5] - v[i * 6 + 2] - v[i * 6 + 5]) / 2;
        const len = Math.hypot(tx0, tz0);
        if (len < 1e-3) continue;
        const ux = tx0 / len;
        const uz = tz0 / len;
        const edge = (j: number) => {
          const first = ((v[j * 6] - v[j * 6 + 3]) * -uz + (v[j * 6 + 2] - v[j * 6 + 5]) * ux) * side > 0;
          const a = j * 6 + (first ? 0 : 3);
          const o = j * 6 + (first ? 3 : 0);
          const w = Math.hypot(v[a] - v[o], v[a + 2] - v[o + 2]) || 1;
          return { x: v[a], y: v[a + 1], z: v[a + 2], nx: (v[a] - v[o]) / w, nz: (v[a + 2] - v[o + 2]) / w };
        };
        const a = edge(i);
        const c = edge(i + 1);
        const run = Math.hypot(c.x - a.x, c.z - a.z);
        while (k * CURB_STEP <= walked + run && run > 0) {
          const f = Math.max(0, (k * CURB_STEP - walked) / run);
          const x = a.x + (c.x - a.x) * f + (a.nx + (c.nx - a.nx) * f) * OUT;
          const z = a.z + (c.z - a.z) * f + (a.nz + (c.nz - a.nz) * f) * OUT;
          const clear = !onRoad(x, z) && !onRoad(x + ux * MOUTH, z + uz * MOUTH) && !onRoad(x - ux * MOUTH, z - uz * MOUTH);
          if (clear) {
            const nx = a.nx + (c.nx - a.nx) * f;
            const nz = a.nz + (c.nz - a.nz) * f;
            const w = PAVE.find((q) => !onRoad(x + nx * (q - OUT), z + nz * (q - OUT)) && !onRoad(x + nx * (q / 2), z + nz * (q / 2))) ?? 0.6;
            const post = !keepOut.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
            out.push({ x, y: a.y + (c.y - a.y) * f, z, ux, uz, nx, nz, w, post, run: `${p.id}|${side}`, k });
          }
          k++;
        }
        walked += run;
      }
    }
  }
  return out;
}

/** Whether a district-local point is near a footbridge (district origin (ox, oz) in world metres). */
export function atABridge(x: number, z: number, ox: number, oz: number): boolean {
  const wx = x + ox;
  const wz = z + oz;
  return BRIDGE_SETS.some((s) => s.decks.some((d) => Math.hypot(wx - d.a[0], wz - d.a[1]) < RAIL_R || Math.hypot(wx - d.b[0], wz - d.b[1]) < RAIL_R));
}

/** "West Flamingo Road" as the blue-collar green blade says it: "Flamingo Rd". */
export function bladeName(name: string): string {
  return name
    .replace(/^(North|South|East|West) /, '')
    .replace(/\bRoad$/, 'Rd')
    .replace(/\bAvenue$/, 'Ave')
    .replace(/\bBoulevard$/, 'Blvd')
    .replace(/\bDrive$/, 'Dr')
    .replace(/\bStreet$/, 'St')
    .replace(/\bLane$/, 'Ln')
    .replace('Wilbur Clark D.I. Rd', 'Desert Inn Rd');
}

export interface Blade {
  x: number;
  y: number;
  z: number;
  /** Width, and the unit vector it faces (back along the approach). */
  w: number;
  face: [number, number];
  name: string;
}

/** One street-name blade for each signal mast arm, naming the named road that crosses under it. */
export function blades(d: District, sets: Chunk[], ox: number, oz: number): Blade[] {
  const named = sets.flatMap((c) => c.ways).filter((w) => w.k === 'road' && (w.tags as Record<string, string>).name && /primary|secondary|tertiary/.test(w.cls));
  const out: Blade[] = [];
  for (const e of d.entities) {
    if (e.kind !== 'signal' || !e.heads) continue;
    const at = e.at as [number, number, number];
    const face = e.face as [number, number];
    const far = (e.heads as [number, number, number][])[2];
    const arm = Math.hypot(far[0] - at[0], far[2] - at[2]) / 0.95;
    let best = 45;
    let name = '';
    for (const w of named) {
      for (let i = 0; i + 1 < w.pts.length; i++) {
        const [ax, az] = w.pts[i];
        const dx = w.pts[i + 1][0] - ax;
        const dz = w.pts[i + 1][1] - az;
        const l = Math.hypot(dx, dz) || 1;
        if (Math.abs((dx * face[0] + dz * face[1]) / l) > 0.7) continue; // runs the way the driver is going: not the cross street
        const t = Math.max(0, Math.min(1, ((at[0] - ax) * dx + (at[2] - az) * dz) / (l * l)));
        const dist = Math.hypot(at[0] - ax - dx * t, at[2] - az - dz * t);
        if (dist < best) {
          best = dist;
          name = bladeName((w.tags as Record<string, string>).name);
        }
      }
    }
    const width = Math.min(2.4, arm * 0.27);
    if (!name || width < 1.2) continue;
    const ux = (far[0] - at[0]) / (arm * 0.95);
    const uz = (far[2] - at[2]) / (arm * 0.95);
    // between the first and second heads, hung from the arm
    out.push({ x: at[0] + ux * arm * 0.5 - ox, y: at[1] + 5.62, z: at[2] + uz * arm * 0.5 - oz, w: width, face, name });
  }
  return out;
}

export interface Lamp {
  /** Foot of the pole and the middle of its head, district-local. */
  at: [number, number, number];
  head: [number, number, number];
  height: number;
  /** A curb lamp of this file's own: it needs its solid (the generator's poles have theirs). */
  solid: boolean;
}

/** A curb lamp every LAMP_EVERY curb points (36 m), this high. */
const LAMP_EVERY = 30;
const LAMP_H = 10.5;

/**
 * Lamps along the curbs, behind the bollards, their arms over the road: the generator stands its lamps in the median, where on a paired road most
 * land in the other side's lane and are left out, so long stretches had none. As entities for the generator's furniture (which gives them their glow,
 * light and pool of light on the road); `lamps` then draws them. None beside or under a footbridge deck.
 */
export function curbLamps(spots: readonly CurbSpot[], ox: number, oz: number): District['entities'] {
  return spots
    .filter((s) => s.post && s.w >= 1.6 && s.k % LAMP_EVERY === LAMP_EVERY / 2)
    .filter((s) => !BRIDGE_SETS.some((set) => set.decks.some((d) => inSpan(s.x + ox, s.z + oz, { ...d, w: d.w + 6 }))))
    .map((s) => {
      const x = s.x + ox + s.nx * 0.9;
      const z = s.z + oz + s.nz * 0.9;
      return {
        id: `${s.run}/curblamp#${s.k}`,
        kind: 'pole',
        prim: 'P16',
        role: 'solid',
        lit: true,
        curb: true,
        height: LAMP_H,
        yaw: Math.atan2(s.uz, s.ux),
        lamp: [x - s.nx * 2.6, s.y + LAMP_H - 0.45, z - s.nz * 2.6],
        at: [x, s.y, z],
      } as District['entities'][number];
    });
}

/** Where the generator stood its street lamps: plantStreet draws them again, in place of its square-armed ones. */
export function lamps(d: District, ox: number, oz: number): Lamp[] {
  return d.entities
    .filter((e) => e.kind === 'pole' && e.lamp)
    .map((e) => {
      const at = e.at as [number, number, number];
      const head = e.lamp as [number, number, number];
      return { at: [at[0] - ox, at[1], at[2] - oz], head: [head[0] - ox, head[1], head[2] - oz], height: e.height as number, solid: !!e.curb };
    });
}

export interface Shrub {
  x: number;
  y: number;
  z: number;
  r: number;
  tone: number;
}

/** Low planting down the median bands, staggered about their middle, never over a carriageway (where two run close, one's median can lie under the other). */
export function medianShrubs(d: District, keepOut: readonly Rect[], spacing = 1.6): Shrub[] {
  const out: Shrub[] = [];
  const onCar = roadGrid(d, carriageway);
  for (const p of d.parts) {
    if (p.material !== 'median') continue;
    const v = p.positions;
    const n = Math.floor(v.length / 6);
    let walked = 0;
    let k = 0;
    for (let i = 0; i + 1 < n; i++) {
      const mid = (j: number) => ({ x: (v[j * 6] + v[j * 6 + 3]) / 2, y: (v[j * 6 + 1] + v[j * 6 + 4]) / 2, z: (v[j * 6 + 2] + v[j * 6 + 5]) / 2, w: Math.hypot(v[j * 6] - v[j * 6 + 3], v[j * 6 + 2] - v[j * 6 + 5]) });
      const a = mid(i);
      const c = mid(i + 1);
      const run = Math.hypot(c.x - a.x, c.z - a.z);
      while (run > 0 && (k + 0.5) * spacing <= walked + run) {
        const f = Math.max(0, ((k + 0.5) * spacing - walked) / run);
        const seed = hash32(`${p.id}~${k}`);
        const w = a.w + (c.w - a.w) * f;
        const r = 0.22 + (seed % 100) / 600;
        const off = (((seed >>> 8) % 100) / 100 - 0.5) * Math.max(0, w - 2 * r - 0.3);
        const x = a.x + (c.x - a.x) * f - ((c.z - a.z) / run) * off;
        const z = a.z + (c.z - a.z) * f + ((c.x - a.x) / run) * off;
        k++;
        if (w < 1.3 || (seed >>> 16) % 5 === 0 || [-r, 0, r].some((q) => onCar(x + q, z) || onCar(x, z + q)) || keepOut.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)) continue;
        out.push({ x, y: a.y + (c.y - a.y) * f, z, r, tone: (seed >>> 4) % 3 });
      }
      walked += run;
    }
  }
  return out;
}

export interface Stripe {
  x: number;
  z: number;
  /** The way the walker goes; the bar lies across it. */
  yaw: number;
  w: number;
  /** How long along `yaw`: a crosswalk's bar unless given. */
  len?: number;
}

/**
 * Paint at the crossings the map marks (signalled, marked, zebra or uncontrolled ones): bars across the carriageway the crossing's node is on, and,
 * where a traffic signal lies ahead of the traffic, a stop line 2.4 m before them. `box` is the tile's [x0, z0, x1, z1].
 */
export function junctionPaint(d: District, chunks: readonly Chunk[], box: readonly [number, number, number, number], ox: number, oz: number): Stripe[] {
  const onCar = roadGrid(d, carriageway);
  const ways = chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road');
  const nodes = chunks.flatMap((c) => c.nodes);
  const signals = nodes.filter((n) => n.tags?.highway === 'traffic_signals' || n.tags?.crossing === 'traffic_signals');
  const marked = /traffic_signals|marked$|zebra|uncontrolled/;
  const out: Stripe[] = [];
  for (const n of nodes) {
    if (n.tags?.highway !== 'crossing' || !marked.test(n.tags.crossing ?? '') || /unmarked/.test(n.tags.crossing ?? '')) continue;
    if (n.x < box[0] || n.x >= box[2] || n.z < box[1] || n.z >= box[3]) continue;
    // the road through the node, and which way it runs there (traffic goes with the points on a one-way)
    let way: (typeof ways)[number] | undefined;
    let ux = 0;
    let uz = 0;
    for (const w of ways) {
      const i = w.pts.findIndex(([x, z]) => Math.abs(x - n.x) < 0.3 && Math.abs(z - n.z) < 0.3);
      if (i < 0) continue;
      const a = w.pts[Math.max(0, i - 1)];
      const b = w.pts[Math.min(w.pts.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      [ux, uz, way] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len, w];
      break;
    }
    if (!way) continue;
    const x = n.x - ox;
    const z = n.z - oz;
    // the normal to the driver's right
    const nx = -uz;
    const nz = ux;
    const reach = (side: number): number => {
      let s = 0;
      while (s < 16 && onCar(x + nx * side * (s + 0.5), z + nz * side * (s + 0.5))) s += 0.5;
      return s;
    };
    const right = reach(1);
    const left = reach(-1);
    if (right + left < 4) continue;
    for (let s = -left + 0.5; s <= right - 0.3; s += 1.2) out.push({ x: x + nx * s, z: z + nz * s, yaw: Math.atan2(nx, nz), w: 3 });
    // stop lines: for the traffic with the way (and, on a two-way road, the traffic against it, on its own half)
    const oneway = way.tags?.oneway === 'yes' || way.tags?.junction === 'roundabout';
    for (const dir of oneway ? [1] : [1, -1]) {
      const ahead = signals.some((q) => {
        const f = ((q.x - n.x) * ux + (q.z - n.z) * uz) * dir;
        return f > 2 && f < 45 && Math.abs((q.x - n.x) * nx + (q.z - n.z) * nz) < 20;
      });
      if (!ahead) continue;
      const [lo, hi] = oneway ? [-left, right] : dir > 0 ? [0.1, right] : [-left, -0.1];
      const mid = (lo + hi) / 2;
      out.push({ x: x + nx * mid - ux * dir * 2.4, z: z + nz * mid - uz * dir * 2.4, yaw: Math.atan2(ux, uz), w: hi - lo - 0.3, len: 0.45 });
    }
  }
  return out;
}

/**
 * Painted bars where a walkers' route crosses a carriageway, so that nobody crosses bare asphalt. `routes` are flat [x, z, ...] world polylines. Only a
 * stretch with pavement or ground at both ends that goes across the traffic is a crossing; a route that runs along a road is left unpainted.
 */
export function crosswalks(d: District, routes: ReadonlyArray<{ points: readonly number[]; width: number }>, lanes: ReadonlyArray<{ points: readonly number[] }>, ox: number, oz: number): Stripe[] {
  // whether the nearest lane to a sample runs across the way the walker goes (within 35 degrees of square)
  const across = (s: { x: number; z: number; yaw: number }): boolean => {
    let best = 8;
    let dot = 1;
    for (const lane of lanes) {
      const p = lane.points;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i];
        const dz = p[i + 3] - p[i + 1];
        const t = Math.max(0, Math.min(1, ((s.x + ox - p[i]) * dx + (s.z + oz - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
        const dist = Math.hypot(s.x + ox - p[i] - dx * t, s.z + oz - p[i + 1] - dz * t);
        if (dist < best) {
          best = dist;
          dot = Math.abs(Math.sin(s.yaw) * dx + Math.cos(s.yaw) * dz) / (Math.hypot(dx, dz) || 1);
        }
      }
    }
    return dot < 0.57;
  };
  const onCar = roadGrid(d, carriageway);
  const out: Stripe[] = [];
  const done = new Set<string>();
  for (const route of routes) {
    const p = route.points;
    let run: { x: number; z: number; yaw: number }[] = [];
    let started = false; // the route was off the road before this run
    let off = false;
    let carry = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i];
      const dz = p[i + 3] - p[i + 1];
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      let s = carry;
      for (; s < len; s += 0.6) {
        const x = p[i] + (dx * s) / len - ox;
        const z = p[i + 1] + (dz * s) / len - oz;
        if (onCar(x, z)) {
          if (!run.length) started = off;
          run.push({ x, z, yaw });
          continue;
        }
        off = true;
        // every second sample is a bar: 0.6 m of paint, 0.6 m of road
        if (started && run.length >= 5 && run.length <= 100 && [0.2, 0.5, 0.8].every((f) => across(run[Math.floor(run.length * f)])))
          for (let k = 0; k < run.length; k += 2) {
            const key = `${Math.round(run[k].x)},${Math.round(run[k].z)}`;
            if (!done.has(key)) out.push({ ...run[k], w: Math.min(3.6, Math.max(2.4, route.width)) });
            done.add(key);
          }
        run = [];
      }
      carry = s - len;
    }
  }
  return out;
}

/** Builds the lot into `b`. `spots` from curbSpots; (ox, oz) is the district's origin in world metres. */
export function plantStreet(b: DistrictBuilder, spots: readonly CurbSpot[], signs: readonly Blade[], shrubs: readonly Shrub[], posts: readonly Lamp[], stripes: readonly Stripe[], ox: number, oz: number): void {
  const std = (o: THREE.MeshStandardMaterialParameters) => b.res.material(new THREE.MeshStandardMaterial(o));
  const post = std({ color: 0x17302a, roughness: 0.55, metalness: 0.45 });
  const band = std({ color: 0xe8ecef, roughness: 0.4, emissive: 0xbfd4ff, emissiveIntensity: 0.02 });
  const iron = std({ color: 0x141518, roughness: 0.6, metalness: 0.5 });
  const greens = [0x3f5f2c, 0x5d7a35, 0x7d8d52].map((color) => std({ color, roughness: 1, flatShading: true }));
  const mg = new Merger();

  const rail = spots.map((s) => atABridge(s.x, s.z, ox, oz));
  // the concrete walk behind the curb, a hair above the road's level (no step for Lou; the generator's curb face makes the lip)
  const walk = std({ color: 0xb9b0a4, roughness: 0.92 });
  const at: number[] = [];
  spots.forEach((s, i) => {
    const t = spots[i + 1];
    if (!t || t.run !== s.run || t.k !== s.k + 1) return;
    const corner = (q: CurbSpot, d: number) => [q.x + q.nx * d, q.y + 0.02, q.z + q.nz * d];
    const [a, b0, c, e] = [corner(s, -OUT), corner(s, s.w - OUT), corner(t, t.w - OUT), corner(t, -OUT)];
    // wound so that the face looks up
    const up = (b0[2] - a[2]) * (c[0] - a[0]) - (b0[0] - a[0]) * (c[2] - a[2]) > 0;
    at.push(...(up ? [...a, ...b0, ...c, ...a, ...c, ...e] : [...a, ...c, ...b0, ...a, ...e, ...c]));
  });
  if (at.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.computeVertexNormals();
    mg.add(g, walk, false);
  }

  spots.forEach((s, i) => {
    const next = spots[i + 1];
    if (!s.post) return;
    if (rail[i]) {
      const joined = next && next.post && rail[i + 1] && next.run === s.run && next.k === s.k + 1;
      mg.box(iron, s.x, s.y + 0.56, s.z, 0.07, 1.12, 0.07);
      if (!joined) return;
      const dx = next.x - s.x;
      const dz = next.z - s.z;
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      for (const h of [1.06, 0.22]) mg.box(iron, s.x + dx / 2, s.y + h, s.z + dz / 2, 0.05, 0.06, len, yaw);
      for (let q = 1; q < 6; q++) mg.box(iron, s.x + (dx * q) / 6, s.y + 0.64, s.z + (dz * q) / 6, 0.025, 0.84, 0.025, yaw);
      // one box for a panel that runs nearly along x or z, two small ones for a slanted one, so that it is still a thin wall
      if (Math.min(Math.abs(dx), Math.abs(dz)) < 0.2) b.collider(Math.min(s.x, next.x) - 0.08, Math.max(s.x, next.x) + 0.08, Math.min(s.z, next.z) - 0.08, Math.max(s.z, next.z) + 0.08, s.y, s.y + 1.1, true);
      else for (const f of [0.25, 0.75]) b.collider(s.x + dx * f - 0.3, s.x + dx * f + 0.3, s.z + dz * f - 0.3, s.z + dz * f + 0.3, s.y, s.y + 1.1, true);
      return;
    }
    if (s.k % 2) return;
    const body = new THREE.CylinderGeometry(0.11, 0.125, 1.0, 6);
    mg.at(post, body, s.x, s.y + 0.5, s.z);
    for (const h of [0.72, 0.86]) mg.at(band, new THREE.CylinderGeometry(0.119, 0.119, 0.06, 6, 1, true), s.x, s.y + h, s.z);
    b.collider(s.x - 0.13, s.x + 0.13, s.z - 0.13, s.z + 0.13, s.y, s.y + 1.0, true);
  });

  // street lamps: a tapered grey pole, an arm that sweeps up and over, and the flat head the light comes from
  const zinc = std({ color: 0x8b9299, roughness: 0.45, metalness: 0.65 });
  for (const lamp of posts) {
    const [x, y, z] = lamp.at;
    const [hx, hy, hz] = lamp.head;
    const p = (f: number, up: number) => new THREE.Vector3(x + (hx - x) * f, y + up, z + (hz - z) * f);
    const h = lamp.height;
    mg.beam(zinc, p(0, 0), p(0, h - 1.3), 0.17, 8, 0.1);
    mg.beam(zinc, p(0, h - 1.3), p(0.14, h - 0.55), 0.1, 6, 0.085);
    mg.beam(zinc, p(0.14, h - 0.55), p(0.45, h - 0.18), 0.085, 6, 0.07);
    mg.beam(zinc, p(0.45, h - 0.18), p(0.95, h - 0.33), 0.07, 6, 0.06);
    mg.box(zinc, hx, hy + 0.14, hz, 0.42, 0.16, 0.85, Math.atan2(hx - x, hz - z));
    mg.box(zinc, x, y + 0.2, z, 0.5, 0.4, 0.5);
    if (lamp.solid) b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, y, y + h, true);
  }

  // the crosswalks' bars, a finger above the asphalt
  const paint = std({ color: 0xdcdcd6, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const s of stripes) mg.box(paint, s.x, R.y(s.x + ox, s.z + oz) + 0.012, s.z, s.w, 0.012, s.len ?? 0.55, s.yaw);

  const faces = new Map<string, THREE.Material>();
  for (const sign of signs) {
    let m = faces.get(sign.name);
    if (!m) faces.set(sign.name, (m = std({ map: nameTexture(b, sign.name), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 })));
    const yaw = Math.atan2(sign.face[0], sign.face[1]);
    for (const turn of [0, Math.PI]) {
      // both sides read the right way round
      const g = new THREE.PlaneGeometry(sign.w, 0.56);
      mg.at(m, g, sign.x + (turn ? -1 : 1) * sign.face[0] * 0.02, sign.y, sign.z + (turn ? -1 : 1) * sign.face[1] * 0.02, yaw + turn);
    }
  }

  const bush = new THREE.IcosahedronGeometry(1, 0);
  for (const s of shrubs) {
    const g = bush.clone();
    g.scale(s.r, s.r * 0.65, s.r);
    mg.at(greens[s.tone], g, s.x, s.y + s.r * 0.5, s.z, (s.x * 7 + s.z * 3) % 6.28);
  }
  bush.dispose();

  const meshes = mg.flush(b);
  for (const mesh of meshes) mesh.castShadow = false;
  adopt(b, meshes);
  b.nightGlow(band, 0.02, 0.7); // reflective tape catches headlights
}

/** A green blade with the street's name in white, as wide as it is read. */
function nameTexture(b: DistrictBuilder, name: string): THREE.Texture {
  const canvas = b.res.canvas(512, 120);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#0b6b43';
  g.fillRect(0, 0, 512, 120);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 500, 108);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 66px Arial, sans-serif';
  g.fillText(name, 256, 64, 470);
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
