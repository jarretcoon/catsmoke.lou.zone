import * as THREE from 'three';
import { bottle } from './barBottles';
import type { WorldBuilder } from './builder';
import { Kit, glowMat, vcMat } from './interiorKit';
import { LINQ_ATLAS, LINQ_ATLAS_H, linqRect, linqTex } from './linqAtlas';
import { lazyInterior, mapGlow, uvTo } from './themedKit';

/*
 * Brooklyn Bowl as a walk-in (north-b, slice 3): the white-and-graphite box behind the striped drum is now a
 * hollow room with a real doorway under the red portal. Inside: the stage under the BROOKLYN BOWL badge with
 * its drum kit, speaker stacks and truss lights, a dance floor with a mirror ball, a bar with a lit back-bar,
 * and a bank of three bowling lanes (maple boards, gutters, ten pins each, masking units over the pins).
 * The real 32 lanes are upstairs; this ground floor is the music hall, so the lane bank is the sample.
 * The dressing is built when the cat comes within 80 m and drawn only while he is inside or looking in.
 */

const X0 = 114; // the box behind the drum
const X1 = 124;
const ZF = -97; // the promenade-side (front) face
const ZB = -88.15; // the Flamingo's north wall stands at -88.1, right behind the Bowl
const H = 12;
const CEIL = 5.4;
const DOOR = { x: 118.6, half: 1.2, h: 4.2 };

const M = () => vcMat(0.8);
const MET = () => vcMat(0.4, 0.6);

/** The hollow shell: front wall with the doorway, back and side walls, the roof. Returns nothing; colliders too. */
export function bowlShell(b: WorldBuilder, k: Kit, wall: THREE.Material): void {
  const T = 0.3;
  const dl = DOOR.x - DOOR.half;
  const dr = DOOR.x + DOOR.half;
  const body = 0xe8e6e0;
  // front: left of the door (mostly behind the drum), right of the door, and the header over it
  k.box(wall, body, (X0 + dl) / 2, H / 2, ZF + T / 2, dl - X0, H, T);
  k.box(wall, body, (dr + X1) / 2, H / 2, ZF + T / 2, X1 - dr, H, T);
  k.box(wall, body, DOOR.x, (DOOR.h + H) / 2, ZF + T / 2, dr - dl, H - DOOR.h, T);
  // back and sides
  k.box(wall, body, (X0 + X1) / 2, H / 2, ZB - T / 2, X1 - X0, H, T);
  k.box(wall, body, X0 + T / 2, H / 2, (ZF + ZB) / 2, T, H, ZB - ZF);
  k.box(wall, body, X1 - T / 2, H / 2, (ZF + ZB) / 2, T, H, ZB - ZF);
  // the roof over the room and the floor above it (the upstairs lanes are not open)
  k.box(wall, 0xd8d6d0, (X0 + X1) / 2, H + 0.05, (ZF + ZB) / 2, X1 - X0, 0.1, ZB - ZF);
  // colliders: walls with the door gap, and a solid block above the ceiling
  b.collider(X0, dl, ZF, ZF + T, 0, H, true);
  b.collider(dr, X1, ZF, ZF + T, 0, H, true);
  b.collider(dl, dr, ZF, ZF + T, DOOR.h, H, true);
  b.collider(X0, X1, ZB - T, ZB, 0, H, true);
  b.collider(X0, X0 + T, ZF, ZB, 0, H, true);
  b.collider(X1 - T, X1, ZF, ZB, 0, H, true);
  b.collider(X0, X1, ZF, ZB, CEIL, H, true);
}

function lanes(k: Kit, lx: number[]): void {
  const zFoul = -93.4;
  const zPins = -90.0; // the head pin; rows go south (+z)
  const wood = M();
  for (const x of lx) {
    // approach and lane boards
    k.box(wood, 0xc89048, x, 0.045, (-94.8 + zFoul) / 2, 1.05, 0.03, zFoul + 94.8);
    k.box(wood, 0xe2b46a, x, 0.06, (zFoul + -88.6) / 2, 1.05, 0.04, -88.6 - zFoul);
    for (const s of [-1, 1]) k.box(wood, 0x1c1c22, x + s * 0.64, 0.03, (zFoul + -88.6) / 2, 0.22, 0.05, -88.6 - zFoul);
    k.box(glowMat(), 0xd62a2a, x, 0.085, zFoul, 1.05, 0.01, 0.06); // the foul line
    for (let i = 0; i < 5; i++) k.box(wood, 0x3a2a1a, x + (i - 2) * 0.2, 0.085, -92.6, 0.05, 0.01, 0.05); // approach dots
    for (let i = 0; i < 7; i++) k.add(new THREE.ConeGeometry(0.05, 0.16, 3), wood, 0x3a2a1a, x + (i - 3) * 0.14, 0.09, -91.2 + Math.abs(i - 3) * 0.22, 0, Math.PI / 2, 0);
    // ten pins in a triangle
    for (let r = 0; r < 4; r++) {
      for (let j = 0; j <= r; j++) {
        const px = x + (j - r / 2) * 0.3;
        const pz = zPins + r * 0.26;
        k.cyl(M(), 0xf4f4f0, px, 0.17, pz, 0.05, 0.075, 0.34, 8);
        k.add(new THREE.SphereGeometry(0.052, 7, 5), M(), 0xf4f4f0, px, 0.4, pz);
        k.cyl(M(), 0xd62a2a, px, 0.31, pz, 0.058, 0.058, 0.03, 8);
      }
    }
    // the pin deck's back curtain and the masking unit that lights up above it
    k.box(M(), 0x1a1a22, x, 0.8, -88.75, 1.4, 1.6, 0.3);
    k.box(glowMat(), 0x6a2a8a, x, 3.2, -88.62, 1.4, 1.2, 0.12);
    k.box(glowMat(), 0xff4aa8, x, 3.2, -88.55, 1.1, 0.14, 0.02);
    k.box(glowMat(), 0x35e0ff, x, 2.85, -88.55, 0.8, 0.1, 0.02);
    // the scoring screen hung over the approach
    k.box(M(), 0x101018, x, 2.9, -94.9, 0.9, 0.55, 0.06);
    k.box(glowMat(), 0x4ac8ff, x, 2.9, -94.86, 0.8, 0.45, 0.02);
    k.cyl(MET(), 0x555a62, x, 4.15, -94.9, 0.02, 0.02, 2.5, 5);
  }
}

function stage(k: Kit): void {
  const x0 = 114.5;
  const x1 = 118.7;
  const cx = (x0 + x1) / 2;
  const z0 = -91.9;
  const z1 = -88.5;
  k.box(M(), 0x4a3020, cx, 0.35, (z0 + z1) / 2, x1 - x0, 0.7, z1 - z0);
  k.box(M(), 0x7a5a3a, cx, 0.71, (z0 + z1) / 2, x1 - x0 - 0.2, 0.03, z1 - z0 - 0.2);
  k.box(glowMat(), 0xff3aa8, cx, 0.62, z0 + 0.03, x1 - x0, 0.1, 0.05); // the pink edge light
  // the drum kit: kick, two toms, a snare and cymbals on stands
  const dx = cx;
  const dz = -89.9;
  k.cyl(M(), 0xb02020, dx, 1.0, dz, 0.3, 0.3, 0.3, 14, 0, Math.PI / 2);
  for (const s of [-1, 1]) k.cyl(M(), 0xb02020, dx + s * 0.28, 1.4, dz - 0.06, 0.14, 0.14, 0.14, 12);
  k.cyl(M(), 0xe8e8e8, dx - 0.6, 0.95, dz - 0.5, 0.16, 0.16, 0.12, 12);
  for (const [ox, oy, oz] of [[-0.55, 1.65, 0.1], [0.55, 1.6, 0.05], [0.95, 1.1, -0.5]] as const) {
    k.cyl(MET(), 0xc8a030, dx + ox, oy, dz + oz, 0.2, 0.2, 0.015, 14);
    k.cyl(MET(), 0x666a72, dx + ox, oy / 2, dz + oz, 0.01, 0.01, oy, 4);
  }
  k.cyl(M(), 0x222226, dx, 0.88, dz - 0.9, 0.17, 0.17, 0.08, 10); // the stool
  // mic stands up front, speaker stacks at the wings, amps
  for (const mx of [cx - 1.0, cx + 0.7]) {
    k.cyl(MET(), 0x333338, mx, 0.85 + 0.35, z0 + 0.5, 0.012, 0.012, 1.0, 4);
    k.add(new THREE.SphereGeometry(0.04, 6, 5), MET(), 0x888a90, mx, 1.4, z0 + 0.5);
  }
  for (const wx of [x0 + 0.45, x1 - 0.45]) {
    k.box(M(), 0x141418, wx, 1.4, z1 - 0.7, 0.8, 1.4, 0.6);
    k.box(M(), 0x141418, wx, 2.5, z1 - 0.7, 0.8, 0.8, 0.6);
    k.cyl(MET(), 0x2a2a30, wx, 1.3, z1 - 0.38, 0.22, 0.22, 0.04, 14, 0, Math.PI / 2);
    k.cyl(MET(), 0x2a2a30, wx, 2.5, z1 - 0.38, 0.17, 0.17, 0.04, 14, 0, Math.PI / 2);
  }
  // the truss and its coloured lights
  k.box(M(), 0x2a2d34, cx, 4.5, (z0 + z1) / 2, x1 - x0, 0.14, 0.14);
  for (const s of [-1, 1]) k.box(M(), 0x2a2d34, s > 0 ? x1 - 0.1 : x0 + 0.1, 3.0, (z0 + z1) / 2, 0.12, 3.0, 0.12);
  const cols = [0xff2a7a, 0x35e0ff, 0xffd24d, 0xaa4aff, 0xff2a7a];
  for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.13, 0.28, 8), glowMat(), cols[i], x0 + 0.5 + i * ((x1 - x0 - 1) / 4), 4.3, (z0 + z1) / 2, 0, Math.PI, 0);
}

function bar(k: Kit): void {
  const x0 = 120.6;
  const x1 = 123.5;
  const cx = (x0 + x1) / 2;
  k.box(M(), 0x1a1620, cx, 0.55, -95.4, x1 - x0, 1.1, 0.7);
  k.box(M(), 0x8a5a2a, cx, 1.12, -95.4, x1 - x0 + 0.1, 0.06, 0.85);
  k.box(glowMat(), 0xff3aa8, cx, 0.25, -95.04, x1 - x0, 0.06, 0.02);
  // the back bar: three lit shelves of bottles on the front wall
  const glass = [0x2a8a3a, 0xc8801a, 0xd8d8e0, 0x7a2a8a, 0xb02a2a, 0x2a5ac8];
  for (let r = 0; r < 3; r++) {
    k.box(glowMat(), 0xd8b070, cx, 1.35 + r * 0.55, -96.55, x1 - x0, 0.04, 0.2);
    for (let i = 0; i < 14; i++) bottle(k, glass[(i + r * 2) % glass.length], x0 + 0.12 + i * ((x1 - x0 - 0.24) / 13), 1.53 + r * 0.55, -96.55, 0.3);
  }
  k.box(glowMat(), 0xffd8a0, cx, 3.1, -96.62, x1 - x0, 0.1, 0.02);
  for (let i = 0; i < 4; i++) {
    const sx = x0 + 0.45 + i * 0.85;
    k.cyl(M(), 0x222226, sx, 0.7, -94.65, 0.17, 0.17, 0.07, 10);
    k.cyl(MET(), 0x777a82, sx, 0.34, -94.65, 0.025, 0.025, 0.68, 5);
  }
}

export function brooklynBowlInterior(b: WorldBuilder): void {
  const minX = X0 + 0.3;
  const maxX = X1 - 0.3;
  const minZ = ZF + 0.3;
  const maxZ = ZB - 0.3;
  const lx = [119.7, 121.3, 122.9];
  // the lane bank, the stage and the bar can't be walked onto
  b.collider(118.95, maxX, -93.4, maxZ, 0, 1.0, true);
  b.collider(114.5, 118.7, -91.9, maxZ, 0, 1.0, true);
  b.collider(120.5, maxX, -95.75, -95.05, 0, 1.2, true);
  // a lane to rent: the bowling shop spot at the foul line
  b.shopSpots.push({ kind: 'bowling', position: new THREE.Vector3(120.0, 0, -94.6), radius: 2.2, label: 'Brooklyn Bowl', hint: 'bowl a frame ($8, strike pays $40)' });
  lazyInterior(b, 'interior:brooklyn-bowl', { minX, maxX, minZ, maxZ, height: CEIL, doors: [{ x: DOOR.x, z: ZF, nx: 0, nz: -1, half: DOOR.half }] }, (group) => {
    const k = new Kit();
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    // the lit shell: dark purple walls, a black-and-pink floor, a ceiling with pink neon coves
    k.box(glowMat(), 0x2a2040, cx, 0.03, cz, maxX - minX, 0.04, maxZ - minZ);
    // the dance floor in front of the stage: lit tiles, a pink-and-blue checker
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) k.box(glowMat(), (i + j) % 2 ? 0x5a2a8a : 0x1a4a8a, 114.9 + i * 0.58, 0.06, -94.3 + j * 0.58, 0.54, 0.02, 0.54);
    k.box(glowMat(), 0x3a2a4c, cx, CEIL, cz, maxX - minX, 0.06, maxZ - minZ);
    k.box(glowMat(), 0x5a3078, (DOOR.x + DOOR.half + maxX) / 2, CEIL / 2, minZ + 0.02, maxX - (DOOR.x + DOOR.half), CEIL, 0.04);
    k.box(glowMat(), 0x5a3078, cx, CEIL / 2, maxZ - 0.02, maxX - minX, CEIL, 0.04);
    k.box(glowMat(), 0x5a3078, minX + 0.02, CEIL / 2, cz, 0.04, CEIL, maxZ - minZ);
    k.box(glowMat(), 0x5a3078, maxX - 0.02, CEIL / 2, cz, 0.04, CEIL, maxZ - minZ);
    for (const z of [minZ + 0.2, maxZ - 0.2]) k.box(glowMat(), 0xff3aa8, cx, CEIL - 0.06, z, maxX - minX, 0.06, 0.08);
    for (const x of [minX + 0.2, maxX - 0.2]) k.box(glowMat(), 0x35e0ff, x, CEIL - 0.06, cz, 0.08, 0.06, maxZ - minZ);
    // the BROOKLYN BOWL badge over the stage on the back wall
    const g = new THREE.PlaneGeometry(3.6, 1.8);
    uvTo(g, linqRect('brooklyn-bowl'), [LINQ_ATLAS, LINQ_ATLAS_H]);
    k.add(g, mapGlow(linqTex()), 0xd0d0d0, 116.6, 3.3, maxZ - 0.05, Math.PI);
    lanes(k, lx);
    stage(k);
    bar(k);
    // a mirror ball over the dance floor, two high-top tables, a few light cans
    k.cyl(MET(), 0x888a90, 116.6, 5.0, -92.7, 0.01, 0.01, 0.8, 4);
    k.add(new THREE.SphereGeometry(0.34, 10, 8), MET(), 0xe6e8f0, 116.6, 4.5, -92.7);
    for (const [tx, tz] of [[115.6, -94.6], [117.0, -93.7]] as const) {
      k.cyl(M(), 0x2a2a30, tx, 0.55, tz, 0.03, 0.03, 1.1, 6);
      k.cyl(M(), 0xff4aa8, tx, 1.1, tz, 0.4, 0.4, 0.05, 14);
      for (const a of [0.8, 2.4, 4.0, 5.5]) k.cyl(M(), 0x222226, tx + Math.cos(a) * 0.6, 0.38, tz + Math.sin(a) * 0.6, 0.14, 0.14, 0.05, 8);
    }
    for (const [cx2, cz2] of [[119, -95.6], [121, -92.2], [118, -90], [123, -90], [116, -95], [122, -95.4]] as const) k.can(cx2, CEIL - 0.08, cz2);
    k.flush(group);
    return [];
  });
}
