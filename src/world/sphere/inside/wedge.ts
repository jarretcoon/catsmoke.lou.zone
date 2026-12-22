/**
 * What a camera indoors can see of the city through a way out: everything between the two sides of the opening. Seen from above only, so it never leaves out
 * anything that is in the picture; a camera in the opening, or past it, sees everything.
 */
import type { Bounds } from '../../../streaming/tiles.ts';

interface P {
  readonly x: number;
  readonly z: number;
}
/** Two lines through the camera; what is seen lies on the plus side of both. */
export interface Wedge {
  readonly x: number;
  readonly z: number;
  /** The two lines' normals, or null when the camera is as good as in the opening. */
  readonly sides: readonly [P, P] | null;
}

export function wedge(cam: P, a: P, b: P): Wedge {
  const ax = a.x - cam.x;
  const az = a.z - cam.z;
  const bx = b.x - cam.x;
  const bz = b.z - cam.z;
  const turn = ax * bz - az * bx; // (twice the area of the triangle: its height over the opening is turn / width)
  if (Math.abs(turn) < 2 * Math.hypot(b.x - a.x, b.z - a.z)) return { x: cam.x, z: cam.z, sides: null };
  const s = Math.sign(turn);
  return { x: cam.x, z: cam.z, sides: [{ x: -az * s, z: ax * s }, { x: bz * s, z: -bx * s }] };
}

/** Metres a district's things may stand out over the edge of its ground (a sign, a canopy, a tree). */
const OVER = 25;

export function seenThrough(w: Wedge, at: Bounds | undefined): boolean {
  if (!w.sides || !at) return true;
  return w.sides.every((n) => {
    // the corner furthest to the seen side of this line
    const x = n.x > 0 ? at.maxX + OVER : at.minX - OVER;
    const z = n.z > 0 ? at.maxZ + OVER : at.minZ - OVER;
    return (x - w.x) * n.x + (z - w.z) * n.z >= 0;
  });
}
