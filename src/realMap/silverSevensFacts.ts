// Silver Sevens Hotel & Casino, 4100 Paradise Road on the corner of Flamingo Road: where its two doors are and how its rooms lie
// (src/districts/heroSilverSevens.district.ts stands round them, src/districts/insideSilverSevens.district.ts builds them). World metres. Nothing is
// imported: the doors, the rooms, the checks and the phone's map all read it.

interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The corner its two fronts meet in, and the way each runs from there: the one on Flamingo Road (looks north), the one on the car park (looks west). */
export const CORNER = [1767.27, 90.04] as const;
export const NORTH = { along: [0.9747, -0.2234], out: [-0.2234, -0.9747], length: 50.49 } as const;
export const WEST = { along: [0.2661, 0.9639], out: [-0.9639, 0.2661], length: 55.95 } as const;
/** How far along each front its doors are, under the middle of the gable. */
export const DOOR_AT = 27;

export const DOOR = { x: 1793.59, z: 84.01, out: [-0.2234, -0.9747], half: 2.2, h: 3 } as const;
export const WEST_DOOR = { x: 1774.45, z: 116.07, out: [-0.9639, 0.2661], half: 2.2, h: 3 } as const;

/** The rooms stand square to the map in a building that does not: the casino, and the café south of it. */
export const CASINO: Hall = { x0: 1781.5, x1: 1818, z0: 88, z1: 131, h: 5.2 };
export const CAFE: Hall = { x0: 1789, x1: 1801.4, z0: 131.6, z1: 158.5, h: 4.2 };
/** From each door's slant to the casino's wall. */
export const PASSAGE = { x0: 1791.4, x1: 1795.8, h: 3.4 } as const;
export const WEST_PASSAGE = { z0: 113.9, z1: 118.3, h: 3.4 } as const;

export const TO_NORTH = { x: 1793.6, half: 2.1 } as const;
export const TO_WEST = { z: 116.1, half: 2.1 } as const;
export const TO_CAFE = { x: 1795, half: 2.6 } as const;
