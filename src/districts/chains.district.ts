// The chain restaurants, coffee houses, drugstores and corner stores of the side streets. The map gives each one's outline and name; here are its walls and roof
// in its own colours, the tower over the door, windows with people behind them, a window for cars, and its sign on the wall and on a post by the street. Where:
// data/street/chains.json (scripts/chain-places.mjs). What each looks like: chainLooks.ts. Every door sells what the place sells.
import PLACES from '../../data/street/chains.json';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import '../world/chainCatalogs.ts';
import { LOOKS } from './chainLooks.ts';
import type { ChainLook, Room } from './chainLooks.ts';
import { clad, shade } from './civicKit.ts';
import { Frame, Kit, box, grown, hangCell, sheetOf, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { clearing, lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { disc, fill, type } from './placeKit.ts';
import type { Cell, Ctx, Paint } from './placeKit.ts';
import { SHRUB, plant } from './plantingKit.ts';
import { PLANTING_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';
import { clockwise } from './towerGlass.ts';

export interface ChainPlace {
  id: string;
  chain: string;
  x: number;
  z: number;
  /** World metres, the outside on the right of whoever walks it. */
  ring: [number, number][];
  /** The wall that looks at the street (it starts at this corner), and the others with room before them. */
  front: number;
  free: number[];
  /** The sign on its post: where, and the way its faces look. */
  sign: [number, number, number] | null;
}
export const districtId = (p: { id: string }): string => `chain-${p.id.replace('/', '-')}`;

/** These sell to cars as well: a window in the long side. */
const DRIVE = new Set(['mcdonalds', 'carlsjr', 'wendys', 'jackbox', 'tacobell', 'deltaco', 'chickfila', 'starbucks', 'dunkin', 'dutchbros', 'panda', 'dairyqueen', 'robertos', 'walgreens', 'cvs']);
/** ...but this one stands on the sidewalk before Treasure Island. */
const NO_LANE = new Set(['way/543638212']);
const SKIN = [0xf0d0b0, 0xc68e63, 0x8a5a3c, 0xe0b088].map((c) => `#${c.toString(16)}`);
const CLOTH = ['#2f4f8c', '#a8303a', '#3c6a4a', '#d8d2c4', '#6a4a7a', '#c8862a'];
const GOODS = ['#d8303a', '#f2c42c', '#2f7ac0', '#3f9a5a', '#f08a2a', '#f4f2ea', '#7a4aa8', '#5ab8c8'];

// ---------------------------------------------------------------- windows and doors

const heads = (g: Ctx, w: number, h: number, dark: boolean, at: readonly number[], y: number, r: number, s: number): void => {
  at.forEach((x, i) => {
    disc(g, dark ? SKIN[(i + s) % 4] : '#38302a', w * x, h * y, h * r);
    fill(g, dark ? CLOTH[(i * 5 + s) % 6] : '#2c3238', w * x - h * r * 1.5, h * (y + r * 0.8), h * r * 3, h * 0.2);
  });
};
/** What one sees through a window, by day mostly the sky in the glass. `s` makes two of them differ. */
const ROOM: Readonly<Record<Room, (c: string, s: number) => Paint>> = {
  dining: (c, s) => (g, w, h, dark) => {
    fill(g, dark ? '#e8c48c' : '#5d6b70', 0, 0, w, h);
    fill(g, dark ? '#c89a62' : '#4a5659', 0, h * 0.52, w, h * 0.48);
    for (const x of [0.25, 0.75]) { fill(g, dark ? '#7a5a3a' : '#3c4648', w * x - 1, 0, 2, h * 0.2); disc(g, dark ? '#ffe8b8' : '#7c8a8a', w * x, h * 0.23, h * 0.05); }
    for (const x of [0, 0.36, 0.72]) fill(g, dark ? c : '#3a3f42', w * (x + 0.02), h * 0.58, w * 0.11, h * 0.42);
    heads(g, w, h, dark, s ? [0.24, 0.62] : [0.2, 0.52, 0.88], 0.5, 0.065, s);
    fill(g, dark ? '#8a5e38' : '#333a3c', w * 0.14, h * 0.76, w * 0.2, h * 0.035);
    fill(g, dark ? '#8a5e38' : '#333a3c', w * 0.5, h * 0.76, w * 0.2, h * 0.035);
  },
  counter: (c, s) => (g, w, h, dark) => {
    fill(g, dark ? '#ead9bc' : '#5f6b6e', 0, 0, w, h);
    fill(g, dark ? c : '#49565a', 0, h * 0.08, w, h * 0.09);
    for (let i = 0; i < 4; i++) { fill(g, dark ? '#fff6e0' : '#75827f', w * (0.05 + i * 0.235), h * 0.2, w * 0.2, h * 0.16); for (let k = 0; k < 3; k++) fill(g, dark ? '#8a7a68' : '#56625f', w * (0.07 + i * 0.235), h * (0.23 + k * 0.04), w * (0.1 + ((i + k + s) % 3) * 0.025), h * 0.014); }
    heads(g, w, h, dark, s ? [0.3, 0.7] : [0.2, 0.5], 0.46, 0.06, s + 1);
    fill(g, dark ? '#a8784c' : '#3e4749', 0, h * 0.66, w, h * 0.34);
    fill(g, dark ? c : '#50595a', 0, h * 0.63, w, h * 0.045);
  },
  coffee: (c, s) => (g, w, h, dark) => {
    fill(g, dark ? '#c89a66' : '#58646a', 0, 0, w, h);
    fill(g, dark ? c : '#454f52', 0, h * 0.08, w, h * 0.3);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) fill(g, dark ? GOODS[(i * 3 + k + s) % 8] : '#65706f', w * (0.05 + i * 0.105), h * (0.13 + k * 0.13), w * 0.05, h * 0.07);
    for (const x of [0.2, 0.5, 0.8]) { fill(g, '#2a2420', w * x - 1, 0, 2, h * 0.3); disc(g, dark ? '#ffdf9c' : '#8a948e', w * x, h * 0.33, h * 0.042); }
    heads(g, w, h, dark, s ? [0.18, 0.44, 0.8] : [0.3, 0.72], 0.55, 0.062, s);
    fill(g, dark ? '#5a3c28' : '#363e40', 0, h * 0.79, w, h * 0.21);
    for (const x of s ? [0.44] : [0.3, 0.72]) fill(g, dark ? '#d8e6f0' : '#7a8688', w * x + h * 0.08, h * 0.7, w * 0.08, h * 0.09);
  },
  aisles: (c, s) => (g, w, h, dark) => {
    fill(g, dark ? '#f6f4e8' : '#687579', 0, 0, w, h);
    for (const x of [0.12, 0.5, 0.88]) fill(g, dark ? '#ffffff' : '#93a0a0', w * x - w * 0.08, h * 0.05, w * 0.16, h * 0.025);
    for (let k = 0; k < 4; k++) {
      fill(g, dark ? '#b8b4a8' : '#4c5759', 0, h * (0.4 + k * 0.155), w, h * 0.018);
      for (let i = 0; i < 16; i++) { const q = (i * 7 + k * 5 + s * 3) % 8; fill(g, dark ? GOODS[q] : `rgb(${88 + q * 5},${98 + q * 4},${100 + q * 4})`, w * (i / 16) + 1, h * (0.3 + k * 0.155 + (q % 3) * 0.014), w / 16 - 3, h * (0.1 - (q % 3) * 0.014)); }
    }
    // a paper in the window
    fill(g, c, w * (s ? 0.08 : 0.56), h * 0.34, w * 0.34, h * 0.36);
    type(g, s ? 'OPEN' : '2 FOR 1', w * (s ? 0.25 : 0.73), h * 0.46, w * 0.28, h * 0.12, { font: '900 #px Arial', color: '#ffffff' });
    type(g, s ? '24 HOURS' : 'TODAY', w * (s ? 0.25 : 0.73), h * 0.6, w * 0.26, h * 0.08, { font: '700 #px Arial', color: '#ffffff' });
  },
};
const framed = (inner: Paint, bar: string, panes: number): Paint => (g, w, h, dark) => {
  inner(g, w, h, dark);
  for (let i = 0; i <= panes; i++) fill(g, bar, (w * i) / panes - (i ? (i === panes ? 6 : 3) : 0), 0, 6, h);
  for (const y of [0, 0.975]) fill(g, bar, 0, h * y, w, h * 0.03);
};
const doors = (inner: Paint, bar: string, c: string): Paint => (g, w, h, dark) => {
  inner(g, w, h, dark);
  for (const x of [0, 0.485, 0.955]) fill(g, bar, w * x, 0, w * 0.045, h);
  for (const y of [0, 0.2, 0.95]) fill(g, bar, 0, h * y, w, h * 0.045);
  for (const x of [0.4, 0.55]) fill(g, '#d8dad8', w * x, h * 0.5, w * 0.03, h * 0.2);
  fill(g, c, w * 0.08, h * 0.05, w * 0.84, h * 0.13);
  type(g, 'WELCOME', w * 0.5, h * 0.118, w * 0.6, h * 0.09, { font: '900 #px Arial', color: '#ffffff' });
  fill(g, dark ? '#fffbe8' : '#e8e6dc', w * 0.63, h * 0.34, w * 0.2, h * 0.13);
  type(g, 'PULL', w * 0.73, h * 0.405, w * 0.16, h * 0.06, { font: '700 #px Arial', color: '#5a4a40' });
};
const pickup = (inner: Paint, bar: string): Paint => (g, w, h, dark) => {
  inner(g, w, h, dark);
  for (const x of [0, 0.47, 0.94]) fill(g, bar, w * x, 0, w * 0.06, h);
  for (const y of [0, 0.93]) fill(g, bar, 0, h * y, w, h * 0.07);
};

// ---------------------------------------------------------------- one place

const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const inside = (ring: readonly P2[], x: number, z: number): boolean => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};

function* build(b: DistrictBuilder, p: ChainPlace, L: ChainLook, road: Lanes): Generator<string> {
  const R = makeRng(hashString(p.id));
  const k = Kit.of(b, 'block');
  const f = k.plain;
  const at = (q: readonly [number, number]): P2 => [q[0] - p.x, q[1] - p.z];
  const ring = clockwise(p.ring.map(at));
  const loop = [...ring, ring[0]];
  const h = L.h;
  const xs = p.ring.map((q) => q[0] - p.x);
  const zs = p.ring.map((q) => q[1] - p.z);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  b.zone(L.name, x0 - 9, x1 + 9, z0 - 9, z1 + 9);
  b.building((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, css(shade(L.wall, 1.08)), L.name);
  footprintColliders(b, ring, 0, h + 0.3);

  // the walls, their foot, and the band or the roof over them
  const skin = new Faces();
  skin.wall(loop, 0, h, { c: L.wall, v0: 0, v1: h });
  belt(f, ring, 0, L.foot[1], 0.06, L.foot[0], shade(L.foot[0], 0.8));
  if (L.roof) {
    const [low, top] = [grown(ring, 0.75), grown(ring, -1.5)];
    const [e, y1] = [h - 0.12, h + 1.75];
    f.shelf(loop, [...low, low[0]], e, false, shade(L.wall, 0.92), 1);
    belt(f, low, e, e + 0.22, 0.02, L.head[0]);
    k.roof.wall([...low, low[0]], e + 0.2, y1, { c: L.roof, v0: 0, v1: 2.9 }, [...top, top[0]]);
    f.flat(top, y1 - 0.02, true, 0xa8a49a, 1);
    belt(f, top, y1 - 0.08, y1 + 0.1, 0.05, shade(L.roof, 0.7));
  } else {
    f.flat(ring, h - 0.1, true, 0xb9b5ab, 1);
    belt(f, ring, h - L.head[1], h + 0.35, 0.14, L.head[0], shade(L.head[0], 0.7));
    f.wall([...loop].reverse(), h - 0.1, h + 0.35, { c: shade(L.head[0], 0.78), m: 1e6 });
    (L.stripes ?? []).forEach((c, i) => belt(f, ring, h - L.head[1] * (0.2 + i * 0.27), h - L.head[1] * (0.2 + i * 0.27) + 0.17, 0.16, c));
    if (L.line) belt(f, ring, h - L.head[1] - 0.16, h - L.head[1], 0.1, L.line, shade(L.line, 0.7));
    // what keeps it cool
    const room = grown(ring, -1.9);
    let up = 0;
    for (let i = 0; i < 24 && up < 3; i++) {
      const [x, z] = [x0 + (x1 - x0) * (0.2 + R() * 0.6), z0 + (z1 - z0) * (0.2 + R() * 0.6)];
      if (![[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([a, c]) => inside(room, x + a, z + c))) continue;
      up++;
      f.box(x, h + 0.45, z, 1.7, 1.1, 1.3, 0, 0xc4c6c2);
      f.box(x, h + 1.05, z, 0.9, 0.12, 0.9, 0, 0x5c6064);
    }
  }
  yield 'chain walls';

  const side = (i: number): [Frame, number] => {
    const [l, r] = [at(p.ring[i]), at(p.ring[(i + 1) % p.ring.length])];
    return [new Frame((l[0] + r[0]) / 2, (l[1] + r[1]) / 2, Math.atan2(l[1] - r[1], r[0] - l[0])), Math.hypot(r[0] - l[0], r[1] - l[1])];
  };
  const [F, len] = side(p.front);
  const W = len / 2 - 0.35;
  const bar = L.room === 'aisles' ? '#c8ccc8' : '#3a3634';
  const views = [0, 1].map((s) => k.art.cell(230, 176, framed(ROOM[L.room](L.inside, s), bar, 2)));
  const sill = L.room === 'dining' ? 0.8 : 0.5;
  const HEAD = 2.8;

  // the tower over the door, the door, the board
  const tw = L.tower ? Math.min(L.tower[0], len - 0.8) : 0;
  const out = L.tower ? (L.roof ? 1.05 : 0.55) : 0;
  const top = L.tower ? L.tower[1] : h;
  const du = len > 13 ? (R() < 0.5 ? -1 : 1) * Math.min(len * 0.17, W - tw / 2 - 0.2) : 0;
  if (L.tower) {
    const c = L.tower[2];
    box(f, F, du - tw / 2, du + tw / 2, 0, top, -1.5, out, c);
    box(f, F, du - tw / 2 - 0.05, du + tw / 2 + 0.05, 0, L.foot[1], -0.2, out + 0.06, L.foot[0]);
    box(f, F, du - tw / 2 - 0.16, du + tw / 2 + 0.16, top - 0.02, top + 0.26, -1.66, out + 0.16, shade(c, 0.72));
    solid(b, F, du - tw / 2, du + tw / 2, 0, out + 0.06, 0, top);
  }
  hangCell(k.art, k.art.cell(170, 200, doors(ROOM[L.room](L.inside, 1), bar, css(L.head[0]))), F, du, 0.02, 2.2, 2.55, out + (L.tower ? 0.07 : 0.08));
  const canopy = (G: Frame, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, colors: readonly number[]): void => {
    const n = colors.length > 1 ? Math.max(2, Math.round((u1 - u0) / 0.42)) : 1;
    const w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const c = colors[i % colors.length];
      const [a, d] = [u0 + i * w, u0 + (i + 1) * w];
      sheetOf(f, G, [a, y0, v1], [d, y0, v1], [d, y1, v0], [a, y1, v0], c);
      sheetOf(f, G, [a, y0 - 0.2, v1], [d, y0 - 0.2, v1], [d, y0, v1], [a, y0, v1], c);
      sheetOf(f, G, [d, y0 - 0.01, v1], [a, y0 - 0.01, v1], [a, y1 - 0.01, v0], [d, y1 - 0.01, v0], shade(c, 0.6));
    }
    const ends = (u: number, flip: boolean, c: number): void => { const t: P3[] = [G.p(u, y0, v0), G.p(u, y0, v1), G.p(u, y1, v0)]; f.tri(t[0], t[flip ? 2 : 1], t[flip ? 1 : 2], c); };
    ends(u0, false, colors[0]);
    ends(u1, true, colors[(n - 1) % colors.length]);
  };
  if (!L.tower) canopy(F, du - 1.5, du + 1.5, 2.72, 3.2, 0.06, 0.78, L.awning ?? [L.head[0]]);
  // (the drawing of a board is one cell; every board is a lit box with it before)
  const [bw, bh] = L.board;
  const face = k.art.cell(Math.min(430, Math.round(bw * 100)), Math.min(430, Math.round(bw * 100)) * (bh / bw) | 0, L.board[2]);
  const board = (G: Frame, u: number, y: number, v: number, w: number, tall: number, c: Cell): void => {
    box(f, G, u - w / 2 - 0.06, u + w / 2 + 0.06, y - 0.06, y + tall + 0.06, v, v + 0.16, 0x4a4846);
    hangCell(k.art, c, G, u, y, w, tall, v + 0.17);
  };
  {
    const room = L.tower ? top - 3 : bh;
    const s = Math.min(1, L.tower ? (tw - 0.5) / bw : (len - 0.6) / bw, L.tower ? (room - 0.3) / bh : 1);
    // (under a roof without a tower it stands on the eaves)
    const y = L.tower ? 3 + (room - bh * s) / 2 : L.roof ? h + 0.12 : h + 0.3 - bh * s;
    board(F, du, y, L.tower ? out : L.roof ? 0.6 : 0.14, bw * s, bh * s, face);
  }
  yield 'chain front';

  // windows along a wall, `skip`: where its door and tower are
  const glaze = (G: Frame, u0: number, u1: number, skip: readonly [number, number] | null, most = 99): number[] => {
    const mids: number[] = [];
    for (const [a, c] of skip ? [[u0, skip[0]], [skip[1], u1]] : [[u0, u1]]) {
      if (c - a < 1.7) continue;
      const n = Math.max(1, Math.round((c - a) / 3));
      const w = (c - a) / n;
      for (let i = 0; i < n && mids.length < most; i++) {
        const u = a + w * (i + 0.5);
        const wide = Math.min(w - 0.4, 3.4);
        mids.push(u);
        box(f, G, u - wide / 2 - 0.09, u + wide / 2 + 0.09, sill - 0.1, sill, 0, 0.16, shade(L.foot[0], 1.12));
        box(f, G, u - wide / 2 - 0.09, u + wide / 2 + 0.09, HEAD, HEAD + 0.1, 0, 0.1, shade(L.foot[0], 1.12));
        hangCell(k.art, views[mids.length % 2], G, u, sill, wide, HEAD - sill, 0.085);
        if (L.awning) canopy(G, u - wide / 2 - 0.05, u + wide / 2 + 0.05, 2.62, 3.2, 0.1, 0.74, L.awning);
        else box(k.lamp, G, u - 0.12, u + 0.12, 3.05, 3.3, 0.02, 0.2, 0xffe6b8);
      }
    }
    return mids;
  };
  const door = Math.max(tw / 2 + 0.2, 1.45);
  const mids = glaze(F, -W, W, [du - door, du + door]);
  // the other walls: windows round the corner, a board where there is room, the window for cars on the longest
  const others = p.free.map((i) => [i, ...side(i)] as const).filter(([, , l]) => l > 4.5).sort((a, c) => c[2] - a[2]);
  const back = others.find(([, G]) => Math.cos(G.yaw - F.yaw) < -0.7)?.[0];
  const cars = DRIVE.has(p.chain) && !NO_LANE.has(p.id) ? (others.find(([i]) => i !== back) ?? others[0]) : undefined;
  let boards = 0;
  for (const [i, G, l] of others) {
    const w = l / 2 - 0.5;
    if (cars && cars[0] === i) {
      const u = -w + Math.min(2.4, w);
      box(f, G, u - 1.25, u + 1.25, 0, 2.95, 0, 0.5, shade(L.wall, 0.86));
      box(f, G, u - 1.3, u + 1.3, 0, L.foot[1], 0, 0.56, L.foot[0]);
      solid(b, G, u - 1.3, u + 1.3, 0, 0.56, 0, 2.95);
      hangCell(k.art, k.art.cell(130, 104, pickup(ROOM[L.room](L.inside, 0), bar)), G, u, 1.02, 1.6, 1.3, 0.515);
      box(f, G, u - 0.95, u + 0.95, 0.92, 1.0, 0.5, 0.72, 0xc8ccc8);
      canopy(G, u - 1.35, u + 1.35, 2.75, 3.15, 0.5, 0.79, L.awning ?? [L.head[0]]);
      const [x, z] = G.g(u, 1.5);
      b.shopSpots.push({ kind: 'store', catalog: L.catalog, hint: 'no car needed, just reach', position: b.toWorld(x, 0, z), radius: 1.7, label: `${L.name} • Drive-Thru Window` });
      if (L.room !== 'aisles' && l > 12) glaze(G, u + 2.6, w, null, 3);
    } else if (i !== back) glaze(G, -w, w, null, 3);
    if (boards < 2 && l > bw + 2 && i !== back && !L.roof) {
      boards++;
      const s = Math.min(0.8, (h - 3.3) / bh);
      board(G, l > 12 ? 0.6 : 0, h + 0.2 - bh * s, 0.14, bw * s, bh * s, face);
    }
  }
  clad(b, skin, L.brick ? 'bricks' : 'stucco', 0xffe2bd, 0.14);
  yield 'chain windows';

  // the sign by the street
  if (p.sign) {
    const [w, tall, paint] = L.post;
    const S = new Frame(p.sign[0] - p.x, p.sign[1] - p.z, p.sign[2]);
    const y = 4.3;
    const steel = shade(L.head[0], 0.55);
    for (const u of w > 2.7 ? [-w * 0.3, w * 0.3] : [0]) {
      box(f, S, u - 0.13, u + 0.13, 0, y, -0.13, 0.13, steel);
      solid(b, S, u - 0.16, u + 0.16, -0.16, 0.16, 0, y);
    }
    box(f, S, -w / 2 - 0.09, w / 2 + 0.09, y - 0.09, y + tall + 0.09, -0.24, 0.24, steel);
    const px = Math.min(330, Math.round(w * 100));
    const c = k.art.cell(px, Math.round((px * tall) / w), paint);
    hangCell(k.art, c, S, 0, y, w, tall, 0.255);
    hangCell(k.art, c, S.turn(0, 0, 2), 0, y, w, tall, 0.255);
  }

  // who is there, and what grows under the windows
  const green: number[] = [];
  for (const u of mids) if (Math.abs(u - du) > door + 0.9) green.push(SHRUB, ...F.g(u, 0.72), 0.55 + R() * 0.25);
  // (this one asks in world metres, plant in the plan's own)
  if (green.length) yield* plant(b, green, { x: 0, z: 0 }, (x, z, r) => road.blocks(p.x + x, p.z + z, r) || road.paved(p.x + x, p.z + z, r));
  const POSES = ['phone', 'talk', 'pockets', 'sip', 'free', 'gawk'] as const;
  const crowd: Stander[] = [];
  const n = 2 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) {
    const [x, z] = F.g(du + (i % 2 ? 1 : -1) * (1.7 + R() * 1.4), out + 1.1 + R() * 0.8);
    if (road.blocks(p.x + x, p.z + z, 0.5)) continue;
    crowd.push({ x, y: 0, z, yaw: F.yaw + (R() - 0.5) * 2.4, pose: POSES[Math.floor(R() * POSES.length)] });
  }
  standers(b, 'chain', crowd);
  const [x, z] = F.g(du, out + 0.9);
  b.shopSpots.push({ kind: 'store', catalog: L.catalog, hint: L.hint, position: b.toWorld(x, 0, z), radius: 2.4, label: L.name });
  yield* k.finish();
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const list = PLACES as unknown as ChainPlace[];
  const ids = list.map(districtId);
  if (registry.has(ids[0])) return ids;
  const road = await lanes();
  const open = await clearing(registry); // nothing of theirs stands in a traffic lane
  list.forEach((p, i) => {
    const xs = [...p.ring.map((q) => q[0]), ...(p.sign ? [p.sign[0]] : [])];
    const zs = [...p.ring.map((q) => q[1]), ...(p.sign ? [p.sign[1]] : [])];
    open.add({
      id: ids[i],
      bounds: { minX: Math.min(...xs) - 4, maxX: Math.max(...xs) + 4, minZ: Math.min(...zs) - 4, maxZ: Math.max(...zs) + 4 },
      origin: { x: p.x, z: p.z },
      version: 1,
      near: PLANTING_NEAR,
      estimate: { vertices: 22000, geometryMB: 2, canvasMB: 8 },
      build: (b) => build(b, p, LOOKS[p.chain], road),
    });
  });
  return ids;
}
