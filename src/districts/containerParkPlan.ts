// Downtown Container Park, 707 Fremont Street: where it all stands, as plain data (checks/unit/containerpark.test.mjs). The shops, the playground and the
// dome are where OpenStreetMap has them (© OpenStreetMap contributors, ODbL; data/osm/NOTICE.md), squared up to the street: `u` runs east along Fremont
// Street and `v` south into the park, metres, from ORIGIN.
export type Pt = [number, number];

export const ORIGIN = { x: 3098, z: -5878 } as const;
/** The way Fremont Street runs here. */
const E = [0.8837, 0.468] as const;
/** Turns a kit's +x along `u` and its +z along `v`. */
export const TURN = Math.atan2(-E[1], E[0]);
/** From the park's own (u, v) to metres from ORIGIN. */
export const local = (u: number, v: number): Pt => [u * E[0] - v * E[1], u * E[1] + v * E[0]];
/** And to world metres. */
export const world = (u: number, v: number): Pt => [ORIGIN.x + u * E[0] - v * E[1], ORIGIN.z + u * E[1] + v * E[0]];

/** What of the map's own outlines is built by hand here. */
export const PARK_IDS: readonly string[] = [
  'way/1380168248', 'way/1380168249', 'way/1380168250', 'way/1380168251', 'way/397861232', 'way/397861233', 'way/397861234', 'way/397861235', 'way/397861236', 'way/397861237',
  'way/397861238', 'way/397861239', 'way/397861240', 'way/397861241', 'way/397861242', 'way/397861243', 'way/397861244', 'way/397861245', 'way/397861247', 'way/397861249',
  'way/397861250', 'way/479815108', 'way/479815110',
];

/** The paving, from curb to curb. */
export const COURT: readonly Pt[] = [[-23.9, -25.9], [22.9, -25.9], [22.9, 107.9], [-23.9, 107.9]];
export const DOME = { u: 11.5, v: -11.3, r: 6.4 } as const;
/** The mantis on its truck: its middle, and the fence round it (half its width and half its length). It looks up Fremont Street's north side. */
export const MANTIS = { u: -3.4, v: -12.6, half: 3.9, long: 8.4 } as const;
/** The blue container over the way in. */
export const GATE = { u0: -20.3, u1: -7, v0: -4.4, v1: -1.9, y: 2.95 } as const;

export interface Shop {
  readonly name: string;
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  /** Which way it opens: 1 is east, -1 west. */
  readonly face: 1 | -1;
  readonly color: number;
  /** Which window it has (containerParkArt.ts). */
  readonly window: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  readonly board: readonly [ground: string, letters: string];
  readonly menu?: string;
  readonly hint?: string;
}

const WEST = -10.6;
const EAST = 16.6;
export const SHOPS: readonly Shop[] = [
  { name: 'Pinches Tacos', u0: -19.6, u1: -14, v0: -1.7, v1: 4.6, face: 1, color: 0xe2ae2c, window: 0, board: ['#1c1a18', '#ffcf2e'], menu: 'cp-tacos', hint: 'street tacos and a cold horchata' },
  { name: 'Bucket List', u0: -18.8, u1: WEST, v0: 4.8, v1: 11.9, face: 1, color: 0x4a7ca4, window: 0, board: ['#f4f0e6', '#1d5a9a'], menu: 'cp-bucket', hint: 'hot chicken by the bucket' },
  { name: 'Waffelato', u0: -18.4, u1: WEST, v0: 12.1, v1: 19.1, face: 1, color: 0xe9e4d8, window: 0, board: ['#8a3f22', '#ffe9c4'], menu: 'cp-waffelato', hint: 'gelato in a warm waffle' },
  { name: 'Vintaged', u0: -18.9, u1: WEST, v0: 19.3, v1: 26.5, face: 1, color: 0x9c2f2a, window: 1, board: ['#f0e2c0', '#7a231e'], menu: 'cp-vintaged', hint: 'somebody’s old tour shirts' },
  { name: 'Big Smoke BBQ', u0: -18.8, u1: -12.8, v0: 33.6, v1: 46, face: 1, color: 0x3b4046, window: 0, board: ['#a3241b', '#ffffff'], menu: 'cp-bbq', hint: 'brisket off the smoker' },
  { name: 'Bin 702', u0: -18.5, u1: -11.2, v0: 51.6, v1: 64.2, face: 1, color: 0x6a2434, window: 3, board: ['#17181c', '#e8c878'], menu: 'cp-bin', hint: 'wine by the glass, cheese by the board' },
  { name: 'Blooming Buns', u0: EAST, u1: 22.8, v0: 15.7, v1: 18.6, face: -1, color: 0xf2efe8, window: 0, board: ['#e86a8a', '#ffffff'], menu: 'cp-buns', hint: 'warm buns with a rose on top' },
  { name: 'Cinloco', u0: EAST, u1: 22.8, v0: 18.7, v1: 22.4, face: -1, color: 0x2a8f86, window: 1, board: ['#10302e', '#f4e2a0'], menu: 'cp-cinloco', hint: 'silver rings, made here' },
  { name: 'KRP Boutique', u0: EAST, u1: 22.8, v0: 22.5, v1: 26.1, face: -1, color: 0xe06a28, window: 1, board: ['#ffffff', '#c8481a'], menu: 'cp-boutique', hint: 'hats, shades and one good jacket' },
  { name: 'Mama Sage', u0: EAST, u1: 22.8, v0: 26.2, v1: 29.6, face: -1, color: 0x6d8a5c, window: 2, board: ['#f2ead6', '#4a6a3c'], menu: 'cp-sage', hint: 'sage, crystals and candles' },
  { name: 'No. 1 Boba Tea', u0: EAST, u1: 22.8, v0: 29.7, v1: 36.9, face: -1, color: 0xf0c23a, window: 0, board: ['#5a2f8a', '#ffffff'], menu: 'cp-boba', hint: 'taro, mango and brown sugar' },
  { name: 'The Retro Cowgirl', u0: EAST, u1: 22.8, v0: 37, v1: 45, face: -1, color: 0xb8372c, window: 1, board: ['#2a1a12', '#ffb0c4'], menu: 'cp-cowgirl', hint: 'pink hats and tall boots' },
  { name: 'Oak & Ivy', u0: 13.2, u1: 22.4, v0: 47, v1: 59.4, face: -1, color: 0x4a3324, window: 3, board: ['#201610', '#d8a860'], menu: 'cp-oak', hint: 'barrel-aged whiskey, apple pie on the glass' },
];
/** The second level: the same, on the decks; a `say` is somebody at the door instead of a menu, an open frame has neither. */
export const UPPER: readonly (Omit<Shop, 'window'> & { readonly window: 0 | 1 | 2 | 3 | 4 | 5 | 6 | null; readonly say?: string })[] = [
  { name: '', u0: -18.8, u1: WEST, v0: 4.8, v1: 11.9, face: 1, color: 0xf0eee8, window: null, board: ['', ''] },
  { name: 'Dream Dance', u0: -18.4, u1: WEST, v0: 12.1, v1: 19.1, face: 1, color: 0x7a3a86, window: 4, board: ['#f4e8f4', '#7a2a8a'], hint: 'the dance studio', say: '“Five, six, seven, nap. Okay. We can work with that.”' },
  { name: 'Sunny’s Pole Fitness', u0: -18.9, u1: WEST, v0: 19.3, v1: 26.4, face: 1, color: 0xe2ae2c, window: 5, board: ['#1c1a18', '#ffb52e'], hint: 'the pole studio', say: '“A cat? You already know how to climb. Coming down pretty is lesson two.”' },
  { name: 'Beauty Lounge', u0: -18.8, u1: WEST, v0: 26.6, v1: 30.2, face: 1, color: 0x2a8f86, window: 2, board: ['#ffe6ee', '#b0386a'], menu: 'cp-beauty', hint: 'brows, nails and whiskers' },
  { name: '', u0: EAST, u1: 22.8, v0: 15.7, v1: 22.4, face: -1, color: 0xf0eee8, window: null, board: ['', ''] },
  { name: 'The Loft Gallery', u0: EAST, u1: 22.8, v0: 22.6, v1: 29.6, face: -1, color: 0x4a7ca4, window: 6, board: ['#f6f2ea', '#1c1a18'], menu: 'cp-gallery', hint: 'local art, small enough to carry' },
  { name: '', u0: EAST, u1: 22.8, v0: 29.8, v1: 45, face: -1, color: 0xf0eee8, window: null, board: ['', ''] },
];
/** The washrooms, and the store room behind Kappa Toys: containers with shut doors. */
export const PLAIN: readonly (readonly [u0: number, u1: number, v0: number, v1: number, color: number])[] = [[15.8, 22.2, 67.8, 71.6, 0x55606a], [-19.6, -11, 93.4, 99.6, 0x4a7ca4]];
/** The toy shop stands askew. */
export const TOYS = { u: -13.3, v: 84, wide: 8.4, long: 14.6, turn: 0.25, name: 'Kappa Toys', menu: 'cp-kappa', hint: 'slime, slinkies and rubber cats' } as const;

/** The second level's walks, along the fronts, and the stairs up to them (`from` is the foot, `to` the top; both along v). */
export const DECK_Y = 2.95;
export const DECKS: readonly (readonly [u0: number, u1: number, v0: number, v1: number])[] = [[WEST, -7.4, 4.8, 30.2], [14, EAST, 15.7, 45]];
export const STAIRS: readonly { u0: number; u1: number; from: number; to: number }[] = [{ u0: -9.6, u1: -7.8, from: 37.4, to: 30.2 }, { u0: 14.2, u1: 16, from: 8.4, to: 15.7 }];

/** The playground's edge, as the map has it. */
export const PLAY: readonly Pt[] = [[1.8, 64.7], [-1, 63.2], [-3.2, 60.5], [-4.7, 57.7], [-5.7, 55.3], [-5.9, 52.4], [-4.6, 48.7], [-2.7, 44.5], [-2, 39.4], [-2.3, 33.1], [-3.1, 28.8], [-3, 24.1], [-0.9, 21.8], [2.1, 19.8], [5.1, 22.3], [7.4, 25.6], [7.1, 30.6], [6.4, 34.8], [5.7, 38.4], [6.2, 44.8], [7.4, 50.4], [8.5, 55.8], [8, 59.6], [5.9, 61.6], [5.1, 63.2]];
export const TREEHOUSE = { u: 1.9, v: 28.6 } as const;
export const TOWER = { u: 1.05, v: 54, half: 1.3, high: 10.6 } as const;
/** The stage, askew like the ground it stands on, open to the lawn north of it. */
export const STAGE = { u: 6.4, v: 88.9, wide: 13, deep: 9, turn: 0.253 } as const;
/** The dark tower on the street corner, four containers on end under a white lantern. */
export const BEACON = { u: 19.6, v: -13.6, half: 1.5, high: 12.4 } as const;
/** Shade sails: three or four corners each, [u, v, height]. A post stands under every corner that is not over a roof. */
export const SAILS: readonly (readonly (readonly [u: number, v: number, y: number])[])[] = [
  [[-1.4, 3.4, 6.4], [4.6, -0.4, 4.6], [11.8, 3, 6.6], [6.6, 10.6, 4.8]],
  [[-6.8, 47, 4.4], [-6.8, 62.8, 5.6], [-12, 65.4, 4.6], [-12, 48.4, 6]],
  [[9.3, 23.4, 5.8], [13.2, 26.2, 4.6], [12.9, 34.4, 6], [9.2, 31, 4.6]],
  [[9.1, 36, 4.6], [13, 38.4, 6], [12.6, 45.2, 4.6], [9.2, 43.4, 5.8]],
];
/** Trees: kind, u, v, height (plantingKit.ts). */
const PLANTS: readonly number[] = [
  2, 1.9, 28.6, 7.6, 2, 9.6, 21, 6, 2, 9.4, 33.4, 5.4, 2, 9.6, 45.4, 6.2, 2, -3.6, 9.4, 5.4, 2, 4.4, 15.6, 6, 2, -7.4, 48.4, 6.2, 2, -7.6, 67, 6.4, 2, 10.2, 65, 6.2,
  2, -21.6, 72, 6.2, 2, 20.8, 78, 6.4, 2, 20.8, 88, 6, 0, 20.4, -22.4, 11, 0, 20.6, -2.2, 12.2, 0, -21.4, -13, 11.6, 0, -21.4, -22.4, 12.4,
  6, -8.4, -20.4, 1.571, 6, -8.4, -18.2, 1.571, 6, -8.4, -16, 1.571, 6, 1.6, -20.4, 1.571, 6, 1.6, -18.2, 1.571, 7, -8.6, -13.6, 0.9, 7, -8.5, -11.4, 0.8,
];
/** The same in world metres (plantingPlan.ts). */
export const TREES: readonly number[] = PLANTS.map((n, i) => (i % 4 === 1 ? world(n, PLANTS[i + 1])[0] : i % 4 === 2 ? world(PLANTS[i - 1], n)[1] : i % 4 === 3 && PLANTS[i - 3] === 6 ? n + TURN : n));
/** Café tables under umbrellas: u, v, and the umbrella's colour. */
export const TABLES: readonly (readonly [u: number, v: number, color: number])[] = [
  [10.8, 24.6, 0xc8362a], [11.2, 28.9, 0xf2ead8], [10.8, 37.6, 0xefb51c], [11.2, 41.6, 0x2f6fae], [-1.8, 15.4, 0xf2ead8], [1.6, 12.4, 0xc8362a], [-9.6, 42.4, 0xefb51c], [-8.4, 57.4, 0xf2ead8], [-8.2, 61.8, 0x6a2434], [10.9, 54.6, 0x4a3324], [2.2, 67.6, 0x2f6fae], [-3.4, 67.8, 0xc8362a],
];
