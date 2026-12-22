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

// ---- walking like people: in pairs, at their own speed, stopping now and then -----------------------------------------------------
// On top of walkerPose, and as closed-form as it is: two clients still agree, and nothing is stepped or stored.

/** The room a walk needs (m, between its margins) for two to walk side by side. */
export const PAIR_ROOM_M = 0.5;
/** How long a walker takes to come to a stand, and to set off again (s). */
export const STOP_RAMP_S = 1;

/** Who a walker walks with: `mate` 0 alone, 1 the first of a pair, -1 the second (who goes by the first's numbers, `lead`). */
export interface WalkerGroup {
  readonly lead: number;
  readonly mate: -1 | 0 | 1;
  /** A pair holding hands, not talking. */
  readonly hands: boolean;
}

/** About two in five slots walk in pairs (slots 2n and 2n + 1), where the walk is wide enough for two. */
export function walkerGroup(districtId: string, w: MetaWalkway, index: number, seed: number): WalkerGroup {
  const first = index - (index % 2);
  const r = makeRng(hashString(`${districtId}|pair|${w.id}|${first}|${seed}`));
  const paired = r() < 0.45 && first + 1 < walkerSlots(w) && w.width - 2 * EDGE_M >= PAIR_ROOM_M;
  const hands = r() < 0.35;
  if (!paired) return { lead: index, mate: 0, hands: false };
  return { lead: first, mate: index === first ? 1 : -1, hands };
}

/**
 * The order slot `index` fills in as it gets busier (isPresent): a pair arrives together. The singles keep their place; a pair takes
 * the place of its number among the pairs, which is as evenly spread, so as many people are out at any hour as before.
 */
export function fillOrder(index: number, group: WalkerGroup): number {
  return group.mate === 0 ? spread(index) : spread(group.lead / 2);
}

/** A walker's own ways: how fast against their pace, and whether they stop now and then. */
export interface WalkerHabit {
  readonly paceK: number;
  /** Metres between the places they stop at (0 = never stops). */
  readonly every: number;
  /** Seconds standing at each. */
  readonly stop: number;
  /** 0 to 1: where the first of those places is. */
  readonly first: number;
  /** While stopped and alone: looks up at the sights (true), or just stands. */
  readonly gawks: boolean;
}

/** The habits of slot `index` (a pair's are its first one's). About one in seven dawdles, one in ten hurries, one in four stops. */
export function walkerHabit(districtId: string, w: MetaWalkway, index: number, seed: number): WalkerHabit {
  const r = makeRng(hashString(`${districtId}|habit|${w.id}|${index}|${seed}`));
  const p = r();
  const paceK = p < 0.15 ? 0.62 + 0.16 * r() : p > 0.9 ? 1.2 + 0.15 * r() : 1;
  const stops = paceK <= 1 && r() < 0.28;
  return { paceK, every: stops ? 30 + 45 * r() : 0, stop: stops ? 5 + 9 * r() : 0, first: r(), gawks: r() < 0.6 };
}

/** No stop this near an end of a walk (m): people fade in and out there. */
const END_M = 4;

/**
 * Where on the walk they stop, as metres walked from where they were at time 0 (so in the order they reach them), leaving out any
 * place `clear` says no to (a traffic lane: nobody stops on a crossing).
 */
export function walkerStops(w: MetaWalkway, k: WalkerParams, h: WalkerHabit, clear: (x: number, z: number) => boolean = () => true): number[] {
  const out: number[] = [];
  if (h.every <= 0) return out;
  for (let s = END_M + h.first * h.every; s < w.length - END_M; s += h.every) {
    const p = pointAlong(w.points, s);
    if (clear(p.x, p.z)) out.push(wrap(k.dir * (s - k.phase), w.length));
  }
  // a stand takes its ramps' room too: none right where the lap starts
  return out.filter((q) => q > 2 && q < w.length - 2).sort((a, b) => a - b);
}

/**
 * How far along their lap somebody is who walks `length` metres at `v` m/s and stands `stand` seconds at each of `stops`, and how
 * much they are walking now (1 = in stride, 0 = standing). Coming to a stand and setting off each take STOP_RAMP_S.
 */
export function strollTime(stops: ReadonlyArray<number>, stand: number, v: number, length: number, time: number): { walked: number; moving: number } {
  const R = STOP_RAMP_S;
  const extra = stand + R; // what one stop adds to a lap
  const u = wrap(time, length / v + stops.length * extra);
  let j = 0;
  for (; j < stops.length; j++) {
    const at = stops[j] / v; // the walking time at which they would pass it
    const x = u - (at - R / 2 + j * extra);
    if (x < 0) break;
    if (x < R) return { walked: v * (at - R / 2 + x - (x * x) / (2 * R)), moving: 1 - x / R };
    if (x < R + stand) return { walked: stops[j], moving: 0 };
    const y = x - R - stand;
    if (y < R) return { walked: v * (at + (y * y) / (2 * R)), moving: y / R };
  }
  return { walked: v * (u - j * extra), moving: 1 };
}

export interface StrollPose extends AgentPose {
  /** 1 in stride, 0 standing. */
  readonly moving: number;
  /** The side the other of the pair is on: +1 their left, -1 their right, 0 alone. */
  readonly partner: -1 | 0 | 1;
}

/**
 * Where a walker is at `time`: `k`, `h` and `stops` are those of `group.lead`. A pair walks side by side; whoever stops steps
 * toward the nearer edge of the walk, out of the others' way, and a pair turns to each other.
 */
export function strollPose(w: MetaWalkway, k: WalkerParams, h: WalkerHabit, stops: ReadonlyArray<number>, group: WalkerGroup, time: number): StrollPose {
  const { walked, moving } = strollTime(stops, h.stop, k.pace * h.paceK, w.length, time);
  const s = wrap(k.phase + k.dir * walked, w.length);
  const p = pointAlong(w.points, s);
  const room = Math.max(0, w.width - 2 * EDGE_M);
  const gap = group.mate === 0 ? 0 : Math.min(group.hands ? 0.68 : 0.6, room);
  const spare = room - gap;
  const walking = k.side * spare;
  const aside = (k.side < 0 ? -spare : spare) / 2;
  const off = walking + (aside - walking) * (1 - moving) + (group.mate * -gap) / 2;
  // the other one is `mate * gap` further along the offset's way; the offset's way is to the right of somebody walking with the path
  const partner = (group.mate === 0 ? 0 : -k.dir * group.mate) as -1 | 0 | 1;
  return {
    x: p.x - p.dz * off,
    y: w.y,
    z: p.z + p.dx * off,
    heading: Math.atan2(k.dir * p.dx, k.dir * p.dz) + partner * (1 - moving) * 1.2,
    dir: k.dir,
    s,
    fade: fadeAt(s, w.length),
    moving,
    partner,
  };
}
