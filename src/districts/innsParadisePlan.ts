// Six more hotels in numbers, after the map's outlines (OpenStreetMap), aerial photographs and photographs from the street: along Paradise Road the Courtyard round
// its garden, the Residence Inn's gatehouse and its four houses, the Hilton Grand Vacations tower with its octagons; behind the Tropicana's lot the Desert Rose; by
// the stadium the TownePlace Suites and the Staybridge Suites. How they are written down: innPlan.ts; what only they have (gables, the roof over the Hilton's drive,
// roofs that tilt, stone): innParadiseExtras.ts.
import { shown } from './innPlan.ts';
import type { Inn, Mass } from './innPlan.ts';
import type { P } from './motelRowPlan.ts';
import { front } from './motelTownPlan.ts';
import { SANS, SERIF } from './placeKit.ts';

const wash = 'rgba(255,214,150,0.24)';
const paper = (f: string): string => f.replace('#px', '100px');
const long = (a: P, c: P): number => Math.hypot(c[0] - a[0], c[1] - a[1]);
const each = (ring: readonly P[], f: (l: number, i: number) => string): string[] => ring.map((p, i) => f(long(p, ring[(i + 1) % ring.length]), i));

/** The Courtyard: its lobby toward Paradise Road, the outer and the inner sides of its two wings. */
export const CY = front([1556.05, -1676.82], [1556.05, -1723.51]);
export const CYW: readonly (readonly [ReturnType<typeof front>, number])[] = [
  [front([1468.6, -1671.6], [1541.7, -1671.64]), 73], [front([1535.5, -1733.8], [1469, -1733.75]), 66.5], [front([1469, -1714.24], [1535.5, -1714.29]), 66.5], [front([1535.5, -1693.42], [1468.6, -1693.39]), 67],
];
/** The Residence Inn's gatehouse on Paradise Road and its houses, each seen from the side its map outline steps out on. */
export const RG = front([1561, -1764.78], [1561.6, -1792.28]);
const VILLAS: readonly (readonly P[])[] = [
  [[1497.82, -1804.39], [1529.09, -1803.33], [1529.57, -1817.6], [1522.61, -1817.84], [1522.69, -1820.22], [1504.53, -1820.84], [1504.45, -1818.45], [1498.3, -1818.65]],
  [[1459.42, -1795.83], [1491.54, -1795.29], [1491.77, -1809.48], [1484.54, -1809.6], [1484.58, -1811.99], [1465.85, -1812.31], [1465.82, -1809.92], [1459.66, -1810.02]],
  [[1457.84, -1774.34], [1464.24, -1774.2], [1464.19, -1771.54], [1483.16, -1771.14], [1483.24, -1774.94], [1491.24, -1774.76], [1491.54, -1789.13], [1458.17, -1789.84]],
  [[1496.58, -1765.45], [1504.75, -1765.3], [1504.69, -1761.79], [1522.12, -1761.46], [1522.2, -1765.46], [1529.21, -1765.32], [1529.5, -1780.15], [1496.87, -1780.77]],
];
/** Each house's long sides: the plain one, and the one with the step. */
export const RV: readonly (readonly ReturnType<typeof front>[])[] = VILLAS.map((r, i) => (i < 2 ? [front(r[0], r[1]), front(r[2], r[7])] : [front(r[6], r[7]), front(r[0], r[5])]));
export const SHINGLE = 0x74777c;
export const TAUPE = 0xb8aa9a;

/** The Hilton's tower: the south side of its north wing, and the octagon over the drive. */
export const HG = front([1789.55, -2774.49], [1820.51, -2775.52]);
export const DOME: readonly P[] = [[1787.42, -2767.58], [1780.79, -2767.36], [1776.8, -2763.26], [1776.97, -2756.64], [1781.27, -2752.5], [1787.93, -2752.71], [1791.83, -2757.02], [1791.66, -2763.63]];
const HGL: readonly P[] = [[1825.4, -2771.38], [1826.67, -2736.04], [1845.25, -2736.69], [1843.54, -2785.35], [1842.32, -2785.27], [1841.83, -2795.54], [1788.83, -2793.69], [1789.55, -2774.49], [1820.51, -2775.52], [1824.48, -2771.36]];
const [PALE, SAND, STEEL] = [0xe4dccf, 0xccbdab, 0x5c7488];

/** The Desert Rose: its reception toward Duke Ellington Way, its four houses. */
export const DR = front([515.13, 1874.49], [514.95, 1859.76]);
export const ROSES: readonly (readonly [number, number])[] = [[434.55, 1826.4], [495.2, 1826.15], [434.8, 1907.9], [495.45, 1909.1]];
const [HALF, LONG] = [17.7, 31.35];
/** A house of the Desert Rose from its middle: corners that come forward, the long sides between them. */
const rose = ([x, z]: readonly [number, number]): readonly P[] => ([
  [-HALF, LONG], [-HALF + 9.4, LONG], [-HALF + 9.4, LONG - 1.6], [HALF - 9.4, LONG - 1.6], [HALF - 9.4, LONG], [HALF, LONG], [HALF, LONG - 10], [HALF - 1.8, LONG - 10], [HALF - 1.8, 10 - LONG], [HALF, 10 - LONG],
  [HALF, -LONG], [HALF - 9.4, -LONG], [HALF - 9.4, 1.6 - LONG], [9.4 - HALF, 1.6 - LONG], [9.4 - HALF, -LONG], [-HALF, -LONG], [-HALF, 10 - LONG], [1.8 - HALF, 10 - LONG], [1.8 - HALF, LONG - 10], [-HALF, LONG - 10],
] as const).map(([u, v]) => [x + u, z + v]);
export const ROSE_TILE = 0x9a5a50;

/** The TownePlace Suites: its tower on the drive, the wall that carries its name, a frame with the map's own directions. */
const TPR: readonly P[] = [
  [-833.56, 1626.56], [-833.56, 1625.9], [-825.96, 1625.75], [-825.93, 1628.12], [-817.09, 1627.96], [-817.14, 1625.03], [-810.68, 1624.92], [-810.93, 1610.77], [-816.41, 1610.87], [-816.45, 1607.87], [-831.05, 1608.11], [-831.01, 1610.21],
  [-833.58, 1610.25], [-833.59, 1609.71], [-849.15, 1609.93], [-849.19, 1607.71], [-854.3, 1607.77], [-854.27, 1609.97], [-861.04, 1610.06], [-861.03, 1610.98], [-863.18, 1611], [-863.21, 1608.81], [-877.12, 1608.98], [-877.08, 1612.34],
  [-882.92, 1612.42], [-882.75, 1625.95], [-876.51, 1625.87], [-876.46, 1628.76], [-867.6, 1628.63], [-867.63, 1626.48], [-860.63, 1626.38], [-860.62, 1627.37], [-858.32, 1627.34], [-858.27, 1630.2], [-849.02, 1630.2], [-849.07, 1626.84],
];
export const TP = front(TPR[33], TPR[34]);
const [DK, OR, WH, WD] = ['403c42', 'a2602f', 'dcdee1', '86654f'];
/** One window in a field of one colour, `n` of them. */
const field = (c: string, n: number, gap = 1.2): string => `P${gap}/${c} ${Array.from({ length: n }, () => `W1.8/${c}`).join(` P${(gap * 1.6).toFixed(2)}/${c} `)} P${gap}/${c}`;
const TOWNE: Readonly<Record<number, string>> = {
  1: `${field(WH, 1, 0.9)} ${field(OR, 1, 0.9)}`, 3: field(DK, 2), 5: field(WH, 1, 2), 6: `P2.6/${WH} ${field(OR, 2, 2)}`, 7: field(DK, 1, 1.6), 9: `${field(WH, 1)} ${field(DK, 2, 1.5)}`,
  13: `${field(WH, 1, 0.9)} ${field(DK, 3, 0.9)}`, 15: field(DK, 1, 1.5), 17: `${field(DK, 1, 0.9)} ${field(WH, 1, 0.7)}`, 21: `${field(DK, 2, 1.5)} ${field(WH, 1)}`, 23: field(DK, 1, 1.8), 24: `${field(OR, 2, 2)} P2.6/${WH}`,
  25: field(WH, 1, 1.8), 27: field(DK, 2), 29: `${field(OR, 1, 0.8)} ${field(DK, 1, 0.8)}`, 33: `${field(DK, 1, 1)} ${field(WD, 1, 1.7)}`, 35: `${field(DK, 2, 1)} ${field(OR, 1, 1)} ${field(WH, 1, 0.9)}`,
};
const TOWNE_PLAIN: Readonly<Record<number, string>> = { 11: WH, 19: WH, 31: DK, 32: WD, 34: WD };

/** The Staybridge: its long side on the pool, its end toward the freeway. */
const SBR: readonly P[] = [
  [-950.51, 3261.71], [-957.98, 3261.52], [-957.26, 3258.46], [-1020.13, 3255.4], [-1020.49, 3259.8], [-1023.64, 3259.61], [-1024.18, 3267.81], [-1020.49, 3268.01], [-1020.94, 3279.46], [-959.97, 3282.71], [-954.57, 3308.1], [-935.38, 3303.9], [-931.6, 3300.66], [-939.61, 3259.42],
];
export const SB = front(SBR[8], SBR[9]);
export const SBE = front(SBR[10], SBR[11]);
const [CR, TAN, ST, SG, RE] = ['e4dbca', 'b69f7c', 'a39278', '918c72', '6b564a'];
const DRUM = `P0.7/${ST} B3/${ST} P0.8/${ST} B3/${ST} P0.7/${ST}`;
const STAY = `${DRUM} W2.6/${SG} P0.8/${TAN} B3.2/${RE} W2.6/${SG}`;
const STAYBRIDGE: Mass = {
  ring: SBR, foot: 4, floor: 3.1, top: 16.4, low: each(SBR, (l, i) => (i === 8 ? 'l' : l < 5 ? '.' : 'w')).join(''), roof: 0xdedad0,
  walls: each(SBR, (l, i) => (i === 8 || i === 2 ? `P1.4/${ST} B2.8/${RE} W2.6/${SG} [${STAY}] P1/${TAN}` : i === 12 ? `P1/${ST} B2.6/${RE} W2.2/${SG} [${STAY}] P0.8/${TAN}` : i === 9 ? `P1/${TAN} W2.6/${SG} B3/${RE} [${STAY}] P1/${TAN}` : i === 10 ? `P12.2/${TAN} P7.4/${ST}` : i === 11 ? `P1/${ST}`
    : l < 9.5 && l > 7 ? `P2/${TAN} W2.6/${SG} P2/${TAN}` : l > 9.5 ? `P2/${TAN} W2.6/${SG} P1.6/${TAN} W2.6/${SG} P2/${TAN}` : `P1/${TAN}`)),
  caps: [[-12.65, -12.2, 0.4, 0x5c4035], [-0.15, 0.35, 0.42, 0x5c4035], [0.35, 1.6, 0.34, 0xe4dbca]],
};
/** Where the stone parts with their pairs of balconies stand: side, metres along it to the middle, how wide. */
export const DRUMS: readonly (readonly [number, number, number])[] = [2, 8, 9, 12].flatMap((i) => {
  const parts = shown(STAYBRIDGE, i).split(' ');
  const wide = parts.map((s) => Number(s.slice(1).split('/')[0]));
  const k = long(SBR[i], SBR[(i + 1) % SBR.length]) / wide.reduce((s, w) => s + w, 0);
  return parts.flatMap((s, n) => (s === `B3/${ST}` && parts[n + 1] === `P0.8/${ST}` ? [[i, k * (wide.slice(0, n + 1).reduce((t, w) => t + w, 0) + 0.4), k * 8.2] as const] : []));
});

export const PARADISE_PLACES: readonly Inn[] = [
  {
    key: 'courtyard-convention',
    ids: ['way/331347684'],
    name: 'Courtyard by Marriott',
    zone: 'Paradise Road',
    at: { x: 1512, z: -1702 },
    paint: { wall: '#ffffff', glass: [62, 70, 78], frame: '#f0e8dc' },
    pier: 0xdcc6ac,
    skins: [{ wall: ['#dcc6ac', '#4c4132'], wash, door: ['#5a4a3e', '#1e1812'], frame: '#f0e8dc' }],
    blocks: [
      { ring: [[1469, -1733.75], [1468.99, -1714.24], [1535.5, -1714.29], [1535.5, -1733.8]], foot: 3, floor: 2.9, top: 8.8, low: 'wwxw', walls: ['P2 [W1.7 P2.4]', 'P1 [W1.7 P2.4]', 'P1', 'P1 [W1.7 P2.4]'], hip: [8.6, 3.2, 0xa07468], caps: [[-0.3, 0, 0.42, 0xefe6d8]] },
      { ring: [[1468.57, -1693.39], [1468.59, -1671.59], [1541.75, -1671.64], [1541.75, -1693.42]], foot: 3, floor: 2.9, top: 8.8, low: 'wwxw', walls: ['P2 [W1.7 P2.4]', 'P1 [W1.7 P2.4]', 'P1', 'P1 [W1.7 P2.4]'], hip: [8.6, 3.2, 0xa07468], caps: [[-0.3, 0, 0.42, 0xefe6d8]] },
      { ring: [[1535.5, -1723.51], [1535.5, -1676.8], [1556.08, -1676.82], [1556.05, -1723.51]], foot: 4, floor: 3, top: 4, low: '.wlw', walls: 'P1', hip: [8, 3, 0xa07468], caps: [[-0.3, 0, 0.6, 0xefe6d8]] },
    ],
    letters: [{ on: [2, 2, 12, 3.45], text: 'COURTYARD', w: 4.2, h: 0.5, c: 0x2a5a48, out: 0.62, font: SERIF }],
    door: CY.way(24.6, 0),
    wide: 4.6,
    porch: { v: [0.6, 15.6], w: 11.4, y: 4.4, thick: 0.5, c: 0xefe6d8, post: 0xdcc6ac, posts: [1, 2], hip: [4.6, 2.4, 0xa07468] },
    // green, wider in its middle, on a post by the way in from Paradise Road
    pylons: [{ at: [1570.6, -1736, 0], posts: [[0, 0.7, 6.4, 0x9a9f9c]], boards: [[0, 7.4, 4.4, 2.2, '#1f5a44', '#2a7258', [['COURTYARD', 0.42, 0.28, '#f4f0e4', paper(SERIF)]]], [0, 5.95, 3, 0.7, '#a8242c', '#c8303a', [['Marriott', 0.52, 0.62, '#ffffff', paper(SERIF)]]]] }],
    dates: [[...CY.at(12.4, 5.4), 7.4], [...CY.at(15, 8), 8.2], [...CY.at(34.4, 5.6), 7.8], [...CY.at(37.6, 8.2), 7.2], [...CY.at(12, 11.6), 7]],
    palms: [[...CY.at(5, 3.4), 8.6], [...CY.at(43, 3.6), 9.2]],
    shrubs: [[...CY.at(18, 1.5), 0.8], [...CY.at(31, 1.5), 0.8], [...CY.at(8.6, 1.4), 0.7], [...CY.at(39.4, 1.4), 0.7]],
    leafy: [[1478, -1709, 5], [1520, -1709.6, 5.6], [1516, -1698.4, 5.2]],
    lows: [[[[1468.8, -1713.4], [1468.8, -1694.4]], 1.7, 0xdcc6ac]],
    folk: [[...CY.at(28.6, 2.4), CY.yaw - 0.5]],
    menu: 'courtyard-convention',
    hint: 'coffee, a sandwich, a key card',
    size: 24,
  },
  {
    key: 'residence-convention',
    ids: ['relation/6138878'],
    name: 'Residence Inn by Marriott',
    zone: 'Paradise Road',
    at: { x: 1512, z: -1790 },
    paint: { wall: '#ffffff', glass: [66, 74, 82], frame: '#f4f0e8' },
    pier: TAUPE,
    skins: [{ wall: ['#b8aa9a', '#40392f'], wash, door: ['#5c5148', '#1e1a16'], frame: '#f4f0e8' }],
    blocks: [
      { ring: [[1541.43, -1782.81], [1541.35, -1779.58], [1532.8, -1779.77], [1532.48, -1765.42], [1560.99, -1764.78], [1561.61, -1792.28], [1552.18, -1792.49], [1551.96, -1782.57]], foot: 3.2, floor: 3, top: 3.2, low: '.www.www', walls: 'P1', hip: [4.6, 3.4, SHINGLE], caps: [[-0.22, 0.02, 0.5, 0xf0ebe0]] },
      ...VILLAS.map((ring): Mass => ({ ring, foot: 2.9, floor: 2.8, top: 5.7, low: each(ring, (l) => (l < 4.5 ? '.' : 'w')).join(''), walls: each(ring, (l) => (l < 4.5 ? 'P1' : 'P1.2 [W1.9 P2]')), hip: [6, 3.9, SHINGLE], caps: [[-0.22, 0.02, 0.45, 0xf0ebe0]] })),
    ],
    letters: [{ on: [0, 4, 15.3, 1.85], text: 'Residence', w: 3, h: 0.62, c: 0xa8281e, out: 0.1, font: SERIF }, { on: [0, 4, 15.3, 1.2], text: 'Inn', w: 1, h: 0.62, c: 0xa8281e, out: 0.1, font: SERIF }, { on: [0, 4, 15.3, 2.36], text: 'Marriott', w: 1.5, h: 0.32, c: 0xa8281e, out: 0.1, font: SERIF }],
    door: RG.way(8.2, 0),
    wide: 3.4,
    pylons: [{ at: [1572.4, -1757.6, 0], posts: [[0, 0.8, 6.2, 0xb8aa9a]], boards: [[0, 8.4, 4.2, 3, '#7c2430', '#983040', [['Marriott', 0.16, 0.13, '#f6efe0', paper(SERIF)], ['Residence', 0.45, 0.28, '#f6efe0', paper(SERIF)], ['Inn', 0.77, 0.28, '#f6efe0', paper(SERIF)]]], [0, 6.2, 4.4, 1.1, '#efeade', '#c8bfae', [['WELCOME', 0.5, 0.5, '#8a2a30', SANS]]]] }],
    palms: [[...RG.at(12.4, 2.6), 9.6], [...RG.at(19.6, 3), 10.4], [...RG.at(24.6, 3.2), 9], [...RG.at(1.4, 3.4), 8.6]],
    leafy: [[1500, -1792, 7], [1508, -1789, 6.2], [1516, -1793, 7.4], [1523, -1788, 6.4], [1463, -1767.6, 6], [1478, -1767, 6.6], [1494.4, -1799, 6], [...RG.at(-1.8, 4), 5.4]],
    lawns: [[RG.at(10.8, 6.6), RG.at(27, 6.6), RG.at(27, 0.4), RG.at(10.8, 0.4)]],
    shrubs: [[...RG.at(12, 1.2), 0.55], [...RG.at(18, 1.2), 0.5], [...RG.at(20.8, 1.2), 0.5], [...RG.at(26.4, 1.2), 0.6]],
    folk: [[...RG.at(10.4, 4.6), RG.yaw + 0.4]],
    menu: 'residence-convention',
    hint: 'a key, and breakfast till ten',
    size: 26,
  },
  {
    key: 'hilton-karen',
    ids: ['relation/6138876', 'way/134696134', 'way/134696138'],
    name: 'Hilton Grand Vacations',
    zone: 'Karen Avenue',
    at: { x: 1815, z: -2766 },
    paint: { wall: '#ffffff', glass: [58, 104, 138], frame: '#d9d4c8' },
    pier: PALE,
    skins: [{ wall: ['#ccc2b4', '#46403a'], wash, door: ['#5a6c7a', '#1c242a'], frame: '#8a97a2' }],
    blocks: [
      { ring: HGL, foot: 4.6, floor: 3, top: 46.6, low: 'www.wwwl..', walls: ['P1.6 [W1.6 P1.8]', 'P1.6 [W1.6 P1.8]', 'P1.6 [W1.6 P1.8]', 'P1', 'P1.6 [W1.6 P1.8]', 'P1.6 [W1.6 P1.8]', 'P1.6 [W1.6 P1.8]', 'P1.6 [W1.6 P1.8]', 'P1', 'P1'], clean: true, caps: [[-0.3, 0.3, 0.42, STEEL]] },
      { ring: HGL, from: 46.6, foot: 46.6, floor: 6, top: 52.6, walls: ['P1.6 [W2.2 P1.2]', 'P1.6 [W2.2 P1.2]', 'P1.6 [W2.2 P1.2]', 'P1', 'P1.6 [W2.2 P1.2]', 'P1.6 [W2.2 P1.2]', 'P1.6 [W2.2 P1.2]', 'P1.6 [W2.2 P1.2]', 'P1', 'P1'], caps: [[-0.5, -0.1, 0.42, STEEL], [-0.1, 1, 0.3, PALE]] },
      // the round corner between the wings with its strip of blue glass, and the two at their ends
      { ring: [[1830.17, -2785.26], [1824.01, -2785.06], [1820.36, -2781.31], [1820.5, -2775.5], [1824.48, -2771.36], [1830.62, -2771.56], [1834.21, -2775.51], [1834.05, -2781.65]], foot: 4.6, floor: 3, top: 58.6, low: 'xxxlxxxx', walls: ['P1', 'P1', 'P1', 'P1.3 W3.1 P1.3', 'P1', 'P1', 'P1', 'P1'], hip: [4.6, 2.6, STEEL], caps: [[-0.5, 0.1, 0.4, STEEL]] },
      { ring: [[1788.93, -2790.77], [1784.94, -2790.64], [1782.45, -2788.08], [1782.56, -2783.6], [1785.31, -2780.95], [1789.26, -2781.1]], foot: 4.6, floor: 3, top: 55.6, low: '.....x', skin: 0, walls: [`P1/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`, `P1.6/${SAND.toString(16)} W1.3/${SAND.toString(16)} P1.6/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`], hip: [2.4, 1.8, STEEL], caps: [[-0.4, 0.1, 0.3, SAND]] },
      { ring: [[1828.66, -2736.1], [1828.75, -2732.55], [1831.5, -2729.9], [1835.92, -2730.05], [1838.38, -2732.76], [1838.29, -2736.47]], foot: 4.6, floor: 3, top: 55.6, low: '.....x', walls: [`P1/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`, `P1.6/${SAND.toString(16)} W1.3/${SAND.toString(16)} P1.6/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`, `P1/${SAND.toString(16)}`], hip: [2.4, 1.8, STEEL], caps: [[-0.4, 0.1, 0.3, SAND]] },
    ],
    door: HG.way(9, 0),
    wide: 5.4,
    pylons: [{ at: [1777.6, -2796.4, Math.PI], posts: [[0, 4.6, 0.5, 0x8a8076]], boards: [[0, 1.3, 4.8, 1.6, '#d8cfc0', '#8e8474', [['Hilton', 0.32, 0.36, '#23456e', paper(SERIF)], ['GRAND VACATIONS', 0.72, 0.2, '#23456e', SANS]]]] }],
    palms: [[1794, -2768, 9.4], [1798.6, -2766.4, 10.6], [1788, -2748.6, 11], [1793, -2745, 9.8], [1812, -2768, 9], [1818.4, -2763, 10.2], [1820, -2750, 9.6], [1774.4, -2788, 8.8]],
    dates: [[1813, -2742, 7.4], [1789.6, -2771, 6.6]],
    shrubs: [[...HG.at(4.4, 1.4), 0.8], [...HG.at(13.4, 1.4), 0.8], [...HG.at(18, 1.6), 0.7], [...HG.at(24, 1.6), 0.8]],
    folk: [[1793.4, -2770.6, HG.yaw + 0.6], [1789, -2761.4, HG.yaw - 0.7]],
    menu: 'hilton-karen',
    hint: 'a key card, a tour, a small gift',
    size: 44,
  },
  {
    key: 'desert-rose',
    ids: ['relation/1631815', 'way/118373537'],
    name: 'Desert Rose Resort',
    zone: 'Duke Ellington Way',
    at: { x: 470, z: 1868 },
    paint: { wall: '#ffffff', glass: [58, 66, 74], frame: '#efe9de' },
    pier: 0xb7aea4,
    slab: 0xefe9de,
    rail: 0x4a4644,
    skins: [{ wall: ['#8d8782', '#332f2c'], wash, door: ['#5a3a34', '#1e1210'], frame: '#efe9de' }],
    blocks: [
      { ring: [[486.45, 1860.12], [486.63, 1874.85], [515.13, 1874.49], [514.95, 1859.76]], foot: 3.8, floor: 3, top: 3.8, low: 'wwlw', walls: 'P1', hip: [6.4, 3.4, ROSE_TILE], caps: [[-0.24, 0.02, 0.5, 0xefe9de]] },
      ...ROSES.map((c): Mass => { const ring = rose(c); return { ring, foot: 3, floor: 2.9, top: 8.8, low: each(ring, (l) => (l < 2 ? '.' : 'w')).join(''), walls: each(ring, (l) => (l < 2 ? 'P1/a29a92' : l < 11 ? 'P1.6/a29a92 W1.9/a29a92 P1.4/a29a92 B3/8d8782 P1.2/a29a92' : 'P0.8 [B3 P0.8 W1.9 P1.2]')), caps: [[-0.3, 0.6, 0.18, 0xb7aea4], [0.6, 0.85, 0.34, 0xefe9de]], roof: 0xe8e6e0 }; }),
      // a cap of tiles on each corner
      ...ROSES.flatMap(([x, z]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]): Mass => { const [cx, cz] = [x + s * (HALF - 4.7), z + t * (LONG - 5)]; return { ring: [[cx - 5.2, cz - 5.5], [cx - 5.2, cz + 5.5], [cx + 5.2, cz + 5.5], [cx + 5.2, cz - 5.5]], from: 9.6, foot: 9.6, floor: 3, top: 9.6, walls: 'P1', hip: [4.8, 2.4, ROSE_TILE], caps: [[-0.1, 0.12, 0.5, 0xefe9de]] }; })),
    ],
    door: DR.way(7.4, 0),
    wide: 4.4,
    porch: { v: [0.4, 9.4], w: 10, y: 4.6, thick: 0.6, c: 0xefe9de, post: 0xb7aea4, posts: [1, 1], hip: [4.2, 2.6, ROSE_TILE], inset: 7 },
    palms: [[529.7, 1872.3, 10.2], [536.6, 1871.6, 9], [531.6, 1861.4, 9.6], [457, 1845, 9], [471, 1846, 10], [455, 1874, 9.6], [474, 1876.6, 8.8], [477, 1862, 9.4]],
    leafy: [[460.6, 1799.4, 7], [467, 1846.4, 6.4], [446, 1866, 6.4], [434, 1867.4, 7]],
    shrubs: [[529.6, 1861.8, 0.7], [533.4, 1862.2, 0.6], [534.6, 1871.4, 0.7], [530, 1871.2, 0.6], [537.6, 1869.8, 0.6], [537.4, 1863.4, 0.6]],
    folk: [[516.9, 1863.5, DR.yaw - 0.5]],
    menu: 'desert-rose',
    hint: 'a key, a drink by the pool',
    size: 46,
  },
  {
    key: 'towneplace-stadium',
    ids: ['way/431504486'],
    name: 'TownePlace Suites',
    zone: 'Dean Martin Drive',
    at: { x: -848, z: 1618 },
    paint: { wall: '#ffffff', glass: [70, 88, 84], frame: '#e8e6df' },
    pier: 0x403c42,
    skins: [{ wall: ['#b7a88f', '#453d30'], wash: 'rgba(255,214,150,0.34)', brick: true, door: ['#3c3a40', '#141316'], frame: '#4a4a50' }],
    blocks: [{
      ring: TPR, foot: 4, floor: 3, top: 16, roof: 0xe2e2de, low: each(TPR, (l, i) => (i === 33 || i === 35 ? 'l' : l < 5 ? '.' : 'w')).join(''),
      walls: each(TPR, (_, i) => TOWNE[i] ?? `P1/${TOWNE_PLAIN[i] ?? DK}`), caps: [[-0.1, 0.7, 0.34, 0xd9dadc]],
    }],
    bays: [{ on: [0, 33, 5, 9.2], y: [4, 17.4], out: 0.5, c: 0x86654f, glass: [1.8, 5, 15.2] }],
    letters: [{ on: [0, 35, 9.2, 17.75], text: 'TOWNEPLACE SUITES', w: 8.4, h: 0.86, c: 0xf6f4ee, out: 0.72 }, { on: [0, 35, 11.2, 16.75], text: 'MARRIOTT', w: 3.4, h: 0.5, c: 0xf6f4ee, out: 0.72 }, { on: [0, 13, 5.2, 17.6], text: 'TownePlace Suites', w: 7, h: 0.86, c: 0xf6f4ee, out: 0.72 }],
    door: TP.way(4.6, 0),
    wide: 3.6,
    porch: { v: [0.6, 6.8], w: 11, y: 4.2, thick: 0.35, c: 0x4a5a6c, post: 0x4a3a30, posts: [0.4, 1], u: -0.4 },
    pylons: [{ at: [-877, 1634.4, 0], posts: [[0, 2.2, 0.5, 0x6a5a4c]], boards: [[0, 1.4, 2.4, 1.8, '#403c42', '#2c2a2e', [['TOWNEPLACE', 0.32, 0.2, '#ffffff', SANS], ['SUITES', 0.56, 0.2, '#ffffff', SANS], ['MARRIOTT', 0.82, 0.12, '#f0b27a', SANS]]]] }],
    dates: [[-864, 1631.6, 6.4], [-829, 1633, 6]],
    palms: [[-884.6, 1631, 8.4], [-808, 1630, 9]],
    leafy: [[-876, 1604, 6.4], [-866, 1604.2, 6.8], [-843, 1604, 7.2], [-832, 1603.8, 6.6], [-820, 1603.6, 7]],
    shrubs: [[-871, 1630.6, 0.7], [-874, 1630.8, 0.6], [-822, 1630.4, 0.7], [-818, 1630, 0.6], [-812.4, 1627, 0.6]],
    folk: [[...TP.at(8.4, 2.6), TP.yaw - 0.5], [-838.4, 1629.4, 0.4]],
    menu: 'towneplace-stadium',
    hint: 'breakfast, a grill to borrow',
    size: 26,
  },
  {
    key: 'staybridge-stadium',
    ids: ['way/367814096'],
    name: 'Staybridge Suites',
    zone: 'Dean Martin Drive',
    at: { x: -984, z: 3278 },
    paint: { wall: '#ffffff', glass: [66, 84, 92], frame: '#eee8dc' },
    pier: 0xb69f7c,
    slab: 0xe4dbca,
    rail: 0x4a3c34,
    deep: 1.4,
    skins: [{ wall: ['#a99a82', '#3e372b'], wash: 'rgba(255,214,150,0.34)', brick: true, door: ['#5c4035', '#1c120e'], frame: '#eee8dc' }],
    blocks: [STAYBRIDGE],
    crests: DRUMS.map(([i, u, w]) => ({ on: [0, i, u, 16.6] as const, shape: 'arch' as const, w: w + 0.4, h: 2.4, c: 0xa39278, out: 0.46, deep: 1, edge: 0xe4dbca })),
    letters: [{ on: [0, 10, 5.4, 13.6], text: 'STAYBRIDGE', w: 7.4, h: 1.2, c: 0x4a2f26, out: 0.36, font: SERIF }, { on: [0, 10, 5.4, 12.1], text: 'SUITES', w: 3.6, h: 0.8, c: 0x4a2f26, out: 0.36, font: SERIF }, { on: [0, 8, 10.9, 4.9], text: '5735', w: 1.5, h: 0.46, c: 0x4a2f26, out: 5.32 }],
    door: SB.way(10.9, 0),
    wide: 4.6,
    porch: { v: [0.2, 5.2], w: 8.6, y: 4.3, thick: 0.9, c: 0xe4dbca, post: 0xa39278, posts: [1.2, 1] },
    pylons: [{ at: [-924.6, 3283.4, 0], posts: [[0, 0.9, 17.2, 0x4a2f26]], boards: [[0, 18.9, 7.4, 3, '#4a2f26', '#5a3a2e', [['STAYBRIDGE', 0.38, 0.36, '#f6f0e4', paper(SERIF)], ['SUITES', 0.76, 0.2, '#f6f0e4', paper(SERIF)]]], [0, 20.6, 8.2, 0.34, '#b9bcc0', '#8a8d92', []]] }],
    dates: [[...SB.at(1.6, 6), 6.6], [...SB.at(4, 9), 7.2], [...SB.at(19.4, 5.4), 7.4], [...SB.at(26, 4), 7], [...SB.at(33, 4.2), 7.4], [...SB.at(41, 4), 7.2]],
    shrubs: [[...SB.at(4.6, 2), 0.8], [...SB.at(2.4, 2), 0.7], [...SB.at(17.4, 1.8), 0.8], [...SB.at(22, 1.6), 0.7]],
    palms: [[-929, 3268, 9], [-927, 3275, 10]],
    folk: [[...SB.at(14.2, 6.6), SB.yaw + 0.5]],
    menu: 'staybridge-stadium',
    hint: 'a key, the evening social',
    size: 34,
  },
];
