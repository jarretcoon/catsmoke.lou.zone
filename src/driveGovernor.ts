// "The road ahead is the limit" (Phase 6b-3). Pure: no three.js, no DOM, plain syntax Node can run as it is (scripts/unit.mjs tests it).
//
// At real size the Strip is 4.4 miles of straight road and the sport car reaches 62 m/s (139 mph), so a car can outrun the loader.
// The rule: a driver may go as fast as still lets the road be built before he reaches its edge, and stop at the edge if it is not.
// The speed v that covers the build time Tb and then brakes at A to a stop inside the L metres of street-resident road ahead:
//     v * Tb + v^2 / (2 A) = L     =>     v = A * (sqrt(Tb^2 + 2 L / A) - Tb)
// It only ever takes throttle away (never brakes, never steers), and says so on screen only while it is holding the car back.

/** A comfortable brake, m/s^2. */
export const GOV_BRAKE = 7;
/** The slowest the limit ever gets, m/s (18 mph): the player can always crawl on. */
export const GOV_FLOOR = 8;
/** Street-stage build time to assume until the loader has measured one, seconds (a desktop; a phone is slower). */
export const GOV_BUILD_DESKTOP = 8;
export const GOV_BUILD_PHONE = 20;
/** Throttle fades out over the last 15 % below the cap, so the car leans on a limiter rather than hitting a wall. */
export const GOV_SOFT = 0.15;
/** A cap this close to the vehicle's own top speed (95 %) is no limit at all. */
export const GOV_FREE = 0.95;
/** Extra drag above the cap (an on-ramp at speed), m/s^2. */
export const GOV_DRAG = 2;
/** The chip stays up this long after the car last needed it, so it does not flicker; a new announcement needs this long again. */
export const GOV_HOLD = 1.5;
export const GOV_EPISODE = 6;

const MPH = 2.236936;
/** Miles per hour for the chip and the status line. */
export const toMph = (metersPerSecond: number): number => Math.round(metersPerSecond * MPH);

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * The top speed, m/s, that is safe given `roadAhead` metres of street-resident road in front of the car and a street stage that
 * takes `buildSeconds` to build. Never above `vmax` and never below the floor (a vehicle slower than the floor is never limited).
 * No loader (`undefined`, `null` or Infinity) means nothing to wait for: `vmax`. A number that is not one (NaN) or a negative
 * road is the loader being wrong: the floor, so the game is slow and honest rather than fast and blind.
 */
export function speedCap(roadAhead: number | null | undefined, buildSeconds: number, vmax: number, brake: number = GOV_BRAKE): number {
  if (roadAhead === undefined || roadAhead === null || roadAhead === Infinity) return vmax;
  const floor = Math.min(GOV_FLOOR, vmax);
  if (!finite(roadAhead) || !finite(buildSeconds) || buildSeconds < 0 || !(brake > 0)) return floor;
  const L = Math.max(0, roadAhead);
  const raw = brake * (Math.sqrt(buildSeconds * buildSeconds + (2 * L) / brake) - buildSeconds);
  return Math.min(vmax, Math.max(floor, raw));
}

/** How far ahead (metres) the loader has to have road built for a vehicle with top speed `vmax` never to be limited: the inverse of `speedCap`. */
export function lookAhead(vmax: number, buildSeconds: number, brake: number = GOV_BRAKE): number {
  return vmax * buildSeconds + (vmax * vmax) / (2 * brake);
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * The throttle to give the engine: the player's own, until the car gets within 15 % of the cap, then fading to nothing at the cap.
 * Braking, reversing and a car going backwards are the player's alone (the limit is about driving into the unbuilt).
 */
export function governThrottle(throttle: number, forwardSpeed: number, cap: number): number {
  if (!(throttle > 0) || !(forwardSpeed > 0) || !finite(cap)) return throttle;
  return throttle * (1 - smooth((forwardSpeed - cap * (1 - GOV_SOFT)) / (cap * GOV_SOFT)));
}

/** The speed along the nose after `drag` m/s^2 for `dt` seconds: only above the cap, and never below it. */
export function dragged(forward: number, cap: number, drag: number, dt: number): number {
  return drag > 0 && forward > cap ? Math.max(cap, forward - drag * dt) : forward;
}

/** What `DriveGovernor.update` hands back (one object, reused: nothing is allocated per frame). */
export interface GovernorReading {
  /** The cap now, m/s (the vehicle's own top speed when nothing limits it). */
  cap: number;
  /** The car is being held back right now. */
  binding: boolean;
  /** Show the LIMIT chip (binding, or just was). */
  show: boolean;
  /** True on exactly one update at the start of each episode: say "Road ahead is still loading" once. */
  announce: boolean;
  /** The throttle to use instead of the player's. */
  throttle: number;
  /** Extra deceleration to apply along the nose, m/s^2 (0 unless over the cap). */
  drag: number;
}

export interface GovernorInput {
  throttle: number;
  /** Speed along the nose, m/s (negative in reverse). */
  speed: number;
  vmax: number;
  /** Metres of street-resident road ahead, or undefined when there is no loader. */
  roadAhead?: number | null;
  buildSeconds: number;
}

/** The loader's side of the deal (prod's `residentAhead` and the measured street-stage build time). Absent = the governor is off. */
export interface RoadAheadSource {
  /** Metres of road ahead of (x, z) along `heading` (0 = +z, growing toward +x) that is built and solid, looking at most `maxMetres`. */
  residentAhead(x: number, z: number, heading: number, maxMetres: number): number;
  /** The measured street-stage build time, seconds. */
  buildSeconds(): number;
}

export class DriveGovernor {
  /** What the chip, the toast and the status line read (the last update; reused, never reallocated). */
  readonly reading: GovernorReading = { cap: Infinity, binding: false, show: false, announce: false, throttle: 0, drag: 0 };
  private shownFor = GOV_HOLD; // seconds since the car last needed the chip
  private quietFor = GOV_EPISODE; // seconds since the car last needed the chip, for episodes
  private announced = false;

  /** Forget everything (getting into a car). */
  reset(): void {
    this.shownFor = GOV_HOLD;
    this.quietFor = GOV_EPISODE;
    this.announced = false;
    this.reading.binding = this.reading.show = this.reading.announce = false;
    this.reading.cap = Infinity;
    this.reading.drag = 0;
  }

  update(dt: number, inp: GovernorInput): GovernorReading {
    const o = this.reading;
    const cap = speedCap(inp.roadAhead, inp.buildSeconds, inp.vmax);
    o.cap = cap;
    // Within 5 % of its own top speed the road is as good as unlimited (a car never quite reaches `vmax`): leave the car alone.
    const free = cap >= inp.vmax * GOV_FREE;
    o.throttle = free ? inp.throttle : governThrottle(inp.throttle, inp.speed, cap);
    o.drag = !free && inp.speed > cap ? GOV_DRAG : 0;
    // "binding" = the limit is really what is holding the car: it is up against the cap (or over it)
    o.binding = !free && (inp.speed > cap + 0.25 || (inp.throttle > 0 && inp.speed >= cap * (1 - GOV_SOFT)));
    if (o.binding) {
      this.shownFor = 0;
      this.quietFor = 0;
    } else {
      this.shownFor += dt;
      this.quietFor += dt;
    }
    o.show = this.shownFor < GOV_HOLD;
    o.announce = false;
    if (this.quietFor >= GOV_EPISODE) this.announced = false;
    if (o.binding && !this.announced) {
      this.announced = true;
      o.announce = true;
    }
    return o;
  }
}
