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
