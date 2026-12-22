// S2 car-park trees, the building half (s2LotTreeSelect.ts chooses the islands): a concrete-kerbed island of mulch along the stall row and a shade tree on it, as in the aerials.
// The tree is a trunk and two smooth overlapping crown lobes (olive, mesquite and Texas ebony are what the lots are planted with); about 130 vertices an island with its kerb, because there
// are hundreds of them. No picture, no canvas: six shared materials a district (kerb, mulch, trunk, three greens).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { LotTree } from './s2LotTreeSelect.ts';
import { ISLAND_LEN_M, ISLAND_WID_M } from './s2LotTreeSelect.ts';

const GREENS = [0x46683a, 0x547b3f, 0x62894a] as const;
export const KERB_H_M = 0.16;

export function plantLotTrees(b: DistrictBuilder, trees: readonly LotTree[]): void {
  if (!trees.length) return;
  const mg = new Merger();
  const kerb = b.res.material(new THREE.MeshStandardMaterial({ color: 0xaaa69c, roughness: 1 }));
  const mulch = b.res.material(new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1 }));
  const trunk = b.res.material(new THREE.MeshStandardMaterial({ color: 0x594631, roughness: 0.95 }));
  const leaf = GREENS.map((c) => b.res.material(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })));
  for (const t of trees) {
    // the kerb, and the mulch as a flat quad just above its top
    mg.box(kerb, t.x, KERB_H_M / 2, t.z, ISLAND_LEN_M, KERB_H_M, ISLAND_WID_M, -t.yaw, false);
    const top = new THREE.PlaneGeometry(ISLAND_LEN_M - 0.7, ISLAND_WID_M - 0.7);
    top.rotateX(-Math.PI / 2);
    top.rotateY(-t.yaw);
    top.translate(t.x, KERB_H_M + 0.02, t.z);
    mg.add(top, mulch, false);
    const k = 0.85 + ((t.seed % 100) / 100) * 0.35; // 0.85 to 1.2
    const trunkH = 2.6 * k;
    const tr = new THREE.CylinderGeometry(0.13 * k, 0.2 * k, trunkH, 5, 1, true);
    tr.translate(t.x, KERB_H_M + trunkH / 2, t.z);
    mg.add(tr, trunk, true);
    const m = leaf[t.seed % leaf.length];
    // two lobes, a big low one and a smaller one up and to the side (the side turns with the seed so the lots do not repeat)
    const a = ((t.seed * 37) % 360) * (Math.PI / 180);
    const low = new THREE.SphereGeometry(2.3 * k, 7, 5);
    low.scale(1, 0.82, 1);
    low.translate(t.x, KERB_H_M + trunkH + 0.9 * k, t.z);
    mg.add(low, m, true);
    const high = new THREE.SphereGeometry(1.6 * k, 6, 4);
    high.scale(1, 0.85, 1);
    high.translate(t.x + Math.cos(a) * 0.9 * k, KERB_H_M + trunkH + 2.0 * k, t.z + Math.sin(a) * 0.9 * k);
    mg.add(high, m, true);
    b.collider(t.x - 0.2, t.x + 0.2, t.z - 0.2, t.z + 0.2, 0, 3, true);
  }
  adopt(b, mg.flush(b));
}
