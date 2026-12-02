import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { lightPool, lotLight } from './backOfHouse';
import { mat } from './props';
import { L1, Merger, canvasTex, ground, v3 } from './southKit';
import { signBoard } from './westKit';

type ChainLink = (b: WorldBuilder, mg: Merger, x0: number, z0: number, x1: number, z1: number, h?: number, barbed?: boolean) => void;

/**
 * The Strip Rental Car Center on the north-west corner of the Hacienda lot (x 22…58, z 719…749), behind the lot's
 * Strip fence: a counter building whose lit glass front (Hertz, Avis, Enterprise, National, with agents and a queue)
 * faces the Strip, a fenced yard of rental cars in rows, a white airport shuttle bus nosed in by the north fence, and
 * a pole sign. Lot lights over warm pools carry it at night. (The real centre is off the airport's south side, past
 * the map edge, so the game stands one on the Strip with its shuttle to Terminal 1.)
 */
export function buildRentalCenter(b: WorldBuilder, mg: Merger, chainLink: ChainLink): void {
  const X0 = 22;
  const X1 = 58;
  const Z0 = 719;
  const Z1 = 749;
  ground(b, X0, X1, Z0, Z1, 0x3a3c42, L1);
  chainLink(b, mg, X0, Z0, X1, Z0, 2.4);
  chainLink(b, mg, X1, Z0, X1, Z1, 2.4);
  chainLink(b, mg, X0, Z1, X1, Z1, 2.4);

  // the counter building: a plain box, glass front facing the Strip (west)
  const BX0 = 25;
  const BX1 = 35;
  const BZ0 = 724;
  const BZ1 = 746;
  const bz = (BZ0 + BZ1) / 2;
  mg.box(mat(0xe6e2d6, 0.8), (BX0 + BX1) / 2, 2.3, bz, BX1 - BX0, 4.6, BZ1 - BZ0, 0, true);
  mg.box(mat(0x1f4a8a, 0.6), (BX0 + BX1) / 2, 4.75, bz, BX1 - BX0 + 0.4, 0.3, BZ1 - BZ0 + 0.4);
  b.collider(BX0, BX1, BZ0, BZ1, 0, 4.6, true);
  const front = canvasTex(1024, 220, (ctx, w, h) => {
    ctx.fillStyle = '#fff4dc';
    ctx.fillRect(0, 0, w, h);
    const brands: Array<[string, string, string]> = [
      ['HERTZ', '#f2c230', '#111111'],
      ['AVIS', '#c8202e', '#ffffff'],
      ['ENTERPRISE', '#1f8a4a', '#ffffff'],
      ['NATIONAL', '#0f5a3a', '#ffe9a0'],
    ];
    brands.forEach(([name, bg, fg], i) => {
      const x = 10 + i * 253;
      ctx.fillStyle = bg;
      ctx.fillRect(x, 14, 240, 54);
      ctx.fillStyle = fg;
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, x + 120, 42);
      // the counter, two agents and a queue
      ctx.fillStyle = '#9a8a6e';
      ctx.fillRect(x, 150, 240, 26);
      for (const px of [x + 72, x + 164]) {
        ctx.fillStyle = '#3a4252';
        ctx.fillRect(px - 14, 96, 28, 56);
        ctx.fillStyle = '#e8c9a0';
        ctx.beginPath();
        ctx.arc(px, 86, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#3d6a8c';
      for (let q = 0; q < 3; q++) ctx.fillRect(x + 22 + q * 22, 176, 14, 38);
    });
    ctx.fillStyle = '#1f4a8a';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#ffe9a0';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AIRPORT SHUTTLE EVERY 6 MINUTES  •  RETURNS AT THE REAR GATE', w / 2, h - 8);
  });
  const frontMat = new THREE.MeshStandardMaterial({ map: front, emissiveMap: front, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.4 });
  b.nightGlow(frontMat, 0.35, 0.8);
  const fg = new THREE.PlaneGeometry(BZ1 - BZ0 - 1, 4.0).rotateY(-Math.PI / 2); // faces west (the Strip)
  fg.translate(BX0 - 0.04, 2.25, bz);
  mg.add(fg, frontMat);
  signBoard(b, 'RENTAL CAR CENTER', '#1f4a8a', '#ffe9a0', 12, 1.2, BX0 - 0.2, 5.65, bz, -Math.PI / 2, 'ALL THE MAJOR BRANDS • SHUTTLE TO THE AIRPORT', 0.2);

  // the yard: four rows of rental cars nosed north-south (every colour a rental fleet has)
  const palette = [0xf2f2f0, 0x2a2d33, 0x9aa0a8, 0x1f3f7a, 0xb8201e, 0xd9d9d6, 0x6c7078].map((c) => mat(c, 0.45, 0.3));
  const glass = mat(0x1d2630, 0.2, 0.4);
  const paint = mat(0xe9e9e4, 0.8);
  let n = 0;
  for (const zc of [727.5, 733.5, 739.5, 745.2]) {
    for (let k = 0; k <= 8; k++) mg.box(paint, 37.4 + k * 2.5, 0.045, zc, 0.1, 0.01, 4.8);
    for (let k = 0; k < 8; k++) {
      if ((k * 7 + Math.round(zc)) % 11 === 0) continue; // a gap here and there, the cars that are out
      const x = 38.65 + k * 2.5;
      const body = palette[n++ % palette.length];
      mg.box(body, x, 0.62, zc, 1.8, 0.7, 4.3, 0, true);
      mg.box(glass, x, 1.2, zc - 0.1, 1.55, 0.5, 2.4);
      mg.box(body, x, 1.47, zc - 0.1, 1.5, 0.06, 2.2);
    }
    b.collider(37.4, 57.4, zc - 2.2, zc + 2.2, 0, 1.6, true);
  }

  // the airport shuttle: a white bus nosed in by the north fence
  const bus = mat(0xf4f4f2, 0.5);
  const bx = 49;
  const bzz = 721.6;
  mg.box(bus, bx, 1.65, bzz, 8.4, 2.5, 2.6, 0, true);
  mg.box(mat(0x1f4a8a, 0.5), bx, 1.2, bzz, 8.45, 0.5, 2.65);
  mg.box(glass, bx, 2.1, bzz + 1.33, 7.4, 0.9, 0.06);
  mg.box(glass, bx, 2.1, bzz - 1.33, 7.4, 0.9, 0.06);
  for (const wx of [-2.6, 2.6]) for (const wz of [-1.35, 1.35]) mg.box(mat(0x16171a, 0.9), bx + wx, 0.45, bzz + wz, 1.0, 0.9, 0.3);
  b.collider(bx - 4.2, bx + 4.2, bzz - 1.3, bzz + 1.3, 0, 2.9, true);
  signBoard(b, 'AIRPORT SHUTTLE', '#1f4a8a', '#ffffff', 4.4, 0.8, bx, 3.2, bzz + 1.45, 0, 'HARRY REID TERMINAL 1', 0.1);

  // a pole sign by the north-west corner, readable from the Strip
  mg.beam(mat(0x4a4e56, 0.5, 0.6), v3(23.4, 0, 721.5), v3(23.4, 7.4, 721.5), 0.2, 8, 0.16, true);
  b.collider(23.0, 23.8, 721.1, 721.9, 0, 7.4, true);
  signBoard(b, 'RENTAL CARS', '#1f4a8a', '#ffe9a0', 4.4, 2.2, 23.4, 7.9, 721.5, -Math.PI / 2, 'HERTZ • AVIS • ENTERPRISE', 0.26);

  // lot lights over warm pools
  for (const [x, z] of [[40, 723], [55, 731], [40, 742], [55, 746]] as Array<[number, number]>) {
    const l = lotLight(b);
    l.position.set(x, 0, z);
    b.add(l);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 9, true);
    lightPool(b, x, z, 18);
  }
  b.zone('Rental Car Center', X0, X1, Z0, Z1);
}
