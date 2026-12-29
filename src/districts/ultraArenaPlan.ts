// The Michelob Ultra Arena behind Mandalay Bay at true size: OpenStreetMap's outline, which of its walls the freeway and Frank Sinatra Drive see, and where the
// posters, the way in, the roof sign and the garden go. World metres. How it looks: heroUltraArena.district.ts.
export type P = readonly [number, number];

export const ARENA = {
  id: 'hero-ultra-arena',
  zone: 'Michelob Ultra Arena',
  origin: { x: -568, z: 2692 },
  site: { x0: -646, x1: -497, z0: 2642, z1: 2757 },
} as const;
export const ARENA_ID = 'way/27858551';

/** Round the building clockwise as the map has it (positive in x, z): the wall from corner i to i + 1 is wall i. */
export const RING: readonly P[] = [
  [-603.36, 2734.85], [-616.65, 2729.13], [-627.37, 2718.41], [-634.55, 2701.51], [-635.16, 2680.56], [-628.93, 2665.34], [-636.96, 2655.43], [-626.34, 2643.78],
  [-524.78, 2643.26], [-498.1, 2657.12], [-499.08, 2680.19], [-506.49, 2680.07], [-506.35, 2701.32], [-514.6, 2719.55], [-530.82, 2731.16], [-527.02, 2743.76],
  [-535.91, 2747.06], [-566.01, 2746.62], [-566.85, 2740.5], [-605, 2740.37],
];
/** The gable with the name on it, the walls that carry a poster, and the wall with the doors. */
export const NAMED = 1;
export const POSTERS: readonly number[] = [0, 2, 3, 4, 6];
export const DOORS = 18;
/** Walls nobody walks past: the garage and the convention hall stand against them. */
export const BACKS: readonly number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15];

/** Roof, the top of the wall round it, and the crown of the gable. */
export const [ROOF_Y, WALL_TOP, GABLE_TOP] = [18.6, 20.4, 24.6];

/** The sign that lies on the roof for the airliners: its middle, and how wide the two lines are. It reads from the south, like the photographs from the air. */
export const ROOF_SIGN = { x: -570, z: 2690, wide: 68, tall: 11, under: 27, low: 7.5 } as const;

/** The point `d` metres in front of wall `i`, `t` of the way along it. */
export function before(i: number, t: number, d: number): P {
  const [a, b] = [RING[i], RING[(i + 1) % RING.length]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * d, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * d];
}
/** The garden: one bed round the corner under the gable, as deep as the road leaves room for, and one where the wall steps back further north. */
export const GARDEN: readonly (readonly P[])[] = [
  [before(0, 0.04, 0.15), before(0, 0.04, 6), before(1, 0, 7.4), before(1, 1, 6.4), before(2, 0.55, 4.6), before(2, 0.98, 1.6), before(2, 0.98, 0.15), before(2, 0, 0.15), before(1, 0, 0.15)],
  [before(4, 0.3, 0.15), before(4, 0.3, 3), before(4, 0.98, 4.4), before(5, 0.6, 3.4), before(5, 0.6, 0.15), before(5, 0, 0.15)],
];
export const PALMS: readonly P[] = [before(0, 0.14, 3.2), before(0, 0.92, 4.4), before(1, 0.08, 4.6), before(1, 0.95, 4.2), before(2, 0.1, 4), before(2, 0.86, 1.7), before(4, 0.5, 1.8), before(4, 0.95, 2.6)];
export const SHRUBS: readonly P[] = [0, 1, 2].flatMap((i) => Array.from({ length: 13 }, (_, j) => before(i, 0.08 + j * 0.07, 0.9 + ((j * 5 + i * 3) % 7) * (i === 2 ? 0.75 - j * 0.045 : 0.78))))
  .concat(Array.from({ length: 7 }, (_, j) => before(4, 0.4 + j * 0.085, 0.8 + ((j * 3) % 4) * 0.6)));

/** The walk before the doors, and the lamps along it. */
export const WALK = { x0: -603.5, x1: -568.5, z0: 2740.5, z1: 2748.8 } as const;
export const LAMPS: readonly P[] = [[-601.6, 2747.9], [-593.4, 2747.9], [-578.6, 2747.9], [-570.4, 2747.9]];
