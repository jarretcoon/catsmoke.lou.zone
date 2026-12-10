// Walkways and lanes in district meta (streaming PR 6; plan section 0.2 rule 2, section 6 last row).
//
// People and cars today walk and drive on paths that live inside the Strip's own code (`streetCrowd.ts` reads the sidewalk widths and the
// crosswalks, `strip.ts` the lane centres). A district that is built from data has no such code, so its paths are meta: the centreline of every
// sidewalk, crossing, bridge, plaza route and traffic lane, with a width, a height and how busy it is. Meta is on when the district is not
// built, so a client can know where people and cars are before it builds anything, and (agents.ts) what is on a path is a pure function of
// (district, path, index, time, seed): two clients, two runs and the sampled-tile check all see the same people and the same cars.
//
// A path is a polyline `points = [x0, z0, x1, z1, ...]` in world metres (x east, z south), as flat numbers so a tile's meta stays small as JSON.
// A walkway is walked both ways unless `flow` says otherwise; a lane is one-way along its points (the other direction is a second lane).
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import type { Bounds } from './tiles.ts';

export type WalkwayKind = 'sidewalk' | 'crosswalk' | 'bridge' | 'plaza' | 'path';
export type LaneKind = 'drive' | 'bus' | 'turn' | 'bike' | 'rail';

export const WALKWAY_KINDS: ReadonlyArray<WalkwayKind> = ['sidewalk', 'crosswalk', 'bridge', 'plaza', 'path'];
export const LANE_KINDS: ReadonlyArray<LaneKind> = ['drive', 'bus', 'turn', 'bike', 'rail'];

/** What a path has in common, checked: the centreline, how wide it is, how high its surface is, and how long it is. */
interface PathBase {
  readonly id: string;
  /** x0, z0, x1, z1, ... world metres: at least two points, no two neighbours the same. */
  readonly points: ReadonlyArray<number>;
  /** Metres across; a walker is placed anywhere in it (minus a margin), a car is on its centreline. */
  readonly width: number;
  /** Height of the walking or driving surface in metres (a skybridge deck is above 0). */
  readonly y: number;
  /** Metres from the first point to the last (derived). */
  readonly length: number;
  /** The rectangle round the points, widened by half the width (derived): for "which paths are near here". */
  readonly bounds: Bounds;
}

export interface MetaWalkway extends PathBase {
  readonly kind: WalkwayKind;
  /** People per 100 m of path at the busiest hour (0 = none). */
  readonly density: number;
  /** 0 = both ways, 1 = only along the points, -1 = only against them. */
  readonly flow: 0 | 1 | -1;
}

export interface MetaLane extends PathBase {
  readonly kind: LaneKind;
  /** Cruising speed in m/s: every car on the lane goes at it, so none passes another. */
  readonly speed: number;
  /** Cars per 100 m of lane at the busiest hour (0 = none, at most 20: a stopped queue is about 15). */
  readonly density: number;
}

/** What a district hands in; the derived fields are worked out. */
export interface MetaWalkwayInput {
  id: string;
  kind: WalkwayKind;
  points: ReadonlyArray<number>;
  width: number;
  y?: number;
  density?: number;
  flow?: 0 | 1 | -1;
}
export interface MetaLaneInput {
  id: string;
  kind: LaneKind;
  points: ReadonlyArray<number>;
  width: number;
  speed: number;
  y?: number;
  density?: number;
}

const MAX_POINTS = 4096;

function fin(where: string, what: string, v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`meta: ${where}: ${what} must be a finite number (${String(v)})`);
  return v;
}
function str(where: string, what: string, v: unknown): string {
  if (typeof v !== 'string' || v === '') throw new Error(`meta: ${where}: ${what} must be a non-empty string (${JSON.stringify(v)})`);
  return v;
}
function inRange(where: string, what: string, v: unknown, lo: number, hi: number, loOpen = false): number {
  const n = fin(where, what, v);
  if (loOpen ? !(n > lo) : !(n >= lo)) throw new Error(`meta: ${where}: ${what} must be ${loOpen ? 'more than' : 'at least'} ${lo} (${n})`);
  if (n > hi) throw new Error(`meta: ${where}: ${what} must be at most ${hi} (${n})`);
  return n;
}

/** The checked, frozen copy of one path's shared part. */
function checkPath(where: string, input: { id: string; points: ReadonlyArray<number>; width: number; y?: number }): PathBase {
  const id = str(where, 'id', input?.id);
  const at = `${where} ${id}`;
  const pts = input.points;
  if (!Array.isArray(pts) || pts.length < 4 || pts.length % 2 !== 0) throw new Error(`meta: ${at}: points must be x, z pairs, at least two of them`);
  if (pts.length > MAX_POINTS * 2) throw new Error(`meta: ${at}: more than ${MAX_POINTS} points`);
  const points: number[] = [];
  let length = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    const x = fin(at, `point ${i / 2} x`, pts[i]);
    const z = fin(at, `point ${i / 2} z`, pts[i + 1]);
    if (i > 0) {
      const d = Math.hypot(x - points[i - 2], z - points[i - 1]);
      if (!(d > 0)) throw new Error(`meta: ${at}: points ${i / 2 - 1} and ${i / 2} are the same place`);
      length += d;
    }
    points.push(x, z);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const width = inRange(at, 'width', input.width, 0, 100, true);
  const y = input.y === undefined ? 0 : inRange(at, 'y', input.y, -100, 2000);
  const h = width / 2;
  return { id, points: Object.freeze(points), width, y, length, bounds: Object.freeze({ minX: minX - h, maxX: maxX + h, minZ: minZ - h, maxZ: maxZ + h }) };
}

/** "d walkway 2 sidewalk-east" when the id is usable, "d walkway 2" when it is the id that is wrong. */
const label = (where: string, input: { id?: unknown } | undefined): string => (typeof input?.id === 'string' && input.id !== '' ? `${where} ${input.id}` : where);

export function checkWalkways(districtId: string, list: ReadonlyArray<MetaWalkwayInput> | undefined): ReadonlyArray<MetaWalkway> {
  const out: MetaWalkway[] = [];
  const ids = new Set<string>();
  (list ?? []).forEach((w, i) => {
    const where = label(`${districtId} walkway ${i}`, w);
    if (!WALKWAY_KINDS.includes(w?.kind)) throw new Error(`meta: ${where}: kind ${JSON.stringify(w?.kind)} is not one of ${WALKWAY_KINDS.join(', ')}`);
    const flow = w.flow === undefined ? 0 : w.flow;
    if (flow !== 0 && flow !== 1 && flow !== -1) throw new Error(`meta: ${where}: flow must be 0, 1 or -1 (${String(flow)})`);
    const base = checkPath(`${districtId} walkway ${i}`, w);
    if (ids.has(base.id)) throw new Error(`meta: ${districtId}: two walkways are called ${base.id}`);
    ids.add(base.id);
    out.push(Object.freeze({ ...base, kind: w.kind, density: w.density === undefined ? 1 : inRange(where, 'density', w.density, 0, 100), flow }));
  });
  return Object.freeze(out);
}

export function checkLanes(districtId: string, list: ReadonlyArray<MetaLaneInput> | undefined): ReadonlyArray<MetaLane> {
  const out: MetaLane[] = [];
  const ids = new Set<string>();
  (list ?? []).forEach((l, i) => {
    const where = label(`${districtId} lane ${i}`, l);
    if (!LANE_KINDS.includes(l?.kind)) throw new Error(`meta: ${where}: kind ${JSON.stringify(l?.kind)} is not one of ${LANE_KINDS.join(', ')}`);
    const base = checkPath(`${districtId} lane ${i}`, l);
    if (ids.has(base.id)) throw new Error(`meta: ${districtId}: two lanes are called ${base.id}`);
    ids.add(base.id);
    out.push(Object.freeze({ ...base, kind: l.kind, speed: inRange(where, 'speed', l.speed, 0, 150, true), density: l.density === undefined ? 1 : inRange(where, 'density', l.density, 0, 20) }));
  });
  return Object.freeze(out);
}

/** True when the path's rectangle comes within `radiusM` of (x, z): the first, cheap cut of "which paths are near here". */
export function pathNear(p: { readonly bounds: Bounds }, x: number, z: number, radiusM: number): boolean {
  const b = p.bounds;
  const dx = x < b.minX ? b.minX - x : x > b.maxX ? x - b.maxX : 0;
  const dz = z < b.minZ ? b.minZ - z : z > b.maxZ ? z - b.maxZ : 0;
  return dx * dx + dz * dz <= radiusM * radiusM;
}
