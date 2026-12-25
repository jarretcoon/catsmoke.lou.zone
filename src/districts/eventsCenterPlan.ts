// The Downtown Las Vegas Events Center, 200 South 3rd Street: an open-air block for 11,000 with a stage at its Bridger Avenue end, laid out after photographs of
// it and squared up to the streets round it (outline: way/130585558, © OpenStreetMap contributors, ODbL; data/osm/NOTICE.md). `u` runs along Carson Avenue
// from Casino Center Boulevard to 3rd Street, `v` from Carson Avenue down to Bridger Avenue, metres from ORIGIN. Plain data (checks/unit/eventscenter.test.mjs).
import { TURN, local, type Pt } from './containerParkPlan.ts';

export { TURN, local, type Pt };
/** Its corner at Casino Center Boulevard and Carson Avenue. The streets here run as Fremont Street does at Container Park, so its frame does for both. */
export const ORIGIN = { x: 2507.6, z: -6050.4 } as const;
export const world = (u: number, v: number): Pt => {
  const [x, z] = local(u, v);
  return [ORIGIN.x + x, ORIGIN.z + z];
};

/** What of the map's own outlines is built by hand here: the stage, the sheds behind it, the bars; and the big white tent, which is down on a show night. */
export const IDS: readonly string[] = ['way/1509389720', 'way/1509389721', 'way/1509389722', 'way/1509389723', 'way/1509389724', 'way/1509389725', 'way/1509389726', 'way/983804135'];

/** The whole ground inside the curbs, and the artificial grass on it. */
export const GROUND: readonly Pt[] = [[0, 0], [99.3, -1.6], [100.8, 124.1], [1.6, 125.7]];
export const TURF = { u0: 13, u1: 87, v0: 19, v1: 101 } as const;

/** The stage looks up the field, to -v. `top` is its deck, `roof` the underside of its trusses. */
export const STAGE = { u: 46, u0: 34, u1: 58, v0: 104.5, v1: 116, top: 1.65, roof: 11.2 } as const;
/** Steps up to the deck at both ends. */
export const STAGE_STEPS = [{ u0: 31.6, u1: 34 }, { u0: 58, u1: 60.4 }] as const;
/** The rail in front of the stage, and the sound desk in the middle of the crowd. */
export const RAIL = { u0: 31, u1: 61, v: 100.6 } as const;
export const DESK = { u: 46, v: 72, half: 3 } as const;
export const CROWD = { u0: 24, u1: 68, v0: 56, v1: 99.4 } as const;

/** The VIP deck at the Carson Avenue end, 155 ft by 30: a lounge underneath, a terrace above, a white roof over that. */
export const VIP = { u0: 22.5, u1: 69.7, v0: 5, v1: 14.2, floor: 3.3, roof: 6.5 } as const;
export const VIP_STAIRS = [{ u0: 16.6, u1: 22.5, up: 1 }, { u0: 69.7, u1: 75.6, up: -1 }] as const;

export interface Stand {
  readonly name: string;
  readonly menu: string;
  readonly hint: string;
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  /** Which way it serves: 1 is east, -1 west. */
  readonly face: 1 | -1;
  /** A white bar cube, or a food truck in this colour. */
  readonly truck?: number;
  readonly band: string;
}

export const STANDS: readonly Stand[] = [
  { name: 'Turf Bar', menu: 'dlvec-bar', hint: 'cold cans and frozen things', u0: 91.4, u1: 94.4, v0: 33, v1: 39.4, face: -1, band: '#d8262c' },
  { name: '3rd Street Bar', menu: 'dlvec-bar', hint: 'cold cans and frozen things', u0: 91.4, u1: 94.4, v0: 55, v1: 61.4, face: -1, band: '#1d57a8' },
  { name: 'Tour Merch', menu: 'dlvec-merch', hint: 'a shirt, a poster, a foam paw', u0: 91.4, u1: 94.4, v0: 75, v1: 81.4, face: -1, band: '#15161c' },
  { name: 'Casino Center Bar', menu: 'dlvec-bar', hint: 'cold cans and frozen things', u0: 4.4, u1: 7.4, v0: 55, v1: 61.4, face: 1, band: '#d8262c' },
  { name: 'Smash Hit Burgers', menu: 'dlvec-burger', hint: 'smash burgers and loaded fries', u0: 4.2, u1: 6.8, v0: 27, v1: 34.2, face: 1, truck: 0xd8452a, band: '#1c1a18' },
  { name: 'Taco Tour', menu: 'dlvec-taco', hint: 'birria tacos with the broth', u0: 4.2, u1: 6.8, v0: 39.5, v1: 46.7, face: 1, truck: 0x1f8f86, band: '#f2b52a' },
];

/** The sheds behind the stage, [u0, u1, v0, v1]. */
export const SHEDS: readonly (readonly [number, number, number, number])[] = [[72, 92, 111, 120.4], [6, 24, 108.6, 115.4], [4.6, 11.6, 92, 99.6]];
export const TOILETS = { u: 93.2, v0: 90, n: 9, step: 1.35 } as const;
/** Four light masts at the corners of the grass. */
export const MASTS: readonly Pt[] = [[11.6, 21], [88.6, 21], [11.6, 86], [88.6, 86]];
export const TABLES: readonly Pt[] = [[80.5, 31], [84.4, 35.5], [80.5, 41], [84.4, 53], [80.5, 58], [84.4, 63.5], [15.5, 30], [19.4, 35], [15.5, 41], [15.5, 54], [19.4, 59.5]];

/** The fence, a metre inside the curbs, but for the two gates: [from, to] along it. */
export const FENCE = 1.3;
export const GATES = { east: { v0: 21, v1: 29.4 }, west: { v0: 13, v1: 19.4 } } as const;
const [A, B, C, D]: readonly Pt[] = [[FENCE, FENCE], [98, -0.2], [99.4, 122.7], [2.8, 124.3]];
const onto = (p: Pt, q: Pt, v: number): Pt => [p[0] + ((q[0] - p[0]) * (v - p[1])) / (q[1] - p[1]), v];
export const FENCES: readonly (readonly [Pt, Pt])[] = [
  [A, B], [B, onto(B, C, GATES.east.v0)], [onto(B, C, GATES.east.v1), C], [C, D], [D, onto(D, A, GATES.west.v1)], [onto(D, A, GATES.west.v0), A],
];
export const GATE_AT = { east: [onto(B, C, GATES.east.v0), onto(B, C, GATES.east.v1)], west: [onto(D, A, GATES.west.v0), onto(D, A, GATES.west.v1)] } as const;
