// The numbers of the Aztec Inn (heroAztecInn.district.ts): the outlines are the map's own (relation/6138874 has two: the motel's wing and the casino), the
// heights from photographs of 2016 to 2025. World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 1470, z: -3462 } as const;
export const SITE = { x0: 1412, x1: 1514, z0: -3487, z1: -3440 } as const;

/** The motel behind, two floors of rooms round two sides of its car park. */
export const MOTEL: readonly P[] = [[1416.61, -3485.1], [1425.75, -3484.41], [1424, -3455.26], [1476.62, -3451.92], [1476.37, -3448.76], [1483.43, -3448.21], [1483.02, -3442.52], [1414.51, -3446.91]];
/** The casino at the corner. */
export const CASINO_RING: readonly P[] = [
  [1488.01, -3479.18], [1491.32, -3480.65], [1492.53, -3478.9], [1495.61, -3478.33], [1498.54, -3476.79], [1500.58, -3474.37], [1501.64, -3471.61], [1501.76, -3468.81], [1501.12, -3466.38], [1499.95, -3464.64],
  [1500.97, -3462.66], [1490.99, -3457.39], [1490.2, -3441.99], [1483.17, -3442.52], [1483.63, -3448.44], [1476.73, -3449.06], [1477.99, -3471.48], [1471.91, -3471.84], [1472.48, -3480.15],
];

/** A round front: its middle and radius, from which angle to which it is wall, and where it is open (degrees; 0 is east, below nothing is north). */
export interface Round {
  readonly x: number;
  readonly z: number;
  readonly r: number;
  readonly wall: readonly [number, number];
  readonly open: readonly [number, number];
  /** The steps of its frame: how many, how wide each, how much further back. */
  readonly steps: { readonly n: number; readonly wide: number; readonly deep: number };
  /** The top of the frame, and of the wall. */
  readonly frame: number;
  readonly top: number;
}
/** The drum on the corner, and the small one round the second doors. */
export const DRUM: Round = { x: 1492.5, z: -3469.6, r: 9.25, wall: [33.7, -90], open: [24, -70], steps: { n: 4, wide: 0.2, deep: 0.15 }, frame: 4.6, top: 7.6 };
export const BAY: Round = { x: 1486.52, z: -3456.03, r: 6.26, wall: [47.9, -22.7], open: [36, -10], steps: { n: 4, wide: 0.16, deep: 0.13 }, frame: 4.4, top: 7.3 };

export const rad = (d: number): number => (d * Math.PI) / 180;
export const onRound = (r: Round, a: number, dr = 0): P => [r.x + Math.cos(rad(a)) * (r.r + dr), r.z + Math.sin(rad(a)) * (r.r + dr)];
/** The shop windows of the drum stand this far behind its face; the teal pillars before them, by their angles. */
export const BACK = 0.95;
export const PILLARS: readonly number[] = [2, -22, -46];
/** The porch behind the two middle bays: its back wall and its two ends. */
export const PORCH = { x: 1496.9, z0: -3475.57, z1: -3469.3, h: 2.95 } as const;

const arc = (r: Round, a0: number, a1: number, dr: number, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => onRound(r, a0 + ((a1 - a0) * i) / n, dr));
/** The casino at the height of Lou: the porch and the windows cut out of the drum. From the north-west corner, with the clock. */
export const HOUSE: readonly P[] = [
  [1472.48, -3480.15], [1488.01, -3479.18], [1491.32, -3480.65],
  ...arc(DRUM, -90, -70, 0, 3), ...arc(DRUM, -70, -46, -BACK, 4), [PORCH.x, PORCH.z0], [PORCH.x, PORCH.z1], ...arc(DRUM, 2, 24, -BACK, 4), ...arc(DRUM, 24, 33.7, 0, 2),
  [1490.99, -3457.39], [1490.2, -3441.99], [1483.17, -3442.52], [1483.63, -3448.44], [1476.73, -3449.06], [1477.99, -3471.48], [1471.91, -3471.84],
];
/** The two ends of the small round front, solid beside its doors. */
export const BAY_ENDS: readonly (readonly P[])[] = [
  [[1490.68, -3451.36], [1490.74, -3452.42], ...arc(BAY, 36, 47.9, 0, 2)],
  [[1490.98, -3457.05], [1491.02, -3457.45], ...arc(BAY, -22.7, -10, 0, 2)],
];

/** The tall middle with its straight parapet; its south-east side hangs over the wall below. */
export const TALL: readonly P[] = [[1478.05, -3472.5], [1491.32, -3480.65], [1500.97, -3462.66], [1490.99, -3457.39], [1487.5, -3455.5], [1487.5, -3448.1], [1483.63, -3448.44], [1476.73, -3449.06]];
export const HIGH = { tall: 9.4, south: 7.6, low: 4.9, under: 5.2, coping: 0.35 } as const;
/** The thick blank panel on the south wall, where a sign once was. */
export const PANEL = { z0: -3447.1, z1: -3442.05, y0: 5, y1: 8.9, out: 0.35 } as const;

/** The stall with the sunglasses: its niche in the wall and the blue tent before it. */
export const STALL = { z0: -3450.7, z1: -3447.7, x: 1490.55, h: 2.35, tent: { x0: 1491.3, x1: 1494.1, z0: -3450.9, z1: -3447.9 }, seller: [1491.35, -3449.3] as P, stand: [1494.6, -3449.3] as P } as const;

export const WING = { eaves: 5.7, floors: [0, 2.85] as readonly number[], deep: 1.5, bay: 4.2 } as const;

/** Rocks and gravel along the walls: x, z, size. */
export const ROCKS: readonly (readonly [number, number, number])[] = [
  [1498.3, -3462.6, 0.85], [1500.6, -3463.7, 0.6], [1501.7, -3464.4, 0.75], [1495, -3460.6, 0.7], [1493.2, -3459.6, 0.5], [1491.6, -3446.6, 0.7], [1491.5, -3443.6, 0.6], [1497, -3479.9, 0.7], [1494.4, -3481, 0.6],
];
/** Fan palms before the walls: x, z, height. */
export const PALMS: readonly (readonly [number, number, number])[] = [[1498.6, -3461.4, 9.5], [1503.2, -3464.6, 11], [1493.2, -3445.4, 8.6], [1499.4, -3479.4, 10]];
/** People: x, z, the way they look. */
export const WAITING: readonly (readonly [number, number, number])[] = [[1503.4, -3470.4, -1.4], [1504.3, -3471.3, 0.9], [1499.6, -3466.2 + 1.2, 1.1], [1502.6, -3476.4, 2.2], [1494.3, -3455.8, 1.5], [1495.2, -3448, -1.6]];
