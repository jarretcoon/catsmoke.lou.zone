// The LINQ and High Roller numbers that both the builder and checks/unit/herolinq.test.mjs read (no imports, so node can load it).

/** The High Roller: 550 ft to the top of its highest cabin, 520 ft across, 28 cabins. */
export const TOP_M = 167.6;
export const RADIUS_M = 79.2;
export const CABINS = 28;
export const HUB_Y = TOP_M - RADIUS_M;
/**
 * Where its legs stand, metres from the wheel's centre (x across the wheel, z along it): four that lean in to the hub on a narrow base, and one long
 * brace out to the east that keeps it from rocking sideways (American Bridge, the builder: "four support legs, and one braced leg"; the engineers' own
 * case study has the brace founded across the road; TRC gives it 315 ft). The feet used to stand 30 m out, one of them in the street south of the wheel.
 */
export const LEG = { x: 19, z: 21, hub: 12.5 } as const;
export const BRACE_X = 53;

/** The OpenStreetMap outlines heroLinq builds (heroIds.ts claims them). */
export const TOWER_ID = 'way/115773426';
export const CASINO_ID = 'way/115771295';
export const SOUTH_ROW_ID = 'way/402543935';
export const NORTH_ROW_ID = 'way/402543936';
export const CHAYO_ID = 'way/402543937';
/** The High Roller's concrete hall, the shade roof north of it, and the shelter before its brick front (the zipline's landing stands there). */
export const HALL_ID = 'way/1424252908';
export const SHADE_ID = 'way/402543934';
export const SHELTER_ID = 'way/1424252911';
/** Top of a cabin's floor, from the cabin's middle. */
export const CABIN_FLOOR = -1.64;
