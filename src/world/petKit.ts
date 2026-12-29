// Animals who sit still: dogs of three builds, cats, a rabbit and a parrot, for waiting rooms and cages. Each is a few rounded shapes in a kit, its feet at y 0 and its nose to +z.
import * as THREE from 'three';
import { type Kit, vcMat } from './interiorKit';

const ball = (rx: number, ry: number, rz: number, seg = 12): THREE.BufferGeometry => new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))).scale(rx, ry, rz);
const fur = (): THREE.Material => vcMat(0.95);
const wet = (): THREE.Material => vcMat(0.12);

export interface Coat {
  main: number;
  /** Chest, muzzle and paws. */
  pale: number;
  /** Ears and back. */
  dark: number;
  collar?: number;
}
export const COATS = {
  golden: { main: 0xc98f4a, pale: 0xe8c890, dark: 0xb0783a, collar: 0x2a5ad8 },
  husky: { main: 0x6a7078, pale: 0xf0efea, dark: 0x3e434a, collar: 0xb3242e },
  terrier: { main: 0xefe9dc, pale: 0xfbf8f0, dark: 0x8a5a34, collar: 0x2a9a5a },
  poodle: { main: 0x8a8580, pale: 0xa8a39c, dark: 0x6a655f, collar: 0xd86aa8 },
  orange: { main: 0xd07a34, pale: 0xf2dcc0, dark: 0xa85420 },
  tuxedo: { main: 0x1e1e21, pale: 0xf4f2ec, dark: 0x141416 },
  grey: { main: 0x7f858b, pale: 0xb9bdc0, dark: 0x5c6167 },
} as const satisfies Record<string, Coat>;

/** The head: its own middle at the origin, looking to +z. `long`: how far the muzzle stands out. */
function dogHead(k: Kit, s: number, c: Coat, long: number, flop: boolean): void {
  k.add(ball(0.1 * s, 0.098 * s, 0.108 * s, 14), fur(), c.main);
  k.add(ball(0.052 * s, 0.045 * s, long * s), fur(), c.pale, 0, -0.03 * s, 0.085 * s);
  k.add(ball(0.02 * s, 0.016 * s, 0.014 * s, 8), wet(), 0x141214, 0, -0.012 * s, (0.08 + long) * s);
  k.add(ball(0.026 * s, 0.006 * s, 0.03 * s, 8), vcMat(0.5), 0xd4687a, 0, -0.066 * s, (0.055 + long) * s);
  for (const q of [-1, 1]) {
    k.add(ball(0.0145 * s, 0.0165 * s, 0.01 * s, 8), wet(), 0x1a1210, q * 0.043 * s, 0.022 * s, 0.094 * s);
    k.add(ball(0.0042 * s, 0.0042 * s, 0.003 * s, 6), vcMat(0.05), 0xffffff, q * 0.043 * s + 0.004 * s, 0.028 * s, 0.103 * s);
    k.add(ball(0.03 * s, 0.012 * s, 0.018 * s, 8), fur(), c.pale, q * 0.043 * s, 0.045 * s, 0.09 * s);
    if (flop) k.add(ball(0.02 * s, 0.075 * s, 0.042 * s, 10), fur(), c.dark, q * 0.102 * s, -0.015 * s, -0.01 * s, 0, 0, q * 0.16);
    else k.add(new THREE.ConeGeometry(0.036 * s, 0.085 * s, 7), fur(), c.dark, q * 0.062 * s, 0.115 * s, -0.02 * s, 0, 0, -q * 0.16);
  }
}

/** A dog who sits. `s`: 1 is a retriever, 0.55 a lap dog. */
export function sittingDog(k: Kit, x: number, y: number, z: number, ry: number, c: Coat, s = 1, flop = true, turn = 0.3): void {
  k.at(x, y, z, ry, () => {
    k.add(ball(0.135 * s, 0.25 * s, 0.14 * s, 14), fur(), c.main, 0, 0.34 * s, -0.02 * s, 0, -0.32);
    k.add(ball(0.165 * s, 0.13 * s, 0.17 * s, 14), fur(), c.main, 0, 0.13 * s, -0.12 * s);
    k.add(ball(0.09 * s, 0.17 * s, 0.05 * s, 12), fur(), c.pale, 0, 0.4 * s, 0.1 * s, 0, -0.2);
    k.add(ball(0.09 * s, 0.13 * s, 0.09 * s, 12), fur(), c.main, 0, 0.56 * s, 0.03 * s, 0, 0.2);
    for (const q of [-1, 1]) {
      k.cyl(fur(), c.main, q * 0.075 * s, 0.2 * s, 0.11 * s, 0.04 * s, 0.03 * s, 0.38 * s, 8);
      k.add(ball(0.038 * s, 0.024 * s, 0.055 * s, 8), fur(), c.pale, q * 0.075 * s, 0.022 * s, 0.135 * s);
      k.add(ball(0.07 * s, 0.1 * s, 0.13 * s, 10), fur(), c.main, q * 0.13 * s, 0.11 * s, -0.04 * s);
      k.add(ball(0.04 * s, 0.026 * s, 0.075 * s, 8), fur(), c.pale, q * 0.15 * s, 0.024 * s, 0.06 * s);
    }
    k.add(ball(0.036 * s, 0.03 * s, 0.17 * s, 8), fur(), c.dark, 0.06 * s, 0.04 * s, -0.36 * s, 0.35);
    if (c.collar !== undefined) k.add(new THREE.TorusGeometry(0.088 * s, 0.012 * s, 6, 18).rotateX(Math.PI / 2 - 0.3), vcMat(0.5), c.collar, 0, 0.575 * s, 0.035 * s);
    k.at(0, 0.71 * s, 0.07 * s, turn, () => dogHead(k, s, c, 0.075, flop));
  });
}

/** One who lies with the head on the paws. */
export function lyingDog(k: Kit, x: number, y: number, z: number, ry: number, c: Coat, s = 1, flop = true): void {
  k.at(x, y, z, ry, () => {
    k.add(ball(0.15 * s, 0.125 * s, 0.32 * s, 14), fur(), c.main, 0, 0.13 * s, -0.1 * s);
    k.add(ball(0.13 * s, 0.13 * s, 0.13 * s, 12), fur(), c.main, 0, 0.14 * s, 0.15 * s);
    for (const q of [-1, 1]) {
      k.add(ball(0.036 * s, 0.03 * s, 0.15 * s, 8), fur(), c.pale, q * 0.085 * s, 0.032 * s, 0.34 * s);
      k.add(ball(0.075 * s, 0.09 * s, 0.12 * s, 10), fur(), c.main, q * 0.13 * s, 0.09 * s, -0.24 * s);
    }
    k.add(ball(0.034 * s, 0.03 * s, 0.16 * s, 8), fur(), c.dark, 0.1 * s, 0.035 * s, -0.46 * s, 0.6);
    if (c.collar !== undefined) k.add(new THREE.TorusGeometry(0.1 * s, 0.012 * s, 6, 18), vcMat(0.5), c.collar, 0, 0.17 * s, 0.23 * s);
    k.at(0, 0.165 * s, 0.34 * s, 0.12, () => dogHead(k, s, c, 0.075, flop));
  });
}

/** A cat who sits as a loaf does, feet tucked in, or upright on the hind legs. */
export function sittingCat(k: Kit, x: number, y: number, z: number, ry: number, c: Coat, loaf = false, turn = 0): void {
  k.at(x, y, z, ry, () => {
    const up = loaf ? 0.205 : 0.33;
    if (loaf) k.add(ball(0.098, 0.088, 0.165, 14), fur(), c.main, 0, 0.088, -0.03);
    else {
      k.add(ball(0.082, 0.135, 0.09, 14), fur(), c.main, 0, 0.18, -0.01, 0, -0.18);
      k.add(ball(0.1, 0.085, 0.11, 12), fur(), c.main, 0, 0.082, -0.05);
      for (const q of [-1, 1]) k.cyl(fur(), c.main, q * 0.035, 0.1, 0.065, 0.021, 0.019, 0.2, 7);
    }
    k.add(ball(0.05, loaf ? 0.05 : 0.085, 0.04, 10), fur(), c.pale, 0, loaf ? 0.115 : 0.2, loaf ? 0.115 : 0.062);
    for (const q of [-1, 1]) k.add(ball(0.024, 0.017, 0.034, 8), fur(), c.pale, q * 0.036, 0.017, loaf ? 0.12 : 0.085);
    // the tail lies round the feet
    const tail = new THREE.CatmullRomCurve3([[0.05, 0.03, -0.13], [0.13, 0.026, -0.06], [0.125, 0.026, 0.05], [0.06, 0.026, 0.12]].map(([a, b, d]) => new THREE.Vector3(a, b, d)));
    k.add(new THREE.TubeGeometry(tail, 10, 0.021, 7), fur(), c.dark);
    k.at(0, up, loaf ? 0.12 : 0.045, turn, () => {
      k.add(ball(0.066, 0.058, 0.06, 14), fur(), c.main);
      for (const q of [-1, 1]) {
        k.add(new THREE.ConeGeometry(0.026, 0.05, 6), fur(), c.dark, q * 0.041, 0.06, -0.006, 0, 0, -q * 0.22);
        k.add(new THREE.ConeGeometry(0.015, 0.032, 5), fur(), 0xd89a94, q * 0.041, 0.056, 0.007, 0, 0, -q * 0.22);
        k.add(ball(0.0145, 0.0155, 0.008, 9), wet(), 0x9ac24a, q * 0.026, 0.01, 0.053);
        k.add(ball(0.004, 0.0125, 0.004, 6), wet(), 0x101010, q * 0.026, 0.01, 0.0605);
        k.add(ball(0.016, 0.013, 0.014, 8), fur(), c.pale, q * 0.0125, -0.02, 0.053);
      }
      k.add(ball(0.006, 0.0045, 0.004, 6), vcMat(0.4), 0xd4808a, 0, -0.009, 0.066);
    });
  });
}

export function rabbit(k: Kit, x: number, y: number, z: number, ry: number, main = 0xe8e2d6): void {
  k.at(x, y, z, ry, () => {
    k.add(ball(0.082, 0.085, 0.125, 12), fur(), main, 0, 0.085, -0.02);
    k.add(ball(0.05, 0.048, 0.058, 12), fur(), main, 0, 0.165, 0.09);
    k.add(ball(0.03, 0.028, 0.03, 8), vcMat(1), 0xffffff, 0, 0.07, -0.15);
    for (const q of [-1, 1]) {
      k.add(ball(0.014, 0.068, 0.009, 8), fur(), main, q * 0.024, 0.262, 0.066, 0, -0.18, -q * 0.12);
      k.add(ball(0.008, 0.05, 0.004, 7), fur(), 0xe0a8a4, q * 0.024, 0.262, 0.075, 0, -0.18, -q * 0.12);
      k.add(ball(0.007, 0.0085, 0.005, 7), wet(), 0x201010, q * 0.036, 0.175, 0.128);
      k.add(ball(0.022, 0.015, 0.04, 7), fur(), main, q * 0.045, 0.015, 0.075);
    }
  });
}

/** On a perch: `y` is the perch. */
export function parrot(k: Kit, x: number, y: number, z: number, ry: number, main = 0xc8242e, wing = 0x2a62c8): void {
  k.at(x, y, z, ry, () => {
    k.add(ball(0.05, 0.095, 0.052, 12), vcMat(0.7), main, 0, 0.1, 0, 0, -0.15);
    k.add(ball(0.04, 0.042, 0.042, 12), vcMat(0.7), main, 0, 0.215, 0.018);
    k.add(ball(0.02, 0.17, 0.012, 8), vcMat(0.7), main, 0, -0.09, -0.055, 0, 0.2);
    k.add(new THREE.ConeGeometry(0.018, 0.045, 8).rotateX(2.3), vcMat(0.35), 0x24221f, 0, 0.2, 0.066);
    for (const q of [-1, 1]) {
      k.add(ball(0.013, 0.085, 0.04, 9), vcMat(0.7), wing, q * 0.049, 0.095, -0.012, 0, -0.18);
      k.add(ball(0.013, 0.014, 0.005, 8), vcMat(0.7), 0xf2ede2, q * 0.03, 0.222, 0.043, q * 0.6);
      k.add(ball(0.0055, 0.0055, 0.004, 6), wet(), 0x101010, q * 0.032, 0.223, 0.048);
    }
  });
}
