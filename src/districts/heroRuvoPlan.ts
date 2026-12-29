// The Cleveland Clinic Lou Ruvo Center for Brain Health, 888 West Bonneville Avenue (Frank Gehry, 2010): where its parts stand, in world metres, from the mapped
// outline and the aerial picture. The steel hall at the corner, the trellis of window holes over the court behind it, the white clinic along the north side
// with each floor set back over the one below, the white box of the kitchen at the south-east and the low way in on the west. Drawn by heroRuvo.district.ts.
import type { Net } from './bentSkin.ts';
import type { P, V } from './hallKit.ts';

/** The mapped building, which the general city would draw as a plain office block (heroIds.ts). */
export const RUVO_ID = 'way/484153262';
export const CENTRE = { x: 1624, z: -5812 } as const;

/** Everything below is given from this corner of the property: metres east, up, metres south. */
const [CX, CZ] = [1600, -5800];
const net = (rows: readonly (readonly V[])[]): Net => rows.map((r) => r.map(([x, y, z]): V => [x + CX, y, z + CZ]));
const ring = (pts: readonly P[]): P[] => pts.map(([x, z]) => [x + CX, z + CZ]);

export const OUTLINE = ring([[-13.56, -3.06], [-11.13, -11.19], [-15.55, -13.24], [-11.66, -21.15], [-6.62, -18.65], [-2.8, -25.49], [6.37, -21.39], [12.25, -23.98], [10.65, -27.85], [1.48, -31.81], [3.01, -34.39], [7.74, -50.89], [22.64, -46.87], [23.93, -47.86], [28.9, -44.21], [27.83, -42.91], [36.23, -39.57], [36.62, -40.64], [52.97, -31.58], [52.58, -30.6], [57.02, -26.87], [57.63, -27.64], [63.43, -21.09], [50.52, -8.08], [50.53, -6.41], [45.1, -0.03], [47.47, 0.89], [39.3, 17.1], [31.66, 13.29], [28.91, 17.85], [26.32, 18.7], [24.25, 21.05], [20.96, 19.3], [11.81, 22.81], [8.59, 21.13], [3.93, 25], [-1.41, 22.81], [-7.07, 16.5], [-8.98, 9.87], [-4.85, -1.15]]);

// ---------------------------------------------------------------- the steel hall, sheet by sheet

/** The leaning foot of the hall from its north-west corner round to the doors on Bonneville. */
export const BASE = net([
  [[-3.6, 0, -0.6], [-6.8, 0, 4.6], [-8.2, 0, 10.4], [-6.4, 0, 16.4], [-1.4, 0, 21.9], [3.6, 0, 23.9], [6.9, 0, 23], [9, 0, 21.4]],
  [[-2.7, 3.6, 0], [-6, 3.6, 5], [-7.2, 3.6, 10.6], [-5.6, 3.6, 16], [-1.1, 3.6, 21.3], [3.5, 3.6, 23.2], [6.8, 3.6, 22.4], [9.2, 3.6, 20.9]],
  [[-1.6, 7.4, 0.8], [-4.6, 7.4, 5.4], [-5.6, 7.4, 10.4], [-4.4, 7.4, 14.8], [-0.4, 7.4, 19.8], [3.6, 7.4, 22], [6.6, 7.4, 21.6], [8.8, 7.4, 20.4]],
  [[-0.6, 10.4, 1.8], [-3.4, 10.4, 5.8], [-4.2, 10.4, 10], [-3.2, 10.4, 13.8], [0.2, 10.4, 18], [3.8, 10.4, 19.8], [6.6, 10.4, 19.4], [8.6, 10.4, 18.6]],
]);

/** The ridge between the hood's two faces, from its lip to its top: it leans to the east. */
const RIDGE: readonly V[] = [[-9.6, 8.2, 9.4], [-8.6, 10.4, 9.1], [-7.3, 12.6, 8.6], [-5.8, 14.9, 7.8], [-4.2, 17.2, 6.8]];
/** The hood that has slid down over the foot. Its narrow side to the parkway ... */
export const CAP = net([
  [[-4.6, 8.2, -1], [-7.2, 8.5, 1.4], [-9, 8.4, 4.8], RIDGE[0]],
  [[-4.7, 10.2, -0.9], [-7.4, 10.6, 1.6], [-9, 10.6, 5], RIDGE[1]],
  [[-4.6, 12.2, -0.6], [-7.1, 12.7, 1.9], [-8.4, 12.8, 5], RIDGE[2]],
  [[-4.2, 14.2, -0.2], [-6.4, 14.9, 2.2], [-7.3, 15.1, 4.9], RIDGE[3]],
  [[-3.4, 16, 0.4], [-5.4, 17, 2.6], [-5.9, 17.4, 4.7], RIDGE[4]],
]);
/** ... and the face that slides away to the doors: a hollow, a knee, and a tip at a man's reach. */
export const SLIDE = net([
  [RIDGE[0], [-7.6, 7.3, 16.4], [-2.6, 6.8, 22.6], [2.8, 8.1, 25.4], [6.8, 7, 25], [9.4, 4.4, 23.8], [12, 3.6, 22.8]],
  [RIDGE[1], [-6.4, 9.4, 15], [-2.6, 8.2, 19.2], [2, 9.7, 23.6], [6.6, 8.4, 24.1], [9.3, 5.5, 23.2], [12.1, 4, 22.5]],
  [RIDGE[2], [-4.8, 11.8, 13.2], [-1.4, 10.4, 16.4], [2.6, 10.9, 20.8], [6.6, 9.4, 22.4], [9.3, 6.2, 22.2], [12.2, 4.4, 22]],
  [RIDGE[3], [-3, 14.3, 11.2], [0.4, 12.6, 14], [3.8, 11.8, 18], [6.7, 9.9, 20.2], [9.3, 6.7, 21], [12.3, 4.6, 21.5]],
  [RIDGE[4], [-1.2, 16.5, 8.8], [2.2, 14.4, 11.8], [5, 12.2, 15.6], [7, 10, 18.4], [9.4, 7, 20], [12.4, 4.8, 21.2]],
]);

/** The tall lobe behind the slide: a sheet that stands on the ground beside the doors and ends in a clean edge at the top. */
export const LOBE = net([
  [[8.8, 0, 19.4], [10.8, 0, 20.8], [13.2, 0, 21.2], [15.8, 0, 20.2], [17.5, 0, 17.4], [17.9, 0, 12], [17.9, 0, 7]],
  [[7.8, 4.5, 19], [10.2, 4.5, 20.7], [12.8, 4.5, 21.3], [15.6, 4.5, 20.4], [17.4, 4.5, 17.4], [17.9, 4.5, 12], [17.9, 4.5, 7]],
  [[6.4, 9, 17.2], [9, 9, 19], [12, 9, 20], [15, 9, 19.2], [16.9, 9, 16.2], [17.5, 9, 11.6], [17.5, 9, 7]],
  [[5, 13, 15], [8, 13.1, 16.6], [11, 13.7, 18.2], [13.9, 13.6, 17.8], [15.7, 13, 15], [16.4, 12.2, 11], [16.6, 12, 7]],
  [[4, 16.5, 13.4], [7.2, 16.4, 14.6], [10.4, 18, 16.4], [13.4, 18.1, 16.6], [15, 16.6, 14], [15.8, 14.4, 10.4], [16, 13.2, 7]],
]);

/** The dark sheet that comes down from the lobe's side toward the kitchen, and the shell that bulges out behind it. */
export const HORN = net([
  [[17, 0, 19.6], [19.4, 0, 20.4], [21.8, 0, 19.8], [23.4, 0, 18]],
  [[17, 3.6, 20.2], [19.8, 3, 21.4], [22.6, 2.4, 21], [24.8, 1.8, 19]],
  [[16.8, 7.4, 20], [19.9, 6, 21.6], [23, 4.8, 21.6], [25.7, 3.7, 19.8]],
  [[16.4, 10.8, 18.6], [19.8, 8.4, 20.8], [23.2, 6.2, 21.2], [26.4, 4.7, 19.8]],
]);
export const SHELL = net([
  [[17.6, 0, 16.6], [20.4, 0, 17.4], [22.8, 0, 15.8], [24, 0, 12.6], [24.2, 0, 8]],
  [[17.6, 3.4, 17], [21, 3.4, 18.6], [24.4, 3.4, 17.4], [26, 3.4, 13.4], [26, 3.4, 8]],
  [[17.6, 7, 17], [21.8, 7, 19.4], [26, 7, 18.2], [28.2, 7, 13.6], [27.8, 7, 8]],
  [[17.4, 9.4, 15.8], [21.8, 10.4, 18], [25.8, 10.9, 17.2], [28.2, 10.4, 13], [27.8, 9.8, 8]],
]);

/** The hall's side to the court, over a wall of glass; seen from the north its left is east. */
export const NORTH = net([
  [[25, 7.4, 6], [22.6, 7.4, -1.8], [15, 7.6, -6], [7, 7.4, -6.8], [0.4, 7.4, -4.8], [-4, 7, -0.8]],
  [[24.8, 9.2, 6], [21.9, 10.6, -1.4], [14.7, 11.6, -5.6], [7, 11.4, -6.6], [0.8, 11, -4.4], [-4.2, 10.6, -0.4]],
  [[24, 10, 6], [19.8, 12.8, 0.2], [13.4, 15.6, -4], [6.8, 14.4, -5.2], [1.4, 15.2, -2.6], [-3.8, 15.6, 1.8]],
]);

/** The diamond that stands on its corner over the roof: its face to the parkway and its face to the south. */
export const PLATE = net([
  [[-0.8, 11.4, -0.6], [0.4, 13.8, 2.8], [1.4, 15.8, 6.4]],
  [[-0.2, 14, -3], [1.4, 16.4, 0.4], [2.4, 18.8, 3.6]],
  [[0.6, 16.4, -5.2], [2, 18.8, -2.2], [3, 21, 0.8]],
]);
export const PLATE_SOUTH = net([
  [[1.4, 15.8, 6.4], [4.4, 14.6, 7.6], [7.4, 13, 8.4]],
  [[2.4, 18.8, 3.6], [5.4, 16.8, 4.8], [8.4, 14.4, 6]],
  [[3, 21, 0.8], [6.2, 18.6, 2], [9.4, 15.8, 3.2]],
]);

/** Where the hall's roof is lowest, behind the clean edges of its sheets. */
export const ROOF_MIDDLE: V = [CX + 9, 12.6, CZ + 7.4];

/** The base's feet where the hall is solid, and the wall of glass under NORTH. */
export const HALL = ring([[-3.4, -0.4], [-6.4, 4.8], [-7.7, 10.4], [-6, 16.1], [-1.2, 21.4], [3.6, 23.4], [6.7, 22], [8.8, 21], [8.8, 19.4], [10.8, 20.6], [13.2, 21], [15.8, 20], [17, 19.4], [19.4, 20.2], [21.8, 19.6], [23.4, 17.8], [24, 12.6], [24.4, 9], [25, 5.6], [22.4, -1.2], [15, -5.2], [7, -6], [0.6, -4.1]]);
export const COURT_GLASS = ring([[25, 5.6], [22.4, -1.2], [15, -5.2], [7, -6], [0.6, -4.1], [-3.4, -0.4]]);
/** The doors on Bonneville, in the fold between the foot and the lobe. */
export const STREET_DOOR: P = [CX + 9.9, CZ + 21.4];

// ---------------------------------------------------------------- the trellis

/** Where the long trellis runs, from the clinic's west end round to its east end: its foot, how high its foot and its top are, how far the foot swings out. */
const LONG: readonly (readonly [number, number, number, number, number])[] = [
  [0.5, -30.4, 2.8, 21.6, 1], [6, -29, 3, 20.6, 1.4], [12, -26.6, 3.4, 18.8, 1.8], [17.4, -22, 4.4, 17, 2.2], [18.6, -16.4, 5.6, 15.8, 2.6], [21, -11.4, 6.6, 14.8, 2.8], [25.6, -9.4, 7.2, 14.4, 3], [30, -12.4, 6.8, 15.8, 3.2],
  [34.6, -14.6, 6, 17.8, 3.6], [40, -12.6, 5, 19, 4.4], [45, -8.2, 4.2, 20.4, 6], [49.8, -3, 3.4, 22.6, 8.2],
];
export const TRELLIS: Net = [0, 0.16, 0.38, 0.62, 0.84, 1].map((f, j) => LONG.map(([x, z, y0, y1, out], i): V => {
  const [a, c] = [LONG[Math.max(0, i - 1)], LONG[Math.min(LONG.length - 1, i + 1)]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const k = out * [1, 0.42, 0.1, -0.02, -0.08, -0.04][j];
  return [CX + x - ((c[1] - a[1]) / l) * k, y0 + (y1 - y0) * f, CZ + z + ((c[0] - a[0]) / l) * k];
}));

/** The cage of the same holes that hangs over the way in, its corner to the south-west, and the canopy that goes on from it over the court. */
export const CAGE = net([
  [[-8.6, 7.6, -19.4], [-10.4, 7.4, -13], [-11.8, 6, -8], [-11.6, 3.3, -4.4], [-8.8, 2.9, -2.6], [-5.6, 2.9, -2.2]],
  [[-8.9, 9.8, -19.6], [-10.9, 9.8, -13], [-12.3, 8.4, -8], [-12, 6, -4.2], [-8.9, 5.8, -2.3], [-5.6, 5.8, -2]],
  [[-8.2, 11.8, -19.4], [-10.2, 12, -13], [-11.6, 10.8, -8], [-11.6, 8.8, -4.4], [-8.8, 8.7, -2.6], [-5.6, 8.6, -2.4]],
  [[-5.4, 13.2, -19.2], [-7, 13.6, -13], [-8.2, 12.8, -8.6], [-9, 11.4, -5.8], [-7.6, 11.2, -4.6], [-5.4, 10.8, -4.4]],
]);
export const CANOPY = net([
  [[-5.4, 13, -19.2], [-7, 13.4, -13], [-8.2, 12.6, -8.6], [-5.4, 10.8, -4.6]],
  [[-1.4, 13.2, -20], [-1.8, 13.8, -13], [-1.6, 13, -9], [0.4, 11.4, -6.4]],
  [[4.2, 11.6, -20.6], [4.2, 12.6, -13.6], [5.2, 12, -10], [6.2, 11, -8]],
  [[10.6, 13.2, -21.6], [11, 12.4, -14.8], [12.2, 12, -11], [13.4, 11.4, -8]],
]);

// ---------------------------------------------------------------- the white parts

/** The clinic's own axes: along it from its north-west corner to the east, and from its north side to the south. */
export const CLINIC = { at: [CX + 7.74, CZ - 50.89] as P, along: [0.8783, 0.4782] as P, across: [-0.4782, 0.8783] as P };
export const clinic = (l: number, w: number): P => [CLINIC.at[0] + CLINIC.along[0] * l + CLINIC.across[0] * w, CLINIC.at[1] + CLINIC.along[1] * l + CLINIC.across[1] * w];
/** Its floors: how high each stands, where it begins and ends along the building, and where its north wall is. */
export const FLOORS: readonly { y: number; tall: number; from: number; to: number; north: number }[] = [
  { y: 0, tall: 3.9, from: 0.4, to: 62.4, north: -2.6 },
  { y: 3.9, tall: 3.4, from: 1.4, to: 60.6, north: -0.8 },
  { y: 7.3, tall: 3.4, from: 2.6, to: 58.6, north: 1.4 },
  { y: 10.7, tall: 3.4, from: 4, to: 56.8, north: 3.6 },
  { y: 14.1, tall: 3.4, from: 5.6, to: 55.2, north: 5.8 },
];
export const CLINIC_SOUTH = 17.6;

/** The kitchen's white box, its sign to the east; the low building at the way in, its sign to the west; a wall round the pipes. */
export const KITCHEN = ring([[25.4, 9.4], [29, -5.6], [47.3, 0.9], [39.3, 17], [31.7, 13.2]]);
export const KITCHEN_TOP = 7.8;
export const ENTRY = ring([[-13.4, -5.8], [-11.13, -11.19], [-15.4, -13.2], [-11.6, -21], [-6.6, -18.6], [-2.8, -25.3], [2.8, -22.6], [-1.6, -11.4], [-4.4, -6.6]]);
export const ENTRY_TOP = 4.6;
export const PIPES = ring([[-15.6, -27], [-13.4, -35], [-10.6, -34.2], [-12.8, -26.2]]);

/** The café's glass house in the court, against the kitchen's north wall: its middle on that wall, and half its width. */
export const CAFE = { at: [CX + 37.6, CZ - 2.5] as P, half: 4.6, deep: 3.2 };

// ---------------------------------------------------------------- outside

/** All of the ground that is laid here: inside the curbs of Grand Central Parkway, Bonneville, Promenade Place and the lane behind the clinic. */
export const GROUND = ring([[-19.5, -46], [-6, -58], [10, -56], [40, -45.5], [66, -31], [80, -22], [84.5, -10], [81, 8], [76.5, 22], [60, 25.6], [30, 29.4], [6, 31.6], [-10, 32], [-19, 31], [-21, 10], [-22.5, -20]]);
export const COURT = ring([[-14, -5.6], [-4.4, -6.4], [-1.4, -11.2], [3, -22.8], [12.6, -26.4], [17, -30], [50.4, -11.6], [54, -6], [47.4, 0.8], [29, -5.6], [25.4, 9], [22.4, -1.2], [15, -5.2], [7, -6], [0.6, -4.1], [-3.4, -0.4], [-6, 3], [-14, 1.6]]);
/** The loop of the garden walk: its middle, how long and wide it is, and how it is turned. */
export const LOOP = { x: CX + 65, z: CZ - 1, a: 12.5, b: 8, turn: 0.55 };
export const loop = (t: number, off = 0): P => {
  const [p, q] = [Math.cos(t) * (LOOP.a + off), Math.sin(t) * (LOOP.b + off)];
  return [LOOP.x + p * Math.cos(LOOP.turn) - q * Math.sin(LOOP.turn), LOOP.z + p * Math.sin(LOOP.turn) + q * Math.cos(LOOP.turn)];
};
/** Date palms along the parkway, small trees round the building (from the aerial picture). */
export const PALMS = ring([[-17.5, -14], [-17, -3], [-16.4, 8]]);
export const TREES = ring([[-14, -42], [-8, -47], [-2, -52], [6, -55], [16, -52.5], [-9, -39], [-3, -43], [44, -41], [52, -36], [60, -31], [68, -27], [56, -13], [60, -20], [66, -17], [74, -16], [77, -4], [76, 6], [72, 15], [62, 17], [54, 14], [50, 20], [40, 22.5], [32, 23.6], [56, 6], [48, 8], [-15, -29.5], [-14.6, 0.6]]);
