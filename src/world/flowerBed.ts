// The flowers of a planter: small five-petal blooms sitting on a leafy mound and leaning out from it, in drifts of one color with a few strays, the
// way the resorts bed them out along the sidewalk. One geometry with its colors in the corners, so a whole front's flowers are one draw.
import * as THREE from 'three';

/** One mound of leaves under them: its middle and its reach, along the planter (z), across it (x) and up. */
export interface Mound {
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

const PINK = [0xe0558a, 0xf08ab0];
const GOLD = [0xf0b42e, 0xf6cf5a];
const WHITE = [0xf6f0e6, 0xffffff];
const RED = [0xc92a34, 0xe0504a];
const VIOLET = [0x7a4fc0, 0x9a78d8];
/** The drifts of a bed from one end to the other. */
const DRIFTS = [[PINK, WHITE, PINK], [GOLD, RED, GOLD], [VIOLET, WHITE, PINK], [RED, WHITE, RED], [WHITE, VIOLET, GOLD]];
/** The leaves' faces lie a little inside the round of their mound (leafBlob.ts). */
const LEAF = 0.92;
const PETALS = 5;
/** Half a petal's outline from the heart to the tip, one unit long: [along, out to the side, up]. */
const PETAL = [[0.12, 0.05, 0], [0.62, 0.36, 0.2], [1, 0.16, 0.16]];

/** `count` blooms over the mounds of a bed `long` metres long, about the bed's own middle. `seed` picks the colors and the places. */
export function blooms(mounds: readonly Mound[], long: number, count: number, seed: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const drifts = DRIFTS[seed % DRIFTS.length];
  const color = new THREE.Color();
  const heart = new THREE.Color();
  const up = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const p = new THREE.Vector3();
  const of = (k: number, by: number) => ((((seed % 89) + 1) * 0.317 + 0.5 + k * by) % 1);
  for (let i = 0; i < count; i++) {
    const z = (of(i, 0.7548776662466927) - 0.5) * long;
    const x = (of(i, 0.5698402909980532) - 0.5) * 2 * mounds[0].rx * 0.94;
    // on whichever mound is highest here, leaning the way its side does
    let top = -Infinity;
    for (const m of mounds) {
      const [u, w] = [x / m.rx, (z - m.z) / m.rz];
      const h = 1 - u * u - w * w;
      if (h <= 0.15 || m.y + m.ry * LEAF * Math.sqrt(h) <= top) continue;
      top = m.y + m.ry * LEAF * Math.sqrt(h);
      up.set(u / m.rx, Math.sqrt(h) / m.ry, w / m.rz).normalize();
    }
    if (top === -Infinity) continue;
    at.set(x, top, z).addScaledVector(up, 0.05);
    const stray = i % 9 === 4;
    const drift = drifts[Math.min(2, Math.floor((z / long + 0.5 + (stray ? 0.34 : 0)) * 3) % 3)];
    color.setHex(drift[i % 2]);
    heart.setHex(drift === GOLD ? 0x7a3c14 : 0xf2c23a);
    const r = 0.058 + of(i, 0.41421356) * 0.026;
    turn.setFromUnitVectors(Y, up).multiply(spin.setFromAxisAngle(Y, i * 2.4));
    const corner = (along: number, side: number, y: number, a: number, c: THREE.Color, shade: number) => {
      p.set(Math.cos(a) * along - Math.sin(a) * side, y, Math.sin(a) * along + Math.cos(a) * side).multiplyScalar(r).applyQuaternion(turn).add(at);
      positions.push(p.x, p.y, p.z);
      colors.push(c.r * shade, c.g * shade, c.b * shade);
    };
    for (let k = 0; k < PETALS; k++) {
      const a = (k / PETALS) * Math.PI * 2;
      const [foot, wide, tip] = PETAL;
      // foot, the two shoulders, the two corners of the tip: three triangles, darker toward the heart
      const five = [[foot[0], 0, foot[2], 0.55], [wide[0], -wide[1], wide[2], 0.9], [tip[0], -tip[1], tip[2], 1], [tip[0], tip[1], tip[2], 1], [wide[0], wide[1], wide[2], 0.9]];
      for (const t of [[0, 2, 1], [0, 3, 2], [0, 4, 3]]) for (const n of t) corner(five[n][0], five[n][1], five[n][2], a, color, five[n][3]);
    }
    for (let k = 0; k < 4; k++) {
      const [a, c] = [k, k + 1].map((n) => (n / 4) * Math.PI * 2);
      corner(0, 0, 0.2, 0, heart, 1);
      corner(0.24, 0, 0.07, c, heart, 0.8);
      corner(0.24, 0, 0.07, a, heart, 0.8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
