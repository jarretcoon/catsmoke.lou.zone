// The Casino Royale row's numbers, in world metres (x east, z south): the outlines from OpenStreetMap (© OpenStreetMap contributors, ODbL), and where
// along its front each painted house stands, read off a straight-on photograph of the whole row. North to south: Walgreens with Denny's upstairs, the stone
// front that was White Castle (shut since March 2026), the green house with the lantern, the blue house with the tower, the round house with the cone, the
// pink house, the yellow corner with the copper dome and the copper-roofed entrance; then McDonald's behind its arch.
import type { Ring } from './rowGeo.ts';

export const ORIGIN = { x: 80, z: -630 } as const;

export const ROYALE: Ring = [
  [75.83, -687.2], [98.82, -687.92], [98.64, -686.53], [105.01, -686.25], [104.89, -665.7], [124.49, -665.27], [124.27, -623.83], [109.46, -623.99], [109.42, -629.25], [104.8, -629.31], [104.6, -608.48], [151.18, -608.12],
  [151.69, -589.52], [145.73, -589.56], [61.64, -591.35], [59.29, -583.09], [49.67, -587.76], [46.79, -586.25], [43.42, -592.8], [49.81, -595.5], [46.65, -596.92], [45.14, -599.7], [46.35, -603.54], [48.9, -605.22],
];
export const ROYALE_H = 11.2;
/** The rooms at the back, four floors. */
export const ROOMS: readonly Ring[] = [
  [[104.89, -665.7], [124.49, -665.27], [124.27, -623.83], [109.46, -623.99], [109.42, -629.25], [104.8, -629.31]],
  [[104.6, -608.48], [151.18, -608.12], [151.69, -589.52], [145.73, -589.56], [104.2, -590.4]],
];
export const ROOMS_H = 16.4;

export const MCDONALDS: Ring = [[65.22, -580.69], [88.04, -580.31], [118.43, -579.82], [118.34, -574.6], [123.83, -574.51], [123.7, -567.07], [65.01, -568.03]];
export const MCDONALDS_H = 9.4;
/** The garage behind. */
export const GARAGE: Ring = [[164.7, -586.17], [156.68, -585.96], [155.8, -621], [155.28, -637.64], [190.52, -638.59], [191.91, -586.91]];

/** The long front runs from its north end to where the round copper house begins. */
export const FRONT = { from: [75.83, -687.2], to: [48.9, -605.22] } as const;
/** The entrance's face on the corner. */
export const CORNER = { from: [43.42, -592.8], to: [46.79, -586.25] } as const;
/** The corner's other face, towards McDonald's. */
export const SIDE = { from: [49.67, -587.76], to: [59.29, -583.09] } as const;
/** The round house with the copper dome stands in the bay the outline has for it. */
export const DOME = { x: 49.6, z: -600.3, r: 5 } as const;

/** Where each house begins and ends along the front, metres from its north end. */
export const HOUSES = {
  dennys: [0, 9.6],
  stone: [9.6, 17.6],
  green: [17.6, 26],
  blue: [26, 38.4],
  tower: [38.4, 45.8],
  middle: [45.8, 52.4],
  cone: [52.4, 63.8],
  pink: [63.8, 76.4],
  pinkSouth: [76.4, 82.2],
  yellow: [82.2, 86.29],
} as const satisfies Record<string, readonly [number, number]>;

/** The arch's two feet, and how high it is. */
export const ARCH = { a: [51.6, -583.4], b: [55.6, -571.6], h: 22, wide: 2.1, thick: 1.5 } as const;

/** The casino's real ways in, for whoever builds its inside: the corner entrance and the one under the blue tower. World metres, on the wall's line. */
export const DOORS = { corner: { x: 45.1, z: -589.5 }, lobby: { x: 62.7, z: -647.2 } } as const;

export const SITE = { x0: 43, x1: 192, z0: -688.2, z1: -567 } as const;
export const ROYALE_OSM_IDS: readonly string[] = ['way/181282568', 'way/345534561', 'way/313625620'];

/** A straight stretch of front: `u` along it (to the right as seen from the street), `n` out from it. */
export interface Face {
  readonly x: number;
  readonly z: number;
  readonly ux: number;
  readonly uz: number;
  readonly len: number;
}
export function face(f: { readonly from: readonly [number, number]; readonly to: readonly [number, number] }): Face {
  const dx = f.to[0] - f.from[0];
  const dz = f.to[1] - f.from[1];
  const len = Math.hypot(dx, dz);
  return { x: f.from[0], z: f.from[1], ux: dx / len, uz: dz / len, len };
}
/** World (x, z) of a point `t` along a face and `out` metres in front of it. */
export const at = (f: Face, t: number, out = 0): [number, number] => [f.x + f.ux * t - f.uz * out, f.z + f.uz * t + f.ux * out];
