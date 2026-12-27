// The two Dotty's on the map, 2839 West Sahara Avenue and 4801 South Eastern Avenue: where their doors are and how the one room both share lies in each
// (src/districts/heroDottysWest.district.ts and heroDottysEast.district.ts stand round them, insideDottysWest and insideDottysEast build them). World metres.
// Nothing is imported: the doors, the rooms, the checks and the phone's map all read it.
import type { Hall } from './oyoFacts.ts';

export interface Tavern {
  readonly door: { readonly x: number; readonly z: number; readonly out: readonly [number, number]; readonly half: number; readonly h: number };
  readonly room: Hall;
}

/** One plan for both: the door looks east, the room lies behind it, longer to the north of it than to the south. */
const tavern = (x: number, z: number): Tavern => ({ door: { x, z, out: [1, 0], half: 1.15, h: 2.4 }, room: { x0: x - 13.2, x1: x - 1.12, z0: z - 10.9, z1: z + 8.1, h: 4.7 } });

export const SAHARA = tavern(-779.98, -3209.9);
export const EASTERN = tavern(4802.11, 1441.1);
