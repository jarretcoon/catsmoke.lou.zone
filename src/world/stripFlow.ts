/*
 * The rules behind the Boulevard's far-car stream (stripFarTraffic.ts), kept free of three.js so the unit tests can run them.
 *
 * Real Las Vegas Boulevard at night is a standing river of cars, two through lanes each way, bumper to bumper, a taxi
 * in every fifth car. The stream puts that river around the camera out of instanced far cars (carPool.ts), each of
 * which turns into a full, drivable car if Lou walks up to it.
 */

/** The four through lanes the stream drives in: x of the lane centre and the way it runs (+1 = south, +z). The curb lane stays the Deuce's. */
export const FAR_LANES: ReadonlyArray<{ x: number; dir: 1 | -1 }> = [
  { x: -3.1, dir: 1 },
  { x: -6.5, dir: 1 },
  { x: 3.1, dir: -1 },
  { x: 6.5, dir: -1 },
];

/**
 * Each stream car lives in its own stretch of the Boulevard around the camera, 120 to 300 m each way (a slot's `windowHalf`),
 * spread evenly over the slots: so the street is thickest right around the camera, where the eye is, and thins out toward 300 m
 * instead of spreading the same cars over the whole length. With N cars in a lane the near stretch holds about twice as many
 * cars per metre as one window of 300 m each way would give it.
 */
export const WINDOW_MIN = 120;
export const WINDOW_MAX = 300;
/** No stream car starts or ends its drive closer to the camera than this (metres): nothing pops in or out in front of Lou. */
export const RING = 40;
/** Over this many metres in from the window's ends a car grows (or shrinks) so it does not pop at the edge. */
export const EDGE_FADE = 30;

export type FarKind = 'sedan' | 'suv' | 'taxi' | 'van';
export interface MixEntry {
  /** The instanced model (westKit.getCarGeos): 0 sedan, 1 SUV, 2 cargo van. */
  model: 0 | 1 | 2;
  /** What it becomes when Lou takes it (a taxi is a sedan body with the roof sign and its livery). */
  kind: FarKind;
  color: number;
}

const WHITE = 0xf2f2f0;
const SILVER = 0xd9d9d9;
const BLACK = 0x1d1f24;
const GRAPHITE = 0x23262c;
const CHARCOAL = 0x3a3d44;
/** The same warm cab paint the full taxis wear (vehicles.ts CAB_PAINT). */
export const CAB_ORANGE = 0xeb9a1c;

/**
 * Twenty cars, in the order slots take them: 10 sedans, 5 SUVs, 4 taxis (two yellow-orange, two white, the two colours the
 * Nevada Taxicab Authority's fleets run) and one cargo van. The taxis sit at positions 1, 6, 11 and 16, which fall in four
 * different lanes (a slot's lane is its index mod 4), so no lane is all cabs.
 */
export const MIX: ReadonlyArray<MixEntry> = [
  { model: 0, kind: 'sedan', color: WHITE },
  { model: 0, kind: 'taxi', color: CAB_ORANGE },
  { model: 1, kind: 'suv', color: BLACK },
  { model: 0, kind: 'sedan', color: SILVER },
  { model: 0, kind: 'sedan', color: CHARCOAL },
  { model: 1, kind: 'suv', color: WHITE },
  { model: 0, kind: 'taxi', color: WHITE },
  { model: 0, kind: 'sedan', color: BLACK },
  { model: 2, kind: 'van', color: 0xe6e4de },
  { model: 0, kind: 'sedan', color: 0x8a1c1c },
  { model: 0, kind: 'sedan', color: SILVER },
  { model: 0, kind: 'taxi', color: CAB_ORANGE },
  { model: 1, kind: 'suv', color: BLACK },
  { model: 0, kind: 'sedan', color: WHITE },
  { model: 1, kind: 'suv', color: SILVER },
  { model: 0, kind: 'sedan', color: 0x244e86 },
  { model: 0, kind: 'taxi', color: WHITE },
  { model: 0, kind: 'sedan', color: BLACK },
  { model: 1, kind: 'suv', color: GRAPHITE },
  { model: 0, kind: 'sedan', color: 0xc9b48a },
];

export const mixOf = (i: number): MixEntry => MIX[i % MIX.length];
/** The colour the full car is built with when Lou takes one: the full taxi's own paint list names its warm cab yellow 0xf4c430 (vehicles.ts CAB_YELLOWS). */
export const takeColor = (m: MixEntry): number => (m.kind === 'taxi' && m.color === CAB_ORANGE ? 0xf4c430 : m.color);
export const laneOf = (i: number): number => i % FAR_LANES.length;

/** A small seeded random stream (mulberry32), so a view of the Boulevard has the same cars in the same places every time. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A car's own free-flow speed (m/s): 10 to 14, the inner lane a little quicker. The full cars cruise at 11 to 16. */
export function cruiseOf(i: number): number {
  const r = rng(i * 7919 + 17);
  return (laneOf(i) % 2 === 0 ? 11 : 10) + r() * 3;
}

/** How far each way from the camera slot i drives (metres): 120 to 300, the golden ratio spreading the slots evenly through the range. */
export function windowHalf(i: number): number {
  return WINDOW_MIN + (WINDOW_MAX - WINDOW_MIN) * ((i * 0.6180339887) % 1);
}

/** The stretch of Boulevard a car with this half window drives in, for a camera at camZ: cut at the ends of the street. */
export function windowBounds(camZ: number, north: number, south: number, half: number): [number, number] {
  return [Math.max(north + 4, camZ - half), Math.min(south - 4, camZ + half)];
}

/** How many of `n` slots are on the road: all at night, 55 % at midday (the Strip is busier after dark). `night` is 0 (day) to 1. */
export function activeCount(n: number, night: number): number {
  const k = Math.min(1, Math.max(0, night));
  return Math.round(n * (0.55 + 0.45 * k));
}

/**
 * Slow and fast stretches that travel up the street against the flow (stop-and-go waves). 1 = free flow; at night it
 * dips to about a fifth in the slow stretch, in the day it barely moves. `dir` is the lane's way, `lane` its index.
 */
export function jamFactor(z: number, t: number, dir: 1 | -1, lane: number, night: number): number {
  const k = Math.min(1, Math.max(0, night));
  if (k <= 0) return 1;
  const wave = Math.cos(((z + dir * 4.2 * t) / 190) * Math.PI * 2 + lane * 0.7);
  const slow = Math.min(1, Math.max(0, 0.5 + wave * 0.9));
  return 1 - 0.78 * k * slow * slow * (3 - 2 * slow);
}

/**
 * The speed a car aims for, with the same rules the Boulevard's full cars follow: its own cruise, eased down for the next
 * red or yellow stop line (`stopDist`, Infinity for none) and for the car ahead (`leadGap`, bumper to bumper).
 */
export function targetSpeed(cruise: number, stopDist: number, halfLen: number, leadGap: number): number {
  let target = cruise;
  if (stopDist < 28) target = Math.min(target, Math.max(0, (stopDist - halfLen) * 0.9));
  if (leadGap < 14) target = Math.min(target, Math.max(0, (leadGap - 2.5) * 1.2));
  return target;
}

/** The brake lamp level 0..1 for a car that goes from speed `was` to `now` (m/s) in `dt`, held at `level` before. */
export function brakeLevel(level: number, was: number, now: number, target: number, dt: number): number {
  const decel = dt > 0 ? (was - now) / dt : 0;
  const braking = decel > 0.5 || (now < 1.2 && target < 0.6);
  return level + ((braking ? 1 : 0) - level) * Math.min(1, dt * (braking ? 14 : 5));
}

/**
 * Where a fresh start puts cars that each live in their own window [lo, hi] (a few lanes' worth of them, one lane at a time): a seeded
 * random spot in each window, then pushed apart to at least `minGap` (so none overlaps). Returns one position per window, in order.
 */
export function seedWindows(windows: ReadonlyArray<readonly [number, number]>, seed: number, minGap = 9): number[] {
  const r = rng(seed);
  const at = windows.map(([lo, hi], k) => ({ k, p: lo + r() * (hi - lo) }));
  at.sort((a, b) => a.p - b.p);
  for (let i = 1; i < at.length; i++) if (at[i].p - at[i - 1].p < minGap) at[i].p = at[i - 1].p + minGap;
  const out: number[] = new Array(windows.length);
  for (const a of at) out[a.k] = a.p;
  return out;
}
