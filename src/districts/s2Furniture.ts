// S2-D1: the street furniture of the shopping streets, the planting half (the choosing half is s2Frontage.ts `furnitureOf`). Photos (references S2/town-square-las-vegas 10, town-square-park 07):
// iron-and-wood benches facing the street, black trash cans beside them, terracotta pots with clipped shrubs under the arcades. No picture, no canvas: boxes and cylinders in five materials.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Furniture } from './s2Frontage.ts';

const POT = [[0.27, 0], [0.31, 0.03], [0.3, 0.07], [0.37, 0.26], [0.42, 0.46], [0.43, 0.6], [0.41, 0.68], [0.47, 0.7], [0.5, 0.74], [0.49, 0.79], [0.42, 0.8], [0.4, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));

const BLOOMS = [0xd8417a, 0xf2ead8, 0xe8a32c, 0xb25bc0];

/** Leaves as folded blades: `list` holds where each starts, which way it points and how long and wide it is; `droop` bends its tip down. */
function blades(list: readonly { at: THREE.Vector3; to: THREE.Vector3; long: number; wide: number; droop: number }[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const side = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (const { at, to, long, wide, droop } of list) {
    side.crossVectors(to, up);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize().multiplyScalar(wide / 2);
    const mid = at.clone().addScaledVector(to, long * 0.55);
    const tip = at.clone().addScaledVector(to, long);
    tip.y -= droop;
    const [l, r] = [mid.clone().add(side), mid.clone().sub(side)];
    mid.y -= wide * 0.22; // the fold along the middle
    for (const v of [at, l, mid, at, mid, r, l, tip, mid, mid, tip, r]) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** What grows in a pot: a flowering bush, or a spiky dracaena with flowers at its foot. y 0 is the soil. */
function potPlant(seed: number): { core: THREE.BufferGeometry | null; leaves: THREE.BufferGeometry; blooms: THREE.BufferGeometry[]; color: number } {
  let s = Math.abs(Math.round(seed * 97)) % 2147483647 || 1;
  const r = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  const spiky = r() < 0.35;
  const out: { at: THREE.Vector3; to: THREE.Vector3; long: number; wide: number; droop: number }[] = [];
  const blooms: THREE.BufferGeometry[] = [];
  const flower = (at: THREE.Vector3, size: number): void => void blooms.push(new THREE.OctahedronGeometry(size, 0).scale(1, 0.62, 1).rotateY(r() * 3).translate(at.x, at.y, at.z));
  const dir = (up: number): THREE.Vector3 => {
    const a = r() * Math.PI * 2;
    const h = Math.sqrt(1 - up * up);
    return new THREE.Vector3(Math.cos(a) * h, up, Math.sin(a) * h);
  };
  if (spiky) {
    for (let i = 0; i < 26; i++) out.push({ at: new THREE.Vector3(0, 0.12, 0), to: dir(0.35 + r() * 0.62), long: 0.75 + r() * 0.35, wide: 0.055, droop: 0.05 + r() * 0.22 });
    for (let i = 0; i < 26; i++) out.push({ at: dir(0.1).multiplyScalar(0.18 + r() * 0.16), to: dir(0.2 + r() * 0.5), long: 0.2 + r() * 0.1, wide: 0.1, droop: 0.05 });
    for (let i = 0; i < 12; i++) flower(dir(0.25).multiplyScalar(0.3 + r() * 0.13).setY(0.1 + r() * 0.12), 0.05 + r() * 0.025);
    return { core: null, leaves: blades(out), blooms, color: BLOOMS[Math.floor(r() * BLOOMS.length)] };
  }
  const tall = 0.82 + r() * 0.3;
  for (let i = 0; i < 84; i++) {
    const d = dir(-0.35 + r() * 1.3);
    const at = new THREE.Vector3(d.x * 0.33, 0.36 + d.y * 0.33 * tall, d.z * 0.33);
    out.push({ at, to: d.clone().setY(d.y + 0.35).normalize(), long: 0.17 + r() * 0.11, wide: 0.09 + r() * 0.03, droop: 0.03 });
  }
  for (let i = 0; i < 16; i++) {
    const d = dir(r() * 0.95);
    flower(new THREE.Vector3(d.x * 0.47, 0.4 + d.y * 0.47 * tall, d.z * 0.47), 0.05 + r() * 0.03);
  }
  return { core: new THREE.IcosahedronGeometry(0.36, 1).scale(1, tall, 1).translate(0, 0.36, 0), leaves: blades(out), blooms, color: BLOOMS[Math.floor(r() * BLOOMS.length)] };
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
  const shade = mat(0x24421f, 1); // the dark inside of a bush
  const leaf = mat(0x4f7f3c, 0.85);
  leaf.side = THREE.DoubleSide;
  const petals = new Map(BLOOMS.map((c) => [c, mat(c, 0.75)]));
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
    // a thrown pot (foot, belly, a rolled rim) with something growing in it
    mg.at(terracotta, new THREE.LatheGeometry(POT, 18), p.x, 0, p.z, 0, true);
    mg.at(soil, new THREE.CylinderGeometry(0.39, 0.39, 0.02, 14, 1), p.x, 0.72, p.z, 0, false);
    const plant = potPlant(p.x * 1.7 + p.z);
    if (plant.core) mg.at(shade, plant.core, p.x, 0.72, p.z, 0, false);
    mg.at(leaf, plant.leaves, p.x, 0.72, p.z, 0, true);
    for (const g of plant.blooms) mg.at(petals.get(plant.color)!, g, p.x, 0.72, p.z, 0, false);
    b.collider(p.x - 0.5, p.x + 0.5, p.z - 0.5, p.z + 0.5, 0, 0.8, true);
  }
  adopt(b, mg.flush(b));
  return n;
}
