// Santa Fe Station's rooms, world metres (id 'inside-santa-fe-station'). One comes in under the sign with the sun on the north side: the hall with the front desk, the casino behind
// it, the food hall west of the hall, the bowling lanes at the floor's west end. Everything lies on the ground. Nothing is imported: the doors, the rooms and the checks all read it.

/** The doors at the back of the porch under the big sign. */
export const DOOR = { x: -6430.4, z: -15058.6, out: [0, -1], half: 3.2, h: 3.2 } as const;
/** The hall with the front desk; the casino; the food hall; the lanes. `h` is each ceiling. */
export const LOBBY = { x0: -6446, x1: -6422, z0: -15057.2, z1: -15030.6, h: 7.6 } as const;
export const CASINO = { x0: -6484, x1: -6400, z0: -15030, z1: -14975, h: 8.6 } as const;
export const FOOD = { x0: -6473.6, x1: -6446.8, z0: -15057.4, z1: -15030.6, h: 6.2 } as const;
export const LANES = { x0: -6527, x1: -6484.6, z0: -15021, z1: -14985, h: 5.2 } as const;
/** The openings between them: from the hall to the casino, from the casino to the food hall and to the lanes. */
export const TO_CASINO = { x: -6434, half: 5 } as const;
export const TO_FOOD = { x: -6460, half: 6 } as const;
export const TO_LANES = { z: -15003, half: 4 } as const;
/** The 4949 Lounge: a round bar under a dark ring. */
export const LOUNGE = { x: -6415, z: -15004 } as const;
/** The tables, in two rows under lamps like bowls of alabaster. */
export const PIT = { x: -6444, z: -14998 } as const;
