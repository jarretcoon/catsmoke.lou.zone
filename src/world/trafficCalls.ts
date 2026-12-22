// What the game asks of the drivers of the true-size map (realTraffic.ts fills these in once its first road tile loads: the page's first script never carries
// the road code). Nobody drives until then, so nobody answers.
export const trafficCalls = {
  /** Does the device drive the far traffic too (the graphics level and a desktop, main.ts)? Without it cars drive only near Lou. */
  far: true,
  /** Drivers near a crash stand on the brakes, and some of them honk. */
  panic: (_x: number, _z: number): void => {},
  /** The nearest driver within `r` metres honks; false when there is none. */
  honkNear: (_x: number, _z: number, _r: number): boolean => false,
};
