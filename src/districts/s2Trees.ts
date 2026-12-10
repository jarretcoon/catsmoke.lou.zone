// S2-D7: the street trees of Town Square, the planting half (the choosing half is s2Frontage.ts `streetTrees`). Palms are the Strip's own palm builder, as in S1.
// The shade trees are not S1's flat-shaded clumps (Jarret's verdict on the Town Square look: faceted blobs): they are evergreen shade trees as the photos show them (olive, mesquite, Texas ebony: a short
// curving trunk, four limbs, a dense rounded crown), the crown made of eight smooth overlapping lobes in four greens, lighter toward the top, smooth-shaded so no facet shows.
// No picture, no canvas: one trunk material and four leaf materials for every tree. About 700 triangles a tree.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { palmPieces } from '../world/props.ts';
import { adopt } from './s1Welcome.ts';
import type { Tree } from './s1TreeSelect.ts';
import { fanPalm } from './s2FanPalm.ts';

/** A planted tree: `canary` palms are the stout Canary Island palms of the entrance monuments (S2/town-square-las-vegas/13); every other palm is a fan palm like the street palms in the photos. */
export type PlantedTree = Tree & { canary?: boolean };

const GREENS = [0x3f5f33, 0x4d7339, 0x5b8441, 0x6b9449] as const;

/** A limb: a tapering cylinder from a to c. */
function limb(mg: Merger, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r0: number, r1: number): void {
  const d = new THREE.Vector3().subVectors(c, a);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  mg.add(g, m, true);
}

/**
 * A palm of the Strip's own builder, made stouter the way the Town Square palms are (the photos: Canary Island and Washingtonia palms with a thick, shaggy trunk and a big round crown):
 * the trunk 1.45 times as thick, the crown (fronds and dates) 1.3 times as wide. Same shared geometry and materials as the Strip's palms, so no memory is added.
 */
function canaryInto(mg: Merger, t: Tree): void {
  for (const [i, p] of palmPieces(t.h, false, t.seed).entries()) {
    const m = p.matrix.clone().multiply(i === 0 ? new THREE.Matrix4().makeScale(1.45, 1, 1.45) : new THREE.Matrix4().makeScale(1.3, 1.22, 1.3));
    const g = p.geo.clone().applyMatrix4(m);
    g.translate(t.x, 0, t.z);
    mg.add(g, p.mat, p.cast);
  }
}

/** A street palm: the fan palm of s2FanPalm.ts, pale trunk, straw skirt and a sage-green crown, placed at the tree's spot. */
function fanInto(mg: Merger, trunk: THREE.Material, skirt: THREE.Material, fronds: THREE.Material[], t: Tree): void {
  const p = fanPalm(t.h, t.seed);
  for (const g of [p.trunk, p.skirt, p.fronds]) g.translate(t.x, 0, t.z);
  mg.add(p.trunk, trunk, true);
  mg.add(p.skirt, skirt, false);
  mg.add(p.fronds, fronds[t.seed % fronds.length], true);
}

/** The deterministic 0..1 stream of a tree's seed. */
function stream(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Plants the street trees: palms from the Strip's palm builder, shade trees as above; each is solid (trunk width). */
export function plantStreetTrees(b: DistrictBuilder, trees: readonly PlantedTree[]): void {
  if (!trees.length) return;
  const mg = new Merger();
  const trunk = b.res.material(new THREE.MeshStandardMaterial({ color: 0x5a4331, roughness: 1 }));
  const leaf = GREENS.map((c) => b.res.material(new THREE.MeshStandardMaterial({ color: c, roughness: 1 })));
  // the fan palms' own three materials: a pale trunk, a straw skirt, two sage greens for the crowns (double-sided: a frond is one sheet)
  const fanTrunk = b.res.material(new THREE.MeshStandardMaterial({ color: 0x9b8760, roughness: 1 }));
  const fanSkirt = b.res.material(new THREE.MeshStandardMaterial({ color: 0x9a8a58, roughness: 1, side: THREE.DoubleSide }));
  const fanLeaf = [0x7d9a55, 0x8aa65f].map((c) => b.res.material(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide })));
  for (const t of trees) {
    if (t.palm && t.canary) canaryInto(mg, t);
    else if (t.palm) fanInto(mg, fanTrunk, fanSkirt, fanLeaf, t);
    else shadeInto(mg, trunk, leaf, t);
    b.collider(t.x - 0.3, t.x + 0.3, t.z - 0.3, t.z + 0.3, 0, t.h, true);
  }
  adopt(b, mg.flush(b));
}

function shadeInto(mg: Merger, trunk: THREE.Material, leaf: THREE.Material[], t: Tree): void {
  const r = stream(t.seed + 11);
  const h = t.h;
  const trunkH = h * 0.38;
  const lean = (r() - 0.5) * 0.9;
  const lean2 = (r() - 0.5) * 0.9;
  const base = new THREE.Vector3(t.x, 0, t.z);
  const mid = new THREE.Vector3(t.x + lean * 0.4, trunkH * 0.55, t.z + lean2 * 0.4);
  const top = new THREE.Vector3(t.x + lean, trunkH, t.z + lean2);
  limb(mg, trunk, base, mid, 0.3, 0.24);
  limb(mg, trunk, mid, top, 0.24, 0.18);
  // four limbs from the top of the trunk into the crown
  const crownR = h * 0.34;
  const cy = trunkH + h * 0.27;
  const a0 = r() * 6.28;
  for (let k = 0; k < 4; k++) {
    const a = a0 + (k * Math.PI) / 2 + (r() - 0.5) * 0.4;
    const reach = crownR * (0.45 + r() * 0.25);
    const tip = new THREE.Vector3(top.x + Math.cos(a) * reach, cy + (r() - 0.3) * h * 0.1, top.z + Math.sin(a) * reach);
    limb(mg, trunk, new THREE.Vector3(top.x, trunkH * 0.95, top.z), tip, 0.13, 0.06);
  }
  // the crown: eight lobes, one on top, three low and wide, four around; lighter greens higher up
  const lobes: [number, number, number, number][] = [[0, 0.55, 0, 0.62]];
  for (let k = 0; k < 4; k++) {
    const a = a0 + (k * Math.PI) / 2 + 0.6;
    lobes.push([Math.cos(a) * crownR * 0.62, 0.15 + (r() - 0.5) * 0.12, Math.sin(a) * crownR * 0.62, 0.52 + r() * 0.1]);
  }
  for (let k = 0; k < 3; k++) {
    const a = a0 + (k * 2 * Math.PI) / 3 + 1.1;
    lobes.push([Math.cos(a) * crownR * 0.42, 0.62 + r() * 0.12, Math.sin(a) * crownR * 0.42, 0.46 + r() * 0.1]);
  }
  for (const [lx, ly, lz, lr] of lobes) {
    const rad = crownR * lr * 1.25;
    const g = new THREE.SphereGeometry(rad, 8, 6);
    g.scale(1.12, 0.78, 1.12);
    const tone = Math.min(3, Math.max(0, Math.round(ly * 3.2 + (r() - 0.5) * 1.4)));
    g.translate(top.x + lx, cy + ly * crownR, top.z + lz);
    mg.add(g, leaf[tone], true);
  }
}
