// The Fountain of the Gods in the Forum Shops: a low marble basin with a scalloped edge, four pieces of a round temple standing in it on Corinthian columns,
// and between them Neptune on his rocks with the water coming down, winged horses, sea horses and the gods. In the old map's numbers, like the rest of the
// hall (insideForum.ts). The basin's solids are the old fountain's own, so walking round it, sitting on its edge and the pack on its rim are as they were.
import * as THREE from 'three';
import { FORUM_SHOPS } from '../gameplay/insides.ts';
import type { WorldBuilder } from '../world/builder';
import { additiveMat, Kit } from '../world/interiorKit';
import { marbleFigure } from '../world/marble.ts';
import { addWater } from '../world/waterSurface.ts';
import type { PlateSheet } from './mallSigns.ts';
import { once } from './mallSigns.ts';
import { boulder, corinthian, fall, fallsLook, glowPatch, ring } from './mallStone.ts';
import { ownLit } from './mallWindows.ts';

const PI = Math.PI;
export const MARBLE = 0xeee5d2;
/** White marble under its own spotlights. */
export const marble = (): THREE.MeshStandardMaterial => ownLit(0.2, 0.42);
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Pool water with small waves; `rect` in the old map's numbers. */
export const poolLook = once(() => new THREE.MeshStandardMaterial({ color: 0x1c6f7e, roughness: 0.12, metalness: 0.05, emissive: 0x0d4654, emissiveIntensity: 0.5 }));

/** A wing of three rows of feathers, its shoulder at the origin, spread up and back (toward -z) on side `s`. */
function wing(s: number, size: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const bone = (t: number) => V(s * (0.05 + 0.5 * t), 0.05 + 0.62 * Math.sin(t * 1.75), -0.28 * t);
  for (const [row, count, long] of [[0, 11, 0.95], [1, 9, 0.6], [2, 7, 0.33]] as const)
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const p = bone(0.05 + 0.95 * t);
      const l = long * (0.55 + 0.45 * Math.sin(0.4 + t * 1.8));
      const f = new THREE.SphereGeometry(0.5, 6, 6).scale(0.045, l, 0.24).translate(0, l / 2, 0); // (flat to the sides)
      // the inner feathers point back and down, the outer ones up
      f.rotateX(-1.75 + 1.25 * t);
      f.rotateY(-s * (0.35 + 0.35 * t));
      f.translate(p.x + s * row * 0.018, p.y, p.z);
      out.push(f.scale(size, size, size));
    }
  const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.33, 0.66, 1].map(bone)), 8, 0.055, 6);
  out.push(arm.scale(size, size, size));
  return out;
}

/** The scalloped edge: r of the basin's outer face at angle a. The widest is where the pack stands. */
const edge = (a: number): number => 3.86 + 0.2 * Math.cos(4 * a);

export function fountain(b: WorldBuilder, g: THREE.Object3D, k: Kit, sheet: PlateSheet, plate: number, signLit: THREE.Material, gx: number, gz: number): void {
  const m = marble();
  const shade = 0xd9ccb2;
  k.at(gx, 0, gz, 0, () => {
    // the basin: a step, a moulded wall with a broad top to sit on, the floor and the water
    k.add(ring([[0.2, 0], [0.2, 0.09], [0.08, 0.13], [0.03, 0.2], [0.0, 0.5], [0.07, 0.56], [0.12, 0.62], [0.12, 0.68], [0.07, 0.72], [-0.4, 0.72], [-0.42, 0.66], [-0.36, 0.6], [-0.36, 0.25]], 0, 2 * PI, 72, edge), m, MARBLE);
    k.add(ring([[0.032, 0.27], [0.05, 0.27], [0.05, 0.31], [0.028, 0.31]], 0, 2 * PI, 72, edge), m, shade);
    for (const a of [PI / 4, (3 * PI) / 4, (5 * PI) / 4, (7 * PI) / 4]) {
      // a piece of the round temple: a pedestal, two columns, and the beam they carry with its name
      k.add(ring([[3.36, 0.3], [3.36, 0.9], [3.42, 0.95], [3.42, 1.02], [2.46, 1.02], [2.46, 0.3]], a - 0.37, a + 0.37, 8, undefined, true), m, MARBLE);
      for (const s of [-0.25, 0.25]) corinthian(k, m, Math.cos(a + s) * 2.94, 1.02, Math.sin(a + s) * 2.94, 3.75, 0.21, 0xf3ecdc, 0xeadfc6, PI / 2 - a - s);
      const h = 4.77;
      k.add(ring([[3.27, h], [3.27, h + 0.14], [3.3, h + 0.14], [3.3, h + 0.27], [3.33, h + 0.27], [3.33, h + 0.68], [3.4, h + 0.72], [3.46, h + 0.82], [3.66, h + 0.86], [3.7, h + 0.98], [3.74, h + 1.02], [2.24, h + 1.02], [2.28, h + 0.9], [2.5, h + 0.84], [2.56, h + 0.68], [2.58, h]], a - 0.46, a + 0.46, 14, undefined, true), m, MARBLE);
      for (let i = 0; i < 15; i++) {
        const q = a - 0.44 + (i * 0.88) / 14;
        k.box(m, shade, Math.cos(q) * 3.44, h + 0.79, Math.sin(q) * 3.44, 0.09, 0.1, 0.1, -q);
      }
      const R = 3.338;
      const name = sheet.face(plate, 2.35, 0.44, 12);
      const p = name.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const q = a - p.getX(i) / R;
        p.setXYZ(i, Math.cos(q) * R, h + 0.475 + p.getY(i), Math.sin(q) * R);
      }
      name.computeVertexNormals();
      k.add(name, signLit, 0xffffff);
    }

    // the rocks Neptune stands on
    const rock = ownLit(0.12, 0.9);
    const heap: [number, number, number, number, number, number, number][] = [
      [0, 0.9, 0, 1.25, 1.05, 1.2, 3], [0.75, 0.75, 0.45, 0.8, 0.75, 0.7, 5], [-0.8, 0.8, 0.3, 0.75, 0.85, 0.75, 7], [0.25, 0.75, -0.9, 0.85, 0.7, 0.7, 11], [-0.35, 0.6, 1.0, 0.8, 0.55, 0.65, 13], [0.1, 1.75, -0.05, 0.75, 0.55, 0.7, 17],
      [1.45, 0.45, -0.45, 0.5, 0.42, 0.55, 19], [-1.4, 0.45, -0.55, 0.55, 0.45, 0.5, 23], [0.95, 0.4, 1.35, 0.42, 0.35, 0.45, 29], [-1.15, 0.4, 1.3, 0.45, 0.35, 0.4, 31],
    ];
    for (const [x, y, z, sx, sy, sz, seed] of heap) k.painted(boulder(seed, sx, sy, sz, 0x4a3a2c, 0xb79c78), rock, x, y, z);

    // Neptune with his trident, and round him the rest: winged horses to the street's two sides, sea horses, and the gods between the columns
    k.add(marbleFigure('oceanus', 2.7), m, 0xf4eee0, 0, 2.2, 0, PI / 2);
    for (const s of [-1, 1]) {
      k.at(0, 0, s * 2.35, s > 0 ? 0 : PI, () => {
        k.painted(boulder(41 + s, 0.55, 0.45, 0.7, 0x4a3a2c, 0xa88d6a), rock, 0, 0.5, -0.1);
        k.add(marbleFigure('horse', 2.15), m, 0xf4eee0, 0, 0.75, -0.15);
        for (const e of [-1, 1]) for (const f of wing(e, 1.25)) k.add(f, m, 0xf4eee0, e * 0.16, 1.95, -0.12);
      });
      k.add(marbleFigure('seahorse', 1.35, false), m, 0x7fb39a, s * 2.45, 0.55, s * 0.55, (s * PI) / 2);
    }
    for (const [x, z, kind, turn] of [[2.55, -0.85, 'goddess', PI / 2 + 0.3], [-2.55, 0.85, 'senator', -PI / 2 + 0.3], [-2.5, -0.8, 'goddess', -PI / 2 - 0.3], [2.5, 1.25, 'augustus', PI / 2 - 0.4]] as const) {
      k.cyl(m, shade, x, 0.72, z, 0.36, 0.4, 0.75, 16);
      k.add(marbleFigure(kind, 1.95, false), m, 0xf4eee0, x, 1.09, z, turn);
    }
  });

  const water = poolLook();
  const disc = new THREE.CircleGeometry(1, 72);
  const p = disc.getAttribute('position');
  for (let i = 1; i < p.count; i++) {
    const a = ((i - 1) / 72) * 2 * PI;
    p.setXYZ(i, Math.cos(a) * (edge(a) - 0.35), Math.sin(a) * (edge(a) - 0.35), 0);
  }
  const pool = new THREE.Mesh(disc.rotateX(-PI / 2), water);
  pool.position.set(gx, 0.56, gz);
  g.add(pool);
  const r = FORUM_SHOPS.turn.rect({ minX: gx - 3.7, maxX: gx + 3.7, minZ: gz - 3.7, maxZ: gz + 3.7 });
  if (!water.userData.waves) {
    water.userData.waves = true;
    addWater(b, water, { rect: [r.minX, r.maxX, r.minZ, r.maxZ], calm: 0.4 });
  }

  // the water: sheets down the rocks, threads from the rim to the middle, foam and lamps where they land
  const wet = new Kit();
  const glow = additiveMat();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * PI + 0.35;
    const at = (d: number, y: number) => V(gx + Math.cos(a) * d, y, gz + Math.sin(a) * d);
    wet.painted(fall([at(0.62, 2.12), at(0.95, 1.98), at(1.22, 1.5), at(1.62, 0.62)], 0.42, 0.78, V(-Math.sin(a), 0, Math.cos(a))), fallsLook(), 0, 0, 0);
    wet.painted(glowPatch(0.6, 0.6, 0x4a5a5c), glow, gx + Math.cos(a) * 1.78, 0.58, gz + Math.sin(a) * 1.78);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI + PI / 8 + (i % 2 ? 0.16 : -0.16);
    const at = (d: number, y: number) => V(gx + Math.cos(a) * d, y, gz + Math.sin(a) * d);
    const path = [at(3.36, 0.62), at(3.05, 1.22), at(2.7, 1.38), at(2.35, 1.16), at(2.05, 0.58)];
    wet.painted(fall(path, 0.05, 0.13, V(-Math.sin(a), 0, Math.cos(a)), 0.9), fallsLook(), 0, 0, 0);
    wet.painted(fall(path, 0.05, 0.13, V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3), 0.9), fallsLook(), 0, 0, 0);
    wet.painted(glowPatch(0.24, 0.24, 0x586a6c), glow, gx + Math.cos(a) * 2.05, 0.585, gz + Math.sin(a) * 2.05);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.4;
    wet.painted(glowPatch(0.9, 0.9, 0x3a2c14), glow, gx + Math.cos(a) * 2.7, 0.575, gz + Math.sin(a) * 2.7);
  }
  wet.flush(g);
}

/** Solids, water, the map's mark and the pack on the rim: the old fountain's. */
export function fountainRecords(b: WorldBuilder, gx: number, gz: number): void {
  b.collider(gx - 4.1, gx + 4.1, gz - 4.1, gz + 4.1, 0, 0.7);
  b.collider(gx - 1.6, gx + 1.6, gz - 1.6, gz + 1.6, 0, 6.5, true);
  b.waterZones.push({ name: 'Fountain of the Gods', minX: gx - 3.6, maxX: gx + 3.6, minZ: gz - 3.6, maxZ: gz + 3.6, y: 0.7 });
  b.pickup(gx + 3.9, 1.1, gz, 3, 'Fountain of the Gods Coin-Toss Pack', true);
  b.staticMarkers.push({ x: gx, z: gz, color: '#9fe8ff', glyph: '⛲', size: 2.6 });
}
