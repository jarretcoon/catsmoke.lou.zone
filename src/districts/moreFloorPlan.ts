// Where the second halls of nineteen casinos stand (moreFloor.ts), in the old map's numbers of each: src/gameplay/insides.ts takes the same rectangles out of
// the building round them. Pure data (node reads it in the checks).

type Way = { readonly side: 'north' | 'south' | 'east' | 'west'; readonly at: number; readonly width: number };
export interface HallPlan {
  /** Between the middles of its walls: x0, x1, z0, z1. */
  readonly rect: readonly [number, number, number, number];
  readonly height: number;
  /** The opening in the first room's wall. */
  readonly way: Way;
}

/** The LINQ: from its old west wall toward the Boulevard, under the low front building (its roof is 9 m up). */
export const LINQ_HALL: HallPlan = { rect: [-14.6, 26.4, -154.6, -116.2], height: 7.9, way: { side: 'west', at: -125.5, width: 5 } };
/** Harrah's: east of the first room, away from the Strip. */
export const HARRAHS_HALL: HallPlan = { rect: [61.6, 102, -186, -146], height: 10, way: { side: 'east', at: -177.2, width: 5 } };
/** Park MGM: north, to Park Avenue's wall. */
export const PARK_MGM_HALL: HallPlan = { rect: [-85, -36, 292.8, 317.8], height: 9, way: { side: 'north', at: -49.9, width: 4.4 } };
/** Planet Hollywood: south of its Hollywood Boulevard. */
export const PLANET_HALL: HallPlan = { rect: [24, 66, 144.6, 182.8], height: 11, way: { side: 'south', at: 41.5, width: 5 } };
/** Treasure Island: south of the first room, under the podium. */
export const TI_HALL: HallPlan = { rect: [-128, -80, -368.8, -332.8], height: 10, way: { side: 'south', at: -86, width: 5 } };
/** The Cosmopolitan: north, beside the hall to Secret Pizza. */
export const COSMO_HALL: HallPlan = { rect: [-68, -25.2, 118.6, 158.8], height: 9.1, way: { side: 'north', at: -28.3, width: 4.8 } };
/** New York-New York: south, at the end of Bleecker Street, beside the dueling pianos. */
export const NYNY_HALL: HallPlan = { rect: [-98, -52, 424.8, 457.6], height: 10, way: { side: 'south', at: -64.8, width: 4.4 } };
/** The Venetian: east of St. Mark's Square, through the arch across from the casino's. */
export const VENETIAN_HALL: HallPlan = { rect: [89.2, 131, -318, -281], height: 10, way: { side: 'east', at: -309, width: 6 } };

// Downtown. (Binion's has no roof behind its room to put one under.)
/** Golden Nugget: west, under the towers. */
export const NUGGET_HALL: HallPlan = { rect: [-56.2, -18.2, -18, 20], height: 9, way: { side: 'west', at: 1, width: 5 } };
/** Circa: east, past the booths. */
export const CIRCA_HALL: HallPlan = { rect: [18.2, 48.2, -32, 12.5], height: 10, way: { side: 'east', at: 7.5, width: 5 } };
/** Four Queens: west. */
export const QUEENS_HALL: HallPlan = { rect: [-48.2, -16.2, -28, 7], height: 8, way: { side: 'west', at: 0, width: 4.6 } };
/** The D: west, beside the long bar. */
export const D_HALL: HallPlan = { rect: [-46.2, -16.2, -18.7, 16.3], height: 8.6, way: { side: 'west', at: 8.2, width: 4.2 } };
/** Fremont: north, behind the sports book. */
export const FREMONT_HALL: HallPlan = { rect: [-14, 32, -43.2, -13.2], height: 9, way: { side: 'north', at: -10, width: 4.6 } };
/** Golden Gate: west, a small one. */
export const GATE_HALL: HallPlan = { rect: [-31.2, -11.2, -3, 21], height: 6.5, way: { side: 'west', at: 1, width: 4 } };
/** Plaza: north, beside the bar. */
export const PLAZA_HALL: HallPlan = { rect: [-20.5, 17.5, -51.2, -13.2], height: 8.6, way: { side: 'north', at: -1.2, width: 4 } };
/** El Cortez: north. */
export const CORTEZ_HALL: HallPlan = { rect: [6, 36, -45.2, -12.2], height: 7, way: { side: 'north', at: 10, width: 4.6 } };
/** Downtown Grand: north, under a low roof. */
export const GRAND_HALL: HallPlan = { rect: [4, 33, -47.2, -13.2], height: 5.5, way: { side: 'north', at: 11, width: 4.4 } };
/** California: west, under a low roof. */
export const CALIFORNIA_HALL: HallPlan = { rect: [-54.2, -16.2, -19, 19], height: 4.9, way: { side: 'west', at: -0.4, width: 4.6 } };
/** Main Street Station: west, between the glass and the corner. */
export const STATION_HALL: HallPlan = { rect: [-39.2, -15.2, -36, 2], height: 5.5, way: { side: 'west', at: -10.3, width: 4 } };

/**
 * The hall as a room of its inside (insides.ts): its walls and roof included, and on the side of the opening as far as the middle of the first room's wall.
 * With a gap between the two rooms a slice of the building would stay standing in the opening.
 */
export function hallRoom(h: HallPlan): [number, number, number, number, number, number] {
  const [x0, x1, z0, z1] = h.rect;
  const s = h.way.side;
  const out = (side: Way['side']): number => (s === side ? 1.3 : 0.7);
  return [x0 - out('east'), x1 + out('west'), z0 - out('south'), z1 + out('north'), -0.3, h.height + 0.9];
}
