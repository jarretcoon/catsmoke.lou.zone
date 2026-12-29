// Houses of downtown that are no motels, in numbers, after the map's outlines (OpenStreetMap), aerial photographs and photographs from the street: the Bridger Inn, the
// John E. Carson, the English Hotel with the Pepper Club, the Bunkhouse Saloon. How they are written down: innPlan.ts; built by heroInns.district.ts.
import type { Inn } from './innPlan.ts';
import { front } from './motelTownPlan.ts';

const QUARTER = Math.PI / 2;
/** The Bridger Inn on Main Street, its long side on Bridger Avenue; its second house on the next lot. */
const B = front([2237.94, -6025.59], [2232.09, -6014.78]);
const B2 = front([2212.33, -5978.28], [2207.63, -5969.48]);
/** The John E. Carson: Carson Avenue, 6th Street. */
const CA = front([2875.69, -5881.45], [2910.11, -5862.78]);
const C6 = front([2910.11, -5862.78], [2923.45, -5888.87]);
/** The English Hotel: its end on Coolidge Avenue, its long side on Main Street. */
const E = front([1814.68, -5123.39], [1831.04, -5114.68]);
const EM = front([1839.46, -5169.53], [1814.68, -5123.39]);
const PC = front([1835.67, -5112.95], [1847.38, -5106.93]);
/** The Bunkhouse on 11th Street, its yard to the left. */
export const BK = front([3441.41, -5626.35], [3446.98, -5638]);
export const BKY = front([3417.74, -5637.44], [3441.41, -5626.35]);

const [BONE, GREY, WINE] = ['efe9dc', '69707b', 0x7c1f38];

export const TOWN_HOUSES: readonly Inn[] = [
  {
    key: 'bridger',
    ids: ['way/207630732', 'way/207630735'],
    name: 'Bridger Inn Hotel',
    zone: 'Bridger Inn',
    at: { x: 2246, z: -5992 },
    paint: { wall: '#ffffff', glass: [58, 68, 78], frame: '#e9e9e6' },
    pier: 0xefe9dc,
    skins: [{ wall: ['#737a85', '#2c2f34'], brick: true, wash: 'rgba(0,0,0,0)', door: ['#7c1f38', '#2e0c15'], frame: '#e9e9e6' }],
    blocks: [
      { ring: B.box(0, 12.3, -41.3, 0), foot: 3, floor: 2.75, top: 14, low: '...w', walls: [`P4.4/${BONE} W3/${GREY} P4.9/${BONE}`, `P3/${BONE} [W3/${GREY} P4.4/${BONE}]`, `P4/${BONE} W3/${GREY} P4/${BONE}`, `P3/${BONE} [W3/${GREY} P4.4/${BONE}]`], caps: [[-0.35, 0.7, 0.14, WINE]] },
      { ring: B2.box(0, 9.98, -41.2, 0), foot: 3, floor: 2.75, top: 8.5, low: '.w.w', walls: `P1.6/${BONE} [W3/${GREY} P2.6/${BONE}]`, caps: [[-0.35, 0.6, 0.14, WINE]] },
    ],
    bays: [{ on: [0, 0, 7.4, 12.3], y: [2.6, 16.6], out: 0.32, c: 0xefe9dc, hat: [0.04, 0.35, WINE] }, { on: [0, 1, 0, 5.6], y: [2.6, 16.6], out: 0.32, c: 0xefe9dc, hat: [0.04, 0.35, WINE] }],
    door: B.way(2.5, 0),
    wide: 2.4,
    canopies: [{ on: [0, 0, 0.1, 5.2], y: 2.95, thick: 0.55, out: 1.5, c: WINE }, { on: [0, 3, 37.6, 41.2], y: 2.95, thick: 0.55, out: 1.2, c: WINE }],
    letters: [
      { on: [0, 0, 2.7, 3.22], text: 'Bridger Inn', w: 3.4, h: 0.36, c: 0xf6efe6, out: 1.5, font: "bold #px Georgia, 'Times New Roman', serif" },
      { on: [0, 3, 39.4, 3.22], text: 'Bridger Inn', w: 2.6, h: 0.32, c: 0xf6efe6, out: 1.2, font: "bold #px Georgia, 'Times New Roman', serif" },
      { on: [0, 0, 2.4, 5.6], text: '301', w: 1.3, h: 0.6, c: 0x3a3034, out: 0.3, dead: true },
      { on: [0, 0, 2.4, 4.95], text: 'S. MAIN', w: 2, h: 0.4, c: 0x3a3034, out: 0.3, dead: true },
      { on: [0, 1, 2.8, 15.7], text: 'BRIDGER INN', w: 4.9, h: 0.8, c: 0x6e2230, out: 0.32 },
      { on: [0, 1, 2.8, 14.7], text: 'HOTEL', w: 2.9, h: 0.8, c: 0x6e2230, out: 0.32 },
    ],
    fences: [[[B.at(-0.6, 2.6), B.at(1, 2.6)], 1, 0xa83248], [[B.at(-0.6, 2.6), B.at(-0.6, -4)], 1, 0xa83248]],
    palms: [[...B.at(9.4, 1.8), 6.2], [...B.at(10.8, 2), 5.6]],
    shrubs: [[...B.at(7, 1.1), 0.5], [...B.at(12, 1.2), 0.5]],
    cars: [front(B2.at(10, 6), B2.at(10, -34)).cars(3, 3, 9)],
    yards: [[B.at(12.5, -1), B.at(30, -1), B.at(30, -40), B.at(12.5, -40)]],
    folk: [[...B.at(4.6, 1.6), B.yaw + 0.5]],
    pylons: [{
      at: [...B.at(-0.75, 0.5), B.yaw + QUARTER], posts: [], light: 0xffe8d0,
      boards: [[0, 12.4, 2.6, 1.3, '#f4efe4', '#f2dcc0', [['Bridger', 0.32, 0.5, '#5a1626', "italic bold 100px Georgia, serif"], ['Inn', 0.76, 0.42, '#5a1626', "italic bold 100px Georgia, serif"]]], [0, 11.05, 2.3, 0.86, '#f4efe4', '#f2dcc0', [['Hotel', 0.52, 0.78, '#1c1c20', "italic bold 100px Georgia, serif"]]]],
    }],
  },
  {
    key: 'john-e-carson',
    ids: ['way/204714496'],
    name: 'John E. Carson Building',
    zone: 'John E. Carson',
    at: { x: 2900, z: -5886 },
    paint: { wall: '#ffffff', glass: [54, 62, 70], frame: '#dfe3e6' },
    pier: 0xefefec,
    skins: [{ wall: ['#efefec', '#47464a'], brick: true, base: [0.55, '#8cc0e8', '#27405a'], wash: 'rgba(255,214,150,0.28)', door: ['#2c3a4a', '#0e1318'], frame: '#dfe3e6' }],
    blocks: [{
      ring: [[2875.69, -5881.45], [2910.11, -5862.78], [2923.45, -5888.87], [2886.55, -5908.78], [2882.78, -5899.72], [2898.42, -5891.26], [2901.7, -5884.45], [2903.88, -5888.45], [2910.82, -5884.69], [2907.01, -5877.68], [2888.9, -5887], [2879.3, -5888.2]],
      foot: 3.3, floor: 3, top: 6.3, low: 'ss..w.......', walls: ['P2 [W2.6 P2.6] P1', 'P1.6 [W2.6 P2.6] P1', 'P2 [W2.6 P3.4] P1', 'P1 [W2.4 P2.4]', 'P1', 'P1', 'P1', 'P1', 'P1', 'P1', 'P2 [W2.4 P3]', 'P1 [W2.4 P2]'],
      caps: [[-0.15, 0.35, 0.3, 0x8cc0e8]],
    }],
    door: C6.way(6.4, 0),
    wide: 2.4,
    canopies: [{ on: [0, 0, 0, 39.2], y: 3.25, thick: 0.28, out: 1.1, c: 0x8cc0e8 }, { on: [0, 1, 0, 29.3], y: 3.25, thick: 0.28, out: 1.1, c: 0x8cc0e8 }],
    letters: [{ on: [0, 1, 6.4, 3.85], text: 'CARSON KITCHEN', w: 3.8, h: 0.36, c: 0x2c3a4a, out: 0.32 }, { on: [0, 1, 21.6, 3.85], text: '124 S. 6TH', w: 2.2, h: 0.32, c: 0x2c3a4a, out: 0.32, dead: true }],
    pylons: [{
      at: [...CA.at(CA.l - 1.4, 1.6), CA.yaw + QUARTER], posts: [], light: 0xbfe0ff,
      boards: [[0, 5.7, 3.1, 0.42, '#2356b0', '#1d4a9c', [['JOHN E. CARSON', 0.52, 0.7, '#ffffff']]], [0, 5, 3.6, 0.86, '#2356b0', '#1d4a9c', [['HOTEL', 0.52, 0.86, '#ffffff', "900 100px 'Rockwell Extra Bold', Rockwell, Georgia, serif"]]], [0, 4.32, 2.8, 0.38, '#2356b0', '#1d4a9c', [['NO VACANCY', 0.52, 0.72, '#ffd0c0']]]],
    }],
    menu: 'carson-kitchen',
    hint: 'a plate, and a seat at the counter',
    folk: [[...C6.at(8.6, 1.7), C6.yaw - 0.4], [...C6.at(4, 1.9), C6.yaw + 1.4]],
    size: 16,
  },
  {
    key: 'english-hotel',
    ids: ['way/1213435842', 'way/1213435844'],
    name: 'The English Hotel',
    zone: 'The Arts District',
    at: { x: 1842, z: -5138 },
    paint: { wall: '#ffffff', glass: [62, 74, 72], frame: '#4a4a44' },
    pier: 0xeeebe4,
    skins: [{ wall: ['#eeebe4', '#48453f'], brick: true, wash: 'rgba(255,214,150,0.2)', door: ['#2a2a28', '#101010'], frame: '#4a4a44' }],
    blocks: [
      { ring: E.box(0, 18.5, -52.4, 0), foot: 4.2, floor: 3.6, top: 11.4, low: '.h.h', walls: ['P1', 'P1.6 [G3/ffffff P.3 G1.6/a8c79c P.3 G3/dfe6e2 P.3] P1.4', 'P1', 'P1.6 [G3/ffffff P.3 G1.6/a8c79c P.3 G3/dfe6e2 P.3] P1.4'], caps: [[-0.2, 1.5, 0.22, 0xeeebe4]], roof: 0xd9d6cd },
      { ring: PC.box(0, 13.2, -19.4, 0), foot: 4.4, floor: 3, top: 4.4, low: 'hh.a', walls: 'P1', caps: [[-0.2, 0.9, 0.2, 0x2c4a40]], skin: 0, roof: 0xd9d6cd },
    ],
    door: EM.way(30, 0),
    wide: 3.6,
    canopies: [{ on: [0, 3, 27, 33], y: 3.3, thick: 0.3, out: 2, c: 0x3a3a36 }],
    letters: [
      { on: [0, 0, 5, 11.4], text: 'THE ENGLISH', w: 7, h: 1.1, c: 0x4a4a48, out: 0.36, font: 'bold #px Georgia, serif' },
      { on: [0, 0, 5, 10.1], text: 'HOTEL', w: 3.2, h: 0.6, c: 0x4a4a48, out: 0.36, font: 'bold #px Georgia, serif' },
      { on: [0, 0, 1.6, 12.4], text: '921', w: 1.4, h: 0.5, c: 0x4a4a48, out: 0.36 },
      { on: [0, 2, 9.2, 11], text: 'THE ENGLISH HOTEL', w: 9.6, h: 0.95, c: 0x4a4a48, out: 0.36, font: 'bold #px Georgia, serif' },
      { on: [0, 3, 8.4, 12.2], text: 'THE ENGLISH HOTEL', w: 8.6, h: 0.8, c: 0x4a4a48, out: 0.36, font: 'bold #px Georgia, serif' },
      { on: [1, 0, 6.6, 4.85], text: 'THE PEPPER CLUB', w: 6.4, h: 0.5, c: 0xf0ece0, out: 0.22 },
    ],
    pool: [[[1854.2, -5140.6], [1857.8, -5138.8], [1864.4, -5151], [1860.8, -5152.9]], [[1861.7, -5157.6], [1875.2, -5150.4], [1865.8, -5133], [1852, -5126.8], [1850, -5135.4]]],
    lows: [[[[1861.7, -5157.6], [1875.2, -5150.4], [1865.8, -5133]], 1.5, 0xeeebe4]],
    dates: [[1871.6, -5150.2, 5], [1863.6, -5134.4, 5]],
    palms: [[1853, -5130.4, 7]],
    shrubs: [[1819, -5120, 0.6], [1822.4, -5118.2, 0.7], [1826.4, -5116, 0.6], [1829, -5114.8, 0.7]],
    folk: [[1868.4, -5144.4, -2], [...EM.at(33.4, 1.8), EM.yaw]],
    size: 24,
  },
  {
    key: 'bunkhouse',
    ids: ['way/1017458242', 'way/1017458243'],
    name: 'Bunkhouse Saloon',
    at: { x: 3428, z: -5634 },
    paint: { wall: '#ffffff', glass: [54, 62, 70], frame: '#e8c9a0' },
    pier: 0xc4694a,
    skins: [{ wall: ['#c86c4c', '#4e2616'], wash: 'rgba(255,190,110,0.4)', door: ['#5e2018', '#240b08'], frame: '#efd9b0' }],
    blocks: [{ ring: BK.box(0, BK.l, -26.1, 0), foot: 3.7, floor: 3, top: 3.7, low: '....', walls: 'P1', caps: [[-0.12, 0.05, 0.12, 0x5a3a24]], roof: 0xd8d4c8, clean: true }],
    door: BK.way(4.1, 0),
    wide: 2,
    ownDoor: true,
    menu: 'bunkhouse',
    hint: 'a drink, and a place by the stage',
    leafy: [[...BK.at(18.5, -10.6), 6.4], [...BK.at(17, -24.6), 5.4]],
    shrubs: [[...BK.at(-3, 0.4), 0.5], [...BK.at(-6, 0.6), 0.6]],
    palms: [[...BK.at(-8.8, -1.6), 8.4]],
    lawns: [],
    folk: [[...BK.at(17.4, -6.8), 1.2], [...BK.at(18.8, -15.4), -2], [...BK.at(6.4, 1.3), BK.yaw + 0.8]],
    pylons: [{ at: [...BK.at(-3.4, 2.1), BK.yaw], posts: [[-0.95, 0.09, 1.1, 0x141414], [0.95, 0.09, 1.1, 0x141414]], light: 0xfff2d8, boards: [[0, 1.75, 2.2, 1.3, '#141414', '#141414', [['BUNKHOUSE', 0.32, 0.36, '#ffffff', "900 100px 'Rockwell Extra Bold', Rockwell, Georgia, serif"], ['SALOON', 0.58, 0.18, '#ffffff'], ['ENTRANCE', 0.82, 0.2, '#ffffff']]]] }],
    size: 26,
  },
];
