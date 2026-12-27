import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { diningTable as table } from './diningKit';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { booth, bottles, lining, pendant, planks, screen } from './roadsideInterior';
import { ceilRect, floorRect, gateOf, pottedPalm } from './walkinKit';
import { ALLEY, CASINO, COURT_DOOR, DOOR, TO_ALLEY } from '../realMap/mardiGrasFacts.ts';
import './smallCasinoCatalogs';

/*
 * The Mardi Gras inside: a small slot room behind the drive with the front desk on its north side, plaster arches as in its rooms, beads and masks on the
 * walls; and Hurricane Alley through the big arch: warm wood, a long bar under a row of screens and beer signs, booths, the smell of the grill. World metres
 * (realMap/mardiGrasFacts.ts).
 */
const PURPLE = 0x5a2378;
const GREEN = 0x2f8a4a;
const GOLD = 0xe0b040;
const PLASTER = 0xe6d2ae;
const WOOD = 0x6a3a1c;
const DARKWOOD = 0x3a2012;
const CY = 4.7;
const BAR: BarLook = { top: 0xb0682c, front: 0x6a3a1c, trim: 0xc89a4a, stool: 0x5a1a1c, glow: 0xffb050, bartender: [0x1c1c22, 0x5a2378] };

const swirl = (): THREE.MeshStandardMaterial =>
  carpet('mg-swirl', '#2c1038', (ctx, S, wrap) => {
    for (let i = 0; i < 18; i++) wrap((i * 181) % S, (i * 127) % S, 110, (x, y) => {
      ctx.strokeStyle = ['rgba(224,176,64,0.85)', 'rgba(60,150,86,0.8)', 'rgba(140,72,180,0.9)'][i % 3];
      ctx.lineWidth = 7 - (i % 3) * 1.5;
      ctx.beginPath();
      for (let q = 0; q < 40; q++) {
        const a = q * 0.24 + i;
        const r = 4 + q * 1.35;
        ctx[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.stroke();
    });
    for (let i = 0; i < 40; i++) wrap((i * 97 + 30) % S, (i * 223 + 60) % S, 12, (x, y) => {
      ctx.fillStyle = ['#e0b040', '#4aa060', '#a060d0'][i % 3];
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  });

/** A big mask on a wall: half gold, half purple, feathers above. */
function mask(k: Kit, x: number, y: number, z: number, ry: number, c: number, seed: number): void {
  k.at(x, y, z, ry, () => {
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.2;
      k.box(vcMat(0.8), [c, GOLD, GREEN, PURPLE][(i + seed) % 4], Math.sin(a) * 0.62, 0.36 + Math.cos(a) * 0.4, 0.02, 0.13, 0.74, 0.03, 0, 0, -a);
    }
    for (const s of [-1, 1]) {
      const g = new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      g.rotateX(Math.PI / 2);
      g.scale(1.25, 0.8, 0.5);
      k.add(g, vcMat(0.35, 0.4), s > 0 ? GOLD : c, s * 0.3, 0, 0.03);
      const eye = new THREE.CircleGeometry(0.1, 12);
      eye.scale(1.5, 0.8, 1);
      k.add(eye, vcMat(0.6), 0x14101a, s * 0.31, 0.02, 0.185);
    }
    k.box(vcMat(0.35, 0.4), GOLD, 0, -0.1, 0.1, 0.12, 0.3, 0.12);
  });
}

/** Strings of beads that hang in loops between two points of a wall. */
function beads(k: Kit, x0: number, x1: number, z: number, y: number, face: number, seed: number): void {
  const n = Math.round((x1 - x0) / 1.4);
  for (let i = 0; i < n; i++) for (let q = 0; q < 12; q++) {
    const t = q / 12;
    const g = new THREE.IcosahedronGeometry(0.045, 0);
    k.add(g, vcMat(0.25, 0.5), [PURPLE, GREEN, GOLD][(i + seed) % 3], x0 + ((i + t) * (x1 - x0)) / n, y - Math.sin(t * Math.PI) * (0.42 + (i % 2) * 0.16), z + face * 0.08);
  }
}

export function buildMardiGrasDoors(b: WorldBuilder): void {
  lining(b, DOOR, CASINO.x0 + 0.61 - DOOR.x, DARKWOOD, 0xb59a74, 4.24);
  lining(b, COURT_DOOR, COURT_DOOR.x - CASINO.x1 + 0.61, DARKWOOD, 0xb59a74, 4.24);
}

export function buildMardiGrasCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, 'Mardi Gras Casino', [1024, 512]);
  f.desk(1646.4, z0 + 2.2, 0, 7, { body: WOOD, top: 0xd8c09a, line: GOLD, back: PURPLE, shirt: 0xf4efe6, vest: 0x5a2378 }, { text: 'FRONT DESK', sub: 'MARDI GRAS HOTEL  •  CHECK IN  •  LATE CHECK OUT, IF ASKED NICELY', fg: '#ffd84a', bg: '#4a1650' });
  buildCasinoFloor(b, {
    id: 'mardi-gras',
    casinoName: 'Mardi Gras',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'west', at: DOOR.z, width: DOOR.half * 2, inner: true },
    extraEntrances: [{ side: 'south', at: TO_ALLEY.x, width: TO_ALLEY.half * 2, inner: true }, { side: 'east', at: COURT_DOOR.z, width: COURT_DOOR.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      ceil: 0xe2d2b2,
      trim: 0xc89a4a,
      cove: 0xffb060,
      wainscot: WOOD,
      upperWall: PLASTER,
      seat: 0x5a1a1c,
      slotThemes: [5, 1, 3, 0],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.9,
      wallFixtures: [{ kind: 'cage', side: 'north', u: 1656, w: 5 }, { kind: 'atm', side: 'south', u: 1636.4 }],
      paths: [[x0 + 0.8, 1642, DOOR.z - 1.7, DOOR.z + 1.7], [x0 + 0.8, x1 - 0.8, -1176, -1174.2], [1645, 1651, -1174.2, z1]],
      keepOut: [[1640, 1653, z0, -1175.2], [x0, 1637, -1175.4, -1169.2], [1651.6, x1, z0, -1175.4]],
    },
    carpet: ['#2c1038', '#e0b040', '#3a8a50'],
    wall: 0xd8c09a,
    ceiling: 0xe2d2b2,
    light: 0xffd8a0,
    slots: { accent: '#ffd84a', topper: PURPLE, rows: [
      { x: 1655.8, z: -1170.6, count: 7, along: 'x', facing: Math.PI },
      { x: 1655.8, z: -1169.5, count: 7, along: 'x', facing: 0 },
      { x: 1640.4, z: -1168.6, count: 5, along: 'x', facing: Math.PI },
      { x: 1640.4, z: -1167.5, count: 5, along: 'x', facing: 0 },
    ] },
    slotLabel: 'Mardi Gras Slots',
    tables: [],
    felt: 0x4a1650,
    guard: { kick: [DOOR.x - 2, DOOR.z] },
    pickups: [{ x: 1658.6, y: 0.4, z: -1173, amount: 5, label: 'Slot Room Pack' }],
    tourists: [{ pts: [[1635, -1173], [1643, -1174.6], [1658.4, -1174.6]], prop: 'yard-drink' }],
  });
  f.draw((k) => {
    floorRect(k, swirl(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 4);
    for (const [x, z, ry, c, s] of [[x0 + 0.68, -1177.8, Math.PI / 2, PURPLE, 0], [x0 + 0.68, -1167, Math.PI / 2, GREEN, 1], [x1 - 0.68, -1168.4, -Math.PI / 2, PURPLE, 2], [x1 - 0.68, -1171.6, -Math.PI / 2, 0x9a2a2a, 3]] as const) mask(k, x, 3.2, z, ry, c, s);
    beads(k, x0 + 0.8, 1641, z0 + 0.62, 3.9, 1, 0);
    beads(k, 1652, x1 - 0.8, z0 + 0.62, 3.9, 1, 2);
    beads(k, x0 + 0.8, 1643, z1 - 0.62, 3.9, -1, 1);
    beads(k, 1653, x1 - 0.8, z1 - 0.62, 3.9, -1, 0);
    // three lamps of purple, green and gold glass, and plain light panels
    for (const [i, x] of [1637.4, 1648, 1656].entries()) pendant(k, x, 3.7, -1173.4, CY - 0.05, 0.42, 0xffdc9a, [PURPLE, GREEN, GOLD][i]);
    for (let x = x0 + 3; x < x1; x += 4.6) for (const z of [-1177.4, -1168.4]) k.box(glowMat(), 0xffe9c4, x, CY - 0.03, z, 1.2, 0.03, 0.6);
  });
  f.finish('mardi-gras', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: DOOR.z, width: DOOR.half * 2 }, { side: 'east', at: COURT_DOOR.z, width: COURT_DOOR.half * 2 }, { side: 'south', at: TO_ALLEY.x, width: TO_ALLEY.half * 2 }]));
}

export const ALLEY_LOOK = { floor: (): THREE.MeshStandardMaterial => planks('mg-boards', '#3a2010', ['#8a5228', '#7a4620', '#985c30', '#824c24']), wall: 0xc88a4a, ceiling: 0x5a4030, lamp: 0xffb868 };

export function buildHurricaneAlley(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = ALLEY;
  const f = new Fitout(b, 'Hurricane Alley', [1024, 512]);
  const [bx, bz] = [1646, -1156.4];
  f.bar(bx, bz, 12, 2.8, BAR, 'mg-bar', 'Hurricane Alley', 'a hurricane, a burger, eggs at any hour', 53);
  for (const z of [-1161, -1157.6, -1154.2, -1150.8]) booth(f, x1 - 2, z, true, 0x7a1c22, 0x8a5228, z === -1157.6 ? [1] : []);
  let i = 0;
  for (const x of [1639, 1643.6, 1648.2, 1652.8]) table(f, x, -1149.6, 0x8a5228, 0x5a1a1c, i++ % 3 !== 2);
  const signs = [
    f.sheet.add(300, 120, (ctx, w, hh) => {
      ctx.fillStyle = '#0c1430';
      ctx.fillRect(0, 0, w, hh);
      ctx.strokeStyle = '#5a9aff';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, hh - 16);
      ctx.fillStyle = '#e8f2ff';
      ctx.font = 'italic bold 56px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Blue Cat Ale', w / 2, hh / 2, w * 0.84);
    }),
    f.sheet.text(300, 120, 'COLD BEER', '#ffd84a', '#5a1014', '"Arial Black", Impact, sans-serif', 'WARM WELCOME'),
    f.sheet.text(300, 120, 'GRILL OPEN', '#8fe08a', '#10240f', '"Arial Black", Impact, sans-serif', 'EGGS AT MIDNIGHT, WHY NOT'),
  ];
  const name = f.sheet.text(900, 150, 'HURRICANE ALLEY', '#ffe2a8', '#3a2012', 'Rockwell, Georgia, serif', 'BAR  •  GRILL  •  OPEN ALL NIGHT');
  f.draw((k, _p, sheet) => {
    // screens and beer signs over the bar on a beam of wood
    k.box(vcMat(0.5), WOOD, bx, 3.55, bz, 11.6, 0.34, 1.7);
    for (const s of [-5.4, 5.4]) k.box(vcMat(0.5), WOOD, bx + s, (3.7 + h) / 2, bz, 0.16, h - 3.7, 0.16);
    for (const [u, w] of [[-4, 0], [-1.3, 3], [1.3, 1], [4, 4]] as const) for (const [d, ry] of [[0.92, 0], [-0.92, Math.PI]] as const) screen(k, bx + u, 3.02, bz + d, 1.5, ry, w + (ry ? 1 : 0));
    for (const [j, u] of [-2.65, 0, 2.65].entries()) for (const [d, ry] of [[0.9, 0], [-0.9, Math.PI]] as const) sheet.quad(k, signs[j], bx + u, 3.02, bz + d, 1.05, 0.42, ry);
    for (let u = -5; u <= 5; u += 2) for (const d of [1.55, -1.55]) pendant(k, bx + u, 2.5, bz + d, h, 0.16, 0xffa040, 0xc8641c);
    // a back wall of bottles, pictures of old krewes, wood to the height of a chair back
    bottles(k, 1642, 1.3, z1 - 0.45, 5, 4, Math.PI, 0xffa850, 5);
    k.box(vcMat(0.5), WOOD, 1642, 0.62, z1 - 0.7, 5.4, 1.24, 0.6);
    sheet.quad(k, name, TO_ALLEY.x, 3.9, z1 - 0.44, 6.4, 1.06, Math.PI);
    for (const [x0b, x1b, z] of [[x0 + 0.4, 1639.2, z1 - 0.43], [1645, x1 - 0.4, z1 - 0.43]] as const) k.box(vcMat(0.6), WOOD, (x0b + x1b) / 2, 0.55, z, x1b - x0b, 1.1, 0.06);
    k.box(vcMat(0.6), WOOD, x0 + 0.43, 0.55, (z0 + z1) / 2, 0.06, 1.1, z1 - z0 - 0.8);
    k.box(vcMat(0.6), WOOD, x1 - 0.43, 0.55, (z0 + z1) / 2, 0.06, 1.1, z1 - z0 - 0.8);
    for (const z of [-1161, -1157.6, -1154.2, -1150.8]) {
      pendant(k, x1 - 2, 2.3, z, h, 0.24, 0xffb060, [PURPLE, GREEN, 0x9a2a2a, GOLD][Math.round(-z) % 4]);
      k.box(vcMat(0.6), DARKWOOD, x1 - 0.45, 2.1, z, 0.05, 1, 1.3);
      k.box(vcMat(0.7), [0xb8925a, 0x8a6a8a, 0x5a7a6a, 0xa05a3a][Math.round(-z) % 4], x1 - 0.48, 2.1, z, 0.03, 0.84, 1.14);
    }
    for (const x of [1639, 1643.6, 1648.2, 1652.8]) pendant(k, x, 2.4, -1149.6, h, 0.2, 0xffb868, 0x5a2a1a);
    for (let z = z0 + 1.6; z < z1; z += 3) k.box(vcMat(0.6), DARKWOOD, (x0 + x1) / 2, h - 0.14, z, x1 - x0 - 0.8, 0.28, 0.24);
    mask(k, x0 + 0.44, 2.6, -1160.6, Math.PI / 2, PURPLE, 1);
    mask(k, x0 + 0.44, 2.6, -1152.4, Math.PI / 2, GREEN, 2);
    beads(k, x0 + 0.6, 1639.4, z1 - 0.42, 3.4, -1, 0);
    ceilRect(k, vcMat(0.9), x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4, h - 0.01, 4, 0x4a3224);
  });
  for (const [x, z] of [[x0 + 1, -1162.4], [1653.6, -1163]] as const) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, (k) => pottedPalm(k, x, z, 2.3, 0x5a2378));
  f.finish('mardi-gras-alley', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_ALLEY.x, width: TO_ALLEY.half * 2 }]));
}
