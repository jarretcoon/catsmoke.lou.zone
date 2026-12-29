// Five more houses in numbers, after the map's outlines (OpenStreetMap), aerial photographs and photographs from the street: round Fremont Street the El Cortez Cabana
// Suites, The Venue and 11th Street Records; a block or two off the Strip the two Wyndham towers, the Grand Desert round its pools and the bent Desert Blue. How they
// are written down: innPlan.ts; what only they have (the Venue's stone front, the records' black board, the arcade, the blue fin): innTownExtras.ts.
import type { Inn, Mass } from './innPlan.ts';
import type { P } from './motelRowPlan.ts';
import { front } from './motelTownPlan.ts';
import { SANS, SERIF } from './placeKit.ts';

const wash = 'rgba(255,214,150,0.24)';
const long = (a: P, c: P): number => Math.hypot(c[0] - a[0], c[1] - a[1]);
const each = (ring: readonly P[], f: (l: number, i: number) => string): string[] => ring.map((p, i) => f(long(p, ring[(i + 1) % ring.length]), i));

/** The Cabana Suites: Ogden Avenue, and the end with the name down its corner. */
export const CB = front([3108.11, -6088.91], [3144.93, -6070.4]);
export const CBW = front([3113.83, -6100.99], [3108.11, -6088.91]);
/** Its balconies hang in a field this far in, from here to here along Ogden Avenue. */
export const FIELD = [9, 36.4, 1.3] as const;
export const TEAL = 0x46b0b8;
/** The Venue on Fremont Street, and its side on 8th Street. */
export const VN = front([3144.62, -5905.36], [3179.5, -5888.12]);
export const VS = front([3182.92, -5889.53], [3202.46, -5927.72]);
/** 11th Street Records, its shop window on Fremont Street. */
export const ES = front([3458.09, -5710.59], [3443.06, -5718.13]);

/** The Element and the AC Hotel in one house on Symphony Park: the back wall of its drive, from the north; the end of the north wing it meets. */
export const EL = front([1722.23, -6082.77], [1706.17, -6052.84]);
export const EA = front([1714.21, -6087.22], [1722.23, -6082.77]);
const [SLATE, CHALK, COAL, WOOD] = ['5c6670', 'e6e6e8', '3a424a', 0xb07a42];
const DARK = `P1/${SLATE} [W1.8/${SLATE} P1.1/${COAL} P1.1/${SLATE}] P0.4/${SLATE}`;
const PALE = `P0.9/${CHALK} [W1.7/${CHALK} P1.1/${COAL} P1.5/${CHALK}] P0.2/${CHALK}`;
const eaves = [[0, 0.5, 1.9, WOOD], [0.5, 0.75, 1.95, 0xe8e6e0]] as const;

/** The Renaissance: the wall to the north, the cut corner its drum of glass stands in; what it holds on: from, to, how far it bulges, its foot and its top. */
export const RN = front([1701.81, -1412.69], [1641.81, -1413.75]);
export const RC = front([1641.81, -1413.75], [1628.1, -1399.83]);
export const DRUM = [0.5, 19, 4.2, 7.4, 44.8] as const;
const [MILK, CLAYEY] = ['e2e0dc', 'a5775c'];
const PAIRS = `P1/${MILK} [W2/${CLAYEY} P1/${CLAYEY} W2/${CLAYEY} P1/${MILK}]`;
/** Blair House's middle, where its red awning is. */
export const BH = front([1033, -1663.58], [1052.91, -1664.26]);
const PORCHES = 'P0.6/e9e8e6 [B3.5/d3d2d0 P0.55/e9e8e6]';
const PEACH = 0xd8a27c;

/** The Grand Desert's outer corner, cut off, with the drive before it. */
export const GD = front([1019.89, 802.1], [990.41, 830.97]);
const OCHRE = 'e8c284';
const PANES = `P1.7/${OCHRE} [W1.9/${OCHRE} P1.9/${OCHRE}] P0.6/${OCHRE}`;
/** A corner of the Grand Desert that comes forward and stands higher under a roof of its own. */
const pavilion = (x: number, z: number, w: number, d: number): Mass => ({
  ring: [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]], foot: 4.2, floor: 3, top: 46.2, low: 'wwww', skin: 0,
  walls: `P2.4/${OCHRE} [W1.9/${OCHRE} P1.9/${OCHRE}] P0.6/${OCHRE}`, caps: [[-33.2, -32.7, 0.24, 0xf4e6c8], [-0.5, 0.3, 1.2, 0xf6ecd6]], hip: [Math.min(w, d) / 2 - 0.4, 2.8, 0xb4694e], clean: true,
});

/** The Desert Blue's bent tower, and the low hall inside the bend. */
const BLUE: readonly P[] = [
  [-1034.78, -822.85], [-1024.16, -821.4], [-1013.05, -818.4], [-1002, -814.2], [-991.4, -808.6], [-981.3, -801.32], [-973.33, -794.04], [-967.18, -786.72], [-964.64, -788.7], [-948.58, -802.16], [-956.91, -812.37], [-967.29, -822.59],
  [-980.81, -831.37], [-996.14, -838.47], [-1009.66, -842.44], [-1034.17, -844.12],
];
export const DB = front([-1002, -814.2], [-991.4, -808.6]);
/** The flat roof over the drive before it: its outline, its outer edge. */
export const ROOF: readonly P[] = [[-1013.6, -817], [-1014.51, -808.94], [-1016.19, -800.06], [-992.28, -788.17], [-986.85, -794.68], [-982, -801], [-991.4, -807.6], [-1002, -813.2]];
export const DBF = front([-1016.19, -800.06], [-992.28, -788.17]);
const [BONE, CLAY] = ['e6dccb', 'a8644c'];
const small = (c: string) => each(BLUE, (l) => (l < 5 ? `P1/${c}` : `P1/${c} [W1.9/${c} P1.5/${c}] P0.2/${c}`));

export const TOWN_PLACES: readonly Inn[] = [
  {
    key: 'cabana-suites',
    ids: ['way/207127678'],
    name: 'El Cortez Cabana Suites',
    zone: 'Ogden Avenue',
    at: { x: 3129, z: -6086 },
    paint: { wall: '#ffffff', glass: [46, 60, 68], frame: '#d8e6e4' },
    pier: 0xe2dccd,
    slab: TEAL,
    rail: 0x9adfe0,
    deep: 1.15,
    skins: [{ wall: ['#46b0b8', '#1a4a52'], wash, door: ['#e8e4d6', '#4a4638'], frame: '#d8e6e4' }],
    blocks: [
      {
        ring: [CB.at(0, 0), CB.at(FIELD[0], 0), CB.at(FIELD[0], -FIELD[2]), CB.at(FIELD[1], -FIELD[2]), CB.at(FIELD[1], 0), [3144.93, -6070.4], [3151.09, -6082.76], [3113.83, -6100.99]],
        foot: 3.2, floor: 2.9, top: 14.8, low: '..d..ww.', roof: 0xeceae4,
        walls: ['P3.2 W1.5 P0.8 W1.5 P2', 'P1/46b0b8', '[B3.8/46b0b8 P0.75/46b0b8]', 'P1/46b0b8', 'P1.4 P3.4/46b0b8', 'P2/46b0b8 [W1.9/46b0b8 P2.3/46b0b8]', 'P2/46b0b8 [W1.9/46b0b8 P2.3/46b0b8]', 'P4.6/46b0b8 W1.4/46b0b8 P7.4'], caps: [[-0.1, 0.85, 0.36, 0xe2dccd]],
      },
      { ring: [CBW.at(0.05, 0.05), CBW.at(4.6, 0.05), CBW.at(4.6, -5.4), CBW.at(0.05, -5.4)], from: 14.8, foot: 14.8, floor: 1.9, top: 16.7, walls: 'P1/46b0b8', clean: true, caps: [[-0.1, 0.12, 0.36, TEAL]] },
    ],
    // brown stone round the corner at the foot
    bands: [[0, 0, 0, 3.05, 0.38, 0x4a3a30], [0, 7, 0, 3.05, 0.38, 0x4a3a30, 9.9, 13.4], [0, 7, 0, 3.05, 0.38, 0x4a3a30, 4.7, 6.3]],
    door: CBW.way(8.1, 0),
    wide: 2.6,
    canopies: [{ on: [0, 7, 4.7, 13.4], y: 3.05, thick: 0.3, out: 1.1, c: 0xe2dccd }],
    palms: [[...CB.at(8.4, 1.9), 9.6], [...CB.at(13.6, 1.8), 12.4], [...CB.at(16.8, 1.9), 11.6], [...CB.at(22, 1.8), 12.8], [...CB.at(30.6, 1.8), 8.4], [...CB.at(36.8, 1.9), 11.8]],
    shrubs: [[...CBW.at(6, 1.4), 0.6], [...CBW.at(10.6, 1.3), 0.7]],
    folk: [[...CBW.at(9.9, 2.2), CBW.yaw - 0.6]],
    menu: 'cabana-suites',
    hint: 'a green tile bath and a key',
    size: 18,
  },
  {
    key: 'the-venue',
    ids: ['way/755562454'],
    name: 'The Venue',
    at: { x: 3172, z: -5914 },
    paint: { wall: '#ffffff', glass: [40, 46, 52], frame: '#2c2a28' },
    pier: 0xe0cfae,
    skins: [{ wall: ['#e0cfae', '#4a3f2c'], wash, base: [0.6, '#c9b48c', '#3c321f'], door: ['#2c2a28', '#0e0d0c'], frame: '#2c2a28' }],
    blocks: [{ ring: [[3144.62, -5905.36], [3163.09, -5896.23], [3179.5, -5888.12], [3181.48, -5888.12], [3182.92, -5889.53], [3202.46, -5927.72], [3165.13, -5945.98]], foot: 10.2, floor: 1, top: 10.2, low: '.......', walls: 'P1', caps: [[-0.35, 0.25, 0.55, 0xf0e6d0]], roof: 0xeae6dc }],
    door: VN.way(21.8, 1.12),
    wide: 3.4,
    leafy: [[...VN.at(12.6, 3.4), 4.6], [...VN.at(30.6, 3.4), 4.4]],
    shrubs: [[...VS.at(8, 1.2), 0.6], [...VS.at(20, 1.2), 0.6]],
    folk: [[...VN.at(18.6, 3.4), VN.yaw + 0.7], [...VN.at(19.6, 3.9), VN.yaw - 2.4], [...VN.at(26.6, 3.2), VN.yaw]],
    menu: 'the-venue',
    hint: 'a bar upstairs, a ballroom down',
    size: 20,
  },
  {
    key: 'eleventh-street-records',
    ids: ['way/357091295'],
    name: '11th Street Records',
    at: { x: 3444, z: -5701 },
    paint: { wall: '#ffffff', glass: [54, 62, 70], frame: '#e9e9e6' },
    pier: 0xd9d9d6,
    skins: [{ wall: ['#d9d9d6', '#44454a'], wash: 'rgba(255,224,170,0.24)', brick: true, base: [0.55, '#2b2c30', '#141518'], door: ['#2b2c30', '#101114'], frame: '#e9e9e6' }],
    blocks: [{ ring: [[3443.06, -5718.13], [3429.87, -5692.07], [3444.89, -5684.53], [3458.09, -5710.59]], foot: 4.3, floor: 1, top: 4.3, low: '...x', walls: 'P1', caps: [[-0.12, 0.05, 0.1, 0x2b2c30]], roof: 0xd8d8d4 }],
    door: ES.way(8.9, 0.1),
    wide: 1.3,
    ownDoor: true,
    leafy: [[...ES.at(-3.4, 3), 5], [...ES.at(20.6, 3), 5.4]],
    folk: [[...ES.at(6.6, 2.6), ES.yaw + 2.8], [...ES.at(12.4, 2.2), ES.yaw - 0.4]],
    menu: 'eleventh-street-records',
    hint: 'records, new and scratched',
    size: 10,
  },
  {
    key: 'element-symphony-park',
    ids: ['relation/20155511'],
    name: 'Element and AC Hotel Symphony Park',
    zone: 'Symphony Park',
    at: { x: 1740, z: -6066 },
    paint: { wall: '#ffffff', glass: [74, 96, 104], frame: '#2c3238' },
    pier: 0x5c6670,
    skins: [{ wall: ['#b59a78', '#46382a'], wash: 'rgba(255,206,130,0.34)', brick: true, door: ['#23272b', '#0d0f11'], frame: '#23272b' }, { wall: ['#4c5660', '#1c2126'], wash, door: ['#23272b', '#0d0f11'], frame: '#23272b' }],
    blocks: [
      // the south and the east side round the court, the north side with the wall behind the drive, and a wing at each end of that wall
      { ring: [[1707.41, -6036.1], [1743.13, -6017.1], [1768.12, -6003.8], [1787.25, -6039.7], [1785.88, -6040.45], [1792.86, -6053.65], [1797.49, -6051.26], [1803.05, -6061.96], [1800.29, -6063.41], [1774.21, -6054.03], [1759.29, -6025.84], [1720.22, -6046.55]], foot: 5.2, floor: 3.1, top: 20.7, low: 'kkkwkkk.x..x', skin: 1, walls: DARK, caps: [[-0.2, 0.9, 0.34, 0x5c6670]], roof: 0xe4e4e0 },
      { ring: [[1800.29, -6063.41], [1743.28, -6093.45], [1740.59, -6088.29], [1739.06, -6089.13], [1741.15, -6092.82], [1735, -6095.92], [1722.23, -6082.77], [1706.17, -6052.84], [1707.41, -6036.1], [1720.22, -6046.55], [1725.47, -6056.77], [1724.92, -6057.13], [1735.32, -6076.27], [1743.05, -6072.27], [1742.16, -6070.79], [1774.21, -6054.03]], foot: 5.2, floor: 3.1, top: 20.7, low: 'k....xlxx......x', walls: [DARK, 'P1/5c6670', 'P1/5c6670', 'P1/5c6670', 'P1/5c6670', 'P1/5c6670', `P2/${SLATE} [W1.8/${SLATE} P1.6/${SLATE}] P0.6/${SLATE}`, 'P1/5c6670', 'P1/5c6670', DARK, DARK, DARK, DARK, DARK, DARK, DARK], caps: [[-0.2, 0.9, 0.34, 0x5c6670]], roof: 0xe4e4e0 },
      { ring: [[1735, -6095.92], [1742.28, -6117.63], [1736.26, -6119.57], [1727.96, -6122.51], [1720.62, -6101.34], [1719.28, -6101.83], [1714.21, -6087.22], [1722.23, -6082.77]], foot: 5.2, floor: 3.1, top: 20.7, low: 'kkkk.kwx', skin: 1, walls: [PALE, PALE, PALE, PALE, 'P1/e6e6e8', PALE, 'P1/e6e6e8', 'P1/5c6670'], caps: eaves, roof: 0xe4e4e0 },
      { ring: [[1706.17, -6052.84], [1701.06, -6055.62], [1689.66, -6035.21], [1688.92, -6033.89], [1702.49, -6026.88], [1703.25, -6028.31], [1707.41, -6036.1]], foot: 5.2, floor: 3.1, top: 20.7, low: 'll.ll.x', walls: [PALE, PALE, 'P1/e6e6e8', PALE, 'P1/e6e6e8', PALE, 'P1/5c6670'], caps: eaves, roof: 0xe4e4e0 },
      // the roof of the ground floor in the court
      { ring: [[1774.21, -6054.03], [1742.16, -6070.79], [1743.05, -6072.27], [1735.32, -6076.27], [1724.92, -6057.13], [1725.47, -6056.77], [1720.22, -6046.55], [1759.29, -6025.84]], foot: 5.2, floor: 1, top: 5.2, low: 'xxxxxxxx', walls: 'P1', roof: 0xd9cdb8 },
    ],
    glow: [[2, 5, 20.3, 0xffa040], [2, 3, 20.3, 0xffa040], [3, 1, 20.3, 0xffa040], [3, 3, 20.3, 0xffa040]],
    door: EL.way(15.4, 0),
    wide: 4.4,
    dates: [[1688.8, -6050.4, 8.4], [1685.6, -6044, 8.8], [1699.2, -6088.4, 8.6], [1705.6, -6100.4, 9], [1712, -6112.6, 8.4]],
    palms: [[1764, -6096, 7.6], [1757, -6106.6, 8]],
    shrubs: [[1690.6, -6048, 0.6], [1687.6, -6041.6, 0.7], [1700.8, -6091, 0.7], [1703.6, -6096.4, 0.6]],
    folk: [[...EL.at(12, 3), EL.yaw - 0.5], [...EL.at(21, 2.6), EL.yaw + 0.8]],
    menu: 'element-symphony-park',
    hint: 'one house, two hotels, one bar',
    size: 34,
  },
  {
    key: 'renaissance',
    ids: ['relation/19484714'],
    name: 'Renaissance Las Vegas Hotel',
    zone: 'Paradise Road',
    at: { x: 1665, z: -1378 },
    paint: { wall: '#ffffff', glass: [46, 54, 70], frame: '#3a3e46' },
    pier: 0xe2e0dc,
    skins: [{ wall: ['#b09a80', '#40352a'], wash: 'rgba(255,212,140,0.34)', brick: true, door: ['#2a2826', '#0f0e0d'], frame: '#3a3632' }],
    blocks: [
      {
        ring: [[1701.81, -1412.69], [1641.81, -1413.75], [1628.1, -1399.83], [1628.13, -1341.52], [1647.7, -1341.5], [1647.8, -1392.1], [1649.67, -1394.06], [1696.07, -1393.91], [1696.15, -1402.28], [1701.7, -1402.27]],
        foot: 7.4, floor: 3.05, top: 44, low: 'lllw.w.w..', walls: [PAIRS, 'P1/e2e0dc', PAIRS, PAIRS, PAIRS, 'P1/e2e0dc', PAIRS, 'P1/e2e0dc', 'P1/e2e0dc', 'P1/a5775c'], caps: [[-0.5, 1, 0.34, 0xe2e0dc]], roof: 0xe2e0da,
      },
      { ring: [[1662.7, -1338.9], [1696.28, -1338.9], [1696.07, -1393.9], [1662.71, -1393.9]], foot: 8, floor: 1, top: 8, low: 'w.xw', walls: 'P1', caps: [[-0.4, 0.6, 0.3, 0xe2e0dc]], roof: 0xd9cfbc },
      { ring: [[1634.07, -1338.9], [1662.7, -1338.9], [1662.74, -1353.7], [1647.75, -1353.64], [1647.7, -1341.5], [1634.07, -1341.5]], foot: 7.4, floor: 1, top: 7.4, low: 'wxwxx.', walls: 'P1', caps: [[-0.4, 0.5, 0.3, 0xe2e0dc]], roof: 0xd9cfbc, clean: true },
    ],
    // white belts between every two floors, a white roof that runs round the foot of it
    bands: [...[0, 2, 3, 4, 6].flatMap((side) => [13.2, 19.3, 25.4, 31.5, 37.6].map((y) => [0, side, y, y + 0.66, 0.36, 0xe2e0dc] as const)), ...[0, 1, 2].map((side) => [0, side, 5.9, 6.7, 2.4, 0xe9e7e2] as const)],
    bays: [{ on: [0, 1, DRUM[0], DRUM[1]], y: [DRUM[3], DRUM[4]], out: DRUM[2], c: 0xb9bcc2, drum: 3.05 }],
    letters: [{ on: [0, 0, 46.6, 6.3], text: 'RENAISSANCE', w: 5, h: 0.5, c: 0x74492c, out: 2.44 }],
    door: RN.way(47, 0),
    wide: 4.4,
    dates: [[1690, -1420, 9.4], [1678, -1420.4, 10], [1666, -1420, 9.6], [1645.4, -1421, 10.4], [1636, -1416, 9.8], [1623, -1396, 9.6], [1622.6, -1384, 10], [1622.8, -1372, 9.4], [1622.6, -1360, 9.8]],
    shrubs: [[1684, -1418.6, 0.8], [1672, -1418.8, 0.7], [1625, -1390, 0.8], [1625, -1378, 0.7], [1625, -1366, 0.8]],
    folk: [[...RN.at(43.4, 2.8), RN.yaw + 0.5]],
    menu: 'renaissance',
    hint: 'convention badges and strong coffee',
    size: 26,
  },
  {
    key: 'blair-house',
    ids: ['relation/4649048'],
    name: 'Blair House Suites',
    zone: 'East Desert Inn Road',
    at: { x: 1042, z: -1692 },
    paint: { wall: '#ffffff', glass: [62, 72, 80], frame: '#4a4d50' },
    pier: 0xe9e8e6,
    slab: 0xf0efec,
    rail: 0x55585c,
    deep: 1.3,
    skins: [{ wall: ['#dddcda', '#48484c'], wash, base: [0.5, '#a9a29a', '#3a3632'], door: ['#54585c', '#1c1e20'], frame: '#f0efec' }],
    blocks: [
      { ring: [[996.56, -1663.63], [1017.15, -1664.34], [1014.98, -1717.64], [1014.71, -1725.38], [994.44, -1724.68]], foot: 2.95, floor: 2.9, top: 8.75, low: 'ww..w', walls: PORCHES, caps: [[-0.1, 0.16, 0.5, 0xf0efec]], hip: [7, 2.9, PEACH], roof: 0xcfccc6 },
      { ring: [[1068.47, -1663.52], [1088.67, -1664.22], [1086.55, -1725.47], [1065.38, -1724.75], [1068.22, -1670.73]], foot: 2.95, floor: 2.9, top: 8.75, low: 'ww.w.', walls: PORCHES, caps: [[-0.1, 0.16, 0.5, 0xf0efec]], hip: [7, 2.9, PEACH], roof: 0xcfccc6 },
      { ring: [[1016.97, -1669.61], [1068.22, -1670.73], [1067.4, -1690.4], [1016, -1688]], foot: 2.95, floor: 2.9, top: 8.75, low: 'wxwx', walls: PORCHES, caps: [[-0.1, 0.16, 0.5, 0xf0efec]], hip: [6.6, 2.7, PEACH], roof: 0xcfccc6 },
      { ring: [[1016, -1697.4], [1067, -1699.9], [1065.56, -1719.37], [1014.98, -1717.64]], foot: 2.95, floor: 2.9, top: 8.75, low: 'wxwx', walls: PORCHES, caps: [[-0.1, 0.16, 0.5, 0xf0efec]], hip: [6.6, 2.7, PEACH], roof: 0xcfccc6 },
      { ring: [[1033, -1663.58], [1052.91, -1664.26], [1052.5, -1676], [1032.6, -1675.6]], foot: 3.3, floor: 2.9, top: 9.1, low: 'lwxw', walls: ['P1 W2 P1.2 W1.6 P1.6 [W2.4 P1.6] W1.6 P1.2 W2 P0.9', 'P1.4 W1.6 P1', 'P1', 'P1.4 W1.6 P1'], caps: [[-0.2, 0.2, 0.55, 0xf0efec]], hip: [5.4, 2.6, PEACH], roof: 0xcfccc6, clean: true },
      { ring: [[1039.4, -1665.2], [1046.4, -1665.4], [1046.2, -1672.4], [1039.2, -1672.2]], from: 9.1, foot: 9.1, floor: 3, top: 12.1, walls: ['P1.2 W1.6 P1.2 W1.6 P1.2', 'P1', 'P1', 'P1'], caps: [[-0.1, 0.16, 0.5, 0xf0efec]], hip: [3.2, 2.2, PEACH], clean: true },
    ],
    door: BH.way(9.96, 0),
    wide: 3.6,
    cars: [[1000.4, -1658.4, 2.9, 0, 12, Math.PI], [1050, -1658.6, 2.9, 0, 12, Math.PI]],
    dates: [[1022, -1666.4, 9], [1028.6, -1667, 8.6], [1057.4, -1667, 9.2], [1063.6, -1667.4, 8.4]],
    palms: [[999, -1649.6, 9.6], [1011, -1649.4, 10.4], [1033.4, -1649.6, 9.2], [1049.4, -1649.6, 10.6], [1062, -1650.4, 9.8], [1076, -1651, 10.2], [1031, -1693.4, 9], [1044, -1693.8, 9.6], [1056, -1694.6, 9.2]],
    shrubs: [[1020, -1667.6, 0.8], [1025.4, -1667.8, 0.7], [1060.4, -1668.4, 0.8], [1065, -1668.4, 0.7], [1036, -1694, 0.8], [1050, -1694, 0.8]],
    pylons: [{ at: [1024.6, -1649.4, Math.PI / 2], posts: [[0, 0.9, 5, 0xd8d3c4]], boards: [
      [0, 7.1, 4.4, 2.9, '#eef0ea', '#a2a9a0', [['BLAIR', 0.26, 0.27, '#1f8a62', SERIF], ['HOUSE', 0.55, 0.27, '#1f8a62', SERIF], ['SUITES', 0.84, 0.27, '#1f8a62', SERIF]]],
      [0, 8.75, 3, 0.5, '#eef0ea', '#a2a9a0', []], [0, 9.2, 1.6, 0.5, '#eef0ea', '#a2a9a0', [['B', 0.5, 1, '#b0643c', SERIF]]],
      [0, 5.05, 3.2, 0.9, '#f4f4ee', '#a6a6a6', [['WEEKLY • MONTHLY', 0.52, 0.52, '#c02c30', SANS]]],
    ], light: 0xc8ffd8 }],
    folk: [[...BH.at(13.6, 2), BH.yaw - 0.5]],
    menu: 'blair-house',
    hint: 'a kitchen, a sofa, a month',
    size: 34,
  },
  {
    key: 'grand-desert',
    ids: ['relation/6138879'],
    name: 'Wyndham Grand Desert',
    zone: 'Harmon Avenue',
    at: { x: 1045, z: 865 },
    paint: { wall: '#ffffff', glass: [58, 66, 76], frame: '#f4ead2' },
    pier: 0xe8c284,
    skins: [{ wall: ['#cf8f54', '#46301a'], wash: 'rgba(255,206,130,0.3)', base: [0.8, '#a8683e', '#38220f'], door: ['#5a3a28', '#1f140c'], frame: '#f4ead2' }],
    blocks: [
      {
        ring: [[1087.3, 802.18], [1019.89, 802.1], [990.41, 830.97], [989.47, 899.25], [1007.58, 899.25], [1008.17, 839.46], [1027.52, 821.39], [1078.88, 821.18], [1087.4, 821.07]],
        foot: 4.2, floor: 3, top: 43.2, low: 'wlwwwwwww', walls: PANES, caps: [[-30.2, -29.7, 0.2, 0xf4e6c8], [-3.4, -3, 0.2, 0xf4e6c8], [-0.5, 0.3, 0.9, 0xf6ecd6]], hip: [5, 2.2, 0xb4694e], roof: 0xcfc6b4,
      },
      {
        ring: [[986.99, 904.99], [986.89, 923.75], [1083.18, 923.53], [1090.67, 930.6], [1104.36, 930.75], [1104.43, 917.02], [1097.02, 909.68], [1097.18, 830.59], [1078.82, 830.59], [1078.53, 884.64], [1060.83, 900.32], [1055.78, 904.79]],
        foot: 4.2, floor: 3, top: 43.2, low: 'wwwwwwwwwwww', walls: PANES, caps: [[-30.2, -29.7, 0.2, 0xf4e6c8], [-3.4, -3, 0.2, 0xf4e6c8], [-0.5, 0.3, 0.9, 0xf6ecd6]], hip: [5, 2.2, 0xb4694e], roof: 0xcfc6b4,
      },
      pavilion(1080.9, 811.6, 13.6, 20), pavilion(998.6, 892.4, 19.4, 14.2), pavilion(993.4, 914.3, 13.8, 20), pavilion(1088, 837.4, 19.6, 14.2),
    ],
    crests: [{ on: [0, 1, 20.6, 43.2], shape: 'flat', w: 9.4, h: 5.4, c: 0xe8c284, out: 0.7, deep: 5, edge: 0xf6ecd6 }],
    letters: [{ on: [0, 1, 20.6, 44.4], text: 'WYNDHAM', w: 6.4, h: 1, c: 0x24407c, out: 0.78 }],
    door: GD.way(20.6, 0),
    wide: 4.6,
    dates: [[...GD.at(9.4, 13.4), 6.4], [...GD.at(31.6, 13.4), 6.6], [...GD.at(5, 4.4), 7.4], [...GD.at(36.4, 4.4), 7.2]],
    palms: [[989, 835, 11], [987.4, 852, 12], [987, 868, 11.4], [1030, 800, 11.6], [1046, 799.8, 12.4], [1062, 800, 11.8], [1104.2, 880.4, 11], [1103.8, 862.4, 12], [1103.5, 846, 11.6], [1012, 926, 11.6], [1034, 926, 12.2], [1056, 926, 11.4]],
    shrubs: [[...GD.at(12, 13.2), 0.8], [...GD.at(16, 13.6), 0.8], [...GD.at(25, 13.6), 0.8], [...GD.at(29, 13.2), 0.8]],
    folk: [[...GD.at(24.6, 6), GD.yaw - 0.6]],
    menu: 'grand-desert',
    hint: 'a pool bar, two pools, a towel',
    size: 40,
  },
  {
    key: 'desert-blue',
    ids: ['way/568622622'],
    name: 'Wyndham Desert Blue',
    zone: 'West Twain Avenue',
    at: { x: -1000, z: -815 },
    paint: { wall: '#ffffff', glass: [40, 92, 142], frame: '#d8e2ea' },
    pier: 0xe6dccb,
    skins: [{ wall: ['#a8644c', '#3a2018'], wash, brick: true, door: ['#3a4a5c', '#121820'], frame: '#e6dccb' }],
    blocks: [
      { ring: BLUE, foot: 4.8, floor: 3.1, top: 14.1, low: each(BLUE, (l, i) => (i === 3 ? 'l' : l < 5 ? '.' : 'w')).join(''), walls: small(CLAY), caps: [[-0.4, 0.1, 0.4, 0xd8b8a0]], clean: true },
      { ring: BLUE, from: 14.1, foot: 14.1, floor: 3.1, top: 45.1, walls: small(BONE), clean: true, caps: [[-0.2, 0.15, 0.4, 0xf2ebdc]] },
      { ring: BLUE, from: 45.1, foot: 45.1, floor: 3.1, top: 60.6, walls: each(BLUE, (_, i) => (i === 0 || i > 13 ? `P1/${BONE} [W1.9/${BONE} P1.5/${BONE}] P0.2/${BONE}` : 'P0.2/2c5a86 [G2.6 P0.16/2c5a86]')), caps: [[-0.2, 1.5, 0.4, 0xe6dccb]], roof: 0xdcd8ce },
      { ring: [[-1047.7, -822.85], [-1047.9, -808.22], [-1042.88, -808.3], [-1042.75, -818.34], [-1040.6, -818.36], [-1040.6, -822.85]], foot: 4.2, floor: 1, top: 4.2, low: 'wwww..', walls: 'P1', caps: [[-0.3, 0.4, 0.4, 0xe6dccb]], roof: 0xdcd8ce, clean: true },
    ],
    // a fin of tan stone where the bend begins, glass down its middle
    bays: [{ on: [0, 1, 1.4, 7.6], y: [0, 66.4], out: 3.2, c: 0xb8987a, glass: [2.8, 8, 63.8] }],
    glow: [2, 3, 4, 5, 6].map((i) => [2, i, 60.5, 0x3a5cff] as const),
    letters: [{ on: [2, 2, 6.2, 61.2], text: 'WYNDHAM', w: 9.4, h: 1.5, c: 0xf4f6fa, rim: 0x2b3648, out: 0.5 }],
    door: DB.way(6, 0),
    wide: 5,
    // the garden inside the turn of the drive
    dates: [[-1015, -793, 8], [-1009, -790.6, 8.6], [-1002.6, -788.6, 8.2], [-1012, -780, 7.8], [-1004, -776, 8.4], [-998.5, -777.7, 8]],
    leafy: [[-1016.5, -784.1, 4.6], [-1007, -782.4, 5], [-1010, -772, 4.8]],
    shrubs: [[-1012.4, -795.4, 0.8], [-1006, -791.8, 0.8], [-999.4, -788.6, 0.8], [-995, -784.6, 0.8]],
    folk: [[...DB.at(9.4, 1.4), DB.yaw - 0.5]],
    menu: 'desert-blue',
    hint: 'a lobby bar, blue after dark',
    size: 40,
  },
];
