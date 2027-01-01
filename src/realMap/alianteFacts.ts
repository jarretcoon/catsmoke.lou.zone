// Aliante's rooms, world metres (id 'inside-aliante'). One comes in askew under the steel canopy with CASINO on it: a short way into the travertine hall with the front desk, the casino east
// of it, the food court north of the floor and MRKT south of it. Everything lies on the ground. Nothing is imported: the doors, the rooms and the checks all read it.

/** The doors under the canopy look west by southwest, like the whole front. */
export const DOOR = { x: -759.12, z: -19695.41, out: [-0.879, 0.476], half: 3.2, h: 3.2 } as const;
/** The hall with the front desk; the casino; the food court; MRKT. `h` is each ceiling. */
export const HALL = { x0: -752, x1: -726, z0: -19720, z1: -19691.8, h: 7.2 } as const;
export const CASINO = { x0: -725.4, x1: -643, z0: -19750, z1: -19694, h: 8.6 } as const;
export const FOOD = { x0: -716, x1: -684, z0: -19777.4, z1: -19750.6, h: 5.8 } as const;
export const MRKT = { x0: -700, x1: -674, z0: -19693.4, z1: -19670, h: 6.6 } as const;
/** From the slant of the doors to the hall's west wall. */
export const PASSAGE = { x1: HALL.x0, z0: DOOR.z + DOOR.half * DOOR.out[0], z1: DOOR.z - DOOR.half * DOOR.out[0], h: 3.6 } as const;
/** The openings between them: from the hall to the casino, from the casino to the food court and to MRKT. */
export const TO_CASINO = { z: -19706, half: 5 } as const;
export const TO_FOOD = { x: -700, half: 6 } as const;
export const TO_MRKT = { x: -687, half: 4 } as const;
/** The Salted Lime: a round bar under a chandelier of empty bottles. ETA: the long bar with the red tower of bottles. */
export const LIME = { x: -661, z: -19707.4 } as const;
export const ETA = { x: -677.5, z: -19736 } as const;
/** The tables, in two rows under timber. */
export const PIT = { x: -694, z: -19719 } as const;
