// S2 wrought-iron lanterns (the choosing half is s2Frontage.ts `lanternsOf`): a dark iron pole on a plinth, a scrolled arm that reaches over the street, and a lantern of
// red-amber glass that glows by night (Town Square photos: the lantern poles along every shopping street). Solid poles. No picture, no canvas: boxes and one glowing material.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Lantern } from './s2Frontage.ts';

export const LANTERN_POLE_H = 4.9;

export function plantLanterns(b: DistrictBuilder, lanterns: readonly Lantern[]): void {
  if (!lanterns.length) return;
  const mg = new Merger();
  const iron = b.res.material(new THREE.MeshStandardMaterial({ color: 0x2f2e2c, roughness: 0.55, metalness: 0.45 }));
  const glass = b.res.material(new THREE.MeshStandardMaterial({ color: 0x6a2f22, emissive: 0xff9a4d, emissiveIntensity: 0, roughness: 0.4 }));
  b.nightGlow(glass, 0, 2.6);
  for (const l of lanterns) {
    const c = Math.cos(l.yaw);
    const s = Math.sin(l.yaw);
    mg.box(iron, l.x, 0.25, l.z, 0.5, 0.5, 0.5, 0, true); // plinth
    mg.box(iron, l.x, LANTERN_POLE_H / 2, l.z, 0.2, LANTERN_POLE_H, 0.2, 0, true); // pole
    mg.box(iron, l.x + c * 0.5, LANTERN_POLE_H - 0.15, l.z + s * 0.5, 1.0, 0.07, 0.07, -l.yaw, false); // arm toward the street
    mg.box(glass, l.x + c * 1.0, LANTERN_POLE_H - 0.65, l.z + s * 1.0, 0.42, 0.75, 0.42, -l.yaw, false); // lantern
    mg.box(iron, l.x + c * 1.0, LANTERN_POLE_H - 0.2, l.z + s * 1.0, 0.5, 0.08, 0.5, -l.yaw, false); // cap
    b.collider(l.x - 0.25, l.x + 0.25, l.z - 0.25, l.z + 0.25, 0, LANTERN_POLE_H, true);
  }
  adopt(b, mg.flush(b));
}
