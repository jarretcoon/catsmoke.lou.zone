// Turnberry Place on Paradise Road, in numbers: four towers of 38 floors, each turned to a round drive with a fountain, and the Stirling Club between them. The
// outlines, drives, ponds and pools are the map's (OpenStreetMap, world metres); bays, colours and the club's parts are read off photographs from the air.
import type { P2 } from './heroFaces.ts';
import type { Flats } from './flatsKit.ts';

export const ORIGIN = { x: 1490, z: -2510 } as const;
export const SITE = { x0: 1384, x1: 1594, z0: -2642, z1: -2378 } as const;

/** How long and deep a tower is, where its flats begin and where its walls end; the curved crowns go up from there. */
export const LONG = 65.6;
export const DEEP = 25;
export const FOOT = 7.4;
export const TOP = 137.4;
export const CROWN = 145;
/** Each wing reaches this far along the front, and stands this much before the middle. */
export const WING = 20;
export const STEP = 1.6;
const E: P2 = [0.7079, 0.7063];

export interface Turnberry {
  readonly n: number;
  readonly name: string;
  readonly way: string;
  /** The corner everything is counted from: `s` along the long wall, `t` into the house. */
  readonly corner: P2;
  /** Whether its door is on the wall at t = 0, or on the one behind. */
  readonly front: 0 | 1;
  /** The fountain in its drive. */
  readonly pond: P2;
}
export const TOWERS: readonly Turnberry[] = [
  { n: 1, name: 'Turnberry Place Tower One', way: 'way/134677425', corner: [1415.19, -2628.62], front: 0, pond: [1452.2, -2620.1] },
  { n: 2, name: 'Turnberry Place Tower Two', way: 'way/134677417', corner: [1532.03, -2623.79], front: 1, pond: [1521.9, -2568.9] },
  { n: 3, name: 'Turnberry Place Tower Three', way: 'way/134677429', corner: [1529.17, -2455.12], front: 0, pond: [1565.5, -2445.8] },
  { n: 4, name: 'Turnberry Place Tower Four', way: 'way/134677416', corner: [1416.66, -2457.62], front: 0, pond: [1452.4, -2448.1] },
];
export const at = (t: Turnberry) => (s: number, d: number): P2 => [t.corner[0] + E[0] * s - E[1] * d, t.corner[1] + E[1] * s + E[0] * d];
/** Clockwise as the map is read, so that every wall runs from the right to the left of somebody before it. */
export const ringOf = (t: Turnberry): P2[] => { const p = at(t); return [p(0, 0), p(LONG, 0), p(LONG, DEEP), p(0, DEEP)]; };

const back = (s: string): string => s.split(' ').reverse().join(' ');
const WINGS = 'B4.6 W2.4 P1.4 G3.4 P2 W2.4 P3';
const MIDDLE = 'B4 G2.8 P.8 B3.7 B3.7 P.8 G2.8 B4';
const END = 'B4.4 P.8 W2.4 G3 P1.6 G3 W2.4 P.8 B4.4';
export const flatsOf = (t: Turnberry): Flats => {
  const p = at(t);
  const side = (a: number, b: number, c: number, d: number): (readonly [P2, string])[] => {
    const [u, v] = [a < b ? WING : LONG - WING, a < b ? LONG - WING : WING];
    return [[p(a, c), WINGS], [p(u, c), 'P1.6'], [p(u, d), MIDDLE], [p(v, d), 'P1.6'], [p(v, c), back(WINGS)]];
  };
  return {
    foot: FOOT, floor: 3.514, top: TOP, pier: 0xeeeae0, slab: 0xf3f0e8, rail: 0xa9b9b6, deep: 1.35,
    paint: { wall: '#e8e3d7', glass: [64, 122, 112], frame: '#dfe6e0' },
    walls: [...side(0, LONG, 0, STEP), [p(LONG, 0), END], ...side(LONG, 0, DEEP, DEEP - STEP), [p(0, DEEP), END]],
  };
};

/** The Stirling Club: its walls on the map, and the pool house by the oval pool. */
export const CLUB = { way: 'way/134678078', x0: 1480.5, x1: 1518.4, z0: -2541.6, z1: -2474.8 } as const;
export const POOL_HOUSE = { way: 'way/134678384', x0: 1425.9, x1: 1432.5, z0: -2523.7, z1: -2499.9 } as const;
export const POOL = { x: 1452.8, z: -2512, rx: 14.4, rz: 8.1 } as const;
/** The garage deck beside Tower Three. */
export const DECK = { way: 'way/1265036420', ring: [[1496.1, -2394.5], [1493.2, -2394.5], [1493.2, -2389.1], [1486.7, -2389.1], [1486.7, -2396.7], [1482.5, -2396.7], [1482.5, -2386.3], [1474.2, -2386.4], [1474.4, -2428], [1496.1, -2427.9]] as readonly P2[] } as const;
/** The gatehouse over the way in from Paradise Road. */
export const GATE = { x: 1573, z: -2511.4 } as const;
/** The white wall along the road, in two stretches. */
export const ROADSIDE = { x: 1587.5, runs: [[-2624, -2531], [-2492, -2390]] as readonly P2[] } as const;
