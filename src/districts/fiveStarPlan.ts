// 5 Star Helicopter Tours on Haven Street: the hangar whose front looks east over the helicopters' pads. Its outline is the map's (way/172577666); what the front has, bay
// by bay, is after photographs. World metres. How it looks: heroFiveStar.district.ts.
export type P = readonly [number, number];
export const FIVE_STAR = { id: 'hero-five-star', zone: '5 Star Helicopter Tours', origin: { x: 531, z: 2982 }, site: { x0: 505, x1: 602, z0: 2940, z1: 3014 } } as const;
export const FIVE_STAR_ID = 'way/172577666';
/** From the front's left end as one sees it from the pads, on round the house. */
export const RING: readonly P[] = [[533.5, 3003.7], [549.8, 2970.3], [527.9, 2959.6], [511.5, 2993.1]];
export const WIDE = 37.17;
export const DEEP = 24.4;
export const HIGH = 12.6;
/** The front stands at the left end with this yaw: u runs along it to the right, v out over the pads. */
export const FRONT = { x: 533.5, z: 3003.7, yaw: Math.atan2(33.4, 16.3) } as const;
/** The ribbed gray piers on the front: from u, to u. */
export const PIERS: readonly P[] = [[14.2, 15.5], [21.2, 22.5], [25.6, 27], [34.4, 36]];
/** The hangar's doors, the bay with the two long windows, the way in under the red blade, and the bay with the balcony. */
export const DOORS: P = [5.6, 14.2];
export const BAY: P = [15.5, 21.2];
export const WAY_IN: P = [22.5, 25.6];
export const LOBBY: P = [27, 34.4];
/** The low house on the north side: along the side from its front corner, and how far out. */
export const LOW = { u0: 3.6, u1: 17.6, out: 5.4, h: 4.9 } as const;
