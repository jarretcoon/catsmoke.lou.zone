// Chinatown Plaza on Spring Mountain Road: where its houses, its gate and its statue stand, in world metres (x east, z south). Outlines from OpenStreetMap
// (© OpenStreetMap contributors, ODbL), a little simplified; the drive and the statue's bed from the USGS aerial (public domain); heights from photographs.
type P2 = readonly [number, number];

export const PLAZA = {
  id: 'valley-chinatown',
  zone: 'Chinatown Plaza',
  origin: { x: -2108, z: -1200 },
  site: { x0: -2216, x1: -1988, z0: -1272, z1: -1145 },
} as const;

/** The long house behind the car park, two storeys, a walk along the upper one; which of its sides look at the car park (from corner `n` to the next). */
export const MAIN: readonly P2[] = [[-2160.4, -1171.2], [-2123.7, -1172.3], [-2117.4, -1178.3], [-2096.3, -1178.7], [-2090.8, -1173.2], [-2053, -1174.1], [-2053, -1156.9], [-2087, -1156.1], [-2091.3, -1151.5], [-2121.8, -1150.3], [-2126.2, -1155.5], [-2160.4, -1154.3]];
export const MAIN_FRONTS = [0, 1, 2, 3, 4] as const;
/** The market's corner on the east side and the corner on the west side. */
export const EAST: readonly P2[] = [[-2052.6, -1150.6], [-2052.9, -1179], [-2042.6, -1190.4], [-2037.6, -1192.2], [-2012.7, -1193.4], [-2012.2, -1151]];
export const WEST: readonly P2[] = [[-2213.6, -1200.2], [-2186, -1200.9], [-2160.9, -1174.6], [-2160.6, -1149.3], [-2197.4, -1148.6], [-2212.6, -1163.3]];
/** The house of its own by the road. */
export const PAD = { x0: -2035.4, x1: -2013, z0: -1244, z1: -1214.6 } as const;
export const H = { low: 3.7, walk: 4.2, rail: 5.15, wall: 8.3, corner: 7.2, pad: 5.4 } as const;
/** How deep the walk is, and the open arcade under it. */
export const ARCADE = 2.7;

/** The gate over the drive: its middle, looking north at the road. */
export const GATE = { x: -2109.2, z: -1256.6, yaw: Math.PI, half: 11.4 } as const;
export const DRIVE = { x: -2108.4, wide: 7.4, z0: -1264, z1: -1199.5 } as const;
/** The strips of green on both sides of it, and the eight-sided bed with the statue. */
export const STRIPS = { off: 5.4, wide: 2.4, z0: -1247, z1: -1202 } as const;
export const STATUE = { x: -2107.4, z: -1191, r: 4.4 } as const;

/** Stairs up to the walk, one in each wing: along the front from x0 to x1 (up), at z. */
export const STAIRS = [{ x0: -2146.5, x1: -2141.2 }, { x0: -2066.5, x1: -2071.8 }] as const;
