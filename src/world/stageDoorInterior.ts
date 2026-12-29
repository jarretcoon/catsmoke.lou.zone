import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glassMat, glowMat, vcMat } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { fixtureSpot } from './walkinFixtures';
import { bottles, lining, pendant, planks, screen } from './roadsideInterior';
import { mat } from './props';
import { floorRect, gateOf } from './walkinKit';
import { BETWEEN, CASINO, DOOR, LIQUOR, LIQUOR_DOOR } from '../realMap/stageDoorFacts.ts';
import './smallCasinoCatalogs';

/*
 * The Stage Door inside: one low dark room with the bar in it, screens over the bottles, machines round the walls, stickers on everything, the hot dog
 * counter by the door; and the liquor store behind it with its cold cases. World metres (realMap/stageDoorFacts.ts).
 */
const INK = 0x141418;
const RED = 0xb01c16;
const YELLOW = 0xffd428;
const CY = 4.1;
const BAR: BarLook = { top: 0x1c1410, front: 0x3a1a14, trim: 0x8a6a3a, stool: 0x1a1a1e, glow: 0xffa040, bartender: [0x141418, 0x141418] };
const PAINTS = [0xf2f0ea, 0xe8352c, 0xf0c02c, 0x2f7de0, 0x2fb060, 0xf07aa8, 0xff8a2c, 0x8a50d0];

const loud = (): THREE.MeshStandardMaterial =>
  carpet('stage-loud', '#1c1414', (ctx, S, wrap) => {
    for (let i = 0; i < 30; i++) wrap((i * 167) % S, (i * 113) % S, 70, (x, y) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i * 0.9);
      ctx.fillStyle = ['rgba(176,28,22,0.75)', 'rgba(212,160,40,0.7)', 'rgba(40,90,60,0.7)'][i % 3];
      if (i % 2) ctx.fillRect(-34, -7, 68, 14);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 1.4);
        ctx.fill();
      }
      ctx.restore();
    });
    // forty years of feet
    for (let i = 0; i < 60; i++) wrap((i * 211) % S, (i * 149) % S, 40, (x, y) => {
      ctx.fillStyle = 'rgba(12,8,8,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y, 16 + (i % 5) * 5, 9, i, 0, Math.PI * 2);
      ctx.fill();
    });
  });

export function buildStageDoors(b: WorldBuilder): void {
  lining(b, DOOR, DOOR.z - (CASINO.z1 - 0.61), INK, 0x4a4640, 4.24);
  lining(b, LIQUOR_DOOR, LIQUOR.x0 + 0.4 - LIQUOR_DOOR.x, RED, 0xa8a49a);
  // the doorway between the two rooms, filled over its head where the casino's own wall is open higher up
  b.box(BETWEEN.x, BETWEEN.h, CASINO.z0, BETWEEN.width, 4.24 - BETWEEN.h, 1.2, mat(0x2a2022, 0.8), true);
}

export function buildStageCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, 'Stage Door Casino', [1024, 512]);
  const [bx, bz] = [387.6, 0.5];
  f.bar(bx, bz, 8, 2.6, BAR, 'sd-bar', 'The Stage Door Bar', 'a two-dollar beer, a hot dog, the purple drink', 61);
  f.food(x0 + 0.62, 5.6, Math.PI / 2, 3.4, 3.1, RED, { text: 'HOT DOGS', fg: '#ffd428', bg: '#b01c16', sub: '1/4 LB  •  ALL BEEF' }, 'sd-dog', 'Hot Dogs at the Stage Door', 'a quarter pound of beef in a bun', 0xffc060, [0x8a3a1c, 0xe0a860], { shirt: 0xf4efe6, vest: 0xb01c16 });
  const name = f.sheet.add(420, 150, (ctx, w, hh) => {
    ctx.fillStyle = '#f4c524';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#c4211a';
    ctx.fillRect(12, 88, w - 24, 50);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "italic bold 62px 'Segoe Script', 'Brush Script MT', cursive";
    ctx.fillText('Stage Door', w / 2, 46, w * 0.9);
    ctx.fillStyle = '#fff2c0';
    ctx.font = 'bold 38px Rockwell, Georgia, serif';
    ctx.fillText('CASINO', w / 2, 114, w * 0.8);
  });
  const signs = [
    f.sheet.text(300, 90, '$2 BEER', '#ffd428', '#10240f', '"Arial Black", Impact, sans-serif', 'EVERY HOUR IS HAPPY'),
    f.sheet.text(300, 90, 'CASH ONLY', '#ffffff', '#7a1014', '"Arial Black", Impact, sans-serif', 'NO TABS  •  NO CREDIT  •  NO WHINING'),
    f.sheet.text(300, 90, 'EST. 1976', '#141418', '#f2f0ea', 'Rockwell, Georgia, serif', 'FIFTY YEARS OF ONE MORE'),
  ];
  buildCasinoFloor(b, {
    id: 'stage-door',
    casinoName: 'Stage Door',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'south', at: DOOR.x, width: DOOR.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: BETWEEN.x, width: BETWEEN.width, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      ceil: 0x2a2624,
      trim: 0x8a6a3a,
      cove: 0xff5a3a,
      wainscot: 0x2a1612,
      upperWall: 0x3a2422,
      seat: 0x1a1a1e,
      slotThemes: [0, 7, 5, 2],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0,
      wallFixtures: [{ kind: 'atm', side: 'west', u: 10 }],
      paths: [[381.4, 384, z0 + 0.8, z1 - 0.7]],
      keepOut: [[x0, x1, z0, z1]],
    },
    carpet: ['#1c1414', '#b01c16', '#d4a028'],
    wall: 0x2a2022,
    ceiling: 0x2a2624,
    light: 0xffb060,
    slots: { accent: '#ffd428', topper: RED, rows: [
      { x: 390.6, z: 11.7, count: 7, along: 'x', facing: Math.PI },
      { x: 394.8, z: 6.1, count: 6, along: 'z', facing: -Math.PI / 2 },
      { x: 388.6, z: 6.3, count: 5, along: 'x', facing: Math.PI },
      { x: 388.6, z: 7.4, count: 5, along: 'x', facing: 0 },
    ] },
    slotLabel: 'Stage Door Slots',
    tables: [],
    felt: 0x4a1014,
    guard: { kick: [DOOR.x, DOOR.z + 1.8] },
    pickups: [{ x: bx + 3.2, y: 1.3, z: bz + 1, amount: 4, label: 'Somebody’s Pack on the Bar' }],
    tourists: [{ pts: [[382.8, 11.6], [382.8, 3.4], [392.6, 4], [382.8, 3.4]], prop: 'yard-drink' }],
  });
  f.draw((k, _p, sheet) => {
    floorRect(k, loud(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 4);
    // screens and bottles over the bar's middle, the name at both ends
    k.box(vcMat(0.6), INK, bx, 3.62, bz, 7.6, 0.2, 1.5);
    for (const s of [-3.6, 3.6]) k.box(vcMat(0.6), INK, bx + s, (3.7 + CY) / 2, bz, 0.12, CY - 3.7, 0.12);
    for (const [u, q] of [[-2.5, 0], [0, 2], [2.5, 4]] as const) for (const [d, ry] of [[0.8, 0], [-0.8, Math.PI]] as const) screen(k, bx + u, 3.05, bz + d, 1.7, ry, q + (ry ? 1 : 0));
    for (const [u, ry] of [[-3.86, -Math.PI / 2], [3.86, Math.PI / 2]] as const) sheet.quad(k, name, bx + u, 3.05, bz, 1.7, 0.62, ry);
    for (let u = -3; u <= 3; u += 2) for (const d of [1.45, -1.45]) pendant(k, bx + u, 2.42, bz + d, CY, 0.13, 0xffb050, 0x8a1a14);
    // the video-poker tops of the bar
    for (let u = -3.3; u <= 3.4; u += 1.1) for (const s of [-1, 1]) k.box(glowMat(), [0x2f7de0, 0xe8352c, 0x2fb060][Math.round(u * 3 + 20) % 3], bx + u, 1.15, bz + s * 1.02, 0.4, 0.02, 0.3);
    // stickers on every wall: small flat boards, turned a little
    const wallOf = (n: number, seed: number, put: (s: number, y: number, w: number, hh: number, c: number, r: number) => void): void => {
      let q = seed;
      const r = (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < n; i++) put(r(), 1.3 + r() * 2.4, 0.12 + r() * 0.2, 0.08 + r() * 0.14, PAINTS[Math.floor(r() * PAINTS.length)], (r() - 0.5) * 0.6);
    };
    wallOf(90, 17, (s, y, w, hh, c, r) => k.box(vcMat(0.7), c, x0 + 1 + s * (392.4 - x0 - 1), y, z0 + 0.66, w, hh, 0.02, 0, 0, r));
    wallOf(60, 29, (s, y, w, hh, c, r) => k.box(vcMat(0.7), c, x0 + 0.66, y, -3.4 + s * 6.8, 0.02, hh, w, 0, r));
    wallOf(60, 43, (s, y, w, hh, c, r) => k.box(vcMat(0.7), c, x1 - 0.66, y, -3 + s * 5.2, 0.02, hh, w, 0, r));
    for (const [q, x] of [[0, 385.4], [1, 388.4], [2, 391.4]] as const) sheet.quad(k, signs[q], x, 3.4, z0 + 0.7, 2.2, 0.66, 0);
    // bare bulbs on a wire round the room
    for (let x = x0 + 1.4; x < x1; x += 1.1) for (const z of [z0 + 1, z1 - 1]) k.cyl(glowMat(), 0xffd890, x, CY - 0.16, z, 0.05, 0.05, 0.12, 6);
    for (const z of [z0 + 1, z1 - 1]) k.box(vcMat(0.6), INK, (x0 + x1) / 2, CY - 0.08, z, x1 - x0 - 1.6, 0.02, 0.02);
  });
  f.finish('stage-door', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DOOR.x, width: DOOR.half * 2 }, { side: 'north', at: BETWEEN.x, width: BETWEEN.width }]));
}

export const STAGE_LIQUOR_LOOK = { floor: (): THREE.MeshStandardMaterial => planks('stage-tile', '#8a867c', ['#c8c4b8', '#bcb8ac', '#d0ccc0', '#c0bcb0']), wall: 0xe4dcc8, ceiling: 0xd8d4ca, lamp: 0xfff0d8 };

export function buildStageLiquor(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LIQUOR;
  const f = new Fitout(b, 'Stage Door Liquor', [1024, 256]);
  const SHOP = ['sd-liquor', 'Stage Door Liquor'] as const;
  f.food(x1 - 0.42, -13.4, -Math.PI / 2, 5.2, 3.3, RED, { text: 'PACKAGED LIQUOR', fg: '#ffffff', bg: '#b01c16', sub: 'BAGS ARE FREE' }, ...SHOP, 'a tall can, a tiny whiskey, a sticker', 0xffd890, [0x7a4a1c, 0x2a5a30], { shirt: 0x2a3a6a, vest: 0xb01c16 });
  // the cold cases along the north wall
  f.solid(x0 + 0.6, x1 - 0.6, z0 + 0.4, z0 + 1.2, 2.4, (k) => {
    const [cx, w, z] = [(x0 + x1) / 2, x1 - x0 - 1.2, z0 + 0.8];
    k.box(vcMat(0.5), INK, cx, 0.2, z, w, 0.4, 0.8);
    k.box(vcMat(0.5), INK, cx, 2.35, z, w, 0.3, 0.8);
    k.box(glowMat(), 0xd8ecff, cx, 1.3, z - 0.36, w, 1.8, 0.02);
    bottles(k, cx, 0.62, z - 0.2, w - 0.2, 4, 0, 0xeaf6ff, 12);
    for (let i = 0; i <= 12; i++) k.box(vcMat(0.4, 0.5), 0x8a8f94, cx - w / 2 + (i * w) / 12, 1.3, z + 0.36, 0.07, 1.8, 0.07);
    k.box(glassMat(), 0xffffff, cx, 1.3, z + 0.38, w, 1.76, 0.02);
  });
  fixtureSpot(b, { catalog: SHOP[0], label: `${SHOP[1]} Cold Cases`, hint: 'the cold end of the store', x: x0 + 1.8, z: z0 + 1.6, ex: x1 - 1.8, ez: z0 + 1.6, radius: 1.5 });
  // two rows of shelves with bottles on both sides
  for (const [i, z] of [-19, -8.6].entries()) f.solid(386, 392, z - 0.42, z + 0.42, 1.75, (k) => {
    k.box(vcMat(0.5), 0xb8b2a4, 389, 0.12, z, 6, 0.24, 0.84);
    k.box(vcMat(0.5), 0xb8b2a4, 389, 0.95, z, 6, 1.6, 0.06);
    for (const [d, ry] of [[0.06, 0], [-0.06, Math.PI]] as const) bottles(k, 389, 0.42, z + d, 5.8, 3, ry, 0xfff0d0, 20 + i);
    for (const s of [-1, 1]) k.box(vcMat(0.5), RED, 389 + s * 2.98, 0.9, z, 0.05, 1.7, 0.84);
  });
  // souvenirs on the west wall: shirts, caps, dice
  f.solid(x0 + 0.4, x0 + 0.9, -22.6, -16, 2.2, (k) => {
    for (const y of [0.5, 1.1, 1.7, 2.15]) k.box(vcMat(0.5), 0x5a3a24, x0 + 0.64, y, -19.3, 0.48, 0.04, 6.6);
    for (let i = 0; i < 22; i++) for (const [j, y] of [0.52, 1.12, 1.72].entries()) k.box(vcMat(0.7), PAINTS[(i * 3 + j * 5) % 8], x0 + 0.66, y + 0.12, -22.4 + i * 0.295, 0.3, 0.2 + ((i + j) % 3) * 0.05, 0.22);
  });
  const signs = [f.sheet.text(440, 80, 'ICE COLD', '#ffffff', '#1a4a8a', '"Arial Black", Impact, sans-serif'), f.sheet.text(440, 80, 'SOUVENIRS', '#b01c16', '#f4c524', '"Arial Black", Impact, sans-serif'), f.sheet.text(440, 80, 'CASINO THIS WAY', '#ffd428', '#141418', '"Arial Black", Impact, sans-serif')];
  f.draw((k, _p, sheet) => {
    sheet.quad(k, signs[0], (x0 + x1) / 2, 2.95, z0 + 0.46, 4.4, 0.8, 0);
    sheet.quad(k, signs[1], x0 + 0.46, 2.8, -19.3, 4, 0.72, Math.PI / 2);
    sheet.quad(k, signs[2], BETWEEN.x - 0.6, 3.05, z1 - 0.44, 3, 0.55, Math.PI);
    for (const x of [386, 389, 392]) for (let z = z0 + 3; z < z1 - 1; z += 4.4) {
      k.box(vcMat(0.6), 0xe8e4da, x, h - 0.05, z, 0.5, 0.06, 2.4);
      k.box(glowMat(), 0xfff6e4, x, h - 0.09, z, 0.36, 0.02, 2.3);
    }
    // a wall of bottles south of the door
    bottles(k, 387.6, 0.7, z1 - 0.44, 8, 5, Math.PI, 0xffe0a0, 31);
    k.box(vcMat(0.5), 0x5a3a24, 387.6, 0.3, z1 - 0.62, 8.2, 0.6, 0.42);
    k.box(vcMat(0.4), YELLOW, 387.6, 2.75, z1 - 0.5, 8.2, 0.08, 0.2);
  });
  f.finish('stage-liquor', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: LIQUOR_DOOR.z, width: LIQUOR_DOOR.half * 2 }, { side: 'south', at: BETWEEN.x, width: BETWEEN.width }]));
}
