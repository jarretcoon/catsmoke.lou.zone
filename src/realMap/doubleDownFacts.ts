// The Double Down Saloon, 4640 Paradise Road at Naples Drive: where its door is and how its one room lies (src/districts/heroDoubleDown.district.ts stands
// round it, src/districts/insideDoubleDown.district.ts builds it). World metres. Nothing is imported: the door, the room, the checks and the phone's map read it.
import type { Hall } from './oyoFacts.ts';

/** The black door under the shingle roof; the way out is east, to the car park. */
export const DOOR = { x: 2021.27, z: 1040, out: [1, 0], half: 1.1, h: 2.3 } as const;
export const SALOON: Hall = { x0: 2009.05, x1: 2020.6, z0: 1032.85, z1: 1048.2, h: 4.1 };
/** The band's corner: a low stage. */
export const STAGE = { x0: 2009.65, x1: 2013.2, z0: 1044.5, z1: 1047.6, h: 0.4 } as const;
/** The bar's middle and its size; the middles of the two pool tables, which lie north to south. */
export const BAR_AT = { x: 2013.3, z: 1036.6, w: 6.2, d: 2.4 } as const;
export const POOL = [[2015.4, 1045.1], [2018.2, 1045.1]] as const;
export const JUKEBOX = { x: 2019.7, z: 1042.5 } as const;
