/**
 * When a traffic car flashes its turn signal: pure maths, so it runs under `node scripts/unit.mjs` without three.js.
 * A car signals when its lane is changed (strip.ts changeLane: stuck behind a stopped car, or giving way to Lou's car) and it still has
 * to move across; it flashes until it is in the new lane and then a moment more, like a driver. A crash that knocks it sideways does not
 * change its lane, so it does not signal, and a car that was put back at the start of its lane (a jump) never does.
 * Car space: x = left, z = forward (the same frame as the lamp spots in src/world/vehicles.ts).
 */
export interface SignalState {
  /** The lane it was in on the last step. */
  lane: number;
  /** 0 = off, +1 = signalling left (the car's local +x), -1 = right. */
  side: number;
  /** Seconds since the signal came on (the flash is measured from its first lit moment). */
  t: number;
  /** Seconds it keeps flashing after it has reached the lane. */
  hold: number;
  x: number;
  z: number;
}

/** Flashes a second (a real signal is 60 to 120 a minute), lit for the first half of each. */
export const SIGNAL_HZ = 1.5;
/** A lane is about 3.5 m wide: a change is at least this far across. */
const MIN_CHANGE = 0.8;
/** In its lane, within this, it has arrived. */
const ARRIVED = 0.35;
/** Seconds the signal stays on after it has arrived. */
const AFTER = 0.8;
/** A step that moves a car further than this is a jump (it was put back at the start of its lane), not driving. */
const JUMP = 6;

export function newSignal(lane: number, x: number, z: number): SignalState {
  return { lane, side: 0, t: 0, hold: 0, x, z };
}

/**
 * One step. `laneX` is the lane it is steering for (its own lane coordinate), `lat` where it is across the road in that same axis,
 * `yaw` the body's heading (Object3D rotation.y: car-space +x is world (cos yaw, -sin yaw)), `axisZ` whether the lane is a z-lane (lat = world x).
 */
export function stepSignal(s: SignalState, dt: number, laneX: number, lat: number, x: number, z: number, yaw: number, axisZ: boolean): void {
  const jumped = Math.abs(x - s.x) + Math.abs(z - s.z) > JUMP;
  s.x = x;
  s.z = z;
  if (jumped) {
    s.lane = laneX;
    s.side = 0;
    return;
  }
  if (laneX !== s.lane) {
    const off = laneX - lat;
    if (Math.abs(off) > MIN_CHANGE) {
      const dx = axisZ ? off : 0;
      const dz = axisZ ? 0 : off;
      s.side = dx * Math.cos(yaw) - dz * Math.sin(yaw) > 0 ? 1 : -1;
      s.t = 0;
      s.hold = AFTER;
    }
    s.lane = laneX;
  }
  if (s.side !== 0) {
    s.t += dt;
    if (Math.abs(laneX - lat) < ARRIVED) s.hold -= dt;
    if (s.hold <= 0 || s.t > 12) s.side = 0;
  }
}

/** The lamp is lit now (signalling, and in the lit half of the flash). */
export function signalLit(s: SignalState): boolean {
  return s.side !== 0 && (s.t * SIGNAL_HZ) % 1 < 0.5;
}
