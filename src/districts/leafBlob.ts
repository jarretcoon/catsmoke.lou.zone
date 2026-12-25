// A clump of leaves for bushes and hedges: the twenty faces of an icosahedron with its corners pushed in and out and lit as if it were round,
// so it reads as foliage and not as a cut stone. Same triangle count as the plain solid. Pair it with a smooth-shaded material.
import * as THREE from 'three';

/** A clump of radius 1 about the origin; `seed` picks which corners stand out. Scale and place it as the caller likes. */
export function leafBlob(seed = 0): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // the same push for every face that meets at a corner, so the clump stays closed
    const h = Math.sin(v.x * 12.9898 + v.y * 78.233 + v.z * 37.719 + seed * 4.137) * 43758.5453;
    const k = 0.78 + (h - Math.floor(h)) * 0.44;
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  return g;
}

/** The leaves that stand out of a clump of radius 1, for the clumps beside the viewer (groves.ts): `count` small pointed leaves all over it, `size` of them, each bent
 *  along its middle, lit as the clump is. Without them its outline is twenty straight edges. */
export function leafCoat(seed: number, count = 300, size = 1): THREE.BufferGeometry {
  let q = seed * 7919 + 13;
  const r = (): number => (q = (q * 9301 + 49297) % 233280) / 233280;
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const [out, side, up, at, p] = Array.from({ length: 5 }, () => new THREE.Vector3());
  for (let i = 0; i < count; i++) {
    // evenly over the ball, none on its underside
    const y = 1 - (1.72 * (i + 0.5)) / count;
    const a = i * 2.399963 + r() * 0.5;
    const flat = Math.sqrt(1 - y * y);
    out.set(Math.cos(a) * flat, y, Math.sin(a) * flat);
    side.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(out).normalize();
    up.crossVectors(out, side).normalize();
    const [len, wide] = [(0.13 + r() * 0.1) * size, (0.036 + r() * 0.022) * size];
    const lift = 0.3 + r() * 0.6; // how far it stands off the clump
    at.copy(out).multiplyScalar(0.84 + r() * 0.18);
    const v = 0.72 + r() * 0.5;
    const point = (along: number, across: number, high: number): [number, number, number] => {
      p.copy(at).addScaledVector(up, along * len).addScaledVector(side, across * wide).addScaledVector(out, along * len * lift + high * wide);
      return [p.x, p.y, p.z];
    };
    const [foot, left, mid, right, tip] = [point(0, 0, 0), point(0.5, -1, 0.45), point(0.5, 0, 0), point(0.5, 1, 0.45), point(1, 0, 0.1)];
    for (const [f, shade] of [[[foot, mid, left], 0.86], [[foot, right, mid], 1], [[left, mid, tip], 0.94], [[mid, right, tip], 1.1]] as const) for (const c of f) {
      pos.push(...c);
      nor.push(out.x, out.y * 0.8 + 0.2, out.z);
      const s = v * shade * (c === foot ? 0.6 : 1);
      col.push(s, s, s * 0.92);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}
