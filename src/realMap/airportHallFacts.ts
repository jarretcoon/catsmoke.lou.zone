// Where Terminal 1's baggage claim is on the true-size map, and its door in the curb front. Pure numbers: the room (src/districts/airportBaggage.ts), the row that
// cuts it out of the terminal (src/gameplay/insides.ts) and the tests read them. Here and not in src/districts/: streets.ts is in the old map's first load.

/** The middle of the hall, world metres. The hall's own numbers are metres from here. */
export const BAGGAGE_AT = [2148, 3348] as const;
/** Between the walls, and up to the ceiling. */
export const BAGGAGE_HALL = { x0: -23, x1: 23, z0: -40, z1: 40, h: 9.2 } as const;
/** The way in through the curb front, along z, and how high it is. */
export const BAGGAGE_DOOR = { z0: -6.5, z1: 2.1, h: 4.1 } as const;

/** Upstairs behind the security checkpoint: where he stands to board the flight over the Strip (src/realMap/stripFlight.ts), in the hall's numbers. */
export const FLIGHT_GATE = { x: 21.9, y: 4.6, z: 5.3 } as const;

/** The terminal's real wall there runs askew (way/543168097, from 2116.29, 3350.11 to 2112.29, 3341.05): its x in the hall's numbers at `z`. */
export const baggageWall = (z: number): number => 2112.29 + ((z + BAGGAGE_AT[1] - 3341.05) * (2116.29 - 2112.29)) / (3350.11 - 3341.05) - BAGGAGE_AT[0];

/** Maverick's pad for the helicopter tour, beside the private terminal, and which way it stands there: at the front of the base (heliTour.ts). */
export const TOUR_PAD = { x: 124, z: 3991, yaw: -Math.PI / 2 } as const;
