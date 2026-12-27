// Where Ellis Island stands on Koval Lane (heroEllisIsland.district.ts): the mapped outlines of its casino, hotel and garage, the heights read off
// photographs, and what stands before them. World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 845, z: 255 } as const;

/** way/100519310: the casino. */
export const CASINO: readonly P[] = [[818.98, 176.66], [850.65, 176.42], [851.03, 229.33], [835.68, 229.32], [823.28, 229.49], [808.89, 229.62], [808.71, 205.11], [817.9, 205.06], [817.82, 189.48], [819.04, 189.47]];
/** way/238675785: the hotel. */
export const HOTEL: readonly P[] = [
  [810.99, 345.32], [810.8, 328.65], [821.26, 328.73], [821.06, 304.25], [820.81, 291.44], [820.66, 267.62], [810.47, 267.58], [810.08, 251.22], [823.58, 251.08], [835.96, 250.91], [888.59, 250.63], [888.46, 267.02],
  [845.55, 267.58], [837.26, 267.69], [837.47, 286.94], [837.75, 308.19], [837.75, 328.36], [844.28, 328.31], [889.15, 327.9], [889.13, 344.32],
];
/** way/442766028: the garage. */
export const GARAGE: readonly P[] = [
  [851.03, 176.42], [865.43, 176.32], [865.47, 181.03], [872.26, 180.98], [872.21, 175.28], [897.03, 175.11], [897.05, 179.96], [902.65, 179.92], [902.97, 226.38], [893.34, 226.45], [870.71, 226.61], [870.73, 230.25], [865.88, 230.28], [865.87, 229.23], [851.03, 229.33],
];

/** The casino's flat roof, its parapet, and the tall block behind the front. */
export const ROOF_Y = 6.8;
export const PARAPET_Y = 7.7;
export const BLOCK = { x0: 808.9, x1: 821.6, z0: 220.6, z1: 229.55, y: 11 } as const;

/** The big lit frame round the window: along x = 808.5, from north to south. */
export const FRAME = { x: 808.45, z0: 207.5, z1: 229.62, y: 8.4, band: 5.75, column: 225.1 } as const;
/** The smaller one with the doors in it. */
export const GATE = { x: 797, z0: 197.6, z1: 206.3, y: 7.4, band: 4.95, panel: 201, column: 204.6 } as const;
/** The beer hall under its glass roof. */
export const YARD = { x0: 796.95, x1: 818.85, z0: 177.75, z1: 197.9, sill: 0.95, glass: 6, eaves: 7.05, rise: 2.9 } as const;

/** The stairs up the south wall to the roof: from the foot at x0 to the landing. */
export const STAIR = { x0: 811, z0: 229.7, z1: 231.2, n: 34, run: 0.34, landing: 1.9 } as const;
/** The bar on the roof. */
export const DECK = { x0: 822.6, x1: 836.4, z0: 207, z1: 221.4 } as const;

export const GARAGE_LEVELS = { n: 4, rise: 3, rail: 1.05 } as const;
export const HOTEL_FLOORS = { n: 3, rise: 2.9, roof: 2.5 } as const;
/** Over the hotel's own door: a flat roof on two posts. */
export const LOBBY_ROOF = { x0: 809.4, x1: 820.8, z0: 291.5, z1: 304.4, y0: 3.3, y1: 4.1 } as const;
/** Between the casino and the hotel, over the drive. */
export const PORTE = { x0: 823.4, x1: 835.9, z0: 229.5, z1: 250.95, y0: 4.6, y1: 5.9 } as const;

/** The post with the screen on it, in the grass beside Koval Lane. */
export const PYLON = { x: 796.6, z: 258 } as const;

/** Fan palms: x, z, height. */
export const PALMS: readonly (readonly [number, number, number])[] = [
  [813.4, 272.4, 15], [815.8, 279.6, 17.5], [813.2, 286.4, 13], [813.8, 310, 16], [816.6, 317.4, 14], [813.4, 324, 17], [797.6, 281, 12], [798.2, 303, 13.5], [797.4, 326, 12], [842.4, 276, 14], [843, 296, 16.5], [842.2, 316, 13],
];
export const SHRUBS: readonly (readonly [number, number, number, number])[] = [
  [794.4, 183.2, 1.5, 5], [794.4, 193.4, 1.5, 3.4], [813.6, 233, 2.2, 0.7], [814.4, 277.5, 3, 7.6], [814.4, 317, 3, 8], [842.6, 298, 2, 22], [808.4, 257, 0.8, 4.6],
];
