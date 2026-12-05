/**
 * The numbers of getting around a real-size Strip (Phase 6b, "gameplay at real scale").
 *
 * Nothing imports this yet: it is the pure part (no three.js, no DOM, no game state, plain syntax that Node can run
 * as it is), so scripts/unit.mjs can pin every number before a ride, a bus or a phone card depends on it. The design is
 * in the notes (gameplay-12-04/PHASE-6B-PLAN.md); in one breath:
 *   - the cat keeps his speed (a walk end to end of the 4.4 mile Strip is 22.7 min), so rides are the map;
 *   - a rideshare is three acts: 12 s of real driving, a time-lapse card for the middle, 8 s of real driving at the
 *     other end (rideActs); a short ride is real time all the way;
 *   - the Deuce and the monorail are timetables: where a vehicle is, and when the next one comes, is a pure function
 *     of the time (LoopTimetable), so far-away vehicles cost nothing, stop boards can show a true countdown and two
 *     players would agree;
 *   - money and time limits are what the same trip cost on the compressed map (uberFare, driveTimeLimit).
 */

export const METERS_PER_MILE = 1609.344;

/** Lou on foot: walking (key held) and sprinting, m/s (main.ts maxSpeed). */
export const CAT_WALK = 5.2;
export const CAT_SPRINT = 9.0;
export const walkSeconds = (meters: number): number => meters / CAT_WALK;
export const sprintSeconds = (meters: number): number => meters / CAT_SPRINT;

// ------------------------------------------------------------------------------------------------ rideshare

/** Road speed of a ride's real stretches: 35 mph. */
export const RIDE_ROAD_SPEED = 15.6;
/** The real-time pull-out (s), the real-time arrival (s) and the least ground the time-lapse must cover (m) to be worth a card. */
export const RIDE_PULL_OUT_SEC = 12;
export const RIDE_ARRIVAL_SEC = 8;
export const RIDE_LAPSE_MIN_METERS = 400;

export interface RideActs {
  /** `real`: the whole ride is driven at road speed; `lapse`: the middle is the time-lapse card. */
  mode: 'real' | 'lapse';
  /** Seconds of real driving at the start (all of it, for a real ride). */
  pullOutSec: number;
  /** Seconds the card is up (0 for a real ride). */
  lapseSec: number;
  /** Seconds of real driving at the end (0 for a real ride). */
  arrivalSec: number;
  totalSec: number;
  /** Metres the card stands for (0 for a real ride). */
  lapseMeters: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** How a ride of `routeMeters` plays: under 0.44 mi it is real time; beyond that the middle becomes a card of clamp(4 + 4 x miles, 5, 20) s. */
export function rideActs(routeMeters: number): RideActs {
  const d = Math.max(0, routeMeters);
  const real = (RIDE_PULL_OUT_SEC + RIDE_ARRIVAL_SEC) * RIDE_ROAD_SPEED;
  if (d < real + RIDE_LAPSE_MIN_METERS) {
    const t = d / RIDE_ROAD_SPEED;
    return { mode: 'real', pullOutSec: t, lapseSec: 0, arrivalSec: 0, totalSec: t, lapseMeters: 0 };
  }
  const lapseSec = clamp(4 + (4 * d) / METERS_PER_MILE, 5, 20);
  return { mode: 'lapse', pullOutSec: RIDE_PULL_OUT_SEC, lapseSec, arrivalSec: RIDE_ARRIVAL_SEC, totalSec: RIDE_PULL_OUT_SEC + lapseSec + RIDE_ARRIVAL_SEC, lapseMeters: d - real };
}

/** The Strip's average compression (real distance over compressed distance, Welcome sign to Sahara). */
export const COMPRESSION = 3.9;

/** An Uber costs what the same trip cost on the compressed map: 3.25 + 0.011 per compressed metre, in quarter dollars. Waymo is free. */
export function uberFare(routeMeters: number): number {
  return Math.round((3.25 + 0.011 * (Math.max(0, routeMeters) / COMPRESSION)) * 4) / 4;
}

/** The time a driving mission step gets (s): the route at 16 m/s plus 25 s. */
export function driveTimeLimit(routeMeters: number): number {
  return Math.ceil(Math.max(0, routeMeters) / 16) + 25;
}

// ------------------------------------------------------------------------------------------------ the goal line

/** A leg longer than this (0.5 mi) is worth a ride: the goal line shows how long each way takes. */
export const LONG_LEG_METERS = 0.5 * METERS_PER_MILE;

export type DistanceUnits = 'metric' | 'imperial';

/**
 * A distance for the goal line. Metric is what the game has always said ("275 m"); imperial is for the real-size Strip:
 * feet to the nearest 10 under 1,000 ft ("450 ft"), then miles to a tenth ("0.9 mi", "2.2 mi").
 */
export function formatDistance(meters: number, units: DistanceUnits = 'metric'): string {
  const m = Math.max(0, meters);
  if (units === 'metric') return `${Math.round(m)} m`;
  const ft = m * 3.280839895;
  if (ft < 995) return `${Math.round(ft / 10) * 10} ft`;
  return `${(m / METERS_PER_MILE).toFixed(1)} mi`;
}

/** A time for the goal line: seconds under 1.5 minutes ("33 s"), whole minutes after ("11 min"). */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, seconds);
  return s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`;
}

export interface LegEtas {
  /** Longer than half a mile: show the times, and a ride is worth offering. */
  long: boolean;
  walkSec: number;
  sprintSec: number;
  /** In the car, hail to hop-out, not counting the wait for the pickup. */
  rideSec: number;
  /** What an Uber costs (a Waymo is free). */
  rideFare: number;
}

/** How long a leg of `meters` (real distance, along the route) takes each way. */
export function legEtas(meters: number): LegEtas {
  const d = Math.max(0, meters);
  return { long: d > LONG_LEG_METERS, walkSec: walkSeconds(d), sprintSec: sprintSeconds(d), rideSec: rideActs(d).totalSec, rideFare: uberFare(d) };
}

export interface LegStyle {
  units: DistanceUnits;
  /** Add the times for a long leg. Off on the compressed map (its legs are short and its Deuce is not on the timetable). */
  etas: boolean;
}

/** The compressed map's goal line, unchanged: " • 275 m". The flip PR switches to `{ units: 'imperial', etas: true }`. */
export const LEG_STYLE_COMPRESSED: LegStyle = { units: 'metric', etas: false };

/** The tail of the mission line for a leg: " • 2.2 mi" and, for a long leg, " · walk 11 min · sprint 6 min · ride 33 s". */
export function legLine(meters: number, style: LegStyle = LEG_STYLE_COMPRESSED): string {
  const base = ` • ${formatDistance(meters, style.units)}`;
  if (!style.etas) return base;
  const e = legEtas(meters);
  return e.long ? `${base} · walk ${formatDuration(e.walkSec)} · sprint ${formatDuration(e.sprintSec)} · ride ${formatDuration(e.rideSec)}` : base;
}

// ------------------------------------------------------------------------------------------------ timetables

export interface LoopConfig {
  /** Cruise speed, m/s. */
  cruise: number;
  /** Seconds at an intermediate stop. */
  dwell: number;
  /** Seconds at either end of the line (the turn round). */
  turn: number;
  /** Vehicles on the loop, evenly spread. */
  vehicles: number;
}

/** The Deuce: 28 mph, 10 s stops, 8 buses (a bus at every stop every 2.9 min each way on a 4.4 mi line with 12 stops). */
export const DEUCE_LOOP: LoopConfig = { cruise: 12.5, dwell: 10, turn: 30, vehicles: 8 };
/** The monorail: the real 50 mph, 10 s stops, 3 trains (every 3.9 min on its 3.9 mi, 7 stations). */
export const MONORAIL_LOOP: LoopConfig = { cruise: 22, dwell: 10, turn: 20, vehicles: 3 };

export interface VehicleState {
  /** Metres along the line from the first stop. */
  s: number;
  /** +1 going to the last stop, -1 coming back. */
  dir: 1 | -1;
  /** Stopped at a stop or turning at an end. */
  dwelling: boolean;
  /** The stop it is at while dwelling, else null. */
  stopIndex: number | null;
}

interface Segment {
  t0: number;
  t1: number;
  s0: number;
  s1: number;
  dir: 1 | -1;
  stopIndex: number | null;
}

/**
 * A line of stops (ascending metres along it) run end to end by `cfg.vehicles` identical vehicles, evenly spaced.
 * Everything is a closed form of the time `t` (seconds, any origin), so nothing needs simulating.
 */
export class LoopTimetable {
  readonly stops: readonly number[];
  readonly cfg: LoopConfig;
  /** Seconds for one trip end to end, with the stops in between. */
  readonly oneWaySec: number;
  /** Seconds for a full cycle: there, turn, back, turn. */
  readonly periodSec: number;
  /** Seconds between two vehicles at the same stop going the same way. */
  readonly headwaySec: number;
  private readonly segs: Segment[] = [];

  constructor(stops: readonly number[], cfg: LoopConfig) {
    if (stops.length < 2) throw new Error('a line needs two stops');
    for (let i = 1; i < stops.length; i++) if (!(stops[i] > stops[i - 1])) throw new Error('stops must ascend');
    this.stops = stops;
    this.cfg = cfg;
    const n = stops.length;
    let t = 0;
    const drive = (i: number, j: number, dir: 1 | -1): void => {
      const dur = Math.abs(stops[j] - stops[i]) / cfg.cruise;
      this.segs.push({ t0: t, t1: t + dur, s0: stops[i], s1: stops[j], dir, stopIndex: null });
      t += dur;
    };
    const stop = (i: number, dir: 1 | -1, secs: number): void => {
      this.segs.push({ t0: t, t1: t + secs, s0: stops[i], s1: stops[i], dir, stopIndex: i });
      t += secs;
    };
    for (let i = 1; i < n; i++) {
      drive(i - 1, i, 1);
      stop(i, 1, i === n - 1 ? cfg.turn : cfg.dwell);
    }
    this.oneWaySec = t - cfg.turn;
    for (let i = n - 2; i >= 0; i--) {
      drive(i + 1, i, -1);
      stop(i, -1, i === 0 ? cfg.turn : cfg.dwell);
    }
    this.periodSec = t;
    this.headwaySec = t / cfg.vehicles;
  }

  private phase(vehicle: number, t: number): number {
    const p = (t + (vehicle * this.periodSec) / this.cfg.vehicles) % this.periodSec;
    return p < 0 ? p + this.periodSec : p;
  }

  /** Where a vehicle is and what it is doing at time `t`. */
  stateAt(vehicle: number, t: number): VehicleState {
    const p = this.phase(vehicle, t);
    const seg = this.segs.find((g) => p >= g.t0 && p < g.t1) ?? this.segs[this.segs.length - 1];
    if (seg.stopIndex !== null) return { s: seg.s0, dir: seg.dir, dwelling: true, stopIndex: seg.stopIndex };
    const f = (p - seg.t0) / (seg.t1 - seg.t0);
    return { s: seg.s0 + (seg.s1 - seg.s0) * f, dir: seg.dir, dwelling: false, stopIndex: null };
  }

  /**
   * Seconds until a vehicle going `dir` is at stop `stopIndex` and boardable (0 if one is there now). An end of the line serves
   * both directions during its turn. Wait times are the stop board's countdown.
   */
  nextArrival(stopIndex: number, dir: 1 | -1, t: number): number {
    const last = this.stops.length - 1;
    const windows = this.segs.filter((g) => g.stopIndex === stopIndex && (g.dir === dir || stopIndex === 0 || stopIndex === last));
    if (!windows.length) return Infinity;
    let best = Infinity;
    for (let v = 0; v < this.cfg.vehicles; v++) {
      const p = this.phase(v, t);
      for (const w of windows) {
        const wait = p >= w.t0 && p < w.t1 ? 0 : (w.t0 - p + this.periodSec) % this.periodSec;
        if (wait < best) best = wait;
      }
    }
    return best;
  }
}

/** Stops spread evenly over `lengthMeters` (for a line whose real stops are not placed yet). */
export function evenStops(count: number, lengthMeters: number): number[] {
  return Array.from({ length: count }, (_, i) => (i * lengthMeters) / (count - 1));
}
