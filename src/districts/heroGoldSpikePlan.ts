// The numbers of the Gold Spike (heroGoldSpike.district.ts): the outlines are the map's own, the heights and the yard from photographs of 2025 and 2026.
// World metres; the house and its yard stand askew, so most places are given by `at(p, q)`: p metres from 4th Street along the house, q metres into the yard
// (below zero: into the house, to Ogden Avenue at -31.8).
import { ALONG, CORNERS, OUT } from '../realMap/goldSpikeFacts.ts';
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 2900, z: -6240 } as const;
export const SITE = { x0: 2858, x1: 2942, z0: -6290, z1: -6192 } as const;

export const HOUSE: readonly P[] = CORNERS.map((c): P => [c[0], c[1]]);
export const WIDE = 43.14;
export const DEEP = 31.81;
export const at = (p: number, q: number): P => [CORNERS[0][0] + ALONG[0] * p - OUT[0] * q, CORNERS[0][1] + ALONG[1] * p - OUT[1] * q];
const square = (p0: number, p1: number, q0: number, q1: number): P[] => [at(p0, q0), at(p1, q0), at(p1, q1), at(p0, q1)];
export { square };
/** What is built of it: the alley's paving reaches 0.7 to 1.7 metres into the mapped house, so its wall there stands back. */
export const BODY: readonly P[] = [HOUSE[0], at(41.8, 0), at(40.9, -DEEP), HOUSE[3]];

/** The ground floor's roof; the rooms' six floors over it. */
export const PODIUM_Y = 5.6;
export const TOWER = { p0: 3.4, p1: 40.9, q0: -17.6, q1: -0.8, y0: 5.5, top: 23.6, cap: 25.4 } as const;
export const TOWER_RING: readonly P[] = square(TOWER.p0, TOWER.p1, TOWER.q0, TOWER.q1);
/** The letter board round the corner of Ogden and 4th: how far it stands out, its underside and top; along 4th from the corner, along Ogden from the corner. */
export const MARQUEE = { out: 1.5, y0: 3.5, y1: 5.1, fourth: 21, ogden: 33 } as const;

/** The yard (way/1264221436), 45 metres deep; the stage and the bar's hut in it are the map's (way/1264221437, way/1264221438). */
export const YARD: readonly P[] = [[2878.11, -6246.28], [2899.24, -6286.19], [2937.35, -6266.35], [2916.31, -6226.24]];
export const STAGE: readonly P[] = [[2906.03, -6280.74], [2916.59, -6275.24], [2915.33, -6272.84], [2904.77, -6278.33]];
export const HUT: readonly P[] = [[2925.45, -6251.1], [2927.2, -6249.15], [2920.04, -6242.79], [2918.3, -6244.74]];
export const HUT_Y = 2.9;
export const STAGE_Y = { deck: 0.7, truss: 5 } as const;

/** The concrete in the middle, turf round it: p0, p1, q0, q1. */
export const SLAB = { p0: 4, p1: 36.6, q0: 8.4, q1: 36 } as const;
/** The way in from 4th Street, a gap in the rail: q0, q1. */
export const GATE = { q0: 9.2, q1: 12.4 } as const;

/** Picnic tables, their benches along the house: p, q. */
export const PICNIC: readonly P[] = [[14.6, 15], [14.6, 19], [19.4, 24.4], [25.2, 24.4], [28.6, 15], [28.6, 19.4]];
/** Ping-pong tables, the big cups of beer pong, the wooden tower: p, q. */
export const PINGPONG: readonly P[] = [[8.6, 31.8], [14.4, 31.8]];
export const CUPS: readonly P[] = [[33, 24], [32, 24.8], [34, 24.8], [31, 25.6], [33, 25.6], [35, 25.6]];
export const TOWER_OF_WOOD: P = [32.6, 12];
/** Painted on the concrete: the shuffleboard court, the board for chess, squares and dots. p0, p1, q0, q1. */
export const COURT = { p0: 5, p1: 7.6, q0: 15, q1: 28.6 } as const;
export const CHESS = { p0: 9.6, p1: 12.8, q0: 22.4, q1: 25.6 } as const;
export const SQUARES = { p0: 21, p1: 26, q0: 29.4, q1: 34.4 } as const;
export const DOTS = { p0: 28.8, p1: 33.6, q0: 29.8, q1: 33.8 } as const;
/** The lamp in its black planter on a round of turf; the gold snake; the old sign over the way from the house. */
export const LAMP: P = [21.8, 18.6];
export const SNAKE: P = [9.6, 4.4];
export const OLD_SIGN = { p: 22.4, q: 7.2, half: 2.7, y: 3.3 } as const;
/** Poles for the strings of lamps. */
export const POLES: readonly P[] = [[4.6, 9.4], [4.6, 34.6], [36, 9.4], [36, 34.6], [20.4, 35.4]];
export const TREES: readonly (readonly [number, number, number, 'palm' | 'leaf'])[] = [
  [3, 4, 9, 'palm'], [15.4, 3.6, 11, 'palm'], [30, 3.6, 10, 'palm'], [36.6, 3.4, 9, 'palm'], [2.2, 17, 5, 'leaf'], [2.2, 24, 5.6, 'leaf'], [2.4, 38.6, 6, 'leaf'],
  [8.4, 40.4, 5.4, 'leaf'], [27, 40.4, 6.2, 'leaf'], [33.6, 40, 5.6, 'leaf'], [40, 38, 6, 'leaf'], [40, 31, 5.2, 'leaf'], [40.2, 8, 5.6, 'leaf'],
];
/** The black and gold sign over the rail on 4th Street. */
export const SIGN = { p: 1.2, q: 30, y0: 5.4, top: 9, wide: 3.4 } as const;
export const WAITING: readonly (readonly [number, number, number])[] = [[18.4, 13, 0.6], [19.4, 13.4, -2.4], [24.6, 13, 1.9], [30.8, 22.6, 2.8], [10.6, 28.8, -0.6], [13.6, 37.4, 3]];
/** People on the walk on Ogden Avenue: along the house from 4th Street, before its wall, the way they look. */
export const LINE: readonly (readonly [number, number, number])[] = [[12.6, 1.5, 0.3], [11.4, 1.9, 1.6], [20.4, 1.6, -2.6]];
