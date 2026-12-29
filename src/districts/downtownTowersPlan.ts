// Three towers of flats downtown, in numbers: The Ogden (150 North Las Vegas Boulevard, 21 floors), Newport Lofts (200 Hoover Avenue, 23) and Soho Lofts
// (900 South Las Vegas Boulevard, 18). The outlines are the map's (OpenStreetMap, world metres); heights, bays and colours are read off photographs.
import type { P2 } from './heroFaces.ts';
import type { Flats } from './flatsKit.ts';

export type { P2 };
export interface Tower {
  readonly id: string;
  readonly zone: string;
  readonly way: string;
  readonly origin: { readonly x: number; readonly z: number };
  readonly site: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  /** The outline at the ground: clockwise from the north corner as the map is read, so that every wall runs from the right to the left of somebody before it. */
  readonly ring: readonly P2[];
  readonly flats: Flats;
}

/** Points counted from a corner: `s` along the street front, `t` into the block. */
const from = ([x, z]: P2, [ex, ez]: P2) => (s: number, t: number): P2 => [x + ex * s - ez * t, z + ez * s + ex * t];

// ---- The Ogden: the long front is on Ogden Avenue, the short one on the Boulevard, the cut corner between them
export const og = from([2952.42, -6140.59], [0.8863, 0.4632]);
export const OGDEN_LONG = 91;
export const OGDEN_DEEP = 41.9;
const FRONT = 'G2.6 P1 W2.6 B3.4 W2.8 B3.6 W2.4 B3 P.8 G2.6 P1 G2.6 P.8';
const back = (s: string): string => s.split(' ').reverse().join(' ');
const SIDE = 'P1 W2.4 P.5 G2.6 P1 W2.2 P1 G2.6 P1 B3.4 W2.6 B3.4 W2.6 B3.4 P1 G2.6 P1';
export const OGDEN: Tower = {
  id: 'hero-ogden', zone: 'The Ogden', way: 'way/204144588', origin: { x: 2984, z: -6100 }, site: { x0: 2930, x1: 3036, z0: -6143, z1: -6058 },
  ring: [og(4.6, 0), og(OGDEN_LONG, 0), og(OGDEN_LONG, OGDEN_DEEP), og(0, OGDEN_DEEP), og(0, 4.6)],
  flats: {
    foot: 25, floor: 3.1, top: 71.5, pier: 0xece6da, slab: 0xf0ece4, rail: 0x9fb4b8, deep: 1.5,
    paint: { wall: '#e4dccd', glass: [72, 108, 128], frame: '#eef0ee' },
    walls: [
      [og(2.4, 2.6), FRONT], [og(36, 2.6), 'P3'], [og(36, 5.8), 'B3.6 W2.6 B3.3 B3.3 W2.6 B3.6'], [og(55, 5.8), 'P3'], [og(55, 2.6), back(FRONT)],
      [og(88.6, 2.6), SIDE],
      [og(88.6, 39.4), FRONT], [og(55, 39.4), 'P3'], [og(55, 36.2), 'B3.6 W2.6 B3.3 B3.3 W2.6 B3.6'], [og(36, 36.2), 'P3'], [og(36, 39.4), back(FRONT)],
      [og(2.4, 39.4), SIDE],
    ],
  },
};

// ---- Newport Lofts: a square; its door is on Hoover Avenue, the south side
export const np = from([2062.39, -5203.33], [0.8855, 0.4646]);
export const NEWPORT_SIDE = 45.6;
const LOFTS = 'B5.4 W3 W3 P.8 W3 B3.6 P1.2 B3.6 W3 P.8 W3 W3 B5.4';
export const NEWPORT: Tower = {
  id: 'hero-newport-lofts', zone: 'Newport Lofts', way: 'way/226572663', origin: { x: 2072, z: -5173 }, site: { x0: 2038, x1: 2106, z0: -5206, z1: -5139 },
  ring: [np(0, 0), np(NEWPORT_SIDE, 0), np(NEWPORT_SIDE, NEWPORT_SIDE), np(0, NEWPORT_SIDE)],
  flats: {
    foot: 27, floor: 3.6, top: 84.6, pier: 0xe9e7ea, slab: 0xf4f4f4, rail: 0xa9b4bc, deep: 1.7,
    paint: { wall: '#cbc6cc', glass: [58, 74, 88], frame: '#8f9298' },
    walls: [[np(1.6, 1.6), LOFTS], [np(44, 1.6), LOFTS], [np(44, 44), LOFTS], [np(1.6, 44), LOFTS]],
  },
};

// ---- Soho Lofts: a long white block between Hoover Avenue and the Boulevard, its corners cut
const LONG = Array.from({ length: 8 }, () => 'P.9 W2.3 B3.8 W2.3').join(' ') + ' P.9';
const SHORT = 'P.8 W2.4 W2.4 B3.6 W2.4 W2.4 P.8';
const SOHO_RING: readonly P2[] = [[2239.06, -5033.85], [2313.01, -4994.79], [2313.88, -4991.18], [2302.72, -4970.31], [2298.68, -4969.09], [2224.14, -5008.64], [2223.24, -5012.31], [2233.99, -5032.73]];
export const SOHO: Tower = {
  id: 'hero-soho-lofts', zone: 'Soho Lofts', way: 'way/364846591', origin: { x: 2268, z: -5002 }, site: { x0: 2221, x1: 2316, z0: -5036, z1: -4967 },
  ring: SOHO_RING,
  flats: {
    foot: 24.4, floor: 3.2, top: 50, pier: 0xf4f0e8, slab: 0xe9e6de, rail: 0x7f8d8c, deep: 1.25,
    paint: { wall: '#f0ebe1', glass: [70, 104, 92], frame: '#dfe3de' },
    walls: SOHO_RING.map((p, i): readonly [P2, string] => [p, i % 4 === 0 ? LONG : i % 4 === 2 ? SHORT : 'P1']),
  },
};
/** Its two topmost floors have windows twice as high: from here to there; then the parapet, and the curved gable in the middle of each long side. */
export const SOHO_TOP = { from: 50, to: 57, rail: 58.4, gable: 61 } as const;

export const TOWERS = [OGDEN, NEWPORT, SOHO] as const;

/** Where one stands at each door: the wall (its number in the ring), how far along it from its middle (to the right of somebody before it), and the name on the board. */
export const DOORS = [
  { tower: OGDEN, wall: 0, u: 2.3, sort: 'lobby', name: 'The Ogden Front Desk' },
  { tower: NEWPORT, wall: 2, u: 0, sort: 'lobby', name: 'Newport Lofts Front Desk' },
  { tower: SOHO, wall: 0, u: -31, sort: 'supermarket', name: 'Soho Corner Grocery' },
] as const;
