// The Peppermill's outline (© OpenStreetMap contributors, ODbL: way 160585815) in world metres, x east, z south. Pure numbers.
import type { Ring } from './rowGeo.ts';

export const SITE: Ring = [[882.92, -2093.17], [882.34, -2067.33], [844.32, -2068.18], [844.9, -2094.02]];
export const ORIGIN = { x: 863.6, z: -2080.7 } as const;

/** A point of the building: `u` from its west wall to its east wall, `v` from north to south. */
export function corner(u: number, v: number): [number, number] {
  const [ne, se, sw, nw] = SITE;
  const mix = (a: readonly [number, number], c: readonly [number, number], t: number): [number, number] => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
  return mix(mix(nw, ne, u), mix(sw, se, u), v);
}
/** The door, in the middle of the west side, towards the Boulevard. */
export const DOOR = corner(0, 0.5);
