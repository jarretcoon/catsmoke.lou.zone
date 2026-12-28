import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { fixtureSpot } from './walkinFixtures';
import { bottles, booth, lining, pendant, planks, screen } from './roadsideInterior';
import { uvScale } from './themedKit';
import { ceilRect, floorRect, gateOf } from './walkinKit';
import { BAR_AT, DOOR, JUKEBOX, POOL, SALOON, STAGE } from '../realMap/doubleDownFacts.ts';
import './smallCasinoCatalogs';

/*
 * The Double Down Saloon inside: one low room, black where it is not painted, and it is painted: green and yellow swirls, a red arch of dancing devils, a
 * skeleton with a guitar, SHUT UP and DRINK over the band's corner, stickers on all the rest. World metres (realMap/doubleDownFacts.ts).
 */
const INK = 0x121214;
const RED = 0xa01c28;
const CY = 3.45;
const BAR: BarLook = { top: 0x1a1412, front: 0x241a16, trim: 0x5a4a3a, stool: 0x8a1c24, glow: 0xff5a3a, bartender: [0x141418, 0x141418] };
const PAINTS = ['#f2f0ea', '#d8322c', '#f0c02c', '#2f7de0', '#2fb060', '#f07aa8', '#ff8a2c', '#8a50d0', '#101012', '#ffffff'];
/** What a wall of stickers looks like after thirty years of smoke. */
const AGED = ['#d8cbaa', '#b8a07a', '#a8342a', '#1c1a18', '#c8922e', '#e4d8bc', '#4a6a8a', '#8a6440', '#2a2622', '#c0683a', '#5a7a4a', '#efe6d0', '#7a2a24', '#141312'];
type Ctx = CanvasRenderingContext2D;

const rand = (seed: number) => {
  let q = seed;
  return (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
};

/** Stickers on stickers: 1.8 metres of wall. */
const stickers = (): THREE.MeshStandardMaterial =>
  carpet('dd-stickers', '#1a1614', (ctx, S, wrap) => {
    const r = rand(23);
    for (let i = 0; i < 620; i++) {
      const [x, y, s, turn] = [r() * S, r() * S, 9 + r() * 15, (r() - 0.5) * 0.7];
      const bright = r() < 0.07;
      const [a, c, kind, line] = [bright ? PAINTS[Math.floor(r() * 10)] : AGED[Math.floor(r() * 14)], AGED[Math.floor(r() * 14)], r(), r()];
      wrap(x, y, s * 1.3, (px, py) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(turn);
        ctx.fillStyle = a;
        ctx.beginPath();
        if (kind < 0.35) ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2);
        else ctx.rect(-s, -s * 0.55, s * 2, s * 1.1);
        ctx.fill();
        ctx.fillStyle = c;
        ctx.fillRect(-s * 0.6, -s * 0.24, s * 1.2, s * 0.16);
        ctx.fillRect(-s * 0.6 * line, s * 0.04, s * (0.5 + line * 0.6), s * 0.16);
        ctx.restore();
      });
    }
  });

/** Swirls of green, yellow and orange, as the west wall has them: 3 metres of it. */
const swirls = (): THREE.MeshStandardMaterial =>
  carpet('dd-swirls', '#24451c', (ctx, S, wrap) => {
    const r = rand(61);
    for (let i = 0; i < 26; i++) {
      const [x, y, s, spin] = [r() * S, r() * S, 34 + r() * 46, r() < 0.5 ? 1 : -1];
      const c = ['#7a9a2a', '#c8b430', '#c86a24', '#3a7a34', '#9ab83a', '#8a2a24'][i % 6];
      const a0 = r() * 6.28;
      wrap(x, y, s * 1.4, (px, py) => {
        for (const [w, col] of [[15, 'rgba(10,16,8,0.55)'], [9, c]] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = w;
          ctx.beginPath();
          for (let q = 0; q <= 40; q++) {
            const [a, d] = [a0 + spin * q * 0.27, s * (0.08 + q * 0.028)];
            ctx.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d);
          }
          ctx.stroke();
        }
      });
    }
  });

/** The ceiling: black, and written on by whoever could reach it. */
const overhead = (): THREE.MeshStandardMaterial =>
  carpet('dd-ceiling', '#141213', (ctx, S, wrap) => {
    const r = rand(7);
    for (let i = 0; i < 46; i++) {
      const [x, y, c, s, a] = [r() * S, r() * S, PAINTS[Math.floor(r() * 8)], 14 + r() * 26, r() * 6.28];
      const bend = [r(), r(), r(), r()];
      wrap(x, y, s * 2.2, (px, py) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = c;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(-s * 1.6, 0);
        for (let q = 0; q < 4; q++) ctx.quadraticCurveTo(-s * 1.4 + q * s * 0.8, (bend[q] - 0.5) * s * 2.6, -s + q * s * 0.8, (bend[3 - q] - 0.5) * s * 0.8);
        ctx.stroke();
        ctx.restore();
      });
    }
  });

const put = (ctx: Ctx, text: string, x: number, y: number, px: number, w: number, color: string, font = "bold #px 'Arial Narrow', Arial, sans-serif"): void => {
  ctx.font = font.replace('#', String(px));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, w);
};
const line = (ctx: Ctx, w: number, h: number, pts: readonly (readonly [number, number])[], color: string, thick: number): void => {
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = thick;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
  ctx.stroke();
};
const ball = (ctx: Ctx, x: number, y: number, r: number, color: string, ry = r): void => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  ctx.fill();
};

const drinkUp = (ctx: Ctx, w: number, h: number): void => {
  ctx.fillStyle = '#141416';
  ctx.fillRect(0, 0, w, h);
  const r = rand(3);
  const row = (text: string, x0: number, x1: number, y: number, px: number, color: string): void => {
    const step = (x1 - x0) / text.length;
    for (let i = 0; i < text.length; i++) if (text[i] !== ' ') put(ctx, text[i], x0 + step * (i + 0.5), y + (r() - 0.5) * 8, px, step * 1.05, color);
  };
  row('SHUT UP', w * 0.05, w * 0.7, h * 0.3, h * 0.4, '#d8c8bc');
  put(ctx, 'and', w * 0.84, h * 0.32, h * 0.3, w * 0.24, '#d8b8b0', "italic bold #px 'Brush Script MT', 'Segoe Script', cursive");
  row('DRINK', w * 0.06, w * 0.94, h * 0.72, h * 0.5, '#f4f2ee');
};

/** A skeleton that leans on his guitar, in red light. */
const player = (ctx: Ctx, w: number, h: number): void => {
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.55, 10, w * 0.5, h * 0.55, h * 0.6);
  glow.addColorStop(0, '#5a1418');
  glow.addColorStop(1, '#120c0e');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  const bone = '#d8cbb0';
  line(ctx, w, h, [[0.5, 0.26], [0.46, 0.56]], bone, 9);
  for (let i = 0; i < 5; i++) line(ctx, w, h, [[0.37 + i * 0.004, 0.32 + i * 0.045], [0.6 - i * 0.012, 0.33 + i * 0.045]], bone, 5);
  line(ctx, w, h, [[0.36, 0.3], [0.64, 0.3]], bone, 8);
  line(ctx, w, h, [[0.36, 0.3], [0.2, 0.46], [0.42, 0.56]], bone, 8);
  line(ctx, w, h, [[0.64, 0.3], [0.8, 0.42], [0.86, 0.3]], bone, 8);
  line(ctx, w, h, [[0.38, 0.58], [0.56, 0.58]], bone, 12);
  line(ctx, w, h, [[0.4, 0.6], [0.3, 0.78], [0.36, 0.95]], bone, 9);
  line(ctx, w, h, [[0.54, 0.6], [0.64, 0.77], [0.6, 0.95]], bone, 9);
  line(ctx, w, h, [[0.4, 0.55], [0.92, 0.27]], '#5a3418', 11);
  ball(ctx, w * 0.36, h * 0.57, w * 0.15, '#a8281c', h * 0.075);
  ball(ctx, w * 0.45, h * 0.52, w * 0.1, '#a8281c', h * 0.055);
  ball(ctx, w * 0.4, h * 0.55, w * 0.035, '#120c0e');
  ball(ctx, w * 0.5, h * 0.17, w * 0.1, bone, h * 0.062);
  ctx.fillRect(w * 0.44, h * 0.2, w * 0.12, h * 0.05);
  for (const q of [0.465, 0.535]) ball(ctx, w * q, h * 0.172, w * 0.025, '#120c0e', h * 0.019);
};

/** The arch of red devils who dance round the corner. */
const devils = (ctx: Ctx, w: number, h: number): void => {
  ctx.fillStyle = '#3a0c10';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = ['#a01c20', '#7a1418', '#b82c24', '#8a181c', '#c83a28'][i];
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 1.02, w * (0.49 - i * 0.05), h * (0.98 - i * 0.1), 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,6,8,0.8)';
  ctx.lineWidth = 4;
  for (let i = 1; i < 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + Math.cos(a) * w * 0.29, h * 1.02 + Math.sin(a) * h * 0.58);
    ctx.lineTo(w * 0.5 + Math.cos(a) * w * 0.49, h * 1.02 + Math.sin(a) * h * 0.98);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const [x, y, s] = [w * (0.14 + i * 0.12), h * (0.72 - Math.sin(((i + 0.5) / 7) * Math.PI) * 0.26), h * 0.3];
    const lean = (i % 3) - 1;
    const c = ['#e8c8a0', '#d8705a', '#f0a050'][i % 3];
    const p = (dx: number, dy: number): readonly [number, number] => [(x + dx * s) / w, (y + dy * s) / h];
    line(ctx, w, h, [p(0, -0.1), p(lean * 0.08, 0.32)], c, 13);
    line(ctx, w, h, [p(lean * 0.08, 0.32), p(-0.16, 0.6), p(-0.1 - lean * 0.12, 0.86)], c, 8);
    line(ctx, w, h, [p(lean * 0.08, 0.32), p(0.18, 0.56), p(0.26 + lean * 0.1, 0.8)], c, 8);
    line(ctx, w, h, [p(0, -0.06), p(-0.24, -0.18 + lean * 0.1), p(-0.2, -0.44)], c, 6);
    line(ctx, w, h, [p(0, -0.06), p(0.24, 0.04 - lean * 0.14), p(0.36, -0.2)], c, 6);
    ball(ctx, x, y - s * 0.24, s * 0.1, c);
    for (const q of [-1, 1]) line(ctx, w, h, [p(q * 0.05, -0.32), p(q * 0.11, -0.44)], '#1a0608', 5);
  }
};

/** The cartoon that runs along the foot of the walls: whatever the painter saw that week. */
const parade = (ctx: Ctx, w: number, h: number): void => {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2a5a34');
  sky.addColorStop(1, '#1a3a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const r = rand(17);
  for (let i = 0; i < 40; i++) ball(ctx, r() * w, h * (0.55 + r() * 0.5), 16 + r() * 26, ['#1e4a2a', '#34703a', '#2a6048'][i % 3], 12 + r() * 14);
  for (let i = 0; i < 15; i++) {
    const [x, s] = [(w * (i + 0.5)) / 15, h * (0.42 + r() * 0.12)];
    const c = ['#e86a3a', '#f0c040', '#5ab0d8', '#d85a8a', '#8ac850', '#e8e0d0'][Math.floor(r() * 6)];
    const y = h * 0.52;
    const kind = i % 5;
    ctx.lineJoin = 'round';
    if (kind === 0) {
      // an eye on legs
      ball(ctx, x, y - s * 0.1, s * 0.36, '#f4f0e4');
      ball(ctx, x + s * 0.08, y - s * 0.1, s * 0.16, c);
      ball(ctx, x + s * 0.1, y - s * 0.1, s * 0.07, '#141416');
      for (const q of [-1, 1]) line(ctx, w, h, [[(x + q * s * 0.14) / w, (y + s * 0.22) / h], [(x + q * s * 0.2) / w, (y + s * 0.7) / h]], '#f4f0e4', 6);
    } else if (kind === 1) {
      // a bottle with a face
      ctx.fillStyle = c;
      ctx.fillRect(x - s * 0.18, y - s * 0.2, s * 0.36, s * 0.86);
      ctx.fillRect(x - s * 0.07, y - s * 0.62, s * 0.14, s * 0.46);
      for (const q of [-1, 1]) ball(ctx, x + q * s * 0.08, y + s * 0.04, s * 0.05, '#141416');
      line(ctx, w, h, [[(x - s * 0.1) / w, (y + s * 0.24) / h], [x / w, (y + s * 0.34) / h], [(x + s * 0.1) / w, (y + s * 0.24) / h]], '#141416', 4);
    } else if (kind === 2) {
      // a cat, asleep on his back
      ball(ctx, x, y + s * 0.4, s * 0.5, c, s * 0.24);
      ball(ctx, x - s * 0.52, y + s * 0.3, s * 0.2, c);
      for (const q of [-0.62, -0.42]) line(ctx, w, h, [[(x + q * s) / w, (y + s * 0.16) / h], [(x + q * s * 1.04) / w, y / h]], c, 9);
      for (const q of [-0.2, 0.3]) line(ctx, w, h, [[(x + q * s) / w, (y + s * 0.2) / h], [(x + q * s + 6) / w, (y - s * 0.2) / h]], c, 10);
      line(ctx, w, h, [[(x + s * 0.46) / w, (y + s * 0.44) / h], [(x + s * 0.8) / w, (y + s * 0.2) / h], [(x + s * 0.7) / w, (y - s * 0.1) / h]], c, 9);
    } else if (kind === 3) {
      // a worm in a hat
      line(ctx, w, h, [[(x - s * 0.5) / w, (y + s * 0.6) / h], [(x - s * 0.2) / w, (y + s * 0.2) / h], [(x + s * 0.1) / w, (y + s * 0.5) / h], [(x + s * 0.3) / w, y / h]], c, 24);
      ctx.fillStyle = '#141416';
      ctx.fillRect(x + s * 0.12, y - s * 0.24, s * 0.4, s * 0.07);
      ctx.fillRect(x + s * 0.2, y - s * 0.52, s * 0.24, s * 0.3);
    } else {
      // a mushroom, awake
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(x - s * 0.12, y, s * 0.24, s * 0.64);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y + s * 0.04, s * 0.42, s * 0.4, 0, Math.PI, 0);
      ctx.fill();
      for (const q of [-0.22, 0.02, 0.22]) ball(ctx, x + q * s, y - s * 0.14, s * 0.055, '#f4f0e4');
      for (const q of [-1, 1]) ball(ctx, x + q * s * 0.05, y + s * 0.2, s * 0.03, '#141416');
    }
  }
};

/** A wall's length of a tiling picture; it looks along `ry`. */
function hung(k: Kit, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, ry: number, tile: number, tint = 0xffffff): void {
  const g = new THREE.PlaneGeometry(w, h);
  uvScale(g, w / tile, h / tile);
  k.add(g, m, tint, x, y, z, ry);
}

export function buildDoubleDownDoor(b: WorldBuilder): void {
  lining(b, DOOR, DOOR.x - (SALOON.x1 - 0.61), INK, 0x3a342e, CY);
}

export function buildDoubleDown(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = SALOON;
  // the inner faces of the walls
  const [w0, w1, n0, n1] = [x0 + 0.62, x1 - 0.62, z0 + 0.62, z1 - 0.62];
  const f = new Fitout(b, 'Double Down Saloon', [2048, 1024]);
  const { x: bx, z: bz, w: bw } = BAR_AT;
  f.bar(bx, bz, bw, BAR_AT.d, BAR, 'dd-bar', 'The Double Down Bar', 'the juice, a bacon martini, a pack from behind the bar', 87);
  const spot = (catalog: string, label: string, hint: string, x: number, z: number, radius: number, ex?: number): void => fixtureSpot(b, { catalog, label, hint, x, z, radius, ...(ex === undefined ? {} : { ex, ez: z }) });

  buildCasinoFloor(b, {
    id: 'double-down',
    casinoName: 'Double Down',
    zone: 'Double Down Saloon',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'east', at: DOOR.z, width: DOOR.half * 2, inner: true },
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      plain: true,
      ceilingY: CY,
      ceil: 0x141213,
      seat: 0x1a1a1e,
      slotThemes: [5, 2, 7, 0],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0,
      wallFixtures: [],
      paths: [[2017.4, 2019.4, 1038.8, 1043]],
      keepOut: [[x0, x1, z0, z1]],
    },
    carpet: ['#2a2420', '#3a322c', '#4a4038'],
    wall: 0x1c1718,
    ceiling: 0x141213,
    light: 0xffa878,
    lamp: 12,
    slots: { accent: '#f0c02c', topper: RED, rows: [{ x: w1 - 0.78, z: 1036, count: 5, along: 'z', facing: -Math.PI / 2 }] },
    slotLabel: 'Double Down Slots',
    tables: [],
    felt: 0x1c6a48,
    guard: { kick: [DOOR.x + 1.8, DOOR.z] },
    pickups: [{ x: bx - 2.4, y: 1.3, z: bz + 0.9, amount: 6, label: 'Somebody’s Pack on the Bar' }],
    tourists: [{ pts: [[2018.4, 1040.2], [2018.2, 1042.9], [2012.4, 1043.3], [2018.2, 1042.9]], prop: 'cig' }],
  });

  // two pool tables, their coin boxes full of stickers
  for (const [i, [px, pz]] of POOL.entries()) {
    f.solid(px - 0.72, px + 0.72, pz - 1.28, pz + 1.28, 0.86, (k) => {
      k.box(vcMat(0.6), 0x2a1c14, px, 0.66, pz, 1.4, 0.34, 2.5);
      k.box(vcMat(0.9), i ? 0x2a7a6a : 0x2a86b0, px, 0.835, pz, 1.12, 0.03, 2.24);
      for (const [w, d, x, z] of [[1.44, 0.14, 0, 1.21], [1.44, 0.14, 0, -1.21], [0.14, 2.54, 0.65, 0], [0.14, 2.54, -0.65, 0]]) k.box(vcMat(0.4), 0xb8b0a0, px + x, 0.86, pz + z, w, 0.07, d);
      for (const s of [-0.5, 0.5]) for (const t of [-1, 1]) k.box(vcMat(0.6), INK, px + s, 0.25, pz + t, 0.2, 0.5, 0.2);
      for (const s of [-0.58, 0.58]) for (const t of [-1.14, 0, 1.14]) k.cyl(vcMat(0.8), INK, px + s, 0.862, pz + t, 0.06, 0.06, 0.08, 10);
      const c = [0xf4f0e4, 0xffc02a, 0x2a5ae0, 0xd8342a, 0x7a3aa0, 0xff7a2a, 0x1c8a4a, 0x16161a];
      for (let q = 0; q < 8; q++) k.add(new THREE.SphereGeometry(0.034, 8, 6), vcMat(0.2), c[q], px - 0.42 + ((q * 7 + i * 3) % 8) * 0.12, 0.884, pz - 0.9 + ((q * 13 + i * 5) % 11) * 0.17);
      k.cyl(vcMat(0.4), 0xc8a060, px + 0.12, 0.93, pz + 0.1, 0.018, 0.012, 1.4, 6, 0, Math.PI / 2 - 0.05);
      const r = rand(40 + i);
      for (let q = 0; q < 22; q++) for (const s of [-1, 1]) k.box(vcMat(0.7), new THREE.Color(PAINTS[Math.floor(r() * 10)]).getHex(), px + s * 0.705, 0.55 + r() * 0.2, pz - 1.1 + r() * 2.2, 0.01, 0.05 + r() * 0.05, 0.08 + r() * 0.1);
    });
    spot('dd-pool', `Pool Table ${i + 1}`, 'five dollars on the rail', px, pz - 1.75, 1.5);
  }

  // the band's corner: a low stage, the drums, two amplifiers, whoever is on tonight
  const S = STAGE;
  const [sx, sz] = [(S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2];
  f.solid(S.x0, S.x1, S.z0, S.z1, S.h, (k, ppl) => {
    k.box(vcMat(0.9), 0x241a18, sx, S.h / 2, sz, S.x1 - S.x0, S.h, S.z1 - S.z0);
    hung(k, stickers(), sx, S.h / 2, S.z0 - 0.012, S.x1 - S.x0, S.h, Math.PI, 1.8);
    hung(k, stickers(), S.x1 + 0.012, S.h / 2, sz, S.z1 - S.z0, S.h, Math.PI / 2, 1.8);
    const y = S.h;
    // drums at the back of the corner
    const [dx, dz] = [2010.75, 1046.7];
    const [shell, skin, chrome] = [0xa01c28, 0xf0ece0, 0xc8ccd0];
    k.cyl(vcMat(0.4), shell, dx + 0.2, y + 0.3, dz - 0.42, 0.29, 0.29, 0.4, 18, 0, Math.PI / 2);
    k.cyl(vcMat(0.7), skin, dx + 0.2, y + 0.3, dz - 0.625, 0.27, 0.27, 0.01, 18, 0, Math.PI / 2);
    for (const [x, z, q, r] of [[-0.05, -0.3, 0.72, 0.16], [0.42, -0.3, 0.72, 0.17], [0.72, 0.08, 0.5, 0.22], [-0.42, -0.08, 0.56, 0.18]] as const) {
      k.cyl(vcMat(0.4), shell, dx + x, y + q, dz + z, r, r, 0.24, 14);
      k.cyl(vcMat(0.7), skin, dx + x, y + q + 0.125, dz + z, r, r, 0.01, 14);
      k.cyl(vcMat(0.3, 0.8), chrome, dx + x, y + q / 2 - 0.06, dz + z, 0.015, 0.015, q - 0.12, 5);
    }
    for (const [x, z, q] of [[-0.66, -0.34, 1.02], [0.9, -0.34, 1.12]] as const) {
      k.cyl(vcMat(0.3, 0.7), 0xc8a040, dx + x, y + q, dz + z, 0.22, 0.24, 0.015, 16, 0, 0.12);
      k.cyl(vcMat(0.3, 0.8), chrome, dx + x, y + q / 2, dz + z, 0.014, 0.014, q, 5);
    }
    k.cyl(vcMat(0.6), INK, dx + 0.15, y + 0.24, dz + 0.3, 0.17, 0.17, 0.48, 12);
    for (const [x, z, tall] of [[S.x1 - 0.5, S.z1 - 0.35, 1.15], [S.x0 + 0.4, S.z0 + 0.75, 0.95]] as const) {
      k.box(vcMat(0.7), INK, x, y + tall / 2, z, 0.72, tall, 0.42);
      k.box(vcMat(0.85), 0x3a3632, x, y + tall * 0.44, z - 0.215, 0.62, tall * 0.74, 0.01);
      k.box(vcMat(0.5), 0xb8a878, x, y + tall * 0.9, z - 0.215, 0.62, tall * 0.1, 0.01);
      for (let q = 0; q < 5; q++) k.cyl(vcMat(0.4), INK, x - 0.22 + q * 0.11, y + tall * 0.9, z - 0.225, 0.014, 0.014, 0.02, 6, 0, Math.PI / 2);
    }
    // the microphone on its stand
    k.cyl(vcMat(0.3, 0.8), 0x3a3c44, 2012.1, y + 0.72, S.z0 + 0.42, 0.012, 0.012, 1.44, 5);
    k.cyl(vcMat(0.5), 0x3a3c44, 2012.1, y + 0.01, S.z0 + 0.42, 0.16, 0.16, 0.02, 12);
    k.add(new THREE.SphereGeometry(0.036, 8, 6), vcMat(0.4), 0x8a8f94, 2012.1, y + 1.47, S.z0 + 0.4);
    // a guitar and a bass, held low
    for (const [x, z, c, long] of [[2012.9, S.z0 + 0.95, 0xd8c8a0, 0.62], [2010.5, S.z0 + 0.95, 0x2a5a9a, 0.78]] as const) {
      k.box(vcMat(0.35), c, x - 0.12, y + 0.98, z - 0.2, 0.36, 0.3, 0.05, 0, 0, 0.35);
      k.box(vcMat(0.5), 0x3a2414, x + long * 0.42, y + 0.98 + long * 0.17, z - 0.2, long, 0.05, 0.035, 0, 0, 0.35);
    }
    ppl.standing.push(
      { x: 2012.1, y, z: S.z0 + 0.75, rot: Math.PI, shirt: 0x141418, hair: 0x2fb060 },
      { x: 2012.9, y, z: S.z0 + 0.98, rot: Math.PI, shirt: 0x8a1c24, hair: 0x1a1a1e },
      { x: 2010.5, y, z: S.z0 + 0.98, rot: Math.PI, shirt: 0xf2f2f2, vest: 0x141418, hair: 0xd8322c },
    );
    ppl.seated.push({ x: dx + 0.15, y: y + 0.05, z: dz + 0.3, rot: Math.PI, shirt: 0x141418 });
  });
  spot('dd-stage', 'Open Mic, Any Minute Now', 'one song, and duck', S.x0 + 1, S.z0 - 0.75, 1.5, S.x1 - 0.3);

  // the jukebox by the door
  const J = JUKEBOX;
  f.solid(J.x - 0.32, J.x + 0.32, J.z - 0.48, J.z + 0.48, 1.6, (k) => {
    k.box(vcMat(0.4), 0x3a1a14, J.x, 0.62, J.z, 0.6, 1.24, 0.92);
    k.cyl(vcMat(0.4), 0x3a1a14, J.x, 1.2, J.z, 0.46, 0.46, 0.6, 20, 0, 0, Math.PI / 2);
    for (const [r, c] of [[0.44, 0xff8a2c], [0.37, 0xd83a6a], [0.3, 0x2a1a3a]] as const) k.cyl(glowMat(), c, J.x - 0.3 - (0.5 - r) * 0.06, 1.2, J.z, r, r, 0.02, 24, 0, 0, Math.PI / 2);
    k.box(glowMat(), 0xfff0c8, J.x - 0.32, 1.14, J.z, 0.02, 0.24, 0.5);
    for (let q = 0; q < 10; q++) k.box(vcMat(0.7), q % 2 ? 0xd8322c : 0x2f7de0, J.x - 0.332, 1.22 - Math.floor(q / 5) * 0.12, J.z - 0.2 + (q % 5) * 0.1, 0.01, 0.07, 0.08);
    k.box(vcMat(0.5), 0x8a6a3a, J.x - 0.31, 0.5, J.z, 0.02, 0.5, 0.7);
    for (const s of [-0.42, 0.42]) k.box(glowMat(), 0xffc040, J.x - 0.31, 0.6, J.z + s, 0.03, 1.05, 0.05);
  });
  spot('dd-juke', 'The Jukebox', 'three songs for a dollar, none of them quiet', J.x - 0.95, J.z, 1.2);

  // shirts on the wall behind the bar
  spot('dd-merch', 'Shirts, Stickers, Insurance', 'on the wall behind the bar', bx - 2, n0 + 0.55, 1.3, bx + 2);

  booth(f, 2010.55, 1041.2, false, RED, 0xb8a890, [1]);
  f.lowTable(2015.1, 1041.4, 0xd8d0c0, INK);
  f.chair(2014.1, 1041.4, Math.PI / 2, INK, 0x3a3a3e, true);
  f.chair(2016.1, 1041.4, -Math.PI / 2, INK, 0x3a3a3e);

  const cells = [f.sheet.add(620, 380, drinkUp), f.sheet.add(300, 380, player), f.sheet.add(860, 380, devils), f.sheet.add(1500, 170, parade)] as const;
  const tee = (text: string, sub: string, bg: string, fg: string) => f.sheet.add(170, 190, (ctx, w, hh) => {
    ctx.fillStyle = bg;
    ctx.beginPath();
    for (const [x, y] of [[0.3, 0.04], [0.42, 0.1], [0.58, 0.1], [0.7, 0.04], [0.98, 0.2], [0.88, 0.4], [0.76, 0.34], [0.76, 0.98], [0.24, 0.98], [0.24, 0.34], [0.12, 0.4], [0.02, 0.2]]) ctx.lineTo(x * w, y * hh);
    ctx.fill();
    put(ctx, text, w / 2, hh * 0.42, 27, w * 0.46, fg);
    put(ctx, sub, w / 2, hh * 0.58, 17, w * 0.46, fg);
  });
  const tees = [tee('SHUT UP', 'and drink', '#141416', '#f4f2ee'), tee('DOUBLE', 'DOWN', '#8a1c24', '#f4f2ee'), tee('THE JUICE', 'do not ask', '#e8e4da', '#8a1c24')];
  const rules = f.sheet.text(420, 120, 'YOU SPILL IT, YOU LICK IT', '#141416', '#f0c02c', "'Arial Narrow', Arial, sans-serif", 'CATS EXCEPTED. CATS ENCOURAGED.');

  f.draw((k, _p, sheet) => {
    floorRect(k, planks('dd-boards', '#1c1814', ['#4a4138', '#40382f', '#544a40', '#3a332b']), w0, w1, n0, n1, 0.037, 4);
    ceilRect(k, overhead(), w0, w1, n0, n1, CY - 0.02, 2.6);
    const top = CY - 0.04;
    const [cz, cx] = [(n0 + n1) / 2, (w0 + w1) / 2];
    // west: swirls over the cartoon
    hung(k, swirls(), w0 + 0.01, (0.95 + top) / 2, cz, n1 - n0, top - 0.95, Math.PI / 2, 3);
    // north, behind the bar: stickers
    hung(k, stickers(), cx, top / 2, n0 + 0.01, w1 - w0, top, 0, 1.8);
    // south: stickers, then the boards on them
    hung(k, stickers(), cx, top / 2, n1 - 0.01, w1 - w0, top, Math.PI, 1.8);
    // east: both sides of the door
    const [d0, d1] = [DOOR.z - DOOR.half, DOOR.z + DOOR.half];
    hung(k, swirls(), w1 - 0.01, top / 2, (n0 + d0) / 2, d0 - n0, top, -Math.PI / 2, 3, 0xd0a0a0);
    hung(k, stickers(), w1 - 0.01, top / 2, (d1 + n1) / 2, n1 - d1, top, -Math.PI / 2, 1.8);
    hung(k, stickers(), w1 - 0.01, (DOOR.h + 0.14 + top) / 2, DOOR.z, d1 - d0, top - DOOR.h - 0.14, -Math.PI / 2, 1.8);
    // the cartoon along the foot of the west wall and the south one
    sheet.quad(k, cells[3], w0 + 0.03, 0.48, cz, n1 - n0, 0.96, Math.PI / 2, 0xffffff, true);
    sheet.quad(k, cells[3], cx, 0.48, n1 - 0.03, w1 - w0, 0.96, Math.PI, 0xffffff, true);
    // SHUT UP and DRINK, the player, the devils
    sheet.quad(k, cells[0], 2015.5, 2.02, n1 - 0.05, 3.1, 1.9, Math.PI, 0xb8b4b0);
    sheet.quad(k, cells[1], 2012.8, 2.02, n1 - 0.05, 1.5, 1.9, Math.PI, 0xa89c98);
    sheet.quad(k, cells[2], w0 + 0.05, 2.14, 1044.6, 4.6, 2.06, Math.PI / 2, 0xa89890);
    sheet.quad(k, rules, w1 - 0.05, 2.75, 1042.5, 1.5, 0.43, -Math.PI / 2, 0xb0aca4);
    for (const [i, x] of [2010.9, 2011.9, 2012.9, 2013.9, 2014.9, 2015.9].entries()) sheet.quad(k, tees[i % 3], x, 2.35, n0 + 0.06, 0.84, 0.94, 0, 0xc8c4bc);
    k.box(vcMat(0.7), 0x2a201a, bx, 0.94, n0 + 0.16, 6.2, 0.05, 0.3);
    const r = rand(77);
    for (let i = 0; i < 26; i++) k.box(vcMat(0.7), new THREE.Color(PAINTS[Math.floor(r() * 10)]).getHex(), bx - 2.9 + i * 0.23, 1.02, n0 + 0.17, 0.15, 0.1 + r() * 0.08, 0.2);
    // over the bar: a lid of black boards, screens, bottles down its middle, red bulbs
    k.box(vcMat(0.7), INK, bx, 2.98, bz, bw - 0.4, 0.1, 1.5);
    for (const s of [-2.6, 2.6]) k.box(vcMat(0.6), INK, bx + s, (3.03 + CY) / 2, bz, 0.1, CY - 3.03, 0.1);
    for (const [u, q] of [[-1.7, 1], [1.7, 3]] as const) for (const [d, ry] of [[0.72, 0], [-0.72, Math.PI]] as const) screen(k, bx + u, 2.58, bz + d, 1.15, ry, q + (ry ? 1 : 0));
    for (const ry of [0, Math.PI]) bottles(k, bx, 1.22, bz + (ry ? -0.12 : 0.12), 2.6, 2, ry, 0xffa060, ry ? 5 : 9);
    for (let u = -2.5; u <= 2.6; u += 1.25) for (const d of [1.3, -1.3]) pendant(k, bx + u, 2.36, bz + d, CY, 0.11, 0xff5a3a, 0x2a0e0e);
    for (const [i, [px, pz]] of POOL.entries()) for (const t of [-0.6, 0.6]) pendant(k, px, 2.05, pz + t, CY, 0.2, 0xffd890, i ? 0x1c5a3a : 0x8a1c24);
    // stage lights on a bar, and what they throw
    k.box(vcMat(0.5), INK, sx, CY - 0.3, S.z0 + 0.1, S.x1 - S.x0, 0.05, 0.05);
    for (const [i, c] of [0xff2a3a, 0x3a5aff, 0xff2a3a, 0xc8ff3a].entries()) {
      const x = S.x0 + 0.45 + i * 0.88;
      k.cyl(vcMat(0.4), 0x2a2c30, x, CY - 0.44, S.z0 + 0.2, 0.09, 0.11, 0.24, 10, 0, -0.5);
      k.cyl(glowMat(), c, x, CY - 0.55, S.z0 + 0.27, 0.085, 0.085, 0.02, 10, 0, -0.5);
    }
    // red bulbs on a wire round the room
    for (let x = w0 + 0.6; x < w1; x += 0.95) for (const z of [n0 + 0.34, n1 - 0.34]) k.cyl(glowMat(), x % 2 < 1 ? 0xff4a3a : 0xffb050, x, CY - 0.14, z, 0.04, 0.04, 0.1, 6);
    for (let z = n0 + 0.9; z < n1; z += 0.95) for (const x of [w0 + 0.34, w1 - 0.34]) k.cyl(glowMat(), z % 2 < 1 ? 0xff4a3a : 0x8a5aff, x, CY - 0.14, z, 0.04, 0.04, 0.1, 6);
  });
  f.finish('double-down', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: DOOR.z, width: DOOR.half * 2 }]));
}
