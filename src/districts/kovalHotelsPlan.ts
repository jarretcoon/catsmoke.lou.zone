// Two hotels a block behind the Strip, in numbers: the Platinum on Flamingo Road, white with blue bays that end in arches, and the Carriage House on Harmon.
// Outlines are the map's (OpenStreetMap, world metres); floors, bays and colours are read off photographs.
import type { Flats } from './flatsKit.ts';
import type { P2 } from './heroFaces.ts';

const [WHITE, BLUE, MIST] = [0xf1f0ea, 0x54718c, 0xb4c0cb];
/** Each wall of the tower: where it begins, what is on it, its colour above and below the seventh floor. */
const TOWER: readonly (readonly [P2, string, number, number])[] = [
  [[854.3, 85.8], 'P1.8 B3 B3 W3 P1.8', BLUE, BLUE], [[867.9, 85.6], 'P3', BLUE, BLUE], [[868, 88.6], 'P1 W3.2 W3.2 P1 B3.2 B3.2 W3.2 P1', WHITE, WHITE], [[886.9, 88.8], 'P1.2 W3.4 P1.6', MIST, MIST], [[887, 95.1], 'P2 W3.4 P1 W3.4 P1', MIST, MIST],
  [[898, 95], 'P1.4 W3.6 P1 B3.3 B3.3 P1 W3.6 P1.2 W3.6', WHITE, WHITE], [[898.3, 117], 'W3.2 B3.2 B3.2 G3.4 G3.4 B3.2 B3.2 W3.2', BLUE, BLUE], [[898.6, 143], 'W3.6 P1.2 W3.6 P1 B3.3 B3.3 P1 W3.6 P1.4', WHITE, WHITE],
  [[898.9, 164.9], 'P2.4 W3.4 P4 W3.4 P4 W3.4 P2.4', WHITE, WHITE], [[872.9, 165.3], 'P1.4 W3.6 P1 B3.3 B3.3 P1 W3.6 P1.4', WHITE, WHITE], [[872.5, 143.4], 'P1 W3.4 P1.4 B3.2 B3.2 P1.6 W3.4 P1 W3.4 P1', BLUE, BLUE],
  [[872.1, 118.9], 'P2 W3.4 P3.4 W3.4 P2', WHITE, MIST], [[854.8, 118.6], 'P1.2 W3.4 P1 B3.2 B3.2 P1 W3.4 W3.4 P1 B3.2 B3.2 P1 W3.4 P1.2', WHITE, MIST],
];
export const PLATINUM = {
  id: 'hero-platinum', zone: 'The Platinum', ways: ['way/135298867', 'way/543423254'],
  origin: { x: 874, z: 120 }, site: { x0: 840, x1: 904, z0: 68, z1: 170 },
  flats: { foot: 5.6, floor: 3.02, top: 53.92, pier: WHITE, slab: 0xeceae2, rail: 0x9aa2a8, deep: 1.2, paint: { wall: '#ffffff', glass: [58, 64, 78], frame: '#f4f4f0' }, walls: TOWER.map(([p, s]): readonly [P2, string] => [p, s]) } satisfies Flats,
  /** Where the lower colour ends. */
  mid: 5.6 + 7 * 3.02, above: TOWER.map(([, , c]) => c), below: TOWER.map(([, , , c]) => c),
  /** The walls whose top is an arch, and those with the name in it. */
  arches: [0, 6, 10], named: [6, 10], blue: BLUE,
  drum: { x: 867, z: 101.5, rx: 8.4, rz: 15 },
  garage: [[844.5, 124.8], [854.8, 124.7], [854.8, 118.6], [872.1, 118.9], [872.9, 165.3], [845.1, 165.6]] as readonly P2[], decks: 5, deck: 2.9, garageTop: 19.4,
  porch: [[871.2, 77.5], [871.2, 73.2], [879.4, 73.1], [879.4, 77.4], [886.8, 77.3], [886.9, 88.8], [868, 88.6], [867.8, 77.5]] as readonly P2[], door: { x: 875.3, z: 73.15 },
} as const;

const [CREAM, PINK] = [0xefe5db, 0xdba78e];
const SIDE = ['P1 W3.7 W3.7 W3.7 P1', 'P1.2 W4.3 W4.3 W4.3 W4.3 P1.2', 'P.6 G3.4 G2 P1 W3.9 W3.9 P1 G2 G3.4 P.6', 'P1.2 W4.3 W4.3 W4.3 W4.3 P1.2', 'P1 W3.7 W3.7 W3.7 P1'];
const CARRIAGE: readonly (readonly [P2, string, number])[] = [
  [[407.4, 796.6], 'P2 W4 P3 W4 P2', CREAM], [[430.7, 796.5], SIDE[0], CREAM], [[430.8, 809.6], 'P.8', CREAM], [[431.6, 809.6], SIDE[1], CREAM], [[431.8, 826], SIDE[2], PINK], [[432, 846], SIDE[3], CREAM], [[432.3, 862.2], 'P.8', CREAM], [[431.5, 862.2], SIDE[4], CREAM],
  [[431.6, 875.2], 'P2 W4 P3 W4 P2', CREAM], [[408.2, 875.4], SIDE[0], CREAM], [[408, 862.2], 'P.8', CREAM], [[407.2, 862.2], SIDE[1], CREAM], [[407.1, 846], SIDE[2], PINK], [[406.8, 826], SIDE[3], CREAM], [[406.7, 809.6], 'P.8', CREAM], [[407.5, 809.6], SIDE[4], CREAM],
];
export const CARRIAGE_HOUSE = {
  id: 'hero-carriage-house', zone: 'Harmon Avenue', way: 'way/95223229',
  origin: { x: 419, z: 836 }, site: { x0: 399, x1: 436, z0: 792, z1: 880 },
  flats: { foot: 4.4, floor: 2.95, top: 28, pier: CREAM, slab: CREAM, rail: CREAM, deep: 1, paint: { wall: '#ffffff', glass: [44, 58, 92], frame: '#e8dccf' }, walls: CARRIAGE.map(([p, s]): readonly [P2, string] => [p, s]) } satisfies Flats,
  hues: CARRIAGE.map(([, , c]) => c), pink: PINK, arches: [4, 12], door: { x: 406.95, z: 836 },
} as const;
