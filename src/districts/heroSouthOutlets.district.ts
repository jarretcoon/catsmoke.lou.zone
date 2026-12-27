// The Las Vegas South Premium Outlets (`?district=heroSouthOutlets`), after photographs of its front: one-storey shops in mustard, ochre, brick and cream, each
// with its own parapet, awnings, show windows and name; square towers with a band of glass under a flat white roof; the white tent over the court at the way in;
// date palms, beds of stone, grey lamp posts; and the sign out on the Boulevard. Where things are: southOutletsPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/southOutletsCatalogs';
import { words } from './boneyardKit.ts';
import { clad, pierced, raised, shade } from './civicKit.ts';
import type { Hole } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { desertBeds } from './hallKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, deck, flatRoof, mat, picture } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { SANS, SCRIPT, fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { DATE, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import * as S from './southOutletsPlan.ts';
import { ROW_H, ROW_M, paintDisplays } from './windowDisplays.ts';

const ME = S.OUTLETS;
const O = ME.origin;
/** The roof deck behind the parapets. */
const ROOF = 6.4;
const WHITE = 0xf2efe8;
const STEEL = 0x9a9d9f;
const PITCH = ROW_M / 8;
const LETTERS = 'bold #px Arial, sans-serif';
/** A show window's opening, and where on the row's picture its glass lies. */
const PANE = { w: 4.36, y0: 0.27, y1: 4.15 } as const;

interface Mall {
  k: Kit;
  plaster: Faces;
  panes: Faces;
  door: Cell;
  way: Cell;
  band: Cell;
  dock: Cell;
}
const made = new WeakMap<DistrictBuilder, Mall>();
function mall(b: DistrictBuilder): Mall {
  let q = made.get(b);
  if (q) return q;
  const k = Kit.of(b, 'block');
  q = { k, plaster: new Faces(), panes: new Faces(), door: k.art.cell(170, 210, glassDoors(2)), way: k.art.cell(400, 210, glassDoors(4)), band: k.art.cell(200, 60, clerestory), dock: k.art.cell(120, 140, rollUp) };
  made.set(b, q);
  return q;
}

/** Glass doors with the shop's light behind them. */
const glassDoors = (leaves: number): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#fff0cc'], [0.55, '#e8c890'], [1, '#a88858']] as const : [[0, '#c9c2ae'], [0.35, '#6f6a5e'], [1, '#3b3833']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  // racks and a lamp or two inside
  for (let i = 0; i < leaves * 3; i++) fill(g, dark ? ['#8a4a3a', '#3f5a86', '#c9a04c'][i % 3] : ['#5a3a34', '#38465c', '#7a6a44'][i % 3], (w * (i + 0.2)) / (leaves * 3), h * (0.52 + (i % 2) * 0.05), (w * 0.62) / (leaves * 3), h * 0.26);
  for (let i = 0; i < leaves; i++) fill(g, dark ? '#fffbe8' : '#e6e0cc', (w * (i + 0.36)) / leaves, h * 0.1, (w * 0.28) / leaves, h * 0.022);
  if (!dark) {
    const sky = g.createLinearGradient(0, 0, w * 0.5, h);
    sky.addColorStop(0, 'rgba(186,210,236,0.5)');
    sky.addColorStop(0.6, 'rgba(150,178,210,0.12)');
    sky.addColorStop(1, 'rgba(150,178,210,0)');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
  }
  const frame = dark ? '#4a4a48' : '#33363a';
  fill(g, frame, 0, 0, w, 7);
  fill(g, frame, 0, h * 0.2, w, 5);
  fill(g, frame, 0, h - 16, w, 16);
  for (let i = 0; i <= leaves; i++) fill(g, frame, Math.min(w - 7, Math.max(0, (w * i) / leaves - 4)), 0, 7, h);
  for (let i = 0; i < leaves; i++) fill(g, dark ? '#d8d2c0' : '#c4c8ca', (w * (i + (i % 2 ? 0.14 : 0.82))) / leaves, h * 0.5, 4, h * 0.2);
};
const clerestory: Paint = (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, w * 0.6, h);
  for (const [t, c] of dark ? [[0, '#fbe7b4'], [1, '#d8b878']] as const : [[0, '#b9d2df'], [0.5, '#7fa3b6'], [1, '#54788c']] as const) sky.addColorStop(t, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const bar = dark ? '#a89c80' : '#e8e8e4';
  for (let i = 0; i <= 5; i++) fill(g, bar, Math.min(w - 4, (w * i) / 5), 0, 4, h);
  fill(g, bar, 0, h * 0.46, w, 3);
};
const rollUp: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#1c1a17' : '#b9b2a2', 0, 0, w, h);
  for (let y = 4; y < h; y += 9) fill(g, dark ? '#141210' : '#9d9686', 0, y, w, 2);
  fill(g, dark ? '#0c0b0a' : '#3a3a3a', 0, h - 12, w, 12);
};
/** The mall's own board: its name in white on plum, the city in yellow script. */
const nameBoard = (tall: boolean): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#4a1f56' : '#54265f', 0, 0, w, h);
  fill(g, dark ? '#f0e4f4' : '#e8dcec', 0, 0, w, 4);
  fill(g, dark ? '#f0e4f4' : '#e8dcec', 0, h - 4, w, 4);
  type(g, 'Las Vegas', w / 2, h * (tall ? 0.2 : 0.3), w * 0.62, h * (tall ? 0.2 : 0.4), { font: SCRIPT, color: '#ffc93c' });
  type(g, tall ? 'SOUTH' : 'PREMIUM OUTLETS', w / 2, h * (tall ? 0.42 : 0.7), w * 0.86, h * (tall ? 0.13 : 0.3), { font: SANS, color: '#ffffff' });
  if (!tall) return;
  type(g, 'PREMIUM', w / 2, h * 0.62, w * 0.86, h * 0.17, { font: SANS, color: '#ffffff' });
  type(g, 'OUTLETS', w / 2, h * 0.82, w * 0.86, h * 0.17, { font: SANS, color: '#ffffff' });
};

/** The frame of a wall from its left end to its right, and how long it is. */
function along(a: S.P, b: S.P): [Frame, number] {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  return [new Frame(a[0] - O.x, a[1] - O.z, Math.atan2(-dz, dx)), Math.hypot(dx, dz)];
}

/** A slanted cloth awning over an opening, with its sides and the strip that hangs from its edge. */
function awning(q: Mall, F: Frame, u: number, w: number, y: number, c: number): void {
  const [l, r, out, low] = [u - w / 2, u + w / 2, 1.25, y - 0.75];
  const P = q.k.plain;
  sheetOf(P, F, [l, low, out], [r, low, out], [r, y, 0.02], [l, y, 0.02], c);
  sheetOf(P, F, [r, low, out], [l, low, out], [l, y, 0.02], [r, y, 0.02], shade(c, 0.7));
  sheetOf(P, F, [l, low - 0.24, out], [r, low - 0.24, out], [r, low, out], [l, low, out], shade(c, 1.15));
  sheetOf(P, F, [r, low - 0.24, out], [l, low - 0.24, out], [l, low, out], [r, low, out], shade(c, 0.7));
  for (const [e, s] of [[l, -1], [r, 1]] as const) for (const back of [false, true]) {
    const t = [F.p(e, low, out), F.p(e, low, 0.02), F.p(e, y, 0.02)] as const;
    if ((s > 0) !== back) P.tri(t[0], t[1], t[2], shade(c, 0.85));
    else P.tri(t[2], t[1], t[0], shade(c, 0.85));
  }
}

/** The wall over the roof's edge, with its cap. */
function parapet(q: Mall, F: Frame, u0: number, u1: number, top: number, c: number): void {
  box(q.plaster, F, u0, u1, ROOF, top - 0.32, -0.42, 0, c, false);
  box(q.k.plain, F, u0 - 0.04, u1 + 0.04, top - 0.32, top, -0.5, 0.2, shade(c, 1.22));
}

let pane = 0;
function showWindow(q: Mall, F: Frame, h: Hole): void {
  const at = (pane++ * 5) % 8;
  const x = (at * PITCH + (PITCH - PANE.w) / 2) / ROW_M;
  q.panes.quad(F.p(h.u - h.w / 2, h.y0, -0.24), F.p(h.u + h.w / 2, h.y0, -0.24), F.p(h.u + h.w / 2, h.y1, -0.24), F.p(h.u - h.w / 2, h.y1, -0.24), 0xffffff, x, x + PANE.w / ROW_M, h.y0 / ROW_H, h.y1 / ROW_H);
}
function shopFront(b: DistrictBuilder, q: Mall, F: Frame, u0: number, u1: number, s: S.Shop): void {
  const { k } = q;
  const w = u1 - u0;
  const mid = (u0 + u1) / 2;
  // the door in the middle and as many windows either side of it as there is room for
  const side = (w - 2.6) / 2;
  const n = Math.max(0, Math.floor((side - 0.5) / (PANE.w + 0.45)));
  const holes: Hole[] = [{ u: mid, w: 2.3, y0: 0, y1: 2.85 }];
  for (const m of [-1, 1]) for (let i = 0; i < n; i++) holes.push({ u: mid + m * (1.3 + (side * (i + 0.5)) / n), w: PANE.w, y0: PANE.y0, y1: PANE.y1 });
  pierced(q.plaster, F, u0, u1, 0, ROOF, holes, 0, s.wall, 0.28, shade(s.wall, 0.72));
  for (const [i, h] of holes.entries()) {
    if (!i) {
      hangCell(k.art, q.door, F, h.u, 0.02, h.w, h.y1 - 0.02, -0.26);
      continue;
    }
    showWindow(q, F, h);
    awning(q, F, h.u, h.w + 0.3, 4.95, s.cloth ?? 0x1b1b1e);
  }
  awning(q, F, mid, 2.8, 3.75, s.cloth ?? 0x1b1b1e);
  // a darker foot, a pier at each end
  for (const [l, r] of [[u0, mid - 1.15], [mid + 1.15, u1]]) box(k.plain, F, l, r, 0, 0.25, 0, 0.07, shade(s.wall, 0.62));
  for (const u of [u0 + 0.3, u1 - 0.3]) box(q.plaster, F, u - 0.3, u + 0.3, 0.25, s.top - 0.32, 0, 0.16, shade(s.wall, 0.9));
  parapet(q, F, u0, u1, s.top, s.wall);
  // the name, in letters that stand off the wall
  const [long, high] = [Math.min(w - 2.4, s.name.length * 0.82 + 0.6), Math.min(1.35, s.top - 5.7)];
  const ink = s.ink ?? 0xffffff;
  const lit = ink === 0xffffff; // (a shade off white, or the glow eats the letters after dark)
  raised(k, F, words(s.name, LETTERS, long, high), mid - long / 2, 5.25, 0.02, 0.14, lit ? 0xc9c4ba : ink, shade(ink, 0.5), lit ? k.lamp : k.plain);
  const [x, z] = F.g(mid, 1.1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 2.4, label: s.name, hint: s.hint, catalog: s.catalog });
}

/** Wide glass doors under a deep flat canopy: a way into the mall. */
function entry(b: DistrictBuilder, q: Mall, F: Frame, u0: number, u1: number, name: string): void {
  const { k } = q;
  const mid = (u0 + u1) / 2;
  const c = S.CREAM;
  pierced(q.plaster, F, u0, u1, 0, ROOF, [{ u: mid, w: 7.2, y0: 0, y1: 3.6 }], 0, c, 0.4, shade(c, 0.72));
  hangCell(k.art, q.way, F, mid, 0.02, 7.2, 3.58, -0.38);
  parapet(q, F, u0, u1, 10.2, c);
  box(q.k.plain, F, mid - 4.4, mid + 4.4, 4, 4.4, 0, 3.4, WHITE);
  sheetOf(k.lamp, F, [mid - 3.9, 3.99, 0.4], [mid + 3.9, 3.99, 0.4], [mid + 3.9, 3.99, 3], [mid - 3.9, 3.99, 3], 0xfff0cc);
  for (const u of [mid - 4.1, mid + 4.1]) {
    const [x, z] = F.g(u, 3.1);
    k.metal.post(x, z, 0.12, 0, 4, STEEL, 10);
    b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, 4, true);
  }
  raised(k, F, words(name, LETTERS, name.length * 0.7, 1.2), mid - name.length * 0.35, 6.6, 0.02, 0.14, 0x54265f, 0x2c1432, k.plain);
  const food = name === 'FOOD COURT';
  const [x, z] = F.g(mid, 1.4);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 2.8, label: food ? 'South Food Court' : 'Mall directory', hint: food ? 'pretzels, pizza, cinnamon rolls' : '130 shops and one map', catalog: food ? 'outlet-food' : 'outlet-directory' });
}

/** A wall with nothing to sell: piers every dozen steps and a stripe. */
function blank(q: Mall, F: Frame, u0: number, u1: number, c: number, top = 7.4, look: 'plain' | 'docks' | 'windows' = 'plain'): void {
  const docks = look === 'docks';
  const w = u1 - u0;
  parapet(q, F, u0, u1, top, c);
  if (look === 'windows' && w > PANE.w + 1.6) {
    // (the side of a shop: its windows, no door)
    const count = Math.floor((w - 1) / (PANE.w + 0.6));
    const holes = Array.from({ length: count }, (_, i): Hole => ({ u: u0 + (w * (i + 0.5)) / count, w: PANE.w, y0: PANE.y0, y1: PANE.y1 }));
    pierced(q.plaster, F, u0, u1, 0, ROOF, holes, 0, c, 0.28, shade(c, 0.72));
    for (const h of holes) {
      showWindow(q, F, h);
      awning(q, F, h.u, h.w + 0.3, 4.95, 0x1b1b1e);
    }
    return;
  }
  wall(q.plaster, F, u0, 0, u1, 0, 0, ROOF, c);
  box(q.k.plain, F, u0, u1, 0, 0.9, 0, 0.05, shade(c, 0.66));
  const n = Math.max(1, Math.round(w / 11));
  for (let i = 0; i <= n; i++) {
    const u = Math.min(u1 - 0.3, Math.max(u0 + 0.3, u0 + (w * i) / n));
    if (w > 5) box(q.plaster, F, u - 0.3, u + 0.3, 0.05, top - 0.32, 0, 0.18, shade(c, 0.88));
    if (docks && i < n && i % 3 === 1) for (const m of [0.32, 0.68]) {
      const at = u0 + (w * (i + m)) / n;
      hangCell(q.k.art, q.dock, F, at, 0.95, 2.7, 3.2, 0.06);
      box(q.k.plain, F, at - 1.6, at + 1.6, 4.2, 4.35, 0, 0.9, STEEL);
      for (const e of [-1.5, 1.5]) box(q.k.plain, F, at + e - 0.12, at + e + 0.12, 0.55, 1.05, 0.05, 0.3, 0x1c1c1e);
    }
  }
}

const same = (p: S.P, q: S.P): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.2;

/** The shops along every wall that has some; the rest of the outlines plain. */
function* fronts(b: DistrictBuilder): Generator<string> {
  const q = mall(b);
  for (const f of S.FRONTS) {
    const [F, len] = along(f.a, f.b);
    const whole = f.wide?.reduce((s, w) => s + w, 0) ?? f.parts.length;
    let u = 0;
    for (const [i, part] of f.parts.entries()) {
      const next = u + (len * (f.wide?.[i] ?? 1)) / whole;
      if (part === 0) blank(q, F, u, next, i % 2 ? S.TAN : S.OCHRE);
      else if ('entry' in part) entry(b, q, F, u, next, part.entry);
      else shopFront(b, q, F, u, next, part);
      u = next;
      yield 'outlet shop';
    }
  }
  const c = collector();
  const flat = deck(b, 0xb4aea2);
  for (const id of S.IDS) {
    const ring = S.RINGS[id];
    const area = ring.reduce((s, p, i) => s + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0);
    for (let i = 0; i < ring.length; i++) {
      const [p, r] = [ring[i], ring[(i + 1) % ring.length]];
      const [l, e] = area > 0 ? [r, p] : [p, r];
      if (S.FRONTS.some((f) => same(f.a, l) && same(f.b, e))) continue;
      const [F, len] = along(l, e);
      const back = id === S.IDS[0];
      blank(q, F, 0, len, back ? S.TAN : id === S.IDS[1] ? S.BRICK : id === S.IDS[2] ? S.OCHRE : S.BROWN, back ? 7.8 : 7.2, back ? (len > 200 ? 'docks' : 'plain') : 'windows');
    }
    const local = ring.map(([x, z]): Pt => [x - O.x, z - O.z]);
    flatRoof(b, c, local, ROOF, flat);
    solidRing(b, local, 0, 7.4);
    yield 'outlet walls';
  }
  c.done(b);
}

/** The white flat roof over a band of glass on a square shaft; the mall's name or the red, white and blue flag near its top. */
function tower(b: DistrictBuilder, q: Mall, t: S.Tower): void {
  const { k } = q;
  const [x0, x1, z0, z1] = t.box;
  const [w, d] = [x1 - x0 + 0.5, z1 - z0 + 0.5];
  const F = new Frame((x0 + x1) / 2 - O.x, (z0 + z1) / 2 - O.z, 0);
  const glass = t.top - 2.5;
  const faces: [Frame, number, 's' | 'e' | 'n' | 'w'][] = [[F.at(0, d / 2), w, 's'], [F.at(w / 2, 0, Math.PI / 2), d, 'e'], [F.at(0, -d / 2, Math.PI), w, 'n'], [F.at(-w / 2, 0, -Math.PI / 2), d, 'w']];
  for (const [G, len, side] of faces) {
    const h = len / 2;
    // (over the shops only: below, the shops' own fronts go on through it)
    wall(q.plaster, G, -h, 0, h, 0, ROOF - 0.6, glass, t.wall);
    box(k.plain, G, -h - 0.06, h + 0.06, glass - 0.18, glass, -0.1, 0.1, WHITE);
    hangCell(k.art, q.band, G, 0, glass, len - 0.5, 2.1, -0.3);
    for (const u of [-h + 0.14, h - 0.14]) box(k.plain, G, u - 0.14, u + 0.14, glass, t.top - 0.4, -0.42, -0.14, WHITE);
    if (!(t.sides as readonly string[]).includes(side)) continue;
    if (t.says === 'mall') {
      box(k.plain, G, -3.3, 3.3, glass - 3.1, glass - 0.75, 0, 0.16, 0x2c1432);
      hangCell(k.art, board(k), G, 0, glass - 3.05, 6.5, 2.25, 0.18);
    } else if (t.says === 'flag') {
      const [y, high] = [glass - 2.9, 1.9];
      box(k.plain, G, -1.9, 1.9, y - 0.1, y + high + 0.1, 0, 0.12, 0x1f2d4a);
      sheetOf(k.lamp, G, [-1.8, y, 0.14], [0, y, 0.14], [0, y + high, 0.14], [-1.8, y + high, 0.14], 0xf6f4ee);
      sheetOf(k.lamp, G, [0, y, 0.14], [1.8, y, 0.14], [1.8, y + high, 0.14], [0, y + high, 0.14], 0xc4202e);
    }
  }
  // the roof: a thin white slab, wide over the walls
  box(k.plain, F, -w / 2 - 1.5, w / 2 + 1.5, t.top - 0.4, t.top, -d / 2 - 1.5, d / 2 + 1.5, WHITE);
  solid(b, F, -w / 2, w / 2, -d / 2, d / 2, ROOF - 0.6, t.top);
}
const boards = new WeakMap<Kit, Cell>();
function board(k: Kit): Cell {
  let c = boards.get(k);
  if (!c) boards.set(k, (c = k.art.cell(420, 146, nameBoard(false))));
  return c;
}

/** The tent: white cloth drawn up to two peaks, its edges swinging down to eight posts. */
function tent(b: DistrictBuilder, q: Mall): void {
  const { x, z, hx, hz } = S.TENT;
  const F = new Frame(x - O.x, z - O.z, 0);
  const [NX, NZ] = [14, 26];
  const [low, rise, peaks] = [4.3, 5, [-hz * 0.5, hz * 0.5]];
  const at = (i: number, j: number): [number, number, number] => {
    const [s, t] = [(i / NX) * 2 - 1, (j / NZ) * 2 - 1];
    // the edges are drawn in between the corners
    const [u, v] = [s * hx * (1 - 0.16 * (1 - Math.min(1, Math.abs(((t + 1) % 1) * 2 - 1)) ** 2)), t * hz * (1 - 0.09 * (1 - s * s))];
    const near = Math.min(...peaks.map((p) => Math.hypot(u, v - p)));
    const lift = 0.9 * Math.max(s * s, t * t) ** 3;
    return [u, low + rise * Math.exp(-near / 3.1) + 0.8 * Math.exp(-((near / 7) ** 2)) + lift, v];
  };
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) pos.push(...F.p(...at(i, j)));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const n = j * (NX + 1) + i;
    index.push(n, n + NX + 1, n + 1, n + 1, n + NX + 1, n + NX + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const cloth = mat(b, { color: 0xf1ead8, emissive: 0xffdfa6, roughness: 0.85, side: THREE.DoubleSide }, 0.55);
  const m = new THREE.Mesh(b.res.geometry(g), cloth);
  m.castShadow = m.receiveShadow = true;
  b.add(m);
  for (const i of [0, NX]) for (const j of [0, NZ / 2, NZ]) {
    const [u, y, v] = at(i, j);
    const [px, pz] = F.g(u * 1.06, v * 1.03);
    q.k.metal.bar([px, 0, pz], F.p(u, y + 0.25, v), 0.2, WHITE);
    b.collider(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 0, y, true);
  }
  for (const v of peaks) {
    const [px, pz] = F.g(0, v);
    q.k.metal.post(px, pz, 0.16, 0, low + rise + 0.75, WHITE, 12);
    q.k.metal.post(px, pz, 0.6, low + rise + 0.62, low + rise + 0.74, WHITE, 16);
    b.collider(px - 0.16, px + 0.16, pz - 0.16, pz + 0.16, 0, low + rise, true);
  }
  b.light(0xffe0a8, 26, 26, ...F.p(0, 5.2, 0), 0.05);
}

function* above(b: DistrictBuilder): Generator<string> {
  const q = mall(b);
  for (const t of S.TOWERS) {
    tower(b, q, t);
    yield 'outlet tower';
  }
  tent(b, q);
  yield 'outlet tent';
  // the sign on the Boulevard: a plum board on two stone legs, read from both ways
  const { k } = q;
  const P = new Frame(S.PYLON[0] - O.x, S.PYLON[1] - O.z, 0);
  const art = k.art.cell(300, 330, nameBoard(true));
  for (const u of [-2.2, 2.2]) box(q.plaster, P, u - 0.55, u + 0.55, 0, 4.4, -0.5, 0.5, S.BROWN);
  box(q.plaster, P, -3.2, 3.2, 0, 0.7, -0.75, 0.75, S.TAN);
  box(k.plain, P, -3.3, 3.3, 4.4, 11.4, -0.4, 0.4, 0x2c1432);
  box(k.plain, P, -3.9, 3.9, 11.4, 11.7, -0.8, 0.8, WHITE);
  for (const s of [0, Math.PI]) hangCell(k.art, art, P.at(0, 0, s), 0, 4.55, 6.3, 6.7, 0.42);
  solid(b, P, -3.2, 3.2, -0.75, 0.75, 0, 0.7);
  for (const u of [-2.2, 2.2]) solid(b, P, u - 0.55, u + 0.55, -0.5, 0.5, 0.7, 4.4);
  solid(b, P, -3.3, 3.3, -0.4, 0.4, 4.4, 11.7);
}

function* grounds(b: DistrictBuilder): Generator<string> {
  const q = mall(b);
  const { k } = q;
  plazaFloors(b, S.PAVED.map(([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), { base: '#c4ab8c', joint: '#93805f', along: [0, 1], pattern: 'band' }, FLOOR_Y);
  desertBeds(b, O, S.BEDS, 0xb7966c);
  yield 'outlet paving';
  // a kerb round each bed, boulders in it
  let seed = 7;
  const roll = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [x, z, hx, hz] of S.BEDS) {
    const F = new Frame(x - O.x, z - O.z, 0);
    for (const [u0, u1, v0, v1] of [[-hx - 0.15, hx + 0.15, hz, hz + 0.15], [-hx - 0.15, hx + 0.15, -hz - 0.15, -hz], [-hx - 0.15, -hx, -hz, hz], [hx, hx + 0.15, -hz, hz]]) box(k.plain, F, u0, u1, 0, 0.16, v0, v1, 0xcfc4b0);
    for (let i = 0; i < Math.max(2, hx * hz * 0.4); i++) {
      const r = 0.3 + roll() * 0.4;
      const [px, pz] = F.g((roll() * 2 - 1) * Math.max(0, hx - r), (roll() * 2 - 1) * Math.max(0, hz - r));
      k.stone.post(px, pz, r, 0, r * 0.8, [0xb98f6a, 0xa8805e, 0xc8a27c][i % 3], 7, r * 0.55);
      b.collider(px - r * 0.8, px + r * 0.8, pz - r * 0.8, pz + r * 0.8, 0, r * 0.8, false);
    }
  }
  yield 'outlet beds';
  for (const [wx, wz] of S.LAMPS) {
    const [x, z] = [wx - O.x, wz - O.z];
    k.plain.post(x, z, 0.24, 0, 0.35, 0xb8b0a2, 12);
    k.metal.post(x, z, 0.075, 0.35, 4.6, STEEL, 8);
    k.metal.post(x, z, 0.5, 4.72, 4.8, STEEL, 16, 0.42);
    k.lamp.post(x, z, 0.4, 4.6, 4.71, 0xfff2d0, 14);
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 4.6, true);
  }
  // benches in the first court
  for (const [wx, wz] of S.BENCHES) {
    const F = new Frame(wx - O.x, wz - O.z, 0);
    for (const v of [-0.18, 0, 0.18]) box(k.plain, F, -0.95, 0.95, 0.42, 0.47, v - 0.07, v + 0.07, 0x7a5232);
    for (const u of [-0.75, 0.75]) box(k.metal, F, u - 0.04, u + 0.04, 0, 0.42, -0.22, 0.22, 0x33363a);
    solid(b, F, -0.95, 0.95, -0.24, 0.24, 0, 0.47, false);
  }
  for (const s of S.SHOPPERS) b.crowd.tourists.push({ pts: s.pts.map(([x, z]): [number, number] => [x, z]), prop: s.prop, y: FLOOR_Y });
  yield 'outlet lamps';
  yield* plant(b, S.PALMS.flatMap(([x, z], i) => [DATE, x, z, 7.6 + ((i * 5) % 7) * 0.35]), O);
  yield 'outlet palms';
  clad(b, q.plaster, 'stucco', 0xffe0b4, 0.16);
  yield 'outlet stucco';
  const show = (night: boolean): THREE.CanvasTexture => picture(b, 4096, 512, (g) => paintDisplays(g, 4096, 512, night, '#c9b48c', '#1b1b1e'));
  const day = show(false);
  yield 'outlet windows by day';
  const night = show(true);
  yield 'outlet windows by night';
  q.panes.mesh(b, mat(b, { map: day, emissiveMap: night, emissive: 0xffffff, roughness: 0.4 }, 0.85), false);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 340,
    near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 90000, geometryMB: 6, canvasMB: 40 },
    pieces: [fronts, above, grounds],
  });
}
