import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { Kit, glowMat, vcMat } from './interiorKit';
import { idlers, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { crystalBall, deskRow, dome, lids, openCeiling, vestibule, wayBoard, windows, type Oval } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf, pottedPalm } from './walkinKit';
import { BOOK, CASINO, DOOR, PASSAGE, TO_BOOK, TO_CASINO } from '../realMap/redRockFacts.ts';
import './redRockCatalogs';

/*
 * Red Rock: from the north door down a passage of split red stone onto a carpet that flows orange over red like the canyon's own layers. In the middle, under a
 * round of dark ceiling, the Lucky Bar with its fall of crystal, a bell of white and violet over the bottles; on both sides of it the tables, each pit under an
 * oval dome of warm boards with light behind its edge and balls of crystal hanging in it; posts of lit onyx; the book at the west end with one wall of screens.
 */
const NAME = 'Red Rock';
const WOOD = 0x6e3a1e;
const DARK = 0x2a1712;
const STONE = [0x8f5a45, 0x7f4c3b, 0x9d6650, 0x935e49, 0x73463a, 0x875442];
const GOLD = 0xcf9a4e;
const AMBER = 0xffc878;
const CLOTH = 0x8c1f1c;
const BALL = [0xffe2a0, 0xfff2cc, 0xf2c06a, 0xe8a848, 0xffd88a];
const BAR: BarLook = { top: 0x7a1c14, front: 0x3a1a12, trim: 0x8a6a4a, stool: 0xb4461e, glow: 0xb49cff, bartender: [0x17181c, 0x3a1a14] };

const LOW = 5.1;
const CENTRE: Oval = { x: TO_CASINO.x, z: -4631, rx: 7.2, rz: 7.2 };
const EAST: Oval = { x: -14451.2, z: -4631, rx: 12.4, rz: 9.6 };
const WEST: Oval = { x: -14492.6, z: -4618.6, rx: 12.4, rz: 8.4 };
const LOOK = { boards: [0xc87a34, 0xb86a2a, 0xd48a42, 0xa85e24, 0xcc7e3a, 0xbe7230], cove: 0xffd07a, edge: 0x5a2416 };

/** Layers of the canyon wall, laid flat: bands of orange and red that swell and close, a thread of gold between. */
const canyon = (): THREE.MeshStandardMaterial =>
  carpet('red-rock-floor', '#9c5a30', (g, S) => {
    const line = (y: number, x: number, seed: number): number => y + Math.sin((x / S) * Math.PI * 2 + seed) * 26 + Math.sin((x / S) * Math.PI * 4 + seed * 1.7) * 13 + Math.sin((x / S) * Math.PI * 6 + seed * 0.6) * 5;
    const bands = 17;
    for (let i = 0; i < bands; i++) for (const lift of [-S, 0, S]) {
      const y = (i * S) / bands + lift;
      const a = i * 0.74;
      const thick = 7 + ((i * 5) % 4) * 4;
      g.fillStyle = ['#c88648', '#6e3a1e', '#b0683a', '#844826', '#d8a060', '#5e2e18'][i % 6];
      g.beginPath();
      g.moveTo(0, line(y, 0, a));
      for (let x = 0; x <= S; x += 8) g.lineTo(x, line(y, x, a));
      for (let x = S; x >= 0; x -= 8) g.lineTo(x, line(y, x, a) + thick * (0.55 + 0.45 * Math.sin((x / S) * Math.PI * 4 + i)));
      g.fill();
      if (i % 3) continue;
      g.strokeStyle = '#efc88c';
      g.lineWidth = 2;
      g.beginPath();
      for (let x = 0; x <= S; x += 8) g[x ? 'lineTo' : 'moveTo'](x, line(y, x, a) - 5);
      g.stroke();
    }
  });

const sandstone = (): THREE.MeshStandardMaterial =>
  carpet('red-rock-stone', '#c8a07a', (g, S) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      const [w, h] = [S / 2, S / 4];
      const x = i * w + (j % 2 ? w / 2 : 0);
      for (const q of [x, x - S]) {
        g.fillStyle = ['#cda681', '#c0956c', '#d2ae8a', '#b98d64'][(i * 3 + j) % 4];
        g.fillRect(q + 1.5, j * h + 1.5, w - 3, h - 3);
        g.strokeStyle = 'rgba(130,70,40,0.3)';
        g.lineWidth = 2;
        for (let v = 0; v < 4; v++) { g.beginPath(); g.moveTo(q + 4, j * h + 14 + v * 27); g.bezierCurveTo(q + w * 0.3, j * h + 4 + v * 27, q + w * 0.6, j * h + 26 + v * 27, q + w - 4, j * h + 12 + v * 27); g.stroke(); }
      }
    }
  }, 0.45);

/** Onyx with a lamp behind it. */
function onyx(g: CanvasRenderingContext2D, w: number, h: number): void {
  const s = g.createLinearGradient(0, 0, w, h);
  for (const [i, c] of ['#ffcf7a', '#f29a3a', '#ffe0a0', '#d9702a', '#ffc060'].entries()) s.addColorStop(i / 4, c);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 11; i++) {
    g.strokeStyle = ['rgba(150,60,20,0.55)', 'rgba(255,245,210,0.7)', 'rgba(190,90,30,0.4)'][i % 3];
    g.lineWidth = 1.5 + (i % 4) * 1.6;
    g.beginPath();
    g.moveTo(0, ((i + 0.3) * h) / 11);
    g.bezierCurveTo(w * 0.3, ((i + 1.4) * h) / 11, w * 0.6, ((i - 1) * h) / 11, w, ((i + 0.6 + (i % 3) * 0.4) * h) / 11);
    g.stroke();
  }
}

/** A wall of split red stone, course over course, laid against x or z. */
function courses(k: Kit, x: number, z: number, rot: number, w: number, y0: number, y1: number, seed: number): void {
  k.at(x, 0, z, rot, () => {
    const n = Math.round((y1 - y0) / 0.42);
    const h = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const m = Math.max(1, Math.round(w / 1.9));
      let u = -w / 2;
      for (let j = 0; j < m; j++) {
        const l = Math.min(w / 2 - u, (w / m) * (0.7 + ((i * 5 + j * 3 + seed) % 7) * 0.1));
        const end = j === m - 1 ? w / 2 - u : l;
        k.box(vcMat(0.9), STONE[(i * 5 + j * 7 + seed) % 6], u + end / 2, y0 + (i + 0.5) * h, 0.05 + ((i * 3 + j * 5) % 3) * 0.035, end - 0.03, h - 0.03, 0.12);
        u += end;
      }
    }
  });
}

/** A square post: a foot and a head of dark wood, its shaft of lit onyx between edges of brass. */
function onyxPost(f: Fitout, x: number, z: number, px: readonly [number, number, number, number], h: number): void {
  f.solid(x - 0.62, x + 0.62, z - 0.62, z + 0.62, h, (k, _p, sheet) => {
    k.box(vcMat(0.5), DARK, x, 0.3, z, 1.3, 0.6, 1.3);
    k.box(vcMat(0.5), WOOD, x, h - 0.42, z, 1.34, 0.84, 1.34);
    k.box(vcMat(0.35, 0.7), GOLD, x, 0.63, z, 1.36, 0.05, 1.36);
    k.box(vcMat(0.35, 0.7), GOLD, x, h - 0.86, z, 1.4, 0.05, 1.4);
    for (let i = 0; i < 4; i++) k.at(x, 0, z, (i * Math.PI) / 2, () => {
      sheet.quad(k, [...px], 0, (h - 0.24) / 2, 0.5, 0.94, h - 1.52, 0, 0xd8c8b8);
      k.box(vcMat(0.35, 0.7), GOLD, 0.5, (h - 0.24) / 2, 0.5, 0.08, h - 1.5, 0.08);
    });
  });
}

// ---------------------------------------------------------------- the passage

export function buildRedRockPassage(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = PASSAGE;
  roomShell(b, { name: 'Red Rock Casino Entrance', ...PASSAGE, open: ['south'], openings: [{ side: 'north', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }], floor: sandstone(), tile: 5, wall: 0x7f4c3b, trim: DARK, ceiling: 0x7a4a2e, cans: 2.6, can: AMBER, lamp: 0xffc888, power: 13 });
  const f = new Fitout(b, NAME, [1024, 512]);
  const word = f.sheet.text(420, 110, 'red rock', '#ffe6c4', '#7e3821', "'Century Gothic', 'Trebuchet MS', Arial, sans-serif");
  const posters = [['ROCKS LOUNGE', 'THE PURR SECTION', '#1c1030', '#ff9a5a'], ['POOLSIDE', 'SUNDAYS ALL SUMMER', '#0e3a44', '#ffd24a'], ['BOWL', '72 LANES UPSTAIRS', '#3a0f14', '#f4f4f4']].map(([t, u, bg, fg]) => f.sheet.add(180, 250, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, bg);
    s.addColorStop(1, '#0a0608');
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 7; i++) { g.globalAlpha = 0.25; g.fillStyle = fg; g.beginPath(); g.arc(w * (0.2 + ((i * 37) % 60) / 100), hh * (0.4 + ((i * 23) % 40) / 100), 10 + i * 6, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.font = "900 25px 'Arial Black', Arial";
    g.fillText(t, w / 2, hh * 0.2, w * 0.88);
    g.font = 'bold 15px Arial';
    g.fillText(u, w / 2, hh * 0.92, w * 0.88);
  }));
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, z0, { wall: 0x7e3821, frame: 0x3a2c26, mat: 0x4a1c12 }, true);
    for (const [s, x] of [[1, x0 + 0.42], [-1, x1 - 0.42]] as const) {
      courses(k, x, (z0 + z1) / 2, (s * Math.PI) / 2, z1 - z0 - 0.2, 0, h - 0.5, s + 3);
      k.box(glowMat(), AMBER, x + s * 0.3, h - 0.36, (z0 + z1) / 2, 0.08, 0.05, z1 - z0 - 0.6);
      k.box(vcMat(0.6), WOOD, x + s * 0.22, h - 0.22, (z0 + z1) / 2, 0.42, 0.24, z1 - z0 - 0.2);
      for (let i = 0; i < 3; i++) {
        const z = z0 + 5 + i * 6;
        k.box(vcMat(0.4), 0x18120f, x + s * 0.2, 2.15, z, 0.14, 2.5, 1.86);
        sheet.quad(k, posters[(i + (s > 0 ? 0 : 1)) % 3], x + s * 0.28, 2.15, z, 1.62, 2.25, (s * Math.PI) / 2);
      }
    }
    // beams of wood across, the name in stone over the way on
    for (let z = z0 + 2.4; z < z1 - 1; z += 3.2) k.box(vcMat(0.6), WOOD, (x0 + x1) / 2, h - 0.2, z, x1 - x0 - 1, 0.3, 0.36);
    floorRect(k, vcMat(0.95), DOOR.x - 4.8, DOOR.x + 4.8, z1 - 0.2, CASINO.z0 + 0.7, 0.034, 4, 0x6e3a1e);
    k.box(vcMat(0.8), 0x7e3821, TO_CASINO.x, 4.4, z1 - 0.1, 5.2, 1.2, 0.3);
    sheet.quad(k, word, TO_CASINO.x, 4.4, z1 - 0.27, 4, 1.04, Math.PI);
  });
  for (const x of [x0 + 1.6, x1 - 1.6]) f.solid(x - 0.45, x + 0.45, z1 - 1.7, z1 - 0.8, 1.2, (k) => pottedPalm(k, x, z1 - 1.25, 3.1, 0x7e3821));
  idlers(f, [[-14476.4, -4664, 1.2, 0xe8a02a], [-14475.4, -4663.4, -1.9, 0x3a6ad8]]);
  f.finish('red-rock-passage', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: DOOR.x, width: DOOR.half * 2 }, { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

/** The fall of crystal over the round bar: threads that hang from a gilt ring and spread into a bell. */
function crystalFall(k: Kit, x: number, z: number, y0: number, y1: number): void {
  const [A, R] = [44, 26];
  const wide = (t: number): number => 1.15 + 3.1 * Math.max(0, (0.34 - t) / 0.34) ** 0.75 * (t < 0.34 ? 1 : 0);
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const shades = [0xe8ecff, 0xc4ccff, 0xffffff, 0xa89cf0, 0x8a86d8, 0xd4d8f8, 0x6a62c0];
  const at = (i: number, j: number): [number, number, number] => {
    const t = j / R;
    const a = ((i + (j % 2) * 0.5) / A) * Math.PI * 2;
    return [x + Math.cos(a) * wide(t), y0 + (y1 - y0) * t, z + Math.sin(a) * wide(t)];
  };
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) {
    const s = (i * 13 + j * 7 + ((i * j) % 5)) % 7;
    for (const [n, tri] of [[at(i, j), at(i + 1, j), at(i + (j % 2 ? 1 : 0), j + 1)], [at(i + (j % 2 ? 1 : 0), j + 1), at(i + 1, j), at(i + 1 + (j % 2 ? 1 : 0), j + 1)]].entries()) {
      c.setHex(shades[(s + n * 3) % 7]).multiplyScalar(0.62 + 0.38 * Math.min(1, 0.35 + Math.abs(0.4 - j / R)));
      for (const q of [0, 2, 1]) { pos.push(...tri[q]); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  k.painted(g, glowMat(), 0, 0, 0);
  // the fringe under the bell, and the ring it hangs from
  for (let i = 0; i < 88; i++) { const a = (i / 88) * Math.PI * 2; const r = 4.22 - (i % 3) * 0.24; k.box(glowMat(), shades[i % 7], x + Math.cos(a) * r, y0 - 0.18 - (i % 4) * 0.05, z + Math.sin(a) * r, 0.05, 0.4 + (i % 4) * 0.1, 0.05, -a); }
  k.add(new THREE.TorusGeometry(1.5, 0.16, 8, 32).rotateX(Math.PI / 2), vcMat(0.35, 0.7), GOLD, x, y1, z);
  k.add(new THREE.RingGeometry(1.3, 2.9, 32).rotateX(Math.PI / 2), glowMat(), 0xd8a84a, x, y1 + 0.12, z);
}

const TABLES = [
  ...[-14457.6, -14451.2, -14444.8].flatMap((x, i) => [
    { game: i === 1 ? 'roulette' : 'blackjack', x, z: EAST.z - 3.4, rot: Math.PI } as const,
    { game: i === 1 ? 'craps' : 'blackjack', x, z: EAST.z + 3.4, rot: 0 } as const,
  ]),
  ...[-14499, -14492.6, -14486.2].flatMap((x, i) => [
    { game: i === 1 ? 'craps' : 'blackjack', x, z: WEST.z - 3.2, rot: Math.PI } as const,
    { game: i === 1 ? 'roulette' : 'blackjack', x, z: WEST.z + 3.2, rot: 0 } as const,
  ]),
];

export function buildRedRockCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 4);
  const stone = f.sheet.add(120, 360, onyx);
  f.bar(CENTRE.x, CENTRE.z, 9.6, 0, BAR, 'rrk-lucky', 'Lucky Bar (Red Rock)', 'a crystal martini, an old fashioned, cream', 41);
  // (it is round: he can order on its north side too, where the door is)
  b.shopSpots.push({ kind: 'bar', catalog: 'rrk-lucky', position: new THREE.Vector3(CENTRE.x, 0, CENTRE.z - 6.3), radius: 2, label: 'Lucky Bar (Red Rock)', hint: 'a crystal martini, an old fashioned, cream' });
  const SIGN = { fg: '#ffe2b4', family: "'Trebuchet MS', Arial, sans-serif" };
  f.food(-14497, z1 - 1.06, Math.PI, 9, 3.7, DARK, { ...SIGN, text: '8 NOODLE BAR', bg: '#7a1c14', sub: 'PHO  •  WONTON  •  ROAST DUCK' }, 'rrk-noodle', '8 Noodle Bar (Red Rock)', 'pho, wonton soup, roast duck', 0xffb060, [0xc8502a, 0xe8c078], { shirt: 0x1a1a1e, vest: 0x8c1f1c });
  f.food(x1 - 1.06, -4612.4, -Math.PI / 2, 9, 3.7, WOOD, { ...SIGN, text: 'OYSTER BAR', bg: '#123038', sub: 'PAN ROASTS  •  HALF SHELL  •  CHOWDER' }, 'rrk-oyster', 'The Oyster Bar (Red Rock)', 'a pan roast, six on the half shell', 0xffd9a0, [0xd8d2c4, 0xc4502c], { shirt: 0xf4f4f0, vest: 0x123038 });
  f.food(-14494, z0 + 1.06, 0, 7, 3.7, WOOD, { ...SIGN, text: 'CORNER GELATO', bg: '#7e3821', sub: 'AND COFFEE' }, 'rrk-gelato', 'Corner Gelato (Red Rock)', 'pistachio, strawberry, a double espresso', 0xffe2b8, [0x8ab86a, 0xe89aa8], { shirt: 0xf4f4f0, vest: 0x7e3821 });
  f.shop(-14450, z0 + 1.06, 0, 8.4, 3.7, WOOD, { ...SIGN, text: 'CANYON GOODS', bg: '#3a1a12' }, 'rrk-shop', 'Canyon Goods (Red Rock)', 'a red rock, a sun hat, a plush tortoise');

  buildCasinoFloor(b, {
    id: 'redrock',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'west', at: TO_BOOK.z, width: TO_BOOK.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: GOLD, cove: AMBER, wainscot: DARK, upperWall: 0xb07a50, seat: 0xb4461e, slotThemes: [5, 2, 0, 6, 3, 1],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.6,
      wallFixtures: [{ kind: 'cage', side: 'south', u: -14456, w: 11 }, { kind: 'atm', side: 'south', u: -14467.4 }],
      paths: [[-14475.4, -14469.4, z0 + 0.6, -4638], [x0 + 0.6, -14481, -4633.6, -4628.4], [x0 + 2.4, x1 - 2.4, z1 - 5, z1 - 2.2], [x0 + 2.4, x1 - 2.4, z0 + 2.6, z0 + 5], [x1 - 5, x1 - 2.4, z0 + 0.6, z1 - 0.6], [x0 + 2.4, x0 + 4.6, z0 + 0.6, z1 - 0.6]],
      keepOut: [[CENTRE.x - 9.4, CENTRE.x + 9.4, CENTRE.z - 9.4, CENTRE.z + 9.4], [EAST.x - 9.6, EAST.x + 9.6, EAST.z - 6.8, EAST.z + 6.8], [WEST.x - 9.6, WEST.x + 9.6, WEST.z - 6.4, WEST.z + 6.4]],
    },
    carpet: ['#9c5a30', '#6e3a1e', '#d8a060'],
    carpetMap: { map: canyon().map!.clone(), metres: 6.4 },
    wall: 0xa87a54,
    ceiling: 0x6a4836,
    light: 0xffc27a,
    lamp: 32,
    slots: { accent: '#ff8a2a', topper: 0xff8a30, rows: [
      { x: -14480.6, z: z0 + 7.6, count: 6, along: 'z', facing: Math.PI / 2 },
      { x: -14464.2, z: z0 + 7.6, count: 6, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'Red Rock Slots',
    tables: TABLES.map((t) => ({ ...t, label: `Red Rock ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x1c5a38,
    guard: { kick: [DOOR.x, DOOR.z - 6] },
    pickups: [{ x: CENTRE.x + 3.4, y: 1.35, z: CENTRE.z + 3.4, amount: 5, label: 'Lucky Bar Pack' }],
    tourists: [
      { pts: [[-14472.4, z0 + 2], [-14472.4, -4641.4], [-14481.6, -4638], [-14481.6, -4628], [-14481.6, -4638], [-14472.4, -4641.4]], prop: 'yard-drink' },
      { pts: [[-14506, -4631], [-14484, -4631], [-14480.8, -4621.4], [-14470, -4609.8], [-14480.8, -4621.4], [-14484, -4631]], prop: 'cig' },
    ],
  });

  const holes = [CENTRE, EAST, WEST];
  lids(b, x0, x1, z0, z1, LOW, holes);
  f.draw((k) => {
    openCeiling(k, x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, LOW, holes, 0x8a5e42);
    dome(k, EAST, LOW, 2.1, LOOK, 12);
    dome(k, WEST, LOW, 2.1, LOOK, 12);
    for (const o of [EAST, WEST]) for (const u of [-0.62, 0, 0.62]) crystalBall(k, o.x + u * o.rx, LOW + 0.55 - Math.abs(u) * 0.5, o.z, u ? 0.52 : 0.78, LOW + 2.4 - Math.abs(u) * 0.5, BALL);
    // lamps in rows between, in the dark boards
    for (let x = x0 + 2.4; x < x1 - 1; x += 3.4) for (let z = z0 + 2; z < z1 - 1; z += 3.6) if (!holes.some((o) => ((x - o.x) / (o.rx + 0.7)) ** 2 + ((z - o.z) / (o.rz + 0.7)) ** 2 < 1)) k.can(x, LOW - 0.02, z, 0.13, 0xffe2b0);
  });
  // over the bar: a dark round, a gilt edge, eight curtains of copper beads that lean in, and the fall
  f.draw((k) => {
    const y = h - 0.4;
    k.add(new THREE.CylinderGeometry(CENTRE.rx, CENTRE.rx, y - LOW, 40, 1, true).scale(-1, 1, 1), vcMat(0.9), 0x1c0f0d, CENTRE.x, (y + LOW) / 2, CENTRE.z);
    k.add(new THREE.CircleGeometry(CENTRE.rx, 40).rotateX(Math.PI / 2), vcMat(0.9), 0x140b0a, CENTRE.x, y, CENTRE.z);
    for (const [r, t] of [[CENTRE.rx + 0.05, 0.16], [CENTRE.rx - 0.35, 0.07]] as const) k.add(new THREE.TorusGeometry(r, t, 6, 48).rotateX(Math.PI / 2), r > CENTRE.rx ? vcMat(0.35, 0.7) : glowMat(), r > CENTRE.rx ? GOLD : 0xffb050, CENTRE.x, LOW + 0.02, CENTRE.z);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      for (let j = 0; j < 16; j++) {
        const r = CENTRE.rx - 0.7 - j * 0.23;
        const drop = 0.7 + (15 - j) * 0.075;
        k.box(glowMat(), [0xe8823a, 0xc8601e, 0xffa858, 0xd87028][(i + j) % 4], CENTRE.x + Math.cos(a) * r, y - 0.1 - drop / 2, CENTRE.z + Math.sin(a) * r, 0.05, drop, 0.05, -a);
      }
    }
    for (let i = 0; i < 24; i++) { const a = i * 2.4; const r = 2.6 + ((i * 7) % 5) * 0.85; k.can(CENTRE.x + Math.cos(a) * r, y - 0.02, CENTRE.z + Math.sin(a) * r, 0.07, i % 3 ? 0xffe6c0 : 0xff9a50); }
    crystalFall(k, CENTRE.x, CENTRE.z, 2.95, h - 0.75);
    // the edge of the room: a dado of dark wood, a line of light over it, drapes of red between posts
    for (const [x, z, w, rot] of [[(x0 + x1) / 2, z1 - 0.6, x1 - x0 - 1.2, Math.PI], [x1 - 0.6, (z0 + z1) / 2, z1 - z0 - 1.2, -Math.PI / 2], [(x0 + TO_CASINO.x - TO_CASINO.half) / 2, z0 + 0.6, TO_CASINO.x - TO_CASINO.half - x0, 0], [(x1 + TO_CASINO.x + TO_CASINO.half) / 2, z0 + 0.6, x1 - TO_CASINO.x - TO_CASINO.half, 0], [x0 + 0.6, (z0 + TO_BOOK.z - TO_BOOK.half) / 2, TO_BOOK.z - TO_BOOK.half - z0, Math.PI / 2], [x0 + 0.6, (z1 + TO_BOOK.z + TO_BOOK.half) / 2, z1 - TO_BOOK.z - TO_BOOK.half, Math.PI / 2]] as const) k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.6), DARK, 0, 0.5, 0.03, w, 1, 0.06);
      k.box(vcMat(0.35, 0.7), GOLD, 0, 1.03, 0.05, w, 0.05, 0.1);
      k.box(vcMat(0.6), WOOD, 0, LOW - 0.3, 0.14, w, 0.6, 0.28);
      k.box(glowMat(), AMBER, 0, LOW - 0.62, 0.22, w, 0.04, 0.06);
      const n = Math.floor(w / 0.5);
      for (let i = 0; i < n; i++) if (Math.floor(i / 9) % 2 === 0) k.box(vcMat(0.95), i % 2 ? 0x8c1f1c : 0x6a1412, -w / 2 + (i + 0.5) * (w / n), 2.75, 0.08 + (i % 2) * 0.05, w / n, 3.4, 0.08);
    });
  });
  for (const [x, z] of [[-14481.4, -4640.4], [-14463.4, -4640.4], [-14463.4, -4619.4], [-14479.6, -4611.6], [-14506, -4625.4], [-14506, -4636.6], [-14438.4, -4643.6], [-14466, -4611.6]] as const) onyxPost(f, x, z, stone, LOW);
  // the bar's sets, round the ceiling's edge
  f.draw((k, _p, sheet) => {
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.25) / 6) * Math.PI * 2;
      tv(k, sheet, px[i % 4], CENTRE.x + Math.cos(a) * (CENTRE.rx - 0.5), LOW - 0.62, CENTRE.z + Math.sin(a) * (CENTRE.rx - 0.5), 1.7, Math.PI / 2 - a + (i % 2 ? Math.PI : 0));
    }
  });
  wayBoard(f, TO_CASINO.x, 4.25, -4646.4, 0, 4.4, ['←  TABLES  •  OYSTER BAR', 'SPORTS BOOK  •  NOODLES  →'], LOW, { wood: DARK, fg: '#ffe2b4', bg: '#5a1c12' });
  f.finish('red-rock', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'west', at: TO_BOOK.z, width: TO_BOOK.half * 2 }]));
}

// ---------------------------------------------------------------- the book

export function buildRedRockBook(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = BOOK;
  roomShell(b, { name: 'Red Rock Casino • Sports Book', ...BOOK, open: ['east'], floor: canyon(), tile: 6.4, wall: 0x8a5a3a, base: DARK, baseH: 1.2, trim: GOLD, ceiling: 0x3a261c, cans: 4, can: 0xffd090, lamp: 0xffc890, power: 13 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5, 330, 185);
  const mid = (x0 + x1) / 2;
  const back = z1 - 0.46;
  const word = f.sheet.text(512, 80, 'RACE & SPORTS', '#ffe2b4', '#5a1c12', "'Trebuchet MS', Arial, sans-serif");
  windows(f, x0 + 0.46, -4640, Math.PI / 2, 10, { wood: DARK, top: 0x7a1c14, trim: GOLD, glow: AMBER, shirt: 0xf4f4f0, vest: 0x5a1c12 }, { text: 'BETS AND TICKETS', sub: 'EVERY GAME  •  EVERY TRACK', fg: '#ffe2b4', bg: '#5a1c12' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.8);
  // one wall of screens, the biggest off the Strip: three great ones side by side, a row of small ones over them
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.5), 0x120c0b, mid, 4.3, back, x1 - x0 - 1, 7, 0.1);
    for (const i of [-1, 0, 1]) { k.box(vcMat(0.4), 0x0a0a0c, mid + i * 9.1, 3.7, back - 0.08, 8.9, 5, 0.1); sheet.quad(k, px[i + 1], mid + i * 9.1, 3.7, back - 0.14, 8.7, 4.86, Math.PI); }
    for (let i = 0; i < 11; i++) tv(k, sheet, px[(i * 2 + 3) % 5], mid + (i - 5) * 2.55, 7.05, back - 0.1, 2.2, Math.PI);
    k.box(glowMat(), 0xff9a40, mid, 1.12, back - 0.1, x1 - x0 - 1.4, 0.06, 0.05);
    k.box(vcMat(0.5), DARK, x1 - 0.2, 5.6, TO_BOOK.z, 0.3, 1.2, 8);
    sheet.quad(k, word, x1 - 0.37, 5.6, TO_BOOK.z, 6.4, 1, -Math.PI / 2);
    floorRect(k, vcMat(0.95), x1 - 0.2, CASINO.x0 + 0.7, TO_BOOK.z - 5.6, TO_BOOK.z + 5.6, 0.034, 4, 0x6e3a1e);
    // boards that step down toward the screens, light in their joints
    for (let i = 0; i < 4; i++) { k.box(vcMat(0.7), WOOD, mid, h - 0.3 - i * 0.12, z0 + 4 + i * 6.6, x1 - x0 - 0.9, 0.24, 5.6); k.box(glowMat(), AMBER, mid, h - 0.4 - i * 0.12, z0 + 6.95 + i * 6.6, x1 - x0 - 1.4, 0.04, 0.08); }
    for (const x of [mid - 8, mid + 8]) crystalBall(k, x, h - 2.7, -4636, 0.7, h - 0.5, BALL);
  });
  const look = { wood: WOOD, top: 0x8a4a26, cloth: 0x9c3a1c, glow: AMBER };
  for (const [j, z] of [-4627.2, -4623.8].entries()) for (const [c, x] of [mid - 5.6, mid + 5.6].entries()) deskRow(f, x, z, 7, true, look, (i) => (i * 3 + j * 5 + c * 2) % 4 === 0);
  // before them, deep armchairs in pairs with a low table between
  for (let i = 0; i < 6; i++) { const x = mid + (i - 2.5) * 4.1; f.sofa(x, -4634.6, 0, 2.2, i % 2 ? 0x8c1f1c : 0xa84a1e, DARK, i % 3 === 0 ? [0.4] : []); f.lowTable(x, -4633, 0x3a1a12, GOLD); }
  f.solid(mid - 3.6, mid + 3.6, z0 + 0.4, z0 + 0.9, 3.2, (k) => courses(k, mid, z0 + 0.44, 0, 7.2, 0, 3.4, 5));
  idlers(f, [[x0 + 3.2, -4643, -Math.PI / 2, 0x2a5a8a], [x0 + 3.4, -4637.6, -Math.PI / 2, 0xe8e0d0], [x1 - 4, -4640, 0.4, 0x5a6a3a]]);
  f.finish('red-rock-book', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_BOOK.z, width: TO_BOOK.half * 2 }]));
}
