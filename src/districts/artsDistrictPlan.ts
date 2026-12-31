// Where the city's own landmarks between the Strat and Charleston Boulevard stand, in world metres (x east, z south): the showgirls where Main Street leaves the
// Boulevard, and the Arts District's paintbrushes, murals and sign. Places from OpenStreetMap (© OpenStreetMap contributors, ODbL), the USGS aerial (public domain)
// and photographs; heights as the city, the makers and the papers give them.
import type { P2 } from './heroFaces.ts';

export interface Spot {
  readonly x: number;
  readonly z: number;
  /** Which way its front looks: 0 south, a quarter turn east. */
  readonly yaw: number;
}

/** The showgirls: 50 feet each, 1810 Las Vegas Boulevard South. The game's lanes take more of the corner than the real ones, so they stand 15 metres further up it. */
export const SIGN: Spot = { x: 1674.6, z: -3801.5, yaw: -0.253 };
export const GIRL_H = 15.24;
/** The concrete the games are painted on: the free corner between the two streets, its outline against the clock seen from above. */
export const DECK: readonly P2[] = [[1666.7, -3807], [1666.7, -3790], [1666.4, -3779.8], [1669.4, -3779.8], [1674.4, -3788.2], [1680.6, -3798.2], [1685.2, -3807]];
/** Just over the sidewalks round it (roadgen/consts.ts, CURB_H). */
export const DECK_Y = 0.18;
/** The roulette wheel on the ground and the strip of green felt before it, in the sign's frame: v is how far out in front of the sign. */
export const WHEEL = { v: 11, r: 3.5 } as const;
export const FELT = { v0: 15.1, v1: 21.4, half: 1.25 } as const;

/** The two paintbrushes, 45 feet, each leaning out over Charleston: where the foot stands, and which way it leans. */
export const BRUSHES: readonly { readonly x: number; readonly z: number; readonly to: P2 }[] = [
  { x: 1825.4, z: -4868.4, to: [0.75, -0.66] },
  { x: 2131.6, z: -4893.4, to: [0.35, 0.94] },
];
export const BRUSH = { long: 13.7, lean: 0.2, foot: 0.56, top: 0.4 } as const;

/** The Arts Factory's long front on Charleston (way/204670739), its outline, and the postcard's house at Main and Colorado (way/1343929433). */
export const FACTORY = { id: 'way/204670739', h: 7.4, ring: [[1787, -4926.5], [1815.7, -4911.6], [1821.1, -4921.9], [1829.9, -4917.3], [1816.9, -4892.7], [1768.3, -4892.4]] } as const;
export const POSTCARD = { id: 'way/1343929433', h: 7.6, ring: [[1753.8, -4537.2], [1733, -4538.1], [1732.6, -4528.2], [1713.6, -4529.1], [1715, -4560.5], [1754.7, -4558.8]] } as const;

/** The 18b sign with the city's first pair of showgirls, 26 feet, where 4th Street leaves the Boulevard. */
export const SIGN_18B: Spot = { x: 1966.6, z: -4356.6, yaw: -0.2 };
export const SMALL_GIRL_H = 7.9;
