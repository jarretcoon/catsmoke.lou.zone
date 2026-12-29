// The motels of Fremont Street and the blocks beside it, in numbers, after the map's outlines (OpenStreetMap), an aerial photograph and photographs from the
// street. The same kind of numbers as the Boulevard's (motelRowPlan.ts); motelRow.district.ts builds them all, motelTownSigns.ts makes their signs.
import type { Motel, P } from './motelRowPlan.ts';

/** A front of the map, from its left corner to its right one for whoever looks at it: u metres along it, v metres out of it. */
export interface Front {
  readonly at: (u: number, v: number) => P;
  readonly yaw: number;
  readonly l: number;
  /** An outline between two depths, walked with its outside on the right: its sides are front, right, back, left. */
  readonly box: (u0: number, u1: number, v0: number, v1: number) => P[];
  /** A place on it and the way it looks, turned by `turn` to the left. */
  readonly way: (u: number, v: number, turn?: number) => readonly [number, number, number];
  /** Cars side by side along it, their noses to the wall: the first at u, `n` of them. */
  readonly cars: (u: number, v: number, n: number, step?: number) => readonly [number, number, number, number, number, number];
}
export function front(a: P, c: P): Front {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const yaw = Math.atan2(-uz, ux);
  const at = (u: number, v: number): P => [a[0] + ux * u - uz * v, a[1] + uz * u + ux * v];
  return {
    at, yaw, l,
    box: (u0, u1, v0, v1) => [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)],
    way: (u, v, turn = 0) => [...at(u, v), yaw + turn],
    cars: (u, v, n, step = 2.75) => [...at(u, v), ux * step, uz * step, n, yaw],
  };
}
const QUARTER = Math.PI / 2;

/** The Downtowner on 8th Street, its rooms along Ogden Avenue. */
const D = front([3218.23, -5953.4], [3239.4, -5993.81]);
const DO = front([3239.4, -5993.81], [3200.7, -6013.9]);
/** The Alicia's west wing on Fremont Street. */
const A = front([3615.51, -5655.28], [3622.64, -5651.49]);
/** The Alpine's tiled end on 9th Street. */
export const AL = front([3371.26, -6004.11], [3376.74, -6014.58]);
/** The Dragon's end on 9th Street. */
const DR = front([3310.56, -5886.99], [3315.76, -5897.04]);
/** The Lucky Lady's end on Fremont Street, seen from it. */
export const LL = front([3747.33, -5557.77], [3739.66, -5561.63]);
/** The Travelers' two ends on Fremont Street. */
const TW = front([3513.78, -5710.81], [3523.2, -5706.13]);
const TE = front([3536.39, -5700.74], [3540.65, -5698.46]);
/** The Gables on Fremont Street: its west wing. */
const G = front([3721.84, -5606.33], [3729.75, -5602.1]);
const GE = front([3751.65, -5588.91], [3760.17, -5584.45]);
/** The Villa Inn on Las Vegas Boulevard. */
/** The Oasis: the end of its west wing, and the front with its name; the court with the pool lies between. */
export const OW = front([2921.09, -6222.36], [2930.78, -6217.26]);
export const OA = front([2955.24, -6217.39], [2962.53, -6213.55]);
export const OT = front([2930.78, -6217.26], [2934.88, -6224.97]);
export const V = front([2782.42, -5818.26], [2775.33, -5803.52]);
/** Fergusons: its house on the corner of 11th Street, its first building west of the garden. */
const F = front([3483.18, -5737.55], [3497.39, -5730.12]);
const F1 = front([3453.27, -5742.08], [3462.99, -5737.13]);
/** The long red roof behind Fergusons, on the alley. */
const FB = front([3489.6, -5807.1], [3500.6, -5802.1]);

/** Umbrellas in the Downtowner's court. */
export const COURT: readonly P[] = [D.at(20, -18.4), D.at(26, -24.4)];
/** Fergusons' trailers: middle, length, width, the way they lie, the side their door is on (into the court). */
export const TRAILERS: readonly (readonly [number, number, number, number, number, 1 | -1])[] = [
  [3511.6, -5841.8, 8.4, 2.3, 2.68, 1],
  [3515.1, -5839.7, 8.4, 2.3, 2.68, 1],
  [3519, -5837.6, 8.4, 2.3, 2.68, 1],
  [3522.7, -5836.2, 8.4, 2.3, 2.68, 1],
  [3525.8, -5834, 8.4, 2.3, 2.68, 1],
  [3530.3, -5832.2, 8.4, 2.3, 2.68, 1],
  [3533.9, -5830.2, 8.4, 2.3, 2.68, 1],
  [3539.8, -5822.1, 7.7, 2.4, 1.1, 1],
  [3538.1, -5818.2, 7.7, 2.4, 1.1, 1],
  [3536, -5814.4, 7.7, 2.4, 1.1, 1],
  [3534, -5810.9, 7.7, 2.4, 1.1, 1],
  [3531.7, -5806.8, 7.7, 2.4, 1.1, 1],
  [3530, -5802.9, 7.7, 2.4, 1.1, 1],
  [3527.8, -5799.9, 7.7, 2.4, 1.1, 1],
  [3525.4, -5795.9, 8.6, 2.4, 1.1, 1],
];
/** Lines of bulbs: x, z and height of both ends. */
export const STRINGS: readonly (readonly [readonly [number, number, number], readonly [number, number, number]])[] = [
  [[3472.4, -5757, 5], [3494.2, -5745.4, 5]], [[3476.4, -5764.8, 5], [3498.6, -5752.8, 5]], [[3480.4, -5772.4, 5], [3502.8, -5760.6, 5]], [[3484.6, -5780.2, 5], [3506.8, -5768, 5]],
];

export const TOWN_MOTELS: readonly Motel[] = [
  {
    key: 'downtowner',
    ids: ['relation/3016974'],
    name: 'Downtowner',
    hint: 'a putting green, a cocktail, a green door',
    at: { x: 3210, z: -5983 },
    skins: [{ wall: ['#f3f2ed', '#4c4844'], wash: 'rgba(255,214,160,0.30)', brick: true, door: ['#b7cf2c', '#42500c'], frame: '#8d9498' }],
    blocks: [
      { ring: D.box(0, 29.3, -15.3, 0), sides: 'vxw.', floors: [0, 3.35], eaves: 6.2, skin: 0, over: 0.5 },
      { ring: D.box(29.3, 45.62, -5, 0), sides: 'lwxx', floors: [0, 3.35], eaves: 7, skin: 0, over: 0.05 },
      { ring: D.box(29.3, 45.62, -43.6, -5), sides: 'xg.w', floors: [0, 3.35], eaves: 6.2, skin: 0, over: 0.5 },
      { ring: D.box(0, 16.6, -43.6, -15.3), sides: 'xw..', floors: [0, 3.35], eaves: 6.2, skin: 0, over: 0.1 },
      { ring: D.box(16.6, 29.3, -43.6, -27.45), sides: 'wx.x', floors: [0, 3.35], eaves: 6.2, skin: 0, over: 0.1 },
    ],
    slab: 0x1f4d5c, post: 0xf0efea, rail: 'lines', iron: '#f1f0ec', roof: 0xe4e2da,
    door: D.way(37.45, 0),
    sign: D.way(27.6, -0.9, QUARTER),
    bands: [
      [0, 0, 2.78, 3.36, 0.42, 0x1f4d5c], [1, 0, 2.78, 3.36, 0.42, 0x1f4d5c], [1, 1, 2.78, 3.36, 0.42, 0x1f4d5c], [2, 1, 2.78, 3.36, 0.42, 0x1f4d5c],
      [1, 0, 5.42, 5.62, 0.06, 0x1f4d5c], [1, 1, 5.42, 5.62, 0.06, 0x1f4d5c],
    ],
    piers: [[1, 0, 0.7, 7.45, 3, 1.35, 3.36, 7.75, 0.28, 0x9ca2a4], [1, 1, 4.4, 1, 1, 1.35, 3.36, 7.75, 0.28, 0x9ca2a4], [2, 1, 12.6, 12.8, 3, 1.35, 3.36, 7.55, 0.28, 0x9ca2a4]],
    letters: [
      { on: [1, 0, 8.15, 3.72], text: 'DOWNTOWNER', w: 5.2, h: 0.5, c: 0x2f7f96, out: 0.42 },
      { on: [2, 1, 6.4, 3.72], text: 'DOWNTOWNER', w: 5.2, h: 0.5, c: 0x2f7f96, out: 0.42 },
    ],
    boards: [{ on: [0, 3, 10.2, 3.9], w: 6.4, h: 1.7, lines: ['Downtowner', 'BOUTIQUE HOTEL  •  PUTTERS PARADISE'], back: '#23363f', ink: '#eef2f0' }],
    lows: [[[D.at(0.3, 1.5), D.at(28.6, 1.5)], 0.75, 0xf1f0ea], [[D.at(28.6, 1.5), D.at(28.6, 0.2)], 0.75, 0xf1f0ea]],
    cacti: [2, 4.1, 6.4, 9, 10.6, 13.6, 16, 18.8, 21.4, 23.4, 26].map((u, i) => [...D.at(u, 0.8), 1.7 + ((i * 7) % 5) * 0.32] as const),
    shrubs: [[...D.at(31.6, 0.8), 0.45], [...D.at(33.4, 0.8), 0.4], [...D.at(41.4, 0.8), 0.45], [...D.at(43.6, 0.8), 0.4]],
    lawns: [D.box(17.8, 28.1, -26.2, -16.5)],
    folk: [[...D.at(39.8, 1.8), D.yaw], [...D.at(35, 2), D.yaw + 0.8], [...DO.at(14, 1.4), DO.yaw]],
  },
  {
    key: 'city-center',
    ids: ['way/227014225'],
    name: 'City Center Motel',
    hint: 'one block to everything',
    at: { x: 3140, z: -5950 },
    skins: [{ wall: ['#cf8a70', '#54342a'], wash: 'rgba(255,190,140,0.30)', door: ['#efe0c2', '#4a4130'], frame: '#efe0c2' }],
    blocks: [{
      ring: [[3123.59, -5969.25], [3134.04, -5963.92], [3140.62, -5976.74], [3157.5, -5968.15], [3135.06, -5924.48], [3129.11, -5927.51], [3122.9, -5915.43], [3138.96, -5907.25], [3173.75, -5974.94], [3136.32, -5994.01]],
      sides: 'wggg.www.w', floors: [0, 2.9], eaves: 5.7, skin: 0, over: 0.45, stairs: [[3, 22]],
    }],
    slab: 0xead9b6, post: 0xb9654a, rail: 'bars', iron: '#8c2f2c', roof: 0xc6bfae,
    door: [...front([3135.06, -5924.48], [3129.11, -5927.51]).at(3, 0), front([3135.06, -5924.48], [3129.11, -5927.51]).yaw],
    sign: [3112.4, -5921.7, D.yaw],
    bands: [
      [0, 0, 5.2, 6.9, 0.14, 0xead9b6], [0, 5, 5.2, 6.9, 0.14, 0xead9b6], [0, 6, 5.2, 6.9, 0.14, 0xead9b6], [0, 7, 5.2, 6.9, 0.14, 0xead9b6], [0, 9, 5.2, 6.9, 0.14, 0xead9b6], [0, 4, 5.2, 6.9, 0.14, 0xead9b6],
      [0, 6, 6.1, 6.3, 0.18, 0x7a3a2c], [0, 9, 6.1, 6.3, 0.18, 0x7a3a2c], [0, 5, 6.1, 6.3, 0.18, 0x7a3a2c], [0, 6, 6.9, 7.8, 0.14, 0xead9b6, 6.4, 12.8],
    ],
    piers: [[0, 6, 1, 8.55, 3, 1.5, 0, 5.2, 0.5, 0xc4826a], [0, 9, 1, 8.6, 4, 1.1, 0, 5.2, 0.35, 0xc4826a]],
    letters: [{ on: [0, 6, 1, 4.1], text: '700', w: 1.1, h: 0.42, c: 0xf6efe0, out: 0.5 }],
    canopies: [{ on: [0, 5, 8.2, 12.2], y: 3.5, thick: 0.9, out: 8, c: 0xead9b6, posts: 0xc4826a }],
    cars: [front([3157.5, -5968.15], [3135.06, -5924.48]).cars(6.2, 2.9, 5), front([3157.5, -5968.15], [3135.06, -5924.48]).cars(31.4, 2.9, 6)],
    yards: [[[3156.8, -5967.6], [3141, -5975.8], [3134.4, -5963.2], [3117.4, -5930], [3129.4, -5927.9], [3135.4, -5924.9]]],
    palms: [[3143.6, -5973.4, 7.5]],
    folk: [[3126.9, -5929.5, 2.4], [3129.2, -5931.5, -0.6]],
  },
  {
    key: 'lucky',
    ids: ['way/232877309'],
    name: 'Lucky Motel',
    hint: 'four leaves on the sign',
    at: { x: 3575, z: -5700 },
    skins: [{ wall: ['#5fae96', '#1f4238'], wash: 'rgba(255,220,130,0.30)', door: ['#8a4f2a', '#331b0c'], frame: '#efe2b0' }],
    blocks: [{
      ring: [[3555.86, -5687.5], [3559.78, -5694.91], [3556.03, -5696.87], [3566.25, -5716.23], [3602.26, -5697.39], [3591.74, -5677.44], [3589.21, -5678.76], [3586.21, -5673.11], [3596.89, -5667.52], [3614.5, -5700.91], [3560.89, -5728.95], [3542.64, -5694.41]],
      sides: 'o.ggg.dw.w.w', floors: [0], eaves: 2.8, skin: 0, over: 0.6, hip: [3.4, 1.55],
    }],
    slab: 0xe6c65a, post: 0xe6c65a, rail: 'bars', iron: '#2a2a2c', roof: 0xb5482c,
    door: front([3555.86, -5687.5], [3559.78, -5694.91]).way(4.2, 0),
    sign: [3571.4, -5677.2, D.yaw],
    boards: [{ on: [0, 11, 7.4, 2.25], w: 3.6, h: 0.42, lines: ['LUCKY MOTEL • OFFICE'], back: '#f2e6bc', ink: '#1f6a4c' }],
    fences: [[[[3560.6, -5684.8], [3564.2, -5682.9]], 1.7, 0x232326], [[[3577.9, -5675.4], [3583.4, -5672.6]], 1.7, 0x232326]],
    hedges: [[[3563.6, -5681.6], [3569.6, -5678.4]], [[3573, -5676.6], [3577.4, -5674.4]]],
    cars: [front([3566.25, -5716.23], [3602.26, -5697.39]).cars(9, 2.9, 7)],
    palms: [[3568.4, -5713, 9.5], [3598, -5697.6, 11.5]],
    shrubs: [[3546, -5690.6, 0.7], [3550.4, -5688.4, 0.7]],
    folk: [[3562.2, -5689.2, 1.6], [3584, -5703.6, 0.4]],
  },
  {
    key: 'alicia',
    ids: ['way/1357845866'],
    name: 'Alicia Motel',
    hint: 'daily, weekly, whatever',
    at: { x: 3638, z: -5665 },
    skins: [{ wall: ['#d3c7ac', '#453e33'], wash: 'rgba(255,214,150,0.30)', brick: true, door: ['#a1452e', '#381610'], frame: '#f2efe6' }],
    blocks: [
      { ring: A.box(0, 8.07, -6.5, 0), sides: 'q.x.', floors: [0], eaves: 2.6, skin: 0, gable: 1.35 },
      { ring: A.box(0, 8.07, -31.6, -6.5), sides: 'xgx.', floors: [0], eaves: 2.6, skin: 0, gable: 1.35 },
      { ring: A.box(21.68, 31.35, -31.6, -0.1), sides: 'q.xg', floors: [0], eaves: 2.6, skin: 0, gable: 1.5 },
      { ring: A.box(0, 8.07, -39.6, -31.6), sides: 'wx..', floors: [0, 2.8], eaves: 5.5, skin: 0, over: 0.45 },
      { ring: A.box(8.07, 21.68, -39.6, -31.6), sides: 'gx.x', floors: [0, 2.8], eaves: 5.5, skin: 0, over: 0.45, stairs: [[0, 5.2]] },
      { ring: A.box(21.68, 31.35, -39.6, -31.6), sides: 'w..x', floors: [0, 2.8], eaves: 5.5, skin: 0, over: 0.45 },
    ],
    slab: 0xf1eee4, post: 0xf1eee4, rail: 'bars', iron: '#e9e4d6', roof: 0xd6d3c8,
    door: A.way(8.07, -3.2, QUARTER),
    sign: A.way(8.5, 1, QUARTER),
    fences: [[[A.at(8.8, 0.1), A.at(12, 0.1)], 1.7, 0x222225], [[A.at(17.6, 0.1), A.at(21.6, 0.1)], 1.7, 0x222225]],
    cars: [front(A.at(8.07, -8), A.at(8.07, -30)).cars(2.4, 2.7, 6)],
    yards: [A.box(8.1, 21.6, -31.5, 0.6)],
    palms: [[...A.at(33.2, -20), 10], [...A.at(33.6, -29), 11.5]],
    folk: [[...A.at(9.4, -4.6), 1.2], [...A.at(16, -28.6), -0.6]],
  },
  {
    key: 'alpine',
    ids: ['way/1231124459'],
    name: 'Alpine Motel Apartments',
    hint: 'orange tiles, no Alps',
    at: { x: 3355, z: -6019 },
    skins: [
      { wall: ['#eeece6', '#45423c'], wash: 'rgba(255,214,160,0.24)', brick: true, door: ['#6a3a26', '#24130b'], frame: '#3a3a3c' },
      { wall: ['#8a6a50', '#33261b'], wash: 'rgba(255,190,130,0.30)', base: [9, '#8a6a50', '#33261b'], door: ['#6a3a26', '#24130b'], frame: '#3a3a3c' },
    ],
    blocks: [
      { ring: AL.box(0, AL.l, -42.6, -1.6), sides: 'xw.w', floors: [0, 2.9, 5.7], eaves: 8.6, skin: 0, over: 0.1 },
      { ring: AL.box(0, AL.l, -1.6, 0), sides: 'wwxw', floors: [0], eaves: 2.75, skin: 1, over: 0.05 },
    ],
    slab: 0xe6e3da, post: 0xe6e3da, rail: 'bars', iron: '#3a3a3c', roof: 0xc6c1b4,
    door: AL.way(5.9, 0),
    sign: AL.way(9.4, 1.65, QUARTER),
    shrubs: [[...AL.at(1.6, 1), 0.55], [...AL.at(3.4, 1), 0.45]],
    folk: [[...AL.at(8, 1.9), AL.yaw + 0.5]],
  },
  {
    key: 'dragon',
    ids: ['way/965942797'],
    name: 'Dragon Motel',
    hint: 'the door says OPEN',
    at: { x: 3296, z: -5899 },
    skins: [{ wall: ['#ecd9bd', '#4b4032'], wash: 'rgba(255,210,150,0.30)', door: ['#4a4f58', '#17191d'], frame: '#f0ece2' }],
    blocks: [{ ring: [[3276.89, -5904.25], [3310.56, -5886.99], [3315.76, -5897.04], [3309.19, -5900.41], [3308.49, -5899.05], [3282.77, -5912.24], [3278.76, -5907.86]], sides: 'ww..w..', floors: [0, 2.95], eaves: 5.9, skin: 0, over: 0.28 }],
    slab: 0xf4ead6, post: 0xf0ece2, rail: 'bars', iron: '#8a8a88', roof: 0xe3ded2,
    door: DR.way(5.65, 0),
    sign: DR.way(5.65, 0.3),
    boards: [{ on: [0, 1, 9.1, 2.45], w: 0.9, h: 0.5, lines: ['117'], back: '#2a2a2e', ink: '#f4f0e4' }],
    palms: [[...DR.at(12.4, 2.4), 3.6], [...DR.at(-3.4, 2.6), 6.5]],
    shrubs: [[...DR.at(3, 0.9), 0.6], [...DR.at(8.4, 0.9), 0.6], [...DR.at(1.2, 0.9), 0.55]],
    folk: [[...DR.at(7.4, 1.4), DR.yaw - 0.6]],
  },
  {
    key: 'lucky-lady',
    ids: ['way/1207052945'],
    name: 'Lucky Lady Motel',
    hint: 'a horseshoe with bulbs, right way up',
    at: { x: 3734, z: -5542 },
    skins: [{ wall: ['#7f8791', '#2a2d31'], wash: 'rgba(255,200,120,0.32)', door: ['#c0342a', '#421210'], frame: '#d9d6cc' }],
    blocks: [
      { ring: LL.box(0, LL.l, -6.4, 0), sides: 'o.x.', floors: [0, 2.9], eaves: 5.8, skin: 0, over: 0.4 },
      { ring: LL.box(0, LL.l, -39.4, -6.4), sides: 'x.wg', floors: [0, 2.9], eaves: 5.8, skin: 0, over: 0.4, stairs: [[3, 9.8]] },
    ],
    slab: 0xd8d5cc, post: 0xc0342a, rail: 'bars', iron: '#c0342a', roof: 0x6a6e74,
    door: LL.way(4.3, 0),
    sign: LL.way(-2.9, 0.6, QUARTER),
    bands: [[0, 0, 2.72, 3.12, 0.1, 0x3b4a5e], [0, 3, 2.72, 3.12, 0.1, 0x3b4a5e]],
    piers: [[0, 0, 0.55, 7.5, 2, 1.1, 0, 5.8, 0.06, 0xc0342a]],
    letters: [{ on: [0, 0, 7.3, 2.92], text: '1308', w: 1, h: 0.32, c: 0xf6f3ea, out: 0.1 }],
    fences: [[[LL.at(-0.3, 0.1), LL.at(-1.6, 0.1)], 1.6, 0x6a2a24]],
    yards: [LL.box(-13.5, -0.1, -38, 0.3)],
    // (none before the foot of the stair)
    cars: [front(LL.at(-0.2, -38), LL.at(-0.2, -8)).cars(2, 3.4, 2), front(LL.at(-0.2, -38), LL.at(-0.2, -8)).cars(16.6, 3.4, 5)],
    folk: [[...LL.at(-1.6, -5), LL.yaw - 1.2]],
  },
  {
    key: 'travelers-fremont',
    ids: ['relation/19028140'],
    name: 'Travelers Motel',
    hint: 'air, pool, travelers',
    at: { x: 3536, z: -5720 },
    skins: [{ wall: ['#a5443a', '#40150f'], wash: 'rgba(255,170,120,0.32)', door: ['#f0ece2', '#4a463e'], frame: '#f0ece2' }],
    blocks: [
      { ring: TW.box(0, 10.4, -8, 0), sides: 'a.x.', floors: [0], eaves: 3.2, skin: 0, over: 0.7, hip: [3.6, 1.9] },
      { ring: TW.box(0.3, 8.7, -37.6, -8), sides: 'xg..', floors: [0], eaves: 2.9, skin: 0, over: 0.5 },
      { ring: TE.box(0, 4.83, -23.3, 0), sides: 'w.xg', floors: [0], eaves: 2.9, skin: 0, over: 0.5 },
      { ring: TE.box(-1, 4.83, -36.4, -23.3), sides: 'x..d', floors: [0], eaves: 2.9, skin: 0, over: 0.5 },
    ],
    slab: 0xf0ebe0, post: 0xf0ebe0, rail: 'bars', iron: '#7c241c', roof: 0xa83a2c,
    door: TW.way(10.4, -3.6, QUARTER),
    sign: TW.way(6.6, 2.2, QUARTER),
    boards: [{ on: [0, 0, 5.2, 2.72], w: 6.2, h: 0.5, lines: ['TRAVELERS MOTEL'], back: '#f1ede2', ink: '#a5241c' }],
    shrubs: [[...TW.at(1.6, 1), 0.7], [...TW.at(3.6, 1.1), 0.6], [...TW.at(9.4, 1), 0.6]],
    cars: [front(TE.at(0, -23), TE.at(0, -2)).cars(1.8, 2.7, 6)],
    yards: [[TW.at(10.4, 0), TW.at(23.4, 0), TW.at(23.4, -35.8), TW.at(8.8, -36.6), TW.at(8.8, -8)]],
    folk: [[...TW.at(12, -2.2), 0.8], [...TW.at(11.6, -4.8), 1.6]],
  },
  {
    key: 'gables',
    ids: ['relation/19028141'],
    name: 'The Gables Motel',
    hint: 'yellow doors, brick, two palms',
    at: { x: 3748, z: -5610 },
    skins: [{ wall: ['#b08a68', '#3f2f22'], wash: 'rgba(255,200,130,0.32)', base: [9, '#ad8562', '#3f2f22'], door: ['#f2c414', '#5a4606'], frame: '#e9dcae' }],
    blocks: [
      { ring: G.box(0, 8.9, -9.6, 0), sides: 'w.x.', floors: [0], eaves: 2.7, skin: 0, gable: 2.1, over: 0.4 },
      { ring: G.box(0, 6.4, -26.4, -9.6), sides: 'xdx.', floors: [0], eaves: 2.6, skin: 0, over: 0.35, hip: [2.6, 1.3] },
      { ring: G.box(0, 44.5, -32.9, -26.4), sides: 'd..x', floors: [0], eaves: 2.6, skin: 0, over: 0.35, hip: [2.6, 1.3] },
      { ring: GE.box(3, 9.6, -26.3, -3.4), sides: 'x.xd', floors: [0], eaves: 2.6, skin: 0, over: 0.35, hip: [2.6, 1.3] },
      { ring: GE.box(0, 9.6, -3.4, 0), sides: 'w.x.', floors: [0], eaves: 2.7, skin: 0, gable: 2.1, over: 0.4 },
    ],
    slab: 0xb5342a, post: 0xf0ebe0, rail: 'bars', iron: '#2a2a2c', roof: 0xd9d3c4,
    door: G.way(8.9, -4.6, QUARTER),
    sign: G.way(12, 1.8, QUARTER),
    lawns: [G.box(9.6, 13.6, -12, 1.2)],
    fences: [[[G.at(-0.4, 1.4), G.at(9.4, 1.4)], 1.5, 0x232326]],
    lows: [[[G.at(13.8, 1.5), G.at(13.8, 0.6)], 1.15, 0xa8322a]],
    palms: [[...G.at(11.2, -2.6), 11.5], [...G.at(11.7, -4.4), 12.5], [...G.at(11, -8.4), 9.5]],
    shrubs: [[...G.at(10.2, -1), 0.9], [...G.at(11.8, -1.2), 0.8], [...GE.at(-1.2, -1), 0.8]],
    cars: [front(G.at(6.4, -10), G.at(6.4, -26)).cars(1.8, 2.7, 5), front(G.at(8, -26.4), G.at(38, -26.4)).cars(2, 2.7, 9)],
    folk: [[...G.at(10.6, -6), 1.3], [...G.at(20, -24), -0.4]],
  },
  {
    key: 'villa-inn',
    ids: ['way/227041347'],
    name: 'Villa Inn Motel',
    hint: 'parking in rear, stars on poles',
    at: { x: 2798, z: -5800 },
    skins: [
      { wall: ['#8d95a0', '#2f3338'], wash: 'rgba(150,255,190,0.24)', door: ['#2a2c30', '#101113'], frame: '#dcdcd6' },
      { wall: ['#e8e2cf', '#4a4537'], wash: 'rgba(255,214,150,0.28)', door: ['#d8663a', '#4a2010'], frame: '#f2efe6' },
      { wall: ['#5b4a3c', '#221b15'], wash: 'rgba(255,190,120,0.28)', base: [9, '#5b4a3c', '#221b15'], door: ['#2a2c30', '#101113'], frame: '#3a332c' },
    ],
    blocks: [
      { ring: V.box(0.8, 15.5, -9, -1.6), sides: 'w.xx', floors: [0], eaves: 2.7, skin: 2, over: 0.05 },
      { ring: V.box(1.4, 16.35, -43.2, -9), sides: 'xw.g', floors: [0, 2.9], eaves: 5.7, skin: 1, over: 0.45, stairs: [[3, 9]] },
    ],
    slab: 0xe2ddcf, post: 0x2f8a55, rail: 'bars', iron: '#2f8a55', roof: 0xb9b6ab,
    door: V.way(7.8, -1.6),
    sign: V.way(-2.9, -0.7, -QUARTER + 0.35),
    letters: [
      { on: [0, 0, 5.4, 5], text: 'Villa Inn Motel', w: 7, h: 1.05, c: 0xf2f2ee, out: 1.72, font: "italic bold #px 'Brush Script MT', 'Segoe Script', cursive" },
      { on: [0, 0, 7.2, 3.7], text: 'MOTEL', w: 5.2, h: 0.82, c: 0x38c08a, out: 1.72, font: "900 #px 'Arial Black', Arial, sans-serif" },
    ],
    yards: [V.box(-6.4, 1.3, -40, -2)],
    lows: [[[V.at(-6.4, 0.6), V.at(-3, 0.6)], 0.5, 0xb8b4a8]],
    palms: [[...V.at(-5.4, -2.4), 12], [...V.at(-6, -12), 13.5], [...V.at(-5.4, -22), 12.5]],
    shrubs: [[...V.at(3.4, 0.8), 0.6], [...V.at(12.8, 0.7), 1]],
    folk: [[...V.at(9.8, 0.6), V.yaw]],
  },
  {
    key: 'fergusons',
    ids: ['way/1305497191', 'way/357088431', 'way/1017457842', 'way/1305497192', 'way/1017457843', ...Array.from({ length: 17 }, (_, i) => `way/${1305497172 + i}`)],
    name: 'Fergusons Downtown',
    hint: 'coffee under the palms, trailers out back',
    at: { x: 3495, z: -5775 },
    skins: [
      { wall: ['#f1efe8', '#4a4640'], wash: 'rgba(255,214,150,0.32)', brick: true, door: ['#6f7f86', '#22282b'], frame: '#4a5357' },
      { wall: ['#f1efe8', '#4a4640'], wash: 'rgba(255,214,150,0.32)', door: ['#c45a3c', '#401a10'], frame: '#3a4246' },
    ],
    blocks: [
      { ring: [[3488.93, -5807.2], [3463.98, -5761.13], [3472.25, -5756.93], [3492.2, -5794.73], [3514.88, -5783.14], [3494.38, -5744.9], [3502.74, -5740.45], [3527.44, -5786.75]], sides: '.xgggxww', floors: [0, 2.8], eaves: 5.4, skin: 0, over: 0.6, hip: [3.4, 1.5], stairs: [[2, 24], [4, 8]] },
      { ring: F1.box(0, F1.l, -21.6, 0), sides: 'wgx.', floors: [0, 2.8], eaves: 5.4, skin: 0, over: 0.6, hip: [3.6, 1.5] },
      { ring: F.box(0, 16.04, -11.7, 0), sides: 'h.xh', floors: [0, 3.1], eaves: 5.7, skin: 1, over: 1 },
      { ring: FB.box(0, 10.6, -28, 0), sides: 'x.w.', floors: [0], eaves: 3, skin: 0, over: 0.5, hip: [3.6, 1.6] },
    ],
    slab: 0x6f9a92, post: 0xf1efe8, rail: 'bars', iron: '#eceae4', roof: 0xc2502e,
    door: F.way(8, -1.45),
    sign: [3472.8, -5732.6, D.yaw],
    lows: [[[[3465.6, -5736], [3482.6, -5727.2]], 0.95, 0xf1efe8], [[[3482.6, -5727.2], [3496.2, -5720.4]], 0.95, 0xf1efe8], [[[3496.2, -5720.4], [3499.4, -5726.6]], 0.95, 0xf1efe8]],
    lawns: [[[3474.4, -5753.2], [3482, -5749.4], [3489.4, -5763.6], [3481.8, -5767.4]]],
    palms: [[3476.4, -5757.4, 11], [3480, -5764.6, 9], [3490.2, -5752.6, 12], [3496.4, -5764, 10.5], [3500.8, -5772.6, 9.5], [3485.8, -5774.6, 8.5], [3503.2, -5731.2, 12], [3508.4, -5741.2, 10], [3498.8, -5723.4, 6.5]],
    shrubs: [[3478.6, -5733.4, 0.7], [3488.6, -5728.2, 0.7], [3493.4, -5756.6, 0.8], [3487.2, -5768.4, 0.8]],
    folk: [[3484.4, -5734.6, -0.4], [3485.4, -5733.8, 2.6], [3490, -5731.4, 0.6], [3486, -5760.4, 1.2], [3497, -5776, -1.8]],
  },
  {
    key: 'gold-spike-oasis',
    ids: ['way/204714494'],
    name: 'Oasis at Gold Spike',
    hint: 'three galleries round a pool',
    at: { x: 2948, z: -6235 },
    skins: [{ wall: ['#d9d8d3', '#44444a'], wash: 'rgba(255,220,160,0.26)', door: ['#4a4d52', '#17181b'], frame: '#f0efea' }],
    blocks: [{
      ring: [[2921.09, -6222.36], [2930.78, -6217.26], [2934.88, -6224.97], [2932.13, -6226.41], [2938.82, -6239.03], [2960.63, -6227.55], [2955.24, -6217.39], [2962.53, -6213.55], [2973.72, -6234.66], [2969.77, -6236.75], [2974.41, -6245.49], [2953.07, -6256.7], [2951.77, -6254.26], [2946.33, -6257.11], [2944.42, -6253.49], [2940.78, -6255.41], [2937.51, -6249.24], [2935.83, -6250.13]],
      sides: 'w..ggg.w.ww....w.w', floors: [0, 2.9, 5.8], eaves: 8.7, skin: 0, over: 0.7, stairs: [[4, 5.5]],
    }],
    slab: 0xc9ccca, post: 0xe8e8e4, rail: 'lattice', iron: '#7fccc8', roof: 0xd6d3ca,
    door: OA.way(5, 0),
    sign: OA.way(9.6, 7.4, QUARTER),
    canopies: [{ on: [0, 6, 0, 8.24], y: 2.75, thick: 0.35, out: 1.7, c: 0xd2cdc2 }],
    // the pool's fence, its gate open
    fences: [[[OW.at(11.1, -4), OW.at(26.6, -4)], 1.8, 0x8c8d8c], [[OW.at(29.6, -4), OW.at(32.3, -4), OW.at(32.3, -11.2)], 1.8, 0x8c8d8c]],
    palms: [[...OW.at(13.4, -6), 8], [...OW.at(16, -13.4), 9], [...OW.at(30.6, -6), 8.6], [...OW.at(24.6, -16.4), 9.4], [...OW.at(12.6, -2.6), 7]],
    shrubs: [[...OA.at(1, 2.6), 0.9], [...OA.at(7.6, 2.4), 1], [...OW.at(15, -2.8), 0.8], [...OW.at(20, -2.8), 0.9], [...OW.at(24, -2.8), 0.8]],
    folk: [[...OW.at(30.9, -11), 1.8], [...OW.at(29.4, -14.4), -1.4], [...OA.at(3, 2.7), OA.yaw + 0.5]],
  },
];
