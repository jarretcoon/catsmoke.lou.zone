// Ellis Island Casino, Hotel & Brewery on Koval Lane: where its door is and how its rooms lie (src/districts/heroEllisIsland.district.ts stands round them,
// src/districts/insideEllisIsland.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms, the checks and the
// phone's map all read it.

export interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The doors stand a step behind the lit frame that looks at Koval Lane, west. */
export const FRONT_X = 797;
export const DOOR = { x: 798.05, z: 202.8, out: [-1, 0], half: 1.5, h: 3.1 } as const;

/** (The hall's south wall keeps off the end of the drive before the window: laneClear.ts would cut a hole in it.) Behind the doors a hall that joins everything; the beer hall north of it, the casino at its end, the hall behind the big window, the pub. */
export const ENTRY: Hall = { x0: 798.3, x1: 819.4, z0: 198.4, z1: 205.75, h: 4.3 };
export const FRONT_YARD: Hall = { x0: 797.35, x1: 818.4, z0: 178.35, z1: 198, h: 6.6 };
export const CASINO: Hall = { x0: 820, x1: 850, z0: 190.4, z1: 228.4, h: 5.4 };
export const WINDOW_HALL: Hall = { x0: 809.2, x1: 819.4, z0: 207.7, z1: 228.9, h: 5.6 };
export const PUB: Hall = { x0: 819.9, x1: 850.2, z0: 177.2, z1: 189.8, h: 4.3 };

/** The ways between them: the middle and half the width. */
export const TO_YARD = { x: 808, half: 2.5, h: 3.1 } as const;
export const TO_CASINO = { z: 202.1, half: 2.9 } as const;
export const TO_WINDOWS = { z: 218.3, half: 9 } as const;
export const TO_PUB = { x: 835, half: 4 } as const;
/** The gallery in the beer hall: from here to its back wall, and its floor. */
export const GALLERY = { z: 192.2, y: 3.6 } as const;
