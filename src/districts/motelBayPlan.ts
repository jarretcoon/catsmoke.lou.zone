// Across the Boulevard from Mandalay Bay, in numbers, after the map's outlines (OpenStreetMap), an aerial photograph and photographs from the street, while they were
// open: Motel 8 with its round pool behind a green fence, the Desert Oasis with its pierced screens and its long yard, and the Laughing Jackalope's bar under arches.
// Half a mile behind the Bay, on Koval Lane: the Travelodge with its pink tiles.
// How a motel is written down: motelRowPlan.ts. Their signs, and what only one of them has: motelBaySigns.ts.
import { rect } from './motelRowPlan.ts';
import type { Motel } from './motelRowPlan.ts';
import { front } from './motelTownPlan.ts';
import { SCRIPT, SLAB } from './placeKit.ts';

const QUARTER = Math.PI / 2;
export const TEAL = 0x2fa39a;
/** Motel 8: the office's front to the yard, its end toward the pool. */
export const EO = front([67.77, 2586.48], [56.94, 2586.65]);
export const EE = front([56.94, 2586.65], [57.09, 2596.07]);
/** The Desert Oasis: both end walls to the Boulevard. */
export const DO = front([25.11, 2598.7], [25.23, 2613.45]);
export const DS = front([25.52, 2619.12], [25.6, 2629.11]);
/** The Laughing Jackalope: the house, and the arches south and west of it. */
export const JACK = { x0: 11.4, x1: 30.2, z0: 2634.6, wall: 2652.2, z1: 2658.2 } as const;
export const JS = front([JACK.x0, JACK.wall], [JACK.x1, JACK.wall]);

/** The Travelodge on Koval Lane: its office's front, under the high roof the drive runs through. */
export const TV = front([772.6, 1850.9], [772.84, 1840.08]);

export const BAY_MOTELS: readonly Motel[] = [
  {
    key: 'travelodge-koval',
    ids: ['relation/6138882', 'way/118376773'],
    name: 'Travelodge',
    hint: 'two floors round a lot, free coffee',
    at: { x: 740, z: 1845 },
    skins: [{ wall: ['#d3ae72', '#453a26'], wash: 'rgba(255,214,140,0.32)', door: ['#6a4530', '#241710'], frame: '#c9b48a' }],
    blocks: [
      { ring: [[775.2, 1811.05], [698.52, 1809.61], [696.71, 1878.02], [774, 1880.42], [774.12, 1870.8], [706.62, 1869.13], [707.69, 1819.22], [775.2, 1820.74]], sides: 'ww..ggg.', floors: [0, 2.75], eaves: 5.6, skin: 0, over: 0.25, stairs: [[4, 2], [6, 60]] },
      { ring: [[761.86, 1839.85], [761.62, 1850.66], [772.6, 1850.9], [772.84, 1840.08]], sides: '.wdw', floors: [0], eaves: 3.3, skin: 0, over: 0.5, hip: [4.4, 1.8] },
      { ring: [[745.69, 1837.34], [745.23, 1851.46], [749.76, 1851.61], [750.22, 1837.48]], sides: '....', floors: [0], eaves: 2.6, skin: 0, over: 0.4, hip: [2, 0.9] },
    ],
    slab: 0xb99a68, post: 0xd3ae72, rail: 'lines', iron: '#5a4a3a', roof: 0xc8766c, cap: 0xc8766c,
    door: TV.way(5.4, 0),
    sign: [772.2, 1835.4, 0],
    // the wall round the pool, a way in at each end of it
    lows: [[[[752.2, 1838.2], [761.8, 1838.8]], 1.5, 0xd3ae72], [[[749.8, 1851.7], [759.4, 1851.6]], 1.5, 0xd3ae72], [[[780.6, 1853.6], [781.2, 1858]], 0.9, 0xd3ae72]],
    cars: [[718, 1823.6, 3, 0, 5, Math.PI], [736, 1823.9, 3, 0, 6, Math.PI], [711, 1829, 0, 3, 4, -QUARTER], [710.6, 1846, 0, 3, 6, -QUARTER], [720, 1866.2, 3, 0, 9, 0]],
    palms: [[757.4, 1840.6, 7.6], [781, 1866.6, 8.4]],
    shrubs: [[780.4, 1824.2, 0.8], [781.6, 1822.4, 0.7], [779.4, 1821.8, 0.9], [780.6, 1868.4, 0.8], [763.4, 1851.9, 0.6], [766.6, 1852, 0.6], [769.4, 1852.1, 0.6]],
    folk: [[...TV.at(7.8, 1.1), TV.yaw + 0.5], [758.8, 1847.6, 1.2]],
  },
  {
    key: 'motel-8',
    ids: ['way/364846549', 'way/364846550'],
    name: 'Motel 8',
    hint: 'a room, a pool, the Bay across the road',
    at: { x: 68, z: 2590 },
    skins: [{ wall: ['#f1f0ea', '#4a4a4c'], wash: 'rgba(255,226,180,0.3)', door: ['#2fa39a', '#0f3a38'], frame: '#8a8d8e' }],
    blocks: [
      { ring: [[56.94, 2586.65], [57.09, 2596.07], [67.91, 2595.9], [67.77, 2586.48]], sides: '...d', floors: [0], eaves: 2.75, skin: 0, over: 0.9 },
      { ring: [[71.35, 2588.01], [71.28, 2595.33], [95.55, 2595.57], [95.62, 2588.25]], sides: '.w.g', floors: [0, 2.75], eaves: 5.5, skin: 0, over: 0.45, stairs: [[3, 13]] },
    ],
    slab: TEAL, post: 0xf1f0ea, rail: 'bars', iron: '#1f2022', roof: 0xb4b2aa,
    door: EO.way(3.4, 0),
    sign: [24.4, 2593.6, 0],
    letters: [{ on: [1, 0, 2.7, 4.7], text: 'MOTEL', w: 3.1, h: 0.62, c: 0xc8342a, out: 0.06, font: SLAB }, { on: [1, 0, 5.4, 4.66], text: '8', w: 0.5, h: 0.72, c: 0x26262a, out: 0.06, font: SLAB }],
    // the fence round the pool, on a low wall, its gate open to the yard
    lows: [[[[48.4, 2583.4], [42.8, 2583.4], [42.8, 2597], [56.4, 2597]], 0.45, TEAL], [[[50.6, 2583.4], [56.4, 2583.4], [56.4, 2586.6]], 0.45, TEAL]],
    fences: [[[[48.4, 2583.4], [42.8, 2583.4], [42.8, 2597], [56.4, 2597]], 1.75, TEAL], [[[50.6, 2583.4], [56.4, 2583.4], [56.4, 2586.6]], 1.75, TEAL]],
    cars: [[74.4, 2584.2, 3.5, 0, 6, 0]],
    palms: [[44.2, 2595.6, 8.6]],
    shrubs: [[38.6, 2593.4, 1], [36.6, 2596, 0.9]],
    folk: [[53.4, 2596, 2.8], [...EO.at(5.4, 1.8), EO.yaw - 0.5]],
  },
  {
    key: 'desert-oasis',
    ids: ['way/364846547', 'way/364846546', 'way/1424222041'],
    name: 'Desert Oasis Motel',
    hint: 'rooms by the week, a pool in the yard',
    at: { x: 56, z: 2612 },
    skins: [{ wall: ['#dbc8a2', '#4a4232'], wash: 'rgba(255,220,150,0.32)', door: ['#7a4a34', '#26160f'], frame: '#6a5a48' }],
    blocks: [
      { ring: [[25.11, 2598.7], [25.23, 2613.45], [32.67, 2613.24], [32.83, 2606.58], [58.83, 2606.54], [58.95, 2613.36], [89.48, 2613.53], [89.21, 2598.22]], sides: '..wg.g.w', floors: [0, 2.8], eaves: 6.1, skin: 0, over: 0.3, stairs: [[3, 6], [5, 12]] },
      { ring: [[25.52, 2619.12], [25.6, 2629.11], [66.85, 2628.75], [66.76, 2618.76]], sides: '.w.g', floors: [0, 2.8], eaves: 6.1, skin: 0, over: 0.3, stairs: [[3, 23.5]] },
    ],
    slab: 0xc9b48c, post: 0xe4d6b8, rail: 'bars', iron: '#5a4030', roof: 0xb8b2a4,
    door: DO.way(12.6, 0),
    sign: [21.2, 2607.2, 0],
    letters: [
      { on: [1, 0, 4.4, 5.3], text: 'Desert Oasis', w: 3.9, h: 0.72, c: 0xb8222c, out: 0.06, font: SCRIPT }, { on: [1, 0, 4.4, 4.5], text: 'MOTEL', w: 2.3, h: 0.46, c: 0x26262a, out: 0.06, font: SLAB },
      ...[...'3965'].map((text, i) => ({ on: [1, 0, 1.6 + i * 0.72, 3.5 - i * 0.18] as const, text, w: 0.2, h: 0.3, c: 0x26262a, out: 0.05 })),
    ],
    // the seams between the boards of both end walls
    piers: [[0, 0, 0.9, 1.15, 8, 0.05, 0, 6.05, 0.03, 0xc4b08a], [1, 0, 0.9, 1.15, 8, 0.05, 0, 6.05, 0.03, 0xc4b08a]],
    canopies: [{ on: [0, 5, 1.5, 6.1], y: 2.72, thick: 0.14, out: 3.9, c: 0xc9b48c, posts: 0xe4d6b8 }],
    cars: [[17.4, 2600.2, 0, 3.1, 2, QUARTER], [17.4, 2611.6, 0, 3.1, 6, QUARTER]],
    palms: [[35, 2608.4, 8.4], [57.2, 2608.6, 9.2], [39.4, 2616.8, 7.4]],
    shrubs: [[23.6, 2601.6, 0.8], [23.4, 2604.4, 1.1], [23.8, 2627.6, 0.7], [36.4, 2610.4, 0.8]],
    folk: [[43.4, 2609.2, 1.2], [58.2, 2616.4, -1.8], [22.6, 2618.2, -1.4]],
  },
  {
    key: 'laughing-jackalope',
    ids: ['way/457939128'],
    name: 'Laughing Jackalope',
    hint: 'video poker, a grill, a cold one',
    at: { x: 21, z: 2646 },
    skins: [{ wall: ['#cdb184', '#4a3c28'], wash: 'rgba(255,210,130,0.32)', base: [0.9, '#a98f66', '#33291b'], door: ['#6a4a7c', '#241830'], frame: '#4a3a58' }],
    blocks: [{ ring: rect(JACK.x0, JACK.x1, JACK.z0, JACK.wall), sides: '....', floors: [0], eaves: 5.5, skin: 0, over: 0.06 }],
    slab: 0xb89a6a, post: 0xa98f66, rail: 'bars', iron: '#4a3a58', roof: 0xa8a294, cap: 0xb89a6a,
    door: JS.way(12.4, 0),
    sign: [13.4, 2667.4, 0],
    cars: [[33.8, 2650, 0, 3.2, 2, QUARTER * 3]],
    palms: [[25.6, 2664.6, 6.2], [29.4, 2667.4, 7.4], [9, 2661.4, 5.4]],
    shrubs: [[17.4, 2662.6, 0.8], [20.6, 2664, 0.7], [11, 2664.4, 0.7]],
    folk: [[18.2, 2655.4, 0.5], [27.4, 2656.2, -0.8]],
  },
];
