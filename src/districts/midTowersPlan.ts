// Four plain boxes of the middle Strip, in numbers: the Jockey Club between the Bellagio's lake and the Cosmopolitan, Hilton's club behind the Flamingo, Park
// Towers and the Wells Fargo Tower at Hughes Center. Outlines are the map's (OpenStreetMap, world metres); floors, bays and colours are read off photographs.
import type { Flats } from './flatsKit.ts';
import type { P2 } from './heroFaces.ts';

const lengths = (ring: readonly P2[]): number[] => ring.map((p, i) => Math.hypot(ring[(i + 1) % ring.length][0] - p[0], ring[(i + 1) % ring.length][1] - p[1]));
/** One window after another between two plain ends. */
const windows = (l: number, bay: number, end = 0.9): string => { const n = Math.floor((l - end * 2) / bay); return n < 1 ? `P${l.toFixed(2)}` : [`P${end}`, ...Array.from({ length: n }, () => `W${bay}`), `P${end}`].join(' '); };

// ---- the Jockey Club

const HOUSES: readonly (readonly P2[])[] = [
  [[-318.5, 505.5], [-317.3, 504.3], [-273.1, 505.3], [-272.3, 506.5], [-260.8, 506.6], [-260.9, 514.3], [-262.4, 514.4], [-262.5, 522.4], [-261, 524.1], [-261, 529.8], [-272.3, 529.7], [-273.6, 531.3], [-317.8, 530.1], [-319, 528.9], [-330.5, 528.8], [-330.1, 521.3], [-328.6, 521.3], [-328.5, 513], [-329.9, 513], [-330, 505.4]],
  [[-223.7, 513.7], [-212, 513.8], [-211.1, 512.5], [-167.1, 513.3], [-165.8, 514.9], [-154.6, 515], [-154.7, 525.6], [-155.7, 525.6], [-155.8, 530.1], [-154.6, 530.1], [-154.6, 538.9], [-211.8, 538.7], [-212.7, 537.3], [-223.8, 536.5], [-223.7, 529.6], [-221.9, 529.6], [-221.7, 520.9], [-223.8, 520.8]],
];
export const JOCKEY = {
  id: 'hero-jockey-club', zone: 'Jockey Club', ways: ['way/27897904', 'way/699020450'], lobbyWay: 'way/699020451',
  origin: { x: -242, z: 520 }, site: { x0: -334, x1: -150, z0: 496, z1: 542 },
  foot: 4.4, floor: 2.95, floors: 11, wall: 0xcdbdad, houses: HOUSES,
  /** The walls their names are over: the long ones toward the lake. */
  named: [1, 2],
  walls: HOUSES.map((r) => { const l = lengths(r); return r.map((p, i): readonly [P2, string] => [p, windows(l[i], 5.1)]); }),
  strips: HOUSES.map((r) => { const l = lengths(r); return r.map((p, i): readonly [P2, string] => [p, l[i] < 3 ? 'P1' : ['P.4', ...Array.from({ length: Math.max(1, Math.round(l[i] / 7.4)) }, () => 'G3 G3 P1.4')].join(' ')]); }),
  /** The set-back floor on each roof. */
  tops: [{ x0: -326, x1: -264.5, z0: 508, z1: 526.4 }, { x0: -220, x1: -158, z0: 517, z1: 535.4 }],
  lobby: [[-260.8, 507.9], [-220.5, 508.7], [-220.5, 500.6], [-154.6, 501.7], [-154.6, 515], [-165.8, 514.9], [-167.1, 513.3], [-211.1, 512.5], [-212, 513.8], [-223.7, 513.7], [-223.8, 520.8], [-221.7, 520.9], [-221.8, 524.5], [-261, 524.1]] as readonly P2[],
  lobbyTop: 7.2, door: { x: -240, z: 508.3 },
} as const;

// ---- Hilton's club at the Flamingo

const [WHITE, GREY, BROWN] = [0xf2eeea, 0xb9aea6, 0x6a4540];
const HGV_WALLS: readonly (readonly [P2, string, number])[] = [
  [[328.1, -259.7], 'P2 W4.3 P1 W3.6', GREY], [[339, -259.8], 'P1 W3.7 W3.7 P3.4', GREY], [[338.95, -248], 'P1', WHITE], [[340.2, -248], 'P1.5 W4.4 P2.2 W4.4 P1.5', WHITE], [[340.2, -234], 'P1', WHITE], [[338.93, -234], 'P.8 W3.8 W3.8 W4.6 W3.8 W3.8 P1', GREY],
  [[338.9, -212.4], 'P3.8', BROWN], [[342.7, -212.3], 'P2.4 W4.4 P2.4', BROWN], [[342.6, -203.1], 'P5.2', BROWN], [[337.4, -203], 'P1.2 W3.4 P1 G3.4 P3.8', WHITE], [[337.2, -190.2], 'P5.6', BROWN], [[342.8, -190.2], 'P2.2 W4.4 P2.2', BROWN], [[342.7, -181.3], 'P3.4', BROWN],
  [[339.3, -181.3], 'P1 W3.8 W3.8 W4.6 W3.8 W4.6 W3.8 W3.8 P1', GREY], [[339.2, -151], 'P1', WHITE], [[340.4, -151], 'P1.6 W4.4 P4.6 W4.4 P1.6', WHITE], [[340.3, -134.3], 'P1.6 W3.8 P1 W3.8 P1.6', WHITE],
  [[328, -134.1], 'P1.6 W4.4 P4.6 W4.4 P1.6', WHITE], [[328.05, -151], 'P1 W3.8 W3.8 W4.6 W3.8 W4.6 W3.8 W3.8 P1', GREY], [[328.1, -181], 'P1.4 W4.4 P2 G3.4 P2 G3.4 P2 W4.4 P1.4', WHITE], [[328.1, -212], 'P1 W3.8 W3.8 W4.6 W3.8 W3.8 P1', GREY], [[328.1, -234], 'P1.5 W4.4 P2.2 W4.4 P1.5', WHITE], [[328.1, -248], 'P1 W3.7 W3.7 P3.4', GREY],
];
export const HGV = {
  id: 'hero-hgv-flamingo', zone: 'The Flamingo', way: 'way/115768623', porchWay: 'way/115768624',
  origin: { x: 336, z: -197 }, site: { x0: 324, x1: 358, z0: -264, z1: -130 },
  flats: { foot: 5.4, floor: 2.95, top: 49.65, pier: WHITE, slab: WHITE, rail: WHITE, deep: 1, paint: { wall: '#ffffff', glass: [96, 128, 126], frame: '#f4f4f0' }, walls: HGV_WALLS.map(([p, s]): readonly [P2, string] => [p, s]) } satisfies Flats,
  hues: HGV_WALLS.map(([, , c]) => c), brown: BROWN,
  /** The two brown towers either side of the door, which stand higher than the rest. */
  towers: [{ z0: -212.4, z1: -203 }, { z0: -190.3, z1: -181.3 }], towerTop: 55.6,
  porch: { x0: 338, x1: 352.8, z0: -203.2, z1: -190.2, y0: 5, y1: 6.9 }, door: { x: 337.3, z: -196.6 },
} as const;

// ---- Park Towers

/** A stretch of a Park Tower by its length: glass where it bows, balconies in the middle of the long ones, tall windows two by two on the rest. */
function park(ring: readonly P2[], bows: readonly number[]): readonly (readonly [P2, string])[] {
  const l = lengths(ring);
  return ring.map((p, i) => {
    const m = l[i];
    const look = bows.includes(i) ? `G${m.toFixed(2)}` : m < 1.8 ? `P${m.toFixed(2)}` : m < 3.4 ? `P.5 G${(m - 1).toFixed(2)} P.5` : m < 6.6 ? `P.8 B${(m - 1.6).toFixed(2)} P.8` : m < 9.6 ? 'P.8 G1.8 P.6 G1.8 P.8' : m < 11.4 ? 'P.8 G1.8 P.7 B3.2 P.7 G1.8 P.8' : 'P.8 G1.8 P.6 G1.8 P.7 B3.2 P.7 G1.8 P.8';
    return [p, look];
  });
}
const NE: readonly P2[] = [[1221.9, -166.3], [1222.9, -171.4], [1222, -173], [1220.6, -175.9], [1220.6, -177.9], [1221.7, -179.4], [1222.8, -181.4], [1224.2, -182.6], [1223.2, -188.8], [1229.9, -189.8], [1230.3, -188], [1235.8, -188.8], [1235.7, -190.3], [1247.4, -191.4], [1247.7, -189.6], [1251.5, -190.1], [1251.5, -191.3], [1257.1, -192], [1257.5, -189.6], [1262.2, -190], [1262.2, -187.4], [1264.8, -186.7], [1266.9, -184.4], [1267.7, -182], [1267.6, -179.3], [1266, -177.3], [1267.1, -169.3], [1264, -165.3], [1256.6, -165.1], [1245.6, -164.1], [1245.1, -160.3], [1242, -159.9], [1241.6, -165.6], [1239.1, -165.2], [1239, -167.1], [1228.1, -166], [1228.3, -163.6], [1222.6, -163.4]];
const SW: readonly P2[] = [[1217, -129.8], [1217.3, -125.9], [1216.1, -125.6], [1217, -119.3], [1218.2, -118.6], [1221.5, -116.5], [1223.4, -115.2], [1214.3, -102.7], [1210.6, -102.2], [1210.3, -101.7], [1206.2, -101], [1205.5, -100.2], [1204.5, -99.5], [1202.9, -98.9], [1201.2, -98.8], [1199.5, -99.1], [1198.1, -99.9], [1196.8, -101], [1196, -102.6], [1192.7, -102.2], [1192.2, -107.1], [1189.7, -106.9], [1189.5, -108.4], [1191.9, -108.7], [1191.6, -111.3], [1189.2, -111.1], [1189, -112.6], [1190.7, -112.7], [1190.1, -116.8], [1188.3, -116.7], [1186.9, -128.2], [1188, -128.3], [1186.9, -140.2], [1191.1, -140.8], [1191.5, -142.8], [1192.4, -144.2], [1193.7, -145.4], [1195.3, -146.2], [1197.3, -146.4], [1199.1, -146.1], [1200.9, -145.1], [1202.2, -143.7], [1202.8, -142.2], [1206.8, -142.8], [1208.3, -131.5], [1208.9, -131.6], [1209, -131], [1211.6, -131.2], [1211.7, -129.2]];
const parkFlats = (walls: readonly (readonly [P2, string])[]): Flats => ({ foot: 6.2, floor: 3.25, top: 67.95, pier: 0xd3c5af, slab: 0xddd1be, rail: 0x3f4644, deep: 0.9, paint: { wall: '#cdbfa9', glass: [72, 112, 106], frame: '#d9cdb9' }, walls });
export const PARK = {
  id: 'hero-park-towers', zone: 'Hughes Center', ways: ['way/182464631', 'way/182464616'], lobbyWay: 'way/182464617',
  origin: { x: 1222, z: -146 }, site: { x0: 1184, x1: 1270, z0: -194, z1: -96 },
  towers: [
    { flats: parkFlats(park(NE, [2, 3, 4, 5, 6, 20, 21, 22, 23, 24])), bows: [{ x: 1227, z: -177.3, r: 6.2 }, { x: 1262, z: -182, r: 5.6 }], core: { x: 1244, z: -177, w: 17, d: 14 } },
    { flats: parkFlats(park(SW, [10, 11, 12, 13, 14, 15, 16, 17, 34, 35, 36, 37, 38, 39, 40, 41, 42])), bows: [{ x: 1201.2, z: -103.9, r: 5 }, { x: 1197.2, z: -140.8, r: 5.5 }], core: { x: 1201, z: -122, w: 13, d: 17 } },
  ],
  lobby: { x: 1200.6, z: -166.5, r: 10.8 }, link: { x0: 1210.4, x1: 1223, z0: -171.2, z1: -165.9 },
  /** The middle of the roundabout before the doors, and how wide its fountain is. */
  round: { x: 1227.6, z: -146.4, r: 5.6 },
} as const;

// ---- the Wells Fargo Tower

const EIGHT: readonly P2[] = [[1450.4, -477.5], [1457, -477.4], [1478.3, -456.1], [1478.7, -450.6], [1458, -429], [1450.1, -428.8], [1429.7, -451.7], [1429.6, -457.9]];
/** The outline with the ends of its four long sides moved in by `d`: the corners step back, the sides stay where they are. */
export const stepped = (d: number): P2[] => EIGHT.map((p, i) => {
  const q = EIGHT[i % 2 ? (i + 1) % 8 : i - 1 < 0 ? 7 : i - 1]; // the other end of the long side it belongs to
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l];
});
export const WELLS = {
  id: 'hero-wells-fargo-tower', zone: 'Hughes Center', way: 'way/156624462',
  origin: { x: 1454, z: -453 }, site: { x0: 1424, x1: 1484, z0: -483, z1: -424 },
  ring: EIGHT, foot: 8.2, floor: 3.95, pane: 3.25,
  /** How far each stage's corners are back, and where it ends. */
  stages: [{ d: 0, to: 59.55 }, { d: 3.25, to: 65.5 }, { d: 6.5, to: 77.3 }],
  door: { x: 1439.9, z: -440.3 },
} as const;
