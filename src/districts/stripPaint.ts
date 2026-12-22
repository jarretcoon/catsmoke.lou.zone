// The paint of the true-size Strip that the road textures cannot carry: stop lines at the signals, turn arrows where the map gives a lane a turn
// (`turn:lanes`), the solid line beside a turn lane, and the red curbs of the Boulevard. All read from the traffic lanes, so paint and cars agree.
// Plain geometry (no three, no page), so checks/unit can hold it to that. Coordinates are world metres unless they say otherwise.
import { inJunction, junctionCuts, signalJunctions } from '../world/roadgen/junctions.ts';
import type { Junction } from '../world/roadgen/junctions.ts';
import type { LifeLane } from '../world/roadgen/paths.ts';
import type { ChunkNode, ChunkWay } from '../world/roadgen/types.ts';
import type { CurbSpot } from './stripClip.ts';
import type { Stripe } from './stripCrossings.ts';

/** A stop line is 0.4 m deep and stands this far short of the crossing road's edge. */
const STOP_M = 0.4;
const STOP_BACK_M = 1.2;
/** Where the arrows' tails are, metres back from the stop line, and the solid line beside a turn lane. */
const ARROWS_BACK_M = [6, 24];
const SOLID_M = 30;
const LINE_M = 0.12;

type Turn = 'left' | 'through' | 'right';
type P = [number, number];

/** Metres along the arrow from its tail, and to its left. Through is 3 m long; a turn's head points across the lane. */
const SHAFT: P[] = [[0, 0.08], [0, -0.08], [1.8, -0.08], [1.8, 0.08]];
const SHORT_SHAFT: P[] = [[0, 0.08], [0, -0.08], [1.5, -0.08], [1.5, 0.08]];
const HEAD: P[] = [[1.8, -0.3], [3, 0], [1.8, 0.3]];
const ELBOW: P[] = [[1.34, -0.08], [1.66, -0.08], [1.66, 0.5], [1.34, 0.5]];
const TURN_HEAD: P[] = [[1.1, 0.5], [1.9, 0.5], [1.5, 1.05]];
const mirrored = (shape: P[]): P[] => shape.map(([u, v]) => [u, -v] as P).reverse();

/** The arrow's shapes (each a convex ring) for a lane that may go these ways. */
export function arrowShapes(turns: readonly Turn[]): P[][] {
  const out: P[][] = [];
  if (turns.includes('through')) out.push(SHAFT, HEAD);
  else out.push(SHORT_SHAFT);
  if (turns.includes('left')) out.push(ELBOW, TURN_HEAD);
  if (turns.includes('right')) out.push(mirrored(ELBOW), mirrored(TURN_HEAD));
  return out;
}

/** What one `turn:lanes` entry allows; empty for a lane the map says nothing of. */
export function turnsOf(entry: string): Turn[] {
  const out = new Set<Turn>();
  for (const word of entry.split(';')) {
    if (word === 'left' || word === 'sharp_left' || word === 'reverse') out.add('left');
    else if (word === 'right' || word === 'sharp_right') out.add('right');
    else if (word === 'through' || word.startsWith('slight_')) out.add('through');
  }
  return [...out];
}

/** The point and direction `s` metres along a flat [x, z, ...] line. */
function along(p: readonly number[], s: number): { x: number; z: number; ux: number; uz: number } {
  let left = s;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i];
    const dz = p[i + 3] - p[i + 1];
    const len = Math.hypot(dx, dz) || 1e-9;
    if (left <= len || i + 5 >= p.length) return { x: p[i] + (dx * left) / len, z: p[i + 1] + (dz * left) / len, ux: dx / len, uz: dz / len };
    left -= len;
  }
  return { x: p[0], z: p[1], ux: 1, uz: 0 };
}

const lengthOf = (p: readonly number[]): number => {
  let s = 0;
  for (let i = 0; i + 3 < p.length; i += 2) s += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
  return s;
};

/**
 * Metres along the lane to the near side of the first junction it enters from outside; null if it starts inside one or enters none. Measured along
 * the road, not to where this lane meets the circle, so that the lanes side by side stop on one straight line.
 */
export function entersAt(p: readonly number[], junctions: readonly Junction[]): number | null {
  if (junctions.some((j) => Math.hypot(p[0] - j.x, p[1] - j.z) < j.r)) return null;
  let s = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const a: P = [p[i], p[i + 1]];
    const b: P = [p[i + 2], p[i + 3]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cut = junctionCuts(junctions, a, b)[0];
    if (cut !== undefined) {
      const [x, z] = [a[0] + (b[0] - a[0]) * cut, a[1] + (b[1] - a[1]) * cut];
      const j = junctions.reduce((best, k) => (Math.abs(Math.hypot(x - k.x, z - k.z) - k.r) < Math.abs(Math.hypot(x - best.x, z - best.z) - best.r) ? k : best));
      return s + ((j.x - a[0]) * (b[0] - a[0]) + (j.z - a[1]) * (b[1] - a[1])) / len - j.r;
    }
    s += len;
  }
  return null;
}

/** A ring of a shape whose own frame is (forward, left) at `at`, as triangles [x, z, ...] wound to face up. */
function place(out: number[], ring: readonly P[], at: { x: number; z: number; ux: number; uz: number }): void {
  const world = ring.map(([u, v]): P => [at.x + at.ux * u + at.uz * v, at.z + at.uz * u - at.ux * v]);
  for (let i = 1; i + 1 < world.length; i++) triangle(out, world[0], world[i], world[i + 1]);
}

function triangle(out: number[], a: P, b: P, c: P): void {
  const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
  out.push(...a, ...(up ? b : c), ...(up ? c : b));
}

interface Lane {
  lane: LifeLane;
  way: number;
  /** +1 along the way's points, -1 against them; `k` counts from the driver's right. */
  dir: 1 | -1;
  k: number;
  run: string;
}

function parse(lane: LifeLane): Lane | null {
  const m = /^(way\/(\d+)[^/]*)\/lane([+-])(\d+)$/.exec(lane.id);
  return m ? { lane, run: `${m[1]}${m[3]}`, way: Number(m[2]), dir: m[3] === '+' ? 1 : -1, k: Number(m[4]) } : null;
}

/** Far enough back along a lane to hold the arrows and the turn-lane line. */
const LEAD_M = 60;

/**
 * The map cuts its ways often, at crossings and tag changes, so an approach lane may be a few metres long. This puts the lanes that lead into each
 * one in front of it, until it is long enough to carry the paint.
 */
function leads(parsed: readonly Lane[], junctions: readonly Junction[]): (p: readonly number[]) => readonly number[] {
  const cell = (x: number, z: number): string => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
  const ends = new Map<string, (readonly number[])[]>();
  for (const { lane } of parsed) {
    const p = lane.points;
    const k = cell(p[p.length - 2], p[p.length - 1]);
    (ends.get(k) ?? ends.set(k, []).get(k)!).push(p);
  }
  return (start) => {
    let pts = start;
    for (let hop = 0; hop < 6 && lengthOf(pts) < LEAD_M; hop++) {
      const [x, z] = [pts[0], pts[1]];
      const u = along(pts, 0);
      let before: readonly number[] | undefined;
      for (const dx of [-4, 0, 4]) {
        for (const dz of [-4, 0, 4]) {
          before ??= ends.get(cell(x + dx, z + dz))?.find((q) => {
            const d = along(q, lengthOf(q));
            return Math.hypot(q[q.length - 2] - x, q[q.length - 1] - z) < 0.6 && d.ux * u.ux + d.uz * u.uz > 0.9 && entersAt(q, junctions) === null;
          });
        }
      }
      if (!before) break;
      pts = [...before, ...pts.slice(2)];
    }
    return pts;
  };
}

/**
 * Stop lines, arrows and turn-lane lines for a tile, as flat triangles [x, z, ...] wound to face up. `taken` is paint already laid (the crossings
 * and their stop lines, world metres): no second stop line stands by it, and the arrows keep behind it. Only marks inside `box` are kept.
 */
export function lanePaint(lanes: readonly LifeLane[], ways: readonly ChunkWay[], nodes: readonly ChunkNode[], box: readonly [number, number, number, number], taken: readonly Stripe[] = []): number[] {
  const junctions = signalJunctions(ways, nodes);
  const byId = new Map(ways.map((w) => [w.id, w]));
  const parsed = lanes.map(parse).filter((l): l is Lane => l !== null);
  const count = new Map<string, number>();
  for (const l of parsed) count.set(l.run, (count.get(l.run) ?? 0) + 1);
  const out: number[] = [];
  const inBox = (x: number, z: number): boolean => x >= box[0] && x < box[2] && z >= box[1] && z < box[3];
  const lead = leads(parsed, junctions);
  const arrowed = new Set<string>(); // two lanes may share the piece that leads into them
  for (const l of parsed) {
    if (entersAt(l.lane.points, junctions) === null) continue;
    const p = lead(l.lane.points);
    const stop = entersAt(p, junctions);
    if (stop === null || stop < STOP_BACK_M + STOP_M) continue;
    const half = l.lane.width / 2;
    // behind whatever crossing is painted across this approach
    let clear = stop - STOP_BACK_M;
    let lined = false;
    for (const s of taken) {
      for (let at = Math.max(0, stop - 14); at <= stop + 2; at += 1) {
        const q = along(p, at);
        if (Math.hypot(s.x - q.x, s.z - q.z) > half) continue;
        lined = true;
        clear = Math.min(clear, at - 1);
      }
    }
    if (!lined) {
      const q = along(p, stop - STOP_BACK_M - STOP_M);
      if (inBox(q.x, q.z)) place(out, [[0, half], [0, -half], [STOP_M, -half], [STOP_M, half]], q);
    }
    const w = byId.get(l.way);
    const oneway = w?.tags.oneway === 'yes';
    const tag = l.dir === 1 ? (w?.tags['turn:lanes:forward'] ?? (oneway ? w?.tags['turn:lanes'] : undefined)) : w?.tags['turn:lanes:backward'];
    const entries = tag?.split('|');
    if (!entries || entries.length !== count.get(l.run)) continue; // the map's lanes and ours must be the same ones
    const turns = turnsOf(entries[entries.length - 1 - l.k]); // the map lists them from the driver's left
    if (!turns.length) continue;
    for (const back of ARROWS_BACK_M) {
      const tail = clear - back;
      if (tail < 1) continue;
      const q = along(p, tail);
      const spot = `${Math.round(q.x)},${Math.round(q.z)}`;
      if (arrowed.has(spot) || inJunction(junctions, q.x, q.z)) continue;
      arrowed.add(spot);
      if (inBox(q.x, q.z)) for (const ring of arrowShapes(turns)) place(out, ring, q);
    }
    // the solid line on the through lanes' side of a lane that only turns
    if (turns.length !== 1 || turns[0] === 'through' || entries.length < 2) continue;
    const side = turns[0] === 'left' ? -1 : 1; // the driver's right of a left-turn lane, the left of a right-turn lane
    for (let s = Math.max(0, clear - SOLID_M); s < clear - 0.01; s += 3) {
      const [a, b] = [along(p, s), along(p, Math.min(clear, s + 3))];
      const edge = (q: typeof a, o: number): P => [q.x + q.uz * o, q.z - q.ux * o];
      if (!inBox(a.x, a.z)) continue;
      const [a0, a1, b0, b1] = [edge(a, side * (half - LINE_M / 2)), edge(a, side * (half + LINE_M / 2)), edge(b, side * (half - LINE_M / 2)), edge(b, side * (half + LINE_M / 2))];
      triangle(out, a0, a1, b0);
      triangle(out, a1, b1, b0);
    }
  }
  return out;
}

const RED_ROADS = /Las Vegas Boulevard/;
/** The curb's height, and how much of its top is painted. */
const CURB_M = 0.152;
const LIP_M = 0.12;

/**
 * The Boulevard's curbs painted red (no stopping): the face and a lip of the top, between neighbouring curb spots, as triangles [x, y, z, ...] in the
 * district's own frame. `out` is how far beyond the road's edge a spot stands (stripClip's OUT). Where a street or a drive opens there are no spots.
 */
export function redCurbs(spots: readonly CurbSpot[], ways: readonly ChunkWay[], out: number): number[] {
  const names = new Map(ways.map((w) => [w.id, w.tags.name ?? '']));
  const red: number[] = [];
  for (let i = 0; i + 1 < spots.length; i++) {
    const s = spots[i];
    const t = spots[i + 1];
    if (t.run !== s.run || t.k !== s.k + 1 || !RED_ROADS.test(names.get(Number.parseInt(s.run.split('/')[1], 10)) ?? '')) continue;
    const at = (q: CurbSpot, d: number, h: number): number[] => [q.x + q.nx * (d - out), q.y + h, q.z + q.nz * (d - out)];
    const [a0, a1, a2] = [at(s, -0.01, 0.01), at(s, -0.01, CURB_M + 0.004), at(s, LIP_M, CURB_M + 0.004)];
    const [b0, b1, b2] = [at(t, -0.01, 0.01), at(t, -0.01, CURB_M + 0.004), at(t, LIP_M, CURB_M + 0.004)];
    // wound so that the face looks over the road and the lip looks up, whichever side of the road this is
    const flip = (b0[0] - a0[0]) * s.nz - (b0[2] - a0[2]) * s.nx > 0;
    const quad = (p: number[], q: number[], r: number[], u: number[]) => red.push(...(flip ? [...p, ...r, ...q, ...p, ...u, ...r] : [...p, ...q, ...r, ...p, ...r, ...u]));
    quad(a0, b0, b1, a1);
    quad(a1, b1, b2, a2);
  }
  return red;
}

/** How far the concrete gutter pan reaches from the curb into the road. */
const GUTTER_M = 0.45;

/** The concrete gutter along the curbs, between neighbouring curb spots, as flat triangles [x, y, z, ...] in the district's frame. `out` as for redCurbs. */
export function gutters(spots: readonly CurbSpot[], out: number): number[] {
  const tris: number[] = [];
  for (let i = 0; i + 1 < spots.length; i++) {
    const s = spots[i];
    const t = spots[i + 1];
    if (t.run !== s.run || t.k !== s.k + 1) continue;
    const at = (q: CurbSpot, d: number): number[] => [q.x - q.nx * (out + d), q.y + 0.01, q.z - q.nz * (out + d)];
    const [a, b, c, e] = [at(s, 0), at(s, GUTTER_M), at(t, GUTTER_M), at(t, 0)];
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
    tris.push(...(up ? [...a, ...b, ...c, ...a, ...c, ...e] : [...a, ...c, ...b, ...a, ...e, ...c]));
  }
  return tris;
}

/** Metres between manhole covers along a lane, and their size. */
const MANHOLE_EVERY_M = 75;
const MANHOLE_R = 0.33;

/** Manhole covers down the lanes, as flat triangles [x, z, ...] wound to face up. Where they fall depends only on the lane, so both tiles agree. */
export function manholes(lanes: readonly LifeLane[], box: readonly [number, number, number, number]): number[] {
  const tris: number[] = [];
  for (const l of lanes.map(parse)) {
    if (!l || l.k !== 0) continue;
    const p = l.lane.points;
    const len = lengthOf(p);
    for (let s = 12 + (l.way % 61); s < len - 3; s += MANHOLE_EVERY_M) {
      const q = along(p, s);
      // a little off the middle of the lane, to one side or the other
      const side = (l.way + Math.floor(s)) % 2 ? 0.55 : -0.4;
      const [x, z] = [q.x + q.uz * side, q.z - q.ux * side];
      if (x < box[0] || x >= box[2] || z < box[1] || z >= box[3]) continue;
      const ring = Array.from({ length: 10 }, (_, i): P => [x + MANHOLE_R * Math.cos((i * Math.PI) / 5), z + MANHOLE_R * Math.sin((i * Math.PI) / 5)]);
      for (let i = 1; i + 1 < ring.length; i++) triangle(tris, ring[0], ring[i], ring[i + 1]);
    }
  }
  return tris;
}
