// The core set (loader step 3b; notes production-12-02/ready-definition.md section 2, loader-design.md section 2, core-first-design-check.md section 5).
//
// "Core" is what a player can see or touch in the first ten seconds: every district whose FOOTPRINT (its bounds rectangle, not its middle) comes
// within 300 m (0.186 mile) of the START point, built first and by itself, before Lou and the skyline and "Ready". This file decides which
// districts those are, from the registry; it builds nothing and reads no clock. The caller (coreFirst.ts) asks the loader for them by id.
//
// Interiors: an interior is core only if its door can be reached on foot inside T_LOAD (12 m/s for 3 s = 36 m of the start): almost none are.
// Every other interior inside the disc is a BACKGROUND build with a deadline: it must be resident before the player's position plus
// 12 m/s x T_LOAD reaches the door, so the loader builds those nearest-deadline first, and a plan that cannot keep a deadline is reported
// (the district is then built earlier or bigger, never hidden behind a locked door).
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, erasable
// TypeScript only.

import { distanceToBounds } from './tiles.ts';
import type { Bounds } from './tiles.ts';

/** The disc around the start that is core, metres (0.186 mile). */
export const CORE_RADIUS_M = 300;
/** The fastest thing the player does on foot, and in a car, metres per second (ready-definition.md section 3). */
export const FOOT_MPS = 12;
export const CAR_MPS = 45;
/** The measured 95th-percentile build plus compile of one district, seconds (about 3 s today; the per-district log makes it a number). */
export const T_LOAD_S = 3;
/** An interior whose door is this near the start (12 m/s x 3 s) is core. */
export const INTERIOR_CORE_M = FOOT_MPS * T_LOAD_S;

/**
 * The start point the named core set below is computed for, world metres (x east, z south): the real-map spawn. It is the Welcome sign
 * (`WELCOME_SIGN_AT` in src/districts/s1Boulevard.district.ts) until the flip puts the start inside the true-scale Strip; moving it is one edit
 * here and in the pinned list (the unit test fails until both agree).
 */
export const REAL_MAP_SPAWN: Readonly<{ x: number; z: number }> = Object.freeze({ x: -8, z: 3644 });

/** The districts the real-map spawn makes core (what `coreDistricts` returns today for `REAL_MAP_SPAWN` with S1 and S2 registered), nearest first. */
export const REAL_MAP_CORE_IDS: readonly string[] = Object.freeze(['s1-boulevard-2']);

/** One core district and how far its nearest edge is from the start (0 = the start is inside it). */
export interface CoreRow {
  readonly id: string;
  readonly distanceM: number;
}

/** The registry's side of the question: any rows with an id and bounds (a `DistrictRegistry`, or a fake in a test). */
export interface CoreSource {
  within(x: number, z: number, radius: number): ReadonlyArray<{ readonly id: string; readonly bounds: Bounds; readonly near?: { readonly loadM: number } }>;
}

/**
 * Every district whose bounds come within `radiusM` of (x, z), nearest first, ties by id. A district whose edge is exactly `radiusM` away is
 * in (the disc touches the footprint). One with a small radius of its own (`near`: the inside of a building) only when it is that near. Pure function of the registry's rows and the point.
 */
export function coreDistricts(source: CoreSource, x: number, z: number, radiusM: number = CORE_RADIUS_M): CoreRow[] {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !(radiusM > 0)) throw new Error('coreSet: the start must be a finite point and the radius above 0');
  const rows: CoreRow[] = [];
  for (const d of source.within(x, z, radiusM)) {
    const distanceM = distanceToBounds(d.bounds, x, z);
    if (distanceM <= (d.near?.loadM ?? radiusM)) rows.push({ id: d.id, distanceM });
  }
  rows.sort((a, b) => a.distanceM - b.distanceM || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return rows;
}

/** Metres the player (on foot) or a car covers while one district builds: a district must be resident before the player is this much nearer than the draw-in radius. */
export function buildLeadM(speedMps: number, tLoadS: number = T_LOAD_S): number {
  if (!(speedMps >= 0) || !(tLoadS >= 0)) throw new Error('coreSet: speed and load time must be 0 or more');
  return speedMps * tLoadS;
}

/** A door of an interior, world metres. */
export interface InteriorDoor {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}

/** What the plan says about one interior. */
export interface InteriorRow {
  readonly id: string;
  readonly tier: 'core' | 'background';
  /** Metres from the start to the door. */
  readonly doorM: number;
  /** Seconds after Play by which it must be resident: 0 for core; for background, the time the player needs on foot to get within INTERIOR_CORE_M of the door. */
  readonly residentByS: number;
}

/** Core or background, and the deadline, for each door, ordered by deadline then distance then id (the order the loader builds them in). */
export function interiorPlan(doors: ReadonlyArray<InteriorDoor>, x: number, z: number): InteriorRow[] {
  const rows: InteriorRow[] = doors.map((d) => {
    const doorM = Math.hypot(d.x - x, d.z - z);
    const core = doorM <= INTERIOR_CORE_M;
    return { id: d.id, tier: core ? 'core' : 'background', doorM, residentByS: core ? 0 : (doorM - INTERIOR_CORE_M) / FOOT_MPS };
  });
  rows.sort((a, b) => a.residentByS - b.residentByS || a.doorM - b.doorM || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return rows;
}

/**
 * Builds one after another, in plan order, starting when Play is pressed: the interiors whose deadline is passed by the time their build ends.
 * `buildS` is the measured build-plus-compile seconds of each interior (by id). An empty list means the order keeps every deadline.
 */
export function missedDeadlines(plan: ReadonlyArray<InteriorRow>, buildS: (id: string) => number): InteriorRow[] {
  const late: InteriorRow[] = [];
  let t = 0;
  for (const row of plan) {
    if (row.tier === 'core') continue; // built before Ready: no clock to keep
    t += buildS(row.id);
    if (t > row.residentByS) late.push(row);
  }
  return late;
}
