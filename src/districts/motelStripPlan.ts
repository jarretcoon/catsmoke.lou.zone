// Eight motels and garden apartments on the Strip or a block or two off it, in numbers, after the map's outlines (OpenStreetMap), aerial photographs and photographs from the street: the Travelodge
// on the Boulevard, the Motel 6 on Tropicana Avenue, the Red Roof Inn on Paradise Road, the El Mirador on the Boulevard the Nirvana across from Mandalay Bay, the Diplomat's white wings round a garden, the arches of the Paradise Royale and the Howard Johnson's two long houses. The same kind of numbers as the Boulevard's (motelRowPlan.ts);
// motelRow.district.ts builds them, motelStripSigns.ts makes their signs and what only they have.
import type { Motel } from './motelRowPlan.ts';
import { front } from './motelTownPlan.ts';

const QUARTER = Math.PI / 2;
/** The Travelodge: its rooms along the yard, the lobby's side of the yard, the tiled wall on the Boulevard. */
const TS = front([890.27, -2511.31], [941.24, -2483.09]);
const TL = front([941.24, -2483.09], [944.11, -2464.38]);
export const TT = front([944.11, -2464.38], [961.32, -2455.49]);
/** The Motel 6: its office front on Tropicana Avenue, a square south of all its rooms, the roof over the drive. */
export const M6 = front([771.99, 1601.74], [737.2, 1595.88]);
const MB = front([700, 1785], [720, 1785]);
export const M6_ROOF = front([747.88, 1592.03], [735.89, 1590.14]);
/** The Red Roof Inn: the office end, the drive-through roof before it. */
export const RR = front([1829.29, 541.01], [1837.56, 570.67]);
export const RR_ROOF = front([1821.38, 554.75], [1823.87, 563.67]);

/** The El Mirador: its shops on the Boulevard, the rooms along the yard. */
export const EM = front([1417.13, -3301.14], [1428.95, -3323.01]);
export const EY = front([1403.12, -3320.6], [1363.78, -3324.2]);
/** The Nirvana: the long row on the yard, the office end, the front on the Boulevard. */
export const NR = front([42.33, 2568.44], [89.9, 2568.31]);
export const NO = front([23.57, 2576.5], [42.33, 2576.5]);
export const NW = front([23.55, 2558.73], [23.57, 2576.5]);
/** The Diplomat: its office on Paradise Road. */
export const DP = front([1622.45, -1272.4], [1622.65, -1263.28]);
/** The Paradise Royale: its lobby, seen from Paradise Road; the arches on the garden. */
export const PR = front([1840.74, 950.64], [1841.25, 916.27]);

/** The Howard Johnson: its desk in the corner of the short house, the yard west of it, the long house along the same drive. */
export const HJ = front([639.31, 1716.89], [628.47, 1716.98]);
const HJW = front([612.5, 1681.22], [612.8, 1717.22]);
const HJL = front([613.19, 1785.92], [613.66, 1917.11]);

const [NAVY, SKY] = [0x24467c, 0x3a86b8];

export const STRIP_MOTELS: readonly Motel[] = [
  {
    key: 'travelodge-strip',
    ids: ['way/364843230'],
    name: 'Travelodge',
    hint: 'a key card, coffee, a bear in a nightcap',
    at: { x: 900, z: -2512 },
    skins: [{ wall: ['#ece2c8', '#4c463a'], wash: 'rgba(255,214,150,0.30)', door: ['#2a4f8a', '#10203c'], frame: '#f4f2ea' }, { wall: ['#e0c4a0', '#4e4030'], wash: 'rgba(255,220,170,0.34)', brick: true, door: ['#24467c', '#0e1c34'], frame: '#24467c' }],
    blocks: [
      { ring: [[898.23, -2517.65], [884.85, -2566.18], [827.51, -2569.66], [810.31, -2539.21], [819.23, -2533.82], [832.61, -2559.83], [878.48, -2559.2], [890.27, -2511.31], [941.24, -2483.09], [954.5, -2487.8]], sides: 'www.ggggxw', floors: [0, 2.85], eaves: 5.7, skin: 0, over: 0.4, stairs: [[7, 20], [6, 22], [5, 18]] },
      { ring: [[941.24, -2483.09], [944.11, -2464.38], [961.32, -2455.49], [965.77, -2457.71], [974.69, -2477.06], [954.5, -2487.8]], sides: 'l..lwx', floors: [0, 3.4], eaves: 7.8, skin: 1, over: 0.05 },
    ],
    slab: NAVY, post: 0xf0ead8, rail: 'bars', iron: '#24467c', roof: 0xe6e4dc,
    door: TL.way(10.5, 0),
    sign: [936.4, -2474.6, TL.yaw],
    bands: [[0, 4, 5.4, 5.8, 0.5, NAVY], [1, 0, 7.4, 7.85, 0.12, NAVY], [1, 1, 7.4, 7.85, 0.12, NAVY], [1, 2, 7.4, 7.85, 0.12, NAVY], [1, 3, 7.4, 7.85, 0.12, NAVY], [1, 1, 0, 0.5, 0.1, NAVY]],
    // loose blue tiles over the plain ones
    piers: [[1, 1, 11.4, 0.92, 6, 0.42, 6.5, 6.9, 0.05, SKY], [1, 1, 14.6, 0.92, 4, 0.42, 6.05, 6.45, 0.05, SKY], [1, 1, 9.2, 1.84, 3, 0.42, 2.1, 2.5, 0.05, SKY], [1, 1, 11.96, 1.84, 3, 0.42, 1.2, 1.6, 0.05, SKY], [1, 1, 16.4, 0.92, 2, 0.42, 5.1, 5.5, 0.05, SKY]],
    letters: [{ on: [1, 1, 14.9, 4.3], text: '2830', w: 2.3, h: 0.7, c: NAVY, out: 0.1 }],
    boards: [{ on: [1, 1, 5.6, 5.3], w: 7.4, h: 1.9, lines: ['Travelodge'], back: '#1f3f78', ink: '#ffffff' }, { on: [1, 0, 10.5, 4.3], w: 5.4, h: 0.9, lines: ['LOBBY'], back: '#1f3f78', ink: '#ffffff' }],
    cars: [TS.cars(5, 6.6, 7, 3.1), TS.cars(28, 6.6, 2, 3.1)],
    palms: [[...TS.at(47, 5.4), 8.6], [...TS.at(26, 9.2), 9.2], [879, -2548, 8.4], [868, -2536, 9]],
    shrubs: [[...TS.at(49, 3), 0.6], [...TT.at(3, 1), 0.5], [...TT.at(9, 1), 0.55], [...TT.at(15, 1), 0.5]],
    folk: [[...TL.at(13.4, 2), TL.yaw - 0.4], [...TS.at(12, 2.6), TS.yaw + 0.5]],
  },
  {
    key: 'motel-6-tropicana',
    ids: ['way/118362767', 'way/118362762', 'way/118362765'],
    name: 'Motel 6',
    hint: 'a room with the light on',
    at: { x: 738, z: 1680 },
    skins: [{ wall: ['#f1f2ef', '#4a4c50'], wash: 'rgba(220,232,255,0.22)', door: ['#2c56a8', '#10203f'], frame: '#dfe4e4' }],
    blocks: [
      { ring: [[737.2, 1595.88], [717.62, 1600.18], [719.85, 1610.43], [735.28, 1607.21], [770.06, 1613.07], [771.99, 1601.74]], sides: 'w.w.ko', floors: [0], eaves: 4, skin: 0, over: 0.5, hip: [2.6, 1.5] },
      { ring: [[716.51, 1609.16], [702.36, 1612.24], [710.8, 1650.45], [725.55, 1650.39]], sides: '.gxw', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3, 1.2], stairs: [[1, 14]] },
      { ring: [[770.06, 1613.07], [756.21, 1610.75], [749.59, 1650.3], [763.93, 1649.5]], sides: '.wxg', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3, 1.2], stairs: [[3, 14]] },
      { ring: MB.box(10.8, 64, -134.8, -120.5), sides: 'wwww', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3, 1.2] },
      { ring: MB.box(44.2, 59, -120.5, 0), sides: '.gxw', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3, 1.2], stairs: [[1, 20]] },
      { ring: MB.box(11.2, 44.2, -101.6, -86.8), sides: 'gxg.', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3, 1.2], stairs: [[0, 14.4]] },
      { ring: MB.box(11.2, 44.2, -67.6, -52.9), sides: 'gxg.', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3, 1.2], stairs: [[0, 14.4]] },
      { ring: MB.box(11.2, 44.2, -33.6, -19), sides: 'gxg.', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3, 1.2], stairs: [[0, 14.4]] },
    ],
    slab: 0xf4f5f3, post: 0xf4f5f3, rail: 'bars', iron: '#eef1f0', roof: 0x9db4ac,
    door: M6.way(30.5, 0),
    sign: M6.way(10, 11, QUARTER),
    bands: [[0, 5, 3.3, 4, 0.52, 0x2456b0], [0, 0, 3.3, 4, 0.52, 0x2456b0]],
    boards: [{ on: [0, 5, 30.5, 2.95], w: 3.6, h: 0.6, lines: ['OFFICE'], back: '#2456b0', ink: '#ffffff' }],
    cars: [MB.cars(16, -82, 6, 3), MB.cars(16, -48, 5, 3), MB.cars(18, -14, 6, 3)],
    palms: [[...M6.at(3, 7), 9.4], [724, 1593, 8.8], [709, 1604, 8.4], [774, 1622, 9]],
    shrubs: [[...M6.at(13, 1.6), 0.8], [...M6.at(6, 1.6), 0.7], [...M6.at(21, 1.4), 0.6]],
    folk: [[...M6.at(27.4, 2), M6.yaw + 0.5], [740, 1701.6, 0.3]],
  },
  {
    key: 'red-roof-paradise',
    ids: ['relation/6139943', 'way/233786559'],
    name: 'Red Roof Inn',
    hint: 'a room, and they take pets',
    at: { x: 1886, z: 536 },
    skins: [{ wall: ['#dcc8a8', '#4a3e2c'], wash: 'rgba(255,200,140,0.32)', door: ['#7c2024', '#2a0a0c'], frame: '#8a6a4c' }],
    blocks: [
      { ring: [[1813.27, 521.65], [1842.3, 522], [1842.38, 527.42], [1872.63, 528.24], [1872.35, 522.72], [1894.26, 523.53], [1894.54, 530.17], [1930.05, 530.71], [1930.33, 540.38], [1947.8, 540.1], [1948.08, 530.98], [1976.94, 530.97], [1976.93, 514.13], [1947.8, 513.86], [1948.07, 507.23], [1930.88, 507.23], [1930.88, 513.3], [1903.97, 513.04], [1903.96, 507.24], [1871.78, 507.24], [1872.07, 512.22], [1845.16, 511.39], [1845.43, 506.42], [1813.81, 505.87]],
        sides: 'g.g.g.g.w.gwg.w.g.g.g.gw', floors: [0, 2.9], eaves: 5.8, skin: 0, over: 0.5, stairs: [[6, 14], [22, 12]] },
      { ring: [[1829.29, 541.01], [1837.56, 570.67], [1899.14, 553.66], [1894.6, 537.6], [1848.64, 551], [1845.01, 537]], sides: 'ogwgww', floors: [0, 2.9], eaves: 5.8, skin: 0, over: 0.5, stairs: [[1, 26]] },
    ],
    slab: 0xd2ba94, post: 0xc9ac82, rail: 'lattice', iron: '#8a2a2c', roof: 0xe4dfd3,
    door: RR.way(18, 0),
    sign: [1825.4, 572.4, RR.yaw + QUARTER],
    bands: [[1, 0, 5.35, 5.85, 0.52, 0xb0262c], [1, 1, 5.5, 5.85, 1.75, 0xb0262c], [0, 23, 5.4, 5.85, 0.52, 0xb0262c]],
    piers: [[1, 0, 1.2, 28, 2, 1.3, 0, 5.8, 0.3, 0x9a5a48], [0, 11, 0.8, 15.2, 2, 1.2, 0, 5.8, 0.3, 0x9a5a48]],
    boards: [{ on: [1, 0, 18, 3.2], w: 3.4, h: 0.6, lines: ['OFFICE'], back: '#b0262c', ink: '#ffffff' }],
    palms: [[1830.6, 575.4, 9], [1822.4, 548.6, 8.4], [1909, 553, 8.8]],
    shrubs: [[...RR.at(8, 1.4), 0.7], [...RR.at(11.6, 1.4), 0.6], [...RR.at(24.6, 1.4), 0.7], [1850, 569.6, 0.7]],
    folk: [[...RR.at(21.4, 2), RR.yaw - 0.4], [1880, 561, 0]],
  },
  {
    key: 'el-mirador',
    ids: ['way/364840690'],
    name: 'El Mirador Motel',
    hint: 'a room up the double stair',
    at: { x: 1396, z: -3314 },
    skins: [{ wall: ['#f1efe9', '#4a4844'], wash: 'rgba(255,220,170,0.28)', door: ['#1d1c1e', '#0c0c0e'], frame: '#2a2a2c' }],
    blocks: [
      { ring: [[1409.4, -3326.85], [1407.23, -3328.53], [1403.12, -3320.6], [1401.4, -3302.21], [1417.13, -3301.14], [1428.95, -3323.01], [1411.57, -3331.89]], sides: '..xwkk.', floors: [0], eaves: 4.1, skin: 0, over: 0.35 },
      { ring: [[1403.12, -3320.6], [1363.78, -3324.2], [1360.88, -3304.97], [1401.4, -3302.21]], sides: 'gwwx', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5, hip: [3.4, 1.6], stairs: [[0, 16]] },
    ],
    slab: 0x232325, post: 0xf0eee8, rail: 'bars', iron: '#1d1c1e', roof: 0xa8492e,
    door: EY.way(9, 0),
    sign: [1430.4, -3329.6, EM.yaw + QUARTER],
    bands: [[0, 4, 3.3, 4.1, 0.5, 0xeceae4], [0, 5, 3.3, 4.1, 0.5, 0xeceae4], [0, 4, 0, 0.5, 0.06, 0x2a2a2c], [0, 5, 0, 0.5, 0.06, 0x2a2a2c]],
    letters: [{ on: [0, 4, 12.4, 3.7], text: 'TATTOOS', w: 4.2, h: 0.56, c: 0xb4242a, out: 0.52 }],
    boards: [{ on: [1, 0, 9, 2.95], w: 3.4, h: 0.6, lines: ['EL MIRADOR'], back: '#f1efe9', ink: '#5a2a1c' }],
    cars: [EY.cars(26, 6, 4, 3)],
    palms: [[1397.6, -3328.2, 9.4], [1361.4, -3328.6, 8.8]],
    hedges: [[EY.at(4.6, 1.2), EY.at(7, 1.2)], [EY.at(11, 1.2), EY.at(13.4, 1.2)]],
    folk: [[...EM.at(6, 1.6), EM.yaw - 0.5], [...EY.at(20, 3.2), EY.yaw]],
  },
  {
    key: 'nirvana',
    ids: ['way/364846548', 'way/1424222039'],
    name: 'Nirvana Hotel',
    hint: 'a white room, breakfast served',
    at: { x: 56, z: 2562 },
    skins: [{ wall: ['#f4f4f2', '#4a4c4e'], wash: 'rgba(255,226,180,0.32)', door: ['#f7f7f5', '#4c4c4a'], frame: '#1f2022' }],
    blocks: [
      { ring: NR.box(-20, 13.6, -21.38, -9), sides: 'xgww', floors: [0, 2.9], eaves: 5.8, skin: 0, over: 0.2 },
      { ring: NR.box(0, 47.57, -8.94, 0), sides: 'dwwx', floors: [0], eaves: 2.9, skin: 0, over: 1.3 },
      { ring: [[23.57, 2558.73], [23.57, 2576.5], [42.33, 2576.5], [42.33, 2558.73]], sides: 'ookx', floors: [0], eaves: 3.5, skin: 0, over: 0.4 },
    ],
    slab: 0x8d9092, post: 0xf4f4f2, rail: 'bars', iron: '#1f2022', roof: 0xb9bab6,
    door: NO.way(13, 0),
    sign: [19.4, 2566.6, NW.yaw + QUARTER],
    bands: [[2, 0, 3.2, 3.6, 0.42, 0x1f2022], [2, 1, 3.2, 3.6, 0.42, 0x1f2022]],
    boards: [{ on: [2, 0, 8.8, 2.55], w: 5.2, h: 0.62, lines: ['SHISHLIK GRILL'], back: '#1f2022', ink: '#ffffff' }],
    cars: [NR.cars(13, 5.4, 9, 3.1)],
    palms: [[93, 2563, 9], [20, 2549, 8.6]],
    shrubs: [[...NW.at(3, 1), 0.6], [...NW.at(14, 1), 0.6], [92.6, 2568, 0.8]],
    folk: [[...NO.at(8, 1.8), NO.yaw + 0.4], [...NR.at(30, 1.9), NR.yaw]],
  },
  {
    key: 'diplomat',
    ids: ['relation/4646933', 'way/331241971', 'way/331241965'],
    name: 'The Diplomat',
    hint: 'a white room on a garden',
    at: { x: 1687, z: -1268 },
    skins: [{ wall: ['#f3f1ea', '#4c4a45'], wash: 'rgba(255,216,160,0.3)', door: ['#e8e4d8', '#4a463c'], frame: '#26272a' }],
    // four wings bent inwards round the garden; a way through beside the office, as the seam in the roof has it
    blocks: [
      { ring: [[1687.35, -1297.98], [1619.59, -1309.19], [1626.3, -1275], [1638.7, -1275], [1638.05, -1278.71], [1634.8, -1294.33], [1686.44, -1285.73]], sides: 'ww..ggx', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.6, stairs: [[5, 34]] },
      { ring: [[1626.5, -1272.4], [1622.45, -1272.4], [1622.65, -1263.28], [1625.71, -1264.22], [1619.98, -1225.97], [1687.65, -1238.54], [1685.09, -1250.46], [1649.79, -1242.75], [1634.54, -1239.42], [1638.06, -1256.38], [1639.6, -1269], [1639.2, -1272.4]], sides: '.o.wwxggggg.', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.6, stairs: [[6, 12]] },
      { ring: [[1687.65, -1238.54], [1742.42, -1229.66], [1753.5, -1231.19], [1748.53, -1261.83], [1737.54, -1266.89], [1739.71, -1241.05], [1685.09, -1250.46]], sides: 'wwwxggx', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.6, stairs: [[5, 30]] },
      { ring: [[1748.53, -1261.83], [1755.22, -1299.32], [1752.73, -1311.13], [1687.35, -1297.98], [1686.44, -1285.73], [1744.29, -1297.31], [1737.54, -1266.89]], sides: 'wwwxggx', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.6, stairs: [[4, 20]] },
      { ring: [[1645.56, -1257.83], [1673.28, -1258.6], [1672.7, -1279.16], [1644.98, -1278.39]], sides: 'dwdw', floors: [0], eaves: 2.9, skin: 0, over: 0.9 },
      { ring: [[1707.91, -1258.79], [1730.35, -1258.79], [1730.35, -1278.99], [1707.91, -1278.98]], sides: 'dwdw', floors: [0], eaves: 2.9, skin: 0, over: 0.9 },
    ],
    slab: 0x232427, post: 0x2a2b2e, rail: 'lines', iron: '#1d1e20', roof: 0xc4c4be,
    door: DP.way(4.6, 0),
    sign: [1622.5, -1280.4, DP.yaw + QUARTER],
    boards: [{ on: [1, 1, 4.6, 2.95], w: 3.2, h: 0.6, lines: ['THE DIPLOMAT'], back: '#1d1e20', ink: '#f6f2e6' }],
    lawns: [[[1642, -1290], [1684, -1283.2], [1730, -1292.4], [1734, -1268], [1734.6, -1244.6], [1685, -1253.6], [1642, -1244.4], [1643.4, -1268]]],
    hedges: [[DP.at(-0.4, 0.9), DP.at(2.6, 0.9)], [DP.at(6.8, 0.9), DP.at(9, 0.9)]],
    palms: [[1678, -1284, 11], [1700, -1284.4, 10.4], [1690, -1255, 11.4], [1731, -1286, 10]],
    shrubs: [[1652, -1283, 0.8], [1664, -1282.6, 0.9], [1714, -1284, 0.8], [1722, -1283.6, 0.9], [1652, -1253.4, 0.8], [1716, -1253.6, 0.9], [1702, -1262, 0.8], [1702, -1275, 0.8]],
    folk: [[...DP.at(7, 2), DP.yaw - 0.5], [1694, -1279, 0.6], [1668, -1254.4, 2.4]],
  },
  {
    key: 'paradise-royale',
    ids: ['way/1243659006', 'way/1243659007', 'way/1243659009'],
    name: 'Paradise Royale',
    hint: 'a studio under the arches',
    at: { x: 1768, z: 936 },
    skins: [
      { wall: ['#d9cdb4', '#48402f'], wash: 'rgba(255,206,150,0.32)', door: ['#55606a', '#1c2228'], frame: '#4a525a' },
      { wall: ['#33363b', '#141518'], wash: 'rgba(255,206,150,0.2)', door: ['#c9b48a', '#4a3e2a'], frame: '#c9bda2' },
    ],
    blocks: [
      { ring: [[1840.74, 950.64], [1841.25, 916.27], [1792.47, 915.55], [1792.21, 933.82], [1816.83, 934.18], [1817.08, 950.29]], sides: 'o..xx.', floors: [0], eaves: 8.4, skin: 1, over: 0.2 },
      { ring: [[1686.85, 937.56], [1686.63, 952.71], [1739.27, 953.47], [1739.32, 949.63], [1768.54, 950.06], [1768.44, 956.79], [1816.97, 957.51], [1816.78, 937.9], [1766.55, 937.17], [1766.54, 938.73]], sides: '.g.g.gxg.g', floors: [0, 2.8, 5.6], eaves: 8.4, skin: 0, over: 0.5, arched: [2], stairs: [[1, 24.5], [9, 34], [7, 20], [5, 20.5]] },
      { ring: [[1699.59, 908], [1699.39, 921.1], [1788.01, 922.48], [1788.21, 909.38]], sides: '.g.g', floors: [0, 2.8, 5.6], eaves: 8.4, skin: 0, over: 0.5, arched: [2], stairs: [[1, 40.5], [3, 40.5]] },
      { ring: [[1810.28, 963.69], [1810.12, 971.26], [1880.13, 972.63], [1880.35, 961.81], [1827.37, 960.78], [1827.29, 964.02]], sides: '.w.g.w', floors: [0, 2.8, 5.6], eaves: 8.4, skin: 0, over: 0.5, arched: [2], stairs: [[3, 24.5]] },
    ],
    slab: 0x4c5a66, post: 0xd9cdb4, rail: 'bars', iron: '#4c5a66', roof: 0xcfcbc0,
    door: PR.way(21.4, 0),
    sign: [1877, 926, PR.yaw + 0.5],
    piers: [[0, 0, 1, 2.3, 8, 0.7, 0, 8.4, 0.36, 0xe4d9c0], [0, 0, 25.4, 2.3, 4, 0.7, 0, 8.4, 0.36, 0xe4d9c0], [0, 0, 18.7, 2.3, 3, 0.7, 4.6, 8.4, 0.36, 0xe4d9c0], [0, 1, 1.2, 2.6, 18, 0.7, 0, 8.4, 0.36, 0xe4d9c0], [0, 5, 1, 2.6, 9, 0.7, 0, 8.4, 0.36, 0xe4d9c0]],
    canopies: [{ on: [0, 0, 17.6, 25.2], y: 4.7, thick: 0.5, out: 7.4, c: 0x6a5a4c, posts: 2 }],
    boards: [{ on: [0, 0, 21.4, 3.2], w: 3.4, h: 0.6, lines: ['LEASING'], back: '#3f5a50', ink: '#f6f2e6' }],
    lawns: [[[1702, 924.6], [1737, 925.2], [1737, 935.4], [1702, 934.8]], [[1758, 925.4], [1787, 925.8], [1787, 935], [1758, 934.8]]],
    palms: [[1868, 918, 12], [1872.4, 922, 13], [1866, 926, 11.6], [1871, 931, 12.4], [1864.6, 934, 11], [1712, 930, 11], [1764, 930, 11.6], [1782, 930.6, 10.8]],
    cacti: [[1874, 934, 2.2], [1862, 929.6, 1.8]],
    shrubs: [[1870, 926.6, 0.7], [1868, 938, 0.8], [1874.4, 929, 0.7], [1863, 922, 0.6], [1720, 926.6, 0.8], [1730, 933.4, 0.8], [1772, 927.4, 0.8]],
    folk: [[...PR.at(16, 2.4), PR.yaw - 0.4], [1744, 936, 0.2]],
  },
  {
    key: 'howard-johnson',
    ids: ['relation/6138881'],
    name: 'Howard Johnson',
    hint: 'a room with a blue door',
    at: { x: 621, z: 1800 },
    skins: [{ wall: ['#f0eee8', '#4a4945'], wash: 'rgba(255,216,160,0.3)', door: ['#24407c', '#0e1a34'], frame: '#e4e6e6' }],
    // the short house with the desk toward the avenue, the long one behind it
    blocks: [
      { ring: [[603.09, 1732.76], [639.45, 1732.45], [639.31, 1716.89], [628.47, 1716.98], [628.17, 1681.09], [612.5, 1681.22], [612.8, 1717.22], [602.96, 1717.3]], sides: 'g.og.gw.', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.9, hip: [5.4, 1.9], stairs: [[0, 14], [3, 22], [5, 22]] },
      { ring: [[629.63, 1916.91], [629.19, 1785.8], [639.2, 1785.72], [639.08, 1770.16], [603.36, 1770.44], [603.48, 1786], [613.19, 1785.92], [613.66, 1917.11], [603.81, 1917.11], [603.93, 1932.58], [640.32, 1932.3], [640.2, 1916.83]], sides: 'gw.w.wgw.w.w', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.9, hip: [5.4, 1.9], stairs: [[0, 60], [6, 60]] },
    ],
    slab: 0xb9502e, post: 0xf4f4f0, rail: 'bars', iron: '#f2f3f1', roof: 0xb58a62,
    door: HJ.way(3, 0),
    sign: [622, 1674.6, Math.PI],
    bands: [[0, 0, 5.3, 5.62, 0.92, 0xc05a34], [0, 1, 5.3, 5.62, 0.92, 0xc05a34], [0, 2, 5.3, 5.62, 0.92, 0xc05a34], [0, 3, 5.3, 5.62, 0.92, 0xc05a34], [0, 4, 5.3, 5.62, 0.92, 0xc05a34], [0, 5, 5.3, 5.62, 0.92, 0xc05a34], [1, 0, 5.3, 5.62, 0.92, 0xc05a34], [1, 2, 5.3, 5.62, 0.92, 0xc05a34], [1, 3, 5.3, 5.62, 0.92, 0xc05a34], [1, 4, 5.3, 5.62, 0.92, 0xc05a34], [1, 6, 5.3, 5.62, 0.92, 0xc05a34]],
    boards: [{ on: [0, 2, 5.4, 3], w: 9.6, h: 1.05, lines: ['Howard Johnson'], back: '#1f55b0', ink: '#ffffff' }, { on: [1, 3, 25.4, 2.9], w: 13, h: 2, lines: ['HOWARD JOHNSON'], back: '#2a68b4', ink: '#ffffff' }],
    cars: [HJW.cars(3.4, 3.7, 6, 2.8), HJL.cars(9, 3.6, 9, 2.9), HJL.cars(82, 3.6, 9, 2.9)],
    palms: [[616, 1674, 9], [631, 1674.6, 9.6], [607.6, 1767, 8.4], [633, 1766.8, 9.2], [608, 1936, 9]],
    shrubs: [[614, 1676.4, 0.8], [618.6, 1677, 0.7], [626, 1677, 0.8], [612, 1767.6, 0.7], [628, 1767.4, 0.8]],
    folk: [[...HJ.at(6.4, 2.2), HJ.yaw - 0.5], [...HJL.at(40, 3), HJL.yaw + 0.4]],
  },
];
