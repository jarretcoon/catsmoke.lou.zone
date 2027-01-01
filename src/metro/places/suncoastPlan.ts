// The Suncoast in numbers, world metres. The outlines are the map's (way/444666222 the casino and the hotel in one, way/447147188 the roof over the drive, way/737960573 the cinema,
// way/444666221 and way/1424718151 the two garages). Ten floors and 432 rooms are Wikipedia's; no page gives a height, so every one is measured in photographs (the roof over the drive is
// 30 m wide on the map, the pavilions 26, the middle of the hotel 17: those are the rulers). The pool, the plant yard, the road sign and the beds are placed in the aerial.
import type { P2 } from '../../districts/heroFaces.ts';

/** The round room on the southeast corner: its middle, the arcade's radius, the radius of the wall that stands up out of its roof. */
export const DRUM = { x: -10578, z: -5984.6, r: 13.1, wall: 9 } as const;
/** `n` points of a circle round the drum's middle from direction `a` to `b` (nought is south, turning east), world. */
const bow = (r: number, a: number, b: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const q = a + ((b - a) * i) / n; return [DRUM.x + Math.sin(q) * r, DRUM.z + Math.cos(q) * r]; });
const deg = Math.PI / 180;

export const SUNCOAST = {
  id: 'valley-suncoast',
  /** (without the word casino: where a zone has it in its name the game takes the car park for a room, builder.ts INDOOR_ZONE) */
  zone: 'Suncoast',
  origin: { x: -10640, z: -6000 },
  site: { x0: -10892, x1: -10380, z0: -6118, z1: -5804 },
  house: [
    [-10733.14, -6037.16], [-10730.38, -6037.18], [-10729.91, -6056.51], [-10736.26, -6056.51], [-10736.36, -6080.93], [-10554.32, -6078.38], [-10554.14, -6032.14], [-10550.9, -6032.22],
    [-10550.45, -6016.55], [-10573.13, -6016.8], [-10573.22, -6010.66], [-10561.57, -6010.79], [-10561.2, -5999.66], [-10563.2, -5999.66], [-10562.82, -5994.44], [-10566.15, -5992.13],
    [-10564.92, -5988.83], [-10564.77, -5985.53], [-10565.16, -5982.14], [-10566.55, -5978.93], [-10568.17, -5976.39], [-10570.26, -5974.25], [-10572.81, -5972.94], [-10575.51, -5971.95],
    [-10578.43, -5971.56], [-10581.68, -5971.8], [-10585.76, -5973.49], [-10588.7, -5973.2], [-10588.7, -5967.89], [-10599.43, -5967.75], [-10599.8, -5979.81], [-10601.81, -5979.89],
    [-10601.43, -5971.44], [-10627.11, -5971.13], [-10627.13, -5980.68], [-10632.41, -5980.92], [-10632.19, -5976.31], [-10647.99, -5976.1], [-10648.1, -5980.71], [-10652.84, -5980.6],
    [-10653.17, -5970.7], [-10680.97, -5970.92], [-10680.97, -5967.47], [-10696.71, -5967.34], [-10696.56, -5959.35], [-10710.99, -5959.74], [-10790.62, -5960.23], [-10790.64, -5969.51],
    [-10777.47, -5970.05], [-10735.86, -5970.29], [-10729.64, -5971.03], [-10729.81, -6017.22], [-10733.05, -6017.23],
  ] as readonly P2[],
  /** The roof over the drive: it stands on eight piers and a wall with three arches at its south end. */
  porch: [
    [-10655.09, -5939.36], [-10655.32, -5955.1], [-10654.99, -5970.61], [-10653.12, -5970.64], [-10652.69, -5980.44], [-10648.49, -5980.45], [-10648.46, -5975.71], [-10631.93, -5975.82],
    [-10631.97, -5980.53], [-10627.33, -5980.49], [-10627.28, -5971.01], [-10625.25, -5970.99], [-10625.23, -5939.16],
  ] as readonly P2[],
  cinema: [
    [-10736.19, -6041.26], [-10733.15, -6041.28], [-10733.03, -6013.6], [-10734.28, -6013.59], [-10734.2, -5999.02], [-10736.02, -5999.01], [-10735.86, -5970.29], [-10777.47, -5970.05],
    [-10777.53, -5980.94], [-10779.72, -5980.93], [-10779.79, -5994.52], [-10782.34, -5994.51], [-10782.42, -6008.76], [-10789.23, -6008.73], [-10789.43, -6045.57], [-10782.36, -6045.6],
    [-10782.44, -6059.47], [-10779.23, -6059.49], [-10779.29, -6072.33], [-10776.68, -6072.34], [-10776.73, -6084.27], [-10736.38, -6084.44],
  ] as readonly P2[],
  westGarage: [[-10886.05, -6084.32], [-10791, -6085.44], [-10790.56, -5941.65], [-10884.07, -5943.61]] as readonly P2[],
  southGarage: [[-10670.36, -5871.05], [-10703.29, -5870.82], [-10703.22, -5861.19], [-10840.67, -5860.18], [-10841.08, -5916.7], [-10670.41, -5917.96], [-10670.12, -5880.01], [-10669.33, -5880.01], [-10669.26, -5871.33], [-10670.36, -5871.32]] as readonly P2[],
  /** The first outline cut into its houses. The casino: what stands before it has walls of its own. */
  main: [
    [-10729.8, -6056.4], [-10573.1, -6056.4], [-10573.1, -6008], [-10571, -6008], ...bow(DRUM.wall, 128.9 * deg, -41.6 * deg, 12), [-10588.7, -5977.9], [-10588.7, -5980], [-10627.1, -5980],
    [-10627.1, -5976.1], [-10653.1, -5976.1], [-10653.1, -5980], [-10696.7, -5980], [-10696.7, -5971], [-10729.8, -5971],
  ] as readonly P2[],
  arcade: [...bow(DRUM.r, 125 * deg, -54.8 * deg, 18), ...bow(DRUM.wall - 0.4, -41.6 * deg, 128.9 * deg, 8), [-10570, -5999.7], [-10567.3, -5999.7]] as readonly P2[],
  walls: { main: 15.2, eave: 16.4, tower: 17.6, arcade: 6.9, low: 8.6, cinema: 13.6, porch: 9.2, ridge: 13.6, westGarage: 13.2, southGarage: 9.4, ceiling: 7.8 },
  /** The two pavilions with the loggias, the three square towers with a niche (`out`: which faces have it, 0 south, 1 east), the gabled house, the wing on the east side, the low passage. */
  pavilions: [{ x0: -10680.4, x1: -10653.1, z0: -5991, z1: -5970.9 }, { x0: -10627.1, x1: -10601.4, z0: -5991, z1: -5971.2 }],
  towers: [
    { x0: -10692, x1: -10681.2, z0: -5985, z1: -5967.4, out: [0] }, { x0: -10599.4, x1: -10588.7, z0: -5985, z1: -5967.8, out: [0, 1] },
    { x0: -10573.4, x1: -10561.3, z0: -6010.7, z1: -5999.7, out: [0, 1] }, { x0: -10729.8, x1: -10719.2, z0: -5986, z1: -5970.6, out: [0] },
  ],
  gabled: { x0: -10711, x1: -10696.6, z0: -5979.9, z1: -5959.5, eave: 8.8, peak: 12.6 },
  wing: { x0: -10573.2, x1: -10554.2, z0: -6056.2, z1: -6032.2, eave: 14.2 },
  passage: { x0: -10790.6, x1: -10711, z0: -5970.2, z1: -5960.1 },
  /** The roof before the east doors: its gable looks east. */
  eastPorch: { x0: -10573.1, x1: -10550.6, z0: -6032.1, z1: -6016.7, eave: 9.4, peak: 13.2 },
  /** The hotel: ten bays east of its higher middle and eleven west of it, three on each end; seven floors behind the glass, which begins over the roof of the casino. */
  hotel: {
    x0: -10729.8, x1: -10554.3, z0: -6079.6, z1: -6056.2, mid: [-10647.7, -10630.7], foot: 17, belt: 29.4, spring: 35.6, bow: 37.3, eave: 38.8, tile: 40.6, top: 45.6,
  },
  /** The stairs at its west end. */
  stair: { x0: -10736.3, x1: -10729.8, z0: -6080.8, z1: -6056.5, h: 17 },
  /** The dome behind the roof over the drive: its middle, the block it stands on, the eight-sided room, the dome, the cap. */
  dome: { x: -10640, z: -5988, a: 7.2, c: 6, block: 17.4, r: 4.7, eave: 24.6, rise: 6.4, top: 34 },
  /** The road sign on the corner of Alta Drive and Rampart Boulevard. */
  sign: { x: -10397.4, z: -5823.6, out: [-0.42, 0.91], half: 6.2, deep: 1.5, foot: 5.4, screen: 17, top: 20.8 },
  /** The drive under the roof, out of the private road on the west side and back to it on the east side. */
  drives: [
    { wide: 8.4, line: [[-10672, -5935.4], [-10664, -5941.6], [-10657, -5946.6], [-10640, -5947.6], [-10623, -5946.6], [-10616, -5941.6], [-10608, -5935.4]] },
    { wide: 7.4, line: [[-10664, -5941.6], [-10660, -5951], [-10654, -5957.4], [-10640, -5958.8], [-10626, -5957.4], [-10620, -5951], [-10616, -5941.6]] },
  ] as readonly { readonly wide: number; readonly line: readonly P2[] }[],
  yard: {
    /** The wall round the pool behind the hotel; open at the steps on its east side. */
    x0: -10733, x1: -10651, z0: -6110.4, z1: -6080.6,
    pool: [
      [-10721, -6101.4], [-10719.6, -6104.6], [-10715, -6106.2], [-10708, -6106], [-10702, -6104.6], [-10696, -6105.2], [-10689, -6106.4], [-10681.4, -6106], [-10677, -6103.4], [-10676.4, -6099.6],
      [-10679.6, -6096.6], [-10686, -6095.6], [-10693, -6096.6], [-10700, -6096.8], [-10707, -6095.4], [-10714, -6095.6], [-10719, -6097.8],
    ] as readonly P2[],
    bar: { x: -10663.4, z: -6093.6, w: 11, d: 5.6 },
    rotunda: { x: -10728, z: -6096, r: 3.4 },
  },
  plant: { x0: -10597, x1: -10550.4, z0: -6111, z1: -6083, h: 7 },
} as const;
