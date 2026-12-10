// S2-B entrances: the glass and canopy of the big places (a separate module from the sign atlas because the Merger pulls in the world kit, which the node unit tests cannot load).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { PlacedSign } from './s2Places.ts';

/**
 * The entrances of the big places: a band of dark glass flush on the wall and a flat concrete canopy over it (the Whole Foods and AMC photos), as plain boxes (no picture, no canvas).
 * Two materials in all, however many entrances: one glowing glass, one concrete.
 */
export function plantEntrances(b: DistrictBuilder, signs: readonly PlacedSign[], origin: { x: number; z: number }): number {
  const doors = signs.filter((s) => s.door);
  if (!doors.length) return 0;
  const mg = new Merger();
  const concrete = b.res.material(new THREE.MeshStandardMaterial({ color: 0xcfcdc8, roughness: 0.85 }));
  const glassMats = new Map<number, THREE.MeshStandardMaterial>();
  const glassOf = (color: number): THREE.MeshStandardMaterial => {
    let m = glassMats.get(color);
    if (!m) {
      m = b.res.material(new THREE.MeshStandardMaterial({ color, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.3, metalness: 0.25 }));
      b.nightGlow(m, 0, 0.7);
      glassMats.set(color, m);
    }
    return m;
  };
  for (const s of [...doors].sort((p, q) => (p.id < q.id ? -1 : 1))) {
    const d = s.door!;
    const ry = Math.atan2(s.nx, s.nz); // the box's x axis runs along the wall
    const cx = d.x - origin.x;
    const cz = d.z - origin.z;
    mg.box(glassOf(d.color), cx + s.nx * 0.14, d.sill + d.h / 2, cz + s.nz * 0.14, d.w, d.h, 0.28, ry, false);
    if (d.canopy) mg.box(concrete, cx + s.nx * 1.1, d.h + 0.3, cz + s.nz * 1.1, d.w + 2, 0.4, 2.2, ry, false);
  }
  adopt(b, mg.flush(b));
  return doors.length;
}
