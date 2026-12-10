import * as THREE from 'three';

/**
 * Small pieces of the follow camera (the camera itself is the block at the end of `step()` in main.ts):
 *  - `damp`: easing that moves the same share per SECOND at 30, 60 or 144 frames a second;
 *  - looking up from the street (`orbitPitch`, `tiltAim`): past the lowest pitch the camera stays where it is and
 *    turns its aim upward instead (scripted check views never set it, so they are unchanged);
 *  - `Blend`: when the camera's mode changes (into a car, onto a ride, out again) the boom length and the aim point
 *    glide to the new shot instead of jumping to it.
 */

/** A touch screen keeps the old camera exactly (this PR is for the mouse and the gamepad): `damp` is then the old `min(1, k * dt)`. */
let legacyEase = false;
export function setLegacyEase(on: boolean): void {
  legacyEase = on;
}

/**
 * The share of the way to a target to move this frame, for an easing that used to be `Math.min(1, k * dt)`.
 * Exactly that at 60 frames a second (so the feel, and the check's 60 Hz steps, do not change) and the same speed
 * at any other rate, where `k * dt` ran faster on slow frames and slower on fast ones.
 */
export function damp(k: number, dt: number): number {
  if (legacyEase) return Math.min(1, k * dt);
  if (dt <= 0) return 0;
  const keep = 1 - Math.min(k / 60, 0.999);
  return 1 - Math.pow(keep, dt * 60);
}

/** Orbit pitch limits (radians above Lou's chest). The camera never goes below the old floor: looking up is a separate tilt. */
export const MIN_PITCH = 0.04;
export const MAX_PITCH = 1.2;
/** How far the aim can tilt up past the floor (about 51 degrees: the towers, the Sphere, the crown signs). */
export const MAX_LOOK_UP = 0.9;

/**
 * One drag control for both: `elev` = pitch - lookUp. Above the floor it is the camera's pitch (as before); dragging
 * on past the floor leaves the camera where it is and tilts its aim up instead; dragging back down undoes that first.
 * `lookUpOk` is false on a touch screen, which keeps the old floor.
 */
export function orbitPitch(pitch: number, lookUp: number, dPitch: number, lookUpOk: boolean): { pitch: number; lookUp: number } {
  const lo = lookUpOk ? MIN_PITCH - MAX_LOOK_UP : MIN_PITCH;
  const e = Math.min(MAX_PITCH, Math.max(lo, pitch - lookUp + dPitch));
  return { pitch: Math.max(MIN_PITCH, e), lookUp: Math.max(0, MIN_PITCH - e) };
}

/** `out` = the point to aim at: the boom's own aim (camera to target) turned up by `tilt` radians, same distance. */
export function tiltAim(out: THREE.Vector3, camPos: THREE.Vector3, target: THREE.Vector3, tilt: number): THREE.Vector3 {
  if (tilt <= 0) return out.copy(target);
  out.subVectors(target, camPos);
  const len = out.length();
  if (len < 1e-4) return out.copy(target);
  const az = Math.atan2(out.x, out.z);
  const el = Math.min(1.45, Math.atan2(out.y, Math.hypot(out.x, out.z)) + tilt);
  const c = Math.cos(el);
  return out.set(Math.sin(az) * c * len, Math.sin(el) * len, Math.cos(az) * c * len).add(camPos);
}

/** The boom's pitch while it swings: a hair above the street up to about 66 degrees (past that the cat is a speck seen from above). */
export const SWING_PITCH_MIN = 0.04;
export const SWING_PITCH_MAX = 1.15;
/** A boom that is at least this much clear is good enough: nothing more to do for it. */
export const SWING_GOOD = 0.85;
/** The least a swing must clear to be worth it when none gets to SWING_GOOD, and how much better than not swinging it must be. */
const SWING_WORTH = 0.45;
const SWING_GAIN = 0.15;
/** Swings to try, in radians added to the player's pitch, smallest first: up over a wall, down under a ceiling. */
const SWING_STEPS = [0.15, 0.3, 0.45, 0.6, 0.8, 1.0];

/**
 * A wall (or a ceiling) in the boom's way used to push the camera in to the cat, so it showed his flank and nothing else.
 * This picks the smallest SWING of the boom instead, the camera going up over the wall (or down under the ceiling) at the
 * same distance: the first swing whose boom is at least SWING_GOOD clear. When none is, the swing with the clearest boom,
 * if that is clearly better than not swinging; with a wall right at his back (no swing within the limits gets far) it
 * stays 0, and the camera comes in close as it always did. `clearAt(pitch)` = the clear share 0..1 of the boom at that
 * pitch. `prefer` = the swing already in use: on equal steps its side is tried first, so the camera does not flip up
 * and down along a wall.
 */
export function chooseSwing(pitch: number, prefer: number, clearAt: (pitch: number) => number): number {
  const at = (d: number): number => Math.min(SWING_PITCH_MAX, Math.max(SWING_PITCH_MIN, pitch + d));
  const c0 = clearAt(at(0));
  if (c0 >= SWING_GOOD) return 0;
  let best = 0;
  let bestClear = c0;
  const up = prefer >= 0 ? 1 : -1;
  for (const step of SWING_STEPS) {
    for (const sign of [up, -up]) {
      const d = step * sign;
      if (at(d) === at(0)) continue; // against a pitch limit: the same boom again
      const c = clearAt(at(d));
      if (c >= SWING_GOOD) return d;
      if (c > bestClear + 0.03) {
        best = d;
        bestClear = c;
      }
    }
  }
  return bestClear >= SWING_WORTH && bestClear >= c0 + SWING_GAIN ? best : 0;
}

/** Mouse look: the sensitivity the player may set (1 = the turn per pixel the game always had) and the invert switch. */
export const LOOK_SENS_MIN = 0.4;
export const LOOK_SENS_MAX = 2.5;
export const clampSens = (v: number): number => (Number.isFinite(v) ? Math.min(LOOK_SENS_MAX, Math.max(LOOK_SENS_MIN, v)) : 1);
/** A mouse drag's turn (yaw, pitch in radians) with the player's sensitivity and the invert-vertical switch; 1 and false leave it exactly as it was. */
export function scaleLook(dYaw: number, dPitch: number, sens: number, invertY: boolean): { yaw: number; pitch: number } {
  const k = clampSens(sens);
  return { yaw: dYaw * k, pitch: invertY ? -(dPitch * k) : dPitch * k };
}

/** The usual lens (degrees) the game opens with, and how much wider a sprint makes it. */
export const FOV_BASE = 56;
const FOV_SPRINT_GAIN = 5;
/** On foot: how far ahead of Lou (metres) the view aims at this speed (m/s): nothing at a stroll, the most at a full run, so the street ahead is in the picture instead of the road behind. */
export const LOOK_AHEAD_MAX = 1.0;
export function lookAhead(speed: number): number {
  return Math.min(LOOK_AHEAD_MAX, Math.max(0, speed - 1.5) * 0.16);
}
/** The lens (degrees) for a sprint at this speed: the usual lens up to a jog, FOV_SPRINT_GAIN degrees wider at a full run (smooth between). */
export function sprintFov(speed: number): number {
  const t = Math.min(1, Math.max(0, (speed - 5.5) / 3.5));
  return FOV_BASE + FOV_SPRINT_GAIN * t * t * (3 - 2 * t);
}

/** Seconds a mode change takes to settle (into a car, onto a ride, back out). */
const BLEND_SECONDS = 0.8;
const smooth = (t: number): number => t * t * (3 - 2 * t);

/**
 * Glides the boom length from the old shot to the new one when `key` changes (into a car, onto a ride, back out).
 * While the key stays the same it returns exactly `want`, so ordinary play and the check's fixed views are untouched.
 * `reset()` (a teleport, a scripted view) makes the next call a cut.
 */
export class BlendNum {
  private key = '';
  private fresh = true;
  private t = 1;
  private from = 0;
  private last = 0;
  reset(): void {
    this.fresh = true;
  }
  step(key: string, want: number, dt: number, instant: boolean): number {
    if (instant || this.fresh) {
      this.fresh = false;
      this.key = key;
      this.t = 1;
      return (this.last = want);
    }
    if (key !== this.key) {
      this.key = key;
      this.from = this.last;
      this.t = 0;
    }
    if (this.t >= 1) return (this.last = want);
    this.t = Math.min(1, this.t + dt / BLEND_SECONDS);
    return (this.last = this.from + (want - this.from) * smooth(this.t));
  }
}

/** The same for the point the camera aims at: a ride that frames its own shot no longer turns the view in one frame. */
export class BlendVec {
  private key = '';
  private fresh = true;
  private t = 1;
  private readonly from = new THREE.Vector3();
  private readonly last = new THREE.Vector3();
  reset(): void {
    this.fresh = true;
  }
  /** Fills and returns `out`. */
  step(key: string, want: THREE.Vector3, dt: number, instant: boolean, out: THREE.Vector3): THREE.Vector3 {
    if (instant || this.fresh) {
      this.fresh = false;
      this.key = key;
      this.t = 1;
      this.last.copy(want);
      return out.copy(want);
    }
    if (key !== this.key) {
      this.key = key;
      this.from.copy(this.last);
      this.t = 0;
    }
    if (this.t >= 1) {
      this.last.copy(want);
      return out.copy(want);
    }
    this.t = Math.min(1, this.t + dt / BLEND_SECONDS);
    this.last.lerpVectors(this.from, want, smooth(this.t));
    return out.copy(this.last);
  }
}
