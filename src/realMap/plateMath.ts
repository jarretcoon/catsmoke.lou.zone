// The numbers of the far plate (farPlate.ts): how big it is, and when it no longer covers what the camera sees. No three.js, so node can test it.

/** How much more than the screen the plate shows on each side, as a share of the screen's width and height. */
export const MARGIN = 0.09;
/** How far (m) the camera may go before a plate is too old: two frames at 150 mph. */
export const MOVED_M = 2.5;
/**
 * From this high up (m) the far world is mostly the ground it stands on, so the plate is not only turned but moved along with the camera as a picture lying at
 * PLANE_M would be: what is on the ground stays where it is, and a tower's top is off by a part of the way only. It may then get as old as `movedLimit` says:
 * three frames of the flight over the Strip (flightPath.ts) at twenty a second.
 */
export const HIGH_M = 60;
export const PLANE_M = 12;
export const MOVED_HIGH_M = 14;
export function movedLimit(height: number): number {
  return MOVED_M + (MOVED_HIGH_M - MOVED_M) * Math.min(1, Math.max(0, (height - HIGH_M) / 120));
}
/**
 * The plate starts this much nearer (m) than the far pass does. The passes meet on a plane straight across the view, so when the camera has turned since,
 * the two planes are at an angle; at the most the plate allows, they are 23 m apart at the side of the screen.
 */
export const EARLIER_M = 25;
/** Above this many pixels on the screen (a 4K one) two plates take too much memory: the far world is drawn every frame, as without them. */
export const MAX_PIXELS = 5e6;

export interface PlateSize {
  width: number;
  height: number;
  /** Whole pixels added on each side: a plate seen from where it was drawn lies on the screen's own pixels, so nothing is blurred. */
  padX: number;
  padY: number;
}

export function plateSize(width: number, height: number): PlateSize {
  const padX = Math.ceil(width * MARGIN);
  const padY = Math.ceil(height * MARGIN);
  return { width: width + 2 * padX, height: height + 2 * padY, padX, padY };
}

/** A 3x3 rotation, row by row, that takes a direction in the camera's view to one in the plate's. */
export type Turn3 = ArrayLike<number>;

/** Do the four corners of the screen fall on the plate? `tan*` = half the picture's width and height at one metre, of each. */
export function covers(turn: Turn3, tanX: number, tanY: number, plateTanX: number, plateTanY: number): boolean {
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const x = sx * tanX;
      const y = sy * tanY;
      const depth = -(turn[6] * x + turn[7] * y - turn[8]);
      if (depth <= 0) return false;
      if (Math.abs(turn[0] * x + turn[1] * y - turn[2]) > depth * plateTanX * 1.0001) return false;
      if (Math.abs(turn[3] * x + turn[4] * y - turn[5]) > depth * plateTanY * 1.0001) return false;
    }
  }
  return true;
}

/** The most frames one plate is spread over, and how far (m, degrees) the camera may go while it is made and shown for that. */
export const MOST_SLICES = 4;
const DRIFT_M = 1.2;
const DRIFT_DEG = 1.5;

/** Over how many frames the next plate is drawn, from how far the camera went and turned in the last frame: two when it is quick, more when it is calm. A plate is shown
 *  until the next one is done, so it gets twice that old. */
export function slicesFor(movedM: number, turnedDeg: number): number {
  const frames = Math.min(DRIFT_M / Math.max(movedM, 1e-6), DRIFT_DEG / Math.max(turnedDeg, 1e-6));
  return Math.min(MOST_SLICES, Math.max(2, Math.floor(frames / 2)));
}

/** Which of `parts` (their draws, in order) go first so that both halves cost about the same: the first ones up to `share` of the whole. */
export function firstHalf(weights: readonly number[], share: number): number {
  const want = weights.reduce((a, b) => a + b, 0) * share;
  let sum = 0;
  let n = 0;
  while (n < weights.length && sum + weights[n] / 2 <= want) sum += weights[n++];
  return n;
}
