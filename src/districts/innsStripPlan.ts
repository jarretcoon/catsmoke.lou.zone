// The larger places beside the Strip that were plain boxes, in numbers, after the map's outlines (OpenStreetMap), aerial photographs and photographs from the street:
// the MGM Grand's conference center, the Caesars Entertainment Studios, the Ahern, SpringHill Suites, Club 36, La Quinta and two Candlewood Suites. How they are
// written down: innPlan.ts; what only they have (the red wall, the tent's roof, the blade of Club 36 ...): innStripExtras.ts.
import type { Inn } from './innPlan.ts';
import { front } from './motelTownPlan.ts';

const SERIF = "bold #px Georgia, 'Times New Roman', serif";
const paper = (f: string): string => f.replace('#px', '100px');
const STUCCO = { wash: 'rgba(255,214,150,0.24)', door: ['#4a4a4c', '#17171a'], frame: '#d9dcdd' } as const;

/** The conference center's glass front on the south; the line behind its red wall across the corner. */
export const MS = front([673, 1305.9], [739.05, 1305.9]);
export const MR = front([649.2, 1292.4], [673, 1305.9]);
/** The studios' gable to the north, how high its eaves and its ridge are. */
export const CN = front([713.85, 174.7], [662.44, 174.93]);
export const TENT = { eaves: 7.6, ridge: 14.2, deep: 86 } as const;
/** The Ahern's end on Sahara Avenue and its long west side. */
export const AS = front([1053, -3228.85], [1072.08, -3224.28]);
export const AW = front([1063.84, -3302.84], [1059.48, -3253.36]);
/** SpringHill's door on the west; its tower's east side. */
export const SW = front([1511.99, -2259.8], [1511.43, -2226.49]);
export const SE = front([1568.9, -2225.6], [1569.4, -2258.7]);
/** Club 36: its west side, the door under its raised corner, where that corner's columns stand. */
export const K36 = front([1410.13, 1304], [1410.13, 1368.88]);
const KD = front([1433, 1304], [1410.13, 1304]);
export const CORNER = { ring: [[1417.3, 1282.3], [1410.1, 1289.5], [1410.1, 1304], [1432, 1304], [1432, 1282.2]], up: 5, posts: [[1411, 1290.4], [1418.4, 1283.2], [1411, 1302.8], [1430.8, 1283.4], [1418.4, 1290.6]] } as const;
/** La Quinta's lobby, its door side; the bell tower at its left end. */
export const LQ = front([1625.81, -239.01], [1632.31, -215.79]);
/** The Candlewoods: the court side of the old one, the west side of the new one. */
const CA = front([1702.17, -122.2], [1702.13, -81.81]);
const CT = front([671.98, 1840.54], [671.98, 1860.67]);

const MGM_TAN = 0xcfb18e;
const [YELLOW, MAROON] = ['dfae38', '8a3a32'];
const [TILE, SUN] = [0xa9543c, 0xe2c07a];

export const STRIP_PLACES: readonly Inn[] = [
  {
    key: 'mgm-conference',
    ids: ['way/1425416645', 'way/27897924'],
    name: 'MGM Grand Conference Center',
    zone: 'Koval Lane',
    at: { x: 697, z: 1200 },
    paint: { wall: '#cfb18e', glass: [34, 66, 88], frame: '#33424c' },
    pier: MGM_TAN,
    skins: [{ ...STUCCO, wall: ['#cfb18e', '#4a3c2c'], frame: '#33424c' }],
    blocks: [
      { ring: [[673, 1305.9], [739.05, 1305.9], [738.8, 1278.2], [765.7, 1277.9], [765.6, 1240.3], [747.1, 1240.9], [747.1, 1220], [648.6, 1220], [649.2, 1292.4]], foot: 5.4, floor: 4.6, top: 14.6, low: 'k......k.',
        walls: ['P2 [G4.4/ffffff P0.16/2a3a44] P20', 'P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P4 [G3.6/ffffff P2.8] P6', 'P1'], caps: [[0, 4.4, 0.34, MGM_TAN]], roof: 0xe4e0d8, clean: true },
      { ring: [[668, 1296], [730, 1296], [730, 1228], [668, 1228]], from: 14.8, foot: 22.6, floor: 1, top: 22.6, low: '....', walls: 'P1', caps: [[-0.4, 0.7, 0.14, MGM_TAN]], roof: 0xe4e0d8 },
      { ring: [[648.6, 1220], [745.5, 1220], [745.3, 1078], [648.2, 1078], [648.2, 1126], [642.7, 1140], [642.7, 1158], [647.8, 1172]], foot: 13.4, floor: 1, top: 13.4, low: '........', walls: 'P1', caps: [[-0.5, 1, 0.22, 0xbf9f7a]], roof: 0xb79873, clean: true },
      { ring: [[662, 1205], [731, 1205], [731, 1107], [662, 1107]], from: 13.6, foot: 18, floor: 1, top: 18, low: '....', walls: 'P1', caps: [[-0.4, 0.6, 0.14, 0xbf9f7a]], roof: 0xb79873 },
    ],
    // the old hall's walls stand in tall fields
    piers: [[2, 1, 6, 11.8, 12, 1.4, 0, 13.4, 0.5, 0xc2a27c], [2, 2, 5, 9.6, 10, 1.4, 0, 13.4, 0.5, 0xc2a27c], [2, 3, 5, 9.4, 5, 1.4, 0, 13.4, 0.5, 0xc2a27c], [0, 3, 3, 7.8, 5, 1.2, 0, 14.6, 0.5, 0xc2a27c]],
    door: MS.way(10.5, 0),
    wide: 6,
    porch: { v: [0.2, 4.9], w: 19, y: 5.1, thick: 0.55, c: 0xe3e9ed, post: 0xcfb18e, posts: [0.7, 1], inset: 2.4 },
    palms: [[...MS.at(26, 2.6), 6.4], [...MS.at(31, 2.8), 7], [...MS.at(36, 2.5), 6.2], [...MS.at(41, 2.8), 6.8], [...MS.at(56, 2.6), 6.6], [...MS.at(61, 2.8), 7.2]],
    leafy: [[645.6, 1281, 4.4], [645.4, 1268, 4], [645.6, 1255, 4.6]],
    shrubs: [[...MS.at(22.6, 1.6), 0.7], [...MS.at(28.6, 1.4), 0.6], [...MS.at(33.6, 1.4), 0.7], [...MS.at(48, 1.4), 0.7]],
    folk: [[...MS.at(6, 2.4), MS.yaw - 0.4], [...MS.at(15, 2.6), MS.yaw + 0.6], [646.2, 1262, 1.6]],
    menu: 'mgm-conference',
    hint: 'badges, coffee, a tote bag',
    size: 40,
  },
  {
    key: 'caesars-studios',
    ids: ['way/1001560971'],
    name: 'Caesars Entertainment Studios',
    zone: 'East of the Strip',
    at: { x: 688, z: 218 },
    paint: { wall: '#f1f2f0', glass: [60, 66, 70], frame: '#d8dad8' },
    pier: 0xf1f2f0,
    skins: [{ ...STUCCO, wall: ['#f1f2f0', '#5a5c60'] }],
    blocks: [{ ring: [[713.85, 174.7], [662.44, 174.93], [662.81, 260.92], [714.13, 260.7]], foot: TENT.eaves, floor: 1, top: TENT.eaves, low: '....', walls: 'P1', caps: [[-0.2, 0, 0.06, 0xd8dad8]], roof: 0xf1f2f0, clean: true }],
    piers: [[0, 1, 4.9, 5.05, 16, 0.2, 0, 7.6, 0.1, 0xd4d7d6], [0, 3, 4.9, 5.05, 16, 0.2, 0, 7.6, 0.1, 0xd4d7d6], [0, 2, 8.4, 8.6, 5, 0.2, 0, 7.6, 0.1, 0xd4d7d6]],
    door: CN.way(27, 3.7),
    wide: 3.4,
    dates: [[656, 158.4, 5.6], [710, 160, 5.8]],
    shrubs: [[...CN.at(3, 2.4), 0.7], [...CN.at(48, 2.2), 0.7]],
    folk: [[...CN.at(23, 6.4), CN.yaw + 0.4], [...CN.at(31, 6), CN.yaw - 0.6]],
    menu: 'caesars-studios',
    hint: 'a seat in the audience',
    size: 14,
  },
  {
    key: 'ahern',
    ids: ['way/587100035'],
    name: 'Ahern Hotel',
    zone: 'West Sahara Avenue',
    at: { x: 1067, z: -3264 },
    paint: { wall: '#231b1e', glass: [58, 20, 28], frame: '#161214' },
    pier: 0x231b1e,
    skins: [{ ...STUCCO, wall: ['#5a5452', '#221d1c'], frame: '#161214', wash: 'rgba(255,190,110,0.3)' }],
    blocks: [{
      ring: [[1059.48, -3253.36], [1058.94, -3248.8], [1053, -3228.85], [1072.08, -3224.28], [1077.39, -3243.28], [1078.56, -3249.52], [1078.83, -3254.37], [1081.49, -3301.9], [1063.84, -3302.84]], foot: 4.8, floor: 3.3, top: 31.2, low: 'llllllllk',
      walls: ['P0.3 G4/ffffff P0.3', 'P0.4 [G2.7/ffffff P0.3]', 'P0.4 [G2.7/ffffff P0.3]', 'P0.4 [G2.7/ffffff P0.3]', 'P0.4 [G2.7/ffffff P0.3]', 'P0.4 [G2.7/ffffff P0.3]', 'P0.4 [G2.7/ffffff P0.3]', 'P0.4 [G2.7/ffffff P0.3]', 'P0.4 [G2.7/ffffff P0.3]'],
      caps: [[-0.1, 1.4, 0.2, 0x2a2124], [1.4, 1.6, 0.3, 0x4a4042]], roof: 0xdedcd8,
    }],
    bays: [{ on: [0, 2, 0, 19.62], y: [27.9, 32.9], out: 0.42, c: 0xdcd9d6 }],
    // a yellow line over the ground floor all round
    bands: [1, 2, 3, 4, 5, 6, 7].map((i) => [0, i, 4.7, 5.05, 0.42, 0xf0c21e] as const),
    letters: [{ on: [0, 2, 9.8, 30.4], text: 'Ahern', w: 7.4, h: 2.4, c: 0x2a2124, out: 0.46, font: "italic bold #px 'Brush Script MT', 'Segoe Script', cursive" }, { on: [0, 8, 9, 28.8], text: 'Ahern', w: 8.6, h: 2.6, c: 0xf6f2ee, out: 0.4, font: "italic bold #px 'Brush Script MT', 'Segoe Script', cursive" }],
    glow: [[0, 2, 5.1, 0xffc040], [0, 6, 5.1, 0xffc040], [0, 3, 5.1, 0xffc040]],
    door: AS.way(11.6, 0.1),
    wide: 4.4,
    porch: { v: [0.4, 2.8], w: 8, y: 4.05, thick: 0.4, c: 0x2a2124, post: 0x2a2124, posts: [0.3, 0] },
    palms: [[...AS.at(2.4, 2.6), 8.6], [...AS.at(17.4, 2.6), 8.2]],
    shrubs: [[...AS.at(5, 1.4), 0.6], [...AS.at(15.4, 1.4), 0.6]],
    folk: [[...AS.at(8.6, 1.8), AS.yaw + 0.5]],
    size: 34,
  },
  {
    key: 'springhill-convention',
    ids: ['way/313762434'],
    name: 'SpringHill Suites',
    zone: 'Paradise Road',
    at: { x: 1543, z: -2242 },
    paint: { wall: '#ffffff', glass: [54, 60, 66], frame: '#efe6d4' },
    pier: 0xd8b48a,
    skins: [{ ...STUCCO, wall: ['#d8b48a', '#4a3a28'] }, { ...STUCCO, wall: ['#3a3430', '#1c1a18'] }],
    blocks: [
      { ring: [[1569.2, -2240.85], [1577.16, -2241.75], [1577.38, -2254.91], [1569.5, -2256.7], [1569.52, -2258.83], [1511.99, -2259.8], [1511.43, -2226.49], [1568.96, -2225.52]], foot: 22.6, floor: 1, top: 22.6, low: '........', skin: 1, walls: 'P1', caps: [[-0.5, 1.1, 0.4, 0xe4cba6]], clean: true },
      { ring: [[1568.9, -2225.6], [1569.4, -2258.7], [1533, -2259.3], [1532.7, -2244], [1511.8, -2243.6], [1511.5, -2226.5]], from: 22.6, foot: 25.6, floor: 2.95, top: 66.9, low: '......',
        walls: ['P1.6 [W2/e9dcc6 P1/e9dcc6 W2/e9dcc6 P2]', 'P2.2 [W2/e9dcc6 P1/e9dcc6 W2/e9dcc6 P2.2]', 'P2 [W2/e9dcc6 P2]', 'P2 [W2/e9dcc6 P1/e9dcc6 W2/e9dcc6 P2]', 'P2 [W2/e9dcc6 P2]', 'P2.2 [W2/e9dcc6 P1/e9dcc6 W2/e9dcc6 P2.2]'], caps: [[-0.4, 1.3, 0.3, 0xe9dcc6], [1.3, 1.6, 0.6, 0xf0e8d8]] },
    ],
    // the decks of cars under it: a wall as high as a car's nose on every floor
    bands: [...[1, 3, 4, 5, 6, 7, 0, 2].flatMap((i) => [0, 1, 2, 3, 4, 5, 6].map((f) => [0, i, f * 3 + (f ? 1.5 : 0), f * 3 + (f ? 2.9 : 4), 0.36, 0xdcbb92] as const))],
    bays: [{ on: [0, 5, 16.4, 33.3], y: [0, 24.4], out: 0.6, c: 0xd8b48a }, { on: [0, 5, 20.4, 29.4], y: [0, 24.4], out: 0.9, c: 0xe9dcc6 }, { on: [0, 7, 0, 15.35], y: [0, 24.2], out: 0.6, c: 0xd8b48a }, { on: [0, 4, 0, 20], y: [0, 24.2], out: 0.6, c: 0xd8b48a }, { on: [0, 6, 38, 57.5], y: [0, 24.2], out: 0.6, c: 0xd8b48a }],
    crests: [{ on: [1, 5, 40, 68], shape: 'step', w: 24, h: 4.4, c: 0xe9dcc6, out: 0.4, deep: 6 }, { on: [1, 1, 16, 68], shape: 'step', w: 24, h: 4.4, c: 0xe9dcc6, out: 0.4, deep: 6 }],
    letters: [{ on: [1, 5, 40, 70.6], text: 'SPRINGHILL SUITES', w: 13.2, h: 1.3, c: 0x2c4a86, out: 0.5 }, { on: [1, 1, 16, 70.6], text: 'SPRINGHILL SUITES', w: 13.2, h: 1.3, c: 0x2c4a86, out: 0.5 }],
    door: SW.way(24.9, 0.9),
    wide: 4.2,
    porch: { v: [0.2, 1.7], w: 9, y: 4.6, thick: 0.3, c: 0xe9dcc6, post: 0xe9dcc6, posts: [0.3, 0], gable: [1.4, 0xb9a88a] },
    palms: [[1574, -2230.4, 8.4], [1574.4, -2236, 9], [1582, -2248, 8.6]],
    shrubs: [[1572, -2227, 0.8], [1576.4, -2233, 0.8]],
    size: 34,
  },
  {
    key: 'club-36',
    ids: ['way/133897094'],
    name: 'Club 36',
    zone: 'Paradise Road',
    at: { x: 1480, z: 1340 },
    paint: { wall: '#ffffff', glass: [96, 124, 140], frame: '#f2f2ee' },
    pier: 0xdad3c5,
    skins: [{ ...STUCCO, wall: ['#7c332c', '#2c120f'], wash: 'rgba(255,190,90,0.34)' }, { ...STUCCO, wall: ['#dad3c5', '#45413a'] }],
    blocks: [
      { ring: CORNER.ring, from: CORNER.up, foot: CORNER.up, floor: 3, top: 20, low: 'xxxxx', walls: ['P1', `P1.6/${YELLOW} P1.4 W2.2 P1.4 W2.2 P1.4 P1.2/${YELLOW}`, 'P1', 'P1', `P1.2/${YELLOW} P1.4 W2.2 P1.4 W2.2 P1.4 P1.6/${YELLOW}`], caps: [[-0.2, 1.1, 0.22, 0xdad3c5]], clean: true },
      { ring: [[1410.13, 1304], [1410.13, 1368.88], [1408.55, 1405.53], [1415.47, 1405.44], [1415.45, 1417.49], [1427.21, 1431.67], [1430.81, 1431.67], [1433, 1424.4], [1433, 1304]], foot: 5, floor: 3, top: 20, low: 'wwwwwwwxl',
        walls: `[P1/${YELLOW} W2/${MAROON} P1/${YELLOW} P1.3 W2.2 P1.7 W2.2 P1.3]`, caps: [[-0.2, 1.1, 0.22, 0xdad3c5]] },
      { ring: [[1433, 1424.4], [1460.5, 1333.79], [1458.57, 1326.81], [1449.15, 1319.73], [1453.25, 1314.44], [1460.98, 1320.45], [1471.6, 1317.56], [1475.22, 1319.49], [1483.95, 1304.09], [1433, 1304]], foot: 5.2, floor: 1, top: 5.2, low: 'shhlhlhhxx', skin: 1, walls: 'P1', caps: [[-0.5, 0.9, 0.24, 0xc98f86]] },
      { ring: [[1561.45, 1281.96], [1432, 1282.2], [1432, 1304.1], [1561.49, 1303.29]], foot: 5, floor: 3, top: 20, low: 'wlww', walls: `[P1/${YELLOW} W2/${MAROON} P1/${YELLOW} P1.3 W2.2 P1.7 W2.2 P1.3]`, caps: [[-0.2, 1.1, 0.22, 0xdad3c5]] },
      { ring: [[1507.85, 1304.2], [1503, 1314.43], [1488.27, 1308.77], [1485.37, 1321.89], [1555.18, 1352.42], [1564.11, 1334.15], [1563.62, 1325.72], [1550.59, 1326.45], [1510.01, 1308.42], [1512.2, 1304.2]], foot: 5, floor: 3, top: 20, low: 'wwwwwwwwwx', walls: `[P1/${YELLOW} W2/${MAROON} P1/${YELLOW} P1.3 W2.2 P1.7 W2.2 P1.3]`, caps: [[-0.2, 1.1, 0.22, 0xdad3c5]] },
    ],
    bays: [{ on: [0, 0, 0.3, 9.88], y: [5.2, 21.6], out: 2.7, c: 0xdad3c5, drum: 3 }],
    glow: [[1, 0, 5.1, 0x7a86ff], [1, 1, 5.1, 0x7a86ff], [0, 1, 5.1, 0xffc44a], [3, 0, 5.1, 0xffc44a], [0, 4, 5.1, 0xffc44a], [3, 3, 5.1, 0x58d8ff], [4, 3, 5.1, 0x58d8ff]],
    // the red roof over the doors on the court
    bands: [[2, 5, 3.7, 4.9, 1.5, 0xb02a2c], [2, 4, 3.7, 4.9, 0.6, 0xb02a2c], [1, 0, 4.7, 5.1, 0.42, 0xdfae38], [3, 0, 4.7, 5.1, 0.42, 0xdfae38]],
    letters: [{ on: [2, 5, 5.5, 4.3], text: 'BLUEGREEN VACATIONS', w: 8.4, h: 0.6, c: 0xffffff, out: 1.54 }],
    door: KD.way(13.4, 0.3),
    wide: 5,
    palms: [18, 27, 36, 45, 54, 63].map((u) => [...K36.at(u, 2.6), 7 + (u % 4) * 0.4] as const),
    leafy: [[1407, 1286, 4.4], [1406.9, 1307, 4.6], [1413, 1278.6, 4.2], [1407.4, 1332, 4]],
    shrubs: [[1406.8, 1313, 0.8], [1406.8, 1326, 0.8], [1436, 1279.4, 0.7], [1446, 1279.6, 0.8]],
    folk: [[1424, 1301.6, 0.4], [1467, 1325, 0.2]],
    size: 44,
  },
  {
    key: 'la-quinta-convention',
    ids: ['relation/6139942', 'way/133060354'],
    name: 'La Quinta Inn & Suites',
    zone: 'Paradise Road',
    at: { x: 1690, z: -242 },
    paint: { wall: '#ffffff', glass: [52, 60, 62], frame: '#7a4a34' },
    pier: SUN,
    rail: 0x6a4a34,
    slab: 0xe9cf98,
    skins: [{ ...STUCCO, wall: ['#e2c07a', '#4f3c1c'], wash: 'rgba(255,200,110,0.34)', frame: '#7a4a34' }],
    blocks: [
      { ring: [[1625.81, -239.01], [1632.31, -215.79], [1645.76, -219.54], [1639.4, -242.6]], foot: 4, floor: 1, top: 4, low: 'aaaa', walls: 'P1', hip: [4.6, 2.2, TILE], caps: [[-0.25, 0.02, 0.5, 0xc99a5e]] },
      { ring: LQ.box(3, 8.8, -4.6, 1.2), foot: 10.6, floor: 1, top: 10.6, low: '....', walls: 'P1', hip: [2.85, 1.5, TILE], caps: [[-0.3, 0.02, 0.85, 0xc99a5e], [-4.9, -4.65, 0.14, 0xefd9a8]] },
      { ring: [[1650.8, -246.2], [1640.82, -282.17], [1622.31, -277.02], [1632.45, -240.86]], foot: 3, floor: 2.85, top: 8.7, low: 'wwww', walls: 'P1.4 [B3.4 P1.5]', hip: [4.6, 1.9, TILE], caps: [[-0.25, 0.02, 0.5, 0xc99a5e]] },
      { ring: [[1682.3, -222.6], [1665.98, -281.16], [1648.97, -276.41], [1667.1, -211.93], [1682.3, -216.2]], foot: 3, floor: 2.85, top: 8.7, low: 'wwwwx', walls: 'P1.4 [B3.4 P1.5]', hip: [4.6, 1.9, TILE], caps: [[-0.25, 0.02, 0.5, 0xc99a5e]] },
      { ring: [[1753.23, -229.1], [1682.3, -230.1], [1682.3, -212.2], [1752.97, -211.19]], foot: 3, floor: 2.85, top: 8.7, low: 'wwww', walls: 'P1.4 [B3.4 P1.5]', hip: [4.6, 1.9, TILE], caps: [[-0.25, 0.02, 0.5, 0xc99a5e]] },
      { ring: [[1730.44, -273.3], [1730.3, -256.8], [1737, -256.8], [1736.93, -232.95], [1755.2, -232.75], [1755.66, -275.2], [1736.93, -275.37], [1736.91, -273.25]], foot: 3, floor: 2.85, top: 8.7, low: 'wwwwwwww', walls: ['P1.4 [B3.4 P1.5]', 'P1', 'P1.4 [B3.4 P1.5]', 'P1.4 [B3.4 P1.5]', 'P1.4 [B3.4 P1.5]', 'P1.4 [B3.4 P1.5]', 'P1', 'P1'], hip: [3.2, 1.6, TILE], caps: [[-0.25, 0.02, 0.5, 0xc99a5e]] },
      { ring: [[1719.6, -270.5], [1699, -270.6], [1699, -259.7], [1719.6, -259.6]], foot: 3.2, floor: 1, top: 3.2, low: 'aaaa', walls: 'P1', hip: [4.4, 1.7, TILE], caps: [[-0.25, 0.02, 0.5, 0xc99a5e]] },
    ],
    bays: [0, 1, 3].map((i) => ({ on: [1, i, 0.8, 5] as const, y: [6.7, 9.6] as const, out: 0.24, c: 0x2f9e4c })),
    letters: [0, 1, 3].flatMap((i) => [{ on: [1, i, 2.9, 7.75] as const, text: 'LA QUINTA', w: 3.7, h: 0.66, c: 0xffffff, out: 0.28 }, { on: [1, i, 2.9, 7.1] as const, text: 'INN & SUITES', w: 2.7, h: 0.32, c: 0xffffff, out: 0.28 }]),
    door: LQ.way(15.2, 0),
    wide: 3.4,
    dates: [[...LQ.at(-1.4, 2.6), 4.2], [...LQ.at(23, 4), 4.4]],
    palms: [[...LQ.at(10.4, 6.4), 11.4], [...LQ.at(-5, 7), 12], [1652, -207, 11], [1660, -205.6, 11.8], [1690, -207.6, 9.6], [1716, -207.4, 10.2], [1742, -207, 9.8], [1728, -240, 11], [1694, -254, 10.6]],
    shrubs: [[...LQ.at(12, 1.4), 0.6], [...LQ.at(18.6, 1.4), 0.6], [...LQ.at(2, 3), 0.8], [1688, -209.6, 0.7], [1702, -209.4, 0.8]],
    folk: [[...LQ.at(18, 2.6), LQ.yaw - 0.5]],
    size: 46,
  },
  {
    key: 'candlewood-convention',
    ids: ['way/159968980'],
    name: 'Candlewood Suites',
    zone: 'Paradise Road',
    at: { x: 1735, z: -98 },
    paint: { wall: '#ffffff', glass: [64, 72, 78], frame: '#efece2' },
    pier: 0xe3dccd,
    skins: [{ ...STUCCO, wall: ['#e3dccd', '#48443c'], base: [1.1, '#a4664c', '#34201a'] }],
    blocks: [{ ring: [[1660.95, -123.01], [1702.17, -122.2], [1702.13, -81.81], [1689.63, -81.66], [1689.14, -64.82], [1819.4, -62.54], [1819.52, -81.33], [1717.7, -82.08], [1718.57, -138.06], [1661.14, -139.47]], foot: 3.2, floor: 2.85, top: 11.75, low: 'wwwwwwwwww', walls: 'P1.5 [W2.7 P2.1]', hip: [4.6, 2.6, 0x7d8082], caps: [[-0.25, 0.05, 0.5, 0xf2eee4], [-8.7, -8.45, 0.08, 0xc9bfaa]] }],
    bays: [{ on: [0, 1, 14, 26.4], y: [0, 13.6], out: 1.2, c: 0x8fa9ba, glass: [5.4, 5, 11] }, { on: [0, 4, 6, 14], y: [0, 12.4], out: 0.6, c: 0xcfc3ac, glass: [2.6, 3.8, 11] }, { on: [0, 4, 60, 68], y: [0, 12.4], out: 0.6, c: 0xcfc3ac, glass: [2.6, 3.8, 11] }, { on: [0, 4, 114, 122], y: [0, 12.4], out: 0.6, c: 0xcfc3ac, glass: [2.6, 3.8, 11] }],
    crests: [{ on: [0, 1, 20.2, 13.4], shape: 'peak', w: 13.4, h: 3.6, c: 0x8fa9ba, out: 1.3, deep: 3, edge: 0xf2eee4 }, { on: [0, 1, 20.2, 9.4], shape: 'arch', w: 7, h: 4.6, c: 0xf2eee4, out: 1.26, deep: 0.1 }],
    letters: [{ on: [0, 1, 20.2, 14.7], text: 'CANDLEWOOD SUITES', w: 8, h: 0.7, c: 0x7a1f2c, out: 1.36, font: SERIF }],
    door: CA.way(20.2, 1.2),
    wide: 4,
    porch: { v: [0.2, 3.6], w: 7, y: 4.2, thick: 0.4, c: 0xf2eee4, post: 0xf2eee4, posts: [0.5, 1], inset: 1.4, gable: [1.3, 0x7d8082] },
    dates: [[...CA.at(9, 5.2), 7.2], [...CA.at(13, 7), 7.8], [...CA.at(27.4, 7), 7.6], [...CA.at(31.4, 5.2), 7]],
    shrubs: [[...CA.at(6, 1.8), 0.7], [...CA.at(12, 1.8), 0.7], [...CA.at(28.4, 1.8), 0.7], [...CA.at(35, 1.8), 0.7]],
    folk: [[...CA.at(24.8, 4), CA.yaw - 0.5]],
    size: 34,
  },
  {
    key: 'candlewood-tropicana',
    ids: ['way/118366175'],
    name: 'Candlewood Suites Tropicana',
    zone: 'East Tropicana Avenue',
    at: { x: 680, z: 1850 },
    paint: { wall: '#ffffff', glass: [70, 80, 86], frame: '#3f4246' },
    pier: 0xe9e6df,
    skins: [{ ...STUCCO, wall: ['#cfcac0', '#3e3b36'] }],
    blocks: [{
      ring: [[688.1, 1812.35], [672.03, 1812.8], [671.98, 1840.54], [671.98, 1860.67], [672.4, 1888.35], [688.14, 1888.3], [688.8, 1840.4]], foot: 4, floor: 2.95, top: 15.8, low: 'wwlwwww',
      walls: ['P1.6 [W2.7 P1.6]', 'P1.2/574842 [W2.7/574842 P1.2/574842 W2.7 P2]', 'P1 W2.7 P1.4 W2.7/574842 P1.6/574842 W2.7/574842 P1.4 W2.7 P1', '[W2.7 P2 W2.7/574842 P1.2/574842] P0.6', 'P1.6 [W2.7 P1.6]', 'P1.6 [W2.7 P2 W2.7/574842 P1.6/574842]', 'P1.6 [W2.7 P2 W2.7/574842 P1.6/574842]'], caps: [[-0.2, 1.1, 0.14, 0xe9e6df], [1.1, 1.35, 0.4, 0x4a4d50]],
    }],
    bays: [{ on: [0, 2, 6.6, 13.6], y: [4, 18.2], out: 0.7, c: 0x4a4d50, glass: [2.7, 4.8, 15.2] }, { on: [0, 0, 0, 5], y: [0, 17.6], out: 0.42, c: 0x8c8f90 }],
    letters: [{ on: [0, 2, 10.1, 16.9], text: 'CANDLEWOOD', w: 5.8, h: 0.8, c: 0xf6f4ee, out: 0.75, font: SERIF }, { on: [0, 2, 10.1, 16], text: 'SUITES', w: 2.6, h: 0.5, c: 0xf6f4ee, out: 0.75, font: SERIF }],
    door: CT.way(10.1, 0),
    wide: 4,
    porch: { v: [0.2, 8.6], w: 10.4, y: 4.6, thick: 0.9, c: 0xe9e6df, post: 0x8c6a4c, posts: [1, 1] },
    dates: [[...CT.at(1.6, 6), 6.4], [...CT.at(18.6, 6), 6.6]],
    shrubs: [[...CT.at(3, 1.6), 0.7], [...CT.at(17, 1.6), 0.7], [670, 1830, 0.7], [670, 1874, 0.7]],
    folk: [[...CT.at(13.4, 2.4), CT.yaw - 0.4]],
    pylons: [{ at: [660, 1806, 0], posts: [[0, 0.5, 3, 0x8c6a4c]], boards: [[0, 3.9, 3.4, 1.9, '#5a1f2c', '#7a2438', [['CANDLEWOOD', 0.36, 0.24, '#ffffff', paper(SERIF)], ['SUITES', 0.68, 0.22, '#ffffff', paper(SERIF)]]]] }],
    size: 26,
  },
];
