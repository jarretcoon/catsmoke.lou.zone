// Caesars Forum behind the High Roller at true size: OpenStreetMap's outline, which stretch of it is what (after the photographs named in
// catsmoke-notes/forum-12-27), and the plaza before its south front. World metres. How it looks: heroForum.district.ts.
export type P = readonly [number, number];

export const FORUM = {
  id: 'hero-caesars-forum',
  zone: 'Caesars Forum',
  origin: { x: 585, z: -440 },
  site: { x0: 420, x1: 749, z0: -553, z1: -284 },
} as const;
export const FORUM_ID = 'way/762169780';

/** Round the building as the map has it, without the points on straight lines: the wall from corner i to i + 1 is wall i. */
export const RING: readonly P[] = [
  [614.32, -490.75], [655.28, -490.14], [655.12, -501.27], [643.96, -501.17], [643.84, -513.97], [655, -513.7], [655.19, -549.78], [746.42, -549.27], [745.54, -346.23],
  [686.87, -347.02], [686.91, -359.91], [675.01, -360.02], [675.01, -356.76], [513.81, -356.66], [513.85, -362.75], [506.66, -362.71], [506.66, -363.79], [471.83, -363.49],
  [471.84, -362.61], [428.55, -363.34], [429.14, -413.13], [426.58, -413.13], [426.64, -429.84], [423.23, -429.93], [423.44, -471.23], [441.79, -471.11], [441.58, -489.89],
];

/** The top of the long walls, of the two entrance blocks, of the ballrooms in the middle, and where the dark band over the doors runs. */
export const TOP = { wall: 12.6, west: 18.2, east: 16.8, halls: 17.4 } as const;
export const BAND = { y0: 4.9, y1: 6.1 } as const;

/** What stands above the long roof: the block over the west doors, the one over the east doors, the two ballrooms. */
export const BLOCKS: readonly { x0: number; x1: number; z0: number; z1: number; top: number }[] = [
  { x0: 428.9, x1: 470, z0: -388, z1: -363.6, top: TOP.west },
  { x0: 641, x1: 674.6, z0: -384, z1: -357, top: TOP.east },
  { x0: 482, x1: 588, z0: -478, z1: -396, top: TOP.halls },
  { x0: 606, x1: 724, z0: -478, z1: -396, top: TOP.halls },
];

/** The south front, west to east, each piece [x0, x1]. */
export const WEST = { corner: [428.6, 433.4], glass: [433.4, 451.6], wreath: [451.6, 465.6], tower: [465.6, 470.4], panel: [473.4, 489.4], second: [490.4, 494.6] } as const;
export const EAST = { corner: [640.4, 645], glass: [645, 674.6], tower: [682.2, 687.2] } as const;
/** The banded pylons of the long wall, and the high windows between them (their middles). */
export const PYLONS: readonly number[] = [515.6, 556.6, 598.4];
export const WINDOWS: readonly number[] = [500.4, 507.2, 524.4, 531.6, 538.8, 546, 566, 573.2, 580.4, 587.6, 607.8, 615, 622.2, 629.4];

/** The ground before the south front. */
export const PLAZA: readonly P[] = [
  [437.4, -363.1], [513.7, -363.1], [513.7, -356.5], [675.1, -356.5], [675.1, -359.8], [687, -359.8], [687, -346.8], [745.3, -346.2], [745.3, -342.8], [544.1, -342.8], [544.1, -286.4], [437.4, -286.4],
];
/** The High Roller's brace comes down in the plaza (heroLinqWheel.ts): nothing tall grows under it. */
export const BRACE: { x0: number; x1: number; z0: number; z1: number } = { x0: 437, x1: 486, z0: -318, z1: -300 };

/** The tall lit signs on their steel frames: a row along the front, one by the east doors. */
export const LANTERNS: readonly P[] = [[448, -335], [476, -335], [504, -335], [532, -335], [586, -349.6], [628, -349.6]];
/** Date palms in square stone beds. */
export const PALMS: readonly P[] = [
  [462, -335], [490, -335], [518, -335], [558, -349.4], [572, -349.4], [600, -349.4], [614, -349.4], [456, -291.4], [470, -291.4], [484, -291.4], [498, -291.4], [512, -291.4], [526, -291.4],
  [500, -312], [528, -312], [514, -324],
];
export const BED = 1.5;
/** Benches along the beds' south sides: [x, z, quarter turns]. */
export const BENCHES: readonly P[] = [[462, -331.9], [490, -331.9], [518, -331.9], [500, -308.9], [528, -308.9], [514, -320.9]];
export const CART: P = [540.2, -324];
/** Low lamps along the way from the crossing to the doors. */
export const LAMPS: readonly P[] = [[441, -346], [441, -330], [486, -348], [500, -348], [514, -346], [536, -300], [536, -314], [444, -296]];
