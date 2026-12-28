// Las Vegas Harley-Davidson, the first big store of the Strip, across from the Welcome sign: the gray hall, the glass front under its three roofs, the Recharge Zone in stripes, the
// letters along the walk and the shield on two poles. Outlines are the map's; heights and signs after photographs. World metres.
import type { CarKind } from '../world/props.ts';
import type { P2 } from './heroFaces.ts';

export const HARLEY = {
  id: 'hero-harley', zone: 'Las Vegas Harley-Davidson', origin: { x: 85, z: 3528 }, site: { x0: 11, x1: 136, z0: 3482, z1: 3572 },
  ways: ['way/674358786', 'way/816094564'],
  /** The store. Its west side steps back behind the pillars of the entrance (the map draws the roofs there). */
  store: [[70.1, 3488.1], [132.5, 3487.7], [132.5, 3494.7], [132.7, 3517], [129, 3517], [129.2, 3542.9], [84.5, 3543.2], [84.5, 3544.5], [73.4, 3544.5], [73.4, 3513.5], [70.3, 3513.5]] as readonly P2[], top: 10.2,
  zoneHall: [[73.8, 3544.5], [84.5, 3544.5], [84.5, 3543.2], [129.2, 3542.9], [132.3, 3542.8], [132.5, 3569.1], [74, 3569.6]] as readonly P2[], zoneTop: 9.3,
  /** The glass front: its middle, half its width, and how far its pillars stand out. */
  front: { x: 73.4, z: 3529, half: 15.5, pillars: 4.6 },
  /** The gray wall with the badge, and the striped one. */
  wall: { x: 70.2, z: 3500.8, half: 12.7 }, stripes: { x: 73.9, z: 3557, half: 12.5 },
  /** The letters along the walk: their middle, how long and how tall. */
  letters: { x: 18.4, z: 3521, long: 38, tall: 1.95, deep: 0.62 },
  sign: { x: 21.6, z: 3549.5, apart: 2.3, y: 9.6, wide: 8 },
  flags: [[66.6, 3548.6], [66.6, 3554.6]] as readonly P2[],
} as const;

export interface Bike { readonly kind: CarKind; readonly color: number; readonly x: number; readonly z: number; readonly yaw: number; readonly rope?: readonly [number, number] }
const PAINT = [0x15161a, 0x8e1219, 0xd8d9d6, 0xe2661a, 0x1c2f6b, 0x15161a, 0x5b6068, 0xb3141c, 0x23402f, 0x15161a, 0xc9a24a] as const;
/** The row by the gray wall, noses out, and the two on show under the roof. Lou may take any of them. */
export const BIKES: readonly Bike[] = [
  ...PAINT.map((color, i): Bike => ({ kind: 'moto', color, x: 65.6, z: 3490.4 + i * 2, yaw: -Math.PI / 2 + 0.3 })),
  { kind: 'moto', color: 0xe2661a, x: 70.4, z: 3518.4, yaw: -Math.PI / 2 - 0.45, rope: [3.5, 2.2] },
  { kind: 'moto', color: 0x8e1219, x: 70.4, z: 3523.6, yaw: -Math.PI / 2 + 0.45, rope: [3.5, 2.2] },
];
/** Fan palms by the door, date palms along the walk: x, z, height. */
export const PALMS: readonly (readonly [number, number, number, 'fan' | 'date'])[] = [
  [66.2, 3536.8, 10.5, 'fan'], [66.9, 3539.6, 11.6, 'fan'], [65.6, 3542.4, 9.4, 'date'], [21.8, 3488.6, 8.4, 'date'], [22, 3498, 9, 'date'], [21.8, 3508, 8.2, 'date'], [22, 3536, 8.8, 'date'], [21.8, 3560, 9.2, 'date'], [21.8, 3566, 8, 'date'],
];
