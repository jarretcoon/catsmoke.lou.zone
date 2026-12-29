// The numbers of the Hofbräuhaus (heroHofbrau.district.ts): the outline is the map's own, all else from photographs of 2022 to 2026. World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 1902, z: 812 } as const;
export const SITE = { x0: 1874, x1: 1930, z0: 777, z1: 848 } as const;

/** The house (way/111339182): from the corner along Harmon Avenue, down the back, along the south, up Paradise Road. */
export const HOUSE: readonly P[] = [[1883.63, 784.58], [1889.36, 783.25], [1920.66, 783.91], [1925.76, 807.56], [1917.54, 809.62], [1923.49, 835.66], [1921.14, 839.03], [1896.8, 844.25]];
const [CORNER, BEND, NE, SE, STEP, EAST, TIP, SOUTH] = HOUSE;
/** The eaves, and the flat top of the roof behind the red slopes; how far in that lies. */
export const [EAVES, RIDGE, LEAN] = [11.2, 16.6, 7];
/** The roof is two hipped roofs that run into each other, one along each street. */
export const WINGS: readonly (readonly P[])[] = [[CORNER, NE, SE, [1889, 809]], [CORNER, [1911.7, 783.8], EAST, TIP, SOUTH]];

/** A wall as whoever stands before it reads it: `a` its left end, `u` to the right along it, `n` out of it. */
export interface Side { a: P; u: P; n: P; long: number }
const side = (a: P, c: P): Side => {
  const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const u: P = [(c[0] - a[0]) / long, (c[1] - a[1]) / long];
  return { a, u, n: [-u[1], u[0]], long };
};
export const PARADISE = side(CORNER, SOUTH);
export const HARMON = side(NE, BEND);
export const CUT = side(BEND, CORNER);
export const BACK = side(SE, NE);
export const YARD = side(EAST, STEP);
export const NOTCH = side(STEP, SE);
export const END = side(SOUTH, TIP);
export const HEEL = side(TIP, EAST);
/** A place `s` metres along a side and `out` metres before it. */
export const on = (w: Side, s: number, out = 0): P => [w.a[0] + w.u[0] * s + w.n[0] * out, w.a[1] + w.u[1] * s + w.n[1] * out];

/** The arcade on Harmon Avenue: six round arches and a walk behind them, the door in its back wall. */
export const ARCADE = { x0: 1892.9, x1: 1919.4, z: 786.7, from: 3.16, pitch: 4.5, n: 6, r: 1.75, spring: 2.05, top: 4.3, thick: 0.6 } as const;
export const ARCHES: readonly number[] = Array.from({ length: ARCADE.n }, (_, i) => ARCADE.from + i * ARCADE.pitch);
/** What stands on the ground: the house without its arcade. */
export const GROUND_FLOOR: readonly P[] = [CORNER, BEND, [ARCADE.x0, 783.33], [ARCADE.x0, ARCADE.z], [ARCADE.x1, ARCADE.z], [ARCADE.x1, 783.88], NE, SE, STEP, EAST, TIP, SOUTH];

/** Windows by wall: how far along, for each kind. `pair`, `trio`: narrow ones with round heads under the eaves; `fan`: a wide half round; `low`: small ones with flowers; `great`: the beer hall's. */
export interface Openings { pair: readonly number[]; trio: readonly number[]; fan: readonly number[]; low: readonly number[]; great: readonly number[]; dormers: readonly number[] }
export const ON_PARADISE: Openings = { pair: [14.2, 28.6, 46.2, 50.8], trio: [21.4], fan: [36, 41, 57.6], low: [36.4, 39.2, 42, 44.8, 47.6, 50.4, 54.8, 57.6], great: [14.2, 21.4, 28.6, 36.6], dormers: [11.5, 16.5, 21.5, 26.5, 36.5, 41.5, 46.5, 51.5] };
export const ON_HARMON: Openings = { pair: [3.2, 7.7, 12.2, 16.7], trio: [26.4], fan: [], low: [3.2, 7.7, 12.2, 16.7, 21.2, 25.7], great: [], dormers: [6, 11.5, 17, 22.5] };
export const ON_BACK: Openings = { pair: [4, 9.5], trio: [], fan: [], low: [4, 9.5, 15, 20], great: [], dormers: [9, 15] };
export const ON_YARD: Openings = { pair: [6], trio: [], fan: [13, 20], low: [], great: [], dormers: [8, 14, 20] };
export const ON_END: Openings = { pair: [5, 19.5], trio: [], fan: [12.3], low: [5, 12.3, 19.5], great: [], dormers: [8, 16.5] };

/** The gables with the scrolls: over the corner on Paradise Road, and over the back of the wing on Harmon Avenue. Half as wide, how far along. */
export const GABLE = { half: 4, foot: 10.9, at: 5.4, back: 18.6 } as const;
/** The wall that rises through the roof on Paradise Road. */
export const RISER = 31.6;
/** The dark bay on the corner, eight-sided, on a stone foot, under a green copper cap. */
export const BAY = { x: 1884.1, z: 784.9, r: 2.05, y0: 4.7, y1: 11.6 } as const;

/** The tables under the umbrellas on Paradise Road, the hedges before them, and the beer wagon on the corner: x, z. */
export const TABLES: readonly P[] = [12.6, 17, 21.4, 25.8, 30.2].map((s) => on(PARADISE, s, 4));
export const HEDGES: readonly (readonly [number, number])[] = [[10.5, 20], [23, 33]];
export const HEDGE_OUT = 7.4;
export const WAGON = { x: 1879, z: 788.5, half: 2.1 } as const;
/** People: x, z, the way they look. */
export const WAITING: readonly (readonly [number, number, number])[] = [[1906.8, 781.6, 2.4], [1907.8, 782.4, -0.9], [1899.6, 785.4, 0.4], [1880.4, 793.2, -1.4], [1912, 785.5, -2.6]];
