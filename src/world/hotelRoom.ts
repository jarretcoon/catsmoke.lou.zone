import * as THREE from 'three';
import type { HotelRoom } from '../gameplay/hotelRooms.ts';
import { ROOM_H } from '../gameplay/hotelRooms.ts';
import type { WorldBuilder } from './builder';
import { glowMat, Kit, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import { mat } from './props';
import { canvasTex, fitText, mapGlow, mapLit } from './themedKit';
import { drink, food, keep } from './smallCasinoCatalogs';
import { CATALOGS } from '../shopCatalogs';

/*
 * A room high up in a Strip hotel, in its own numbers: x across it, z from the window (0, looking to +z) back to the door (-d), y up from its carpet. A hall with a
 * mirrored closet and the bathroom beside it, the bed with its headboard to one side, the long dresser with the television and the minibar on the other, a chair to look
 * out from, and glass from wall to wall. Where it stands in the city: gameplay/hotelRooms.ts.
 */
const T = 0.14;
const HALL = 1.35;
const BATH_D = 2.9;

CATALOGS['room-bar'] = {
  title: 'Minibar',
  sub: 'Everything has a sensor under it',
  greeting: 'He lifted one thing to look at it. That counts.',
  bye: 'It is on the bill',
  items: [
    food('mb-peanuts', 'Peanuts, 2 oz', 'Fourteen dollars of peanuts. Tips ×1.1 for 60 s.', 14, 1.1, 1, 60, '🥜'),
    food('mb-tuna', 'Tuna and Crackers', 'Somebody on the staff knew. Tips ×1.3 for 90 s.', 19, 1.3, 1, 90, '🐟'),
    food('mb-chocolate', 'Chocolate Bar', 'The size of a room key. Tips ×1.15 for 60 s.', 12, 1.15, 1, 60, '🍫'),
    drink('mb-milk', 'Half and Half, a pint', 'For the coffee nobody makes.', 9, 0, { tip: 1.25, speed: 1, secs: 90, icon: '🥛' }),
    drink('mb-wine', 'Half a Bottle of Red', 'The good half. 🍹 for 2 min.', 38, 120),
    keep('mb-robe', 'Hotel Robe', 'Six sizes too big and he is keeping it.', 90, [6, 'Checked Out in the Robe']),
    keep('mb-slippers', 'Hotel Slippers', 'Two. He needs four.', 12),
  ],
};

const rug = (r: HotelRoom): THREE.MeshStandardMaterial =>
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
const art = (r: HotelRoom): THREE.Material =>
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
const channel = (r: HotelRoom): THREE.Material =>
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
    fitText(g, `WELCOME TO ${r.hotel.toUpperCase()}`, w / 2, 78, 34, w - 50);
    fitText(g, 'MR. LOU', w / 2, 128, 46, w - 120);
    g.font = '600 18px Arial, sans-serif';
    g.fillText('Checkout is at 11. Smoking is not allowed.', w / 2, 178);
  }));

export function buildHotelRoom(r: HotelRoom): (b: WorldBuilder) => void {
  return (b) => {
    const { w, d, look: L } = r, x0 = -w / 2, x1 = w / 2, H = ROOM_H, back = -d;
    const k = new Kit(), matte = vcMat(0.8), satin = vcMat(0.35), metal = vcMat(0.28, 0.75), cloth = vcMat(0.95), glow = glowMat();
    const wall = mat(L.wall, 0.9), WHITE = 0xf4f1ea, DARK = 0x1c1a1c;
    const side = (x: number, z: number, ww: number, dd: number, m = wall, y0 = 0, y1 = H): void => void b.box(x, y0, z, ww, y1 - y0, dd, m, true, false);

    // ---- floor, ceiling, walls
    b.floor(0, back / 2, w, d, rug(r), 0.012);
    b.collider(x0 - T, x1 + T, back - T, 0.5 + (r.terrace ?? 0), -0.3, 0, false);
    side(0, back / 2, w + T * 2, d + T, mat(0xf6f3ec, 0.95), H, H + 0.16);
    side(x0 - T / 2, back / 2, T, d);
    side(x1 + T / 2, back / 2, T, d);
    side(0, back - T / 2, w + T * 2, T);
    // the wall behind the bed in its own colour, with a wood ledge
    const bedZ = -3.35;
    k.box(matte, L.accent, x0 + 0.02, H / 2, bedZ, 0.04, H, 4.2);
    for (const s of [-1, 1]) k.box(satin, L.wood, x0 + 0.05, H / 2, bedZ + s * 2.12, 0.1, H, 0.06);
    // skirting, and a cove with light along the ceiling's sides
    for (const s of [-1, 1]) {
      k.box(satin, WHITE, s * (w / 2 - 0.015), 0.06, back / 2, 0.03, 0.12, d);
      k.box(satin, WHITE, s * (w / 2 - 0.14), H - 0.09, (back + BATH_D) / 2, 0.28, 0.18, d - BATH_D);
      k.box(glow, 0xffe6bc, s * (w / 2 - 0.29), H - 0.045, (back + BATH_D) / 2, 0.02, 0.05, d - BATH_D - 0.3);
    }

    // ---- the window: glass from wall to wall in a dark frame, drapes drawn back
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

    // ---- the bed: a king, its long side out from the wall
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
      b.light(0xffd9a0, 5, 6, x0 + 0.5, 1.15, z);
    }
    k.box(satin, DARK, x0 + 0.36, 0.585, bedZ - 1.24, 0.17, 0.04, 0.13);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), art(r));
    pic.position.set(x0 + 0.075, 2.14, bedZ);
    pic.rotation.y = Math.PI / 2;
    b.root.add(pic);
    k.box(satin, DARK, x0 + 0.05, 2.14, bedZ, 0.04, 0.91, 1.76);
    b.seat({ kind: 'bench', x: x0 + 1.55, y: 0, z: bedZ, h: 0.62, yaw: Math.PI / 2, furniture: true, reach: 1.6 });

    // ---- across from it: a long dresser, the television, the minibar, a desk under a mirror
    const dz = bedZ - 0.1;
    k.box(satin, L.wood, x1 - 0.27, 0.42, dz, 0.52, 0.74, 2.5);
    k.box(vcMat(0.2, 0.1), 0xe9e5dc, x1 - 0.28, 0.81, dz, 0.56, 0.04, 2.56);
    for (let i = 0; i < 4; i++) {
      k.box(satin, new THREE.Color(L.wood).multiplyScalar(1.18).getHex(), x1 - 0.535, 0.42, dz - 0.94 + i * 0.625, 0.012, 0.66, 0.59);
      k.box(metal, L.metal, x1 - 0.55, 0.66, dz - 0.94 + i * 0.625, 0.014, 0.02, 0.22);
    }
    b.collider(x1 - 0.56, x1, dz - 1.28, dz + 1.28, 0, 0.83, false);
    k.box(satin, 0x0a0a0c, x1 - 0.06, 1.5, dz, 0.06, 0.8, 1.38);
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.74), channel(r));
    tv.position.set(x1 - 0.095, 1.5, dz);
    tv.rotation.y = -Math.PI / 2;
    b.root.add(tv);
    // bottles on a tray, an ice bucket, a coffee machine
    k.box(metal, 0x2a2a2e, x1 - 0.3, 0.84, dz - 0.95, 0.34, 0.015, 0.5);
    for (const [i, c] of [0x6a3a12, 0xe8eef0, 0x2f5a2a, 0xb0861e].entries()) {
      k.cyl(vcMat(0.12, 0.1), c, x1 - 0.32 + (i % 2) * 0.1, 0.94, dz - 1.12 + i * 0.11, 0.03, 0.036, 0.18, 9);
      k.cyl(vcMat(0.12, 0.1), c, x1 - 0.32 + (i % 2) * 0.1, 1.06, dz - 1.12 + i * 0.11, 0.012, 0.02, 0.07, 8);
    }
    k.cyl(metal, 0xc9ced2, x1 - 0.3, 0.93, dz + 0.82, 0.1, 0.08, 0.2, 14);
    k.box(satin, DARK, x1 - 0.26, 0.98, dz + 1.08, 0.24, 0.3, 0.18);
    b.shopSpots.push({ kind: 'store', catalog: 'room-bar', position: new THREE.Vector3(x1 - 1.0, 0, dz - 0.9), radius: 1.0, label: 'Minibar', hint: 'nuts at fourteen dollars' });
    let on = 0;
    const SAYS = ['Channel 2: how to play blackjack, on a loop.', 'Channel 3: the pool, live. Nobody is in it.', 'Channel 4: a man sells knives.', 'Channel 5: the weather. Sun.', 'Channel 6: birds! He sat down for this one.'];
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(x1 - 1.05, 0, dz + 0.5), radius: 0.95, label: 'Television', hint: 'five channels', say: () => SAYS[on++ % SAYS.length] });

    // ---- by the glass: a chair and a footstool turned to the view, a small table with an ashtray he should not use
    const cx = r.terrace ? -1.25 : x1 - 0.95, cz = -1.15; // (clear of the terrace door)
    k.at(cx, 0, cz, -0.35, () => {
      const c = new THREE.Color(L.runner).lerp(new THREE.Color(0xd8d2c6), 0.25).getHex();
      k.box(cloth, c, 0, 0.31, 0, 0.74, 0.22, 0.7);
      k.box(cloth, c, 0, 0.64, -0.36, 0.76, 0.7, 0.14, 0, -0.16);
      for (const s of [-1, 1]) k.box(cloth, c, s * 0.38, 0.45, 0, 0.1, 0.3, 0.68);
      for (const s of [-1, 1]) for (const t of [-1, 1]) k.cyl(metal, L.metal, s * 0.32, 0.1, t * 0.28, 0.016, 0.012, 0.2, 7);
    });
    b.collider(cx - 0.42, cx + 0.42, cz - 0.42, cz + 0.38, 0, 0.42, false);
    b.seat({ kind: 'bench', x: cx, y: 0, z: cz, h: 0.43, yaw: 0, furniture: true, reach: 1.4 });
    k.cyl(satin, L.wood, cx - 0.85, 0.5, cz + 0.05, 0.24, 0.24, 0.03, 20);
    k.cyl(metal, L.metal, cx - 0.85, 0.25, cz + 0.05, 0.02, 0.14, 0.5, 12);
    k.cyl(vcMat(0.1, 0.1), 0xc8dce0, cx - 0.85, 0.53, cz + 0.05, 0.07, 0.06, 0.03, 14);
    b.collider(cx - 1.05, cx - 0.65, cz - 0.15, cz + 0.25, 0, 0.52, false);
    // a floor lamp in the other corner
    k.cyl(metal, L.metal, x0 + 0.5, 0.75, -0.75, 0.014, 0.014, 1.5, 8);
    k.cyl(metal, L.metal, x0 + 0.5, 0.015, -0.75, 0.15, 0.15, 0.03, 16);
    k.cyl(glow, 0xffdca0, x0 + 0.5, 1.6, -0.75, 0.13, 0.19, 0.28, 16);
    b.light(0xffe0b0, 6, 7, x0 + 0.7, 1.7, -1);

    // ---- the bathroom to the left of the way in, the closet to its right side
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
    b.light(0xfff2de, 4, 4, x0 + 0.9, 2.2, bz - 1);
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
    // the closet: two mirrored leaves on the hall's far wall
    for (const s of [-1, 1]) {
      k.box(vcMat(0.05, 0.92), 0xb0bcc2, x1 - 0.04, 1.08, bz - 1.2 + s * 0.42, 0.03, 2.1, 0.8);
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
    b.light(0xffecc8, 5, 6, ox, H - 0.4, back + 1.4);
    b.shopSpots.push({ kind: 'store', catalog: `stay-door-${r.id}`, position: new THREE.Vector3(ox, 0, back + 0.85), radius: 1.2, label: 'The door', hint: 'down to the street' });
    b.shopSpots.push({ kind: 'store', catalog: `stay-bed-${r.id}`, position: new THREE.Vector3(x0 + 2.55, 0, bedZ), radius: 1.0, label: 'The bed', hint: 'sleep till it is light, or till it is dark' });

    // ---- outside, where there is an outside
    if (r.terrace) {
      const e = r.terrace;
      b.floor(0, e / 2 + 0.1, w, e, mat(0x8d8a86, 0.8), 0.012);
      const rail = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.05), mat(0xc8e4ee, 0.05, 0.1, { transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
      rail.position.set(0, 0.55, e + 0.12);
      b.root.add(rail);
      k.box(metal, 0x5a6068, 0, 1.1, e + 0.12, w, 0.05, 0.07);
      b.collider(x0 - T, x1 + T, e + 0.08, e + 0.2, 0, 1.12, true);
      for (const s of [-1, 1]) side(s * (w / 2 + T / 2), e / 2 + 0.1, T, e + 0.2);
      side(0, e / 2 + 0.1, w + T * 2, e + 0.3, mat(0xd8d4cc, 0.9), H, H + 0.16);
      // two loungers and a table between them
      for (const s of [-1, 1]) {
        const lx = -w / 4 + s * 0.85;
        k.box(cloth, 0xe9e6e0, lx, 0.32, 1.0, 0.66, 0.12, 1.3);
        k.box(cloth, 0xe9e6e0, lx, 0.56, 0.36, 0.66, 0.6, 0.12, 0, -0.5);
        for (const q of [0.5, 1.5]) k.box(metal, 0x5a6068, lx, 0.13, q, 0.6, 0.26, 0.04);
        b.collider(lx - 0.34, lx + 0.34, 0.3, 1.66, 0, 0.38, false);
        b.seat({ kind: 'lounger', x: lx, y: 0, z: 1.1, h: 0.4, yaw: 0, furniture: true, reach: 1.4 });
      }
      k.cyl(metal, 0x5a6068, -w / 4, 0.2, 0.9, 0.22, 0.22, 0.4, 16);
      b.light(0xffdcae, 4, 6, w / 4, H - 0.5, e * 0.6);
    }
    k.flush(b.root);
  };
}
