// The private terminals on the Boulevard south of the Pinball Hall of Fame: Signature Aviation, the EJM hangar, and the terminal and hangar of NetJets, opened in
// October 2026. The map still has the building site (way/1125260326). What stands where on it, and how big, is after the architects' air photographs and the
// opening's figures (a terminal of 17,000 square feet, two hangars), measured against the runway, the tower and the old hangars behind: a few metres either way.
// World metres. How it looks: heroWestAir.district.ts.
export type P = readonly [number, number];
export interface Block {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

export const WEST_AIR = {
  id: 'hero-west-air',
  zone: 'Signature Aviation & NetJets',
  origin: { x: 120, z: 3430 },
  site: { x0: 14, x1: 226, z0: 3357, z1: 3528 },
} as const;
export const WEST_AIR_ID = 'way/1125260326';

export const SIGNATURE: Block = { x0: 128, x1: 146, z0: 3365, z1: 3394, h: 5.2 };
/** Its higher middle, over the doors. */
export const SIGNATURE_HIGH: Block = { x0: 126.4, x1: 141, z0: 3375, z1: 3387, h: 7.6 };
export const EJM: Block = { x0: 152, x1: 194, z0: 3403, z1: 3443, h: 12.4 };
export const EJM_LOW: Block = { x0: 144.5, x1: 152, z0: 3405, z1: 3443, h: 4.7 };
/** The NetJets terminal: one big tube with round shoulders, glass at both ends. */
export const TERMINAL: Block = { x0: 174, x1: 200, z0: 3451, z1: 3473, h: 10.8 };
export const ANNEX: Block = { x0: 181, x1: 203, z0: 3473, z1: 3482, h: 8.2 };
export const HANGAR: Block = { x0: 177, x1: 221, z0: 3482, z1: 3525, h: 12.8 };
/** How wide the hangar stands open to the ramp, about its middle. */
export const HANGAR_OPEN = 31;
/** The middles of the terminal's two doors (z), and how wide they are. */
export const DOOR = { west: 3465.6, east: 3461, wide: 3.4, high: 2.9 } as const;
/** The desk is a piece of a ring: its middle, how far out its front is, and how deep it is. Lou stands north of it. */
export const DESK = { x: 187, z: 3476, r: 6, deep: 0.75, from: 0.68, to: 2.46 } as const;
/** The armchairs in the lobby: where, and which way they look. */
export const CHAIRS: readonly (readonly [number, number, number])[] = [[179.4, 3455, 0], [182, 3457.6, -Math.PI / 2], [176.8, 3457.6, Math.PI / 2], [191.4, 3454.6, 0], [194, 3457.2, -Math.PI / 2], [188.8, 3457.2, Math.PI / 2]];
export const TABLES: readonly P[] = [[179.4, 3457.8], [191.4, 3457.4]];
export const BUILDINGS: readonly Block[] = [SIGNATURE, SIGNATURE_HIGH, EJM, EJM_LOW, TERMINAL, ANNEX, HANGAR];

const ring = ({ x0, x1, z0, z1 }: Block): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** The way through from the drive to the ramp, between the hangar and the terminal: its gate stands open. */
export const GATE: Block = { x0: 178, x1: 190, z0: 3443, z1: 3451, h: 0 };
/** Where the parked jets of the ramp leave room: the buildings, and what the hangar's own jet needs to roll out. */
export const KEEP_CLEAR: readonly (readonly P[])[] = [...BUILDINGS.map(ring), ring({ x0: 221, x1: 262, z0: 3488, z1: 3519, h: 0 }), ring({ x0: 200, x1: 212, z0: 3452, z1: 3472, h: 0 })];
export const FENCED_OUT: readonly (readonly P[])[] = [...BUILDINGS.map(ring), ring(GATE)];
/** The jet in the hangar, its nose to the ramp. */
export const JET = { x: 199, z: 3503.5, yaw: Math.PI / 2, scale: 1, paint: 3 } as const;

/** The airport's fence runs behind the terminals now, not along the Boulevard: from the old hangar in the south up between the buildings, then along the
 *  Pinball Hall of Fame's side to the sidewalk. In place of the corners of the site's own outline. */
const BEHIND: readonly P[] = [[203.81, 3527], [200, 3520], [190, 3490], [187, 3470], [186, 3447], [170, 3420], [160, 3403.5], [142, 3393.5], [137, 3380], [137, 3365.5], [137, 3358.8], [15.2, 3359.6]];
export function fieldLine(boundary: readonly (readonly [number, number])[]): [number, number][] {
  const site = (p: readonly [number, number]): boolean => p[0] > 15 && p[0] < 202 && p[1] > 3364 && p[1] < 3465;
  const first = boundary.findIndex(site);
  if (first < 0) return boundary.map(([x, z]) => [x, z]);
  const kept = boundary.filter((p) => !site(p));
  const south = boundary[(first + boundary.length - 1) % boundary.length][1] > 3500;
  const line = south ? BEHIND : [...BEHIND].reverse();
  return [...kept.slice(0, first), ...line, ...kept.slice(first)].map(([x, z]) => [x, z]);
}

// ---- the ground
/** Asphalt: the two car parks, the drive to the terminal and its forecourt. The old road's stub from the Boulevard (z 3459) runs onto it. */
export const ASPHALT: readonly P[] = [
  [17.5, 3360.4], [124, 3359.6], [124, 3397.5], [142.5, 3397.5], [142.5, 3444.5], [190, 3444.5], [190, 3450.4], [172, 3450.4], [172, 3483], [148, 3483], [148, 3464.4], [17.5, 3464.4],
];
/** Pale concrete at the doors. */
export const WALKS: readonly (readonly P[])[] = [
  [[121.5, 3363], [128, 3363], [128, 3396.5], [121.5, 3396.5]],
  [[163.5, 3461], [174.6, 3461], [174.6, 3470.2], [163.5, 3470.2]],
];
/** The ramp's concrete, on from the old apron up to the new buildings (airportField.ts lays it with the aprons). */
export const RAMP: readonly P[] = [[146, 3359.5], [203.9, 3358.2], [205.65, 3412.15], [201.49, 3457.26], [201.7, 3464.7], [203.7, 3530], [176, 3530], [176, 3481], [199, 3481], [199, 3451], [190, 3451], [190, 3443], [152, 3443], [152, 3398], [146, 3398]];
/** Desert beds: x from, x to, z from, z to. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [
  [18.5, 22, 3362, 3385], [18.5, 22, 3397.4, 3452.5], [26, 30, 3373.4, 3384.6], [112, 116, 3373.4, 3384.6], [26, 121, 3397.4, 3400.6], [26, 30, 3413.4, 3424.6], [122, 126, 3413.4, 3424.6],
  [30, 121, 3438, 3441], [138.4, 144.2, 3405, 3443], [150, 154.4, 3466, 3482.4], [166.5, 173.6, 3452, 3460.4], [165, 176.6, 3484, 3523],
];
/** Rows of stalls: x from, x to, the z their noses reach, and which way they lie from it. */
export const STALL = { w: 2.75, d: 5.2 } as const;
export const ROWS: readonly (readonly [number, number, number, 1 | -1])[] = [
  [30.5, 111.5, 3361.4, 1], [30.5, 111.5, 3379, -1], [30.5, 111.5, 3379, 1], [30.5, 111.5, 3396.8, -1],
  [30.5, 121.5, 3401.2, 1], [30.5, 121.5, 3419, -1], [30.5, 121.5, 3419, 1], [30.5, 121.5, 3437.4, -1], [44, 121, 3464, -1],
];
/** The white sun roofs over the owners' cars: x from, x to, z from, z to. */
export const SHADES: readonly (readonly [number, number, number, number])[] = [[32, 58, 3413.4, 3424.6], [63, 89, 3413.4, 3424.6], [94, 120, 3413.4, 3424.6], [32, 58, 3431.6, 3437.6], [63, 89, 3431.6, 3437.6], [94, 120, 3431.6, 3437.6]];
export const LAMPS: readonly P[] = [[28, 3379], [71, 3399], [114, 3379], [28, 3419], [124, 3419], [73, 3439.5], [140, 3462.4], [152.2, 3480.6]];
/** The three flags before the terminal. */
export const FLAGS: readonly P[] = [[152.2, 3467.6], [152.2, 3471], [152.2, 3474.4]];
/** The iron fence round the owners' cars, open where the drive goes in. */
export const IRON: readonly (readonly P[])[] = [[[120.4, 3399], [26.4, 3399], [22.8, 3401], [22.8, 3452]], [[126.6, 3399], [142, 3403.4]]];
/** The gate house on the way to the ramp. */
export const GATEHOUSE: Block = { x0: 167.4, x1: 170, z0: 3443.3, z1: 3445.3, h: 2.9 };
export const BOLLARDS: readonly P[] = [[164.4, 3486], [164.4, 3489.2], [164.4, 3492.4], [164.4, 3495.6], [163, 3462], [163, 3469.4]];
export const PALMS: readonly (readonly [number, number, number])[] = [
  [20.2, 3366, 8.5], [20.2, 3380, 9.2], [20.2, 3410, 8.2], [20.2, 3430, 9], [141.4, 3410, 5.4], [141.4, 3417.5, 5.8], [141.4, 3425, 5.2], [141.4, 3432.5, 5.9], [141.4, 3440, 5.5],
  [170, 3456, 5.6], [168.6, 3488, 5.7], [168.6, 3497, 6.2], [168.6, 3506, 5.6], [168.6, 3515, 6.1],
];
/** Where somebody stands or walks. */
export const PEOPLE: readonly { readonly pts: readonly P[]; readonly prop: 'none' | 'bag' }[] = [
  { pts: [[124.6, 3392], [124.6, 3368]], prop: 'bag' },
  { pts: [[164.4, 3465], [172.4, 3465.6]], prop: 'bag' },
  { pts: [[184.4, 3464], [193.6, 3460.6]], prop: 'none' },
  { pts: [[205, 3461], [222, 3459]], prop: 'bag' },
  { pts: [[183.4, 3518], [183.4, 3490]], prop: 'none' },
];
/** She keeps the desk. */
export const KEEPER: P = [187, 3471.6];
