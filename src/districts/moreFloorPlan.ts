// Where the second halls of eight casinos stand (moreFloor.ts), in the old map's numbers of each: src/gameplay/insides.ts takes the same rectangles out of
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

/** The hall as a room of its inside (insides.ts): its walls and roof included. */
export const hallRoom = (h: HallPlan): [number, number, number, number, number, number] => [h.rect[0] - 0.7, h.rect[1] + 0.7, h.rect[2] - 0.7, h.rect[3] + 0.7, -0.3, h.height + 0.9];
