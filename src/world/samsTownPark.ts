import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { ball, limb, tail } from './figureKit';
import { boulder, edging, fallTexture, falls, flagMat, flat, inRing, ponds, ribbon, stoneMat, toRing, type Pt } from './gardenKit';
import { Kit, glowMat, vcMat } from './interiorKit';
import { idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet } from './newFloorKit';
import { canvasTex, lazyInterior, uvScale, type Px } from './themedKit';
import { lamp, log, pick } from './timberRooms';
import { fixtureSpot } from './walkinFixtures';
import { gateOf, vcDouble, type SignSheet } from './walkinKit';
import { CASINO_TO_PARK, HALL_TO_PARK, PARK } from '../realMap/samsTownFacts.ts';
import './samsTownCatalogs';

/*
 * Mystic Falls Park, in the middle of Sam's Town: the hotel stands round it on four sides like a street of old houses, eight floors of windows that look down on it, and over it the
 * roof of glass. A mountain of grey rock with a wolf on top, water in steps down its face, jets of colour before it and a rail to watch them from; a stream from its pool under two
 * bridges to a pond; fig trees with bulbs in them, bananas, ferns; a tavern of red-brown timber in the trees, a steakhouse behind stone arches, a general store. Every minute
 * and a half the jets dance and the lasers go. Where it lies: realMap/samsTownFacts.ts.
 */
const NAME = 'Sam’s Town';
const RUSTIC = "'Rockwell Extra Bold', Rockwell, Georgia, serif";
const [TIMBER, OAK, WINE, IRON] = [0x3a2a20, 0x7a4a2e, 0x6e2f22, 0x211c18];
const { x0, x1, z0, z1, h } = PARK;
const [CX, CZ] = [(x0 + x1) / 2, (z0 + z1) / 2];
/** The glass: over all but a rim along the walls. */
const SKY = { x0: 9924, x1: 9958, z0: 203, z1: 239, y0: 30.2, y1: 36.3 } as const;

// ---- the ground

/** The pool before the mountain, the stream that leaves it, the pond where it ends. */
export const POOL_RING: readonly Pt[] = [[9940.6, 210.4], [9941.6, 207.8], [9946, 206.4], [9953, 206.4], [9959, 206.8], [9961.4, 208.6], [9961, 211.8], [9957, 213], [9950, 213.2], [9944, 213]];
export const STREAM: readonly Pt[] = [[9941.6, 211.2], [9938.4, 212], [9936.6, 215], [9935.6, 219.6], [9937, 224], [9939.4, 228.4], [9938.8, 233], [9935.6, 236.8]];
export const POND: readonly Pt[] = [[9930.4, 240.4], [9931.6, 237.8], [9934.4, 236.4], [9937.4, 237], [9938.4, 239.4], [9937.2, 242.2], [9934, 243.4], [9931.4, 242.6]];
const WET = 0.95;
/** The two bridges: along x, `half` wide. */
export const BRIDGES = [{ x0: 9932.8, x1: 9940, z: 215.2, half: 1.5 }, { x0: 9935.8, x1: 9942.8, z: 229, half: 1.5 }] as const;
/** The tavern in the trees: its roof, and the bar under it. */
export const TAVERN = { x0: 9947.4, x1: 9962.4, z0: 227.4, z1: 238.6, x: 9954.9, z: 232.6, w: 9, d: 3 } as const;
/** Where he and everybody else walks. */
const PROMENADE: readonly Pt[] = [[9918.8, 246.4], [9918.8, 196.6], [9933.4, 196.6], [9934.2, 203.4], [9927, 204.4], [9925.8, 208], [9926.4, 222], [9925.4, 234], [9928.2, 242], [9928.6, 246.4]];
const PLAZA: readonly Pt[] = [[9939.4, 214.2], [9961.8, 214], [9962.6, 217], [9961.6, 220.6], [9954, 222], [9946, 221.4], [9940.4, 219.4]];
const YARD: readonly Pt[] = [[9944.6, 226.4], [9963.6, 226], [9963.6, 243.4], [9958, 244.8], [9947.6, 244], [9944.4, 239]];
const WAYS: readonly (readonly [readonly Pt[], number])[] = [[[[9925.4, 213.6], [9929, 214.4], [9933.4, 215.2]], 3], [[[9925.2, 228], [9930, 228.4], [9936.4, 229]], 3], [[[9942.4, 229], [9946, 230.4]], 3.2], [[[9951.6, 221], [9952.4, 224], [9952.4, 227]], 3.6]];

const pointIn = (q: { x0: number; x1: number; z: number; half: number }, x: number, z: number, m: number): boolean => x > q.x0 - m && x < q.x1 + m && Math.abs(z - q.z) < q.half + m;
function toLine(x: number, z: number, line: readonly Pt[]): number {
  let best = 1e9;
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
/** A strip along a line, as an outline. */
function strip(line: readonly Pt[], half: number): Pt[] {
  const side = (s: number): Pt[] => line.map(([x, z], i) => { const [a, c] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [x + (s * half * -(c[1] - a[1])) / l, z + (s * half * (c[0] - a[0])) / l]; });
  return [...side(1), ...side(-1).reverse()];
}
/** The line of the stream, bent smoothly. */
const FLOW: readonly Pt[] = new THREE.CatmullRomCurve3(STREAM.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getSpacedPoints(34).map((p): Pt => [p.x, p.z]);
export const inWater = (x: number, z: number, m = 0): boolean => inRing(x, z, POOL_RING) || inRing(x, z, POND) || (m > 0 && (toRing(x, z, POOL_RING) < m || toRing(x, z, POND) < m)) || toLine(x, z, FLOW) < WET + m;
/** Whether something may grow here: `m` metres clear of the walks, the water, the houses, the mountain and the tavern. */
function green(x: number, z: number, m: number): boolean {
  if (x < x0 + 1.2 + m || x > x1 - 1 - m || z < z0 + 1.2 + m || z > z1 - 1 - m || inWater(x, z, m + 0.2)) return false;
  for (const r of [PROMENADE, PLAZA, YARD]) if (inRing(x, z, r) || toRing(x, z, r) < m) return false;
  if (x > 9937 && z < 208.4) return false;
  return WAYS.every(([line, w]) => toLine(x, z, line) > w / 2 + m) && BRIDGES.every((q) => !pointIn(q, x, z, m));
}

// ---- the houses round it

type Skin = 'brick' | 'clap' | 'block';
const skins: Readonly<Record<Skin, () => THREE.MeshStandardMaterial>> = {
  brick: () => carpet('sam-brick', '#b8b0a8', (g, S) => { for (let r = 0; r < 32; r++) for (let i = -1; i < 16; i++) { const v = 206 + ((r * 37 + i * 53) % 46); g.fillStyle = `rgb(${v},${v - 6},${v - 10})`; g.fillRect(i * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } void S; }, 0.1),
  clap: () => carpet('sam-clap', '#f0f0ee', (g, S) => { for (let r = 0; r < 16; r++) { const s = g.createLinearGradient(0, r * 32, 0, r * 32 + 32); s.addColorStop(0, '#ffffff'); s.addColorStop(0.84, '#dcdcd8'); s.addColorStop(0.9, '#7e7c76'); s.addColorStop(1, '#8c8a84'); g.fillStyle = s; g.fillRect(0, r * 32, S, 32); } }, 0.1),
  block: () => carpet('sam-block', '#a8a6a0', (g) => { for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const v = 214 + ((r * 41 + i * 67) % 38); g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.fillRect(i * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 58); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(i * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 5); } }, 0.1),
};
const skin = (k: Kit, m: Skin, c: number, u0: number, u1: number, y0: number, y1: number, n = 0): void => {
  const g = new THREE.PlaneGeometry(u1 - u0, y1 - y0);
  uvScale(g, (u1 - u0) / 4, (y1 - y0) / 4);
  k.add(g, skins[m](), c, (u0 + u1) / 2, (y0 + y1) / 2, n);
};
interface House { w: number; skin: Skin; c: number; trim: number; n: number; style: 'hood' | 'arch' | 'lintel'; low: 'arcade' | 'shops'; extra?: 'balcony' | 'bay' | 'fire' }
interface Panes { sash: Px[]; arch: Px[]; shop: Px[]; arcade: Px }
const FLOORS = 7;
const floorY = (j: number): number => 6.9 + j * 3.02;

/** One house of the street, `u0` its left edge as you look at it. `gap`: the way out of the park goes through its ground floor there. */
function house(k: Kit, sheet: SignSheet, px: Panes, u0: number, o: House, seed: number, gap?: readonly [number, number]): void {
  const [u1, m, wood] = [u0 + o.w, u0 + o.w / 2, vcMat(0.75)];
  const over = (a: number, c: number): boolean => !!gap && a < gap[1] + 0.3 && c > gap[0] - 0.3;
  if (gap && over(u0, u1)) { if (gap[0] > u0) skin(k, o.skin, o.c, u0, gap[0], 0, 4.3); if (gap[1] < u1) skin(k, o.skin, o.c, gap[1], u1, 0, 4.3); skin(k, o.skin, o.c, u0, u1, 4.3, 28.4); } else skin(k, o.skin, o.c, u0, u1, 0, 28.4);
  // the band over the ground floor, corner boards, the cornice under the rim of the roof
  k.box(wood, o.trim, m, 5.5, 0.14, o.w, 0.34, 0.3); k.box(wood, o.trim, m, 5.74, 0.22, o.w, 0.12, 0.5);
  for (const u of [u0 + 0.16, u1 - 0.16]) k.box(wood, o.trim, u, (over(u - 0.3, u + 0.3) ? 4.3 + 28 : 28) / 2, 0.06, 0.32, over(u - 0.3, u + 0.3) ? 23.7 : 28, 0.14);
  k.box(wood, o.trim, m, 27.95, 0.2, o.w, 0.5, 0.42); k.box(wood, o.trim, m, 28.4, 0.36, o.w, 0.34, 0.76);
  for (let i = 0; i * 0.9 < o.w - 0.6; i++) k.box(wood, o.trim, u0 + 0.5 + i * 0.9, 27.5, 0.24, 0.18, 0.42, 0.34);
  // windows, floor over floor
  for (let j = 0; j < FLOORS; j++) for (let i = 0; i < o.n; i++) {
    const u = u0 + ((i + 0.5) * o.w) / o.n;
    const y = floorY(j);
    const on = pick(i, j, seed) < 0.36;
    const arch = o.style === 'arch' || (j === FLOORS - 1 && o.skin !== 'clap');
    const set = arch ? px.arch : px.sash;
    const p = set[on ? 0 : 1 + ((i + j) % 2)];
    const mid = o.extra === 'bay' && Math.abs(u - m) < o.w / o.n / 1.9 && j < 5;
    const n0 = mid ? 0.86 : 0.03;
    sheet.quad(k, p, u, y + 0.95, n0, 1.24, 1.9, 0, on ? 0xe8c890 : 0xffffff, !on);
    if (mid) continue;
    k.box(wood, o.trim, u, y - 0.08, 0.12, 1.56, 0.13, 0.24);
    if (o.style === 'hood') { k.box(wood, o.trim, u, y + 2.02, 0.16, 1.62, 0.2, 0.3); k.box(wood, o.trim, u, y + 2.16, 0.22, 1.76, 0.09, 0.42); for (const s of [-1, 1]) k.box(wood, o.trim, u + s * 0.68, y + 0.95, 0.05, 0.1, 1.9, 0.08); }
    if (o.style === 'lintel') { k.box(wood, 0xd8d2c4, u, y + 2.03, 0.08, 1.7, 0.26, 0.14); }
    if (o.style === 'arch') { for (let q = 0; q <= 6; q++) { const a = (q / 6) * Math.PI; k.box(wood, o.trim, u + Math.cos(a) * 0.72, y + 1.36 + Math.sin(a) * 0.68, 0.09, 0.34, 0.16, 0.16, 0, 0, a + Math.PI / 2); } }
  }
  if (o.extra === 'bay') {
    // a bay up the middle, its sides slanted
    const w = 1.9;
    k.box(wood, o.trim, m, 14.4, 0.42, w, 16.6, 0.82);
    for (const s of [-1, 1]) k.box(wood, o.c, m + s * (w / 2 + 0.22), 14.4, 0.3, 0.72, 16.6, 0.5, s * 0.72);
    k.add(new THREE.CylinderGeometry(0.2, 1.5, 1.2, 6), wood, o.trim, m, 23.2, 0.1);
    for (let j = 0; j < 5; j++) k.box(wood, o.trim, m, floorY(j) - 0.4, 0.5, w + 0.8, 0.16, 0.92);
  }
  if (o.extra === 'balcony') for (const j of [0, 3]) {
    const y = floorY(j) - 0.25;
    k.box(wood, o.trim, m, y - 0.1, 0.55, o.w - 1, 0.2, 1.1);
    k.box(wood, o.trim, m, y + 0.86, 1.02, o.w - 1, 0.1, 0.14);
    for (let i = 0; i * 0.27 < o.w - 1.2; i++) k.cyl(wood, o.trim, u0 + 0.6 + i * 0.27, y + 0.4, 1.02, 0.035, 0.06, 0.8, 6);
    for (let i = 0; i <= 3; i++) k.box(wood, o.trim, u0 + 0.7 + (i * (o.w - 1.4)) / 3, y - 0.5, 0.36, 0.16, 0.66, 0.6);
  }
  if (o.extra === 'fire') for (let j = 0; j < 5; j++) {
    const y = floorY(j) - 0.2;
    const iron = vcMat(0.6, 0.4);
    k.box(iron, IRON, m, y, 0.6, 3, 0.06, 1); k.box(iron, IRON, m, y + 0.9, 1.08, 3, 0.05, 0.05);
    for (let i = 0; i <= 10; i++) k.box(iron, IRON, m - 1.5 + i * 0.3, y + 0.45, 1.08, 0.025, 0.9, 0.025);
    if (j) limb(k, iron, IRON, [m - 1.2, y - 2.98, 0.7], [m + 1.2, y - 0.1, 0.7], 0.04, 0.04, 4);
  }
  // the ground floor
  const n = Math.max(2, Math.round(o.w / 3.1));
  for (let i = 0; i < n; i++) {
    const u = u0 + ((i + 0.5) * o.w) / n;
    if (over(u - 1.4, u + 1.4)) continue;
    if (o.low === 'arcade') {
      sheet.quad(k, px.arcade, u, 2.35, 0.03, 2.3, 3.4, 0, 0xc8a878);
      for (let q = 0; q <= 8; q++) { const a = (q / 8) * Math.PI; k.box(vcMat(0.85), [0xb8ae9c, 0xa89e8c][q % 2], u + Math.cos(a) * 1.3, 2.9 + Math.sin(a) * 1.3, 0.14, 0.56, 0.34, 0.3, 0, 0, a + Math.PI / 2); }
      for (const s of [-1, 1]) for (let q = 0; q < 6; q++) k.box(vcMat(0.85), [0xb8ae9c, 0xa89e8c][(q + (s > 0 ? 1 : 0)) % 2], u + s * 1.3, 0.24 + q * 0.48, 0.14, 0.36, 0.46, 0.3);
    } else {
      sheet.quad(k, px.shop[(i + seed) % px.shop.length], u, 1.85, 0.04, 2.4, 2.1, 0, 0xd8b888);
      k.box(wood, o.trim, u, 0.4, 0.08, 2.7, 0.8, 0.14); k.box(wood, o.trim, u, 2.98, 0.1, 2.7, 0.18, 0.18);
      for (const s of [-1, 1]) k.box(wood, o.trim, u + s * 1.28, 1.6, 0.08, 0.16, 3, 0.14);
      const g = new THREE.PlaneGeometry(2.7, 1.3).rotateX(-0.95);
      k.add(g, vcDouble(0.9), [0x7a2a2a, 0x2f4a5c, 0x3a5a3c][(i + seed) % 3], u, 3.6, 0.52);
    }
  }
}

function houses(f: Fitout): void {
  const pane = (on: boolean, arch: boolean, v: number) => (g: CanvasRenderingContext2D, w: number, hh: number): void => {
    g.fillStyle = '#4a423a'; g.fillRect(0, 0, w, hh);
    g.save(); g.beginPath();
    if (arch) { g.moveTo(5, hh - 5); g.lineTo(5, w / 2); g.arc(w / 2, w / 2, w / 2 - 5, Math.PI, 0); g.lineTo(w - 5, hh - 5); } else g.rect(5, 5, w - 10, hh - 10);
    g.closePath(); g.clip();
    const s = g.createLinearGradient(0, 0, 0, hh); s.addColorStop(0, on ? '#ffe9b8' : ['#5c6a74', '#3c4650'][v]); s.addColorStop(1, on ? '#e0a04c' : ['#262e36', '#1c2228'][v]); g.fillStyle = s; g.fillRect(0, 0, w, hh);
    g.fillStyle = on ? 'rgba(255,248,226,0.7)' : 'rgba(206,196,176,0.55)'; const q = v ? 0.3 : 0.18; g.fillRect(0, 0, w * q, hh); g.fillRect(w * (1 - q), 0, w * q, hh);
    g.restore();
    g.fillStyle = '#e4dcc8'; g.fillRect(w / 2 - 2, 4, 4, hh - 8); g.fillRect(4, hh * 0.52, w - 8, 5);
    g.strokeStyle = '#e4dcc8'; g.lineWidth = 5; g.beginPath(); if (arch) { g.moveTo(4, hh - 4); g.lineTo(4, w / 2); g.arc(w / 2, w / 2, w / 2 - 4, Math.PI, 0); g.lineTo(w - 4, hh - 4); g.closePath(); } else g.rect(4, 4, w - 8, hh - 8); g.stroke();
  };
  const goods = (n: number) => (g: CanvasRenderingContext2D, w: number, hh: number): void => {
    const s = g.createLinearGradient(0, 0, 0, hh); s.addColorStop(0, '#ffe6b0'); s.addColorStop(1, '#a8642c'); g.fillStyle = s; g.fillRect(0, 0, w, hh);
    for (let r = 0; r < 3; r++) { g.fillStyle = '#5a3018'; g.fillRect(0, hh * (0.36 + r * 0.26), w, 5); for (let i = 0; i < 9; i++) { g.fillStyle = [['#8a2a1c', '#2a4a6a', '#e8d8b0', '#4a2a18'], ['#c8a050', '#5a7a3a', '#7a2a4a', '#e0c890'], ['#3a2a20', '#c83a2a', '#d8b058', '#2a5a5a']][n][(i * 3 + r) % 4]; const [a, t] = [w / 9, 10 + ((i * 7 + r * 5 + n) % 4) * 5]; if ((i + n + r) % 3) g.fillRect(i * a + 3, hh * (0.36 + r * 0.26) - t, a - 6, t); else { g.beginPath(); g.arc((i + 0.5) * a, hh * (0.36 + r * 0.26) - 9, 9, 0, 7); g.fill(); } } }
    g.strokeStyle = '#3a2014'; g.lineWidth = 8; g.strokeRect(2, 2, w - 4, hh - 4); g.fillStyle = '#3a2014'; g.fillRect(w / 2 - 3, 0, 6, hh);
  };
  const px: Panes = {
    sash: [f.sheet.add(76, 116, pane(true, false, 0)), f.sheet.add(76, 116, pane(false, false, 0)), f.sheet.add(76, 116, pane(false, false, 1))],
    arch: [f.sheet.add(76, 116, pane(true, true, 0)), f.sheet.add(76, 116, pane(false, true, 0)), f.sheet.add(76, 116, pane(false, true, 1))],
    shop: [0, 1, 2].map((n) => f.sheet.add(150, 130, goods(n))),
    arcade: f.sheet.add(140, 206, (g, w, hh) => { g.fillStyle = '#3a2a20'; g.fillRect(0, 0, w, hh); g.save(); g.beginPath(); g.moveTo(8, hh); g.lineTo(8, w / 2); g.arc(w / 2, w / 2, w / 2 - 8, Math.PI, 0); g.lineTo(w - 8, hh); g.closePath(); g.clip(); goods(1)(g, w, hh); g.fillStyle = 'rgba(255,236,190,0.75)'; g.fillRect(0, 0, w, hh * 0.28); g.restore(); g.fillStyle = '#4a2c1c'; g.fillRect(8, hh * 0.3, w - 16, 5); }),
  };
  const rows: readonly (readonly [x: number, z: number, rot: number, len: number, list: readonly House[], gap?: readonly [number, number]])[] = [
    [CX, z0 + 0.42, 0, x1 - x0, [
      { w: 10.4, skin: 'block', c: 0xc8c2b4, trim: 0xa89c86, n: 4, style: 'arch', low: 'arcade', extra: 'balcony' },
      { w: 10, skin: 'brick', c: 0x8c4434, trim: 0xd8ccb0, n: 4, style: 'lintel', low: 'arcade' },
      { w: 14.4, skin: 'clap', c: 0xd8c48c, trim: 0x6a5a48, n: 5, style: 'hood', low: 'shops', extra: 'bay' },
      { w: 10.8, skin: 'brick', c: 0x6a4a3c, trim: 0xc8b898, n: 4, style: 'lintel', low: 'arcade' },
    ]],
    [CX, z1 - 0.42, Math.PI, x1 - x0, [
      { w: 11.4, skin: 'clap', c: 0x8a9a8c, trim: 0x8a2f28, n: 4, style: 'hood', low: 'shops', extra: 'bay' },
      { w: 11.6, skin: 'block', c: 0xd6d0c0, trim: 0xb8a884, n: 5, style: 'arch', low: 'arcade' },
      { w: 9.4, skin: 'brick', c: 0x8a3c30, trim: 0xe0d4b8, n: 3, style: 'lintel', low: 'shops', extra: 'fire' },
      { w: 13.2, skin: 'clap', c: 0xdcc98e, trim: 0x7a4a38, n: 5, style: 'hood', low: 'shops', extra: 'balcony' },
    ], [CX - HALL_TO_PARK.x - HALL_TO_PARK.half, CX - HALL_TO_PARK.x + HALL_TO_PARK.half]],
    [x0 + 0.42, CZ, Math.PI / 2, z1 - z0, [
      { w: 11.8, skin: 'clap', c: 0xe4d8b0, trim: 0x8a5a44, n: 4, style: 'hood', low: 'shops', extra: 'bay' },
      { w: 13.4, skin: 'brick', c: 0x7c4030, trim: 0xd8c8a8, n: 5, style: 'lintel', low: 'shops' },
      { w: 13.2, skin: 'clap', c: 0xa8b0a4, trim: 0x5a4a40, n: 5, style: 'hood', low: 'shops', extra: 'balcony' },
      { w: 12, skin: 'block', c: 0xc0b8a8, trim: 0xa09076, n: 4, style: 'arch', low: 'arcade' },
    ], [CZ - CASINO_TO_PARK.z - CASINO_TO_PARK.half, CZ - CASINO_TO_PARK.z + CASINO_TO_PARK.half]],
    [x1 - 0.42, CZ, -Math.PI / 2, z1 - z0, [
      { w: 12.6, skin: 'brick', c: 0x744034, trim: 0xccc0a4, n: 5, style: 'lintel', low: 'arcade' },
      { w: 12.4, skin: 'clap', c: 0xc8a878, trim: 0x5c3a2c, n: 4, style: 'hood', low: 'shops', extra: 'bay' },
      { w: 13, skin: 'block', c: 0xd2ccbc, trim: 0xac9c80, n: 5, style: 'arch', low: 'arcade', extra: 'balcony' },
      { w: 12.4, skin: 'brick', c: 0x964a38, trim: 0xe0d4b8, n: 4, style: 'lintel', low: 'shops', extra: 'fire' },
    ]],
  ];
  for (const [i, [x, z, rot, len, list, gap]] of rows.entries()) {
    let u = -len / 2;
    for (const [j, o] of list.entries()) { const at = u; f.draw((k, _p, sheet) => k.at(x, 0, z, rot, () => house(k, sheet, px, at, o, i * 5 + j + 3, gap))); u += o.w; }
    // bulbs on a wire all along, red at one house, gold at the next
    f.draw((k) => k.at(x, 0, z, rot, () => { for (let q = 0; q * 0.7 < len - 1; q++) k.box(glowMat(), Math.floor(q / 16) % 3 === 1 ? 0xff5a3a : 0xffc868, -len / 2 + 0.7 + q * 0.7, 5.34 - 0.1 * Math.sin(((q % 4) / 4) * Math.PI), 0.36, 0.07, 0.09, 0.07); }));
  }
}

// ---- the roof

function glassRoof(b: WorldBuilder, f: Fitout): void {
  const S = SKY;
  const mid = (S.x0 + S.x1) / 2;
  const sky = new THREE.MeshBasicMaterial({ color: 0xbfe0ea, side: THREE.DoubleSide, toneMapped: false });
  const [day, dark] = [new THREE.Color(0x8fc0cc), new THREE.Color(0x0c1a2a)];
  b.every((_dt, _t, night) => { sky.color.copy(day).lerp(dark, night); });
  f.draw((k) => {
    // the rim, cream, with a frieze and bulbs on its edge
    for (const [a, c, p, q] of [[x0, x1, z0, S.z0], [x0, x1, S.z1, z1], [x0, S.x0, S.z0, S.z1], [S.x1, x1, S.z0, S.z1]]) k.box(vcMat(0.8), 0xcfc4ac, (a + c) / 2, 29.1, (p + q) / 2, c - a, 0.3, q - p);
    for (const [x, z, w, d] of [[mid, S.z0, S.x1 - S.x0, 0.3], [mid, S.z1, S.x1 - S.x0, 0.3], [S.x0, (S.z0 + S.z1) / 2, 0.3, S.z1 - S.z0], [S.x1, (S.z0 + S.z1) / 2, 0.3, S.z1 - S.z0]]) { k.box(vcMat(0.7), 0xb8a888, x, 29.6, z, w + 0.3, 1.3, d + 0.3); k.box(vcMat(0.7), 0x7a4a38, x, 28.96, z, w + 0.5, 0.12, d + 0.5); }
    for (let i = 0; i < 24; i++) for (const z of [S.z0, S.z1]) k.box(glowMat(), 0xffd890, S.x0 + 0.7 + i * 1.42, 28.86, z, 0.1, 0.1, 0.1);
    for (let i = 0; i < 25; i++) for (const x of [S.x0, S.x1]) k.box(glowMat(), 0xffd890, x, 28.86, S.z0 + 0.7 + i * 1.44, 0.1, 0.1, 0.1);
    // the glass, two slopes and two gables; bars of teal in it
    const half = (S.x1 - S.x0) / 2;
    const [run, tilt] = [Math.hypot(half, S.y1 - S.y0), Math.atan2(S.y1 - S.y0, half)];
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(run, S.z1 - S.z0).rotateX(Math.PI / 2);
      k.add(g, sky, 0xffffff, mid + (s * half) / 2, (S.y0 + S.y1) / 2 + 0.24, (S.z0 + S.z1) / 2, 0, 0, -s * tilt);
      for (let i = 0; i <= 17; i++) k.box(vcMat(0.5, 0.3), 0x3f6e72, mid + (s * half) / 2, (S.y0 + S.y1) / 2 + 0.12, S.z0 + (i * (S.z1 - S.z0)) / 17, run, 0.14, 0.09, 0, 0, -s * tilt);
      for (let i = 1; i < 6; i++) k.box(vcMat(0.5, 0.3), 0x3f6e72, mid + (s * half * i) / 6, S.y1 - ((S.y1 - S.y0) * i) / 6 + 0.1, (S.z0 + S.z1) / 2, 0.1, 0.16, S.z1 - S.z0);
    }
    for (const z of [S.z0, S.z1]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([S.x0, S.y0, z, S.x1, S.y0, z, mid, S.y1 + 0.2, z], 3)); g.setIndex([0, 1, 2]); g.computeVertexNormals();
      k.add(g, sky);
      for (let i = 1; i < 10; i++) { const x = S.x0 + (i * (S.x1 - S.x0)) / 10; const t = S.y0 + (S.y1 - S.y0) * (1 - Math.abs(x - mid) / half); k.box(vcMat(0.5, 0.3), 0x3f6e72, x, (S.y0 + t) / 2, z, 0.12, t - S.y0, 0.12); }
    }
    // trusses of pale steel
    for (let i = 0; i <= 4; i++) {
      const z = S.z0 + 2 + (i * (S.z1 - S.z0 - 4)) / 4;
      const c = 0xc8ccc4;
      log(k, [S.x0, S.y0 - 0.2, z], [S.x1, S.y0 - 0.2, z], 0.13, c, 7, 0.13, 0.5);
      for (const s of [-1, 1]) {
        log(k, [mid + s * half, S.y0 - 0.1, z], [mid, S.y1 - 0.25, z], 0.13, c, 7, 0.13, 0.5);
        for (let q = 1; q < 4; q++) { const u = (s * half * q) / 4; const t = S.y0 + (S.y1 - S.y0) * (1 - q / 4); log(k, [mid + u, S.y0 - 0.2, z], [mid + u, t - 0.2, z], 0.07, c, 5, 0.07, 0.5); log(k, [mid + u, S.y0 - 0.2, z], [mid + (s * half * (q - 1)) / 4, S.y0 + (S.y1 - S.y0) * (1 - (q - 1) / 4) - 0.2, z], 0.06, c, 5, 0.06, 0.5); }
      }
      k.box(glowMat(), 0xffeccc, mid - 6, S.y0 - 0.5, z, 0.5, 0.2, 0.5); k.box(glowMat(), 0xffeccc, mid + 6, S.y0 - 0.5, z, 0.5, 0.2, 0.5);
    }
  });
}

// ---- what grows

const cells = { fig: [0, 0], monstera: [1, 0], fern: [0, 1], ivy: [1, 1] } as const;
type Leaf = keyof typeof cells;
let leafMat: THREE.MeshStandardMaterial | null = null;
/** Leaves cut out of one picture: a twig of a fig tree, a split leaf, a frond, ivy. */
function leaves(): THREE.MeshStandardMaterial {
  if (leafMat) return leafMat;
  const S = 256;
  const map = canvasTex(S * 2, S * 2, (g) => {
    g.clearRect(0, 0, S * 2, S * 2);
    const blade = (x: number, y: number, a: number, l: number, w: number, c: string): void => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.strokeStyle = 'rgba(230,240,200,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.92, 0); g.stroke(); g.restore(); };
    const tone = (v: number): string => `rgb(${150 + v * 60},${186 + v * 60},${128 + v * 50})`;
    // the fig: small leaves thick on a spray
    for (let i = 0; i < 190; i++) { const [a, r] = [pick(i, 1, 1) * 6.28, Math.sqrt(pick(i, 2, 1)) * 104]; blade(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.86, pick(i, 3, 1) * 6.28, 24, 8, tone(pick(i, 4, 1))); }
    // the split leaf
    g.save(); g.translate(S, 0); g.fillStyle = '#c0dca8'; g.beginPath(); g.moveTo(128, 250); g.bezierCurveTo(10, 220, -6, 70, 70, 26); g.bezierCurveTo(100, 8, 120, 30, 128, 46); g.bezierCurveTo(136, 30, 156, 8, 186, 26); g.bezierCurveTo(262, 70, 246, 220, 128, 250); g.fill();
    g.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { g.beginPath(); const y = 62 + i * 34; g.ellipse(128 + s * (92 - i * 4), y + 22, 56, 7.5, s * -0.42, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#e8f4cc'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 250); g.lineTo(128, 46); g.stroke(); g.lineWidth = 2; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(128, 214 - i * 34); g.lineTo(128 + s * 74, 180 - i * 32); g.stroke(); } g.restore();
    // the frond
    g.save(); g.translate(0, S); for (let i = 0; i < 26; i++) { const t = i / 25; const l = 104 * Math.sin(0.35 + t * 2.7) + 8; for (const s of [-1, 1]) blade(128, 250 - t * 238, s > 0 ? -0.5 : Math.PI + 0.5, l, 7, tone(0.3 + (i % 3) * 0.3)); } g.fillStyle = '#8aa06a'; g.fillRect(126, 12, 4, 240); g.restore();
    // ivy
    g.save(); g.translate(S, S); for (let i = 0; i < 90; i++) { const [x, y] = [18 + pick(i, 1, 6) * 220, 8 + pick(i, 2, 6) * 236]; for (const a of [-2.2, -1.57, -0.94]) blade(x, y, a + pick(i, 3, 6) - 0.5, 22, 8, tone(pick(i, 4, 6))); } g.restore();
  });
  leafMat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, roughness: 0.8 });
  return leafMat;
}
/** One card of leaves: its foot at the point, leaning by `tilt` from upright toward `a`; lit as if it were part of a round crown. */
function card(k: Kit, what: Leaf, x: number, y: number, z: number, w: number, l: number, a: number, tilt: number, c: number, foot = true): void {
  const g = new THREE.PlaneGeometry(w, l);
  const [cu, cv] = cells[what];
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < 4; i++) uv.setXY(i, (cu + 0.02 + uv.getX(i) * 0.96) / 2, 1 - (cv + 1 - (0.02 + uv.getY(i) * 0.96)) / 2);
  if (foot) g.translate(0, l / 2, 0);
  g.rotateX(tilt); g.rotateY(a);
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < 4; i++) { const v = new THREE.Vector3(Math.sin(a) * 0.55, 1, Math.cos(a) * 0.55).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  k.add(g, leaves(), c, x, y, z);
}
const GREENS = [0x3f7a34, 0x4c8a3c, 0x35682e, 0x5a9444, 0x2e5c34];

/** A fig tree with a flat crown, bulbs wound up its trunk and hung in its leaves. */
function fig(b: WorldBuilder, k: Kit, x: number, z: number, top: number, r: number, seed: number): void {
  const bark = 0x8a7458;
  const fork: [number, number, number] = [x + (pick(seed, 1, 8) - 0.5) * 0.7, top * 0.42, z + (pick(seed, 2, 8) - 0.5) * 0.7];
  log(k, [x, 0, z], fork, 0.2, bark, 8, 0.14, 0.9);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + seed; const p: [number, number, number] = [fork[0] + Math.cos(a) * r * 0.42, top * 0.74, fork[2] + Math.sin(a) * r * 0.42]; log(k, fork, p, 0.1, bark, 6, 0.06, 0.9); log(k, p, [fork[0] + Math.cos(a + 0.3) * r * 0.8, top * 0.88, fork[2] + Math.sin(a + 0.3) * r * 0.8], 0.06, bark, 5, 0.025, 0.9); }
  const n = Math.round(26 + r * r * 5.5);
  for (let i = 0; i < n; i++) {
    const [a, q] = [i * 2.399, Math.sqrt((i + 0.5) / n)];
    const y = top * 0.8 + (1 - q * q) * top * 0.17 + (pick(i, seed, 3) - 0.5) * 0.7;
    card(k, 'fig', fork[0] + Math.cos(a) * r * q, y, fork[2] + Math.sin(a) * r * q, 1.7, 1.5, pick(i, seed, 4) * 6.28, 0.6 + pick(i, seed, 5) * 0.9, GREENS[(i + seed) % 5], false);
    if (i % 5 === 0) k.box(glowMat(), 0xffdc90, fork[0] + Math.cos(a) * r * q * 0.96, y - 0.55, fork[2] + Math.sin(a) * r * q * 0.96, 0.06, 0.06, 0.06);
  }
  for (let i = 0; i < 24; i++) { const [t, a] = [i / 24, i * 0.9]; k.box(glowMat(), 0xffdc90, x + (fork[0] - x) * t + Math.cos(a) * 0.23, 0.3 + (top * 0.42 - 0.3) * t, z + (fork[2] - z) * t + Math.sin(a) * 0.23, 0.045, 0.045, 0.045); }
  b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0, top * 0.5, true);
}
/** A banana plant: long leaves that rise from one foot and bend over. */
function banana(k: Kit, x: number, z: number, s: number, seed: number): void {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.28 + seed;
    const [l, up] = [s * (0.8 + pick(i, seed, 1) * 0.4), 1.25 - pick(i, seed, 2) * 0.5];
    const pos: number[] = [];
    const N = 7;
    for (let j = 0; j <= N; j++) {
      const t = j / N;
      const [q, y] = [0.1 + l * 0.72 * t, 0.2 + l * (Math.sin(up) * t * 1.25 - t * t * 0.62)];
      const w = (j < 2 ? 0.05 + j * 0.03 : s * 0.15 * Math.sin(((j - 1) / N) * Math.PI * 1.02)) + 0.01;
      for (const e of [-1, 0, 1]) pos.push(Math.cos(a) * q - Math.sin(a) * w * e, y + (e ? w * 0.35 : 0), Math.sin(a) * q + Math.cos(a) * w * e);
    }
    const idx: number[] = [];
    for (let j = 0; j < N; j++) for (const e of [0, 1]) { const p = j * 3 + e; idx.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    k.add(g, vcDouble(0.6), [0x4c8a34, 0x3c7a30, 0x5c9a3c][i % 3], x, 0, z);
  }
  log(k, [x, 0, z], [x, s * 0.42, z], 0.13, 0x6a7a44, 7, 0.08, 0.9);
}

// ---- beasts carved and cast

function wolf(k: Kit, x: number, y: number, z: number, ry: number, s: number): void {
  const [m, c] = [vcMat(0.8), 0x8a8a90];
  k.at(x, y, z, ry, () => {
    limb(k, m, c, [0, 0.42 * s, -0.18 * s], [0, 0.86 * s, 0.12 * s], 0.24 * s, 0.17 * s, 9, true);
    limb(k, m, c, [0, 0.9 * s, 0.12 * s], [0, 1.2 * s, 0.26 * s], 0.15 * s, 0.11 * s, 9, true);
    limb(k, m, 0x9a9aa0, [0, 1.24 * s, 0.3 * s], [0, 1.52 * s, 0.46 * s], 0.09 * s, 0.035 * s, 8, true);
    for (const q of [-1, 1]) { limb(k, m, c, [q * 0.11 * s, 0.7 * s, 0.16 * s], [q * 0.11 * s, 0, 0.26 * s], 0.065 * s, 0.045 * s, 7, true); ball(k, m, c, [q * 0.17 * s, 0.24 * s, -0.2 * s], [0.12 * s, 0.24 * s, 0.22 * s], 9); k.add(new THREE.ConeGeometry(0.045 * s, 0.16 * s, 5), m, 0x6a6a70, q * 0.07 * s, 1.3 * s, 0.16 * s, 0, -0.9); }
    tail(k, m, c, [[0, 0.16 * s, -0.36 * s], [0.12 * s, 0.1 * s, -0.62 * s], [0.34 * s, 0.1 * s, -0.7 * s]], 0.08 * s, 0.04 * s);
  });
}
function bear(k: Kit, x: number, y: number, z: number, ry: number, s: number): void {
  const [m, c] = [vcMat(0.92), 0x5a3a24];
  k.at(x, y, z, ry, () => {
    ball(k, m, c, [0, 1.02 * s, 0], [0.42 * s, 0.6 * s, 0.36 * s], 12); ball(k, m, c, [0, 1.5 * s, 0.03 * s], [0.34 * s, 0.34 * s, 0.28 * s], 11); ball(k, m, c, [0, 1.92 * s, 0.1 * s], [0.23 * s, 0.22 * s, 0.22 * s], 11);
    ball(k, m, 0x8a6240, [0, 1.86 * s, 0.31 * s], [0.1 * s, 0.09 * s, 0.13 * s], 8); ball(k, m, 0x14100e, [0, 1.9 * s, 0.43 * s], [0.04 * s, 0.03 * s, 0.03 * s], 6);
    for (const q of [-1, 1]) { ball(k, m, c, [q * 0.17 * s, 2.1 * s, 0.05 * s], [0.07 * s, 0.07 * s, 0.04 * s], 7); ball(k, m, 0x14100e, [q * 0.09 * s, 1.97 * s, 0.3 * s], [0.022 * s, 0.022 * s, 0.02 * s], 5); limb(k, m, c, [q * 0.2 * s, 0.62 * s, 0], [q * 0.24 * s, 0.1 * s, 0.05 * s], 0.18 * s, 0.14 * s, 8, true); ball(k, m, c, [q * 0.24 * s, 0.07 * s, 0.14 * s], [0.13 * s, 0.08 * s, 0.22 * s], 8); limb(k, m, c, [q * 0.34 * s, 1.52 * s, 0.05 * s], [q * 0.44 * s, 1.18 * s, 0.32 * s], 0.13 * s, 0.09 * s, 8, true); }
  });
}
/** A trunk as thick as a man with an owl cut out of its top. */
function owl(b: WorldBuilder, k: Kit, x: number, z: number, top: number): void {
  const m = vcMat(0.95);
  log(k, [x, 0, z], [x, top, z], 0.44, 0x6e4e34, 10, 0.36, 0.95);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; log(k, [x + Math.cos(a) * 0.42, 0.1, z + Math.sin(a) * 0.42], [x + Math.cos(a) * 0.35, top - 0.2, z + Math.sin(a) * 0.35], 0.05, 0x5a3e2a, 4, 0.04, 0.95); }
  ball(k, m, 0x9a7a54, [x, top + 0.42, z], [0.32, 0.5, 0.28], 11); ball(k, m, 0xa88a62, [x, top + 0.92, z], [0.27, 0.24, 0.24], 10);
  for (const q of [-1, 1]) { ball(k, m, 0xe8c860, [x + q * 0.1, top + 0.95, z + 0.2], [0.075, 0.075, 0.04], 8); ball(k, m, 0x16120e, [x + q * 0.1, top + 0.95, z + 0.235], [0.035, 0.035, 0.02], 6); k.add(new THREE.ConeGeometry(0.06, 0.2, 5), m, 0x8a6a46, x + q * 0.18, top + 1.14, z, 0, 0, -q * 0.3); limb(k, m, 0x7a5c3e, [x + q * 0.3, top + 0.7, z], [x + q * 0.24, top + 0.06, z - 0.08], 0.1, 0.05, 6, true); }
  k.add(new THREE.ConeGeometry(0.04, 0.12, 5), m, 0x2a201a, x, top + 0.86, z + 0.25, 0, 2.6);
  b.collider(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0, top, true);
}

// ---- the mountain

const ROCK = [0x8c8e92, 0x7c7e84, 0x9c9b98, 0x70747a, 0x86827c];
const WETROCK = [0x6e5444, 0x5e4a40, 0x7a5c46];
const M = { x0: 9938.4, x1: 9963, front: 206.8 } as const;
/** Where the water comes down: the middle of each cleft, half its width, the step it starts from. */
export const CLEFTS = [{ x: 9948.4, half: 1.6, from: 4 }, { x: 9956.6, half: 1, from: 3 }] as const;
const lip = (j: number): number => 2 * j + 1.7;
const face = (j: number): number => M.front - j * 1.85;

function mountain(b: WorldBuilder, f: Fitout): void {
  for (let j = 0; j < 5; j++) f.draw((k) => {
    const [a, c] = [M.x0 + 0.6 + j * 1.9, M.x1 - 0.4 - j * 1.5];
    const n = Math.round((c - a) / 2.05);
    for (let i = 0; i <= n; i++) {
      const x = a + ((c - a) * i) / n;
      const cleft = CLEFTS.find((q) => Math.abs(x - q.x) < q.half + 0.9 && j <= q.from);
      if (cleft) continue;
      const s = 0.85 + pick(i, j, 7) * 0.4;
      k.add(boulder(i * 7 + j * 31, 3 * s, 2.7 * s + (j === 4 ? 0.7 : 0), 3 * s, true), stoneMat(), ROCK[(i * 3 + j) % 5], x, 2 * j - 0.15, face(j) - 1.4 + (pick(j, i, 9) - 0.5) * 0.7, (pick(i, j, 11) - 0.5) * 0.8);
      if (j && pick(i, j, 13) < 0.3) for (let q = 0; q < 4; q++) card(k, q % 2 ? 'fern' : 'ivy', x + (q - 1.5) * 0.3, 2 * j + 0.5, face(j) + 0.1, 0.8, 1, q * 1.4, 0.7, GREENS[q]);
    }
    for (const q of CLEFTS) if (j <= q.from) for (const s of [-1, 0, 1]) k.add(boulder(j * 5 + s + 60 + Math.round(q.x), q.half * 1.5, 2.15, 2.6, true), stoneMat(), WETROCK[(j + s + 3) % 3], q.x + s * q.half * 0.85, 2 * j - 0.15, face(j) - 1.55, s * 0.3);
  });
  f.draw((k) => {
    for (let j = 0; j < 5; j++) k.box(vcMat(0.95), 0x4c4e52, (M.x0 + M.x1) / 2 + j * 0.2, j * 2 + 0.9, (z0 + 0.6 + face(j) - 2) / 2, M.x1 - M.x0 - 2 - j * 3.4, 2, face(j) - 2 - z0 - 0.6);
    // stones in the pool, the beasts
    for (let i = 0; i < 9; i++) k.add(boulder(200 + i, 1 + pick(i, 1, 21) * 0.8, 0.8 + pick(i, 2, 21) * 0.5, 1), stoneMat(), ROCK[i % 5], [9942.6, 9944.6, 9951.6, 9953.2, 9959.6, 9960.2, 9945, 9958.8, 9943][i], 0, [208.4, 207.6, 207.4, 207.8, 208, 210.6, 211.8, 212.2, 211][i], i);
    wolf(k, 9951.8, lip(4) + 0.5, face(4) - 0.9, 0.25, 1.25);
    wolf(k, 9954.4, lip(3) + 0.2, face(3) - 0.3, -0.5, 0.95);
    bear(k, 9943.4, lip(1) - 0.1, face(1) - 0.6, 0.2, 1);
    // poles of lamps on both sides of the show
    for (const x of [9939.4, 9962.4]) { log(k, [x, 0, 213.4], [x, 9, 213.4], 0.17, 0x6a4a34, 8, 0.12, 0.9); k.box(vcMat(0.5, 0.4), IRON, x, 8.8, 213.4, 1.9, 0.1, 0.1); for (let i = 0; i < 4; i++) { k.cyl(vcMat(0.5, 0.4), IRON, x - 0.75 + i * 0.5, 8.62, 213.2, 0.13, 0.1, 0.28, 8, 0, 0.6); k.cyl(glowMat(), [0x6a7aff, 0xffb050, 0xc06aff, 0x4ac0ff][i], x - 0.75 + i * 0.5, 8.5, 213.1, 0.11, 0.11, 0.03, 8, 0, 0.6); } b.collider(x - 0.2, x + 0.2, 213.2, 213.6, 0, 8, true); }
  });
  for (let j = 0; j < 5; j++) b.collider(M.x0 + j * 1.9, M.x1 - 0.2 - j * 1.5, z0 + 0.4, face(j) - 0.3, 2 * j, 2 * j + 2.2, true);
}

/** Lengths of black timber rail; solid. */
function rail(b: WorldBuilder, k: Kit, line: readonly Pt[], y = 0): void {
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [cx, cz]] = [line[i - 1], line[i]];
    const l = Math.hypot(cx - ax, cz - az);
    const ry = -Math.atan2(cz - az, cx - ax);
    const [mx, mz] = [(ax + cx) / 2, (az + cz) / 2];
    const m = vcMat(0.8);
    k.box(m, TIMBER, mx, y + 1.02, mz, l + 0.1, 0.1, 0.16, ry); k.box(m, TIMBER, mx, y + 0.2, mz, l, 0.08, 0.08, ry);
    const n = Math.max(1, Math.round(l / 1.7));
    for (let q = 0; q <= n; q++) k.box(m, TIMBER, ax + ((cx - ax) * q) / n, y + 0.56, az + ((cz - az) * q) / n, 0.15, 1.12, 0.15, ry);
    const p = Math.round(l / 0.21);
    for (let q = 1; q < p; q++) k.box(m, 0x2e221a, ax + ((cx - ax) * q) / p, y + 0.6, az + ((cz - az) * q) / p, 0.045, 0.78, 0.045, ry);
    const s = Math.ceil(l / 0.8);
    for (let q = 0; q < s; q++) { const [x, z] = [ax + ((cx - ax) * (q + 0.5)) / s, az + ((cz - az) * (q + 0.5)) / s]; const [ex, ez] = [Math.abs(cx - ax) / s / 2 + 0.07, Math.abs(cz - az) / s / 2 + 0.07]; b.collider(x - ex, x + ex, z - ez, z + ez, y, y + 1.1, true); }
  }
}
/** A post of dark timber with an arm and a lantern. */
function lantern(b: WorldBuilder, k: Kit, x: number, z: number, ry: number): void {
  k.at(x, 0, z, ry, () => { k.box(vcMat(0.8), TIMBER, 0, 1.6, 0, 0.17, 3.2, 0.17); k.box(vcMat(0.8), TIMBER, 0.24, 3.1, 0, 0.86, 0.14, 0.14); k.box(vcMat(0.8), TIMBER, 0.2, 2.82, 0, 0.44, 0.08, 0.08, 0, 0, 0.75); lamp(k, 0.56, 2.72, 0, 1.25); });
  b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, 3, true);
}

/** The water that moves, the jets, the lasers: a show every minute and a half. */
function show(b: WorldBuilder, gate: Parameters<typeof lazyInterior>[2]): void {
  lazyInterior(b, 'interior:samstown-falls', gate, (group) => {
    ponds(b, [{ ring: POOL_RING, y: 0.24 }, { ring: strip(FLOW, WET + 0.12), y: 0.2 }, { ring: POND, y: 0.18 }], 0x2f5c58, 0.45, group);
    falls(b, [
      ...CLEFTS.flatMap((q) => Array.from({ length: q.from + 1 }, (_, j) => ({ x: q.x, z: face(j) - 0.55, y0: j ? lip(j - 1) - 0.1 : 0.26, y1: lip(j) + 0.12, w: q.half * 2 * (j ? 0.8 + (j % 2) * 0.16 : 1), yaw: 0, out: 1.1 }))),
      // (and the small steps of the stream)
      { x: 9937.4, z: 213.2, y0: 0.22, y1: 0.42, w: 1.7, yaw: -0.5, out: 0.25 }, { x: 9938.6, z: 226.4, y0: 0.22, y1: 0.4, w: 1.7, yaw: 0.45, out: 0.25 },
    ], 0xe2ecf4, group);
    // jets: threads of white in light that changes
    const map = fallTexture().clone();
    map.repeat.set(1, 1);
    const spots = [9943.8, 9946.4, 9950.6, 9953.8, 9958.6].map((x, i) => {
      const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const g = new THREE.CylinderGeometry(0.05, 0.26, 1, 9, 1, true).translate(0, 0.5, 0);
      const crownG = new THREE.CylinderGeometry(0.5, 0.05, 0.22, 9, 1, true).translate(0, 0.95, 0);
      const me = new THREE.Group();
      me.add(new THREE.Mesh(g, m), new THREE.Mesh(crownG, m));
      me.position.set(x, 0.24, i % 2 ? 210.2 : 210.9);
      me.traverse((o) => { o.renderOrder = 4; });
      group.add(me);
      return { me, m, i };
    });
    const hues = [0x8a4aff, 0x2a6aff, 0xff4ab0, 0xff8a2a, 0x2ad0ff, 0xc03aff].map((c) => new THREE.Color(c));
    const pale = new THREE.Color(0x9ab0c8);
    // lasers from a mast behind the watchers, a fan on either side
    const fans = [0x18ff50, 0xff2a3a, 0x3a6aff].map((c, n) => {
      const fan = new THREE.Group();
      const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
      for (let i = 0; i < 7; i++) { const g = new THREE.CylinderGeometry(0.012, 0.03, 17, 4).translate(0, 8.5, 0).rotateX(-Math.PI / 2 + 0.36); g.rotateY((i - 3) * 0.13); fan.add(new THREE.Mesh(g, m)); }
      fan.position.set(9950.6 + (n - 1) * 0.5, 4.3, 221.9);
      group.add(fan);
      return fan;
    });
    return [(t) => {
      const s = t % 90;
      const on = s < 48;
      const swell = Math.min(1, s / 3, Math.max(0, (48 - s) / 3));
      map.offset.y = -(t * 1.1) % 1;
      for (const { me, m, i } of spots) {
        const dance = 2.6 + 2.2 * Math.sin(t * 0.9 + i * 1.25) + 1.5 * Math.max(0, Math.sin(t * 2.3 + i * 0.7)) + (i === 2 ? 1.4 : 0);
        me.scale.set(1 + 0.08 * Math.sin(t * 9 + i), 0.75 + (on ? Math.max(0.3, dance) * swell : 0.12 * Math.sin(t * 2 + i)), 1);
        const q = t * 0.22 + i * 0.4;
        m.color.copy(pale);
        if (on) m.color.lerp(new THREE.Color().copy(hues[Math.floor(q) % 6]).lerp(hues[Math.floor(q + 1) % 6], q % 1).multiplyScalar(1.5), swell);
      }
      fans.forEach((q, n) => { q.visible = on && s > 4 && Math.floor(t * 0.4 + n) % 3 !== 0; q.rotation.y = Math.sin(t * (0.6 + n * 0.17) + n * 2) * 0.5; q.rotation.x = Math.sin(t * 0.9 + n) * 0.12; });
    }];
  });
}

// ---- the tavern

function tavern(b: WorldBuilder, f: Fitout, px: readonly Px[], name: Px): void {
  const T = TAVERN;
  const HINT = 'a mystic mule, falls water with a bite, root beer';
  f.bar(T.x, T.z, T.w, T.d, { top: 0x2a1812, front: 0x6a3020, trim: 0xb8863a, stool: 0x8a4a48, glow: 0xffa040, bartender: [0xe8dcc8, 0x5a1a16] }, 'sam-tavern', 'Mystic Falls Tavern (Sam’s Town)', HINT, 61);
  b.shopSpots.push({ kind: 'bar', catalog: 'sam-tavern', position: new THREE.Vector3(T.x - T.w / 2 + 0.8, 0, T.z - T.d / 2 - 1.3), end: new THREE.Vector3(T.x + T.w / 2 - 0.8, 0, T.z - T.d / 2 - 1.3), radius: 2, label: 'Mystic Falls Tavern (Sam’s Town)', hint: HINT });
  const posts = [T.x0 + 0.5, T.x0 + 5.1, T.x1 - 5.1, T.x1 - 0.5].flatMap((x) => [T.z0 + 0.5, T.z1 - 0.5].map((z) => [x, z] as const)).concat([[T.x0 + 0.5, T.z], [T.x1 - 0.5, T.z]]);
  for (const [x, z] of posts) b.collider(x - 0.18, x + 0.18, z - 0.18, z + 0.18, 0, 3.6, true);
  f.draw((k, _p, sheet) => {
    const m = vcMat(0.6);
    const [cx, cz, w, d] = [(T.x0 + T.x1) / 2, (T.z0 + T.z1) / 2, T.x1 - T.x0, T.z1 - T.z0];
    for (const [x, z] of posts) { k.box(m, WINE, x, 1.8, z, 0.26, 3.6, 0.26); k.box(m, OAK, x, 0.3, z, 0.4, 0.6, 0.4); k.box(m, OAK, x, 3.1, z, 0.36, 0.12, 0.36); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + dx * 1.2 > T.x0 && x + dx * 1.2 < T.x1 && z + dz * 1.2 > T.z0 && z + dz * 1.2 < T.z1) log(k, [x, 2.8, z], [x + dx * 0.6, 3.5, z + dz * 0.6], 0.06, WINE, 5); }
    // the ceiling of boards, a deep brow with brackets, a rail on the deck over it
    k.box(m, 0x54301f, cx, 3.66, cz, w, 0.12, d);
    for (let i = 0; i < 12; i++) k.box(m, 0x3e2218, T.x0 + 0.7 + (i * (w - 1.4)) / 11, 3.57, cz, 0.12, 0.1, d - 0.2);
    for (const [x, z, l, ry] of [[cx, T.z1, w, 0], [cx, T.z0, w, Math.PI], [T.x1, cz, d, Math.PI / 2], [T.x0, cz, d, -Math.PI / 2]] as const) k.at(x, 0, z, ry, () => {
      k.box(m, WINE, 0, 3.86, 0.02, l + 0.1, 0.66, 0.16); k.box(m, 0x8a3e2c, 0, 4.26, 0.2, l + 0.7, 0.18, 0.6); k.box(m, WINE, 0, 4.4, 0.34, l + 1, 0.1, 0.9);
      const n = Math.round(l / 0.9);
      for (let i = 0; i <= n; i++) k.box(m, 0x8a3e2c, -l / 2 + (i * l) / n, 4, 0.22, 0.14, 0.4, 0.34);
      k.box(m, IRON, 0, 5.35, -0.1, l, 0.09, 0.12);
      for (let i = 0; i * 0.24 < l; i++) k.box(m, IRON, -l / 2 + i * 0.24, 4.9, -0.1, 0.05, 0.86, 0.05);
      for (let i = 0; i <= 3; i++) { k.box(m, WINE, -l / 2 + (i * l) / 3, 4.95, -0.1, 0.22, 1.1, 0.22); ball(k, vcMat(0.4), 0xb8863a, [-l / 2 + (i * l) / 3, 5.58, -0.1], [0.12, 0.12, 0.12], 8); }
      // heads of steers
      for (const u of l > 12 ? [-4.6, 4.6] : [0]) { ball(k, vcMat(0.9), 0x6a3c24, [u, 4.7, 0.5], [0.17, 0.27, 0.2], 9, 0, 0.3); ball(k, vcMat(0.9), 0xd8c8b0, [u, 4.5, 0.64], [0.1, 0.1, 0.09], 7); for (const s of [-1, 1]) tail(k, vcMat(0.5), 0xe8e0cc, [[u + s * 0.12, 4.86, 0.48], [u + s * 0.44, 4.9, 0.5], [u + s * 0.66, 5.12, 0.56]], 0.05, 0.015, 6); }
    });
    k.box(m, 0x4a3a30, cx, 4.44, cz, w, 0.06, d);
    for (const [z, ry] of [[T.z1 + 0.5, 0], [T.z0 - 0.5, Math.PI]] as const) k.at(cx, 4.02, z, ry, () => { k.box(m, 0x2a1812, 0, 0, 0, 5.4, 0.78, 0.12); sheet.quad(k, name, 0, 0, 0.07, 5.2, 0.68); });
    for (const [i, x] of [T.x0 + 2.6, cx, T.x1 - 2.6].entries()) { lamp(k, x, 3, T.z0 + 1.6, 1.3); lamp(k, x, 3, T.z1 - 1.6, 1.3); tv(k, sheet, px[i], x, 3.05, T.z + 0.06, 1.2, 0); tv(k, sheet, px[(i + 1) % 3], x, 3.05, T.z - 0.06, 1.2, Math.PI); k.box(m, IRON, x, 3.44, T.z, 0.06, 0.3, 0.06); }
    for (let i = 0; i < 26; i++) for (const z of [T.z0 - 0.62, T.z1 + 0.62]) k.box(glowMat(), 0xffcf80, T.x0 + 0.3 + i * 0.58, 4.3, z, 0.06, 0.08, 0.06);
  });
  for (const [i, [x, z]] of [[9947.6, 241.6], [9951.4, 242.4], [9956.6, 242.2], [9960.6, 241.4]].entries()) patioTable(f, x, z, OAK, 0x5a3626, IRON, i % 3);
}

export function buildSamsTownPark(b: WorldBuilder): void {
  roomShell(b, { name: 'Mystic Falls Park Atrium (Sam’s Town)', ...PARK, openings: [{ side: 'south', at: HALL_TO_PARK.x, width: HALL_TO_PARK.half * 2, h: 4.3 }, { side: 'west', at: CASINO_TO_PARK.z, width: CASINO_TO_PARK.half * 2, h: 4.3 }], floor: carpet('sam-soil', '#33291c', (g, S) => { for (let i = 0; i < 900; i++) { g.fillStyle = ['#46381f', '#2a3a1c', '#241c12', '#54422a', '#38502a'][i % 5]; g.beginPath(); g.ellipse((i * 197) % S, (i * 331) % S, 4 + (i % 7), 2 + (i % 4), i, 0, 7); g.fill(); } }), tile: 4, wall: 0xb8a888, trim: 0x7a5a48, ceiling: null, lamp: 0xffe2b4, power: 20 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  houses(f);
  glassRoof(b, f);
  mountain(b, f);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: HALL_TO_PARK.x, width: HALL_TO_PARK.half * 2 }, { side: 'west', at: CASINO_TO_PARK.z, width: CASINO_TO_PARK.half * 2 }]);
  gate.height = h + 8;
  show(b, gate);

  // ---- the walks, the banks, the bridges
  f.draw((k) => {
    const paved = (g: THREE.BufferGeometry, c: number): void => k.add(g, flagMat(), c);
    paved(flat(PROMENADE, 0.044, 2.4), 0xb8aa98); paved(flat(PLAZA, 0.046, 2.4), 0xb8aa98); paved(flat(YARD, 0.045, 2.4), 0xa89684);
    for (const [line, w] of WAYS) paved(ribbon(line, w, 0.042, 2.4), 0xb8aa98);
    const dry = (x: number, z: number): boolean => BRIDGES.some((q) => pointIn(q, x, z, 0.1));
    edging(b, k, strip(FLOW, WET + 0.3), ROCK, 5, [0.7, 1.2], (x, z) => dry(x, z) || inRing(x, z, POOL_RING) || inRing(x, z, POND));
    edging(b, k, POOL_RING, ROCK, 6, [0.9, 1.5], (x, z) => z < 207 || toLine(x, z, FLOW) < 1);
    edging(b, k, POND, ROCK, 7, [0.8, 1.3], (x, z) => toLine(x, z, FLOW) < 1);
  });
  // (nobody wades: the water is shut but for the bridges)
  const wet: [number, number, number, number][] = [];
  for (let x = 9930; x < 9962; x += 0.8) for (let z = 206; z < 244; z += 0.8) if (inWater(x + 0.4, z + 0.4) && !BRIDGES.some((q) => pointIn(q, x + 0.4, z + 0.4, 0.35))) { const l = wet[wet.length - 1]; if (l && l[0] === x && Math.abs(l[3] - z) < 0.01) l[3] = z + 0.8; else wet.push([x, x + 0.8, z, z + 0.8]); }
  for (const [a, c, p, q] of wet) b.collider(a, c, p, q, 0, 0.95, true);
  for (const q of BRIDGES) {
    const n = 14;
    const up = (t: number): number => 0.06 + 0.27 * Math.sin(t * Math.PI);
    for (let i = 0; i < n; i++) b.collider(q.x0 + ((q.x1 - q.x0) * i) / n, q.x0 + ((q.x1 - q.x0) * (i + 1)) / n, q.z - q.half, q.z + q.half, 0, up((i + 0.5) / n), false);
    for (const s of [-1, 1]) b.collider(q.x0 + 0.4, q.x1 - 0.4, q.z + s * q.half - 0.08, q.z + s * q.half + 0.08, 0, 1.5, true);
    f.draw((k) => {
      const m = vcMat(0.85);
      for (let i = 0; i < 30; i++) { const t = (i + 0.5) / 30; k.box(m, [0x7a5a40, 0x6c4e36, 0x84644a][i % 3], q.x0 + (q.x1 - q.x0) * t, up(t) - 0.04, q.z, (q.x1 - q.x0) / 30 - 0.02, 0.08, q.half * 2, 0, 0, Math.cos(t * Math.PI) * 0.12); }
      for (const s of [-1, 1]) {
        const at = (t: number, y: number): [number, number, number] => [q.x0 + (q.x1 - q.x0) * t, up(t) + y, q.z + s * q.half];
        for (let i = 0; i < 8; i++) { log(k, at(i / 8, 1), at((i + 1) / 8, 1), 0.06, TIMBER, 6); log(k, at(i / 8, 0.2), at((i + 1) / 8, 0.2), 0.045, TIMBER, 5); }
        for (let i = 0; i <= 4; i++) log(k, at(i / 4, -0.2), at(i / 4, 1.12), 0.085, TIMBER, 7);
        for (let i = 1; i < 32; i++) if (i % 8) log(k, at(i / 32, 0.2), at(i / 32, 1), 0.024, 0x2e221a, 4);
      }
    });
  }
  f.draw((k) => {
    rail(b, k, [[9941.4, 214.1], [9961.4, 214.1]]);
    rail(b, k, [[9926.7, 217], [9926.7, 225.6]]); rail(b, k, [[9926.2, 231.4], [9925.8, 235.4], [9927.6, 240.2], [9928.9, 243]]); rail(b, k, [[9943.6, 232.4], [9943.9, 238.8]]); rail(b, k, [[9927.6, 205.4], [9933.6, 204.6]]);
    for (const [x, z, a] of [[9926.9, 211.4, 0.4], [9926.9, 226.6, 0], [9925.8, 238, 0.2], [9934.6, 203.8, -1], [9932.4, 212.6, -1.4], [9944, 221.6, 1.6], [9956.6, 222.4, 1.7], [9943.6, 227, 0.2], [9943.8, 240, 0], [9934.6, 231.6, 1.5]] as const) lantern(b, k, x, z, a);
  });

  // ---- trees, leaves, stones
  f.draw((k) => {
    for (const [i, [x, z, top, r]] of ([[9929.6, 208.6, 8.2, 3], [9930.4, 219.8, 9, 3.3], [9931.2, 225.4, 7.4, 2.6], [9941.6, 223.8, 8.8, 3], [9947.4, 224.2, 7.6, 2.4], [9959.4, 224, 8.4, 2.6], [9930, 233.6, 9.2, 3.2], [9941.8, 241.6, 8.2, 2.8], [9942.4, 235.6, 7, 2.2], [9936.4, 206.4, 8.6, 2.8], [9929.4, 244.4, 7.2, 2.2], [9940.2, 245, 7.4, 2.3]] as const).entries()) if (green(x, z, 0.05)) fig(b, k, x, z, top, r, i + 1);
  });
  f.draw((k) => {
    owl(b, k, 9938, 217.6, 5.2);
    let n = 0;
    for (let x = x0 + 1; x < x1; x += 1.02) for (let z = z0 + 1; z < z1; z += 1.02) {
      const [i, j] = [Math.round(x * 3), Math.round(z * 3)];
      const [px, pz] = [x + (pick(i, j, 1) - 0.5) * 0.7, z + (pick(i, j, 2) - 0.5) * 0.7];
      if (!green(px, pz, 0.42)) continue;
      const t = pick(i, j, 3);
      n++;
      if (t < 0.13 && green(px, pz, 0.9)) banana(k, px, pz, 2.2 + pick(i, j, 4) * 1.5, n);
      else if (t < 0.44) for (let q = 0; q < 7; q++) { const a = (q / 7) * 6.28 + n; const s = 0.62 + pick(q, n, 5) * 0.36; const y = 0.36 + pick(q, n, 6) * 0.44; log(k, [px, 0, pz], [px + Math.sin(a) * 0.3, y, pz + Math.cos(a) * 0.3], 0.012, 0x5a7a3a, 4); card(k, 'monstera', px + Math.sin(a) * 0.3, y, pz + Math.cos(a) * 0.3, s * 0.86, s, a, 1.15 + pick(n, q, 7) * 0.4, GREENS[(q + n) % 5]); }
      else if (t < 0.72) for (let q = 0; q < 8; q++) { const a = (q / 8) * 6.28 + n; card(k, 'fern', px, 0.04, pz, 0.42, 1 + pick(q, n, 8) * 0.35, a, 0.62 + pick(n, q, 9) * 0.4, [0x5c9a40, 0x4c8a38, 0x6ea84a][q % 3]); }
      else if (t < 0.9) for (let q = 0; q < 4; q++) card(k, 'ivy', px + (q - 1.5) * 0.24, 0.02, pz, 1, 0.7, q * 0.9 + n, 0.5, GREENS[(q + n) % 5]);
      else { k.add(boulder(n, 0.9 + pick(i, j, 10) * 0.8, 0.5 + pick(i, j, 11) * 0.5, 0.8), stoneMat(), ROCK[n % 5], px, 0, pz, n); if (n % 2) { k.box(glowMat(), 0xffd48a, px + 0.6, 0.16, pz + 0.3, 0.1, 0.1, 0.1); } b.collider(px - 0.35, px + 0.35, pz - 0.3, pz + 0.3, 0, 0.5, true); }
    }
  });

  // ---- who sells what
  const px = screens(f, 3, 160, 90);
  const name = f.sheet.text(480, 62, 'MYSTIC FALLS TAVERN', '#ffe2a0', '#2a1812', RUSTIC);
  const welcome = f.sheet.add(440, 150, (g, w, hh) => { g.fillStyle = '#4a2c1a'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#d8a850'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, hh - 16); g.textAlign = 'center'; g.fillStyle = '#ffe6b0'; g.font = `italic bold 30px Georgia, serif`; g.fillText('Welcome to', w / 2, 46); g.font = `bold 50px ${RUSTIC}`; g.fillText('MYSTIC FALLS', w / 2, 92, w * 0.84); g.font = `bold 27px ${RUSTIC}`; g.fillText('P A R K', w / 2, 126); });
  const wish = f.sheet.text(140, 67, 'MAKE A WISH', '#ffe6a4', '#7a2018', RUSTIC, 'A COIN, ANY COIN');
  const times = f.sheet.add(170, 150, (g, w, hh) => { g.fillStyle = '#231712'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#c89a4a'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, hh - 10); g.textAlign = 'center'; g.fillStyle = '#ffe0a0'; g.font = `bold 21px ${RUSTIC}`; g.fillText('LASER, LIGHT', w / 2, 34, w * 0.84); g.fillText('& WATER', w / 2, 57, w * 0.84); g.fillStyle = '#ffffff'; g.font = 'bold 15px Arial'; for (const [i, t] of ['FREE, AND AGAIN', 'IN A MINUTE', 'FRONT ROW GETS WET', 'CATS AT OWN RISK'].entries()) g.fillText(t, w / 2, 82 + i * 18, w * 0.84); });
  tavern(b, f, px, name);
  f.food(9928, z0 + 1.06, 0, 9, 3.9, 0x4a2a1a, { text: 'THE IRON SKILLET', fg: '#ffe6b0', bg: '#2a1610', family: RUSTIC, sub: 'STEAKS AND CHOPS BY THE FALLS' }, 'sam-steak', 'The Iron Skillet Steakhouse (Sam’s Town)', 'a ribeye as big as he is, prime rib, a cowboy bean pot', 0xffb050, [0x8a3a22, 0xe0b070], { shirt: 0xf4f0e4, vest: 0x5a1a16 });
  f.shop(x0 + 0.5, 234, Math.PI / 2, 8.4, 3.7, OAK, { text: 'GENERAL STORE', fg: '#ffe6a4', bg: '#7a2018', family: RUSTIC }, 'sam-store', 'Mystic Falls General Store (Sam’s Town)', 'a wolf that howls, a bottle of the falls, licorice whips');
  for (const [i, [x, z]] of [[9922.4, 201.4], [9926.6, 202], [9931, 201.4]].entries()) patioTable(f, x, z, OAK, 0x5a3626, IRON, (i + 1) % 3);
  fixtureSpot(b, { catalog: 'sam-falls', label: 'The Wishing Rail (Mystic Falls Park)', hint: 'toss a coin in the pool and see', x: 9947.6, z: 215.3, ex: 9953.4, ez: 215.3, radius: 1.5 });
  f.draw((k, _p, sheet) => {
    // the box for the coins on the rail, the board with the times
    k.at(9950.5, 0, 214.1, 0, () => {
      const [wood, brass] = [vcMat(0.75), vcMat(0.35, 0.7)];
      k.box(wood, 0x5a3626, 0, 1.24, 0, 0.56, 0.36, 0.3); k.box(wood, 0x7a2018, 0, 1.52, 0.05, 0.62, 0.03, 0.24, 0, 0.55); k.box(wood, 0x7a2018, 0, 1.52, -0.05, 0.62, 0.03, 0.24, 0, -0.55);
      for (const s of [-1, 1]) { k.box(brass, 0xc89a44, s * 0.265, 1.24, 0.153, 0.03, 0.36, 0.008); k.box(brass, 0xc89a44, 0, 1.24 + s * 0.165, 0.153, 0.56, 0.03, 0.008); }
      sheet.quad(k, wish, 0, 1.27, 0.156, 0.46, 0.22); k.box(brass, 0xc89a44, 0, 1.115, 0.156, 0.2, 0.045, 0.012); k.box(wood, 0x0c0806, 0, 1.115, 0.164, 0.13, 0.012, 0.004);
    });
    k.at(9942.2, 0, 220.8, 0.4, () => { for (const s of [-0.7, 0.7]) k.box(vcMat(0.8), TIMBER, s, 1, 0, 0.12, 2, 0.12); k.box(vcMat(0.8), TIMBER, 0, 1.4, 0, 1.5, 1.24, 0.08); for (const r of [0, Math.PI]) k.at(0, 1.4, 0, r, () => sheet.quad(k, times, 0, 0, 0.05, 1.3, 1.12)); });
    // the timber gates over both ways in
    for (const [x, z, ry] of [[HALL_TO_PARK.x, z1 - 0.9, 0], [x0 + 0.9, CASINO_TO_PARK.z, -Math.PI / 2]] as const) k.at(x, 0, z, ry, () => {
      for (const s of [-1, 1]) { log(k, [s * 4.2, 0, 0], [s * 4.2, 4.6, 0], 0.22, 0x5a3c28, 9); log(k, [s * 4.2, 3.6, 0], [s * 3.2, 4.5, 0], 0.11, 0x5a3c28, 7); lamp(k, s * 4.2, 2.6, 0.36, 1.2); lamp(k, s * 4.2, 2.6, -0.36, 1.2); }
      log(k, [-4.8, 4.6, 0], [4.8, 4.6, 0], 0.24, 0x5a3c28, 9);
      k.box(vcMat(0.7), 0x3a2214, 0, 5.5, 0, 4.7, 1.6, 0.14);
      for (const r of [0, Math.PI]) k.at(0, 5.5, 0, r, () => sheet.quad(k, welcome, 0, 0, 0.08, 4.5, 1.46));
    });
    // the mast of the lasers
    k.cyl(vcMat(0.6, 0.3), IRON, 9950.6, 2, 222.1, 0.08, 0.12, 4, 8); k.box(vcMat(0.5, 0.4), 0x17181c, 9950.6, 4.3, 222.1, 1.7, 0.5, 0.5); for (const [i, c] of [0x18ff50, 0xff2a3a, 0x3a6aff].entries()) k.cyl(glowMat(), c, 9950.1 + i * 0.5, 4.3, 221.83, 0.07, 0.07, 0.03, 8, 0, Math.PI / 2);
  });
  b.collider(9950.4, 9950.8, 221.9, 222.3, 0, 4, true);
  b.collider(9941.4, 9943, 220.4, 221.2, 0, 2, true);
  for (const s of [-1, 1]) { b.collider(HALL_TO_PARK.x + s * 4.2 - 0.22, HALL_TO_PARK.x + s * 4.2 + 0.22, z1 - 1.12, z1 - 0.68, 0, 4.5, true); b.collider(x0 + 0.68, x0 + 1.12, CASINO_TO_PARK.z + s * 4.2 - 0.22, CASINO_TO_PARK.z + s * 4.2 + 0.22, 0, 4.5, true); }
  // benches along the walk and before the show
  for (const [x, z, rot] of [[9919.9, 223.4, Math.PI / 2], [9919.9, 243, Math.PI / 2], [9919.9, 205.6, Math.PI / 2], [9945.6, 219.8, Math.PI], [9956.4, 220, Math.PI], [9925, 219.4, -Math.PI / 2]] as const) {
    const [c, s] = [Math.abs(Math.cos(rot)), Math.abs(Math.sin(rot))];
    f.solid(x - c * 0.95 - s * 0.3, x + c * 0.95 + s * 0.3, z - s * 0.95 - c * 0.3, z + s * 0.95 + c * 0.3, 0.5, (k) => k.at(x, 0, z, rot, () => { for (const [y, n] of [[0.46, 0.12], [0.46, -0.1], [0.72, -0.26], [0.92, -0.29]] as const) k.box(vcMat(0.7), OAK, 0, y, n, 1.9, y > 0.5 ? 0.14 : 0.06, y > 0.5 ? 0.05 : 0.19); for (const u of [-0.85, 0.85]) { k.box(vcMat(0.6, 0.4), IRON, u, 0.23, 0, 0.07, 0.46, 0.46); k.box(vcMat(0.6, 0.4), IRON, u, 0.72, -0.31, 0.07, 0.6, 0.06); } }));
    const n: [number, number] = [Math.sin(rot), Math.cos(rot)];
    for (const u of [-0.5, 0.5]) b.seat({ kind: 'bench', x: x + Math.cos(rot) * u + n[0] * 0.02, y: 0, z: z - Math.sin(rot) * u + n[1] * 0.02, h: 0.5, yaw: rot, furniture: true, reach: 1.4 });
  }
  idlers(f, [[9943, 215, Math.PI, 0x2a5ad8], [9943.9, 215.1, Math.PI, 0xd83a3a], [9945.8, 215, Math.PI, 0xf2f2f2], [9955.4, 215, Math.PI, 0x2a9a5a], [9956.3, 215.2, Math.PI, 0xe8a02a], [9958.4, 215, Math.PI, 0x8a3ad8], [9960, 215.4, Math.PI - 0.3, 0x3ab8c8], [9921.4, 226.6, 1, 0xc8c0a8], [9922.4, 227.2, -2.2, 0xd86aa8], [9938, 228.6, Math.PI, 0x5a6a3a]]);
  b.light(0x9a6aff, 16, 22, 9950, 3.4, 212.4, 0.9);
  b.light(0xffb468, 14, 17, TAVERN.x, 3, TAVERN.z + 3.2, 0.9);
  b.light(0xffd098, 12, 20, 9923, 4, 232, 0.9);
  b.light(0xffc080, 12, 18, 9925, 4, 203, 0.9);
  f.finish('samstown-park', gate);
}
