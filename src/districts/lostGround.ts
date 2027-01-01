// What the hand-built side of the map lacked. Real buildings that fell between its own downloads and the valley's (scripts/lost-buildings.mjs; data (c) OpenStreetMap contributors, ODbL).
// What nobody has drawn yet and the US Geological Survey's public aerial photographs show: two neighbourhoods with their streets and no houses, a block of workshops by the freeway. And what lies on the ground nobody has mapped, read off the same photographs: car parks here, open desert
// in scripts/freeway-land.mjs. They join the map's own areas, so whichever district has the ground builds them. World metres.
import { centroid } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';
import { downtownOwns } from './downtownPlan.ts';
import FOUND from '../../data/street/lost-buildings.json' with { type: 'json' };
import HOMES from '../../data/street/lost-homes.json' with { type: 'json' };
import BACK from '../../data/street/back-lots.json' with { type: 'json' };
import OPEN from '../../data/street/open-ground.json' with { type: 'json' };

type Ring = [number, number][];
const box = (x0: number, z0: number, x1: number, z1: number): Ring => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Where the streets are lined with houses, [x0, z0, x1, z1]: Meade Avenue's neighbourhood by the freeway, and the two off Placid Street and Gilespie Street. */
export const HOME_BOXES: readonly (readonly [number, number, number, number])[] = [[-836, -2768, -526, -2488], [893, 6522, 1182, 6824], [1246, 6588, 1612, 6824]];

const work = (name: string, cls: string, o: Ring, tags: Record<string, string> = {}): Area => ({ id: `lost/${name}`, k: 'building', cls, tags, polys: [{ o, h: [] }] });
export const LOST_WORKS: readonly Area[] = [
  // Rigel Avenue's workshops
  work('rigel-1', 'warehouse', box(-767, -2474, -699, -2449)),
  work('rigel-2', 'industrial', box(-777, -2434, -756, -2388)),
  work('rigel-3', 'industrial', box(-705, -2432, -687, -2389)),
  work('rigel-4', 'industrial', box(-683, -2424, -661, -2403)),
  work('rigel-5', 'warehouse', box(-653, -2432, -619, -2403)),
  work('rigel-6', 'industrial', box(-655, -2472, -629, -2449)),
  work('rigel-7', 'warehouse', [[-616, -2458], [-585, -2458], [-598, -2407], [-616, -2407]]),
  // the big warehouse on Valley View Boulevard behind the Rio, and two on the street north of it
  work('valley-view', 'warehouse', box(-1434, -636.5, -1363, -509)),
  work('sirius-front', 'retail', box(-1404, -1788, -1386, -1706)),
  work('sirius-back', 'warehouse', box(-1428, -1764, -1405, -1720)),
  // the grade school off Eastern Avenue
  work('school-1', 'school', [[3710, 2412], [3748, 2412], [3748, 2434], [3736, 2434], [3736, 2472], [3699, 2472], [3699, 2484], [3656, 2484], [3656, 2446], [3699, 2446], [3699, 2434], [3710, 2434]]),
  work('school-2', 'school', box(3656, 2499, 3708, 2515)),
  // behind the LINQ, at the foot of the High Roller's street
  work('koval-1', 'commercial', box(453.5, -334.5, 477, -299.5)),
  work('koval-2', 'commercial', box(479, -334.5, 492, -315.5)),
  work('koval-3', 'commercial', box(503, -334.5, 525.5, -299)),
  work('university-1', 'warehouse', box(2560, 1666.5, 2610, 1689)),
  work('university-2', 'industrial', box(2562.5, 1698, 2580.5, 1717.5)),
  work('warm-springs-1', 'industrial', box(1435, 6263.5, 1471, 6283)),
  work('warm-springs-2', 'industrial', box(1443.5, 6285.5, 1469, 6294)),
  // rows of storage units
  ...[[1533, 1541.5], [1547.5, 1556.5], [1563, 1572], [1578, 1587]].map(([x0, x1], i) => work(`storage-a${i}`, 'garages', box(x0, 5376, x1, 5434))),
  ...[857, 876, 896].flatMap((x, i) => [[5163, 5197], [5199, 5230.5]].map(([z0, z1], j) => work(`storage-b${i}${j}`, 'garages', box(i ? x : 861.5, z0, i ? x + 12 : 871, z1)))),
  ...[[1182, 1278, 4912.5, 4924], [1179, 1278, 4930.5, 4942], [1179, 1273, 4949.5, 4960], [1182, 1254.5, 4967.5, 4979.5]].map(([x0, x1, z0, z1], i) => work(`storage-c${i}`, 'garages', box(x0, z0, x1, z1))),
  work('storage-c4', 'garages', [[1310, 4912], [1390.5, 4932.5], [1388, 4944], [1309, 4922.5]]),
  work('storage-c5', 'garages', [[1305.5, 4929.5], [1390.5, 4953], [1388, 4964.5], [1304.5, 4941]]),
  ...[[-1110.5, -1103.5], [-1095, -1085], [-1080, -1073], [-1067, -1060.5], [-1052.5, -1046]].map(([z0, z1], i) => work(`storage-d${i}`, 'garages', box(-1010, z0, -923, z1))),
];
/** The two fuel depots, by the airport and on the railway behind it: [middle x, z, radius, height] of each white tank (fuelDepots.district.ts). */
export const TANKS: readonly (readonly [number, number, number, number])[] = [
  [1932, 2561, 17.5, 12.2], [1978.5, 2568.5, 17.7, 12.2], [1978.5, 2615.5, 17.7, 12.2], [1946, 2657.5, 14, 12.2], [1970.5, 2678, 10.3, 9.8], [1984.5, 2701.5, 10.6, 9.8], [1940.5, 2718, 14.4, 12.2], [1973.5, 2727.5, 10.8, 9.8],
  [-1626, 3821, 20.7, 12.2], [-1606.7, 3862, 18.4, 12.2], [-1638.8, 3868.4, 6.5, 7.6],
];
/** Their ground, and the pump house. */
export const DEPOTS = [{ id: 'fuel-depot-airport', x0: 1908, x1: 2003, z0: 2532, z1: 2748, hut: [1929, 2625.5, 1943, 2639] }, { id: 'fuel-depot-rail', x0: -1650, x1: -1584, z0: 3797, z1: 3884, hut: null }] as const;
const DEPOT_GROUND: readonly Area[] = DEPOTS.map((d) => ({ id: `lost/${d.id}`, k: 'yard', cls: 'fuel', tags: {}, polys: [{ o: box(d.x0, d.z0, d.x1, d.z1), h: [] }] }));

/** [middle x, z, the way it looks in degrees, how wide, how deep]. */
export const LOST_HOMES: readonly Area[] = (HOMES as number[][]).map(([x, z, deg, w, d], i) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const at = (u: number, v: number): [number, number] => [x + u * c - v * s, z + u * s + v * c];
  return { id: `lost/home-${i}`, k: 'building', cls: 'house', tags: {}, polys: [{ o: [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)], h: [] }] };
});
export const LOST_BUILDINGS: readonly Area[] = [...(FOUND as unknown as Area[]), ...LOST_WORKS, ...LOST_HOMES];

/** Car parks, by their corners. */
export const LOST_LOTS: readonly Area[] = (OPEN.lots as number[][]).map((r) => ({ id: `lost/lot-${Math.round(r[0])},${Math.round(r[1])}`, k: 'parking', cls: 'surface', tags: {}, polys: [{ o: Array.from({ length: r.length / 2 }, (_, i): [number, number] => [r[2 * i], r[2 * i + 1]]), h: [] }] }));
/** Turnberry Towers' two pools and two tennis courts (heroTurnberryTowers.district.ts has the rest). */
export const LOST_POOLS: readonly Area[] = [
  { id: 'lost/turnberry-pool-west', k: 'water', cls: 'swimming_pool', tags: { leisure: 'swimming_pool' }, polys: [{ o: [[1706.5, -2849.5], [1712, -2853], [1719, -2852.5], [1725, -2856], [1732, -2855], [1733.5, -2849], [1729, -2843.5], [1722, -2839.5], [1713, -2840], [1707, -2844]], h: [] }] },
  { id: 'lost/turnberry-pool-east', k: 'water', cls: 'swimming_pool', tags: { leisure: 'swimming_pool' }, polys: [{ o: [[1808.8, -2851], [1813, -2857], [1820, -2858], [1826, -2856.5], [1832, -2853], [1836, -2847.5], [1834.5, -2841.5], [1827, -2840.5], [1822, -2844.5], [1815, -2844.5], [1810, -2846]], h: [] }] },
];
const TENNIS: readonly Area[] = [[1655, -2913], [1655, -2855]].map(([x, z], i) => ({ id: `lost/turnberry-court-${i}`, k: 'pitch', cls: 'pitch', tags: { sport: 'tennis' }, polys: [{ o: box(x - 7, z - 15, x + 7, z + 15), h: [] }] }));

/** What stands there, all of it, and the part that downtown's districts lay. */
export const LOST_BUILT: readonly Area[] = [...LOST_BUILDINGS, ...DEPOT_GROUND, ...LOST_POOLS, ...TENNIS];
/** The cars of the side streets' shops, offices and works, behind them and between (scripts/back-lots.mjs): four corners in decimetres, the rows counted from the first two. */
export const BACK_LOTS: readonly Area[] = (BACK as number[][]).map((l, i) => {
  const o = [0, 2, 4, 6].map((k): [number, number] => [l[k] / 10, l[k + 1] / 10]);
  return { id: `lost/back.${i}`, k: 'parking', cls: 'surface', tags: { row: `${o[0][0]},${o[0][1]}`, full: '0.8' }, polys: [{ o, h: [] }] };
});
export const LOST_GROUND: readonly Area[] = [...LOST_BUILT, ...LOST_LOTS, ...BACK_LOTS];
export const lostDowntown = (a: Area): boolean => downtownOwns(...centroid(a.polys[0].o), true);
/** A point on each piece of open desert. */
export const LOST_PLAINS = OPEN.plains as [number, number][];
