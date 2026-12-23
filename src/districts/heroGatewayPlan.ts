// The Las Vegas Boulevard Gateway Arches, in world metres (x east, z south): where the four feet stand and how the ribbons run. The feet are the ends of the
// two ways OpenStreetMap has for them (© OpenStreetMap contributors, ODbL: ways 1418150323 and 1418150324); the city and the maker give 80 feet for the height.
export const ORIGIN = { x: 1566.9, z: -3555.8 } as const;
export const ARCH_H = 24.38;

export type Foot = readonly [x: number, z: number];
export const ARCHES: readonly (readonly [Foot, Foot])[] = [
  [[1544.5, -3552.6], [1589.4, -3558.8]],
  [[1576.6, -3535.6], [1556.9, -3575.9]],
];
/** Which way the Boulevard runs under them, north-east: the sign hangs square to it. */
export const ALONG = { x: 0.475, z: -0.88 } as const;

/** Half the ribbon's width at `t` (0..1 from foot to foot): broad at the feet, slim at the top. */
export const halfWidth = (t: number): number => 0.8 + 0.95 * Math.pow(Math.abs(2 * t - 1), 1.6);
export const THICK = 0.55;

/** The middle of the ribbon at `t`, on the ground plan and up. The second arch passes a hand's breadth under the first. */
export function onArch(i: number, t: number): [x: number, y: number, z: number] {
  const [a, c] = ARCHES[i];
  const s = 2 * t - 1;
  return [a[0] + (c[0] - a[0]) * t, (ARCH_H - THICK / 2 - i * 0.12) * (1 - s * s), a[1] + (c[1] - a[1]) * t];
}

/** The hanging sign: its middle's height, its size. */
export const SIGN = { y: 13.4, w: 8.6, h: 4.5 } as const;
