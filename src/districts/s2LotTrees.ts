// S2 car-park trees, the building half (s2LotTreeSelect.ts chooses the islands): a concrete-kerbed island of mulch along the stall row and a shade tree on it, as in the aerials.
// The tree is the street's own (s2Trees.ts `shadeTrees`): olive, mesquite and Texas ebony are what the lots are planted with.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { LotTree } from './s2LotTreeSelect.ts';
import { ISLAND_LEN_M, ISLAND_WID_M } from './s2LotTreeSelect.ts';
import { shadeTrees } from './s2Trees.ts';

export const KERB_H_M = 0.16;

export function plantLotTrees(b: DistrictBuilder, trees: readonly LotTree[]): void {
  if (!trees.length) return;
  const mg = new Merger();
  const kerb = b.res.material(new THREE.MeshStandardMaterial({ color: 0xaaa69c, roughness: 1 }));
  const mulch = b.res.material(new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1 }));
  const grown: { x: number; z: number; h: number; y: number }[] = [];
  for (const t of trees) {
    // the kerb, and the mulch as a flat quad just above its top
    mg.box(kerb, t.x, KERB_H_M / 2, t.z, ISLAND_LEN_M, KERB_H_M, ISLAND_WID_M, -t.yaw, false);
    const top = new THREE.PlaneGeometry(ISLAND_LEN_M - 0.7, ISLAND_WID_M - 0.7);
    top.rotateX(-Math.PI / 2);
    top.rotateY(-t.yaw);
    top.translate(t.x, KERB_H_M + 0.02, t.z);
    mg.add(top, mulch, false);
    const k = 0.85 + ((t.seed % 100) / 100) * 0.35; // 0.85 to 1.2
    grown.push({ x: t.x, z: t.z, h: 5.9 * k, y: KERB_H_M });
    b.collider(t.x - 0.2, t.x + 0.2, t.z - 0.2, t.z + 0.2, 0, 3, true);
  }
  adopt(b, mg.flush(b));
  shadeTrees(b, grown);
}
