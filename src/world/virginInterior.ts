import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { Kit, glassMat, glowMat, vcMat } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { ceilRect, drumPendant, floorRect, gateOf, pottedPalm, pottedTree } from './walkinKit';
import { mat } from './props';
import { CASINO, DOOR, KITCHEN, LOBBY, PASSAGE, TO_CASINO, TO_KITCHEN, atDoor } from '../realMap/virginFacts.ts';
import './virginCatalogs';

/*
 * Virgin Hotels Las Vegas inside, made for the true-size map from pictures of its present rooms: a lobby of pale stone laid crazy under a ceiling of faceted
 * wood, with the desk, a coffee shop full of books and sofas; the casino behind it, a violet carpet with rust-red waves under a ceiling of dark triangles,
 * round a bar that stands under a wooden tree; the sports bar on its east wall, the Thai kitchen on its north one; and The Kitchen behind white brick arches.
 * World metres, and where the rooms are is said in realMap/virginFacts.ts.
 */
const CREAM = 0xf0e8da;
const OAK = 0xb98a54;
const WALNUT = 0x5a3a24;
const RED = 0xc2221f;
const NAVY = 0x22365e;
const BRASS = 0xc9a050;
const VIOLET = 0x7a3cc8;
const RUST = 0xa23a1e;
const CY = 6.3;
const BAR: BarLook = { top: 0x2a1c14, front: 0x8a5c34, trim: BRASS, stool: NAVY, glow: 0xffc070, bartender: [0x17181c, 0x7a1518] };

const stoneFloor = (): THREE.MeshStandardMaterial =>
  carpet('virgin-stone', '#b9a98f', (ctx, S, wrap) => {
    let s = 41;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    const n = 6;
    const dots = Array.from({ length: n * n }, () => [r() * 0.5 - 0.25, r() * 0.5 - 0.25]);
    const at = (i: number, j: number): [number, number] => {
      const [dx, dy] = dots[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
      return [((i + dx) * S) / n, ((j + dy) * S) / n];
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const four = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const [mx, my] = [0, 1].map((c) => four.reduce((a, p) => a + p[c], 0) / 4);
      wrap(mx, my, S / n, (x, y) => {
        ctx.fillStyle = ['#e6dccb', '#ddd0bb', '#ece4d6', '#d5c7b0', '#e2d7c4'][(i * 3 + j * 7) % 5];
        ctx.beginPath();
        four.forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](x + (p[0] - mx) * 0.95, y + (p[1] - my) * 0.95));
        ctx.fill();
      });
    }
  });

const casinoCarpet = (): THREE.MeshStandardMaterial =>
  carpet('virgin-floor', '#2c1224', (ctx, S, wrap) => {
    // a weave of short bars that turn at every patch, magenta and plum, and a pale crack through it here and there
    const c = ['#8a1f52', '#6a1c5c', '#a02a58', '#4a1a4e', '#b0385a'];
    const n = 8;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) wrap(((i + 0.5) * S) / n, ((j + 0.5) * S) / n, S / n, (x, y) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate([0.62, -0.62, 1.35, -1.1][(i * 3 + j * 5 + ((i * j) % 3)) % 4]);
      for (let k = -3; k <= 3; k++) {
        ctx.fillStyle = c[(i + j * 2 + k + 9) % 5];
        ctx.fillRect(-30 + ((k * 7) % 9), k * 9 - 2.6, 58, 5.2);
      }
      ctx.restore();
    });
    ctx.strokeStyle = 'rgba(240,190,170,0.5)';
    ctx.lineWidth = 1.6;
    for (const [x0, y0, turn] of [[0, 120, 1], [0, 392, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let i = 1; i <= 16; i++) ctx.lineTo((i * S) / 16, y0 + (i === 16 ? 0 : (((i * 37) % 11) - 5) * 6 * turn));
      ctx.stroke();
    }
  });

const brick = (): THREE.MeshStandardMaterial =>
  carpet('virgin-brick', '#cfc8bb', (ctx, S) => {
    for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) {
      const [w, h] = [S / 8, S / 16];
      ctx.fillStyle = ['#f3efe7', '#ece7dd', '#f7f4ee', '#e6e0d4'][(i * 5 + j * 3 + 20) % 4];
      ctx.fillRect(i * w + (j % 2 ? w / 2 : 0) + 1.5, j * h + 1.5, w - 3, h - 3);
    }
  });

/** A triangle of beams under a flat ceiling, over and over: three directions of dark slats, a thin line of light along one of them. */
function triangles(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, step: number, wood: number, glow: number): void {
  const beam = (ax: number, az: number, cx: number, cz: number, lit: boolean): void => {
    // clipped to the room
    let [t0, t1] = [0, 1];
    const [dx, dz] = [cx - ax, cz - az];
    for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dz, az - z0], [dz, z1 - az]]) {
      if (Math.abs(p) < 1e-6) {
        if (q < 0) return;
      } else if (p < 0) t0 = Math.max(t0, q / p);
      else t1 = Math.min(t1, q / p);
    }
    if (t1 - t0 < 0.02) return;
    const [px, pz, qx, qz] = [ax + dx * t0, az + dz * t0, ax + dx * t1, az + dz * t1];
    const len = Math.hypot(qx - px, qz - pz);
    const ry = -Math.atan2(qz - pz, qx - px);
    k.box(vcMat(0.6), wood, (px + qx) / 2, y - 0.17, (pz + qz) / 2, len, 0.34, 0.16, ry);
    if (lit) k.box(glowMat(), glow, (px + qx) / 2, y - 0.355, (pz + qz) / 2, len, 0.03, 0.05, ry);
  };
  const h = step * 0.866;
  for (let z = z0 + h / 2; z < z1; z += h) beam(x0, z, x1, z, false);
  const over = (z1 - z0) / Math.sqrt(3);
  for (let x = x0 - over; x < x1 + over; x += step) {
    beam(x, z0, x + over, z1, true);
    beam(x, z0, x - over, z1, false);
  }
}

/** A dining table for two with a cloth of its own colour, a glass and a plate; a guest at one side now and then, the other chair free. */
function table(f: Fitout, x: number, z: number, cloth: number, chair: number, guest: boolean, alongZ = false): void {
  const [ux, uz] = alongZ ? [0, 1] : [1, 0];
  f.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0.76, (k) => {
    k.box(vcMat(0.7), cloth, x, 0.74, z, 0.84, 0.04, 0.84);
    k.cyl(vcMat(0.4, 0.6), 0x2a2620, x, 0.37, z, 0.05, 0.05, 0.72, 8);
    k.cyl(vcMat(0.4, 0.6), 0x2a2620, x, 0.03, z, 0.26, 0.28, 0.04, 12);
    for (const s of [-1, 1]) k.cyl(vcMat(0.3), 0xf6f2ea, x + ux * s * 0.24, 0.77, z + uz * s * 0.24, 0.12, 0.1, 0.02, 12);
    k.cyl(glowMat(), 0xffcf8a, x + uz * 0.16, 0.81, z + ux * 0.16, 0.035, 0.03, 0.1, 6);
  });
  for (const s of [-1, 1]) f.chair(x + ux * s * 0.92, z + uz * s * 0.92, alongZ ? (s > 0 ? Math.PI : 0) : -s * Math.PI / 2, chair, 0x2a2620, guest && s < 0);
}

/** A globe lamp on its cord. */
function globe(k: Kit, x: number, y: number, z: number, r: number, top: number): void {
  k.add(new THREE.SphereGeometry(r, 12, 8), glowMat(), 0xffe2b4, x, y, z);
  k.cyl(vcMat(0.3, 0.8), BRASS, x, y + r + 0.03, z, 0.05, 0.05, 0.08, 8);
  k.cyl(vcMat(0.6), 0x2a2620, x, (y + r + top) / 2, z, 0.012, 0.012, top - y - r, 4);
}

// ---------------------------------------------------------------- the lobby

export function buildVirginLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  const f = new Fitout(b, 'Virgin Hotels', [1024, 1024]);
  // the two ends of the wall to the casino that the casino's own wall does not reach, and the wall over the passage
  const wall = mat(0xe8dfd0, 0.8);
  b.box((x0 + CASINO.x0 + 0.5) / 2, 0, z0 + 0.2, CASINO.x0 + 0.5 - x0, h, 0.4, wall, true);
  f.desk(x0 + 1.95, 660, Math.PI / 2, 10, { body: WALNUT, top: 0xd8c8b0, line: 0xffc070, back: 0x8a5c34, shirt: 0x17181c, vest: 0x7a1518 }, { text: 'VIRGIN HOTELS', sub: 'CHECK IN  •  CHECK OUT  •  STAY A WHILE', fg: '#fff3e0', bg: '#7a1518', family: 'Arial, sans-serif' });
  f.food(1688.4, z1 - 0.5, Math.PI, 6.4, 4.2, 0x2f5a52, { text: 'FUNNY LIBRARY', fg: '#fff3e0', bg: '#23463f', sub: 'COFFEE  •  BOOKS  •  QUIET LAUGHING' }, 'vg-coffee', 'Funny Library Coffee Shop', 'a latte, a croissant, a joke book', 0xffe0b0, [0xb9702f, 0xf0d8a8], { shirt: 0xf4efe6, vest: 0x2f5a52 });
  // the library: a wall of shelves beside the counter
  const [sx0, sx1] = [1692.4, 1699.6];
  f.solid(sx0, sx1, z1 - 0.86, z1 - 0.4, 3.6, (k) => {
    k.box(vcMat(0.6), WALNUT, (sx0 + sx1) / 2, 1.8, z1 - 0.44, sx1 - sx0, 3.6, 0.06);
    for (let i = 0; i <= 6; i++) k.box(vcMat(0.6), WALNUT, sx0 + ((sx1 - sx0) * i) / 6, 1.8, z1 - 0.63, 0.06, 3.6, 0.42);
    for (let j = 0; j <= 8; j++) k.box(vcMat(0.6), WALNUT, (sx0 + sx1) / 2, 0.06 + j * 0.44, z1 - 0.63, sx1 - sx0, 0.05, 0.42);
    const spines = [0xc2221f, 0xf0c040, 0x2f5a8a, 0xf4efe6, 0x3a7a52, 0xd8742c, 0x5a2a6a, 0x1c1c22];
    let n = 0;
    for (let j = 0; j < 8; j++) for (let x = sx0 + 0.1; x < sx1 - 0.3; ) {
      const w = 0.07 + ((n * 37) % 9) * 0.012;
      const tall = 0.24 + ((n * 53) % 7) * 0.02;
      if ((n * 29) % 11 > 1) k.box(vcMat(0.8), spines[(n * 5 + j) % 8], x + w / 2, 0.09 + j * 0.44 + tall / 2, z1 - 0.68, w - 0.012, tall, 0.24);
      x += w;
      n++;
    }
  });
  // two rounds of sofas on rugs, plants between them
  for (const [i, [x, z]] of ([[1692, 663.4], [1692, 655.6]] as const).entries()) {
    f.sofa(x - 2.1, z, Math.PI / 2, 2.6, NAVY, BRASS, i ? [] : [0.5]);
    f.sofa(x + 2.1, z, -Math.PI / 2, 2.6, i ? 0xb5532c : 0xd8c8b0, BRASS, i ? [-0.6] : []);
    f.lowTable(x, z - 0.6, 0xd8c8b0, BRASS);
    f.lowTable(x, z + 0.6, 0xd8c8b0, BRASS);
  }
  const plants: [number, number, number][] = [[1689.2, 659.4, 2.2], [1694.8, 659.4, 2.4], [1708, 651, 2.8], [1708, 672.4, 2.6], [1682.2, 651, 2.8], [1682.2, 668, 2.4]];
  for (const [x, z, t] of plants) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, (k) => (t > 2.5 ? pottedTree(k, x, z, t, 0xe8dfd0) : pottedPalm(k, x, z, t, 0x8a5c34)));
  // the wall of tiles east of the casino's opening, and its plain name
  const arrow = f.sheet.text(512, 96, 'CASINO', '#fff3e0', '#7a1518', 'Arial, sans-serif', 'THE KITCHEN  •  MONEY, BABY!  •  NIGHT + MARKET');
  const pools = f.sheet.text(512, 96, 'THE POOLS', '#fff3e0', '#23463f', 'Arial, sans-serif', 'ROUND THE BUILDING, FROM THE WEST SIDE');
  f.draw((k, _p, sheet) => {
    floorRect(k, casinoCarpet(), TO_CASINO.x - TO_CASINO.half + 0.4, TO_CASINO.x + TO_CASINO.half - 0.4, z0, z0 + 3.4, 0.036, 5.4);
    k.box(vcMat(0.4), RED, TO_CASINO.x, 5, z0 + 0.62, 9.4, 1.7, 0.06);
    sheet.quad(k, arrow, TO_CASINO.x, 5, z0 + 0.66, 6.4, 1.2, 0);
    sheet.quad(k, pools, x1 - 0.42, 3, 662, 4.2, 0.79, -Math.PI / 2);
    // the red tiles go on inside
    for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) k.box(vcMat(0.3), [0xa51618, 0xc2221f, 0xd23a34, 0x8c1214][(i * 7 + j * 5) % 4], x1 - 0.42, 0.3 + j * 0.62, 665.6 + i * 0.62, 0.03, 0.58, 0.58);
    // the ceiling: facets of wood that hang point down, a lamp at the point of every fourth
    ceilRect(k, vcMat(0.8), x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4, h - 0.03, 4, 0x6a4a2e);
    const s = 2.9;
    let q = 0;
    for (let x = x0 + 2; x < x1 - 1; x += s) for (let z = z0 + 2; z < z1 - 1; z += s) {
      const g = new THREE.ConeGeometry(s * 0.7, 0.75, 4, 1, true);
      g.rotateY(Math.PI / 4);
      g.rotateX(Math.PI);
      k.add(g, vcMat(0.6), [OAK, 0xa97a48, 0xc79a62, 0x9a6c3e][(q * 7) % 4], x, h - 0.42, z);
      if (q++ % 4 === 0) k.cyl(glowMat(), 0xffe0b0, x, h - 0.82, z, 0.09, 0.02, 0.1, 8);
    }
    drumPendant(k, 1703, 5.1, 662, 1.5, 0.9, 0xffe6c0, BRASS, h - 0.1);
    for (const [x, z, y, r] of [[1692, 663.4, 4.6, 0.34], [1691, 662.6, 5.1, 0.24], [1693, 664.2, 4.9, 0.28], [1692, 655.6, 4.6, 0.34], [1693, 654.8, 5.1, 0.24], [1691, 656.4, 4.9, 0.28]] as const) globe(k, x, y, z, r, h - 0.1);
    // green that hangs from a white shelf over the desk
    k.box(vcMat(0.7), 0xf6f2ea, x0 + 1.4, 4.3, 660, 1.9, 0.5, 10.6);
    for (let i = 0; i < 46; i++) {
      const z = 654.9 + i * 0.226;
      const len = 0.35 + ((i * 37) % 13) * 0.07;
      k.box(vcMat(0.9), [0x3a6a34, 0x4f8040, 0x2f5a2e][i % 3], x0 + 2.3 + (i % 2) * 0.07, 4.15 - len / 2, z, 0.07, len, 0.12, (i * 1.3) % 1);
      k.add(new THREE.IcosahedronGeometry(0.17, 0), vcMat(0.9), [0x4f8040, 0x3a6a34, 0x5c9048][(i * 5) % 3], x0 + 2.26, 4.6, z);
    }
  });
  f.finish('virgin-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: (PASSAGE.x0 + PASSAGE.x1) / 2, width: 4.4 }, { side: 'north', at: TO_CASINO.x, width: 8 }]));
}

// ---------------------------------------------------------------- the casino

export function buildVirginCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, 'Virgin Hotels', [1024, 1024]);
  const [bx, bz] = [1723, 623.4];
  f.bar(bx, bz, 8.4, 0, BAR, 'vg-bar', 'The Center Bar (Virgin Hotels)', 'a red eye, bar nuts, the good stool', 63);
  // the wooden tree over it: a trunk of staves that opens into a crown, screens round the trunk, rings of light under the crown
  f.draw((k) => {
    const [n, foot, top] = [28, 2.7, CY - 0.06];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = i % 2 ? 0xa9784a : 0x8a5c34;
      const pts = [[0.75, foot], [0.85, 4], [1.5, 4.9], [2.7, 5.6], [4.3, top]];
      for (let j = 1; j < pts.length; j++) {
        const [[r0, y0], [r1, y1]] = [pts[j - 1], pts[j]];
        const len = Math.hypot(r1 - r0, y1 - y0);
        const g = new THREE.BoxGeometry(0.1, len + 0.04, 0.16 + r1 * 0.05);
        g.rotateZ(-Math.atan2(r1 - r0, y1 - y0));
        g.rotateY(-a);
        k.add(g, vcMat(0.55), c, bx + (Math.cos(a) * (r0 + r1)) / 2, (y0 + y1) / 2, bz + (Math.sin(a) * (r0 + r1)) / 2);
      }
    }
    k.cyl(vcMat(0.7), 0x3a2416, bx, (foot + 4.4) / 2, bz, 0.7, 0.7, 4.4 - foot, 16);
    for (const [r, y] of [[4.4, top - 0.12], [2.9, 5.5]] as const) {
      const ring = new THREE.TorusGeometry(r, 0.06, 5, 48);
      ring.rotateX(Math.PI / 2);
      k.add(ring, glowMat(), 0xffcf90, bx, y, bz);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.box(vcMat(0.4), 0x101014, bx + Math.cos(a) * 1.5, 3.5, bz + Math.sin(a) * 1.5, 0.08, 0.86, 1.46, -a);
      k.box(glowMat(), [0x3a78c8, 0x2f8a4a, 0xc8562c][i % 3], bx + Math.cos(a) * 1.55, 3.5, bz + Math.sin(a) * 1.55, 0.02, 0.76, 1.36, -a);
      k.box(glowMat(), 0xf4f0e0, bx + Math.cos(a) * 1.57, 3.22, bz + Math.sin(a) * 1.57, 0.02, 0.1, 1.2, -a);
    }
  });
  f.food(1737.4, z0 + 0.62, 0, 8.4, 4.4, 0xd8742c, { text: 'NIGHT + MARKET', fg: '#fff3e0', bg: '#c2451c', sub: 'THAI STREET FOOD  •  STICKY  •  LOUD' }, 'vg-thai', 'Night + Market', 'party wings, noodles, one bad idea', 0xffc890, [0xd8562a, 0xf0c060], { shirt: 0xf0c040, vest: 0xc2451c });
  f.food(x1 - 0.62, 640.6, -Math.PI / 2, 8.4, 4.4, 0x1c1c22, { text: 'MONEY, BABY!', fg: '#8dffa0', bg: '#101a14', sub: 'BURGERS  •  BUCKETS  •  EVERY GAME' }, 'vg-money', 'Money, Baby!', 'nachos, sliders, a bucket of five', 0xa8ffb8, [0xd8882a, 0xf2e2c0], { shirt: 0x17181c, vest: 0x1fae3c });
  // tables before both counters
  for (const [i, [x, z]] of ([[1733.6, 604.6], [1737.4, 605.8], [1741.2, 604.6], [1745, 605.8]] as const).entries()) table(f, x, z, [0xf0c040, 0x3a9a8a][i % 2], 0xd8742c, i % 3 !== 1);
  for (const [i, [x, z]] of ([[1744.4, 637.2], [1743.2, 640.8], [1744.4, 644.4]] as const).entries()) table(f, x, z, 0x2a2620, 0x7a1518, i % 2 === 0, true);
  const art = f.sheet.add(512, 256, (ctx, w, hh) => {
    ctx.fillStyle = '#2a0f3c';
    ctx.fillRect(0, 0, w, hh);
    const c = ['#c2221f', '#f0c040', '#d8742c', '#3a9a8a', '#a02468', '#f4efe6'];
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = c[(i * 5) % 6];
      ctx.beginPath();
      const [x, y] = [(i * 83) % w, (i * 47) % hh];
      ctx.arc(x, y, 26 + ((i * 13) % 5) * 9, (i % 4) * 1.57, (i % 4) * 1.57 + Math.PI);
      ctx.fill();
    }
  });

  buildCasinoFloor(b, {
    id: 'virgin',
    casinoName: 'Virgin Hotels',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'west', at: TO_KITCHEN.z, width: TO_KITCHEN.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      ceil: 0x1c1026,
      trim: BRASS,
      cove: 0xb060ff,
      wainscot: WALNUT,
      upperWall: 0x5a1a34,
      seat: 0xb5402c,
      slotThemes: [4, 1, 7, 3, 5],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.9,
      wallFixtures: [
        { kind: 'sportsbook', side: 'east', u: 622, w: 14 },
        { kind: 'cage', side: 'north', u: 1711, w: 9 },
        { kind: 'atm', side: 'north', u: 1719.6 },
      ],
      paths: [[1700.6, 1705.4, z0 + 1, z1 - 0.6], [x0 + 0.6, x1 - 8, 630.2, 634.8]],
      keepOut: [[bx - 6.6, bx + 6.6, bz - 6.4, bz + 6.8], [1731, 1747.6, z0, 608.2], [1741, x1, 634.8, 646.8], [x0, 1698.4, 622, 643]],
    },
    carpet: ['#3b1550', '#a02468', '#c2452c'],
    wall: 0x5a2a3a,
    ceiling: 0x2a1c34,
    light: 0xffc8a0,
    slots: { accent: '#ff5a3c', topper: 0xff5a3c, rows: [
      { x: 1734.6, z: 612.6, count: 6, along: 'x', facing: Math.PI },
      { x: 1734.6, z: 613.7, count: 6, along: 'x', facing: 0 },
    ] },
    slotLabel: 'Virgin Hotels Slots',
    tables: [
      { game: 'blackjack', x: 1712.4, z: 638.6, label: 'Virgin Hotels Blackjack' },
      { game: 'blackjack', x: 1718, z: 638.6, label: 'Virgin Hotels Blackjack' },
      { game: 'roulette', x: 1723.8, z: 638.6, label: 'Virgin Hotels Roulette' },
      { game: 'craps', x: 1730.2, z: 638.8, label: 'Virgin Hotels Craps' },
      { game: 'blackjack', x: 1712.4, z: 643.8, label: 'Virgin Hotels Blackjack' },
      { game: 'roulette', x: 1718, z: 643.8, label: 'Virgin Hotels Roulette' },
      { game: 'blackjack', x: 1723.8, z: 643.8, label: 'Virgin Hotels Blackjack (High Limit)', vipOnly: true },
    ],
    felt: 0x7a1518,
    guard: { kick: atDoor(0, 1.9) as [number, number] },
    pickups: [{ x: bx - 3.2, y: 1.35, z: bz + 2.8, amount: 5, label: 'Center Bar Pack' }],
    tourists: [
      { pts: [[1703, 646], [1703, 632.4], [1735, 632.4], [1703, 632.4]], prop: 'yard-drink' },
      { pts: [[1702, 603], [1702, 645]], prop: 'cig' },
      { pts: [[1704.4, 646], [1704.4, 612]], prop: 'bag' },
    ],
  });

  const kitchen = f.sheet.text(512, 96, 'THE KITCHEN', '#2a2620', '#f3efe7', 'Georgia, "Times New Roman", serif', 'AT COMMONS CLUB');
  f.draw((k, _p, sheet) => {
    floorRect(k, casinoCarpet(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 5.4);
    // (over the tiles that every casino floor hangs)
    ceilRect(k, vcMat(0.95), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, CY - 0.14, 4, 0x4a2a30);
    for (let x = x0 + 4; x < x1 - 2; x += 4.6) for (let z = z0 + 3; z < z1 - 2; z += 7.97) k.cyl(glowMat(), 0xffdcb4, x, CY - 0.16, z, 0.17, 0.17, 0.03, 12);
    triangles(k, x0 + 0.7, x1 - 0.7, z0 + 0.7, z1 - 0.7, CY - 0.14, 4.6, 0x6a4244, VIOLET);
    // the aisles are edged in rust
    for (const x of [1700.3, 1705.7]) for (const [p, q] of [[z0 + 0.7, 629.9], [635.1, z1 - 0.7]]) floorRect(k, vcMat(0.95), x - 0.3, x + 0.3, p, q, 0.04, 4, RUST);
    for (const z of [629.9, 635.1]) for (const [p, q] of [[x0 + 0.7, 1700.6], [1705.4, 1740.6]]) floorRect(k, vcMat(0.95), p, q, z - 0.3, z + 0.3, 0.041, 4, RUST);
    // The Kitchen's front: white brick round the way in, an arch with light behind it on either side
    const wx = x0 + 0.64;
    for (const s of [-1, 1]) {
      const z = TO_KITCHEN.z + s * (TO_KITCHEN.half + 2.7);
      const pane = new THREE.PlaneGeometry(5.4, 5.6);
      pane.rotateY(Math.PI / 2);
      k.add(pane, brick(), 0xffffff, wx, 2.8, z);
      for (const [r, m, c, d] of [[1.25, vcMat(0.5), WALNUT, 0.02], [1.1, glowMat(), 0xffdca8, 0.04]] as const) {
        const a = new THREE.CircleGeometry(r, 24, 0, Math.PI);
        a.rotateY(Math.PI / 2);
        k.add(a, m, c, wx + d, 2.2, z);
        k.box(m, c, wx + d - 0.01, 1.3, z, 0.02, 1.8, r * 2);
      }
      for (const u of [-0.55, 0, 0.55]) k.box(vcMat(0.5), WALNUT, wx + 0.05, 1.85, z + u, 0.04, 2.9, 0.06);
      k.box(vcMat(0.5), WALNUT, wx + 0.05, 2.2, z, 0.04, 0.07, 2.3);
      k.box(vcMat(0.6), WALNUT, wx + 0.16, 0.3, z, 0.34, 0.6, 3.2);
      for (let i = 0; i < 9; i++) k.add(new THREE.IcosahedronGeometry(0.2, 0), vcMat(0.9), [0x3a6a34, 0x4f8040, 0x5c9048][i % 3], wx + 0.18, 0.72 + (i % 3) * 0.09, z - 1.4 + i * 0.35);
    }
    const lintel = new THREE.PlaneGeometry(8.2, 1.4);
    lintel.rotateY(Math.PI / 2);
    k.add(lintel, brick(), 0xffffff, wx, 4.9, TO_KITCHEN.z);
    sheet.quad(k, kitchen, wx + 0.05, 4.86, TO_KITCHEN.z, 5.4, 1.01, Math.PI / 2);
    for (const z of [610, 616]) sheet.quad(k, art, wx + 0.1, 3.2, z, 5, 2.5, Math.PI / 2);
    for (const [x, z] of [[1697.6, 602], [1748.4, 602.4], [1748.4, 647.2]] as const) pottedPalm(k, x, z, 2.8, WALNUT);
  });
  f.finish('virgin', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_CASINO.x, width: 8 }, { side: 'west', at: TO_KITCHEN.z, width: 8 }]));
}

// ---------------------------------------------------------------- The Kitchen

export function buildVirginKitchen(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = KITCHEN;
  const f = new Fitout(b, 'Virgin Hotels', [1024, 512]);
  f.food(x0 + 0.5, TO_KITCHEN.z, Math.PI / 2, 9, 4.2, WALNUT, { text: 'THE KITCHEN', fg: '#2a2620', bg: '#f3efe7', family: 'Georgia, "Times New Roman", serif', sub: 'TROUT  •  CHICKEN  •  EGGS ALL DAY' }, 'vg-kitchen', 'The Kitchen at Commons Club', 'a whole trout, half a chicken, eggs all day', 0xffe0b0, [0xc8843c, 0xe8d8b0], { shirt: 0xf4efe6, vest: 0x23463f });
  f.bar(1682, 623.6, 9, 2.2, { ...BAR, stool: 0xb5532c }, 'vg-commons', 'Commons Club Bar', 'a spritz, a flight of four', 29);
  let i = 0;
  const rows = [[629, 1674.4], [629, 1679.4], [629, 1684.4], [629, 1689.4], ...[637.2, 641.6].flatMap((z) => [1673.4, 1677.8, 1682.2, 1686.6, 1691].map((x) => [z, x]))];
  for (const [z, x] of rows) table(f, x, z, 0xf6f2ea, [0x2f5a52, 0xb5532c][i % 2], i++ % 3 !== 1);
  for (const [x, z] of [[1671, 643.4], [1693.6, 643.4], [1693.6, 621.8], [1671.2, 621.8]] as const) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, (k) => pottedTree(k, x, z, 2.6, 0xe8dfd0));
  f.draw((k) => {
    // white brick up the walls, a dark rail over the banquette side, globes in two rows
    for (const [x, z, w, ry] of [[(x0 + x1) / 2, z0 + 0.43, x1 - x0 - 0.8, 0], [(x0 + x1) / 2, z1 - 0.43, x1 - x0 - 0.8, Math.PI]] as const) {
      const p = new THREE.PlaneGeometry(w, h - 0.4);
      const uv = p.getAttribute('uv') as THREE.BufferAttribute;
      for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * (w / 5.4), uv.getY(q));
      p.rotateY(ry);
      k.add(p, brick(), 0xffffff, x, h / 2, z);
    }
    for (const [z, x] of rows) globe(k, x, 2.7, z, 0.2, h - 0.1);
    for (let x = x0 + 2; x < x1; x += 3.4) k.box(vcMat(0.6), WALNUT, x, h - 0.2, (z0 + z1) / 2, 0.24, 0.34, z1 - z0 - 0.8);
    for (let q = 0; q < 5; q++) k.box(vcMat(0.9), q % 2 ? 0x4f8040 : 0x3a6a34, 1678 + q * 2, h - 0.75, 623.6, 1.7, 0.5, 0.5, q * 0.2);
    k.box(glassMat(), 0xffffff, 1682, 3.4, 623.6, 8.6, 0.04, 0.5);
    k.box(vcMat(0.3, 0.8), BRASS, 1682, 3.36, 623.6, 8.8, 0.05, 0.6);
    for (const s of [-4, 4]) k.box(vcMat(0.3, 0.8), BRASS, 1682 + s, (3.4 + h) / 2, 623.6, 0.04, h - 3.4, 0.04);
    for (let q = 0; q < 22; q++) k.cyl(vcMat(0.3), [0x2f5a2e, 0x8a5c34, 0xc8a050, 0x7a1518][q % 4], 1678 + q * 0.38, 3.56, 623.6, 0.045, 0.06, 0.28, 7);
  });
  f.finish('virgin-kitchen', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_KITCHEN.z, width: 8 }]));
}

// ---------------------------------------------------------------- the way in

/** The short passage from the doors: they stand askew to the rooms, so its two walls end at the slant. */
export function buildVirginDoors(b: WorldBuilder): void {
  const { x0, x1, z0, h } = PASSAGE;
  const line = (x: number): number => DOOR.z - ((x - DOOR.x) * DOOR.out[0]) / DOOR.out[1];
  const wall = mat(0xb5703a, 0.85);
  for (const [x, s] of [[x0, -1], [x1, 1]] as const) b.box(x + s * 0.12, 0, (z0 + line(x)) / 2, 0.24, h, line(x) - z0, wall, true);
  const flat = (y: number, m: THREE.Material, up: boolean): void => {
    const g = new THREE.BufferGeometry();
    const p = [[x0, y, z0], [x1, y, z0], [x1, y, line(x1)], [x0, y, line(x0)]];
    const order = up ? [0, 3, 2, 0, 2, 1] : [0, 2, 3, 0, 1, 2];
    g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => p[i]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => [p[i][0] / 4, p[i][2] / 4]), 2));
    g.computeVertexNormals();
    b.add(new THREE.Mesh(g, m));
  };
  flat(0.026, mat(0xddd0bb, 0.8), true);
  flat(h, mat(0xf0e8da, 0.8, 0, { emissive: 0xffe8c8, emissiveIntensity: 0.35 }), false);
  // oak staves down both walls
  const k = new Kit();
  for (const [x, s] of [[x0, 1], [x1, -1]] as const) for (let z = z0 + 0.2; z < line(x) - 0.2; z += 0.3) k.box(vcMat(0.6), [OAK, 0xa97a48, 0xc79a62][Math.round(z / 0.3) % 3], x + s * 0.03, h / 2, z, 0.06, h - 0.02, 0.2);
  k.flush(b.root);
  b.zone('Virgin Hotels Las Vegas Lobby • Doors', x0, x1, z0, line(x0));
}
export const VIRGIN_LOBBY_LOOK = { floor: stoneFloor, wall: 0xe8dfd0, ceiling: 0x8a6a48, lamp: 0xffe0b0 };
/** Oak boards, four to a metre. */
const boards = (): THREE.MeshStandardMaterial =>
  carpet('virgin-oak', '#7a5434', (ctx, S) => {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 2; i++) {
      const [w, h2] = [S / 2, S / 16];
      const x = i * w + ((j * 5) % 4) * (S / 8);
      ctx.fillStyle = ['#a87a4c', '#9a6c40', '#b48656', '#8f6238'][(i * 3 + j * 5) % 4];
      for (const dx of [0, -S]) ctx.fillRect(x + dx + 1, j * h2 + 1, w - 2, h2 - 2);
      ctx.fillStyle = 'rgba(70,40,18,0.25)';
      for (const dx of [0, -S]) for (let q = 0; q < 3; q++) ctx.fillRect(x + dx + 6, j * h2 + 7 + q * 8, w - 12, 1.2);
    }
  });
export const VIRGIN_KITCHEN_LOOK = { floor: boards, wall: CREAM, ceiling: 0xf0e8da, lamp: 0xffe0b0 };
