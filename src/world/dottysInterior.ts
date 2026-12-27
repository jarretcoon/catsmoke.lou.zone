import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet } from './newFloorKit';
import { diningTable } from './diningKit';
import { lining, pendant, screen, troffers } from './roadsideInterior';
import { floorRect, gateOf, pottedTree } from './walkinKit';
import type { Tavern } from '../realMap/dottysFacts.ts';
import './smallCasinoCatalogs';

/*
 * A Dotty's inside, the same room in both: yellow walls with a paper border, a warm brown carpet, black armchairs at a few machines with plants between them,
 * quilts and small prints, a cabinet of cigarettes, and a counter where she knows your name. All of it is measured from the door (realMap/dottysFacts.ts), so
 * one plan serves both houses.
 */
const YELLOW = 0xe8c274;
const OAK = 0xa86c34;
const CREAM = 0xf0e4c8;
const RED = 0xb8281e;
const CY = 4.1;

const carpeted = (): THREE.MeshStandardMaterial =>
  carpet('dottys-carpet', '#9a7450', (ctx, S, wrap) => {
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = ['rgba(120,84,52,0.5)', 'rgba(186,146,104,0.45)', 'rgba(92,62,40,0.35)'][i % 3];
      ctx.fillRect((i * 97) % S, (i * 211) % S, 3, 3);
    }
    for (let i = 0; i < 16; i++) wrap(((i % 4) + (Math.floor(i / 4) % 2 ? 0.5 : 0)) * (S / 4), Math.floor(i / 4) * (S / 4), 24, (x, y) => {
      ctx.fillStyle = 'rgba(150,58,40,0.55)';
      ctx.beginPath();
      ctx.moveTo(x, y - 11);
      ctx.lineTo(x + 8, y);
      ctx.lineTo(x, y + 11);
      ctx.lineTo(x - 8, y);
      ctx.fill();
    });
  });

export function buildDottysDoor(b: WorldBuilder, { door, room }: Tavern): void {
  lining(b, door, door.x - room.x1 + 0.61, OAK, 0x9a7450, 4.24);
}

/** A plant that is not one: a pot and a bush of long leaves, `h` high. */
function bush(k: Kit, x: number, z: number, h: number, seed: number, foot = 0): void {
  k.cyl(vcMat(0.7), [0x7a4a2a, 0x8a3a2a, 0x5a4a3a][seed % 3], x, foot + 0.15, z, 0.17, 0.12, 0.3, 10);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4 + seed;
    const t = 0.35 + ((i * 7 + seed) % 10) / 15;
    const leaf = new THREE.ConeGeometry(0.055, 0.5, 4);
    leaf.rotateX(1.1);
    leaf.rotateY(a);
    k.add(leaf, vcMat(0.8), [0x2f6a34, 0x3f7f3c, 0x265a2e][i % 3], x + Math.sin(a) * 0.17, foot + 0.25 + (h - 0.3) * t, z + Math.cos(a) * 0.17);
  }
}

/** A low wooden box of plants that parts one lot of chairs from the next. */
function hedge(f: Fitout, x0: number, x1: number, z: number, seed: number): void {
  f.solid(x0, x1, z - 0.2, z + 0.2, 1.1, (k) => {
    k.box(vcMat(0.6), OAK, (x0 + x1) / 2, 0.4, z, x1 - x0, 0.8, 0.4);
    k.box(vcMat(0.6), 0x8a5426, (x0 + x1) / 2, 0.82, z, x1 - x0 + 0.06, 0.06, 0.46);
    for (let x = x0 + 0.3, i = 0; x < x1; x += 0.62, i++) bush(k, x, z, 0.95 + (i % 3) * 0.12, seed + i, 0.62);
  });
}

export function buildDottys(b: WorldBuilder, { door, room }: Tavern, key: string): void {
  const { x0, x1, z0, z1, h } = room;
  const f = new Fitout(b, 'Dotty’s', [1024, 512]);
  const west = x0 + 0.6;
  // the counter across the back: coffee, pie, the cashier's window beside it
  f.food(west + 0.12, door.z + 0.6, Math.PI / 2, 5, 3.3, OAK, { text: 'Dotty’s', fg: '#c8281e', bg: '#f4e8cc', family: "'Segoe Script', 'Brush Script MT', cursive", sub: 'COFFEE  •  KITCHEN  •  COLD BEER' }, 'dt-bar', 'Dotty’s Counter', 'coffee, a grilled cheese, a kind word', 0xffd8a0, [0xc8843a, 0xf0d8a0], { shirt: 0xb8281e, vest: 0xf4ecd8 });
  // the cigarettes in their cabinet
  f.solid(west, west + 0.5, door.z + 3.5, door.z + 5.9, 2.5, (k) => {
    const [x, z] = [west + 0.25, door.z + 4.7];
    k.box(vcMat(0.6), OAK, x, 0.45, z, 0.5, 0.9, 2.4);
    k.box(vcMat(0.6), OAK, x - 0.1, 1.7, z, 0.3, 1.6, 2.4);
    k.box(vcMat(0.6), 0x8a5426, x, 2.47, z, 0.5, 0.08, 2.5);
    for (const u of [-0.9, -0.3, 0.3, 0.9]) k.box(vcMat(0.6), 0x8a5426, x + 0.26, 0.45, z + u, 0.02, 0.7, 0.5);
    for (let j = 0; j < 7; j++) {
      k.box(vcMat(0.6), CREAM, x + 0.08, 0.96 + j * 0.2, z, 0.1, 0.02, 2.3);
      for (let q = 0; q < 24; q++) k.box(vcMat(0.6), [0xc8281e, 0xf4f0e4, 0x2a5a9a, 0x2f7a4a, 0xd8a03a, 0x1c1c22][(q * 5 + j * 3) % 6], x + 0.08, 1.05 + j * 0.2, z - 1.1 + q * 0.096, 0.07, 0.15, 0.08);
    }
  });
  buildCasinoFloor(b, {
    id: `dottys-${key}`,
    casinoName: 'Dotty’s',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'east', at: door.z, width: door.half * 2, inner: true },
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      ceil: 0xefe9da,
      trim: OAK,
      cove: 0xffd890,
      wainscot: OAK,
      upperWall: YELLOW,
      seat: 0x18181a,
      slotThemes: [2, 6, 0, 4],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0,
      wallFixtures: [{ kind: 'cage', side: 'west', u: door.z - 5.6, w: 4 }, { kind: 'atm', side: 'east', u: door.z + 2.6 }],
      paths: [[x0 + 0.8, x1 - 0.7, door.z - 1.6, door.z + 1.6]],
      keepOut: [[x0, x1, z0, z1]],
    },
    carpet: ['#9a7450', '#b8926a', '#7a3a2a'],
    wall: YELLOW,
    ceiling: 0xefe9da,
    light: 0xffe0a8,
    slots: { accent: '#c8281e', topper: RED, rows: [
      { x: door.x - 5.4, z: z0 + 1.1, count: 6, along: 'x', facing: 0 },
      { x: door.x - 5.6, z: door.z - 5.2, count: 5, along: 'x', facing: Math.PI },
      { x: door.x - 5.6, z: door.z - 4.1, count: 5, along: 'x', facing: 0 },
      { x: door.x - 5.4, z: z1 - 1.1, count: 6, along: 'x', facing: Math.PI },
    ] },
    slotLabel: 'Dotty’s Machines',
    tables: [],
    felt: 0x4a1014,
    guard: { kick: [door.x + 1.8, door.z] },
    pickups: [{ x: door.x - 3.4, y: 0.95, z: door.z + 3.1, amount: 5, label: 'Pack by the Crossword' }],
    tourists: [{ pts: [[door.x - 3, door.z - 2.4], [door.x - 9.4, door.z - 2.2], [door.x - 9.2, door.z + 1.8]], prop: 'bag' }],
  });
  // plants at the ends of the machines, tables with a crossword and a cup
  hedge(f, door.x - 9.2, door.x - 8.6, door.z - 4.65, 3);
  hedge(f, door.x - 2.7, door.x - 2.1, door.z - 4.65, 5);
  for (const [i, x] of [door.x - 3.4, door.x - 6.2].entries()) diningTable(f, x, door.z + 3.2, CREAM, OAK, i === 1);
  for (const [x, z, s] of [[x1 - 1.2, z0 + 1.2, 1], [x1 - 1.2, z1 - 1.2, 2], [west + 0.6, z1 - 1.2, 0]] as const) f.solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 1, (k) => pottedTree(k, x, z, 2.3, 0x7a4a2a, [0x3f7f3c, 0x2f6a34, 0x4a8a44][s]));
  const quilts = [0, 1, 2].map((i) => f.sheet.add(150, 150, (ctx, w, hh) => {
    const c = [['#f0e4c8', '#b8322a', '#2f5a7a', '#d8a02c'], ['#e8dcc0', '#2f6a4a', '#b8322a', '#e8b0a0'], ['#f0e4c8', '#3a4a8a', '#d8a02c', '#b8322a']][i];
    ctx.fillStyle = c[0];
    ctx.fillRect(0, 0, w, hh);
    const n = 6;
    const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      ctx.fillStyle = c[1 + ((x * (i + 1) + y * 2) % 3)];
      ctx.beginPath();
      const flip = (x + y + i) % 2 === 0;
      ctx.moveTo(x * s, y * s + (flip ? 0 : s));
      ctx.lineTo(x * s + s, y * s + (flip ? s : 0));
      ctx.lineTo(x * s + (flip ? 0 : s), y * s + s);
      ctx.fill();
    }
    ctx.strokeStyle = c[1];
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, w - 6, hh - 6);
  }));
  const notes = [
    f.sheet.text(300, 90, 'PLAY VIDEO POKER', '#c8281e', '#f4e8cc', 'Rockwell, Georgia, serif', 'JACKS OR BETTER  •  NOBODY IS IN A HURRY'),
    f.sheet.text(300, 90, 'THIS WEEK', '#2f5a7a', '#f4e8cc', 'Rockwell, Georgia, serif', 'TUESDAY: PIE  •  FRIDAY: MORE PIE'),
  ];
  f.draw((k, _p, sheet) => {
    floorRect(k, carpeted(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 3);
    // a paper border under the ceiling, half curtains and prints on the walls
    for (const [z, s] of [[z0 + 0.63, 1], [z1 - 0.63, -1]] as const) {
      k.box(vcMat(0.8), CREAM, (x0 + x1) / 2, CY - 0.24, z, x1 - x0 - 1.2, 0.34, 0.02);
      for (let x = x0 + 1; x < x1 - 0.8; x += 0.5) k.box(vcMat(0.8), [RED, 0x2f6a4a][Math.round((x - x0) * 2) % 2], x, CY - 0.24, z + s * 0.015, 0.16, 0.16, 0.01, 0, 0, Math.PI / 4);
    }
    for (const x of [x0 + 0.63, x1 - 0.63]) k.box(vcMat(0.8), CREAM, x, CY - 0.24, (z0 + z1) / 2, 0.02, 0.34, z1 - z0 - 1.2);
    for (const [i, x] of [door.x - 9.6, door.x - 2.8].entries()) {
      sheet.quad(k, quilts[i], x, 2.75, z0 + 0.68, 1.5, 1.5, 0);
      sheet.quad(k, quilts[2 - i], x, 2.75, z1 - 0.68, 1.5, 1.5, Math.PI);
    }
    sheet.quad(k, notes[0], door.x - 6.2, 3.45, z0 + 0.68, 2.2, 0.66, 0);
    sheet.quad(k, notes[1], door.x - 6.2, 3.45, z1 - 0.68, 2.2, 0.66, Math.PI);
    const print = (x: number, y: number, z: number, ry: number, c: number, seed: number): void => k.at(x, y, z, ry, () => {
      k.box(vcMat(0.6), OAK, 0, 0, 0, 0.66, 0.5, 0.04);
      k.box(vcMat(0.8), 0xf6f0e2, 0, 0, 0.022, 0.58, 0.42, 0.01);
      k.box(vcMat(0.8), c, 0, -0.06, 0.028, 0.42, 0.16, 0.01);
      k.box(vcMat(0.8), 0x9ac0d8, 0, 0.09, 0.028, 0.42, 0.14, 0.01);
      k.cyl(vcMat(0.8), [0xe8b02a, 0xd8562a, 0xf4f0e4][seed % 3], 0.1, 0.09, 0.034, 0.045, 0.045, 0.01, 10, 0, Math.PI / 2);
    });
    for (const [i, v] of [-9.2, -8.1, -3.2, -2.2, 4.4, 5.4, 6.4].entries()) print(x1 - 0.66, 2.1 + (i % 2) * 0.3, door.z + v, -Math.PI / 2, [0x5a8a4a, 0x8a5a3a, 0x4a6a9a][i % 3], i);
    for (const [i, v] of [-8.9, 6.7].entries()) print(west + 0.05, 2.2, door.z + v, Math.PI / 2, [0x5a8a4a, 0x4a6a9a][i], i + 1);
    // one screen with the game on, turned low, over the cigarettes; lamps with cloth shades over the tables
    screen(k, west + 0.5, 3.25, door.z + 4.7, 1.7, Math.PI / 2, 0);
    for (const x of [door.x - 3.4, door.x - 6.2]) pendant(k, x, 2.35, door.z + 3.2, CY, 0.26, 0xffe0a0, RED);
    troffers(k, x0 + 0.8, x1 - 0.8, z0 + 0.8, z1 - 0.8, CY - 0.02, 3.6, 0xfff4dc, 1.1, 0.5);
    // the tables' small things: a crossword, a cup, a doily
    for (const [i, x] of [door.x - 3.4, door.x - 6.2].entries()) {
      k.box(vcMat(0.8), 0xf6f4ee, x + 0.05, 0.775, door.z + 3.3, 0.24, 0.006, 0.3, 0.3 + i);
      k.cyl(vcMat(0.4), 0xb8281e, x - 0.12, 0.81, door.z + 3.05, 0.04, 0.034, 0.09, 10);
    }
  });
  f.finish(`dottys-${key}`, gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: door.z, width: door.half * 2 }]));
}
