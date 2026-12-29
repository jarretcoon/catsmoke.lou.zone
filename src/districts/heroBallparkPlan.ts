// The Athletics' ballpark on the old Tropicana site, half built, as it stood on 16 December 2026: pure numbers in world metres (x east, z south), read by
// heroBallpark.district.ts and by checks/unit/heroBallpark.test.mjs. The outline is OpenStreetMap's (© OpenStreetMap contributors, ODbL: way 1468590525);
// the tallest arch is 290 feet (the club). Home plate is in the south-east; the outfield looks north-west at the corner of the Strip and Tropicana.
import type { Ring } from './rowGeo.ts';

export const ORIGIN = { x: 243, z: 1733 } as const;
export const SITE: Ring = [
  [174.53, 1815.58], [149.68, 1789.82], [130.81, 1743.83], [142.1, 1696.04], [171.9, 1652.44], [214.7, 1627.7], [245.26, 1626.33], [265.79, 1621.89],
  [322.73, 1652.19], [344.59, 1692.69], [355.41, 1753.33], [320.24, 1818.05], [283.41, 1840.22], [255.21, 1845.68], [216.77, 1837.77],
];
const S = Math.SQRT1_2;

/** World point from the field's own axes: `u` towards the outfield (north-west), `v` towards third base (south-west). */
export const uv = (u: number, v: number): [number, number] => [ORIGIN.x - S * u - S * v, ORIGIN.z - S * u + S * v];

/** How far the outline is from the middle, `a` radians round from home plate, third base side first. */
export function reach(a: number): number {
  const [hx, hz] = uv(-1, 0);
  const [tx, tz] = uv(0, 1);
  const dx = (hx - ORIGIN.x) * Math.cos(a) + (tx - ORIGIN.x) * Math.sin(a);
  const dz = (hz - ORIGIN.z) * Math.cos(a) + (tz - ORIGIN.z) * Math.sin(a);
  return ray(ORIGIN.x, ORIGIN.z, dx, dz);
}
function ray(ox: number, oz: number, dx: number, dz: number): number {
  let best = 0;
  for (let i = 0; i < SITE.length; i++) {
    const [ax, az] = SITE[i];
    const [cx, cz] = SITE[(i + 1) % SITE.length];
    const [ex, ez] = [cx - ax, cz - az];
    const det = dx * ez - dz * ex;
    if (Math.abs(det) < 1e-9) continue;
    const t = ((ax - ox) * ez - (az - oz) * ex) / det;
    const k = ((ax - ox) * dz - (az - oz) * dx) / det;
    if (t > best && k >= -1e-6 && k <= 1 + 1e-6) best = t;
  }
  return best;
}
/** The point at `a` round from home plate and `f` of the way out to the outline. */
export function round(a: number, f: number): [number, number] {
  const r = reach(a) * f;
  return uv(-r * Math.cos(a), r * Math.sin(a));
}

export interface Arch {
  readonly u: number;
  readonly h: number;
  /** What of it stands: from -1 (its north-east foot) to 1 (its south-west foot). */
  readonly from: number;
  readonly to: number;
}
/** The roof's five arches from behind home plate to the outfield window. Of the last only the piece on the north foot is up. */
export const ARCHES: readonly Arch[] = [
  { u: -68, h: 54, from: -1, to: 1 },
  { u: -36, h: 76, from: -1, to: 1 },
  { u: -3, h: 88.4, from: -1, to: 1 },
  { u: 31, h: 77, from: -1, to: 1 },
  { u: 64, h: 60, from: -1, to: -0.74 },
];
/** An arch's middle line: the point at `t` (-1..1), world x, metres up, world z. */
export function onArch(a: Arch, t: number): [number, number, number] {
  const [ox, oz] = uv(a.u, 0);
  const side = (s: number) => ray(ox, oz, -S * s, S * s) - 1.5;
  const v = t < 0 ? t * side(-1) : t * side(1);
  const [x, z] = uv(a.u, v);
  return [x, a.h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.66), z];
}

/** The stands go round from home plate this far each way; then a low deck runs round the outfield to the way in. */
export const STANDS = 2.05;
export const WAY_IN = 2.97;
/** The bowl's back wall and the stands' front, as shares of the outline. */
export const BACK = 0.8;
export const FRONT = 0.52;
/** The rim of the upper deck, metres up. */
export const RIM = 30;
export const FENCE = 1.12;
/** The gate in the site fence, half its angle: it stands open, and Lou can walk in to the infield. */
export const GATE = 0.075;

/** The whole building site inside its street fence: the map's outline (way 698245953), less the corner where the footbridges' stairs and lift come down. */
export const YARD: Ring = [
  [0, 1664], [7, 1664], [30, 1642], [32, 1616], [60, 1617], [84, 1617], [102, 1606], [104, 1574.5], [298, 1574], [381, 1574], [381, 1586], [387, 1586], [393, 1771], [394, 1945], [281, 1945], [7, 1939], [2, 1932],
];
/** That corner, open to everybody. */
export const CORNER: Ring = [[-1, 1666], [-1, 1636], [-2, 1624], [-3, 1604], [-1, 1595], [1, 1590], [5, 1585], [8, 1583], [12, 1580], [16, 1577], [21, 1575], [105.4, 1574.4], [103.4, 1607], [84.6, 1618.4], [60, 1618.4], [33.2, 1617.4], [31.2, 1642.6], [7.6, 1666]];
export interface Plot {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}
/** What the yard keeps room for: the site offices, the crews' cars, the steel and the concrete that wait to be put up. */
export const OFFICES: Plot = { x0: 112, x1: 184, z0: 1886, z1: 1924 };
export const CREW: Plot = { x0: 192, x1: 272, z0: 1886, z1: 1926 };
export const STEEL: Plot = { x0: 22, x1: 84, z0: 1786, z1: 1846 };
export const PRECAST: Plot = { x0: 24, x1: 92, z0: 1690, z1: 1736 };

/** Towers of teal steel that still hold the arches up: arch, and where along it. */
export const SHORING: readonly (readonly [arch: number, t: number])[] = [[2, -0.36], [2, 0.36], [3, -0.36], [3, 0.36]];

export interface Crane {
  readonly at: readonly [number, number];
  /** Where the boom points, world. */
  readonly over: readonly [number, number];
  readonly boom: number;
  /** Degrees up from level. */
  readonly up: number;
  /** A tower crane's mast; none = on tracks. */
  readonly mast?: number;
}
export const CRANES: readonly Crane[] = [
  { at: uv(-22, 119), over: uv(-22, 60), boom: 108, up: 66 },
  { at: uv(30, -119), over: uv(58, -80), boom: 104, up: 68 },
  { at: uv(38, 14), over: uv(64, -30), boom: 74, up: 58 },
  { at: uv(-112, -30), over: uv(-60, -30), boom: 58, up: 52, mast: 66 },
];

/** A closed ring round part of the bowl: out along one share of the outline and back along another. */
export function belt(a0: number, a1: number, f0: number, f1: number, step = 0.09): Ring {
  const n = Math.max(1, Math.round((a1 - a0) / step));
  const line = (f: number) => Array.from({ length: n + 1 }, (_, i) => round(a0 + ((a1 - a0) * i) / n, f));
  return [...line(f1), ...line(f0).reverse()];
}
