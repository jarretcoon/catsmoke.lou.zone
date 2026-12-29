import * as THREE from 'three';
import type { HotelRoom } from '../hotelRooms.ts';
import type { WorldBuilder } from './builder';
import { glowMat, Kit, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import { mat } from './props';
import { canvasTex, fitText, mapGlow, mapLit } from './themedKit';

/** What the rooms Lou sleeps in have in common, in a room's own numbers (hotelRoom.ts, condo.ts): the bed, the bathroom, the door, the pictures. */
export const T = 0.14;
export const WHITE = 0xf4f1ea;
export const DARK = 0x1c1a1c;
export interface RoomCtx {
  b: WorldBuilder;
  k: Kit;
  r: HotelRoom;
  x0: number;
  x1: number;
  back: number;
  H: number;
  wall: THREE.Material;
  matte: THREE.Material;
  satin: THREE.Material;
  metal: THREE.Material;
  cloth: THREE.Material;
  glow: THREE.Material;
  /** A wall: its middle, how wide and how thick, from what height to what. */
  side: (x: number, z: number, w: number, d: number, m?: THREE.Material, y0?: number, y1?: number) => void;
}
export function roomCtx(b: WorldBuilder, r: HotelRoom, H: number): RoomCtx {
  const wall = mat(r.look.wall, 0.9);
  return {
    b, k: new Kit(), r, x0: -r.w / 2, x1: r.w / 2, back: -r.d, H, wall, matte: vcMat(0.8), satin: vcMat(0.35), metal: vcMat(0.28, 0.75), cloth: vcMat(0.95), glow: glowMat(),
    side: (x, z, w, d, m = wall, y0 = 0, y1 = H) => void b.box(x, y0, z, w, y1 - y0, d, m, true, false),
  };
}

export const rug = (r: HotelRoom): THREE.MeshStandardMaterial =>
  carpet(`room-${r.id}`, r.look.carpet, (ctx, S, wrap) => {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 26; i++) wrap((i * 197) % S, (i * 131) % S, 90, (x, y) => {
      ctx.strokeStyle = r.look.weave;
      ctx.lineWidth = 2 + (i % 3) * 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 24 + (i % 5) * 11, 12 + (i % 4) * 8, i * 0.7, 0, Math.PI * (1.1 + (i % 3) * 0.3));
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  });

/** The picture over the bed, and what is on the television. */
export const art = (r: HotelRoom): THREE.Material =>
  mapLit(canvasTex(512, 256, (g, w, h) => {
    const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
    g.fillStyle = hex(r.look.wall);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = [hex(r.look.runner), r.look.weave, hex(r.look.accent), hex(r.look.metal)][i % 4];
      g.globalAlpha = 0.82;
      g.beginPath();
      g.ellipse((i * 137 + 60) % w, 60 + ((i * 71) % 140), 34 + (i % 4) * 22, 30 + (i % 3) * 20, i, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // a cat, if one looks for it
    g.fillStyle = '#15151a';
    g.beginPath();
    g.ellipse(392, 196, 40, 34, 0, 0, Math.PI * 2);
    g.ellipse(392, 146, 23, 21, 0, 0, Math.PI * 2);
    g.moveTo(371, 140);
    g.lineTo(375, 112);
    g.lineTo(390, 128);
    g.moveTo(413, 140);
    g.lineTo(409, 112);
    g.lineTo(394, 128);
    g.fill();
  }), 0.6);
export const channel = (r: HotelRoom, says: readonly [string, string, string] = [`WELCOME TO ${r.hotel.toUpperCase()}`, 'MR. LOU', 'Checkout is at 11. Smoking is not allowed.']): THREE.Material =>
  mapGlow(canvasTex(512, 288, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#16224a');
    sky.addColorStop(1, '#c8643c');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0c0e1a';
    for (let i = 0; i < 18; i++) g.fillRect(i * 30, h - 40 - ((i * 53) % 90), 26, 140);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, says[0], w / 2, 78, 34, w - 50);
    fitText(g, says[1], w / 2, 128, 46, w - 120);
    g.font = '600 18px Arial, sans-serif';
    g.fillText(says[2], w / 2, 178);
  }));

/** A carpet or boards over a stretch of floor, the pattern `tile` metres wide. (These materials are tinted corner by corner: a plain plane has no tint and comes out black.) */
export function lay(k: Kit, m: THREE.Material, x: number, z: number, w: number, d: number, y: number, tile = 1.8): void {
  const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile);
  k.add(g, m, 0xffffff, x, y, z, 0, -Math.PI / 2);
}

/** A king size bed with its head to the left wall, a table and a lamp on each side, a picture over it; he can lie on it. */
export function kingBed(c: RoomCtx, bedZ: number): void {
  const { b, k, r, x0, satin, metal, cloth, glow } = c, L = r.look;
  const bx = x0 + 1.12;
  k.box(satin, L.wood, bx, 0.14, bedZ, 2.06, 0.22, 1.98);
  k.box(cloth, 0xf7f5f0, bx, 0.4, bedZ, 2.02, 0.32, 1.94);
  k.box(cloth, WHITE, bx + 0.28, 0.575, bedZ, 1.5, 0.07, 2.04);
  k.box(cloth, WHITE, bx + 1.035, 0.4, bedZ, 0.05, 0.36, 2.0);
  k.box(cloth, L.runner, bx + 0.7, 0.617, bedZ, 0.5, 0.02, 2.06);
  for (const s of [-1, 1]) k.box(cloth, L.runner, bx + 0.7, 0.45, bedZ + s * 1.03, 0.5, 0.34, 0.02);
  // a tall padded head, in six squares
  for (let i = 0; i < 6; i++) k.box(cloth, new THREE.Color(L.accent).lerp(new THREE.Color(0xffffff), 0.18).getHex(), x0 + 0.13, i % 2 ? 1.42 : 0.86, bedZ - 0.68 + Math.floor(i / 2) * 0.68, 0.14, 0.54, 0.65);
  const pillow = (px: number, pz: number, c: number, s: number, tip: number): void => {
    const g = new THREE.SphereGeometry(1, 14, 9);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, Math.sign(p.getX(i)) * Math.abs(p.getX(i)) ** 0.55, p.getY(i), Math.sign(p.getZ(i)) * Math.abs(p.getZ(i)) ** 0.5);
    g.scale(0.23 * s, 0.1 * s, 0.4 * s);
    g.computeVertexNormals();
    k.add(g, cloth, c, px, 0.7 + tip * 0.12, pz, 0, 0, tip);
  };
  for (const s of [-1, 1]) {
    pillow(x0 + 0.42, bedZ + s * 0.48, 0xffffff, 1, 1.05);
    pillow(x0 + 0.62, bedZ + s * 0.46, 0xf4f0e6, 0.95, 0.8);
  }
  pillow(x0 + 0.84, bedZ, L.runner, 0.6, 0.75);
  b.collider(x0, x0 + 2.18, bedZ - 1.02, bedZ + 1.02, 0, 0.6, false);
  for (const s of [-1, 1]) {
    const z = bedZ + s * 1.38;
    k.box(satin, L.wood, x0 + 0.28, 0.3, z, 0.5, 0.52, 0.52);
    k.box(metal, L.metal, x0 + 0.54, 0.42, z, 0.015, 0.02, 0.2);
    k.cyl(metal, L.metal, x0 + 0.26, 0.74, z, 0.018, 0.06, 0.34, 10);
    k.cyl(glow, 0xffdca0, x0 + 0.26, 1.02, z, 0.11, 0.16, 0.24, 16);
    b.collider(x0, x0 + 0.54, z - 0.27, z + 0.27, 0, 0.58, false);
    b.light(0xffd9a0, 1.5, 6, x0 + 1.0, 1.45, z);
  }
  k.box(satin, DARK, x0 + 0.36, 0.585, bedZ - 1.24, 0.17, 0.04, 0.13);
  k.quad(art(r), 0xffffff, x0 + 0.075, 2.14, bedZ, 1.7, 0.85, Math.PI / 2);
  k.box(satin, DARK, x0 + 0.05, 2.14, bedZ, 0.04, 0.91, 1.76);
  b.seat({ kind: 'bench', as: 'bed', x: x0 + 1.55, y: 0, z: bedZ, h: 0.62, yaw: Math.PI / 2, furniture: true, reach: 1.6, serves: 'The bed' });
  b.shopSpots.push({ kind: 'store', catalog: `stay-bed-${r.id}`, position: new THREE.Vector3(x0 + 2.55, 0, bedZ), radius: 1.0, label: 'The bed', hint: 'sleep till it is light, or till it is dark' });
}

/** At the back: the bathroom to the left of the way in, `hall` metres wide, a closet on its right side, and the door. */
export function wetAndOut(c: RoomCtx, o: { hall: number; deep: number }): void {
  const { b, k, r, x0, x1, back, H, wall, matte, satin, metal, cloth, glow, side } = c, L = r.look, HALL = o.hall, BATH_D = o.deep;
  const bxi = x1 - HALL - 0.1, bz = back + BATH_D; // (its hall wall, its end towards the room)
  const tile = mat(0xe8e6e2, 0.25), gap = 1.05, dz0 = bz - 0.5 - gap;
  side((x0 + bxi) / 2, bz - T / 2, bxi - x0, T);
  side(bxi, (bz + dz0 + gap) / 2, 0.1, bz - dz0 - gap);
  side(bxi, (back + dz0) / 2, 0.1, dz0 - back);
  side(bxi, dz0 + gap / 2, 0.1, gap, wall, 2.1, H);
  b.floor((x0 + bxi) / 2, (back + bz) / 2, bxi - x0, BATH_D - T, tile, 0.02);
  k.box(vcMat(0.2), 0xd6d2ca, x0 + 0.02, H / 2, (back + bz) / 2, 0.03, H, BATH_D - T);
  k.box(vcMat(0.2), 0xd6d2ca, (x0 + bxi) / 2, H / 2, back + 0.02, bxi - x0, H, 0.03);
  // the vanity and its lit mirror on the end wall, the toilet, a shower behind glass
  const vx = x0 + 0.3;
  k.box(satin, L.wood, vx, 0.44, bz - 0.95, 0.56, 0.7, 1.3);
  k.box(vcMat(0.15, 0.1), 0xf6f4ef, vx, 0.83, bz - 0.95, 0.6, 0.07, 1.36);
  k.cyl(vcMat(0.12), 0xffffff, vx + 0.02, 0.89, bz - 0.95, 0.21, 0.16, 0.09, 20);
  k.cyl(metal, 0xd8dcde, x0 + 0.1, 0.99, bz - 0.95, 0.014, 0.014, 0.26, 8);
  k.box(vcMat(0.04, 0.95), 0xb8c4c8, x0 + 0.05, 1.6, bz - 0.95, 0.02, 0.95, 1.2);
  for (const s of [-1, 1]) k.box(glow, 0xfff4e0, x0 + 0.055, 1.6, bz - 0.95 + s * 0.63, 0.02, 0.95, 0.035);
  b.collider(x0, x0 + 0.6, bz - 1.64, bz - 0.27, 0, 0.86, false);
  b.light(0xfff2de, 1.8, 4, x0 + 1.05, 2.2, bz - 1);
  k.cyl(vcMat(0.12), 0xffffff, x0 + 0.52, 0.2, bz - 1.86, 0.17, 0.13, 0.4, 16);
  k.box(vcMat(0.12), 0xffffff, x0 + 0.17, 0.58, bz - 1.86, 0.2, 0.4, 0.4);
  k.box(vcMat(0.12), 0xffffff, x0 + 0.52, 0.42, bz - 1.86, 0.42, 0.04, 0.38);
  const shower = new THREE.Mesh(new THREE.PlaneGeometry(bxi - x0 - 0.5, 2), mat(0xd8eef2, 0.05, 0.1, { transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  shower.position.set((x0 + bxi - 0.5) / 2, 1.02, back + 0.78);
  b.root.add(shower);
  b.collider(x0, bxi - 0.5, back + 0.75, back + 0.81, 0, 2, true);
  k.cyl(metal, 0xd8dcde, x0 + 0.35, 2.12, back + 0.3, 0.11, 0.11, 0.02, 18);
  k.cyl(metal, 0xd8dcde, x0 + 0.06, 1.3, back + 0.3, 0.012, 0.012, 1.6, 8);
  for (let i = 0; i < 3; i++) k.box(cloth, 0xffffff, bxi - 0.12, 1.1 + i * 0.09, back + 0.4, 0.2, 0.08, 0.4);
  // the closet: two white leaves on the hall's far wall
  for (const s of [-1, 1]) {
    k.box(satin, WHITE, x1 - 0.04, 1.08, bz - 1.2 + s * 0.42, 0.03, 2.1, 0.8);
    k.box(metal, L.metal, x1 - 0.065, 1.08, bz - 1.2 + s * 0.06, 0.02, 0.24, 0.02);
  }

  // ---- the way out: a door with a bolt, a peephole and the fire plan
  const ox = (bxi + x1) / 2 + 0.02;
  k.box(satin, L.wood, ox, 1.06, back + 0.03, 0.96, 2.12, 0.06);
  for (const s of [-1, 1]) k.box(satin, WHITE, ox + s * 0.53, 1.09, back + 0.04, 0.09, 2.18, 0.08);
  k.box(satin, WHITE, ox, 2.17, back + 0.04, 1.15, 0.09, 0.08);
  k.box(metal, L.metal, ox - 0.38, 1.02, back + 0.08, 0.05, 0.16, 0.04);
  k.cyl(metal, L.metal, ox - 0.33, 1.02, back + 0.12, 0.012, 0.012, 0.13, 8, 0, 0, Math.PI / 2);
  k.cyl(metal, L.metal, ox, 1.52, back + 0.065, 0.014, 0.014, 0.02, 8, 0, Math.PI / 2);
  k.box(matte, WHITE, ox, 1.3, back + 0.065, 0.2, 0.27, 0.006);
  k.box(glow, 0xfff2da, ox, H - 0.02, back + 1.4, 0.18, 0.02, 0.18);
  b.light(0xffecc8, 1.7, 6, ox, H - 0.5, back + 1.4);
  b.shopSpots.push({ kind: 'store', catalog: `stay-door-${r.id}`, position: new THREE.Vector3(ox, 0, back + 0.85), radius: 1.2, label: 'The door', hint: 'down to the street' });
}

/** Glass from wall to wall in a dark frame, the drapes drawn back; a door in it where there is a terrace. */
export function glassWall(c: RoomCtx): void {
  const { b, k, r, x0, x1, H, metal, cloth } = c, L = r.look, w = r.w;
  const pane = mat(0xbfe0f0, 0.05, 0.1, { transparent: true, opacity: 0.07, depthWrite: false });
  const doorX = r.terrace ? w / 4 : 99, half = 0.62;
  const glass = (a: number, c: number): void => {
    if (c - a < 0.05) return;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(c - a, H - 0.2), pane);
    m.position.set((a + c) / 2, H / 2, -0.06);
    m.rotation.y = Math.PI;
    b.root.add(m);
    b.collider(a, c, -0.12, 0, 0, H, true);
  };
  if (r.terrace) {
    glass(x0, doorX - half);
    glass(doorX + half, x1);
  } else glass(x0, x1);
  k.box(metal, 0x3c4046, 0, 0.05, -0.06, w, 0.1, 0.12);
  k.box(metal, 0x3c4046, 0, H - 0.06, -0.06, w, 0.12, 0.12);
  for (const u of r.terrace ? [x0 + 0.05, x0 + w * 0.25, x0 + w * 0.5, doorX - half, doorX + half, x1 - 0.05] : [x0 + 0.05, x0 + w / 3, x0 + (w * 2) / 3, x1 - 0.05]) k.box(metal, 0x3c4046, u, H / 2, -0.06, 0.07, H, 0.12);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.cyl(cloth, i % 2 ? L.accent : new THREE.Color(L.accent).multiplyScalar(0.8).getHex(), s * (w / 2 - 0.1 - i * 0.075), H / 2 - 0.02, -0.3 - (i % 2) * 0.045, 0.05, 0.058, H - 0.12, 7);
  k.box(metal, L.metal, 0, H - 0.1, -0.3, w - 0.1, 0.03, 0.03);
}
