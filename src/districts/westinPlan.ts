// The Westin Las Vegas on Flamingo Road at Koval Lane, in numbers: a long white slab under a gray crown of bay windows, the shaft with the name in its middle,
// and a tan podium whose canopy stands over the drive. Outlines are the map's (OpenStreetMap, world metres); the rest is read off photographs.
import type { P2 } from './heroFaces.ts';

/** The tower's south wall, from its right end to its left as somebody before it sees it. */
const [SE, SW]: readonly [P2, P2] = [[692.4, -37.4], [567.2, -42.1]];
const along = (t: number): P2 => [SE[0] + (SW[0] - SE[0]) * t, SE[1] + (SW[1] - SE[1]) * t];
/** Where the shaft's niche begins and ends on that wall. */
const NICHE = [0.442, 0.558] as const;
const half = (bay: string, n: number, ends = ''): string => `${ends}${Array(n).fill(bay).join(' ')}${ends ? ` ${ends.trim()}` : ''}`;
const [ROOMS, BAY, TALL] = ['P.5 W3.6 W3.6 P.5', 'P2.1 G4 P2.1', 'P1 G6.2 P1'];
/** Each wall: where it begins, whether it has rooms, how many bays. */
const WALLS: readonly (readonly [P2, number, string])[] = [
  [[561.4, -60.3], 14, 'P5 '], [[699.1, -55.6], 0, ''], [[698.6, -41.1], 0, ''], [[692.1, -41.2], 0, ''], [SE, 7, ''], [along(NICHE[0]), 0, ''], [along(NICHE[1]), 7, ''], [SW, 0, ''], [[567.4, -49.4], 0, ''], [[561, -50], 0, ''],
];
const looks = (bay: string): readonly (readonly [P2, string])[] => WALLS.map(([p, n, ends]) => [p, n ? half(bay, n, ends) : 'P1']);

export const WESTIN = {
  id: 'hero-westin', zone: 'The Westin', ways: ['way/135020970', 'way/543423252', 'way/1423439016'],
  origin: { x: 628, z: -30 }, site: { x0: 546, x1: 712, z0: -84, z1: 29 },
  /** Where the rooms begin, the crown's one floor, its tall bays, and the roof. */
  foot: 9.6, crown: 39.6, tall: 42.8, top: 49.2, floor: 3, niche: 5,
  rooms: looks(ROOMS), bays: looks(BAY), talls: looks(TALL), hasRooms: WALLS.map(([, n]) => n > 0),
  shaft: { from: along(NICHE[0]), to: along(NICHE[1]), top: 54.5 },
  podium: [[549.5, -81.6], [633, -79], [632.4, -72], [659, -71.9], [659.1, -56.5], [699.1, -55.6], [698.6, -41.1], [692.1, -41.2], [692.4, -37.4], [703.6, -37.6], [704.1, -39.6], [709.9, -39.4], [709.8, -30.9], [703.6, -30.9], [696, -32.2], [690.6, -28.6], [660.3, -29.6], [652.4, -22.3], [652.1, -7.6], [597.4, -7.6], [597.4, -35], [561, -35], [561.3, -45.9], [548.6, -46.3]] as readonly P2[],
  /** The lower part to the west, with the pool on its roof and the prow toward the road. */
  deck: [[561, -35], [597.4, -35], [597.4, -9.1], [591.5, -9.4], [571.7, 9.1], [562.8, -0.2], [556.5, -7.6], [560.2, -11.2]] as readonly P2[], deckTop: 6.6,
  pool: [[572.8, -16.9], [580, -9], [574.5, -4], [567.3, -12]] as readonly P2[],
  /** The canopy over the drive: its roof, and the row of piers toward the road. */
  canopy: [[597, -7.6], [652.1, -7.6], [651.9, -6.9], [641.8, 2.7], [636.8, 7.5], [597, 6.3]] as readonly P2[], under: 5.8, canopyTop: 9.8,
  row: [[636.8, 7.5], [597, 6.3]] as readonly P2[], bays5: 5,
  door: { x: 624.9, z: -7.6 }, coffee: [[591.5, -9.4], [571.7, 9.1]] as readonly P2[],
  /** The tall sign by the road. */
  pylon: { x: 660.4, z: 17.6, h: 18 },
} as const;
