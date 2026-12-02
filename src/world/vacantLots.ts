import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import type { WorldBuilder } from './builder';
import { car, mat } from './props';
import { buildRentalCenter } from './rentalCenter';
import { L1, Merger, canvasTex, ground, v3 } from './southKit';
import { freewayBillboard, signBoard } from './westKit';

/** The few helpers that live in southStrip.ts (passed in, so this file never imports its caller). */
export interface LotKit {
  chainLink(b: WorldBuilder, mg: Merger, x0: number, z0: number, x1: number, z1: number, h?: number, barbed?: boolean): void;
  towerCrane(b: WorldBuilder, mg: Merger, x: number, z: number, mastH: number, jibL: number, color: number, phase: number, speed: number): void;
}

/**
 * The south-east lots, east of the Strip (x 20…107, z 531…794), dressed as what they really are: fenced, unbuilt
 * ground waiting for a developer. The Diamond lot now carries the stalled Nirvana Hotel (a nine-storey concrete
 * frame wrapped in netting behind plywood hoarding, a tower crane, site offices); the rear of every lot is fenced
 * and billboarded and the Reno Ave driveways are blocked with jersey barriers. The Recharge Zone convenience
 * store and fuel canopy stand on the Hacienda lot's south edge (x 66…102, z 766…794), and the Strip Rental Car
 * Center on its north-west corner (rentalCenter.ts).
 */
export function buildVacantLots(b: WorldBuilder, kit: LotKit): void {
  const mg = new Merger();
  buildNirvana(b, mg, kit);
  buildLotEdges(b, mg, kit);
  buildRechargeZone(b, mg);
  buildRentalCenter(b, mg, kit.chainLink);
  mg.flush(b);
}

const glow = (b: WorldBuilder, map: THREE.Texture, day: number, night: number): THREE.MeshStandardMaterial => {
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: day, roughness: 0.4 });
  b.nightGlow(m, day, night);
  return m;
};

// ---------------------------------------------------------------- the Nirvana Hotel shell

function buildNirvana(b: WorldBuilder, mg: Merger, kit: LotKit): void {
  const X0 = 80;
  const X1 = 106;
  const Z0 = 662;
  const Z1 = 694;
  ground(b, X0, X1, Z0, Z1, 0x8a7b64, L1);

  const conc = mat(0xa9a8a1, 0.92);
  const concD = mat(0x8c8b85, 0.95);
  const rebar = mat(0x5e3d2a, 0.7, 0.5);
  const FLOOR = 3.4;
  const Y0 = 0.45;
  const gx = (i: number) => 82.8 + i * 5.2;
  const gz = (j: number) => 668.4 + j * 5.2;
  const colH = (i: number) => (i <= 2 ? 10 : 9) * FLOOR; // the west three bays are one storey higher
  mg.box(concD, 93.2, 0.22, 676.2, 24, 0.44, 19, 0, true);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 4; j++) {
      const h = colH(i);
      mg.box(conc, gx(i), Y0 + h / 2, gz(j), 0.55, h, 0.55, 0, true);
      // reinforcing bars standing out of the column heads
      for (const [dx, dz] of [[-0.15, -0.15], [0.15, 0.15]]) mg.beam(rebar, v3(gx(i) + dx, Y0 + h, gz(j) + dz), v3(gx(i) + dx, Y0 + h + 1.7, gz(j) + dz), 0.022, 3);
    }
  }
  // floor slabs: eight complete, the ninth over three bays, the tenth over two
  for (let k = 1; k <= 8; k++) mg.box(conc, 93.2, Y0 + k * FLOOR, 676.2, 22, 0.3, 16.8, 0, true);
  mg.box(conc, 90.55, Y0 + 9 * FLOOR, 676.2, 16.7, 0.3, 16.8, 0, true);
  mg.box(conc, 87.9, Y0 + 10 * FLOOR, 676.2, 11.4, 0.3, 16.8, 0, true);
  // the lift and stair core, cast ahead of the frame, with its climbing formwork
  const coreTop = Y0 + 13 * FLOOR;
  const cx0 = 91.4;
  const cx1 = 97.6;
  const cz0 = 674.6;
  const cz1 = 681;
  mg.box(conc, (cx0 + cx1) / 2, coreTop / 2, cz0, cx1 - cx0, coreTop, 0.5, 0, true);
  mg.box(conc, (cx0 + cx1) / 2, coreTop / 2, cz1, cx1 - cx0, coreTop, 0.5, 0, true);
  mg.box(conc, cx0, coreTop / 2, (cz0 + cz1) / 2, 0.5, coreTop, cz1 - cz0, 0, true);
  mg.box(conc, cx1, coreTop / 2, (cz0 + cz1) / 2, 0.5, coreTop, cz1 - cz0, 0, true);
  const orange = mat(0xe8761a, 0.55, 0.3);
  mg.box(orange, (cx0 + cx1) / 2, coreTop + 0.2, (cz0 + cz1) / 2, cx1 - cx0 + 1.6, 0.25, cz1 - cz0 + 1.6);
  for (const [px, pz] of [[cx0 - 0.7, cz0 - 0.7], [cx1 + 0.7, cz0 - 0.7], [cx0 - 0.7, cz1 + 0.7], [cx1 + 0.7, cz1 + 0.7]]) {
    mg.beam(orange, v3(px, coreTop, pz), v3(px, coreTop + 3.2, pz), 0.06, 4);
  }
  mg.box(orange, (cx0 + cx1) / 2, coreTop + 3.2, cz0 - 0.7, cx1 - cx0 + 1.4, 0.1, 0.1);
  mg.box(orange, (cx0 + cx1) / 2, coreTop + 3.2, cz1 + 0.7, cx1 - cx0 + 1.4, 0.1, 0.1);
  b.collider(82.2, 104.2, 667.8, 684.6, 0, Y0 + 10 * FLOOR, true);

  // safety netting round the open floors (orange mesh, see-through)
  const netTex = canvasTex(64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,122,26,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.strokeStyle = 'rgba(255,170,80,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();
  });
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  const netMat = new THREE.MeshStandardMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 });
  const net = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 1.1), uv.getY(i) * (h / 1.1));
    g.rotateY(ry);
    g.translate(x, y, z);
    mg.add(g, netMat);
  };
  const netY0 = Y0 + FLOOR;
  const netH = 7.4 * FLOOR;
  net(16.8, netH, 82, netY0 + netH / 2, 676.2, -Math.PI / 2);
  net(16.8, netH, 104.6, netY0 + netH / 2, 676.2, Math.PI / 2);
  net(22.4, netH, 93.2, netY0 + netH / 2, 667.5, Math.PI);
  net(22.4, netH, 93.2, netY0 + netH / 2, 685, 0);

  // work lights clamped to the floors (they come on at night)
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffe9a8, emissiveIntensity: 0.05 });
  b.nightGlow(lamp, 0.03, 2.6);
  for (const [k, z] of [[3, 671], [3, 681], [5, 676], [7, 671], [7, 681], [8, 676]] as Array<[number, number]>) mg.box(lamp, 82.7, Y0 + k * FLOOR + 0.6, z, 0.25, 0.4, 0.9);

  // plywood hoarding along the Strip side, printed with the developer's render, under the big sign
  b.collider(79.8, 80.2, Z0, Z1, 0, 2.6, true);
  mg.box(mat(0x1a2540, 0.8), 80, 1.3, (Z0 + Z1) / 2, 0.16, 2.6, Z1 - Z0, 0, true);
  const hoard = canvasTex(2048, 170, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#101a36');
    g.addColorStop(0.55, '#1b2b58');
    g.addColorStop(1, '#101a36');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d8b25a';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // a rendering of the finished tower, glass and gold, repeated along the hoarding
    for (let k = 0; k < 4; k++) {
      const tx = 90 + k * 500;
      const tg = ctx.createLinearGradient(tx, 20, tx + 90, 150);
      tg.addColorStop(0, '#7fb2e8');
      tg.addColorStop(1, '#d8b25a');
      ctx.fillStyle = tg;
      ctx.fillRect(tx, 24, 70, 126);
      ctx.fillRect(tx + 78, 56, 46, 94);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let r = 0; r < 12; r++) ctx.fillRect(tx + 6, 30 + r * 10, 58, 3);
    }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (let k = 0; k < 2; k++) {
      const ox = 240 + k * 1000;
      ctx.fillStyle = '#f1d27a';
      ctx.font = 'bold 74px Georgia, serif';
      ctx.fillText('NIRVANA', ox, 70);
      ctx.fillStyle = '#e8edf8';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText('HOTEL • CASINO • RESORT', ox, 124);
      ctx.fillStyle = '#ff9a3a';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillText('COMING SOON', ox + 480, 70);
      ctx.fillStyle = '#c9d2e8';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('SOUTH LAS VEGAS BLVD', ox + 480, 118);
    }
  });
  const hoardMat = glow(b, hoard, 0.12, 0.7);
  const hp = new THREE.PlaneGeometry(Z1 - Z0 - 0.4, 2.4);
  hp.rotateY(-Math.PI / 2);
  hp.translate(79.9, 1.3, (Z0 + Z1) / 2);
  mg.add(hp, hoardMat);
  const steel = mat(0x4a4e56, 0.5, 0.6);
  for (const z of [671.5, 684.5]) mg.beam(steel, v3(80.6, 0, z), v3(80.6, 9, z), 0.17, 6, 0.14, true);
  signBoard(b, 'NIRVANA', '#18112e', '#f1d27a', 14, 4, 80.2, 6.9, 678, -Math.PI / 2, 'HOTEL • CASINO • RESORT — COMING SOON', 0.24);

  // the other three sides of the compound: chain-link with barbed wire
  kit.chainLink(b, mg, X0, Z0, X1 - 0.4, Z0, 2.6, true);
  kit.chainLink(b, mg, X1 - 0.4, Z0, X1 - 0.4, Z1, 2.6, true);
  kit.chainLink(b, mg, X0, Z1, X1 - 0.4, Z1, 2.6, true);
  signBoard(b, 'DANGER • CONSTRUCTION SITE', '#f2c230', '#111111', 4.2, 0.9, 93, 2.1, Z1 + 0.16, 0, 'NO TRESPASSING • HARD HATS REQUIRED', 0.08);

  // the tower crane, site offices, a skip, a pallet of cement and a light tower
  kit.towerCrane(b, mg, 102, 690, 56, 38, 0xf2c230, 1.0, 0.05);
  const cab = mat(0xe9e9e4, 0.6);
  const trim = mat(0x2d6a9f, 0.6);
  const glass = mat(0x22303a, 0.3, 0.3);
  for (const [x, z] of [[85.5, 689.6], [96, 685.2]] as Array<[number, number]>) {
    mg.box(cab, x, 1.55, z, 9, 2.7, 2.6, 0, true);
    mg.box(trim, x, 2.85, z, 9.1, 0.18, 2.7);
    for (let w = 0; w < 4; w++) mg.box(glass, x - 3.2 + w * 2.1, 1.7, z - 1.32, 1.3, 0.9, 0.06);
    b.collider(x - 4.5, x + 4.5, z - 1.3, z + 1.3, 0, 2.9, true);
  }
  mg.box(mat(0x2f7a3c, 0.7), 84, 0.8, 683, 3, 1.5, 1.6, 0, true);
  b.collider(82.5, 85.5, 682.2, 683.8, 0, 1.6, true);
  mg.box(mat(0xc9bfa6, 0.9), 100.5, 0.5, 680, 2.2, 0.8, 1.6);
  mg.beam(steel, v3(104, 0, 665), v3(104, 8, 665), 0.1, 6);
  mg.box(lamp, 104, 8.3, 665, 2.0, 0.8, 0.4);
}

// ---------------------------------------------------------------- the lots' edges

function buildLotEdges(b: WorldBuilder, mg: Merger, kit: LotKit): void {
  // chain-link across the rear of every lot (the pale paving beyond x 107 is the airport side)
  for (const [z0, z1] of [[536, 622], [628, 660], [696, 712], [720, 792]]) kit.chainLink(b, mg, 106.5, z0, 106.5, z1, 2.6, true);
  // the Reno Ave driveways blocked with jersey barriers
  const barrier = mat(0xc4c4bc, 0.9);
  for (const zc of [575.5, 578.5, 581.5, 617.7, 620.7, 623.7]) {
    mg.box(barrier, 20.2, 0.4, zc, 0.6, 0.8, 2.9, 0, true);
    mg.box(barrier, 20.2, 0.05, zc, 0.9, 0.1, 2.9);
    b.collider(19.9, 20.5, zc - 1.45, zc + 1.45, 0, 0.8, true);
  }
  signBoard(b, 'NO TRESPASSING', '#c8202e', '#ffffff', 3, 0.8, 19.7, 2.1, 568, -Math.PI / 2, 'PRIVATE PROPERTY • LOT FOR SALE', 0.08);
  signBoard(b, 'LOT FOR SALE', '#ffffff', '#c8202e', 4.2, 1.0, 19.7, 2.1, 598, -Math.PI / 2, 'INFILL • UP TO 40 ACRES • STRIP FRONTAGE', 0.08);
  // two billboards on the rear fence line, facing the Strip
  freewayBillboard(b, mg, 104, 578, Math.PI / 2, 'MANDALAY BAY BEACH', 'WAVE POOL • LAZY RIVER • CABANAS — OPEN DAILY', '#0a4a6a', '#fff2c8');
  freewayBillboard(b, mg, 104, 752, Math.PI / 2, 'NIRVANA HOTEL & CASINO', 'COMING SOON TO THE SOUTH STRIP', '#18112e', '#f1d27a');

  // survey stakes with pink flags across the Hacienda lot, and a graded pad where the first building will go
  ground(b, 58, 100, 730, 764, 0xa89170, L1, 0.97);
  const stake = mat(0xd9c58a, 0.8);
  const flag = mat(0xff3a8c, 0.6);
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 5; j++) {
      const x = 61 + i * 7.2;
      const z = 733 + j * 7;
      mg.beam(stake, v3(x, 0, z), v3(x, 1, z), 0.022, 3);
      mg.box(flag, x + 0.13, 0.93, z, 0.26, 0.16, 0.02);
    }
  }
  // dirt mounds the grader left
  const dirt = mat(0x8a7452, 0.97);
  for (const [x, z, r] of [[72, 748, 2.6], [90, 756, 3.0], [64, 760, 2.2]] as Array<[number, number, number]>) {
    mg.at(dirt, new THREE.IcosahedronGeometry(r, 1).scale(1.3, 0.55, 1), x, r * 0.3, z, 0, true);
  }
}

// ---------------------------------------------------------------- Recharge Zone

/**
 * The Recharge Zone, a convenience store and fuel canopy on the south edge of the Hacienda lot, fronting Russell Rd
 * (x 66…102, z 766…794) across from Terminal 1: lit glass front and a pole sign by day and night.
 */
function buildRechargeZone(b: WorldBuilder, mg: Merger): void {
  const X0 = 66;
  const X1 = 102;
  const Z0 = 766;
  const Z1 = 794.3;
  ground(b, X0, X1, Z0, Z1, 0x35373d, L1);
  const paint = mat(0xe9e9e4, 0.8);
  for (let k = 0; k < 5; k++) mg.box(paint, 69 + k * 2.6, 0.045, 781.2, 0.12, 0.01, 4);

  // the store: a plain box, its glass front facing the pumps and Russell Rd (south)
  const wall = mat(0xe8e2d2, 0.8);
  mg.box(wall, 74, 1.9, 774, 12, 3.8, 8, 0, true);
  mg.box(mat(0x0b5a3a, 0.7), 74, 3.9, 774, 12.4, 0.3, 8.4);
  b.collider(68, 80, 770, 778, 0, 3.8, true);
  const front = canvasTex(640, 220, (ctx, w, h) => {
    ctx.fillStyle = '#fff3d4';
    ctx.fillRect(0, 0, w, h);
    const hues = ['#e8423a', '#2a8fd8', '#f2c230', '#3aa860', '#8a3ad8', '#f27a2a'];
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = '#b8a888';
      ctx.fillRect(14, 52 + r * 52, 270, 5);
      ctx.fillRect(356, 52 + r * 52, 270, 5);
      for (let c = 0; c < 18; c++) {
        ctx.fillStyle = hues[(c * 7 + r * 3) % hues.length];
        const ph = 20 + ((c * 5 + r) % 4) * 4;
        if (c < 9) ctx.fillRect(18 + c * 29, 52 + r * 52 - ph, 22, ph);
        else ctx.fillRect(360 + (c - 9) * 29, 52 + r * 52 - ph, 22, ph);
      }
    }
    ctx.fillStyle = '#7a7a72';
    ctx.fillRect(296, 10, 48, h - 10);
    ctx.fillStyle = '#d8f0ff';
    ctx.fillRect(302, 16, 36, h - 22);
    ctx.fillStyle = '#c8202e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OPEN 24 HRS', 320, 32);
    ctx.fillStyle = '#0b5a3a';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#ffe14a';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('ICE • LOTTERY • ENERGY DRINKS • SNACKS • COLD BEER', w / 2, h - 7);
  });
  const frontMat = glow(b, front, 0.4, 0.7);
  const fg = new THREE.PlaneGeometry(10.8, 3.2); // default normal +z: faces south
  fg.translate(74, 1.9, 778.04);
  mg.add(fg, frontMat);
  signBoard(b, 'RECHARGE ZONE', '#0b5a3a', '#ffe14a', 9, 1.0, 74, 4.55, 778.3, 0, 'CONVENIENCE • ICE • LOTTERY • 24 HRS', 0.18);

  // the fuel canopy and three pump islands
  const post = mat(0xd0d0cc, 0.5, 0.4);
  const roof = mat(0xf4f4f0, 0.5);
  for (const x of [83, 89, 95]) for (const z of [783.6, 788.6]) {
    mg.box(post, x, 2.5, z, 0.45, 5, 0.45, 0, true);
    b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 5, true);
  }
  mg.box(roof, 90, 5.15, 786.1, 16, 0.5, 7.4, 0, true);
  mg.box(mat(0x0b5a3a, 0.6), 90, 5.15, 782.4, 16.2, 0.6, 0.12);
  mg.box(mat(0x0b5a3a, 0.6), 90, 5.15, 789.8, 16.2, 0.6, 0.12);
  const under = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d8, emissiveIntensity: 0.05 });
  b.nightGlow(under, 0.02, 0.9);
  mg.box(under, 90, 4.86, 786.1, 14, 0.05, 5.6);
  const pump = mat(0xc8202e, 0.5, 0.3);
  const screen = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x9fe8ff, emissiveIntensity: 0.3 });
  b.nightGlow(screen, 0.3, 1.8);
  for (const x of [86, 90, 94]) {
    mg.box(mat(0x808080, 0.9), x, 0.1, 786.1, 1.4, 0.2, 4.4);
    mg.box(pump, x, 0.95, 785.4, 0.5, 1.5, 0.9, 0, true);
    mg.box(pump, x, 0.95, 786.8, 0.5, 1.5, 0.9, 0, true);
    mg.box(screen, x + 0.27, 1.35, 785.4, 0.02, 0.3, 0.34);
    mg.box(screen, x + 0.27, 1.35, 786.8, 0.02, 0.3, 0.34);
    b.collider(x - 0.4, x + 0.4, 783.9, 788.3, 0, 1.6, true);
  }
  signBoard(b, 'RECHARGE ZONE', '#0b5a3a', '#ffe14a', 6, 0.55, 90, 5.2, 790, 0, undefined, 0.1);

  // the pole sign at the Russell Rd corner, readable from the Strip side and from the road
  mg.beam(mat(0x4a4e56, 0.5, 0.6), v3(67.5, 0, 791.5), v3(67.5, 8.2, 791.5), 0.22, 8, 0.18, true);
  b.collider(67.1, 67.9, 791.1, 791.9, 0, 8, true);
  signBoard(b, 'RECHARGE ZONE', '#0b5a3a', '#ffe14a', 4.2, 2.6, 67.5, 8.6, 791.5, -Math.PI / 2, 'UNLEADED 4.19 • DIESEL 4.89', 0.3);

  // two customers at the pumps, a bin and an ice chest
  for (const [x, c, k, ry] of [[88, 0x2a6ab8, 'sedan', 0], [92, 0xd9d9d9, 'suv', Math.PI]] as Array<[number, number, 'sedan' | 'suv', number]>) {
    const cc = car(k, c);
    bakeGroup(cc.group);
    b.add(cc.group, x, 0, 786.1, ry);
    b.collider(x - 1.1, x + 1.1, 783.9, 788.3, 0, 1.6);
  }
  mg.box(mat(0x30343a, 0.6), 81.4, 0.55, 779.4, 0.7, 1.1, 0.7, 0, true);
  mg.box(mat(0x1e6ab8, 0.5), 80.6, 0.8, 774, 0.8, 1.6, 2.0, 0, true);
  b.collider(81, 81.8, 779, 779.8, 0, 1.1, true);
  b.collider(80.2, 81, 773, 775, 0, 1.6, true);
  b.zone('Recharge Zone', X0, X1, Z0, Z1);
}
