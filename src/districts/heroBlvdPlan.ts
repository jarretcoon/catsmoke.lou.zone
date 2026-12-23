// Where BLVD stands and who is in it: 3747 S Las Vegas Blvd, the three-floor retail building that opened on the old Hawaiian Marketplace site in
// 2024 to 2026. World metres (x east, z south). Outlines © OpenStreetMap contributors, ODbL (data/osm/NOTICE.md): way/1424222051 and its parts.
// The map gives no height; the floors are read off street and drone photographs (people, doors and the two-storey fronts), so within about a metre.
import type { Ring } from './rowGeo.ts';

export const BLVD_ID = 'way/1424222051';
/** The middle of the property; the district's own numbers count from here. */
export const ORIGIN = { x: 48, z: 980 } as const;
export const SITE = { x0: 3.4, x1: 99, z0: 886, z1: 1076 } as const;

/** The Overlook, the open roof everybody walks on, and what frames it: the rust-coloured band, the glass rail, the third floor's roof. */
export const DECK = 14.4;
export const BAND = [12.3, 14.75] as const;
export const RAIL = 15.55;
export const TOP = 20.2;
/** The underside of the bridge over the drive between the two blocks. */
export const UNDER = 6;

/** The two escalator openings: the one in the court beside the drive and the one along the south wall under PUMA's corner. */
export const COURT = { x0: 11.4, x1: 37, z0: 976.6, z1: 985 } as const;
export const SOUTH = { x0: 18.4, x1: 43, z0: 1066.4, z1: 1073.2 } as const;
/** How far in from the Strip PUMA's corner reaches over the open ground at the foot of the south escalators. */
export const CORNER_X = 22;

/** The north block's walls, streets to roof deck. */
export const NORTH_BASE: Ring = [[32.63, 960.94], [10.47, 961.08], [10.62, 887.19], [15.6, 887.19], [15.79, 894.17], [25.29, 894.15], [25.29, 890.23], [75.83, 890.54], [75.77, 898.97], [77.86, 898.99], [77.88, 897.71], [82.21, 897.77], [82.29, 893.46], [84.67, 893.5], [84.48, 904.32], [97.18, 904.54], [97.02, 913.19], [80.19, 912.89], [79.92, 927.85], [77.31, 927.8], [76.87, 952.77], [69.99, 952.65], [70.06, 949], [68.37, 948.96], [68.37, 960.03]];

/** The south block's walls: set back under the Overlook's bow, and along the open strip where the south escalators climb. */
export const SOUTH_BASE: Ring = [[32.95, 975.39], [77.43, 975.59], [77.61, 985.14], [76.05, 985], [75.88, 1026.32], [80.85, 1026.35], [80.81, 1033.91], [85.59, 1033.93], [85.58, 1036.92], [80.02, 1036.9], [80.01, 1038.92], [75.63, 1038.9], [75.7, 1048.65], [79.36, 1048.63], [79.33, 1044.44], [95.03, 1044.32], [98.13, 1046.63], [98.21, 1054.45], [79.53, 1054.63], [79.6, 1062.01], [76.46, 1062.03], [76.51, 1066.94], [70.73, 1066.99], [70.75, 1069.57], [65.43, 1069.61], [61.03, 1073.27], [54, 1073.33], [48.09, 1073.6], [43, 1073.6], [43, 1066.4], [7.2, 1066.4], [6.19, 1055.7], [8.96, 1055.51], [9.51, 1032.73], [11.1, 1031], [11.17, 1011.96], [10.62, 993.77], [11.54, 991.01], [12.65, 989.54], [14.68, 988.08], [33.32, 988.62]];

/** The roof deck's edge: the mapped outline, notched where the two pairs of escalators come up. */
export const DECK_RING: Ring = [[32.63, 960.94], [10.47, 961.08], [10.62, 887.19], [15.6, 887.19], [15.79, 894.17], [25.29, 894.15], [25.29, 890.23], [75.83, 890.54], [75.77, 898.97], [77.86, 898.99], [77.88, 897.71], [82.21, 897.77], [82.29, 893.46], [84.67, 893.5], [84.48, 904.32], [97.18, 904.54], [97.02, 913.19], [80.19, 912.89], [79.92, 927.85], [77.31, 927.8], [76.87, 952.77], [69.99, 952.65], [70.06, 949], [68.37, 948.96], [68.37, 960.03], [68.57, 964], [74.32, 964.09], [74.31, 965.41], [77.24, 965.47], [77.43, 975.59], [77.61, 985.14], [76.05, 985], [75.88, 1026.32], [80.85, 1026.35], [80.81, 1033.91], [85.59, 1033.93], [85.58, 1036.92], [80.02, 1036.9], [80.01, 1038.92], [75.63, 1038.9], [75.7, 1048.65], [79.36, 1048.63], [79.33, 1044.44], [95.03, 1044.32], [98.13, 1046.63], [98.21, 1054.45], [79.53, 1054.63], [79.6, 1062.01], [76.46, 1062.03], [76.51, 1066.94], [70.73, 1066.99], [70.75, 1069.57], [65.43, 1069.61], [61.03, 1073.27], [54, 1073.33], [48.09, 1073.6], [43, 1073.6], [43, 1066.4], [22, 1066.4], [22, 1073.3], [8.32, 1072.9], [7.67, 1071.67], [6.19, 1055.7], [8.96, 1055.51], [9.51, 1032.73], [7.67, 1030.52], [6.93, 1028.68], [6.74, 1019.12], [7.48, 1016.55], [9.32, 1015.26], [11.17, 1011.96], [10.62, 993.77], [11.54, 991.01], [12.65, 989.54], [14.68, 988.08], [33.32, 988.62], [33.2, 985], [37, 985], [37, 976.6], [32.96, 976.6]];

/** The third floor's two buildings (way/1424222049 and way/1424222048), with In-N-Out in the rounded end of the north one's west arm. */
export const UPPER_NORTH: Ring = [[97.02, 913.19], [80.19, 912.89], [79.92, 927.85], [77.31, 927.8], [76.87, 952.77], [69.99, 952.65], [70.06, 949], [68.37, 948.96], [64.5, 953.42], [62.79, 958.61], [61.22, 959.09], [55.02, 959.13], [49.55, 958.63], [46.74, 957.27], [46.32, 954.91], [54.98, 940.2], [55.77, 904.01], [52.03, 904.09], [52.07, 905.58], [43.29, 905.79], [41.87, 903.59], [39.79, 904.72], [34.44, 913.42], [34.96, 930.6], [35.92, 957.24], [32.29, 959.93], [19.77, 960.33], [16.95, 959.76], [15.54, 957.8], [15.29, 930.77], [18.55, 930.73], [18.5, 922.6], [18.47, 916.4], [18.39, 894.17], [25.29, 894.15], [25.29, 890.23], [75.83, 890.54], [75.77, 898.97], [77.86, 898.99], [77.88, 897.71], [82.21, 897.77], [82.29, 893.46], [84.67, 893.5], [84.48, 904.32], [97.18, 904.54]];
export const UPPER_SOUTH: Ring = [[75.61, 1036.31], [52.09, 1036.49], [52.24, 994.28], [50.28, 994.27], [48.92, 992.53], [48.74, 990.14], [52.61, 984.07], [62.34, 984.12], [62.32, 990.03], [65.26, 990.04], [65.24, 995.02], [72.49, 995.04], [72.53, 984.98], [76.05, 985], [75.88, 1026.32], [80.85, 1026.35], [80.81, 1033.91], [85.59, 1033.93], [85.58, 1036.92], [80.02, 1036.9], [80.01, 1038.92], [75.63, 1038.9]];

/** The drive between the blocks and the drop-off behind them (centrelines): nothing solid may stand on them. */
export const ROADS: readonly Ring[] = [
  [[-10.48, 967.48], [2.15, 966.87], [13.12, 966.34], [76.59, 967.69], [100.62, 968.01]],
  [[82.11, 967.66], [82.16, 973.62], [82.1, 1011.11], [87.89, 1017.37], [95.6, 1021.01], [100.98, 1022.36]],
  [[101.33, 1100.26], [101.16, 1075.51], [100.98, 1022.36], [100.07, 907.39]],
  [[-9.43, 1079.84], [3.57, 1079.79], [75.46, 1080.17], [88.49, 1090.08]],
];

export interface Tenant {
  readonly name: string;
  readonly z0: number;
  readonly z1: number;
  /** Open for business in 2026; the others stand behind their printed hoardings, as on the street. */
  readonly open: boolean;
}

/**
 * Who has the Strip front, north to south, as photographed in 2025 and 2026 and listed at blvdlasvegas.com/directory. Netflix has said its House
 * opens in 2027; Boot Barn and MINISO are behind "coming soon" hoardings in the newest street photograph.
 */
export const FRONTS: readonly Tenant[] = [
  { name: 'Boot Barn', z0: 897.4, z1: 905.4, open: false },
  { name: 'ABC Stores', z0: 905.8, z1: 916.4, open: true },
  { name: 'JD Sports', z0: 916.8, z1: 930.4, open: true },
  { name: 'H&M', z0: 930.9, z1: 945, open: true },
  { name: 'MINISO', z0: 945.6, z1: 960.8, open: false },
  { name: 'adidas', z0: 988.1, z1: 999.6, open: true },
  { name: 'lululemon', z0: 999.9, z1: 1011.8, open: true },
  { name: 'Abercrombie & Fitch', z0: 1012.2, z1: 1022.6, open: true },
  { name: 'Pandora', z0: 1022.9, z1: 1030.8, open: true },
  { name: 'Netflix House', z0: 1032.9, z1: 1055.2, open: false },
  { name: 'PUMA', z0: 1055.9, z1: 1073, open: true },
];

/** The middle of the ABC Store's doors: its inside (src/gameplay/insides.ts) comes out there. */
export const ABC_DOOR = 907.9;

/** A shop he can walk into: one room behind its own street window, the way in between the panes. World metres. */
export interface ShopRoom {
  /** Where the street wall stands at the doors, and the middle of each pair of doors. */
  readonly wall: number;
  readonly doors: readonly number[];
  /** The way in is this high (the doors' frame stays over it). */
  readonly doorH: number;
  /** The room itself, wall to wall: it begins behind the window's own back wall (shopWindows.ts). */
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}
export const SHOP_ROOMS = {
  jd: { wall: 10.55, doors: [920.3, 927.1], doorH: 2.78, x0: 12.2, x1: 24, z0: 917.3, z1: 930.1, h: 4.5 },
  hm: { wall: 10.52, doors: [936.8, 939.4], doorH: 2.88, x0: 12.2, x1: 23.5, z0: 931.9, z1: 944.3, h: 4.4 },
  adidas: { wall: 10.71, doors: [996.68], doorH: 2.88, x0: 12.75, x1: 23.5, z0: 992.4, z1: 999.4, h: 4.4 },
  lululemon: { wall: 10.96, doors: [1005.4], doorH: 2.88, x0: 12.75, x1: 23.5, z0: 1000.1, z1: 1010.3, h: 4.2 },
  abercrombie: { wall: 11.12, doors: [1019.6], doorH: 2.88, x0: 12.75, x1: 23.5, z0: 1012.4, z1: 1022.5, h: 4.4 },
  pandora: { wall: 11.1, doors: [1026], doorH: 2.68, x0: 12.8, x1: 21, z0: 1023.1, z1: 1030.6, h: 3.6 },
  puma: { wall: 7.06, doors: [1064.96], doorH: 2.88, x0: 8.9, x1: 20.5, z0: 1056.2, z1: 1066.1, h: 4.6 },
} as const satisfies Record<string, ShopRoom>;

/**
 * How Ya Dough'n, #310, in the north-west corner of the third floor's south building: two storeys of glass that turn the corner in three straight pieces
 * (a to b to c to d, the building's own outline), the side with the porch from `side` to a, a white band with the name over it. After photographs of 2026.
 * The room goes in as far as x1 and z1; the kitchen's back wall is there.
 */
export const DOUGH = { side: [62.34, 984.12], a: [52.61, 984.07], b: [48.74, 990.14], c: [48.92, 992.53], d: [50.28, 994.27], x1: 59.6, z1: 994.1, glass: 4.3, door: 2.65, doorWide: 1.5 } as const;
/** Is this point (a wall's middle, a solid's) part of it? */
export const inDough = (x: number, z: number): boolean => x > 48 && x < DOUGH.side[0] && z < 994.2;
/** Its front wall, this far south (z), stands at this x. */
export const doughFront = (z: number): number => {
  const line = [DOUGH.a, DOUGH.b, DOUGH.c, DOUGH.d];
  const i = z < line[1][1] ? 0 : z < line[2][1] ? 1 : 2;
  const [[x0, z0], [x1, z1]] = [line[i], line[i + 1]];
  return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
};
/** The low fence round its tables on the open side: posts with wires and a wooden top. The way in is round its north end. */
export const DOUGH_FENCE: Ring = [[49.6, 984.15], [46.95, 988.4], [46.95, 997.6], [49.2, 999.6], [52.1, 999.6]];
/** The porch on its north side: a flat black steel roof over three tables, fenced along the deck. */
export const DOUGH_PORCH = { x0: 53, x1: 61.4, z0: 980.7 } as const;
/** Its tables outside: x, z. */
export const DOUGH_TABLES: readonly (readonly [number, number])[] = [[54.6, 982.3], [57.2, 982.3], [59.8, 982.3], [47.95, 989.9], [48.2, 995.8], [50.6, 995.9], [50.4, 998.2]];

/** The steel trees on the Overlook: x, z and how wide the crown is. */
export const TREES: readonly (readonly [number, number, number])[] = [
  [43.5, 914.5, 3.4], [46.5, 926, 3.8], [40.8, 938, 3.6],
  [42.4, 951.5, 3.4], [41.6, 966, 4], [49.5, 968.5, 3.6], [45.2, 975.4, 4.2], [42, 990.5, 3.8], [55, 976.6, 3.8], [62.5, 971, 3.6], [44.6, 1000.5, 4],
  [34.6, 1018, 3.6], [43, 1018, 4], [26, 1027.4, 3.8], [34.2, 1027.4, 3.5], [43.4, 1031, 3.7], [43.4, 1038.4, 3.4],
];

/** The raised beds on the south half of the deck, with timber benches along their walls: x and z from, to. The last six trees stand in them. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [[32, 45.6, 1016, 1020], [23, 37, 1025.5, 1029.3], [41.6, 45.2, 1028, 1041]];

/** The white loungers set out in rows behind the bow. */
export const LOUNGERS: readonly (readonly [number, number])[] = [1014.4, 1017.3, 1020.2, 1023.1, 1026, 1028.9].flatMap((z) => [14.6, 17.3, 20].map((x) => [x, z] as const));

/** Where people stroll on the roof: closed rounds [x, z, ...] between the beds, the settees and the trees. The Strip's own crowd walks them (stripRoads). */
export const ROOF_ROUNDS: readonly (readonly number[])[] = [
  [21.7, 1013.7, 30.6, 1013.7, 30.6, 1022.7, 39.2, 1022.7, 39.2, 1032, 21.7, 1032, 21.7, 1013.7],
  [48.2, 1022.7, 48.2, 1043.5, 31.7, 1043.5, 31.7, 1031.4, 39.2, 1031.4, 39.2, 1022.7, 48.2, 1022.7],
  [18.3, 1046.6, 53, 1046.6, 53, 1057.3, 18.3, 1057.3, 18.3, 1046.6],
  [45.8, 963.7, 65.5, 963.7, 65.5, 979.2, 48.5, 979.2, 48.5, 972.6, 45.8, 970.5, 45.8, 963.7],
  [39.5, 983, 45.9, 983, 45.9, 998.2, 39.5, 998.2, 39.5, 983],
];

/** The bow over Abercrombie & Fitch: four rows of bench steps going down from the deck toward the Strip, and the deck's edge behind them. */
export const BOW = { x: 12.4, z0: 1015.4, z1: 1030.6, floor: 12.6 } as const;
const inBow = ([x, z]: readonly [number, number]) => x < 9.4 && z > 1015 && z < 1031;
/** The deck as somebody walks on it: the edge, straight behind the bow. */
export const DECK_FLOOR: Ring = DECK_RING.flatMap((p, i): Ring => {
  if (!inBow(p)) return [p];
  return inBow(DECK_RING[i - 1]) ? [] : [[9.4, BOW.z1], [BOW.x, BOW.z1], [BOW.x, BOW.z0], [9.4, BOW.z0]];
});
