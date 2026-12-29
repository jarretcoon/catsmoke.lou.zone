// Where everything at the car tower on Twain Avenue stands (heroCarvana.district.ts), numbers only, world metres. The showroom, the glass tower on its south half and the
// delivery bay before it lie on the map's outlines; the tower's height is what its owner says (eleven storeys, thirty-nine cars).
export type Pt = readonly [x: number, z: number];
export const CARVANA_IDS = ['way/1459325603', 'way/1459325604'] as const;
export const ORIGIN = { x: -784.7, z: -825.5 } as const;

export const HOUSE = { x0: -796.8, x1: -772.75, z0: -842.35, z1: -821.7, top: 4.9 } as const;
/** The bay the car rolls out of: glass on three sides. */
export const POD = { x0: -788.5, x1: -781.45, z1: -813.9, top: 4.1 } as const;
/** The tower's outline, its corners cut. */
export const TOWER: readonly Pt[] = [[-790.95, -829.9], [-789, -831.85], [-780.5, -831.8], [-778.65, -829.6], [-778.72, -821.9], [-781.4, -819.35], [-788.5, -819.3], [-790.95, -821.95]];
export const MID: Pt = [-784.8, -825.6];
export const LEVELS = 10;
export const STEP = 2.78;
export const FOOT = 5.2;
export const TOP = FOOT + LEVELS * STEP;
export const CROWN = TOP + 3.3;
/** A car on each side of every level but one: that slot is the empty one. */
export const CARS = LEVELS * 4 - 1;
/** Where a car on side `s` stands: 0 west, 1 north, 2 east, 3 south, and which way it points. */
export const SLOTS: readonly (readonly [x: number, z: number, yaw: number])[] = [[-789.55, MID[1], 0], [MID[0], -830.4, Math.PI / 2], [-780.05, MID[1], Math.PI], [MID[0], -820.75, -Math.PI / 2]];

/** The lot, the place a new car stops at, and where Lou puts his coin in. */
export const LOT = { x0: -798.5, x1: -757, z0: -848, z1: -801 } as const;
export const PAD = { x: -785, z: -807.6, yaw: 0 } as const;
export const COIN: Pt = [-778.7, -812.6];
export const STALLS: readonly (readonly [x: number, z: number])[] = [0, 1, 2, 3, 4, 5].map((i) => [-761, -844 + i * 3] as const);
export const LAMPS: readonly Pt[] = [[-767.5, -846], [-767.5, -826], [-767.5, -804], [-796.5, -803]];

/** The show when somebody buys one, seconds: down the shaft, the door up, out to the pad. */
export const SHOW = { down: 7.5, door: 8.7, out: 12.5 } as const;
const ease = (u: number): number => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};
/** Where the new car is `t` seconds in, and how far the door is up (0..1). */
export function showAt(t: number): { x: number; y: number; z: number; yaw: number; door: number } {
  const d = ease(t / SHOW.down), o = ease((t - SHOW.door) / (SHOW.out - SHOW.door));
  return { x: MID[0] + (PAD.x - MID[0]) * o, y: (TOP - 2.6) * (1 - d) + 0.12 * (1 - o), z: MID[1] + (PAD.z - MID[1]) * o, yaw: PAD.yaw + (1 - d) * Math.PI * 4, door: ease((t - SHOW.down) / (SHOW.door - SHOW.down)) * (1 - ease((t - SHOW.out) / 1.5)) };
}
