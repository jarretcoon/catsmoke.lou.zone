// S2 wrought-iron lamp posts (the choosing half is s2Frontage.ts `lanternsOf`). Town Square photos (references S2/town-square-las-vegas and town-square-park): a dark iron post
// on a swelling fluted base, a slim shaft with collars and a spike finial, a scrolled arm that reaches over the street with a tall caged lantern of red-amber glass hung from it and
// a white globe under it, and a shorter second arm on the other side with a small lantern. No picture, no canvas: lathe-style cylinders, a swept tube for the arm and three
// materials (iron, red glass and a white globe that glow by night).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Lantern } from './s2Frontage.ts';

export const LANTERN_POLE_H = 5.4;

/** A piece in the post's own frame (x toward the street, y up), turned to the street and set at (x, z). */
function place(mg: Merger, g: THREE.BufferGeometry, m: THREE.Material, yaw: number, x: number, z: number): void {
  g.rotateY(-yaw);
  g.translate(x, 0, z);
  mg.add(g, m, false);
}

const cyl = (rTop: number, rBot: number, h: number, y: number, seg = 8): THREE.BufferGeometry => {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1);
  g.translate(0, y + h / 2, 0);
  return g;
};

const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y + h / 2, z);
  return g;
};

/** A swept arm: a Catmull-Rom curve through `pts` (x toward the street, y up), a round bar of radius r. */
function arm(pts: [number, number][], r: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return new THREE.TubeGeometry(curve, 10, r, 4, false);
}

/** A hanging lantern: cap, four corner posts round a glowing core, foot. `top` is the height of its cap's base; lx is where it hangs along the arm. */
function lantern(mg: Merger, iron: THREE.Material, glass: THREE.Material, yaw: number, px: number, pz: number, lx: number, top: number, w: number, h: number): void {
  place(mg, boxAt(w * 0.82, h, w * 0.82, lx, top - h, 0), glass, yaw, px, pz); // the glowing core
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) place(mg, boxAt(0.04, h + 0.06, 0.04, lx + sx * (w / 2), top - h - 0.03, sz * (w / 2)), iron, yaw, px, pz);
  }
  const cap = new THREE.ConeGeometry(w * 0.78, w * 0.9, 4, 1);
  cap.rotateY(Math.PI / 4);
  cap.translate(lx, top + w * 0.45, 0);
  place(mg, cap, iron, yaw, px, pz); // the pointed cap
  place(mg, boxAt(w * 1.05, 0.05, w * 1.05, lx, top - 0.02, 0), iron, yaw, px, pz); // the cap's rim
  place(mg, boxAt(w * 0.95, 0.07, w * 0.95, lx, top - h - 0.1, 0), iron, yaw, px, pz); // the foot
  place(mg, cyl(0.02, 0.02, 0.28, top + w * 0.9, 4), iron, yaw, px, pz); // finial
}

export function* plantLanterns(b: DistrictBuilder, lanterns: readonly Lantern[]): Generator<string, void, void> {
  if (!lanterns.length) return;
  const mg = new Merger();
  const iron = b.res.material(new THREE.MeshStandardMaterial({ color: 0x35352f, roughness: 0.5, metalness: 0.5 }));
  const glass = b.res.material(new THREE.MeshStandardMaterial({ color: 0x8a3a24, emissive: 0xff8a3d, emissiveIntensity: 0, roughness: 0.4 }));
  const globe = b.res.material(new THREE.MeshStandardMaterial({ color: 0xf4f0e6, emissive: 0xfff0cf, emissiveIntensity: 0, roughness: 0.3 }));
  b.nightGlow(glass, 0, 2.4);
  b.nightGlow(globe, 0, 3.2);
  let up = 0;
  for (const l of lanterns) {
    if (++up % 6 === 0) yield 'lanterns';
    const yaw = l.yaw;
    const at = (g: THREE.BufferGeometry, m: THREE.Material): void => place(mg, g, m, yaw, l.x, l.z);
    // the base: a wide bell, a waist, a collar
    at(cyl(0.25, 0.36, 0.42, 0, 10), iron);
    at(cyl(0.17, 0.25, 0.5, 0.42, 10), iron);
    at(cyl(0.21, 0.21, 0.1, 0.92, 10), iron);
    // the shaft with two collars
    at(cyl(0.085, 0.13, 4.3, 1.02, 8), iron);
    at(cyl(0.15, 0.15, 0.1, 2.6, 8), iron);
    at(cyl(0.17, 0.17, 0.12, 5.2, 8), iron);
    at(cyl(0.01, 0.06, 0.45, 5.32, 6), iron); // spike finial
    // the long arm over the street, with a scroll under it, and the lantern and globe hung from its end
    at(arm([[0, 4.55], [0.35, 4.95], [0.85, 5.05], [1.25, 4.92], [1.38, 4.7]], 0.032), iron);
    at(new THREE.TorusGeometry(0.15, 0.02, 4, 10).translate(0.18, 4.42, 0), iron);
    lantern(mg, iron, glass, yaw, l.x, l.z, 1.38, 4.6, 0.3, 0.95);
    const gl = new THREE.SphereGeometry(0.2, 8, 6);
    gl.translate(1.38, 3.42, 0);
    at(gl, globe);
    // the short arm on the other side with a small lantern
    at(arm([[0, 3.8], [-0.3, 4.1], [-0.7, 4.14], [-0.86, 3.96]], 0.026), iron);
    lantern(mg, iron, glass, yaw, l.x, l.z, -0.86, 3.9, 0.22, 0.6);
    b.collider(l.x - 0.25, l.x + 0.25, l.z - 0.25, l.z + 0.25, 0, LANTERN_POLE_H, true);
  }
  adopt(b, yield* mg.flushing(b));
}
