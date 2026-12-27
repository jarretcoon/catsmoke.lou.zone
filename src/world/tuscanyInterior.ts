import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { diningTable } from './diningKit';
import { Kit, glassMat, glowMat, vcMat } from './interiorKit';
import { booth, idlers, roomShell, screens, stage, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import type { Px } from './themedKit';
import { ceilRect, floorRect, gateOf, pottedPalm, pottedTree, type SignSheet } from './walkinKit';
import { CAFE, CASINO, CORNER_A, CORNER_B, DOOR, ENTRY, GARDENS, HOTEL_DOOR, LOBBY, PIAZZA, PUB, TO_CAFE, TO_ENTRY, TO_GARDENS, TO_PIAZZA, TO_PUB, TO_WALK, WALK_A, WALK_B, WALK_C } from '../realMap/tuscanyFacts.ts';
import './tuscanyCatalogs';

/*
 * The Tuscany on Flamingo Road: a hall of pale stone with shutters and red armchairs behind the canopy's doors; one wide low floor, carpet in brown and navy
 * with big teal and gold curls, cream marble walks with a dark border, cream soffits round a black ceiling, a bar in the middle under orange light; round it
 * the steakhouse, Pub 365, Marilyn's and the Piazza Lounge with its stage; and the hotel's own lobby at the end of a long walk.
 */
const NAME = 'Tuscany';
const CREAM = 0xefe5d0;
const STONE = 0xd9c49e;
const WALNUT = 0x3b251a;
const OAK = 0x7a4c2c;
const RED = 0xb01c22;
const BLACK = 0x15151a;
const BRASS = 0xb98a48;
const ORANGE = 0xff9a3c;

const seeded = (s: number) => (): number => (s = (s * 16807) % 2147483647) / 2147483647;

/** Brown and navy, with curls of five lines side by side. */
const curls = (): THREE.MeshStandardMaterial =>
  carpet('tuscany-floor', '#2a2622', (ctx, S, wrap) => {
    const r = seeded(913);
    for (let i = 0; i < 26; i++) {
      const [x, y, q] = [r() * S, r() * S, 60 + r() * 60];
      wrap(x, y, q, (px, py) => {
        ctx.fillStyle = i % 2 ? 'rgba(24,34,54,0.55)' : 'rgba(64,42,28,0.5)';
        ctx.beginPath();
        ctx.ellipse(px, py, q, q * 0.55, i, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    for (let i = 0; i < 11; i++) {
      const [x, y, q, turn, way] = [(((i * 5) % 11) + r() * 0.6) * (S / 11), (i + r() * 0.6) * (S / 11), 54 + r() * 34, r() * 6.283, i % 2 ? 1 : -1];
      wrap(x, y, q * 1.9, (px, py) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(turn);
        ctx.scale(way, 1);
        for (const [n, c] of ['#c8963e', '#7a5226', '#3f8090', '#224a5a', '#d8c49a'].entries()) {
          ctx.strokeStyle = c;
          ctx.lineWidth = n === 4 ? 2 : 5;
          ctx.beginPath();
          for (let k = 0; k <= 40; k++) {
            const a = (k / 40) * Math.PI * 2.7;
            const d = (q - n * 7) * (0.16 + 0.84 * (k / 40)) + n * 1.2;
            ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d * 0.8);
          }
          // and out of the curl in a long tail
          const d = (q - n * 7) + n * 1.2;
          ctx.quadraticCurveTo(-d * 0.9, -d * 1.3, -d * 1.7, -d * 0.7 + n * 7);
          ctx.stroke();
        }
        ctx.restore();
      });
    }
  });

const marble = (): THREE.MeshStandardMaterial =>
  carpet('tuscany-marble', '#e6dbc6', (ctx, S, wrap) => {
    const r = seeded(57);
    for (let i = 0; i < 34; i++) {
      const [x, y, turn, len] = [r() * S, r() * S, r() * 3, 60 + r() * 80];
      wrap(x, y, len, (px, py) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(turn);
        ctx.strokeStyle = i % 3 ? 'rgba(178,150,112,0.35)' : 'rgba(255,252,244,0.6)';
        ctx.lineWidth = 1 + (i % 4);
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.bezierCurveTo(-len / 2, 20, 0, -26, len, 8);
        ctx.stroke();
        ctx.restore();
      });
    }
    ctx.fillStyle = 'rgba(120,100,76,0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect((i * S) / 4, 0, 1.6, S);
      ctx.fillRect(0, (i * S) / 4, S, 1.6);
    }
  });

/** Big clay tiles laid on the slant. */
const terracotta = (): THREE.MeshStandardMaterial =>
  carpet('tuscany-clay', '#5a3626', (ctx, S, wrap) => {
    const n = 4;
    const q = S / n / 2;
    for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) {
      const [x, y] = [i * q * 2 + (j % 2) * q, j * q];
      const c = ['#9a6242', '#a86e4a', '#8e583a', '#a2684a', '#945c40'][(i * 3 + j * 7) % 5];
      wrap(x, y, q, (px, py) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        for (const [k, [a, b]] of [[0, -1], [1, 0], [0, 1], [-1, 0]].entries()) ctx[k ? 'lineTo' : 'moveTo'](px + a * (q - 2), py + b * (q - 2));
        ctx.fill();
      });
    }
  });

const boards = (id: string, tones: readonly string[]): THREE.MeshStandardMaterial =>
  carpet(`tuscany-${id}`, '#241812', (ctx, S) => {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 2; i++) {
      const [w, h] = [S / 2, S / 16];
      ctx.fillStyle = tones[(i * 3 + j * 5) % tones.length];
      for (const dx of [0, -S]) ctx.fillRect(i * w + ((j * 5) % 4) * (S / 8) + dx + 1, j * h + 1, w - 2, h - 2);
    }
  });

/** Dressed stone up a wall that looks along `s`: courses of blocks, none quite the size of the next. */
function blocks(k: Kit, x: number, z: number, alongX: boolean, len: number, top: number, tones = [0xd9c49e, 0xcdb68e, 0xe2cfac, 0xc6ad84]): void {
  const r = seeded(Math.abs(Math.round(x * 13 + z * 7)) + 3);
  for (let y = 0; y < top - 0.1;) {
    const h = Math.min(top - y, 0.34 + r() * 0.2);
    for (let u = -len / 2; u < len / 2 - 0.05;) {
      const w = Math.min(len / 2 - u, 0.5 + r() * 0.8);
      const [cx, cz] = alongX ? [x + u + w / 2, z] : [x, z + u + w / 2];
      k.box(vcMat(0.9), tones[Math.floor(r() * tones.length)], cx, y + h / 2, cz, alongX ? w - 0.03 : 0.05 + r() * 0.05, h - 0.03, alongX ? 0.05 + r() * 0.05 : w - 0.03);
      u += w;
    }
    y += h;
  }
}

/** A pair of shut wooden shutters in a stone frame: a window that never was one. `rot`: the way it looks. */
function shutters(k: Kit, x: number, y: number, z: number, rot: number, w = 1.5, h = 1.5): void {
  k.at(x, y, z, rot, () => {
    k.box(vcMat(0.9), 0xe6d6b6, 0, 0, 0, w + 0.36, h + 0.36, 0.1);
    for (const s of [-1, 1]) {
      k.box(vcMat(0.7), OAK, (s * w) / 4, 0, 0.05, w / 2 - 0.03, h, 0.05);
      for (let i = 0; i < 12; i++) k.box(vcMat(0.7), 0x5e3a22, (s * w) / 4, -h / 2 + ((i + 0.5) * h) / 12, 0.085, w / 2 - 0.16, h / 24, 0.03, 0, -0.5);
    }
  });
}

/** An iron ring of candles on its chains. */
function ringLamp(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  const g = new THREE.TorusGeometry(r, 0.045, 6, 28);
  g.rotateX(Math.PI / 2);
  k.add(g, vcMat(0.5, 0.5), 0x2a1e16, x, y, z);
  const n = Math.round(r * 9);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    k.cyl(vcMat(0.6), 0xf0e2c4, x + Math.cos(a) * r, y + 0.13, z + Math.sin(a) * r, 0.035, 0.035, 0.18, 6);
    k.cyl(glowMat(), 0xffd48a, x + Math.cos(a) * r, y + 0.26, z + Math.sin(a) * r, 0.006, 0.026, 0.1, 5);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    k.cyl(vcMat(0.5, 0.5), 0x2a1e16, x + (Math.cos(a) * r) / 2, (y + cy) / 2, z + (Math.sin(a) * r) / 2, 0.012, 0.012, Math.hypot(cy - y, r), 4, 0, 0);
  }
}

/** A door's four leaves of wood and glass, folded back two and two along its sides, and the light over it. `z`: the wall's inner face. */
function openLeaves(k: Kit, x: number, z: number, half: number, top: number): void {
  for (const s of [-1, 1]) for (const n of [0, 1]) {
    k.at(x + s * (half - 0.06), 0, z + 0.12 + half * (n + 0.5) * 0.5, 0, () => {
      const w = half / 2 - 0.04;
      for (const y of [0.14, 1.05, top - 0.12]) k.box(vcMat(0.6), WALNUT, 0, y, 0, 0.06, y < 0.5 ? 0.28 : 0.14, w);
      for (const d of [-1, 1]) k.box(vcMat(0.6), WALNUT, 0, top / 2, d * (w / 2 - 0.05), 0.06, top - 0.04, 0.1);
      k.box(vcMat(0.3, 0.8), BRASS, -s * 0.07, 1.15, (n ? -1 : 1) * (w / 2 - 0.12), 0.04, 0.5, 0.04);
      k.box(glassMat(), 0xdce8ea, 0, top / 2, 0, 0.015, top - 0.3, w - 0.16);
    });
  }
}

/** A framed picture on a wall, any page of the sheet. */
const framed = (k: Kit, sheet: SignSheet, px: Px, x: number, y: number, z: number, rot: number, w: number, h: number, frame = 0x4a2e1c): void => {
  k.at(x, y, z, rot, () => {
    k.box(vcMat(0.6), frame, 0, 0, 0, w + 0.16, h + 0.16, 0.06);
    sheet.quad(k, px, 0, 0, 0.04, w, h);
  });
};

// ---------------------------------------------------------------- the way in

export function buildTuscanyEntry(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = ENTRY;
  roomShell(b, {
    name: 'Tuscany Casino Lobby', ...ENTRY, open: ['south'], openings: [{ side: 'north', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }],
    floor: terracotta(), tile: 3.4, wall: CREAM, trim: STONE, ceiling: 0x1c1512, cans: 3.4, can: 0xffd9a0, lamp: 0xffd09a, power: 18,
  });
  const f = new Fitout(b, NAME, [512, 512]);
  const over = f.sheet.text(512, 96, 'CASINO', '#ffe9c0', '#2a1a12', 'Georgia, serif', 'PIAZZA LOUNGE  •  PUB 365  •  TUSCANY GARDENS');
  f.sofa(x0 + 1.05, 176.4, Math.PI / 2, 2.4, 0x5a4a34, 0x2a1a10, [0.5]);
  f.chair(x0 + 1.2, 179.2, Math.PI / 2, RED, 0x2a1a10);
  f.chair(x1 - 1.2, 175.6, -Math.PI / 2, RED, 0x2a1a10);
  f.chair(x1 - 1.2, 178.2, -Math.PI / 2, RED, 0x2a1a10, true);
  f.lowTable(x0 + 2.4, 176.4, OAK, 0x2a1a10);
  f.lowTable(x1 - 1.3, 176.9, OAK, 0x2a1a10);
  for (const [x, z] of [[x0 + 1, 173.9], [x1 - 1, 173.9], [x0 + 1, 182], [x1 - 1, 182]] as const) f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 1.2, (k) => pottedPalm(k, x, z, 2.4, STONE));
  f.draw((k, _p, sheet) => {
    for (const [x, s] of [[x0 + 0.43, 1], [x1 - 0.43, -1]] as const) {
      blocks(k, x, (z0 + z1) / 2, false, z1 - z0 - 0.3, 1.5);
      for (const z of [175.6, 178.4, 181.2]) shutters(k, x, 2.7, z, (s * Math.PI) / 2);
    }
    for (const x of [DOOR.x - DOOR.half - 0.85, DOOR.x + DOOR.half + 0.85]) blocks(k, x, z0 + 0.43, true, 1.6, 4.2);
    openLeaves(k, DOOR.x, z0 + 0.4, DOOR.half, DOOR.h);
    // dark beams across the ceiling
    for (let z = z0 + 1.6; z < z1; z += 2.6) k.box(vcMat(0.8), 0x33211a, (x0 + x1) / 2, h - 0.22, z, x1 - x0, 0.26, 0.3);
    ringLamp(k, 1142, 3.45, 178.6, 1.15, h);
    floorRect(k, vcMat(0.95), x0 + 0.9, x0 + 3.6, 174.8, 180.2, 0.034, 3, 0x7a2a1e);
    k.box(vcMat(0.6), WALNUT, TO_ENTRY.x, 4, z1 - 0.2, TO_ENTRY.half * 2, 0.9, 0.12);
    sheet.quad(k, over, TO_ENTRY.x, 4, z1 - 0.28, 4.4, 0.8, Math.PI);
  });
  idlers(f, [[1140.2, 181.4, 2.6, 0x3a6a8a], [1140.9, 181.9, -0.6, 0xe6dcc8]]);
  f.finish('tuscany-entry', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: DOOR.x, width: DOOR.half * 2 }, { side: 'south', at: TO_ENTRY.x, width: TO_ENTRY.half * 2 }]));
}

// ---------------------------------------------------------------- the casino

const BAR: BarLook = { top: 0x1b1a1e, front: 0x4a2e1e, trim: BRASS, stool: 0x33221a, glow: ORANGE, bartender: [0xf2eee6, 0x17181c] };

export function buildTuscanyCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const CY = 4.7;
  const [bx, bz] = [1142, 206.4];
  const f = new Fitout(b, NAME, [1024, 1024]);
  f.bar(bx, bz, 13, 4.6, BAR, 'tu-bar', 'The Center Bar (Tuscany)', 'a draft, a Chianti, a bowl of olives', 255);
  b.shopSpots.push({ kind: 'bar', catalog: 'tu-bar', position: new THREE.Vector3(bx - 5.6, 0, bz - 3.6), end: new THREE.Vector3(bx + 5.6, 0, bz - 3.6), radius: 1.8, label: 'The Center Bar (Tuscany)', hint: 'a draft, a Chianti, a bowl of olives' });
  const px = screens(f);
  const board = (t: string, sub: string, fg = '#ffe9c0', bg = '#241812', font = 'Georgia, serif') => f.sheet.text(512, 96, t, fg, bg, font, sub);
  const names = {
    gardens: board('TUSCANY GARDENS', 'ITALIAN STEAKHOUSE'),
    pub: board('PUB 365', 'A BEER FOR EVERY DAY OF THE YEAR', '#ffffff', '#17181c', '"Arial Black", Impact, sans-serif'),
    cafe: board('Marilyn’s Café', 'OPEN 24 HOURS', '#ffffff', '#a81f4a'),
    piazza: board('Piazza Lounge', 'LIVE MUSIC  •  NO COVER', '#ffd9a0', '#3a1030'),
    hotel: board('HOTEL LOBBY', 'FRONT DESK  •  SUITES  •  POOL'),
  };
  const cheer = f.sheet.text(200, 150, '$5', '#ffffff', '#1c2a4a', '"Arial Black", Impact, sans-serif', 'DRAFTS ALL DAY');

  buildCasinoFloor(b, {
    id: 'tuscany',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'north', at: TO_ENTRY.x, width: TO_ENTRY.half * 2, inner: true },
    extraEntrances: [
      { side: 'north', at: TO_GARDENS.x, width: TO_GARDENS.half * 2, inner: true },
      { side: 'north', at: TO_PUB.x, width: TO_PUB.half * 2, inner: true },
      { side: 'east', at: TO_CAFE.z, width: TO_CAFE.half * 2, inner: true },
      { side: 'east', at: TO_PIAZZA.z, width: TO_PIAZZA.half * 2, inner: true },
      { side: 'west', at: TO_WALK.z, width: TO_WALK.half * 2, inner: true },
    ],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', ceilingY: CY, ceil: 0x131217, trim: BRASS, cove: 0xffc88a, wainscot: WALNUT, upperWall: 0xcdbb9c, seat: 0x33221a, slotThemes: [1, 6, 0, 3, 7],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.9,
      wallFixtures: [
        { kind: 'sportsbook', side: 'south', u: 1126.5, w: 15 },
        { kind: 'cage', side: 'south', u: 1147, w: 10 },
        { kind: 'atm', side: 'south', u: 1156.4 },
      ],
      paths: [[x0 + 1, x1 - 1, 187.2, 191.4], [1138.4, 1145.6, 187, 200], [x0 + 1, x1 - 1, 213.4, 216.4], [1157.6, 1160.8, 191, 227]],
      keepOut: [[bx - 8.4, bx + 8.4, bz - 5.4, bz + 6], [1118, 1133, 195.4, 212.4]],
    },
    carpet: ['#2a2622', '#c8963e', '#3f8090'],
    wall: 0xb7a37f,
    ceiling: 0x17161b,
    light: 0xffd0a0,
    slots: { accent: '#ff9a3c', topper: 0xffb040, rows: [
      { x: 1152.4, z: 196, count: 6, along: 'z', facing: -Math.PI / 2 },
      { x: 1153.5, z: 196, count: 6, along: 'z', facing: Math.PI / 2 },
      { x: 1165.4, z: 198.4, count: 6, along: 'z', facing: -Math.PI / 2 },
      { x: 1166.5, z: 198.4, count: 6, along: 'z', facing: Math.PI / 2 },
    ] },
    slotLabel: 'Tuscany Slots',
    tables: [
      { game: 'blackjack', x: 1121.4, z: 198.6, label: 'Tuscany Blackjack' },
      { game: 'blackjack', x: 1127.8, z: 198.6, label: 'Tuscany Blackjack' },
      { game: 'roulette', x: 1121.6, z: 204.4, label: 'Tuscany Roulette' },
      { game: 'craps', x: 1128.6, z: 204.4, label: 'Tuscany Craps' },
      { game: 'blackjack', x: 1121.4, z: 210, label: 'Tuscany Blackjack' },
      { game: 'blackjack', x: 1127.8, z: 210, label: 'Tuscany Blackjack (High Limit)', vipOnly: true },
    ],
    felt: 0xb9b4aa,
    guard: { kick: [DOOR.x, 169] },
    pickups: [{ x: bx - 5, y: 1.35, z: bz + 2.1, amount: 5, label: 'Center Bar Pack' }],
    tourists: [
      { pts: [[1142, 189], [1142, 198], [1135, 200], [1135, 189]], prop: 'yard-drink' },
      { pts: [[1120, 189.4], [1168, 189.4], [1159, 214], [1120, 214.8]], prop: 'cig' },
    ],
  });

  f.draw((k, _p, sheet) => {
    floorRect(k, curls(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 6);
    ceilRect(k, vcMat(0.95), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, CY - 0.14, 4, 0x16151b);
    // the marble walks: from the doors to the bar, along the north wall, round the bar
    const walk = (a: number, c: number, d: number, e: number): void => {
      floorRect(k, vcMat(0.4), a - 0.24, c + 0.24, d - 0.24, e + 0.24, 0.0395, 4, 0x2a1a14);
      floorRect(k, marble(), a, c, d, e, 0.0425, 4);
    };
    walk(1139, 1145, z0 - 0.6, 201.2);
    walk(x0 + 0.6, x1 - 0.6, 187.6, 191);
    // cream soffits hang round the walls and over the walks, with a line of warm light along the edge
    const soffit = (a: number, c: number, d: number, e: number, y: number): void => {
      k.box(vcMat(0.9), CREAM, (a + c) / 2, (y + CY) / 2, (d + e) / 2, c - a, CY - y, e - d);
    };
    soffit(x0 + 0.6, x1 - 0.6, z0 + 0.6, 187.3, 3.9);
    soffit(x0 + 0.6, x1 - 0.6, 191.3, 191.9, 4.15);
    soffit(x0 + 0.6, x0 + 1.8, 191.9, z1 - 0.6, 4);
    soffit(x1 - 1.8, x1 - 0.6, 191.9, z1 - 0.6, 4);
    soffit(x0 + 1.8, x1 - 1.8, z1 - 3.4, z1 - 2.8, 4.15);
    k.box(glowMat(), 0xffcf90, (x0 + x1) / 2, 4.16, 191.94, x1 - x0 - 4, 0.04, 0.04);
    k.box(glowMat(), 0xffcf90, x0 + 1.84, 4.02, 210, 0.04, 0.04, 33);
    k.box(glowMat(), 0xffcf90, x1 - 1.84, 4.02, 210, 0.04, 0.04, 33);
    for (let x = x0 + 3; x < x1 - 2; x += 3.9) for (let z = z0 + 3.4; z < z1 - 3; z += 4.1) k.cyl(glowMat(), 0xffe8c8, x, CY - 0.16, z, 0.11, 0.11, 0.03, 10);
    // the hood over the bar: a ring of dark wood, its underside in orange light, sets all round it
    for (const [w, d, y, c, m] of [[15.2, 6.8, 3.9, WALNUT, vcMat(0.6)], [14.4, 6, 3.52, ORANGE, glowMat()], [15.5, 7.1, 4.32, BRASS, vcMat(0.3, 0.7)]] as const) k.box(m, c, bx, y, bz, w, y > 4 ? 0.08 : y > 3.6 ? 0.8 : 0.04, d);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) tv(k, sheet, px[(i + (s > 0 ? 0 : 2)) % 5], bx - 5.6 + i * 2.8, 3.92, bz + s * 3.5, 1.5, s > 0 ? 0 : Math.PI);
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) tv(k, sheet, px[(i * 2 + (s > 0 ? 1 : 3)) % 5], bx + s * 7.7, 3.92, bz - 1.4 + i * 2.8, 1.5, (s * Math.PI) / 2);
    // the names over the ways out
    for (const [p, x] of [[names.gardens, TO_GARDENS.x], [names.pub, TO_PUB.x]] as const) {
      k.box(vcMat(0.6), WALNUT, x, 3.62, z0 + 0.68, 5.4, 1, 0.1);
      sheet.quad(k, p, x, 3.62, z0 + 0.75, 4.6, 0.86);
    }
    for (const [p, z] of [[names.cafe, TO_CAFE.z], [names.piazza, TO_PIAZZA.z]] as const) {
      k.box(vcMat(0.6), WALNUT, x1 - 0.68, 3.62, z, 0.1, 1, 5.4);
      sheet.quad(k, p, x1 - 0.75, 3.62, z, 4.6, 0.86, -Math.PI / 2);
    }
    k.box(vcMat(0.6), WALNUT, x0 + 0.68, 3.62, TO_WALK.z, 0.1, 1, 4.4);
    sheet.quad(k, names.hotel, x0 + 0.75, 3.62, TO_WALK.z, 4, 0.75, Math.PI / 2);
    // a card on two chains by the tables
    for (const s of [1, -1]) k.at(1132.4, 3.3, 196.2, s > 0 ? 0 : Math.PI, () => sheet.quad(k, cheer, 0, 0, 0.03, 1.5, 1.1));
    k.box(vcMat(0.5), BLACK, 1132.4, 3.3, 196.2, 1.6, 1.2, 0.05);
    for (const s of [-1, 1]) k.cyl(vcMat(0.5), BLACK, 1132.4 + s * 0.6, 4.25, 196.2, 0.012, 0.012, 0.8, 4);
    // square columns in stone and cream
    for (const [x, z] of COLUMNS) {
      k.box(vcMat(0.85), CREAM, x, 2.6, z, 0.9, 4, 0.9);
      k.box(vcMat(0.9), STONE, x, 0.6, z, 1.1, 1.2, 1.1);
      k.box(vcMat(0.5), WALNUT, x, 1.24, z, 1.2, 0.1, 1.2);
    }
  });
  for (const [x, z] of COLUMNS) b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, CY, true);
  f.finish('tuscany', gateOf(x0, x1, z0, z1, h, [
    { side: 'north', at: TO_ENTRY.x, width: 8 }, { side: 'north', at: TO_GARDENS.x, width: 6 }, { side: 'north', at: TO_PUB.x, width: 6 },
    { side: 'east', at: TO_CAFE.z, width: 5.6 }, { side: 'east', at: TO_PIAZZA.z, width: 8 }, { side: 'west', at: TO_WALK.z, width: 3.4 },
  ]));
}
const COLUMNS = [[1136.8, 193], [1147.2, 193], [1134.4, 214.9], [1149.6, 214.9]] as const;

// ---------------------------------------------------------------- the steakhouse

export function buildTuscanyGardens(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = GARDENS;
  roomShell(b, { name: 'Tuscany Gardens • Tuscany Casino', ...GARDENS, open: ['south'], floor: boards('gardens', ['#5a3a26', '#4e3220', '#64422c', '#48301e']), tile: 4, wall: 0xc9a878, base: WALNUT, baseH: 1.1, trim: 0x5a3a24, ceiling: 0x2a1c16, cans: 3, can: 0xffd9a0, lamp: 0xffc890, power: 13 });
  const f = new Fitout(b, NAME, [1024, 512]);
  // the captain's desk by the way in
  f.solid(1126.2, 1127.4, 183.4, 184, 1.15, (k) => {
    k.box(vcMat(0.5), WALNUT, 1126.8, 0.56, 183.7, 1.2, 1.12, 0.6);
    k.box(vcMat(0.4), 0xe6dccb, 1126.8, 1.14, 183.66, 0.8, 0.02, 0.4);
    k.cyl(glowMat(), 0xffd9a0, 1127.25, 1.28, 183.7, 0.05, 0.07, 0.14, 8);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'tu-gardens', position: new THREE.Vector3(1126.8, 0, 184.9), radius: 1.9, label: 'Tuscany Gardens', hint: 'a filet, lasagna, a big red' });
  let n = 0;
  for (const [x, z] of [[1117.4, 176], [1121, 176], [1124.6, 176], [1128.2, 176], [1131.6, 176], [1117.4, 179.8], [1121, 179.8], [1124.6, 179.8], [1128.2, 179.8], [1131.6, 179.8], [1117.4, 183.2]] as const) diningTable(f, x, z, 0xf6f1e6, 0x5a2420, n++ % 3 !== 1);
  // a wall of bottles, two hill views in arches, vines under the beams
  const view = [0, 1].map((q) => f.sheet.add(300, 170, (g, w, hh) => {
    const sky = g.createLinearGradient(0, 0, 0, hh);
    sky.addColorStop(0, q ? '#e8a860' : '#9cc4dc');
    sky.addColorStop(0.6, '#f6e2b4');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, hh);
    const r = seeded(31 + q);
    for (let j = 0; j < 5; j++) {
      g.fillStyle = ['#9aa67a', '#8a9a5a', '#b09a4a', '#7a8a42', '#5f7434'][j];
      g.beginPath();
      g.moveTo(0, hh);
      for (let i = 0; i <= 12; i++) g.lineTo((i / 12) * w, hh * (0.46 + j * 0.1) + Math.sin(i * 0.9 + j * 2 + q) * 9);
      g.lineTo(w, hh);
      g.fill();
      for (let i = 0; i < 5; i++) {
        const [x, y] = [r() * w, hh * (0.48 + j * 0.1)];
        g.fillStyle = '#33491f';
        g.beginPath();
        g.ellipse(x, y, 2 + j * 0.8, 9 + j * 3, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = '#e6cfa0';
    g.fillRect(w * 0.6, hh * 0.44, 30, 20);
    g.fillStyle = '#a85a38';
    g.fillRect(w * 0.595, hh * 0.41, 34, 6);
  }));
  f.draw((k, _p, sheet) => {
    for (const [i, x] of [1118.4, 1129.8].entries()) framed(k, sheet, view[i], x, 2.3, z0 + 0.44, 0, 4.2, 2.2, 0x8a6238);
    k.box(vcMat(0.6), WALNUT, 1124.1, 1.9, z0 + 0.5, 5.2, 3.6, 0.16);
    k.box(glowMat(), 0x8a5426, 1124.1, 1.95, z0 + 0.585, 5, 3.4, 0.01);
    const r = seeded(8);
    for (let j = 0; j < 9; j++) {
      k.box(vcMat(0.6), OAK, 1124.1, 0.36 + j * 0.36, z0 + 0.66, 5, 0.04, 0.2);
      for (let i = 0; i < 24; i++) if (r() > 0.12) k.cyl(vcMat(0.3), [0x5a1824, 0x2f4a2c, 0x7a2028][Math.floor(r() * 3)], 1121.9 + i * 0.19, 0.46 + j * 0.36, z0 + 0.66, 0.045, 0.045, 0.2, 7, 0, Math.PI / 2);
    }
    k.box(glowMat(), 0xffc070, 1124.1, 3.68, z0 + 0.7, 5, 0.03, 0.04);
    for (let x = x0 + 1.6; x < x1; x += 3.3) k.box(vcMat(0.8), 0x3a2418, x, h - 0.2, (z0 + z1) / 2, 0.24, 0.28, z1 - z0);
    for (const x of [1119.2, 1124.6, 1130]) ringLamp(k, x, 3.1, 178, 0.8, h);
    for (let i = 0; i < 40; i++) k.add(new THREE.IcosahedronGeometry(0.13 + ((i * 7) % 5) * 0.025, 0), vcMat(0.9), [0x4a6a30, 0x5f7f3a, 0x6a2a4a][i % 3], x0 + 0.8 + i * 0.5, h - 0.42 + Math.sin(i * 1.7) * 0.1, z0 + 0.7);
  });
  idlers(f, [[1126.8, 183, 0, 0x17181c], [1122.6, 181.6, 1.2, 0xf4efe6]]);
  f.finish('tuscany-gardens', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_GARDENS.x, width: 6 }]));
}

// ---------------------------------------------------------------- Pub 365

export function buildTuscanyPub(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = PUB;
  roomShell(b, { name: 'Pub 365 • Tuscany Casino', ...PUB, open: ['south'], floor: boards('pub', ['#3a2a20', '#42301f', '#32251c', '#4a3626']), tile: 4, wall: 0x5a3426, base: WALNUT, baseH: 1.2, trim: 0x2a1a12, ceiling: 0x17130f, cans: 3, can: 0xffcf90, lamp: 0xffb870, power: 13 });
  const f = new Fitout(b, NAME, [1024, 512]);
  f.bar(1162.4, 177.4, 12, 3.4, { top: 0x5a3a22, front: 0x2a1c14, trim: BRASS, stool: 0x5a2a1a, glow: 0xffb060, bartender: [0x17181c, 0x5a3a24] }, 'tu-pub', 'Pub 365', 'the beer of the day, wings, loaded tots', 365);
  const px = screens(f, 4);
  const name = f.sheet.text(384, 80, 'PUB 365', '#ffd890', '#17100c', '"Arial Black", Impact, sans-serif');
  const day = f.sheet.add(300, 170, (g, w, hh) => {
    // the year on a slate, a box a day, the ones that are drunk rubbed out
    g.fillStyle = '#1d211e';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#f0ead8';
    g.font = 'bold 22px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('THE YEAR SO FAR', w / 2, 26);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 31; i++) {
      if ((j === 1 && i > 27) || ([3, 5, 8, 10].includes(j) && i > 29)) continue;
      g.fillStyle = (i * 7 + j * 13) % 11 < 7 ? '#c8963e' : 'rgba(240,234,216,0.35)';
      g.fillRect(14 + i * 8.9, 40 + j * 10.4, 6.6, 7.6);
    }
  });
  for (const [i, z] of [175.2, 178.4, 181.6].entries()) booth(f, 1151.6, z, Math.PI / 2, 0x4a2a1c, 0x6a4428, i === 1, 0x2a1a12);
  let n = 0;
  for (const [x, z] of [[1155, 181.6], [1166, 182.6], [1169.6, 182.6]] as const) diningTable(f, x, z, 0x6a4428, 0x2a1c14, n++ % 2 === 0);
  f.draw((k, _p, sheet) => {
    // brick over the panels, a long row of taps, caps by the hundred, bulbs on cords
    for (let j = 0; j < 9; j++) for (let q = 0; q < 28; q++) k.box(vcMat(0.9), [0x7a3e2a, 0x6a3424, 0x86482f][(q * 3 + j) % 3], x0 + 0.8 + q * 0.78 + (j % 2) * 0.39, 1.45 + j * 0.29, z0 + 0.42, 0.74, 0.26, 0.03);
    k.box(vcMat(0.3, 0.8), 0xc8ccd0, 1162.4, 1.62, 177.4, 8.6, 0.16, 0.3);
    for (let i = 0; i < 30; i++) for (const s of [-1, 1]) k.box(vcMat(0.4), [RED, 0x2a5a8a, 0x2f6a3a, 0xc8963e, 0xe8e2d6, 0x5a2a6a][(i * 5 + (s > 0 ? 2 : 0)) % 6], 1158.3 + i * 0.283, 1.82, 177.4 + s * 0.16, 0.07, 0.28, 0.05, 0, s * 0.18);
    for (const [i, x] of [1154, 1158.4, 1166.4, 1170].entries()) tv(k, sheet, px[i], x, 2.9, z0 + 0.52, 2.2, 0);
    framed(k, sheet, day, x1 - 0.44, 2.3, 180, -Math.PI / 2, 2.8, 1.6);
    sheet.quad(k, name, 1162.4, 3.62, 177.96, 2.9, 0.6);
    sheet.quad(k, name, 1162.4, 3.62, 176.84, 2.9, 0.6, Math.PI);
    k.box(vcMat(0.5), BLACK, 1162.4, 3.62, 177.4, 3.1, 0.7, 1.08);
    for (const [x, z] of [[1155, 181.6], [1166, 182.6], [1169.6, 182.6], [1151.6, 175.2], [1151.6, 178.4], [1151.6, 181.6]] as const) {
      k.cyl(vcMat(0.5), BLACK, x, (2.5 + h) / 2, z, 0.01, 0.01, h - 2.5, 4);
      k.add(new THREE.SphereGeometry(0.1, 8, 6), glowMat(), 0xffc070, x, 2.42, z);
    }
  });
  f.finish('tuscany-pub', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_PUB.x, width: 6 }]));
}

// ---------------------------------------------------------------- Marilyn's

export function buildTuscanyCafe(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CAFE;
  const tiles = carpet('tuscany-cafe', '#efe8dc', (ctx, S) => {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      ctx.fillStyle = (i + j) % 2 ? '#2a2a2e' : '#ece4d6';
      ctx.fillRect((i * S) / 8, (j * S) / 8, S / 8 - 1, S / 8 - 1);
    }
  });
  roomShell(b, { name: 'Marilyn’s Café • Tuscany Casino', ...CAFE, openings: [{ side: 'west', at: TO_CAFE.z, width: TO_CAFE.half * 2, h: 3.2 }], floor: tiles, tile: 4, wall: 0xf0d9cf, base: 0xa81f4a, baseH: 1, trim: 0xe8e2d6, ceiling: 0xf2ebdf, cans: 3, lamp: 0xffe0c8, power: 15 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  f.food(1184, z0 + 0.46, 0, 9.6, 3.6, 0xa81f4a, { text: 'MARILYN’S', fg: '#ffffff', bg: '#a81f4a', family: 'Georgia, serif', sub: 'BREAKFAST, LUNCH, 3 A.M.' }, 'tu-cafe', 'Marilyn’s Café', 'steak and eggs, a tuna melt, a pink shake', 0xffd9c8, [0xe8b8a0, 0xf0a8b8], { shirt: 0xf6c8d4, vest: 0xffffff });
  // four pop pictures of nobody in particular: a curl, a brow, a red mouth, a spot on the cheek
  const star = (['#f4b8c8', '#ffd84a', '#7ad0d0', '#f08a4a'] as const).map((bg, q) => f.sheet.add(170, 200, (g, w, hh) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = q % 2 ? '#fff6d8' : '#f6e2a0';
    for (let i = 0; i < 15; i++) {
      const a = Math.PI * (0.86 + (i / 14) * 1.28);
      g.beginPath();
      g.arc(w / 2 + Math.cos(a) * 52, hh * 0.44 + Math.sin(a) * 54, 23, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = ['#ffe6da', '#ffb8c8', '#fff0e2', '#ffd9c0'][q];
    g.beginPath();
    g.ellipse(w / 2, hh * 0.52, 44, 58, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2a1a1a';
    g.lineWidth = 4;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(w / 2 + s * 19, hh * 0.44, 12, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      g.beginPath();
      g.moveTo(w / 2 + s * 9, hh * 0.49);
      g.quadraticCurveTo(w / 2 + s * 19, hh * 0.47, w / 2 + s * 31, hh * 0.485);
      g.stroke();
    }
    g.fillStyle = '#c8102a';
    g.beginPath();
    g.moveTo(w / 2 - 19, hh * 0.665);
    g.quadraticCurveTo(w / 2 - 8, hh * 0.62, w / 2, hh * 0.645);
    g.quadraticCurveTo(w / 2 + 8, hh * 0.62, w / 2 + 19, hh * 0.665);
    g.quadraticCurveTo(w / 2, hh * 0.74, w / 2 - 19, hh * 0.665);
    g.fill();
    g.fillStyle = '#2a1a1a';
    g.beginPath();
    g.arc(w / 2 + 25, hh * 0.63, 2.6, 0, Math.PI * 2);
    g.fill();
  }));
  for (const [i, z] of [177.6, 180.8, 184, 187.2, 190.4, 193.6].entries()) booth(f, x1 - 2.1, z, Math.PI / 2, i % 2 ? 0xa81f4a : 0x2f8a8e, 0xf4efe6, i % 3 === 1, 0xe8e2d6);
  let n = 0;
  for (const [x, z] of [[1177, 180], [1181, 180], [1185, 180], [1189, 180], [1177, 184], [1181, 184], [1185, 184], [1189, 184], [1181, 193.8], [1185, 193.8], [1189, 193.8], [1178, 187.6], [1182, 187.6], [1186, 187.6], [1190, 187.6]] as const) diningTable(f, x, z, 0xf4efe6, n % 2 ? 0xa81f4a : 0x2f8a8e, n++ % 3 === 0);
  f.draw((k, _p, sheet) => {
    for (let i = 0; i < 6; i++) framed(k, sheet, star[i % 4], x1 - 0.43, 2.5, 177.6 + i * 3.2, -Math.PI / 2, 1.36, 1.6, 0x17171b);
    for (let i = 0; i < 4; i++) framed(k, sheet, star[(i + 1) % 4], 1178 + i * 4.4, 2.5, z1 - 0.43, Math.PI, 1.36, 1.6, 0x17171b);
    framed(k, sheet, star[2], x0 + 0.43, 2.5, 180, Math.PI / 2, 1.36, 1.6, 0x17171b);
    framed(k, sheet, star[0], x0 + 0.43, 2.5, 184, Math.PI / 2, 1.36, 1.6, 0x17171b);
    // two lines of rose neon round the room under the ceiling
    for (const [c, y] of [[0xff5a8a, h - 0.42], [0x5ae0e0, h - 0.52]] as const) {
      for (const z of [z0 + 0.46, z1 - 0.46]) k.box(glowMat(), c, (x0 + x1) / 2, y, z, x1 - x0 - 1, 0.035, 0.035);
      for (const x of [x0 + 0.46, x1 - 0.46]) k.box(glowMat(), c, x, y, (z0 + z1) / 2, 0.035, 0.035, z1 - z0 - 1);
    }
  });
  f.finish('tuscany-cafe', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_CAFE.z, width: 5.6 }]));
}

// ---------------------------------------------------------------- the Piazza Lounge

export function buildTuscanyPiazza(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = PIAZZA;
  roomShell(b, { name: 'Piazza Lounge • Tuscany Casino', ...PIAZZA, openings: [{ side: 'west', at: TO_PIAZZA.z, width: TO_PIAZZA.half * 2, h: 3.4 }], floor: boards('piazza', ['#2c1f1a', '#33241d', '#271b17', '#3a2a22']), tile: 4, wall: 0xb08a5a, base: 0x1f1612, baseH: 1.3, trim: 0x2a1a12, ceiling: 0x14101a, cans: 3.4, can: 0xe0a0ff, lamp: 0xd8a0ff, power: 13 });
  const f = new Fitout(b, NAME, [1024, 512]);
  f.bar(1185.4, 200.8, 13, 3.6, { top: 0x101014, front: 0x2a2022, trim: 0x3a3a40, stool: 0xc21f22, glow: 0xffe2b0, bartender: [0x17181c, 0x3a1030] }, 'tu-piazza', 'Piazza Lounge', 'a lounge martini, a spritz, a slow one from the band', 77);
  const px = screens(f, 3);
  const neon = f.sheet.text(384, 80, 'Piazza', '#ff9ad8', '#160c1c', 'Georgia, serif');
  stage(f, { x: 1184.6, z: 218.6, rot: Math.PI, w: 11, d: 3.3, truss: 4, curtain: 0x0c0a14, stars: true, lamps: [0x8a3aff, 0xff3a9a, 0x3a7cff], band: true, shirts: [0x17171b, 0x5a1020, 0xe8e2d6] });
  for (const [i, [x, z]] of ([[1177.4, 209.6], [1181.4, 208.4], [1185.4, 209.6], [1189.4, 208.4], [1193, 209.6], [1179.2, 212.8], [1183.2, 212.4], [1187.2, 212.8], [1191.2, 212.4]] as const).entries()) {
    f.lowTable(x, z, 0x101014, 0x3a3a40);
    f.chair(x - 0.95, z + 0.1, 1.1, 0xa81a22, 0x17171b, i % 3 === 0);
    f.chair(x + 0.95, z + 0.1, -1.1, 0xa81a22, 0x17171b, i % 3 === 1);
  }
  f.draw((k, _p, sheet) => {
    // red glass drops over the bar
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      const [x, z] = [1180.2 + i * 1.74, 200.8 + s * 1.7];
      k.cyl(vcMat(0.5), BLACK, x, (2.6 + h) / 2, z, 0.01, 0.01, h - 2.6, 4);
      k.cyl(glowMat(), 0xff3a20, x, 2.42, z, 0.05, 0.11, 0.2, 10);
      k.cyl(glowMat(), 0xff6a30, x, 2.24, z, 0.11, 0.06, 0.16, 10);
    }
    // ceiling fans with blades like palm leaves
    for (const [x, z] of [[1178.6, 206.4], [1185.2, 206.4], [1191.8, 206.4], [1181.8, 211], [1188.6, 211]] as const) {
      k.cyl(vcMat(0.4, 0.6), 0x4a3a2a, x, h - 0.35, z, 0.03, 0.03, 0.7, 6);
      k.cyl(vcMat(0.4, 0.6), 0x5a4632, x, h - 0.76, z, 0.15, 0.12, 0.2, 12);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + x;
        const g = new THREE.CylinderGeometry(0.44, 0.44, 0.015, 12);
        g.scale(1, 1, 0.46);
        k.add(g, vcMat(0.8), i % 2 ? 0x9a7040 : 0x8a6236, x + Math.cos(a) * 0.62, h - 0.75, z - Math.sin(a) * 0.62, a);
      }
    }
    for (const [i, x] of [1177.6, 1185.4, 1193].entries()) tv(k, sheet, px[i], x, 3.2, z0 + 0.5, 2.2, 0);
    for (const z of [212, 215.4]) k.box(glowMat(), 0x8a3aff, x1 - 0.46, 2.4, z, 0.04, 2.6, 0.04);
    for (const [x, ry] of [[x0 + 0.46, Math.PI / 2], [x1 - 0.46, -Math.PI / 2]] as const) sheet.quad(k, neon, x, 3.4, 213.6, 2.6, 0.54, ry);
  });
  idlers(f, [[1179.2, 206.2, 2.8, 0xe8a02a], [1190.8, 206, 3.4, 0x3ab8c8]]);
  f.finish('tuscany-piazza', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_PIAZZA.z, width: 8 }]));
}

// ---------------------------------------------------------------- the hotel's lobby and the long walk

export function buildTuscanyLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  roomShell(b, {
    name: 'Tuscany Suites Lobby', ...LOBBY,
    openings: [{ side: 'north', at: HOTEL_DOOR.x, width: HOTEL_DOOR.half * 2, h: HOTEL_DOOR.h }, { side: 'east', at: CORNER_A.z, width: CORNER_A.half * 2, h: 3 }],
    floor: marble(), tile: 4, wall: CREAM, trim: 0x3a2a20, ceiling: 0xf4ecdc, cans: 3, lamp: 0xffe2b8, power: 17,
  });
  const f = new Fitout(b, NAME, [1024, 512]);
  f.desk(1073, z1 - 1.9, Math.PI, 8, { body: WALNUT, top: 0xe6ddd0, line: 0xffd090, back: 0x4a3020, shirt: 0xf4efe6, vest: 0x2a3a4a }, { text: 'TUSCANY SUITES', sub: 'WELCOME  •  BENVENUTI', fg: '#fff3e0', bg: '#4a3020', family: 'Georgia, serif' });
  f.food(x0 + 0.46, 149.6, Math.PI / 2, 4.6, 3.3, WALNUT, { text: 'LOBBY CART', fg: '#ffe9c0', bg: '#3a2418', family: 'Georgia, serif', sub: 'COFFEE  •  CANNOLI' }, 'tu-caffe', 'The Lobby Cart (Tuscany)', 'espresso, a cannoli, steamed milk', 0xffd9a0, [0xd8a860, 0xf0e2c4], { shirt: 0xf4efe6, vest: 0x5a3a24 });
  f.sofa(x1 - 1.1, 148.2, -Math.PI / 2, 2.6, 0x4a5a6a, 0x2a1a10, [-0.6]);
  f.lowTable(x1 - 2.6, 148.2, 0xe6ddd0, 0x2a1a10);
  f.chair(x1 - 3.9, 147.4, Math.PI / 2 - 0.4, RED, 0x2a1a10);
  f.chair(x1 - 3.9, 149.2, Math.PI / 2 + 0.3, RED, 0x2a1a10, true);
  const art = [0, 1, 2].map((q) => f.sheet.add(220, 150, (g, w, hh) => {
    // the new pictures in the halls: layers of blue, sand and gold
    const r = seeded(71 + q * 9);
    g.fillStyle = '#d9cfbc';
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = ['rgba(52,96,120,0.5)', 'rgba(200,150,62,0.45)', 'rgba(244,238,224,0.6)', 'rgba(30,58,80,0.5)'][Math.floor(r() * 4)];
      g.fillRect(r() * w - 20, r() * hh, 40 + r() * 120, 6 + r() * 26);
    }
  }));
  for (const [x, z] of [[1066.2, 145.7], [1079, 145.7], [1066, 157.4], [1081.2, 151]] as const) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, (k) => pottedTree(k, x, z, 2.2, STONE));
  f.draw((k, _p, sheet) => {
    openLeaves(k, HOTEL_DOOR.x, z0 + 0.4, HOTEL_DOOR.half, HOTEL_DOOR.h);
    // a raised square in the ceiling with a wood lid, and long glass drops hung in it
    k.box(vcMat(0.7), 0x7a5a3a, 1072.6, h - 0.17, 150.6, 6.4, 0.05, 4.4);
    for (const [a, c, w, d] of [[1072.6, 148.3, 6.8, 0.2], [1072.6, 152.9, 6.8, 0.2], [1069.3, 150.6, 0.2, 4.8], [1075.9, 150.6, 0.2, 4.8]] as const) k.box(vcMat(0.8), 0xfffaf0, a, h - 0.26, c, w, 0.24, d);
    for (let i = 0; i < 9; i++) {
      const [x, z, y] = [1070.6 + (i % 5), 149.8 + (i % 3) * 0.8, 2.9 + ((i * 5) % 7) * 0.16];
      k.cyl(vcMat(0.4), BLACK, x, (y + h) / 2 + 0.2, z, 0.008, 0.008, h - y - 0.4, 4);
      k.box(glowMat(), 0xfff2d8, x, y, z, 0.05, 0.9, 0.05);
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.4), 0x8a7a62, x + s * 0.09, y, z, 0.02, 1.1, 0.12);
    }
    for (const x of [1067.4, 1077.6]) {
      k.cyl(vcMat(0.85), CREAM, x, h / 2, 153.4, 0.28, 0.32, h, 16);
      for (const y of [0.16, h - 0.3]) k.box(vcMat(0.9), STONE, x, y, 153.4, 0.8, 0.32, 0.8);
    }
    framed(k, sheet, art[0], x1 - 0.44, 2.5, 148.2, -Math.PI / 2, 2.4, 1.6, 0x2a2420);
    framed(k, sheet, art[1], 1066.2, 2.6, z0 + 0.44, 0, 2.2, 1.5, 0x2a2420);
    framed(k, sheet, art[2], 1079, 2.6, z0 + 0.44, 0, 2.2, 1.5, 0x2a2420);
  });
  for (const x of [1067.4, 1077.6]) b.collider(x - 0.4, x + 0.4, 153, 153.8, 0, h, true);
  idlers(f, [[1071.4, 153.6, 0, 0x8a5a3a], [1072.4, 153.7, 0, 0xd8d2c6]]);
  f.finish('tuscany-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: HOTEL_DOOR.x, width: 3.6 }, { side: 'east', at: CORNER_A.z, width: 3.6 }]));

  // the walk: three straight pieces, carpet in blue and stone, pictures and benches down one side
  const waves = carpet('tuscany-waves', '#b9b4aa', (ctx, S, wrap) => {
    const r = seeded(19);
    for (let i = 0; i < 70; i++) {
      const [x, y, len] = [r() * S, r() * S, 40 + r() * 70];
      wrap(x, y, len, (px, py) => {
        ctx.strokeStyle = ['rgba(58,92,122,0.65)', 'rgba(228,222,210,0.7)', 'rgba(120,128,134,0.6)', 'rgba(38,62,88,0.6)'][i % 4];
        ctx.lineWidth = 3 + (i % 5) * 2;
        ctx.beginPath();
        ctx.moveTo(px - len, py + 10);
        ctx.bezierCurveTo(px - len / 2, py - 34, px + len / 3, py + 40, px + len, py - 12);
        ctx.stroke();
      });
    }
  });
  const shell = { floor: waves, tile: 5, wall: CREAM, base: 0xd9cbb0, baseH: 0.9, trim: 0x3a2a20, ceiling: 0xf4ecdc, cans: 2.8, lamp: 0xffe2b8, power: 9 } as const;
  roomShell(b, { name: 'Tuscany Casino Walk', ...WALK_A, ...shell, openings: [{ side: 'west', at: CORNER_A.z, width: CORNER_A.half * 2, h: 3 }, { side: 'south', at: CORNER_B.x, width: CORNER_B.half * 2, h: 3 }] });
  roomShell(b, { name: 'Tuscany Casino Walk', ...WALK_B, ...shell, openings: [{ side: 'north', at: CORNER_B.x, width: CORNER_B.half * 2, h: 3 }, { side: 'south', at: CORNER_B.x, width: CORNER_B.half * 2, h: 3 }] });
  roomShell(b, { name: 'Tuscany Casino Walk', ...WALK_C, ...shell, openings: [{ side: 'north', at: CORNER_B.x, width: CORNER_B.half * 2, h: 3 }, { side: 'east', at: TO_WALK.z, width: TO_WALK.half * 2, h: 3 }] });
  const g = new Fitout(b, NAME, [1024, 512]);
  const show = [
    ['PIAZZA LOUNGE', 'LIVE EVERY NIGHT', '#3a1030', '#ff9ad8'], ['PUB 365', 'ONE FOR EACH DAY', '#17181c', '#ffd890'], ['TUSCANY GARDENS', 'BUONA SERA', '#4a1a16', '#ffe9c0'], ['MARILYN’S CAFÉ', 'NEVER CLOSED', '#a81f4a', '#ffffff'],
  ].map(([t, sub, bg, fg]) => g.sheet.text(240, 150, t, fg, bg, 'Georgia, serif', sub));
  const way = g.sheet.text(384, 60, '← CASINO', '#ffe9c0', '#241812', 'Arial, sans-serif');
  const back = g.sheet.text(384, 60, 'HOTEL LOBBY →', '#ffe9c0', '#241812', 'Arial, sans-serif');
  for (const z of [161, 169, 177]) {
    g.solid(1096.7, 1097.2, z - 0.7, z + 0.7, 0.46, (k) => {
      k.box(vcMat(0.6), WALNUT, 1096.95, 0.42, z, 0.5, 0.08, 1.4);
      for (const s of [-1, 1]) k.box(vcMat(0.6), WALNUT, 1096.95, 0.2, z + s * 0.55, 0.4, 0.4, 0.08);
    });
    b.seat({ kind: 'bench', x: 1097, y: 0, z, h: 0.46, yaw: Math.PI / 2, furniture: true, reach: 1.5 });
  }
  g.draw((k, _p, sheet) => {
    for (const [i, z] of [161, 169, 177].entries()) framed(k, sheet, show[i], WALK_B.x0 + 0.44, 2, z, Math.PI / 2, 2, 1.25);
    for (const [i, z] of [165, 173, 181].entries()) framed(k, sheet, show[(i + 2) % 4], WALK_B.x1 - 0.44, 2, z, -Math.PI / 2, 2, 1.25);
    framed(k, sheet, show[3], 1090, 2, WALK_A.z0 + 0.44, 0, 2, 1.25);
    framed(k, sheet, show[0], 1090, 2, WALK_A.z1 - 0.44, Math.PI, 2, 1.25);
    framed(k, sheet, show[1], 1108, 2, WALK_C.z1 - 0.44, Math.PI, 2, 1.25);
    sheet.quad(k, way, WALK_C.x0 + 3, 3.16, WALK_C.z1 - 0.44, 2.4, 0.38, Math.PI);
    sheet.quad(k, back, WALK_A.x1 - 0.44, 3.16, CORNER_A.z, 2.4, 0.38, -Math.PI / 2);
  });
  const box = (r: typeof WALK_A) => gateOf(r.x0, r.x1, r.z0, r.z1, r.h, []);
  const [p, q, s] = [box(WALK_A), box(WALK_B), box(WALK_C)];
  g.finish('tuscany-walk', { ...p, minX: p.minX, maxX: s.maxX, minZ: p.minZ, maxZ: q.maxZ + 5.4, doors: gateOf(WALK_C.x0, WALK_C.x1, WALK_C.z0, WALK_C.z1, WALK_C.h, [{ side: 'east', at: TO_WALK.z, width: 3.4 }]).doors });
}
