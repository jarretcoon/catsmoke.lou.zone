import type { Object3D } from 'three';
import type { DeuceState } from './strip';

// What the game asks of the drivers of the true-size map (realTraffic.ts fills these in once its first road tile loads: the page's first script never carries
// the road code). Nobody drives until then, so nobody answers.
export interface HireDesk {
  /** Sends a car to the curb near (x, z), passed in the direction (hx, hz) if one is given, drawn as `mesh`: its slot and the spot, or null when none can come or stop there. */
  send(x: number, z: number, mesh: Object3D, slot?: number, hx?: number, hz?: number): { slot: number; x: number; z: number } | null;
  /** Tells it to drive on to the curb near (x, z), passed in the direction (hx, hz) if one is given; false when there is no way. */
  guide(slot: number, x: number, z: number, hx?: number, hz?: number): boolean;
  /** Metres it has to go. */
  toGo(slot: number): number;
  /** Seconds until it is likely to be there. */
  eta(slot: number): number;
  speed(slot: number): number;
  /** Its driver is in a hurry: this many times the road's speed. */
  rush(slot: number, times: number): void;
  /** Is it on the road? Does it stand where it was sent? */
  on(slot: number): boolean;
  there(slot: number): boolean;
  /** Nobody's any more: it drives off. */
  letGo(slot: number): void;
  /** Where a car stands at the curb near (x, z) and which way it points; null while the roads there are not loaded. */
  curb(x: number, z: number): { x: number; z: number; yaw: number } | null;
  /** How far (x, z) is from the middle of the nearest lane, metres; Infinity where no lane is close by. */
  laneOff(x: number, z: number): number;
  /** Lou has taken the wheel, or its driver does something of his own with it. */
  taken(slot: number): void;
  /** It stands in a lane at (x, z), pointing (hx, hz), and drives on from there: false when it cannot. */
  join(slot: number, x: number, z: number, hx: number, hz: number, mesh: Object3D): boolean;
}
/** How many can be about at a time (the one he waits for or rides in, and two on their way off). */
export const HIRES = 3;
/** One more slot after those is the airport shuttle's (src/realMap/shuttle.ts), and half its length. */
export const SHUTTLE = HIRES;
export const SHUTTLE_HALF = 4.6;
/** And three for those who come when somebody dials 911 (src/realMap/rescue.ts): the fire engine, the ambulance, a Metro car; half their lengths. */
export const RESCUE = SHUTTLE + 1;
export const RESCUE_HALF: readonly number[] = [4.9, 3.6, 2.6];
/** And the repo man's tow truck (src/realMap/repoMan.ts), and half its length. */
export const REPO = RESCUE + RESCUE_HALF.length;
export const REPO_HALF = 5.5;
/** All of the slots. */
export const CALLED = REPO + 1;

export const trafficCalls = {
  /** Does the device drive the far traffic too (the graphics level and a desktop, main.ts)? Without it cars drive only near Lou. */
  far: true,
  /** Drivers near a crash stand on the brakes, and some of them honk. */
  panic: (_x: number, _z: number): void => {},
  /** The nearest driver within `r` metres honks; false when there is none. */
  honkNear: (_x: number, _z: number, _r: number): boolean => false,
  /** The Deuce's buses and its stops (src/realMap/deuce.ts), for the drivers to run; none with `?life=off`. */
  buses: [] as DeuceState[],
  stops: [] as ReadonlyArray<{ x: number; z: number; side: 1 | -1 }>,
  /** The side of the stop Lou waits at (-1 southbound), or 0: a bus is sent that way. */
  waiting: 0 as -1 | 0 | 1,
  /** The cars for hire (src/realMap/realRides.ts): how one is sent for and told where to go; null while there is no traffic. */
  hire: null as HireDesk | null,
  /** Metro's cruisers after Lou (src/realMap/pursuit.ts): the drivers mind them. */
  sirens: [] as ReadonlyArray<{ x: number; y: number; z: number; yaw: number; v: number }>,
};

/** Where a bus is that is not on the road, metres east: nobody sees it, hears it or finds it on the map there. */
export const BUS_AWAY = 1e5;
