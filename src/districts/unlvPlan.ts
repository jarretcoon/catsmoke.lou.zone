// The two sights of the University of Nevada, Las Vegas, in numbers: Lied Library with its swept roof, and the plaza of the arts with Claes Oldenburg's and
// Coosje van Bruggen's Flashlight between Artemus Ham Hall and the Judy Bayley Theatre. Outlines are the map's (OpenStreetMap, world metres); heights, panels
// and the sculpture's shape are read off photographs.
import type { P2 } from './heroFaces.ts';

export const LIED = {
  id: 'hero-lied-library', zone: 'UNLV', way: 'way/27525255', part: 'way/308289401',
  origin: { x: 2732, z: 860 }, site: { x0: 2676, x1: 2796, z0: 800, z1: 922 },
  /** The tall house on the north side, of tan blocks, and its height; clockwise as the map is read. */
  north: [
    [2691.8, 806.4], [2698.6, 805.7], [2707.4, 805.2], [2717.2, 805.1], [2734.3, 805.8], [2734.7, 812.9], [2742.1, 812.8], [2742.1, 808.7], [2742.4, 806.4], [2747.7, 806.9], [2756.6, 808.2], [2765.5, 810], [2775.2, 812.6], [2781.8, 814.6],
    [2783.3, 834.1], [2783.3, 847.6], [2771.8, 848.6], [2754.4, 850.2], [2748.3, 850.8], [2750.4, 839.6], [2704.3, 842.9], [2682.4, 843.9], [2683.4, 824], [2692.9, 823.4],
  ] as readonly P2[],
  northTop: 23.4,
  /** The lower house on the south side with its round grey front, and the block at its back. */
  south: [
    [2682.4, 843.9], [2704.3, 842.9], [2704.4, 875.7], [2748.4, 871.6], [2749.4, 869.8], [2759.6, 871.2], [2758.5, 878], [2760.7, 878], [2758.6, 885.1], [2754.5, 893], [2750, 899.2], [2745.2, 904.4], [2740.9, 907.4], [2740.8, 903.3], [2736.4, 903.5],
    [2736.2, 901.4], [2706.6, 904.5], [2698.1, 905.1], [2697.6, 901.2], [2681, 902.3],
  ] as readonly P2[],
  southTop: 14.2,
  back: [[2706.3, 901], [2732.9, 901.5], [2734.2, 915.3], [2707.8, 917.7]] as readonly P2[],
  backTop: 16.6,
  /** The hall between them: from the street end to the back, and its roof, a quarter of an ellipse that climbs from south to north and hangs over a little. */
  hall: { x0: 2702, x1: 2749.4, over: 3, z0: 841.6, z1: 874.6 },
  vault: { z: 846, y: 12, rz: 33, ry: 17.6, from: 0.45, to: 1.76 },
  door: { x: 2749.4, z: 861 },
  /** The wall that carries the banner and the canopy, from its right end to its left for somebody before it. */
  banner: [[2783.3, 847.6], [2748.3, 850.8]] as readonly [P2, P2],
  /** What is paved before the doors, up to the mall. */
  court: [[2748.6, 851], [2756, 857.6], [2787, 857.6], [2791, 864], [2786, 880], [2774, 896], [2760, 908], [2751, 901.4], [2756, 893.6], [2760.4, 885.4], [2762, 878], [2760.6, 871.4], [2749.6, 869.6]] as readonly P2[],
  palms: [[2776, 868], [2773.6, 876], [2770, 884], [2765.4, 891.4], [2760, 898], [2754, 904.6]] as readonly P2[],
} as const;
/** The height of the hall's roof over a point `z`. */
export const vaultAt = (z: number): number => { const { z: c, y, rz, ry } = LIED.vault; return z <= c ? y + ry : y + ry * Math.sqrt(Math.max(0, 1 - ((z - c) / rz) ** 2)); };

export const ARTS = {
  id: 'hero-unlv-flashlight', zone: 'UNLV',
  origin: { x: 3000, z: 528 }, site: { x0: 2912, x1: 3092, z0: 490, z1: 574 },
  ham: {
    way: 'way/129477697', top: 9.4, stage: { x0: 2950, x1: 2986, z0: 517.5, z1: 547, top: 14.8 },
    ring: [[2994.2, 509.7], [2996.3, 548.8], [2996.7, 554], [2957.3, 556], [2957.1, 551.2], [2945.2, 551.9], [2945.2, 553.8], [2947.8, 553.7], [2948.4, 565.9], [2917.7, 568.1], [2917, 555.6], [2935.4, 554.3], [2933.1, 516.5], [2932.4, 505.9], [2932.3, 502], [2947.5, 501.3], [2948, 509.8], [2948.3, 516.9], [2954.9, 516.7], [2954.7, 511.6]] as readonly P2[],
  },
  bayley: {
    way: 'way/129477687', top: 8.6, stage: { x0: 3053, x1: 3078, z0: 511.2, z1: 540, top: 16.4 },
    ring: [[3017.8, 512.6], [3019.7, 512.5], [3040.5, 511.1], [3046.5, 510.8], [3056.5, 510.5], [3056.3, 503], [3074.9, 496.4], [3076, 509], [3084.1, 508.7], [3085.9, 543.7], [3019.4, 547]] as readonly P2[],
  },
  plaza: [[2995.2, 507], [3017.6, 507], [3019.6, 549], [2997.4, 552.6]] as readonly P2[],
  light: { x: 3007.4, z: 530, fins: 24, high: 11.7 },
} as const;
/** The Flashlight standing on its lens: how far a fin reaches at each height, and how much further the three that make its switch do. */
export const FIN: readonly (readonly [number, number, number])[] = [
  [0.12, 1.7, 0], [0.7, 1.75, 0], [1.4, 1.71, 0], [1.75, 1.76, 0], [2.2, 1.62, 0], [2.6, 1.6, 0], [3.1, 1.42, 0], [3.8, 1.3, 0], [4.2, 1.28, 0.05], [4.45, 1.27, 0.36], [4.75, 1.27, 0.5], [5.05, 1.26, 0.3], [5.4, 1.26, 0.52], [5.8, 1.25, 0.5], [6.1, 1.25, 0.24],
  [6.4, 1.24, 0.02], [8.5, 1.18, 0], [9, 1.24, 0], [9.5, 1.45, 0], [9.9, 1.52, 0], [10.3, 1.42, 0], [10.7, 1.5, 0], [11.1, 1.55, 0], [11.45, 1.46, 0], [11.7, 1.3, 0],
];
