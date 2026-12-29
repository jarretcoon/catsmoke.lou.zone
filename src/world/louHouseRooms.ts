import * as THREE from 'three';
import { homeOf } from '../homes.ts';
import { HOUSE, roofAt } from '../metro/places/louHousePlan.ts';
import type { WorldBuilder } from './builder';
import './condo'; // (what is in the fridge)
import { vcMat } from './interiorKit';
import { mat } from './props';
import { kingBed, lay, roomCtx, T } from './roomKit';

// The rooms of the house in Paradise Palms (metro/places/louHouse.ts is the outside): the kitchen, the table and the fire in one long room under the beams, the hall, the bedroom, a bath in
// 1962 pink, and the room that used to be for children and is now for the cat. x: to the right of the front's middle, z: out of the front (the rooms are at z < 0), metres.
const { u0, u1, back, thick, wall: H, door, rooms } = HOUSE;
const [L, R, B, FRONT] = [u0 + thick, u1 - thick, back + thick, -thick];
const [ORANGE, TEAL, WALNUT, CREAM, PINK, STEEL] = [0xe07b39, 0x19a39a, 0x7a4c2c, 0xf4efe2, 0xe9a9b0, 0xb8bdc0];

export function buildLouHouse(b: WorldBuilder): void {
  const home = homeOf('home-paradise-palms')!;
  const c = roomCtx(b, home, H);
  const { k, matte, satin, metal, cloth, glow } = c;
  const white = mat(0xf2eee4, 0.92), stone = vcMat(0.2, 0.1), wood = vcMat(0.55);
  const wallAt = (x: number, z: number, w: number, d: number, y0 = 0, y1: number = H): void => c.side(x, z, w, d, white, y0, y1);
  const solid = (x0: number, x1: number, z0: number, z1: number, top: number, tall = false): void => void b.collider(x0, x1, z0, z1, 0, top, tall);

  // ---- the floor: cork-coloured boards, tiles in the bath
  lay(k, mat(0xb98a5c, 0.55), (L + R) / 2, (B + FRONT) / 2, R - L, FRONT - B, 0.085, 1.6);
  for (let x = L + 0.6; x < R; x += 0.6) k.box(matte, 0x9c7048, x, 0.0865, (B + FRONT) / 2, 0.008, 0.002, FRONT - B);
  b.collider(u0, u1, back, 0, -0.3, 0.08, false);
  lay(k, mat(PINK, 0.35), (rooms.left + rooms.great) / 2, (B + rooms.hall[1]) / 2, rooms.great - rooms.left, rooms.hall[1] - B, 0.09, 0.3);

  // ---- the walls between the rooms, open above them to the roof
  const cat = [rooms.left, rooms.hall[0]] as const;
  wallAt(cat[0], (FRONT - 3.2) / 2, T, 3.2 + FRONT);
  wallAt(cat[0], (-4.15 + cat[1]) / 2, T, -4.15 - cat[1]);
  wallAt(cat[0], -3.675, T, 0.95, 2.05);
  wallAt((L + cat[0]) / 2, cat[1], cat[0] - L + T, T);
  const far = rooms.hall[1];
  for (const [x0, x1] of [[L, -6.65], [-5.7, -4.65], [-3.7, rooms.great]]) wallAt((x0 + x1) / 2, far, x1 - x0, T);
  for (const x of [-6.175, -4.175]) wallAt(x, far, 0.95, T, 2.05);
  for (const x of [rooms.left, rooms.great]) wallAt(x, (far + B) / 2, T, far - B);

  // ---- the kitchen: white fronts and walnut doors under the window, the stove, the fridge, a bar with two stools
  const kz = FRONT - 0.32;
  k.box(satin, WALNUT, -0.3, 0.47, kz, 3.4, 0.78, 0.6);
  k.box(stone, CREAM, -0.3, 0.88, kz, 3.46, 0.05, 0.66);
  for (let i = 0; i < 6; i++) {
    k.box(satin, i % 2 ? 0xf7f4ec : TEAL, -1.72 + i * 0.57, 0.5, kz - 0.305, 0.53, 0.66, 0.014);
    k.box(metal, 0xd8dcde, -1.72 + i * 0.57, 0.77, kz - 0.32, 0.16, 0.014, 0.014);
  }
  k.box(metal, STEEL, -0.6, 0.9, kz, 0.62, 0.02, 0.4);
  k.cyl(metal, 0xd8dcde, -0.6, 1.05, kz + 0.18, 0.014, 0.014, 0.3, 10);
  k.cyl(metal, 0xd8dcde, -0.6, 1.2, kz + 0.09, 0.012, 0.012, 0.18, 10, 0, Math.PI / 2);
  k.box(satin, 0xf7f4ec, 1.05, 0.5, kz - 0.01, 0.62, 0.86, 0.62);
  for (let i = 0; i < 4; i++) k.cyl(matte, 0x1d1f22, 0.9 + (i % 2) * 0.3, 0.945, kz - 0.14 + Math.floor(i / 2) * 0.28, 0.09, 0.09, 0.012, 16);
  k.box(matte, 0x23262a, 1.05, 0.48, kz - 0.325, 0.44, 0.34, 0.01);
  solid(-2.05, 1.45, kz - 0.34, FRONT, 0.92);
  const fx = R - 0.36, fz = -1.5;
  k.box(satin, TEAL, fx, 0.93, fz, 0.68, 1.68, 0.76); // (round-shouldered, as they were)
  k.cyl(satin, TEAL, fx, 1.6, fz, 0.38, 0.38, 0.68, 20, 0, 0, Math.PI / 2);
  k.box(metal, 0xe0e4e6, fx - 0.36, 1.25, fz + 0.24, 0.03, 0.34, 0.03);
  k.box(metal, 0xe0e4e6, fx - 0.345, 1.62, fz, 0.01, 0.05, 0.3);
  solid(R - 0.72, R, fz - 0.4, fz + 0.4, 1.9, true);
  b.shopSpots.push({ kind: 'store', catalog: 'home-fridge', position: new THREE.Vector3(fx - 0.85, 0, fz), radius: 0.85, label: 'The fridge', hint: 'his own, and full' });
  k.box(satin, WALNUT, -0.4, 0.53, -3.1, 2.3, 0.9, 0.42);
  k.box(stone, ORANGE, -0.4, 1.0, -3.18, 2.5, 0.05, 0.66);
  solid(-1.65, 0.85, -3.5, -2.86, 1.02);
  for (const x of [-1, 0.2]) {
    k.cyl(cloth, TEAL, x, 0.72, -3.86, 0.18, 0.18, 0.07, 18);
    k.cyl(metal, 0xc9cdd0, x, 0.4, -3.86, 0.02, 0.02, 0.6, 10);
    k.cyl(metal, 0xc9cdd0, x, 0.1, -3.86, 0.18, 0.2, 0.025, 18);
    b.seat({ kind: 'stool', x, y: 0, z: -3.86, h: 0.75, yaw: 0, furniture: true, reach: 1.3 });
    k.cyl(metal, 0x2a2c30, x, 2.5, -3.18, 0.004, 0.004, 1, 5);
    k.cyl(satin, ORANGE, x, 1.95, -3.18, 0.03, 0.17, 0.2, 18);
    k.cyl(glow, 0xffe2b0, x, 1.845, -3.18, 0.14, 0.14, 0.01, 18);
  }
  // (a glass on the very edge of it)
  k.cyl(vcMat(0.1), 0xbfe0e8, 0.74, 1.09, -3.42, 0.035, 0.028, 0.12, 14);
  let glasses = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(1.15, 0, -3.75), radius: 0.7, label: 'A glass on the edge', hint: 'it is asking for it', say: () => ['He looks at it. He looks at nobody. It goes down.', 'There is another one. There is always another one.', 'Gone. It was his glass, so it does not count.', 'He owns twelve fewer glasses than on Monday.'][glasses++ % 4] });

  // ---- the table: white, on one foot, four orange shells round it, a star of bulbs over it
  k.cyl(stone, 0xf6f4ee, 0.2, 0.8, -5.5, 0.62, 0.62, 0.03, 30);
  k.cyl(satin, 0xf6f4ee, 0.2, 0.44, -5.5, 0.05, 0.09, 0.7, 16);
  k.cyl(satin, 0xf6f4ee, 0.2, 0.1, -5.5, 0.3, 0.34, 0.03, 24);
  solid(-0.15, 0.55, -5.85, -5.15, 0.8);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, [x, z] = [0.2 + Math.sin(a) * 0.98, -5.5 + Math.cos(a) * 0.98];
    k.cyl(satin, ORANGE, x, 0.52, z, 0.24, 0.17, 0.07, 18);
    k.box(satin, ORANGE, x + Math.sin(a) * 0.2, 0.74, z + Math.cos(a) * 0.2, 0.4, 0.4, 0.03, a);
    for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.cyl(metal, 0x2a2c30, x + p * 0.13, 0.29, z + q * 0.13, 0.01, 0.01, 0.42, 6);
    b.seat({ kind: 'chair', x, y: 0, z, h: 0.55, yaw: a + Math.PI, furniture: true, reach: 1.2 });
  }
  const star = [0.2, roofAt(0.2) - HOUSE.roof - 1.0, -5.5] as const;
  k.cyl(metal, 0xc9a14a, star[0], star[1] + 0.5, star[2], 0.008, 0.008, 1, 6);
  k.add(new THREE.SphereGeometry(0.07, 14, 10), metal, 0xc9a14a, ...star);
  for (let i = 0; i < 16; i++) {
    const y = 1 - (2 * (i + 0.5)) / 16, r = Math.sqrt(1 - y * y), a = i * 2.4, n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const rod = new THREE.CylinderGeometry(0.004, 0.004, 0.34, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    k.add(rod, metal, 0xc9a14a, star[0] + n.x * 0.2, star[1] + n.y * 0.2, star[2] + n.z * 0.2);
    k.add(new THREE.SphereGeometry(0.024, 8, 6), glow, 0xffe6b8, star[0] + n.x * 0.38, star[1] + n.y * 0.38, star[2] + n.z * 0.38);
  }

  // ---- the fire: orange brick to the beams, a hearth, and what burns in it
  const hz = -9.6;
  k.box(matte, 0xc47a48, R - 0.24, 1.35, hz - 0.72, 0.48, 2.55, 0.5);
  k.box(matte, 0xc47a48, R - 0.24, 1.35, hz + 0.72, 0.48, 2.55, 0.5);
  k.box(matte, 0xc47a48, R - 0.24, 1.75, hz, 0.48, 1.75, 0.94);
  k.box(matte, 0x1b1614, R - 0.03, 0.55, hz, 0.05, 0.9, 0.94);
  k.box(stone, 0xcfc7b6, R - 0.55, 0.2, hz, 1.1, 0.24, 2.1);
  for (let y = 0.24; y < 2.6; y += 0.16) for (const s of [-1, 1]) k.box(matte, 0xdcb491, R - 0.481, y, hz + s * 0.72, 0.004, 0.012, 0.5);
  solid(R - 1.1, R, hz - 1.05, hz + 1.05, 0.32);
  solid(R - 0.48, R, hz - 0.97, hz + 0.97, 2.6, true);
  for (let i = 0; i < 3; i++) k.cyl(matte, 0x4a3324, R - 0.24, 0.38 + (i === 2 ? 0.1 : 0), hz - 0.12 + i * 0.12 - (i === 2 ? 0.12 : 0), 0.05, 0.05, 0.6, 9, 0, Math.PI / 2);
  const tongue = new THREE.LatheGeometry([[0.004, 0], [0.05, 0.05], [0.062, 0.12], [0.05, 0.21], [0.026, 0.32], [0.001, 0.44]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const flames = Array.from({ length: 11 }, (_, i) => {
    const o = new THREE.Mesh(tongue, new THREE.MeshBasicMaterial({ color: [0xff7a14, 0xffb53c, 0xff5a0a, 0xffd978][i % 4], transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    o.position.set(R - 0.24 + ((i * 7) % 5 - 2) * 0.035, 0.4, hz - 0.27 + i * 0.054);
    o.userData.tall = 0.55 + 0.55 * Math.sin((Math.PI * (i + 0.5)) / 11) + ((i * 5) % 3) * 0.1;
    b.root.add(o);
    return o;
  });
  const warm = b.light(0xff9a4a, 2.2, 6, R - 1.4, 0.9, hz);
  b.updaters.push((t: number) => {
    flames.forEach((o, i) => o.scale.set(1.1, o.userData.tall * (0.85 + 0.22 * Math.sin(t * (5 + (i % 4)) + i * 2) + 0.12 * Math.sin(t * 15 + i * 3)), 1.1));
    if (warm) warm.intensity = 2 + 0.35 * Math.sin(t * 9) + 0.2 * Math.sin(t * 23);
  });
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(R - 1.5, 0, hz), radius: 0.9, label: 'The fire', hint: 'warm side, other side', say: () => 'He turns over every ten minutes, like something being cooked with care.' });

  // ---- the sofa that looks at it, its table, a rug, the records, the tree by the glass
  const sx = rooms.great + 0.55, sz = -9.3;
  k.box(cloth, 0xd9d0bd, -0.2, 0.093, sz - 0.1, 3, 0.012, 2.9);
  for (let i = 0; i < 5; i++) k.box(cloth, [TEAL, ORANGE, 0xe0b53c, TEAL, ORANGE][i], -1.3 + i * 0.55, 0.101, sz - 1 + (i % 3) * 0.75, 0.42, 0.006, 0.42, 0.78);
  k.box(cloth, TEAL, sx, 0.42, sz, 0.82, 0.2, 2.3);
  k.box(cloth, TEAL, sx - 0.33, 0.7, sz, 0.18, 0.46, 2.3);
  for (const s of [-1, 1]) k.box(satin, WALNUT, sx, 0.52, sz + s * 1.18, 0.8, 0.08, 0.07);
  for (const [p, q] of [[-0.3, -1], [0.34, -1], [-0.3, 1], [0.34, 1]]) k.cyl(satin, WALNUT, sx + p, 0.2, sz + q * 1.05, 0.025, 0.015, 0.24, 8);
  for (const s of [-1, 1]) k.box(cloth, s < 0 ? ORANGE : 0xe0b53c, sx - 0.14, 0.66, sz + s * 0.85, 0.14, 0.36, 0.36, 0, 0, -0.25);
  solid(sx - 0.42, sx + 0.42, sz - 1.2, sz + 1.2, 0.54);
  b.seat({ kind: 'bench', as: 'bed', x: sx + 0.08, y: 0, z: sz, h: 0.54, yaw: Math.PI / 2, furniture: true, reach: 1.5 });
  k.cyl(wood, WALNUT, -0.75, 0.48, sz + 0.25, 0.42, 0.42, 0.035, 26);
  k.cyl(wood, WALNUT, -0.62, 0.48, sz - 0.3, 0.32, 0.32, 0.034, 24);
  for (const [x, z] of [[-0.95, 0.4], [-0.5, 0.4], [-0.6, -0.45]]) k.cyl(satin, WALNUT, x, 0.27, sz + z, 0.022, 0.014, 0.38, 8);
  solid(-1.1, -0.4, sz - 0.55, sz + 0.6, 0.5);
  const rx = R - 0.24, rz = -7.4;
  k.box(satin, WALNUT, rx, 0.5, rz, 0.44, 0.5, 1.5);
  for (const s of [-1, 1]) k.box(cloth, 0xcdbb94, rx - 0.225, 0.5, rz + s * 0.5, 0.01, 0.4, 0.42);
  k.cyl(matte, 0x17181b, rx, 0.765, rz, 0.15, 0.15, 0.01, 26);
  k.cyl(satin, ORANGE, rx, 0.772, rz, 0.05, 0.05, 0.006, 16);
  k.box(metal, 0xc9cdd0, rx + 0.02, 0.8, rz - 0.17, 0.2, 0.012, 0.014, 0.6);
  solid(rx - 0.24, R, rz - 0.76, rz + 0.76, 0.76);
  let song = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(rx - 0.75, 0, rz), radius: 0.8, label: 'The record player', hint: 'side one, a little scratched', say: () => ['Lounge music. The needle hops where a claw once went.', 'Side two is mostly applause. He bows.', 'A brass band, slower than it was meant to be.'][song++ % 3] });

  // ---- the bedroom
  kingBed({ ...c, x0: L }, -8.9);
  k.box(satin, WALNUT, rooms.left - 0.36, 0.5, -10, 0.46, 0.84, 1.5);
  for (let i = 0; i < 6; i++) k.box(metal, 0xc9a14a, rooms.left - 0.6, 0.3 + Math.floor(i / 2) * 0.26, -10.35 + (i % 2) * 0.7, 0.014, 0.02, 0.14);
  solid(rooms.left - 0.6, rooms.left - 0.08, -10.76, -9.24, 0.92);
  k.cyl(metal, 0xc9a14a, rooms.left - 0.1, 1.65, -10, 0.13, 0.13, 0.02, 22, 0, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) k.box(metal, i % 2 ? WALNUT : 0xc9a14a, rooms.left - 0.1, 1.65 + Math.cos(i * 0.5236) * 0.3, -10 + Math.sin(i * 0.5236) * 0.3, 0.014, 0.02, 0.24, 0, Math.PI / 2 - i * 0.5236);

  // ---- the bath, all of it pink; his box
  const bx = (rooms.left + rooms.great) / 2;
  k.box(satin, PINK, bx, 0.36, B + 0.42, 2.1, 0.52, 0.8);
  k.box(satin, 0xffffff, bx, 0.6, B + 0.42, 1.86, 0.05, 0.58);
  solid(rooms.left, rooms.great, B, B + 0.84, 0.64);
  k.box(satin, WALNUT, rooms.great - 0.34, 0.48, -9, 0.5, 0.78, 1.3);
  k.box(stone, PINK, rooms.great - 0.35, 0.89, -9, 0.56, 0.05, 1.36);
  k.cyl(satin, 0xffffff, rooms.great - 0.36, 0.92, -9, 0.2, 0.17, 0.02, 24);
  k.box(vcMat(0.05, 0.9), 0xcfdde2, rooms.great - 0.08, 1.55, -9, 0.02, 0.8, 1.1);
  solid(rooms.great - 0.64, rooms.great - 0.07, -9.68, -8.32, 0.92);
  k.cyl(satin, PINK, rooms.left + 0.52, 0.27, -9.1, 0.2, 0.13, 0.36, 24);
  k.box(satin, PINK, rooms.left + 0.32, 0.3, -9.1, 0.4, 0.3, 0.24);
  k.cyl(satin, 0xffffff, rooms.left + 0.53, 0.465, -9.1, 0.215, 0.215, 0.03, 26);
  k.box(satin, 0xffffff, rooms.left + 0.3, 0.75, -9.1, 0.035, 0.4, 0.4, 0, 0, 0.12);
  k.box(satin, PINK, rooms.left + 0.18, 0.68, -9.1, 0.19, 0.42, 0.46);
  k.box(satin, PINK, rooms.left + 0.18, 0.905, -9.1, 0.22, 0.03, 0.5);
  k.box(metal, 0xd8dcde, rooms.left + 0.285, 0.82, -9.26, 0.02, 0.025, 0.08);
  k.cyl(matte, 0xffffff, rooms.left + 0.13, 0.75, -8.6, 0.055, 0.055, 0.11, 16, 0, Math.PI / 2);
  // tiles to the shoulder with a black line over them, white joints in the floor
  for (const [x, w, z, d] of [[rooms.left + 0.075, 0.012, (B + rooms.hall[1]) / 2, rooms.hall[1] - B], [rooms.great - 0.075, 0.012, (B + rooms.hall[1]) / 2, rooms.hall[1] - B], [bx, rooms.great - rooms.left, B + 0.006, 0.012]] as const) {
    k.box(satin, PINK, x, 0.72, z, w, 1.26, d);
    k.box(satin, 0x1d1b1e, x, 1.37, z, w + 0.006, 0.04, d + (w > 0.1 ? 0.006 : 0));
  }
  for (let x = rooms.left + 0.3; x < rooms.great; x += 0.3) k.box(matte, 0xf8e4e6, x, 0.0915, (B + rooms.hall[1]) / 2, 0.01, 0.002, rooms.hall[1] - B);
  for (let z = B + 0.3; z < rooms.hall[1]; z += 0.3) k.box(matte, 0xf8e4e6, bx, 0.0916, z, rooms.great - rooms.left, 0.002, 0.01);
  // the taps, a curtain half drawn, two towels, a mat
  for (const [x, y, z] of [[rooms.great - 0.14, 1.02, -9], [rooms.left + 0.35, 0.78, B + 0.42]] as const) k.cyl(metal, 0xd8dcde, x, y, z, 0.014, 0.014, 0.24, 10);
  k.cyl(metal, 0xd8dcde, rooms.great - 0.22, 1.13, -9, 0.012, 0.012, 0.17, 10, 0, 0, Math.PI / 2);
  k.cyl(metal, 0xd8dcde, bx, 2.05, B + 0.8, 0.012, 0.012, rooms.great - rooms.left, 8, 0, 0, Math.PI / 2);
  for (let i = 0; i < 14; i++) k.box(cloth, i % 4 === 1 ? TEAL : 0xf8f4ea, rooms.great - 0.12 - i * 0.075, 1.3, B + 0.8 + (i % 2 ? 0.035 : -0.035), 0.09, 1.48, 0.012, i % 2 ? 0.65 : -0.65);
  for (const [z, colour] of [[-7.6, TEAL], [-8.0, 0xffffff]] as const) k.box(cloth, colour, rooms.great - 0.12, 1.12, z, 0.03, 0.62, 0.34);
  k.cyl(metal, 0xd8dcde, rooms.great - 0.12, 1.44, -7.8, 0.012, 0.012, 0.9, 8, 0, Math.PI / 2);
  k.box(cloth, 0xffffff, bx, 0.1, B + 1.15, 0.9, 0.018, 0.5);
  solid(rooms.left + 0.07, rooms.left + 0.72, -9.32, -8.88, 0.5);
  k.box(satin, 0x8a9aa4, rooms.left + 0.5, 0.18, -7.2, 0.62, 0.18, 0.46);
  k.box(matte, 0xd8d0c0, rooms.left + 0.5, 0.255, -7.2, 0.55, 0.04, 0.39);
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(rooms.left + 1.25, 0, -7.25), radius: 0.65, label: 'His box', hint: 'a moment, please', say: () => 'There is a whole desert behind the wall, and he still prefers this one.' });

  // ---- the cat's room: a tower to the beams, shelves up the wall, boxes, a tunnel, a ball of wool
  const tower = (x: number, z: number, plates: readonly (readonly [number, number, number, number])[], top: number): void => {
    k.cyl(cloth, 0xb99a6b, x, top / 2 + 0.08, z, 0.055, 0.055, top, 14);
    for (let y = 0.2; y < top; y += 0.05) k.cyl(cloth, 0xa98a5c, x, y, z, 0.058, 0.058, 0.012, 14);
    k.box(cloth, 0x8d9aa2, x, 0.11, z, 0.72, 0.06, 0.72);
    for (const [dx, y, dz, r] of plates) {
      k.cyl(cloth, 0xb8c4c9, x + dx, y, z + dz, r, r, 0.06, 22);
      solid(x + dx - r, x + dx + r, z + dz - r, z + dz + r, 0);
      b.collider(x + dx - r * 0.85, x + dx + r * 0.85, z + dz - r * 0.85, z + dz + r * 0.85, y - 0.03, y + 0.03, false);
    }
    solid(x - 0.07, x + 0.07, z - 0.07, z + 0.07, top);
  };
  tower(L + 0.6, -0.95, [[0.3, 0.55, 0.05, 0.27], [-0.12, 0.98, -0.2, 0.26], [0.22, 1.42, 0.12, 0.27], [0, 1.85, 0, 0.3]], 1.85);
  b.seat({ kind: 'bench', as: 'bed', x: L + 0.6, y: 0, z: -0.95, h: 1.88, yaw: Math.PI / 2, furniture: true, reach: 1.7 });
  for (let i = 0; i < 4; i++) {
    const [x, y] = [L + 1.7 + i * 0.72, 0.5 + i * 0.34];
    k.box(wood, WALNUT, x, y, rooms.hall[0] + 0.24, 0.5, 0.035, 0.32);
    b.collider(x - 0.25, x + 0.25, rooms.hall[0] + 0.07, rooms.hall[0] + 0.4, y - 0.02, y + 0.02, false);
  }
  for (const [x, z, s, yaw] of [[-6.1, -1.0, 0.5, 0.2], [-6.75, -0.8, 0.36, -0.4], [-6.2, -1.62, 0.32, 0.9]] as const) {
    for (const [dx, dz, w, d] of [[-s / 2, 0, 0.012, s], [s / 2, 0, 0.012, s], [0, -s / 2, s, 0.012], [0, s / 2, s, 0.012]]) k.box(matte, 0xb98d5a, x + dx * Math.cos(yaw) + dz * Math.sin(yaw), 0.09 + s * 0.32, z - dx * Math.sin(yaw) + dz * Math.cos(yaw), w, s * 0.62, d, yaw);
    k.box(matte, 0xa57b4b, x, 0.1, z, s, 0.012, s, yaw);
  }
  b.seat({ kind: 'bench', as: 'bed', x: -6.1, y: 0, z: -1.0, h: 0.12, yaw: 0, furniture: true, reach: 1.1 });
  k.add(new THREE.SphereGeometry(0.11, 16, 12), cloth, 0xc8374a, -7.6, 0.19, -2.7);
  for (let i = 0; i < 6; i++) k.add(new THREE.TorusGeometry(0.111, 0.004, 5, 24), cloth, 0xe05a6a, -7.6, 0.19, -2.7, i * 0.6, i * 0.9);
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(-7.52 + i * 0.13, 0.095, -2.68 + Math.sin(i * 1.2) * 0.17))), 60, 0.005, 5), cloth, 0xc8374a);
  for (let i = 0; i < 7; i++) k.add(new THREE.TorusGeometry(0.2, 0.012, 6, 22), satin, i % 2 ? TEAL : ORANGE, -9 + i * 0.2, 0.29, -3.5, Math.PI / 2);
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(-7.6, 0, -2.3), radius: 0.75, label: 'A ball of wool', hint: 'it moved first', say: () => 'He has it. He has it. It has him.' });

  // ---- a mat, his bowls, coats on the hooks; the light
  k.box(cloth, 0x5a4a3a, door.u, 0.093, FRONT - 0.5, 0.95, 0.014, 0.55);
  k.box(cloth, 0x5a6a78, rooms.great + 0.28, 0.093, -5.4, 0.36, 0.012, 0.62);
  for (const s of [-1, 1]) {
    k.cyl(metal, 0xc8ccd0, rooms.great + 0.28, 0.125, -5.4 + s * 0.15, 0.1, 0.12, 0.06, 20);
    k.cyl(matte, s < 0 ? 0x7a4a2a : 0x9cc4d8, rooms.great + 0.28, 0.156, -5.4 + s * 0.15, 0.085, 0.085, 0.004, 18);
  }
  for (const [x, y, z, power, far2] of [[-0.3, 2, -2, 2.2, 7], [-0.4, 2.2, -6.6, 2.2, 8], [-4.2, 2.1, -2.6, 1.6, 5], [-7.7, 2.1, -2.3, 2, 6], [-4.2, 2, -8.3, 1.6, 5], [-7.4, 2.1, -5.5, 1.3, 4]] as const) b.light(0xffe2b8, power, far2, x, y, z);
  for (const [x, z] of [[-4.2, -2.6], [-7.7, -2.3], [-4.2, -8.3], [-7.4, -5.5]]) {
    const y = roofAt(x) - HOUSE.roof;
    k.cyl(glow, 0xffe9c4, x, y - 0.32, z, 0.16, 0.16, 0.18, 18);
    k.cyl(metal, 0x2a2c30, x, y - 0.12, z, 0.008, 0.008, 0.24, 6);
  }
  k.flush(b.root);
}
