import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { diningTable } from './diningKit';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { mat } from './props';
import { bottles, lining, planks, screen } from './roadsideInterior';
import { ceilRect, floorRect, gateOf } from './walkinKit';
import { BETWEEN, CAFE, CAFE_DOOR, CASINO, DOOR } from '../realMap/aztecInnFacts.ts';
import './aztecInnCatalogs';

/*
 * The Aztec Inn inside, after photographs: a low room under gold mirror tiles, ceiling fans that turn slowly, a black bar with poker screens in its top and
 * brass legs under its stools, a dark window behind it with the neon seen from the back, video poker with lit crowns; beside it the cafe with the kitchen
 * hatch, the breakfast counter and red chairs. World metres (realMap/aztecInnFacts.ts).
 */
const INK = 0x141418;
const TEAL = 0x2b9d9f;
const CREAM = 0xd8c48a;
const CY = 3.9;
const BAR: BarLook = { top: 0x18181c, front: 0x101014, trim: 0xb89040, stool: 0x141418, glow: 0xffb050, bartender: [0x2a2a30, 0x141418] };

const rand = (seed: number) => {
  let q = seed;
  return (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
};

/** The carpet: small diamonds and steps in dark green, red and gold, worn along the middle. */
const steps = (): THREE.MeshStandardMaterial =>
  carpet('aztec-carpet', '#23261c', (ctx, S, wrap) => {
    const C = ['#6a2a1c', '#8a6a2c', '#2c4a3c', '#4a3420'];
    const n = 8;
    const q = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const [x, y] = [(i + 0.5) * q, (j + 0.5) * q];
      for (let k = 0; k < 4; k++) {
        const s = q * (0.46 - k * 0.11);
        ctx.fillStyle = C[(i + j * 3 + k) % 4];
        ctx.beginPath();
        // (a diamond with steps for sides)
        const m = 4;
        for (let t = 0; t < m * 4; t++) {
          const [side, u] = [Math.floor(t / m), (t % m) / m];
          const [a, b] = [[s * u, -s * (1 - u)], [s * (1 - u), s * u], [-s * u, s * (1 - u)], [-s * (1 - u), -s * u]][side];
          const p = t % 2 ? 0.82 : 1;
          if (t) ctx.lineTo(x + a * p, y + b * p);
          else ctx.moveTo(x + a * p, y + b * p);
        }
        ctx.fill();
      }
    }
    const r = rand(9);
    for (let i = 0; i < 70; i++) wrap(r() * S, r() * S, 40, (x, y) => {
      ctx.fillStyle = 'rgba(14,12,8,0.2)';
      ctx.beginPath();
      ctx.ellipse(x, y, 12 + r() * 22, 8, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    });
  });

/** The ceiling: gold mirror tiles two feet wide in a thin brass grid, the room's lamps swimming in them. */
const mirrors = (): THREE.MeshStandardMaterial =>
  carpet('aztec-mirrors', '#3a2a10', (ctx, S) => {
    const r = rand(31);
    const n = 6;
    const q = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const g = ctx.createLinearGradient(i * q, j * q, (i + 1) * q, (j + 1) * q);
      const k = r();
      g.addColorStop(0, ['#6a4c1c', '#4c3412', '#7a5a24', '#58401a'][Math.floor(k * 4)]);
      g.addColorStop(0.5, k > 0.6 ? '#a07a34' : '#5a4018');
      g.addColorStop(1, '#3a2a10');
      ctx.fillStyle = g;
      ctx.fillRect(i * q + 2, j * q + 2, q - 4, q - 4);
    }
    ctx.fillStyle = '#c8a04c';
    for (let i = 0; i < n; i++) {
      ctx.fillRect(i * q - 1, 0, 2, S);
      ctx.fillRect(0, i * q - 1, S, 2);
    }
  }, 0.75);

export const AZTEC_CAFE_LOOK = { floor: (): THREE.MeshStandardMaterial => planks('aztec-tile', '#6a5442', ['#a4826a', '#987860', '#ac8c72', '#9c7c66']), wall: 0xdccb9c, ceiling: 0xcfc4ac, lamp: 0xffe6bc };

export function buildAztecDoors(b: WorldBuilder): void {
  lining(b, DOOR, DOOR.x - (CASINO.x1 - 0.61), 0xd8cfc2, 0x7a6656, CY);
  lining(b, CAFE_DOOR, CAFE_DOOR.x - (CAFE.x1 - 0.4), 0xd8cfc2, 0x7a6656);
  // the doorway between the two rooms, filled over its head where the casino's own wall is open higher up
  b.box(BETWEEN.x, BETWEEN.h, CASINO.z1, BETWEEN.width, CY + 0.14 - BETWEEN.h, 1.2, mat(CREAM, 0.8), true);
}

/** A ceiling fan with four blades and three lamps, its middle at `y`. */
function fan(k: Kit, x: number, top: number, z: number, turn: number): void {
  k.cyl(vcMat(0.35, 0.7), 0x6a4c24, x, top - 0.14, z, 0.02, 0.02, 0.28, 6);
  k.cyl(vcMat(0.35, 0.7), 0x7a5a2c, x, top - 0.36, z, 0.13, 0.1, 0.18, 12);
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2;
    k.box(vcMat(0.6), i % 2 ? 0x5a3a1c : 0x66441f, x + Math.cos(a) * 0.44, top - 0.34, z - Math.sin(a) * 0.44, 0.66, 0.015, 0.14, a, 0.1);
  }
  for (let i = 0; i < 3; i++) {
    const a = turn + 0.5 + (i * Math.PI * 2) / 3;
    k.cyl(glowMat(), 0xffe9b8, x + Math.cos(a) * 0.12, top - 0.53, z - Math.sin(a) * 0.12, 0.035, 0.065, 0.12, 8);
  }
}

export function buildAztecCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const [w0, w1, n0, s1] = [x0 + 0.62, x1 - 0.62, z0 + 0.62, z1 - 0.62];
  const f = new Fitout(b, 'Aztec Inn Casino', [1024, 512]);
  const [bx, bz] = [1484.4, -3473.6];
  f.bar(bx, bz, 7.6, 2.6, BAR, 'az-bar', 'The Aztec Inn Bar', 'draft beer, an Aztec Sunrise, a pack of smokes', 57);
  // what is seen through the dark window behind the bar: the street, the neon from the back, shirts on hangers
  const night = f.sheet.add(620, 150, (ctx, w, hh) => {
    const g = ctx.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, '#0a0d16');
    g.addColorStop(1, '#1c1a20');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, hh);
    const r = rand(12);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = ['rgba(255,214,140,0.8)', 'rgba(255,110,80,0.7)', 'rgba(130,190,255,0.7)', 'rgba(255,255,240,0.7)'][i % 4];
      ctx.fillRect(r() * w, hh * (0.42 + r() * 0.26), 3 + r() * 9, 2);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(w * 0.62, hh * 0.24);
    ctx.scale(-1, 1);
    ctx.fillStyle = '#e8f0ff';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('BREAKFAST', 22, 0);
    ctx.fillStyle = '#ff7a5a';
    ctx.fillText('$5', 136, 0);
    ctx.restore();
    ['#f4f1ea', '#3a8ad0', '#d8c83a', '#3aa060', '#e8e4da', '#c83a5a'].forEach((c, i) => {
      const x = w * (0.1 + i * 0.16);
      ctx.fillStyle = c;
      ctx.fillRect(x - 13, hh * 0.72, 26, 34);
      ctx.fillRect(x - 22, hh * 0.72, 44, 11);
    });
    ctx.fillStyle = '#2a2622';
    for (let i = 0; i <= 5; i++) ctx.fillRect((i * w) / 5 - 3, 0, 6, hh);
  });
  const signs = [
    f.sheet.text(300, 90, 'AZTEC INN', '#5cf2e4', '#0c2426', '"Arial Black", Impact, sans-serif', '45 ROOMS  •  39 MACHINES  •  1 BAR'),
    f.sheet.text(300, 90, 'CAFE', '#ffd24a', '#5a1a12', '"Arial Black", Impact, sans-serif', 'THAI FOOD  •  BREAKFAST $5'),
    f.sheet.text(300, 90, 'HAND OF THE DAY', '#ffffff', '#123a7a', '"Arial Black", Impact, sans-serif', 'FOUR SEVENS PAY DOUBLE'),
  ];
  const paper = f.sheet.add(110, 150, (ctx, w, hh) => {
    ctx.fillStyle = '#f0ead2';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#28303c';
    ctx.textAlign = 'center';
    ctx.font = "italic bold 17px 'Segoe Script', 'Comic Sans MS', cursive";
    ['TODAY', 'larb  $10', 'no refunds', 'on larb'].forEach((t, i) => ctx.fillText(t, w / 2, 30 + i * 31, w - 12));
  });
  buildCasinoFloor(b, {
    id: 'aztec-inn',
    casinoName: 'Aztec Inn',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'east', at: DOOR.z, width: DOOR.half * 2, inner: true },
    extraEntrances: [{ side: 'south', at: BETWEEN.x, width: BETWEEN.width, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      plain: true,
      ceilingY: CY,
      ceil: 0x4a3614,
      trim: 0xb89040,
      cove: 0xffc060,
      wainscot: 0x3a2418,
      upperWall: CREAM,
      seat: 0x18181c,
      slotThemes: [1, 6, 3, 0],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0,
      wallFixtures: [{ kind: 'atm', side: 'east', u: -3470.6 }],
      paths: [[1481, 1483, z0 + 9, z1 - 0.7]],
      keepOut: [[x0, x1, z0, z1]],
    },
    carpet: ['#23261c', '#6a2a1c', '#8a6a2c'],
    wall: CREAM,
    ceiling: 0x4a3614,
    light: 0xffcf88,
    slots: { accent: '#4ab8ff', topper: 0x18181c, rows: [
      { x: 1486.3, z: -3467.5, count: 7, along: 'x', facing: Math.PI },
      { x: 1486.3, z: -3466.4, count: 7, along: 'x', facing: 0 },
      { x: 1487.7, z: s1 - 0.78, count: 6, along: 'x', facing: Math.PI },
      { x: w0 + 0.78, z: -3467.4, count: 6, along: 'z', facing: Math.PI / 2 },
      { x: w1 - 0.78, z: -3465.3, count: 4, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'Aztec Inn Slots',
    tables: [],
    felt: 0x1c5a50,
    guard: { kick: [DOOR.x + 1.6, DOOR.z] },
    pickups: [{ x: bx + 3, y: 1.3, z: bz + 1, amount: 5, label: 'Somebody’s Pack on the Bar' }],
    tourists: [{ pts: [[1491, -3474], [1490.6, -3469.8], [1482, -3469.8], [1482, -3463.8], [1482, -3469.8], [1490.6, -3469.8]], prop: 'yard-drink' }],
  });
  f.draw((k, _p, sheet) => {
    floorRect(k, steps(), w0, w1, n0, s1, 0.037, 3.2);
    ceilRect(k, mirrors(), w0, w1, n0, s1, CY - 0.012, 3.66);
    // the window behind the bar, in a black frame
    const mid = 1485.6;
    sheet.quad(k, night, mid, 2.05, n0 + 0.05, 10.4, 2.5, 0);
    for (const y of [0.76, 3.34]) k.box(vcMat(0.5), INK, mid, y, n0 + 0.06, 10.7, 0.12, 0.1);
    for (const s of [-1, 1]) k.box(vcMat(0.5), INK, mid + s * 5.29, 2.05, n0 + 0.06, 0.12, 2.6, 0.1);
    k.box(vcMat(0.5), 0x2a1c14, mid, 0.42, n0 + 0.28, 10.4, 0.7, 0.44);
    bottles(k, mid, 0.8, n0 + 0.3, 9.6, 1, 0, 0xffd090, 14);
    // screens over both ends of the bar, brass rails, the poker screens sunk in its top
    for (const [u, ry] of [[-2.4, 0], [0.8, 0], [-0.8, Math.PI], [2.4, Math.PI]] as const) screen(k, bx + u, 2.9, bz + (ry ? -0.3 : 0.3), 1.2, ry, Math.round(u * 3 + 20));
    k.box(vcMat(0.6), INK, bx, 3.38, bz, 6.2, 0.1, 0.7);
    for (const s of [-2.6, 2.6]) k.box(vcMat(0.35, 0.7), 0xb89040, bx + s, (3.4 + CY) / 2, bz, 0.06, CY - 3.4, 0.06);
    for (let u = -3.1; u <= 3.2; u += 1.03) for (const s of [-1, 1]) {
      k.box(vcMat(0.4), INK, bx + u, 1.17, bz + s * 1.02, 0.5, 0.05, 0.36);
      k.box(glowMat(), [0x2f7de0, 0x3a9ae8, 0x2456c0][Math.round(u * 3 + 20) % 3], bx + u, 1.2, bz + s * 1.02, 0.42, 0.012, 0.28);
    }
    // mirrored posts, fans, cans of light
    for (const [x, z] of [[1482.2, -3470], [1490.4, -3470]]) {
      k.box(vcMat(0.12, 0.8), 0xc8a04c, x, CY / 2, z, 0.34, CY, 0.34);
      for (const y of [0.1, 1.2, 2.4]) k.box(vcMat(0.3, 0.7), 0x8a6a2c, x, y, z, 0.37, 0.05, 0.37);
    }
    for (const [i, [x, z]] of [[1481.4, -3476], [1488.2, -3476.2], [1485, -3469.9], [1491.4, -3472.4], [1484.6, -3463.6], [1490.6, -3463.4]].entries()) fan(k, x, CY, z, i * 0.7);
    for (let x = w0 + 1; x < w1; x += 2.1) for (let z = n0 + 1; z < s1; z += 2.6) k.cyl(glowMat(), 0xffe4a8, x, CY - 0.03, z, 0.07, 0.07, 0.02, 10);
    sheet.quad(k, signs[0], w0 + 0.05, 3.1, -3474.4, 3, 0.9, Math.PI / 2);
    sheet.quad(k, paper, w0 + 0.05, 1.7, -3472.2, 0.62, 0.86, Math.PI / 2);
    sheet.quad(k, signs[1], BETWEEN.x + 0.02, 3.12, s1 - 0.05, 2.4, 0.72, Math.PI);
    sheet.quad(k, signs[2], 1488.4, 3.12, s1 - 0.05, 2.6, 0.78, Math.PI);
  });
  f.finish('aztec-inn', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: DOOR.z, width: DOOR.half * 2 }, { side: 'south', at: BETWEEN.x, width: BETWEEN.width }]));
}

export function buildAztecCafe(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CAFE;
  const f = new Fitout(b, 'Aztec Inn Cafe', [1024, 512]);
  f.food(x0 + 0.42, -3454.4, Math.PI / 2, 5.4, 3.2, 0x1a1a1e, { text: 'THAI FOOD', fg: '#ffffff', bg: '#1c3a9a', sub: 'NOODLES  •  CURRY  •  PHO' }, 'az-thai', 'Thai Food at the Aztec Inn', 'pad thai, larb, a bowl of pho', 0xffd9a0, [0xe8a02c, 0xc8501c], { shirt: 0x1a1a1e, vest: 0xb0281c });
  f.food(1485.2, z1 - 0.42, Math.PI, 4.8, 3.2, 0x7a1c14, { text: 'BREAKFAST $5', fg: '#fff2c0', bg: '#b0281c', sub: 'ALL DAY  •  ALL NIGHT' }, 'az-breakfast', 'The Breakfast Counter', 'two eggs and bacon for five dollars', 0xffe0a8, [0xf0c850, 0x8a3a1c], { shirt: 0xf2efe6, vest: 0x2a2a30 });
  let i = 0;
  for (const [x, z] of [[1484.6, -3457.6], [1487.8, -3457.6], [1484.2, -3454.6], [1487.2, -3455.2]]) diningTable(f, x, z, 0x8a5a34, 0xc0281c, i++ % 3 === 0);
  const plates = f.sheet.add(420, 130, (ctx, w, hh) => {
    ctx.fillStyle = '#c83a1c';
    ctx.fillRect(0, 0, w, hh);
    const r = rand(44);
    for (let q = 0; q < 4; q++) {
      const [x, y] = [w * (0.13 + q * 0.247), hh * 0.5];
      ctx.fillStyle = '#f6f2e8';
      ctx.beginPath();
      ctx.arc(x, y, 44, 0, Math.PI * 2);
      ctx.fill();
      for (let i2 = 0; i2 < 24; i2++) {
        ctx.fillStyle = ['#e8a02c', '#c8541c', '#5aa03a', '#f4dc9a', '#8a4020'][Math.floor(r() * 5)];
        const [a, d] = [r() * 6.28, r() * 27];
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + r() * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  const sign = f.sheet.text(300, 80, 'CASINO', '#5cf2e4', '#0c2426', '"Arial Black", Impact, sans-serif', 'THROUGH HERE');
  f.draw((k, _p, sheet) => {
    // pictures of dinner over the doorway's wall, a teal stripe round the room, tubes in the ceiling
    sheet.quad(k, plates, 1486.4, 2.5, z0 + 0.44, 4.6, 1.42, 0);
    sheet.quad(k, sign, BETWEEN.x, 2.95, z0 + 0.44, 1.8, 0.48, 0);
    k.box(vcMat(0.6), TEAL, (1483.1 + x1 - 0.4) / 2, 1.06, z0 + 0.43, x1 - 0.4 - 1483.1, 0.1, 0.03);
    k.box(vcMat(0.6), TEAL, x1 - 0.43, 1.06, -3457.3, 0.03, 0.1, 4.6);
    for (const x of [1481.4, 1484.4, 1487.4]) for (const z of [-3457.6, -3453]) {
      k.box(vcMat(0.6), 0xe8e0cc, x, h - 0.05, z, 0.5, 0.06, 2.2);
      k.box(glowMat(), 0xfff0cc, x, h - 0.09, z, 0.36, 0.02, 2.1);
    }
    for (const [q, [x, z]] of [[1483, -3455.6], [1486.4, -3452.9]].entries()) fan(k, x, h, z, q * 0.9);
    screen(k, x1 - 0.55, 2.6, -3457.6, 1.3, -Math.PI / 2, 4);
  });
  f.finish('aztec-cafe', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: CAFE_DOOR.z, width: CAFE_DOOR.half * 2 }, { side: 'north', at: BETWEEN.x, width: BETWEEN.width }]));
}
