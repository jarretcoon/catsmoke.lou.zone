// The Bonanza Gift Shop, "World's Largest Gift Shop", 2440 Las Vegas Boulevard South, on the corner of Sahara: its outline, its doors and the two halls inside
// (src/districts/heroBonanza.district.ts stands round them, src/districts/insideBonanza.district.ts builds them). World metres. Nothing is imported.

type Pt = readonly [number, number];
interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The edge of the roof, as mapped (but for its east end, 3 m in: a drive runs along that wall): an L with its lot in the corner toward the Strip. */
export const OUTLINE: readonly Pt[] = [[1296.2, -3294], [1406.93, -3286.62], [1396.13, -3265.82], [1328.4, -3270.4], [1327.6, -3259.1], [1320.2, -3252.5], [1314.8, -3253.1], [1312, -3217.3], [1290, -3218.6]];
/** The walls, a covered walk (2.4 m) behind that edge on the sides that look at the lot. */
export const WALLS: readonly Pt[] = [[1296.2, -3294], [1406.61, -3286.64], [1397.01, -3268.17], [1326.17, -3272.96], [1325.27, -3260.24], [1319.4, -3255], [1312.6, -3255.76], [1309.6, -3217.44], [1290, -3218.6]];

/** The gift shop's doors, in the west wing's wall toward the lot, under WORLD'S LARGEST GIFT SHOP. */
export const DOOR = { x: 1310.97, z: -3235, out: [0.997, 0.078] as Pt, half: 1.8, h: 2.7 } as const;
/** The hall behind them, and the one round the corner, under the round sign. */
export const HALL: Hall = { x0: 1294.4, x1: 1308.4, z0: -3256.4, z1: -3220.6, h: 4.4 };
export const BACK: Hall = { x0: 1297.6, x1: 1324, z0: -3290.4, z1: -3262, h: 4.4 };
/** From the doors' slant to the hall, and the wide way from one hall to the other. */
export const PASSAGE = { z0: -3236.8, z1: -3233.2, h: 2.9 } as const;
export const TO_BACK = { x0: 1298, x1: 1308 } as const;
