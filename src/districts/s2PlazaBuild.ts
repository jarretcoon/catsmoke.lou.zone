// S2-D6: the geometry of Town Square Park's lawn plaza (the plan is s2Plaza.ts). No picture, no canvas: boxes, cylinders and cones merged by material, a handful of materials in all.
// Photos: references S2/town-square-park 09 (splash pad: blue, yellow and green rubber, black iron fence), 10 (the lawn at dusk: terracotta umbrellas on round tables, white chairs, benches, red-brown pavers),
// 11 (the gazebo at night: eight cream columns, a dark hip roof with a lit cupola, string lights, a white balustrade beside it).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { mownStripe } from '../world/stripGround.ts';
import { adopt } from './s1Welcome.ts';
import type { PlazaPlan } from './s2Plaza.ts';

const UMBRELLAS = [0xc4602f, 0xb2452b, 0xd08a3c] as const;

/** Local metres from the plan's world metres. */
export function plantPlaza(b: DistrictBuilder, plan: PlazaPlan, origin: { x: number; z: number }): number {
  const mg = new Merger();
  const mat = (color: number, rough = 0.8, metal = 0): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  const glowMat = (color: number, emissive: number, night: number): THREE.MeshStandardMaterial => {
    const m = b.res.material(new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0, roughness: 0.5 }));
    b.nightGlow(m, 0, night);
    return m;
  };
  const cream = mat(0xf2e9d4);
  const iron = mat(0x232325, 0.5, 0.4);
  const paver = mat(0x8b5a46, 0.9);
  const slate = mat(0x34414f, 0.7);
  const terracotta = mat(0xb4532d, 0.85);
  const shrub = mat(0x3c6b3a, 1);
  const white = mat(0xeeeeea, 0.6);
  const tableTop = mat(0xd9d5ca, 0.6);
  const wood = mat(0x7a5a3c, 0.85);
  const slat = mat(0x9a7048, 0.8);
  const globe = glowMat(0xf7f2e4, 0xfff0cc, 2.2);
  const stone = mat(0xd9cdb0, 0.9);
  const blue = mat(0x2f6db5, 0.55);
  const yellow = mat(0xe2c34a, 0.6);
  const green = mat(0x4e8b5c, 0.7);
  const nozzle = mat(0x8c9096, 0.4, 0.6);
  const water = b.res.material(new THREE.MeshStandardMaterial({ color: 0xd4ecf7, roughness: 0.15, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
  const umbrella = UMBRELLAS.map((c) => mat(c, 0.9));
  const bulb = glowMat(0xfff3d6, 0xffe2a8, 3.4);
  const ceiling = glowMat(0xf2e9d4, 0xffc884, 1.4);
  const dormer = glowMat(0xf6e8c8, 0xffcf8a, 2.2);

  const ox = origin.x;
  const oz = origin.z;
  const L = (x: number, z: number): [number, number] => [x - ox, z - oz];
  const solid = (x0: number, x1: number, z0: number, z1: number, top: number, wall = true): void => {
    const [a, c] = L(x0, z0);
    const [d, e] = L(x1, z1);
    b.collider(a, d, c, e, 0, top, wall);
  };

  // ── the lawn: turf green with mow stripes 3 m wide (the photos show a deep, even green, not the map's pale fill) ──
  {
    const [lx0, lz0] = L(plan.lawn.x0, plan.lawn.z0);
    const [lx1, lz1] = L(plan.lawn.x1, plan.lawn.z1);
    const n = Math.max(2, Math.round((lx1 - lx0) / 3));
    const [turfA, turfB] = [0xb4c4a4, 0xe2eed2].map((tint) => mownStripe(b.res, (lx1 - lx0) / n, lz1 - lz0, tint));
    for (let i = 0; i < n; i++) {
      const a = lx0 + ((lx1 - lx0) * i) / n;
      const c = lx0 + ((lx1 - lx0) * (i + 1)) / n;
      mg.box(i % 2 ? turfB : turfA, (a + c) / 2, 0.03, (lz0 + lz1) / 2, c - a, 0.03, lz1 - lz0, 0, false);
    }
  }

  // ── the gazebo ──
  {
    const [gx, gz] = L(plan.gazebo.x, plan.gazebo.z);
    const R = 3.1;
    const colH = 3.3;
    const y0 = 0.22;
    const cyl = (rTop: number, rBot: number, h: number, y: number, seg: number, m: THREE.Material, rot = 0): void => {
      const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1);
      g.rotateY(rot);
      mg.at(m, g, gx, y + h / 2, gz, 0, true);
    };
    cyl(3.7, 3.9, y0, 0, 8, paver, Math.PI / 8);
    cyl(4.2, 4.2, 0.1, 0, 8, stone, Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const px = gx + Math.cos(a) * R;
      const pz = gz + Math.sin(a) * R;
      const col = new THREE.CylinderGeometry(0.13, 0.15, colH, 10, 1);
      mg.at(cream, col, px, y0 + colH / 2, pz, 0, true);
      mg.box(cream, px, y0 + 0.14, pz, 0.38, 0.28, 0.38, 0, true);
      mg.box(cream, px, y0 + colH - 0.1, pz, 0.42, 0.2, 0.42, 0, true);
      // the ring beam and the cornice over it, between this column and the next
      const phi = a + Math.PI / 8;
      const bx = gx + Math.cos(phi) * R * Math.cos(Math.PI / 8);
      const bz = gz + Math.sin(phi) * R * Math.cos(Math.PI / 8);
      const ry = -phi - Math.PI / 2;
      const seg = 2 * R * Math.sin(Math.PI / 8);
      mg.box(cream, bx, y0 + colH + 0.2, bz, seg + 0.05, 0.4, 0.3, ry, true);
      mg.box(cream, bx, y0 + colH + 0.5, bz, seg + 0.3, 0.16, 0.5, ry, true);
      // a lattice rail between the columns, low, as the photo shows (a thin top bar and balusters)
      mg.box(cream, bx, y0 + 0.95, bz, seg, 0.07, 0.07, ry, false);
      for (let i = 1; i < 6; i++) {
        const u = (i / 6 - 0.5) * seg;
        mg.box(cream, bx - Math.sin(phi) * u, y0 + 0.5, bz + Math.cos(phi) * u, 0.04, 0.9, 0.04, 0, false);
      }
      // the string lights: five bulbs sagging between the columns
      for (let i = 1; i < 6; i++) {
        const u = i / 6;
        const lx = px + (gx + Math.cos(a + Math.PI / 4) * R - px) * u;
        const lz = pz + (gz + Math.sin(a + Math.PI / 4) * R - pz) * u;
        const ly = y0 + colH - 0.1 - 0.28 * Math.sin(Math.PI * u);
        mg.at(bulb, new THREE.SphereGeometry(0.055, 5, 4), lx, ly, lz);
      }
      solid(plan.gazebo.x + Math.cos(a) * R - 0.2, plan.gazebo.x + Math.cos(a) * R + 0.2, plan.gazebo.z + Math.sin(a) * R - 0.2, plan.gazebo.z + Math.sin(a) * R + 0.2, y0 + colH);
    }
    // the ceiling (lit by night), the hip roof, the cupola with four lit dormers, the finial
    cyl(4.45, 4.45, 0.06, y0 + colH + 0.58, 8, ceiling, Math.PI / 8);
    const roof = new THREE.ConeGeometry(4.75, 2.2, 8, 1);
    roof.rotateY(Math.PI / 8);
    mg.at(slate, roof, gx, y0 + colH + 0.64 + 1.1, gz, 0, true);
    cyl(0.78, 0.9, 0.9, y0 + colH + 0.64 + 1.9, 8, cream);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      mg.box(dormer, gx + Math.cos(a) * 0.82, y0 + colH + 0.64 + 2.35, gz + Math.sin(a) * 0.82, 0.42, 0.5, 0.08, -a + Math.PI / 2, false);
    }
    const cap = new THREE.ConeGeometry(1.0, 0.85, 8, 1);
    mg.at(slate, cap, gx, y0 + colH + 0.64 + 2.8 + 0.42, gz, 0, true);
    cyl(0.03, 0.05, 0.9, y0 + colH + 0.64 + 3.6, 5, iron);
    // pots at the steps
    for (const p of plan.pots) {
      const [px, pz] = L(p.x, p.z);
      mg.at(terracotta, new THREE.CylinderGeometry(0.34, 0.26, 0.55, 8, 1), px, 0.275, pz, 0, false);
      mg.at(shrub, new THREE.SphereGeometry(0.42, 6, 5), px, 0.78, pz, 0, false);
    }
    solid(plan.gazebo.x - 3.7, plan.gazebo.x + 3.7, plan.gazebo.z - 3.7, plan.gazebo.z + 3.7, y0, false);
  }

  // ── benches on the lawn's edge ──
  for (const bn of plan.benches) {
    const [x, z] = L(bn.x, bn.z);
    const ry = Math.atan2(bn.fx, bn.fz);
    const cs = Math.cos(ry);
    const sn = Math.sin(ry);
    // local (u along the bench, v toward the sitter's front) to the district frame
    const at = (u: number, v: number): [number, number] => [x + u * cs + v * sn, z - u * sn + v * cs];
    // a slatted seat (four boards with gaps) and a slatted back (three), on iron ends with arms: it read as one dark slab
    for (let s = 0; s < 4; s++) {
      const [sx, sz] = at(0, 0.18 - s * 0.12);
      mg.box(slat, sx, 0.46, sz, 1.7, 0.05, 0.09, ry, true);
    }
    for (let s = 0; s < 3; s++) {
      const [sx, sz] = at(0, -0.22 - s * 0.03);
      mg.box(slat, sx, 0.66 + s * 0.14, sz, 1.7, 0.1, 0.04, ry, true);
    }
    for (const u of [-0.8, 0.8]) {
      const [ax, az] = at(u, -0.03);
      mg.box(iron, ax, 0.62, az, 0.05, 0.04, 0.46, ry, true);
    }
    for (const u of [-0.75, 0.75]) {
      const [sx, sz] = at(u, 0);
      mg.box(iron, sx, 0.23, sz, 0.06, 0.46, 0.46, ry, true);
      const [rx, rz] = at(u, -0.22);
      mg.box(iron, rx, 0.6, rz, 0.06, 0.8, 0.06, ry, true);
    }
    solid(bn.x - 0.9 * Math.abs(bn.fz) - 0.3 * Math.abs(bn.fx), bn.x + 0.9 * Math.abs(bn.fz) + 0.3 * Math.abs(bn.fx), bn.z - 0.9 * Math.abs(bn.fx) - 0.3 * Math.abs(bn.fz), bn.z + 0.9 * Math.abs(bn.fx) + 0.3 * Math.abs(bn.fz), 0.5, false);
    b.seat({ kind: 'bench', x, y: 0, z, h: 0.485, yaw: ry });
  }

  // ── white-globe lamp posts (photo S2/town-square-park/09: a black post on a flared foot, a collar, a white globe under a small black cap) ──
  for (const lp of plan.lamps) {
    const [x, z] = L(lp.x, lp.z);
    mg.at(iron, new THREE.CylinderGeometry(0.2, 0.26, 0.55, 8, 1), x, 0.275, z, 0, true);
    mg.at(iron, new THREE.CylinderGeometry(0.07, 0.1, 3.0, 8, 1), x, 2.05, z, 0, true);
    mg.at(iron, new THREE.CylinderGeometry(0.16, 0.1, 0.18, 8, 1), x, 3.5, z, 0, false);
    mg.at(globe, new THREE.SphereGeometry(0.3, 10, 8), x, 3.85, z, 0, false);
    mg.at(iron, new THREE.ConeGeometry(0.3, 0.22, 8, 1), x, 4.25, z, 0, false);
    solid(lp.x - 0.22, lp.x + 0.22, lp.z - 0.22, lp.z + 0.22, 3.4);
  }

  // ── café sets: a round table, a terracotta umbrella, four white chairs ──
  for (const s of plan.sets) {
    const [x, z] = L(s.x, s.z);
    mg.at(iron, new THREE.CylinderGeometry(0.03, 0.03, 2.3, 5, 1), x, 1.15, z, 0, false);
    mg.at(umbrella[s.tone % umbrella.length], new THREE.ConeGeometry(1.45, 0.55, 8, 1), x, 2.5, z, 0, true);
    mg.at(tableTop, new THREE.CylinderGeometry(0.46, 0.46, 0.04, 12, 1), x, 0.74, z, 0, true);
    mg.at(iron, new THREE.CylinderGeometry(0.05, 0.12, 0.72, 6, 1), x, 0.36, z, 0, false);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.4;
      const cx = x + Math.cos(a) * 0.82;
      const cz = z + Math.sin(a) * 0.82;
      const ry = -a + Math.PI / 2;
      b.seat({ kind: 'bench', furniture: true, x: cx, y: 0, z: cz, h: 0.465, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), exitBack: true });
      mg.box(white, cx, 0.44, cz, 0.42, 0.05, 0.42, ry, false);
      mg.box(white, cx + Math.cos(a) * 0.2, 0.7, cz + Math.sin(a) * 0.2, 0.42, 0.5, 0.04, ry, false);
      for (const [lu, lv] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]] as const) {
        const c2 = Math.cos(ry);
        const s2 = Math.sin(ry);
        mg.box(white, cx + lu * c2 + lv * s2, 0.21, cz - lu * s2 + lv * c2, 0.04, 0.42, 0.04, 0, false);
      }
    }
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 0.76, false);
  }

  // ── the low white balustrade along the lawn's north edge ──
  {
    const { x0, x1, z } = plan.balustrade;
    if (x1 - x0 > 2) {
      const [ax, az] = L(x0, z);
      const [bx] = L(x1, z);
      const len = bx - ax;
      mg.box(cream, (ax + bx) / 2, 0.98, az, len, 0.1, 0.3, 0, true);
      mg.box(cream, (ax + bx) / 2, 0.12, az, len, 0.24, 0.3, 0, true);
      const nPost = Math.max(2, Math.round(len / 2.4));
      for (let i = 0; i <= nPost; i++) mg.box(cream, ax + (len * i) / nPost, 0.5, az, 0.28, 1.0, 0.28, 0, true);
      const nBal = Math.round(len / 0.22);
      for (let i = 1; i < nBal; i++) mg.at(cream, new THREE.CylinderGeometry(0.045, 0.05, 0.8, 5, 1), ax + (len * i) / nBal, 0.55, az, 0, false);
      solid(x0, x1, z - 0.15, z + 0.15, 1.0);
    }
  }

  // ── the splash pad: blue, yellow and green rubber surface, nozzles, a stone wall on the lawn side and the iron fence on the other three ──
  {
    const pad = plan.pad;
    const [px0, pz0] = L(pad.x0, pad.z0);
    const [px1, pz1] = L(pad.x1, pad.z1);
    const cx = (px0 + px1) / 2;
    const cz = (pz0 + pz1) / 2;
    const w = px1 - px0;
    const d = pz1 - pz0;
    mg.box(green, cx, 0.045, cz, w, 0.03, d, 0, false);
    // the yellow band between the green edge and the blue
    mg.box(yellow, cx, 0.055, cz, w - 2.6, 0.03, d - 2.6, 0, false);
    mg.box(blue, cx, 0.065, cz, w - 5.2, 0.03, d - 5.2, 0, false);
    // the yellow crescent in the blue, lower right
    const ring = new THREE.RingGeometry(2.0, 3.0, 20, 1, Math.PI * 0.05, Math.PI * 1.05);
    ring.rotateX(-Math.PI / 2);
    mg.at(yellow, ring, cx + w * 0.17, 0.082, cz + d * 0.2, 0, false);
    for (const n of plan.nozzles) {
      const [nx, nz] = L(n.x, n.z);
      mg.at(nozzle, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 8, 1), nx, 0.095, nz, 0, false);
      // the jet: a thin open cone of spray, three heights by place (a still picture of the running pad; the water does not move)
      const jet = 0.9 + (Math.round(Math.abs(nx * 7 + nz * 13)) % 3) * 0.4;
      mg.at(water, new THREE.ConeGeometry(0.2, jet, 8, 1, true), nx, 0.1 + jet / 2, nz, 0, false);
    }
    // the stone wall on the lawn (north) side, 0.55 m high with a coping
    mg.box(stone, cx, 0.275, pz0 + 0.15, w, 0.55, 0.3, 0, true);
    mg.box(stone, cx, 0.58, pz0 + 0.15, w + 0.1, 0.07, 0.4, 0, true);
    solid(pad.x0, pad.x1, pad.z0, pad.z0 + 0.3, 0.55);
    // the fence on the east, south and west sides: posts every 1.4 m with spear tips, two rails
    const fence = (ax: number, az: number, bx: number, bz: number): void => {
      const len = Math.hypot(bx - ax, bz - az);
      const nPost = Math.max(1, Math.round(len / 1.4));
      const ry = -Math.atan2(bz - az, bx - ax);
      mg.box(iron, (ax + bx) / 2, 1.3, (az + bz) / 2, len, 0.05, 0.05, ry, true);
      mg.box(iron, (ax + bx) / 2, 0.3, (az + bz) / 2, len, 0.05, 0.05, ry, true);
      for (let i = 0; i <= nPost; i++) {
        const u = i / nPost;
        const x = ax + (bx - ax) * u;
        const z = az + (bz - az) * u;
        mg.box(iron, x, 0.75, z, 0.05, 1.5, 0.05, 0, true);
        mg.at(iron, new THREE.ConeGeometry(0.045, 0.16, 4, 1), x, 1.58, z, 0, false);
      }
    };
    fence(px1, pz0, px1, pz1);
    fence(px1, pz1, px0, pz1);
    fence(px0, pz1, px0, pz0);
    solid(pad.x1 - 0.1, pad.x1 + 0.1, pad.z0, pad.z1, 1.5);
    solid(pad.x0, pad.x1, pad.z1 - 0.1, pad.z1 + 0.1, 1.5);
    solid(pad.x0 - 0.1, pad.x0 + 0.1, pad.z0, pad.z1, 1.5);
  }

  adopt(b, mg.flush(b));
  return plan.sets.length + plan.benches.length + 1;
}
