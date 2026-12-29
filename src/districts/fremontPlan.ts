// The Fremont Street Experience on the true-size map: where the pedestrian mall is, and where a street crosses it. Plain data and geometry (no three.js).
//
// The mall's own frame: s runs east along the street from Main St, t across it (+ is south). The canopy's outline in OpenStreetMap
// (way/1428180251) is 422 m long in this frame, and the casinos' walls stand 11.5 to 13.5 m from the middle on both sides.
export const MALL = {
  o: [2388.5, -6290.9] as const,
  u: [0.8838, 0.4678] as const,
  v: [-0.4678, 0.8838] as const,
  length: 422,
  /** Half the canopy's width, and the walls' distance from the middle. */
  half: 13.5,
  north: -13.3,
  south: 11.6,
};

/** World [x, z] of a place on the mall. */
export function mallAt(s: number, t: number): [number, number] {
  return [MALL.o[0] + MALL.u[0] * s + MALL.v[0] * t, MALL.o[1] + MALL.u[1] * s + MALL.v[1] * t];
}

/** A world place as [s, t] on the mall. */
export function mallST(x: number, z: number): [number, number] {
  const dx = x - MALL.o[0];
  const dz = z - MALL.o[1];
  return [dx * MALL.u[0] + dz * MALL.u[1], dx * MALL.v[0] + dz * MALL.v[1]];
}

/** The yaw (0 = south) of someone on the mall who faces across it: toward the south wall (+1) or the north wall (-1). */
export function mallYaw(toSouth: 1 | -1): number {
  return Math.atan2(MALL.v[0] * toSouth, MALL.v[1] * toSouth);
}

/**
 * Casino Center Blvd crosses the mall, as it really does: the paving, the crowd's lanes and everything that stands on the mall stop either side of
 * it, from s0 to s1. (3rd St is a footway here and needs nothing.)
 */
export const CROSSING = { s0: 197, s1: 221 } as const;

/** Who stands on the mall's two walls, west to east: [from s, to s]. */
export const FRONTS = {
  goldenGate: { side: 1, s0: -8, s1: 33 },
  pioneer: { side: 1, s0: 38, s1: 81 },
  goldenNugget: { side: 1, s0: 108, s1: 198 },
  fourQueens: { side: 1, s0: 222, s1: 314 },
  theD: { side: 1, s0: 340, s1: 420 },
  circa: { side: -1, s0: 0, s1: 84 },
  binions: { side: -1, s0: 108, s1: 198 },
  fremont: { side: -1, s0: 224, s1: 314 },
  eastShops: { side: -1, s0: 340, s1: 430 },
} as const;
