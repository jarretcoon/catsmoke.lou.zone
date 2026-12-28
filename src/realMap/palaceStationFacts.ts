// Palace Station Hotel & Casino, 2411 West Sahara Avenue, west of the freeway: where its two doors are and how its rooms lie
// (src/districts/heroPalaceStation.district.ts stands round them, src/districts/insidePalaceStation.district.ts builds them). World metres. Nothing is
// imported: the doors, the rooms, the checks and the phone's map all read it.

interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}
type Pt = readonly [number, number];

/** The front behind the covered drive, as mapped, from its west end to its east end: it looks north, a little east. */
export const FRONT: readonly [Pt, Pt] = [[-153.13, -3149.09], [-111.67, -3137.97]];
/** The casino's west wall, from its north end to the tower: the hotel's doors are in it, by the loop of the drive at the tower's foot. */
export const WEST: readonly [Pt, Pt] = [[-236.26, -3161.89], [-255.86, -3076.13]];
const unit = (a: Pt, b: Pt): Pt => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
export const ALONG = unit(...FRONT);
export const WEST_ALONG = unit(...WEST);

/** The casino's doors under the great canopy, and the hotel's: half the doorway and its height. */
export const DOOR = { x: -132.4, z: -3143.53, out: [ALONG[1], -ALONG[0]] as Pt, half: 3.2, h: 3.4 } as const;
export const HOTEL_DOOR = { x: WEST[0][0] + ((-3090 - WEST[0][1]) / WEST_ALONG[1]) * WEST_ALONG[0], z: -3090, out: [-WEST_ALONG[1], WEST_ALONG[0]] as Pt, half: 2.2, h: 3 } as const;

/** The rooms stand square to the map in a building that does not. The casino, and round it bingo (north-west), the sports book and the food hall (east), the
 *  lounge (south); the hotel's lobby by the tower, and the long walk from it to the casino's west side. */
export const CASINO: Hall = { x0: -178, x1: -112, z0: -3134, z1: -3086, h: 6 };
export const BINGO: Hall = { x0: -194, x1: -169, z0: -3168, z1: -3135.2, h: 5 };
export const SPORTS: Hall = { x0: -111.2, x1: -82, z0: -3128, z1: -3104.6, h: 6 };
export const FOOD: Hall = { x0: -111.2, x1: -82, z0: -3104, z1: -3086, h: 4.8 };
export const LOUNGE: Hall = { x0: -160, x1: -134, z0: -3085.2, z1: -3068, h: 4.8 };
export const LOBBY: Hall = { x0: -247, x1: -220, z0: -3097, z1: -3075, h: 5.2 };
export const WALK: Hall = { x0: -219.4, x1: -178.6, z0: -3098, z1: -3092.4, h: 4 };
/** From each door's slant to the room behind it. */
export const PASSAGE = { x0: -135.5, x1: -129.3, h: 3.8 } as const;
export const HOTEL_PASSAGE = { z0: -3092.1, z1: -3087.9, h: 3.4 } as const;

/** The ways between them: the middle and half the width. */
export const TO_DOOR = { x: -132.4, half: 3 } as const;
export const TO_BINGO = { x: -173.4, half: 3 } as const;
export const TO_SPORTS = { z: -3116, half: 6 } as const;
export const TO_FOOD = { z: -3095, half: 4 } as const;
export const TO_LOUNGE = { x: -147, half: 4 } as const;
export const TO_WALK = { z: -3095.2, half: 2.2 } as const;
export const TO_LOBBY = { z: -3095, half: 1.8 } as const;
export const TO_HOTEL = { z: -3090, half: 2 } as const;
