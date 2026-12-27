// Where Terminal 3's hall is on the true-size map, and its doors in the curb front. Pure numbers: the hall (src/districts/airportT3.ts), the row that cuts it out
// of the terminal (src/gameplay/insides.ts), the doors (src/realMap/doors.ts) and the tests read them.

/** The middle of the hall, world metres. The hall's own numbers are metres from here: x east, z south. The curb is to the north. */
export const T3_AT = [3075, 3159.7] as const;
/**
 * Between the walls, and up to the highest ceiling. The real wing is 481 m long and 25.5 m deep; this is the west end of it, true size in depth and height, up to
 * a little past where the shuttles stop.
 */
export const T3_HALL = { x0: -89.6, x1: 90, z0: -13, z1: 13, h: 19.4 } as const;
/** The ticketing floor over the baggage claim, and how thick it is. */
export const T3_UP = { y: 6, t: 1.3 } as const;
/** The middles of the three ways in from the curb, and half their width and their height. The west one is Door 55, where the shuttle between the terminals stops. */
export const T3_DOORS = [-78, -7, 79] as const;
export const T3_DOOR = { half: 2.6, h: 3.4 } as const;

/** The terminal's real front (way/143878600: from 2984.55, 3145.72 to 3465.62, 3146.06, all but straight): its z in the hall's numbers at `x`. */
export const t3Front = (x: number): number => 3145.72 + ((x + T3_AT[0] - 2984.55) * (3146.06 - 3145.72)) / (3465.62 - 2984.55) - T3_AT[1];
