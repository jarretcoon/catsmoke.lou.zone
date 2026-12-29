// Builds the hotels written down as innPlan.ts says: floors of windows from flatsKit.ts over a ground floor from the motels' walls (motelRowArt.ts), bays, gables,
// the roof over the drive, letters, a sign on posts, and what stands round them (motelYard.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { Yard } from './boneyardKit.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import { COLS } from './heroAllureArt.ts';
import type { Flats } from './flatsKit.ts';
import { Faces, tint } from './hallKit.ts';
import { Frame, Kit, box, hangCell, house, local, plate, sheetOf, solid } from './heroChapelKit.ts';
import { Faces as Plain } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { machines, postsOf, shown } from './innPlan.ts';
import type { Bay, Inn, Pylon } from './innPlan.ts';
import type { Lanes } from './laneClear.ts';
import { bare, clay, wallOf } from './motelRowArt.ts';
import type { Face } from './motelRowArt.ts';
import { face } from './motelRowSigns.ts';
import { sideOf, trim, yard } from './motelYard.ts';
import { paper, plate as board, post, tin } from './neonTrailSigns.ts';
import type { Tools } from './neonTrailSigns.ts';
import { Sheet, fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { mansard } from './roadsideKit.ts';

const FACE: Readonly<Record<string, Face>> = { w: 'windows', l: 'lobby', h: 'hall', s: 'shop', o: 'office', k: 'glass', a: 'arches', d: 'rooms', q: 'screen' };
const BAY = 4;
/** How many times two bays the picture of a lobby's glass is long. */
const longOf = (kind: Face | 'bare'): number => (kind === 'lobby' || kind === 'hall' ? 3 : 1);

export type InnExtra = (b: DistrictBuilder, k: Kit, m: Inn) => void;

const doors = (n: number, frame: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#ecc790' : '#2f3e48', 0, 0, w, h);
  if (dark) for (let i = 0; i < 6; i++) fill(g, '#fff4d8', w * (0.07 + i * 0.16), h * 0.1, w * 0.05, h * 0.05);
  fill(g, dark ? '#8c6238' : '#1b242a', 0, h * 0.74, w, h * 0.26);
  for (let i = 0; i <= n; i++) fill(g, frame, (w * i) / n - 4, 0, 8, h);
  for (const y of [0.004, 0.28, 0.98]) fill(g, frame, 0, h * y - 2, w, 8);
};

/** The houses: ground floors, floors of windows, cornices, roofs. */
function* houses(b: DistrictBuilder, m: Inn): Generator<string> {
  const k = Kit.of(b, 'block');
  const O = m.at;
  const [glass, plain] = [new Plain(), new Plain()];
  const looks = new Map<string, { f: Faces; mat: () => THREE.Material }>();
  const wall = (kind: Face | 'bare', s: number, eaves: number): Faces => {
    const key = kind === 'bare' ? `bare|${s}` : `${kind}|${s}|${eaves}`;
    let hit = looks.get(key);
    if (!hit) looks.set(key, (hit = { f: new Faces(O), mat: () => (kind === 'bare' ? bare(b, `${m.key}|inn ${key}`, m.skins[s]) : wallOf(b, `${m.key}|inn ${key}`, m.skins[s], kind, [0], eaves, 1, longOf(kind))) }));
    return hit.f;
  };
  const tiles = new Map<number, Faces>();
  const o: Flats = { foot: 0, floor: 3, top: 3, walls: [], pier: m.pier, slab: m.slab ?? 0xeceae2, rail: m.rail ?? 0x9aa2a8, deep: m.deep ?? 1.2, paint: m.paint };
  const R = makeRng(hashString(`${m.key} roofs`));
  for (const q of m.blocks) {
    const ring = local(q.ring, O);
    const n = ring.length;
    const y0 = q.from ?? 0;
    // the ground floor
    if (q.foot > y0) for (let i = 0; i < n; i++) {
      const { a, c } = sideOf(q, i, O);
      const kind = q.low ? q.low[i] : 'w';
      if (kind === 'x') continue;
      const look = FACE[kind];
      if (look) wall(look, q.skin ?? 0, q.foot - y0).band([a, c], y0, q.foot, BAY * 2 * longOf(look), q.foot - y0, { whole: 2 * longOf(look) });
      else wall('bare', q.skin ?? 0, 8).band([a, c], y0, q.foot, 8, 8);
    }
    // the floors over it (their kit walks an outline the other way round)
    if (q.top > q.foot) {
      const walls = Array.from({ length: n }, (_, j) => n - 1 - j).map((i): readonly [P2, string] => [ring[(i + 1) % n], shown(q, i).split(' ').reverse().join(' ')]);
      yield* flats(glass, plain, { ...o, foot: q.foot, floor: q.floor, top: q.top, walls }, undefined, () => m.pier);
    }
    footprintColliders(b, ring, y0, q.top);
    // the roof: tiles, or a flat one behind the wall's top
    if (q.hip) {
      const [lean, high, c] = q.hip;
      const f = tiles.get(c) ?? new Faces(O);
      tiles.set(c, f);
      f.deck(mansard(f, q.ring, q.top, q.top + high, lean, 4), q.top + high, 4);
      const [, caps] = [0, q.caps ?? []];
      for (const [f0, t0, out, col] of caps) rim(plain, m, q.ring, q.top + f0, q.top + t0, out, col);
    } else {
      plain.flat(ring, q.top + 0.2, true, q.roof ?? 0xcfccc2);
      for (const [f0, t0, out, col] of q.caps ?? [[-0.3, 0.9, 0.18, m.pier]] as const) rim(plain, m, q.ring, q.top + f0, q.top + t0, out, col);
      if (!q.clean) {
        const { F } = sideOf(q, 0, O);
        for (const [x, z] of machines(q)) { const w = 1.1 + R() * 1.1; box(plain, new Frame(x - O.x, z - O.z, F.yaw), -w, w, q.top + 0.2, q.top + 1.5 + R() * 0.6, -1.2, 0.8 + R(), 0xb9bab4); }
      }
    }
    yield 'inn house';
  }
  // bays before the walls
  for (const q of m.bays ?? []) {
    const { F } = sideOf(m.blocks[q.on[0]], q.on[1], O);
    const [u0, u1] = [q.on[2], q.on[3]];
    const [y0, y1] = q.y;
    if (q.drum) {
      drum(glass, plain, F, q, q.drum);
      solid(b, F, u0 + (u1 - u0) * 0.12, u1 - (u1 - u0) * 0.12, -0.3, q.out * 0.8, y0, y1);
      continue;
    }
    box(plain, F, u0, u1, y0, y1, -0.3, q.out, q.c);
    if (y0 < 6) solid(b, F, u0, u1, -0.3, q.out, y0, y1);
    if (q.glass) {
      const [w, from, to] = q.glass;
      const mid = (u0 + u1) / 2;
      const rows = Math.max(1, Math.round((to - from) / 3));
      const cols = Math.max(1, Math.round(w / 2.6));
      // (the sheet has walls and windows beside its glass: a pane at a time, so only the glass is seen)
      const [g0, gw] = COLS.G;
      for (let i = 0; i < cols; i++) { const [a, c] = [mid - w / 2 + (w * i) / cols, mid - w / 2 + (w * (i + 1)) / cols]; glass.quad(F.p(a, from, q.out + 0.03), F.p(c, from, q.out + 0.03), F.p(c, to, q.out + 0.03), F.p(a, to, q.out + 0.03), 0xffffff, i * 8 + g0, i * 8 + g0 + gw, 0, rows); }
      for (let i = 0; i <= cols; i++) { const u = mid - w / 2 + (w * i) / cols; box(plain, F, u - 0.06, u + 0.06, from, to, q.out, q.out + 0.1, q.c); }
    }
    if (q.hat) {
      const [over, high, c, lean] = q.hat;
      if (lean) {
        const f = tiles.get(c) ?? new Faces(O);
        tiles.set(c, f);
        const ring = [[u0 - over, q.out + over], [u1 + over, q.out + over], [u1 + over, -2], [u0 - over, -2]].map(([u, v]) => { const [x, z] = F.g(u, v); return [x + O.x, z + O.z] as const; });
        const d = Math.min((u1 - u0) / 2 + over, (q.out + over + 2) / 2) - 0.1;
        f.deck(mansard(f, ring, y1, y1 + high, d, 4), y1 + high, 4);
        box(plain, F, u0 - over, u1 + over, y1 - 0.25, y1 + 0.02, -2, q.out + over, 0xf0ece2);
      } else box(plain, F, u0 - over, u1 + over, y1, y1 + high, -0.3 - over, q.out + over, c);
    }
  }
  for (const [n, i, y, c] of m.glow ?? []) {
    const { l, F } = sideOf(m.blocks[n], i, O);
    box(k.lamp, F, 0, l, y, y + 0.1, 0.24, 0.34, c, false);
  }
  for (const q of m.crests ?? []) {
    const { F } = sideOf(m.blocks[q.on[0]], q.on[1], O);
    const [u, y, w, h] = [q.on[2], q.on[3], q.w / 2, q.h];
    const shape: P2[] = q.shape === 'peak' ? [[u - w, y], [u + w, y], [u + w, y + h * 0.42], [u + w * 0.84, y + h * 0.5], [u, y + h], [u - w * 0.84, y + h * 0.5], [u - w, y + h * 0.42]]
      : q.shape === 'step' ? [[u - w, y], [u + w, y], [u + w, y + h * 0.5], [u + w * 0.62, y + h * 0.5], [u + w * 0.62, y + h], [u - w * 0.62, y + h], [u - w * 0.62, y + h * 0.5], [u - w, y + h * 0.5]]
        : q.shape === 'arch' ? [[u - w, y], [u + w, y], ...Array.from({ length: 15 }, (_, i): P2 => { const t = 1 - i / 7; return [u + t * w, y + h * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - t * t * 0.98)))]; })]
          : [[u - w, y], [u + w, y], [u + w, y + h], [u - w, y + h]];
    plate(plain, F, shape, q.out ?? 0.3, q.c, q.deep ?? 0.8, q.edge ?? q.c);
  }
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.88, vertexColors: true }, 0.12));
  for (const { f, mat } of looks.values()) f.mesh(b, mat());
  for (const [c, f] of tiles) f.mesh(b, clay(b, c));
  yield 'inn walls';
  yield* trim(b, k, m);
}
/** A bay like a drum: panes round it, a floor's belt of its colour, its roof. */
function drum(glass: Plain, plain: Plain, F: Frame, q: Bay, step: number): void {
  const [u0, u1] = [q.on[2], q.on[3]];
  const [y0, y1] = q.y;
  const N = 9;
  const round = (s: number): P2[] => Array.from({ length: N + 1 }, (_, i): P2 => { const a = Math.PI * (1 - i / N); return [(u0 + u1) / 2 + ((u1 - u0) / 2 + s) * Math.cos(a), (q.out + s) * Math.sin(a)]; });
  const face = (f: Plain, s: number, a: number, c: number, hue: number, panes: boolean): void => { const r = round(s); for (let i = 0; i < N; i++) f.quad(F.p(r[i][0], a, r[i][1]), F.p(r[i + 1][0], a, r[i + 1][1]), F.p(r[i + 1][0], c, r[i + 1][1]), F.p(r[i][0], c, r[i][1]), hue, panes ? i * 8 : 0, panes ? i * 8 + 1 : 0, 0, panes ? (c - a) / 3 : 0); };
  face(glass, 0, y0, y1, 0xffffff, true);
  const lid = (s: number, y: number, up: boolean): void => { const r = round(s); for (let i = 1; i < N; i++) { const [a, c, d] = [r[0], r[i], r[i + 1]].map(([u, v]) => F.p(u, y, v)); if (up) plain.tri(a, c, d, q.c); else plain.tri(a, d, c, q.c); } };
  for (let y = y0; y <= y1 + 0.01; y += step) { face(plain, 0.12, y - 0.22, y + 0.22, q.c, false); lid(0.12, y + 0.22, true); lid(0.12, y - 0.22, false); }
}
/** A cornice round a house, its inner side too. */
function rim(f: Plain, m: Inn, ring: Inn['blocks'][number]['ring'], y0: number, y1: number, out: number, c: number): void {
  for (let i = 0; i < ring.length; i++) {
    const { l, F } = sideOf({ ring }, i, m.at);
    box(f, F, -out, l + out, y0, y1, -0.28, out, c);
  }
}

/** The door, the roof over the drive before it, the sign on its posts, what it sells. */
function* arrival(b: DistrictBuilder, m: Inn, extra?: InnExtra): Generator<string> {
  const k = Kit.of(b, 'block');
  const O = m.at;
  const D = new Frame(m.door[0] - O.x, m.door[1] - O.z, m.door[2]);
  const w = m.wide ?? 4.4;
  const up = m.up ?? 0;
  if (!m.ownDoor) hangCell(k.art, k.art.cell(Math.round(w * 60), 150, doors(Math.max(2, Math.round(w / 1.1)), '#d9dcdd')), D, 0, up, w, 2.7, 0.1);
  if (!m.ownDoor) box(k.plain, D, -w / 2 - 0.16, w / 2 + 0.16, up + 2.7, up + 2.9, 0, 0.18, 0xd9dcdd);
  if (!m.ownDoor) for (const s of [-1, 1]) box(k.plain, D, s * (w / 2 + 0.08) - 0.08, s * (w / 2 + 0.08) + 0.08, up, up + 2.8, 0, 0.18, 0xd9dcdd);
  if (m.porch) {
    const q = m.porch;
    const E = D.at(q.u ?? 0, 0);
    const [v0, v1] = q.v;
    const h = q.w / 2;
    box(k.plain, E, -h, h, q.y, q.y + q.thick, v0, v1, q.c);
    solid(b, E, -h, h, v0, v1, q.y, q.y + q.thick);
    for (const u of [-0.5, 0, 0.5]) for (const v of [0.3, 0.7]) box(k.lamp, E, u * h * 1.3 - 0.3, u * h * 1.3 + 0.3, q.y - 0.04, q.y, v0 + (v1 - v0) * v - 0.3, v0 + (v1 - v0) * v + 0.3, 0xffecc8, false);
    const t = q.posts?.[0] ?? 0.5;
    for (const [u, v] of postsOf(q)) {
      box(k.plain, E, u - t / 2, u + t / 2, 0, q.y, v - t / 2, v + t / 2, q.post);
      box(k.plain, E, u - t / 2 - 0.12, u + t / 2 + 0.12, 0, 0.9, v - t / 2 - 0.12, v + t / 2 + 0.12, q.post);
      solid(b, E, u - t / 2 - 0.12, u + t / 2 + 0.12, v - t / 2 - 0.12, v + t / 2 + 0.12, 0, q.y);
    }
    if (q.gable) house(k, E.at(0, v1), { w: q.w, d: v1 - v0, eaves: q.y + q.thick, rise: q.gable[0], over: 0.4, overFront: 0.5, overBack: 0, wall: k.plain, c: q.c, roof: q.gable[1], trim: q.c, sides: false, back: false, gableOnly: true });
    if (q.hip) {
      const f = new Faces(O);
      const ring = [[-h - 0.4, v1 + 0.4], [h + 0.4, v1 + 0.4], [h + 0.4, v0], [-h - 0.4, v0]].map(([u, v]) => { const [x, z] = E.g(u, v); return [x + O.x, z + O.z] as const; });
      f.deck(mansard(f, ring, q.y + q.thick, q.y + q.thick + q.hip[1], q.hip[0], 4), q.y + q.thick + q.hip[1], 4);
      f.mesh(b, clay(b, q.hip[2]));
    }
    if (q.vault) {
      const [rise, c] = q.vault;
      const top = q.y + q.thick;
      const line = Array.from({ length: 13 }, (_, i): P2 => { const a = Math.PI * (1 - i / 12); return [Math.cos(a) * (h + 0.3), top + Math.sin(a) * rise]; });
      for (let i = 1; i < line.length; i++) sheetOf(k.plain, E, [line[i - 1][0], line[i - 1][1], v1 + 0.3], [line[i][0], line[i][1], v1 + 0.3], [line[i][0], line[i][1], v0], [line[i - 1][0], line[i - 1][1], v0], c);
      plate(k.plain, E, [...line].reverse(), v1 + 0.1, q.c, 0.4, q.c);
    }
    b.light(0xffe6c0, 9, 16, ...E.p(0, q.y - 0.5, (v0 + v1) / 2), 0);
  } else b.light(0xffe0b4, 2.6, 9, ...D.p(0, up + 2.4, 2.2), 0);
  const [x, z] = D.g(0, 1.5);
  const sells = m.menu ? { kind: 'store' as const, catalog: m.menu, hint: m.hint ?? '' } : mallStore(m.sells ?? 'front', `${m.name}`);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(x, up, z), radius: 2.4, label: m.name });
  yield 'inn door';
  if (m.pool) {
    const [water, deck] = m.pool;
    const [f, g] = [new Faces(O), new Faces(O)];
    g.deck(deck, 0.03, 4);
    f.deck(water, 0.06, 4);
    tint(b, g, 0xd8d0c0);
    f.mesh(b, washed(b, { color: 0x3fb4cc, roughness: 0.12, metalness: 0.1 }, 0.5), false);
  }
  extra?.(b, k, m);
  yield 'inn extras';
  if (!m.pylons?.length) return;
  const y = new Yard(b, true);
  const art = new Sheet(b, m.pylons.some((q) => q.boards.some((r) => r[2] > 6)) ? 1024 : 512, true);
  for (const q of m.pylons) {
    raisePylon({ y, art, F: new Frame(q.at[0] - O.x, q.at[1] - O.z, q.at[2]), wide: 2.2 }, q);
    b.light(q.light ?? 0xffffff, 1.4, 12, ...new Frame(q.at[0] - O.x, q.at[1] - O.z, q.at[2]).p(0, 4, 2.4), 0);
  }
  yield* y.finish();
  yield* art.build(0, 0.8, { side: THREE.DoubleSide, roughness: 0.55, alphaTest: 0.4 });
}
function raisePylon(t: Tools, q: Pylon): void {
  for (const [u, w, top, c] of q.posts) post(t, u, w, top, c, false);
  for (const [u, y, w, h, day, night, lines] of q.boards) {
    tin(t, board(w + 0.12, h + 0.12), u, y, 0.5, new THREE.Color(day).multiplyScalar(0.7).getHex());
    paper(t, w, h, u, y, 0.27, face(day, night, lines));
  }
}

/** The pieces of one hotel, for raiseDistrict. */
export const innPieces = (m: Inn, road: Lanes, extra?: InnExtra): ((b: DistrictBuilder) => Generator<string>)[] => [(b) => houses(b, m), (b) => arrival(b, m, extra), (b) => yard(b, m, road)];
