// Four wedding chapels on Las Vegas Boulevard between the Strat and Fremont Street, in numbers: where each stands, which way it looks, which outlines of
// the map it replaces, and where one walks in. Outlines are OpenStreetMap's; the rest is read off photographs. World metres.
// heroGraceland.ts, heroLittleWhite.ts, heroBliss.ts and heroFlowers.ts draw them, checks/unit/chapels.test.mjs checks them.

export type P = readonly [number, number];

/** A front: `u` runs to the right of somebody who looks at it from the street, `v` towards them, `yaw` is the way it looks. */
export interface Front {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  /** Its width. */
  readonly w: number;
}

/** The front between its left and its right corner, as seen from the street. */
export function front(l: P, r: P): Front {
  const w = Math.hypot(r[0] - l[0], r[1] - l[1]);
  return { x: (l[0] + r[0]) / 2, z: (l[1] + r[1]) / 2, yaw: Math.atan2(l[1] - r[1], r[0] - l[0]), w };
}
/** Where a point of a front is on the map. */
export const on = (f: Front, u: number, v: number): P => [f.x + u * Math.cos(f.yaw) + v * Math.sin(f.yaw), f.z - u * Math.sin(f.yaw) + v * Math.cos(f.yaw)];

export interface Chapel {
  readonly id: string;
  readonly zone: string;
  /** The name on its menu: the map's own, so what Lou bought there is still from there. */
  readonly name: string;
  /** The outlines of the map that are drawn here, the chapel's own first. */
  readonly ways: readonly string[];
  readonly origin: { readonly x: number; readonly z: number };
  readonly site: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  /** Where one is served, and the way from the sidewalk to it. */
  readonly door: P;
  readonly way: readonly P[];
  /** The poles, piers, tubs and trunks that stand on the ground, each with its reach. */
  readonly things: readonly (readonly [string, P, number])[];
}

// ---- Graceland Wedding Chapel, 619 S Las Vegas Boulevard
export const GRACE = front([2514.45, -5310.51], [2508.2, -5298.97]);
/** The steep house with the porch, the river-stone tower beside it, the low blue-roofed wing; and the board on its pole. */
export const GRACE_HOUSE = { u: -4.1, w: 4.8, v: -0.7, d: 16, eaves: 3.3, rise: 2.9 } as const;
export const GRACE_PORCH = { u: -4.35, w: 2.7, v: 1.05, eaves: 2.85, rise: 1.8 } as const;
export const GRACE_TOWER = { u: -0.85, v: -1.05, half: 0.85, top: 7 } as const;
export const GRACE_WING = { u0: 0, u1: 6.4, v: -1.9, back: -16.5, eaves: 2.75, top: 4.5 } as const;
export const GRACE_POLE = { u: -7.9, v: -0.35, r: 0.2 } as const;
export const GRACE_GAZEBO = { u: 5.35, v: -0.3, r: 1.1 } as const;
export const GRACE_TREE = { u: 1.55, v: -0.55 } as const;
export const GRACE_FENCE = { u0: -13.4, u1: -8.35, v: -1.1 } as const;

// ---- A Little White Wedding Chapel, 1301 S Las Vegas Boulevard: the chapel looks due west, the street runs past it at an angle
export const LITTLE = front([2076.4, -4474.6], [2076.4, -4462.8]);
export const LITTLE_PORCH = { u: 3.3, w: 3.3, v: 3.2, eaves: 2.75, rise: 1.7 } as const;
/** The Tunnel of Love: from its mouth on the side street (north) down to the bend and out to the Boulevard (west). `half`: half its width. */
export const TUNNEL = { north: { x: 2094.35, z: -4490.3, half: 3.45 }, west: { z: -4478.8, half: 2.75 }, eaves: 3, rise: 1.6 } as const;
/** Its west end is cut along the street. */
export const EXIT = front([2075.7, -4481.55], [2073.4, -4476.05]);
export const LITTLE_POLE: P = [2071.95, -4473.6];
/** The iron fence, 2.4 m off the curb, with the gate to the porch open; and round the rose garden north of the exit. */
export const LITTLE_FENCES: readonly (readonly P[])[] = [
  [[2072.7, -4475.6], [2070.8, -4474.35], [2068.1, -4468.85], [2066.85, -4466.75]],
  [[2065.3, -4464.05], [2063.6, -4461.2], [2074.6, -4461.2]],
  [[2075.6, -4482.6], [2075.5, -4484.6], [2078.3, -4491.4], [2089.9, -4491.2]],
];
export const LITTLE_WINDOW: P = [2083.4, -4474.75];
export const WITH_LOVE: P = [2088.3, -4509.8];

// ---- Bliss Wedding Chapel, 827 S Las Vegas Boulevard: its court lies to the south, a gable looks at the Boulevard
export const BLISS = front([2360.8, -4996.2], [2367.3, -4998]);
export const BLISS_WEST = front([2352.9, -5004.3], [2354.3, -4999.2]);
export const BLISS_STREET = front([2361.2, -5019.9], [2352.9, -5004.3]);
/** The ridge runs along the court from the west gable; the big gable and the portico stand out from it. */
export const BLISS_HALL = { u0: -8.83, u1: 12, v0: -4.45, v1: -10, eaves: 3.3, rise: 3.3 } as const;
export const BLISS_GABLE = { u: 0, w: 6.74, eaves: 3.7, rise: 4 } as const;
export const BLISS_PORTICO = { u: 7.83, w: 3.7, v: 1.1, wall: -2.35, eaves: 3.4, rise: 2.9 } as const;
export const BLISS_POLE = { u: 5, v: 1.7 } as const;

// ---- Chapel of the Flowers, 1717 S Las Vegas Boulevard: the tiled wing along the street, the courtyard behind it
export const FLOWERS = front([1809.1, -3975.5], [1802.6, -3962.6]);
export const FLOWERS_WING = { depth: 5.9, eaves: 3, rise: 3.5, bays: 7 } as const;
/** The arcade that runs back from the court, its gabled porch towards the street; in the street front's own u and v. */
export const FLOWERS_ARCADE = { u: -3.35, w: 5.2, v: -33.8, end: -88, eaves: 3.4, rise: 1.9, porch: 2.6 } as const;
export const FLOWERS_SIGN = { u: 19.2, v: -1.4 } as const;
/** The planted island between the two drives, inside its curb. */
export const FLOWERS_ISLAND: readonly P[] = [[1795.4, -3953.8], [1798.3, -3953.4], [1811.9, -3946.4], [1805, -3937.8], [1799.3, -3940.6], [1796.4, -3937.3], [1790.7, -3940.3], [1789, -3942.9]];

const door = (f: Front, u: number, v: number, ...way: readonly P[]): { door: P; way: readonly P[] } => ({ door: on(f, u, v), way: [...way.map(([a, c]) => on(f, a, c)), on(f, u, v)] });

export const CHAPELS: Readonly<Record<'graceland' | 'little' | 'bliss' | 'flowers', Chapel>> = {
  graceland: {
    id: 'hero-graceland',
    zone: 'Graceland Wedding Chapel',
    name: 'Graceland Wedding Chapel',
    ways: ['way/810514599'],
    origin: { x: 2518, z: -5302 },
    site: { x0: 2503, x1: 2536, z0: -5320, z1: -5288 },
    ...door(GRACE, GRACE_PORCH.u, 0.1, [GRACE_PORCH.u, 2.4]),
    things: [
      ['pole', on(GRACE, GRACE_POLE.u, GRACE_POLE.v), 0.25],
      ['gazebo', on(GRACE, GRACE_GAZEBO.u, GRACE_GAZEBO.v), GRACE_GAZEBO.r],
      ['tree', on(GRACE, GRACE_TREE.u, GRACE_TREE.v), 0.3],
      ['porch post', on(GRACE, GRACE_PORCH.u - 1.15, GRACE_PORCH.v - 0.1), 0.12],
      ['porch post', on(GRACE, GRACE_PORCH.u + 1.15, GRACE_PORCH.v - 0.1), 0.12],
      ['fence', on(GRACE, GRACE_FENCE.u0, GRACE_FENCE.v), 0.1],
    ],
  },
  little: {
    id: 'hero-little-white',
    zone: 'A Little White Wedding Chapel',
    name: 'Little White Chapel',
    // the chapel, the Tunnel of Love, the block behind it, and the white building across the side drive
    ways: ['way/364846587', 'way/364846586', 'way/364846588', 'way/364845197'],
    origin: { x: 2100, z: -4488 },
    site: { x0: 2060, x1: 2146, z0: -4518, z1: -4458 },
    ...door(LITTLE, LITTLE_PORCH.u, 0.9, [LITTLE_PORCH.u, 12.4], [LITTLE_PORCH.u, 5]),
    things: [
      ['pole', LITTLE_POLE, 0.35],
      ['pylon', WITH_LOVE, 0.7],
      ['exit post', on(EXIT, -2.85, 0), 0.25],
      ['exit post', on(EXIT, 2.85, 0), 0.25],
      ...LITTLE_FENCES.flatMap((l) => l.map((p) => ['fence', p, 0.1] as const)),
    ],
  },
  bliss: {
    id: 'hero-bliss',
    zone: 'Bliss Wedding Chapel',
    name: 'Bliss Wedding Chapel',
    ways: ['way/1372464384'],
    origin: { x: 2364, z: -5004 },
    site: { x0: 2348, x1: 2382, z0: -5024, z1: -4982 },
    ...door(BLISS, BLISS_PORTICO.u, BLISS_PORTICO.wall + 1, [1, 14], [6, 5], [BLISS_PORTICO.u, 2.5]),
    things: [
      ['pole', on(BLISS_STREET, BLISS_POLE.u, BLISS_POLE.v), 0.25],
      ['pier', on(BLISS_WEST, -3.7, 1.9), 0.35],
      ['pier', on(BLISS_WEST, 3.9, 1.9), 0.35],
    ],
  },
  flowers: {
    id: 'hero-flowers',
    zone: 'Chapel of the Flowers',
    name: 'Chapel of the Flowers',
    // the chapel behind, the wing along the street, the arcade round the court
    ways: ['way/316303726', 'way/364845143', 'way/364845145'],
    origin: { x: 1840, z: -3945 },
    site: { x0: 1787, x1: 1898, z0: -3980, z1: -3904 },
    ...door(FLOWERS, FLOWERS_ARCADE.u, FLOWERS_ARCADE.v + 1, [12.6, 4], [12.6, -12], [2, -24], [FLOWERS_ARCADE.u, FLOWERS_ARCADE.v + 4]),
    things: [['sign', on(FLOWERS, FLOWERS_SIGN.u, FLOWERS_SIGN.v), 0.6]],
  },
};
