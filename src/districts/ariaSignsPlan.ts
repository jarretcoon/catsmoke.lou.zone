// ARIA's two signs, in world metres (heroAriaSigns.district.ts builds them): the screen tower on the Boulevard south of Harmon Avenue, 260 ft high and 65 ft
// wide on two legs, and the gantry over Frank Sinatra Drive that the freeway sees. Both are placed from the USGS aerial, their tops put back by the lean of
// the Waldorf Astoria's roof in the same picture (0.265 m west and 0.066 m north a metre up). Three-free: the tests read it too.
type P = readonly [number, number];

/** The tower: its faces look up and down the Boulevard. The map has one of its legs, as a small house of its own. */
export const TOWER = {
  id: 'hero-aria-tower',
  origin: { x: -64, z: 714 },
  site: { x0: -76, x1: -52, z0: 709, z1: 719 },
  /** Its middle, and the way its first face looks (0 is south). */
  at: [-63.8, 713.8] as P, yaw: Math.PI,
  half: 9.75, deep: 2, leg: 4.5,
  /** From the ground: under the beam between the legs, over it, where the screen starts, where it ends, the top. */
  beam: [8.6, 12.4], screen: [15.6, 68], top: 79,
} as const;

/** The gantry: a column on each side of the drive, the board with its two faces between them. */
export const GANTRY = {
  id: 'hero-aria-gantry',
  origin: { x: -659, z: 854 },
  site: { x0: -673, x1: -642, z0: 849, z1: 860 },
  columns: [[-669.6, 854.4], [-645.2, 854.4]] as readonly P[], // (past the drive's outer lane, not in it)
  r: 0.95, board: { half: 13.7, y0: 22, y1: 50, deep: 1.8 },
  screen: { u: 0.6, w: 19, y0: 23.6, y1: 36 },
} as const;

/** The name as it is written there: strokes in a box 100 wide and 50 high, y down. */
export const SCRIPT: readonly (readonly P[])[] = [
  [[0, 50], [5, 27], [13, 11], [20, 6], [24, 17], [30, 46]],
  [[5, 37], [18, 32], [32, 27]],
  [[20, 7], [38, 2.5], [66, 1]],
  [[40, 20], [42, 31], [44, 43]],
  [[42, 29], [47, 19], [56, 16.5]],
  [[66, 2], [67, 20], [69.5, 40]],
  [[79, 14], [89, 8.5], [96.5, 13], [99, 26], [101, 41]],
  [[98.5, 24], [86, 23.5], [79, 32], [83, 40.5], [93, 39], [100, 31]],
];
