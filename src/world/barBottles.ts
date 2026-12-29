// A bottle on a lit bar shelf, drawn in one with the other glowing parts of the room (bottleShape.ts has the shapes).

import { bottleGeometry } from './bottleShape';
import { glowMat } from './interiorKit';
import type { Kit } from './interiorKit';

/** One bottle, `h` high with its middle at `y` (as a cylinder would stand). */
export function bottle(k: Kit, glass: number, x: number, y: number, z: number, h: number): void {
  const { shape, turn } = bottleGeometry(glass, x, y, z, h);
  k.painted(shape, glowMat(), x, y - h / 2, z, turn);
}
