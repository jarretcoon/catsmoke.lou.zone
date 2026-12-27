// The Mandalay Bay Convention Center at true size: OpenStreetMap's outline in the three heights the air photographs show, and where its fronts, its doors, the
// trucks' deck, the solar fields and the name go. World metres. How it looks: heroBayCenter.district.ts.
export type P = readonly [number, number];

export const CENTER = {
  id: 'hero-bay-center',
  zone: 'Mandalay Bay Convention Center',
  origin: { x: -330, z: 2900 },
  site: { x0: -600, x1: -58, z0: 2638, z1: 3164 },
} as const;
/** The building, and the piece of it the map draws once more. */
export const CENTER_IDS = ['way/116660354', 'way/1037220077'] as const;

// Round each block clockwise as seen on the map (positive in x, z): the wall from corner i to i + 1 is wall i.
/** The great halls on Russell Road. */
export const SOUTH: readonly P[] = [
  [-573.69, 2952.9], [-411.59, 2952.84], [-289.02, 2952.91], [-289.02, 2965.38], [-275.14, 2965.39], [-275.13, 2952.92], [-80.61, 2953.04], [-80.58, 2961.18],
  [-71.55, 2961.19], [-71.1, 3104.17], [-80.45, 3104.2], [-80.42, 3111.71], [-276.11, 3112.43], [-275.94, 3084.3], [-289.31, 3084.16], [-289.31, 3112.53],
  [-517.9, 3114.22], [-573.84, 2977.81],
];
/** The older halls behind the pools, with the front that looks over them. */
export const NORTH: readonly P[] = [
  [-573.69, 2952.9], [-573.38, 2902.8], [-593.83, 2903.14], [-593.8, 2892.73], [-582.1, 2892.72], [-582.23, 2767.9], [-536.05, 2767.84], [-536.03, 2773.98],
  [-494.1, 2773.23], [-494.61, 2645.2], [-384.75, 2644.99], [-383.27, 2732.78], [-392.8, 2733.26], [-393.08, 2741.28], [-374.84, 2741.34], [-374.63, 2768.47],
  [-392.83, 2768.63], [-393.06, 2777.78], [-383.38, 2777.82], [-383.03, 2833.79], [-369.93, 2847.12], [-341.72, 2846.48], [-334.41, 2838.38], [-324.62, 2833.11],
  [-313.53, 2831.49], [-302.33, 2833.41], [-292.73, 2839.08], [-285.55, 2846.29], [-267.49, 2846.17], [-263.68, 2849.4], [-263.58, 2854.77], [-267.88, 2859.27],
  [-340.62, 2859.16], [-340.62, 2863.71], [-337.03, 2866.99], [-337.01, 2872.77], [-341, 2876.45], [-341.27, 2904.1], [-366.51, 2901.71], [-368.37, 2898.8],
  [-373.23, 2895], [-379.13, 2894.24], [-384.92, 2896.13], [-389.83, 2901.71], [-390.12, 2904.17], [-403.51, 2901.7], [-402.38, 2925.1], [-411.53, 2925.42], [-411.59, 2952.84],
];
/** The low one in the court between them, where Shark Reef's door is. */
export const REEF: readonly P[] = [
  [-341.27, 2904.1], [-315.18, 2904.45], [-315.15, 2939.06], [-401.66, 2939.41], [-402.38, 2925.1], [-403.51, 2901.7], [-390.12, 2904.17], [-389.83, 2901.71],
  [-384.92, 2896.13], [-379.13, 2894.24], [-373.23, 2895], [-368.37, 2898.8], [-366.51, 2901.71],
];
export const HIGH = { south: 26, north: 20, reef: 11.4 } as const;

/** Walls by what is on them. South: the freeway's side, Russell Road's two, the Boulevard's. North: the front over the pools and the curve beside it. */
export const ON = { shared: 0, freeway: 16, russellWest: 15, russellEast: 11, boulevard: 8, notchSouth: 13, notchNorth: 3 } as const;
/** Stretches of the south halls' walls without piers: [wall, from x, to x]. */
export const BARE: readonly (readonly [number, number, number])[] = [
  [ON.russellWest, -500, -459], [ON.russellWest, -419, -366], [ON.russellEast, -264, -224], [ON.russellEast, -202, -164], [ON.russellEast, -130, -92], [ON.freeway, -567.5, -524],
];
export const BAY = { mid: 20, windows: [18, 19, 20, 21, 22, 23, 24, 25, 26, 27], doors: 36 } as const;
export const REEF_FRONT = 0;
/** REEF's walls that stand free (the others lean on NORTH). */
export const REEF_FREE: readonly number[] = [0, 1, 2];

/** Where the trucks unload: the deck on its columns, the stair up to it, the big doors behind it, and the trailers backed in under it. */
export const DECK = { x0: -443.5, x1: -401.5, z0: 3113.6, z1: 3143, y: 6.9, thick: 0.6 } as const;
/** The stair climbs along the deck's south edge from west to east; the deck's rail is open where it arrives. */
export const STAIR = { x: -427, z0: 3143, z1: 3144.7, rise: 0.23, run: 0.42, n: 30 } as const;
export const COLUMNS: readonly P[] = [-442.8, -432.6, -422.4, -412.2, -402.2].flatMap((x) => [3128.4, 3142.3].map((z): P => [x, z]));
export const UPPER_DOORS: readonly number[] = [-436, -426, -414.5];
export const TRAILERS: readonly number[] = [-437.6, -427.4, -417.2];
export const CRATES: readonly (readonly [number, number, number])[] = [
  [-440, 3118.5, 2], [-438.2, 3118.2, 1], [-440.6, 3121.4, 3], [-431, 3126, 1], [-428.8, 3126.4, 2], [-430, 3129, 1], [-419.6, 3121, 2], [-417.4, 3121.6, 1], [-419, 3124, 3], [-407, 3134, 2],
  [-404.8, 3133.2, 1], [-405.4, 3136.4, 2], [-407.6, 3119, 1], [-436, 3137, 1], [-434, 3137.6, 2], [-423.4, 3136, 1],
];

/** The solar fields on the roofs, [x0, x1, z0, z1, which roof]: rows of panels with white lanes between them. */
export const SOLAR: readonly (readonly [number, number, number, number, 'south' | 'north'])[] = [
  [-514, -388, 2985, 3104, 'south'], [-546, -388, 2959, 2982, 'south'], [-380, -296, 2959, 3104, 'south'], [-292, -272, 2972, 3078, 'south'], [-268, -88, 2959, 3104, 'south'],
  [-574, -502, 2782, 2888, 'north'], [-490, -400, 2652, 2768, 'north'], [-494, -414, 2784, 2944, 'north'], [-566, -502, 2894, 2944, 'north'], [-408, -376, 2852, 2888, 'north'],
];
/** One slab of panels, and the lane beside it. */
export const SLAB = { long: 19.2, deep: 12, lane: 1.3 } as const;

/** The asphalt of the trucks' yard, from the wall to Russell Road: the ramps and the drives run over it. */
export const YARD: readonly P[] = [[-517.5, 3114.6], [-290, 3112.8], [-290, 3178], [-300, 3180], [-380, 3188.5], [-440, 3191], [-505, 3191], [-508, 3160]];

/** The brown stone with the name at the corner of Russell Road, facing the crossing. */
export const MONUMENT = { x: -72.5, z: 3151.5, yaw: Math.PI / 4 } as const;
