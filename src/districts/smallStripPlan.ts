// Small places along the Boulevard between Sahara and Charleston, in numbers, after the map's outlines (OpenStreetMap), aerial photographs and photographs from the
// sidewalk: the blue IHOP with the white plaza behind it, Ocha Thai and the wedding chapel beside it, a streamline corner store, Bajamar in its old diner. No
// photograph of the jewelry store's front was found: its outline and its flat roof are true, its front is plain. smallStripExtras.ts makes what only one of them has.
import type { Inn, Mass } from './innPlan.ts';
import type { P } from './motelRowPlan.ts';
import { front } from './motelTownPlan.ts';
import { SANS, SCRIPT, SERIF, SLAB } from './placeKit.ts';

const QUARTER = Math.PI / 2;
const wash = 'rgba(255,214,160,0.3)';
/** The IHOP: the Boulevard, the drive with its door. (The map still has the Rummel Motel here: it burned down in 2018.) */
export const IA = front([1755.1, -3866.37], [1745.91, -3848]);
export const IB = front([1745.91, -3848], [1772.27, -3834.94]);
/** The plaza's two rows of shops. */
export const PZ = [front([1750.8, -3804.39], [1789.34, -3784.73]), front([1778.51, -3774.1], [1757.02, -3733.51])] as const;
const PE = [front([1758.14, -3724.15], [1774.06, -3716.54]), front([1751.27, -3831.02], [1743.47, -3815.33]), front([1782.49, -3771.25], [1789.9, -3785.2]), front([1720.59, -3753.69], [1707.39, -3760.39])] as const;
export const OC = front([2162.2, -4645.64], [2151.03, -4624.98]);
export const VV = front([2151.03, -4624.98], [2143.08, -4610.3]);
/** The store on the corner: the Boulevard, its long side on the lot. */
export const SA = front([2205.16, -4723.06], [2205.31, -4715.41]);
export const SB = front([2205.31, -4715.41], [2262.15, -4715.15]);
/** Bajamar: the lot, the Boulevard. */
export const BN = front([1887.54, -4086.32], [1871.38, -4094.44]);
export const BW = front([1871.38, -4094.44], [1868.52, -4088.68]);
export const NJ = front([1767.31, -3961.23], [1784.8, -3994.56]);

const [NAVY, WHITE, RED, ADOBE] = [0x1f2c4e, 0xefece4, 0xa8452e, 0xc49a5e];
const plain = (ring: readonly P[], low: string, skin: number, c: number, foot: number, top: number): Mass => ({ ring, foot, floor: top - foot, top, low, walls: `P1/${c.toString(16).padStart(6, '0')}`, skin });
/** A tiled roof on a flat one. */
const cap = (ring: readonly P[], y: number): Mass => ({ ring, from: y, foot: y, floor: 0.8, top: y + 0.8, walls: `P1/${WHITE.toString(16)}`, skin: 1, hip: [3.4, 1.7, RED] });

export const SMALL_PLACES: readonly Inn[] = [
  {
    key: 'ihop-boulevard',
    ids: ['way/1265036423', 'way/364845139', 'way/364845140', 'way/364845136', 'way/364845137', 'way/364845138'],
    name: 'IHOP',
    zone: 'South Las Vegas Boulevard',
    at: { x: 1756, z: -3780 },
    paint: { wall: '#ffffff', glass: [54, 62, 74], frame: '#dfe3e6' },
    pier: WHITE,
    skins: [{ wall: ['#1f2c4e', '#0d1428'], wash: 'rgba(120,150,255,0.18)', door: ['#c9ced2', '#6a6e72'], frame: '#dfe3e6' }, { wall: ['#efece4', '#4c4a46'], wash, door: ['#5a4634', '#2a2018'], frame: '#cfc9bc' }],
    blocks: [
      plain([[1781.45, -3853.32], [1755.1, -3866.37], [1745.91, -3848], [1772.27, -3834.94]], '....', 0, NAVY, 3.6, 5.6),
      plain([[1801.61, -3770.46], [1793.33, -3775.06], [1794.92, -3778.71], [1803.68, -3774.58], [1815.14, -3796.16], [1751.27, -3831.02], [1743.47, -3815.33], [1753.82, -3810.25], [1750.8, -3804.39], [1789.34, -3784.73], [1782.49, -3771.25], [1778.51, -3774.1], [1757.02, -3733.51], [1762.12, -3731.13], [1758.14, -3724.15], [1774.06, -3716.54]], '........ss.s....', 1, WHITE, 4, 5.8),
      plain([[1720.08, -3743.02], [1721.19, -3740], [1714.98, -3730.01], [1717.05, -3723.83], [1723.74, -3720.34], [1736.16, -3745.4], [1724.37, -3751.42]], '....s..', 1, WHITE, 4, 5.4),
      plain([[1700.41, -3746.73], [1701.55, -3746.16], [1694.64, -3732.62], [1693.48, -3733.2], [1690.17, -3726.7], [1695.23, -3724.14], [1703.99, -3727.95], [1708.25, -3736.28], [1710.97, -3734.91], [1720.59, -3753.69], [1707.39, -3760.39]], '.s.s......s', 1, WHITE, 4, 5.4),
      { ...plain([[1707.91, -3719.21], [1703.8, -3721.22], [1701.9, -3717.38], [1697.39, -3719.58], [1694.11, -3712.93], [1714.93, -3702.75], [1721.8, -3716.69], [1709.61, -3722.64]], '...ss...', 1, WHITE, 4, 5.4), hip: [3, 1.8, RED] },
      plain([[1736.98, -3693.03], [1755.39, -3683.22], [1765.74, -3702.47], [1747.34, -3712.28]], '...s', 1, WHITE, 4, 5.4),
      cap(PE[0].box(0.4, 17.2, -8, -0.4), 5.8),
      cap(PE[1].box(0.4, 17.1, -9.4, -0.4), 5.8),
      cap(PE[2].box(0.4, 15.4, -8.4, -0.4), 5.8),
      cap(PE[3].box(0.4, 14.4, -9.4, -0.4), 5.4),
    ],
    letters: [
      { on: [0, 1, 6.8, 4.9], text: 'The International House of Pancakes', w: 11, h: 0.56, c: 0xf2f4f6, out: 0.34 },
      { on: [0, 2, 8.4, 4.9], text: 'IHOP', w: 2.6, h: 0.9, c: 0xf2f4f6, out: 0.34 }, { on: [0, 0, 27.6, 4.6], text: '1809', w: 1.7, h: 0.6, c: 0xf2f4f6, out: 0.34 },
    ],
    door: IB.way(6.4, 0.34),
    wide: 1.9,
    menu: 'street-ihop',
    hint: 'a stack as tall as the cat',
    shrubs: [[...IA.at(2.6, 2), 0.5], [...IA.at(5.4, 2.2), 0.6], [...IA.at(8.2, 2), 0.5], [...IA.at(11, 2.2), 0.55]],
    palms: [[1741, -3788.5, 9.4], [1729.6, -3770, 9], [1712, -3766, 8.6]],
    folk: [[...IB.at(9.6, 1.8), IB.yaw - 0.4], [...PZ[0].at(14, 4), PZ[0].yaw], [...PZ[1].at(30, 4), PZ[1].yaw + 0.6]],
    size: 40,
  },
  {
    key: 'ocha-thai',
    ids: ['way/1504610218'],
    name: 'Ocha Thai',
    zone: 'South Las Vegas Boulevard',
    at: { x: 2180, z: -4635 },
    paint: { wall: '#ffffff', glass: [44, 46, 50], frame: '#2a2a2c' },
    pier: ADOBE,
    skins: [{ wall: ['#c49a5e', '#4a3820'], wash, door: ['#2a2a2c', '#101012'], frame: '#2a2a2c' }],
    blocks: [plain([[2208.62, -4624.55], [2209.17, -4644.66], [2162.2, -4645.64], [2151.03, -4624.98]], '....', 0, ADOBE, 4, 5.8)],
    crests: [{ on: [0, 2, 11.75, 5.8], shape: 'peak', w: 23.2, h: 1.5, c: ADOBE, out: 0, deep: 0.4, edge: 0xb4894e }],
    bays: [{ on: [0, 2, 0, 0.9], y: [0, 5.9], out: 0.42, c: 0xb98f54 }, { on: [0, 2, 22.6, 23.4], y: [0, 5.9], out: 0.42, c: 0xb98f54 }],
    letters: [{ on: [0, 2, 11.2, 5.3], text: 'Ocha', w: 3.6, h: 1.5, c: 0xd2324e, rim: 0xf6eee4, out: 0.34, font: SCRIPT }],
    door: OC.way(11.2, 0),
    wide: 1.9,
    menu: 'ocha-thai',
    hint: 'pad thai, extra peanuts',
    folk: [[...OC.at(14.8, 1.8), OC.yaw + 0.5]],
    size: 8,
  },
  {
    key: 'viva-chapel',
    ids: ['way/364845201'],
    name: 'Viva Las Vegas Wedding Chapel',
    zone: 'South Las Vegas Boulevard',
    at: { x: 2178, z: -4608 },
    paint: { wall: '#ffffff', glass: [50, 48, 44], frame: '#4a3626' },
    pier: ADOBE,
    skins: [{ wall: ['#cba468', '#4c3a22'], wash, base: [1.5, '#75685a', '#2c2620'], door: ['#5a4028', '#2a1c10'], frame: '#4a3626' }],
    blocks: [
      plain([[2200.29, -4613.45], [2199.45, -4586.5], [2207.59, -4586.26], [2208.62, -4624.55], [2151.03, -4624.98], [2143.08, -4610.3], [2154.04, -4593.61], [2163.76, -4599.94], [2157.5, -4609.47], [2159.44, -4614.72]], 'w......www', 0, ADOBE, 3.8, 5),
      { ring: VV.box(1, 6.2, -5, -0.02), from: 5, foot: 5, floor: 2.8, top: 10.6, walls: 'P1', clean: true, caps: [[-0.1, 0.24, 0.14, 0xb4894e]] },
      // the front on the street stands higher than the rooms round the garden
      { ring: [VV.at(6.2, -0.06), [2143.08, -4610.3], [2148.6, -4601.9], VV.at(6.2, -9)], from: 5, foot: 5, floor: 1.9, top: 6.9, walls: 'P1', clean: true, caps: [[-0.1, 0.2, 0.1, 0xb4894e]] },
    ],
    letters: [
      { on: [0, 4, 3.6, 5.9], text: 'Viva Las Vegas', w: 4.4, h: 0.9, c: 0x7a2a8a, rim: 0xf6eee4, out: 0.34, font: SCRIPT }, { on: [0, 4, 3.6, 4.6], text: 'Themed Weddings', w: 3.6, h: 0.42, c: 0x2a9aa0, out: 0.34, font: SERIF },
      { on: [0, 4, 11, 5.9], text: 'COMPLETE', w: 3, h: 0.44, c: 0x2a9aa0, out: 0.34 }, { on: [0, 4, 11, 5.3], text: 'WEDDING', w: 2.7, h: 0.44, c: 0x2a9aa0, out: 0.34 }, { on: [0, 4, 11, 4.7], text: 'PACKAGES', w: 3, h: 0.44, c: 0x2a9aa0, out: 0.34 },
      { on: [0, 4, 11, 4.2], text: 'Elvis • Theme Weddings', w: 3.2, h: 0.3, c: 0x2a9aa0, out: 0.34, font: SERIF },
    ],
    door: VV.way(11, 0),
    wide: 1.8,
    ownDoor: true,
    menu: 'viva-chapel',
    hint: 'vows, with or without Elvis',
    pylons: [{ at: [2145.4, -4600.2, VV.yaw + QUARTER], posts: [[-1.5, 0.4, 5.2, 0xf0ece4], [1.5, 0.4, 5.2, 0xf0ece4]], boards: [
      [0, 9.8, 4.2, 3, '#f7f4ec', '#fff6e0', [['Viva', 0.3, 0.44, '#b0204e', SCRIPT], ['Las Vegas', 0.72, 0.44, '#b0204e', SCRIPT]]],
      [0, 7.6, 4.6, 1, '#b0182a', '#d02034', [['WEDDING CHAPEL', 0.52, 0.66, '#ffffff', SLAB]]],
      [0, 6.1, 4.2, 1.7, '#151517', '#101012', [['RENEW YOUR', 0.32, 0.32, '#ffb84a', SANS], ['WEDDING VOWS', 0.7, 0.32, '#ffb84a', SANS]]],
    ], light: 0xffb0a0 }],
    lawns: [[[2163, -4611.6], [2198.4, -4611.6], [2198, -4598], [2168, -4598]]],
    palms: [[2168, -4608, 9.6], [2181, -4609, 10.4], [2194.6, -4600, 9.2], [2176, -4600.4, 8.8]],
    shrubs: [[2172, -4609.6, 0.7], [2186, -4609.4, 0.8], [2170.4, -4600.6, 0.7], [...VV.at(7.4, 0.9), 0.6]],
    folk: [[...VV.at(13.6, 2), VV.yaw - 0.4], [2189.6, -4602.4, 0.4]],
    size: 14,
  },
  {
    key: 'corner-superstore',
    ids: ['way/891737899'],
    name: 'Superstore',
    zone: 'South Las Vegas Boulevard',
    at: { x: 2234, z: -4723 },
    paint: { wall: '#ffffff', glass: [70, 84, 96], frame: '#3f5f74' },
    pier: 0xa9c3ce,
    skins: [{ wall: ['#a9c3ce', '#3a464c'], wash: 'rgba(150,130,255,0.26)', base: [0.5, '#5a86a0', '#1e2e38'], door: ['#5a86a0', '#1e2e38'], frame: '#3f5f74' }],
    blocks: [
      plain([[2210.38, -4731.57], [2205.16, -4723.06], [2205.31, -4715.41], [2219, -4715.35], [2219, -4731.53]], '.....', 0, 0xa9c3ce, 4, 6.2),
      plain([[2219, -4715.35], [2262.15, -4715.15], [2262.32, -4731.4], [2219, -4731.53]], '....', 0, 0xa9c3ce, 3.4, 4.4),
    ],
    letters: [{ on: [0, 2, 8.2, 5.35], text: 'SUPERSTORE', w: 8.4, h: 0.86, c: 0x2c548e, rim: 0xf2f4f6, out: 0.34, font: SLAB }, { on: [0, 1, 3.4, 5.35], text: '1141', w: 1.7, h: 0.56, c: 0xf2f4f6, out: 0.34 }],
    door: SB.way(27, 0.5),
    wide: 2,
    menu: 'corner-superstore',
    hint: 'postcards, sunglasses, batteries',
    cars: [SB.cars(33, 6.4, 6, 3)],
    palms: [[...SB.at(19, 3.4), 8.6]],
    shrubs: [[...SB.at(15.4, 1.6), 0.6], [...SB.at(21, 1.4), 0.5]],
    size: 10,
  },
  {
    key: 'bajamar',
    ids: ['way/364845146'],
    name: 'Bajamar Seafood & Tacos',
    zone: 'South Las Vegas Boulevard',
    at: { x: 1878, z: -4087.6 },
    paint: { wall: '#ffffff', glass: [60, 70, 76], frame: '#e8ecea' },
    pier: 0x1fa49a,
    skins: [{ wall: ['#1fa49a', '#0c3c38'], wash: 'rgba(120,240,220,0.22)', door: ['#e8ecea', '#6a6e6c'], frame: '#e8ecea' }],
    blocks: [plain([[1868.52, -4088.68], [1884.61, -4080.85], [1887.54, -4086.32], [1871.38, -4094.44]], '....', 0, 0x1fa49a, 3.2, 4)],
    door: BN.way(7, 0),
    wide: 1.8,
    menu: 'street-bajamar',
    hint: 'Baja fish tacos',
    folk: [[...BN.at(9.6, 1.6), BN.yaw + 0.3]],
    size: 8,
  },
  {
    key: 'native-jewelry',
    ids: ['way/316303724'],
    name: 'Native American Jewelry',
    zone: 'South Las Vegas Boulevard',
    at: { x: 1766, z: -3980 },
    paint: { wall: '#ffffff', glass: [58, 62, 64], frame: '#7a5a3c' },
    pier: 0xd8c4a0,
    skins: [{ wall: ['#d8c4a0', '#4a4030'], wash, door: ['#7a5a3c', '#2e2014'], frame: '#7a5a3c' }],
    blocks: [plain([[1767.31, -3961.23], [1784.8, -3994.56], [1783.89, -3995.03], [1746.05, -3994.12], [1746.15, -3991.51], [1746.57, -3970.1], [1759.08, -3970.38], [1759.14, -3962.39], [1764.63, -3962.66]], 's........', 0, 0xd8c4a0, 3.8, 5)],
    letters: [{ on: [0, 0, 18.8, 4.42], text: 'NATIVE AMERICAN JEWELRY', w: 13.4, h: 0.78, c: 0x1d8a94, rim: 0x5a3e28, out: 0.34, font: SLAB }],
    door: NJ.way(18.8, 0),
    wide: 2,
    menu: 'street-jewelry',
    hint: 'silver and turquoise',
    folk: [[...NJ.at(22.6, 1.2), NJ.yaw - 0.4]],
    size: 8,
  },
];
