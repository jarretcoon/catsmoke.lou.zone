// The OYO Las Vegas Hotel & Casino (the San Rémo, then Hooters), East Tropicana Avenue: where its doors are and how its rooms lie (src/districts/heroOyo.district.ts
// stands round them, src/districts/insideOyo.district.ts builds them). World metres. Nothing is imported: the doors, the rooms, the checks and the phone's
// map all read it.

export type Pt = readonly [number, number];
export interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The casino's doors, in the wall at the back of the drive's roof; the way out is north. */
export const DOOR = { x: 447.8, z: 1611.35, out: [0, -1], half: 2.6, h: 3.2 } as const;
/** Steak 'n Shake's own door to the car park. */
export const STEAK_DOOR = { x: 474.6, z: 1618.15, out: [0, -1], half: 1.15, h: 2.6 } as const;
/** The Indian kitchen's door, in the east side of the glass pavilion on the Tropicana side of the drive. */
export const TAJ_DOOR = { x: 457.3, z: 1589.3, out: [1, 0], half: 1.15, h: 2.6 } as const;

/** The lobby behind the doors, the casino floor behind it, Steak 'n Shake beside the lobby. Floors at the walk's height. */
export const LOBBY: Hall = { x0: 432, x1: 463.4, z0: 1612.2, z1: 1631, h: 5 };
export const CASINO: Hall = { x0: 432, x1: 493, z0: 1631, z1: 1669, h: 6 };
export const STEAK: Hall = { x0: 465.2, x1: 493.4, z0: 1618.95, z1: 1631, h: 5 };
/** The pavilion's walls (the room is as wide as it, less its glass). */
export const PAVILION = { x0: 438.3, x1: 457.3, z0: 1585.4, z1: 1593.2 } as const;
export const TAJ: Hall = { x0: 438.55, x1: 457.05, z0: 1585.65, z1: 1592.95, h: 4.6 };
/** The ways from the lobby and from Steak 'n Shake to the casino floor: the middle and half its width. */
export const TO_CASINO = { x: 447.8, half: 5 } as const;
export const TO_STEAK = { x: 479.4, half: 5 } as const;
