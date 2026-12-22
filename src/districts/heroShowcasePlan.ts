// The Showcase block's numbers: outlines from OpenStreetMap (© OpenStreetMap contributors, ODbL) in world metres (x east, z south), and where along the
// Boulevard each front stands, read off a straight-on photograph of the whole block. North to south: the Target building, the Hard Rock Cafe building,
// the MGM Road gap, then the Showcase itself from the Coca-Cola bottle to the hat shop on the corner by the MGM.
import type { Ring } from './rowGeo.ts';

export const ORIGIN = { x: 30, z: 1250 } as const;

/** Target, Olive Garden, BrewDog, T.J. Maxx and Burlington. */
export const NORTH: Ring = [[55.6, 1116.67], [55.54, 1118.25], [86.32, 1118.8], [86.08, 1122.95], [93.75, 1122.99], [93.2, 1141.95], [102.18, 1142.02], [101.94, 1149.57], [72.63, 1149.27], [8.48, 1148.16], [8.71, 1115.78]];
export const NORTH_H = 21.5;

/** Ross, FlyOver, the garage's way in, Hard Rock Cafe, ABC Stores and Denny's. */
export const ROCK: Ring = [[8.29, 1156.88], [7.93, 1147.98], [8.48, 1148.16], [72.63, 1149.27], [72.57, 1153.77], [72.16, 1194.31], [71.84, 1210.1], [12.19, 1208.87]];
export const ROCK_H = 19;
/** The Hard Rock building's front leans east as it goes south: its x at z. */
export const rockX = (z: number): number => (z < 1156.88 ? 8.1 : 8.29 + ((z - 1156.88) * 3.9) / 51.99);

/** The drive into the garage under Ross: open from the street for this far, then a closed gate. */
export const DRIVE = { z0: 1150.6, z1: 1160.2, x1: 46, h: 5 } as const;

/** The Showcase: the white block with the bottle, the arched glass hall, M&M'S bowed front, then flat fronts to the south corner. */
export const SHOWCASE: Ring = [
  [16.12, 1228.34], [49.89, 1228.37], [49.88, 1239.77], [49.72, 1389.79], [12.14, 1389.74], [12.24, 1296.9], [13.03, 1296.9], [13.32, 1296.77], [13.65, 1296.47], [13.94, 1296], [14.19, 1295.33], [14.35, 1294.38],
  [14.41, 1293.16], [14.28, 1291.77], [13.94, 1290.35], [13.43, 1288.91], [12.85, 1287.47], [12.25, 1286.02], [11.7, 1284.56], [11.28, 1283.09], [11.04, 1281.61], [11.05, 1280.13], [11.4, 1278.64], [11.4, 1268.09],
  [12.85, 1268.09], [12.85, 1265.75], [16.52, 1256.85], [16.46, 1254.9], [14.8, 1254.22], [13.1, 1253.05], [11.97, 1251.32], [11.6, 1249.3], [12.04, 1247.29], [13.21, 1245.61], [14.93, 1244.49], [16.44, 1244.22],
];
/** The bottle, 100 ft of green glass, stands in the round bay the outline has for it. */
export const BOTTLE = { x: 16.44, z: 1249.35, r: 4.86, h: 30.5 } as const;

/** The flat fronts south of M&M'S: where each begins and ends along the Boulevard, and its roof. */
export const FRONTS = {
  skechers: [1297.2, 1304.2, 21],
  food: [1304.2, 1318.9, 21],
  stage: [1318.9, 1329.7, 21],
  recess: [1329.7, 1334.5, 15.5],
  black: [1334.5, 1342.9, 17.8],
  aerie: [1342.9, 1352.6, 15.6],
  canes: [1352.6, 1361.6, 15.6],
  mobile: [1361.6, 1376, 21],
  lids: [1376, 1389.75, 21],
} as const satisfies Record<string, readonly [z0: number, z1: number, roof: number]>;

/** Everything the block stands on. MGM Road runs through the gap at z 1210 to 1228. */
export const SITE = { x0: 6.5, x1: 103, z0: 1115, z1: 1391 } as const;

/** Building outlines the district draws itself (listed in heroIds.ts). */
export const SHOWCASE_OSM_IDS: readonly string[] = ['way/27897909', 'way/115649937', 'way/115649938'];
