import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glowMat, vcMat } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { floorRect, gateOf, pottedPalm } from './walkinKit';

/*
 * The Sahara's casino, made for the true-size map from pictures of its present floor (after the 2020s rebuild, not the old Moroccan one): a carpet of gold, red
 * and plum crossed by broad black waves, round ceilings of bent wood slats with light behind them, columns of rippled metal, chandeliers of fringe hung
 * square round some of them, tan chairs with black backs, and the Casbar in the middle.
 * Numbers count from a spot under the porte-cochere, 5 m out from the doors: x east into the building, z south. The lobby lies behind the doors, the casino north of it.
 */
export const SA = { x0: 3, x1: 45, z0: -62, z1: -24.5, h: 9.4, door: 8.5 } as const;
const CY = 6;
const BRONZE = 0x9a7448;
const GOLD = 0xd8a850;
const WOOD = 0xa9733f;
const BAR: BarLook = { top: 0x2a1c14, front: 0x8a5a30, trim: 0x5a3a22, stool: 0xb98a58, glow: 0xffb85a, bartender: [0x1a1416, 0x6a1a24] };

export const saharaCarpet = (): THREE.MeshStandardMaterial =>
  carpet('sahara', '#8a2a24', (ctx, S) => {
    const bands = ['#b8862e', '#8a2a24', '#5a2350', '#c79a3c', '#7a1f28', '#6a2f5c'];
    const y = (x: number, i: number): number => i * (S / 6) + Math.sin((x / S) * Math.PI * 2 + i * 0.9) * 40 + Math.sin((x / S) * Math.PI * 4 + i * 2.1) * 13;
    for (let r = -2; r < 9; r++) {
      const i = ((r % 6) + 6) % 6;
      const off = (r - i) * (S / 6);
      ctx.fillStyle = bands[i];
      ctx.beginPath();
      for (let x = 0; x <= S; x += 8) ctx.lineTo(x, off + y(x, i));
      for (let x = S; x >= 0; x -= 8) ctx.lineTo(x, off + y(x, i) + S / 3);
      ctx.fill();
    }
    ctx.strokeStyle = '#120b0c';
    for (let r = -2; r < 9; r++) {
      const i = ((r % 6) + 6) % 6;
      const off = (r - i) * (S / 6);
      ctx.lineWidth = i % 2 ? 9 : 17;
      ctx.beginPath();
      for (let x = 0; x <= S; x += 8) ctx.lineTo(x, off + y(x, i));
      ctx.stroke();
    }
  });

export function buildSahara(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h, door } = SA;
  const f = new Fitout(b, 'Sahara');
  const fringed: Array<[number, number]> = [[15.4, -32], [15.4, -47], [33, -39.5]];
  const plain: Array<[number, number]> = [[41.6, -32], [28.6, -55.4], [5.2, -39.6]];
  for (const [x, z] of [...fringed, ...plain]) f.solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, h, (k) => {
    // rippled metal: a stack of rounded rings
    for (let i = 0; i < 14; i++) k.cyl(vcMat(0.25, 0.8), i % 2 ? 0xb08a5a : 0x7c5c38, x, 0.2 + i * 0.4, z, i % 2 ? 0.5 : 0.56, i % 2 ? 0.56 : 0.5, 0.4, 18);
  });
  f.draw((k) => {
    for (const [x, z] of fringed) {
      // a lit tray in the ceiling and a square skirt of fringe
      k.box(glowMat(), 0xffd9a0, x, CY - 0.05, z, 3.4, 0.04, 3.4);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.3, 0.7), BRONZE, x + s * 1.75, CY - 0.12, z, 0.14, 0.24, 3.6);
        k.box(vcMat(0.3, 0.7), BRONZE, x, CY - 0.12, z + s * 1.75, 3.6, 0.24, 0.14);
      }
      for (let i = 0; i < 72; i++) {
        const u = ((i % 18) / 17 - 0.5) * 2.6;
        const side = Math.floor(i / 18);
        const [dx, dz] = [[u, -1.3], [1.3, u], [u, 1.3], [-1.3, u]][side];
        const len = 1.1 + Math.sin(i * 1.1) * 0.16;
        k.box(glowMat(), i % 3 ? 0xf0b868 : 0xffe2b0, x + dx, CY - 0.1 - len / 2, z + dz, 0.05, len, 0.05);
      }
    }
  });
  const bx = 26;
  const bz = -35;
  f.bar(bx, bz, 7, 0, BAR, 'sa-casbar', 'Casbar Lounge (Sahara)', 'a martini, a sunset in a glass', 74);
  // the wooden discs of the ceiling: slats bent in a wave, light round the rim
  const discs: Array<[number, number, number]> = [[bx, bz, 4.6], [23.6, -48.6, 3.8], [37, -48.6, 3.8], [8.6, -53, 3.4]];
  f.draw((k) => {
    for (const [x, z, r] of discs) {
      const rim = new THREE.TorusGeometry(r + 0.1, 0.09, 5, 44);
      rim.rotateX(Math.PI / 2);
      k.add(rim, glowMat(), 0xffc878, x, CY - 0.1, z);
      const back = new THREE.CircleGeometry(r + 0.05, 40);
      back.rotateX(Math.PI / 2);
      k.add(back, vcMat(0.9), 0x2a1a10, x, CY - 0.03, z);
      const n = Math.round(r * 9);
      for (let i = 0; i < n; i++) {
        const u = -r + ((i + 0.5) * 2 * r) / n;
        const half = Math.sqrt(Math.max(0, r * r - u * u));
        const segs = 5;
        for (let q = 0; q < segs; q++) {
          const w = -half + ((q + 0.5) * 2 * half) / segs;
          k.box(vcMat(0.55), i % 2 ? WOOD : 0x8d5c30, x + u, CY - 0.32 + Math.sin(u * 0.9 + w * 0.8) * 0.17, z + w, 0.11, 0.2, (2 * half) / segs + 0.02);
        }
      }
    }
  });
  f.food(x1 - 0.62, -55, -Math.PI / 2, 8, 4.2, 0x1a3a6a, { text: 'SPORTS GRILL', fg: '#ffffff', bg: '#16386e', sub: 'CRAB FRIES  •  WINGS  •  EVERY GAME' }, 'sa-crab', 'The Sports Grill (Sahara)', 'seasoned fries, wings, a pitcher', 0xffe8c0, [0xd8882a, 0xb8501e], { shirt: 0xf4efe6, vest: 0x16386e });
  for (const [i, [x, z]] of ([[8.6, -44.4], [8.6, -34.4]] as Array<[number, number]>).entries()) {
    f.lowTable(x, z, 0x3a2416, GOLD);
    f.chair(x - 1.4, z, Math.PI / 2, 0xb98a58, 0x141214, i === 0);
    f.chair(x + 1.4, z, -Math.PI / 2, 0xb98a58, 0x141214);
  }
  const name = f.sheet.text(512, 100, 'SAHARA', '#ffe0a0', '#2a1420', 'Georgia, "Times New Roman", serif', 'LAS VEGAS', '#d8a850');
  const wave = f.sheet.add(512, 200, (ctx, w, hh) => {
    ctx.fillStyle = '#2a1420';
    ctx.fillRect(0, 0, w, hh);
    for (const [i, c] of ['#d8a850', '#a8342c', '#7a3a6a', '#f0c878', '#c8642c'].entries()) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 14;
      ctx.beginPath();
      for (let x = -10; x <= w + 10; x += 8) ctx.lineTo(x, 34 + i * 33 + Math.sin(x / 62 + i * 0.7) * 17);
      ctx.stroke();
    }
  });

  buildCasinoFloor(b, {
    id: 'sahara',
    casinoName: 'Sahara',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'south', at: door, width: 7 },
    bare: ['west', 'east', 'north', 'south'],
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      trim: GOLD,
      cove: 0xffb85a,
      wainscot: 0x4a2a1a,
      upperWall: 0x8a5a40,
      seat: 0xb98a58,
      slotThemes: [2, 0, 6, 7, 4],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.85,
      wallFixtures: [
        { kind: 'sportsbook', side: 'north', u: 34, w: 12 },
        { kind: 'cage', side: 'west', u: -53, w: 8 },
        { kind: 'atm', side: 'west', u: -46.4 },
      ],
      paths: [[10.4, 13.6, z0 + 1, z1 - 0.6], [10.4, x1 - 1, -42.6, -40.6]],
      keepOut: [[bx - 6, bx + 6, bz - 5.6, bz + 5.6], [5, 10.4, -36, -33], [5, 10.4, -46, -43]],
    },
    carpet: ['#8a2a24', '#b8862e', '#5a2350'],
    wall: 0x7a5038,
    ceiling: 0xd8c8b0,
    light: 0xffd090,
    slots: { accent: '#ffb040', topper: 0xffb040, rows: [
      { x: 38.4, z: -28.6, count: 7, along: 'x', facing: 0 },
      { x: 38.4, z: -29.7, count: 7, along: 'x', facing: Math.PI },
    ] },
    slotLabel: 'Sahara Slots',
    tables: [
      { game: 'blackjack', x: 20.4, z: -46, label: 'Sahara Blackjack' },
      { game: 'blackjack', x: 26, z: -46, label: 'Sahara Blackjack' },
      { game: 'roulette', x: 20.4, z: -51.4, label: 'Sahara Roulette' },
      { game: 'craps', x: 26.2, z: -51.4, label: 'Sahara Craps' },
      { game: 'blackjack', x: 36.8, z: -48.4, label: 'Sahara Blackjack (High Limit)', vipOnly: true },
    ],
    felt: 0x7a1f2a,
    guard: { kick: [0, 0] },
    pickups: [{ x: 28.8, y: 1.35, z: -32.2, amount: 5, label: 'Casbar Pack' }],
    tourists: [
      { pts: [[12, -26], [12, -41.6], [30, -41.6], [12, -41.6]], prop: 'yard-drink' },
      { pts: [[12, -60], [12, -27]], prop: 'cig' },
    ],
  });

  f.draw((k, _p, sheet) => {
    floorRect(k, saharaCarpet(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 5.2);
    sheet.quad(k, name, 12, 3.8, z0 + 0.73, 6, 1.17, 0);
    sheet.quad(k, wave, x0 + 0.73, 3.4, -33, 7.4, 2.9, Math.PI / 2);
    sheet.quad(k, wave, x1 - 0.73, 3.4, -38, 7.4, 2.9, -Math.PI / 2);
    for (const [x, z] of [[4.4, -26], [43.6, -26]] as Array<[number, number]>) pottedPalm(k, x, z, 2.6, 0x7a4a2a);
  });
  f.finish('sahara', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: door, width: 7 }]));
}

/** The lobby behind the doors: the desk under the wave wall, a coffee counter, sofas, palms. */
export function buildSaharaLobby(b: WorldBuilder): void {
  const f = new Fitout(b, 'Sahara');
  // the desk faces the doors: its lit name is the first thing he sees
  f.desk(10.65, 0, -Math.PI / 2, 9, { body: 0x8a5a30, top: 0x2a1c14, line: 0xffc060, back: 0x4a2418, shirt: 0xf4efe6, vest: 0x6a1a24 }, { text: 'SAHARA', sub: 'REGISTRATION', fg: '#ffe0a0', bg: '#2a1420' });
  f.food(9.25, 7.55, Math.PI, 5.4, 4.2, 0x5a3420, { text: 'LOBBY COFFEE', fg: '#ffe8c0', bg: '#4a2414' }, 'sa-coffee', 'Lobby Coffee (Sahara)', 'a date latte, a cinnamon roll', 0xffe0b0, [0xb9702f, 0xf0d8a8], { shirt: 0xf4efe6, vest: 0x4a2414 });
  f.sofa(7.2, 5.1, Math.PI / 2, 2.4, 0xb98a58, 0x141214, [0.6]);
  f.sofa(7.2, -10.4, Math.PI / 2, 2.8, 0xb98a58, 0x141214);
  for (const z of [-7.4, 3.4]) f.solid(6.7, 7.6, z - 0.45, z + 0.45, 1.2, (k) => pottedPalm(k, 7.15, z, 2.2, 0x7a4a2a));
  f.draw((k) => {
    floorRect(k, saharaCarpet(), 6.4, 10.2, -13.6, 4.6, 0.036, 5.2);
    for (const [x, z, r] of [[8.9, 0, 2.4]] as Array<[number, number, number]>) {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const u = -r + ((i + 0.5) * 2 * r) / n;
        const half = Math.sqrt(r * r - u * u);
        k.box(vcMat(0.55), i % 2 ? WOOD : 0x8d5c30, x + u, 5.0 + Math.sin(u * 1.6) * 0.14, z, 0.13, 0.2, half * 2);
      }
      const rim = new THREE.TorusGeometry(r + 0.1, 0.08, 5, 40);
      rim.rotateX(Math.PI / 2);
      k.add(rim, glowMat(), 0xffc878, x, 5.15, z);
    }
  });
  f.finish('sahara-lobby', gateOf(6, 12.5, -14, 8, 6, [{ side: 'west', at: 0, width: 4.4 }, { side: 'north', at: 8.5, width: 7 }]));
}
