// Where everything stands in The Park, between New York-New York and Park MGM, in world metres (FRAMES.md: x east, z south). The lawn's outline and the
// long roof over the restaurants are OpenStreetMap's (© OpenStreetMap contributors, ODbL: ways 573661644 and 567194734); the rest is placed after
// photographs: the red steel shade trees in groups of two and three, the walls of water by the Boulevard, the dancer near the arena end. Pure numbers.
import type { MetaWalkwayInput } from '../streaming/paths.ts';

type P = readonly [number, number];

export const ORIGIN = { x: -190, z: 1280 } as const;
export const SITE = { x0: -328, x1: -51, z0: 1234, z1: 1322 } as const;

/** The edge along Park Avenue, west to east: the paving stops here. */
export const NORTH: readonly P[] = [[-326.9, 1263.5], [-324.8, 1251.1], [-320.3, 1240.5], [-316.6, 1234.8], [-311.6, 1235.4], [-305.9, 1238.2], [-286.4, 1249.5], [-260.8, 1261.6], [-233.8, 1270.3], [-209.3, 1272.2], [-182.9, 1266.4], [-157.6, 1256.7], [-138.1, 1247.1], [-127.3, 1242.7], [-116.4, 1239.7], [-103.6, 1237.8], [-60.8, 1237.4], [-55.7, 1239.4], [-53, 1242.9], [-51.9, 1251], [-51.2, 1262]];
/** The edge along the restaurants and the casino, west to east. */
export const SOUTH: readonly P[] = [[-326.9, 1263.6], [-325.4, 1271.9], [-320.8, 1281.2], [-307.4, 1293.5], [-294.3, 1306.6], [-291.2, 1306.6], [-286.9, 1321], [-218, 1321], [-200.1, 1318.3], [-200, 1288.3], [-168, 1288.3], [-167.9, 1304.3], [-101, 1304.4], [-79.4, 1304.5], [-73, 1304.5], [-72.7, 1316.5], [-51.4, 1316.2], [-51.2, 1300]];

/** The z of an edge at `x`. */
export function edge(line: readonly P[], x: number): number {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    if (x <= bx) return az + ((bz - az) * (x - ax)) / Math.max(1e-6, bx - ax);
  }
  return line[line.length - 1][1];
}

/** The steel shade trees: x, z, how tall (55 to 75 feet), how far they lean, and which way. */
export const SHADES: readonly (readonly [x: number, z: number, h: number, lean: number, to: number])[] = [
  [-80, 1250, 17.4, 0.07, 0.4], [-87.5, 1254.5, 21.8, 0.05, 2.2], [-94.5, 1249.5, 19, 0.08, 3.6],
  [-126, 1253, 19.6, 0.06, 0.6], [-133.5, 1257.5, 22.8, 0.04, 2], [-140.5, 1256, 17.8, 0.08, 3.4],
  [-117.5, 1278.6, 17, 0.07, 5.6], [-125, 1279.6, 20.4, 0.05, 3.9],
  [-249.5, 1271, 19.8, 0.06, 0.3], [-257.5, 1269.4, 22.6, 0.05, 2.6], [-258, 1287.6, 17.4, 0.05, 5],
  [-277.5, 1258.6, 20.6, 0.05, 1.2], [-285, 1260, 17.2, 0.08, 3.1], [-281, 1263, 22.2, 0.03, 4.6],
  [-306, 1284.4, 18.6, 0.06, 4], [-299, 1288, 21.4, 0.05, 5.4],
];

/** The raised beds: middle, half sizes, heading. Their rims are seats. */
export const BEDS: readonly { readonly x: number; readonly z: number; readonly rx: number; readonly rz: number; readonly yaw: number }[] = [
  { x: -87.5, z: 1252, rx: 12.5, rz: 5.6, yaw: 0 },
  { x: -133, z: 1256.4, rx: 12.5, rz: 4.9, yaw: 0.16 },
  { x: -121, z: 1279, rx: 8, rz: 3.2, yaw: 0 },
  { x: -168.5, z: 1266.6, rx: 6, rz: 2.1, yaw: 0.36 },
  { x: -226, z: 1276.6, rx: 7, rz: 2.1, yaw: 0 },
  { x: -254, z: 1270.4, rx: 9, rz: 3.2, yaw: 0.12 },
  { x: -281, z: 1260, rx: 9.5, rz: 4.4, yaw: -0.2 },
  { x: -302, z: 1286, rx: 7.2, rz: 4.2, yaw: 0.3 },
];

/** The walls of water at the Boulevard: from, to (more than a hundred feet each), and the side of the walk. */
export const WATER = [{ x0: -62, x1: -97, z: 1242.6 }, { x0: -62, x1: -93, z: 1279.6 }] as const;
export const WATER_H = 3.4;
/** The four letters on the Boulevard, in their pool. */
export const LETTERS = { x: -58.4, z: 1254, w: 8.6, h: 2.3 } as const;
export const DANCER = { x: -304, z: 1257 } as const;

/** The pink stand: the hatch looks north, over the walk. */
export const KITTY = { x0: -152, x1: -142.6, z0: 1277.4, z1: 1280.2 } as const;
/** The brick hall: its open front on the walk, its back against the casino. */
export const HALL = { x0: -200, x1: -168, z0: 1288, z1: 1303.4, h: 7 } as const;
/** How high the roofs along the plaza are at a spot: the coaster's legs stand on them, not in the bar. 0 where the ground is open. */
export function roofAt(x: number, z: number): number {
  if (x > HALL.x0 - 1 && x < HALL.x1 + 1 && z > HALL.z0 - 1 && z < 1304.4) return HALL.h + 0.35;
  if (x >= HALL.x1 + 1 && x < -117 && z > 1287.8 && z < 1304.4) return z < 1300 ? 6.2 : 5.6;
  if (x > -231 && x < -201 && z > 1300 && z < 1318) return z < 1303 ? 6.2 : 5.7;
  return 0;
}
/** The shops along the roof's east half, and the steak house at its west end. */
export const FRONTS = {
  lukes: { x0: -131, x1: -118, z: 1291.5 },
  round: { x0: -150, x1: -131.6, z: 1291.5 },
  wing: { x0: -168, x1: -150.6, z: 1291.5 },
  nusret: { x0: -286, x1: -232, z: 1309 },
} as const;

/** Tables with umbrellas out on the paving, and the long wooden ones of the beer garden (along the walk). */
export const CAFE: readonly P[] = [[-104.5, 1253], [-110.5, 1248], [-112, 1256.5], [-104.5, 1246], [-117, 1247], [-151.5, 1262], [-272.5, 1283], [-279.5, 1281.5], [-286.5, 1281], [-279, 1289], [-287, 1289.5], [-134, 1273.4 + 4], [-137.5, 1281]];
export const GARDEN: readonly P[] = [[-206, 1291], [-212, 1290.5], [-218, 1291], [-224, 1290.5], [-230, 1291], [-236, 1290.5], [-215, 1296.5], [-223, 1296.5]];
export const PATIO: readonly P[] = [[-81.5, 1300.2], [-85.8, 1299.4], [-94.6, 1299.4], [-98.8, 1300.2], [-83, 1295.6], [-97, 1295.6]];
export const LAMPS: readonly P[] = [[-70, 1267.6], [-100, 1269.4], [-117, 1262], [-147.5, 1267.4], [-172, 1268.6], [-196, 1274.2], [-214, 1277.4], [-240, 1278.4], [-268, 1267], [-291, 1277], [-314, 1264], [-314, 1279]];

/** The walk through the middle, from the Boulevard to the arena, and the one along the restaurants. */
export const WALKS: readonly MetaWalkwayInput[] = [
  { id: 'park-middle', kind: 'plaza', points: [-54, 1262, -100, 1263.4, -128, 1267.4, -150, 1271.4, -170, 1274.4, -190, 1277.4, -214, 1282.6, -242, 1282.4, -262, 1276.6, -290, 1271, -322, 1271], width: 4.2, density: 13 },
  { id: 'park-shops', kind: 'plaza', points: [-54, 1289, -72, 1287, -104, 1286.2, -140, 1285.4, -164, 1282.8, -192, 1283.2, -204, 1286], width: 2.2, density: 9 },
  { id: 'park-water', kind: 'plaza', points: [-56, 1246.4, -72, 1245, -98, 1245.2, -108, 1259, -124, 1264.6], width: 1.4, density: 6 },
];
