import * as THREE from 'three';
import { buildHuman, idleRig, sitRig } from '../npcs';
import type { Outfit, Rig } from '../npcs';
import { chart, frontDesk } from '../realMap/vet.ts';
import { BACK_WALL, BED, DESK, DOOR, HALL, LID, LOBBY_WALL as W, PASSAGE as P } from '../realMap/vetFacts.ts';
import type { WorldBuilder } from '../world/builder';
import { Kit, gateOpen, glassMat, glowMat, usableDoor, vcMat, type GateBox, type PeopleLists } from '../world/interiorKit';
import { Fitout } from '../world/newFloorKit';
import '../world/petHospitalCatalogs';
import { COATS, lyingDog, parrot, rabbit, sittingCat, sittingDog } from '../world/petKit';
import { canvasTex, lazyInterior, mapGlow, mapLit } from '../world/themedKit';
import { looksUsable } from '../world/usable';
import { flat, terrazzo } from './airportPieces';
import { vetArt } from './petHospitalArt';

/*
 * Behind the doors of the Paradise Pet Hospital, after photographs: the round desk before its wall of stacked stone, the brown wall with the cat, the dog and the shelf
 * between them, the oak benches; two exam rooms; and at the back the steel table, the cages and the bed where Lou comes to. Metres from the middle: x east, z south (the road).
 */
const { x0, x1, z0, z1, h } = HALL;
const [CREAM, WHITE, BROWN, OAK, PINE, STEEL, TEAL, DARK] = [0xe9e1d0, 0xeef0ee, 0x6a4a34, 0xb98a56, 0xcfa06a, 0xb4babf, 0x4f8f86, 0x2a2624];
const T = 0.2;

let _lid: THREE.MeshBasicMaterial | null = null;
const lidMat = (): THREE.MeshBasicMaterial => (_lid ??= mapGlow(canvasTex(128, 128, (g, w, hh) => {
  g.fillStyle = '#e8e6df';
  g.fillRect(0, 0, w, hh);
  g.fillStyle = '#d3d1c9';
  for (let i = 0; i < 90; i++) g.fillRect((i * 37.7) % w, (i * 61.3) % hh, 1.5, 1.5);
  g.fillStyle = '#bbb9b1';
  g.fillRect(0, 0, w, 3);
  g.fillRect(0, 0, 3, hh);
}, true)));
let _stone: THREE.Material | null = null;
/** Thin stones laid dry, as outside. */
const stoneMat = (): THREE.Material => (_stone ??= mapLit(canvasTex(256, 256, (g, w, hh) => {
  g.fillStyle = '#2a1d17';
  g.fillRect(0, 0, w, hh);
  let n = 11;
  const r = (): number => ((n = (n * 16807) % 2147483647) % 1000) / 1000;
  for (let y = 0; y < hh; ) {
    const t = Math.min(hh - y, 9 + Math.floor(r() * 11));
    for (let x = -Math.floor(r() * 60); x < w; ) {
      const l = 26 + Math.floor(r() * 62);
      const [hue, sat, li] = [16 + r() * 16, 16 + r() * 24, 30 + r() * 26];
      for (const at of x < 0 ? [x, x + w] : [x]) {
        g.fillStyle = `hsl(${hue},${sat}%,${li}%)`;
        g.fillRect(at + 1, y + 1, l - 2, t - 2);
        g.fillStyle = `hsla(${hue},${sat}%,${li + 14}%,0.8)`;
        g.fillRect(at + 1, y + 1, l - 2, 1.6);
      }
      x += l;
    }
    y += t;
  }
}, true)));

export function buildPetHospital(b: WorldBuilder): void {
  const f = new Fitout(b, 'Paradise Pet Hospital', [1024, 1536]);
  const art = vetArt(f);

  // ================================================================ the shell
  /** Inner walls: where they stand, from how high up. */
  const inner: ReadonlyArray<readonly [ax: number, bx: number, az: number, bz: number, y0?: number]> = [
    [x0, W.exam[0], W.z0, W.z1], [W.exam[1], W.hall[0], W.z0, W.z1], [W.hall[1], x1, W.z0, W.z1],
    [W.exam[0], W.exam[1], W.z0, W.z1, W.h], [W.hall[0], W.hall[1], W.z0, W.z1, W.h],
    [P.x0 - P.wall, P.x0, BACK_WALL.z1, W.z0],
    [P.x1, P.x1 + P.wall, BACK_WALL.z1, P.exam[0]], [P.x1, P.x1 + P.wall, P.exam[1], W.z0], [P.x1, P.x1 + P.wall, P.exam[0], P.exam[1], W.h],
    [x0, P.x0, BACK_WALL.z0, BACK_WALL.z1], [P.x1, x1, BACK_WALL.z0, BACK_WALL.z1], [P.x0, P.x1, BACK_WALL.z0, BACK_WALL.z1, BACK_WALL.h],
  ];
  b.collider(x0 - T, x0, z0 - T, z1 + T, 0, h, true);
  b.collider(x1, x1 + T, z0 - T, z1 + T, 0, h, true);
  b.collider(x0 - T, x1 + T, z0 - T, z0, 0, h, true);
  b.collider(x0 - T, DOOR.x - DOOR.half, z1, z1 + T, 0, h, true);
  b.collider(DOOR.x + DOOR.half, x1 + T, z1, z1 + T, 0, h, true);
  b.collider(DOOR.x - DOOR.half, DOOR.x + DOOR.half, z1, z1 + T, DOOR.h, h, true);
  for (const [ax, bx, az, bz, y0 = 0] of inner) b.collider(ax, bx, az, bz, y0, h, true);
  b.collider(x0 - T, x1 + T, z0 - T, W.z1, LID, h);
  b.collider(x0 - T, x1 + T, W.z1, z1 + T, h, h + 0.2);

  f.draw((k) => {
    const matte = vcMat(0.88);
    /** A wall; the brown one of the waiting room is laid before it. */
    const wall = (ax: number, bx: number, az: number, bz: number, y0: number, y1: number, c: number): void => {
      const [mx, mz, ww, d] = [(ax + bx) / 2, (az + bz) / 2, bx - ax, bz - az];
      if (y0 < 0.1) k.box(matte, 0x5a4636, mx, 0.07, mz, ww + 0.024, 0.14, d + 0.024);
      k.box(matte, c, mx, (y0 + y1) / 2, mz, ww, y1 - y0, d);
    };
    wall(x0 - T, x0, z0 - T, z1 + T, 0, h, CREAM);
    wall(x1, x1 + T, z0 - T, z1 + T, 0, h, CREAM);
    wall(x0, x1, z0 - T, z0, 0, LID, WHITE);
    wall(x0, DOOR.x - DOOR.half, z1, z1 + T, 0, h, CREAM);
    wall(DOOR.x + DOOR.half, x1, z1, z1 + T, 0, h, CREAM);
    wall(DOOR.x - DOOR.half, DOOR.x + DOOR.half, z1, z1 + T, DOOR.h, h, CREAM);
    for (const [ax, bx, az, bz, y0 = 0] of inner) wall(ax, bx, az, bz, y0, az === W.z0 ? h : LID, az === W.z0 ? CREAM : WHITE);
    // a band of teal along the rooms at the back
    for (const [ax, bx, az, bz] of [[x0, x1, z0, z0 + 0.012], [x0, x0 + 0.012, z0, BACK_WALL.z0], [x1 - 0.012, x1, z0, BACK_WALL.z0], [x0, x0 + 0.012, BACK_WALL.z1, W.z0], [x1 - 0.012, x1, BACK_WALL.z1, W.z0]] as const) k.box(matte, TEAL, (ax + bx) / 2, 1.28, (az + bz) / 2, bx - ax, 0.14, bz - az);

    const rect = (ax: number, bx: number, az: number, bz: number): Array<[number, number]> => [[ax, bz], [bx, bz], [bx, az], [ax, az]];
    flat(k, terrazzo(), rect(x0, x1, W.z0, z1), 0.034, 1.4, 0xd6c6a6);
    flat(k, terrazzo(), rect(x0, x1, z0, W.z0), 0.034, 1.4, 0xd2d8d6);
    // the joints of the big tiles in the waiting room
    for (let i = 1; i < 10; i++) k.box(matte, 0xb5a486, x0 + i * 1.5, 0.036, (W.z1 + z1) / 2, 0.012, 0.004, z1 - W.z1);
    for (let i = 1; i < 6; i++) k.box(matte, 0xb5a486, 0, 0.036, W.z1 + i * 1.5, x1 - x0, 0.004, 0.012);
    // a mat before the doors
    k.box(vcMat(1), 0x34302c, DOOR.x, 0.042, z1 - 0.95, 2.1, 0.016, 1.4);

    for (const [az, bz, y] of [[z0 - T, W.z1, LID], [W.z1, z1 + T, h]] as const) {
      const lid = new THREE.PlaneGeometry(x1 - x0 + T * 2, bz - az).rotateX(Math.PI / 2);
      const [p, uv] = [lid.getAttribute('position'), lid.getAttribute('uv')];
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.62, p.getZ(i) / 0.62);
      k.add(lid, lidMat(), y === h ? 0xc4beb2 : 0xb9bbb8, 0, y, (az + bz) / 2);
    }
    for (const [x, z] of [[-3.9, 0.2], [4.9, 0.2], [1, 0.4], [-5, -5], [-1.6, -7.4], [1.8, -5], [4.9, -9.6], [4.9, -4.4], [-5, -10]] as const) k.box(glowMat(), 0xf4f7ff, x, LID - 0.012, z, 0.6, 0.02, 1.22);
  });
  // the wall that closes the lobby above the rooms' ceiling is the same one (it goes up to the lobby's)

  // ================================================================ the waiting room
  // ---- the stone wall with the name on glass, two doors beside it
  const STONE = { x0: -6.2, x1: -3, z: W.z1 + 0.3 } as const;
  f.solid(STONE.x0, STONE.x1, W.z1, STONE.z, h, (k, _p, sheet) => {
    const [mx, ww] = [(STONE.x0 + STONE.x1) / 2, STONE.x1 - STONE.x0];
    const face = new THREE.BoxGeometry(ww, h, STONE.z - W.z1);
    const [p, uv, nn] = [face.getAttribute('position'), face.getAttribute('uv'), face.getAttribute('normal')];
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(nn.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 1.5, p.getY(i) / 1.5);
    k.add(face, stoneMat(), 0xffffff, mx, h / 2, (W.z1 + STONE.z) / 2);
    sheet.quad(k, art.logo, mx + 0.5, 2.5, STONE.z + 0.045, 1.05, 1.19);
    k.box(glassMat(), 0xffffff, mx + 0.5, 2.5, STONE.z + 0.06, 1.12, 1.26, 0.012);
    for (const [u, y] of [[-0.5, 0.57], [0.5, 0.57], [-0.5, -0.57], [0.5, -0.57]]) k.cyl(vcMat(0.3, 0.8), 0xd0d4d6, mx + 0.5 + u, 2.5 + y, STONE.z + 0.07, 0.022, 0.022, 0.03, 9, 0, Math.PI / 2);
  });
  f.draw((k, _p, sheet) => {
    // the frames of the two ways through, frosted glass over them, a door of oak and frosted glass open against the wall
    for (const [i, [a, c]] of [W.exam, W.hall].entries()) {
      for (const x of [a, c]) k.box(vcMat(0.55), OAK, x, W.h / 2, (W.z0 + W.z1) / 2, 0.1, W.h, 0.28);
      k.box(vcMat(0.55), OAK, (a + c) / 2, W.h, (W.z0 + W.z1) / 2, c - a + 0.1, 0.1, 0.28);
      k.box(mapGlass(), 0xe4e6d6, (a + c) / 2, W.h + 0.62, W.z1 + 0.01, c - a - 0.1, 1.0, 0.03);
      for (const y of [W.h + 0.1, W.h + 1.14]) k.box(vcMat(0.55), OAK, (a + c) / 2, y, W.z1 + 0.01, c - a + 0.1, 0.07, 0.07);
      for (const x of [a, c]) k.box(vcMat(0.55), OAK, x, W.h + 0.62, W.z1 + 0.01, 0.07, 1.1, 0.07);
      sheet.quad(k, i ? art.back : art.exams[0], (a + c) / 2, W.h + 0.62, W.z1 + 0.032, i ? 1.3 : 0.84, i ? 0.173 : 0.181);
    }
  });

  // ---- the desk: a round front of maple panels under granite, a lower cream top where people sign
  const D = { x: DESK.x - 0.35, z: 5.6, r: 1.75 } as const;
  for (let i = 0; i < 7; i++) {
    const a = -1.25 + (i / 6) * 2.5;
    const [px, pz] = [D.x + Math.sin(a) * D.r, D.z + Math.cos(a) * D.r * 0.62];
    b.collider(px - 0.38, px + 0.38, pz - 0.34, pz + 0.3, 0, 1.12, true);
  }
  f.draw((k, _p, sheet) => {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const [a, c] = [-1.35 + (i / n) * 2.7, -1.35 + ((i + 1) / n) * 2.7];
      const at = (q: number, r: number): [number, number] => [D.x + Math.sin(q) * r, D.z + Math.cos(q) * r * 0.62];
      const [p, q] = [at(a, D.r), at(c, D.r)];
      const [mx, mz, l, ry] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]), -Math.atan2(q[1] - p[1], q[0] - p[0])];
      const low = i > 5 && i < 11;
      const top = low ? 0.8 : 1.08;
      k.box(vcMat(0.55), 0xe2cfa4, mx, top / 2, mz, l + 0.02, top, 0.07, ry);
      k.box(vcMat(0.5), DARK, mx, 0.42, mz, l + 0.024, 0.02, 0.082, ry);
      if (i % 3 === 0) k.box(vcMat(0.5), DARK, p[0], top / 2, p[1], 0.018, top, 0.084, ry);
      if (!low) k.box(vcMat(0.5), 0x1d1c20, mx, top - 0.07, mz, l + 0.026, 0.13, 0.085, ry);
      k.box(low ? vcMat(0.35) : vcMat(0.18, 0.1), low ? 0xf1ead8 : 0x8a8378, mx, top + 0.02, mz - 0.02, l + 0.07, 0.045, low ? 0.62 : 0.42, ry);
    }
    // what lies on it: two screens, the phone, a plant in a stone trough, the bell, pens, a clipboard
    for (const [x, ry] of [[D.x - 1.35, 0.7], [D.x + 1.3, -0.7]] as const) k.at(x, 0.86, D.z + 0.12, ry + Math.PI, () => {
      k.box(vcMat(0.45), 0x17181b, 0, 0.32, 0, 0.5, 0.32, 0.04);
      sheet.quad(k, art.screen, 0, 0.32, 0.022, 0.46, 0.28);
      k.box(vcMat(0.45), 0x17181b, 0, 0.1, -0.02, 0.06, 0.18, 0.05);
      k.box(vcMat(0.45), 0x17181b, 0, 0.01, 0, 0.24, 0.02, 0.18);
    });
    k.box(vcMat(0.6), 0xe2cfa4, D.x, 0.4, D.z - 0.25, 2.9, 0.8, 0.5);
    k.box(vcMat(0.35), 0xf1ead8, D.x, 0.82, D.z - 0.25, 3, 0.04, 0.6);
    k.box(vcMat(0.9), 0x8a7a68, D.x - 1.55, 1.19, D.z + 0.52, 0.42, 0.14, 0.17, 0.75);
    for (let i = 0; i < 16; i++) k.add(new THREE.SphereGeometry(0.06, 7, 5), vcMat(0.9), i % 3 ? 0x2f6a34 : 0x4c8a40, D.x - 1.55 + Math.cos(i * 2.4) * 0.14, 1.32 + (i % 4) * 0.028, D.z + 0.52 + Math.sin(i * 2.4) * 0.08);
    k.cyl(vcMat(0.2, 0.9), 0xd9b25a, DESK.x + 0.25, 0.86, D.z + 1.0, 0.045, 0.05, 0.03, 14);
    k.add(new THREE.SphereGeometry(0.04, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), vcMat(0.2, 0.9), 0xe6c878, DESK.x + 0.25, 0.872, D.z + 1.0);
    k.box(vcMat(0.7), 0x8a5a34, D.x - 0.05, 0.852, D.z + 0.98, 0.24, 0.012, 0.32, 0.2);
    k.box(vcMat(0.9), 0xfbfaf4, D.x - 0.05, 0.861, D.z + 0.98, 0.21, 0.006, 0.28, 0.2);
    k.cyl(vcMat(0.4), 0x35556a, D.x + 0.72, 0.9, D.z + 0.94, 0.035, 0.03, 0.09, 10);
    for (let i = 0; i < 4; i++) k.cyl(vcMat(0.4), [0xb3242e, 0x24282c, 0x2a5ad8, 0xe0b43a][i], D.x + 0.71 + (i % 2) * 0.02, 0.97, D.z + 0.93 + (i > 1 ? 0.02 : 0), 0.004, 0.004, 0.13, 5, 0, (i - 1.5) * 0.14, (i % 2 ? 1 : -1) * 0.12);
    // three little lamps on wires
    for (const x of [D.x - 1.1, D.x, D.x + 1.1, 3.4, 5.4]) {
      const z = x > 0 ? 8.6 : D.z + 0.7;
      k.cyl(vcMat(0.5), 0x3a3a3c, x, (h + 2.72) / 2, z, 0.006, 0.006, h - 2.72, 5);
      k.cyl(vcMat(0.35, 0.7), 0xb8bcc0, x, 2.72, z, 0.03, 0.05, 0.09, 10);
      k.cyl(glowMat(), 0xffe6bc, x, 2.55, z, 0.055, 0.06, 0.27, 12);
    }
  });
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(DESK.x, 0, DESK.z), radius: 1.5, label: 'Front desk', hint: 'about the bill', say: () => frontDesk.say() });
  looksUsable('desk', DESK.x, DESK.z);

  // ---- the brown wall: the cat, the dog, and the shelf between them; benches along it
  const EAST = x1 - 0.06;
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.9), BROWN, EAST + 0.02, h / 2, (W.z1 + z1) / 2, 0.08, h, z1 - W.z1);
    for (const [px, z] of [[art.cat, 5.3], [art.dog, 10]] as const) {
      k.box(vcMat(0.5), 0xe9e6de, EAST - 0.05, 1.95, z, 0.05, 1.2, 1.62);
      sheet.quad(k, px, EAST - 0.077, 1.95, z, 1.58, 1.16, -Math.PI / 2);
    }
    for (const [z, l] of [[5.25, 2.9], [10.05, 2.9]] as const) {
      k.box(vcMat(0.6), OAK, EAST - 0.3, 0.22, z, 0.5, 0.36, l);
      for (let i = 0; i < 3; i++) k.box(vcMat(0.6), 0x9a6f42, EAST - 0.552, 0.23, z - l / 3 + (i * l) / 3, 0.008, 0.28, l / 3 - 0.06);
      k.box(vcMat(0.5), 0x5a3f2a, EAST - 0.3, 0.44, z, 0.58, 0.06, l + 0.02);
      for (let i = 0; i < 3; i++) {
        k.box(vcMat(0.95), i % 2 ? 0xc8bfa4 : 0xb9ae8e, EAST - 0.09, 0.72, z - l / 3 + (i * l) / 3, 0.12, 0.4, l / 3 - 0.02);
        for (let q = 0; q < 5; q++) k.box(vcMat(0.95), 0x8f8468, EAST - 0.152, 0.6 + (q % 3) * 0.11, z - l / 3 + (i * l) / 3 + (q - 2) * 0.17, 0.006, 0.06, 0.06, 0, Math.PI / 4);
      }
    }
  });
  for (const z of [5.25, 10.05]) {
    b.collider(EAST - 0.56, x1, z - 1.46, z + 1.46, 0, 0.47, true);
    b.seat({ kind: 'bench', x: EAST - 0.36, y: 0, z: z - 0.9, h: 0.47, yaw: -Math.PI / 2, furniture: true, reach: 1.2 });
  }
  f.solid(EAST - 0.5, x1, 6.86, 8.44, 2.75, (k) => {
    const z = 7.65;
    k.box(vcMat(0.6), OAK, EAST - 0.24, 0.24, z, 0.5, 0.46, 1.6);
    k.box(vcMat(0.35), 0xf1ead8, EAST - 0.27, 0.49, z, 0.58, 0.045, 1.68);
    k.box(vcMat(0.7), 0x9a6f42, EAST - 0.03, 1.62, z, 0.05, 2.22, 1.5);
    for (const s of [-1, 1]) k.box(vcMat(0.6), OAK, EAST - 0.2, 1.62, z + s * 0.76, 0.38, 2.24, 0.07);
    k.box(vcMat(0.6), OAK, EAST - 0.2, 2.72, z, 0.4, 0.09, 1.62);
    const GOODS = [0x8a4fb0, 0xd8562e, 0x3f8f4a, 0xe8e2d0, 0x2a62c8, 0xe0b43a, 0xb3242e];
    for (const [i, y] of [0.9, 1.33, 1.76, 2.19].entries()) {
      k.box(vcMat(0.5), OAK, EAST - 0.2, y, z, 0.34, 0.03, 1.46);
      for (let q = 0; q < 9; q++) {
        const [zz, c] = [z - 0.62 + q * 0.155, GOODS[(q * 3 + i * 2) % GOODS.length]];
        if (i === 0) k.box(vcMat(0.6), c, EAST - 0.22, y + 0.125, zz, 0.12, 0.21 - (q % 3) * 0.03, 0.12);
        else if (i === 1) k.cyl(vcMat(0.4), c, EAST - 0.22, y + 0.095, zz, 0.045, 0.045, 0.15, 10);
        else if (i === 2) k.box(vcMat(0.35), c, EAST - 0.2, y + 0.115, zz, 0.07, 0.2, 0.125, 0, 0, -0.12);
        else if (q % 3 === 0) k.add(new THREE.SphereGeometry(0.05, 9, 7), vcMat(0.9), c, EAST - 0.22, y + 0.065, zz);
        else if (q % 3 === 1) k.box(vcMat(0.6), c, EAST - 0.22, y + 0.075, zz, 0.15, 0.12, 0.13);
      }
    }
    // leashes that hang on their hooks
    for (let i = 0; i < 12; i++) k.box(vcMat(0.7), GOODS[(i * 5) % GOODS.length], EAST - 0.41, 0.98 - (i % 2) * 0.02, z + 0.1 + i * 0.05, 0.012, 0.6, 0.024);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'pet-hospital-shelf', position: new THREE.Vector3(EAST - 1.25, 0, 7.65), radius: 1.3, label: 'Pet shop shelf', hint: 'treats, catnip, a tag' });

  // ---- the front windows, their blinds down; the screen; the scale; a tree in its pot; magazines
  f.draw((k, _p, sheet) => {
    for (const [x, half] of [[4.9, 1.1], [-3.2, 1.05], [-6.1, 1.05]] as const) {
      for (const s of [-1, 1]) k.box(vcMat(0.5), 0x1c1b1d, x + s * (half + 0.03), 2.35, z1 - 0.02, 0.08, 2.4, 0.06);
      for (const y of [1.12, 3.56]) k.box(vcMat(0.5), 0x1c1b1d, x, y, z1 - 0.02, half * 2 + 0.14, 0.08, 0.06);
      const n = Math.round((half * 2) / 0.09);
      for (let i = 0; i < n; i++) k.box(vcMat(0.8), i % 2 ? 0xf0ede4 : 0xe4e0d6, x - half + (i + 0.5) * ((half * 2) / n), 2.34, z1 - 0.03, 0.084, 2.36, 0.008, 0.42);
    }
    k.box(vcMat(0.45), 0x141416, x1 - 0.55, 3.2, W.z1 + 0.1, 1.24, 0.74, 0.08);
    k.at(3.6, 3.1, W.z1 + 0.14, 0, () => {
      k.box(vcMat(0.45), 0x141416, 0, 0, 0, 1.36, 0.8, 0.07);
      sheet.quad(k, art.tv, 0, 0, 0.037, 1.28, 0.72);
    });
    k.box(vcMat(0.4, 0.5), 0x2a2d31, 3.4, 0.09, 4.05, 0.72, 0.1, 1.05);
    k.box(vcMat(0.8), 0x3a3e44, 3.4, 0.145, 4.05, 0.66, 0.02, 0.98);
    k.cyl(vcMat(0.3, 0.7), 0xb0b6ba, 3.05, 0.7, 3.6, 0.018, 0.018, 1.2, 8);
    k.box(vcMat(0.45), 0x2a2d31, 3.05, 1.34, 3.62, 0.26, 0.16, 0.05);
    k.box(glowMat(), 0x7ff0c0, 3.05, 1.34, 3.648, 0.18, 0.07, 0.004);
    sheet.quad(k, art.weigh, 3.4, 1.72, W.z1 + 0.016, 0.8, 0.2);
    k.cyl(vcMat(0.5), 0x24282c, -6.6, 0.24, z1 - 0.75, 0.24, 0.18, 0.48, 14);
    for (let i = 0; i < 7; i++) k.cyl(vcMat(0.9), 0x5c4a36, -6.6 + Math.cos(i * 2.4) * 0.05, 1.15, z1 - 0.75 + Math.sin(i * 2.4) * 0.05, 0.008, 0.014, 1.5, 5, 0, Math.sin(i * 1.7) * 0.16, Math.cos(i * 2.1) * 0.16);
    for (let i = 0; i < 22; i++) k.add(new THREE.SphereGeometry(1, 7, 5).scale(0.1, 0.02, 0.05), vcMat(0.7), i % 3 ? 0x3a7a3e : 0x559a4e, -6.6 + Math.cos(i * 2.4) * (0.1 + (i % 5) * 0.06), 1.1 + (i % 9) * 0.1, z1 - 0.75 + Math.sin(i * 2.4) * (0.1 + (i % 5) * 0.06), i, 0.4, 0.3);
    // a low table with things to read
    k.box(vcMat(0.55), OAK, 4.6, 0.4, 10.1, 0.95, 0.05, 0.6);
    for (const [u, v] of [[-0.4, -0.24], [0.4, -0.24], [-0.4, 0.24], [0.4, 0.24]]) k.box(vcMat(0.55), 0x9a6f42, 4.6 + u, 0.19, 10.1 + v, 0.05, 0.38, 0.05);
    for (let i = 0; i < 6; i++) k.box(vcMat(0.5), [0xb3242e, 0x2a62c8, 0xf0ede4, 0x3f8f4a, 0xe0b43a, 0x8a4fb0][i], 4.34 + (i % 3) * 0.25, 0.432 + (i > 2 ? 0.012 : 0), 10.02 + (i > 2 ? 0.14 : 0), 0.2, 0.01, 0.27, i * 0.5);
    k.cyl(vcMat(0.35, 0.3), 0xd8dde0, x0 + 0.42, 0.5, 9.9, 0.17, 0.17, 1.0, 14);
    k.cyl(vcMat(0.1), 0x9cc8e0, x0 + 0.42, 1.2, 9.9, 0.14, 0.14, 0.38, 14);
  });
  b.collider(-6.9, -6.3, z1 - 1.05, z1 - 0.45, 0, 1.2, true);
  b.collider(4.12, 5.08, 9.8, 10.4, 0, 0.43, true);
  b.collider(x0 + 0.24, x0 + 0.6, 9.72, 10.08, 0, 1.4, true);
  const WEIGHED = ['The scale thinks about it. 11.4 pounds. The scale is wrong.', '11.4 again. He takes one paw off. 9.8. Better.', 'The nurse writes down “big boned”.'];
  let weighed = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(3.4, 0, 4.35), radius: 0.95, label: 'The scale', hint: 'step on it', say: () => WEIGHED[weighed++ % WEIGHED.length] });

  // ---- the west wall: papers in frames, the board with cards, a tree for cats with a cat in it
  f.draw((k, _p, sheet) => {
    sheet.quad(k, art.papers, x0 + 0.03, 1.95, 5.3, 1.75, 0.49, Math.PI / 2);
    k.box(vcMat(0.6), 0x3a2a1e, x0 + 0.012, 1.95, 5.3, 0.024, 0.5, 1.76);
    sheet.quad(k, art.board, x0 + 0.045, 1.75, 11.0 - 3.9, 1.35, 0.9, Math.PI / 2);
    k.box(vcMat(0.6), 0x7a5230, x0 + 0.02, 1.75, 7.1, 0.04, 0.92, 1.37);
    const [cx, cz] = [x0 + 0.52, 8.55];
    const [plush, rope] = [vcMat(1), vcMat(0.95)];
    k.cyl(plush, 0xb9a88e, cx, 0.07, cz, 0.44, 0.46, 0.08, 20);
    for (const [u, v, y0, y1] of [[-0.18, -0.16, 0.1, 1.5], [0.2, 0.14, 0.1, 0.9]] as const) {
      k.cyl(rope, 0xd9c39a, cx + u, (y0 + y1) / 2, cz + v, 0.055, 0.055, y1 - y0, 12);
      for (let i = 0; i < Math.floor((y1 - y0) / 0.055); i++) k.cyl(rope, i % 2 ? 0xc9b186 : 0xe2cda6, cx + u, y0 + 0.03 + i * 0.055, cz + v, 0.0585, 0.0585, 0.022, 12);
    }
    k.cyl(plush, 0xb9a88e, cx + 0.2, 0.93, cz + 0.14, 0.27, 0.27, 0.06, 18);
    k.box(plush, 0xa8967c, cx - 0.12, 0.66, cz - 0.1, 0.42, 0.36, 0.4);
    k.add(new THREE.CircleGeometry(0.11, 18).rotateY(Math.PI / 2), vcMat(1), 0x2a221c, cx + 0.093, 0.66, cz - 0.1);
    k.cyl(plush, 0xb9a88e, cx - 0.16, 1.53, cz - 0.14, 0.29, 0.29, 0.06, 18);
    k.add(new THREE.TorusGeometry(0.27, 0.05, 8, 20).rotateX(Math.PI / 2), plush, 0xc9b99e, cx - 0.16, 1.57, cz - 0.14);
    sittingCat(k, cx + 0.2, 0.96, cz + 0.14, Math.PI / 2 + 0.3, COATS.tuxedo, false, 0.3);
    k.cyl(vcMat(0.8), 0xd8d2c6, cx + 0.42, 0.74, cz + 0.14, 0.002, 0.002, 0.34, 4);
    k.add(new THREE.SphereGeometry(0.032, 9, 7), vcMat(0.9), 0xd03a5a, cx + 0.42, 0.56, cz + 0.14);
  });
  b.collider(x0 + 0.06, x0 + 0.98, 8.08, 9.02, 0, 1.55, true);
  b.seat({ kind: 'chair', as: 'tree', x: x0 + 0.36, y: 0, z: 8.41, h: 1.56, yaw: Math.PI / 2, furniture: true, reach: 1.7 });

  // ================================================================ the exam rooms
  /** A steel table on one foot. */
  const table = (k: Kit, x: number, z: number, l = 1.25, d = 0.62): void => {
    k.box(vcMat(0.28, 0.75), 0xc6ccd0, x, 0.9, z, l, 0.035, d);
    k.box(vcMat(0.28, 0.75), 0xaab0b5, x, 0.93, z - d / 2, l, 0.03, 0.02);
    k.box(vcMat(0.28, 0.75), 0xaab0b5, x, 0.93, z + d / 2, l, 0.03, 0.02);
    k.box(vcMat(0.4, 0.5), 0x8c9499, x, 0.45, z, 0.22, 0.88, 0.22);
    k.box(vcMat(0.4, 0.5), 0x7a8287, x, 0.04, z, 0.8, 0.07, 0.5);
  };
  const cabinets = (k: Kit, x: number, z: number, ry: number, l: number, seed: number): void => k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.55), PINE, 0, 0.44, 0.27, l, 0.84, 0.54);
    k.box(vcMat(0.3), 0x5b6b70, 0, 0.88, 0.28, l + 0.04, 0.04, 0.6);
    k.box(vcMat(0.55), PINE, 0, 1.92, 0.17, l, 0.7, 0.34);
    const n = Math.round(l / 0.5);
    for (let i = 0; i < n; i++) {
      const u = -l / 2 + ((i + 0.5) * l) / n;
      k.box(vcMat(0.55), 0xdcb080, u, 0.44, 0.545, l / n - 0.03, 0.78, 0.012);
      k.box(vcMat(0.55), 0xdcb080, u, 1.92, 0.345, l / n - 0.03, 0.64, 0.012);
      k.box(vcMat(0.3, 0.8), STEEL, u + l / n / 2 - 0.07, 0.68, 0.557, 0.014, 0.12, 0.014);
      k.box(vcMat(0.3, 0.8), STEEL, u + l / n / 2 - 0.07, 1.68, 0.357, 0.014, 0.12, 0.014);
    }
    // a basin and its tap, jars, a box of gloves, bottles
    k.box(vcMat(0.25, 0.8), 0xaeb5ba, l / 2 - 0.45, 0.898, 0.3, 0.46, 0.012, 0.36);
    k.box(vcMat(0.4, 0.6), 0x6a7277, l / 2 - 0.45, 0.905, 0.3, 0.38, 0.006, 0.28);
    k.cyl(vcMat(0.2, 0.9), 0xd4d9dc, l / 2 - 0.45, 1.02, 0.1, 0.012, 0.012, 0.24, 7);
    k.box(vcMat(0.2, 0.9), 0xd4d9dc, l / 2 - 0.45, 1.13, 0.17, 0.022, 0.018, 0.16);
    for (let i = 0; i < 3; i++) {
      k.cyl(glassMat(), 0xffffff, -l / 2 + 0.2 + i * 0.17, 0.99, 0.18, 0.055, 0.055, 0.17, 12);
      k.cyl(vcMat(0.9), [0xf4f2ec, 0xe0a860, 0xf4f2ec][(i + seed) % 3], -l / 2 + 0.2 + i * 0.17, 0.96, 0.18, 0.047, 0.047, 0.11, 10);
      k.cyl(vcMat(0.3, 0.8), STEEL, -l / 2 + 0.2 + i * 0.17, 1.085, 0.18, 0.058, 0.058, 0.02, 12);
    }
    k.box(vcMat(0.7), 0x4a8ac8, -l / 2 + 0.75, 0.95, 0.2, 0.24, 0.1, 0.13);
    for (let i = 0; i < 4; i++) k.cyl(vcMat(0.3), [0xb86a2a, 0xe8ecee, 0x3a8a5a, 0xb86a2a][i], -l / 2 + 1.02 + i * 0.09, 0.96, 0.15 + (i % 2) * 0.07, 0.028, 0.028, 0.12 + (i % 2) * 0.04, 9);
  });
  const stool = (k: Kit, x: number, z: number): void => {
    k.cyl(vcMat(0.7), 0x24282c, x, 0.55, z, 0.18, 0.18, 0.07, 16);
    k.cyl(vcMat(0.3, 0.8), STEEL, x, 0.29, z, 0.025, 0.025, 0.46, 8);
    k.cyl(vcMat(0.35, 0.7), 0x8c9499, x, 0.05, z, 0.22, 0.24, 0.04, 14);
  };
  const lamp = (k: Kit, x: number, z: number, y = 2.05): void => {
    k.cyl(vcMat(0.35, 0.6), 0xd4d9dc, x, (LID + y) / 2, z, 0.02, 0.02, LID - y, 8);
    k.cyl(vcMat(0.35, 0.4), 0xe8ecee, x, y, z, 0.13, 0.3, 0.12, 18);
    k.cyl(glowMat(), 0xfffaf0, x, y - 0.066, z, 0.24, 0.24, 0.008, 18);
  };
  // one: a retriever and the nurse, the poster with a cat in parts
  f.solid(-5.05, -3.75, 0.15, 0.85, 0.94, (k, _p, sheet) => {
    table(k, -4.4, 0.5);
    lamp(k, -4.4, 0.5);
    cabinets(k, -5.1, BACK_WALL.z1, 0, 2.4, 1);
    stool(k, -2.6, -1.2);
    sittingCat(k, -4.5, 0.92, 0.5, 0.5, COATS.orange, false, -0.3);
    sheet.quad(k, art.anatomy, x0 + 0.016, 1.75, 1.3, 0.84, 1.14, Math.PI / 2);
    k.box(vcMat(0.5), 0x35556a, x0 + 0.008, 1.75, 1.3, 0.012, 1.2, 0.9);
    // the carrier it came in, its door open
    k.box(vcMat(0.6), 0x9aa8b0, -1.35, 0.17, 0.6, 0.36, 0.3, 0.52);
    k.box(vcMat(0.6), 0x4a7a9a, -1.35, 0.35, 0.6, 0.38, 0.06, 0.54);
    k.box(vcMat(0.9), 0x141416, -1.35, 0.18, 0.862, 0.27, 0.22, 0.004);
    k.box(vcMat(0.5), 0x24282c, -1.35, 0.42, 0.6, 0.05, 0.05, 0.22);
  });
  b.collider(-6.3, -3.9, BACK_WALL.z1, BACK_WALL.z1 + 0.56, 0, 0.92, true);
  // two: a terrier who has been told he is brave
  f.solid(4.35, 5.65, 0.05, 0.75, 0.94, (k, _p, sheet) => {
    table(k, 5, 0.4);
    lamp(k, 5, 0.4);
    cabinets(k, 5, BACK_WALL.z1, 0, 2.6, 2);
    stool(k, 3.2, -1.4);
    sittingDog(k, 5.05, 0.92, 0.4, -0.7, COATS.terrier, 0.52, true, -0.2);
    sheet.quad(k, art.shots, x1 - 0.016, 1.75, 1.2, 1.12, 0.8, -Math.PI / 2);
    k.box(vcMat(0.5), 0x2f7f6a, x1 - 0.008, 1.75, 1.2, 0.012, 0.86, 1.18);
    sheet.quad(k, art.exams[1], P.x1 - 0.014, W.h + 0.3, (P.exam[0] + P.exam[1]) / 2, 0.84, 0.181, -Math.PI / 2);
    for (const z of P.exam) k.box(vcMat(0.55), OAK, P.x1 + P.wall / 2, W.h / 2, z, 0.28, W.h, 0.08);
    k.box(vcMat(0.55), OAK, P.x1 + P.wall / 2, W.h, (P.exam[0] + P.exam[1]) / 2, 0.28, 0.08, P.exam[1] - P.exam[0] + 0.08);
  });
  b.collider(3.7, 6.3, BACK_WALL.z1, BACK_WALL.z1 + 0.56, 0, 0.92, true);

  // ================================================================ the big room at the back
  // ---- the table under the lamp, a husky on it who is asleep; the machine that beeps
  f.solid(-3.45, -1.75, -7.8, -7.0, 0.94, (k) => {
    table(k, -2.6, -7.4, 1.65, 0.74);
    lamp(k, -2.6, -7.4, 1.95);
    lyingDog(k, -2.75, 0.92, -7.4, Math.PI / 2 + 0.1, COATS.husky, 0.95, false);
    k.box(vcMat(0.9), 0x8fc4d8, -2.85, 1.03, -7.4, 0.62, 0.3, 0.66);
    k.box(vcMat(0.4, 0.4), 0xe4e8ea, -1.1, 0.62, -8.6, 0.5, 1.1, 0.42);
    k.box(vcMat(0.45), 0x1d2226, -1.1, 1.42, -8.55, 0.46, 0.36, 0.1);
    k.box(glowMat(), 0x0c2a22, -1.1, 1.42, -8.496, 0.4, 0.3, 0.004);
    for (let i = 0; i < 12; i++) k.box(glowMat(), 0x5cf0a0, -1.27 + i * 0.031, 1.44 + (i % 4 === 1 ? 0.06 : i % 4 === 2 ? -0.03 : 0), -8.492, 0.028, 0.008, 0.003, 0, 0, i % 4 === 1 ? 0.9 : i % 4 === 2 ? -1 : 0);
  });
  b.collider(-1.38, -0.82, -8.84, -8.36, 0, 1.6, true);
  // ---- along the west wall the counter; on the north wall what the X-ray showed
  f.solid(x0, x0 + 0.58, -9.6, -5.2, 0.92, (k) => {
    cabinets(k, x0, -7.4, Math.PI / 2, 4.4, 3);
    k.at(x0 + 0.32, 0.9, -8.6, 0.9, () => {
      k.box(vcMat(0.45), 0xe4e8ea, 0, 0.03, 0, 0.18, 0.05, 0.24);
      k.box(vcMat(0.45), 0xe4e8ea, 0, 0.2, -0.08, 0.05, 0.34, 0.05);
      k.cyl(vcMat(0.4), 0x24282c, 0, 0.36, 0.02, 0.025, 0.025, 0.2, 9, 0, 0.7);
      k.box(vcMat(0.4), 0x24282c, 0, 0.14, 0.03, 0.12, 0.014, 0.12);
    });
  });
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.5), 0xd8dde0, -3.6, 1.8, z0 + 0.03, 1.72, 1.12, 0.06);
    sheet.quad(k, art.xray, -3.6, 1.8, z0 + 0.065, 1.62, 0.99);
    k.box(glowMat(), 0xdff2ff, -3.6, 1.265, z0 + 0.062, 1.62, 0.03, 0.006);
  });
  const XRAY = ['The X-ray shows eleven pounds of cat, one cigarette and a die. The die came up four.', '“And that,” says the X-ray, more or less, “is why he rattles.”'];
  let looked = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(-3.6, 0, z0 + 1.1), radius: 1.1, label: 'X-ray', hint: 'that is his', say: () => XRAY[looked++ % XRAY.length] });

  // ---- between them the tub, its shower on a hose, towels over it; a clock
  f.solid(-0.35, 1.25, z0, z0 + 0.72, 0.98, (k, _p, sheet) => {
    const steel = vcMat(0.28, 0.75);
    const [mx, mz] = [0.45, z0 + 0.36];
    for (const [u, v] of [[-0.7, -0.28], [0.7, -0.28], [-0.7, 0.28], [0.7, 0.28]]) k.cyl(steel, 0x9aa1a6, mx + u, 0.3, mz + v, 0.025, 0.025, 0.56, 8);
    k.box(steel, 0xb4babf, mx, 0.6, mz, 1.6, 0.04, 0.7);
    for (const v of [-0.34, 0.34]) k.box(steel, 0xc2c8cc, mx, 0.78, mz + v, 1.6, 0.4, 0.03);
    for (const u of [-0.785, 0.785]) k.box(steel, 0xc2c8cc, mx + u, 0.78, mz, 0.03, 0.4, 0.7);
    k.box(steel, 0xd4d9dc, mx, 1.24, z0 + 0.03, 1.6, 0.9, 0.03);
    k.cyl(vcMat(0.2, 0.9), 0xe0e4e6, mx - 0.4, 1.3, z0 + 0.1, 0.02, 0.02, 0.4, 8);
    k.box(vcMat(0.2, 0.9), 0xe0e4e6, mx - 0.4, 1.12, z0 + 0.13, 0.16, 0.05, 0.09);
    k.cyl(vcMat(0.35), 0x24282c, mx - 0.4, 1.5, z0 + 0.17, 0.05, 0.035, 0.12, 12, 0, 0.7);
    for (let i = 0; i < 9; i++) {
      const [a, c] = [i / 9, (i + 1) / 9];
      const hose = (q: number): [number, number] => [mx - 0.4 + Math.sin(q * Math.PI) * 0.3, 1.08 - Math.sin(q * Math.PI) * 0.22 + q * 0.36];
      const [p, q] = [hose(a), hose(c)];
      k.cyl(vcMat(0.35, 0.6), 0x9aa1a6, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z0 + 0.15, 0.011, 0.011, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.012, 6, 0, 0, -Math.atan2(q[0] - p[0], q[1] - p[1]));
    }
    k.box(vcMat(0.55), PINE, mx + 0.25, 1.98, z0 + 0.13, 1.0, 0.03, 0.24);
    for (let i = 0; i < 7; i++) k.box(vcMat(1), [0x8fc4d8, 0xf0ede4, 0xe0b8a0, 0xb8d0a0][i % 4], mx - 0.05 + (i % 3) * 0.3, 2.02 + Math.floor(i / 3) * 0.055, z0 + 0.13, 0.26, 0.05, 0.2);
    for (let i = 0; i < 3; i++) k.cyl(vcMat(0.35), [0xe88aa0, 0x6fb0d8, 0xe8d060][i], mx + 0.4 + i * 0.1, 0.99 + 0.06, mz + 0.34, 0.033, 0.033, 0.15, 10);
    k.add(new THREE.SphereGeometry(0.055, 10, 8), vcMat(0.4), 0xf2c81e, mx + 0.2, 0.68, mz + 0.05);
    k.add(new THREE.SphereGeometry(0.034, 9, 7), vcMat(0.4), 0xf2c81e, mx + 0.235, 0.745, mz + 0.06);
    k.box(vcMat(0.4), 0xe8782a, mx + 0.278, 0.742, mz + 0.07, 0.03, 0.012, 0.024);
    sheet.quad(k, art.clock, 2.3, 2.3, z0 + 0.04, 0.36, 0.36);
    k.cyl(vcMat(0.45), 0x20262c, 2.3, 2.3, z0 + 0.018, 0.185, 0.185, 0.03, 24, 0, Math.PI / 2);
  });
  // ---- a cart with what they need
  f.solid(1.35, 2.05, -5.25, -4.75, 0.98, (k) => {
    for (const y of [0.24, 0.58, 0.92]) k.box(vcMat(0.3, 0.7), 0xc2c8cc, 1.7, y, -5, 0.68, 0.03, 0.46);
    for (const [u, v] of [[-0.32, -0.21], [0.32, -0.21], [-0.32, 0.21], [0.32, 0.21]]) {
      k.cyl(vcMat(0.3, 0.8), 0xd4d9dc, 1.7 + u, 0.52, -5 + v, 0.012, 0.012, 0.88, 7);
      k.cyl(vcMat(0.6), 0x24282c, 1.7 + u, 0.045, -5 + v, 0.04, 0.04, 0.03, 10, 0, Math.PI / 2);
    }
    k.box(vcMat(0.6), 0xe83a3a, 1.56, 1.0, -5, 0.24, 0.14, 0.18);
    k.box(vcMat(0.6), 0xffffff, 1.56, 1.0, -4.908, 0.1, 0.03, 0.004);
    k.box(vcMat(0.6), 0xffffff, 1.56, 1.0, -4.907, 0.03, 0.1, 0.004);
    for (let i = 0; i < 5; i++) k.cyl(vcMat(0.9), 0xf4f2ec, 1.78 + (i % 3) * 0.09, 0.97, -5.08 + Math.floor(i / 3) * 0.12, 0.04, 0.04, 0.07, 12);
    for (let i = 0; i < 4; i++) k.box(vcMat(0.6), [0x4a8ac8, 0xe8e2d0, 0x3f8f4a, 0xb8c4cc][i], 1.46 + i * 0.16, 0.66, -5, 0.13, 0.12, 0.3);
    k.box(vcMat(0.6), 0x9ac0d0, 1.7, 0.32, -5, 0.5, 0.14, 0.34);
  });

  // ---- the cages: two rows of steel, a guest in most of them; the one with his name stands empty
  const CAGES = { z0: -11.3, n: 5, w: 1.02, x: x1 - 0.86 } as const;
  const CAGE_END = CAGES.z0 + CAGES.n * CAGES.w;
  f.solid(CAGES.x, x1, CAGES.z0, CAGE_END, 1.95, (k) => {
    const steel = vcMat(0.3, 0.75);
    const mid = (CAGES.z0 + CAGE_END) / 2;
    const long = CAGE_END - CAGES.z0;
    for (const y of [0.1, 1.0, 1.9]) k.box(steel, 0xc2c8cc, (CAGES.x + x1) / 2, y, mid, x1 - CAGES.x, 0.05, long);
    k.box(steel, 0x9aa1a6, x1 - 0.02, 1, mid, 0.03, 1.84, long);
    for (let i = 0; i <= CAGES.n; i++) k.box(steel, 0xc2c8cc, (CAGES.x + x1) / 2, 1, CAGES.z0 + i * CAGES.w, x1 - CAGES.x, 1.84, 0.03);
    for (let i = 0; i < CAGES.n; i++) for (const y of [0.125, 1.025]) {
      const zz = CAGES.z0 + (i + 0.5) * CAGES.w;
      const open = i === 4 && y > 1;
      const bars = (): void => {
        for (let q = 0; q <= 13; q++) k.add(new THREE.CylinderGeometry(0.006, 0.006, 0.82, 5, 1, true), steel, 0xdde2e5, 0, 0.41, -0.45 + q * 0.069);
        for (const v of [0.02, 0.41, 0.8]) k.box(steel, 0xdde2e5, 0, v, 0, 0.014, 0.02, 0.92);
        k.box(steel, 0x8c9499, -0.012, 0.42, 0.4, 0.03, 0.1, 0.05);
      };
      // (a door stands open where nobody is in)
      if (open) k.at(CAGES.x - 0.44, y + 0.01, zz + 0.47, Math.PI / 2 - 0.12, bars);
      else k.at(CAGES.x + 0.01, y + 0.01, zz, 0, bars);
      k.box(vcMat(0.95), [0x9ac0d0, 0xe0b8a0, 0xb8d0a0, 0xd0c0e0, 0xe6e0d0][(i + (y > 1 ? 2 : 0)) % 5], (CAGES.x + x1) / 2, y + 0.04, zz, 0.68, 0.05, 0.84);
      const [cx, look] = [(CAGES.x + x1) / 2 + 0.05, -Math.PI / 2];
      if (y > 1) {
        if (i === 0) sittingCat(k, cx, y + 0.065, zz, look + 0.3, COATS.tuxedo, true);
        if (i === 1) rabbit(k, cx, y + 0.065, zz, look - 0.3);
        if (i === 2) sittingCat(k, cx, y + 0.065, zz, look, COATS.grey, false, 0.2);
        if (i === 3) rabbit(k, cx, y + 0.065, zz, look + 0.5, 0x9a7a5c);
      } else {
        if (i === 0) lyingDog(k, cx + 0.12, y + 0.065, zz, look, COATS.golden, 0.72);
        if (i === 2) sittingDog(k, cx, y + 0.065, zz, look, COATS.poodle, 0.7);
        if (i === 3) lyingDog(k, cx + 0.12, y + 0.065, zz, look, COATS.terrier, 0.7);
        if (i === 1) for (const [u, c] of [[-0.2, 0xb3242e], [0.05, 0x2a62c8], [0.25, 0xe0b43a]] as const) k.box(vcMat(0.9), c, cx, y + 0.12, zz + u, 0.4, 0.1 + u * 0.1, 0.2);
      }
    }
  });
  const CAGED = ['The black and white one looks at him the way a bouncer does.', 'The rabbit has seen everything. It will not say what.', 'One of the dogs wags once, asleep.'];
  let caged = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(CAGES.x - 0.9, 0, CAGES.z0 + 1.6), radius: 1.1, label: 'The other patients', hint: 'they are looking at him', say: () => CAGED[caged++ % CAGED.length] });

  // ---- his bed: round, soft, on the floor by the cages; the drip, the card with his name, nine hearts
  f.draw((k, _p, sheet) => {
    k.add(new THREE.TorusGeometry(0.42, 0.115, 10, 26).rotateX(Math.PI / 2), vcMat(1), 0x8a6a8e, BED.x, 0.13, BED.z);
    k.cyl(vcMat(1), 0xe6dcea, BED.x, 0.07, BED.z, 0.4, 0.42, 0.07, 24);
    k.add(new THREE.SphereGeometry(1, 12, 8).scale(0.2, 0.05, 0.16), vcMat(1), 0x6fa8b8, BED.x - 0.12, 0.13, BED.z - 0.16, 0.5);
    k.cyl(vcMat(0.3, 0.8), STEEL, BED.x + 0.75, 0.95, BED.z - 0.45, 0.012, 0.012, 1.8, 8);
    k.box(vcMat(0.3, 0.8), STEEL, BED.x + 0.75, 1.84, BED.z - 0.45, 0.24, 0.014, 0.014);
    for (let i = 0; i < 4; i++) k.box(vcMat(0.4, 0.5), 0x6a7277, BED.x + 0.75, 0.05, BED.z - 0.45, 0.42, 0.025, 0.03, (i * Math.PI) / 4);
    k.box(glassMat(), 0xffffff, BED.x + 0.66, 1.66, BED.z - 0.45, 0.11, 0.2, 0.05);
    k.box(vcMat(0.2), 0xf2d8a0, BED.x + 0.66, 1.62, BED.z - 0.45, 0.095, 0.11, 0.04);
    k.cyl(vcMat(0.3), 0xe8ecee, BED.x + 0.66, 1.2, BED.z - 0.44, 0.004, 0.004, 0.72, 5);
    // two bowls: water, and something brown
    for (const [u, c] of [[-0.62, 0x9cc8e0], [-0.36, 0x7a4a2a]] as const) {
      k.cyl(vcMat(0.25, 0.8), 0xc6ccd0, BED.x + u, 0.065, BED.z + 0.66, 0.1, 0.085, 0.06, 16);
      k.cyl(vcMat(0.3), c, BED.x + u, 0.092, BED.z + 0.66, 0.085, 0.085, 0.008, 16);
    }
    k.at(BED.x - 0.95, 0, BED.z - 0.75, 0.72, () => {
      k.cyl(vcMat(0.4, 0.6), 0x8c9499, 0, 0.55, 0, 0.018, 0.018, 1.1, 8);
      k.box(vcMat(0.4, 0.6), 0x6a7277, 0, 0.03, 0, 0.4, 0.04, 0.3);
      k.box(vcMat(0.5), 0x35556a, 0, 1.24, 0, 0.96, 0.36, 0.03, 0, -0.18);
      k.at(0, 1.24, 0.004, 0, () => k.add(new THREE.PlaneGeometry(0.01, 0.01), vcMat(0.9), 0xffffff));
      sheet.quad(k, art.card, 0, 1.243, 0.042, 0.92, 0.307);
    });
  });
  b.collider(BED.x + 0.62, BED.x + 0.88, BED.z - 0.58, BED.z - 0.32, 0, 1.8, true);
  b.collider(BED.x - 1.25, BED.x - 0.65, BED.z - 0.95, BED.z - 0.55, 0, 1.3, true);
  b.seat({ kind: 'chair', as: 'bed', x: BED.x, y: 0, z: BED.z, h: 0.1, yaw: BED.yaw, furniture: true, reach: 1 });

  // ---- a parrot who has been here longer than the staff
  f.draw((k) => {
    const [x, z] = [2.7, -3.35];
    k.cyl(vcMat(0.6), 0x8a5a34, x, 0.62, z, 0.02, 0.03, 1.16, 8);
    k.cyl(vcMat(0.6), 0x6a4426, x, 0.05, z, 0.22, 0.24, 0.05, 16);
    k.box(vcMat(0.6), 0x8a5a34, x, 1.2, z, 0.5, 0.03, 0.03);
    parrot(k, x - 0.05, 1.21, z, -2.6);
    k.cyl(vcMat(0.3, 0.7), 0xc6ccd0, x + 0.2, 1.24, z, 0.045, 0.035, 0.05, 12);
  });
  b.collider(2.48, 2.92, -3.55, -3.12, 0, 1.4, true);
  const POLLY = ['“HOW ARE WE FEELING TODAY.”', '“THIS MAY PINCH.”', '“THAT WILL BE TWO HUNDRED AND FIVE DOLLARS.”', '“WHO’S A GOOD BOY. NOT YOU.”'];
  let said = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(2.5, 0, -4.4), radius: 1, label: 'The parrot', hint: 'it talks', say: () => POLLY[said++ % POLLY.length] });
  const DOC = ['The vet: “You again. Good. I mean, not good.”', 'The vet: “Cigarettes, explosions, helicopters. Have you thought about a windowsill?”', 'The vet: “He is asleep, not dead. Husky. They are dramatic too.”'];
  let told = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(-2.6, 0, -6.1), radius: 1.3, label: 'The vet', hint: 'has some advice', say: () => DOC[told++ % DOC.length] });

  // ================================================================ light, the name, the way in
  for (const [x, z, c, n, y] of [[-3.8, 7, 0xffecd0, 9, h - 0.7], [4.4, 8, 0xffecd0, 9, h - 0.7], [-4.4, 0.4, 0xf4f8ff, 5, LID - 0.5], [4.9, 0.4, 0xf4f8ff, 5, LID - 0.5], [-3, -7, 0xf2f7ff, 8, LID - 0.5], [4, -7, 0xf2f7ff, 7, LID - 0.5]] as const) b.light(c, n, 13, x, y, z, 0.95);
  b.zone('Paradise Pet Hospital', x0, x1, z0, z1);

  const porch = new Kit();
  const GAP = 0.82;
  const [a, c] = [DOOR.x - DOOR.half, DOOR.x + DOOR.half];
  flat(porch, terrazzo(), [[a, DOOR.front + 0.1], [c, DOOR.front + 0.1], [c, z1 - 0.02], [a, z1 - 0.02]], 0.032, 1.4, 0xb8ab90);
  for (const s of [-1, 1]) {
    const at = DOOR.x + s * (DOOR.half + 0.06);
    b.collider(at - 0.1, at + 0.1, z1, DOOR.front + 0.05, 0, DOOR.h, true);
    porch.box(vcMat(0.5), 0x2a282a, at, DOOR.h / 2, (z1 + DOOR.front) / 2, 0.12, DOOR.h, DOOR.front - z1);
    b.collider(s > 0 ? DOOR.x + GAP : a, s > 0 ? c : DOOR.x - GAP, DOOR.front - 0.3, DOOR.front - 0.14, 0, DOOR.h, true);
    // the glass doors slid open, their black frames
    for (const [i, q] of [GAP + 0.13, GAP + 0.11].entries()) {
      const z = DOOR.front - 0.16 - i * 0.09;
      porch.box(glassMat(), 0xffffff, DOOR.x + s * q, DOOR.h / 2, z, 0.25, DOOR.h - 0.08, 0.02);
      for (const u of [-0.12, 0.12]) porch.box(vcMat(0.4), 0x1c1b1d, DOOR.x + s * q + u, DOOR.h / 2, z, 0.05, DOOR.h, 0.05);
    }
  }
  b.collider(a, c, z1, DOOR.front + 0.05, DOOR.h, DOOR.h + 0.4);
  porch.box(vcMat(0.6), 0x2a282a, DOOR.x, DOOR.h + 0.05, (z1 + DOOR.front) / 2, c - a + 0.24, 0.1, DOOR.front - z1);
  f.sheet.quad(porch, art.exit, DOOR.x, DOOR.h + 0.24, z1 - 0.03, 0.56, 0.224, Math.PI);
  usableDoor(DOOR.x, DOOR.front, 0, 1, 0, 1.4, 2.4);
  const gate: GateBox = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, height: h, doors: [{ x: DOOR.x, z: DOOR.front, nx: 0, nz: 1, half: DOOR.half }] };
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xb8a98c }));
  shade.scale.set(DOOR.half * 2, DOOR.h, 1);
  shade.position.set(DOOR.x, DOOR.h / 2, z1 + 0.04);
  shade.userData.dynamic = true; // (it comes and goes: no wall to be stopped at)
  shade.visible = false;
  b.every(() => void (shade.visible = !gateOpen(gate)));
  const way = new THREE.Group();
  way.name = 'pet-hospital/door';
  porch.flush(way);
  way.add(shade);
  b.add(way);

  lazyInterior(b, 'interior:pet-hospital', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    f.each(k, ppl);
    // the people's own animals in the waiting room
    sittingDog(k, EAST - 1.0, 0.035, 10.75, -Math.PI / 2 - 0.4, COATS.golden, 0.95);
    k.box(vcMat(0.6), 0xd8b0a0, EAST - 0.32, 0.6, 4.35, 0.32, 0.26, 0.46);
    k.box(vcMat(0.6), 0xb87a68, EAST - 0.32, 0.755, 4.35, 0.34, 0.05, 0.48);
    k.box(vcMat(0.9), 0x141416, EAST - 0.483, 0.6, 4.35, 0.004, 0.19, 0.34);
    for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.014, 8, 6), glowMat(), 0xa8d850, EAST - 0.488, 0.63, 4.35 + s * 0.035);
    k.flush(group);

    // the nine hearts on the card: the ones he has left are red
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.9).bezierCurveTo(-1.3, 0.1, -0.75, 1.05, 0, 0.42).bezierCurveTo(0.75, 1.05, 1.3, 0.1, 0, -0.9);
    const hearts = new THREE.InstancedMesh(new THREE.ShapeGeometry(heart, 8).scale(0.022, 0.022, 1), new THREE.MeshBasicMaterial(), 9);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 9; i++) hearts.setMatrixAt(i, m.makeTranslation(-0.27 + i * 0.077, 1.147, 0.056));
    const post = new THREE.Group();
    post.position.set(BED.x - 0.95, 0, BED.z - 0.75);
    post.rotation.y = 0.72;
    post.add(hearts);
    group.add(post);
    const [left, gone] = [new THREE.Color(0xd8283a), new THREE.Color(0xc9c4ba)];
    let shown = -1;

    type One = Rig & { still?: boolean; seed: number };
    const person = (seed: number, x: number, z: number, rot: number, outfit: Outfit, sits = false, y = 0) => (): One => {
      const r = Object.assign(buildHuman(seed, outfit, 'none'), { seed, still: sits }) as One;
      r.group.position.set(x, y, z);
      r.group.rotation.y = rot;
      if (sits) sitRig(r, true);
      group.add(r.group);
      return r;
    };
    const todo = [
      person(12, D.x + 0.1, D.z - 0.75, 0, 'medic'),
      person(27, -2.4, -8.15, 0, 'medic'),
      person(41, -4.7, -0.35, 0.2, 'medic'),
      person(9, EAST - 0.36, 9.6, -Math.PI / 2, 'tourist', true, 0.03),
      person(52, EAST - 0.36, 4.95, -Math.PI / 2, 'tourist', true, 0.03),
      person(33, 5.3, 1.2, Math.PI, 'tourist'),
    ];
    const rigs: One[] = [];
    return [(t, dt) => {
      if (todo.length) rigs.push(todo.shift()!());
      for (const r of rigs) if (!r.still) idleRig(r, t, r.seed, dt);
      if (shown !== chart.lives) {
        shown = chart.lives;
        for (let i = 0; i < 9; i++) hearts.setColorAt(i, i < 9 - shown ? left : gone);
        if (hearts.instanceColor) hearts.instanceColor.needsUpdate = true;
      }
    }];
  });
}

let _glass: THREE.Material | null = null;
/** Frosted glass with a light behind it. */
function mapGlass(): THREE.Material {
  return (_glass ??= vcMat(0.35));
}
