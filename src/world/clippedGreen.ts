// Greenery for pots and planters: a clipped ball of box or holly with its leaves, for topiary and for the green under a bed of flowers, and the crown of a
// potted palm. One geometry each, with its colors in the corners.
import * as THREE from 'three';

const SUN = new THREE.Color(0xb4c46a);
/** A leaf from its foot to its tip, one unit long: a kite of two triangles. */
const LEAF = [[-0.5, 0], [0.05, -0.32], [0.5, 0], [0.05, 0.32]];

/** A ball of radius `r` about the origin with `count` leaves `size` metres long standing off it. `seed` turns them and picks their greens, round `tint`; `detail` is how round the ball under them is. */
export function clippedBall(r: number, count: number, size = 0.085, seed = 1, tint = 0x2c5f31, detail = 2): THREE.BufferGeometry {
  const dark = new THREE.Color(tint);
  const deep = dark.clone().multiplyScalar(0.55);
  const light = dark.clone().lerp(SUN, 0.45);
  const core = new THREE.IcosahedronGeometry(r * 0.95, detail); // (a polyhedron has no index: every corner is its own)
  const cp = core.getAttribute('position');
  const positions = Array.from(cp.array);
  const normals = positions.map((v) => v / (r * 0.95));
  const colors: number[] = [];
  for (let i = 0; i < cp.count; i++) colors.push(deep.r, deep.g, deep.b);
  core.dispose();
  const of = (i: number, by: number): number => (seed * 0.317 + i * by) % 1;
  const c = new THREE.Color();
  const out = new THREE.Vector3();
  const side = new THREE.Vector3();
  const along = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const a = i * 2.399963 + seed;
    out.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
    side.set(0, 1, 0).cross(out).normalize().applyAxisAngle(out, of(i, 0.754877) * Math.PI * 2);
    along.crossVectors(out, side).addScaledVector(out, 0.35 + of(i, 0.569840) * 0.45).normalize(); // the tip stands off the ball
    const long = size * (0.8 + of(i, 0.414213) * 0.45);
    c.copy(dark).lerp(light, 0.12 + of(i, 0.618034) * 0.5 + Math.max(0, y) * 0.3);
    for (const k of [0, 2, 1, 0, 3, 2]) {
      const [l, w] = LEAF[k];
      p.copy(out).multiplyScalar(r).addScaledVector(along, (l + 0.3) * long).addScaledVector(side, w * long);
      positions.push(p.x, p.y, p.z);
      normals.push(out.x, out.y, out.z);
      const shade = k === 0 ? 0.62 : 1;
      colors.push(c.r * shade, c.g * shade, c.b * shade);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

/** Pairs of leaflets along a frond. */
const PAIRS = 11;

/** The crown of a palm about the top of its trunk: `count` fronds `long` metres long, the inner ones standing, the outer ones hanging. Seen from both sides. */
export function palmCrown(long: number, count = 15, seed = 1): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const of = (i: number, by: number): number => (seed * 0.317 + i * by) % 1;
  const green = new THREE.Color();
  const stem = new THREE.Color(0x8a9a4a);
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, color: THREE.Color, foot: number): void => {
    for (const [p, s] of [[a, foot], [b, 1], [c, 1], [a, foot], [c, 1], [b, 1]] as const) {
      positions.push(p.x, p.y, p.z);
      // lit from above on both faces: a leaf lets the light through
      const l = Math.hypot(p.x, p.z) + 0.001;
      normals.push((p.x / l) * 0.35, 0.94, (p.z / l) * 0.35);
      colors.push(color.r * s, color.g * s, color.b * s);
    }
  };
  for (let i = 0; i < count; i++) {
    const age = i / (count - 1); // 0 the newest, in the middle, to 1 the oldest, at the skirt
    const a = i * 2.399963 + seed;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const rise = 1.25 - age * 1.05 + of(i, 0.754877) * 0.12;
    const bend = 1.5 + age * 0.55;
    const reach = long * (0.82 + of(i, 0.569840) * 0.26) * (0.8 + 0.2 * Math.sin(age * Math.PI));
    // the rib: it sets out at `rise` over the ground and bends over as it goes
    const rib: THREE.Vector3[] = [new THREE.Vector3(ca * 0.05, 0, sa * 0.05)];
    for (let k = 1; k <= PAIRS; k++) {
      const e = rise - bend * ((k - 0.5) / PAIRS) ** 1.35;
      const s = reach / PAIRS;
      rib.push(rib[k - 1].clone().add(new THREE.Vector3(ca * Math.cos(e) * s, Math.sin(e) * s, sa * Math.cos(e) * s)));
    }
    green.setHex(0x3f7d38).lerp(new THREE.Color(0x8aa84e), of(i, 0.414213) * 0.35 + (1 - age) * 0.2);
    const side = new THREE.Vector3(-sa, 0, ca);
    for (let k = 1; k <= PAIRS; k++) {
      const [from, to] = [rib[k - 1], rib[k]];
      const along = to.clone().sub(from).normalize();
      const w = 0.018 * (1.2 - k / PAIRS);
      tri(from.clone().addScaledVector(side, w), from.clone().addScaledVector(side, -w), to, stem, 1);
      const u = k / PAIRS;
      const leaf = long * 0.36 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.8)) ** 0.7;
      for (const s of [-1, 1]) {
        const tip = from.clone().addScaledVector(side, s * leaf * 0.8).addScaledVector(along, leaf * 0.62);
        tip.y -= leaf * (0.2 + age * 0.3);
        tri(from, from.clone().addScaledVector(along, (reach / PAIRS) * 0.85), tip, green, 0.6);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}
