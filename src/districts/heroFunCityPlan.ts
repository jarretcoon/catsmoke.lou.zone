// The corner south of the BLVD apartments, 2233 and 2235 Las Vegas Boulevard South: the Chapel of the Bells and the old Fun City Motel behind it, the Strip Gun
// Club across the yard with its red tower, and their two signs by the sidewalk. Outlines from OpenStreetMap (relation/6138875: the motel's wing along the
// yard's east end is gone), the rest after photographs. Places in the metres of heroBlvdInnPlan.ts (u away from the Boulevard, v toward the south).
import { at, rect } from './heroBlvdInnPlan.ts';

type P = readonly [number, number];

export const ORIGIN = { x: 1518, z: -3330 } as const;
/** The motel: the chapel's end by the Boulevard, then two floors of rooms. [u0, u1, v0, v1] */
export const MOTEL = [-1.4, 87.9, 39.1, 48.1] as const;
export const MOTEL_H = 6.1;
export const SHOP = [-1.4, 13] as const;
export const CHAPEL = [13, 28] as const;
export const ROOMS = { from: 28, to: 87.9, deep: 1.5, bay: 4.2, floors: [0, 2.95] } as const;
/** The skirt of brown tiles over the shop's windows. */
export const SKIRT = { y0: 2.75, y1: 3.75, out: 1.25 } as const;
/** The two white beams: where they stand, where they end, how thick. */
export const BEAMS = { foot: [14.6, 27.2], head: [18, 23.8], y: 7.7, out: 1.7, half: 0.2 } as const;
export const DOOR = { u: 20.9, half: 1.15, h: 2.45 } as const;

/** How people come to the chapel's door: off the Boulevard's sidewalk between its sign and the billboard, up the drive (world metres). */
export const WAY: readonly (readonly [number, number])[] = ([[-4, 56], [8, 56], [20.9, 54.5], [20.9, 49.6]] as const).map(([u, v]) => at(u, v));

/** The gun club: [u0, u1, v0, v1], its front looks at the Boulevard. */
export const CLUB = [52.5, 62, 62.5, 104.6] as const;
export const CLUB_H = 4.6;
/** Its front from north to south: from, to, what it is made of. */
export const FRONT = [[62.5, 68.6, 'blue'], [68.6, 82.4, 'black'], [82.4, 87, 'tower'], [87, 90, 'black'], [90, 104.6, 'blue']] as const;
export const TOWER = { v0: 82.4, v1: 87, u0: 51.9, u1: 56.4, h: 13.4 } as const;
export const LOFT = [55.2, 62, 66.5, 84.5] as const;

/** The signs: the lilac one by the sidewalk, the billboard on its pole of drums. */
export const BELLS = { u: 2.5, v: 51.2, wide: 4.1, deep: 0.95 } as const;
export const BILLBOARD = { u: 7.4, v: 61.4, u0: 1.2, u1: 13.4, y: 9.4, h: 3.5, deep: 1.7 } as const;
/** The coloured drums up its pole: u beside the pole, how high, how big, the colour. */
export const DRUMS = [
  [-1.4, 7.7, 0.62, 0xf0902a], [0.1, 8.2, 0.72, 0x1f9a4a], [1.3, 7.7, 0.62, 0xc8303a], [2.3, 7.1, 0.5, 0x3a3a40], [-0.5, 6.6, 0.55, 0xf0a02a], [0.75, 6.3, 0.6, 0x7a3a9a], [-0.9, 5.5, 0.62, 0x2458c0], [0.6, 5.1, 0.42, 0x3a3a40],
  [-0.2, 4.3, 0.76, 0xf0902a], [-0.95, 3.2, 0.5, 0x7a3a9a], [0.7, 3.4, 0.46, 0x1f9a4a],
] as const;

/** The gun club's yard: a car park with two rows of cars, a lawn with hedges before its southern half. World metres. */
const round = ([x, z]: P): [number, number] => [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
export const YARD: readonly [number, number][] = ([[50, 59.4], [50, 87], [43.2, 87], [43.2, 104.6], [40.8, 104.6], [40.6, 94.4], [32, 76.6], [32, 59.4]] as const).map(([u, v]) => round(at(u, v)));
export const LAWN = rect(43.6, 50.9, 88.4, 104.4);
export const PATH = rect(43.2, 52.5, 84.8, 88.4);
export const PALMS: readonly (readonly [number, number, number])[] = [[51.2, 70.6, 3.6], [51.2, 74.4, 4], [51.2, 78.4, 3.7], [51.3, 81.5, 3.4], [47.4, 99.6, 7.5], [45.6, 103, 8.2]];
export const TREES: readonly (readonly [number, number, number])[] = [[51.2, 92.4, 3.8], [51.3, 95.2, 4.2], [51.2, 99.4, 4], [51.3, 102.4, 3.6]];
/** Cars before the motel's rooms, one behind the other along the drive: the first one's middle, how many. */
export const KERB = { u: 42.6, v: 50, n: 7, full: 0.75, seed: 91 } as const;
export const WAITING: readonly (readonly [number, number, number])[] = [[19.2, 49.5, 0.5], [22.9, 49.7, -0.6], [50.9, 85.4, -1.5]];
