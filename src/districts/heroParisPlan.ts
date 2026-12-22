// Where Paris Las Vegas stands, from the map: world metres (x east, z south). Outlines © OpenStreetMap contributors, ODbL (data/osm/NOTICE.md).
export type Ring = ReadonlyArray<readonly [number, number]>;

/** The middle of the property; the district's own numbers count from here. */
export const ORIGIN = { x: 176, z: 297 } as const;

/** The casino's whole footprint (way/33974140). */
export const PODIUM: Ring = [[64, 331], [58, 332], [58, 342], [23, 343], [23, 289], [30, 289], [30, 252], [16, 252], [16, 209], [133, 209], [134, 204], [330, 204], [330, 208], [346, 208], [346, 215], [345, 215], [345, 385], [184, 385], [184, 390], [141, 390], [142, 357], [139, 345], [133, 334], [124, 325], [113, 319], [100, 316], [87, 317], [74, 323], [69, 327]];
export const PODIUM_HEIGHT = 13;

/** The hotel tower's four wings (way/27831697): 35 floors, 112 m. */
export const HOTEL: Ring = [[137, 223], [150, 210], [193, 253], [203, 253], [247, 208], [262, 222], [219, 266], [219, 275], [262, 319], [247, 333], [204, 290], [194, 290], [151, 332], [137, 318], [180, 276], [180, 267]];
export const HOTEL_HEIGHT = 112;
/** The middle of each wing's end, and which way it looks. */
export const WING_ENDS = [
  { x: 143.5, z: 216.5 },
  { x: 254.5, z: 215 },
  { x: 254.5, z: 326 },
  { x: 144, z: 325 },
] as const;

/** The half-size Eiffel Tower (way/27831699): a square turned 45 degrees, a corner to the Strip; 165 m to the tip. */
export const EIFFEL = { x: 46.5, z: 270, height: 165 } as const;
/**
 * The tower's outline up its height: [height, how far its corners stand from the axis], measured off photos against the published 165 m.
 * The first platform (the restaurant) sits at 32 to 42 m, the second at 64 m, the top gallery at 145 m.
 */
export const PROFILE: ReadonlyArray<readonly [number, number]> = [[0, 37], [10, 31.5], [21, 26.5], [32, 22.5], [42, 19], [53, 15], [64, 12.2], [76, 9.6], [90, 7.8], [106, 6.4], [124, 5.4], [145, 4.4]];

/** The Arc de Triomphe at two-thirds size, its arch looking west at the Strip. It stands free, south of the Opera,
 * on its three map outlines (way/114697072, way/114697073, way/114697074). */
export const ARC = { x0: 91.5, x1: 106.5, z0: 352, z1: 382, height: 33 } as const;
/** The Opera's rounded south pavilion with its small silver dome (way/114722037). */
export const PAVILION = { x: 33, z: 321, radius: 9 } as const;
/** The Louvre front, north of the tower, and the Opera house front, south of it, both along the Strip side. */
export const LOUVRE = { x0: 16, x1: 40, z0: 209, z1: 250 } as const;
export const OPERA = { x0: 21, x1: 37, z0: 291, z1: 343 } as const;
/** The Montgolfier balloon sign: published 46 m tall, the balloon 23 m across. */
export const BALLOON = { x: 11, z: 392, height: 46, radius: 11.5 } as const;

/** The OSM ids the generic buildings must leave out (src/districts/heroIds.ts). */
export const PARIS_OSM_IDS: ReadonlyArray<string> = ['way/33974140', 'way/27831697', 'way/27831699', 'way/114722037', 'way/1436542141', 'way/470413985', 'way/114697072', 'way/114697073', 'way/114697074'];
