import * as THREE from 'three';
import { reduceMotion } from './access';
import { damp } from './gameCamera';
import type { SkipTarget } from './realMap/rideSkip.ts';

export type RideKind = 'deuce' | 'highroller' | 'gondola' | 'elevator' | 'tram' | 'monorail' | 'coaster' | 'seat' | 'rideshare' | 'aircraft';

/** Anything the cat can hop on with [G]. */
export interface Rideable {
  id: string;
  kind: RideKind;
  label: string;
  /** Distance from boardPoint within which [G] boards. */
  boardRadius: number;
  boardPoint(out: THREE.Vector3): THREE.Vector3;
  /** Where the cat sits while riding (world space). */
  seat(out: THREE.Vector3): THREE.Vector3;
  /** Yaw the cat should face while riding. */
  yaw(): number;
  /** Where the cat lands when it hops off. */
  exitPoint(out: THREE.Vector3): THREE.Vector3;
  /** Called when boarding; return false to refuse (with a reason toast). */
  canBoard(): { ok: boolean; reason?: string };
  onBoard?(): void;
  onExit?(): void;
  /** Set by the ride when it wants to drop the cat off by itself (end of a loop). */
  wantsExit?(): boolean;
  /** [G] while riding hops off unless this says no (seat belts on in a flight); `reason` is the toast. */
  canExit?(): { ok: boolean; reason?: string };
  boardPrompt: string;
  ridingPrompt: string;
  /** A ride that can be driven (the tram): [F] takes the controls (and says what to do), W/S work the throttle each frame until [F] lets go (and says what happens). */
  controls?: { taken(): boolean; take(): string; release(): string; step(throttle: number, dt: number): void };
  /** A helicopter or a plane Lou flies himself (src/realMap/flying.ts): the keys each frame, from -1 to 1, and what came of them. */
  fly?: { step(keys: { ahead: number; turn: number; lift: number }, dt: number): FlyStep };
  /**
   * A ride that is also a real vehicle (the airport shuttle): [F] while riding lets go of the ride and puts Lou at the wheel of the
   * car this returns (null = not now). The Deuce has its own path in main.ts.
   */
  takeWheel?(): import('./world/strip').TrafficCar | null;
  /** A long ride [C] can cut short (src/realMap/rideSkip.ts): where it would let him out, or null for now; and what ends it as if it had got there. */
  skipTo?(): SkipTarget | null;
  arrive?(): void;
  /** A ride that ends far from where it began: where he gets out. The picture goes dark, as for a skip, until it is there. */
  endsAt?(): SkipTarget | null;
  /** How dark the picture is, 0 to 1 (a cut in the middle of a ride). */
  dark?(): number;
  /** [F] while riding looks from somewhere else; returns the toast. */
  swapView?(): string;
  /** What the toast says when the cat gets out (read after onExit; e.g. the fare). */
  exitMessage?(): string | undefined;
  /** Live status line while riding (e.g. the next Deuce stop). */
  status?(): string;
  /**
   * A bench, a lounger, the edge of a pool (src/world/seats.ts): a seat Lou takes in passing. A real ride, a Deuce stop
   * or a car to steal wins over it, and it doesn't count as a ride (no bus bell, no "Boarded").
   */
  casual?: boolean;
  /** A seat for a show: [F] takes it (and gives it up), as well as [G]. */
  byF?: boolean;
  /** How Lou sits: on his haunches, or stretched out on his side (a lounger). */
  pose?: 'sit' | 'lounge';
  /** Walking off, or jumping, stands him up (once the keys he boarded with are let go). */
  getUpOnMove?: boolean;
  /** The label of the shop spot this seat belongs to (a stool at a bar): [F] reaches it from the seat, wherever the seat is. */
  serves?: string;
  /** The toast when he takes the seat (default "Boarded <label>!"). */
  boardMessage?: string;
  /** The status line while he's there (default "Riding <label>"). */
  stateText?: string;
  /**
   * Optional camera framing while riding: the orbit yaw/pitch/dist around the cat the camera eases to
   * (pitch may be negative to look up from below), and an optional world point to look at instead of the cat.
   * Mouse-drag still overrides it while the button is held.
   */
  view?(): RideView | null;
}

/** One frame of flying: the hardest knock and landing (m/s), whether that was the end of it, and what is near enough to the ground to run over. */
export interface FlyStep {
  impact: number;
  landed: number;
  crashed: boolean;
  /** Where its nose is, how it moves and how far to the side it reaches, while it is down among the people; else null. */
  low: { at: THREE.Vector3; velocity: THREE.Vector3; reach: number } | null;
}

export interface RideView {
  yaw: number;
  pitch: number;
  dist: number;
  /** World point to look at instead of the cat. */
  look?: THREE.Vector3;
  /** Skip the camera's wall test: the shot is placed by hand (a seat among other seats, say). */
  free?: boolean;
  /** Hold the camera's offset from the rider with no easing: on a fast ride the usual follow would trail far behind. */
  rigid?: boolean;
  /** Vertical field of view for this shot, in degrees (eased in, and back out after). */
  fov?: number;
  /** What the rider is watching: Lou's glances go there (the show, from a Sphere seat). */
  focus?: THREE.Vector3;
}

let baseFov = 0;
let inLens = false;
/**
 * Eases the camera's field of view to a ride view's lens and back to the usual one afterwards. Outside a
 * ride view it leaves the camera alone, so a field-of-view setting elsewhere keeps working.
 */
export function rideLens(camera: THREE.PerspectiveCamera, fov: number | undefined, dt: number): void {
  if (fov === undefined && !inLens) {
    baseFov = camera.fov;
    return;
  }
  if (fov !== undefined && !inLens) {
    baseFov = camera.fov;
    inLens = true;
  }
  const want = fov ?? baseFov;
  const d = want - camera.fov;
  if (Math.abs(d) < 0.05) {
    camera.fov = want;
    if (fov === undefined) inLens = false;
  } else camera.fov += d * (reduceMotion() ? 1 : damp(3, dt)); // reduced motion: no slow zoom, straight to the new view
  camera.updateProjectionMatrix();
}
