// S1 trees, the planting half: palms from the Strip's own palm builder, broadleaf trees as a forked canopy tree. Which trees stand where is s1TreeSelect.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Tree } from './s1TreeSelect.ts';

/** Plants the trees: palms from the Strip's own palm builder, broadleaf trees as a forked trunk and flat clumps of leaves; each is solid (trunk width) so no tree can be walked through. */
export function plantTrees(b: DistrictBuilder, trees: readonly Tree[]): void {
  if (!trees.length) return;
  const mg = new Merger();
  const trunk = b.res.material(new THREE.MeshStandardMaterial({ color: 0x6b5238, roughness: 1, flatShading: true }));
  const leaf = [0x6f8f45, 0x82a04f, 0x5f8040].map((c) => b.res.material(new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true })));
  for (const t of trees) {
    if (t.palm) palmInto(mg, t.x, t.z, t.h, t.seed, 0);
    else broadleafInto(mg, trunk, leaf, t);
    b.collider(t.x - 0.3, t.x + 0.3, t.z - 0.3, t.z + 0.3, 0, t.h, true);
  }
  adopt(b, mg.flush(b));
}

/** A limb: a thin tapering cylinder from (x0, y0, z0) to (x1, y1, z1). */
function limb(mg: Merger, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r0: number, r1: number): void {
  const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  mg.add(g, m, true);
}

/**
 * A canopy tree in the Strip's mesquite-and-acacia manner (look check 12-09: the old trunk-and-two-balls read as a lollipop): a short leaning trunk that forks into
 * three limbs, each carrying a flat clump of leaves, one more clump on top; the clumps in three greens. About 200 triangles.
 */
function broadleafInto(mg: Merger, trunk: THREE.Material, leaf: THREE.Material[], t: Tree): void {
  const s = t.seed;
  const trunkH = t.h * 0.34;
  const lean = ((s % 7) - 3) * 0.07;
  const topX = t.x + lean * trunkH;
  const topZ = t.z - lean * trunkH * 0.6;
  limb(mg, trunk, t.x, 0, t.z, topX, trunkH, topZ, 0.26, 0.17);
  const spread = t.h * 0.34;
  const rb = t.h * 0.24;
  const a0 = (s * 0.9) % 6.28;
  for (let k = 0; k < 3; k++) {
    const a = a0 + (k * 2 * Math.PI) / 3 + (((s >> k) & 3) - 1.5) * 0.12;
    const dx = Math.cos(a) * spread;
    const dz = Math.sin(a) * spread;
    const cy = trunkH + t.h * (0.3 + 0.06 * ((s >> (k + 3)) & 1));
    limb(mg, trunk, topX, trunkH * 0.92, topZ, topX + dx * 0.8, cy - rb * 0.3, topZ + dz * 0.8, 0.13, 0.07);
    const g = new THREE.IcosahedronGeometry(rb * (0.95 + 0.1 * (k % 2)), 1);
    g.scale(1.1, 0.62, 1.1);
    g.rotateY(s * 0.7 + k);
    g.translate(topX + dx, cy, topZ + dz);
    mg.add(g, leaf[(s + k) % leaf.length], true);
  }
  const top = new THREE.IcosahedronGeometry(rb * 0.9, 1);
  top.scale(1.05, 0.6, 1.05);
  top.rotateY(s * 1.3);
  top.translate(topX, trunkH + t.h * 0.5, topZ);
  mg.add(top, leaf[(s + 3) % leaf.length], true);
}
