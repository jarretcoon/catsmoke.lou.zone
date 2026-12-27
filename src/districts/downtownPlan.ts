// Downtown Las Vegas on the true-size map: what is built where, and the towers' true heights and colours. Plain data (checks/unit/downtown.test.mjs).
// World frame: x = -8 + E mi, z = 3,644 - N mi (src/world/realScale.ts); north is -z. The data is data/osm/areas|chunks/downtown (OpenStreetMap, ODbL).
import type { Area } from '../world/buildingGen.ts';
import type { Resort } from '../world/realBuildings.ts';
import { ROOF_DECKS } from './roofPoolsPlan.ts';
import type { StripTile } from './stripTiles.ts';

/** West of I-15's east side to past Eastern of the Arts District; north to past US 95 and the Neon Museum. */
export const DOWNTOWN_BOX = { x0: 1000, x1: 3840, z0: -7000, z1: -3700 } as const;
/** The strip districts build west of this and south of STRIP_EDGE_Z (strip.district.ts: X1_NORTH, Z_NORTH): what they hold there is theirs. */
export const STRIP_EDGE_X = 1950;
export const STRIP_EDGE_Z = -4500;
/** Where the Strip's road tiles end (stripTiles.ts): downtown's begin there. */
export const ROADS_Z = -4200;

const COLUMNS = [DOWNTOWN_BOX.x0, STRIP_EDGE_X, 2600, 3200, DOWNTOWN_BOX.x1] as const;
const ROWS = [STRIP_EDGE_Z, -5150, -5800, -6400, DOWNTOWN_BOX.z0] as const;
const COLUMN = ['west', 'middle', 'fremont', 'east'] as const;

/** The corner south of the edge and west of it: the strip's paving lies there already, but what only downtown's data holds is downtown's to build. */
export const STRIP_PAVED = 'downtown-0-west';

/** Buildings and ground, half-mile tiles; three more south of the strip's edge. */
export const BUILDING_TILES: readonly StripTile[] = [
  { id: STRIP_PAVED, x0: DOWNTOWN_BOX.x0, x1: STRIP_EDGE_X, z0: STRIP_EDGE_Z, z1: DOWNTOWN_BOX.z1 },
  { id: 'downtown-0-middle', x0: STRIP_EDGE_X, x1: 2900, z0: STRIP_EDGE_Z, z1: DOWNTOWN_BOX.z1 },
  { id: 'downtown-0-east', x0: 2900, x1: DOWNTOWN_BOX.x1, z0: STRIP_EDGE_Z, z1: DOWNTOWN_BOX.z1 },
  ...ROWS.slice(1).flatMap((z0, row) => COLUMN.map((name, i) => ({ id: `downtown-${row + 1}-${name}`, x0: COLUMNS[i], x1: COLUMNS[i + 1], z0, z1: ROWS[row] }))),
];

/** The roads, from where the Strip's road tiles end. The first one fills the corner east of the Strip's last row. */
export const ROAD_TILES: readonly StripTile[] = [
  { id: 'downtown-roads-southeast', x0: 2200, x1: 3200, z0: ROADS_Z, z1: DOWNTOWN_BOX.z1 },
  { id: 'downtown-roads-southeast-2', x0: 3200, x1: DOWNTOWN_BOX.x1, z0: ROADS_Z, z1: DOWNTOWN_BOX.z1 }, // (its houses stood without their streets)
  ...[ROADS_Z, -4900, -5600, -6300].flatMap((z1, row) => COLUMN.map((name, i) => ({ id: `downtown-roads-${name}-${row + 1}`, x0: COLUMNS[i], x1: COLUMNS[i + 1], z0: z1 - 700, z1 }))),
];

/** Whether downtown builds what stands at (x, z). `strip`: the strip's own data has it too. */
export function downtownOwns(x: number, z: number, strip: boolean): boolean {
  if (x < DOWNTOWN_BOX.x0 || x >= DOWNTOWN_BOX.x1 || z < DOWNTOWN_BOX.z0 || z >= DOWNTOWN_BOX.z1) return false;
  if (x < STRIP_EDGE_X && z >= STRIP_EDGE_Z) return !strip;
  return true;
}

/**
 * Heights in metres for outlines and parts the map gives none (published floor counts, to about a floor; the Golden Nugget's Rush Tower is 270 ft).
 * Everything else takes the map's own `height` or `building:levels`.
 */
export const HEIGHTS: Record<string, number> = {
  'way/206291998': 80, // Plaza, south tower
  'way/34000107': 80, // Plaza, north tower
  'way/206151448': 82.3, // Golden Nugget, Rush Tower
  'way/206291999': 60, // Four Queens, the older tower
  'way/206147655': 46, // El Cortez, tower
  'relation/19558920': 42, // the old City Hall (Zappos), 11 floors
  'way/616651647': 33, // City Hall, 7 floors
  'way/257865725': 18, // Golden Gate, 1906 and its floors on top
  'way/316174410': 22, // Circa's block: the casino and Stadium Swim. The map gives the whole block the tower's height (HAND_PARTS)
};

/** Towers the map does not draw apart from their block. Circa's: a slab along the Ogden Avenue side, about 80 yd by 30. */
export const HAND_PARTS: readonly Area[] = [
  { id: 'hand/circa-tower', k: 'part', cls: 'yes', tags: { height: '152.4' }, polys: [{ o: [[2447.8, -6404.5], [2511.6, -6371.3], [2498.6, -6346.5], [2434.8, -6379.7]], h: [] }] },
];

const NAME = { serif: true, day: '#3a2410', night: '#ffd36a' } as const;
const PLAIN = { serif: false, day: '#f4efe4', night: '#ffffff' } as const;
/**
 * Drawn by hand, so not from the outline: the Fremont Street Experience's canopy, which the map has as one long roof; and the gardens west of the Government
 * Center, which are red gravel and not lawns (heroCounty.district.ts).
 */
export const BY_HAND_LATER: ReadonlySet<string> = new Set(['way/1428180251', 'way/1093169256', 'relation/19313650', 'way/1410040042', 'way/1411450604', 'way/1411450603', 'way/1410032916']);

/** Which way a name faces, [x, z]: east down the way Fremont Street runs from Main Street, and south, toward the Strip. */
const EAST: [number, number] = [0.89, 0.45];
const SOUTH: [number, number] = [-0.45, 0.89];

/** Looks of the hotels, by their outline's map id. Each tower's name is on a band (`crown`) at its top: without one it would stand above the roof. */
export const LOOKS: Record<string, Resort> = {
  // pale concrete piers with the windows deep between them, on a windowless podium of brown brick; the pool and the courts are on its roof
  'way/33967431': { name: 'Plaza', style: 'piers', wall: 0xe6dece, base: { style: 'panel', wall: 0xb08a66 }, clear: ROOF_DECKS.find((d) => d.on === 'way/33967431')!.outline as [number, number][], height: 14, crown: { h: 7, color: 0xd8cdb8 }, sign: { text: 'PLAZA', h: 5, face: EAST, count: 2, ...NAME } },
  'way/206151446': { name: 'Golden Nugget', style: 'ribbon', wall: 0xe4d6b6, height: 14, crown: { h: 6, color: 0xc9ad7a }, sign: { text: 'GOLDEN NUGGET', h: 4, face: SOUTH, count: 2, ...NAME } },
  'way/206291994': { name: 'Four Queens', style: 'pairs', wall: 0xded0bd, height: 14, crown: { h: 5.5, color: 0xbfae97 }, sign: { text: 'FOUR QUEENS', h: 3.5, face: SOUTH, count: 2, ...NAME } },
  'way/544016673': { name: "Binion's", style: 'tint', wall: 0x6a625a, height: 12, crown: { h: 6, color: 0x2e2a27 }, sign: { text: "BINION'S", h: 4, face: SOUTH, count: 2, ...PLAIN } },
  'way/699874292': { name: 'Fremont', style: 'piers', wall: 0xd8cbb0, crown: { h: 7, color: 0xbcae92 }, sign: { text: 'FREMONT', h: 5, face: SOUTH, count: 2, serif: true, day: '#7a1f1f', night: '#ff6a5a' } },
  'way/132157010': { name: 'The D', style: 'tint', wall: 0x4a3638, height: 14, crown: { h: 9, color: 0x1c1618 }, sign: { text: 'THE D', h: 7, face: SOUTH, count: 2, serif: false, day: '#d8262c', night: '#ff4046' } },
  'way/316174410': { name: 'Circa', style: 'tint', wall: 0x6b5a48, crown: { h: 9, color: 0x8e2a22 }, litCrown: true, sign: { text: 'CIRCA', h: 6, face: SOUTH, count: 2, ...PLAIN } },
  'way/544016661': { name: 'California', style: 'hotel', wall: 0xd7b49c, height: 6, crown: { h: 5, color: 0xb9947c }, sign: { text: 'CALIFORNIA', h: 3, face: SOUTH, count: 1, ...PLAIN } },
  'way/106228873': { name: 'Main Street Station', style: 'hotel', wall: 0xc7ab86, height: 7, crown: { h: 4.5, color: 0x6e2c24 }, sign: { text: 'MAIN STREET STATION', h: 2.6, face: EAST, count: 1, ...NAME, night: '#ff5a4a' } },
  'way/206128520': { name: 'Downtown Grand', style: 'piers', wall: 0xb9ac98, height: 10, crown: { h: 5, color: 0x6f665a }, sign: { text: 'DOWNTOWN GRAND', h: 3, face: SOUTH, count: 2, ...PLAIN } },
  'way/204346639': { name: 'El Cortez', style: 'hotel', wall: 0xcdbd9d, height: 8, crown: { h: 5.5, color: 0x5e6b52 }, sign: { text: 'EL CORTEZ', h: 3.5, face: SOUTH, count: 1, ...NAME } },
};
