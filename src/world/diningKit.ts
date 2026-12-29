import { glowMat, vcMat } from './interiorKit';
import type { Fitout } from './newFloorKit';

/** A dining table for two with a cloth of its own colour, a glass and a plate; a guest at one side when asked for, the other chair free. */
export function diningTable(f: Fitout, x: number, z: number, cloth: number, chair: number, guest: boolean, alongZ = false): void {
  const [ux, uz] = alongZ ? [0, 1] : [1, 0];
  f.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0.76, (k) => {
    k.box(vcMat(0.7), cloth, x, 0.74, z, 0.84, 0.04, 0.84);
    k.cyl(vcMat(0.4, 0.6), 0x2a2620, x, 0.37, z, 0.05, 0.05, 0.72, 8);
    k.cyl(vcMat(0.4, 0.6), 0x2a2620, x, 0.03, z, 0.26, 0.28, 0.04, 12);
    for (const s of [-1, 1]) k.cyl(vcMat(0.3), 0xf6f2ea, x + ux * s * 0.24, 0.77, z + uz * s * 0.24, 0.12, 0.1, 0.02, 12);
    k.cyl(glowMat(), 0xffcf8a, x + uz * 0.16, 0.81, z + ux * 0.16, 0.035, 0.03, 0.1, 6);
  });
  for (const s of [-1, 1]) f.chair(x + ux * s * 0.92, z + uz * s * 0.92, alongZ ? (s > 0 ? Math.PI : 0) : (-s * Math.PI) / 2, chair, 0x2a2620, guest && s < 0);
}
