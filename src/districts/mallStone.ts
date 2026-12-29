// Stone and water for the two malls' courts: rocks, turned rings, Corinthian columns, falling water. The Forum Shops' fountain (insideForumFountain.ts) and
// the Miracle Mile's lake (insideMiracleCourt.ts) are made of these. Shapes only: whoever calls says where they stand and what they are made of.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedSkyMaterial } from '../world/grandTextures';
import type { Kit } from '../world/interiorKit';
import { dice, once, tiled } from './mallSigns.ts';

const PI = Math.PI;

/** The malls' painted sky (grandTextures.ts) in the deep colours it has on the real ceilings: blue behind white clouds, rose and violet at its dusk. */
export function mallSky(phase: number): THREE.ShaderMaterial {
  const m = paintedSkyMaterial(phase);
  m.fragmentShader = m.fragmentShader.replace('col = clamp(col, 0.0, 1.0) * 0.9;', 'col = pow(clamp(col, 0.0, 1.0), vec3(1.9)) * 0.92 * uLight;').replace('uniform float uPhase;', 'uniform float uPhase; uniform float uLight;');
  m.uniforms.uLight = { value: 1 };
  return m;
}
/** Its day of five minutes: blue nearly half of it, then dusk, night's end and morning. 0.33 is day, 0.66 dusk, 1 dawn. */
export function skyPhase(t: number): number {
  const u = (t / 300) % 1;
  if (u < 0.45) return 0.33;
  if (u < 0.65) return 0.33 + ((u - 0.45) / 0.2) * 0.33;
  if (u < 0.75) return 0.66;
  return u < 0.88 ? 0.66 + ((u - 0.75) / 0.13) * 0.34 : ((u - 0.88) / 0.12) * 0.33;
}

/**
 * A ring about the y axis from angle a0 to a1 (x = r cos a, z = r sin a). `profile` is walked with the stone on its left (r to the right, y up); `far(a)` is
 * added to every r. `shut`: the profile closes on itself, and the ring's two ends are closed too.
 */
export function ring(profile: ReadonlyArray<readonly [number, number]>, a0: number, a1: number, seg: number, far: (a: number) => number = () => 0, shut = false): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const n = profile.length;
  for (let e = 0; e < (shut ? n : n - 1); e++) {
    const [r0, y0] = profile[e];
    const [r1, y1] = profile[(e + 1) % n];
    const l = Math.hypot(r1 - r0, y1 - y0) || 1;
    const [nr, ny] = [(y1 - y0) / l, -(r1 - r0) / l];
    const at = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      const [c, s, R] = [Math.cos(a), Math.sin(a), far(a)];
      pos.push((R + r0) * c, y0, (R + r0) * s, (R + r1) * c, y1, (R + r1) * s);
      nor.push(nr * c, ny, nr * s, nr * c, ny, nr * s);
      uv.push(i / seg, 0, i / seg, 1);
      if (i < seg) {
        const q = at + i * 2;
        idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    }
  }
  if (shut) {
    const shape = new THREE.ShapeGeometry(new THREE.Shape(profile.map(([r, y]) => new THREE.Vector2(r, y))));
    const p = shape.getAttribute('position');
    const ix = shape.index!;
    for (const [a, s] of [[a0, -1], [a1, 1]] as const) {
      const at = pos.length / 3;
      const [c, sn, R] = [Math.cos(a), Math.sin(a), far(a)];
      for (let i = 0; i < p.count; i++) {
        pos.push((R + p.getX(i)) * c, p.getY(i), (R + p.getX(i)) * sn);
        nor.push(-sn * s, 0, c * s);
        uv.push(0, 0);
      }
      for (let i = 0; i < ix.count; i += 3) idx.push(at + ix.getX(i), at + ix.getX(i + (s > 0 ? 1 : 2)), at + ix.getX(i + (s > 0 ? 2 : 1)));
    }
    shape.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const hills = (x: number, y: number, z: number, s: number): number =>
  0.5 * Math.sin(x * 2.1 + s) * Math.sin(y * 2.7 + s * 1.7) + 0.32 * Math.sin(z * 4.3 + x * 2.2 + s * 2.3) + 0.2 * Math.sin(y * 8.1 - x * 5.2 + s) * Math.sin(z * 7.3 + s) - 0.3 * Math.abs(Math.sin(x * 3.1 + z * 2.4 + y * 1.3 + s * 3.1));

/** A boulder of about radius 1 stretched to (sx, sy, sz): broken faces with edges between them; dark in its cracks and underneath, `pale` on top. */
export function boulder(seed: number, sx: number, sy: number, sz: number, dark: number, pale: number, fine = 5): THREE.BufferGeometry {
  const raw = new THREE.IcosahedronGeometry(1, fine);
  raw.deleteAttribute('uv');
  raw.deleteAttribute('normal');
  const g = mergeVertices(raw, 1e-4);
  raw.dispose();
  const grain = dice(Math.round(seed * 977) + 5);
  // the planes it was broken along
  const cuts = Array.from({ length: 11 }, (_, i) => {
    const [y, a] = [1 - (2 * (i + 0.5)) / 11, i * 2.4 + grain() * 1.2];
    const r = Math.sqrt(1 - y * y);
    return { n: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), d: 0.68 + grain() * 0.24 };
  });
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let k = 1.02;
    for (const { n, d } of cuts) {
      const c = n.dot(v);
      if (c > 0.2) k = Math.min(k, d / c);
    }
    k += 0.055 * hills(v.x * 1.6, v.y * 1.6, v.z * 1.6, seed);
    p.setXYZ(i, v.x * k * sx, v.y * k * sy, v.z * k * sz);
  }
  g.computeVertexNormals();
  const [q, nor] = [g.getAttribute('position'), g.getAttribute('normal')];
  const [a, c, w] = [new THREE.Color(dark), new THREE.Color(pale), new THREE.Color()];
  const col: number[] = [];
  for (let i = 0; i < q.count; i++) {
    const [x, y, z] = [q.getX(i) / sx, q.getY(i) / sy, q.getZ(i) / sz];
    // its layers show as bands, and it is wet and dark at its foot
    const band = 0.5 + 0.5 * Math.sin(y * 11 + x * 2.3 + z * 1.7 + seed);
    const t = 0.3 + nor.getY(i) * 0.3 + band * 0.16 + hills(x * 2.3, y * 2.3, z * 2.3, seed) * 0.34 + Math.min(0, y + 0.1) * 0.5;
    w.copy(a).lerp(c, Math.max(0, Math.min(1, t)));
    col.push(w.r, w.g, w.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.count * 2), 2));
  return g;
}

const leafShape = once(() => {
  // an acanthus leaf: up the bell and curling over at the tip, 1 high and 1 wide
  const g = new THREE.BoxGeometry(1, 1, 0.12, 2, 4, 1).translate(0, 0.5, 0);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const wide = y > 0.9 ? 0.45 : 1 - 0.25 * y;
    p.setXYZ(i, x * wide, y > 0.9 ? 0.86 : y, z + 0.12 * y + (y > 0.6 ? (y - 0.6) * 0.75 : 0) - Math.abs(x) * 0.18);
  }
  g.computeVertexNormals();
  return g;
});

/** A fluted column with a Corinthian capital: foot at y0, `h` high in all, shaft radius r at the foot. */
export function corinthian(k: Kit, m: THREE.Material, x: number, y0: number, z: number, h: number, r: number, shaft: number, cap: number, turn = 0): void {
  k.at(x, y0, z, turn, () => {
    k.box(m, cap, 0, r * 0.22, 0, r * 2.9, r * 0.44, r * 2.9);
    k.add(ring([[r * 1.36, r * 0.44], [r * 1.42, r * 0.56], [r * 1.36, r * 0.68], [r * 1.12, r * 0.74], [r * 1.2, r * 0.86], [r * 1.12, r * 0.98], [r, r * 1.04]], 0, 2 * PI, 20), m, cap);
    const [foot, top] = [r * 1.0, h - r * 3];
    const s = new THREE.CylinderGeometry(r * 0.86, r, top - foot, 32, 1, true);
    const p = s.getAttribute('position');
    for (let i = 0; i < p.count; i++) if ((i % 33) % 2) p.setXYZ(i, p.getX(i) * 0.91, p.getY(i), p.getZ(i) * 0.91);
    s.computeVertexNormals();
    k.add(s, m, shaft, 0, (foot + top) / 2, 0);
    k.add(ring([[r * 0.86, top - r * 0.1], [r * 1.02, top - r * 0.02], [r * 0.86, top + r * 0.08], [r * 0.84, top + r * 0.9], [r * 0.95, top + r * 1.7], [r * 1.24, top + r * 2.3]], 0, 2 * PI, 16), m, cap);
    for (const [tall, from] of [[1.15, 0], [1.9, PI / 8]] as const)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI + from;
        const g = leafShape().clone().scale(r * 0.62, r * tall, r * 0.8);
        k.add(g, m, cap, Math.sin(a) * r * 0.86, top + r * 0.12, Math.cos(a) * r * 0.86, a);
      }
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2;
      k.add(new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 0.3, 10).rotateX(PI / 2).rotateY(PI / 2), m, cap, Math.sin(a) * r * 1.42, top + r * 2.1, Math.cos(a) * r * 1.42, a);
    }
    k.box(m, cap, 0, top + r * 2.5, 0, r * 2.75, r * 0.3, r * 2.75);
    k.box(m, cap, 0, top + r * 2.82, 0, r * 2.95, r * 0.36, r * 2.95);
  });
}

/** Falling water: white threads on nothing, sliding down (whoever builds moves it: `slide`). */
export const fallsLook = once(() => {
  const map = tiled(128, 256, (g) => {
    const r = dice(77);
    g.clearRect(0, 0, 128, 256);
    for (let i = 0; i < 150; i++) {
      const [x, y, h, w] = [r() * 128, r() * 256, 30 + r() * 120, 0.6 + r() * 2.4];
      const a = 0.12 + r() * 0.4;
      for (const dy of [0, -256]) {
        const s = g.createLinearGradient(0, y + dy, 0, y + dy + h);
        s.addColorStop(0, 'rgba(235,248,255,0)');
        s.addColorStop(0.4, `rgba(235,248,255,${a.toFixed(2)})`);
        s.addColorStop(1, 'rgba(235,248,255,0)');
        g.fillStyle = s;
        g.fillRect(x, y + dy, w, h);
      }
    }
  });
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xd8ecf4 });
});

/** A sheet or thread of water through `path` (from its spring to where it lands), from w0 to w1 wide; `across` is the way it is wide. `metres` of fall to a repeat. */
export function fall(path: readonly THREE.Vector3[], w0: number, w1: number, across: THREE.Vector3, metres = 1.6, seg = 14): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([...path]);
  const long = curve.getLength();
  const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
  const p = new THREE.Vector3();
  const side = across.clone().normalize();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    curve.getPointAt(t, p);
    const w = w0 + (w1 - w0) * t;
    for (const s of [-1, 0, 1]) {
      pos.push(p.x + (side.x * s * w) / 2, p.y + (side.y * s * w) / 2, p.z + (side.z * s * w) / 2);
      uv.push((s * Math.max(w, 0.16)) / 0.9 + t * 0.03, (-t * long) / metres);
    }
    if (i < seg) for (const c of [0, 1]) {
      const q = i * 3 + c;
      idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A round patch of soft added light, bright in the middle: lamps under water, foam where a fall lands, a lit window's shine on the floor. */
export function glowPatch(rx: number, rz: number, c: number): THREE.BufferGeometry {
  const g = new THREE.CircleGeometry(1, 20).rotateX(-PI / 2).scale(rx, 1, rz);
  const n = g.getAttribute('position').count;
  const q = new THREE.Color(c);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i < 3 ? [q.r, q.g, q.b][i] : 0)), 3));
  return g;
}

/** The shine of a lit front on a polished floor: w wide, reaching `out` from the front at z 0. */
export function shine(w: number, out: number, c: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, out, 4, 4).rotateX(-PI / 2).translate(0, 0, out / 2);
  const p = g.getAttribute('position');
  const q = new THREE.Color(c);
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = (1 - p.getZ(i) / out) ** 2 * (1 - Math.abs(p.getX(i) / (w / 2)) ** 3);
    col.push(q.r * k, q.g * k, q.b * k);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// ---- an arched upstairs window and its balustrade (its sill 5 m up, over a shop)
export const ARCH = { half: 0.74, foot: 5.02, spring: 6.3, wide: 0.2 } as const;
export const archShape = (half: number, foot: number, spring: number): THREE.Shape => new THREE.Shape().moveTo(-half, foot).lineTo(half, foot).lineTo(half, spring).absarc(0, spring, half, 0, PI, false).lineTo(-half, foot);
/** The glass of an arched window: a lamplit room behind it, its ceiling bright and its floor dim. */
export const archGlass = once(() => {
  const g = new THREE.ShapeGeometry(archShape(ARCH.half, ARCH.foot, ARCH.spring), 10);
  const p = g.getAttribute('position');
  const [low, high, q] = [new THREE.Color(0x7a4c22), new THREE.Color(0xe6c590), new THREE.Color()];
  const c: number[] = [];
  for (let i = 0; i < p.count; i++) {
    q.copy(low).lerp(high, Math.min(1, (p.getY(i) - ARCH.foot) / 1.9));
    c.push(q.r, q.g, q.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
});
export const archStone = once(() => {
  const s = archShape(ARCH.half + ARCH.wide, ARCH.foot, ARCH.spring);
  s.holes.push(new THREE.Path().moveTo(-ARCH.half, ARCH.foot).lineTo(-ARCH.half, ARCH.spring).absarc(0, ARCH.spring, ARCH.half, PI, 0, true).lineTo(ARCH.half, ARCH.foot).lineTo(-ARCH.half, ARCH.foot));
  return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 9 });
});
export const baluster = once(() => new THREE.LatheGeometry([[0.05, 0], [0.05, 0.05], [0.03, 0.09], [0.062, 0.2], [0.03, 0.36], [0.045, 0.42]].map(([r, y]) => new THREE.Vector2(r, y)), 5));
