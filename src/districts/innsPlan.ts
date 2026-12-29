// The big hotel names round the Strip, in numbers, after the map's outlines (OpenStreetMap), aerial photographs and photographs from the street: Marriott, Embassy
// Suites, Hyatt Place, Holiday Inn Express, Residence Inn, DoubleTree. How they are written down: innPlan.ts; built by heroInns.district.ts.
import type { Inn } from './innPlan.ts';
import { front } from './motelTownPlan.ts';

const SERIF = "bold #px Georgia, 'Times New Roman', serif";
const SCRIPT = "italic bold #px Georgia, serif";

/** The Marriott's north front, its door under the round roof; its side on the convention centre's street. */
const M = front([1431.66, -1901.24], [1358.64, -1901.77]);
/** The Embassy Suites' east and west fronts. */
const EE = front([1961.76, 467.5], [1962.61, 420.59]);
/** The Hyatt Place's front, turned to Paradise Road. */
const H = front([1970.43, 846.4], [1919.11, 859.32]);
/** The Holiday Inn Express' end on Tropicana Avenue. */
const X = front([687.66, 1685.88], [667.49, 1685.72]);
/** The Residence Inn at the Hughes Center: its long front with the drive. */
const R = front([1509.57, -69.12], [1546.2, -109]);
/** The DoubleTree's end with the drive, and its front on Flamingo Road. */
const DE = front([1960.8, -59.4], [1961.32, -91.26]);
const DN = front([1961.32, -91.26], [1901.3, -91.9]);

const STUCCO = { wash: 'rgba(255,214,150,0.24)', door: ['#4a4a4c', '#17171a'], frame: '#d9dcdd' } as const;

export const CHAIN_HOTELS: readonly Inn[] = [
  {
    key: 'marriott',
    ids: ['way/313762432'],
    name: 'Las Vegas Marriott',
    at: { x: 1396, z: -1887 },
    paint: { wall: '#ffffff', glass: [70, 140, 142], frame: '#dfe6e2' },
    pier: 0xe6ddcc,
    skins: [{ ...STUCCO, wall: ['#e6ddcc', '#4b453b'] }],
    blocks: [
      { ring: [[1431.66, -1901.24], [1358.64, -1901.77], [1358.62, -1898.29], [1355.13, -1898.31], [1355.08, -1891.26], [1358.56, -1891.23], [1358.51, -1884.47], [1431.5, -1884.2]], foot: 5.4, floor: 3.05, top: 45.05, low: 'l......w',
        walls: ['P2.6 [W3.5] P2.6', 'P1', 'P1', 'P2 W3 P2', 'P1', 'P1', 'P2.6 [W3.5] P2.6', 'P2.4 [W3.8 P1] P2'], caps: [[-0.5, 1.5, 0.35, 0xe6ddcc], [1.5, 1.8, 0.5, 0xd2c5ae]] },
      { ring: [[1431.5, -1884.3], [1396.11, -1884.3], [1396, -1870.52], [1431.42, -1870.26]], foot: 4.6, floor: 3.4, top: 8, low: 'x.ww', walls: ['P1', 'P1', 'P2 [W4] P2', 'P2 [W4] P2'], caps: [[-0.3, 0.9, 0.25, 0xd2c5ae]] },
    ],
    bays: [{ on: [0, 0, 26.5, 46.5], y: [5.4, 46.8], out: 1.1, c: 0xe6ddcc }, { on: [0, 0, 32, 41], y: [8.4, 47.6], out: 3.4, c: 0xe6ddcc, drum: 9.8 }, { on: [0, 6, 26.5, 46.5], y: [5.4, 46.8], out: 0.8, c: 0xe6ddcc, glass: [9, 8, 44] }],
    crests: [{ on: [0, 0, 36.5, 46.5], shape: 'arch', w: 27, h: 5.4, c: 0xe6ddcc, out: 1.15, deep: 1.4, edge: 0xd2c5ae }, { on: [0, 6, 36.5, 46.5], shape: 'arch', w: 27, h: 5.4, c: 0xe6ddcc, out: 0.85, deep: 1.4, edge: 0xd2c5ae }],
    letters: [{ on: [0, 0, 36.5, 49], text: 'Marriott', w: 9.4, h: 2, c: 0xc4162a, out: 1.2, font: SERIF }, { on: [0, 6, 36.5, 49], text: 'Marriott', w: 9.4, h: 2, c: 0xc4162a, out: 0.9, font: SERIF }],
    door: M.way(36.5, 1.1),
    wide: 7,
    porch: { v: [0.4, 14.2], w: 22, y: 5.1, thick: 0.9, c: 0xe9dfc9, post: 0xe6ddcc, posts: [1, 2], vault: [2.6, 0xb9a98c] },
    pylons: [{ at: [1424.5, -1917.6, Math.PI], posts: [[0, 2.3, 1.2, 0x2a2a2e]], boards: [[0, 3.7, 2.5, 5, '#f4f2ee', '#fff6ea', [['M', 0.26, 0.24, '#c4162a', SERIF.replace('#px', '100px')], ['Marriott', 0.47, 0.11, '#1c1c20', SERIF.replace('#px', '100px')], ['LAS VEGAS', 0.6, 0.06, '#1c1c20']]]] }],
    palms: [[1364, -1916.8, 9.4], [1370.6, -1917.2, 10.2], [1411, -1917, 9.8], [1417.6, -1916.8, 10.4], [1435.2, -1893, 9], [1435.2, -1880, 9.6]],
    shrubs: [[1376, -1903.4, 0.8], [1410.6, -1903.2, 0.8], [1416, -1903, 0.7], [1370, -1903.6, 0.7]],
    folk: [[...M.at(31.4, 3.2), M.yaw + 0.7], [...M.at(42, 2.8), M.yaw - 0.5]],
    size: 34,
  },
  {
    key: 'embassy-suites',
    ids: ['way/329178205'],
    name: 'Embassy Suites',
    at: { x: 1930, z: 443 },
    paint: { wall: '#ffffff', glass: [48, 54, 62], frame: '#c9c9c4' },
    pier: 0xf0eee8,
    skins: [{ ...STUCCO, wall: ['#f0eee8', '#4c4a45'] }],
    blocks: [{
      ring: [[1961.76, 467.5], [1962.61, 420.59], [1909.45, 420.6], [1909.45, 415.22], [1897.56, 415.22], [1897.35, 466.22]], foot: 3.6, floor: 2.95, top: 18.35, low: 'www.ww', walls: 'P1.4 [W3.6] P1.4',
      caps: [[-0.35, 0.9, 0.25, 0xf0eee8], [0.9, 1.15, 0.42, 0x4a4c52]], roof: 0x4c4f55, clean: true,
    }],
    bays: [
      ...([[0, 46.9], [1, 53.2], [4, 51], [5, 64.4]] as const).flatMap(([side, l]) => [6.4, l - 6.4].map((u) => ({ on: [0, side, u - 2.7, u + 2.7] as const, y: [0, 20.4] as const, out: 0.55, c: 0x4a4c52, glass: [2.4, 3.6, 18] as const, hat: [0.45, 1.9, 0xe9e7e0, true] as const }))),
    ],
    crests: [{ on: [0, 0, 23.4, 18.4], shape: 'step', w: 17, h: 4, c: 0xf0eee8, out: 0.35, deep: 0.9 }, { on: [0, 4, 25.5, 18.4], shape: 'step', w: 17, h: 4, c: 0xf0eee8, out: 0.35, deep: 0.9 }],
    letters: [{ on: [0, 0, 23.4, 20.2], text: 'EMBASSY SUITES', w: 9.6, h: 1.2, c: 0x3b4653, out: 0.4 }, { on: [0, 4, 25.5, 20.2], text: 'EMBASSY SUITES', w: 9.6, h: 1.2, c: 0x3b4653, out: 0.4 }],
    door: EE.way(23.4, 0),
    wide: 4.6,
    porch: { v: [0.1, 17.6], w: 8.4, y: 4.6, thick: 0.8, c: 0x3c3f45, post: 0x4a4c52, posts: [0.7, 3] },
    pylons: [{ at: [...EE.at(33, 16), EE.yaw], posts: [[0, 2, 0.8, 0x4a4c52]], boards: [[0, 2.1, 3.6, 2.4, '#3c3f45', '#33363c', [['EMBASSY', 0.36, 0.26, '#ffffff'], ['SUITES', 0.62, 0.26, '#ffffff'], ['by Hilton', 0.86, 0.12, '#ffffff']]]] }],
    palms: [[1968, 428, 8.6], [1968.6, 460, 9.2], [1967.4, 434, 7.8], [1893.6, 426, 9], [1893, 440, 8.4], [1893.4, 455, 9.4]],
    shrubs: [[1965.4, 456, 0.8], [1965.4, 460.6, 0.7], [1965.6, 430.6, 0.8], [1965.6, 426, 0.7]],
    folk: [[...EE.at(20.4, 2.2), EE.yaw + 0.6]],
    size: 34,
  },
  {
    key: 'hyatt-place',
    ids: ['way/221669606'],
    name: 'Hyatt Place',
    at: { x: 1950, z: 874 },
    paint: { wall: '#ffffff', glass: [44, 48, 54], frame: '#5a4434' },
    pier: 0xf1efe9,
    skins: [{ ...STUCCO, wall: ['#f1efe9', '#4c4a45'] }],
    blocks: [{
      ring: [[1942.85, 898.33], [1936.53, 873.46], [1958.93, 867.82], [1965.05, 891.91], [1983.83, 887.18], [1975.7, 855.15], [1972.83, 855.88], [1970.43, 846.4], [1919.11, 859.32], [1922.25, 871.64], [1919.26, 872.4], [1926.87, 902.35]],
      foot: 3.6, floor: 2.95, top: 18.35, low: 'wlwww.wwwwww', walls: ['P2 [W3.1/c97a48 P1.9/f1efe9]', 'P1.6 [W3.1/c97a48 P1.9/f1efe9]', 'P2 [W3.1/c97a48 P1.9/f1efe9]', 'P1.6 [W3.1/c97a48 W3.1/c97a48 P1.8/f1efe9]', 'P1.6 [W3.1/c97a48 W3.1/c97a48 P1.8/f1efe9]', 'P1', 'P1.4 W3.1/c97a48 W3.1/c97a48 P2', 'P2/f1efe9 [W3.1/c97a48 W3.1/c97a48 P1.9/f1efe9]', 'P2 W3.1/c97a48 W3.1/c97a48 P3', 'P1', 'P1.6 [W3.1/c97a48 W3.1/c97a48 P1.8/f1efe9]', 'P1.6 [W3.1/c97a48 W3.1/c97a48 P1.8/f1efe9]'],
      caps: [[-0.35, 1, 0.22, 0xf6f4ee], [1, 1.25, 0.42, 0xffffff]],
    }],
    bays: [{ on: [0, 7, 20.4, 32.4], y: [3.6, 18.7], out: 0.5, c: 0xf1efe9, glass: [7.6, 4.4, 17.4] }],
    crests: [{ on: [0, 7, 26.4, 18.7], shape: 'peak', w: 15, h: 5.6, c: 0xf6f4ee, out: 0.6, deep: 1.1, edge: 0xffffff }, { on: [0, 7, 5.2, 18.6], shape: 'arch', w: 7, h: 2.7, c: 0xf6f4ee }, { on: [0, 7, 47.4, 18.6], shape: 'arch', w: 7, h: 2.7, c: 0xf6f4ee }, { on: [0, 4, 16.5, 18.6], shape: 'arch', w: 7, h: 2.7, c: 0xf6f4ee }, { on: [0, 10, 15.4, 18.6], shape: 'arch', w: 7, h: 2.7, c: 0xf6f4ee }],
    glow: [[0, 7, 19.4, 0xf2f4ff], [0, 4, 19.4, 0xf2f4ff], [0, 10, 19.4, 0xf2f4ff]],
    letters: [{ on: [0, 7, 26.4, 20.1], text: 'HYATT PLACE', w: 10, h: 1.35, c: 0x4a4a4e, out: 0.65 }],
    door: H.way(26.4, 0.5),
    wide: 5,
    porch: { v: [0.4, 19], w: 15, y: 4.6, thick: 1, c: 0xf6f4ee, post: 0xf1efe9, posts: [0.9, 2], gable: [3, 0xd9d6cc] },
    dates: [[...H.at(14.6, 14), 7.4], [...H.at(38.4, 14), 7.8], [...H.at(12.6, 6), 6.4], [...H.at(40.4, 6), 6.8]],
    shrubs: [[...H.at(16, 10), 0.8], [...H.at(36.8, 10), 0.8], [...H.at(8, 1.8), 0.7], [...H.at(45, 1.8), 0.7]],
    folk: [[...H.at(30.4, 2.8), H.yaw - 0.6]],
    size: 38,
  },
  {
    key: 'hie-tropicana',
    ids: ['way/118363803'],
    name: 'Holiday Inn Express',
    at: { x: 678, z: 1712 },
    paint: { wall: '#ffffff', glass: [56, 74, 84], frame: '#3c3e42' },
    pier: 0xf3f1ec,
    skins: [{ ...STUCCO, wall: ['#f3f1ec', '#4d4b46'] }],
    blocks: [{
      ring: [[665.59, 1710.56], [668.16, 1710.52], [668.87, 1752.64], [688.78, 1752.3], [687.66, 1685.88], [667.49, 1685.72], [667.7, 1698.59], [665.39, 1698.62]], foot: 4.2, floor: 3.05, top: 13.35, low: '.w.wlw.w',
      walls: ['P1', 'P1.4 [W3.5 W3.5/8f8b84]', 'P3/f3f1ec W3/8f8b84 P7/f3f1ec W3/8f8b84 P3/f3f1ec', 'P1.4 [W3.5 W3.5/8f8b84]', 'P1.6/f3f1ec P5.4/b9502e W3/b9502e P5.6/9b938a W3/f3f1ec P1.6/f3f1ec', 'P1.2 [W3.5]', 'P1', 'P1.2/b9502e [W3.4/b9502e]'],
      caps: [[-0.3, 1.1, 0.2, 0xf3f1ec]],
    }],
    bays: [{ on: [0, 4, 0, 1.4], y: [4.7, 14.6], out: 0.7, c: 0xf6f4f0 }, { on: [0, 4, 18.7, 20.1], y: [4.7, 14.6], out: 0.7, c: 0xf6f4f0 }, { on: [0, 4, 0, 20.1], y: [13.5, 14.6], out: 0.7, c: 0xf6f4f0 }],
    letters: [{ on: [0, 4, 4.6, 11.4], text: 'Holiday Inn', w: 4.6, h: 0.95, c: 0x3f9a3c, out: 0.36, font: SCRIPT }, { on: [0, 4, 4.6, 10.2], text: 'Express', w: 3.6, h: 1, c: 0x2c62b8, out: 0.36, font: SCRIPT }, { on: [0, 4, 4.6, 9.2], text: '& Suites', w: 2.3, h: 0.6, c: 0xf6f4f0, out: 0.36, font: SCRIPT }],
    door: X.way(10.1, 0),
    wide: 4.6,
    porch: { v: [0.2, 12.4], w: 11, y: 4.7, thick: 0.55, c: 0x5a4334, post: 0xc9c0b0, posts: [1, 2], u: 0.4 },
    pylons: [{ at: [692.6, 1671, Math.PI], posts: [[0, 1.6, 1, 0x8f8b84]], boards: [[0, 2.6, 3, 3, '#3f9a3c', '#48b044', [['H', 0.42, 0.62, '#ffffff', SCRIPT.replace('#px', '100px')]]], [0, 0.75, 3, 0.6, '#2c62b8', '#3470cc', [['Holiday Inn Express', 0.52, 0.56, '#ffffff', SCRIPT.replace('#px', '100px')]]]] }],
    palms: [[663, 1693, 7.6], [662.6, 1706, 8]],
    shrubs: [[...X.at(3, 1.4), 0.7], [...X.at(17.4, 1.4), 0.7]],
    folk: [[...X.at(13.6, 2), X.yaw - 0.4]],
    size: 24,
  },
  {
    key: 'residence-hughes',
    ids: ['way/205497576', 'way/1460748280'],
    name: 'Residence Inn Hughes Center',
    zone: 'Hughes Center',
    at: { x: 1513, z: -103 },
    paint: { wall: '#ffffff', glass: [66, 124, 136], frame: '#f2eee6' },
    pier: 0xecdccb,
    skins: [{ ...STUCCO, wall: ['#ecdccb', '#4b433a'], base: [4.6, '#cbb79f', '#40382e'] }],
    blocks: [{
      ring: [[1488.21, -106.13], [1475.55, -92.34], [1499.68, -70.39], [1503.56, -74.61], [1509.57, -69.12], [1546.2, -109], [1538.82, -115.71], [1542.13, -119.31], [1520.43, -139.07], [1509.86, -127.55], [1527.5, -111.49], [1506.93, -89.09]],
      foot: 4.6, floor: 3, top: 34.6, low: 'www.wwwwwwww', walls: ['P1.2 [W3.4] P1.2', 'P1.2 [W3.4] P1.2', 'P1', 'P1 [W3.4] P1', 'P1.2 [W3.4] P1.2', 'P1 [W3.4] P1', 'P1', 'P1.2 [W3.4] P1.2', 'P1.2 [W3.4] P1.2', 'P1.2 [W3.4] P1.2', 'P1.2 [W3.4] P1.2', 'P1.2 [W3.4] P1.2'],
      caps: [[-3.1, -2.8, 0.18, 0xf6eee2], [-0.35, 1.1, 0.25, 0xecdccb], [1.1, 1.4, 0.5, 0xf6eee2]],
    }],
    bays: [{ on: [0, 4, 20, 34.2], y: [4.6, 35.8], out: 0.9, c: 0xf0e2d2, glass: [6.6, 7, 32] }, { on: [0, 4, 0.2, 4.6], y: [0, 34.6], out: 0.35, c: 0xe3cfba }, { on: [0, 4, 49.6, 54], y: [0, 34.6], out: 0.35, c: 0xe3cfba }],
    crests: [{ on: [0, 4, 27.1, 35.7], shape: 'arch', w: 14.2, h: 4.8, c: 0xf0e2d2, out: 0.95, deep: 1.3, edge: 0xf6eee2 }],
    letters: [{ on: [0, 4, 27.1, 38.2], text: 'Residence Inn', w: 8.4, h: 1.5, c: 0x6a2a2c, out: 1, font: SERIF }, { on: [0, 4, 27.1, 36.7], text: 'Marriott', w: 3.8, h: 0.9, c: 0xb01c2c, out: 1, font: SERIF }, { on: [0, 7, 14.6, 33], text: 'Residence Inn', w: 8.4, h: 1.5, c: 0x6a2a2c, out: 0.05, font: SERIF }],
    door: R.way(27.1, 0.9),
    wide: 5.4,
    porch: { v: [0.6, 14.6], w: 14, y: 5, thick: 0.9, c: 0xf0e2d2, post: 0xe3cfba, posts: [1.1, 2], hip: [3.4, 2.4, 0x55707e] },
    dates: [[...R.at(16, 3.4), 6.8], [...R.at(38.4, 3), 7], [...R.at(10, 3), 6.2], [...R.at(45, 3), 6.4]],
    shrubs: [[...R.at(13, 1.8), 0.8], [...R.at(41.4, 1.8), 0.8]],
    folk: [[...R.at(22.6, 3), R.yaw + 0.5]],
    size: 36,
  },
  {
    key: 'doubletree',
    ids: ['way/1017290143'],
    name: 'DoubleTree East Flamingo',
    zone: 'East Flamingo Road',
    at: { x: 1932, z: -76 },
    paint: { wall: '#ffffff', glass: [50, 46, 44], frame: '#d8d4ca' },
    pier: 0xf0eee6,
    skins: [{ ...STUCCO, wall: ['#f0eee6', '#4d4b45'] }],
    blocks: [{
      ring: [[1942.79, -73.09], [1942.61, -59.58], [1960.8, -59.4], [1961.32, -91.26], [1901.3, -91.9], [1900.96, -60.94], [1919.91, -60.78], [1920.08, -73.4]], foot: 4.2, floor: 3, top: 22.2, low: 'ww.w..ww', walls: 'P1.3 [W3.6] P1.3',
      caps: [[-0.3, 1, 0.16, 0xf0eee6], [1, 1.2, 0.28, 0xffffff]],
    }],
    bays: [{ on: [0, 3, 49, 58], y: [0, 9.6], out: 0.3, c: 0x9c948a }],
    crests: [{ on: [0, 3, 9, 22.6], shape: 'arch', w: 16, h: 3.4, c: 0xf0eee6, out: 0.3, deep: 0.9, edge: 0xffffff }],
    letters: [{ on: [0, 3, 9, 24.4], text: 'DOUBLETREE', w: 11.6, h: 1.4, c: 0x4a4440, out: 0.35, font: SERIF }, { on: [0, 2, 16, 21.6], text: 'DOUBLETREE', w: 9.6, h: 1.1, c: 0x4a4440, out: 0.05, font: SERIF }],
    door: DE.way(19, 0),
    wide: 5,
    porch: { v: [0.2, 12.2], w: 12.6, y: 4.6, thick: 1.2, c: 0xe9e4d8, post: 0xb9b0a2, posts: [1, 2], hip: [4.6, 3.4, 0x6d7a80] },
    pylons: [{ at: [...DE.at(28.6, 14.6), DE.yaw], posts: [[0, 1.4, 0.7, 0x5a4a5e]], boards: [[0, 1.6, 2.4, 1.7, '#5a3a5e', '#6a4470', [['DOUBLETREE', 0.42, 0.2, '#ffffff', SERIF.replace('#px', '100px')], ['by Hilton', 0.7, 0.14, '#ffffff']]]] }],
    palms: [[...DN.at(-3.9, 3), 10.4], [1978, -83, 9.6], [1978.4, -70, 10]],
    shrubs: [[1963.4, -70.4, 0.7], [1963.4, -87, 0.7]],
    folk: [[...DE.at(15.4, 2.4), DE.yaw + 0.5]],
    size: 32,
  },
];
