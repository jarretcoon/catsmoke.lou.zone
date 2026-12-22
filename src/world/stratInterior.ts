import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { cable, floorRect, gateOf } from './walkinKit';

/*
 * The Strat's casino, made for the true-size map from pictures of its present floor: a high cool room in blues and grays, metal rings linked across the
 * ceiling, a round bar under a stack of lit hoops with white stools and blue screens in its counter, black tub chairs, circles of blue light on the walls.
 * Numbers count from the round glass entrance at the tower's foot, which looks east: x is negative into the building, z south.
 */
export const ST = { x0: -93.5, x1: -49.5, z0: -28, z1: 8, h: 10, door: 0 } as const;
const CY = 6.6;
const STEEL = 0xa8b2ba;
const BLUE = 0x2f8cff;
const NIGHT = 0x18222e;
const BAR: BarLook = { top: 0xe8edf2, front: 0x2a3644, trim: 0x3a4654, stool: 0xf2f4f6, glow: BLUE, bartender: [0x1a2230, 0x1a2230] };

const waves = () =>
  carpet('strat', '#1b2d44', (ctx, S) => {
    for (const [i, c] of ['#28486e', '#3f6f9e', '#5b6b78', '#223a58', '#7d8b96', '#2c5c96'].entries()) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 10 - (i % 3) * 3;
      for (const o of [-S, 0, S]) {
        ctx.beginPath();
        for (let x = 0; x <= S; x += 8) ctx.lineTo(x, o + i * 86 + Math.sin((x / S) * Math.PI * 2 + i) * 44 + Math.sin((x / S) * Math.PI * 4 + i * 2) * 16);
        ctx.stroke();
      }
    }
  });

/** One hoop lying flat, or tipped by `tilt`. */
function hoop(k: Kit, m: THREE.Material, c: number, x: number, y: number, z: number, r: number, t: number, tilt = 0, turn = 0, seg = 32): void {
  const g = new THREE.TorusGeometry(r, t, 4, seg);
  g.rotateX(Math.PI / 2 + tilt);
  k.add(g, m, c, x, y, z, turn);
}

export function buildStrat(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h, door } = ST;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const f = new Fitout(b, 'The Strat');
  const cols: Array<[number, number]> = [[-55, -4.2], [-68, -4.2], [-81, -4.2], [-68, -18], [-55, -21], [-90, -18]];
  for (const [x, z] of cols) f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, h, (k) => {
    k.cyl(vcMat(0.35, 0.5), 0x7c8894, x, CY / 2, z, 0.58, 0.58, CY, 20);
    for (const y of [0.12, 2.6, CY - 0.4]) hoop(k, y === 2.6 ? glowMat() : vcMat(0.25, 0.8), y === 2.6 ? BLUE : STEEL, x, y, z, 0.6, 0.04);
  });
  const bx = -61.5;
  const bz = -11.5;
  f.bar(bx, bz, 6.4, 0, BAR, 'st-center-bar', 'The Center Bar (The Strat)', 'a white stool, a blue drink', 73);
  f.draw((k) => {
    // the canopy: five hoops, each a little wider than the one under it, light between them
    for (let i = 0; i < 5; i++) {
      const r = 2.5 + i * 0.32;
      const ring = new THREE.CylinderGeometry(r, r - 0.08, 0.24, 36, 1, true);
      k.add(ring, vcMat(0.35, 0.5), 0xdfe6ec, bx, 3.35 + i * 0.42, bz);
      hoop(k, glowMat(), i % 2 ? 0xbfe0ff : BLUE, bx, 3.2 + i * 0.42, bz, r, 0.045, 0, 0, 36);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cable(k, bx + Math.cos(a) * 3.6, 5.1, bz + Math.sin(a) * 3.6, CY, STEEL);
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      k.box(glowMat(), 0x4aa0ff, bx + Math.cos(a) * 3.05, 1.14, bz + Math.sin(a) * 3.05, 0.3, 0.03, 0.4, -a);
    }
  });
  f.desk(-83, z1 - 1.9, Math.PI, 9, { body: 0xdde4ea, top: 0x24303c, line: BLUE, back: 0x22303e, shirt: 0xf2f4f6, vest: 0x1a2a44 }, { text: 'THE STRAT', sub: 'HOTEL REGISTRATION', fg: '#f4f8ff', bg: '#14243a', family: 'Arial, Helvetica, sans-serif' });
  f.shop(-71, z1 - 0.62, Math.PI, 7, 4.7, 0x8a949e, { text: 'TOWER GIFTS', fg: '#ffffff', bg: '#b0202c' }, 'st-gifts', 'The Tower Gift Shop', 'little towers, a mug, a postcard', 0xe8f2ff, 0xb0202c);
  f.food(-61.5, z1 - 0.62, Math.PI, 7, 4, 0x3a4654, { text: 'LATE COUNTER', fg: '#ffd870', bg: '#1a2230', sub: 'BURGERS  •  PIE  •  SHAKES' }, 'st-diner', 'The Late Counter', 'a cheeseburger, a slice of pie', 0xfff0d0, [0xb06a30, 0xf0c850], { shirt: 0xdfe8f2, vest: 0x1a2230 });
  // the sitting corner in the north-west, under the blue circles
  for (const [i, [x, z]] of ([[-90.4, -11], [-90.4, -25]] as Array<[number, number]>).entries()) {
    f.lowTable(x + 1.6, z, 0x24303c, STEEL);
    f.chair(x + 0.2, z, Math.PI / 2, 0x15181c, STEEL, i === 0);
    f.chair(x + 3, z, -Math.PI / 2, 0x15181c, STEEL);
  }
  const art = f.sheet.add(256, 256, (ctx, w, hh) => {
    ctx.fillStyle = '#0e1a28';
    ctx.fillRect(0, 0, w, hh);
    for (const [x, y, r] of [[90, 90, 66], [168, 130, 58], [104, 182, 46], [196, 52, 30], [206, 206, 26]]) for (const [d, c, lw] of [[0, '#2f8cff', 9], [0, '#bfe0ff', 3], [12, 'rgba(70,150,255,.45)', 5]] as Array<[number, string, number]>) {
      ctx.strokeStyle = c;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(x, y, r - d, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  const name = f.sheet.add(512, 110, (ctx, w, hh) => {
    ctx.fillStyle = '#101a28';
    ctx.fillRect(0, 0, w, hh);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 74px Arial, Helvetica, sans-serif';
    for (const [lw, c] of [[12, '#f4f8ff'], [7, '#101a28'], [3, '#f4f8ff']] as Array<[number, string]>) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = c;
      ctx.strokeText('THE STRAT', w / 2, hh / 2 + 4, w * 0.88);
    }
  });

  buildCasinoFloor(b, {
    id: 'strat',
    casinoName: 'The Strat',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'east', at: door, width: 6.4 },
    bare: ['west', 'east', 'north', 'south'],
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      trim: STEEL,
      cove: 0x7ab8ff,
      wainscot: 0x24303c,
      upperWall: 0x56646f,
      seat: 0x1d2630,
      slotThemes: [3, 0, 7, 1, 6],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.8,
      wallFixtures: [
        { kind: 'sportsbook', side: 'north', u: -60, w: 12 },
        { kind: 'cage', side: 'north', u: -76, w: 8 },
        { kind: 'atm', side: 'north', u: -83.5 },
      ],
      paths: [[x0 + 1, x1 - 0.6, -2.4, 2.2], [-73.6, -70.4, z0 + 1, 4]],
      keepOut: [[bx - 5.6, bx + 5.6, bz - 5.6, bz + 5.6], [-91.4, -85.4, -13, -9], [-91.4, -85.4, -27, -23], [-89, -56, 2, z1]],
    },
    carpet: ['#1b2d44', '#3f6f9e', '#7d8b96'],
    wall: 0x5c6a76,
    ceiling: 0x1c242c,
    light: 0xd6e8ff,
    slots: { accent: '#2f8cff', topper: 0x3f9cff, rows: [
      { x: -62, z: -20.4, count: 6, along: 'x', facing: 0 },
      { x: -62, z: -21.5, count: 6, along: 'x', facing: Math.PI },
      // what he sees first: a bank on either hand as he comes in
      { x: -61.4, z: -4.9, count: 6, along: 'x', facing: 0 },
      { x: -53, z: 6.6, count: 4, along: 'x', facing: Math.PI },
    ] },
    slotLabel: 'The Strat Slots',
    tables: [
      { game: 'blackjack', x: -78.4, z: -8.6, label: 'The Strat Blackjack' },
      { game: 'blackjack', x: -83.8, z: -8.6, label: 'The Strat Blackjack' },
      { game: 'roulette', x: -78.4, z: -14, label: 'The Strat Roulette' },
      { game: 'craps', x: -84.2, z: -14, label: 'The Strat Craps' },
      { game: 'blackjack', x: -78.4, z: -20.4, label: 'The Strat Blackjack (High Limit)', vipOnly: true },
    ],
    felt: 0x1f5a9a,
    guard: { kick: [7, door] },
    pickups: [{ x: -80.2, y: 1.35, z: z1 - 1.9, amount: 4, label: 'Front Desk Pack' }],
    tourists: [
      { pts: [[-46, 0], [-72, 0], [-72, -20], [-72, 0]], prop: 'camera' },
      { pts: [[-91, 0], [-52, 0], [-72, 0]], prop: 'yard-drink' },
    ],
  });

  f.draw((k, _p, sheet) => {
    floorRect(k, waves(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 4.4);
    k.box(vcMat(0.9), NIGHT, cx, CY - 0.05, cz, x1 - x0 - 1.4, 0.04, z1 - z0 - 1.4);
    // rings linked like chain mail right across the ceiling, a lit one here and there
    let n = 0;
    for (let x = x0 + 3; x < x1 - 2; x += 3.1) for (let z = z0 + 3; z < z1 - 2; z += 3.1) {
      const odd = n++ % 2;
      const lit = n % 9 === 0;
      hoop(k, lit ? glowMat() : vcMat(0.3, 0.75), lit ? 0x9fcfff : STEEL, x, CY - 0.55 - odd * 0.16, z, 1.95, lit ? 0.055 : 0.045, odd ? 0.09 : -0.09, (n * 1.7) % 6.28, 26);
      if (n % 3 === 0) k.can(x + 1.5, CY - 0.09, z + 1.5, 0.13, 0xeaf4ff);
    }
    for (const z of [-11, -25]) sheet.quad(k, art, x0 + 0.72, 3.4, z, 3.6, 3.6, Math.PI / 2);
    sheet.quad(k, name, x0 + 0.73, 3.5, 0, 6.2, 1.33, Math.PI / 2);
    sheet.quad(k, art, x1 - 0.72, 3.4, -12, 3.6, 3.6, -Math.PI / 2);
  });
  b.zone('The Strat Hotel Lobby', -89, -76, 2, z1);
  f.finish('strat', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: door, width: 6.4 }]));
}
