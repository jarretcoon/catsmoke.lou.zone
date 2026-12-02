import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { cypressTree, mat, mesh, palmTree } from './props';
import { zFromS } from './strip';
import { makeSignTexture } from './textures';

/*
 * The Wynn Golf Club's course (north-a), laid over the striped turf, pond, waterfall and flagged greens that
 * buildWynnGolf (northStrip.ts) already puts down: three holes with their tees, mown fairways, fringed greens,
 * flags, sand bunkers, a second pond, terraced rolling berms the cat can climb (0.45 m steps), a cart path
 * loop with spurs to the tees, tee-box signs, two parked carts and groves of pine, cypress and palm kept off
 * the playing lines. Flat pieces merge into one vertex-coloured mesh; trees merge per material.
 */

type E = [x: number, z: number, rx: number, rz: number];

const X0 = 102;
const X1 = 178;
const Z_S = -423;
const Z_N = zFromS(2180) + 9 + 2.2;

const FAIRWAY: E[] = [
  // hole 1 (par 3): a short lane to the green by the old pavilion
  [124, -440, 4.2, 9],
  [120, -448, 4.6, 6],
  // hole 2 (par 4, dog-leg left): along the east side, up to the waterfall green
  [165, -462, 7, 12],
  [164.5, -488, 7.5, 13],
  [159, -514, 7.5, 12],
  [152, -535, 7, 10],
  // hole 3 (par 5): west along the north end
  [152, -592, 12, 6.5],
  [134, -588, 11, 6],
  [124, -578, 8, 7],
];
const GREENS: E[] = [
  [116, -455, 5.6, 5.6],
  [150, -548, 6.4, 6],
  [118, -571, 5.8, 5.4],
];
const TEES: Array<[number, number, number, number, string]> = [
  [128, -430, 4.2, 3, 'HOLE 1  •  PAR 3  •  138 YDS'],
  [165, -444, 4.4, 3, 'HOLE 2  •  PAR 4  •  412 YDS'],
  [168, -596, 4.4, 3, 'HOLE 3  •  PAR 5  •  548 YDS'],
];
const BUNKERS: E[] = [
  [121.5, -458.5, 2.6, 1.8],
  [110, -452, 3, 1.9],
  [170.5, -500, 3, 4.5],
  [143, -545, 2.8, 2.2],
  [158, -552, 3.4, 2.2],
  [124, -590, 3, 2],
  [112, -570, 2.8, 2],
];
const PONDS: E[] = [[136, -549, 5.2, 3.6]];
/** Rolling berms: centre x, z, size w × d, number of 0.45 m terraces. */
const HILLS: Array<[number, number, number, number, number]> = [
  [114, -522, 15, 22, 3],
  [141, -566, 12, 10, 3],
  [166, -575, 12, 16, 3],
];
/** Cart path ribbons: x0, x1, z0, z1 (2.2 m wide). */
const PATHS: Array<[number, number, number, number]> = [
  [103.9, 106.1, -603, -426],
  [174, 176.2, -603, -426],
  [103.9, 177.1, -428.1, -425.9],
  [103.9, 177.1, -603, -600.9],
  [163.9, 166.1, -443, -426],
  [166.9, 169.1, -601, -597],
];
const OLD = { greens: [[150, -548], [116, -455]], pond: [130, -480, 12, 14] };

function insideE(e: E, x: number, z: number, m: number): boolean {
  const dx = (x - e[0]) / (e[2] + m);
  const dz = (z - e[1]) / (e[3] + m);
  return dx * dx + dz * dz < 1;
}
function blocked(x: number, z: number): boolean {
  for (const e of [...FAIRWAY, ...GREENS, ...BUNKERS, ...PONDS]) if (insideE(e, x, z, 2.5)) return true;
  if (insideE([OLD.pond[0], OLD.pond[1], OLD.pond[2], OLD.pond[3]], x, z, 6)) return true;
  if (x > 141 && x < 147.5 && z > -488 && z < -472) return true; // the waterfall rock
  for (const t of TEES) if (Math.abs(x - t[0]) < t[2] / 2 + 3 && Math.abs(z - t[1]) < t[3] / 2 + 3) return true;
  for (const h of HILLS) if (Math.abs(x - h[0]) < h[2] / 2 + 1 && Math.abs(z - h[1]) < h[3] / 2 + 1) return true;
  for (const p of PATHS) if (x > p[0] - 2 && x < p[1] + 2 && z > p[2] - 2 && z < p[3] + 2) return true;
  if (Math.abs(x - 108) < 4 && Math.abs(z + 500) < 4) return true; // the old pavilion
  for (const [gx, gz] of OLD.greens) if (Math.hypot(x - gx, z - gz) < 8.5) return true;
  return false;
}

function ellipse(rx: number, rz: number): THREE.BufferGeometry {
  const g = new THREE.CircleGeometry(1, 32);
  g.rotateX(-Math.PI / 2);
  g.scale(rx, 1, rz);
  return g;
}

function hash(i: number): number {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Merge loose objects into one mesh per material and add them to the world. */
function mergeInto(b: WorldBuilder, objs: THREE.Object3D[]): void {
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const o of objs) {
    o.updateMatrixWorld(true);
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      const g = m.geometry.clone();
      g.clearGroups();
      g.applyMatrix4(m.matrixWorld);
      const list = buckets.get(m.material as THREE.Material) ?? [];
      list.push(g);
      buckets.set(m.material as THREE.Material, list);
    });
  }
  for (const [material, geos] of buckets) {
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) continue;
    if (geos.length > 1) for (const g of geos) g.dispose();
    const m = new THREE.Mesh(merged, material);
    m.castShadow = true;
    m.receiveShadow = true;
    b.add(m);
  }
}

function pine(h: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.18, h * 0.3, 6), mat(0x5a3a22, 0.9), 0, h * 0.15, 0));
  const leaf = mat(seed % 2 ? 0x1f5a2c : 0x2a6a34, 0.9);
  g.add(mesh(new THREE.ConeGeometry(h * 0.3, h * 0.6, 8), leaf, 0, h * 0.5, 0));
  g.add(mesh(new THREE.ConeGeometry(h * 0.22, h * 0.5, 8), leaf, 0, h * 0.78, 0));
  return g;
}

export function buildGolfCourse(b: WorldBuilder): void {
  const k = new Kit();
  const flat = vcMat(0.95);
  const FW = 0x62a84a;
  const FRINGE = 0x6cb552;
  const GREEN = 0x7cc45c;
  // fairways, fringes, greens, tees, bunkers: each layer a few cm above the last
  for (const e of FAIRWAY) k.add(ellipse(e[2], e[3]), flat, FW, e[0], 0.03, e[1]);
  for (const e of GREENS) {
    k.add(ellipse(e[2] + 1.5, e[3] + 1.5), flat, FRINGE, e[0], 0.04, e[1]);
    k.add(ellipse(e[2], e[3]), flat, GREEN, e[0], 0.05, e[1]);
  }
  for (const e of BUNKERS) {
    k.add(ellipse(e[2] + 0.5, e[3] + 0.5), flat, 0xc8b88a, e[0], 0.045, e[1]);
    k.add(ellipse(e[2], e[3]), flat, 0xeadcb0, e[0], 0.055, e[1]);
  }
  for (const [x, z, w, d] of TEES) {
    k.box(flat, 0x7cc45c, x, 0.06, z, w, 0.04, d);
    k.box(flat, 0x8fd46c, x, 0.075, z, w - 0.6, 0.02, d - 0.6);
    for (const s of [-1, 1]) k.cyl(vcMat(0.5), s < 0 ? 0xf4f4f4 : 0x2a66cc, x + (s * (w - 0.5)) / 2, 0.22, z - d / 2 + 0.3, 0.1, 0.1, 0.3, 8);
  }
  for (const [x0, x1, z0, z1] of PATHS) {
    k.box(flat, 0xb7b2a6, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0);
    // a darker edge line each side
    if (x1 - x0 < 3) for (const e of [x0, x1]) k.box(flat, 0x8f8a7e, e, 0.07, (z0 + z1) / 2, 0.1, 0.02, z1 - z0);
    else for (const e of [z0, z1]) k.box(flat, 0x8f8a7e, (x0 + x1) / 2, 0.07, e, x1 - x0, 0.02, 0.1);
  }
  // flags on the greens (the first two greens' flags are in northStrip.ts; the third one is new)
  const pole = vcMat(0.5);
  k.cyl(pole, 0xf4f4f4, GREENS[2][0], 1.2, GREENS[2][1], 0.03, 0.03, 2.4, 5);
  k.box(pole, 0xd8202a, GREENS[2][0] + 0.4, 2.15, GREENS[2][1], 0.8, 0.5, 0.02);
  // a second pond with a rock rim
  for (const e of PONDS) {
    k.add(ellipse(e[2] + 0.6, e[3] + 0.6), flat, 0x7a6a5a, e[0], 0.035, e[1]);
    const water = mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshStandardMaterial({ color: 0x1f6f80, roughness: 0.06, metalness: 0.5, emissive: 0x08303a, emissiveIntensity: 0.3 }), e[0], 0.06, e[1]);
    water.rotation.x = -Math.PI / 2;
    water.scale.set(e[2], e[3], 1);
    b.add(water);
    b.waterZones.push({ name: 'Wynn Golf Pond', minX: e[0] - e[2] * 0.9, maxX: e[0] + e[2] * 0.9, minZ: e[1] - e[3] * 0.9, maxZ: e[1] + e[3] * 0.9, y: 0.06 });
    b.feature({ kind: 'water', x: e[0], z: e[1], w: e[2] * 2, d: e[3] * 2, color: '#1f6f80' });
  }
  const meshes = k.flush(b.root);
  for (const m of meshes) {
    m.castShadow = false;
    m.receiveShadow = true;
  }

  // rolling berms: terraced, 0.45 m steps the cat can climb, turf tops
  const earth = mat(0x6e5d44, 0.95);
  const turfTop = mat(0x52903c, 0.95);
  for (const [cx, cz, w, d, levels] of HILLS) {
    for (let i = 0; i < levels; i++) {
      const inset = i * 2.4;
      const lw = w - inset * 2;
      const ld = d - inset * 2;
      if (lw < 2 || ld < 2) break;
      b.box(cx, i * 0.45, cz, lw, 0.45, ld, earth);
      b.add(mesh(new THREE.BoxGeometry(lw - 0.1, 0.06, ld - 0.1), turfTop, cx, (i + 1) * 0.45 + 0.02, cz));
    }
  }

  // tee-box signs on posts, parked carts
  const post = mat(0x3a2a1c, 0.8);
  const cartBody = mat(0xf4f1ea, 0.6);
  const cartRoof = mat(0x1f5a30, 0.6);
  const dark = mat(0x222226, 0.8);
  for (const [x, z, w, , label] of TEES) {
    const face = new THREE.MeshStandardMaterial({ map: makeSignTexture(label, '#1f4a2c', '#f4efe0', 'WYNN GOLF CLUB', 'system-ui, Arial, sans-serif'), roughness: 0.7 });
    const edge = mat(0x8a6a44, 0.8);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.08), [edge, edge, edge, edge, face, face]);
    b.add(sign, x - w / 2 - 1.6, 1.4, z);
    b.add(mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), post, x - w / 2 - 2.5, 0.7, z));
    b.add(mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), post, x - w / 2 - 0.7, 0.7, z));
  }
  const carts: Array<[number, number]> = [
    [107.6, -436],
    [107.6, -588],
  ];
  for (const [x, z] of carts) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.2, 0.6, 2.2), cartBody, 0, 0.55, 0));
    g.add(mesh(new THREE.BoxGeometry(1.1, 0.12, 1.2), dark, 0, 0.9, -0.5));
    g.add(mesh(new THREE.BoxGeometry(1.3, 0.08, 1.8), cartRoof, 0, 1.75, -0.1));
    for (const sx of [-0.55, 0.55]) for (const sz of [-0.9, 0.5]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 5), dark, sx, 1.3, sz));
    for (const sx of [-0.62, 0.62]) for (const sz of [-0.75, 0.75]) g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 10).rotateZ(Math.PI / 2), dark, sx, 0.25, sz));
    g.position.set(x, 0, z);
    b.add(g);
    b.collider(x - 0.7, x + 0.7, z - 1.2, z + 1.2, 0, 1.8, true);
  }

  // groves of trees around the holes, never on a playing line
  const trees: THREE.Object3D[] = [];
  for (let i = 0; i < 130 && trees.length < 78; i++) {
    const x = X0 + 2 + hash(i * 3 + 1) * (X1 - X0 - 4);
    const z = Z_S - 3 - hash(i * 3 + 2) * (Z_S - Z_N - 6);
    if (blocked(x, z)) continue;
    const pick = hash(i * 3 + 3);
    const t = pick < 0.45 ? pine(4.6 + hash(i) * 2.2, i) : pick < 0.72 ? cypressTree(5 + hash(i + 9) * 2) : palmTree(6.4 + hash(i + 4) * 1.6, false, i);
    t.position.set(x, 0, z);
    trees.push(t);
  }
  mergeInto(b, trees);
  void OLD;
}
