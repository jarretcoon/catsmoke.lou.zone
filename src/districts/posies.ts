// Bedding flowers for a mound of leaves: flat ones of five sides, one mesh with a colour at every corner.
import * as THREE from 'three';

/** Pansies in white, violet and yellow, as they bed them there. */
export const PANSIES = [0xffffff, 0x6a3fd0, 0xffd21f, 0xffffff, 0x9a5cf0];
/** `many` flat flowers of five sides over a mound `r` across, each leaning out the way the mound does. */
export function posies(r: number, many: number, seed: number, petals: readonly number[] = PANSIES, size = 1): THREE.BufferGeometry {
  const [pos, nor, col, index]: number[][] = [[], [], [], []];
  const [c, heart, n, u, v] = [new THREE.Color(), new THREE.Color(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < many; i++) {
    const d = Math.sqrt((i + 0.4) / many) * 0.88;
    const a = i * 2.399963 + seed;
    n.set(Math.cos(a) * d, 1.15, Math.sin(a) * d).normalize();
    u.set(0, 0, 1).cross(n).normalize();
    v.crossVectors(n, u);
    const mid = [Math.cos(a) * d * r, r * 0.5 * Math.sqrt(1 - d * d) + 0.05, Math.sin(a) * d * r];
    const s = (0.06 + ((i * 7 + seed) % 5) * 0.007) * size;
    c.setHex(petals[(seed + (i % 4 === 3 ? 2 : 0)) % petals.length]);
    // (a pansy: its middle is a darker spot of the same colour)
    heart.copy(c).multiplyScalar(0.55);
    const first = pos.length / 3;
    pos.push(...mid);
    col.push(heart.r, heart.g, heart.b);
    nor.push(n.x, n.y, n.z);
    for (let k = 0; k < 5; k++) {
      const q = (k / 5) * Math.PI * 2 + i;
      for (let j = 0; j < 3; j++) pos.push(mid[j] + (u.getComponent(j) * Math.cos(q) + v.getComponent(j) * Math.sin(q)) * s + n.getComponent(j) * 0.02);
      col.push(c.r, c.g, c.b);
      nor.push(n.x, n.y, n.z);
      index.push(first, first + 1 + k, first + 1 + ((k + 1) % 5));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}
