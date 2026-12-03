import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { mesh, neonSign } from './props';

/*
 * The LVCC West Hall's west face (north-a). northStrip.ts still raises the 62 x 80 x 19 m hall box (x 108…170,
 * z −766…−686) and its name sign; this gives it the face a person standing on the Diamond Lot forecourt sees:
 * a glass entrance lobby bulging out of the middle (five door bays, mullions and transoms, a folded-plate white
 * canopy on slim columns), two panelled wings with joints and reveals and an LED screen each (CES, SEMA), a
 * cyan light ribbon along the roofline, a parapet and rooftop plant, forecourt light poles and the LVCC Loop
 * West Station stair with its canopy and sign. Everything static is merged by material (about four draw calls).
 */

const HALF_PI = Math.PI / 2;
const X0 = 108; // the hall's west face
const ZS = -686; // south end
const ZN = -766; // north end
const LOB_X = 104; // the lobby's glass front
const LOB_S = -704;
const LOB_N = -748;
const LOB_H = 11;

export function buildLvccFront(b: WorldBuilder): void {
  const k = new Kit();
  const panel = vcMat(0.8);
  const metal = vcMat(0.4, 0.5);
  const dark = vcMat(0.9);

  // ---- the entrance lobby: one glass block (glows at night), solid so nobody walks through it
  const glass = b.nightGlow(new THREE.MeshStandardMaterial({ color: 0x24465f, roughness: 0.1, metalness: 0.55, emissive: 0xbcdcf5, emissiveIntensity: 0.1 }), 0.1, 0.5);
  b.box((LOB_X + X0) / 2, 0, (LOB_S + LOB_N) / 2, X0 - LOB_X, LOB_H, LOB_S - LOB_N, glass, true, false);
  // mullions every 2.2 m, transoms at 3.6 / 7.4 m and the head
  const lobLen = LOB_S - LOB_N;
  const lobZc = (LOB_S + LOB_N) / 2;
  for (let z = LOB_S; z >= LOB_N - 0.01; z -= 2.2) k.box(metal, 0xeceff2, LOB_X - 0.1, LOB_H / 2, z, 0.2, LOB_H, 0.26);
  for (const y of [3.6, 7.4, LOB_H]) k.box(metal, 0xeceff2, LOB_X - 0.1, y, lobZc, 0.22, 0.22, lobLen + 0.3);
  // return mullions on the two glass flanks
  for (const z of [LOB_S, LOB_N]) for (let x = LOB_X + 1; x < X0; x += 1) k.box(metal, 0xeceff2, x, LOB_H / 2, z, 0.2, LOB_H, 0.2);
  // five door bays: a dark frame, the door glass, a white header and pull bars
  for (let i = -2; i <= 2; i++) {
    const z = lobZc + i * 8;
    k.box(dark, 0x0c1218, LOB_X - 0.25, 1.65, z, 0.1, 3.3, 3.8);
    k.box(metal, 0x3a5870, LOB_X - 0.32, 1.6, z, 0.06, 3.1, 3.4);
    k.box(metal, 0xeceff2, LOB_X - 0.37, 1.6, z, 0.05, 3.2, 0.1);
    k.box(metal, 0xf4f6f8, LOB_X - 0.35, 3.45, z, 0.1, 0.22, 4.0);
    for (const dz of [-0.35, 0.35]) k.box(metal, 0xc8ccd0, LOB_X - 0.44, 1.5, z + dz, 0.05, 1.0, 0.05);
  }
  k.box(panel, 0x9aa0a8, LOB_X - 0.3, 0.25, lobZc, 0.6, 0.5, lobLen + 0.6); // the base course

  // ---- the folded-plate canopy: twelve 4 m plates that step up and down along the face
  for (let i = 0; i < 12; i++) {
    const z = -704 - 4 * i;
    k.box(panel, 0xf4f6f8, 104.5, 11.5 + (i % 2) * 0.5, z, 7.6, 0.4, 3.96, 0, 0, 0.1);
    k.box(panel, 0xdfe3e8, 100.85, 11.135 + (i % 2) * 0.5, z, 0.12, 0.5, 3.96); // the lip
  }
  for (let j = 0; j < 6; j++) {
    const z = -705 - 7.4 * j;
    const plate = Math.min(11, Math.max(0, Math.floor((-702 - z) / 4)));
    const under = 10.99 + (plate % 2) * 0.5; // the plate's underside at the column
    k.cyl(metal, 0xe8ecef, 101.4, under / 2, z, 0.2, 0.25, under, 10);
    b.collider(101.1, 101.7, z - 0.3, z + 0.3, 0, 12, true);
  }

  // ---- the wings: panel joints every 3 m, shadow reveals, a plinth
  for (const [za, zb] of [[ZS, LOB_S], [LOB_N, ZN]] as const) {
    const lo = Math.min(za, zb);
    const hi = Math.max(za, zb);
    const zc = (lo + hi) / 2;
    for (let z = hi - 3; z > lo + 0.5; z -= 3) k.box(panel, 0xaab0b8, X0 - 0.05, 9.5, z, 0.1, 19, 0.07);
    for (const y of [4.5, 9, 13.5, 17.2]) k.box(dark, 0x9aa2ab, X0 - 0.05, y, zc, 0.1, 0.14, hi - lo);
    k.box(panel, 0x8f959d, X0 - 0.25, 0.5, zc, 0.5, 1.0, hi - lo);
  }

  // ---- the roofline: a parapet round the whole roof and the plant behind it
  const rz = (ZS + ZN) / 2;
  const rl = ZS - ZN;
  k.box(panel, 0xeef0f2, X0 + 0.25, 19.5, rz, 0.5, 1.0, rl);
  k.box(panel, 0xeef0f2, 169.75, 19.5, rz, 0.5, 1.0, rl);
  for (const z of [ZS - 0.25, ZN + 0.25]) k.box(panel, 0xeef0f2, (X0 + 170) / 2, 19.5, z, 62, 1.0, 0.5);
  for (const [x, z, w, d] of [[118, -698, 7, 5], [126, -726, 9, 6], [140, -744, 7, 5], [150, -705, 6, 4], [158, -730, 8, 5], [122, -758, 6, 4]] as const) k.box(metal, 0x9aa0a8, x, 20.5, z, w, 2.4, d);

  // ---- the forecourt: four light poles, and the Loop's West Station stair with its canopy
  for (const z of [-692, -697, -753, -765]) {
    k.cyl(metal, 0x2a2c30, 102.6, 3.6, z, 0.09, 0.13, 7.2, 8);
    k.box(metal, 0x2a2c30, 102.6, 7.25, z, 0.5, 0.12, 0.2);
    k.box(metal, 0xfff2cc, 102.6, 7.15, z, 1.4, 0.1, 0.4);
    b.collider(102.45, 102.75, z - 0.15, z + 0.15, 0, 7, true);
  }
  const stX = 105.2;
  const stZ = -759;
  k.box(dark, 0x07090c, stX, 0.06, stZ, 3.8, 0.05, 5.2); // the dark stairwell
  for (const dx of [-2.1, 2.1]) k.box(metal, 0xd8dce0, stX + dx, 0.55, stZ, 0.08, 1.0, 5.6);
  k.box(metal, 0xd8dce0, stX, 0.55, stZ + 2.8, 4.3, 1.0, 0.08);
  for (const dx of [-2.2, 2.2]) for (const dz of [-2.7, 2.7]) k.cyl(metal, 0xe8ecef, stX + dx, 1.7, stZ + dz, 0.1, 0.1, 3.4, 8);
  k.box(panel, 0xf4f6f8, stX, 3.5, stZ, 5.2, 0.25, 6.2);
  b.collider(stX - 2.2, stX + 2.2, stZ - 2.7, stZ + 2.7, 0, 1.0, true);
  const meshes = k.flush(b.root);
  for (const m of meshes) {
    m.castShadow = false;
    m.receiveShadow = true;
  }

  // ---- the cyan ribbon along the roofline (lit at night)
  const ribbon = b.nightGlow(new THREE.MeshStandardMaterial({ color: 0x0b1d33, roughness: 0.4, emissive: 0x35c8ff, emissiveIntensity: 0.1 }), 0.12, 1.3);
  b.add(mesh(new THREE.BoxGeometry(0.3, 0.7, rl - 1), ribbon, X0 - 0.12, 18.4, rz));

  // ---- the LED screens on the wings, and the Loop's sign on its canopy
  b.add(neonSign('CES', '#06101c', '#35c8ff', 11, 2.6, 'WEST HALL • LAS VEGAS', 0.25), X0 - 0.2, 11.5, -695, -HALF_PI);
  b.add(neonSign('SEMA SHOW', '#140a06', '#ff8a2b', 11, 2.6, 'LAS VEGAS CONVENTION CENTER', 0.25), X0 - 0.2, 11.5, -757, -HALF_PI);
  b.add(neonSign('LVCC LOOP', '#0a1a33', '#7fd4ff', 5.2, 1.3, 'WEST STATION', 0.2), stX - 2.55, 4.3, stZ, -HALF_PI);
}
