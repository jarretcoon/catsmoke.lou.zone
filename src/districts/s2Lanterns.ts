// S2 wrought-iron lanterns (the choosing half is s2Frontage.ts `lanternsOf`): a dark iron pole on a plinth, a scrolled arm that reaches over the street, and a lantern of
// red-amber glass that glows by night (Town Square photos: the lantern poles along every shopping street). Solid poles. No picture, no canvas: boxes and one glowing material.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Lantern } from './s2Frontage.ts';

export const LANTERN_POLE_H = 5.4;

export function plantLanterns(b: DistrictBuilder, lanterns: readonly Lantern[]): void {
  if (!lanterns.length) return;
  const mg = new Merger();
  const iron = b.res.material(new THREE.MeshStandardMaterial({ color: 0x2f2e2c, roughness: 0.55, metalness: 0.45 }));
  const glass = b.res.material(new THREE.MeshStandardMaterial({ color: 0x6a2f22, emissive: 0xff9a4d, emissiveIntensity: 0, roughness: 0.4 }));
  b.nightGlow(glass, 0, 2.6);
  for (const l of lanterns) {
    const c = Math.cos(l.yaw);
    const s = Math.sin(l.yaw);
    mg.box(iron, l.x, 0.3, l.z, 0.6, 0.6, 0.6, 0, true); // plinth
    mg.box(iron, l.x, 0.75, l.z, 0.4, 0.3, 0.4, 0, true); // the swell above it
    mg.box(iron, l.x, LANTERN_POLE_H / 2, l.z, 0.22, LANTERN_POLE_H, 0.22, 0, true); // pole
    mg.box(iron, l.x, LANTERN_POLE_H + 0.1, l.z, 0.34, 0.34, 0.34, 0, false); // the finial ball
    mg.box(iron, l.x + c * 0.5, LANTERN_POLE_H - 0.15, l.z + s * 0.5, 1.0, 0.07, 0.07, -l.yaw, false); // arm toward the street
    mg.box(glass, l.x + c * 1.0, LANTERN_POLE_H - 0.95, l.z + s * 1.0, 0.46, 1.0, 0.46, -l.yaw, false); // lantern
    mg.box(iron, l.x + c * 1.0, LANTERN_POLE_H - 0.42, l.z + s * 1.0, 0.58, 0.1, 0.58, -l.yaw, false); // cap
    mg.box(iron, l.x + c * 1.0, LANTERN_POLE_H - 1.5, l.z + s * 1.0, 0.54, 0.08, 0.54, -l.yaw, false); // foot
    // a second, shorter lantern on the opposite arm (the Town Square poles carry two)
    mg.box(iron, l.x - c * 0.4, LANTERN_POLE_H - 1.6, l.z - s * 0.4, 0.8, 0.06, 0.06, -l.yaw, false);
    mg.box(glass, l.x - c * 0.8, LANTERN_POLE_H - 2.05, l.z - s * 0.8, 0.36, 0.8, 0.36, -l.yaw, false);
    mg.box(iron, l.x - c * 0.8, LANTERN_POLE_H - 1.6, l.z - s * 0.8, 0.46, 0.08, 0.46, -l.yaw, false);
    b.collider(l.x - 0.25, l.x + 0.25, l.z - 0.25, l.z + 0.25, 0, LANTERN_POLE_H, true);
  }
  adopt(b, mg.flush(b));
}
