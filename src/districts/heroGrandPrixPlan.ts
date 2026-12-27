// Where everything at Grand Prix Plaza stands (heroGrandPrix.district.ts), numbers only, in the pit building's own terms: `s` metres along its pit side from
// the south-west corner, to the right of whoever looks at it from the track, and `out` metres before it (behind it below nought). The building and what is on
// its roof lie where the map has them; the pit lane and the straight lie in the 31 m that the map's car park leaves free before it.

export type Pt = readonly [x: number, z: number];
export const GRAND_PRIX_ID = 'way/1198427833';

/** The pit side's two ends on the map's outline, left to right. */
export const FRONT: readonly [Pt, Pt] = [[886.03, 686.61], [1085.6, 460.63]];
const LEN = Math.hypot(FRONT[1][0] - FRONT[0][0], FRONT[1][1] - FRONT[0][1]);
export const ALONG: Pt = [(FRONT[1][0] - FRONT[0][0]) / LEN, (FRONT[1][1] - FRONT[0][1]) / LEN];
export const OUT: Pt = [-ALONG[1], ALONG[0]];
export const ORIGIN = { x: 986, z: 574 } as const;
export const at = (s: number, out: number): Pt => [FRONT[0][0] + ALONG[0] * s + OUT[0] * out, FRONT[0][1] + ALONG[1] * s + OUT[1] * out];

/** The long house. */
export const LONG = LEN;
export const DEEP = 33;
/** Three storeys: the white bands (foot and top), the deck on top, and how far the glass and the garages stand back under them. */
export const BANDS = [[4.5, 6.3], [9.3, 11.1], [14, 15.6]] as const;
export const DECK_Y = 14.7;
export const BACK = { glass: 2.4, garages: 3.2 } as const;
/** From the map: 19.5 m to the top of what stands on the roof. */
export const TOP = 19.5;

/** Two dark stair towers and two white boxes on the roof: [s0, s1, out0, out1]. */
export const TOWERS = [[283.6, 307.4, -30.45, -19.5], [1.9, 9.5, -30.3, -22.2]] as const;
export const BOXES = [[245.7, 273.7, -30.45, -19.5], [176.1, 192.2, -30.4, -19.5]] as const;
/** The great red roof over the terrace: its two ends run aslant. */
export const CANOPY = { s0: 5, s1: 150, lean: 17, out0: -31.5, out1: -0.6, y0: 18.7, y1: TOP } as const;
/** Lower canopies at the two ends of the paddock side, on the map's outlines. */
export const NORTH_END: readonly (readonly [number, number])[] = [[284.2, -33], [301.4, -33], [301.3, -37.9], [306.1, -38.2], [303.6, -52.9], [287.5, -54.7]];
export const SOUTH_END: readonly (readonly [number, number])[] = [[22.1, -33], [54.6, -33], [3.5, -63.9], [3.2, -44.5]];

/** One garage's width of front; how many; the one that is open. */
export const BAY = LONG / 41;
export const OPEN_BAY = 24;
/** From the house outward: the apron, the pit lane, the wall, the straight, the barrier. */
export const APRON = 9.4;
export const LANE = 13.4;
export const PIT_WALL = { out: 14.1, thick: 0.3, h: 1.1 } as const;
export const STRAIGHT = { out0: 14.9, out1: 28.1, s0: -14, s1: 314 } as const;
export const BARRIER = { out: 28.7, thick: 0.3, h: 1.1, fence: 4.4 } as const;
/** Ways through the wall and through the barrier: [s, half]. */
export const WALL_GAPS = [[24, 3], [92, 3], [OPEN_BAY * BAY - BAY / 2, 3], [246, 3]] as const;
export const GATES = [[34, 5], [150, 5], [268, 5]] as const;
/** The start line, and how the grid goes back from it. */
export const START = 222;
export const GRID = { cars: 22, step: 8, first: 6 } as const;
/** The bridge of lights over the straight at the start line, and how high it leaves the way. */
export const BRIDGE = { s: START + 3, y: 6.6 } as const;
/** Little stands of the teams on the pit wall; lamp posts along the barrier; flags on the roof's edge. */
export const STANDS = [44, 60, 76, 110, 126, 142, 182, 198, 214, 232] as const;
export const MASTS = [4, 62, 120, 178, 236, 298] as const;
export const FLAGS = [160, 172, 184, 196, 208, 220, 232, 244, 256, 268, 280, 292] as const;
export const SCREENS = [[34, 'NEXT RACE', 'NOT TODAY'], [112, 'PIT LANE LIMIT', 'ONE CAT AT A TIME'], [204, 'NEXT RACE', 'NOT TODAY'], [272, 'TRACK LIMITS', 'HE HAS NONE']] as const;
/** Up on the deck under the red roof, looking down at the track. */
export const TERRACE = [
  [24, -1.3, 0.1, 'phone'], [52.4, -1.2, -0.2, 'photo'], [53.8, -1.7, -0.9, 'talk'], [84, -1.3, 0.2, 'film'], [97.6, -7.8, 1.3, 'talk'], [98.8, -7.4, -1.7, 'talk'], [131, -1.2, 0, 'photo'],
] as const;
/** Who has come: [s, out, the way they look, from the house's own front (0 looks to the track), pose]. */
export const FOLK = [
  [38.6, 7.2, 0.4, 'photo'], [66.4, 5.2, 2.7, 'talk'], [67.6, 6, -1.2, 'talk'], [101, 8.1, 0.1, 'phone'], [128.8, 4.4, 3, 'photo'], [167.4, 5.6, 2.6, 'pockets'], [170.8, 6.6, 2.9, 'talk'], [207.6, 7.4, 0.3, 'film'],
  [218.4, 11.4, 1.4, 'photo'], [251.2, 6.8, -0.5, 'talk'], [252.4, 7.8, 2.2, 'talk'], [288.8, 5.4, 0.2, 'phone'], [294.6, -46.2, 2.9, 'photo'], [298, -57.6, 0.1, 'photo'], [12.4, -41.6, 2.8, 'talk'], [14.2, -41.9, -2.4, 'phone'],
] as const;
