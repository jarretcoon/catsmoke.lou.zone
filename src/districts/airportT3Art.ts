import * as THREE from 'three';
import { Kit, glowMat, vcMat } from '../world/interiorKit';
import type { SignSheet } from '../world/walkinKit';
import { canvasTex, prng, uvTo, type Px } from '../world/themedKit';

/*
 * The art of Terminal 3 (airportT3.ts), after photographs: "Rays", the coloured glass rods before the window at the west end; "Sunset Mirage" and "Cloud 9" on the
 * curb wall; "Mirare", the butterflies that make up airplanes over the escalators; "Blue Arroyo", the ribbons under the ceiling of the baggage claim; and
 * "Desert Sunrise", the bank of clouds. Metres of the hall's own numbers.
 */
type P3 = readonly [x: number, y: number, z: number];

/** A straight bar from one point to another, `w` wide and `h` thick. */
export function beam(k: Kit, m: THREE.Material, color: number, p: P3, q: P3, w: number, h = w): void {
  const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const flat = Math.hypot(dx, dz);
  k.box(m, color, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, w, h, Math.hypot(flat, dy), Math.atan2(dx, dz), -Math.atan2(dy, flat));
}

const mix = (stops: readonly number[], u: number): number => {
  const s = Math.min(0.999, Math.max(0, u)) * (stops.length - 1);
  const i = Math.floor(s);
  return new THREE.Color(stops[i]).lerp(new THREE.Color(stops[i + 1]), s - i).getHex();
};

/** Rods of coloured glass that hang in fans before the window (at `x`), and rise out of the floor's opening to meet them: green in the south, yellow, magenta in the north. */
export function rays(k: Kit, x: number): void {
  const r = prng(17);
  const hues = [0x3fae54, 0x1fd09a, 0x18a8c8, 0x2f6fd8, 0xe8d818, 0xf0e030, 0xe048b0, 0xb040c8, 0x7a6a98, 0x8a8494];
  const rod = (z: number, y: number, lean: number, len: number, depth: number, u: number): void => {
    const [s, c] = [Math.sin(lean) * len, Math.cos(lean) * len];
    const at = (t: number): P3 => [x + depth, y + c * t, z + s * t];
    // two colours, as the glass has from two sides
    beam(k, glowMat(), mix(hues, u), at(0), at(0.55), 0.07);
    beam(k, glowMat(), mix(hues, u + 0.1), at(0.55), at(0.96), 0.07);
    beam(k, vcMat(0.3, 0.8), 0x55585e, at(0.96), at(1.02), 0.05);
  };
  for (let i = 0; i < 34; i++) {
    const u = i / 33;
    const len = 2.6 + r() * 3.6;
    rod(11.9 - u * 23.8, 17.7 - len, Math.sin(u * 19) * 0.2, len, (i % 3) * 0.5, u);
  }
  for (let n = 0; n < 6; n++) for (let j = 0; j < 9; j++) {
    const u = (n + 0.5 + (j - 4) * 0.05) / 6;
    const a = (j - 4) * 0.085 * (n % 2 ? 1 : -1);
    rod(11.4 - ((n + 0.5) / 6) * 22.8 - (j - 4) * 0.3, 2.9 + (n % 3) * 1.3 + Math.abs(j - 4) * 0.12, a, 7.2 - Math.abs(j - 4) * 0.55 + r() * 0.8, 0.4 + (n % 2) * 0.6, u);
  }
}

const onWall = (g: THREE.BufferGeometry, r: Px, sheet: SignSheet): THREE.BufferGeometry => {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y));
  uvTo(g, r, sheet.size);
  return g;
};

/** The sun with its steel rays, and the flames of red and yellow glass that blow away from it to both sides: 27 m of the wall at `z`, which looks to +z. */
export function sunsetMirage(k: Kit, sheet: SignSheet, pic: { flame: Px; sun: Px }, cx: number, cy: number, z: number): void {
  const r = prng(23);
  const line = vcMat(0.45, 0.6);
  k.add(onWall(new THREE.CircleGeometry(0.72, 28), pic.sun, sheet), sheet.glow(), 0xffffff, cx, cy, z + 0.12);
  k.add(new THREE.CircleGeometry(0.8, 28), line, 0x3a3228, cx, cy, z + 0.1);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.2;
    k.add(new THREE.RingGeometry(0.95, 1.24, 12, 1, a, 1.17), line, 0x3a3228, cx, cy, z + 0.1);
    k.add(new THREE.RingGeometry(1.0, 1.19, 12, 1, a + 0.05, 1.07), glowMat(), 0xe6bc1c, cx, cy, z + 0.12);
  }
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const from = 1.42 + r() * 0.25;
    const len = 0.5 + r() * 1.1;
    const m = from + len / 2;
    k.box(vcMat(0.35, 0.7), i % 3 ? 0x9a948a : 0xc2bcb0, cx + Math.cos(a) * m, cy + Math.sin(a) * m, z + 0.07, len, 0.05 + r() * 0.05, 0.05, 0, 0, a);
  }
  const lens = (l: number, h: number): THREE.ShapeGeometry => {
    const s = new THREE.Shape();
    s.moveTo(-l / 2, -h * 0.1);
    s.bezierCurveTo(-l * 0.22, h * 0.75, l * 0.12, h * 0.55, l / 2, h * 0.08);
    s.bezierCurveTo(l * 0.2, -h * 0.7, -l * 0.16, -h * 0.55, -l / 2, -h * 0.1);
    return new THREE.ShapeGeometry(s, 10);
  };
  const wave = (x: number, y: number, l: number, amp: number, ph: number): void => {
    const pts = Array.from({ length: 9 }, (_, i): P3 => [x + (i / 8 - 0.5) * l, y + Math.sin((i / 8) * 4.4 + ph) * amp, z + 0.06]);
    for (let i = 0; i < 8; i++) beam(k, line, 0x3c342a, pts[i], pts[i + 1], 0.04, 0.05);
  };
  const flames = [[-3.9, 0.9, 2.7], [-6.4, 0.45, 2.9], [-4.4, -0.75, 2.4], [-7.6, -0.7, 2.9], [-9.6, 0.75, 2.6], [-11.6, -0.2, 2.4], [3.8, 1.0, 2.9], [4.2, -0.8, 3.0], [6.9, 0.3, 3.1], [9.3, -0.85, 2.9], [9.6, 1.0, 2.6], [11.8, 0.1, 2.6]] as const;
  flames.forEach(([dx, dy, l], i) => {
    const tilt = Math.sin(i * 2.1) * 0.09;
    k.add(lens(l + 0.2, 0.9), line, 0x33291e, cx + dx, cy + dy, z + 0.05, 0, 0, tilt);
    k.add(onWall(lens(l, 0.74), pic.flame, sheet), sheet.glow(), 0xf4f4f4, cx + dx, cy + dy, z + 0.08, 0, 0, tilt);
    for (const s of [-1, 1]) wave(cx + dx - 0.5 + s * 0.6, cy + dy + s * 0.66, l * 1.25, 0.16, i * 1.7 + s);
    wave(cx + dx + 1.2, cy + dy + 0.95, l * 0.9, 0.12, i);
  });
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 26;
    if (Math.abs(x) < 2.8) continue;
    k.box(glowMat(), i % 5 ? 0xe8dc2a : i % 2 ? 0xf0f0e8 : 0xf09a2a, cx + x, cy + (r() - 0.5) * 3.8, z + 0.04, 0.14, 0.14, 0.04, 0, 0, r());
  }
}

/** Discs of glass in steel rims, thin rings and small pale dots, as in the photograph: 27 m of the wall at `z`. */
export function cloudNine(k: Kit, cx: number, cy: number, z: number): void {
  const at = (px: number, py: number): [number, number] => [cx + (px - 448) * 0.0315, cy - (py - 272) * 0.0315];
  const rim = vcMat(0.4, 0.6);
  const big = [[126, 275, 18], [171, 288, 18], [213, 251, 18], [272, 307, 20], [343, 268, 19], [391, 240, 18], [393, 288, 19], [437, 222, 18], [447, 268, 19], [427, 322, 20], [505, 274, 18], [571, 250, 19], [611, 284, 20], [676, 253, 18], [719, 291, 19], [764, 279, 19]];
  const small = [[52, 267], [91, 278], [157, 259], [224, 222], [266, 267], [205, 280], [278, 243], [201, 315], [326, 315], [383, 334], [374, 264], [407, 212], [423, 248], [460, 242], [453, 300], [476, 283], [425, 291], [559, 291], [591, 226], [665, 224], [685, 284], [641, 329], [691, 318], [733, 263], [798, 282], [844, 316]];
  const disc = (px: number, py: number, r: number, i: number): void => {
    const [x, y] = at(px, py);
    k.cyl(rim, 0x5c564c, x, y, z + 0.1, r, r, 0.2, 18, 0, Math.PI / 2);
    k.add(new THREE.CircleGeometry(r * 0.88, 18), glowMat(), [0xcfc3a8, 0xc6bca4, 0xd8ccae, 0xa9cfd0][i % 9 === 4 ? 3 : i % 3], x, y, z + 0.21);
    // it is laid in thin strips
    for (let s = -2; s <= 2; s++) k.quad(glowMat(), i % 9 === 4 ? 0x86b4b8 : 0xa89a7c, x, y + s * r * 0.3, z + 0.214, 1.6 * Math.sqrt(Math.max(0, r * r * 0.7 - (s * r * 0.3) ** 2)), 0.018);
  };
  big.forEach(([x, y, r], i) => disc(x, y, r * 0.0315, i));
  small.forEach(([x, y], i) => disc(x, y, 0.29, i));
  for (const [px, py, r] of [[140, 262, 36], [196, 296, 38], [240, 232, 34], [282, 262, 40], [338, 252, 42], [402, 272, 48], [452, 236, 44], [470, 300, 40], [540, 262, 42], [600, 262, 46], [662, 268, 42], [706, 308, 36], [748, 262, 38], [790, 296, 32]]) {
    const [x, y] = at(px, py);
    k.add(new THREE.RingGeometry(r * 0.0315 - 0.022, r * 0.0315 + 0.022, 40), rim, 0x8e8778, x, y, z + 0.05);
  }
  const r = prng(77);
  for (let i = 0; i < 44; i++) {
    const [x, y] = at(60 + r() * 780, 215 + r() * 125);
    k.add(new THREE.CircleGeometry(0.09 + r() * 0.07, 10), glowMat(), [0xd8c8d8, 0xb8dcd0, 0xe8e0c8, 0xc0cce4, 0xe0b8c4][i % 5], x, y, z + 0.03);
  }
}

let _wings: THREE.MeshBasicMaterial | null = null;
/** Butterflies on wires, more than a thousand: from afar they are two airplanes, up close they are not. `under`: the ceiling over a spot. */
export function butterflies(group: THREE.Group, cx: number, y: number, cz: number, under: (x: number, z: number) => number): void {
  _wings ??= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const pos: number[] = [];
  const col: number[] = [];
  for (const s of [-1, 1]) for (const [a, c, d] of [[[0, 0, 0.06], [0.2, 0.13, 0.16], [0.17, 0.11, -0.03]], [[0, 0, 0.02], [0.17, 0.11, -0.03], [0.09, 0.06, -0.15]]]) {
    pos.push(s * a[0], a[1], a[2], s * c[0], c[1], c[2], s * d[0], d[1], d[2]);
    col.push(1, 1, 1, 0.35, 0.33, 0.32, 0.75, 0.72, 0.7);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const r = prng(303);
  const at: P3[] = [];
  /** One airplane: `n` of them, its nose at (x, y, z), `l` long, flying toward `yaw` and up. */
  const plane = (x: number, py: number, z: number, l: number, yaw: number, climb: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const q = r();
      // the hull, the two wings swept back, the tail
      let [u, v, w] = [0, 0, 0];
      if (q < 0.42) [u, v, w] = [r(), (r() - 0.5) * 0.07, (r() - 0.5) * 0.09];
      else if (q < 0.84) {
        const out = r();
        [u, v, w] = [0.4 + out * 0.24 + r() * (0.17 - out * 0.1), 0.01, (r() < 0.5 ? -1 : 1) * (0.04 + out * 0.46)];
      } else if (q < 0.93) [u, v, w] = [0.88 + r() * 0.13, r() * 0.17, 0];
      else [u, v, w] = [0.9 + r() * 0.1, 0.02, (r() - 0.5) * 0.36];
      const [a, h] = [-u * l, w * l];
      at.push([x + a * Math.sin(yaw) + h * Math.cos(yaw), py + v * l - u * l * climb, z + a * Math.cos(yaw) - h * Math.sin(yaw)]);
    }
  };
  plane(cx - 7, y + 2.6, cz + 1.5, 12, -Math.PI / 2 + 0.25, 0.22, 620);
  plane(cx + 7.5, y + 2.2, cz - 4.2, 8.5, -Math.PI / 2 - 0.2, 0.16, 360);
  for (let i = 0; i < 320; i++) {
    const a = r() * Math.PI * 2;
    const d = 3 + r() * 8;
    at.push([cx + Math.cos(a) * d * 1.2, y - 1.4 + r() * 4.4, cz + Math.sin(a) * d * 0.75]);
  }
  const mesh = new THREE.InstancedMesh(g, _wings, at.length);
  const [M, q, e, c] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Color()];
  const one = new THREE.Vector3();
  const p = new THREE.Vector3();
  const hues = [0xd8541e, 0xc83222, 0xe08a26, 0xb8301e, 0xe0b43a, 0x7a7670, 0x3a3634, 0xd8642a];
  at.forEach(([x, py, z], i) => {
    q.setFromEuler(e.set((r() - 0.5) * 1.4, r() * 6.28, (r() - 0.5) * 1.2));
    M.compose(p.set(x, Math.min(py, under(x, z) - 0.35), z), q, one.setScalar(0.8 + r() * 0.5));
    mesh.setMatrixAt(i, M);
    mesh.setColorAt(i, c.setHex(hues[Math.floor(r() * hues.length)]));
  });
  mesh.computeBoundingSphere();
  group.add(mesh);
}

let _gauze: THREE.MeshBasicMaterial | null = null;
/** Sheet metal full of holes: one looks through it, and where two lie over each other the holes make waves. */
const gauze = (): THREE.MeshBasicMaterial =>
  (_gauze ??= new THREE.MeshBasicMaterial({
    map: canvasTex(64, 64, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      for (const [x, y] of [[16, 16], [48, 16], [0, 48], [32, 48], [64, 48]]) {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }, true),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

/** Lays a flat shape down (it was drawn in x and y) and tips it a little. */
function lay(k: Kit, g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, tipX: number, tipZ: number): void {
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.2, p.getY(i) / 0.2);
  g.rotateX(-Math.PI / 2);
  k.add(g, gauze(), color, x, y, z, 0, tipX, tipZ);
}

/** Bands of blue and green like water seen from below, from `xa` to `xb` under the low ceiling at `y`. */
export function blueArroyo(k: Kit, xa: number, xb: number, z: number, y: number): void {
  const r = prng(61);
  const hues = [0x2ec8d2, 0x2a8c9a, 0x356e7c, 0x1fa6b8, 0x58d6d0, 0x2f6a86];
  const n = Math.round((xb - xa) / 2);
  for (let i = 0; i < n; i++) {
    const rad = 2.4 + r() * 3.4;
    const w = 0.8 + r() * 0.8;
    const g = new THREE.RingGeometry(rad, rad + w, 16, 1, r() * 6.28, 0.9 + r() * 1.5);
    lay(k, g, hues[i % hues.length], xa + ((i + 0.5) / n) * (xb - xa), y - 0.12 - (i % 4) * 0.13, z + (r() - 0.5) * 4, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05);
  }
}

/** Clouds of the same metal in gold, red and purple, as the sun comes up under them. `under`: the ceiling over a spot. */
export function desertSunrise(k: Kit, xa: number, xb: number, za: number, zb: number, under: (x: number, z: number) => number): void {
  const r = prng(88);
  const hues = [0x8a6a88, 0xa8564a, 0xd09a2a, 0x6e5a7c, 0xc07858, 0x9a3a3a, 0xb8a03a, 0x7c6e84];
  for (let i = 0; i < 34; i++) {
    const [w, d] = [1.8 + r() * 1.9, 0.9 + r() * 0.9];
    const n = 26;
    const pts = Array.from({ length: n }, (_, j) => {
      const a = (j / n) * Math.PI * 2;
      const s = 0.82 + 0.2 * Math.sin(a * 3 + i) + 0.12 * Math.sin(a * 7 + i * 2) + r() * 0.1;
      return new THREE.Vector2(Math.cos(a) * w * s, Math.sin(a) * d * s);
    });
    const x = xa + r() * (xb - xa);
    const z = za + r() * (zb - za);
    lay(k, new THREE.ShapeGeometry(new THREE.Shape(pts)), hues[i % hues.length], x, under(x, z) - 1.3 - (i % 5) * 0.5, z, (r() - 0.5) * 0.24, (r() - 0.5) * 0.24);
    if (i % 3 === 0) beam(k, vcMat(0.4, 0.7), 0x8a8c90, [x, under(x, z) - 1.2 - (i % 5) * 0.5, z], [x, under(x, z), z], 0.02);
  }
}
