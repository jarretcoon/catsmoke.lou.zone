// S2-D1: the street furniture of the shopping streets, the planting half (the choosing half is s2Frontage.ts `furnitureOf`). Photos (references S2/town-square-las-vegas 10, town-square-park 07):
// iron-and-wood benches facing the street, black trash cans beside them, terracotta pots with clipped shrubs under the arcades. No picture, no canvas: boxes and cylinders in five materials.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Furniture } from './s2Frontage.ts';

const POT = [[0.27, 0], [0.31, 0.03], [0.3, 0.07], [0.37, 0.26], [0.42, 0.46], [0.43, 0.6], [0.41, 0.68], [0.47, 0.7], [0.5, 0.74], [0.49, 0.79], [0.42, 0.8], [0.4, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));

/** A clipped shrub: a round of small tufts, no two alike. */
function bush(seed: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.46, 16, 11);
  const at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const k = 1 + 0.09 * Math.sin(x * 23 + seed) * Math.sin(y * 21 + seed * 2) + 0.07 * Math.sin(z * 27 + x * 9 + seed * 3);
    at.setXYZ(i, x * k, y * k * 0.94, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Plants the furniture of one district. Returns the number of pieces. */
export function plantFurniture(b: DistrictBuilder, f: Furniture): number {
  const n = f.benches.length + f.bins.length + f.planters.length;
  if (!n) return 0;
  const mg = new Merger();
  const mat = (color: number, rough = 0.8, metal = 0): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  const wood = mat(0x7a5a3c, 0.85);
  const iron = mat(0x2a2a2c, 0.5, 0.4);
  const terracotta = mat(0xb4532d, 0.85);
  const shrub = mat(0x3c6b3a, 1);
  const soil = mat(0x3a2c22, 1);
  for (const bn of f.benches) {
    const ry = Math.atan2(bn.fx, bn.fz);
    const cs = Math.cos(ry);
    const sn = Math.sin(ry);
    const at = (u: number, v: number): [number, number] => [bn.x + u * cs + v * sn, bn.z - u * sn + v * cs];
    mg.box(wood, bn.x, 0.46, bn.z, 1.7, 0.07, 0.5, ry, true);
    const [bxx, bzz] = at(0, -0.22);
    mg.box(wood, bxx, 0.8, bzz, 1.7, 0.4, 0.06, ry, true);
    for (const u of [-0.75, 0.75]) {
      const [sx, sz] = at(u, 0);
      mg.box(iron, sx, 0.23, sz, 0.06, 0.46, 0.46, ry, true);
      const [rx, rz] = at(u, -0.22);
      mg.box(iron, rx, 0.6, rz, 0.06, 0.8, 0.06, ry, true);
    }
    const ex = 0.85 * Math.abs(bn.fz) + 0.3 * Math.abs(bn.fx);
    const ez = 0.85 * Math.abs(bn.fx) + 0.3 * Math.abs(bn.fz);
    b.collider(bn.x - ex, bn.x + ex, bn.z - ez, bn.z + ez, 0, 0.5, false);
    b.seat({ kind: 'bench', x: bn.x, y: 0, z: bn.z, h: 0.495, yaw: ry });
  }
  for (const bin of f.bins) {
    mg.at(iron, new THREE.CylinderGeometry(0.3, 0.27, 0.9, 10, 1), bin.x, 0.45, bin.z, 0, true);
    mg.at(iron, new THREE.CylinderGeometry(0.2, 0.32, 0.12, 10, 1), bin.x, 0.96, bin.z, 0, true);
    mg.at(iron, new THREE.CylinderGeometry(0.04, 0.04, 0.08, 6, 1), bin.x, 1.06, bin.z, 0, false);
    b.collider(bin.x - 0.3, bin.x + 0.3, bin.z - 0.3, bin.z + 0.3, 0, 1, true);
  }
  for (const p of f.planters) {
    // a thrown pot (foot, belly, a rolled rim) with a clipped shrub in it, its leaves in tufts so that the edge is not a ball's
    mg.at(terracotta, new THREE.LatheGeometry(POT, 18), p.x, 0, p.z, 0, true);
    mg.at(soil, new THREE.CylinderGeometry(0.39, 0.39, 0.02, 14, 1), p.x, 0.72, p.z, 0, false);
    mg.at(shrub, bush(p.x * 1.7 + p.z), p.x, 1.08, p.z, 0, true);
    b.collider(p.x - 0.5, p.x + 0.5, p.z - 0.5, p.z + 0.5, 0, 0.8, true);
  }
  adopt(b, mg.flush(b));
  return n;
}
