// Las Vegas City Hall, 495 South Main Street: the two glass blocks, the council chamber behind them, the walled garden, and the plaza with its 33 solar
// trees (heroCityHall.district.ts). World metres, x east, z south.
import type { P } from './hallKit.ts';

export const HALL_ID = 'way/616651647';
/** The mapped outline: the two blocks, the chamber and the garden in one. */
export const OUTLINE: readonly P[] = [
  [2155.82, -5868.37], [2180.64, -5868.65], [2188.54, -5854.15], [2190.69, -5850.46], [2192.03, -5848.5], [2192.09, -5847.24], [2192.5, -5845.95], [2193.37, -5844.94], [2194.35, -5843.33], [2194.7, -5842.49],
  [2194.73, -5841.56], [2194.62, -5840.44], [2194.33, -5839.73], [2195.33, -5839.16], [2196.15, -5840.83], [2196.85, -5840.43], [2199.03, -5844.88], [2199.61, -5844.57], [2200.85, -5846.95], [2233.21, -5829.75],
  [2206.92, -5779.67], [2178.11, -5798.62], [2119.3, -5798.47],
];
/** Seven floors of thirteen feet eight. */
export const FLOOR = 4.2;
/** The west block, with the fins on its front, from its north-west corner on; the front leans out over its foot. */
export const WEST: readonly P[] = [[2132, -5824.4], [2162, -5824.4], [2160.5, -5810.2], [2178, -5798.6], [2119.4, -5798.5]];
export const WEST_TOP = 29.4;
/** The east block, a floor higher: its front goes on where the other's ends and runs to the sharp corner on First Street. */
export const EAST: readonly P[] = [[2160.5, -5810.2], [2180, -5827.5], [2211.5, -5805], [2217, -5799], [2206.9, -5779.7]];
export const EAST_TOP = 33.6;
/** How far the fronts lean out from their foot to their top. */
export const LEAN = 1.9;
/** The two fronts from their west end to their east end, as they stand on the ground. */
export const FRONT: readonly [P, P] = [[2119.4, -5798.5], [2178, -5798.6]];
export const RAYS_FRONT: readonly [P, P] = [[2160.5, -5810.2], [2206.9, -5779.7]];
/** The council chamber: a round-cornered body under two white roofs that wave. */
export const CHAMBER: readonly P[] = [
  [2147, -5834.6], [2149.4, -5841.4], [2150.2, -5848], [2153, -5856], [2158, -5861], [2165, -5862.6], [2173, -5862], [2179, -5857.4], [2182, -5851], [2184.6, -5844], [2188.4, -5838.6], [2188.6, -5833], [2184, -5830.4], [2170, -5832], [2158, -5834.6],
];
export const CHAMBER_UPPER: readonly P[] = [
  [2154, -5838], [2154.6, -5844], [2157, -5850.4], [2161.4, -5855.4], [2168, -5857], [2174, -5853], [2175.4, -5846.6], [2180, -5840.6], [2179, -5836.4], [2171, -5835], [2162, -5837],
];
export const CHAMBER_TOPS = [12.6, 17.4] as const;
/** The glass passage between the blocks and the chamber. */
export const LINK: readonly P[] = [[2140, -5834.6], [2184, -5830.6], [2178, -5822.6], [2136, -5822.4]];
/** The garden's white wall, from the chamber round to the east block, with the opening for its gate. */
export const WALL: readonly (readonly P[])[] = [[[2200.85, -5846.8], [2233, -5829.7], [2225.6, -5815.6]], [[2223.4, -5811.4], [2217.2, -5799.6]]];
export const GARDEN: readonly P[] = [[2189, -5832], [2196, -5840.4], [2200.8, -5846.8], [2233, -5829.7], [2217, -5799.4], [2212, -5804.6], [2184, -5826]];
/** The way in: a white frame where the two fronts meet. */
export const DOORS = { x0: 2162.6, x1: 2176.4, out: 2.2, tall: 6.4 } as const;
/** The plaza before it, clear of Main Street and First Street. */
export const PLAZA: readonly P[] = [[2118.4, -5798], [2114.6, -5790], [2110.6, -5776], [2120, -5762.6], [2134, -5758], [2199.4, -5758], [2208.6, -5776], [2206.9, -5779.7], [2178, -5798.6]];
/** The 33 solar trees: where each stands and how tall it is. */
export const SOLAR: readonly { at: P; tall: number }[] = ([[2123.5, -5792.2, 8], [2119.8, -5786.4, 9], [2130.6, -5780.6, 7], [2141.4, -5774.8, 6], [2166.6, -5769, 3]] as const)
  .flatMap(([x, z, n], row) => Array.from({ length: n }, (_, i) => ({ at: [x + i * 7.2, z + ((i * 5 + row * 3) % 4) * 0.35 - 0.5] as P, tall: 5.4 + ((i * 3 + row * 2) % 5) * 0.42 + row * 0.12 })));
export const PANEL = { wide: 5.2, deep: 4.6, tilt: 0.2 } as const;
/** Planting beds among them: middle, half length and half width. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [[2127, -5789.4, 6.4, 1.1], [2146, -5789.4, 6.6, 1.1], [2137.6, -5777.6, 5.4, 1.1], [2126.6, -5776, 4.6, 3.6], [2191.4, -5782.6, 5.4, 3.4], [2189.6, -5774, 5, 2.4]];
/** Clumps of organ pipe cactus. */
export const CACTUS: readonly P[] = [[2123.4, -5789.2], [2127.6, -5789.8], [2131.6, -5789.2], [2142, -5789.6], [2146.6, -5789], [2150.8, -5789.7], [2134.8, -5777.4], [2140.4, -5777.8], [2124.4, -5777.2]];
export const TREES: readonly P[] = [
  [2127.6, -5774.4], [2124, -5778.6], [2130.4, -5777.6], [2189.4, -5784.4], [2193.8, -5781.4], [2196.6, -5776.6], [2187, -5775], [2191.6, -5772.6],
  // the garden's rows
  ...[0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((k): P => [2201.6 + i * 6.4 - k * 3.6, -5836.6 + i * 3.4 + k * 8.4 - i * 0.2])),
];
export const PALMS: readonly P[] = [[2212.4, -5783.4], [2215.8, -5790], [2219.2, -5796.8], [2226.4, -5810.6], [2229.8, -5817.4]];
export const FLAGS: readonly P[] = [[2199.6, -5772.4], [2201.4, -5775.8], [2203.2, -5779.2]];
/** Long blocks of concrete to sit on: middle, half length, and the way who sits looks. */
export const BENCHES: readonly (readonly [number, number, number, number])[] = [[2150, -5783.6, 1.6, 0], [2159, -5783.6, 1.6, 0], [2163, -5777.8, 1.6, 0], [2152.6, -5771.6, 1.6, Math.PI], [2145, -5767.4, 1.6, Math.PI]];
export const CART: P = [2181.6, -5788.4];
export const BOLLARDS: readonly P[] = Array.from({ length: 19 }, (_, i): P => [2140 + i * 3, -5762.4]);
