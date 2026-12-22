// What stands round the foot of the Sphere (heroSphere.district.ts): panel joints and vents on the pale base wall, doors that read
// as closed (solid leaves, push bars, nothing lit behind them), and the fenced equipment yard on the south side.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SHELL, m } from '../world/sphere/spec.ts';
import { Pile, glowing, solid } from './heroNynyKit.ts';
import { ENTRIES } from './heroSphereEntries.ts';

const WALL_R = m(SHELL.baseWallR);
const WALL_H = m(SHELL.skinFromY);

/** Bearings of the door sets and vent banks (radians from east toward south). */
const DOORS = [0.3, 0.68, 0.82]; // (the ways in for the public: heroSphereEntries.ts)
const VENTS = [0.46, 0.9, 1.1, 1.5, 1.8, 0.12];

export const YARD_REACH = 120;

export function* sphereYard(b: DistrictBuilder, cx: number, cz: number, y0: number): Generator<string, void, void> {
  const joint = new Pile();
  const frame = new Pile();
  const leaf = new Pile();
  const metal = new Pile();
  const lamp = new Pile();

  /** A point `r` out from the middle on bearing `a`, and the turn that faces a flat thing outward there. */
  const at = (a: number, r: number) => ({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, yaw: Math.atan2(Math.cos(a), Math.sin(a)) });
  const slab = (pile: Pile, a: number, r: number, side: number, y: number, w: number, h: number, d: number) => {
    const p = at(a, r);
    pile.add(new THREE.BoxGeometry(w, h, d), p.x + Math.cos(p.yaw) * side, y0 + y, p.z - Math.sin(p.yaw) * side, 0, p.yaw);
  };

  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    if (!ENTRIES.some((e) => Math.abs(e.a - a) * WALL_R < e.half + 0.8)) slab(joint, a, WALL_R + 0.03, 0, WALL_H / 2, 0.12, WALL_H - 0.3, 0.06);
  }
  for (const t of DOORS) {
    const a = t * Math.PI;
    for (let pair = -1; pair <= 1; pair++) {
      const side = pair * 2.9;
      slab(frame, a, WALL_R + 0.1, side, 1.4, 2.6, 2.8, 0.12);
      for (const half of [-0.56, 0.56]) {
        slab(leaf, a, WALL_R + 0.2, side + half, 1.3, 1.08, 2.55, 0.08);
        slab(metal, a, WALL_R + 0.28, side + half, 1.15, 0.8, 0.09, 0.07);
      }
    }
    slab(frame, a, WALL_R + 0.9, 0, 3.35, 10, 0.22, 1.9);
    for (const side of [-4.4, 0, 4.4]) slab(lamp, a, WALL_R + 0.2, side, 3.9, 0.45, 0.22, 0.2);
  }
  for (const t of VENTS) {
    const a = t * Math.PI;
    slab(frame, a, WALL_R + 0.08, 0, 2.3, 7.4, 3.4, 0.1);
    for (let k = 0; k < 10; k++) slab(leaf, a, WALL_R + 0.18, 0, 0.95 + k * 0.3, 7, 0.14, 0.12);
  }

  joint.mesh(b, solid(b, 0x6a6c70, 0.9));
  yield 'doors and vents';

  // the equipment yard, set out square to the dome on the south-south-west
  const a = 0.63 * Math.PI;
  const inYard = (u: number, v: number) => {
    const p = at(a, 101 + v);
    return { x: p.x + Math.cos(p.yaw) * u, z: p.z - Math.sin(p.yaw) * u, yaw: p.yaw };
  };
  const tanks = new Pile();
  for (let i = 0; i < 5; i++) {
    const p = inYard(-18 + i * 6.2, 2);
    tanks.add(new THREE.CylinderGeometry(2, 2, 9.4, 20), p.x, y0 + 4.7, p.z);
    tanks.add(new THREE.SphereGeometry(2, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), p.x, y0 + 9.4, p.z);
    b.collider(p.x - 1.8, p.x + 1.8, p.z - 1.8, p.z + 1.8, y0, y0 + 9.4, true);
  }
  const plant = new Pile();
  for (const u of [14, 24]) {
    const p = inYard(u, 0);
    plant.add(new THREE.BoxGeometry(8, 4.6, 6), p.x, y0 + 2.3, p.z, 0, p.yaw);
    for (const side of [-2, 2]) {
      const q = inYard(u + side, 0);
      leaf.add(new THREE.CylinderGeometry(1.6, 1.6, 0.3, 18), q.x, y0 + 4.75, q.z);
    }
    b.collider(p.x - 3.5, p.x + 3.5, p.z - 3.5, p.z + 3.5, y0, y0 + 4.6, true);
  }
  const screen = new Pile();
  for (let u = -22; u < 9; u += 1.2) {
    const p = inYard(u + 0.6, 6);
    screen.add(new THREE.BoxGeometry(1.22, 4.6, Math.round(u / 1.2) % 2 ? 0.3 : 0.5), p.x, y0 + 2.3, p.z, 0, p.yaw);
    b.collider(p.x - 0.7, p.x + 0.7, p.z - 0.7, p.z + 0.7, y0, y0 + 4.6, true);
  }
  for (const y of [4.9, 5.5]) {
    const from = inYard(-18, -1.2);
    const to = inYard(26, -1.2);
    metal.bar(new THREE.Vector3(from.x, y0 + y, from.z), new THREE.Vector3(to.x, y0 + y, to.z), 0.28, 8);
  }
  const corners = [inYard(-23, -6), inYard(30, -6), inYard(30, 8), inYard(-23, 8)];
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % 4];
    const len = Math.hypot(d.x - c.x, d.z - c.z);
    const n = Math.round(len / 3);
    for (let k = 0; k < n; k++) {
      const x = c.x + ((d.x - c.x) * k) / n;
      const z = c.z + ((d.z - c.z) * k) / n;
      metal.add(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), x, y0 + 1.2, z);
      b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, y0, y0 + 2.4, true);
      // the small boxes between posts close the fence
      b.collider(x + (d.x - c.x) / n / 2 - 1, x + (d.x - c.x) / n / 2 + 1, z + (d.z - c.z) / n / 2 - 1, z + (d.z - c.z) / n / 2 + 1, y0, y0 + 2.4, true);
    }
    for (const y of [0.5, 1.45, 2.35]) metal.bar(new THREE.Vector3(c.x, y0 + y, c.z), new THREE.Vector3(d.x, y0 + y, d.z), 0.04, 4);
  });

  screen.mesh(b, solid(b, 0xaeb1b4, 0.75, 0.2), true);
  tanks.mesh(b, solid(b, 0xb9bcc1, 0.35, 0.6), true);
  plant.mesh(b, solid(b, 0xc4c2bc, 0.8), true);
  yield 'equipment yard';

  frame.mesh(b, solid(b, 0x83868b, 0.7, 0.2));
  leaf.mesh(b, solid(b, 0x3a3c41, 0.6, 0.3));
  metal.mesh(b, solid(b, 0x9ea2a8, 0.45, 0.6));
  lamp.mesh(b, glowing(b, 0xd8d4c8, 0xffe2b0, 1.6));
}
