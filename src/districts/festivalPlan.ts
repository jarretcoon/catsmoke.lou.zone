// The Las Vegas Festival Grounds at Sahara Avenue and the Boulevard, set up for a show. Where everything stands, measured on photographs from the air and
// laid on the map's own outline (way/117684178). World metres. Pure data, read by checks/unit/festival.test.mjs.
export type Spot = readonly [x: number, z: number];

/** The ground itself, 37 acres of worn asphalt: the map's outline. */
/** (on the map's own outline but for the corner on Sahara Avenue, which stops at the sidewalk) */
export const GROUNDS: readonly Spot[] = [
  [1186.06, -2884.93], [1153.96, -2824.57], [1148.05, -2827.75], [913.54, -2953.87], [911.8, -2996.07], [809.32, -3001.72], [796.16, -3000.15], [786.38, -2995.95],
  [775.16, -2989.58], [765.99, -2980.32], [753.08, -2959.89], [742.79, -2929.71], [612.68, -3001.18], [609.81, -3005.06], [608.84, -3009.64], [609.56, -3014.2],
  [681.95, -3152.37], [690.16, -3160.3], [701.18, -3162.62], [931.33, -3148.82], [945.09, -3149.07], [953.54, -3151.83], [960.66, -3156.76], [967.05, -3165.65],
  [971.15, -3180.19], [972.97, -3183.8], [975.99, -3186.92], [981.54, -3188.48], [1312.47, -3174.41], [1328.01, -3172.9], [1334.11, -3164.71], [1335.33, -3155.61],
  [1287.81, -3078.24],
];

export const ORIGIN = { x: 1160, z: -3060 } as const;
/** The part that is built on: between the Boulevard, Sahara Avenue and the mapped drive behind the Hilton. */
export const SITE = { x0: 985, x1: 1300, z0: -3184, z1: -2925 } as const;

/** The four white steel masts, a row across the middle. */
export const MASTS: readonly Spot[] = [[1151, -3033], [1137, -3061], [1122, -3089], [1108, -3117]];
export const MAST_H = 20;

/** The stage: its back to the Boulevard, open to the west. */
export const STAGE = { x0: 1222, x1: 1239, z0: -3094, z1: -3060, top: 1.8, roof: 16 } as const;
/** The fence people lean on, and where they stand behind it. */
export const RAIL_X = 1212;
export const CROWD = { x0: 1166, x1: 1210, z0: -3102, z1: -3052 } as const;
export const DESK = { x: 1172, z: -3077 } as const;

/** The big white tent (the wares are sold at its east end), the food row, the standing tables and the benches. */
export const TENT = { x0: 1004, x1: 1064, z0: -3118, z1: -3092, eave: 4.4, ridge: 9 } as const;
export interface Stall {
  readonly x: number;
  readonly z: number;
  readonly kind: 'store' | 'bar';
  readonly name: string;
  readonly hint: string;
  readonly catalog?: string;
  readonly cloth: readonly [string, string];
}
export const STALLS: readonly Stall[] = [
  { x: 1088, z: -2990, kind: 'store', name: 'Hot Off the Grill', hint: 'hot dogs, corn, loaded fries', catalog: 'fest-grill', cloth: ['#c8281e', '#f6f2ea'] },
  { x: 1097, z: -2990, kind: 'bar', name: 'Main Stage Bar', hint: 'cold beer in a plastic cup', cloth: ['#1c4fa0', '#f6f2ea'] },
  { x: 1106, z: -2990, kind: 'store', name: 'Sugar Shack', hint: 'funnel cake, cotton candy, lemonade', catalog: 'fest-sweets', cloth: ['#e0568e', '#f6f2ea'] },
  { x: 1115, z: -2990, kind: 'store', name: 'Taco Cat', hint: 'three tacos and a salsa warning', catalog: 'fest-tacos', cloth: ['#1f8a4c', '#f6f2ea'] },
];
export const STALL_HALF = 2.4;
export const TABLES: readonly Spot[] = [[1084, -3001], [1092, -3004], [1101, -3001], [1110, -3004], [1118, -3001], [1096, -3011], [1106, -3012]];
export const BENCHES: readonly (readonly [x: number, z: number, yaw: number])[] = [[1080, -2992, Math.PI], [1123, -2992, Math.PI], [1086, -3016, 0], [1116, -3016, 0], [1078, -3108, Math.PI / 2], [1078, -3100, Math.PI / 2]];

/** The fence along the Boulevard and Sahara Avenue, inside the sidewalk: open at the gate and where the two drives on the map come out to Sahara. */
export const FENCES: readonly (readonly Spot[])[] = [
  [[1190, -2897], [1246.6, -3004]],
  [[1252, -3014.2], [1283, -3073], [1315.5, -3126]],
  [[1289, -3171], [1232, -3173.5]],
  [[1214, -3174.2], [1083, -3179.8]],
  [[1063, -3180.6], [985, -3184]],
];
export const GATE: { readonly at: Spot; readonly along: Spot; readonly wide: number } = { at: [1249.3, -3009.1], along: [0.467, -0.884], wide: 11.6 };
/** The asphalt laid on it: the plot, but for the corner that lies in Sahara Avenue's lane. */
export const ASPHALT: readonly Spot[] = GROUNDS.map(([x, z]): Spot => (z > -3171 || x < 1300 ? [x, z] : [x, x < 1320 ? -3171.1 : -3171.6]));
/** The paved corner outside the fence, with its boards. */
export const CORNER: readonly Spot[] = [[1289, -3171], [1312, -3171.1], [1327, -3171.6], [1333, -3164], [1334, -3156], [1315.5, -3126]];

export interface Board {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly foot: number;
  readonly words: readonly [head: string, sub: string];
  readonly paint: readonly [ground: string, ink: string];
}
/** The billboards on their poles, seen along the Boulevard and along Sahara Avenue. */
export const BOARDS: readonly Board[] = [
  { x: 1262, z: -3046, yaw: -0.486, foot: 9, words: ['KITTY CAB', 'SOMEBODY LEFT THE KEYS IN'], paint: ['#f2c21a', '#141414'] },
  { x: 1212, z: -2952, yaw: -0.486, foot: 9, words: ['NINE LIVES', 'SPEND ONE ON THE STRIP'], paint: ['#0f6f78', '#ffffff'] },
  { x: 1203, z: -3168, yaw: Math.PI / 2, foot: 9, words: ['CATNIP LAWYERS', 'HE DID NOT KNOCK IT OVER'], paint: ['#15161c', '#e8c66a'] },
  { x: 1030, z: -3174, yaw: Math.PI / 2, foot: 9, words: ['FESTIVAL GROUNDS', 'GATES OPEN  •  LIVE TONIGHT'], paint: ['#b01e5a', '#ffffff'] },
];
export const PALMS: readonly Spot[] = [[1288, -3106], [1287, -3120], [1206, -2937], [1201, -2928], [1219, -2962]];
/** Steel shipping containers behind the stage: x, z, long way (0 = east-west). */
export const CRATES: readonly (readonly [x: number, z: number, turn: number, paint: number])[] = [[1252, -3097, 1, 0x8a3a2a], [1255, -3097, 1, 0x2a5a7a], [1246, -3112, 0, 0xb0b0a8], [1246, -3115, 0, 0x3c6a48], [1246, -3050, 1, 0x2a5a7a]];
