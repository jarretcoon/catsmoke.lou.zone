// A thin fence can be stepped over in one frame by something fast (a car at 30 frames a second covers several feet), and a box that is
// only pushed out of doesn't see that. So a fence's boxes also carry its line, and whatever moves is held against the line itself.
import type { PlatformBox } from './builder';

/** Whether going from (ax, az) to (bx, bz) crosses the segment `line`. Sliding along it or stopping short of it does not. */
export function segmentsCross(ax: number, az: number, bx: number, bz: number, line: readonly [number, number, number, number]): boolean {
  const [cx, cz, dx, dz] = line;
  const side = (px: number, pz: number, qx: number, qz: number, rx: number, rz: number) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  const s1 = side(cx, cz, dx, dz, ax, az);
  const s2 = side(cx, cz, dx, dz, bx, bz);
  if (s1 === s2 || s1 * s2 > 0) return false;
  return side(ax, az, bx, bz, cx, cz) * side(ax, az, bx, bz, dx, dz) <= 0;
}

/** Whether that step goes through any fence of `cols`, at height `y`. */
export function crossesFence(cols: readonly PlatformBox[], ax: number, az: number, bx: number, bz: number, y: number): boolean {
  if (ax === bx && az === bz) return false;
  for (const c of cols) if (c.line && y < c.topY && segmentsCross(ax, az, bx, bz, c.line)) return true;
  return false;
}
