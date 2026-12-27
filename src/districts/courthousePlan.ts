// The Lloyd D. George United States Courthouse, 333 Las Vegas Boulevard South, after photographs and the map. The map has its name on the wrong block: the
// outline across the Boulevard from the Fifth Street School, tagged with the name of the old Foley building, is this one (the building stands in an L round a
// plaza at its northwest corner, its backs to the east and south are curved), and the plain slab north of the school is the Foley building.
// The frame looks south: u to the east, v to the south, Las Vegas Boulevard runs along v at u -56. Pure numbers: the test reads them too.
export type P = readonly [number, number];
/** u0, u1, v0, v1. */
export type Box = readonly [number, number, number, number];

export const COURT = {
  id: 'hero-federal-courthouse',
  zone: 'Lloyd D. George U.S. Courthouse',
  origin: { x: 2715, y: 0, z: -5575 },
  frame: { x: 2715, z: -5575, yaw: -0.486 },
  site: { x0: 2640, x1: 2788, z0: -5668, z1: -5502 },
  /** The building, and the tall part of it. */
  ways: ['way/130585560', 'way/206147648'],
} as const;
export const world = (u: number, v: number): P => {
  const { x, z, yaw } = COURT.frame;
  return [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)];
};

/** The steps go round the plaza's corner: this many risers, a wide tread after the fifth. The plaza's edges are at u and v. */
export const STAIR = { u: -42.5, v: -40, n: 16, rise: 0.15, run: 0.36, rest: 5, wide: 1, east: -28.5, south: 8 } as const;
export const DECK = STAIR.n * STAIR.rise;
/** How far out of the plaza's edge riser i stands (0 is the top one). */
export const out = (i: number): number => i * STAIR.run + (i >= STAIR.rest ? STAIR.wide : 0);
/** A storey, the first of the six behind glass, the top of the stone over them, the roof's edge, the two higher blocks. */
export const STOREY = 5.7;
export const GLASS = DECK + 6;
export const LINTEL = GLASS + 6 * STOREY;
export const TOP = LINTEL + 3.4;
export const TALL = TOP + 4;
/** The two walls of the L on the plaza, and where the glass begins on each after its pier; the glass lies this far back. */
export const EAST = { u: 4.1, v0: -32, pier: -24 } as const;
export const SOUTH = { v: 15, u0: -36, pier: -27 } as const;
export const BACK = 1.2;
/** The roof over the plaza, its underside, and the column that holds it. */
export const CANOPY: Box = [-40, 5.4, -33, 17];
export const LID = TOP + 1;
export const COLUMN: P = [-27.6, -19.5];
export const DRUM = { u: -7.4, v: 3.6, r: 11, h: 11.6 } as const;
/** The white block with the doors, before the drum. */
export const CUBE: Box = [-13.6, -4.4, -13, -5];
export const LOW: Box = [-4.5, 30.6, -64.6, -43];
/** The long backs, each from left to right for somebody who stands before it. */
export const SOUTH_BACK: readonly P[] = [[-37.7, 57.6], [-27.7, 58.8], [-20.5, 59.4], [-14.3, 59.5], [-6.4, 58.9], [3.1, 57.6]];
export const EAST_BACK: readonly P[] = [[34.9, 38], [36.6, 29], [38.2, 17], [39.1, 4], [39.4, -10], [39.2, -22], [38.6, -34]];

/** From the Boulevard's sidewalk up the steps, past the column and the water to the doors. */
export const WAY: readonly P[] = [[-52, -20], [-49.4, -20], [-46, -20], [-42.5, -20], [-38, -20], [-32, -15], [-24, -14], [-15.5, -16.5], [-9, -14.6]];
export const WATER: Box = [-10.4, -7.6, -30, -18];
export const CART: P = [-33.6, -4.6];
export const BENCHES: readonly (readonly [P, number])[] = [[[-15.4, -27], -Math.PI / 2], [[-15.4, -21.4], -Math.PI / 2], [[-20.6, 11.6], Math.PI]];
/** Small trees in the plaza, palms along the Boulevard. */
export const TREES: readonly P[] = [[-1.4, -36], [-1.4, -29.6], [-1.4, -23.2], [-1.4, -16.8]];
export const PALMS: readonly P[] = [[-47.4, 13], [-47.4, 21], [-47.4, 29], [-47.4, 37], [-47.4, 45], [-47.4, 53]];
export const BOLLARDS: readonly P[] = Array.from({ length: 24 }, (_, i) => [-51.2, -56 + i * 2.7] as const);
