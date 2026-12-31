import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { brickZigzag, cloud, greenRing, heart, leaves, oakZigzag, odds, terrazzo } from './durangoArt';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, type BarLook } from './newFloorKit';
import { vestibule, wayBoard, windows } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf, pottedPalm, pottedTree } from './walkinKit';
import { CASINO, DOOR, FOOD, HALL, TO_CASINO, TO_FOOD } from '../realMap/durangoFacts.ts';
import './durangoCatalogs';

/*
 * Durango: from the east door through a short hall of travertine, past the brick arches of Mijo, onto a wide walk of pale terrazzo. On both sides of it a carpet of dark leaves
 * with an agave in flower, and over that boxes of pale wood hung one under the other with light behind their edges. The Oasis bar under a hood of copper, the tables on
 * olive felt, and at the far end the sports bar: a round screen over a round bar, green stools, boards of odds. North of the walk the food hall, under rings of plants.
 */
const NAME = 'Durango';
const OAK = 0xc9a77c;
const PALE = 0xe6dcc8;
const DARK = 0x2c1f1a;
const BRONZE = 0x9a6a3c;
const COVE = 0xffdf9e;
const GREEN = 0x4a5c36;
const TAN = 0xc8a888;
const OASIS: BarLook = { top: 0xeae2d2, front: 0xa9683c, trim: 0xd09a5a, stool: TAN, glow: 0xffc070, bartender: [0xf2ede2, 0x5a3a28] };
const SPORT: BarLook = { top: 0x3a2a22, front: 0x6e4a30, trim: 0xb88a50, stool: GREEN, glow: 0xffc878, bartender: [0x17181c, 0x2f5a3a] };
const RAW: BarLook = { top: 0xe9e6de, front: 0xf0ece0, trim: 0x24221f, stool: 0xe8e0d0, glow: 0xffe0a8, bartender: [0xf4f4f0, 0x24344a] };
const SIGN = { family: "'Century Gothic', 'Trebuchet MS', Arial, sans-serif" };
const WALK = { z0: 5711, z1: 5717, x: -9896.4 } as const;
const STN = { x: -9904.6, z: 5714 } as const;
const POOLSIDE = { x: -9857.6, z: 5698 } as const;
const PITS = [{ x: -9860.4, z: 5725.8, rx: 11.4 }, { x: -9887, z: 5725.8, rx: 7.4 }] as const;

/** A square post of travertine: a dark foot with a line of light, a thin edge of bronze. */
function post(f: Fitout, x: number, z: number, h: number): void {
  f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, h, (k) => {
    k.box(vcMat(0.55), PALE, x, h / 2, z, 1.16, h, 1.16);
    for (let y = 1.2; y < h - 0.3; y += 1.2) k.box(vcMat(0.7), 0xc4b698, x, y, z, 1.175, 0.02, 1.175);
    k.box(vcMat(0.4, 0.5), DARK, x, 0.12, z, 1.24, 0.24, 1.24);
    k.box(glowMat(), COVE, x, 0.27, z, 1.2, 0.04, 1.2);
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(vcMat(0.35, 0.7), BRONZE, x + a * 0.58, h / 2, z + c * 0.58, 0.05, h, 0.05);
  });
}

// ---------------------------------------------------------------- the hall behind the door

/** Mijo's front: pillars of brick that twist as they rise, plants between them. */
function twisted(k: Kit, x: number, z: number, h: number, seed: number): void {
  const n = Math.round(h / 0.16);
  for (let i = 0; i < n; i++) k.box(vcMat(0.85), [0xd08a70, 0xc67e64, 0xda9a80, 0xbd7359][(i + seed) % 4], x, 0.08 + i * 0.16, z, 0.42 - 0.08 * Math.sin((i / n) * Math.PI * 4 + seed), 0.14, 0.42 - 0.08 * Math.sin((i / n) * Math.PI * 4 + seed), Math.sin((i / n) * Math.PI * 3 + seed) * 0.7);
}

export function buildDurangoHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  roomShell(b, { name: 'Durango Casino Entrance', ...HALL, open: ['west'], openings: [{ side: 'east', at: DOOR.z, width: DOOR.half * 2, h: DOOR.h }], floor: terrazzo(), tile: 4, wall: 0xe9dfcb, base: 0xd6c8ac, baseH: 0.3, trim: BRONZE, ceiling: 0xefe6d4, cans: 2.6, can: 0xffe6bc, lamp: 0xffd9a4, power: 12 });
  const f = new Fitout(b, NAME, [1024, 512]);
  const word = f.sheet.text(420, 100, 'DURANGO', '#4a3426', '#e9dfcb', "Optima, Candara, 'Palatino Linotype', Georgia, serif");
  const sun = f.sheet.add(200, 200, (g, w, hh) => {
    g.fillStyle = '#2c4426';
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 900; i++) { g.fillStyle = ['#3d5c30', '#4c7038', '#26391f', '#5f8444'][i % 4]; g.beginPath(); g.ellipse((i * 61) % w, (i * 97) % hh, 5, 2.4, i, 0, 7); g.fill(); }
    g.translate(w / 2, hh / 2);
    for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = i % 2 ? '#d98a2e' : '#f2b84a'; g.beginPath(); g.moveTo(-5, 44); g.lineTo(5, 44); g.lineTo(0, i % 2 ? 78 : 92); g.fill(); }
    g.fillStyle = '#7a3a18'; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.fill();
    g.fillStyle = '#ffd98a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "bold 32px Optima, Candara, Georgia, serif"; g.fillText('MIJO', 0, -3); g.font = 'bold 9px Arial'; g.fillText('OPENS AT FIVE', 0, 18);
  });
  const posters = [['NICCO’S', 'PRIME CUTS & FRESH FISH', 'LOU SITS BY THE FISH', '#5a2a1a', '#ffce8a'], ['BEL-AIRE', 'BACKYARD', 'THE POOL, SOUTH SIDE', '#1f6a72', '#ffe9c0'], ['STN SPORTS', 'EVERY GAME AT ONCE', 'STRAIGHT ON, THEN ROUND', '#1f3a24', '#c8f08a']].map(([t, u, v, bg, fg]) => f.sheet.add(170, 230, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, bg); s.addColorStop(1, '#14100e');
    g.fillStyle = s; g.fillRect(0, 0, w, hh);
    g.fillStyle = fg;
    for (let i = 0; i < 9; i++) { const a = ((i - 4) / 4) * 1.3; g.globalAlpha = 0.35; g.beginPath(); g.moveTo(w / 2 - 6, hh * 0.8); g.lineTo(w / 2 + Math.sin(a) * 66, hh * 0.8 - Math.cos(a) * 92); g.lineTo(w / 2 + 6, hh * 0.8); g.fill(); }
    g.globalAlpha = 1; g.textAlign = 'center';
    g.font = 'bold 30px Optima, Candara, Georgia, serif'; g.fillText(t, w / 2, hh * 0.18, w * 0.9);
    g.font = 'bold 14px Arial'; g.fillText(u, w / 2, hh * 0.28, w * 0.88); g.fillText(v, w / 2, hh * 0.93, w * 0.88);
  }));
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, x1, { wall: 0xd9ccb2, frame: 0x6a4a30, mat: 0x3a2c22 });
    floorRect(k, terrazzo(), CASINO.x1 - 0.7, x0 + 0.2, DOOR.z - 4.8, DOOR.z + 4.8, 0.034, 4);
    // a wall of travertine slabs on the right, light from above; posters of the house
    k.box(glowMat(), COVE, (x0 + x1) / 2, h - 0.34, z0 + 0.62, x1 - x0 - 1.2, 0.05, 0.1);
    for (let i = 0; i < 3; i++) { const x = x0 + 2.2 + i * 3; k.box(vcMat(0.35, 0.7), BRONZE, x, 2.1, z0 + 0.46, 1.84, 2.44, 0.08); sheet.quad(k, posters[i], x, 2.1, z0 + 0.52, 1.7, 2.3); }
    // boards of oak let into the ceiling, light round them
    k.box(glowMat(), COVE, (x0 + x1) / 2, h - 0.17, DOOR.z, 7.2, 0.05, 8.4);
    k.box(vcMat(0.75), OAK, (x0 + x1) / 2, h - 0.34, DOOR.z, 6.8, 0.28, 8);
    // over the way on: the name
    k.box(vcMat(0.6), 0xe9dfcb, x0 + 0.1, 4.85, DOOR.z, 0.24, 1.1, 9.6);
    sheet.quad(k, word, x0 + 0.23, 4.85, DOOR.z, 4.4, 1.04, Math.PI / 2);
  });
  // Mijo along the other wall: plants behind twisted brick, its sun in gold
  f.solid(x0 + 0.4, x1 - 0.4, z1 - 1.5, z1 - 0.4, 3.6, (k, _p, sheet) => {
    k.box(vcMat(0.95), 0x2c4426, (x0 + x1) / 2, 1.75, z1 - 0.62, x1 - x0 - 0.8, 3.5, 0.4);
    for (let i = 0; i < 230; i++) k.box(vcMat(0.9), [0x3d5c30, 0x4c7038, 0x5f8444, 0x33502a][i % 4], x0 + 0.6 + ((i * 1.87) % (x1 - x0 - 1.2)), 0.2 + ((i * 0.83) % 3.2), z1 - 0.86 - (i % 3) * 0.05, 0.3, 0.07, 0.12, i, 0.4);
    for (let i = 0; i < 8; i++) { const x = x0 + 0.75 + (i * (x1 - x0 - 1.5)) / 7; if (i === 3 || i === 4) { twisted(k, x, z1 - 1.15, 0.8, i); continue; } twisted(k, x, z1 - 1.15, 3.4, i); }
    for (const [a, c] of [[0, 2], [5, 7]]) { const step = (x1 - x0 - 1.5) / 7; const [p, q] = [x0 + 0.75 + a * step, x0 + 0.75 + c * step]; k.box(vcMat(0.85), 0xc67e64, (p + q) / 2, 3.5, z1 - 1.15, q - p + 0.5, 0.2, 0.5); }
    k.cyl(vcMat(0.4, 0.5), BRONZE, (x0 + x1) / 2, 2.1, z1 - 1.14, 0.98, 0.98, 0.06, 28, 0, Math.PI / 2);
    sheet.quad(k, sun, (x0 + x1) / 2, 2.1, z1 - 1.19, 1.9, 1.9, Math.PI);
  });
  for (const x of [x0 + 0.9, x1 - 0.9]) f.solid(x - 0.55, x + 0.55, z0 + 0.7, z0 + 1.8, 1.1, (k) => pottedPalm(k, x, z0 + 1.25, 2.9, 0xe6dcc8));
  idlers(f, [[-9834.6, 5709.2, 0.8, 0xe8a02a], [-9833.8, 5710.2, -2.4, 0x3a6ad8]]);
  f.finish('durango-hall', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: DOOR.z, width: DOOR.half * 2 }, { side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

const TABLES = [
  ...[-7.6, 0, 7.6].flatMap((u, i) => [
    { game: i === 1 ? 'roulette' : 'blackjack', x: PITS[0].x + u, z: PITS[0].z - 3.4, rot: Math.PI } as const,
    { game: i === 1 ? 'craps' : 'blackjack', x: PITS[0].x + u, z: PITS[0].z + 3.4, rot: 0 } as const,
  ]),
  ...[-3.7, 3.7].flatMap((u, i) => [
    { game: i ? 'blackjack' : 'craps', x: PITS[1].x + u, z: PITS[1].z - 3.4, rot: Math.PI } as const,
    { game: i ? 'roulette' : 'blackjack', x: PITS[1].x + u, z: PITS[1].z + 3.4, rot: 0 } as const,
  ]),
];

/** The round screen over the sports bar: a white drum that hangs from the ceiling, pictures all the way round, the name over them on two sides. */
function roundScreen(k: Kit, sheet: Fitout['sheet'], px: readonly (readonly [number, number, number, number])[], word: readonly [number, number, number, number], cy: number): void {
  const { x, z } = STN;
  const [r, n] = [4.1, 20];
  k.cyl(vcMat(0.6), 0xd9d2c4, x, (cy + 5.2) / 2, z, 3.5, 3.5, cy - 5.2, 36);
  k.cyl(vcMat(0.5), 0x14130f, x, 4.2, z, r - 0.04, r - 0.04, 2.06, 36);
  for (const y of [3.14, 5.26]) k.cyl(vcMat(0.35, 0.6), 0x3a352e, x, y, z, r + 0.08, r + 0.08, 0.12, 36);
  k.cyl(glowMat(), 0xffd9a0, x, 3.06, z, r - 0.5, r - 0.5, 0.04, 36);
  const w = 2 * r * Math.tan(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const p = px[Math.floor(i / 2) % px.length];
    const half: [number, number, number, number] = [p[0] + (i % 2 ? p[2] / 2 : 0), p[1], p[2] / 2, p[3]];
    sheet.quad(k, half, x + Math.sin(a) * (r + 0.02), 4.2, z + Math.cos(a) * (r + 0.02), w, 1.96, a);
  }
  for (const s of [-1, 1]) sheet.quad(k, [...word], x + s * (r + 0.02), 5.75, z, 4.6, 0.78, (s * Math.PI) / 2);
}

export function buildDurangoCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const cy = h - 0.3;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  const boards = [0, 1, 2].map((i) => f.sheet.add(300, 170, (g, w, hh) => odds(g, w, hh, i)));
  const stn = f.sheet.text(420, 72, 'STN SPORTS', '#d8ffb0', '#1c2a1a', "'Arial Black', Arial, sans-serif");
  const oasis = f.sheet.text(260, 90, 'oasis', '#fff2d8', '#8a4c28', "'Century Gothic', 'Trebuchet MS', Arial, sans-serif");
  const cage = f.sheet.text(512, 48, 'CASHIER  •  PLAYER SERVICES', '#3f2f22', '#d8c8a8', "'Century Gothic', Arial, sans-serif");
  f.bar(STN.x, STN.z, 8.2, 0, SPORT, 'dur-stn', 'STN Sports Bar (Durango)', 'a tall draft, a loaded Bloody Mary, wings', 23);
  // (it is round: he can order from the walk too)
  b.shopSpots.push({ kind: 'bar', catalog: 'dur-stn', position: new THREE.Vector3(STN.x + 5.6, 0, STN.z), radius: 2, label: 'STN Sports Bar (Durango)', hint: 'a tall draft, a loaded Bloody Mary, wings' });
  f.bar(POOLSIDE.x, POOLSIDE.z, 11, 4.2, OASIS, 'dur-oasis', 'Oasis (Durango)', 'an agave Paloma, a desert at dusk, milk', 51);
  f.shop(-9862, z0 + 1.06, 0, 8.4, 3.7, 0x6a4a30, { ...SIGN, text: 'AGAVE & CO.', fg: '#fff0d4', bg: '#5a3a28' }, 'dur-shop', 'Agave & Co. (Durango)', 'a very small cactus, a robe, a breeze block');
  windows(f, x0 + 0.46, 5730.2, Math.PI / 2, 8.4, { wood: 0x24301f, top: 0x3a2a22, trim: 0xb88a50, glow: 0xc8f08a, shirt: 0xf4f4f0, vest: 0x2f5a3a }, { text: 'BETS AND TICKETS', sub: 'EVERY GAME  •  EVERY TRACK', fg: '#d8ffb0', bg: '#1c2a1a' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.8);

  buildCasinoFloor(b, {
    id: 'durango',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.1, trim: BRONZE, cove: COVE, wainscot: 0xd6c8ac, upperWall: 0xe6dcc8, seat: TAN, slotThemes: [1, 6, 3, 0, 5, 2],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.75,
      wallFixtures: [{ kind: 'cage', side: 'south', u: -9860.4, w: 13 }, { kind: 'atm', side: 'south', u: -9845.4 }],
      paths: [[WALK.x, x1 - 0.6, WALK.z0 - 0.6, WALK.z1 + 0.6], [TO_FOOD.x - 3.6, TO_FOOD.x + 3.6, z0 + 0.6, WALK.z0], [x0 + 2.4, x1 - 2.4, z1 - 4.4, z1 - 2], [-9870, x1 - 2.4, z0 + 2.6, z0 + 5], [x1 - 4.4, x1 - 2.4, z0 + 0.6, z1 - 0.6]],
      keepOut: [[x0 + 0.6, WALK.x, 5700, z1 - 0.6], [POOLSIDE.x - 7.8, POOLSIDE.x + 7.8, POOLSIDE.z - 4.6, POOLSIDE.z + 5.4], ...PITS.map((p): [number, number, number, number] => [p.x - p.rx, p.x + p.rx, p.z - 6.6, p.z + 6.4])],
    },
    carpet: ['#2c1a15', '#ecd9b4', '#d86a28'],
    carpetMap: { map: leaves().map!.clone(), metres: 6.6 },
    wall: 0xe0d5bf,
    ceiling: 0xd8cdb8,
    light: 0xffd8a0,
    lamp: 32,
    slots: { accent: '#4ab8ff', topper: 0x4aa0ff, rows: [
      { x: -9870.8, z: z0 + 8.4, count: 6, along: 'z', facing: -Math.PI / 2 },
      { x: -9887.4, z: z0 + 6.4, count: 7, along: 'z', facing: Math.PI / 2 },
      { x: -9893.4, z: z0 + 6.4, count: 7, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'Durango Slots',
    tables: TABLES.map((t) => ({ ...t, label: `Durango ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x55603a,
    guard: { kick: [DOOR.x + 6, DOOR.z] },
    pickups: [{ x: STN.x + 3, y: 1.35, z: STN.z + 3, amount: 5, label: 'Sports Bar Pack' }],
    tourists: [
      { pts: [[x1 - 2, 5713], [-9874, 5713], [-9877, 5709], [-9877, z0 + 2], [-9877, 5709], [-9874, 5713]], prop: 'bag' },
      { pts: [[-9896, 5715.4], [-9874, 5715.4], [-9848, 5715.4], [-9874, 5715.4]], prop: 'yard-drink' },
    ],
  });

  const clouds = [[PITS[0].x, 5726, 27, 14], [PITS[1].x, 5726, 17, 14], [POOLSIDE.x - 0.6, 5698.4, 27, 17], [-9890.4, 5697.4, 12.6, 19]] as const;
  const look = { wood: [0xe6dac4, 0xdccbb0, 0xd0bc9c], glow: COVE };
  for (const [x, z, w, d] of clouds) b.collider(x - w / 2 + 3.4, x + w / 2 - 3.4, z - d / 2 + 2.6, z + d / 2 - 2.6, cy - 1.95, cy);
  b.collider(x0, x1, z0, z1, cy, h);
  f.draw((k) => {
    k.box(vcMat(0.9), 0xe4dac6, (WALK.x + x1) / 2, cy + 0.05, (z0 + z1) / 2, x1 - WALK.x - 1.2, 0.1, z1 - z0 - 1.2);
    for (const [x, z, w, d] of clouds) cloud(k, x, z, w, d, cy - 0.02, 3, 0.62, look);
    // the walk: terrazzo with a dark edge, lamps over it in two rows
    floorRect(k, terrazzo(), WALK.x, x1 - 0.2, WALK.z0, WALK.z1, 0.034, 4);
    floorRect(k, terrazzo(), TO_FOOD.x - 3, TO_FOOD.x + 3, z0 + 0.2, WALK.z0, 0.034, 4);
    for (const [a, c, p, q] of [[WALK.x, x1 - 0.3, WALK.z1, WALK.z1 + 0.12], [WALK.x, TO_FOOD.x - 3, WALK.z0 - 0.12, WALK.z0], [TO_FOOD.x + 3, x1 - 0.3, WALK.z0 - 0.12, WALK.z0], [TO_FOOD.x - 3.12, TO_FOOD.x - 3, z0 + 0.5, WALK.z0], [TO_FOOD.x + 3, TO_FOOD.x + 3.12, z0 + 0.5, WALK.z0]] as const) floorRect(k, vcMat(0.4, 0.5), a, c, p, q, 0.037, 4, BRONZE);
    for (let x = x1 - 3; x > WALK.x; x -= 3.4) for (const z of [WALK.z0 + 1.4, WALK.z1 - 1.4]) k.can(x, cy - 0.02, z, 0.13, 0xffeccc);
    for (let z = z0 + 3; z < WALK.z0; z += 3.4) for (const u of [-1.6, 1.6]) k.can(TO_FOOD.x + u, cy - 0.02, z, 0.13, 0xffeccc);
  });
  // ---- the hood of copper over the Oasis, its name on all four sides
  f.draw((k, _p, sheet) => {
    const { x, z } = POOLSIDE;
    const y = 3.45;
    k.box(vcMat(0.35, 0.65), 0xa9683c, x, y, z, 9.4, 1.1, 3);
    for (const e of [-0.56, 0.56]) k.box(vcMat(0.35, 0.7), 0xd09a5a, x, y + e, z, 9.56, 0.06, 3.16);
    k.box(glowMat(), 0xffc888, x, y - 0.6, z, 9, 0.04, 2.6);
    for (let i = 0; i < 16; i++) for (const s of [-1, 1]) k.box(vcMat(0.35, 0.65), i % 2 ? 0x935731 : 0xb87848, x - 4.4 + i * 0.587, y, z + s * 1.51, 0.5, 1.02, 0.03);
    for (const [r, u, v, w] of [[0, 0, 1.54, 3], [Math.PI, 0, -1.54, 3], [Math.PI / 2, 4.73, 0, 2.6], [-Math.PI / 2, -4.73, 0, 2.6]] as const) sheet.quad(k, oasis, x + u, y, z + v, w, w * 0.34, r);
    for (const u of [-4, 4]) for (const v of [-1.2, 1.2]) k.box(vcMat(0.35, 0.7), 0xd09a5a, x + u, (y + cy - 1.8) / 2 + 0.3, z + v, 0.07, cy - 1.8 - y, 0.07);
  });
  // ---- the sports bar: a dark ceiling with great curves of cream in it, brick in zigzag underfoot, green couches before a wall of screens
  f.draw((k, _p, sheet) => {
    const [a, c] = [x0 + 0.5, WALK.x];
    k.box(vcMat(0.95), 0x191512, (a + c) / 2, cy - 0.02, (z0 + z1) / 2, c - a, 0.1, z1 - z0 - 1);
    floorRect(k, brickZigzag(), a, c, 5700.4, 5727.6, 0.034, 3.2);
    for (const [r, w] of [[6, 0.9], [8.4, 0.7], [10.6, 0.5]] as const) {
      k.add(new THREE.RingGeometry(r, r + w, 40, 1, r > 8 ? Math.PI * 0.62 : 0, r > 8 ? Math.PI * 0.76 : Math.PI * 2).rotateX(Math.PI / 2), vcMat(0.7), 0xe4d8c0, STN.x, cy - 0.16 - r * 0.012, STN.z);
      k.add(new THREE.RingGeometry(r + w - 0.02, r + w + 0.08, 40, 1, r > 8 ? Math.PI * 0.62 : 0, r > 8 ? Math.PI * 0.76 : Math.PI * 2).rotateX(Math.PI / 2), glowMat(), 0xffdf9e, STN.x, cy - 0.15 - r * 0.012, STN.z);
    }
    roundScreen(k, sheet, px, stn, cy);
    // the wall: three great screens, boards of odds on both sides of them, a line of light
    const X = x0 + 0.62;
    k.box(vcMat(0.6), 0x14130f, X, 3.7, 5713, 0.1, 5, 26);
    for (const i of [-1, 0, 1]) sheet.quad(k, px[i + 2], X + 0.08, 3.9, 5713 + i * 5.3, 5.1, 3.1, Math.PI / 2);
    for (const [i, z] of [5702.6, 5723.4].entries()) sheet.quad(k, boards[i], X + 0.08, 3.9, z, 4.9, 3.1, Math.PI / 2);
    for (const s of [2.2, 5.6]) k.box(glowMat(), 0xffc878, X + 0.1, s, 5713, 0.05, 0.05, 25.6);
    for (let i = 0; i < 6; i++) tv(k, sheet, px[(i * 2 + 1) % 5], X + 0.06, 1.62, 5703.4 + i * 3.9, 1.5, Math.PI / 2);
    for (let i = 0; i < 26; i++) { const q = i * 2.4; const r = 5.4 + ((i * 7) % 5) * 1.2; const [x, z] = [STN.x + Math.cos(q) * r, STN.z + Math.sin(q) * r]; if (x > a + 0.5 && x < c - 0.5) k.can(x, cy - 0.08, z, 0.07, 0xffe6bc); }
  });
  for (const [i, z] of [5705.6, 5709.8, 5714, 5718.2, 5722.4].entries()) {
    f.sofa(-9911.9, z, -Math.PI / 2, 3.3, GREEN, DARK, i % 2 ? [0.6] : i ? [] : [-0.7]);
    f.lowTable(-9913.4, z, 0x3a2a22, BRONZE);
  }
  // ---- the walls: slabs of travertine with a line of light, a strip of oak over them
  f.draw((k, _p, sheet) => {
    const wall = (x: number, z: number, w: number, rot: number): void => k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.6), 0xd2c3a4, 0, 0.16, 0.03, w, 0.32, 0.06);
      k.box(glowMat(), COVE, 0, 5.1, 0.2, w, 0.05, 0.05);
      k.box(vcMat(0.7), OAK, 0, 5.55, 0.12, w, 0.8, 0.24);
      for (let u = -w / 2 + 1.8; u < w / 2; u += 1.8) k.box(vcMat(0.7), 0xc2b496, u, 2.7, 0.01, 0.03, 4.7, 0.02);
    });
    wall((x0 + x1) / 2, z1 - 0.6, x1 - x0 - 1.2, Math.PI);
    wall((x0 + TO_FOOD.x - TO_FOOD.half) / 2, z0 + 0.6, TO_FOOD.x - TO_FOOD.half - x0, 0);
    wall((x1 + TO_FOOD.x + TO_FOOD.half) / 2, z0 + 0.6, x1 - TO_FOOD.x - TO_FOOD.half, 0);
    wall(x1 - 0.6, (z0 + TO_CASINO.z - TO_CASINO.half) / 2, TO_CASINO.z - TO_CASINO.half - z0, -Math.PI / 2);
    wall(x1 - 0.6, (z1 + TO_CASINO.z + TO_CASINO.half) / 2, z1 - TO_CASINO.z - TO_CASINO.half, -Math.PI / 2);
    // the cashier's name in white on stone
    k.box(vcMat(0.6), 0xcbb894, PITS[0].x, 5.55, z1 - 0.9, 12, 0.9, 0.16);
    sheet.quad(k, cage, PITS[0].x, 5.55, z1 - 1, 8, 0.75, Math.PI);
  });
  for (const [x, z] of [[-9847.6, 5709.2], [-9870.4, 5709.2], [-9847.6, 5718.8], [-9873.4, 5718.8], [-9895, 5718.8], [-9885.6, 5709.2], [-9895, 5709.2], [-9873.4, 5732.6]] as const) post(f, x, z, cy);
  wayBoard(f, -9852, 4.6, 5714, Math.PI / 2, 4.4, ['←  TABLES  •  CASHIER', 'FOOD HALL  •  OASIS  →', 'STN SPORTS  STRAIGHT ON'], cy, { wood: 0x6a4a30, fg: '#fff0d4', bg: '#4a3426' });
  for (const [x, z] of [[-9843, 5706.4], [-9843, 5721.4], [-9872.6, z0 + 1.6], [-9883.4, z0 + 1.6]] as const) f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.1, (k) => pottedTree(k, x, z, 2.6, 0xe6dcc8, 0x3f7a3a));
  f.finish('durango', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2 }, { side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}

// ---------------------------------------------------------------- the food hall

export function buildDurangoFood(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = FOOD;
  roomShell(b, { name: 'Durango Casino • Eat Your Heart Out', ...FOOD, open: ['south'], floor: oakZigzag(), tile: 3.6, wall: 0xe4dac6, base: 0x3a4a34, baseH: 1.1, trim: 0x2a2622, ceiling: 0x2a2622, cans: 0, lamp: 0xffd8a0, power: 14 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 3);
  const words = f.sheet.add(300, 260, (g, w, hh) => {
    g.fillStyle = '#cfc621';
    g.fillRect(0, 0, w, hh);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = "900 66px Cooper, 'Cooper Black', 'Arial Rounded MT Bold', 'Arial Black', Arial";
    for (const [i, t] of ['Eat Your', 'Heart', 'Out'].entries()) { g.lineWidth = 12; g.strokeStyle = '#fff6d0'; g.strokeText(t, w / 2, 46 + i * 78, w * 0.94); g.fillStyle = '#e0562a'; g.fillText(t, w / 2, 46 + i * 78, w * 0.94); }
  });
  const oyster = f.sheet.text(420, 64, 'OYSTER BAR', '#24221f', '#f2eee2', "'Arial Black', Arial, sans-serif");
  // four kitchens side by side in the north wall
  f.food(-9893.6, z0 + 1.06, 0, 9.4, 3.9, 0xc8302a, { ...SIGN, text: 'IRV’S BURGERS', fg: '#ffffff', bg: '#c8302a', sub: 'JUST FOR YOU' }, 'dur-burger', 'Irv’s Burgers (Durango)', 'a burger with your face on the plate', 0xffe2b0, [0xb8642c, 0xe8c050], { shirt: 0xf4f4f0, vest: 0xc8302a });
  f.food(-9883.2, z0 + 1.06, 0, 9.4, 3.9, 0x1c4a8a, { ...SIGN, text: 'PRINCE STREET PIZZA', fg: '#ffffff', bg: '#1c4a8a', sub: 'SQUARES ONLY' }, 'dur-pizza', 'Prince Street Pizza (Durango)', 'a spicy square, garlic knots', 0xffd9a0, [0xd8442a, 0xf0c060], { shirt: 0x1a1a1e, vest: 0x1c4a8a });
  f.food(-9872.8, z0 + 1.06, 0, 9.4, 3.9, 0x24221f, { ...SIGN, text: 'SHANG ARTISAN NOODLE', fg: '#ffd98a', bg: '#24221f', sub: 'PULLED BY HAND' }, 'dur-noodle', 'Shang Artisan Noodle (Durango)', 'beef noodle soup, dan dan noodles', 0xffc070, [0xc8502a, 0xe8d0a0], { shirt: 0x1a1a1e, vest: 0x8c1f1c });
  f.food(-9862.4, z0 + 1.06, 0, 9.4, 3.9, 0x3a4a34, { ...SIGN, text: 'VESTA COFFEE', fg: '#f2eee2', bg: '#3a4a34', sub: 'ROASTED DOWNTOWN' }, 'dur-coffee', 'Vesta Coffee (Durango)', 'a double espresso, an oat latte', 0xffe6c0, [0x6a4028, 0xe0b070], { shirt: 0xe8e0d0, vest: 0x3a4a34 });
  // the round oyster bar by the east wall, under its white drum
  const [ox, oz] = [-9864, 5672.4];
  f.bar(ox, oz, 6.6, 0, RAW, 'dur-oyster', 'Oyster Bar (Durango)', 'a pan roast, six on the half shell, gumbo', 77);
  b.shopSpots.push({ kind: 'bar', catalog: 'dur-oyster', position: new THREE.Vector3(ox - 4.8, 0, oz), radius: 2, label: 'Oyster Bar (Durango)', hint: 'a pan roast, six on the half shell, gumbo' });
  f.draw((k, _p, sheet) => {
    k.cyl(vcMat(0.6), 0xf2eee2, ox, 4.55, oz, 3, 3, 1.5, 32);
    for (const y of [4.1, 4.55, 5]) k.cyl(vcMat(0.6), 0xd8d2c2, ox, y, oz, 3.02, 3.02, 0.03, 32);
    k.cyl(vcMat(0.5), 0x24221f, ox, 3.7, oz, 3.6, 3.6, 0.14, 36);
    k.cyl(glowMat(), 0xffe0a8, ox, 3.61, oz, 3.3, 3.3, 0.03, 32);
    for (const [a, r] of [[0, 0], [-1, -Math.PI / 2]] as const) sheet.quad(k, oyster, ox + a * 3.08, 4.55, oz + (a ? 0 : 3.08), 3.6, 0.56, r);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.cyl(vcMat(0.5), 0x24221f, ox + Math.cos(a) * 3.4, 3.5, oz + Math.sin(a) * 3.4, 0.02, 0.02, 0.3, 4); k.cyl(glowMat(), 0xffd98c, ox + Math.cos(a) * 3.4, 3.3, oz + Math.sin(a) * 3.4, 0.07, 0.05, 0.12, 8); }
  });
  // ---- overhead: a lattice of dark wood, five rings of plants, the heart over the way in
  f.draw((k, _p, sheet) => {
    for (let x = x0 + 1; x < x1; x += 1.4) k.box(vcMat(0.8), 0x4a3a2a, x, h - 0.7, (z0 + z1) / 2, 0.09, 0.22, z1 - z0 - 0.8);
    for (let z = z0 + 1; z < z1; z += 1.4) k.box(vcMat(0.8), 0x56442f, (x0 + x1) / 2, h - 0.62, z, x1 - x0 - 0.8, 0.22, 0.09);
    for (const [x, z, r] of [[-9893, 5665, 2.1], [-9886, 5672, 1.8], [-9876, 5666.4, 2.4], [-9893.4, 5676, 1.7], [-9864, 5663.4, 1.6]] as const) greenRing(k, x, 4.7, z, r, h - 0.8);
    heart(k, TO_FOOD.x, 4.15, z1 - 0.9, 2.7);
    for (const s of [-1, 1]) { sheet.quad(k, words, TO_FOOD.x, 4.42, z1 - 0.9 + s * 0.17, 1.9, 1.3, s > 0 ? 0 : Math.PI); k.cyl(vcMat(0.4, 0.6), 0x2a2622, TO_FOOD.x + s * 0.8, 5.6, z1 - 0.9, 0.02, 0.02, 0.8, 5); }
    floorRect(k, terrazzo(), TO_FOOD.x - 5.8, TO_FOOD.x + 5.8, z1 - 0.3, CASINO.z0 + 0.7, 0.034, 4);
    // screens on the side walls, tiles under them
    for (const [i, z] of [5661, 5667, 5673].entries()) tv(k, sheet, px[i], x0 + 0.46, 3.1, z, 2.6, Math.PI / 2);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) k.box(vcMat(0.35), (i + j) % 2 ? 0xf2eee2 : 0x3a4a34, x1 - 0.42, 1.5 + i * 0.36, 5664.6 + j * 1.3, 0.05, 0.33, 1.24);
  });
  // ---- where one eats: booths of pale oak in two rows, a low wall with plants round them, tables between
  for (const [i, x] of [-9897, -9892.6, -9888.2].entries()) for (const [j, z] of [5667.4, 5675.4].entries()) booth(f, x, z, 0, 0xb4744a, 0xf2eee2, (i + j) % 2 === 0, 0xd8bd94);
  for (const [i, [x, z]] of ([[-9884, 5664.4], [-9879.6, 5667.6], [-9874.6, 5664.2], [-9870.8, 5666.4], [-9884.4, 5670.8], [-9873.4, 5671]] as const).entries()) patioTable(f, x, z, OAK, 0xb98a5a, 0x2a2622, i % 3);
  f.solid(-9899.2, -9886.4, 5678.6, 5679.3, 1.15, (k) => {
    k.box(vcMat(0.6), 0xf2eee2, -9892.8, 0.45, 5678.95, 12.8, 0.9, 0.7);
    for (let i = 0; i < 44; i++) k.box(vcMat(0.85), [0x4c7a34, 0x5f9142, 0x3c6529][i % 3], -9899 + i * 0.29, 1.02, 5678.95 + ((i % 3) - 1) * 0.16, 0.3, 0.4, 0.08, i * 1.3, 0.3);
  });
  for (const [x, z] of [[-9885, 5679.6], [-9871, 5679.6], [-9857.2, 5681.4]] as const) f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.1, (k) => pottedTree(k, x, z, 2.4, 0xf2eee2, 0x4c7a34));
  idlers(f, [[-9892.4, 5658.4, Math.PI, 0x2a5a8a], [-9882.4, 5658.6, Math.PI, 0xe8a02a], [-9871.8, 5658.4, Math.PI, 0xd86aa8], [-9862, 5658.6, Math.PI, 0x5a6a3a]]);
  f.finish('durango-food', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}
