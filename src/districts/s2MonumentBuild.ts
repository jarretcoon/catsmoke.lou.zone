// S2-D8: the geometry of the entrance monuments (the plan is s2Monument.ts; the lettering is the sign atlas's `townsquare` picture). No picture of its own, no canvas: boxes, cylinders, a hemisphere.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { mownStripe } from '../world/stripGround.ts';
import { adopt } from './s1Welcome.ts';
import type { Monument } from './s2Monument.ts';
import { TITLE_RISE_M, TOWER_HALF_M, WALL_H_M, WALL_T_M } from './s2Monument.ts';

/** Plants the monuments of one district (the palms behind the walls are `monumentPalms`, planted with the street trees). Returns the number of monuments. */
export function plantMonuments(b: DistrictBuilder, ms: readonly Monument[], origin: { x: number; z: number }): number {
  if (!ms.length) return 0;
  const mg = new Merger();
  const mat = (color: number, rough = 0.9, metal = 0): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  const stucco = mat(0xd9c7a1);
  const light = mat(0xe8dab8);
  const plinth = mat(0xb9a47c);
  const bronze = mat(0x5a3326, 0.5, 0.5);
  const hedge = mat(0x2f5a2f, 1);
  const cactus = mat(0x8fa23a, 0.9);
  const hole = mat(0x1d1712, 1);
  const lamp = b.res.material(new THREE.MeshStandardMaterial({ color: 0xf6e8c8, emissive: 0xffcf8a, emissiveIntensity: 0, roughness: 0.5 }));
  b.nightGlow(lamp, 0, 2.6);
  const arch = b.res.material(new THREE.MeshStandardMaterial({ color: 0x2b2118, emissive: 0xffb865, emissiveIntensity: 0, roughness: 1 }));
  b.nightGlow(arch, 0, 1.3);
  const L = (x: number, z: number): [number, number] => [x - origin.x, z - origin.z];

  for (const m of ms) {
    const [wx, wz0] = L(m.wallX, m.wallZ0);
    const [, wz1] = L(m.wallX, m.wallZ1);
    const len = wz1 - wz0;
    const mid = (wz0 + wz1) / 2;
    const cx = wx - WALL_T_M / 2; // the wall's centre line (its east face is at wx)
    // the wall: plinth, body, coping
    mg.box(plinth, cx, 0.2, mid, WALL_T_M + 0.3, 0.4, len, 0, true);
    mg.box(stucco, cx, 0.4 + (WALL_H_M - 0.4) / 2, mid, WALL_T_M, WALL_H_M - 0.4, len, 0, true);
    mg.box(light, cx, WALL_H_M + 0.06, mid, WALL_T_M + 0.25, 0.12, len, 0, true);
    b.collider(wx - WALL_T_M - 0.15, wx + 0.15, Math.min(wz0, wz1), Math.max(wz0, wz1), 0, WALL_H_M, true);
    // the short posts the raised title stands on, cream like the coping (the title's letters hide them from the front)
    const nPost = Math.max(4, Math.round(len / 1.8));
    for (let i = 0; i < nPost; i++) mg.box(light, cx + 0.1, WALL_H_M + 0.12 + TITLE_RISE_M / 2, wz0 + 1.2 + ((len - 2.4) * (i + 0.5)) / nPost, 0.07, TITLE_RISE_M, 0.07, 0, false);

    // the far pier: a square post with a cap, a ball and a lantern on the east face
    const [px, pz] = L(m.pier.x, m.pier.z);
    mg.box(stucco, px, 1.55, pz, 1.2, 3.1, 1.2, 0, true);
    mg.box(light, px, 3.2, pz, 1.5, 0.2, 1.5, 0, true);
    mg.at(light, new THREE.SphereGeometry(0.3, 6, 5), px, 3.6, pz, 0, true);
    mg.box(lamp, px + 0.66, 2.1, pz, 0.14, 0.36, 0.26, 0, false);
    b.collider(px - 0.6, px + 0.6, pz - 0.6, pz + 0.6, 0, 3.1, true);

    // the hedge and the row of golden barrel cacti in front of the wall, and the turf in two shades beyond them
    mg.box(hedge, wx + 1.0, 0.35, mid, 1.3, 0.7, Math.max(1, len - 1.6), 0, false);
    const nCactus = Math.max(4, Math.round(len / 1.1));
    for (let i = 0; i < nCactus; i++) {
      const z = wz0 + 0.8 + ((len - 1.6) * (i + 0.5)) / nCactus;
      const g = new THREE.SphereGeometry(0.34, 8, 6);
      g.scale(1, 0.88, 1);
      mg.at(cactus, g, wx + 2.35, 0.3, z, 0, false);
    }
    const [lx0, lz0] = L(m.x0, m.z0);
    const [lx1, lz1] = L(m.x1, m.z1);
    const tx0 = wx + 3.0;
    const n = Math.max(2, Math.round((lz1 - lz0) / 2.5));
    const [turfA, turfB] = [0xb4c4a4, 0xe2eed2].map((tint) => mownStripe(b.res, lx1 - tx0, (lz1 - lz0) / n, tint));
    for (let i = 0; i < n; i++) {
      const a = lz0 + ((lz1 - lz0) * i) / n;
      const c = lz0 + ((lz1 - lz0) * (i + 1)) / n;
      mg.box(i % 2 ? turfB : turfA, (tx0 + lx1) / 2, 0.03, (a + c) / 2, lx1 - tx0, 0.03, c - a, 0, false);
    }

    // the tower: a square shaft with an arched passage through its east face, a belt course, the belfry with an arched opening on each face, a cornice with four pinnacles and the bronze dome
    const [tx, tz] = L(m.tower.x, m.tower.z);
    const h = TOWER_HALF_M;
    const shaftH = 4.6;
    mg.box(plinth, tx, 0.25, tz, 2 * h + 0.4, 0.5, 2 * h + 0.4, 0, true);
    mg.box(stucco, tx, 0.5 + (shaftH - 0.5) / 2, tz, 2 * h, shaftH - 0.5, 2 * h, 0, true);
    mg.box(light, tx, shaftH + 0.1, tz, 2 * h + 0.5, 0.25, 2 * h + 0.5, 0, true);
    // the arched passage on the east face (a dark recess with a warm glow by night) and a plain recess on the other three faces
    const arched = (nx: number, nz: number, w: number, y1: number, d: number, matl: THREE.Material): void => {
      const ry = Math.atan2(nx, nz);
      const px2 = tx + nx * (h + 0.02 + d);
      const pz2 = tz + nz * (h + 0.02 + d);
      mg.box(matl, px2, y1 / 2, pz2, w, y1, 0.06, ry, false);
      const g = new THREE.CylinderGeometry(w / 2, w / 2, 0.06, 12, 1, false, Math.PI / 2, Math.PI);
      // a half-disc standing on the opening: the cylinder's axis lies along the face normal
      g.rotateX(Math.PI / 2);
      g.rotateY(ry);
      g.translate(px2, y1, pz2);
      mg.add(g, matl, false);
      // the light surround
      mg.box(light, px2 - Math.cos(ry) * (w / 2 + 0.1), y1 / 2, pz2 + Math.sin(ry) * (w / 2 + 0.1), 0.2, y1, 0.1, ry, false);
      mg.box(light, px2 + Math.cos(ry) * (w / 2 + 0.1), y1 / 2, pz2 - Math.sin(ry) * (w / 2 + 0.1), 0.2, y1, 0.1, ry, false);
    };
    arched(1, 0, 1.7, 2.7, 0, arch);
    arched(0, 1, 1.0, 2.2, 0, hole);
    arched(0, -1, 1.0, 2.2, 0, hole);
    arched(-1, 0, 1.0, 2.2, 0, hole);
    const belfryY = shaftH + 0.25;
    const bh = 2.4;
    const bw = 2 * h - 0.5;
    mg.box(light, tx, belfryY + bh / 2, tz, bw, bh, bw, 0, true);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const ry = Math.atan2(nx, nz);
      const px2 = tx + nx * (bw / 2 + 0.03);
      const pz2 = tz + nz * (bw / 2 + 0.03);
      mg.box(arch, px2, belfryY + 0.85, pz2, 0.9, 1.3, 0.06, ry, false);
      const g = new THREE.CylinderGeometry(0.45, 0.45, 0.06, 10, 1, false, Math.PI / 2, Math.PI);
      g.rotateX(Math.PI / 2);
      g.rotateY(ry);
      g.translate(px2, belfryY + 1.5, pz2);
      mg.add(g, arch, false);
    }
    const topY = belfryY + bh;
    mg.box(stucco, tx, topY, tz, bw + 0.5, 0.3, bw + 0.5, 0, true);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      mg.box(light, tx + sx * (bw / 2 + 0.1), topY + 0.3, tz + sz * (bw / 2 + 0.1), 0.3, 0.45, 0.3, 0, false);
      mg.at(light, new THREE.ConeGeometry(0.14, 0.32, 5, 1), tx + sx * (bw / 2 + 0.1), topY + 0.97, tz + sz * (bw / 2 + 0.1), 0, false);
    }
    const dome = new THREE.SphereGeometry(bw * 0.52, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, 0.95, 1);
    mg.at(bronze, dome, tx, topY + 0.3, tz, 0, true);
    mg.at(bronze, new THREE.ConeGeometry(0.1, 0.7, 5, 1), tx, topY + 0.3 + bw * 0.5 + 0.3, tz, 0, false);
    b.collider(tx - h - 0.2, tx + h + 0.2, tz - h - 0.2, tz + h + 0.2, 0, shaftH, true);
    // wall lanterns on the tower's inner side face and at mid-wall
    mg.box(lamp, wx + 0.1, 1.6, mid + (m.tower.side === 'N' ? 1 : -1) * (len / 2 - 0.6), 0.14, 0.36, 0.26, 0, false);
  }
  adopt(b, mg.flush(b));
  return ms.length;
}
