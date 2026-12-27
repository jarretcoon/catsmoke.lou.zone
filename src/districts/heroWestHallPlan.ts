// The Las Vegas Convention Center's West Hall, as plain numbers (no three.js: checks/unit/convention.test.mjs reads it in Node). The outlines are
// OpenStreetMap's; the roof's line is measured off an aerial photograph of September 2025 and the atrium is 150 feet tall, as its builders say. World
// metres, x east, z south.
import { Ribbon } from './ribbonRoof.ts';
import type { Station, V } from './ribbonRoof.ts';

export type P = readonly [number, number];

export const WEST_HALL_ID = 'relation/19515850';
/** The wave over the drive, the ribbon that runs on over Paradise Road, and the two roofs of the Vegas Loop's West Station. */
export const WEST_ROOF_IDS = ['way/948545269', 'way/948545266', 'way/948544685', 'way/948544686'] as const;

export const ORIGIN = { x: 1376, z: -2120 } as const;

/** The mapped outline, from the atrium's glass westward round the building. */
export const OUTLINE: readonly P[] = [[1375.93, -1988.91], [1361.97, -1988.75], [1286.83, -1989.64], [1268.92, -1990.27], [1259.86, -1974.52], [1254.5, -1977.39], [1251.56, -1971.93], [1254.89, -1971.91], [1245.13, -1953.63], [1185.72, -1954], [1197.43, -1975.98], [1192.04, -1979.11], [1204.84, -1992.91], [1200.5, -1995.29], [1213.36, -2009.35], [1209.43, -2011.3], [1222.96, -2024.92], [1217.81, -2027.66], [1229.71, -2042.35], [1231.18, -2042.28], [1232.61, -2041.72], [1294.3, -2158.13], [1297.67, -2165.82], [1299.36, -2172.55], [1299.61, -2180], [1298.64, -2186.96], [1297.19, -2193.46], [1271.35, -2258.83], [1269.17, -2261.12], [1266.76, -2262.31], [1258.07, -2266.41], [1255.17, -2268.2], [1253.24, -2270.49], [1251.55, -2273.73], [1245.55, -2289.68], [1237.9, -2310.02], [1238.75, -2311.23], [1270.02, -2310.8], [1259.63, -2339.48], [1413.35, -2339.04], [1413.34, -2339.27], [1423.5, -2339.17], [1555.92, -1976.62], [1563.77, -1976.5], [1566.07, -1970.57], [1382.09, -1971.6]];

/** The exhibit hall's roof, the terrace over the lobby's two glass floors, the foot of those floors over the walk, and the wing behind them. */
export const HALL_Y = 20;
export const TERRACE_Y = 21;
export const UPPER_Y = 8.4;
export const WING_Y = 15;
/** The atrium's back wall, seen through its glass. */
export const ATRIUM_BACK = -2016;

/** The way over the drive: from the point at the south-west corner, down over the terrace, up over the drive to its crest, down and on to Paradise Road. */
const SOUTH: readonly Station[] = [
  { f: [1186.5, 35, -1951.2], g: [1207, 32, -1973] },
  { f: [1224, 30, -1951], g: [1233, 28.8, -1985] },
  { f: [1262, 25.4, -1950.7], g: [1262, 24.6, -1978] },
  { f: [1285, 37.6, -1947.5], g: [1285, 28, -1989.5] },
  { f: [1310, 45.4, -1944.5], g: [1310, 33.4, -1989.3] },
  { f: [1338, 40.6, -1944.2], g: [1337, 30.6, -1989] },
  { f: [1362, 28, -1946.6], g: [1360, 22.4, -1988.8] },
  { f: [1380, 17.2, -1949.4], g: [1377, 15.6, -1987] },
  { f: [1396, 13.9, -1950.6], g: [1390, 13.2, -1958.5] },
  { f: [1450, 13.1, -1950.6], g: [1450, 12.6, -1957] },
  { f: [1520, 12.4, -1950.6], g: [1520, 11.9, -1957] },
  { f: [1575, 11.2, -1950.6], g: [1575, 10.6, -1957] },
  // under the monorail's beams, whose foot is at 30 ft
  { f: [1617, 7.7, -1951.2], g: [1617, 7.5, -1957] },
  { f: [1640, 7.7, -1951.2], g: [1640, 7.5, -1957] },
];
export const RIBBON = new Ribbon(SOUTH);
/** Where along it the terrace's stretch ends, the wave ends, and the stretch to the road ends. */
export const [WAVE_0, WAVE_1, ROAD_1] = [RIBBON.mark(2), RIBBON.mark(8), RIBBON.length];
/** The lip is tall over the drive and thin where the monorail passes over it. */
export const lipAt = (s: number): number => (s < WAVE_1 ? 2.7 : 2.7 - 1.5 * Math.min(1, (s - WAVE_1) / (RIBBON.mark(12) - WAVE_1)));

/** The west side's edge, from its north end to the same point at the corner. */
const WEST: readonly Station[] = [
  { f: [1234.6, 15.6, -2313.4], g: [1238.6, 15, -2309.8] },
  { f: [1248.6, 13.6, -2276], g: [1251.6, 13.4, -2273.7] },
  { f: [1266.4, 13, -2259.2], g: [1269.2, 12.9, -2261.1] },
  { f: [1293.8, 14.2, -2193.6], g: [1297.2, 13.9, -2193.5] },
  { f: [1296, 14.8, -2179.6], g: [1299.6, 14.4, -2180] },
  { f: [1291.4, 15.4, -2159.8], g: [1294.3, 15, -2158.1] },
  { f: [1261, 17.6, -2102.4], g: [1264, 17, -2100.9] },
  { f: [1230.4, 24, -2041.8], g: [1237, 23, -2038] },
  { f: [1194, 32, -1976.4], g: [1214, 29.6, -1990] },
  { f: [1186.5, 35, -1951.2], g: [1207, 32, -1973] },
];
export const EDGE = new Ribbon(WEST);
export const EDGE_WALL = EDGE.mark(7);

/**
 * The four shells of the west side: the roof folds over the edge and comes down the long face of each step of the wall, leaning in toward its foot over
 * the walk. The outer corner of the step, the far end of its long face, and how high it stands.
 */
export const FINS: readonly { at: P; to: P; top: number }[] = [[11, 12], [13, 14], [15, 16], [17, 18]].map(([a, c], k) => ({ at: OUTLINE[a], to: OUTLINE[c], top: 32.2 - k * 2 }));
/** A place on a shell: `s` metres along its long face, `off` metres out of the mapped wall (less than nothing: in under it). */
export function finPlace(k: number, s: number, off: number): P {
  const { at, to } = FINS[k];
  const l = Math.hypot(to[0] - at[0], to[1] - at[1]);
  const [ux, uz] = [(to[0] - at[0]) / l, (to[1] - at[1]) / l];
  return [at[0] + ux * s + uz * off, at[1] + uz * s - ux * off];
}
export const finLength = (k: number): number => Math.hypot(FINS[k].to[0] - FINS[k].at[0], FINS[k].to[1] - FINS[k].at[1]);
/** How far in under its top a shell's foot stands. */
export const FIN_LEAN = 4.6;
/** The ground floor's glass, set back under the floors: from the drive round the corner and up the west side. */
export const LOW: readonly P[] = [[1259.86, -1974.52], [1249, -1974.6], [1240.5, -1959.8], [1199.5, -1959.8], [1205, -1977], [1238, -2040.8]];

/** The box with the name on it over the atrium's doors, and the one at the north lobby (middle, half its width, how deep). */
export const PORTAL = { x: 1322, z: -1989.2, half: 31, deep: 4.6, y: 5.6 } as const;
export const NORTH_PORTAL = { at: [1283.6, -2227.9] as P, half: 11, deep: 4.5, y: 5 } as const;

/** The doors on the west side by the corner, and the panel with the long name: metres along its wall from the south, its foot and top. */
export const WEST_DOORS = { at: [1201.9, -1967.4] as P, ux: -0.305, uz: 0.952 } as const;
export const NAME_WALL = { from: 9, to: 118, y0: 3, y1: 11.6 } as const;

/** The coffee bar under the glass floors, by the corner of Convention Center Drive: its counter's middle, and half its length. */
export const COFFEE = { x: 1211, z: -1957.4, half: 3.4 } as const;

/** The upper walk's columns along Convention Center Drive, and the two pairs that carry it over Paradise Road (clear of its lanes and walks). */
export const ARCADE_Z = -1957.6;
export const columnsAt = (): P[] => {
  const out: P[] = [];
  for (let x = 1396; x <= 1566; x += 10) out.push([x, ARCADE_Z]);
  for (const x of [1191.5, 1200, 1209, 1218, 1227, 1236, 1243.5]) out.push([x, -1955.4]);
  for (let k = 0; k < FINS.length; k++) for (const s of [1.5, 8, 14.5]) out.push(finPlace(k, s, -FIN_LEAN - 0.9));
  return out;
};

/** The bollards along the drive's far side and along the street, the masts, and the little trees of the street front. */
export const BOLLARD_LINES: readonly (readonly P[])[] = [
  [[1286, -1983.6], [1346, -1983.6]],
  [[1184, -1943.6], [1250, -1943.6]],
  [[1284, -1943.6], [1360, -1943.6]],
  [[1394, -1943.6], [1500, -1943.6]],
];
export const BOLLARD_GAP = 2.2;
export const MASTS: readonly P[] = [[1196, -1947], [1232, -1947], [1292, -1986], [1342, -1986], [1400, -1947.2], [1440, -1947.2], [1480, -1947.2], [1520, -1947.2], [1236, -2060], [1246, -2102], [1268, -2144], [1284, -2184], [1268, -2240], [1240, -2262]];
export const TREES: readonly P[] = [...Array.from({ length: 11 }, (_, i): P => [1390 + i * 16 + 8, -1946.4]), [1190, -1946.6], [1206, -1946.2], [1220, -1946.6], [1241, -1946.2], [1172, -1948], [1166, -1958], [1172, -1970]];
/** Strips of gravel with desert plants, each a middle, half its length and half its width along the axes. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [[1170, -1955, 1.2, 8], [1178, -1948.4, 3, 1.1], [1200, -1947.9, 4.4, 0.9], [1214, -1947.9, 4, 0.9], [1236, -1947.9, 5, 0.9], [1258, -1946.8, 3, 1], [1406, -1946.4, 6, 1], [1422, -1946.4, 5, 1], [1438, -1946.4, 6, 1], [1454, -1946.4, 5, 1], [1470, -1946.4, 6, 1], [1486, -1946.4, 5, 1], [1502, -1946.4, 6, 1], [1534, -1946.4, 6, 1]];
/** The dark posts that say which way. */
export const PYLONS: readonly { at: P; face: number }[] = [{ at: [1180, -1946], face: 0 }, { at: [1378, -1946.6], face: 0 }, { at: [1276, -2206], face: -1.95 }];

/** The pale concrete round it, laid under the roads. */
export const PAVED: readonly P[] = [[1158, -1937.4], [1584, -1937.4], [1584, -1971], [1382, -1971.5], [1376, -1989], [1269, -1990.2], [1264, -1984], [1250, -1984], [1240, -1968], [1208, -1968], [1212, -1980], [1244, -2041], [1300, -2158], [1299.6, -2180], [1297, -2193.6], [1271, -2259], [1252, -2273.7], [1238, -2310], [1238, -2352], [1224, -2352], [1222, -2280], [1238, -2262], [1274, -2236], [1286, -2200], [1285, -2160], [1210, -2010], [1160, -1978]];
export const spot = (x: number, y: number, z: number): V => [x, y, z];

/** The Vegas Loop's West Station in the Diamond Lot: two flat roofs side by side over the cars' lanes, higher than a truck, on posts along the island between them. */
export const LOOP_ROOFS: readonly (readonly P[])[] = [
  [[1118.8, -2042.9], [1122.6, -2050], [1166.3, -2026.9], [1162.5, -2019.8]],
  [[1115, -2035.3], [1118.8, -2042.9], [1148, -2027.4], [1144, -2020]],
];
export const LOOP_UNDER = 5.6;
export const LOOP_Y = 6.1;
export const LOOP_POSTS: readonly P[] = [2, 11.5, 21, 30.5, 40].map((s) => [1121.5 + 0.884 * s, -2041.3 + 0.467 * s]);
