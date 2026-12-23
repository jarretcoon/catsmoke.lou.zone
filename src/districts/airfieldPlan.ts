// The airfield by the Welcome sign, as plain numbers in world metres (x = east, z = south; FRAMES.md): the fence, the ground the map
// shapes don't give, and where the aircraft stand. Positions are read off USGS aerials; the fence follows the map's apron edges on the
// ramp and the Boulevard's and Sunset Road's sides south of it. No three.js here, so the tests read the same numbers.

export type Pt = readonly [number, number];

/** The airport fence, one closed loop. Everything an aircraft stands on is inside it. */
export const FENCE: readonly Pt[] = [
  // the north end of the jet ramp, by the sign
  [100, 3630], [78, 3633], [47, 3653], [18, 3673], [20.5, 3800], [22, 3821],
  // behind the Signature terminal (the public drive and car park stay outside)
  [114, 3819], [133, 3818], [140, 3822], [154, 3829], [165, 3836], [173, 3843], [179, 3850], [186, 3856], [193, 3860],
  // round the helicopter pads, outside the office
  [175, 3865], [160, 3880], [148, 3911], [119, 3968], [105, 3968], [105, 4022], [80, 4024], [26, 4024], [24, 4145],
  // down the Boulevard, round the corner and along Sunset Road
  [24, 4660], [27, 4695], [40, 4730], [75, 4766], [150, 4790], [227, 4806], [600, 4806], [1150, 4806],
  // the far side and the north edge, outside the hangars' ramp
  [1150, 3000], [900, 3000], [582, 3029], [534, 3006], [465, 3147], [402, 3116], [390, 3115], [389, 3158], [356, 3196],
  [340, 3198], [286, 3195], [287, 3246], [235, 3247], [235, 3410], [205, 3412], [201, 3457], [203, 3588], [236, 3588], [235, 3630],
];
/** The chain link, and the barbed wire on top of it. */
export const FENCE_H = 3;
export const FENCE_TOP = 3.55;
/** How high the fence stops anyone: above anything Lou is thrown or jumps to, and any car. */
export const FENCE_STOP = 6;

/** Dark asphalt over the south part of the jet ramp (north of it the ramp is concrete). */
export const DARK_APRON: readonly Pt[] = [[19, 3712], [263, 3712], [212, 3822], [193, 3858], [173, 3843], [154, 3829], [133, 3818], [22, 3819]];
/** The Signature terminal's car park, under its drives. */
export const CAR_PARK: readonly Pt[] = [[44, 3826], [112, 3826], [112, 3955], [44, 3955]];
/** The vacant gravel lots between the Boulevard and the hangars. */
export const LOTS: ReadonlyArray<readonly Pt[]> = [
  [[15, 3080], [100, 3080], [100, 3188], [15, 3188]],
  [[22, 3215], [118, 3215], [118, 3318], [22, 3318]],
  [[18, 3358], [200, 3358], [200, 3468], [18, 3468]],
];

/** Parked business jets: [x, z, heading] with the heading as a model's rotation.y (nose along (sin, cos): PI / 2 is east). */
const E = Math.PI / 2;
export const JETS: ReadonlyArray<readonly [number, number, number]> = [
  // the row along the Boulevard
  [41, 3699, E], [43, 3724, E], [43, 3749, E], [44, 3774, E], [44, 3798, E],
  // further out on the ramp
  [98, 3798, E], [147, 3736, -E], [147, 3775, -E], [148, 3798, -E], [186, 3776, E], [145, 3683, Math.PI], [144, 3650, 0],
  // the ramp behind the hangars
  [217, 3440, E], [216, 3466, E], [216, 3491, E], [217, 3512, E], [221, 3533, E], [221, 3555, E], [275, 3395, 0], [252, 3398, 0],
  [310, 3465, Math.PI], [320, 3214, Math.PI], [347, 3215, Math.PI], [368, 3214, Math.PI], [250, 3285, E], [355, 3272, -E], [316, 3254, 0], [333, 3254, 0],
];

/** Whether (x, z) is inside the loop. */
export function inside(loop: readonly Pt[], x: number, z: number): boolean {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, az] = loop[i];
    const [bx, bz] = loop[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

/** The fence's stretches, closed. */
export const fenceRuns = (): Array<[Pt, Pt]> => FENCE.map((a, i): [Pt, Pt] => [a, FENCE[(i + 1) % FENCE.length]]);

/** The solid boxes along the fence: one for a stretch that runs north-south or east-west, short ones stepping along a slanted stretch. */
export function fenceBoxes(): Array<{ minX: number; maxX: number; minZ: number; maxZ: number; line: [number, number, number, number] }> {
  const half = 0.2;
  return fenceRuns().flatMap(([[ax, az], [bx, bz]]) => {
    const slant = Math.min(Math.abs(bx - ax), Math.abs(bz - az));
    const n = slant <= 0.5 ? 1 : Math.ceil(Math.hypot(bx - ax, bz - az) / 1.2);
    return Array.from({ length: n }, (_, k) => {
      const x0 = ax + ((bx - ax) * k) / n;
      const x1 = ax + ((bx - ax) * (k + 1)) / n;
      const z0 = az + ((bz - az) * k) / n;
      const z1 = az + ((bz - az) * (k + 1)) / n;
      return { minX: Math.min(x0, x1) - half, maxX: Math.max(x0, x1) + half, minZ: Math.min(z0, z1) - half, maxZ: Math.max(z0, z1) + half, line: [x0, z0, x1, z1] };
    });
  });
}
