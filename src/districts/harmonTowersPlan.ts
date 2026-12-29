// The three towers behind the shops on East Harmon Avenue, in numbers: Elara (57 storeys as it counts them, 600 feet), Marriott's Grand Chateau (38) and Polo
// Towers (18). Outlines are the map's (OpenStreetMap, world metres; Elara's tower and its low house are two parts there); what the map leaves out (the three
// wings of the Chateau over its garage, heights of cornices, bays) is read off photographs.
import type { P2 } from './heroFaces.ts';
import type { Flats } from './flatsKit.ts';

const back = (s: string): string => s.split(' ').reverse().join(' ');

// ---- Elara: a slab of blue glass, its west end cut on the slant, a fin of red glass on the cut
export const ELARA = {
  id: 'hero-elara', zone: 'Elara', way: 'relation/5342155', parts: ['way/1582512320', 'way/1582512321'],
  origin: { x: 356, z: 685 }, site: { x0: 262, x1: 452, z0: 646, z1: 748 },
  floor: 3.55, foot: 16,
  /** North wall from west to east, then round: each wall runs from the right to the left of somebody before it. */
  tower: [[318.18, 651.3], [444.14, 651.48], [444.12, 672.71], [300.65, 672.51]] as readonly P2[],
  /** Its three steps from west to east: where each ends, and how high it goes. */
  steps: [{ x: 372, top: 183 }, { x: 402, top: 178.6 }, { x: 444.13, top: 175.4 }],
  /** The low house in front, along the curve of the drive. */
  low: [
    [269.79, 672.72], [300.65, 672.51], [444.12, 672.71], [444.05, 718.75], [435.27, 718.76], [435.2, 716.7], [410.86, 717.03], [410.85, 714.91], [392.23, 715.35], [392.4, 688.45], [367.5, 688.13], [366.1, 689.52],
    [360.81, 685.4], [356.37, 683.19], [350.83, 681.41], [345.96, 680.56], [340.5, 680.2], [335.45, 680.73], [330.19, 681.92], [325.4, 683.77], [326.08, 686.27], [322.57, 686.98], [316.26, 688], [310.03, 688.44], [307.24, 688.6],
    [301.57, 688.31], [294.59, 687.26], [290.02, 686.18], [286.27, 684.94], [280.51, 682.66], [273.9, 679.53], [274, 681.63], [269.81, 681.68],
  ] as readonly P2[],
  /** The fin: how far along the cut its middle is (from the middle of that wall, to the right), where it starts and stops. */
  fin: { u: -5.4, y0: 88, gap: [160, 172] as P2, y1: 188.4 },
  door: { x: 338, z: 680.4 },
} as const;

// ---- Marriott's Grand Chateau: a garage as wide as the block, three wings on it like a pinwheel, a copper roof with lights in it
const LONGER = 'W4.5 W4.5 P1.6 G2.4 P2 G2.4 P1.6 W4.5 W4.5 W4.5 W4.5 P4.4';
const HALF = 'W4.5 W4.5 P1.6 G2.4 P2 G2.4 P3';
const CUT = 'P1.3 G1.9 P.7 G1.9 P1.3';
const HEAD = 'P1.6 G1.9 P3.4 G1.9 P1.6';
export const CHATEAU = {
  id: 'hero-grand-chateau', zone: "Marriott's Grand Chateau", way: 'way/276427203',
  origin: { x: 312, z: 829 }, site: { x0: 244, x1: 366, z0: 776, z1: 882 },
  garage: [[271.74, 781], [352.62, 780.75], [361.81, 789.2], [361.63, 856.33], [361.57, 864.13], [348.45, 877.16], [282.63, 877.33], [278.18, 872.57], [271.5, 872.61], [261.94, 862.89], [262.15, 851.32], [278.61, 835.03], [278.62, 818.54], [261.9, 802.52], [261.93, 790.63]] as readonly P2[],
  garageTop: 16,
  /** The cornices round the wings, and the thin course between two of them. */
  belts: [49.5, 98.4], course: 83.6,
  roofTop: 124.6,
  flats: {
    foot: 16, floor: 3.05, top: 115.8, pier: 0xdcc8a6, slab: 0xefe4cd, rail: 0xefe4cd, deep: 0,
    paint: { wall: '#d8c3a0', glass: [44, 46, 52], frame: '#5a4d3e' },
    walls: [
      [[291, 784], HEAD], [[302, 784], CUT], [[307, 789], back(LONGER)], [[307, 836], 'P2 W4.5 W4.5 W4.5 W4.5 P2 G2.4 P1.6 G2.4 P2'], [[335, 836], CUT], [[340, 841], HALF],
      [[340, 868], CUT], [[335, 873], HEAD], [[323, 873], CUT], [[318, 868], 'P2 G2.4 P2 G2.4 P2'], [[318, 857], LONGER], [[273, 857], CUT], [[268, 852], 'P1.2 G1.6 P1.2'], [[268, 847], 'P1.3 G1.9 P1.5 W4.5 P1.5 G1.9 P1.3'], [[279, 836], 'P2 G2.4 P2'], [[286, 836], LONGER], [[286, 789], CUT],
    ],
  } satisfies Flats,
  door: { x: 278.6, z: 826.8 },
  sign: { x: 257, z: 826.5 },
} as const;

// ---- Polo Towers: two slabs of pink plaster and brown recesses, joined in the middle, violet light down their edges
const SLAB = 'P1.4 W3 P.8 B3.7 P.5 B3.7 P.8 W3 P1.2 W3 P.8 B3.7 P.5 B3.7 P.8 W3 P1.2 W3 P.8 B3.7 P.5 B3.7 P.8 W3 P1.4';
export const POLO = {
  id: 'hero-polo-towers', zone: 'Polo Towers', way: 'way/27897911',
  origin: { x: 165, z: 929 }, site: { x0: 114, x1: 216, z0: 890, z1: 968 },
  flats: {
    foot: 4.6, floor: 3.02, top: 58.96, pier: 0xd3ab9a, slab: 0xc79c8a, rail: 0x5e4238, deep: 1.1,
    paint: { wall: '#8a5f4f', glass: [52, 56, 64], frame: '#d3ab9a' },
    walls: [
      [[122.93, 897.17], 'P7.5 W3 P7.5'], [[142.28, 897.6], 'P1.4 W3 P.8 B3.7 B3.7 P.8 W3 P2'], [[141.86, 916.53], 'P1.6 W3 B3.7 W3 P1.2 W3 B3.7 W3 P.8 W3 B3.7 W3 P1.6'], [[189.41, 917.59], 'P2 W3 P.8 B3.7 B3.7 P.8 W3 P1.4'], [[189.84, 898.07], 'P7.5 W3 P7.5'], [[209.1, 898.51], SLAB],
      [[207.68, 961.81], 'P7.5 W3 P7.5'], [[188.39, 961.38], 'P1.4 W3 P.8 B3.7 B3.7 P.8 W3 P2'], [[188.83, 941.79], 'P1.6 W3 B3.7 W3 P1.2 W3 B3.7 W3 P.8 W3 B3.7 W3 P1.6'], [[141.25, 940.73], 'P2 W3 P.8 B3.7 B3.7 P.8 W3 P1.4'], [[140.81, 960.49], 'P7.5 W3 P7.5'], [[121.53, 960.06], SLAB],
    ],
  } satisfies Flats,
} as const;
