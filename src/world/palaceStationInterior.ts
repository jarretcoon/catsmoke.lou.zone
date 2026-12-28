import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { askewPassage, askewPassageWest, doorLine, doorLineX } from './askewPassage';
import { buildCasinoFloor } from './casinos';
import { GUEST_SHIRTS, Kit, additiveMat, glassMat, glowMat, kitSeat, ropeLine, vcMat, type PeopleLists } from './interiorKit';
import { by, foot, idlers, screens, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { mat } from './props';
import { mapGlow, type Px } from './themedKit';
import { looksUsable } from './usable';
import { ceilRect, floorRect, gateOf, type SignSheet } from './walkinKit';
import { CASINO, DOOR, HOTEL_DOOR, HOTEL_PASSAGE, LOBBY, PASSAGE, TO_BINGO, TO_DOOR, TO_FOOD, TO_LOUNGE, TO_SPORTS, TO_WALK } from '../realMap/palaceStationFacts.ts';
import './palaceStationCatalogs';

/*
 * Palace Station on Sahara, a locals' house: a carpet of big sharp triangles in brown, orange, teal and lavender; a ceiling of white folded panels with long
 * dark-rimmed trays let into it, orange light round their edges and an octagon of hanging amber slats in each; square columns with a chevron of pale wood ribs;
 * the stadium with its two baccarat screens; and in the middle of the floor the Oyster Bar, eighteen stools round six steam kettles, and its line. This file has the
 * doors and the casino; the rooms round it are in palaceStationRooms.ts.
 */
export const NAME = 'Palace Station';
export const COAL = 0x1f1b22;
export const BRONZE = 0x8f6238;
export const OAK = 0xc79a68;
export const WALNUT = 0x43291c;
export const TRAVERTINE = 0xd8c6ab;
export const AMBER = 0xffa84a;
export const SANS = '"Arial Black", Impact, sans-serif';

export const seeded = (s: number) => (): number => (s = (s * 16807) % 2147483647) / 2147483647;
export const shirt = (i: number): number => GUEST_SHIRTS[Math.abs(Math.round(i)) % GUEST_SHIRTS.length];

// ---------------------------------------------------------------- what the floors and the ceiling are made of

/** The carpet: big long triangles, no two alike. */
export const triangles = (): THREE.MeshStandardMaterial =>
  carpet('palace-floor', '#2a1c17', (ctx, S) => {
    const r = seeded(2411);
    const [n, m] = [4, 7];
    const shove = Array.from({ length: n * m }, () => [(r() - 0.5) * 0.72, (r() - 0.5) * 0.72]);
    const tone = Array.from({ length: n * m * 2 }, () => Math.floor(r() * 20));
    const way = Array.from({ length: n * m }, () => r() < 0.5);
    const TONES = ['#2a1c17', '#2a1c17', '#2a1c17', '#33221b', '#33221b', '#33221b', '#46301f', '#46301f', '#5a3d28', '#5a3d28', '#c9834a', '#d8925a', '#b8733c', '#3a7f90', '#468c9c', '#2f6877', '#8b8494', '#9a93a4', '#78717f', '#3b2a22'];
    const cell = (i: number, j: number): number => ((i + n) % n) * m + ((j + m) % m);
    const at = (i: number, j: number): [number, number] => {
      const [dx, dy] = shove[cell(i, j)];
      return [((i + dx) * S) / n, ((j + dy) * S) / m];
    };
    const tri = (c: string, ...p: [number, number][]): void => {
      ctx.fillStyle = c;
      ctx.strokeStyle = c;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const [q, [x, y]] of p.entries()) ctx[q ? 'lineTo' : 'moveTo'](x, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    for (let i = -1; i <= n; i++) for (let j = -1; j <= m; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const q = cell(i, j);
      if (way[q]) {
        tri(TONES[tone[q * 2]], a, b, c);
        tri(TONES[tone[q * 2 + 1]], a, c, d);
      } else {
        tri(TONES[tone[q * 2]], a, b, d);
        tri(TONES[tone[q * 2 + 1]], b, c, d);
      }
    }
  });

/** The folded ceiling: low pyramids, their tips never in the middle, painted as light falls on them. */
export const facets = (): THREE.MeshBasicMaterial =>
  mapGlow(
    carpet('palace-facets', '#cfc8cc', (ctx, S) => {
      const r = seeded(77);
      const n = 4;
      const q = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const [x, y] = [i * q, j * q];
        const [tx, ty] = [x + q * (0.28 + r() * 0.44), y + q * (0.28 + r() * 0.44)];
        const p = [[x, y], [x + q, y], [x + q, y + q], [x, y + q]];
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = ['#f4f0ea', '#dcd6cf', '#b8b0ab', '#cbc4bd'][(k + (r() < 0.25 ? 1 : 0)) % 4];
          ctx.beginPath();
          ctx.moveTo(p[k][0], p[k][1]);
          ctx.lineTo(p[(k + 1) % 4][0], p[(k + 1) % 4][1]);
          ctx.lineTo(tx, ty);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(70,60,70,0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, q, q);
      }
    }, 0.1).map!,
  );

export const travertine = (): THREE.MeshStandardMaterial =>
  carpet('palace-stone', '#d9c8ae', (ctx, S, wrap) => {
    const r = seeded(31);
    for (let i = 0; i < 90; i++) {
      const [x, y, len] = [r() * S, r() * S, 40 + r() * 110];
      const c = ['rgba(176,150,116,0.35)', 'rgba(246,238,222,0.5)', 'rgba(196,172,138,0.4)'][i % 3];
      const h = 1.5 + r() * 5;
      wrap(x, y, len, (px, py) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(px, py, len, h, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.fillStyle = 'rgba(120,98,72,0.6)';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(0, (i * S) / 3, S, 1.6);
      for (let j = 0; j < 2; j++) ctx.fillRect(((j + (i % 2) / 2) * S) / 2, (i * S) / 3, 1.6, S / 3);
    }
  }, 0.55);

// ---------------------------------------------------------------- the pieces the house repeats

/** A box of which only the sides that can be seen are made: Right, Left, Top, Bottom, Front (+z), bacK. A house full of small pieces has thousands of hidden ones. */
export function slab(k: Kit, seen: string, m: THREE.Material, color: number, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rx = 0, rz = 0): void {
  const whole = new THREE.BoxGeometry(w, h, d);
  const g = new THREE.BufferGeometry();
  const sides = [...seen].map((c) => 'RLTBFK'.indexOf(c));
  for (const name of ['position', 'normal', 'uv'] as const) {
    const a = whole.getAttribute(name);
    const n = a.itemSize * 4;
    const out = new Float32Array(sides.length * n);
    for (const [i, s] of sides.entries()) out.set((a.array as Float32Array).subarray(s * n, (s + 1) * n), i * n);
    g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
  g.setIndex(sides.flatMap((_, i) => [0, 2, 1, 2, 3, 1].map((q) => i * 4 + q)));
  k.add(g, m, color, x, y, z, ry, rx, rz);
}

/** Eight corners of a rectangle with its corners cut by `c`, clockwise from above. */
const eight = (hw: number, hd: number, c: number): [number, number][] => [[-hw + c, -hd], [hw - c, -hd], [hw, -hd + c], [hw, hd - c], [hw - c, hd], [-hw + c, hd], [-hw, hd - c], [-hw, -hd + c]];
const tint = new THREE.Color();
/** A flat eight-cornered sheet that looks down: `edge` round its rim, `mid` from `in` metres inward. */
function glowSheet(k: Kit, x: number, y: number, z: number, hw: number, hd: number, c: number, inward: number, edge: number, mid: number): void {
  const [o, i] = [eight(hw, hd, c), eight(hw - inward, hd - inward, Math.max(0.05, c - inward * 0.4))];
  const at: number[] = [];
  const col: number[] = [];
  const put = (p: [number, number], q: number): void => {
    at.push(p[0], 0, p[1]);
    tint.setHex(q);
    col.push(tint.r, tint.g, tint.b);
  };
  for (const p of o) put(p, edge);
  for (const p of i) put(p, mid);
  put([0, 0], mid);
  const ix: number[] = [];
  for (let n = 0; n < 8; n++) {
    const m = (n + 1) % 8;
    ix.push(n, m, 8 + m, n, 8 + m, 8 + n, 8 + n, 8 + m, 16);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, n) => (n % 3 === 1 ? -1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(34), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  k.painted(g, glowMat(), x, y, z);
}
/** Boards along the eight sides, `out` metres wide outward. */
function rim(k: Kit, m: THREE.Material, color: number, x: number, y: number, z: number, hw: number, hd: number, c: number, out: number, h: number): void {
  const p = eight(hw + out / 2, hd + out / 2, c + out * 0.29);
  for (let n = 0; n < 8; n++) {
    const [[ax, az], [bx, bz]] = [p[n], p[(n + 1) % 8]];
    k.box(m, color, x + (ax + bx) / 2, y, z + (az + bz) / 2, Math.hypot(bx - ax, bz - az) + out * 0.42, h, out, -Math.atan2(bz - az, bx - ax));
  }
}

/** A long tray in the ceiling at `y`: a dark rim that hangs below it, a line of orange light round the inside, warm plaster within. */
export function tray(k: Kit, x: number, y: number, z: number, hw: number, hd: number, cut = 2): void {
  glowSheet(k, x, y - 0.03, z, hw, hd, cut, 1.5, 0xf08a3c, 0x6e3a34);
  rim(k, vcMat(0.6), COAL, x, y - 0.19, z, hw, hd, cut, 0.62, 0.38);
  rim(k, glowMat(), 0xffc070, x, y - 0.2, z, hw - 0.07, hd - 0.07, cut, 0.05, 0.05);
}

/** One of the house's lamps under a ceiling at `y`: an octagon of uneven bronze rectangles round amber slats of every length. */
export function slatLamp(k: Kit, x: number, y: number, z: number, r = 1.75, tall = 1.15): void {
  const c = r * 0.586;
  glowSheet(k, x, y - 0.05, z, r + 0.62, r + 0.62, c + 0.36, 0.7, 0xe0502c, 0x8a2a1e);
  rim(k, vcMat(0.6), COAL, x, y - 0.2, z, r + 0.62, r + 0.62, c + 0.36, 0.42, 0.34);
  const m = vcMat(0.35, 0.7);
  const p = eight(r, r, c);
  const rnd = seeded(Math.abs(Math.round(x * 31 + z * 17)) + 5);
  const [top, low] = [y - 0.22, y - 0.22 - tall];
  for (let n = 0; n < 8; n++) {
    const [[ax, az], [bx, bz]] = [p[n], p[(n + 1) % 8]];
    const len = Math.hypot(bx - ax, bz - az);
    k.at(x + (ax + bx) / 2, 0, z + (az + bz) / 2, -Math.atan2(bz - az, bx - ax), () => {
      const bar = (u: number, v: number, w: number, h: number): void => slab(k, w > h ? 'TBFK' : 'RLFK', m, BRONZE, u, v, 0, w, h, 0.045);
      for (const v of [top, top - tall * 0.42, low]) bar(0, v, len + 0.04, 0.05);
      for (const u of [-0.5, -0.22 + rnd() * 0.1, 0.16 + rnd() * 0.12]) bar(u * len, (top + low) / 2, 0.045, tall);
      bar((rnd() - 0.5) * len * 0.4, top - tall * (0.16 + rnd() * 0.1), len * 0.45, 0.04);
      bar((rnd() - 0.5) * len * 0.5, top - tall * (0.6 + rnd() * 0.12), len * 0.4, 0.04);
    });
  }
  // the slats: bright at the head, deep orange at the foot
  const slat = (px: number, pz: number, len: number, turn: number, q: number): void => {
    const g = new THREE.PlaneGeometry(0.19, len);
    const at = g.getAttribute('position');
    const col = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      tint.setHex(at.getY(i) > 0 ? [0xffd9a0, 0xffc684, 0xffe2b4][q % 3] : [0xf0863a, 0xd8602a, 0xffa04a, 0xe87434][q % 4]);
      col.set([tint.r, tint.g, tint.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    k.painted(g.clone(), glowMat(), px, top + 0.06 - len / 2, pz, turn);
    k.painted(g, glowMat(), px, top + 0.06 - len / 2, pz, turn + Math.PI);
  };
  let q = 0;
  for (const [ring, n, base] of [[0.82, 26, 0.95], [0.54, 16, 1.3], [0.24, 7, 1.5]] as const) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ring;
    slat(x + Math.cos(a) * r * ring, z + Math.sin(a) * r * ring, base * tall * (0.78 + rnd() * 0.42), -a + Math.PI / 2 + (rnd() - 0.5) * 0.7, q++);
  }
}

/** A square column: pale wood ribs in a chevron on two sides, stone on the other two, bronze up the edges. */
export function ribColumn(k: Kit, x: number, z: number, h: number, w = 1.24): void {
  k.box(vcMat(0.7), TRAVERTINE, x, h / 2, z, w, h, w);
  for (const y of [1.1, 2.2, 3.3, 4.4]) if (y < h) k.box(vcMat(0.8), 0xb7a386, x, y, z, w + 0.006, 0.012, w - 0.1);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(vcMat(0.35, 0.7), BRONZE, x + sx * (w / 2 + 0.02), h / 2, z + sz * (w / 2 + 0.02), 0.13, h, 0.13);
  k.box(vcMat(0.6), COAL, x, 0.09, z, w + 0.08, 0.18, w + 0.08);
  const in0 = w / 2 - 0.02;
  for (const s of [1, -1]) k.at(x, 0, z + (s * w) / 2, s > 0 ? 0 : Math.PI, () => {
    k.box(vcMat(0.7), OAK, 0, h / 2, 0.012, w - 0.06, h, 0.03);
    const tip = h * 0.47;
    const slope = 0.82;
    const half = in0 * slope;
    for (let i = -Math.ceil(h / 0.24); i < Math.ceil(h / 0.24); i++) for (const up of [1, -1]) {
      // above the tip they climb to the left, below it they fall
      const mid = tip + (i * 0.2 + 0.1) * up;
      if ((mid - tip) * up < half + 0.04 || mid < 0.2 + half || mid > h - half) continue;
      slab(k, 'TBF', vcMat(0.65), i % 2 ? 0xd8ae7c : 0xb98a58, 0, mid, 0.045, Math.hypot(in0 * 2, half * 2) - 0.09, 0.075, 0.05, 0, 0, -Math.atan(slope) * up);
    }
  });
}

/** A high stool with a back, its sitter looking along `rot`. The seat is 0.86 up. */
export function highStool(k: Kit, x: number, z: number, rot: number, seat: number, back: number, leg = 0x2a1a14): void {
  k.at(x, 0, z, rot, () => {
    for (const s of [-1, 1]) for (const t of [-1, 1]) slab(k, 'RLFK', vcMat(0.6), leg, s * 0.18, 0.39, t * 0.18, 0.045, 0.78, 0.045);
    slab(k, 'TFK', vcMat(0.6), leg, 0, 0.26, 0.18, 0.36, 0.035, 0.03);
    k.box(vcMat(0.65), seat, 0, 0.81, 0, 0.46, 0.1, 0.44);
    k.box(vcMat(0.65), back, 0, 1.08, -0.235, 0.46, 0.5, 0.07, 0, -0.08);
    kitSeat(k, 'stool', 0, 0, 0.86, 0);
  });
}

/** Stone underfoot in a way through, over whatever the rooms on both sides of it have. */
export function sill(b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, y = 0.0345): void {
  const k = new Kit();
  floorRect(k, travertine(), x0, x1, z0, z1, y, 3);
  k.flush(b.root);
}

/** The gap between two rooms' walls at the way through: a floor, two cheeks and a lid, so nothing of the old building shows in it. */
export function throat(b: WorldBuilder, along: 'x' | 'z', from: number, to: number, mid: number, half: number, h: number): void {
  const [lo, hi] = [Math.min(from, to), Math.max(from, to)];
  const c = (lo + hi) / 2;
  const cheek = mat(COAL, 0.7);
  for (const s of [-1, 1]) {
    if (along === 'x') b.box(c, 0, mid + s * (half + 0.12), hi - lo, 4.4, 0.24, cheek, true);
    else b.box(mid + s * (half + 0.12), 0, c, 0.24, 4.4, hi - lo, cheek, true);
  }
  if (along === 'x') {
    b.box(c, h, mid, hi - lo, 4.5 - h, half * 2, cheek, true);
    sill(b, lo - 0.5, hi + 0.5, mid - half, mid + half);
  } else {
    b.box(mid, h, c, half * 2, 4.5 - h, hi - lo, cheek, true);
    sill(b, mid - half, mid + half, lo - 0.5, hi + 0.5);
  }
}

/** A name on a dark board, hung in a way through: `rot` the way it looks. `rear`: what is on its back. */
export function nameBoard(k: Kit, sheet: SignSheet, px: Px, x: number, z: number, rot: number, w: number, y = 3.66, rear?: Px): void {
  const h = (w * px[3]) / px[2];
  k.at(x, y, z, rot, () => {
    k.box(vcMat(0.6), COAL, 0, 0, 0, w + 0.3, h + 0.22, 0.1);
    k.box(glowMat(), AMBER, 0, -h / 2 - 0.09, 0.055, w + 0.2, 0.025, 0.01);
    sheet.quad(k, px, 0, 0.02, 0.056, w, h);
    if (rear) sheet.quad(k, rear, 0, 0.02, -0.056, w, h, Math.PI);
  });
}

// ---------------------------------------------------------------- the two ways in

export function buildPalaceDoors(b: WorldBuilder): void {
  const look = { wall: mat(TRAVERTINE, 0.7), floor: mat(0xcbb99d, 0.5), ceiling: mat(0xead9c4, 0.9, 0, { emissive: 0xffd2a0, emissiveIntensity: 0.35 }) };
  askewPassage(b, DOOR, { ...PASSAGE, z0: CASINO.z0 }, look);
  askewPassageWest(b, HOTEL_DOOR, { x1: LOBBY.x0, ...HOTEL_PASSAGE }, look);
  const k = new Kit();
  // walnut along both sides, lamps on it, stone and a dark mat behind the doors
  floorRect(k, travertine(), PASSAGE.x0, PASSAGE.x1, doorLine(DOOR, PASSAGE.x0) + 0.1, CASINO.z0 - 0.5, 0.029, 3);
  floorRect(k, travertine(), doorLineX(HOTEL_DOOR, HOTEL_PASSAGE.z0) + 0.1, LOBBY.x0 + 0.4, HOTEL_PASSAGE.z0, HOTEL_PASSAGE.z1, 0.029, 3);
  for (const [x, s] of [[PASSAGE.x0, 1], [PASSAGE.x1, -1]] as const) {
    const [za, zb] = [doorLine(DOOR, x) + 0.5, CASINO.z0 - 0.7];
    const n = Math.floor((zb - za) / 0.42);
    k.box(vcMat(0.5), WALNUT, x + s * 0.03, 1.9, (za + zb) / 2, 0.06, 3.7, zb - za);
    for (let i = 0; i < n; i++) k.box(vcMat(0.6), i % 2 ? OAK : 0xb48552, x + s * 0.08, 1.85, za + 0.25 + i * 0.42, 0.05, 2.9, 0.16);
    for (let i = 0; i < 3; i++) k.box(glowMat(), 0xffd9a4, x + s * 0.12, 2.5, za + ((i + 0.5) * (zb - za)) / 3, 0.05, 0.62, 0.12);
    k.box(glowMat(), AMBER, x + s * 0.06, 3.68, (za + zb) / 2, 0.06, 0.05, zb - za);
  }
  floorRect(k, vcMat(0.98), DOOR.x - 2.2, DOOR.x + 2.2, -3141.4, -3136.4, 0.032, 2, 0x3a3034);
  for (const z of [-3141, -3138.6, -3136.2]) for (const x of [-134, -130.8]) k.can(x, PASSAGE.h - 0.02, z, 0.13, 0xffe6c0);
  for (const [z, s] of [[HOTEL_PASSAGE.z0, 1], [HOTEL_PASSAGE.z1, -1]] as const) {
    const [xa, xb] = [doorLineX(HOTEL_DOOR, z) + 0.5, LOBBY.x0 - 0.05];
    k.box(vcMat(0.5), WALNUT, (xa + xb) / 2, 1.1, z + s * 0.03, xb - xa, 2.2, 0.06);
    k.box(glowMat(), 0xffd9a4, (xa + xb) / 2, 2.5, z + s * 0.05, 0.6, 0.3, 0.06);
  }
  floorRect(k, vcMat(0.98), -251, -247.6, HOTEL_DOOR.z - 1.5, HOTEL_DOOR.z + 1.5, 0.032, 2, 0x3a3034);
  k.can(-249.4, HOTEL_PASSAGE.h - 0.02, HOTEL_DOOR.z, 0.13, 0xffe6c0);
  k.flush(b.root);
}

// ---------------------------------------------------------------- the casino

const BAR: BarLook = { top: 0x1a181c, front: OAK, trim: BRONZE, stool: 0x5a2a1c, glow: AMBER, bartender: [0x17181c, 0x7a2a1e] };
const [BX, BZ] = [-145.4, -3112.8];
/** Where the columns stand: along the walk from the doors, and at the corners of the tables. */
export const COLUMNS = [[-137.1, -3127.2], [-137.1, -3118.4], [-137.1, -3098.9], [-127.8, -3119.5], [-127.8, -3098.9], [-169.2, -3127.2], [-169.2, -3098.9], [-153.2, -3127.2], [-153.2, -3098.9]] as const;
const LAMPS = [[-132.4, -3125], [-132.4, -3114.8], [-132.4, -3104.6], [-162, -3121.2], [-162, -3112.8], [-120.6, -3123.4]] as const;
/** The Oyster Bar's counter, from outside; the wall behind the cooks is its east end. */
const OYSTER = { x0: -125.4, x1: -117.6, z0: -3108.3, z1: -3102.3 } as const;
/** The rows of the baccarat stadium: seven terminals each. */
const ROWS = [-3125.6, -3122.9, -3120.2] as const;

export function buildPalaceCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const CY = 5.1;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const hint = 'a cheap draft, a margarita, pretzels';
  f.bar(BX, BZ, 11, 4.4, BAR, 'pst-bar', 'The Center Bar (Palace Station)', hint, 1976);
  b.shopSpots.push({ kind: 'bar', catalog: 'pst-bar', position: new THREE.Vector3(BX - 4.7, 0, BZ - 3.5), end: new THREE.Vector3(BX + 4.7, 0, BZ - 3.5), radius: 1.8, label: 'The Center Bar (Palace Station)', hint });
  f.food(-127, z1 - 0.8, Math.PI, 11.6, 4, 0xe9e4da, { text: 'THE BRASS FORK', fg: '#f6efe0', bg: '#15171c', family: 'Georgia, serif', sub: 'KITCHEN AND BAR' }, 'pst-brass', 'The Brass Fork (Palace Station)', 'steak and eggs, pie, endless coffee', 0xffe2b0, [0xc8863c, 0xf0dcae], { shirt: 0xf4efe6, vest: 0x2a3a4a });
  const px = screens(f);
  const board = (t: string, sub: string, fg = '#fff1dc', bg = '#1f1b22') => f.sheet.text(500, 90, t, fg, bg, SANS, sub);
  const names = {
    bingo: board('PALACE BINGO', 'A SESSION EVERY TWO HOURS', '#ffffff', '#a3161f'),
    book: board('RACE & SPORTS', 'AND TAILGATE SOCIAL', '#7af09a'),
    food: board('FOOD HALL', 'PANDA EXPRESS  •  WINGSTOP  •  TWO MORE', '#ffd27a'),
    lounge: board('HIGH LIMIT', 'NOT YOU. OH, HELLO, SIR.', '#ffe0a8', '#2a1810'),
    hotel: board('HOTEL LOBBY', 'FRONT DESK  •  STARBUCKS  •  THE LONG WALK'),
    out: board('DOORS TO SAHARA', 'LEAVING ALREADY?'),
    rear: board('PALACE STATION', 'ALL ABOARD. CATS RIDE FREE.', '#ffd27a', '#5a1018'),
  };
  // the stadium's screens: two games side by side over two more, a hand of cards in each
  const shoe = [0, 1].map((q) => f.sheet.add(330, 190, (g, w, hh) => {
    g.fillStyle = '#c0142a';
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 4; i++) {
      const [x, y] = [8 + (i % 2) * (w / 2 - 2), 8 + Math.floor(i / 2) * (hh / 2 - 2)];
      const [cw, ch] = [w / 2 - 14, hh / 2 - 14];
      g.fillStyle = ['#14306a', '#1a4a8a', '#3a1a5a', '#14406a'][(i + q) % 4];
      g.fillRect(x, y, cw, ch);
      g.fillStyle = '#ffd23a';
      g.font = 'bold 15px Arial, sans-serif';
      g.textAlign = 'center';
      g.fillText(`BACCARAT  ${i + 1 + q * 4}`, x + cw / 2, y + 17);
      for (let c = 0; c < 4; c++) {
        const cx = x + 14 + c * 33 + (c > 1 ? 6 : 0);
        g.fillStyle = '#ffffff';
        g.fillRect(cx, y + 25, 26, 38);
        const red = (c + i + q) % 2 === 0;
        g.fillStyle = red ? '#d01828' : '#15151a';
        g.font = 'bold 19px Georgia, serif';
        g.fillText(['9', 'K', '4', 'A', '7', 'Q', '2', '8'][(c * 3 + i + q * 2) % 8], cx + 13, y + 43);
        g.fillText(red ? '♥' : '♠', cx + 13, y + 59);
      }
      g.fillStyle = '#ffffff';
      g.font = 'bold 11px Arial, sans-serif';
      g.fillText('PLAYER', x + 42, y + ch - 5);
      g.fillText('BANKER', x + cw - 40, y + ch - 5);
    }
  }));
  const terminal = f.sheet.add(170, 110, (g, w, hh) => {
    g.fillStyle = '#0c1c4a';
    g.fillRect(0, 0, w, hh);
    for (const [i, [t, c]] of [['PLAYER', '#2a6ae8'], ['TIE', '#2a9a4a'], ['BANKER', '#c8202a']].entries()) {
      g.fillStyle = c;
      g.fillRect(8 + i * 54, 14, 46, 46);
      g.fillStyle = '#ffffff';
      g.font = 'bold 11px Arial, sans-serif';
      g.textAlign = 'center';
      g.fillText(t, 31 + i * 54, 42);
    }
    for (let i = 0; i < 24; i++) {
      g.strokeStyle = i % 5 === 3 ? '#3ad86a' : i % 3 ? '#ff4a4a' : '#5aa0ff';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(14 + (i % 12) * 13, 76 + Math.floor(i / 12) * 15, 4.5, 0, Math.PI * 2);
      g.stroke();
    }
  });
  // two posters: the house's name day, and the machine nobody has beaten
  const poster = (['PLAY MORE,\nNAP MORE', 'NOW OVER\n3 MILLION'] as const).map((t, q) => f.sheet.add(180, 180, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, q ? '#f7ead0' : '#a3161f');
    s.addColorStop(1, q ? '#f0c878' : '#4a0a14');
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = q ? '#2a1a14' : '#ffe2a8';
    g.textAlign = 'center';
    g.font = `bold 27px ${SANS}`;
    t.split('\n').forEach((line, i) => g.fillText(line, w / 2, 62 + i * 34, w - 16));
    g.font = 'bold 14px Arial, sans-serif';
    g.fillText(q ? 'AND STILL NOT YOURS' : 'BOARDING PASS CATS', w / 2, 142);
    g.fillText(q ? 'PLAY TODAY!' : 'EARN DOUBLE', w / 2, 161);
  }));

  for (const [x, z] of COLUMNS) b.collider(x - 0.64, x + 0.64, z - 0.64, z + 0.64, 0, CY, true);
  b.collider(OYSTER.x0, OYSTER.x1 + 0.3, OYSTER.z0, OYSTER.z1, 0, 1.15, true);
  const [cx, cw] = [-121, 9.6]; // the stadium's middle, and how wide its rows are
  for (const z of ROWS) b.collider(cx - cw / 2, cx + cw / 2, z - 0.32, z + 0.32, 0, 1.15, true);
  b.collider(cx - 2.6, cx + 2.6, -3128.7, -3127.8, 0, 1, true);
  for (const z of ROWS) b.shopSpots.push({ kind: 'store', gaming: true, catalog: 'pst-baccarat', position: new THREE.Vector3(cx - cw / 2 + 0.8, 0, z + 0.85), end: new THREE.Vector3(cx + cw / 2 - 0.8, 0, z + 0.85), radius: 1.3, label: 'Stadium Baccarat (Palace Station)', hint: 'Player, Banker, or the bet nobody makes' });
  b.zone('Stadium Baccarat • Palace Station Casino', cx - 6, cx + 6, -3130, -3118.8);

  buildCasinoFloor(b, {
    id: 'palace-station',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'north', at: TO_DOOR.x, width: TO_DOOR.half * 2, inner: true },
    extraEntrances: [
      { side: 'north', at: TO_BINGO.x, width: TO_BINGO.half * 2, inner: true },
      { side: 'east', at: TO_SPORTS.z, width: TO_SPORTS.half * 2, inner: true },
      { side: 'east', at: TO_FOOD.z, width: TO_FOOD.half * 2, inner: true },
      { side: 'south', at: TO_LOUNGE.x, width: TO_LOUNGE.half * 2, inner: true },
      { side: 'west', at: TO_WALK.z, width: TO_WALK.half * 2, inner: true },
    ],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', ceilingY: CY, ceil: 0x2a242c, trim: BRONZE, cove: 0xffb870, wainscot: WALNUT, upperWall: 0xcbbfb2, seat: 0x2a2024, slotThemes: [0, 5, 2, 7, 4, 1, 3],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.95,
      wallFixtures: [
        { kind: 'cage', side: 'south', u: -163, w: 10 },
        { kind: 'atm', side: 'south', u: -154.8 },
      ],
      paths: [[-135.5, -129.3, -3133.4, -3092.4], [x0 + 0.6, x1 - 0.6, -3097.5, -3092.4], [-129.4, x1 - 0.6, -3118.5, -3113.5], [-176.6, -170.4, -3133.4, -3097.5], [x0 + 0.6, -135.4, -3132.4, -3128.6], [-151, -143, -3092.5, z1 - 0.6]],
      keepOut: [[BX - 8.2, BX + 8.2, BZ - 5, BZ + 5], [-170, -153.6, -3127.6, -3108.8], [-128.4, x1 - 0.6, -3133.4, -3118.4], [-129.4, x1 - 0.6, -3113.6, -3098], [-133.4, -120.6, -3092.4, z1 - 0.6]],
    },
    carpet: ['#2a1c17', '#c9834a', '#2f7f94'],
    wall: 0xb9ab9a,
    ceiling: 0x1c181e,
    light: 0xffcfa0,
    slots: { accent: '#ff7a3c', topper: 0xffb040, rows: [
      { x: -145.4, z: -3123.8, count: 9, along: 'x', facing: Math.PI },
      { x: -145.4, z: -3122.7, count: 9, along: 'x', facing: 0 },
      { x: -145.4, z: -3104.4, count: 9, along: 'x', facing: Math.PI },
      { x: -145.4, z: -3103.3, count: 9, along: 'x', facing: 0 },
    ] },
    slotLabel: 'Palace Station Slots',
    tables: [
      { game: 'blackjack', x: -165.4, z: -3124.4, label: 'Palace Station Blackjack' },
      { game: 'blackjack', x: -158.6, z: -3124.4, label: 'Palace Station Blackjack' },
      { game: 'roulette', x: -165.4, z: -3118.4, label: 'Palace Station Roulette' },
      { game: 'craps', x: -158.6, z: -3118.4, label: 'Palace Station Craps' },
      { game: 'blackjack', x: -165.4, z: -3112.6, label: 'Palace Station Blackjack' },
      { game: 'blackjack', x: -158.6, z: -3112.6, label: 'Palace Station Blackjack (High Limit)', vipOnly: true },
    ],
    felt: 0x8fb0a0,
    guard: { kick: [DOOR.x + DOOR.out[0] * 5, DOOR.z + DOOR.out[1] * 5] },
    pickups: [{ x: -114, y: 0.3, z: -3132.3, amount: 5, label: 'Pack Behind the Baccarat Screens' }],
    tourists: [
      { pts: [[-133.8, -3129.8], [-133.8, -3095.6], [-173.4, -3095.6], [-173.4, -3129.8]], prop: 'cig' },
      { pts: [[-131.2, -3116], [-115.9, -3116], [-115.9, -3094.6], [-131.2, -3094.6]], prop: 'yard-drink' },
    ],
  });

  f.draw((k) => {
    floorRect(k, triangles(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 5.6);
    floorRect(k, travertine(), TO_DOOR.x - TO_DOOR.half, TO_DOOR.x + TO_DOOR.half, z0 - 0.6, -3130.6, 0.0425, 3);
    floorRect(k, vcMat(0.4), TO_DOOR.x - TO_DOOR.half - 0.1, TO_DOOR.x + TO_DOOR.half + 0.1, z0 + 0.7, -3130.4, 0.0395, 3, BRONZE);
    ceilRect(k, facets(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, CY - 0.14, 5, 0xb8aa9c);
    for (let x = x0 + 3; x < x1 - 2; x += 5) for (const z of [-3131.6, -3089.4]) k.can(x, CY - 0.16, z, 0.12, 0xffe8cc);
    // white tile and dark stripes before the Brass Fork
    for (let i = 0; i < 12; i++) floorRect(k, vcMat(0.5), -132.8 + i * 0.97, -132.8 + i * 0.97 + 0.97, -3089.4, z1 - 0.7, 0.041, 2, i % 2 ? 0x2a2a30 : 0xe9e4da);
  });
  // the trays, and what hangs in them
  const Y = CY - 0.14;
  f.draw((k) => {
    tray(k, -132.4, Y, -3114.8, 4.6, 15.4, 2.2);
    tray(k, -162, Y, -3117, 7, 9.6, 2.4);
    tray(k, -120.6, Y, -3123.4, 5.6, 3.6, 1.6);
    tray(k, -145.4, Y, -3123.2, 5.8, 3, 1.4);
    tray(k, -145.4, Y, -3103.8, 5.8, 3, 1.4);
    tray(k, -121.6, Y, -3105.4, 4.6, 5.2, 1.6);
    for (const x of [-166, -148.6, -121.4]) tray(k, x, Y, -3094.6, 7.4, 1.5, 0.8);
  });
  for (const [x, z] of LAMPS) f.draw((k) => slatLamp(k, x, Y, z));
  for (const [x, z] of COLUMNS) f.draw((k) => ribColumn(k, x, z, CY - 0.1));
  f.draw((k, _p, sheet) => {
    // the names over the ways out
    nameBoard(k, sheet, names.bingo, TO_BINGO.x, z0 + 0.68, 0, 4.6, 3.66, names.rear);
    nameBoard(k, sheet, names.out, TO_DOOR.x, z0 + 0.68, 0, 4.6, 3.66, names.rear);
    nameBoard(k, sheet, names.book, x1 - 0.68, TO_SPORTS.z, -Math.PI / 2, 4.8, 3.66, names.rear);
    nameBoard(k, sheet, names.food, x1 - 0.68, TO_FOOD.z, -Math.PI / 2, 4.8, 3.66, names.rear);
    nameBoard(k, sheet, names.lounge, TO_LOUNGE.x, z1 - 0.68, Math.PI, 4.6, 3.66, names.rear);
    nameBoard(k, sheet, names.hotel, x0 + 0.68, TO_WALK.z, Math.PI / 2, 3.9, 3.66, names.rear);
    // posters where the walls are long
    for (const [i, [x, z, ry]] of ([[-161.6, z0 + 0.86, 0], [-146.6, z0 + 0.86, 0], [x0 + 0.86, -3122.5, Math.PI / 2], [x0 + 0.86, -3107.5, Math.PI / 2]] as const).entries()) k.at(x, 2.65, z, ry, () => {
      k.box(vcMat(0.5), BRONZE, 0, 0, 0, 1.76, 1.76, 0.08);
      sheet.quad(k, poster[i % 2], 0, 0, 0.045, 1.6, 1.6);
    });
  });
  // the hood over the bar: dark wood, amber underneath, a set for every pair of stools
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.6), COAL, BX, 4.55, BZ, 11.8, 0.7, 5.2);
    k.box(vcMat(0.35, 0.7), BRONZE, BX, 4.2, BZ, 12, 0.08, 5.4);
    k.box(vcMat(0.6), 0x4a2f20, BX, 4.15, BZ, 11.2, 0.03, 4.6);
    for (const s of [-1, 1]) {
      k.box(glowMat(), 0xffa850, BX, 4.14, BZ + s * 2.4, 11.6, 0.03, 0.06);
      k.box(glowMat(), 0xffa850, BX + s * 5.77, 4.14, BZ, 0.06, 0.03, 4.8);
      for (let i = 0; i < 9; i++) k.can(BX - 4.8 + i * 1.2, 4.13, BZ + s * 1.4, 0.1, 0xffe2b0);
    }
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) tv(k, sheet, px[(i + (s > 0 ? 0 : 2)) % 5], BX - 4.6 + i * 2.3, 3.72, BZ + s * 2.52, 1.6, s > 0 ? 0 : Math.PI);
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) tv(k, sheet, px[(i * 2 + (s > 0 ? 1 : 3)) % 5], BX + s * 5.8, 3.72, BZ - 1.2 + i * 2.4, 1.6, (s * Math.PI) / 2);
  });
  // the stadium
  f.draw((k, _p, sheet) => {
    for (const [i, u] of [-3, 3].entries()) k.at(cx + u, 2.95, z0 + 0.9, 0, () => {
      k.box(vcMat(0.4), 0x120a10, 0, 0, 0, 4.9, 2.9, 0.12);
      for (const s of [-1, 1]) {
        k.box(glowMat(), 0xff2a3a, 0, s * 1.38, 0.05, 4.8, 0.07, 0.06);
        k.box(glowMat(), 0xff2a3a, s * 2.38, 0, 0.05, 0.07, 2.8, 0.06);
      }
      sheet.quad(k, shoe[i], 0, 0, 0.075, 4.6, 2.62);
    });
    // the dealer's table under them
    k.box(vcMat(0.5), WALNUT, cx, 0.42, -3128.25, 4.8, 0.84, 0.7);
    k.box(vcMat(0.8), 0x1f5a48, cx, 0.87, -3128.25, 5.2, 0.05, 0.9);
    k.box(vcMat(0.5), 0x8a5a34, cx, 0.9, -3127.78, 5.3, 0.09, 0.1);
    for (let i = 0; i < 4; i++) k.box(vcMat(0.5), 0xffffff, cx - 0.9 + i * 0.6, 0.9, -3128.2, 0.12, 0.012, 0.18);
    k.box(vcMat(0.4), 0x7a1a1a, cx + 1.8, 0.96, -3128.4, 0.2, 0.14, 0.4, 0.4);
  });
  for (const [r, z] of ROWS.entries()) f.draw((k, ppl, sheet) => {
    for (let i = 0; i < 7; i++) {
      const x = cx - 4.2 + i * 1.4;
      const c = (i + r) % 2 ? 0x3a6aff : 0xff2a3a;
      k.box(vcMat(0.35, 0.3), 0x15151b, x, 0.48, z, 1.06, 0.96, 0.56);
      k.box(vcMat(0.35, 0.3), 0x1c1c24, x, 0.98, z + 0.06, 1.1, 0.07, 0.62, 0, 0.32);
      sheet.quad(k, terminal, x, 0.62, z + 0.285, 0.5, 0.32);
      const g = new THREE.PlaneGeometry(0.92, 0.5);
      const uv = g.getAttribute('uv');
      const [ux, uy, uw, uh] = terminal;
      for (let q = 0; q < 4; q++) uv.setXY(q, (ux + uv.getX(q) * uw) / sheet.size[0], 1 - (uy + (1 - uv.getY(q)) * uh) / sheet.size[1]);
      k.add(g, sheet.glow(), 0xffffff, x, 1.025, z + 0.07, 0, -Math.PI / 2 + 0.32);
      for (const s of [-1, 1]) k.box(glowMat(), c, x + s * 0.54, 0.5, z + 0.26, 0.03, 0.9, 0.05);
      highStool(k, x, z + 0.88, Math.PI, 0x1f1b20, 0xb08a4a, 0x26262c);
      if ((i * 5 + r * 3) % 7 < 3) ppl.seated.push({ x, y: 0.15, z: z + 0.86, rot: Math.PI, shirt: shirt(i * 3 + r * 5) });
    }
  });
  idlers(f, [[cx - 1, -3129.1, 0, 0x17181c], [cx + 1.2, -3129.1, 0, 0x17181c], [-126.6, -3088.9, 2.9, 0x8a94a4], [-124.9, -3089.1, 3.3, 0xd8c84a], [-163.6, -3089.2, 0.2, 0x5a6a3a]]);
  f.finish('palace-station', gateOf(x0, x1, z0, z1, h, [
    { side: 'north', at: TO_DOOR.x, width: 5.6 }, { side: 'north', at: TO_BINGO.x, width: 5.6 }, { side: 'east', at: TO_SPORTS.z, width: 11.6 }, { side: 'east', at: TO_FOOD.z, width: 7.6 },
    { side: 'south', at: TO_LOUNGE.x, width: 7.6 }, { side: 'west', at: TO_WALK.z, width: 4 },
  ]));
}

// ---------------------------------------------------------------- the Oyster Bar and the Charcoal Room, side by side on the casino floor

/** Split white stone, course upon course, on a wall that looks along +z of the frame it is drawn in. */
function splitStone(k: Kit, u0: number, u1: number, y0: number, y1: number, z: number, seed: number): void {
  const r = seeded(seed);
  for (let y = y0; y < y1 - 0.02; y += 0.115) for (let u = u0; u < u1 - 0.02;) {
    const w = Math.min(u1 - u, 0.24 + r() * 0.42);
    slab(k, 'TF', vcMat(0.9), [0xe9e4da, 0xd8d0c2, 0xf2eee6, 0xc9bfae][Math.floor(r() * 4)], u + w / 2, y + 0.055, z + r() * 0.03, w - 0.012, 0.105, 0.08);
    u += w;
  }
}

export function buildPalaceOyster(b: WorldBuilder): void {
  const { x0, x1, z0, z1 } = OYSTER;
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const f = new Fitout(b, NAME, [1024, 512]);
  const spot = (ax: number, az: number, bx: number, bz: number): void => void b.shopSpots.push({ kind: 'store', catalog: 'pst-oyster', position: new THREE.Vector3(ax, 0, az), end: new THREE.Vector3(bx, 0, bz), radius: 1.5, label: 'The Oyster Bar (Palace Station)', hint: 'pan roast, gumbo, oysters, no line for cats' });
  spot(x0 - 1.3, z0 + 0.6, x0 - 1.3, z1 - 0.6);
  spot(x0 + 0.6, z1 + 1.3, x1 - 0.8, z1 + 1.3);
  spot(x0 + 0.6, z0 - 1.3, x1 - 0.8, z0 - 1.3);
  b.collider(x1, x1 + 0.3, z0, z1, 0, 3.4, true);
  b.zone('The Oyster Bar • Palace Station Casino', x0 - 1.8, x1 + 0.6, z0 - 3.6, z1 + 1.8);
  const name = f.sheet.add(500, 96, (g, w, hh) => {
    g.fillStyle = '#10181f';
    g.fillRect(0, 0, w, hh);
    // a shell at each end
    for (const s of [0, 1]) for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.12 + (i / 6) * 0.76);
      g.strokeStyle = i % 2 ? '#e8d8c0' : '#ffffff';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(44 + s * (w - 88), 76);
      g.lineTo(44 + s * (w - 88) + Math.cos(a) * 34, 76 + Math.sin(a) * 52);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = 'bold 50px Georgia, serif';
    g.fillText('OYSTER BAR', w / 2, 56, w - 190);
    g.fillStyle = '#ffb45a';
    g.font = 'bold 17px Arial, sans-serif';
    g.fillText('18 STOOLS  •  24 HOURS  •  1 LINE', w / 2, 82);
  });
  const charcoal = f.sheet.add(500, 96, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, '#8a0f1c');
    s.addColorStop(0.5, '#b81426');
    s.addColorStop(1, '#8a0f1c');
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = '52px Arial, sans-serif';
    g.fillText('the charcoal room', w / 2, 56, w - 30);
    g.strokeStyle = '#ff5a5a';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(24, 84);
    g.quadraticCurveTo(w / 2, 58, w - 24, 88);
    g.stroke();
  });
  const line = f.sheet.text(230, 170, 'LINE STARTS HERE', '#ffffff', '#1a3a5a', SANS, 'SOME OF US SINCE 1995');
  const menu = f.sheet.add(130, 190, (g, w, hh) => {
    g.fillStyle = '#fbf8f0';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#2a1a1a';
    g.textAlign = 'center';
    g.font = 'bold 14px Georgia, serif';
    g.fillText('STEAKS & CHOPS', w / 2, 22, w - 10);
    CARTE.forEach(([t, p], i) => {
      g.font = '10px Georgia, serif';
      g.textAlign = 'left';
      g.fillText(t, 9, 44 + i * 17, w - 40);
      g.textAlign = 'right';
      g.fillText(p, w - 9, 44 + i * 17);
    });
    g.fillStyle = '#b81426';
    g.textAlign = 'center';
    g.font = 'bold 11px Arial, sans-serif';
    g.fillText('CATS SEATED FIRST', w / 2, hh - 14);
  });
  // behind the glass: the dining room, and the wall of wine
  const dining = f.sheet.add(400, 260, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, '#2a120e');
    s.addColorStop(0.45, '#8a4a22');
    s.addColorStop(1, '#5a2a16');
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#ffb060';
    for (const [x, y, q] of [[0.1, 0.1, 0.5], [0.42, 0.06, 0.5]]) g.fillRect(x * w, y * hh, q * w, 7);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = '#b81426';
      g.fillRect(20 + i * 55, 150 + (i % 2) * 34, 44, 34);
      g.fillStyle = '#f4ece0';
      g.fillRect(16 + i * 55, 178 + (i % 2) * 34, 52, 9);
      g.fillStyle = '#ffd890';
      g.beginPath();
      g.arc(42 + i * 55, 172 + (i % 2) * 34, 4, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(42 + i * 55, 62 + (i % 3) * 7, 9, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#e8dcc8';
    g.fillRect(0, hh * 0.44, w, 22);
  });
  const wine = f.sheet.add(230, 200, (g, w, hh) => {
    g.fillStyle = '#1a0f0c';
    g.fillRect(0, 0, w, hh);
    const r = seeded(62);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) {
      const [x, y] = [4 + i * 25.2, 3 + j * 12.3];
      g.fillStyle = ['#2f4a2c', '#1c2a1c', '#4a1820', '#3a2a14'][Math.floor(r() * 4)];
      g.fillRect(x, y, 16, 8);
      g.fillRect(x + 16, y + 2.4, 6, 3.4);
      g.fillStyle = ['#f0e6cc', '#e8c878', '#c8d8e0'][Math.floor(r() * 3)];
      g.fillRect(x + 4, y + 1, 7, 6);
      g.fillStyle = 'rgba(255,200,130,0.25)';
      g.fillRect(x, y, 22, 1.6);
    }
  });

  // the counter: a horseshoe of dark stone on white tile, open to the wall at the cooks' backs
  const arms = [[mx, z0 + 0.38, x1 - x0, 0.76], [mx, z1 - 0.38, x1 - x0, 0.76], [x0 + 0.38, mz, 0.76, z1 - z0 - 1.5]] as const;
  f.draw((k) => {
    for (const [x, z, w, d] of arms) {
      k.box(vcMat(0.35), 0xf0ede6, x, 0.5, z, w - 0.1, 1, d - 0.1);
      k.box(vcMat(0.25, 0.2), 0x2a2628, x, 1.05, z, w + 0.24, 0.08, d + 0.24);
    }
    for (let y = 0.2; y < 1; y += 0.2) for (const s of [z0 + 0.045, z1 - 0.045]) k.box(vcMat(0.6), 0xb8b2a8, mx, y, s, x1 - x0 - 0.1, 0.012, 0.012);
    for (let y = 0.2; y < 1; y += 0.2) k.box(vcMat(0.6), 0xb8b2a8, x0 + 0.045, y, mz, 0.012, 0.012, z1 - z0 - 0.1);
    for (const s of [z0 - 0.06, z1 + 0.06]) k.box(vcMat(0.3, 0.8), 0xc8a050, mx, 0.2, s, x1 - x0, 0.05, 0.05);
    k.box(vcMat(0.3, 0.8), 0xc8a050, x0 - 0.06, 0.2, mz, 0.05, 0.05, z1 - z0);
    // the wall: white tile, a steel shelf, the orders on their rail; a mural of the line on its back
    k.box(vcMat(0.4), 0xf2f0ea, x1 + 0.15, 1.7, mz, 0.26, 3.4, z1 - z0);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) slab(k, 'LT', vcMat(0.35), (i * 5 + j * 3) % 7 ? 0xf8f6f0 : 0xe6e2d8, x1 + 0.01, 1.25 + j * 0.2, z0 + 0.36 + i * 0.41 + (j % 2) * 0.1, 0.02, 0.18, 0.38);
    k.box(vcMat(0.3, 0.7), 0xc4c8cc, x1 - 0.2, 1.95, mz, 0.36, 0.04, 5);
    for (let i = 0; i < 16; i++) k.cyl(vcMat(0.4), [0xf4f0e6, 0xc8ccd0, 0xb8402a][i % 3], x1 - 0.2, 2.04, z0 + 0.7 + i * 0.3, 0.09, 0.07, 0.14, 10);
    k.box(vcMat(0.3, 0.8), 0xc4c8cc, x1 - 0.02, 2.5, mz, 0.05, 0.05, 4.6);
    for (let i = 0; i < 13; i++) k.box(vcMat(0.8), i % 4 ? 0xfbfaf4 : 0xf8e48a, x1 - 0.05, 2.36, z0 + 0.95 + i * 0.35, 0.01, 0.24, 0.16, 0, 0, (i % 3) * 0.05);
  });
  // six steam kettles that tilt, on their pipes, and what is in them
  f.draw((k, ppl) => {
    const steel = vcMat(0.22, 0.85);
    k.box(steel, 0xb8bcc2, mx + 0.4, 0.42, mz, 3.9, 0.84, 0.5);
    for (let i = 0; i < 6; i++) {
      const [x, z, s] = [mx - 1 + Math.floor(i / 2) * 1.4, mz + (i % 2 ? 0.52 : -0.52), i % 2 ? 1 : -1];
      const g = new THREE.SphereGeometry(0.33, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      k.add(g, steel, 0xd8dce0, x, 1.02, z);
      const lip = new THREE.TorusGeometry(0.33, 0.028, 6, 20);
      lip.rotateX(Math.PI / 2);
      k.add(lip, steel, 0xe6eaee, x, 1.03, z);
      k.cyl(vcMat(0.5), [0xe07a34, 0x8a4a22, 0xe88a44, 0xc8502a, 0xe07a34, 0x7a3a1c][i], x, 1, z, 0.3, 0.3, 0.02, 16);
      k.box(steel, 0xb8bcc2, x, 0.9, z - s * 0.36, 0.1, 0.3, 0.12);
      k.box(steel, 0xb8bcc2, x, 0.72, z + s * 0.33, 0.1, 0.04, 0.16, 0, s * 0.5);
      k.cyl(steel, 0x9aa0a6, x + 0.3, 1.28, mz, 0.018, 0.018, 0.9, 6);
      k.cyl(vcMat(0.5), 0xc8202a, x + 0.3, 1.32, mz + s * 0.07, 0.05, 0.05, 0.03, 10, 0, Math.PI / 2);
      // a spoon left standing, and a breath of steam
      k.box(vcMat(0.6), 0xb98a54, x + 0.14, 1.2, z, 0.025, 0.42, 0.04, 0, 0, -0.35);
      for (let q = 0; q < 4; q++) k.add(new THREE.SphereGeometry(0.1 + q * 0.045, 10, 6).scale(1, 1.5, 1), additiveMat(), [0x1c1c1c, 0x151515, 0x0e0e0e, 0x080808][q], x + Math.sin(i * 2 + q) * 0.07, 1.16 + q * 0.2, z + Math.cos(i + q) * 0.05);
    }
    // the cooks, three of them, no room for a fourth
    for (const [x, z, r] of [[mx - 0.9, mz + 1.42, Math.PI], [mx + 1.3, mz - 1.42, 0], [mx - 1.95, mz - 0.7, -Math.PI / 2]] as const) ppl.standing.push({ x, z, rot: r, shirt: 0xf6f4ee, vest: 0x1a2430 });
  });
  // eighteen stools, seventeen taken; the last one has a card on it with his name
  const seats: [number, number, number][] = [];
  for (let i = 0; i < 7; i++) seats.push([x0 + 0.75 + i * 1.02, z1 + 0.56, Math.PI], [x0 + 0.75 + i * 1.02, z0 - 0.56, 0]);
  for (let i = 0; i < 4; i++) seats.push([x0 - 0.56, mz - 1.8 + i * 1.2, Math.PI / 2]);
  const HIS = 15;
  for (const part of [0, 1]) f.draw((k, ppl) => {
    for (const [i, [x, z, rot]] of seats.entries()) {
      if (i % 2 !== part) continue;
      highStool(k, x, z, rot, 0x4a3020, 0xc2a070, 0x5a3a24);
      const at = by(x, z, rot);
      const [px, pz] = at(0, 0.94);
      if (i !== HIS) ppl.seated.push({ x, y: 0.15, z, rot, shirt: shirt(i * 7 + 3) });
      k.cyl(vcMat(0.3), 0xf8f6f0, px, 1.1, pz, 0.19, 0.13, 0.05, 14);
      if (i % 3 === 0) {
        // oysters on ice round a lemon
        for (let q = 0; q < 6; q++) k.cyl(vcMat(0.6), q % 2 ? 0x8a8a84 : 0xb8b4a8, px + Math.cos(q * 1.047) * 0.12, 1.14, pz + Math.sin(q * 1.047) * 0.12, 0.05, 0.03, 0.03, 7);
        k.cyl(vcMat(0.5), 0xf2d83a, px, 1.145, pz, 0.035, 0.035, 0.04, 8);
      } else if (i !== HIS) k.cyl(vcMat(0.5), i % 3 === 1 ? 0xe8843a : 0x9a4a24, px, 1.13, pz, 0.155, 0.155, 0.015, 14);
      const [gx, gz] = at(0.3, 0.9);
      k.cyl(vcMat(0.4), i % 2 ? 0xc8202a : 0xe8b83a, gx, 1.18, gz, 0.025, 0.035, 0.18, 6);
    }
  });
  const card = f.sheet.text(110, 60, 'RESERVED', '#a3161f', '#fbf8f0', 'Georgia, serif', 'L. THE CAT');
  f.draw((k, _p, sheet) => {
    const [x, z, rot] = seats[HIS];
    const [px, pz] = by(x, z, rot)(0, 0.62);
    k.at(px, 1.18, pz, rot + Math.PI, () => {
      k.box(vcMat(0.6), 0xfbf8f0, 0, 0, 0, 0.32, 0.18, 0.01);
      sheet.quad(k, card, 0, 0, 0.008, 0.31, 0.17);
    });
    // the name goes round over the counter, white lamps under it
    for (const [bx, bz, w, ry] of [[mx, z0 + 0.3, x1 - x0, Math.PI], [mx, z1 - 0.3, x1 - x0, 0], [x0 + 0.3, mz, z1 - z0, -Math.PI / 2]] as const) k.at(bx, 3.24, bz, ry, () => {
      k.box(vcMat(0.6), 0x10181f, 0, 0, 0, w, 0.92, 0.16);
      k.box(vcMat(0.3, 0.8), 0xc8a050, 0, -0.48, 0, w + 0.06, 0.05, 0.22);
      k.box(vcMat(0.3, 0.8), 0xc8a050, 0, 0.48, 0, w + 0.06, 0.05, 0.22);
      sheet.quad(k, name, 0, 0, 0.085, 4.4, 0.845);
      const n = Math.round(w / 1.5);
      for (let i = 0; i < n; i++) {
        const u = -w / 2 + ((i + 0.5) * w) / n;
        k.cyl(vcMat(0.5), 0x10181f, u, -0.62, 0, 0.012, 0.012, 0.26, 4);
        k.cyl(vcMat(0.4), 0xf4f0e8, u, -0.82, 0, 0.05, 0.19, 0.16, 14);
        k.add(new THREE.SphereGeometry(0.07, 8, 6), glowMat(), 0xffe2b0, u, -0.9, 0);
      }
    });
    for (const [x2, z2] of [[x0 + 0.3, z0 + 0.3], [x0 + 0.3, z1 - 0.3]]) k.cyl(vcMat(0.4, 0.6), 0x2a2a30, x2, 4.3, z2, 0.03, 0.03, 1.3, 6);
  });
  // the line: a brass rope, a board at its end, twelve people who have been here before
  const [LZ, E] = [-3111.3, -116.9];
  f.solid(E - 0.1, E + 0.1, LZ - 0.45, LZ + 0.45, 1.5, (k, _p, sheet) => {
    k.at(E, 0, LZ, Math.PI / 2, () => {
      k.box(vcMat(0.4, 0.5), 0xb08a4a, 0, 0.03, 0, 0.8, 0.05, 0.4);
      k.box(vcMat(0.4, 0.5), 0xb08a4a, 0, 0.5, 0, 0.05, 0.95, 0.05);
      k.box(vcMat(0.5), 0x10181f, 0, 1.36, 0, 1.16, 0.88, 0.05);
      sheet.quad(k, line, 0, 1.36, 0.03, 1.1, 0.81);
      sheet.quad(k, line, 0, 1.36, -0.03, 1.1, 0.81, Math.PI);
    });
  });
  f.draw((k, ppl) => {
    ropeLine(k, x0 - 0.3, LZ - 0.75, E - 0.4, LZ - 0.75, 0xd4a640, 0x1a3a5a);
    for (let i = 0; i < 12; i++) ppl.standing.push({ x: x0 + 0.1 + i * 0.68, z: LZ + Math.sin(i * 2.3) * 0.13, rot: -Math.PI / 2 + Math.sin(i * 1.7) * 0.7, shirt: shirt(i * 4 + 1) });
    // the hostess and her book
    k.box(vcMat(0.5), WALNUT, -126.7, 0.55, -3110.2, 0.5, 1.1, 0.6);
    k.box(vcMat(0.6), 0xf6f0e0, -126.7, 1.12, -3110.2, 0.36, 0.03, 0.44, 0, 0, -0.1);
    ppl.standing.push({ x: -127.4, z: -3110.2, rot: Math.PI / 2, shirt: 0x1a2430, vest: 0xc8a050 });
  });
  b.collider(-126.95, -126.45, -3110.5, -3109.9, 0, 1.15, true);

  // the steakhouse in the east wall: red leather over split stone, glass, wine
  const [fx, fz, W] = [CASINO.x1 - 0.86, -3104.6, 9.6];
  const at = by(fx, fz, -Math.PI / 2);
  b.collider(...foot(at, -W / 2, W / 2, -0.3, 0.62), 0, 3.9, true);
  const [sx, sz] = at(-0.4, 1.5);
  b.shopSpots.push({ kind: 'store', catalog: 'pst-charcoal', position: new THREE.Vector3(sx, 0, sz), radius: 2.3, label: 'The Charcoal Room (Palace Station)', hint: 'a ribeye bigger than he is, a chop, the good red' });
  looksUsable('door', sx, sz);
  const front = (fn: Parameters<Fitout['draw']>[0]): void => f.draw((k, ppl, sheet) => k.at(fx, 0, fz, -Math.PI / 2, () => fn(k, ppl, sheet)));
  front((k, _p, sheet) => {
    k.box(vcMat(0.7), 0x1a1210, 0, 1.95, 0, W, 3.9, 0.12);
    // the band of red leather, padded, wider above the doors
    for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) slab(k, 'RBF', vcMat(0.5), (i + j) % 3 ? 0x97121f : 0x8a0f1c, -W / 2 + 0.4 + i * 0.8, 3.12 + j * 0.44, 0.62, 0.775, 0.415, 0.16);
    k.box(vcMat(0.6), 0x4a0810, 0, 3.34, 0.55, W, 0.94, 0.12);
    sheet.quad(k, charcoal, -0.5, 3.36, 0.715, 4.7, 0.9);
    k.box(glowMat(), 0xff6a5a, -0.5, 2.88, 0.66, 4.7, 0.03, 0.03);
    k.box(vcMat(0.5), 0x2a1a14, 0, 2.86, 0.3, W, 0.06, 0.62);
    for (let i = 0; i < 6; i++) k.can(-4 + i * 1.6, 2.82, 0.36, 0.09, 0xffe2b0);
    k.box(vcMat(0.5), 0x97121f, -W / 2 + 0.16, 1.45, 0.34, 0.32, 2.9, 0.6);
    // the room behind
    sheet.quad(k, dining, -0.95, 1.45, 0.075, 4.1, 2.7);
    sheet.quad(k, wine, 2.95, 1.5, 0.09, 3.5, 2.66);
    for (let i = 0; i < 5; i++) k.box(vcMat(0.3, 0.6), 0x3a3a40, 1.2 + i * 0.875, 1.5, 0.12, 0.03, 2.7, 0.03);
    k.box(glassMat(), 0xffffff, 2.95, 1.45, 0.5, 3.5, 2.8, 0.02);
    for (const u of [1.15, 4.74]) k.box(vcMat(0.5), 0x2a1a14, u, 1.45, 0.34, 0.1, 2.9, 0.5);
    k.box(vcMat(0.5), 0x2a1a14, 2.95, 0.08, 0.34, 3.6, 0.16, 0.5);
  });
  front((k) => splitStone(k, -4.48, -3.02, 0.14, 2.82, 0.52, 14));
  front((k, _p, sheet) => {
    k.box(vcMat(0.9), 0xd8d0c2, -3.75, 1.45, 0.28, 1.46, 2.8, 0.46);
    k.box(vcMat(0.6), 0x2a1a14, -3.75, 0.07, 0.36, 1.56, 0.16, 0.56);
    k.box(vcMat(0.4), 0x101014, -3.75, 1.62, 0.62, 0.92, 1.28, 0.05);
    sheet.quad(k, menu, -3.75, 1.62, 0.65, 0.82, 1.18);
    // a screen of glass and wood panes, then the doors with their long handles
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) {
      const [u, y] = [-2.72 + i * 0.48, 0.34 + j * 0.54];
      k.box((i * 3 + j) % 4 ? glassMat() : vcMat(0.5), (i * 3 + j) % 4 ? 0xffffff : WALNUT, u, y, 0.42, 0.44, 0.5, 0.03);
    }
    for (let i = 0; i < 4; i++) k.box(vcMat(0.4, 0.5), 0x2a1c16, -2.96 + i * 0.48, 1.45, 0.42, 0.04, 2.8, 0.05);
    for (let j = 0; j < 6; j++) k.box(vcMat(0.4, 0.5), 0x2a1c16, -2.24, 0.07 + j * 0.54, 0.42, 1.48, 0.04, 0.05);
    for (const s of [-1, 1]) {
      k.box(glassMat(), 0xffffff, -0.2 + s * 0.62, 1.4, 0.44, 1.2, 2.72, 0.03);
      for (const y of [0.08, 2.76]) k.box(vcMat(0.4, 0.6), 0x3a3a40, -0.2 + s * 0.62, y, 0.44, 1.22, 0.1, 0.05);
      k.box(vcMat(0.25, 0.85), 0xd0d4d8, -0.2 + s * 0.13, 1.35, 0.52, 0.04, 1.5, 0.05);
    }
  });
  f.draw((k, ppl) => {
    floorRect(k, vcMat(0.6), CASINO.x1 - 2.1, CASINO.x1 - 1.4, fz - 1.8, fz + 0.9, 0.0405, 2, 0x7a4a2c);
    const [hx, hz] = at(-2.5, 1.1);
    ppl.standing.push({ x: hx, z: hz, rot: -Math.PI / 2 + 0.3, shirt: 0xf4efe6, vest: 0x17171b });
  });
  f.finish('palace-oyster', gateOf(CASINO.x0, CASINO.x1, CASINO.z0, CASINO.z1, CASINO.h, [{ side: 'north', at: TO_DOOR.x, width: 5.6 }, { side: 'east', at: TO_SPORTS.z, width: 11.6 }, { side: 'east', at: TO_FOOD.z, width: 7.6 }]));
}
const CARTE = [['Bone-In Ribeye', '62'], ['Double Pork Chop', '39'], ['Filet, Small', '54'], ['Filet, Cat', '53'], ['Shrimp Cocktail', '18'], ['Baked Potato', '11'], ['A Second One', '11']] as const;

/** Whoever sits at a counter: his place on the list, as the kits do it. */
export const sitter = (ppl: PeopleLists, x: number, z: number, rot: number, i: number, y = 0.15): void => void ppl.seated.push({ x, y, z, rot, shirt: shirt(i) });
