import * as THREE from 'three';
import type { HotelRoom } from '../gameplay/hotelRooms.ts';
import { ROOM_H } from '../gameplay/hotelRooms.ts';
import type { WorldBuilder } from './builder';
import { vcMat } from './interiorKit';
import { mat } from './props';
import { channel, DARK, glassWall, kingBed, lay, roomCtx, rug, T, wetAndOut, WHITE } from './roomKit';
import { drink, food, keep } from './smallCasinoCatalogs';
import { CATALOGS } from '../shopCatalogs';

/*
 * A room high up in a Strip hotel, in its own numbers: x across it, z from the window (0, looking to +z) back to the door (-d), y up from its carpet. A hall with a
 * mirrored closet and the bathroom beside it, the bed with its headboard to one side, the long dresser with the television and the minibar on the other, a chair to look
 * out from, and glass from wall to wall. Where it stands in the city: gameplay/hotelRooms.ts.
 */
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


export function buildHotelRoom(r: HotelRoom): (b: WorldBuilder) => void {
  return (b) => {
    const { w, d, look: L } = r, x0 = -w / 2, x1 = w / 2, H = ROOM_H, back = -d;
    const c = roomCtx(b, r, H), { k, matte, satin, metal, cloth, glow, side } = c;

    // ---- floor, ceiling, walls
    lay(k, rug(r), 0, back / 2, w, d, 0.012);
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

    // ---- the window
    glassWall(c);

    // ---- the bed
    kingBed(c, bedZ);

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
    k.quad(channel(r), 0xffffff, x1 - 0.095, 1.5, dz, 1.32, 0.74, -Math.PI / 2);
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
      const q = new THREE.Color(L.runner).lerp(new THREE.Color(0xd8d2c6), 0.25).getHex();
      k.box(cloth, q, 0, 0.31, 0, 0.74, 0.22, 0.7);
      k.box(cloth, q, 0, 0.64, -0.36, 0.76, 0.7, 0.14, 0, -0.16);
      for (const s of [-1, 1]) k.box(cloth, q, s * 0.38, 0.45, 0, 0.1, 0.3, 0.68);
      for (const s of [-1, 1]) for (const t of [-1, 1]) k.cyl(metal, L.metal, s * 0.32, 0.1, t * 0.28, 0.016, 0.012, 0.2, 7);
    });
    b.collider(cx - 0.42, cx + 0.42, cz - 0.42, cz + 0.38, 0, 0.42, false);
    b.seat({ kind: 'bench', as: 'armchair', x: cx, y: 0, z: cz, h: 0.43, yaw: 0, furniture: true, reach: 1.4 });
    k.cyl(satin, L.wood, cx - 0.85, 0.5, cz + 0.05, 0.24, 0.24, 0.03, 20);
    k.cyl(metal, L.metal, cx - 0.85, 0.25, cz + 0.05, 0.02, 0.14, 0.5, 12);
    k.cyl(vcMat(0.1, 0.1), 0xc8dce0, cx - 0.85, 0.53, cz + 0.05, 0.07, 0.06, 0.03, 14);
    b.collider(cx - 1.05, cx - 0.65, cz - 0.15, cz + 0.25, 0, 0.52, false);
    // a floor lamp in the other corner
    k.cyl(metal, L.metal, x0 + 0.5, 0.75, -0.75, 0.014, 0.014, 1.5, 8);
    k.cyl(metal, L.metal, x0 + 0.5, 0.015, -0.75, 0.15, 0.15, 0.03, 16);
    k.cyl(glow, 0xffdca0, x0 + 0.5, 1.6, -0.75, 0.13, 0.19, 0.28, 16);
    b.light(0xffe0b0, 2.4, 7, x0 + 1.3, 1.9, -1.2);

    // ---- the bathroom, the closet and the way out
    wetAndOut(c, { hall: HALL, deep: BATH_D });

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
