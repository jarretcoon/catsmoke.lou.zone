import * as THREE from 'three';
import type { Home } from '../gameplay/homes.ts';
import { ROOM_H } from '../gameplay/hotelRooms.ts';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from './builder';
import { vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import { mat } from './props';
import { channel, DARK, glassWall, kingBed, lay, roomCtx, rug, T, wetAndOut, WHITE } from './roomKit';
import { drink, food, keep } from './smallCasinoCatalogs';

/*
 * A home of Lou's own, high up in a condominium tower, in its own numbers: x across it, z from the glass (0, looking to +z) back to the door (-d), y up from its floor.
 * By the glass he has his tree; then the sofa and the television across from each other, the bed behind a low bookcase, the kitchen with its island beside it, and at the
 * back the bathroom and the hall with his bowls and his box. Where it stands: gameplay/homes.ts.
 */
const HALL = 1.45;
const BATH_D = 2.9;

CATALOGS['home-fridge'] = {
  title: 'His Own Fridge',
  sub: 'Delivered, at what it costs in a shop',
  greeting: 'The light comes on. It is all his.',
  bye: 'He leaves the door open',
  items: [
    food('fr-tuna', 'Can of Tuna', 'Opened by somebody with thumbs. Tips ×1.25 for 90 s.', 2, 1.25, 1, 90, '🐟'),
    food('fr-chicken', 'Half a Rotisserie Chicken', 'The other half was here this morning. Tips ×1.4 for 2 min.', 7, 1.4, 1, 120, '🍗'),
    food('fr-ribeye', 'Leftover Prime Rib', 'From the $19 buffet of a better decade. Tips ×1.6 for 2 min.', 14, 1.6, 1, 120, '🥩'),
    drink('fr-cream', 'Half and Half', 'Half of it is cream, and so is the other half.', 4, 0, { tip: 1.3, speed: 1, secs: 120, icon: '🥛' }),
    drink('fr-beer', 'Cold Beer', 'For guests. 🍺 for 60 s.', 2, 60),
    keep('fr-magnet', 'Fridge Magnet', 'It says WORLD’S BEST LANDLORD.', 6),
  ],
};

const planks = (r: Home): THREE.MeshStandardMaterial =>
  carpet(`planks-${r.id}`, `#${new THREE.Color(r.look.wood).lerp(new THREE.Color(0xd8c4a4), 0.35).getHexString()}`, (ctx, S) => {
    const rows = 8, h = S / rows;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < 2; j++) {
        const x = (((i * 0.37) % 1) + j * 0.5) * S;
        ctx.fillStyle = ['rgba(255,240,215,0.09)', 'rgba(60,36,18,0.10)', 'rgba(255,225,180,0.05)', 'rgba(40,24,12,0.05)'][(i * 3 + j * 5) % 4];
        for (const o of [-S, 0]) ctx.fillRect(x + o, i * h, S / 2, h);
        ctx.fillStyle = 'rgba(30,18,10,0.55)';
        for (const o of [-S, 0]) ctx.fillRect(x + o, i * h, 1.5, h);
      }
      ctx.fillStyle = 'rgba(30,18,10,0.5)';
      ctx.fillRect(0, i * h, S, 1.5);
      ctx.strokeStyle = 'rgba(50,30,16,0.14)';
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.moveTo(0, i * h + 5 + g * (h / 3.4));
        ctx.bezierCurveTo(S * 0.3, i * h + 2 + g * (h / 3.4), S * 0.7, i * h + 9 + g * (h / 3.4), S, i * h + 5 + g * (h / 3.4));
        ctx.stroke();
      }
    }
  });

export function buildCondo(r: Home): (b: WorldBuilder) => void {
  return (b) => {
    const H = ROOM_H, c = roomCtx(b, r, H), { k, x0, x1, back, matte, satin, metal, cloth, glow, side } = c, { w, d, look: L } = r;
    const loft = /Loft/.test(r.name), stone = vcMat(0.18, 0.1), steel = vcMat(0.25, 0.85), lift = (n: number, q: number): number => new THREE.Color(n).multiplyScalar(q).getHex();

    // ---- floor, ceiling, walls
    lay(k, planks(r), 0, back / 2, w, d, 0.012, 1.6);
    b.collider(x0 - T, x1 + T, back - T, 0.5, -0.3, 0, false);
    side(0, back / 2, w + T * 2, d + T, mat(loft ? 0xa9a69f : 0xf6f3ec, 0.95), H, H + 0.16);
    side(x0 - T / 2, back / 2, T, d);
    side(x1 + T / 2, back / 2, T, d);
    side(0, back - T / 2, w + T * 2, T);
    for (const s of [-1, 1]) k.box(satin, WHITE, s * (w / 2 - 0.015), 0.06, back / 2, 0.03, 0.12, d);
    if (loft) {
      // a duct under the concrete, on straps
      k.cyl(steel, 0xb9bec2, x1 - 1.5, H - 0.24, (back + BATH_D) / 2, 0.17, 0.17, d - BATH_D - 0.3, 18, 0, Math.PI / 2);
      for (let z = -0.8; z > back + BATH_D; z -= 1.6) {
        k.cyl(steel, 0x8f959a, x1 - 1.5, H - 0.24, z, 0.182, 0.182, 0.05, 18, 0, Math.PI / 2);
        k.box(steel, 0x8f959a, x1 - 1.5, H - 0.04, z, 0.02, 0.09, 0.04);
      }
    }
    // spots on a rail along the room
    k.box(metal, 0x2a2c30, -0.2, H - 0.03, (back + BATH_D) / 2, 0.03, 0.03, d - BATH_D - 1);
    for (let z = -1.1; z > back + BATH_D + 0.6; z -= 1.5) {
      k.cyl(metal, 0x2a2c30, -0.2, H - 0.13, z, 0.04, 0.05, 0.14, 12, 0, 0.35);
      k.cyl(glow, 0xfff0d4, -0.2, H - 0.205, z + 0.026, 0.038, 0.038, 0.01, 12, 0, 0.35);
    }
    glassWall(c);

    // ---- his tree, by the glass: three boards round two posts wrapped in rope, a box to hide in, a ball on a string
    const tx = x1 - 0.85, tz = -0.95, rope = 0xc8a873, plush = L.runner;
    k.box(cloth, plush, tx, 0.04, tz, 1.15, 0.08, 1.0);
    k.cyl(matte, rope, tx + 0.3, 0.86, tz + 0.18, 0.055, 0.055, 1.6, 12);
    k.cyl(matte, rope, tx - 0.28, 0.52, tz - 0.2, 0.055, 0.055, 0.96, 12);
    for (let i = 0; i < 22; i++) k.cyl(matte, i % 2 ? rope : lift(rope, 0.84), tx + 0.3, 0.14 + i * 0.068, tz + 0.18, 0.06, 0.06, 0.034, 12);
    const board = (x: number, y: number, z: number, ww: number, dd: number): void => {
      k.box(cloth, plush, x, y - 0.035, z, ww, 0.07, dd);
      k.box(cloth, lift(plush, 1.25), x, y + 0.012, z, ww - 0.12, 0.03, dd - 0.12);
      b.collider(x - ww / 2, x + ww / 2, z - dd / 2, z + dd / 2, y - 0.1, y + 0.02, false);
    };
    board(tx - 0.24, 0.5, tz + 0.2, 0.6, 0.56);
    board(tx - 0.26, 1.0, tz - 0.22, 0.62, 0.6);
    board(tx + 0.26, 1.46, tz + 0.14, 0.64, 0.64);
    k.box(cloth, lift(plush, 0.8), tx + 0.3, 0.3, tz - 0.26, 0.5, 0.44, 0.44);
    k.cyl(matte, 0x120e0c, tx + 0.04, 0.29, tz - 0.26, 0.13, 0.13, 0.02, 18, 0, 0, Math.PI / 2);
    k.cyl(metal, 0xe8e4da, tx + 0.02, 1.24, tz + 0.42, 0.003, 0.003, 0.4, 5);
    k.add(new THREE.SphereGeometry(0.045, 12, 9), cloth, 0xf2f2f2, tx + 0.02, 1.02, tz + 0.42);
    b.seat({ kind: 'bench', as: 'tree', x: tx + 0.26, y: 0, z: tz + 0.14, h: 1.48, yaw: 0, furniture: true, reach: 1.7 });

    // ---- the sofa with its back to the left wall, scratched at one end, a rug and a low table
    const sz = -2.75, sofa = new THREE.Color(L.accent).lerp(new THREE.Color(0xb8b2a8), 0.45).getHex();
    lay(k, rug(r), x0 + 2.0, sz, 2.5, 2.7, 0.026);
    k.box(cloth, sofa, x0 + 0.52, 0.27, sz, 0.94, 0.3, 2.3);
    k.box(cloth, sofa, x0 + 0.17, 0.58, sz, 0.24, 0.6, 2.3);
    for (const s of [-1, 1]) {
      k.box(cloth, sofa, x0 + 0.52, 0.42, sz + s * 1.1, 0.92, 0.42, 0.2);
      k.box(cloth, lift(sofa, 1.12), x0 + 0.62, 0.46, sz + s * 0.5, 0.72, 0.14, 0.97);
      k.box(cloth, lift(sofa, 1.08), x0 + 0.34, 0.72, sz + s * 0.5, 0.18, 0.4, 0.92, 0, 0, 0.16);
      k.box(cloth, s > 0 ? L.runner : WHITE, x0 + 0.48, 0.72, sz + s * 0.78, 0.13, 0.36, 0.38, s * 0.25, 0, 0.3);
      for (const q of [0.12, 0.92]) k.cyl(metal, L.metal, x0 + q, 0.06, sz + s * 1.08, 0.018, 0.014, 0.12, 8);
    }
    for (let i = 0; i < 7; i++) k.box(cloth, 0xe8dcc4, x0 + 0.985, 0.36 + (i % 3) * 0.05, sz + 1.03 + i * 0.022, 0.006, 0.2 + (i % 2) * 0.1, 0.006, 0, (i % 3) * 0.12 - 0.12);
    b.collider(x0, x0 + 1.0, sz - 1.2, sz + 1.2, 0, 0.54, false);
    b.seat({ kind: 'bench', as: 'sofa', x: x0 + 0.68, y: 0, z: sz, h: 0.53, yaw: Math.PI / 2, furniture: true, reach: 1.7 });
    k.box(satin, L.wood, x0 + 2.0, 0.34, sz, 0.62, 0.05, 1.1);
    for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(metal, L.metal, x0 + 2.0 + q * 0.27, 0.16, sz + s * 0.5, 0.025, 0.32, 0.025);
    b.collider(x0 + 1.69, x0 + 2.31, sz - 0.55, sz + 0.55, 0, 0.37, false);
    // an ashtray, a deck of cards, a glass on its side
    k.cyl(stone, 0x9ab4ba, x0 + 1.95, 0.38, sz + 0.2, 0.09, 0.075, 0.035, 18);
    k.cyl(matte, 0xf4f0e8, x0 + 1.98, 0.41, sz + 0.2, 0.006, 0.006, 0.09, 7, 0.6, 0, 1.2);
    k.box(satin, 0xa82430, x0 + 2.06, 0.375, sz - 0.18, 0.064, 0.02, 0.09, 0.4);
    k.cyl(stone, 0xcfe2e8, x0 + 1.86, 0.4, sz - 0.38, 0.034, 0.028, 0.1, 14, 0.7, 0, Math.PI / 2);
    // over the sofa: a shelf with what he carried home in his mouth
    k.box(satin, L.wood, x0 + 0.13, 1.5, sz, 0.24, 0.035, 2.0);
    k.box(satin, L.wood, x0 + 0.13, 1.98, sz + 0.3, 0.24, 0.035, 1.4);
    for (const [i, q] of [0xf4f4f0, 0xc4202c].entries()) k.box(satin, q, x0 + 0.13, 1.555 + i * 0.002, sz - 0.86 + i * 0.13, 0.075, 0.075, 0.075, 0.3 + i);
    for (let i = 0; i < 6; i++) k.cyl(satin, [0xc4202c, 0x1f7a3a, 0x16171b, 0x3a4aa8, 0xe8e4da, 0xc4202c][i], x0 + 0.13, 1.524 + i * 0.011, sz - 0.56, 0.032, 0.032, 0.01, 16);
    k.cyl(metal, 0x6a5030, x0 + 0.13, 1.66, sz - 0.3, 0.006, 0.05, 0.28, 4, 0.78);
    k.cyl(metal, 0x6a5030, x0 + 0.13, 1.6, sz - 0.3, 0.034, 0.034, 0.012, 4, 0.78);
    k.add(new THREE.SphereGeometry(0.07, 18, 12), glow, 0xe8944a, x0 + 0.13, 1.6, sz);
    k.cyl(satin, DARK, x0 + 0.13, 1.53, sz, 0.05, 0.06, 0.03, 16);
    for (let i = 0; i < 9; i++) k.box(matte, [0x7a2c2c, 0x2c4a6a, 0xc8a860, 0x3a5a3c, 0xd8d0c0, 0x5a3a5c, 0x26282c, 0xb8582c, 0x8a9aa8][i], x0 + 0.13, 1.63 - (i % 3) * 0.012, sz + 0.34 + i * 0.047, 0.17, 0.22 - (i % 3) * 0.024, 0.036);
    k.cyl(satin, 0xc87850, x0 + 0.13, 2.06, sz + 0.7, 0.07, 0.05, 0.12, 14);
    for (let i = 0; i < 11; i++) k.box(matte, i % 2 ? 0x4f8a4a : 0x6aa85a, x0 + 0.13 + Math.sin(i * 2.4) * 0.07, 2.16 - (i % 4) * 0.03, sz + 0.7 + Math.cos(i * 2.4) * 0.09, 0.012, 0.16, 0.045, i * 0.6, 0.5, 0);
    k.box(satin, 0xf2eee4, x0 + 0.13, 2.08, sz + 0.08, 0.05, 0.17, 0.11);
    k.box(satin, 0xb8242c, x0 + 0.156, 2.1, sz + 0.08, 0.004, 0.08, 0.11);
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(x0 + 1.4, 0, sz + 1.55), radius: 0.8, label: 'His shelf', hint: 'what he carried home', say: () => 'Dice, somebody’s chips, a tower from Paris, nine books he has only slept on.' });

    // ---- across from it the television, on a long low cabinet
    k.box(satin, L.wood, x1 - 0.22, 0.27, sz - 0.25, 0.42, 0.42, 2.1);
    for (let i = 0; i < 3; i++) k.box(satin, lift(L.wood, 1.2), x1 - 0.436, 0.27, sz - 0.95 + i * 0.7, 0.012, 0.36, 0.66);
    b.collider(x1 - 0.44, x1, sz - 1.32, sz + 0.82, 0, 0.5, false);
    k.box(satin, 0x0a0a0c, x1 - 0.05, 1.36, sz - 0.25, 0.05, 1.0, 1.76);
    k.quad(channel(r, ['CAT TV', 'EIGHT HOURS OF BIRDS', 'Next: a string, moving']), 0xffffff, x1 - 0.082, 1.36, sz - 0.25, 1.7, 0.95, -Math.PI / 2);
    let on = 0;
    const SHOWS = ['Eight hours of birds. He is on hour six.', 'A string, moving. Best thing on.', 'The news: traffic on the 15. He was the traffic.', 'A cooking show. Fish day!', 'A man says the city never sleeps. Lou sleeps eighteen hours.'];
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(x1 - 1.05, 0, sz - 0.4), radius: 0.95, label: 'Television', hint: 'birds, mostly', say: () => SHOWS[on++ % SHOWS.length] });

    // ---- the bed, behind a bookcase as high as his neighbor
    const bedZ = -6.95;
    k.box(matte, L.accent, x0 + 0.02, H / 2, bedZ, 0.04, H, 4.1);
    kingBed(c, bedZ);
    const cz = -4.75;
    k.box(satin, L.wood, x0 + 1.05, 0.56, cz, 2.1, 0.04, 0.3);
    k.box(satin, L.wood, x0 + 1.05, 1.1, cz, 2.1, 0.04, 0.3);
    k.box(satin, L.wood, x0 + 1.05, 0.04, cz, 2.1, 0.06, 0.3);
    for (let i = 0; i < 4; i++) k.box(satin, L.wood, x0 + 0.02 + i * 0.69, 0.57, cz, 0.035, 1.1, 0.3);
    for (let i = 0; i < 26; i++) {
      const row = i % 2, h = 0.26 + ((i * 7) % 5) * 0.035;
      if (i % 9 !== 4) k.box(matte, [0x7a2c2c, 0xd8d0c0, 0x2c4a6a, 0xc8a860, 0x3a5a3c, 0x26282c][i % 6], x0 + 0.1 + i * 0.076, (row ? 0.58 : 0.07) + h / 2, cz, 0.045, h, 0.2);
    }
    b.collider(x0, x0 + 2.1, cz - 0.16, cz + 0.16, 0, 1.12, true);

    // ---- the kitchen: a run along the right wall with the fridge at its end, cupboards over it, an island before it
    const k0 = -8.7, k1 = -5.35, front = x1 - 0.62, door = new THREE.Color(L.wall).lerp(new THREE.Color(L.wood), loft ? 0.75 : 0.12).getHex(), top = loft ? 0x4a4c50 : 0xe9e6e0;
    const run = (za: number, zb: number): void => {
      k.box(satin, door, x1 - 0.3, 0.45, (za + zb) / 2, 0.58, 0.8, zb - za);
      k.box(matte, 0x1a1a1c, x1 - 0.27, 0.05, (za + zb) / 2, 0.54, 0.1, zb - za);
      k.box(stone, top, x1 - 0.32, 0.88, (za + zb) / 2, 0.66, 0.045, zb - za);
    };
    run(k0 + 0.85, k1);
    for (let i = 0; i < 4; i++) {
      const q = k0 + 1.18 + i * 0.63;
      k.box(matte, 0x26262a, front + 0.012, 0.45, q + 0.31, 0.006, 0.76, 0.008);
      k.box(metal, L.metal, front - 0.004, 0.76, q, 0.018, 0.014, 0.26);
      k.box(satin, door, x1 - 0.18, 1.86, q, 0.34, 0.72, 0.612);
      k.box(metal, L.metal, x1 - 0.356, 1.54, q, 0.014, 0.014, 0.2);
    }
    k.box(stone, 0xdfe6e6, x1 - 0.012, 1.2, (k0 + 0.85 + k1) / 2, 0.02, 0.6, k1 - k0 - 0.85);
    k.box(glow, 0xfff0d0, x1 - 0.2, 1.492, (k0 + 0.85 + k1) / 2, 0.03, 0.012, k1 - k0 - 1.1);
    // the hob with a pan on it, the sink and its tap
    k.box(vcMat(0.08, 0.3), 0x101114, x1 - 0.32, 0.907, k1 - 0.62, 0.5, 0.01, 0.58);
    for (const [q, s] of [[-0.12, -0.14], [0.12, 0.14], [-0.12, 0.14], [0.12, -0.14]]) k.cyl(matte, 0x3a2020, x1 - 0.32 + q, 0.914, k1 - 0.62 + s, 0.085, 0.085, 0.004, 20);
    k.cyl(metal, 0x2a2c2e, x1 - 0.44, 0.94, k1 - 0.48, 0.13, 0.11, 0.045, 22);
    k.box(satin, DARK, x1 - 0.66, 0.955, k1 - 0.48, 0.24, 0.02, 0.028);
    k.box(steel, 0x9aa0a4, x1 - 0.32, 0.904, k1 - 1.75, 0.4, 0.012, 0.52);
    k.box(steel, 0x5a6064, x1 - 0.32, 0.912, k1 - 1.75, 0.34, 0.004, 0.46);
    k.cyl(metal, 0xd8dcde, x1 - 0.09, 1.04, k1 - 1.75, 0.014, 0.016, 0.28, 10);
    k.cyl(metal, 0xd8dcde, x1 - 0.17, 1.18, k1 - 1.75, 0.012, 0.012, 0.17, 10, 0, 0, Math.PI / 2);
    // the fridge
    k.box(steel, 0xb8bdc0, x1 - 0.36, 0.98, k0 + 0.41, 0.7, 1.92, 0.8);
    k.box(matte, 0x2a2c2e, x1 - 0.713, 0.98, k0 + 0.41, 0.004, 1.88, 0.008);
    k.box(matte, 0x2a2c2e, x1 - 0.713, 0.62, k0 + 0.41, 0.004, 0.008, 0.78);
    for (const s of [-1, 1]) k.box(metal, 0xe0e4e6, x1 - 0.74, 1.2, k0 + 0.41 + s * 0.05, 0.02, 0.7, 0.02);
    for (let i = 0; i < 5; i++) k.box(matte, [0xe8c83a, 0xf4f0e8, 0xd84a4a, 0x7ab8e0, 0xf0a0c0][i], x1 - 0.717, 1.52 - (i % 3) * 0.13, k0 + 0.17 + i * 0.115, 0.004, 0.1, 0.085, 0, (i - 2) * 0.09);
    b.collider(x1 - 0.72, x1, k0, k0 + 0.84, 0, 1.94, true);
    b.collider(x1 - 0.64, x1, k0 + 0.84, k1, 0, 0.9, false);
    b.shopSpots.push({ kind: 'store', catalog: 'home-fridge', position: new THREE.Vector3(x1 - 1.18, 0, k0 + 0.45), radius: 0.85, label: 'The fridge', hint: 'his own, and full' });
    // the island: a stone top on a dark block, two stools, a bowl of limes, the mail
    const ix = x1 - 2.1, i0 = -8.05, i1 = -5.75;
    k.box(satin, lift(L.accent, 0.9), ix, 0.45, (i0 + i1) / 2, 0.6, 0.86, i1 - i0 - 0.1);
    k.box(stone, top, ix - 0.04, 0.9, (i0 + i1) / 2, 0.8, 0.05, i1 - i0);
    b.collider(ix - 0.44, ix + 0.36, i0, i1, 0, 0.925, false);
    for (const s of [-1, 1]) {
      const q = (i0 + i1) / 2 + s * 0.55;
      k.cyl(cloth, L.runner, ix - 0.72, 0.64, q, 0.17, 0.17, 0.07, 18);
      k.cyl(metal, 0x2a2c30, ix - 0.72, 0.32, q, 0.02, 0.02, 0.6, 10);
      k.cyl(metal, 0x2a2c30, ix - 0.72, 0.012, q, 0.18, 0.19, 0.024, 18);
      b.collider(ix - 0.88, ix - 0.56, q - 0.16, q + 0.16, 0, 0.67, false);
      k.cyl(metal, 0x2a2c30, ix, H - 0.42, q, 0.004, 0.004, 0.84, 5);
      k.cyl(satin, L.metal, ix, 1.92, q, 0.06, 0.15, 0.17, 18);
      k.cyl(glow, 0xffe4b4, ix, 1.835, q, 0.13, 0.13, 0.012, 18);
    }
    k.cyl(stone, 0xf0ede6, ix + 0.05, 0.965, i1 - 0.4, 0.17, 0.08, 0.09, 20);
    for (let i = 0; i < 6; i++) k.add(new THREE.SphereGeometry(0.04, 10, 8), satin, i % 3 ? 0x7ab83a : 0xe8d048, ix + 0.05 + Math.cos(i * 1.05) * 0.075 * (i ? 1 : 0), 1.0 + (i ? 0 : 0.03), i1 - 0.4 + Math.sin(i * 1.05) * 0.075 * (i ? 1 : 0));
    for (let i = 0; i < 4; i++) k.box(matte, [0xf4f0e8, 0xe8dcc0, 0xf4f0e8, 0xd8e4f0][i], ix - 0.1 + i * 0.02, 0.928 + i * 0.004, i0 + 0.5, 0.22, 0.003, 0.11, 0.3 + i * 0.5);
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(ix - 1.15, 0, i0 + 0.35), radius: 0.8, label: 'The mail', hint: 'four envelopes', say: () => 'Three are from the bank. One says TO THE CAT OF THE HOUSE. That is a catalog.' });
    b.light(0xffe2b4, 2.6, 7, ix - 0.3, 2.35, (i0 + i1) / 2); // (soft, and well off anything white: close to it the counter and the walls burn out)

    // ---- a lamp by the sofa, a tall plant by the glass
    k.cyl(metal, L.metal, x0 + 0.42, 0.78, sz + 1.62, 0.013, 0.013, 1.56, 8);
    k.cyl(metal, L.metal, x0 + 0.42, 0.012, sz + 1.62, 0.15, 0.15, 0.024, 18);
    k.cyl(glow, 0xffdca0, x0 + 0.42, 1.66, sz + 1.62, 0.13, 0.2, 0.28, 18);
    b.light(0xffe0b0, 2.6, 8, x0 + 1.5, 1.9, sz + 1.0);
    k.cyl(satin, WHITE, x0 + 0.42, 0.2, -0.62, 0.2, 0.15, 0.4, 18);
    k.cyl(matte, 0x2a1c12, x0 + 0.42, 0.39, -0.62, 0.18, 0.18, 0.02, 16);
    k.cyl(matte, 0x6a5238, x0 + 0.42, 0.72, -0.62, 0.014, 0.022, 0.7, 7);
    for (let i = 0; i < 15; i++) {
      const g = new THREE.SphereGeometry(1, 8, 6);
      g.scale(0.13, 0.012, 0.075);
      g.translate(0.17, 0, 0);
      k.add(g, vcMat(0.6), i % 3 ? 0x3f7a42 : 0x5a9a50, x0 + 0.42, 0.78 + i * 0.045, -0.62, i * 2.4, 0, 0.55 - i * 0.05);
    }
    b.collider(x0 + 0.2, x0 + 0.64, -0.84, -0.4, 0, 0.9, false);

    // ---- the bathroom, the hall; his bowls and his box by the door
    wetAndOut(c, { hall: HALL, deep: BATH_D });
    const hx = x1 - HALL - 0.1, hz = back + BATH_D + 0.32;
    k.box(cloth, 0x5a6a78, hx - 0.62, 0.012, hz, 0.62, 0.012, 0.36);
    for (const s of [-1, 1]) {
      k.cyl(steel, 0xc8ccd0, hx - 0.62 + s * 0.15, 0.04, hz, 0.1, 0.12, 0.06, 20);
      k.cyl(matte, s < 0 ? 0x7a4a2a : 0x9cc4d8, hx - 0.62 + s * 0.15, 0.069, hz, 0.085, 0.085, 0.004, 18);
    }
    const lx = x0 + 0.42;
    k.box(satin, 0x8a9aa4, lx, 0.09, hz + 0.02, 0.6, 0.18, 0.44);
    k.box(matte, 0xd8d0c0, lx, 0.165, hz + 0.02, 0.53, 0.04, 0.37);
    k.box(satin, 0x8a9aa4, lx, 0.34, hz - 0.18, 0.6, 0.34, 0.03);
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(lx + 0.75, 0, hz + 0.1), radius: 0.6, label: 'His box', hint: 'a moment, please', say: () => 'Fresh sand. The Mojave is right outside, and he prefers this.' });
    k.flush(b.root);
  };
}
