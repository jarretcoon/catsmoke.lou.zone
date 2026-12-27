// The Smith Center for the Performing Arts, its Boman Pavilion, the Discovery Children's Museum and Symphony Park across the avenue: where everything
// stands (heroSmith.district.ts). World metres, x east, z south. The buildings stand 28 degrees off north, so the plan has a frame of its own: `s` runs
// along the front from its west corner to the east, `d` runs from the front into the building; the park lies at d below zero.
import type { P } from './hallKit.ts';

export const SMITH_ID = 'way/135294818';
export const BOMAN_ID = 'way/182464619';
export const MUSEUM_ID = 'way/182464620';
/** The mapped outlines. */
export const SMITH: readonly P[] = [[1865.49, -5901.97], [1855.13, -5907.43], [1865.73, -5927.33], [1830.59, -5945.89], [1841.3, -5966], [1855.08, -5991.84], [1844.84, -5997.25], [1863.63, -6032.49], [1919.36, -6003.05]];
export const BOMAN: readonly P[] = [[1804.28, -6009.04], [1826.71, -6052.3], [1840.23, -6045.57], [1841.78, -6047.65], [1848.16, -6043.23], [1843.13, -6033.32], [1851.58, -6028.99], [1848.44, -6022.99], [1843.37, -6025.15], [1834.93, -6007.37], [1826.24, -6011.93], [1820.21, -6000.4]];
export const MUSEUM: readonly P[] = [[1816.11, -5992.94], [1810.56, -5982.86], [1841.3, -5966], [1830.59, -5945.89], [1825.53, -5940.57], [1777.26, -5966.99], [1796.74, -6002.82]];

const [AX, AZ] = [1863.63, -6032.49];
const [UX, UZ] = [0.8842, 0.4671];
/** World metres of a place in the frame. */
export const at = (s: number, d: number): P => [AX + UX * s - UZ * d, AZ + UZ * s + UX * d];
/** And back. */
export const back = ([x, z]: P): P => [(x - AX) * UX + (z - AZ) * UZ, -(x - AX) * UZ + (z - AZ) * UX];
export const block = (s0: number, s1: number, d0: number, d1: number): P[] => [at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)];
/** The walls of a block as seen from outside, from the left to the right: toward the avenue, City Parkway, the back and the courtyard. */
export const north = (s0: number, s1: number, d: number): [P, P] => [at(s1, d), at(s0, d)];
export const east = (d0: number, d1: number, s: number): [P, P] => [at(s, d1), at(s, d0)];
export const south = (s0: number, s1: number, d: number): [P, P] => [at(s0, d), at(s1, d)];
export const west = (d0: number, d1: number, s: number): [P, P] => [at(s, d0), at(s, d1)];

/** Block by block, each from s0 to s1 and d0 to d1, its foot and its top. */
export type Mass = readonly [s0: number, s1: number, d0: number, d1: number, y0: number, y1: number];
export const MASSES: Readonly<Record<string, Mass>> = {
  /** The low corner block with the doors under a balcony, and its side along City Parkway. */
  corner: [49.4, 63, 0, 31, 0, 13.6],
  /** The lobby: two storeys at the street, the upper one set back behind a terrace. */
  lobby: [11.6, 39, 0, 14, 0, 11.4],
  upper: [11.6, 39, 3.6, 16, 11.4, 17.8],
  /** The higher block at the west end, with Reynolds Hall's doors in the bow before it. */
  reynolds: [0, 11.6, 0, 15, 0, 19.6],
  side: [0, 11.6, 15, 39.9, 0, 14.4],
  /** Round the hall, and the hall over it. */
  body: [11.4, 50, 14, 92, 0, 19.4],
  hall: [13, 48, 18, 72, 19.4, 21.4],
  offices: [50, 62.8, 31, 92, 0, 17.6],
  tail: [51, 62.7, 92, 114.5, 0, 13.6],
};
/** The hall's roof of blue-grey metal: its foot and its flat top. */
export const MANSARD = { foot: [13.6, 47.4, 18.6, 71.4], top: [18.4, 42.6, 23.4, 66.6], y0: 21.4, y1: 27 } as const;
/** The bell tower: its middle, half its width at the foot, and its top: 170 feet. */
export const TOWER = { s: 44.2, d: 5.1, half: 5.75, crown: 44, top: 51.8 } as const;
/** The bow at the west end: three doors, a balcony over each. */
export const BOW = { s0: 0.6, s1: 11, out: 1.7, top: 11.4 } as const;
export const bow = (t: number): P => at(BOW.s1 + (BOW.s0 - BOW.s1) * t, -BOW.out * Math.sin(t * Math.PI) ** 0.8);

export const PAVILION: readonly Mass[] = [
  [-41.7, -26.6, 0, 22.4, 0, 16.4], [-41.6, -26.6, 22.4, 48.5, 0, 16.4], [-38.6, -27.4, 25, 46, 16.4, 20.4],
  [-26.6, -14.4, 8.8, 35.5, 0, 14.6], [-26.6, -18.6, -2.4, 8.8, 0, 12.2],
];
export const PORCH: Mass = [-18.6, -9.2, 8.8, 15.6, 0, 4.6];
export const DISCOVERY: readonly Mass[] = [[-45.5, -23.7, 57.4, 98.2, 0, 14.4], [-23.7, 11.3, 69, 98, 0, 13.2]];

// ---------------------------------------------------------------- the park: it lies between the two sides of the avenue, so on what the road builder made a median

/** What the park takes of it, clear of the asphalt on every side. */
export const PARK = { s0: -50, s1: 73, d0: -62, d1: -17 } as const;
export const parkRing: readonly P[] = block(PARK.s0, PARK.s1, PARK.d0, PARK.d1);
/** The top of that median. */
export const PARK_Y = 0.2;
export const PLAZA = { s: 51.4, d: -40, r: 10.4 } as const;
/** Lawns: from s0 to s1, d0 to d1. The big one ends in the round of the plaza. */
export const LAWNS: readonly (readonly [number, number, number, number])[] = [[-1, 40, -57, -23], [-31, -8, -57, -23]];
/** The coloured pipes: along a wave from the plaza's side to the corner. */
export const pipe = (t: number): { at: P; tall: number } => {
  const w = t * 3;
  const k = Math.floor(Math.min(2.999, w));
  const f = w - k;
  return { at: at(66.6 + Math.sin(t * 9.4) * 1.5, -21 - t * 21), tall: 3.4 + [2.4, 3.6, 1.8][k] * Math.sin(Math.PI * Math.min(1, f * 1.02)) + ((k * 7 + Math.floor(f * 23) * 5) % 9) * 0.17 };
};
export const PALMS: readonly P[] = [
  ...[-44, -34, -24, -14, -4, 6, 16, 26, 36, 46].map((s) => at(s, -19.4)),
  ...[-40, -28, -16, 0, 12, 24, 36, 48, 60].map((s) => at(s, -60)),
  // and in twos before the building's front, down its side and before the museum
  ...[14.6, 20, 31, 36.4, 53.6, 60].map((s) => at(s, -4.2)),
  ...[6, 12, 34, 40, 58, 64, 82, 88].map((d) => at(68.4, d)),
  ...[4, 12, 26, 34].map((d) => at(-46.6, d)),
  ...[62, 92].map((d) => at(-50, d)),
];
export const TREES: readonly P[] = [
  ...([[43, -23], [41, -57], [61, -26.6], [63, -52], [57, -58], [-34, -30], [-41, -48], [-46, -26], [-36, -56], [-4.4, -53], [-4.4, -28]] as const).map(([s, d]) => at(s, d)),
  // the courtyard between the buildings
  ...([[-5, 27], [-14, 42], [-4, 47], [-13, 60], [4, 60]] as const).map(([s, d]) => at(s, d)),
];
/** Lamp posts with the strings of bulbs between them. */
export const LANTERNS: readonly P[] = [at(39.6, -24), at(39.6, -56), at(64, -44), at(-4.4, -24), at(-4.4, -57), at(-33, -40), at(18, -21.4), at(18, -58.6)];
export const STRINGS: readonly (readonly [number, number])[] = [[0, 2], [2, 1], [0, 1], [6, 0], [7, 1], [3, 6], [4, 7], [3, 5], [5, 4]];
export const BENCHES: readonly (readonly [number, number])[] = [[0.35, 0], [1.25, 0], [2.3, 0], [3.9, 0], [4.9, 0]];
/** The bronze couple before Reynolds Hall. */
export const STATUE: P = at(3.4, -4.3);
/** Windows that sell: the box office beside the lobby's doors, the bar's window on the passage. */
export const BOX_OFFICE = { s: 13.6, half: 1.5 } as const;
export const BAR = { d: 20, half: 1.7 } as const;
