// The inside of the true-size Sphere (src/world/sphere/inside): there only while Lou is near, and gone again after.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { buildInside } from '../world/sphere/inside/build.ts';
import { WALL_OUT } from '../world/sphere/inside/plan.ts';

const ID = 'inside-sphere';
/** The dome's middle (heroSphere.district.ts). */
const CX = 955.7;
const CZ = -704;

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  if (registry.has(ID)) return [ID];
  registry.add({
    id: ID,
    bounds: { minX: CX - WALL_OUT, maxX: CX + WALL_OUT, minZ: CZ - WALL_OUT, maxZ: CZ + WALL_OUT },
    origin: { x: CX, z: CZ },
    near: { loadM: 45, keepM: 90, maxSpeed: 15 * 0.44704 }, // (not for a car going past)
    version: 1,
    estimate: { vertices: 252000, geometryMB: 8.8, canvasMB: 19 },
    build: (b) => buildInside(b, CX, CZ, R.y(CX, CZ)),
  });
  return [ID];
}
