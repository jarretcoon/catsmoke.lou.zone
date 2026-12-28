// The Shelby Heritage Center at 6405 Ensworth Street, across Sunset Road from Town Square: the white ribbed hall with the navy stripes, the black glass offices before it, the
// court with its palms and pylons, and the exhibition Lou can walk into and drive out of. Its outline is the map's (way/172591730); the rest is after photographs. World metres.
import type { CarKind } from '../world/props.ts';
export interface Block { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number; readonly h: number }
export const SHELBY = { id: 'hero-shelby', zone: 'Shelby Heritage Center', origin: { x: -600, z: 4770 }, site: { x0: -665, x1: -528, z0: 4711.5, z1: 4844 } } as const;
export const SHELBY_ID = 'way/172591730';
/** The whole hall; the black glass offices before its west wall; the exhibition in its north-west corner, inside the walls; how high its ceiling hangs. */
export const HALL: Block = { x0: -633.3, x1: -535.8, z0: 4715, z1: 4835.4, h: 9 };
export const OFFICES: Block = { x0: -647.3, x1: -633.3, z0: 4736.6, z1: 4773.7, h: 4.8 };
export const SHOW: Block = { x0: -632.9, x1: -588, z0: 4715.4, z1: 4756, h: 7.4 };
/** The glass front in the west wall, and the opening in its middle: wide enough for a car. */
export const FRONT = { z: 4726, wide: 13.6, high: 3.5, open: 4.6 } as const;
/** The wall's foot of gray block, and the dark ribbed belt over it. */
export const FOOT = { block: 1.95, belt: 2.4 } as const;

/** A car on show; `rope` is the space roped off round it, along the car and across. */
export interface Exhibit { readonly kind: CarKind; readonly color: number; readonly x: number; readonly z: number; readonly yaw: number; readonly rope?: readonly [number, number] }
const ROW = [0x1b4f9c, 0x2f6fb8, 0x1d57a8, 0xb5121b, 0xa9afb6, 0x163c2c, 0x9a1016, 0x17181b];
export const EXHIBITS: readonly Exhibit[] = [
  ...ROW.map((color, i): Exhibit => ({ kind: 'cobra', color, x: -624.6 + i * 4.4, z: 4719.6, yaw: -0.42 })),
  { kind: 'gt40', color: 0xb5121b, x: -611.5, z: 4730.6, yaw: -1.66, rope: [6.6, 4.2] },
  { kind: 'gt40', color: 0x7db6dc, x: -598.6, z: 4732.4, yaw: -1.2, rope: [6.6, 4.2] },
  { kind: 'gt500', color: 0x14284f, x: -613, z: 4739.4, yaw: -1.9 },
  { kind: 'gt500', color: 0x8d9298, x: -599, z: 4741.4, yaw: -1.72 },
  { kind: 'gt500', color: 0x16171a, x: -593.6, z: 4750.6, yaw: Math.PI + 0.5 },
  { kind: 'cobra', color: 0x1b4f9c, x: -599.6, z: 4751.4, yaw: Math.PI + 0.42 },
  { kind: 'cobra', color: 0xb5121b, x: -604.4, z: 4751.4, yaw: Math.PI + 0.42 },
  // the court
  { kind: 'gt500', color: 0x8e1219, x: -652.4, z: 4722.4, yaw: -1.25 },
  { kind: 'gt500', color: 0x1a3f8f, x: -652, z: 4731.4, yaw: -1.85 },
];
export const COUNTER = { x0: -629.6, x1: -623.2, z: 4748.6 } as const;
/** The tall pylons in the court: x, z, colour, words. */
export const PYLONS: readonly (readonly [number, number, string, string])[] = [[-659.6, 4716.6, '#15171b', 'SHELBY GT/SC'], [-637.4, 4717.4, '#1d3f8c', 'F-SERIES'], [-637.6, 4734.4, '#b3161f', 'SUPER SNAKE'], [-658.6, 4736.4, '#15171b', 'SUPER SNAKE']];
export const PALMS: readonly (readonly [number, number, number])[] = [[-657, 4714.8, 10.4], [-654.6, 4716.4, 11.6], [-651.4, 4715, 9.6], [-642.6, 4716.2, 10.8], [-639.6, 4714.4, 11.8], [-650.4, 4779, 10.2], [-650.2, 4794, 11.2], [-650.6, 4809, 9.8]];
export const FLAG = [-651, 4738.4] as const;
/** Beds with low plants: before the offices, under the palms. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [[-659, -649.6, 4713.2, 4717.8], [-644.4, -638.2, 4713.2, 4717.6], [-652.4, -648.4, 4737.4, 4772], [-652, -648.6, 4777, 4812]];
/** The court's concrete, and the asphalt round the hall. */
export const COURT: readonly (readonly [number, number])[] = [[-664.6, 4712.2], [-633.3, 4712.2], [-633.3, 4736.6], [-647.3, 4736.6], [-647.3, 4775.5], [-664.6, 4775.5]];
export const YARDS: readonly (readonly [number, number, number, number])[] = [[-664.6, -633.3, 4775.5, 4842.6], [-633.3, -535.8, 4835.4, 4842.6], [-535.8, -528.6, 4712.2, 4842.6]];
/** Who is in the hall: the paths they walk and what they hold. */
export const PEOPLE: readonly { readonly pts: readonly (readonly [number, number])[]; readonly prop: 'camera' | 'none' | 'bag' }[] = [
  { pts: [[-620, 4726], [-606, 4725.6]], prop: 'camera' }, { pts: [[-618.6, 4744.6], [-604, 4746.2]], prop: 'none' }, { pts: [[-592.4, 4726.4], [-592.2, 4738.6]], prop: 'camera' }, { pts: [[-656, 4726.6], [-643, 4726.2]], prop: 'bag' },
];
