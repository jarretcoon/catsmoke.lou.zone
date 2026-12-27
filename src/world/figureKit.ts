import * as THREE from 'three';
import { glowMat, vcMat, type Kit } from './interiorKit';

/*
 * Figures made of rounded pieces, for what stands and hangs in a casino: the bronze of a singer, a racehorse with its jockey, golden monkeys on a ceiling,
 * carnival masks. Every piece goes into the room's own kit, so a figure costs no draw call of its own.
 */
type V = readonly [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);

/** A round limb from one point to another, `ra` thick there and `rb` here, with a ball at either end when `ends`. */
export function limb(k: Kit, m: THREE.Material, c: number, a: V, b: V, ra: number, rb: number, seg = 8, ends = false): void {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const d = q.clone().sub(p);
  const len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(len || 1)));
  k.add(g, m, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  if (ends) for (const [v, r] of [[a, ra], [b, rb]] as const) ball(k, m, c, v, [r, r, r], seg);
}

/** A ball pulled to its own width, height and depth, turned about the upright. */
export function ball(k: Kit, m: THREE.Material, c: number, at: V, r: V, seg = 10, ry = 0, rx = 0, rz = 0): void {
  const g = new THREE.SphereGeometry(1, seg, Math.max(5, Math.round(seg * 0.7)));
  g.scale(r[0], r[1], r[2]);
  g.computeVertexNormals();
  k.add(g, m, c, at[0], at[1], at[2], ry, rx, rz);
}

/** A chain of limbs through the points, thinning from `ra` to `rb`. */
export function tail(k: Kit, m: THREE.Material, c: number, pts: readonly V[], ra: number, rb: number, seg = 7): void {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) limb(k, m, c, pts[i], pts[i + 1], ra + ((rb - ra) * i) / n, ra + ((rb - ra) * (i + 1)) / n, seg);
  ball(k, m, c, pts[n], [rb, rb, rb], seg);
}

/** The singer in bronze, life-size, his feet at y 0, looking to local +z: jumpsuit with a high collar, guitar on its strap, a microphone in the left hand. */
export function singer(k: Kit): void {
  const m = vcMat(0.35, 0.6);
  const [c, dark, hair, lite] = [0x9aa0a6, 0x70757c, 0x5c6168, 0xb4babf];
  // the boots and the flared legs, one a step forward
  for (const [s, z] of [[-1, 0.16], [1, -0.06]] as const) {
    ball(k, m, dark, [s * 0.17, 0.05, z + 0.08], [0.07, 0.06, 0.16], 10);
    limb(k, m, c, [s * 0.17, 0.02, z], [s * 0.13, 0.5, z * 0.7 + 0.04], 0.145, 0.082, 12);
    limb(k, m, c, [s * 0.13, 0.5, z * 0.7 + 0.04], [s * 0.1, 0.96, 0], 0.082, 0.115, 12);
    ball(k, m, c, [s * 0.13, 0.5, z * 0.7 + 0.04], [0.085, 0.07, 0.085], 12);
    for (let i = 0; i < 5; i++) {
      // the studs down the seam, on the cloth
      const t = 0.12 + i * 0.18;
      ball(k, m, lite, [s * (0.17 - 0.04 * t + 0.145 - 0.063 * t), 0.02 + 0.48 * t, z * (1 - 0.3 * t) + 0.04 * t], [0.012, 0.018, 0.016], 5);
    }
  }
  // hips, the big belt, the chest open to the breastbone
  ball(k, m, c, [0, 0.98, 0], [0.19, 0.13, 0.14], 12);
  limb(k, m, lite, [0, 1.0, 0], [0, 1.09, 0], 0.182, 0.172, 14);
  ball(k, m, lite, [0, 1.045, 0.165], [0.07, 0.05, 0.03], 10);
  limb(k, m, c, [0, 1.06, 0], [0, 1.4, -0.01], 0.16, 0.215, 14);
  ball(k, m, c, [0, 1.41, -0.01], [0.235, 0.12, 0.13], 12);
  limb(k, m, lite, [0.02, 1.2, 0.165], [-0.03, 1.46, 0.13], 0.02, 0.05, 6);
  // neck and head, the high collar round them, the quiff and the sideburns
  limb(k, m, c, [0, 1.46, 0], [0, 1.58, 0.01], 0.062, 0.056, 10);
  for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.16, 0.12, 0.15, 10, 1, true, s > 0 ? 0.5 : Math.PI + 0.55, 2.05);
    k.add(g, m, c, 0, 1.53, -0.01);
    k.add(new THREE.CylinderGeometry(0.153, 0.113, 0.15, 10, 1, true, s > 0 ? 0.5 : Math.PI + 0.55, 2.05).scale(-1, 1, -1), m, lite, 0, 1.53, -0.01);
  }
  ball(k, m, lite, [0, 1.68, 0.02], [0.082, 0.112, 0.095], 14);
  ball(k, m, lite, [0, 1.665, 0.112], [0.014, 0.024, 0.018], 6);
  ball(k, m, lite, [0, 1.605, 0.082], [0.04, 0.024, 0.028], 8);
  for (const s of [-1, 1]) {
    ball(k, m, dark, [s * 0.031, 1.695, 0.1], [0.016, 0.007, 0.012], 6);
    ball(k, m, hair, [s * 0.031, 1.715, 0.1], [0.022, 0.006, 0.012], 6);
    ball(k, m, hair, [s * 0.078, 1.66, 0.03], [0.014, 0.06, 0.028], 7);
  }
  ball(k, m, hair, [0, 1.745, -0.02], [0.098, 0.075, 0.108], 12);
  ball(k, m, hair, [0.012, 1.785, 0.07], [0.072, 0.04, 0.055], 10, 0.3);
  ball(k, m, hair, [0, 1.65, -0.065], [0.086, 0.1, 0.05], 10);
  // the right hand held out to whoever comes, palm up; the left one with the microphone, high
  limb(k, m, c, [-0.21, 1.42, 0], [-0.35, 1.18, 0.1], 0.068, 0.054, 10, true);
  limb(k, m, c, [-0.35, 1.18, 0.1], [-0.37, 1.09, 0.38], 0.054, 0.07, 10);
  ball(k, m, lite, [-0.37, 1.09, 0.45], [0.045, 0.02, 0.075], 8);
  for (let i = 0; i < 4; i++) limb(k, m, lite, [-0.4 + i * 0.02, 1.1, 0.5], [-0.41 + i * 0.028, 1.1 + i * 0.004, 0.57], 0.01, 0.008, 5);
  limb(k, m, c, [0.21, 1.42, 0], [0.42, 1.26, 0.07], 0.068, 0.054, 10, true);
  limb(k, m, c, [0.42, 1.26, 0.07], [0.6, 1.42, 0.2], 0.052, 0.062, 10);
  ball(k, m, lite, [0.625, 1.45, 0.22], [0.045, 0.05, 0.045], 8);
  limb(k, m, dark, [0.6, 1.4, 0.24], [0.67, 1.56, 0.22], 0.017, 0.022, 8);
  ball(k, m, dark, [0.68, 1.59, 0.215], [0.036, 0.04, 0.036], 10);
  // the guitar across him, neck up to the left, and its strap
  k.at(0.02, 1.08, 0.2, 0, () => {
    const flat = (r: number, x: number, y: number, d: number, col: number, z = 0): void => k.cyl(m, col, x, y, z, r, r, d, 20, 0, Math.PI / 2);
    flat(0.185, -0.12, -0.05, 0.1, c);
    flat(0.15, 0.1, 0.03, 0.1, c);
    flat(0.166, -0.12, -0.05, 0.004, lite, 0.052);
    flat(0.132, 0.1, 0.03, 0.004, lite, 0.052);
    flat(0.045, 0.03, 0.005, 0.006, hair, 0.053);
    k.box(m, dark, 0.33, 0.112, 0.045, 0.42, 0.045, 0.03, 0, 0, 0.35);
    k.box(m, dark, 0.57, 0.2, 0.045, 0.13, 0.075, 0.026, 0, 0, 0.35);
    k.box(m, dark, -0.17, -0.068, 0.058, 0.05, 0.11, 0.012, 0, 0, 0.35);
  });
  limb(k, m, dark, [0.14, 1.48, 0.1], [-0.23, 1.04, 0.2], 0.018, 0.018, 5);
}

/** A racehorse in bronze with its jockey up, looking to local +x, standing at y 0; 2.4 m long. */
export function racehorse(k: Kit): void {
  const m = vcMat(0.32, 0.6);
  const [c, lit, dark] = [0x7a4c22, 0x9a6a34, 0x3e2612];
  ball(k, m, c, [-0.06, 1.24, 0], [0.62, 0.29, 0.25], 14);
  ball(k, m, c, [-0.55, 1.3, 0], [0.33, 0.31, 0.265], 12);
  ball(k, m, c, [0.45, 1.24, 0], [0.29, 0.33, 0.235], 12);
  // neck, head, ears, mane
  limb(k, m, c, [0.5, 1.36, 0], [0.98, 1.86, 0], 0.22, 0.115, 12);
  limb(k, m, c, [0.96, 1.9, 0], [1.36, 1.64, 0], 0.125, 0.066, 10, true);
  ball(k, m, dark, [1.41, 1.62, 0], [0.05, 0.05, 0.058], 8);
  for (const s of [-1, 1]) {
    limb(k, m, c, [0.93, 1.98, s * 0.06], [0.96, 2.12, s * 0.075], 0.035, 0.006, 6);
    ball(k, m, dark, [1.09, 1.84, s * 0.095], [0.025, 0.02, 0.012], 6);
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    ball(k, m, dark, [0.36 + t * 0.52, 1.56 + t * 0.44, 0], [0.09, 0.1, 0.035], 6);
  }
  tail(k, m, dark, [[-0.84, 1.42, 0], [-1.0, 1.28, 0], [-1.06, 0.98, 0.02], [-1.03, 0.66, 0.03]], 0.05, 0.075, 7);
  // four legs: knee and hock, cannon, hoof; one forefoot lifted
  const legs: [number, number, number, boolean][] = [[0.5, 0.13, 0, false], [0.55, -0.13, 0, true], [-0.56, 0.14, 0, false], [-0.66, -0.14, 0, false]];
  for (const [x, z, , up] of legs) {
    const hind = x < 0;
    const knee: V = up ? [x + 0.26, 0.78, z] : [x + (hind ? -0.12 : 0.02), 0.62, z];
    const foot: V = up ? [x + 0.2, 0.42, z] : [x + (hind ? -0.04 : 0.02), 0.1, z];
    limb(k, m, c, [x, 1.16, z], knee, hind ? 0.15 : 0.105, 0.058, 9, true);
    limb(k, m, c, knee, foot, 0.052, 0.036, 8, true);
    limb(k, m, dark, foot, [foot[0] + (up ? -0.03 : 0.05), foot[1] - 0.1, z], 0.045, 0.066, 8);
  }
  // saddle, and the jockey crouched on it, cap down
  k.box(m, dark, 0.02, 1.53, 0, 0.42, 0.05, 0.44);
  for (const s of [-1, 1]) {
    limb(k, m, lit, [-0.02, 1.7, s * 0.1], [0.3, 1.6, s * 0.27], 0.08, 0.06, 8, true);
    limb(k, m, lit, [0.3, 1.6, s * 0.27], [0.06, 1.28, s * 0.29], 0.055, 0.04, 8);
    ball(k, m, dark, [0.1, 1.24, s * 0.29], [0.1, 0.035, 0.035], 7);
    limb(k, m, lit, [0.28, 2.0, s * 0.14], [0.44, 1.8, s * 0.17], 0.045, 0.036, 7, true);
    limb(k, m, lit, [0.44, 1.8, s * 0.17], [0.66, 1.78, s * 0.07], 0.036, 0.03, 7, true);
    limb(k, m, dark, [0.66, 1.78, s * 0.07], [1.26, 1.68, s * 0.08], 0.008, 0.008, 4);
  }
  limb(k, m, lit, [-0.06, 1.74, 0], [0.26, 2.02, 0], 0.13, 0.145, 10, true);
  ball(k, m, lit, [0.44, 2.18, 0], [0.09, 0.105, 0.085], 10);
  ball(k, m, dark, [0.43, 2.22, 0], [0.108, 0.085, 0.1], 10);
  k.box(m, dark, 0.55, 2.2, 0, 0.1, 0.015, 0.14);
}

const GOLD = 0xe2a93c;
/** A golden monkey a metre long that hangs by its arms from local y 0, looking to local +z; `swing` leans it. */
export function monkey(k: Kit, x: number, y: number, z: number, ry: number, swing = 0, s = 1): void {
  const m = vcMat(0.24, 0.85);
  const c = GOLD;
  k.at(x, y, z, ry, () => {
    const at = (px: number, py: number, pz: number): V => [(px * Math.cos(swing) - py * Math.sin(swing)) * s, (px * Math.sin(swing) + py * Math.cos(swing)) * s, pz * s];
    limb(k, m, c, at(-0.05, 0, 0), at(-0.15, -0.3, 0.02), 0.032 * s, 0.036 * s, 7, true);
    limb(k, m, c, at(-0.15, -0.3, 0.02), at(-0.13, -0.56, 0), 0.036 * s, 0.05 * s, 7, true);
    // the other arm reaches out
    limb(k, m, c, at(0.13, -0.56, 0), at(0.36, -0.42, 0.06), 0.048 * s, 0.036 * s, 7, true);
    limb(k, m, c, at(0.36, -0.42, 0.06), at(0.5, -0.22, 0.12), 0.034 * s, 0.03 * s, 7, true);
    limb(k, m, c, at(0, -0.54, 0), at(0.02, -0.92, -0.02), 0.125 * s, 0.1 * s, 10, true);
    ball(k, m, c, at(0.02, -0.4, 0.05), [0.105 * s, 0.11 * s, 0.1 * s], 10);
    ball(k, m, 0xf4cf7a, at(0.02, -0.42, 0.13), [0.065 * s, 0.06 * s, 0.045 * s], 8);
    for (const e of [-1, 1]) {
      ball(k, m, c, at(0.02 + e * 0.115, -0.39, 0.03), [0.035 * s, 0.045 * s, 0.018 * s], 7);
      ball(k, m, 0x3a2408, at(0.02 + e * 0.034, -0.385, 0.143), [0.012 * s, 0.014 * s, 0.01 * s], 5);
    }
    limb(k, m, c, at(-0.05, -0.95, 0), at(-0.24, -1.06, 0.14), 0.058 * s, 0.042 * s, 7, true);
    limb(k, m, c, at(-0.24, -1.06, 0.14), at(-0.16, -1.28, 0.04), 0.04 * s, 0.032 * s, 7, true);
    limb(k, m, c, at(0.09, -0.95, 0), at(0.24, -1.12, 0.12), 0.058 * s, 0.042 * s, 7, true);
    limb(k, m, c, at(0.24, -1.12, 0.12), at(0.3, -1.34, 0), 0.04 * s, 0.032 * s, 7, true);
    const curl = Array.from({ length: 9 }, (_, i): V => {
      const a = i * 0.62;
      const r = 0.24 - i * 0.022;
      return at(0.02 + Math.sin(a) * r * 1.1, -1.18 - (1 - Math.cos(a)) * r, -0.12 - i * 0.012);
    });
    tail(k, m, c, curl, 0.03 * s, 0.018 * s, 6);
  });
}

/**
 * A carnival mask on a wall or in the air, looking to local +z, `s` times a metre wide: a gilded half face with a crown of feathers. `hues` colours the
 * feathers from the middle out, `face` the mask.
 */
export function mask(k: Kit, x: number, y: number, z: number, ry: number, s: number, face: number, hues: readonly number[]): void {
  const m = vcMat(0.4, 0.25);
  const gold = vcMat(0.25, 0.85);
  k.at(x, y, z, ry, () => {
    // feathers: two fans, the longer one behind
    for (const [n, len, back, w] of [[17, 1.25, -0.16, 0.115], [14, 0.86, -0.08, 0.1]] as const) for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5;
      const a = t * 3.3;
      const l = len * (1 - Math.abs(t) * 0.5) * s;
      const hue = hues[Math.min(hues.length - 1, Math.floor(Math.abs(t) * 2 * hues.length + (back < -0.1 ? 0 : 0.6)))];
      const [ox, oy] = [Math.sin(a) * 0.32 * s, 0.1 * s + Math.cos(a) * 0.22 * s];
      const [mx, my] = [ox + (Math.sin(a) * l) / 2, oy + (Math.cos(a) * l) / 2];
      ball(k, vcMat(0.7), hue, [mx, my, back * s], [w * 0.5 * s, l / 2, 0.018 * s], 8, 0, 0, -a);
      limb(k, gold, 0xe8c060, [ox, oy, (back + 0.02) * s], [ox + Math.sin(a) * l * 0.92, oy + Math.cos(a) * l * 0.92, (back + 0.02) * s], 0.008 * s, 0.003 * s, 4);
      ball(k, gold, 0xf2d070, [ox + Math.sin(a) * l * 0.86, oy + Math.cos(a) * l * 0.86, (back + 0.025) * s], [0.028 * s, 0.045 * s, 0.012 * s], 7, 0, 0, -a);
    }
    // the face, down to under the nose, its brow and cheeks edged in gold
    const g = new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    g.rotateX(Math.PI / 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
      const wing = Math.abs(px) ** 3 * 0.42; // the outer corners sweep up
      const nose = py < 0 ? Math.exp(-((px / 0.2) ** 2)) * -0.34 * Math.min(1, -py * 1.7) : 0;
      const cut = py < 0 ? 1 - 0.38 * Math.abs(Math.sin(px * 2.4)) : 1;
      p.setXYZ(i, px * 0.5 * s, (py * 0.27 * cut + wing * 0.5 + nose * 0.42) * s, (pz * 0.17 + Math.exp(-((px / 0.13) ** 2) - ((py + 0.25) / 0.45) ** 2) * 0.1) * s);
    }
    g.computeVertexNormals();
    k.add(g, m, face);
    for (const e of [-1, 1]) {
      // the eyes are holes: dark almonds, a gold line round them
      ball(k, gold, 0xf0c850, [e * 0.2 * s, 0.045 * s, 0.137 * s], [0.13 * s, 0.07 * s, 0.03 * s], 14, e * 0.32, 0, e * 0.26);
      ball(k, vcMat(0.9), 0x0c0610, [e * 0.2 * s, 0.045 * s, 0.15 * s], [0.103 * s, 0.047 * s, 0.028 * s], 14, e * 0.32, 0, e * 0.26);
      for (let i = 0; i < 6; i++) {
        const a = -0.5 + i * 0.36;
        ball(k, gold, 0xf0c850, [e * (0.24 + Math.sin(a) * 0.13) * s, (0.07 + Math.cos(a) * 0.115) * s, (0.13 - i * 0.012) * s], [0.017 * s, 0.017 * s, 0.014 * s], 6);
      }
      ball(k, glowMat(), hues[0], [e * 0.46 * s, 0.13 * s, 0.05 * s], [0.035 * s, 0.035 * s, 0.025 * s], 8);
    }
    ball(k, gold, 0xf0c850, [0, 0.21 * s, 0.11 * s], [0.06 * s, 0.075 * s, 0.04 * s], 10);
    ball(k, glowMat(), 0xff3a5a, [0, 0.21 * s, 0.145 * s], [0.034 * s, 0.045 * s, 0.022 * s], 10);
  });
}
