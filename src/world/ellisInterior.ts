import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { diningTable } from './diningKit';
import { Kit, glowMat, vcMat } from './interiorKit';
import { booth, by, flat, foot, glassGate, heater, idlers, patioTable, ribbon, roomShell, screens, stage, stairs, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { ceilRect, floorRect, gateOf, pottedTree } from './walkinKit';
import { CASINO, ENTRY, FRONT_YARD, GALLERY, PUB, TO_CASINO, TO_PUB, TO_WINDOWS, TO_YARD, WINDOW_HALL, DOOR } from '../realMap/ellisFacts.ts';
import './ellisCatalogs';

/*
 * Ellis Island on Koval Lane, as it has been since the front was made new: a torn-paper carpet in rust, cream and black under a low dark ceiling with looping
 * ribbons of light; an oval bar of black tile and brass under a long wall of games; the hall of machines behind the big window; the Village Pub with its
 * plaid booths; and the Front Yard, the beer hall under the glass roof, with picnic tables, the kitchen's hatch, a gallery and the karaoke stage.
 */
const RED = 0xb3202a;
const CREAM = 0xefe6d6;
const WALNUT = 0x5a3522;
const BLACK = 0x15151a;
const BRASS = 0xc99a48;
const NAVY = 0x10182c;
const RIBBON = 0xffe6bc;
const STEEL = 0x9aa2a8;
const NAME = 'Ellis Island';
const BAR: BarLook = { top: 0x17171b, front: 0x1c1c22, trim: BRASS, stool: RED, glow: 0xffd9a0, bartender: [0x17181c, 0x7a1518] };

const torn = (): THREE.MeshStandardMaterial =>
  carpet('ellis-floor', '#8a4a30', (ctx, S, wrap) => {
    let s = 77;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    const tones = ['#e2d6be', '#1c1613', '#b06a44', '#5e3424', '#d2c2a4', '#33211a', '#a85c38', '#c9b796'];
    for (let i = 0; i < 150; i++) {
      const [x, y, len, wide, turn] = [r() * S, r() * S, 30 + r() * 62, 6 + r() * 14, (r() - 0.5) * 1.1 + (i % 3 ? 0 : 1.3)];
      const c = tones[i % tones.length];
      const bite = Array.from({ length: 12 }, () => r());
      wrap(x, y, len, (px, py) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(turn);
        ctx.fillStyle = c;
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const q = 0.62 + bite[k] * 0.55;
          ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * len * 0.5 * q, Math.sin(a) * wide * q);
        }
        ctx.fill();
        ctx.restore();
      });
    }
  });

const terrazzo = (): THREE.MeshStandardMaterial =>
  carpet('ellis-terrazzo', '#cfc6b8', (ctx, S, wrap) => {
    let s = 9;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const c = ['#efe9de', '#8a8074', '#b39a78', '#5a544c', '#d8ccb8'][i % 5];
      const q = 1.5 + r() * 4;
      wrap(r() * S, r() * S, q, (x, y) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(x, y, q, q * 0.6, i, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  });

/** The beer hall's floor: boards of rust with grey ones pushed in between. */
const patched = (): THREE.MeshStandardMaterial =>
  carpet('ellis-yard', '#9a5c3e', (ctx, S) => {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 4; i++) {
      const [w, h] = [S / 4, S / 16];
      const grey = (i * 7 + j * 3 + ((i * j) % 5)) % 9 < 3;
      ctx.fillStyle = grey ? ['#a39f92', '#b2ad9f', '#938f84'][(i + j) % 3] : ['#a5694a', '#98603f', '#ae7452', '#8e583a'][(i * 3 + j * 5) % 4];
      const x = i * w + (j % 2 ? w / 2 : 0);
      for (const dx of [0, -S]) ctx.fillRect(x + dx + 0.6, j * h + 0.6, w - 1.2, h - 1.2);
    }
  });

const planks = (): THREE.MeshStandardMaterial =>
  carpet('ellis-planks', '#4a2e1e', (ctx, S) => {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 2; i++) {
      const [w, h] = [S / 2, S / 16];
      ctx.fillStyle = ['#7a4e32', '#6c442a', '#84573a', '#644026'][(i * 3 + j * 5) % 4];
      for (const dx of [0, -S]) ctx.fillRect(i * w + ((j * 5) % 4) * (S / 8) + dx + 1, j * h + 1, w - 2, h - 2);
    }
  });

/** The round badge: the name in two lines over a red smile of table edge. */
function badge(g: CanvasRenderingContext2D, x: number, y: number, r: number, ink = '#f4efe6', back = '#17171b'): void {
  g.fillStyle = back;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#c4242e';
  g.lineWidth = r * 0.16;
  g.beginPath();
  g.arc(x, y, r * 0.86, 0.35, Math.PI - 0.35);
  g.stroke();
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `bold ${Math.round(r * 0.62)}px Georgia, "Times New Roman", serif`;
  g.fillText('ellis', x, y - r * 0.34, r * 1.5);
  g.fillText('island', x, y + r * 0.2, r * 1.5);
}

/** Cards by the dozen, every way up: the wall at the end of the window hall. */
function cards(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.fillStyle = '#e8e2d6';
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const n = Math.ceil(w / 26);
  for (let j = 0; j <= Math.ceil(h / 26); j++) for (let i = 0; i <= n; i++) {
    g.save();
    g.translate(i * 26 + (j % 2 ? 13 : 0), j * 26);
    g.rotate(((i * 7 + j * 11) % 9) * 0.35);
    const k = (i * 5 + j * 3) % 4;
    g.fillStyle = k === 1 ? '#c4242e' : k === 3 ? '#1b1b20' : '#fbf8f1';
    g.fillRect(-9, -12, 18, 24);
    g.fillStyle = k === 1 || k === 3 ? '#fbf8f1' : (i + j) % 2 ? '#c4242e' : '#1b1b20';
    g.font = 'bold 17px Arial, sans-serif';
    g.fillText('♥♠♦♣'[(i + j * 2) % 4], 0, 1);
    g.restore();
  }
}

// ---------------------------------------------------------------- the way in

export function buildEllisEntry(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = ENTRY;
  roomShell(b, {
    name: 'Ellis Island Casino Lobby', ...ENTRY, open: ['east'],
    openings: [{ side: 'west', at: DOOR.z, width: DOOR.half * 2, h: DOOR.h }, { side: 'north', at: TO_YARD.x, width: TO_YARD.half * 2, h: TO_YARD.h }],
    floor: terrazzo(), tile: 3, wall: CREAM, base: WALNUT, baseH: 1.2, trim: BRASS, ceiling: NAVY, cans: 2.8, lamp: 0xffe0b0,
  });
  const f = new Fitout(b, NAME, [1024, 512]);
  f.desk(814.2, z1 - 1.9, Math.PI, 5, { body: WALNUT, top: 0xe6ddd0, line: 0xffd090, back: 0x7a1c22, shirt: 0x17181c, vest: 0x7a1518 }, { text: 'PASSPORT CENTRAL', sub: 'HOTEL CHECK IN  •  PLAYERS CLUB', fg: '#fff3e0', bg: '#7a1c22', family: 'Georgia, serif' });
  const yard = f.sheet.text(512, 96, 'THE FRONT YARD', '#fff3e0', '#2a2a2e', '"Arial Black", Impact, sans-serif', 'BEER HALL  •  BBQ  •  KARAOKE');
  const floor = f.sheet.text(512, 96, 'CASINO', '#fff3e0', '#7a1c22', 'Georgia, serif', 'BAR  •  TABLES  •  VILLAGE PUB & CAFE');
  const round = f.sheet.add(200, 200, (g, w) => {
    g.fillStyle = '#7a1c22';
    g.fillRect(0, 0, w, w);
    badge(g, w / 2, w / 2, w * 0.46);
  });
  for (const [x, z] of [[800, 199.6], [803.4, 204.8], [818, 199.4]] as const) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, (k) => pottedTree(k, x, z, 2.1, 0x2a2a2e));
  f.draw((k, _p, sheet) => {
    sheet.quad(k, yard, TO_YARD.x, 3.66, z0 + 0.44, 4.4, 0.82);
    sheet.quad(k, floor, x1 - 0.1, 3.75, TO_CASINO.z, 4.6, 0.86, -Math.PI / 2);
    k.box(vcMat(0.4, 0.4), BLACK, x1 - 0.02, 3.75, TO_CASINO.z, 0.1, 0.96, 4.8);
    sheet.quad(k, round, 807.4, 2.4, z1 - 0.46, 1.9, 1.9, Math.PI);
    // walnut staves down the south wall, a wave of light through them
    for (let x = x0 + 0.6; x < x1 - 0.5; x += 0.3) k.box(vcMat(0.6), Math.round(x / 0.3) % 2 ? 0x6a4028 : WALNUT, x, 2.25, z1 - 0.43, 0.2, 2, 0.05);
    for (let i = 0; i < 40; i++) k.box(glowMat(), 0xffe0b0, 799 + i * 0.5, 3.4 + Math.sin(i * 0.4) * 0.25, z1 - 0.44, 0.52, 0.035, 0.03, 0, 0, Math.cos(i * 0.4) * 0.2);
    ribbon(k, [[800.4, 203], [803.6, 199.8], [808.4, 200.8], [812, 204.4], [817, 203.4], [817.6, 200], [812.6, 200.2], [806, 204.6]], h - 0.4, BRASS, RIBBON);
    floorRect(k, vcMat(0.95), 799, 802, DOOR.z - 1.4, DOOR.z + 1.4, 0.034, 4, 0x2a2624); // the mat
  });
  idlers(f, [[801.6, 200.2, 1.2, 0x2a5ad8], [810.4, 202.4, 0.4, 0xe8a02a]]);
  f.finish('ellis-entry', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: DOOR.z, width: 3 }, { side: 'north', at: TO_YARD.x, width: 5 }, { side: 'east', at: TO_CASINO.z, width: 6 }]));
}

// ---------------------------------------------------------------- the casino and the hall behind the window

export function buildEllisCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const W = WINDOW_HALL;
  const CY = 4.5;
  roomShell(b, { name: 'Ellis Island Casino • Window Hall', ...W, open: ['west', 'east'], floor: torn(), tile: 5, wall: 0xd9d2c6, trim: BRASS, ceiling: NAVY, cans: 2.6, lamp: 0xffd9b0 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const [bx, bz] = [836.6, 205];
  f.bar(bx, bz, 9.6, 3.6, BAR, 'ei-bar', 'The Casino Bar (Ellis Island)', 'a house draft, a whiskey, somebody’s pretzels', 41);
  // the counter answers from its other side too
  b.shopSpots.push({ kind: 'bar', catalog: 'ei-bar', position: new THREE.Vector3(bx - 4, 0, bz - 3.1), end: new THREE.Vector3(bx + 4, 0, bz - 3.1), radius: 1.8, label: 'The Casino Bar (Ellis Island)', hint: 'a house draft, a whiskey, somebody’s pretzels' });
  const px = screens(f);
  const deal = f.sheet.add(500, 250, cards);
  const logo = f.sheet.add(180, 180, (g, w) => {
    g.fillStyle = '#17171b';
    g.fillRect(0, 0, w, w);
    badge(g, w / 2, w / 2, w * 0.46);
  });
  const pub = f.sheet.text(512, 96, 'VILLAGE PUB & CAFE', '#f0c860', '#1a1410', 'Georgia, serif', 'OPEN ALL NIGHT  •  BAR 1968');
  const high = f.sheet.text(256, 48, 'HIGH LIMIT', '#ffffff', '#15151a', 'Arial, sans-serif');

  buildCasinoFloor(b, {
    id: 'ellis',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'west', at: TO_WINDOWS.z, width: TO_WINDOWS.half * 2, inner: true }, { side: 'north', at: TO_PUB.x, width: TO_PUB.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', ceilingY: CY, ceil: 0x0c1220, trim: BRASS, cove: 0xffc070, wainscot: WALNUT, upperWall: 0x6a4030, seat: RED, slotThemes: [2, 0, 7, 1, 6],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.95,
      wallFixtures: [
        { kind: 'sportsbook', side: 'east', u: 213, w: 11 },
        { kind: 'cage', side: 'south', u: 835.4, w: 8 },
        { kind: 'atm', side: 'south', u: 842.6 },
      ],
      paths: [[x0 + 0.6, 830, 199.8, 204.4], [825.2, 828.8, z0 + 1, z1 - 1], [832.4, 837.6, z0 + 0.6, 200.4]],
      keepOut: [[bx - 6.4, bx + 6.4, bz - 4.4, bz + 5]],
    },
    carpet: ['#8a4a30', '#1c1613', '#e2d6be'],
    wall: 0x5a3826,
    ceiling: 0x10182c,
    light: 0xffc890,
    slots: { accent: '#ff5a3c', topper: 0xff4a30, rows: [
      { x: 813.4, z: 213.4, count: 6, along: 'z', facing: -Math.PI / 2 },
      { x: 814.5, z: 213.4, count: 6, along: 'z', facing: Math.PI / 2 },
      { x: 813.4, z: 223, count: 6, along: 'z', facing: -Math.PI / 2 },
      { x: 814.5, z: 223, count: 6, along: 'z', facing: Math.PI / 2 },
    ] },
    slotLabel: 'Ellis Island Slots',
    tables: [
      { game: 'blackjack', x: 832.6, z: 214.6, label: 'Ellis Island Blackjack' },
      { game: 'blackjack', x: 838.4, z: 214.6, label: 'Ellis Island Blackjack' },
      { game: 'craps', x: 833, z: 220.4, label: 'Ellis Island Craps' },
      { game: 'roulette', x: 839.6, z: 220.4, label: 'Ellis Island Roulette' },
      { game: 'blackjack', x: 845, z: 220.4, label: 'Ellis Island Blackjack (High Limit)', vipOnly: true },
    ],
    felt: 0x7a1518,
    guard: { kick: [794.6, DOOR.z] },
    pickups: [{ x: bx - 3.6, y: 1.35, z: bz + 1.7, amount: 5, label: 'Casino Bar Pack' }],
    tourists: [
      { pts: [[822, 202], [827, 202], [827, 226], [827, 202]], prop: 'yard-drink' },
      { pts: [[827, 193], [827, 218], [817.5, 218], [827, 218]], prop: 'cig' },
    ],
  });

  f.draw((k, _p, sheet) => {
    floorRect(k, torn(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 5);
    // (over the tiles that every casino floor hangs)
    ceilRect(k, vcMat(0.95), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, CY - 0.14, 4, 0x141d33);
    for (let x = x0 + 2.4; x < x1 - 1; x += 3.4) for (let z = z0 + 2; z < z1 - 1; z += 3.6) k.cyl(glowMat(), 0xffe6c0, x, CY - 0.16, z, 0.11, 0.11, 0.03, 10);
  });
  f.draw((k) => {
    ribbon(k, [[824, 197], [832, 194.6], [842, 197], [847, 204], [842, 211.4], [832, 212.4], [826, 208.6], [830, 202], [840, 201.4], [844, 206.4], [836, 210], [827, 204]], CY - 0.36, BRASS, RIBBON, 0.2);
    ribbon(k, [[824, 216], [833, 213.4], [845, 216], [846, 224], [836, 226.4], [826, 224.6]], CY - 0.36, BRASS, RIBBON, 0.2);
  });
  f.draw((k, _p, sheet) => {
    // terrazzo round the bar
    floorRect(k, terrazzo(), bx - 6.2, bx + 6.2, bz - 3.6, bz + 3.6, 0.04, 3);
    // the long wall of games over it, on both sides
    k.box(vcMat(0.4), BLACK, bx, 3.62, bz, 9.6, 1.3, 0.5);
    for (const s of [1, -1]) k.at(bx, 0, bz, s > 0 ? 0 : Math.PI, () => {
      for (let i = 0; i < 4; i++) sheet.quad(k, px[(i + (s > 0 ? 0 : 2)) % 5], -3.5 + i * 2.06, 3.62, 0.27, 2.02, 1.13);
      sheet.quad(k, logo, 4.25, 3.62, 0.27, 1.13, 1.13);
    });
    // brass uprights down the black tile
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(vcMat(0.3, 0.8), BRASS, bx - 4.4 + i * 1.1, 0.55, bz + s * 1.83, 0.03, 0.9, 0.03);
    // over the way to the pub
    k.box(vcMat(0.6), WALNUT, TO_PUB.x, 3.7, z0 + 0.66, 9, 1.2, 0.08);
    sheet.quad(k, pub, TO_PUB.x, 3.7, z0 + 0.72, 5.2, 0.97);
    for (const s of [0, Math.PI]) k.at(845, 0, 223.4, s, () => sheet.quad(k, high, 0, 3.5, 0.03, 1.9, 0.36));
    k.box(vcMat(0.5), BLACK, 845, 3.5, 223.4, 2, 0.44, 0.05);
    k.box(vcMat(0.5), BLACK, 845, 4, 223.4, 0.04, 0.8, 0.04);
  });
  f.draw((k, _p, sheet) => {
    // the window hall: ribbons that cross, the cards on its south wall, marble between the windows
    ribbon(k, [[811, 209.4], [817.4, 211], [818, 217], [812, 220.6], [811, 226.6], [817, 227], [817.6, 221], [812, 215]], W.h - 0.5, BRASS, RIBBON, 0.22);
    sheet.quad(k, deal, 814.4, 2.9, W.z1 - 0.43, 6.8, 3.4, Math.PI);
    k.box(vcMat(0.4, 0.4), BLACK, 814.4, 2.9, W.z1 - 0.41, 7, 3.6, 0.02);
    for (let x = W.x0 + 0.5; x < W.x1 - 0.4; x += 0.3) k.box(vcMat(0.6), Math.round(x / 0.3) % 2 ? 0x6a4028 : WALNUT, x, 2.6, W.z0 + 0.43, 0.2, 5, 0.05);
    k.at(811.6, 0, W.z0 + 0.5, 0, () => {
      for (let i = 0; i < 3; i++) k.box(glowMat(), 0xffe0b0, 2.6, 1.2 + i * 1.1, 0.02, 6.6, 0.04, 0.03, 0, 0, 0.28);
    });
  });
  const inn = by(0, 0, 0);
  f.b.collider(...foot(inn, 809.15, 809.4, W.z0, W.z1), 0, 0.5, true); // the low sill inside the window
  f.finish('ellis', glassGate({ x0: W.x0, x1, z0, z1: W.z1, h }, ['west'], [{ side: 'north', at: TO_PUB.x, width: 8 }]));
}

// ---------------------------------------------------------------- the Village Pub

export function buildEllisPub(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = PUB;
  roomShell(b, { name: 'Village Pub & Cafe • Ellis Island Casino', ...PUB, open: ['south'], floor: planks(), tile: 4, wall: 0x2e2622, base: WALNUT, baseH: 1.3, trim: 0x8a5c34, ceiling: 0x5a1a1c, cans: 2.6, can: 0xffdcb0, lamp: 0xffc890 });
  const f = new Fitout(b, NAME, [1024, 512]);
  f.food(x0 + 0.46, 183.6, Math.PI / 2, 8.4, 3.6, WALNUT, { text: 'VILLAGE PUB & CAFE', fg: '#f0c860', bg: '#1a1410', family: 'Georgia, serif', sub: 'BREAKFAST AT ANY HOUR' }, 'ei-pub', 'Village Pub & Cafe', 'the steak they never print, fish & chips, eggs', 0xffd9a0, [0xc8843c, 0xe8d8b0], { shirt: 0xf4efe6, vest: 0x3a1c14 });
  f.bar(842.6, 184, 9, 3.4, { top: 0xe6ddd0, front: WALNUT, trim: BRASS, stool: 0x3a3a40, glow: 0xffc070, bartender: [0xf4efe6, 0x17181c] }, 'ei-1968', 'Bar 1968 (Village Pub)', 'an old fashioned, three olives to chase', 68);
  const px = screens(f, 4);
  const since = f.sheet.text(384, 80, 'BAR 1968', '#ffe2a8', '#2a0e10', 'Georgia, serif');
  for (const [i, x] of [825.6, 828.9, 832.2, 835.5].entries()) booth(f, x, z0 + 1.1, 0, i % 2 ? 0x8a2a2a : 0x3a5a4a, 0xece6dc, i % 2 === 0);
  let i = 0;
  for (const [x, z] of [[826.4, 182.4], [830, 182.4], [833.6, 182.4], [826.4, 186.2], [830, 186.2]] as const) diningTable(f, x, z, 0xece6dc, 0x7a2a26, i++ % 2 === 0);
  f.draw((k, _p, sheet) => {
    // black brick over the panels at the back, sets on it, dark red domes over the tables
    for (let j = 0; j < 9; j++) for (let q = 0; q < 38; q++) k.box(vcMat(0.8), [0x26221f, 0x2f2a26, 0x1f1c1a][(q * 3 + j) % 3], x0 + 0.8 + q * 0.79 + (j % 2) * 0.39, 1.55 + j * 0.29, z0 + 0.42, 0.75, 0.26, 0.03);
    for (const [n, x] of [838, 841.2, 844.4, 847.6].entries()) tv(k, sheet, px[n], x, 2.75, z0 + 0.5, 2.7, 0);
    for (const x of [827, 832]) tv(k, sheet, px[x === 827 ? 1 : 3], x, 2.9, z0 + 0.5, 2, 0);
    sheet.quad(k, since, 842.6, 3.7, 184.4 + 0.56, 2.6, 0.54);
    k.box(vcMat(0.4), BLACK, 842.6, 3.7, 184.4 + 0.5, 2.7, 0.62, 0.08);
    for (const s of [-1, 1]) k.cyl(vcMat(0.4), BLACK, 842.6 + s * 1.2, 4.15, 184.9, 0.02, 0.02, 0.4, 5);
    for (let q = 0; q < 11; q++) {
      const [x, z, y] = [838.6 + q * 0.8, 184.4 + Math.sin(q * 1.9) * 0.5, 3.1 + ((q * 3) % 4) * 0.14];
      k.add(new THREE.SphereGeometry(0.16, 10, 7), glowMat(), 0xffeccc, x, y, z);
      k.cyl(vcMat(0.4, 0.6), BRASS, x, (y + h) / 2 + 0.08, z, 0.012, 0.012, h - y - 0.16, 4);
    }
    for (const [x, z] of [[826.4, 182.4], [830, 182.4], [833.6, 182.4], [826.4, 186.2], [830, 186.2], [825.6, 178.3], [828.9, 178.3], [832.2, 178.3], [835.5, 178.3]] as const) {
      k.add(new THREE.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), vcMat(0.5), 0x7a1518, x, 2.5, z);
      k.cyl(glowMat(), 0xffd9a0, x, 2.52, z, 0.2, 0.2, 0.02, 10);
      k.cyl(vcMat(0.5), BLACK, x, (2.8 + h) / 2, z, 0.012, 0.012, h - 2.8, 4);
    }
  });
  f.finish('ellis-pub', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_PUB.x, width: 8 }]));
}

// ---------------------------------------------------------------- the Front Yard

export function buildEllisYard(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = FRONT_YARD;
  roomShell(b, { name: 'The Front Yard • Ellis Island Casino', ...FRONT_YARD, open: ['west', 'north'], openings: [{ side: 'south', at: TO_YARD.x, width: TO_YARD.half * 2, h: TO_YARD.h }], floor: patched(), tile: 4.4, wall: 0xe9e6df, base: 0xb07a3a, baseH: 1.2, trim: 0x4a4f54, ceiling: null, lamp: 0xffd9a8, power: 20 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  // the kitchen behind its hatch, and the bar under the gallery
  f.food(x1 - 0.46, 182, -Math.PI / 2, 5.6, 3.3, 0x2a2a2e, { text: 'ELLIS ISLAND BBQ', fg: '#ffd9a0', bg: '#7a1c14', sub: 'RIBS  •  CHICKEN  •  SMOKE' }, 'ei-bbq', 'Ellis Island BBQ', 'ribs, half a chicken, both', 0xffc080, [0x8a3a1c, 0xd8882a], { shirt: 0x2a2a2e, vest: 0x7a1c14 });
  f.bar(801.4, 194.7, 5.4, 3.2, { top: 0x3a3a3e, front: 0xb07a3a, trim: STEEL, stool: 0x8a5a30, glow: 0xffc070, bartender: [0x2a2a2e, 0x7a1c14] }, 'ei-brew', 'The Front Yard Bar', 'a hefeweizen, an amber, four on a plank', 22);
  b.shopSpots.push({ kind: 'bar', catalog: 'ei-brew', position: new THREE.Vector3(799.4, 0, 192.6), end: new THREE.Vector3(803.4, 0, 192.6), radius: 1.6, label: 'The Front Yard Bar', hint: 'a hefeweizen, an amber, four on a plank' });
  // the stage, and the sign-up sheet at its foot
  const px = screens(f, 4);
  const song = f.sheet.add(400, 200, (g, w, hh) => {
    const wash = g.createLinearGradient(0, 0, w, hh);
    wash.addColorStop(0, '#3a0f5a');
    wash.addColorStop(1, '#0f2a6a');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, hh);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 30px Arial, sans-serif';
    g.fillStyle = '#ffd23a';
    g.fillText('I LEFT MY LAST QUARTER', w / 2, 70, w - 30);
    g.fillStyle = '#ffffff';
    g.fillText('ON THE CORNER OF KOVAL', w / 2, 112, w - 30);
    g.font = 'bold 15px Arial, sans-serif';
    g.fillStyle = '#9ad0ff';
    g.fillText('KARAOKE NIGHT  •  NEXT UP: BARB', w / 2, 170, w - 30);
  });
  const S = { x: 808, z: 181.7, rot: 0, w: 7.4, d: 3.1 } as const;
  stage(f, { ...S, truss: 4.9, curtain: 0x1c1c24, screen: { px: song, w: 3.6, y: 2.75 }, lamps: [0xff3a8a, 0x3a7cff, 0xffa030], band: false, shirts: [0xe8a02a] });
  b.shopSpots.push({ kind: 'store', catalog: 'ei-karaoke', position: new THREE.Vector3(805.4, 0, S.z + 1), radius: 1.7, label: 'Karaoke Sign-Up', hint: 'a slow one, a loud one, meow' });
  f.solid(804.2, 804.7, S.z + 0.2, S.z + 0.6, 1.1, (k) => {
    k.box(vcMat(0.5), 0x2a2a2e, 804.45, 0.5, S.z + 0.4, 0.06, 1, 0.06);
    k.box(vcMat(0.6), 0xf4efe6, 804.45, 1.05, S.z + 0.42, 0.42, 0.02, 0.32, 0, 0.5);
  });

  // booths along the glass with green behind them
  for (const [i, z] of [184.2, 187.3, 190.4].entries()) booth(f, 799.6, z, Math.PI / 2, i % 2 ? 0x6a4a3a : 0x7a5a44, 0x4a4d50, i === 1, 0xb07a3a);
  f.solid(x0 + 0.1, x0 + 0.95, 178.9, 192, 0.9, (k) => {
    k.box(vcMat(0.7), 0xb07a3a, x0 + 0.52, 0.42, 185.4, 0.84, 0.84, 13.1);
    for (let i = 0; i < 30; i++) {
      const z = 179.3 + i * 0.43;
      const r = 0.24 + ((i * 37) % 7) * 0.03;
      k.add(new THREE.IcosahedronGeometry(r, 1), vcMat(0.9), [0x3a6a34, 0x4f7a3a, 0x2f5a2e][i % 3], x0 + 0.5 + (i % 2) * 0.12, 0.95 + ((i * 13) % 5) * 0.08, z);
      if (i % 4 === 1) k.cyl(vcMat(0.9), 0x33602f, x0 + 0.5, 1.5, z, 0.04, 0.34, 1.3, 8);
    }
  });
  // picnic tables with a flower painted three times down each
  const flower = f.sheet.add(240, 80, (g, w, hh) => {
    g.fillStyle = '#8a4a28';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#5a2c16';
    for (let i = 1; i < 5; i++) g.fillRect(0, (i * hh) / 5 - 1, w, 2);
    g.strokeStyle = '#f2ece0';
    for (const x of [44, 120, 196]) for (const [r, n] of [[8, 6], [18, 10], [30, 14]] as const) {
      g.lineWidth = 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        g.beginPath();
        g.ellipse(x + Math.cos(a) * r, hh / 2 + Math.sin(a) * r, r * 0.32, r * 0.18, a, 0, Math.PI * 2);
        g.stroke();
      }
    }
  });
  for (const [i, [x, z]] of ([[805.4, 185.6], [809.4, 185.6], [805.4, 188.9], [809.4, 188.9]] as const).entries()) {
    f.solid(x - 1.2, x + 1.2, z - 0.38, z + 0.38, 0.76, (k, _p, sheet) => {
      k.box(vcMat(0.7), 0x8a4a28, x, 0.73, z, 2.4, 0.05, 0.78);
      flat(k, sheet, flower, x, 0.758, z, 2.4, 0.78);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.7), 0x9a5630, x, 0.43, z + s * 0.72, 2.4, 0.05, 0.28);
        for (const e of [-0.85, 0.85]) k.box(vcMat(0.6), 0x201c1a, x + e, 0.37, z + s * 0.3, 0.07, 0.8, 0.09, 0, -s * 0.55);
      }
      for (const e of [-0.85, 0.85]) k.box(vcMat(0.6), 0x201c1a, x + e, 0.4, z, 0.07, 0.08, 1.7);
      for (const [u, v] of [[-0.6, 0.1], [0.5, -0.14]]) k.cyl(vcMat(0.3), 0xe0a83a, x + u, 0.85, z + v, 0.045, 0.04, 0.18, 8);
    });
    for (const s of [-1, 1]) {
      f.b.collider(x - 1.2, x + 1.2, z + s * 0.72 - 0.14, z + s * 0.72 + 0.14, 0, 0.45, true);
      for (const u of [-0.6, 0.6]) {
        const taken = (i * 2 + (s > 0 ? 1 : 0) + (u > 0 ? 1 : 0)) % 3 === 0;
        if (taken) f.draw((_k, ppl) => ppl.seated.push({ x: x + u, y: -0.02, z: z + s * 0.72, rot: s > 0 ? Math.PI : 0, shirt: [0x2a9a5a, 0xf2f2f2, 0xd83a3a, 0x3ab8c8][(i + (u > 0 ? 2 : 0)) % 4] }));
        else f.b.seat({ kind: 'bench', x: x + u, y: 0, z: z + s * 0.72, h: 0.46, yaw: s > 0 ? Math.PI : 0, furniture: true, reach: 1.3 });
      }
    }
  }
  for (const [x, z, n] of [[813.6, 184.6, 1], [813.6, 187.8, 0], [813, 190.6, 2]] as const) patioTable(f, x, z, 0x5a5d60, 0xc07a34, STEEL, n);
  heater(f, 802.4, 187.2);
  heater(f, 811.7, 183.2);

  // the gallery over the bar, and the stairs up to it along the kitchen's wall
  const G = GALLERY;
  const sx = 817.1;
  const len = stairs(f, sx, 186, 0, 1.4, G.y, { tread: 0x5a5d60, side: STEEL, rail: 0x3a3f44 });
  b.collider(x0 + 0.1, x1 - 0.4, G.z, z1 - 0.4, G.y - 0.26, G.y, false);
  b.collider(x0 + 0.1, sx - 0.72, G.z - 0.05, G.z + 0.05, G.y, G.y + 1.1, true);
  const lace = f.sheet.add(320, 60, (g, w, hh) => {
    g.fillStyle = '#f1efe9';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#3c4146';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 20; i++) {
      const [x, y] = [i * 16.4 + (j % 2) * 8 + ((i * 7 + j) % 3), 8 + j * 14.6 + ((i * 5) % 3)];
      g.beginPath();
      const n = 5 + ((i + j) % 2);
      for (let q = 0; q < n; q++) g[q ? 'lineTo' : 'moveTo'](x + Math.cos((q / n) * 6.283 + i) * 6.4, y + Math.sin((q / n) * 6.283 + i) * 5.6);
      g.fill();
    }
  });
  for (const [i, x] of [799.6, 803, 806.4, 809.8, 813.2].entries()) {
    b.collider(x - 0.4, x + 0.4, 194.8, 195.6, G.y, G.y + 0.76, true);
    for (const s of [-1, 1]) {
      b.collider(x + s * 0.85 - 0.24, x + s * 0.85 + 0.24, 194.96, 195.44, G.y, G.y + 0.45, true);
      if ((i + (s > 0 ? 1 : 0)) % 3) b.seat({ kind: 'chair', x: x + s * 0.85, y: G.y, z: 195.2, h: 0.47, yaw: (-s * Math.PI) / 2, furniture: true, reach: 1.4 });
    }
  }
  f.draw((k, ppl, sheet) => {
    k.box(vcMat(0.6), 0x4a4f54, (x0 + x1) / 2 - 0.15, G.y - 0.13, (G.z + z1 - 0.4) / 2, x1 - x0 - 0.5, 0.24, z1 - 0.4 - G.z);
    k.box(vcMat(0.8), 0xa35a34, (x0 + x1) / 2 - 0.15, G.y + 0.002, (G.z + z1 - 0.4) / 2, x1 - x0 - 0.5, 0.02, z1 - 0.4 - G.z);
    const [rx0, rx1] = [x0 + 0.1, sx - 0.72];
    const n = 5;
    for (let i = 0; i < n; i++) for (const s of [1, -1]) k.at(rx0 + ((i + 0.5) * (rx1 - rx0)) / n, 0, G.z, s > 0 ? 0 : Math.PI, () => sheet.quad(k, lace, 0, G.y + 0.5, 0.02, (rx1 - rx0) / n - 0.08, 0.76, 0, 0xffffff, true));
    k.box(vcMat(0.4, 0.6), STEEL, (rx0 + rx1) / 2, G.y + 1.06, G.z, rx1 - rx0, 0.06, 0.07);
    for (let i = 0; i <= n; i++) k.box(vcMat(0.4, 0.6), STEEL, rx0 + (i * (rx1 - rx0)) / n, G.y + 0.55, G.z, 0.06, 1.1, 0.06);
    for (const [i, x] of [799.6, 803, 806.4, 809.8, 813.2].entries()) {
      k.box(vcMat(0.4), 0x5a5d60, x, G.y + 0.74, 195.2, 0.84, 0.05, 0.84);
      k.cyl(vcMat(0.4, 0.6), STEEL, x, G.y + 0.37, 195.2, 0.05, 0.05, 0.72, 8);
      for (const s of [-1, 1]) k.at(x + s * 0.85, G.y, 195.2, (-s * Math.PI) / 2, () => {
        k.box(vcMat(0.6), 0xc07a34, 0, 0.45, 0, 0.44, 0.04, 0.42);
        for (const y of [0.64, 0.78]) k.box(vcMat(0.6), 0xc07a34, 0, y, -0.21, 0.42, 0.1, 0.03);
        for (const q of [-0.2, 0.2]) k.box(vcMat(0.4, 0.6), STEEL, q, 0.42, -0.21, 0.03, 0.84, 0.03);
        for (const q of [-0.2, 0.2]) k.box(vcMat(0.4, 0.6), STEEL, q, 0.22, 0.19, 0.03, 0.44, 0.03);
      });
      for (const s of [-1, 1]) if (!((i + (s > 0 ? 1 : 0)) % 3)) ppl.seated.push({ x: x + s * 0.85, y: G.y + 0.02, z: 195.2, rot: (-s * Math.PI) / 2, shirt: i % 2 ? 0x2a5ad8 : 0xe8a02a });
    }
    // posts from the floor to the roof, silver ducts, sets under the gallery and on the posts
    for (const [x, z] of [[804.4, G.z + 0.2], [811.6, G.z + 0.2]] as const) {
      k.box(vcMat(0.5, 0.5), STEEL, x, h / 2, z, 0.2, h, 0.2);
    }
    k.cyl(vcMat(0.35, 0.7), 0xb8bcc0, x0 + 1, 5.5, 185.2, 0.34, 0.34, 13.6, 14, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) k.cyl(vcMat(0.35, 0.7), 0x8f959a, x0 + 1, 5.5, 178.9 + i * 1.8, 0.36, 0.36, 0.06, 14, 0, Math.PI / 2);
    for (const [i, x] of [800.2, 803.4, 813.4].entries()) tv(k, sheet, px[i], x, 2.75, G.z - 0.06, 1.7, Math.PI);
    tv(k, sheet, px[3], x1 - 0.5, 4.6, 182, 2.4, -Math.PI / 2);
    // strings of bulbs from side to side
    for (const z of [183.4, 187.4, 191.4]) for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      k.add(new THREE.SphereGeometry(0.05, 6, 5), glowMat(), 0xffdca0, x0 + 0.4 + u * (x1 - x0 - 0.8), 6.2 - Math.sin(u * Math.PI) * 0.7, z);
    }
  });
  f.b.collider(804.3, 804.5, G.z + 0.1, G.z + 0.3, 0, G.y, true);
  f.b.collider(811.5, 811.7, G.z + 0.1, G.z + 0.3, 0, G.y, true);
  idlers(f, [[803.2, 183.4, 0.9, 0xd83a3a], [810.8, 191, 2.6, 0x2a5ad8], [806.6, 183.3, 0.1, 0x8a3ad8]]);
  if (len > 7) throw new Error('the stairs run into the gallery');
  f.finish('ellis-yard', glassGate(FRONT_YARD, ['west', 'north'], [{ side: 'south', at: TO_YARD.x, width: 5 }]));
}
