// Car parks (and two gardens) that the map has not drawn: the yards round the Boulevard's stand-alone buildings, which were bare sand or resort paving in the
// game. Outlines by hand, on the US Geological Survey's public aerial photographs laid under the game's own frame; the corner of Harmon Avenue, cleared since
// those were flown, from the lanes the map has across it. World metres. They join the map's own areas, so they get its stalls, kerbs, lamps and cars.
import type { Area } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import FORECOURTS from '../../data/street/forecourts.json' with { type: 'json' };
import YARDS from '../../data/street/shop-yards.json' with { type: 'json' };
import { forecourtArea } from './forecourts.ts';
import { LOST_GROUND, lostDowntown } from './lostGround.ts';
import { YARD } from './heroFunCityPlan.ts';
import { verges } from './verges.ts';
import type { Forecourt } from './forecourts.ts';
import { BARE_GROUND } from './bareGround.ts';
import { plantedChunk } from './planted.ts';
import { stationYards } from '../world/gasPlan.ts';

type Ring = [number, number][];
const area = (k: string, cls: string, name: string, o: Ring): Area => ({ id: `added/${name}`, k, cls, tags: {}, polys: [{ o, h: [] }] });
const lot = (name: string, ...o: Ring): Area => area('parking', 'surface', name, o);
/** One whose rows are laid from its first corner, for a lot too small to be filled by chance: 18 m is two rows and the aisle between them. */
const rows = (name: string, ...o: Ring): Area => ({ ...lot(name, ...o), tags: { row: `${o[0][0]},${o[0][1]}`, full: '0.6' } });
const box = (x0: number, z0: number, x1: number, z1: number): Ring => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const ADDED_LOTS: readonly Area[] = [
  // the cleared resort site south of Harmon Avenue, east side
  lot('harmon', [24, 784], [56, 784], [128, 790], [128, 876], [24, 876]),
  // south of Mandalay Bay: the drive-in's yard, the motel's court, the pad by the freeway link, the big hall by the Welcome sign
  lot('drive-in', ...box(9, 2697, 142, 2777)),
  lot('motel-court', ...box(32, 3058, 85, 3070)),
  lot('link-pad', [-150, 3215], [-60, 3215], [-49, 3226], [-46, 3258], [-105, 3258], [-105, 3262], [-150, 3262]),
  // behind the police station: the yard its two drives run into
  lot('metro-yard', [-164, 3341], [-122, 3341], [-122, 3372], [-131, 3372], [-131, 3392.5], [-164, 3392.5]),
  lot('hall-front', ...box(28, 3476, 64, 3578)),
  lot('hall-back', ...box(136, 3478, 160, 3586)),
  // Virgin Hotels Las Vegas: the two lots between its drive, Harmon Avenue and Paradise Road
  lot('virgin-front', ...box(1674, 723, 1822, 749)),
  lot('virgin-side', [1778, 681], [1822, 681], [1822, 712], [1773, 712]),
  // Silver Sevens: the car park between Paradise Road and its west front
  lot('silver-sevens', [1712.5, 93], [1752.6, 93], [1753.4, 104], [1749.4, 109], [1749, 116], [1752.6, 130], [1757.4, 149], [1759.6, 156], [1771, 160], [1776, 169], [1728, 169], [1726, 158], [1719.4, 134], [1713.6, 108]),
  // the Double Down Saloon: the yard between its door and Paradise Road
  rows('double-down', ...box(2026, 1034, 2044, 1062)),
  // the Strip Gun Club: the yard before its front
  rows('gun-club', ...YARD),
  // AREA15: the staff's cars behind it
  lot('area15-north', [-838, -2034], [-752, -2026.5], [-750.6, -2011], [-836.6, -2018.5]),
  // north of Sahara Avenue
  lot('north-1', [1396, -3437], [1441, -3437], [1455, -3402], [1398, -3398]),
  lot('north-2', [1410, -3380], [1437, -3376], [1422, -3346], [1410, -3344]),
  // the Aztec Inn's court, between its two wings and the back of the casino
  rows('north-3', [1426.2, -3483.2], [1471.4, -3483.2], [1471.4, -3471.2], [1477.2, -3471], [1476.2, -3452.5], [1424.6, -3455.7]),
  lot('north-4', [1713, -3791], [1738, -3782], [1722, -3748], [1701, -3758]),
  lot('north-5', ...box(1672, -3938, 1748, -3915)),
  // the outlets' third car park, south of the two the map has
  lot('outlets-south', ...box(147, 6846, 243, 7013)),
  lot('north-6', [1768, -3902], [1782, -3908], [1846, -3872], [1834, -3856]),
];

export const ADDED_LAWNS: readonly Area[] = [
  area('grass', 'grass', 'motel-lawn', box(51, 3021, 79, 3056)),
  area('grass', 'grass', 'motel-front', box(14, 3010, 31, 3064)),
];

/** [x, z, 1 palm / 0 other, height or 0], as the map's trees are. */
export const ADDED_TREES: readonly [number, number, number, number][] = [
  ...([[56, 3026], [66, 3025], [76, 3026], [58, 3037], [68, 3038], [57, 3049], [68, 3050], [18, 3016], [25, 3026], [18, 3037], [26, 3047], [19, 3058]] as const).map(([x, z]): [number, number, number, number] => [x, z, 0, 0]),
  // round the old air terminal
  ...([[92, 3596], [92, 3607], [100, 3614], [112, 3611], [124, 3614], [136, 3610], [30, 3622], [48, 3628], [62, 3630]] as const).map(([x, z]): [number, number, number, number] => [x, z, 0, 0]),
];

/** The asphalt round the stand-alone shops and motels on the desert south of Mandalay Bay (scripts/shop-yards.mjs). */
const corners = (r: readonly number[]): Ring => Array.from({ length: r.length / 2 }, (_, i): [number, number] => [r[2 * i], r[2 * i + 1]]);
export const SHOP_YARDS: readonly Area[] = (YARDS as number[][][]).map(([o, ...h], i) => ({ id: `yard/${i}`, k: 'yard', cls: 'retail', tags: {}, polys: [{ o: corners(o), h: h.map(corners) }] }));

/** The map's cells with these among them. */
export function withAddedLots(chunks: readonly AreaChunk[]): AreaChunk[] {
  const planted = plantedChunk();
  return [...chunks, { areas: [...stationYards([...new Map(chunks.flatMap((c) => c.areas).map((a) => [a.id, a])).values()]), ...SHOP_YARDS, ...ADDED_LOTS, ...ADDED_LAWNS, ...verges(), ...BARE_GROUND, ...LOST_GROUND.filter((a) => !lostDowntown(a)), ...(FORECOURTS as unknown as Forecourt[]).map(forecourtArea), ...planted.areas], trees: [...ADDED_TREES.map((t): [number, number, number, number] => [...t]), ...(planted.trees ?? [])] }];
}
