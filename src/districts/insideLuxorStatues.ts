// The statues of the Luxor's insides on the true-size map: the ram-headed sphinxes on their plinths and the pharaohs on their thrones. One model of each,
// drawn wherever one stands.
import * as THREE from 'three';
import { Kit, glowMat, vcMat } from '../world/interiorKit';

const STONE = 0xd9c49c;
const STONE_DARK = 0xb39a72;
const GILT = 0xd4a640;
const INK = 0x2a2018;

/** A round body along a path in the plane x = 0: each ring is [y, z, half its width, half its depth]. */
function tube(rings: ReadonlyArray<readonly [y: number, z: number, rx: number, ry: number]>, seg = 14): THREE.BufferGeometry {
  const [pos, idx]: [number[], number[]] = [[], []];
  rings.forEach(([y, z, rx, ry], i) => {
    const [a, c] = [rings[Math.max(0, i - 1)], rings[Math.min(rings.length - 1, i + 1)]];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const [ty, tz] = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
    for (let j = 0; j < seg; j++) {
      const t = (j / seg) * Math.PI * 2;
      pos.push(Math.cos(t) * rx, y + Math.sin(t) * ry * tz, z - Math.sin(t) * ry * ty);
      if (i === 0) continue;
      const [p, q] = [(i - 1) * seg + j, (i - 1) * seg + ((j + 1) % seg)];
      idx.push(p, q, p + seg, q, q + seg, p + seg);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const ball = (sx: number, sy: number, sz: number, w = 12, h = 9): THREE.BufferGeometry => new THREE.SphereGeometry(1, w, h).scale(sx, sy, sz);

/** A ram's horn on the `s` side of his head: up from the brow, back and down round the ear and forward again, thinner to the tip, a groove every few centimetres. */
function horn(s: 1 | -1): THREE.BufferGeometry {
  const [n, seg] = [64, 8];
  const [pos, idx]: [number[], number[]] = [[], []];
  const at = (t: number): THREE.Vector3 => {
    const a = 1.05 + t * 5.5;
    const r = 0.34 - t * 0.07;
    return new THREE.Vector3(s * (0.24 + t * 0.2), 2.93 + Math.sin(a) * r, 1.06 + Math.cos(a) * r);
  };
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = at(t);
    const dir = at(Math.min(1, t + 0.01)).sub(at(Math.max(0, t - 0.01))).normalize();
    const u = new THREE.Vector3(1, 0, 0).cross(dir).normalize();
    const v = dir.clone().cross(u);
    const r = i === n ? 0.004 : 0.135 * (1 - t * 0.78) * (i % 4 === 0 ? 0.84 : 1);
    for (let j = 0; j < seg; j++) {
      const b = (j / seg) * Math.PI * 2;
      pos.push(p.x + (u.x * Math.cos(b) + v.x * Math.sin(b)) * r, p.y + (u.y * Math.cos(b) + v.y * Math.sin(b)) * r, p.z + (u.z * Math.cos(b) + v.z * Math.sin(b)) * r);
      if (i === 0) continue;
      const [a, q] = [(i - 1) * seg + j, (i - 1) * seg + ((j + 1) % seg)];
      idx.push(a, q, a + seg, q, q + seg, a + seg);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A ram-headed sphinx, lying on his plinth and looking along +z, a small king standing between his paws. */
function ram(k: Kit): void {
  const stone = vcMat(0.85);
  // the plinth: a foot, a carved body, a rolled edge and a line of light under the slab he lies on
  k.box(stone, STONE_DARK, 0, 0.09, 0, 2.14, 0.18, 4.84);
  k.box(stone, STONE_DARK, 0, 0.5, 0, 1.9, 0.66, 4.6);
  k.box(stone, STONE, 0, 0.88, 0, 2.06, 0.12, 4.76);
  k.box(glowMat(), 0xfff0d0, 0, 0.965, 0, 1.96, 0.05, 4.66);
  k.box(stone, STONE, 0, 1.04, 0, 1.8, 0.1, 4.5);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = -2 + i * 0.5;
      k.box(stone, 0x8a7450, s * 0.955, 0.5, z - 0.25, 0.02, 0.56, 0.025);
      if (i < 8) k.box(stone, 0x8a7450, s * 0.955, 0.42 + (i % 3) * 0.08, z, 0.02, 0.1 + (i % 2) * 0.16, 0.08 + (i % 3) * 0.08);
    }
    k.box(stone, 0x8a7450, s * 0.62, 0.5, 2.305, 0.03, 0.56, 0.02);
  }
  // the lion's body: rump, waist and chest in one, haunches with the hind feet, and the long front legs with their toes
  k.add(tube([[1.6, -2.12, 0.03, 0.03], [1.62, -2.02, 0.34, 0.34], [1.66, -1.7, 0.56, 0.55], [1.68, -1.2, 0.6, 0.59], [1.65, -0.5, 0.5, 0.54], [1.66, 0.1, 0.5, 0.56], [1.72, 0.6, 0.55, 0.62], [1.78, 1, 0.5, 0.6], [1.8, 1.24, 0.34, 0.44], [1.8, 1.36, 0.03, 0.03]], 18), stone, STONE);
  for (const s of [-1, 1]) {
    k.add(ball(0.25, 0.46, 0.64), stone, STONE, s * 0.48, 1.5, -1.3, 0, 0.25);
    k.at(s * 0.62, 0, 0, 0, () => {
      k.add(tube([[1.2, -1.75, 0.02, 0.02], [1.2, -1.65, 0.13, 0.12], [1.2, -0.95, 0.14, 0.12], [1.18, -0.7, 0.15, 0.1], [1.16, -0.56, 0.02, 0.02]], 10), stone, STONE);
    });
    k.at(s * 0.4, 0, 0, 0, () => {
      k.add(tube([[1.5, 0.55, 0.02, 0.02], [1.42, 0.7, 0.2, 0.3], [1.28, 1.05, 0.18, 0.2], [1.23, 1.6, 0.16, 0.14], [1.21, 1.95, 0.19, 0.13], [1.18, 2.12, 0.17, 0.1], [1.16, 2.18, 0.02, 0.02]], 12), stone, STONE);
      for (const u of [-0.06, 0.06]) k.box(stone, 0x8a7450, u, 1.24, 2.1, 0.018, 0.1, 0.16);
    });
  }
  // the tail, laid along his right side
  k.at(0.66, 0, 0, 0, () => k.add(tube([[1.2, -2.02, 0.02, 0.02], [1.24, -1.9, 0.05, 0.05], [1.34, -1.72, 0.045, 0.045], [1.62, -1.55, 0.04, 0.04], [1.72, -1.3, 0.04, 0.04], [1.62, -1.08, 0.07, 0.07], [1.54, -0.98, 0.01, 0.01]], 7), stone, STONE));
  // the neck in its heavy wig, lock under lock
  const wig: [number, number, number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const r = (0.54 - t * 0.2) * (i % 2 ? 0.93 : 1);
    wig.push([1.86 + t * 1.1, 0.78 + t * 0.24, r, r]);
  }
  k.add(tube(wig, 16), stone, STONE);
  for (const s of [-1, 1]) k.at(s * 0.27, 0, 0, 0, () => k.add(tube([[2.62, 1.16, 0.04, 0.04], [2.5, 1.22, 0.13, 0.1], [2.3, 1.3, 0.15, 0.11], [2.28, 1.31, 0.13, 0.09], [2.1, 1.36, 0.16, 0.11], [2.08, 1.36, 0.14, 0.09], [1.9, 1.38, 0.15, 0.1], [1.84, 1.38, 0.03, 0.03]], 10), stone, STONE));
  // his head: skull, cheeks and the long nose of a ram
  k.add(tube([[2.98, 0.72, 0.03, 0.03], [3, 0.8, 0.22, 0.22], [3.03, 1.02, 0.31, 0.31], [2.99, 1.3, 0.29, 0.29], [2.9, 1.52, 0.22, 0.25], [2.8, 1.76, 0.17, 0.2], [2.73, 1.93, 0.165, 0.165], [2.69, 2.02, 0.12, 0.12], [2.67, 2.06, 0.02, 0.02]], 16), stone, STONE);
  for (const s of [-1, 1] as const) {
    k.add(ball(0.05, 0.07, 0.11, 10, 7), stone, STONE, s * 0.25, 3.05, 1.4, s * 0.35);
    k.add(ball(0.03, 0.035, 0.07, 8, 6), stone, INK, s * 0.285, 3.045, 1.42, s * 0.35);
    k.add(ball(0.02, 0.02, 0.05, 6, 5), stone, INK, s * 0.09, 2.76, 2.0, s * 0.6);
    k.box(stone, 0x7a6644, s * 0.1, 2.635, 1.88, 0.012, 0.018, 0.26, s * 0.3, 0.38);
    k.add(ball(0.07, 0.06, 0.16, 9, 6), stone, STONE, s * 0.36, 2.9, 1.1, s * 0.5);
    k.add(horn(s), stone, STONE_DARK);
  }
  // the small king
  k.box(stone, STONE, 0, 1.13, 1.62, 0.3, 0.1, 0.34);
  k.add(tube([[1.16, 1.6, 0.11, 0.09], [1.5, 1.6, 0.1, 0.08], [1.58, 1.6, 0.09, 0.07], [1.86, 1.6, 0.15, 0.09], [1.92, 1.6, 0.05, 0.05], [1.97, 1.6, 0.05, 0.05]], 10), stone, STONE);
  k.add(ball(0.065, 0.08, 0.07, 8, 7), stone, STONE, 0, 2.03, 1.61);
  k.add(tube([[1.88, 1.57, 0.16, 0.06], [2.04, 1.57, 0.13, 0.075], [2.12, 1.58, 0.08, 0.07], [2.14, 1.58, 0.01, 0.01]], 10), stone, STONE_DARK);
}

/** A pharaoh on his throne, 9 m high, looking along +z: hands on his knees, a striped headcloth, the cobra on his brow. */
function pharaoh(k: Kit): void {
  const stone = vcMat(0.85);
  k.box(stone, STONE_DARK, 0, 0.16, 0, 4.3, 0.32, 5.9);
  k.box(stone, STONE_DARK, 0, 0.66, 0, 4, 0.8, 5.6);
  k.box(stone, STONE, 0, 1.13, 0, 4.24, 0.16, 5.84);
  k.box(stone, STONE, 0, 2.6, -1.4, 3.2, 2.8, 2.4); // the throne, and the slab at his back
  k.box(stone, STONE, 0, 4.7, -2.3, 3, 4.2, 0.6);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(stone, 0x9a8258, s * 1.61, 1.75 + i * 0.42, -1.4, 0.03, 0.07, 2.1);
  for (const s of [-1, 1]) {
    k.at(s * 0.62, 0, 0, 0, () => {
      k.add(tube([[3.55, -1.2, 0.05, 0.05], [3.6, -1, 0.56, 0.5], [3.62, 0.4, 0.52, 0.48], [3.58, 1.5, 0.46, 0.44], [3.5, 1.95, 0.36, 0.36], [3.4, 2.12, 0.04, 0.04]], 14), stone, STONE);
      k.add(tube([[1.2, 1.78, 0.3, 0.34], [1.6, 1.74, 0.29, 0.32], [2.4, 1.66, 0.42, 0.44], [3, 1.68, 0.4, 0.42], [3.5, 1.72, 0.42, 0.42], [3.85, 1.7, 0.28, 0.28], [3.92, 1.7, 0.02, 0.02]], 14), stone, STONE);
      k.add(tube([[1.42, 1.5, 0.05, 0.05], [1.44, 1.6, 0.3, 0.24], [1.4, 2.4, 0.38, 0.18], [1.33, 2.8, 0.36, 0.1], [1.3, 2.9, 0.03, 0.03]], 12), stone, STONE);
      for (let t = 0; t < 4; t++) k.box(stone, 0x9a8258, -0.24 + t * 0.16, 1.42, 2.72, 0.02, 0.16, 0.3);
    });
    k.at(s * 1.24, 0, 0, 0, () => {
      k.add(tube([[4.35, -0.86, 0.28, 0.3], [5.2, -0.92, 0.33, 0.36], [6, -0.95, 0.4, 0.42], [6.4, -0.95, 0.3, 0.34], [6.5, -0.95, 0.03, 0.03]], 12), stone, STONE);
    });
    k.at(s * 0.98, 0, 0, 0, () => {
      k.add(tube([[4.3, -1.1, 0.05, 0.05], [4.32, -0.95, 0.28, 0.28], [4.24, 0.5, 0.22, 0.22], [4.17, 1.1, 0.2, 0.16], [4.13, 1.75, 0.24, 0.1], [4.1, 1.95, 0.03, 0.03]], 12), stone, STONE);
      for (const t of [-0.1, 0, 0.1]) k.box(stone, 0x9a8258, t, 4.225, 1.68, 0.018, 0.03, 0.4);
    });
  }
  // the kilt, the body with its shoulders and the collar
  k.add(tube([[3.95, -0.95, 0.9, 0.62], [4.5, -0.98, 0.76, 0.56], [5, -1, 0.82, 0.56], [5.8, -1, 1.12, 0.62], [6.25, -1, 1.2, 0.56], [6.5, -1, 0.8, 0.46], [6.65, -1, 0.4, 0.4], [7, -0.95, 0.34, 0.36]], 18), stone, STONE);
  k.box(stone, GILT, 0, 4.32, -0.36, 1.5, 0.2, 0.1);
  k.box(stone, 0x3a5a9a, 0, 3.98, 0.2, 0.42, 0.06, 1.7, 0, 0.06);
  for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.52 + i * 0.14, 0.07, 6, 20, Math.PI).rotateX(Math.PI), stone, i % 2 ? 0x3a5a9a : GILT, 0, 6.52, -0.46 - i * 0.012, 0, -0.18);
  // the headcloth, stripe over stripe: narrow at the crown, wide at the ears, down onto the shoulders
  const half = (y: number): number => (y > 7.9 ? 0.86 * Math.sqrt(Math.max(0.05, 1 - ((y - 7.9) / 0.78) ** 2)) : 0.86 + (7.9 - y) * 0.3);
  for (let i = 0; i < 17; i++) {
    const y = 8.6 - i * 0.12;
    k.box(vcMat(0.6), i % 2 ? 0x3a5a9a : GILT, 0, y, -1.02, half(y) * 2, 0.122, y > 7.9 ? 1.1 * (half(y) / 0.86) : 0.95);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box(vcMat(0.6), i % 2 ? 0x3a5a9a : GILT, s * (0.86 - i * 0.018), 6.62 - i * 0.12, -0.42, 0.44, 0.122, 0.16);
  k.box(vcMat(0.5), GILT, 0, 8.12, -0.42, 1.2, 0.16, 0.3);
  // the face
  k.add(tube([[6.88, -0.5, 0.1, 0.1], [6.98, -0.52, 0.32, 0.3], [7.25, -0.56, 0.48, 0.44], [7.6, -0.6, 0.55, 0.48], [7.95, -0.62, 0.55, 0.46], [8.15, -0.64, 0.5, 0.42]], 18), vcMat(0.75), STONE);
  k.add(tube([[7.74, -0.14, 0.05, 0.04], [7.55, -0.08, 0.07, 0.08], [7.38, -0.02, 0.11, 0.12], [7.33, -0.06, 0.09, 0.06]], 9), vcMat(0.75), STONE);
  for (const s of [-1, 1]) {
    k.add(ball(0.14, 0.06, 0.04, 10, 7), vcMat(0.4), 0xf4ecd8, s * 0.23, 7.68, -0.165, s * 0.3);
    k.add(ball(0.055, 0.056, 0.03, 8, 6), vcMat(0.3), INK, s * 0.23, 7.68, -0.135, s * 0.3);
    k.box(vcMat(0.6), INK, s * 0.27, 7.63, -0.15, 0.34, 0.03, 0.05, s * 0.36);
    k.box(vcMat(0.6), INK, s * 0.25, 7.83, -0.14, 0.34, 0.05, 0.07, s * 0.34, 0, s * -0.1);
    k.add(ball(0.08, 0.17, 0.1, 9, 7), vcMat(0.75), STONE, s * 0.62, 7.58, -0.55);
  }
  k.add(ball(0.19, 0.05, 0.07, 10, 6), vcMat(0.7), 0xb8906a, 0, 7.19, -0.15);
  k.add(ball(0.16, 0.05, 0.07, 10, 6), vcMat(0.7), 0xc09a72, 0, 7.12, -0.17);
  k.add(tube([[6.98, -0.24, 0.12, 0.1], [6.5, -0.2, 0.1, 0.09], [6.2, -0.1, 0.12, 0.1], [6.16, -0.08, 0.02, 0.02]], 8), vcMat(0.5), GILT);
  // the cobra on his brow
  k.add(tube([[8.1, -0.3, 0.07, 0.06], [8.25, -0.2, 0.09, 0.05], [8.45, -0.2, 0.15, 0.05], [8.62, -0.22, 0.09, 0.05], [8.68, -0.12, 0.06, 0.05], [8.66, -0.02, 0.01, 0.01]], 9), vcMat(0.5), GILT);
}

/** Draw `model` once and stand it at every one of `places`: metres of the group, the way it looks, how large. */
export function stand(g: THREE.Group, model: (k: Kit) => void, places: ReadonlyArray<readonly [x: number, y: number, z: number, rot: number, scale?: number]>): void {
  if (!places.length) return;
  const [k, tmp] = [new Kit(), new THREE.Group()];
  model(k);
  const m = new THREE.Matrix4();
  for (const part of k.flush(tmp)) {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material as THREE.Material, places.length);
    places.forEach(([x, y, z, rot, s = 1], i) => mesh.setMatrixAt(i, m.makeRotationY(rot).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = false;
    mesh.computeBoundingSphere();
    g.add(mesh);
  }
}

export const STATUES = { ram, pharaoh };
