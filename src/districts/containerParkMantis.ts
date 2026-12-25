// The praying mantis in front of Downtown Container Park, after photographs of it: patched steel in bronze, green and rust on an old painted truck, spiked
// forelegs folded, green lamps for eyes, and fire out of its feelers after dark.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Kit } from '../world/interiorKit.ts';
import { paintFlame } from './containerParkArt.ts';
import { rail, type Looks } from './containerParkKit.ts';
import { MANTIS, TURN, local, type Pt } from './containerParkPlan.ts';
import { canvasTexture, glowing } from './heroNynyKit.ts';

const PI = Math.PI;
type P3 = readonly [number, number, number];
const V = (p: P3): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);
const UP = new THREE.Vector3(0, 1, 0);

/** Every piece shows another part of the sheet. */
let piece = 0;
function shifted(g: THREE.BufferGeometry, times = 1): THREE.BufferGeometry {
  const uv = g.attributes.uv;
  piece = (piece + 1) % 97;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * times + piece * 0.37, uv.getY(i) * 0.6 + piece * 0.23);
  return g;
}

/** A tapering bar from one point to another. */
function limb(k: Kit, m: THREE.Material, color: number, a: P3, c: P3, r0: number, r1: number, seg = 10, flat = 1): void {
  const [p, q] = [V(a), V(c)];
  const d = q.clone().sub(p);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1);
  if (flat !== 1) g.scale(flat, 1, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  const o = p.add(q).multiplyScalar(0.5);
  k.add(shifted(g), m, color, o.x, o.y, o.z);
}
const ball = (k: Kit, m: THREE.Material, color: number, p: P3, sx: number, sy: number, sz: number, ry = 0, rx = 0, seg = 14): void => k.add(shifted(new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.7)).scale(sx, sy, sz)), m, color, p[0], p[1], p[2], ry, rx);

const BRONZE = 0xb09a58;
const MOSS = 0x8f9a56;
const RUST = 0xb0703e;
const TEAL = 0x5f9a90;
const DARK = 0x26221c;
const PATCH = [BRONZE, MOSS, 0xb8a464, 0x8a9a78, 0xa87f4a, 0x9aa060] as const;

/** Where each feeler ends, in the mantis' own frame (+z is the way it looks, y from the ground). */
const TIPS: readonly P3[] = [[-1.55, 12.1, 3.5], [1.75, 11.7, 3.9]];

export function mantis(b: DistrictBuilder, k: Kit, m: Looks, hide: THREE.MeshStandardMaterial): void {
  const eyes = glowing(b, 0x9aa83a, 0xa8e030, 0.7, 0.05);
  k.at(MANTIS.u, 0, MANTIS.v, PI, () => {
    truck(k, m, hide);
    // the abdomen: plates that overlap toward the tail, over a dark core
    const N = 11;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const z = -0.9 - t * 6.7;
      const r = 0.92 * Math.sin(Math.min(1, 0.3 + t * 0.36 + (t > 0.6 ? (t - 0.6) * 1.55 : 0)) * PI) + 0.12;
      const y = 3.05 - Math.sin(t * PI) * 0.18 + t * 0.5;
      const g = new THREE.CylinderGeometry(r * 0.94, r * 1.06, 0.74, 18, 1, true).rotateX(-PI / 2 + 0.05);
      k.add(shifted(g, 2), hide, PATCH[(i * 5) % PATCH.length], 0, y, z);
      k.add(new THREE.TorusGeometry(r * 1.03, 0.05, 6, 20), hide, DARK, 0, y, z + 0.34);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) ball(k, m.iron, 0xc9b05a, [s * Math.cos(0.3 + j * 0.42) * r * 1.04, y + Math.sin(0.3 + j * 0.42) * r * 1.04, z], 0.045, 0.045, 0.045, 0, 0, 6);
    }
    ball(k, hide, RUST, [0, 3.5, -7.9], 0.24, 0.24, 0.6);
    // folded wings along the back
    for (const s of [-1, 1]) {
      const w = new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI * 0.42).scale(0.72, 0.42, 3.4);
      k.add(shifted(w, 2), hide, s < 0 ? MOSS : 0x9aa660, s * 0.4, 3.62, -4, 0, 0.07, -s * 0.3);
      for (let i = 0; i < 6; i++) limb(k, m.iron, 0x4a4a2a, [s * 0.36, 4.06 - i * 0.03, -1.4 - i * 0.3], [s * (0.86 - i * 0.05), 3.88, -4.2 - i * 0.5], 0.022, 0.014, 5);
    }
    // the long neck, in rings, with its ridge
    const neck = new THREE.CatmullRomCurve3([V([0, 3.1, -1]), V([0, 3.7, 0.5]), V([0, 5, 1.9]), V([0, 6.7, 3])]);
    const M = 15;
    for (let i = 0; i < M; i++) {
      const [p, q] = [neck.getPoint(i / M), neck.getPoint((i + 0.93) / M)];
      const r = 0.56 - 0.26 * Math.sin((i / M) * PI * 0.62) + (i < 2 ? 0.16 : 0);
      limb(k, hide, PATCH[(i * 5 + 1) % PATCH.length], [p.x, p.y, p.z], [q.x, q.y, q.z], r * 1.06, r * 0.95, 14);
      limb(k, m.iron, DARK, [q.x, q.y, q.z], [q.x, q.y + 0.03, q.z + 0.03], r * 0.98, r * 0.98, 14);
    }
    for (let i = 0; i < 9; i++) {
      const p = neck.getPoint(0.2 + i * 0.085);
      k.add(new THREE.ConeGeometry(0.06, 0.26, 5), m.iron, RUST, p.x, p.y + 0.34, p.z - 0.34, 0, -0.9);
    }
    limb(k, hide, MOSS, [0, 6.6, 2.94], [0, 7.2, 3.26], 0.25, 0.2, 12);
    ball(k, m.iron, DARK, [0, 6.9, 3.1], 0.27, 0.09, 0.27, 0, 0.5);
    head(k, m, hide, eyes);
    for (const s of [-1, 1] as const) {
      foreleg(k, m, hide, s);
      // the four it stands on: up to the knee, then down past the truck's side
      for (const [z, kz, fz] of [[-0.2, 1, 1.9], [-1.6, -2.6, -3.9]] as const) {
        limb(k, hide, RUST, [s * 0.42, 3, z], [s * 1.9, 5.1, kz], 0.15, 0.1);
        ball(k, hide, BRONZE, [s * 1.9, 5.1, kz], 0.17, 0.17, 0.17, 0, 0, 10);
        limb(k, hide, 0x4a3b26, [s * 1.9, 5.1, kz], [s * 2.75, 1.4, fz], 0.1, 0.06);
        limb(k, hide, 0x4a3b26, [s * 2.75, 1.4, fz], [s * 3.05, 0.06, fz + 0.12], 0.06, 0.09);
        for (let i = 1; i < 7; i++) k.add(new THREE.ConeGeometry(0.035, 0.2, 4), m.iron, DARK, s * (1.9 + 0.85 * (i / 7) + 0.1), 5.1 - 3.7 * (i / 7), kz + (fz - kz) * (i / 7), 0, 0, -s * 1.5);
      }
    }
  });
  // the iron fence round it
  const { u, v, half, long } = MANTIS;
  const ring: Pt[] = [[u - half + 1.2, v - long], [u + half - 1.2, v - long], [u + half, v - long + 1.6], [u + half, v + long - 1], [u + half - 1.2, v + long], [u - half + 1.2, v + long], [u - half, v + long - 1], [u - half, v - long + 1.6]];
  ring.forEach((p, i) => rail(b, k, m, p, ring[(i + 1) % ring.length], 0.02));
  fire(b);
}

function head(k: Kit, m: Looks, hide: THREE.MeshStandardMaterial, eyes: THREE.MeshStandardMaterial): void {
  // seen from the front a wedge: wide between the eyes, narrow at the jaws
  const g = new THREE.CylinderGeometry(0.74, 0.17, 1.14, 5, 3).rotateY(PI / 2).scale(1, 1, 0.62);
  k.add(shifted(g), hide, 0xb8a464, 0, 7.02, 3.36, 0, -0.32);
  ball(k, hide, MOSS, [0, 7.54, 3.14], 0.62, 0.3, 0.44);
  k.add(new THREE.ConeGeometry(0.3, 0.8, 4).scale(1, 1, 0.3), hide, BRONZE, 0, 7.2, 3.74, 0, -2.9);
  for (const s of [-1, 1]) {
    ball(k, eyes, 0xffffff, [s * 0.66, 7.56, 3.4], 0.3, 0.38, 0.34, s * 0.5, 0, 18);
    for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.36 - Math.abs(i - 2) * 0.05, 0.022, 4, 18), m.iron, DARK, s * (0.66 + (i - 2) * 0.11), 7.56, 3.4 + (i - 2) * -0.05, PI / 2 + s * 0.4);
    // jaws and feelers' roots
    limb(k, m.iron, RUST, [s * 0.16, 6.62, 3.7], [s * 0.05, 6.26, 3.96], 0.07, 0.015, 6);
    limb(k, m.iron, RUST, [s * 0.24, 6.7, 3.6], [s * 0.3, 6.3, 3.9], 0.04, 0.012, 6);
    ball(k, m.iron, DARK, [s * 0.2, 7.84, 3.36], 0.1, 0.1, 0.1, 0, 0, 8);
  }
  for (const [i, tip] of TIPS.entries()) {
    const s = i ? 1 : -1;
    const c = new THREE.CatmullRomCurve3([V([s * 0.2, 7.86, 3.38]), V([s * 0.42, 9.4, 3.1]), V([s * 0.9, 10.9, 3.1]), V(tip)]);
    k.add(new THREE.TubeGeometry(c, 22, 0.035, 6), m.iron, 0x9aa0a4, 0, 0, 0);
    for (let j = 1; j < 22; j++) {
      const p = c.getPoint(j / 22);
      ball(k, m.iron, DARK, [p.x, p.y, p.z], 0.055, 0.03, 0.055, 0, 0, 6);
    }
    k.cyl(m.iron, DARK, tip[0], tip[1], tip[2], 0.1, 0.05, 0.22, 8);
  }
}

/** Raised, folded, and set with spikes. */
function foreleg(k: Kit, m: Looks, hide: THREE.MeshStandardMaterial, s: 1 | -1): void {
  const [A, B, C, D]: P3[] = [[s * 0.42, 6.1, 2.5], [s * 0.86, 4.5, 3.5], [s * 0.94, 6.5, 5.1], [s * 0.72, 4.35, 5.5]];
  limb(k, hide, MOSS, A, B, 0.2, 0.16);
  ball(k, hide, BRONZE, B, 0.21, 0.21, 0.21, 0, 0, 10);
  limb(k, hide, RUST, B, C, 0.17, 0.26, 10, 0.7);
  ball(k, hide, BRONZE, C, 0.22, 0.22, 0.22, 0, 0, 10);
  limb(k, hide, 0xb87a44, C, D, 0.19, 0.09, 10, 0.7);
  // the hook
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(D), V([D[0], D[1] - 0.42, D[2] - 0.05]), V([D[0], D[1] - 0.62, D[2] - 0.4]), V([D[0], D[1] - 0.5, D[2] - 0.72])]), 10, 0.055, 6), m.iron, 0x3a3630, 0, 0, 0);
  const spikes = (p: P3, q: P3, dz: number, n: number): void => {
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const at: P3 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      limb(k, m.iron, DARK, at, [at[0], at[1] - 0.14, at[2] + dz], 0.055, 0.004, 5);
    }
  };
  spikes(B, C, 0.42, 9);
  spikes(C, D, -0.36, 9);
}

/** An old flatbed, painted all over. */
function truck(k: Kit, m: Looks, hide: THREE.MeshStandardMaterial): void {
  const p = m.paint;
  k.box(m.iron, DARK, 0, 0.82, -1.1, 1.1, 0.24, 13);
  k.box(m.plain, 0x5a4632, 0, 1.12, -3, 2.5, 0.16, 8.4);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(p, [TEAL, 0xd8d0b8, RUST, 0x3f7a4a, 0xd8a83a][(i * 2 + (s > 0 ? 1 : 0)) % 5], s * 1.27, 1.42, -6.7 + i * 0.93, 0.05, 0.5, 0.88);
  k.box(p, TEAL, 0, 1.42, -7.2, 2.5, 0.5, 0.06);
  // the frame that carries the body
  for (const z of [-5.6, -3.4, -1.2]) for (const s of [-1, 1]) limb(k, m.iron, 0x3a3630, [s * 1.05, 1.2, z], [s * 0.4, 2.6, z + 0.5], 0.06, 0.06, 6);
  for (const s of [-1, 1]) limb(k, m.iron, 0x3a3630, [s * 0.8, 1.2, 0.8], [s * 0.3, 3.4, 0.2], 0.08, 0.08, 6);
  // the cab: doors, roof, glass, the bonnet, the grille, the lamps
  k.box(p, 0xd8d0b8, 0, 1.18, 2.35, 2.16, 0.86, 1.9);
  k.box(p, 0x8fb0a0, 0, 2.3, 2.1, 1.86, 0.12, 1.36);
  k.box(m.iron, 0x1a2226, 0, 1.94, 2.12, 1.78, 0.64, 1.3);
  k.box(m.iron, 0x31434a, 0, 1.92, 2.82, 1.7, 0.7, 0.04, 0, -0.34);
  for (const s of [-1, 1]) for (const z of [1.46, 2.78]) k.box(p, 0xd8d0b8, s * 0.9, 1.94, z, 0.08, 0.72, 0.08);
  k.box(p, RUST, 0, 1.18, 4.1, 1.62, 0.76, 1.66);
  k.box(p, 0xd8d0b8, 0, 1.6, 4.1, 1.5, 0.1, 1.6);
  k.box(m.iron, 0x1a1c1e, 0, 1.12, 4.94, 1.2, 0.5, 0.06);
  for (let i = 0; i < 8; i++) k.box(m.iron, 0xa8acb0, -0.5 + i * 0.143, 1.12, 4.98, 0.04, 0.46, 0.03);
  k.box(m.iron, 0xa8acb0, 0, 0.66, 5.16, 2.1, 0.2, 0.14);
  for (const s of [-1, 1]) {
    k.add(new THREE.SphereGeometry(0.17, 12, 8).scale(1, 1, 0.5), m.bulb, 0xfff0cc, s * 0.76, 1.3, 4.96);
    k.add(new THREE.CylinderGeometry(0.72, 0.72, 0.34, 14, 1, false, 0, PI).rotateX(PI / 2).rotateY(PI / 2), p, TEAL, s * 0.94, 0.62, 3.98);
    for (const z of [3.98, -4.2, -5.5]) {
      k.cyl(m.plain, 0x18181a, s * 1.02, 0.5, z, 0.5, 0.5, 0.3, 18, 0, 0, PI / 2);
      k.cyl(p, 0xb8b4a4, s * 1.18, 0.5, z, 0.22, 0.24, 0.05, 12, 0, 0, PI / 2);
    }
    for (let i = 0; i < 5; i++) ball(k, hide, [0xd8a83a, 0x3f7a4a, 0xc8482e, TEAL, 0xe8e0c8][i], [s * 1.09, 1.06 + (i % 2) * 0.26, 1.72 + i * 0.3], 0.02, 0.15, 0.17, 0, 0, 10);
  }
}

/** Two tongues of flame at the feelers' tips: two short bursts and a long one, then a rest. */
function fire(b: DistrictBuilder): void {
  const map = canvasTexture(b, 64, 128, (c) => paintFlame(c, 64, 128));
  const m = b.res.material(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.color.setRGB(1.1, 0.62, 0.3);
  const leaf = new THREE.PlaneGeometry(2.3, 5.2).translate(0, 2.35, 0);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < 3; i++) {
    const g = leaf.clone().rotateY((i * PI) / 3);
    idx.push(...Array.from(g.index!.array, (q) => q + pos.length / 3));
    pos.push(...g.attributes.position.array);
    uv.push(...g.attributes.uv.array);
  }
  const g = b.res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const tongues = TIPS.map(([x, y, z]) => {
    const [lx, lz] = local(MANTIS.u - x, MANTIS.v - z);
    const t = new THREE.Mesh(g, m);
    t.position.set(lx, y + 0.1, lz);
    t.rotation.order = 'YXZ';
    t.userData.dynamic = true;
    t.castShadow = false;
    b.root.add(t);
    return t;
  });
  b.every((_dt, time, night) => {
    const beat = time % 18;
    // short, short, long
    const burst = night < 0.5 ? 0 : beat < 0.7 ? Math.sin((beat / 0.7) * PI) : beat > 1.4 && beat < 2.2 ? Math.sin(((beat - 1.4) / 0.8) * PI) : beat > 3 && beat < 6.4 ? Math.min(1, (beat - 3) * 5, (6.4 - beat) * 3) : 0;
    tongues.forEach((t, i) => {
      const f = burst * (0.86 + 0.14 * Math.sin(time * 31 + i * 2) + 0.1 * Math.sin(time * 17.3 + i));
      // (never hidden: its program is made while the park is built, not at the first burst)
      t.scale.set(0.001 + f * (0.9 + 0.2 * Math.sin(time * 23 + i)), 0.001 + f * 1.15, 0.001 + f * 0.95);
      t.rotation.set(0.12 * Math.sin(time * 3 + i), TURN + time * 1.7 * (i ? 1 : -1), (i ? -1 : 1) * 0.16);
    });
  });
}
