// Bedding flowers for a mound of leaves: small ones of five cupped petals, one mesh with a colour at every corner.
import * as THREE from 'three';

/** Pansies in white, violet and yellow, as they bed them there. */
export const PANSIES = [0xffffff, 0x6a3fd0, 0xffd21f, 0xffffff, 0x9a5cf0];
const PETALS = 5;

/** `many` flowers over a mound `r` across and `r * tall` high, each leaning out the way the mound does there. */
export function posies(r: number, many: number, seed: number, petals: readonly number[] = PANSIES, size = 1, tall = 0.5): THREE.BufferGeometry {
  const [pos, nor, col, index]: number[][] = [[], [], [], []];
  const [c, n, u, v, mid, p] = [new THREE.Color(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < many; i++) {
    const d = Math.sqrt((i + 0.4) / many) * 0.93;
    const a = i * 2.399963 + seed;
    const up = Math.sqrt(1 - d * d);
    n.set(Math.cos(a) * d, up / tall, Math.sin(a) * d).normalize();
    u.set(0, 0, 1).cross(n).normalize();
    v.crossVectors(n, u);
    mid.set(Math.cos(a) * d * r, r * tall * up, Math.sin(a) * d * r).addScaledVector(n, 0.03);
    const s = (0.044 + ((i * 7 + seed) % 5) * 0.004) * size;
    c.setHex(petals[(seed + (i % 4 === 3 ? 2 : 0)) % petals.length]);
    const first = pos.length / 3;
    /** `out` from the middle along the petal's way `q`, `high` over it, `shade` of the flower's colour. */
    const corner = (q: number, out: number, high: number, shade: number): void => {
      p.copy(mid).addScaledVector(u, Math.cos(q) * out * s).addScaledVector(v, Math.sin(q) * out * s).addScaledVector(n, high * s);
      pos.push(p.x, p.y, p.z);
      col.push(c.r * shade, c.g * shade, c.b * shade);
      nor.push(n.x, n.y, n.z);
    };
    // (its middle is a darker spot of the same colour)
    corner(0, 0, 0, 0.5);
    for (let k = 0; k < PETALS; k++) {
      const q = (k / PETALS) * Math.PI * 2 + i;
      const at = pos.length / 3;
      corner(q - 0.5, 0.8, 0.34, 0.88);
      corner(q, 1.06, 0.3, 1);
      corner(q + 0.5, 0.8, 0.34, 0.94);
      index.push(first, at, at + 1, first, at + 1, at + 2);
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
