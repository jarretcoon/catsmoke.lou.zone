// Turnberry Towers on Karen Avenue, in numbers: two crescents of 45 floors that look at each other over a round drive, each with its pool on the street's side. The outlines and the
// drives are the map's (OpenStreetMap, world metres); bays, colours and the fins on the roofs are read off photographs from the air.
import type { Flats } from './flatsKit.ts';
import type { P2 } from './heroFaces.ts';

export const ORIGIN = { x: 1767, z: -2892 } as const;
export const SITE = { x0: 1648, x1: 1870, z0: -2938, z1: -2818 } as const;
export const FOOT = 9.2;
export const TOP = 131;
export const CROWN = 138;

export interface Crescent {
  readonly name: string;
  readonly way: string;
  /** Clockwise as the map is read, so that every wall runs from the right to the left of somebody before it. */
  readonly ring: readonly P2[];
  /** The walls at its two ends, all glass; the wall its door is in; and where the long curve to the south begins and ends. */
  readonly ends: readonly [number, number];
  readonly door: number;
  readonly curve: readonly [number, number];
}
const EAST: readonly P2[] = [[1864.4, -2916.9], [1864.1, -2912.7], [1855.1, -2898.3], [1847.8, -2890.2], [1836.8, -2881.3], [1821.5, -2871.2], [1807.7, -2866.6], [1803.3, -2868], [1799.7, -2879.7], [1802.4, -2880.7], [1803.3, -2885.3], [1807.8, -2887.3], [1806.8, -2890.6], [1807.8, -2893.3], [1817.8, -2898.6], [1820.7, -2897.9], [1822.6, -2894.6], [1825.4, -2896.5], [1827.2, -2894.2], [1830.4, -2896.7], [1833.7, -2899.4], [1831.9, -2901.9], [1835.2, -2905.2], [1832.5, -2907.3], [1832.2, -2910.1], [1837.8, -2917.6], [1840.3, -2917.8], [1843.9, -2915], [1848.1, -2920.8], [1852.8, -2920.9], [1855.5, -2922.4]];
const WEST: readonly P2[] = [[1735.2, -2864], [1731, -2863.1], [1714.6, -2868], [1704.9, -2872.8], [1693.4, -2881.2], [1679.6, -2893.1], [1671.4, -2905.2], [1671.7, -2909.8], [1682, -2916.3], [1683.8, -2914.1], [1688.5, -2914.3], [1691.6, -2910.6], [1694.5, -2912.3], [1697.4, -2912.1], [1705.2, -2903.9], [1705.3, -2900.9], [1702.5, -2898.2], [1705.1, -2896.1], [1703.4, -2893.7], [1706.6, -2891.3], [1710.1, -2888.8], [1712.1, -2891.2], [1716.1, -2888.9], [1717.5, -2892.1], [1720.1, -2893.1], [1728.9, -2889.7], [1729.6, -2887.4], [1727.9, -2883.2], [1734.6, -2880.6], [1736, -2876.2], [1738.2, -2874]];
export const CRESCENTS: readonly Crescent[] = [
  { name: 'Turnberry Towers East', way: 'way/134679980', ring: EAST, ends: [7, 30], door: 13, curve: [1, 6] },
  { name: 'Turnberry Towers West', way: 'way/134918082', ring: WEST, ends: [30, 7], door: 24, curve: [1, 6] },
];

/** What stands on a wall of `len` metres. */
export function bays(len: number): string {
  if (len < 1.3) return 'P1';
  if (len < 3.4) return 'P.5 G1.7 P.5';
  if (len < 6) return 'P.8 W2.4 P.8';
  if (len < 9.5) return 'P.9 G1.8 B3.7 P.9';
  const n = Math.max(1, Math.round(len / 13.2));
  return `P1.1 ${Array.from({ length: n }, () => 'G2 B3.6 P.5 B3.6 G2').join(' P1.5 ')} P1.1`;
}
export const flatsOf = (c: Crescent): Flats => ({
  foot: FOOT, floor: (TOP - FOOT) / 42, top: TOP, pier: 0xf1efe9, slab: 0xf6f4ee, rail: 0x9fb8b2, deep: 1.3,
  paint: { wall: '#ebe8e0', glass: [52, 124, 112], frame: '#e4ebe6' },
  walls: c.ring.map((p, i): readonly [P2, string] => {
    const q = c.ring[(i + 1) % c.ring.length];
    return [p, c.ends.includes(i) ? 'P.9 G3.4 P.3 G3.4 P.9' : bays(Math.hypot(q[0] - p[0], q[1] - p[1]))];
  }),
});
/** The round summer houses by the pools: [x, z]. */
export const GAZEBOS: readonly P2[] = [[1852.5, -2843.6], [1677, -2866]];
