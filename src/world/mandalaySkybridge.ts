import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { mat, mesh } from './props';
import { Merger } from './southKit';
import { signBoard } from './westKit';

/**
 * The Mandalay Place skybridge: the enclosed walkway that links Mandalay Bay to the Luxor pyramid across
 * Mandalay Bay Rd. It starts as a stair run on the Mandalay Bay plaza (Lou climbs it), runs 32 m north over
 * the Boulevard-side road on a deck 8 m up with glass sides and a ribbed gold-edged roof, rests on one pier
 * in the road's raised median, and ends at a sandstone porch on the pyramid's south face with a lit
 * LUXOR doorway (the pyramid itself is only walk-in from its east door, so the porch is sealed).
 * The fascia boards MANDALAY PLACE read from both ways along the road.
 *
 * Fitted around what is already there: the median palms (x -61.2 and -72.2), the Mandalay gatehouse and its
 * griffin wall (southCrossRoads.ts, top 7.2 m) pass under the deck, the signal masts (x -78 and -90) stand clear.
 */
const X = -67.0;
const W = 3.8; // deck width
const DY = 7.6; // deck underside
const TOP = DY + 0.4; // walking surface
const ZN = 596.4; // north end, flush with the pyramid porch
const ZS = 628.4; // south end of the deck: the stairs begin here
const STEPS = 17;
const MBR_Z = 612.5;

export function buildMandalaySkybridge(b: WorldBuilder): void {
  const zc = (ZN + ZS) / 2;
  const len = ZS - ZN;
  const mg = new Merger();
  const deck = mat(0xb8b2a8, 0.7, 0.15);
  const steel = mat(0x4a4f57, 0.4, 0.6);
  const gold = mat(0xd4a640, 0.3, 0.8);
  const sand = mat(0xd2b48a, 0.85);
  const sandDark = mat(0xb39669, 0.85);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.3, roughness: 0.08 });
  const roofM = mat(0x68758a, 0.45, 0.5);
  const light = b.nightGlow(new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.4, emissive: 0xffd9a0, emissiveIntensity: 0.3 }), 0.3, 0.5);
  const doorGlow = b.nightGlow(new THREE.MeshStandardMaterial({ color: 0xffeccc, roughness: 0.4, emissive: 0xffc070, emissiveIntensity: 0.5 }), 0.5, 0.9);

  // ---- the deck, its girders and the glass sides (a solid parapet below, glass above, walls so nobody falls off)
  b.box(X, DY, zc, W, 0.4, len, deck);
  for (const e of [-1, 1]) {
    mg.box(steel, X + e * 1.35, DY - 0.35, zc, 0.22, 0.7, len);
    b.box(X + e * (W / 2 - 0.06), TOP, zc, 0.12, 0.95, len, mat(0x3a3e46, 0.5, 0.4), true, false);
    b.box(X + e * (W / 2 - 0.06), TOP + 0.95, zc, 0.1, 1.85, len, glass, true, false);
    mg.box(gold, X + e * (W / 2 - 0.06), TOP + 0.95, zc, 0.2, 0.08, len); // gold band on the parapet
    mg.box(gold, X + e * (W / 2 - 0.06), TOP + 2.84, zc, 0.2, 0.1, len); // and on the glass head
    for (let z = ZN + 1; z < ZS; z += 2.4) mg.box(steel, X + e * (W / 2 - 0.06), TOP + 1.9, z, 0.14, 1.9, 0.14);
  }
  // ---- roof: a dark canopy with ribs and gold edges, and a warm strip lighting the walkway at night
  b.add(mesh(new THREE.BoxGeometry(W + 0.7, 0.22, len + 0.3), roofM, X, TOP + 3.05, zc));
  for (const e of [-1, 1]) mg.box(gold, X + e * (W / 2 + 0.3), TOP + 3.05, zc, 0.12, 0.3, len + 0.3);
  for (let z = ZN + 2; z < ZS; z += 4) mg.box(steel, X, TOP + 3.25, z, W + 0.7, 0.14, 0.3);
  b.add(mesh(new THREE.BoxGeometry(2.2, 0.06, len - 1), light, X, TOP + 2.9, zc));
  // under-deck lights so the road under the bridge is not a black hole at night
  for (const e of [-1, 1]) b.add(mesh(new THREE.BoxGeometry(0.14, 0.08, len - 2), light, X + e * 1.55, DY - 0.04, zc));

  // ---- the pier in the road's raised median, and the columns under the south landing
  mg.box(sand, X, 3.4, MBR_Z, 1.3, 6.8, 1.5, 0, true);
  mg.box(sandDark, X, 0.3, MBR_Z, 1.9, 0.6, 2.1);
  mg.box(gold, X, 6.95, MBR_Z, 1.7, 0.3, 1.9);
  mg.box(sandDark, X, 7.35, MBR_Z, 2.4, 0.5, 2.4);
  b.collider(X - 0.65, X + 0.65, MBR_Z - 0.75, MBR_Z + 0.75, 0, DY, true);
  for (const e of [-1, 1]) {
    mg.add(new THREE.CylinderGeometry(0.2, 0.24, DY, 10).translate(X + e * 2.35, DY / 2, ZS + 0.5), steel, true);
    b.collider(X + e * 2.35 - 0.22, X + e * 2.35 + 0.22, ZS + 0.28, ZS + 0.72, 0, DY, true);
  }

  // ---- the porch on the pyramid's south face (the pyramid's skin at 8 m up is at z 596; the porch runs back into it)
  const PZ0 = 592.0;
  const PZ1 = ZN + 0.1;
  b.box(X, DY, (PZ0 + PZ1) / 2, 6.6, 4.4, PZ1 - PZ0, sand, true);
  mg.box(sandDark, X, DY + 4.5, (PZ0 + PZ1) / 2, 7.0, 0.35, PZ1 - PZ0 + 0.3);
  mg.box(gold, X, DY + 4.76, (PZ0 + PZ1) / 2, 6.6, 0.12, PZ1 - PZ0 + 0.4);
  for (const e of [-1, 1]) mg.box(sandDark, X + e * 2.95, DY + 2.2, PZ1 + 0.05, 0.7, 4.4, 0.4);
  // the lit doorway in its face, with a gold frame
  b.add(mesh(new THREE.PlaneGeometry(3.0, 3.1), doorGlow, X, TOP + 1.55, PZ1 + 0.03));
  mg.box(gold, X, TOP + 3.2, PZ1 + 0.06, 3.4, 0.2, 0.12);
  for (const e of [-1, 1]) mg.box(gold, X + e * 1.6, TOP + 1.6, PZ1 + 0.06, 0.2, 3.3, 0.12);
  for (const dx of [-0.75, 0.75]) mg.box(steel, X + dx, TOP + 1.55, PZ1 + 0.08, 0.06, 3.1, 0.06);
  signBoard(b, 'LUXOR', '#14181e', '#f2c14a', 4.4, 0.9, X, DY + 3.95, PZ1 + 0.1, 0, 'SOUTH ENTRANCE • TO MANDALAY BAY', 0.1);

  // ---- fascia boards along both sides, readable from the road both ways
  signBoard(b, 'MANDALAY PLACE', '#10141c', '#f4e9cf', 10.4, 1.15, X + W / 2 + 0.16, TOP + 0.5, MBR_Z, Math.PI / 2, 'LUXOR  •  MANDALAY BAY', 0.14);
  signBoard(b, 'MANDALAY PLACE', '#10141c', '#f4e9cf', 10.4, 1.15, X - W / 2 - 0.16, TOP + 0.5, MBR_Z, -Math.PI / 2, 'LUXOR  •  MANDALAY BAY', 0.14);
  // the name over the stair head, facing the plaza
  signBoard(b, 'MANDALAY PLACE', '#10141c', '#f4e9cf', 3.6, 0.8, X, TOP + 3.75, ZS - 0.15, Math.PI, 'SKYBRIDGE TO LUXOR', 0.1);

  // ---- the stair run down to the plaza (steps are platforms the cat climbs; rails are meshes)
  const rise = TOP / STEPS;
  const sw = 2.6;
  for (let i = 0; i < STEPS; i++) {
    const top = TOP - (i + 1) * rise;
    if (top <= 0.05) break;
    b.box(X, 0, ZS + 0.35 + i * 0.7, sw, top, 0.72, deck, false, false);
  }
  const runLen = STEPS * 0.7;
  const zMid = ZS + runLen / 2;
  const L = Math.hypot(runLen, TOP);
  const slope = Math.atan2(TOP, runLen);
  const rail = mat(0x111114, 0.4, 0.2);
  for (const e of [-1, 1]) {
    const ex = X + e * 1.36;
    const gl = mesh(new THREE.BoxGeometry(0.06, 0.95, L), glass, ex, TOP / 2 + 0.75, zMid);
    gl.rotation.x = slope;
    b.add(gl);
    const hr = mesh(new THREE.BoxGeometry(0.1, 0.08, L + 0.4), rail, ex, TOP / 2 + 1.25, zMid);
    hr.rotation.x = slope;
    b.add(hr);
    const sk = mesh(new THREE.BoxGeometry(0.08, 0.7, L), steel, ex, TOP / 2 - 0.1, zMid);
    sk.rotation.x = slope;
    b.add(sk);
  }
  mg.flush(b);

  b.zone('Mandalay Place Skybridge', X - 4, X + 4, 592, ZS + runLen + 1);
}
