// The Tuscany Suites & Casino, 255 East Flamingo Road: where its two doors are and how its rooms lie (src/districts/heroTuscany.district.ts stands round
// them, src/districts/insideTuscany.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms, the checks and the
// phone's map all read it.

interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The casino's doors, under the big tiled canopy, and the hotel's, under the other one: both look north at the car park. */
export const DOOR = { x: 1142, z: 172.3, out: [0, -1], half: 2.4, h: 3 } as const;
export const HOTEL_DOOR = { x: 1072.5, z: 144.05, out: [0, -1], half: 1.8, h: 3 } as const;

/** Behind the casino's doors: the hall of stone and shutters, the casino, and the four rooms that open off it. */
export const ENTRY: Hall = { x0: 1135.4, x1: 1148.6, z0: 172.7, z1: 185.4, h: 4.7 };
export const CASINO: Hall = { x0: 1116, x1: 1172, z0: 186, z1: 229, h: 5.6 };
export const GARDENS: Hall = { x0: 1113.6, x1: 1134.6, z0: 172.9, z1: 185.3, h: 4.4 };
export const PUB: Hall = { x0: 1149.4, x1: 1172, z0: 172.9, z1: 185.3, h: 4.4 };
export const CAFE: Hall = { x0: 1172.7, x1: 1195.6, z0: 173.2, z1: 196, h: 4.2 };
export const PIAZZA: Hall = { x0: 1172.7, x1: 1195.6, z0: 196.8, z1: 222.4, h: 4.9 };
/** Behind the hotel's: the lobby, and the long walk round two corners to the casino's west side. */
export const LOBBY: Hall = { x0: 1063, x1: 1082.4, z0: 144.5, z1: 158.6, h: 4.8 };
export const WALK_A: Hall = { x0: 1083, x1: 1101.2, z0: 152, z1: 156.6, h: 3.6 };
export const WALK_B: Hall = { x0: 1096.2, x1: 1101.2, z0: 157.2, z1: 186, h: 3.6 };
export const WALK_C: Hall = { x0: 1096.2, x1: 1115.3, z0: 186.6, z1: 191.2, h: 3.6 };

/** The ways between them: the middle and half the width. */
export const TO_ENTRY = { x: 1142, half: 4 } as const;
export const TO_GARDENS = { x: 1124, half: 3 } as const;
export const TO_PUB = { x: 1160.4, half: 3 } as const;
export const TO_CAFE = { z: 191.4, half: 2.8 } as const;
export const TO_PIAZZA = { z: 205, half: 4 } as const;
export const TO_WALK = { z: 188.9, half: 1.7 } as const;
export const CORNER_A = { z: 154.3, half: 1.8 } as const;
export const CORNER_B = { x: 1098.7, half: 2 } as const;
