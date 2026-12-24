// The LINQ and High Roller numbers that both the builder and checks/unit/herolinq.test.mjs read (no imports, so node can load it).

/** The High Roller: 550 ft to the top of its highest cabin, 520 ft across, 28 cabins. */
export const TOP_M = 167.6;
export const RADIUS_M = 79.2;
export const CABINS = 28;
export const HUB_Y = TOP_M - RADIUS_M;
/** The wheel's centre, world metres: the middle of its axle on the map (way/402543930), beside LINQ Lane and not over it. */
export const WHEEL_AT: readonly [number, number] = [407.3, -309.1];
/**
 * Where its legs stand, metres from the wheel's centre (x across the wheel, z along it): four, near upright across the wheel, that lean in to the hub on
 * a narrow base and go down through the boarding platform; and one brace from the top of the east pair to a foot across the street, 330 ft at 52 degrees
 * (Engineering News-Record), that keeps it from rocking sideways. Between the hall and the street there is room for no more than this.
 */
export const LEG = { x: 9, z: 21, hub: 10.5 } as const;
export const BRACE = { x: 70, y: 81 } as const;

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
