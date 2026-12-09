// S1 parking-lot lamps, the building half (which lots get which poles: s1LotSelect.ts). A 9.1 m (30 ft) dark pole with a double arm and two lit heads, and a faint
// warm pool of light on the asphalt that only shows at night. Solid poles; the heads glow by night through the builder's night materials.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { plantLightPools } from './s1Pools.ts';
import { adopt } from './s1Welcome.ts';
import type { Lamp } from './s1LotSelect.ts';

export const POLE_H = 9.1;
const POOL_RADIUS_M = 13;

export function plantLotLamps(b: DistrictBuilder, lamps: readonly Lamp[]): void {
  if (!lamps.length) return;
  const mg = new Merger();
  const pole = b.res.material(new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.6, metalness: 0.4 }));
  const head = b.res.material(new THREE.MeshStandardMaterial({ color: 0x555555, emissive: 0xffe6bd, emissiveIntensity: 0, roughness: 0.5 }));
  b.nightGlow(head, 0, 3);
  for (const l of lamps) {
    mg.box(pole, l.x, POLE_H / 2, l.z, 0.22, POLE_H, 0.22, 0, true);
    // the arms run along the lot's long side, one head at each end
    const c = Math.cos(l.yaw);
    const s = Math.sin(l.yaw);
    mg.box(pole, l.x, POLE_H + 0.05, l.z, 3.0, 0.1, 0.1, -l.yaw, true);
    for (const k of [-1.4, 1.4]) mg.box(head, l.x + c * k, POLE_H - 0.1, l.z - s * k, 0.9, 0.16, 0.38, -l.yaw, false);
    b.collider(l.x - 0.18, l.x + 0.18, l.z - 0.18, l.z + 0.18, 0, POLE_H, true);
  }
  adopt(b, mg.flush(b));
  plantLightPools(b, lamps.map((l) => [l.x, 0, l.z] as const), { radius: POOL_RADIUS_M, glow: 0.55, lift: 0.07 });
}
