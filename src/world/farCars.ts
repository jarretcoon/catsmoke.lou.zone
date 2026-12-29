import * as THREE from 'three';
import { Kit, V, archPoints, profile } from './truckKit';

/*
 * The shaped models behind every parked and far-away car (westKit.getCarGeos): a sedan, an SUV, a cargo van and a pickup.
 * Each is two geometries, one for the paint (tinted per instance) and one for everything dark (glass, tyres, bumpers), so a
 * model is still exactly two instanced draws. About 250 to 450 triangles a model: a side-profile extrusion with a rounded edge,
 * wheel arches cut in, and raked glass, instead of two stacked boxes. They face +z with the wheels on y = 0 and keep the
 * old footprints (4.4 m, 4.6 m and 5.3 m long), so parking bays and the steal reach stay as they were.
 */

type Pts = Array<[number, number]>;

/** A window on a side wall: corners rear-bottom, rear-top, front-top, front-bottom as [z, y]; x is the wall (signed). */
function sideWindow(k: Kit, s: number, x: number, rb: [number, number], rt: [number, number], ft: [number, number], fb: [number, number]): void {
  const a = V(x, fb[1], fb[0]);
  const b = V(x, rb[1], rb[0]);
  const c = V(x, rt[1], rt[0]);
  const d = V(x, ft[1], ft[0]);
  if (s > 0) k.quad('trim', a, b, c, d);
  else k.quad('trim', b, a, d, c);
}

function wheels(k: Kit, x: number, r: number, w: number, zs: number[]): void {
  for (const s of [-1, 1]) for (const z of zs) k.add('trim', new THREE.CylinderGeometry(r, r, w, 8), s * x, r, z, 0, 0, Math.PI / 2);
}

function sedan(k: Kit): void {
  const tub: Pts = archPoints(0.3, [{ z: 1.38, r: 0.37 }, { z: -1.38, r: 0.37 }], -2.2, 2.2, 4);
  tub.push([-2.2, 0.62], [-2.17, 0.95], [-1.85, 1.0], [-1.0, 1.02], [0.95, 1.0], [1.85, 0.88], [2.2, 0.74], [2.22, 0.45]);
  k.add('paint', profile(tub, 1.82, 0.07, 1));
  k.add('paint', profile([[-1.3, 0.95], [-0.85, 1.46], [0.6, 1.48], [1.2, 0.98]], 1.56, 0.08, 1));
  for (const s of [-1, 1]) sideWindow(k, s, s * 0.788, [-1.12, 1.04], [-0.82, 1.38], [0.52, 1.4], [1.0, 1.04]);
  k.quad('trim', V(-0.7, 1.04, 1.153), V(0.7, 1.04, 1.153), V(0.7, 1.42, 0.697), V(-0.7, 1.42, 0.697)); // windscreen
  k.quad('trim', V(0.68, 1.02, -1.263), V(-0.68, 1.02, -1.263), V(-0.68, 1.4, -0.928), V(0.68, 1.4, -0.928)); // rear glass
  k.box('trim', 1.78, 0.2, 0.16, 0, 0.45, 2.21);
  k.box('trim', 1.78, 0.2, 0.16, 0, 0.45, -2.19);
  k.box('trim', 1.84, 0.1, 2.0, 0, 0.36, 0);
  wheels(k, 0.8, 0.31, 0.24, [1.38, -1.38]);
}

function suv(k: Kit): void {
  const tub: Pts = archPoints(0.3, [{ z: 1.4, r: 0.4 }, { z: -1.4, r: 0.4 }], -2.3, 2.3, 4);
  tub.push([-2.3, 0.72], [-2.28, 1.1], [-2.0, 1.15], [1.15, 1.13], [2.0, 1.02], [2.3, 0.88], [2.32, 0.5]);
  k.add('paint', profile(tub, 1.92, 0.08, 1));
  k.add('paint', profile([[-2.15, 1.1], [-1.95, 1.74], [0.75, 1.76], [1.35, 1.12]], 1.74, 0.09, 1));
  for (const s of [-1, 1]) sideWindow(k, s, s * 0.88, [-2.0, 1.16], [-1.85, 1.66], [0.65, 1.68], [1.22, 1.16]);
  k.quad('trim', V(-0.78, 1.18, 1.32), V(0.78, 1.18, 1.32), V(0.78, 1.68, 0.85), V(-0.78, 1.68, 0.85));
  k.quad('trim', V(0.75, 1.2, -2.144), V(-0.75, 1.2, -2.144), V(-0.75, 1.66, -2.0), V(0.75, 1.66, -2.0));
  k.box('trim', 1.9, 0.24, 0.18, 0, 0.5, 2.33);
  k.box('trim', 1.9, 0.24, 0.18, 0, 0.5, -2.31);
  k.box('trim', 1.96, 0.1, 2.0, 0, 0.38, 0);
  wheels(k, 0.86, 0.34, 0.26, [1.4, -1.4]);
}

function van(k: Kit): void {
  const body: Pts = archPoints(0.32, [{ z: 1.6, r: 0.42 }, { z: -1.6, r: 0.42 }], -2.65, 2.6, 4);
  body.push([-2.65, 2.3], [-2.55, 2.5], [0.95, 2.52], [1.9, 1.5], [2.55, 1.2], [2.65, 0.9], [2.62, 0.55]);
  k.add('paint', profile(body, 2.0, 0.1, 1));
  for (const s of [-1, 1]) {
    sideWindow(k, s, s * 1.008, [0.55, 1.55], [0.55, 2.4], [1.0, 2.4], [1.75, 1.6]);
    k.box('trim', 0.03, 1.5, 0.03, s * 1.005, 1.55, -0.2); // sliding-door shut lines
    k.box('trim', 0.03, 1.5, 0.03, s * 1.005, 1.55, -1.6);
    k.box('trim', 0.03, 0.05, 0.3, s * 1.01, 1.4, -0.4);
  }
  k.quad('trim', V(-0.85, 1.65, 1.78), V(0.85, 1.65, 1.78), V(0.85, 2.4, 1.08), V(-0.85, 2.4, 1.08));
  k.box('trim', 1.96, 0.26, 0.2, 0, 0.55, 2.66);
  k.box('trim', 1.96, 0.26, 0.2, 0, 0.55, -2.66);
  k.box('trim', 1.04, 0.1, 0.5, 0, 1.0, 2.62); // grille
  wheels(k, 0.9, 0.34, 0.26, [1.6, -1.6]);
}

function pickup(k: Kit): void {
  const tub: Pts = archPoints(0.42, [{ z: 1.85, r: 0.49 }, { z: -1.75, r: 0.49 }], -2.73, 2.73, 4);
  tub.push([-2.75, 1.36], [-0.8, 1.36], [1.2, 1.32], [2.45, 1.24], [2.75, 1.08], [2.74, 0.62]);
  k.add('paint', profile(tub, 2.0, 0.07, 1));
  k.add('paint', profile([[-0.78, 1.28], [-0.68, 1.95], [0.48, 1.97], [1.22, 1.3]], 1.78, 0.08, 1));
  for (const s of [-1, 1]) sideWindow(k, s, s * 0.9, [-0.66, 1.38], [-0.58, 1.86], [0.42, 1.88], [1.06, 1.38]);
  k.quad('trim', V(-0.8, 1.4, 1.2), V(0.8, 1.4, 1.2), V(0.8, 1.9, 0.62), V(-0.8, 1.9, 0.62)); // windscreen
  k.quad('trim', V(0.74, 1.4, -0.815), V(-0.74, 1.4, -0.815), V(-0.74, 1.88, -0.745), V(0.74, 1.88, -0.745)); // rear glass
  k.quad('trim', V(-0.84, 1.445, -2.62), V(-0.84, 1.445, -0.9), V(0.84, 1.445, -0.9), V(0.84, 1.445, -2.62)); // the open bed
  k.box('trim', 1.98, 0.26, 0.2, 0, 0.62, 2.7);
  k.box('trim', 1.98, 0.22, 0.2, 0, 0.62, -2.7);
  wheels(k, 0.89, 0.41, 0.28, [1.85, -1.75]);
}

/** Paint and trim geometries for the four far models (0 sedan, 1 SUV, 2 cargo van, 3 pickup). */
export function buildFarCarGeos(): { paint: THREE.BufferGeometry[]; trim: THREE.BufferGeometry[] } {
  const paint: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  for (const make of [sedan, suv, van, pickup]) {
    const k = new Kit();
    make(k);
    const m = k.merged();
    paint.push(m.get('paint')!);
    trim.push(m.get('trim')!);
  }
  return { paint, trim };
}
