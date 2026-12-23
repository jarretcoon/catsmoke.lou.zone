// What stands round the foot of the Sphere (heroSphere.district.ts): panel joints and vents on the pale base wall, doors that read
// as ways out only (flat steel in the wall's own colour, no handle, no light, no canopy, the words on them), and the fenced equipment yard on the south side.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SHELL, m } from '../world/sphere/spec.ts';
import { PLAZA, WEST, arrowTo } from '../world/sphere/wayfinding.ts';
import { Pile, board, solid } from './heroNynyKit.ts';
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
  const steel = new Pile();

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
      slab(joint, a, WALL_R + 0.1, side, 1.28, 2.36, 2.56, 0.1);
      for (const half of [-0.56, 0.56]) slab(steel, a, WALL_R + 0.14, side + half, 1.26, 1.08, 2.48, 0.08);
      const p = at(a, WALL_R + 0.2);
      const [x, z] = [p.x + Math.cos(p.yaw) * side, p.z - Math.sin(p.yaw) * side];
      board(b, 2.1, 0.42, x, y0 + 1.72, z, p.yaw, 90, (c, W, H) => {
        c.fillStyle = '#b3261e';
        c.fillRect(0, 0, W, H);
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `700 ${H * 0.6}px Arial, sans-serif`;
        c.fillText('EXIT ONLY', W / 2, H * 0.54, W * 0.9);
      }, 0.12).name = `sphere-exit-${t}-${pair}`;
    }
    // beside them, the way to a door that does open
    const p = at(a, WALL_R + 0.12);
    const [x, z] = [p.x + Math.cos(p.yaw) * 7.2, p.z - Math.sin(p.yaw) * 7.2];
    const to = t > 0.6 ? WEST : PLAZA;
    board(b, 3.6, 1.1, x, y0 + 2.2, z, p.yaw, 90, (c, W, H) => {
      c.fillStyle = '#0a0b0e';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${H * 0.62}px Arial, sans-serif`;
      c.fillText(arrowTo({ a, r: 87 }, to), W * 0.16, H * 0.5);
      c.font = `700 ${H * 0.34}px Arial, sans-serif`;
      c.fillText(to.name, W * 0.6, H * 0.52, W * 0.66);
    }, 0.9).name = `sphere-way-${t}`;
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
  steel.mesh(b, solid(b, 0x8d8f92, 0.85, 0.05));
}
