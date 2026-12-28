// The Gold Spike, downtown at Ogden Avenue and 4th Street: where its doors are and how its room lies (src/districts/heroGoldSpike.district.ts stands round
// it, src/districts/insideGoldSpike.district.ts builds it). The house stands askew (28 degrees); its room is square to the map, as the Virgin's are. World
// metres. Nothing is imported: the doors, the room, the checks and the phone's map all read it.
import type { Hall } from './oyoFacts.ts';

type Pt = readonly [number, number];

/** The mapped house (way/204714499): the corner at the yard on 4th Street, the one at the yard on the alley, Ogden's end of the alley, Ogden and 4th. */
export const CORNERS: readonly [Pt, Pt, Pt, Pt] = [[2878.11, -6246.28], [2916.31, -6226.24], [2901.43, -6198.12], [2863.23, -6218.16]];
export const LONG = Math.hypot(CORNERS[1][0] - CORNERS[0][0], CORNERS[1][1] - CORNERS[0][1]);
/** Along Ogden Avenue, from 4th Street to the alley; and out of the house to Ogden. The other way lies the yard. */
export const ALONG: Pt = [(CORNERS[1][0] - CORNERS[0][0]) / LONG, (CORNERS[1][1] - CORNERS[0][1]) / LONG];
export const OUT: Pt = [-ALONG[1], ALONG[0]];

/** `s` metres along the house from 4th Street, on Ogden's side and on the yard's. */
const onOgden = (s: number): Pt => [CORNERS[3][0] + ALONG[0] * s, CORNERS[3][1] + ALONG[1] * s];
const onYard = (s: number): Pt => [CORNERS[0][0] + ALONG[0] * s, CORNERS[0][1] + ALONG[1] * s];

/** The doors on Ogden Avenue, and the back doors to the yard. */
export const DOOR = { x: onOgden(16.6)[0], z: onOgden(16.6)[1], out: OUT, half: 1.7, h: 2.7 } as const;
export const YARD_DOOR = { x: onYard(22.4)[0], z: onYard(22.4)[1], out: [-OUT[0], -OUT[1]], half: 1.5, h: 2.6 } as const;

/** The Lounge, which was the casino floor until 2013. */
export const LOUNGE: Hall = { x0: 2875.6, x1: 2904, z0: -6231.4, z1: -6213, h: 4.3 };
/** The short ways from the doors to it. */
const way = (d: { x: number; half: number }): { x0: number; x1: number; h: number } => ({ x0: d.x - d.half * ALONG[0], x1: d.x + d.half * ALONG[0], h: 2.9 });
export const PASSAGE = way(DOOR);
export const YARD_PASSAGE = way(YARD_DOOR);
