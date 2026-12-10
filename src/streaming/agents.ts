// People and cars on meta paths, as pure functions (streaming PR 6; plan section 0.2 rule 2: "crowd and traffic are functions of (district,
// time, seed), so two clients agree").
//
// Where somebody is on a walkway or a car on a lane is worked out in closed form from (district id, path id, index, time, seed): nothing is
// stepped, nothing is stored, nothing draws from Math.random. Ask for the same arguments and you get the same pose, on any machine, after a
// load, an unload and a reload; a second client asking at the same time agrees with the first. What the game adds on top (people stepping round
// Lou, a car braking for a crash) is state keyed by (district, entity) and sits on top of this baseline, as the delta-state rule (0.2 rule 4) says.
//
// How a path is filled, and why nobody pops:
// - A path has a fixed number of SLOTS (`walkerSlots`, `carSlots`: length x density at the busiest hour). Slot `i` is always the same person
//   or car. How busy it is NOW only decides which slots are shown (`isPresent`): a quiet hour shows a spread-out subset (the slots are taken
//   in a low-discrepancy order, not first to last), and a busier hour adds the rest without moving anyone who was already there.
// - A walker has its own phase, pace (1.0 to 1.55 m/s, the crowd's), side of the path and, on a two-way walkway, direction; it walks
//   round and round the path (`s` wraps), and `fade` says how far it is from either end so the renderer can dither it in and out there
//   instead of teleporting it from the last point to the first.
// - Cars on a lane all go at the lane's speed, in evenly spread slots with a seeded jitter of a quarter of a slot, so none ever catches another.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import { hashString, makeRng } from './rng.ts';
import type { MetaLane, MetaWalkway } from './paths.ts';

/** Where somebody or something is on a path. */
export interface AgentPose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Facing as `Math.atan2(dx, dz)` of the way it goes (the game's yaw: 0 faces +z, +PI/2 faces +x). */
  readonly heading: number;
  /** +1 along the path's points, -1 against them. */
  readonly dir: 1 | -1;
  /** Metres from the first point. */
  readonly s: number;
  /** 0 at either end of the path up to 1 from `FADE_M` in: how much of it to show (a dither, not a pop). */
  readonly fade: number;
}

/** A walker's pace is `WALK_MIN` plus up to `WALK_SPAN` m/s (as streetCrowd.ts). */
export const WALK_MIN = 1.0;
export const WALK_SPAN = 0.55;
/** How far in from an end of a path an agent is fully shown. */
export const FADE_M = 3;
/** Walkers keep this far in from the edge of a walkway on each side. */
export const EDGE_M = 0.4;

const cumulative = new WeakMap<ReadonlyArray<number>, Float64Array>();

/** Metres along the polyline to each point (the first is 0, the last is the length). */
function cumulativeOf(points: ReadonlyArray<number>): Float64Array {
  let c = cumulative.get(points);
  if (c) return c;
  const n = points.length / 2;
  c = new Float64Array(n);
  for (let i = 1; i < n; i++) c[i] = c[i - 1] + Math.hypot(points[i * 2] - points[i * 2 - 2], points[i * 2 + 1] - points[i * 2 - 1]);
  cumulative.set(points, c);
  return c;
}

/** The point `s` metres along a polyline (clamped to its ends) and the unit direction of the segment it is on. */
export function pointAlong(points: ReadonlyArray<number>, s: number): { x: number; z: number; dx: number; dz: number } {
  const c = cumulativeOf(points);
  const n = c.length;
  const t = s <= 0 ? 0 : s >= c[n - 1] ? c[n - 1] : s;
  let lo = 0;
  let hi = n - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (c[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  const x0 = points[lo * 2];
  const z0 = points[lo * 2 + 1];
  const x1 = points[lo * 2 + 2];
  const z1 = points[lo * 2 + 3];
  const len = c[lo + 1] - c[lo];
  const dx = (x1 - x0) / len;
  const dz = (z1 - z0) / len;
  const f = t - c[lo];
  return { x: x0 + dx * f, z: z0 + dz * f, dx, dz };
}

const wrap = (a: number, len: number): number => {
  const m = a % len;
  return m < 0 ? m + len : m;
};

/** 0 to 1 by how far `s` is from the nearer end of a path `length` long. */
const fadeAt = (s: number, length: number): number => Math.min(1, Math.min(s, length - s) / FADE_M);

/** The radical inverse of `i` in base 2 (0, 0.5, 0.25, 0.75, 0.125, ...): a subset of the first n indices is spread evenly whatever n is. */
export function spread(i: number): number {
  let n = i >>> 0;
  let r = 0;
  let f = 0.5;
  while (n > 0) {
    if (n & 1) r += f;
    n >>>= 1;
    f /= 2;
  }
  return r;
}

/** Is slot `index` shown at this level of busy-ness (0 = nobody, 1 = every slot)? Going from a quiet hour to a busy one only adds slots. */
export function isPresent(index: number, busy: number): boolean {
  return spread(index) < busy;
}

/** How many people the walkway holds at its busiest. */
export function walkerSlots(w: MetaWalkway): number {
  return Math.round((w.length / 100) * w.density);
}

/** How many cars the lane holds at its busiest. */
export function carSlots(l: MetaLane): number {
  return Math.round((l.length / 100) * l.density);
}

/** What one walker is, fixed by (district, walkway, index, seed): worked out once and kept by a renderer that draws the same walker every frame. */
export interface WalkerParams {
  /** Metres from the first point at time 0. */
  readonly phase: number;
  /** m/s. */
  readonly pace: number;
  /** -0.5 to 0.5: which side of the walkway's middle, as a share of the room it has. */
  readonly side: number;
  readonly dir: 1 | -1;
}

export function walkerParams(districtId: string, w: MetaWalkway, index: number, seed: number): WalkerParams {
  const r = makeRng(hashString(`${districtId}|walker|${w.id}|${index}|${seed}`));
  const phase = r() * w.length;
  const pace = WALK_MIN + r() * WALK_SPAN;
  const side = r() - 0.5;
  const pick = r();
  const dir: 1 | -1 = w.flow !== 0 ? w.flow : pick < 0.5 ? 1 : -1;
  return { phase, pace, side, dir };
}

/** Where the walker with these parameters is on walkway `w` at `time` seconds. */
export function walkerPose(w: MetaWalkway, k: WalkerParams, time: number): AgentPose {
  const s = wrap(k.phase + k.dir * k.pace * time, w.length);
  const p = pointAlong(w.points, s);
  const room = Math.max(0, w.width - 2 * EDGE_M);
  const off = k.side * room;
  return {
    x: p.x - p.dz * off,
    y: w.y,
    z: p.z + p.dx * off,
    heading: Math.atan2(k.dir * p.dx, k.dir * p.dz),
    dir: k.dir,
    s,
    fade: fadeAt(s, w.length),
  };
}

/** Walker `index` of walkway `w` of district `districtId` at `time` seconds, for `seed`. */
export function walkerAt(districtId: string, w: MetaWalkway, index: number, time: number, seed: number): AgentPose {
  return walkerPose(w, walkerParams(districtId, w, index, seed), time);
}

/** Where a car is on its lane at time 0, in metres from the first point (fixed by (district, lane, index, seed)). */
export function carStart(districtId: string, l: MetaLane, index: number, seed: number): number {
  const slots = Math.max(1, carSlots(l));
  const spacing = l.length / slots;
  const r = makeRng(hashString(`${districtId}|car|${l.id}|${index}|${seed}`));
  const jitter = (r() - 0.5) * 0.5;
  return ((index % slots) + 0.5 + jitter) * spacing;
}

/** Where the car that starts `s0` metres along lane `l` is at `time` seconds. It drives along the points on the centreline. */
export function carPose(l: MetaLane, s0: number, time: number): AgentPose {
  const s = wrap(s0 + l.speed * time, l.length);
  const p = pointAlong(l.points, s);
  return { x: p.x, y: l.y, z: p.z, heading: Math.atan2(p.dx, p.dz), dir: 1, s, fade: fadeAt(s, l.length) };
}

/** Car `index` of lane `l` of district `districtId` at `time` seconds, for `seed`. */
export function carAt(districtId: string, l: MetaLane, index: number, time: number, seed: number): AgentPose {
  return carPose(l, carStart(districtId, l, index, seed), time);
}
