// The numbers of the cab game (src/cabFares.ts): where fares stand and want to go on the true-size map, how long they give him and what they pay.
// Pure, for checks/unit/fares.test.mjs: the kerb lanes come in as a function (boulevard.ts reads them from a file).
import { REAL_PLACES } from './places.ts';
import { RIDE_PLACES } from './ridePlaces.ts';

/** The kerb lane going `dir` (1 = south, on the west side) at `z`; null where the Boulevard's lanes end. */
export type Lane = (z: number, dir: 1 | -1) => { x: number; yaw: number } | null;

export interface FareStop {
  readonly name: string;
  readonly x: number;
  readonly z: number;
}

/** Stops the Boulevard's kerb lanes do not reach: where a car is left at each of these places. */
const AWAY: ReadonlyArray<readonly [id: string, name: string]> = [
  ['townsquare', 'Town Square'],
  ['sphere', 'Sphere'],
  ['circus', 'Circus Circus'],
  ['fontainebleau', 'Fontainebleau'],
  ['sahara', 'Sahara'],
  ['strat', 'The STRAT'],
];

export function fareStops(lane: Lane): FareStop[] {
  const out: FareStop[] = [];
  const away = new Set(AWAY.map((a) => a[1]));
  for (const p of RIDE_PLACES) {
    if (away.has(p.name)) continue;
    const both = ([1, -1] as const).map((d) => lane(p.z, d)).filter((l) => l !== null);
    if (!both.length) continue;
    const l = both.reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a));
    out.push({ name: p.name, x: l.x, z: p.z });
  }
  for (const [id, name] of AWAY) {
    const car = REAL_PLACES.find((p) => p.id === id)?.car;
    if (car) out.push({ name, x: car[0], z: car[1] });
  }
  return out;
}

/** Metres by road, near enough: the Boulevard bends, and side streets add a corner. */
export const roadMetres = (a: { x: number; z: number }, b: { x: number; z: number }): number => (Math.abs(a.x - b.x) + Math.abs(a.z - b.z)) * 0.5 + Math.hypot(a.x - b.x, a.z - b.z) * 0.55;

/** Where the next fare wants to go: a short hop at first, farther the longer the streak. */
export function pickStop(from: { x: number; z: number }, stops: readonly FareStop[], streak: number, rnd: number): FareStop {
  const far = 1400 + Math.min(streak, 6) * 450;
  const near = stops.filter((s) => {
    const d = Math.hypot(s.x - from.x, s.z - from.z);
    return d > 380 && d < far;
  });
  // out at an end (Town Square, the sign) nothing is that near: the three nearest that are not where he is
  const off = (s: FareStop): number => Math.hypot(s.x - from.x, s.z - from.z);
  const list = near.length > 1 ? near : [...stops].filter((s) => off(s) > 380).sort((a, b) => off(a) - off(b)).slice(0, 3);
  return list[Math.min(list.length - 1, Math.floor(rnd * list.length))];
}

/** Seconds on the clock: 31 mph on average at first, 45 at the top of a streak, and time to get going (and to turn round, if it is behind him). */
export const fareSeconds = (metres: number, streak: number, behind: boolean): number => Math.round(15 + metres / (14 + Math.min(streak, 8) * 0.75) + (behind ? 9 : 0));

const METRES_A_MILE = 1609.344;

export interface FarePay {
  readonly rating: 'SPEEDY' | 'NOT BAD' | 'MADE IT';
  readonly fare: number;
  readonly bonus: number;
  readonly tips: number;
  readonly total: number;
}

/** The meter (a flag drop and so much a mile), a bonus for the time left, what he earned in tips, and a tenth more for every fare in a row. */
export function farePay(metres: number, left: number, limit: number, tips: number, streak: number): FarePay {
  const fare = Math.round(4 + (metres / METRES_A_MILE) * 14);
  const spare = left / limit;
  const rating = spare > 0.4 ? 'SPEEDY' : spare > 0.14 ? 'NOT BAD' : 'MADE IT';
  const bonus = Math.round(fare * ((rating === 'SPEEDY' ? 0.6 : rating === 'NOT BAD' ? 0.25 : 0) + Math.min(streak, 10) * 0.1));
  return { rating, fare, bonus, tips, total: fare + bonus + tips };
}

/** Where people wave for a cab near him: ahead on his own side, farther ahead, and across the road. `along`: 1 when he looks south. */
export function hailSpots(lane: Lane, from: { x: number; z: number }, along: 1 | -1, rnd: () => number): Array<{ x: number; z: number; yaw: number }> {
  const out: Array<{ x: number; z: number; yaw: number }> = [];
  for (const [ahead, dir] of [[70 + rnd() * 50, along], [190 + rnd() * 90, along], [-60 - rnd() * 60, -along as 1 | -1]] as ReadonlyArray<readonly [number, 1 | -1]>) {
    const z = from.z + along * ahead;
    const l = lane(z, dir);
    // three yards out from the lane's middle is the sidewalk's edge: west of the lanes going south, east of those going north
    if (l) out.push({ x: l.x - dir * 3.1, z, yaw: dir === 1 ? Math.PI / 2 : -Math.PI / 2 });
  }
  if (out.length) return out;
  const near = REAL_PLACES.map((p) => ({ x: p.car[0], z: p.car[1] })).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
  return [{ x: near.x + 2.6, z: near.z + 2, yaw: -Math.PI / 2 }];
}
