import * as THREE from 'three';
import { Kit, vcMat } from './interiorKit';

/*
 * What swims in the tanks of the city (Shark Reef, the Atlantis of the Forum Shops, the Silverton): every animal lies along +x, nose forward, one merged mesh each.
 */

/** A small reef fish (body, tail, dorsal fin) of length `len`, pointing along +x, centred on the origin. */
export function fishParts(len: number): THREE.BufferGeometry[] {
  const body = new THREE.SphereGeometry(1, 8, 6).scale(len * 0.5, len * 0.2, len * 0.1);
  const tail = new THREE.ConeGeometry(len * 0.17, len * 0.3, 4).scale(1, 1, 0.25).rotateZ(-Math.PI / 2).translate(-len * 0.58, 0, 0);
  const fin = new THREE.ConeGeometry(len * 0.1, len * 0.22, 4).scale(1, 1, 0.25).translate(-len * 0.05, len * 0.24, 0);
  return [body, tail, fin];
}

export function placed(g: THREE.BufferGeometry, x: number, y: number, z: number, ry: number): THREE.BufferGeometry {
  g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

export function shark(L: number, top: number, belly: number, extra: 'sand-tiger' | 'nurse' | 'saw' = 'sand-tiger'): THREE.Group {
  const k = new Kit();
  const m = vcMat(0.5);
  const flat = extra !== 'sand-tiger';
  k.add(new THREE.SphereGeometry(1, 12, 8).scale(L * 0.46, L * (flat ? 0.07 : 0.1), L * (flat ? 0.12 : 0.11)), m, top);
  k.add(new THREE.SphereGeometry(1, 10, 6).scale(L * 0.4, L * 0.05, L * 0.1), m, belly, L * 0.02, -L * 0.04, 0);
  k.add(new THREE.ConeGeometry(L * 0.05, L * 0.18, 4).scale(1, 1, 0.25), m, top, -L * 0.04, L * (flat ? 0.11 : 0.14), 0);
  k.add(new THREE.ConeGeometry(L * 0.06, L * 0.3, 4).scale(1, 1, 0.3).rotateZ(Math.PI / 2 + 0.25), m, top, -L * 0.55, L * 0.07, 0);
  k.add(new THREE.ConeGeometry(L * 0.05, L * 0.2, 4).scale(1, 1, 0.3).rotateZ(Math.PI / 2 - 0.5), m, belly, -L * 0.52, -L * 0.04, 0);
  for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(L * 0.05, L * 0.22, 4).scale(1, 1, 0.2).rotateX(s * (Math.PI / 2 + 0.3)), m, top, L * 0.12, -L * 0.03, s * L * 0.09);
  if (extra === 'saw') {
    // a long flat snout with a row of teeth down each edge
    k.add(new THREE.BoxGeometry(L * 0.38, L * 0.02, L * 0.06), m, 0xcfc6b4, L * 0.62, 0, 0);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(L * 0.012, L * 0.04, 3).rotateX(s * Math.PI / 2), m, 0xf2ece0, L * (0.5 + i * 0.05), 0, s * L * 0.04);
  }
  if (extra === 'nurse') for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(L * 0.012, L * 0.07, 3).rotateX(s * Math.PI / 2), m, 0xcfc6b4, L * 0.44, -L * 0.04, s * L * 0.025);
  const g = new THREE.Group();
  k.flush(g);
  return g;
}

export function ray(r: number, top: number, belly: number): THREE.Group {
  const k = new Kit();
  const m = vcMat(0.55);
  k.add(new THREE.SphereGeometry(1, 12, 6).scale(r * 0.75, r * 0.07, r * 1.15), m, top);
  k.add(new THREE.SphereGeometry(1, 10, 5).scale(r * 0.6, r * 0.05, r * 0.95), m, belly, 0, -r * 0.05, 0);
  k.add(new THREE.SphereGeometry(1, 8, 6).scale(r * 0.3, r * 0.14, r * 0.28), m, top, r * 0.55, r * 0.02, 0);
  k.add(new THREE.ConeGeometry(r * 0.03, r * 1.5, 4).rotateZ(Math.PI / 2), m, top, -r * 1.4, 0, 0);
  const g = new THREE.Group();
  k.flush(g);
  return g;
}

export function turtle(S: number): THREE.Group {
  const k = new Kit();
  const m = vcMat(0.6);
  k.add(new THREE.SphereGeometry(1, 12, 8).scale(0.6 * S, 0.22 * S, 0.5 * S), m, 0x4a6a3a);
  k.add(new THREE.SphereGeometry(1, 10, 6).scale(0.5 * S, 0.1 * S, 0.42 * S), m, 0xe0d4a0, 0, -0.14 * S, 0);
  k.add(new THREE.SphereGeometry(1, 8, 6).scale(0.18 * S, 0.12 * S, 0.12 * S), m, 0x7a8a4a, 0.66 * S, 0.02 * S, 0);
  for (const s of [-1, 1]) {
    k.add(new THREE.SphereGeometry(1, 8, 5).scale(0.38 * S, 0.04 * S, 0.14 * S), m, 0x6a8a4a, 0.3 * S, -0.04 * S, s * 0.62 * S);
    k.add(new THREE.SphereGeometry(1, 8, 5).scale(0.2 * S, 0.04 * S, 0.1 * S), m, 0x6a8a4a, -0.42 * S, -0.04 * S, s * 0.32 * S);
  }
  const g = new THREE.Group();
  k.flush(g);
  return g;
}

/** A school: fish placed round a circle (radius r0…r1, heights y0…y1) in one merged mesh on a pivot at (cx, cz). */
export function school(parent: THREE.Group, cx: number, cz: number, n: number, len: number, bodyC: number, finC: number, r0: number, r1: number, y0: number, y1: number, dir: 1 | -1, seed: number): THREE.Group {
  const sk = new Kit();
  const m = vcMat(0.5);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed + Math.sin(i * 2.1) * 0.25;
    const r = r0 + (r1 - r0) * ((i * 0.618 + seed) % 1);
    const y = y0 + (y1 - y0) * ((i * 0.37 + seed * 0.5) % 1);
    const ry = -a - (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    const [body, tail, fin] = fishParts(len * (0.85 + ((i * 7) % 5) * 0.06));
    sk.add(placed(body, Math.cos(a) * r, y, Math.sin(a) * r, ry), m, bodyC);
    sk.add(placed(tail, Math.cos(a) * r, y, Math.sin(a) * r, ry), m, finC);
    sk.add(placed(fin, Math.cos(a) * r, y, Math.sin(a) * r, ry), m, finC);
  }
  const pivot = new THREE.Group();
  pivot.position.set(cx, 0, cz);
  parent.add(pivot);
  sk.flush(pivot);
  return pivot;
}
