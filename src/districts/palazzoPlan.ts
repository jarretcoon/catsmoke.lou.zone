// Where the Palazzo's forecourt stands, world metres: the canopy over its drive, the garden beds the drives and the walks leave free, the cobbled court and the
// trees. The canopy is way/180584267; the beds and the court are traced off the game's own pavement (made from map data © OpenStreetMap contributors, ODbL;
// data/osm/NOTICE.md): two feet off every curb, six yards off the shop fronts, with a walk in from the Boulevard and one to the casino's door.
import type { Pt } from './heroNynyKit.ts';

/** The canopy: its middle, its half width along the hotel's wall and half depth away from it, and how it is turned (its front looks south-west). */
export const CANOPY = { x: 293.075, z: -1006.75, half: 16.1, deep: 15.2, turn: -0.4926 } as const;

/** A place told from the canopy's middle, `u` along the hotel's wall (to the south-east) and `v` away from it, in the world. */
export const fromCanopy = (u: number, v: number): Pt => {
  const [c, s] = [Math.cos(CANOPY.turn), Math.sin(CANOPY.turn)];
  return [CANOPY.x + u * c + v * s, CANOPY.z - u * s + v * c];
};

/** The fountain: how far before the canopy's middle, and half its size along and across. */
export const FOUNTAIN = { v: 25.2, half: 9.6, deep: 4.9 } as const;

export const BEDS: readonly (readonly Pt[])[] = [
  [
    [252, -999.5], [255, -999.8], [255.6, -999.5], [253.8, -989], [250, -979], [245.9, -972], [239, -964.5], [230.5, -958.8], [224.5, -957.4], [224.7, -959.5], [224.1, -961],
    [223.1, -962], [221.3, -963], [227.5, -974], [239.9, -998], [240.5, -998.3],
  ],
  [
    [253.5, -969.3], [255.1, -966], [260.5, -959.7], [268, -954.5], [270.5, -953.5], [268.5, -952.5], [259, -950.5], [238.5, -950.6], [232.5, -949.3], [227.1, -946.5], [225, -945.4],
    [223, -945], [211.5, -945], [211.5, -945.5], [213, -948.1], [218, -948.3], [224.5, -949.1], [234, -951.6], [244.1, -958.5], [252, -966.9],
  ],
  [
    [266.5, -1001], [269, -1001.3], [270, -999.4], [275.2, -996.5], [275.3, -996], [269.4, -985], [269.4, -984.5], [286.5, -975.3], [286.7, -975], [285, -972.7], [284, -971.4],
    [281, -969.7], [276, -969.8], [271, -972.1], [267.7, -976.5], [265.9, -983], [261.8, -988.5], [264, -1000.4], [264.5, -1000.8],
  ],
  [
    [252, -1021], [279.5, -1021], [279.6, -1020.5], [279, -1019.8], [270.5, -1019.3], [263.5, -1016.1], [261, -1013], [258, -1008.7], [257, -1005], [256.5, -1004.6], [243, -1003.2],
    [242.8, -1003.5],
  ],
  [[310.5, -985.1], [311, -985.3], [318, -984.5], [318.7, -984], [305.7, -959.5], [304.5, -957.4], [300, -957.8], [299.8, -964], [308.8, -980.5]],
  [
    [294, -986.1], [294.5, -986.1], [300, -983.4], [301.5, -983.9], [302.5, -985.4], [302.7, -985], [293.2, -967.5], [288.6, -963], [281, -957.9], [277, -958.8], [271.4, -961],
    [265.5, -965], [261.3, -970], [260.3, -972], [257.9, -977], [259, -980.1], [261, -973.4], [266.5, -966.1], [274.5, -962.6], [282, -962.4], [283.5, -962.7], [289.1, -966],
    [292.8, -971], [293.2, -973], [292.5, -974.8], [291, -976], [288.9, -976.5],
  ],
  [[314, -1006.8], [314.7, -1006.5], [314.9, -1006], [319.2, -991.5], [319, -991.2], [315.5, -991.6], [311.5, -992.1], [311.1, -992.5], [310, -999]],
  [[272.5, -1011.5], [274, -1011.7], [274.7, -1011.5], [272, -1006.4], [268, -1005.8], [266, -1005.6], [265.7, -1006], [268.5, -1009.7]],
];

/** The cobbles: the drive's loop and the floor under the canopy, round the island the fountain stands on. */
export const COURT: readonly Pt[] = [
  [271.2, -953.2], [268, -954.2], [260.6, -959.5], [255.2, -965.8], [253.5, -969.6], [246.4, -972.6], [250.2, -979], [254, -989], [255.8, -999.5], [257.2, -1004.8], [258.2, -1008.6],
  [261.2, -1012.9], [263.6, -1016], [270.6, -1019.1], [279.2, -1019.6], [281.9, -1019.3], [286.2, -1027.1], [314.1, -1012.4], [308.3, -1001.6], [309.5, -998], [310.9, -989],
  [308.2, -980.9], [299.2, -964.4], [299.1, -957.6], [293, -957.6], [287.2, -954], [282.4, -951.2], [279, -950],
];
/** The cream bands across it: from, to and how wide. Where the cobbles begin, and under the two arches the drive goes through. */
export const BANDS: readonly (readonly [Pt, Pt, number])[] = [
  [[253.5, -969.6], [246.4, -972.6], 0.9], [[271.2, -953.2], [279, -950], 0.9], [[299.1, -957.6], [293, -957.6], 0.9],
  [fromCanopy(-15.6, -12), fromCanopy(-15.6, 12), 1.2], [fromCanopy(15.6, -12), fromCanopy(15.6, 12), 1.2], [fromCanopy(-13, 15.3), fromCanopy(13, 15.3), 1.2],
];

const row = (n: number, u0: number, step: number, v: number, high: readonly number[]): [number, number, number][] =>
  Array.from({ length: n }, (_, i) => [...fromCanopy(u0 + i * step, v), high[i % high.length]] as [number, number, number]);
/** The clipped cypress columns that screen the fountain's back: x, z and height. */
export const COLUMNS: readonly (readonly [number, number, number])[] = [...row(13, -9, 1.3, 32.9, [8.6, 7.2, 9.4, 7.8, 10, 6.8, 8.9]), ...row(11, -8.4, 1.36, 34.5, [7, 9.6, 8.1, 10.2, 7.6])];

/** Trees and shrubs of the beds, four numbers each as in plantingPlan.ts: kind, x, z and height. */
const DATE = 1;
const LEAF = 2;
const CYPRESS = 3;
const SHRUB = 7;
export const TREES: readonly number[] = [
  // behind the fountain
  DATE, 269.6, -977.9, 9.4, DATE, 274.6, -974.2, 10.2, DATE, 280.4, -972.2, 9.6, DATE, 267.2, -995.4, 9, LEAF, 268.4, -990.6, 5.4, LEAF, 272, -996.4, 4.8,
  // between the Boulevard and the drive
  DATE, 251.6, -994, 9.2, DATE, 249.4, -985.6, 9.8, DATE, 244.8, -975.8, 9.4, DATE, 237.4, -967, 10, DATE, 229.4, -961.4, 9, LEAF, 245, -993.4, 6.4, LEAF, 239.6, -985, 7,
  LEAF, 233, -974.2, 6.2, CYPRESS, 243, -996.4, 7.6, CYPRESS, 231.4, -968.4, 7.2, SHRUB, 247, -989.4, 1.1, SHRUB, 241, -979.6, 1.2, SHRUB, 236, -971.4, 1.1, SHRUB, 226.8, -964.8, 1,
  DATE, 254.6, -1008, 9, DATE, 259, -1015.4, 9.6, LEAF, 251.4, -1012.4, 6.2, LEAF, 254.6, -1017.6, 5.6, SHRUB, 248.6, -1006.4, 1.1,
  // between the two drives
  DATE, 252.4, -963.6, 9.6, DATE, 260.4, -956.2, 9, DATE, 245.8, -954.8, 9.4, LEAF, 251.8, -957.6, 6.8, LEAF, 256.4, -955, 6, CYPRESS, 248.2, -959.4, 7.4, SHRUB, 240.6, -953.4, 1,
  // by the hotel's bowed front, either side of the walk to the casino's door
  DATE, 313.4, -980.6, 9.4, DATE, 308.4, -971.6, 9.8, DATE, 303.6, -962, 9, LEAF, 310.6, -976, 6, LEAF, 305.8, -966.8, 5.6, DATE, 314.2, -1000.6, 9, LEAF, 315.6, -995, 5,
  // the island's east end and the small bed by the canopy's corner
  LEAF, 297.6, -981.4, 5.8, DATE, 295.6, -976.4, 9.2, LEAF, 269.8, -1008.4, 4.6,
];

/** The lamp posts, in the beds along the drive. */
export const LAMPS: readonly Pt[] = [[254, -996.6], [251.4, -984.2], [241.4, -969.2], [254.2, -964.6], [263.2, -956.2], [302.4, -967.4], [310.2, -981.8], [263.6, -991.6], [259.6, -1012.8]];
