// Where Silver Sevens stands on the corner of Flamingo and Paradise (heroSilverSevens.district.ts): the mapped outlines of the casino, of its car park house
// and of the motel round the pool, the two fronts of the casino read off photographs, and what grows before them. World metres.
import { CORNER, DOOR_AT, NORTH, WEST } from '../realMap/silverSevensFacts.ts';
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 1800, z: 125 } as const;

/** way/308291918: the casino. Its first two sides are the fronts. */
export const CASINO: readonly P[] = [
  [1816.48, 78.76], [1826.41, 130.57], [1820.03, 132.33], [1820.03, 136.92], [1809.06, 138.68], [1811.54, 147.14], [1801.63, 151.02], [1804.46, 161.6], [1793.49, 165.47], [1792.07, 159.83], [1788.89, 160.19], [1785.7, 143.61], [1782.16, 143.97], [1767.27, 90.04],
];
/** way/381396726: the car park house, from its corner by the casino. */
export const GARAGE: readonly P[] = [
  [1813.92, 65.75], [1893.88, 51.1], [1895.38, 58.95], [1903.18, 100.8], [1898.6, 101.62], [1880.28, 104.9], [1881.58, 112], [1877.69, 112.86], [1879.42, 120.82], [1826.41, 130.57], [1816.48, 78.76], [1815.58, 74.11],
];
/** Its ground floor stands back behind a drive that goes right through under it. */
export const GARAGE_GROUND: readonly P[] = [
  [1816.1, 76.8], [1896, 62.1], [1903.18, 100.8], [1898.6, 101.62], [1880.28, 104.9], [1881.58, 112], [1877.69, 112.86], [1879.42, 120.82], [1826.41, 130.57], [1816.48, 78.76],
];
export const DRIVE: readonly P[] = [[1813.92, 65.75], [1893.88, 51.1], [1896, 62.1], [1816.1, 76.8]];
/** Six floors of rooms in one long white slab along the garage's south side, over the pool. */
export const TOWER: readonly P[] = [[1838.45, 129.8], [1879.67, 122.22], [1876.7, 106.07], [1835.5, 113.65]];
/** way/381396727: three floors of rooms round the pool. */
export const WINGS: readonly P[] = [
  [1820.03, 136.92], [1831.35, 185.44], [1882.31, 172.74], [1879.42, 120.82], [1877.69, 112.86], [1881.58, 112], [1880.28, 104.9], [1898.6, 101.62], [1900.05, 177.19], [1898.16, 177.53], [1899.54, 188], [1817.75, 205.83], [1804.46, 161.6], [1801.63, 151.02],
  [1811.54, 147.14], [1809.06, 138.68],
];
/** The way through the west wing to the pool: `a` the middle of its mouth on the court, `u` along the wing, `n` out to the court, `long` to the street side. */
export const WALK = { a: [1826.37, 164.09] as P, u: [0.2272, 0.9738] as P, n: [0.9738, -0.2272] as P, long: 20.31, half: 1.6, h: 2.7 } as const;
/** The wings at the ground, cut at `half` metres either side of the middle of that way: the piece by the casino, and the rest. */
export function cutWings(half: number): [P[], P[]] {
  const at = (s: number, t: number): P => [WALK.a[0] + WALK.u[0] * s + WALK.n[0] * t, WALK.a[1] + WALK.u[1] * s + WALK.n[1] * t];
  // (the wall to the street runs a little askew to the one on the court)
  const out = (s: number): P => {
    const [[ax, az], [cx, cz]] = [WINGS[12], WINGS[11]];
    const [px, pz] = at(s, 0);
    const [dx, dz] = [cx - ax, cz - az];
    const t = ((px - ax) * dz - (pz - az) * dx) / (WALK.n[0] * dz - WALK.n[1] * dx);
    return at(s, -t);
  };
  return [[WINGS[0], at(-half, 0), out(-half), ...WINGS.slice(12)], [at(half, 0), ...WINGS.slice(1, 12), out(half)]];
}
export const TOP = { casino: 8.2, drive: 4.75, deck: 3, decks: 3, floor: 2.9 } as const;

const front = (f: typeof NORTH | typeof WEST) => ({ a: CORNER as P, u: f.along as P, n: f.out as P });
export const NORTH_FRONT = front(NORTH);
export const WEST_FRONT = front(WEST);

/** The gable of both fronts, its middle over the doors; what stands beside it. */
export const GABLE = { s0: DOOR_AT - 8.5, s1: DOOR_AT + 8.5, y: 11.2, rise: 3.3, t: 0.9 } as const;
export const BOOK = { s0: 8.2, s1: GABLE.s0, y: 11 } as const;
export const GAMES = { north: { s0: GABLE.s1, s1: 43.4, y: 10 }, west: { s0: GABLE.s1, s1: 42, y: 10 } } as const;
/** The balcony on arches on Flamingo's side, and the big roof over the drive on the car park's: along the front, how far out, its underside and its top. */
export const BALCONY = { s0: 19.6, s1: 46, t0: 3.4, t1: 4.4, under: 4.4, y: 5, arches: [[DOOR_AT, 1.9, 2.1], [34, 1.9, 2.1], [41, 1.9, 2.1]] } as const;
export const PORTE = { s0: 19.6, s1: 41.4, t0: 10.7, t1: 11.9, under: 4.8, y: 5.5, arches: [[25.2, 1.9, 2.4], [30.5, 1.9, 2.4], [35.8, 1.9, 2.4]] } as const;

/** The pool in the motel's court: its middle, half its width and depth. */
export const POOL = { x: 1856, z: 150.6, hx: 9, hz: 5.6 } as const;

/** The sign on the corner: its middle, the way its board runs and the way it looks. */
export const SIGN = { a: [1716.5, 84.4] as P, u: [0.8, -0.6] as P, n: [-0.6, -0.8] as P } as const;

/** Date palms and fan palms: x, z, height. */
export const DATES: readonly (readonly [number, number, number])[] = [
  [1767.6, 81.6, 8.6], [1777, 78.6, 9.4], [1806.6, 71, 8.8], [1813.4, 71.6, 7.6], [1764, 95, 8.8], [1766.4, 103.4, 9.6], [1776.6, 137.2, 9], [1779, 147.6, 9.8],
  [1838, 138, 10.6], [1846, 134.4, 11.6], [1856, 131.6, 10.2], [1868, 130.6, 11.8], [1874, 142, 10.8], [1875, 158, 11.4], [1864, 168, 10.4], [1850, 172, 11.8], [1838, 170, 10.8], [1835.6, 154, 11.6],
];
export const FANS: readonly (readonly [number, number, number])[] = [
  [1708.6, 88, 10.4], [1721.6, 79, 9.2], [1724.6, 78.6, 11.4], [1728.4, 80.8, 10], [1748, 73.6, 11], [1740, 76.4, 10], [1786, 73.4, 9.4], [1796.6, 71.4, 10.6],
  [1842, 162, 6.4], [1844.6, 164, 5.4], [1869.4, 150.6, 6.2], [1868, 137.6, 5.6],
];
/** Planted ground: x, z, half the width, half the depth. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [
  [1717, 84.4, 8, 4.4], [1741, 79, 13, 3.6], [1771.6, 80, 7.6, 3.6], [1809.6, 71.6, 3.6, 2.6], [1765.4, 98, 1.6, 7.6],
];
export const SHRUBS: readonly (readonly [number, number, number])[] = [
  [1711, 86.6, 1], [1713.6, 88, 0.8], [1722.4, 85.6, 1.1], [1720.4, 80.8, 0.8], [1731, 79, 1], [1735.6, 80.4, 0.9], [1744.6, 78, 1.1], [1750, 80.6, 0.9],
  [1766, 78.6, 1], [1771.6, 80.2, 1.1], [1775, 81.4, 0.8], [1808, 73, 0.9], [1811.6, 70.4, 0.8], [1765.2, 92.4, 0.8], [1765.8, 99.4, 1],
  [1840, 164, 1.2], [1843, 160.8, 1], [1868.6, 153, 1.1], [1871, 148.4, 1], [1838, 147, 1.1], [1872, 134.6, 1.2],
];
