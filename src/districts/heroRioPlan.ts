// The Rio, 3700 West Flamingo Road: the map's outlines (OpenStreetMap, metres east and south of the world's middle) and the numbers read off photographs of
// 2024 and 2025. Two towers of red and blue glass stand on the low casino: the Masquerade Tower, a long bean of 41 floors whose middle rises in three steps, and
// the Ipanema Tower, three wings of 20 floors round a white shaft. The front looks south, on Hotel Rio Drive; the I-15 runs along the east side.
import type { P2 } from './heroFaces.ts';

export const RIO = {
  id: 'hero-rio',
  zone: 'The Rio',
  ways: ['way/116876230', 'way/27998223', 'way/134938481', 'way/134938477', 'way/134938479', 'way/27998220', 'way/133755305'],
  origin: { x: -1300, z: -230 },
  site: { x0: -1500, x1: -1126, z0: -454, z1: -58 },
} as const;

/** The casino's walls, small corners left out; along the Masquerade Tower they run inside it. */
export const CASINO: readonly P2[] = [
  [-1189.8, -240.6], [-1140, -241.1], [-1140.1, -228.4], [-1145.9, -221.6], [-1146.1, -209.7], [-1163.7, -191.5], [-1163.7, -179.6], [-1176.4, -166.8], [-1192, -161.5],
  [-1218, -150], [-1248.9, -145], [-1280, -150], [-1303, -160], [-1313.5, -167.8], [-1328, -182.8], [-1399.1, -184.4], [-1411.6, -182.2], [-1416.1, -177.9],
  [-1450.3, -177.3], [-1477.8, -205], [-1463, -219.9], [-1480.4, -237], [-1491.4, -235.9], [-1498.7, -243], [-1498.8, -293.2], [-1481, -311.4], [-1481.3, -360],
  [-1474.8, -360.2], [-1474.5, -370.7], [-1460.8, -370.9], [-1452.8, -373.7], [-1446.8, -367.9], [-1444.3, -371.9], [-1431, -372], [-1424.9, -365.9],
  [-1400.8, -365.9], [-1395.5, -360.6], [-1389.3, -366.7], [-1366.5, -344.2], [-1360.1, -350.8], [-1349.4, -339.5], [-1330.2, -358.9], [-1338.6, -367.2],
  [-1335.1, -370.4], [-1335, -379.7], [-1329, -379.8], [-1328.7, -396.3], [-1333.3, -396.3], [-1333.3, -418.9], [-1339.7, -418.8], [-1339.4, -442.4],
  [-1328.1, -442.6], [-1327.9, -451.7], [-1280.5, -451.7], [-1280.6, -425.5], [-1251.9, -425.5], [-1252, -416.6], [-1248.2, -416.6], [-1248.5, -397.2],
  [-1252.1, -397.2], [-1252.1, -346.8], [-1233.5, -346.7], [-1233.6, -327.7], [-1248.6, -327.7], [-1248.7, -319.5], [-1257.9, -318.4], [-1253.4, -313.8],
  [-1257.7, -309.4], [-1262.5, -299.2], [-1269.4, -297.8], [-1277, -305.4], [-1280.2, -301.9], [-1294.5, -298.3], [-1302.1, -291], [-1306.7, -295.3],
  [-1311.8, -290.1], [-1307.5, -285.7], [-1333.3, -259.1], [-1320.9, -247.3], [-1314.7, -247.4], [-1309.3, -242.3], [-1306.8, -244.8], [-1299.8, -238],
  [-1285.5, -254.1], [-1273.8, -253.9], [-1249.3, -232.5], [-1243.3, -222.7], [-1237.3, -222.7], [-1231.5, -228.1], [-1225.4, -230.1], [-1190, -228.9],
];
/** The casino's roof and the red band round it. */
export const LOW = { roof: 11.2, band: 9.5, top: 11.9 } as const;

// ---- the Masquerade Tower
const M_SOUTH: readonly P2[] = [
  [-1187.42, -161.77], [-1187.74, -158.16], [-1188.83, -155.37], [-1191.22, -152.89], [-1197.71, -148.23], [-1205.61, -144.23], [-1214.61, -140.54], [-1228.16, -136.78],
  [-1237.77, -135.28], [-1245.64, -132.92], [-1251.45, -132.71], [-1258.97, -134.84], [-1270.88, -136.89], [-1280.47, -139.39], [-1288.93, -142.63], [-1298.44, -147.58],
  [-1307.16, -152.79], [-1309.12, -154.89], [-1310.13, -157.05], [-1310.49, -159.52], [-1310.19, -161.98], [-1309.58, -164.43], [-1308.15, -166.41],
];
const M_NORTH: readonly P2[] = [
  [-1306.42, -168.03], [-1304.34, -169.02], [-1301.44, -169.68], [-1299.34, -169.55], [-1297.32, -169.02], [-1289.22, -164.26], [-1280.11, -160.26], [-1273.52, -158.03],
  [-1266.32, -156.51], [-1256.87, -155.08], [-1248.56, -154.71], [-1240.26, -154.81], [-1231.55, -156.48], [-1218.23, -160.64], [-1209.11, -164.71], [-1199.6, -169.99],
  [-1195.19, -170.26], [-1192.18, -168.72], [-1190.15, -166.92], [-1188.54, -164.77],
];
/** Each step's outline and its top. The first is the whole tower. */
export const MASQUERADE = {
  /** The middle of it, and from there to either end: the glass changes colour along this. */
  mid: -1248.9,
  half: 61.6,
  from: 8.6,
  floor: 3,
  steps: [
    { top: 122, ring: [...M_SOUTH, ...M_NORTH] },
    {
      top: 126.5,
      ring: [
        [-1207.43, -158.13], [-1205.82, -155.99], [-1204.7, -153], [-1205.02, -149.4], [-1206.11, -146.6], [-1210.77, -142.11], [-1214.61, -140.54], [-1228.16, -136.78],
        [-1237.77, -135.28], [-1245.64, -132.92], [-1251.45, -132.71], [-1258.97, -134.84], [-1270.88, -136.89], [-1280.47, -139.39], [-1286.36, -141.6], [-1290.15, -144],
        [-1292.12, -146.09], [-1293.49, -150.74], [-1293.19, -153.21], [-1291.14, -157.66], [-1287.32, -160.26], [-1282.31, -160.8], [-1273.52, -158.03], [-1266.32, -156.51],
        [-1256.87, -155.08], [-1248.56, -154.71], [-1240.26, -154.81], [-1231.55, -156.48], [-1216.8, -161.29], [-1212.46, -161.47], [-1209.46, -159.93],
      ],
    },
    {
      top: 131,
      ring: [
        [-1270.88, -136.89], [-1275.75, -141.01], [-1277.13, -145.69], [-1276.22, -150.64], [-1273.03, -154.28], [-1268, -155.93], [-1263.68, -156.07], [-1256.87, -155.08],
        [-1248.56, -154.71], [-1240.26, -154.81], [-1231.55, -156.48], [-1228.75, -156.63], [-1225.71, -155.07], [-1222.04, -151.1], [-1220.93, -148.08], [-1222.34, -141.64],
        [-1228.16, -136.78], [-1237.77, -135.28], [-1245.64, -132.92], [-1251.45, -132.71], [-1258.97, -134.84],
      ],
    },
    {
      top: 140,
      ring: [
        [-1258.01, -154.2], [-1256.87, -155.08], [-1248.56, -154.71], [-1240.26, -154.81], [-1239.06, -154.01], [-1236.7, -137.66], [-1237.77, -135.28], [-1245.64, -132.92],
        [-1251.45, -132.71], [-1258.97, -134.84], [-1260.61, -137.25],
      ],
    },
  ] as readonly { readonly top: number; readonly ring: readonly P2[] }[],
} as const;
/** The three colours of its glass, by `s` (0 in the middle, 1 at an end) and `h` (0 at the foot, 1 at 122 m): below 0 the sky blue of the ends; the second,
 *  above 0, the deep blue of the middle; between them the red that swings from the foot up and out round the top of both ends. */
export const endEdge = (s: number, h: number): number => Math.hypot((1 - s) / 0.66, Math.max(0, h - 0.58) / 0.32) - 1;
export const midEdge = (s: number, h: number): number => Math.hypot((1 - s) / 0.85, Math.max(0, h - 0.55) / 0.5) - 1;

// ---- the Ipanema Tower
export const IPANEMA = {
  ring: [
    [-1461.19, -373.59], [-1388.48, -302.33], [-1317.73, -373.89], [-1301.91, -358.39], [-1377.76, -281.66], [-1377.8, -200.7], [-1398.03, -200.71], [-1397.99, -279.53], [-1477.32, -357.28],
  ] as readonly P2[],
  mid: [-1388, -289] as P2,
  /** From there to a wing's end: the south one, and the two others. */
  south: 88,
  others: 111,
  from: 11,
  floor: 3.15,
  top: 74,
  /** The white shaft's three faces: the way each looks (radians, 0 south), how far out it stands and how wide it is. */
  shaft: { top: 87, faces: [{ yaw: -1.17, out: 16.6, w: 14 }, { yaw: 1.17, out: 15.8, w: 14 }, { yaw: Math.PI, out: 21.4, w: 16 }] },
} as const;
/** How far along its wing a place is, 0 at the shaft and 1 at the end. */
export const alongWing = (x: number, z: number): number => {
  const [mx, mz] = IPANEMA.mid;
  return Math.max(0, Math.hypot(x - mx, z - mz) - 12) / ((z > -283 ? IPANEMA.south : IPANEMA.others) - 12);
};
/** Its red ends and blue middle: below 0 it is red. */
export const wingEdge = (s: number, h: number): number => Math.hypot((1 - s) / 0.78, (1 - h) / 1.15) - 1;

// ---- the front
/** The roof over the drive: three lanes in, three out, under one span. The post with the fan stands in the middle of its south side. */
export const PORTE = { x0: -1404, x1: -1371.2, z0: -184, z1: -135.4, under: 7, top: 10.2 } as const;
export const COLUMNS: readonly P2[] = [[-1397.6, -139], [-1377.6, -139], [-1397.6, -180.8], [-1377.6, -180.8]];
export const VALET: P2 = [-1385.5, -181];
export const STAND: P2 = [-1390.4, -181.2];
/** The carnival at the way in from Flamingo Road, and its little sister beside the I-15. `yaw`: the way one of its two faces looks. */
export const SIGNS = {
  road: { x: -1327, z: -79, yaw: 1.31, legs: 6.2, screen: [16, 8.6], fan: 1, leg: 5.2 },
  freeway: { x: -1140.5, z: -68, yaw: 1.42, legs: 13, screen: [13, 7.4], fan: 0.62, leg: 4.6 },
} as const;

/** Gravel gardens. */
export const BEDS: readonly (readonly P2[])[] = [
  [[-1406, -141.2], [-1370, -141.2], [-1370, -146.6], [-1345, -146.6], [-1334, -137], [-1319, -128.4], [-1345, -127], [-1367, -129.2], [-1380, -131.6], [-1396, -136.4]],
  [[-1376, -115], [-1350, -113.5], [-1318, -110], [-1305, -103], [-1302, -92], [-1304, -80], [-1310, -66], [-1318, -61.4], [-1346, -68], [-1376, -76]],
  [[-1154, -98], [-1138, -98], [-1132, -88], [-1132, -59], [-1153, -59]],
  [[-1290, -141], [-1262, -134], [-1262, -131.6], [-1230, -131.6], [-1230, -134.4], [-1207, -141.5], [-1206, -139.4], [-1222, -132.6], [-1250, -128.8], [-1272, -132], [-1290, -138.6]],
];
/** Fan palms, then date palms, then the cycads and shrubs between them. */
export const FANS: readonly P2[] = [
  [-1366, -139], [-1360, -143.5], [-1354, -137], [-1348, -142.5], [-1341, -137.5], [-1333, -132.6], [-1374, -134.6],
  [-1372, -112], [-1356, -110], [-1340, -108.4], [-1322, -106], [-1307, -96], [-1320, -65], [-1334, -65.6], [-1352, -73.5], [-1371, -79],
  [-1283, -137.4], [-1273, -134.6], [-1225, -134.2], [-1214, -137.4], [-1133.6, -84], [-1138.4, -93.6], [-1146.4, -80], [-1135.5, -62],
];
export const DATES: readonly P2[] = [[-1353, -130], [-1363, -132.6], [-1340, -130], [-1341, -100], [-1354, -99], [-1352, -90]];
/** Everything that stands on the ground by itself, with half its width: none of it on the road or a walk (checks/unit/westtowers.test.mjs). */
export const legsOf = (s: { readonly x: number; readonly z: number; readonly yaw: number; readonly leg: number }): readonly P2[] =>
  [-1, 1].map((k): P2 => [s.x + k * s.leg * Math.cos(s.yaw), s.z - k * s.leg * Math.sin(s.yaw)]);
export const THINGS: readonly (readonly [string, P2, number])[] = [
  ...COLUMNS.map((p) => ['a column of the porte-cochere', p, 1.1] as const), ...Object.values(SIGNS).flatMap((s) => legsOf(s).map((p) => ['a leg of a sign', p, 1.6] as const)),
  ...FANS.map((p) => ['a fan palm', p, 0.5] as const), ...DATES.map((p) => ['a date palm', p, 0.5] as const), ['the stand by the doors', STAND, 0.6],
];
