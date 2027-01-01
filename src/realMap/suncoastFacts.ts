// The Suncoast's rooms, world metres (id 'inside-suncoast'). One comes in under the tiled roof on the south side: the hall with the front desk, the casino behind it, the food hall in
// the southeast corner. Everything lies on the ground.

/** The doors under the roof over the drive, in the south wall. */
export const DOOR = { x: -10640, z: -5976.1, out: [0, 1], half: 3.2, h: 3.2 } as const;
/** The hall with the front desk; the casino; the food hall. `h` is each ceiling. */
export const LOBBY = { x0: -10652.4, x1: -10627.6, z0: -6003.4, z1: -5977.5, h: 7.6 } as const;
export const CASINO = { x0: -10686, x1: -10594, z0: -6055, z1: -6004, h: 9 } as const;
export const FOOD = { x0: -10626.8, x1: -10583, z0: -6003.4, z1: -5980.8, h: 6.2 } as const;
/** The openings between them: from the hall to the casino, from the casino to the food hall. */
export const TO_CASINO = { x: -10640, half: 5 } as const;
export const TO_FOOD = { x: -10606, half: 6 } as const;
/** The oval vault over the tables: its middle, half its length and half its width. */
export const PIT = { x: -10640, z: -6029, a: 19, c: 10.5 } as const;
/** The square bar with the wall of screens over it (West Bar), and the round one under the lamp of glass (Bar SC). */
export const WEST_BAR = { x: -10675, z: -6028 } as const;
export const BAR_SC = { x: -10604.6, z: -6030 } as const;
