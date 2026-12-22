import type { DeuceState } from './strip';

// What the game asks of the drivers of the true-size map (realTraffic.ts fills these in once its first road tile loads: the page's first script never carries
// the road code). Nobody drives until then, so nobody answers.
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
};

/** Where a bus is that is not on the road, metres east: nobody sees it, hears it or finds it on the map there. */
export const BUS_AWAY = 1e5;
