// M Resort, after photographs: a slab of blue glass whose south side is a part of a circle, two sharp ends lower than its middle with open roofs on them that shine yellow after
// dark, the great white M on both sides; at its foot a band of pale metal, dark granite, blocks of travertine and a porch of seven steel beams over the drive; north of it the
// low house with balconies and wide dark roofs round a pool in the shape of a lens; the road sign on the corner. Numbers: mResortPlan.ts; its rooms: realMap/mResortFacts.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/mResortFacts.ts';
import '../../world/mResortCatalogs';
import { drawn, words } from '../../districts/boneyardKit.ts';
import { raised } from '../../districts/civicKit.ts';
import { Frame, box, hangCell, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2 } from '../../districts/heroFaces.ts';
import { gravel, pathLight } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { picture } from '../../districts/heroParisKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx } from '../../districts/placeKit.ts';
import { DATE, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { curtain, shine } from '../../districts/towerGlass.ts';
import type { Panes } from '../../districts/towerGlass.ts';
import { M_RESORT as W } from './mResortPlan.ts';
import { LOT_Y, UNDER_WATER, Works, ashlar, deck, driveway, inside, loungers, near, once, overLot, plantRoom, pool, sides, stoneBlock, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
const T = W.tower;
const Q = W.porch;
const TRAV = [0xd8c4a2, 0xceb893, 0xe2d0b0, 0xc6ae88, 0xd5bf9a];
const [CREAM, GRANITE, METAL, SILVER, BRONZE, WOOD, STEEL, DARK, RED] = [0xdccaaa, 0x4a322c, 0xa9b3ba, 0xd4dadf, 0x2f2925, 0x8e6038, 0x4f5c68, 0x1c1a19, 0x9c2a22];
const [WARM, AMBER] = [0xffd9a0, 0xffc05a];
const PLAIN_FONT = "bold #px 'Century Gothic', Futura, 'Trebuchet MS', Arial, sans-serif";

// ---- drawings that come back

/** The house's letter: a thin leg on the left, one long stroke that swings down across it, a slanting arm and a leg on the right. */
const letterM = (g: Ctx, w: number, h: number): void => {
  g.fillRect(w * 0.24, h * 0.25, w * 0.066, h * 0.65);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(w * 0.26, h * 0.12, w * 0.56, h * 0.46, w * 0.825, h * 0.98);
  g.lineTo(w * 0.725, h);
  g.bezierCurveTo(w * 0.5, h * 0.53, w * 0.22, h * 0.19, 0, h * 0.012);
  g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(w * 0.56, h * 0.585); g.lineTo(w, h * 0.3); g.lineTo(w, h * 0.395); g.lineTo(w * 0.61, h * 0.665);
  g.closePath(); g.fill();
  g.fillRect(w * 0.934, h * 0.32, w * 0.066, h * 0.6);
};
const mark = (h: number) => drawn('m-resort-letter', h * 0.98, h, letterM, 280);

/** A room behind tall glass: warm lamps, dark posts, people at tables. `n`: which of three. */
const hall = (k: Kit, n: number) => once(k, `hall${n}`, 170, 120, (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#b8702f' : '#4d5a63'); s.addColorStop(0.55, dark ? '#f0a95c' : '#363f46'); s.addColorStop(1, dark ? '#6a3a1c' : '#1f1d1c');
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    const x = ((i + 0.5) * w) / 5 + ((i * 17 + n * 9) % 11) - 5;
    fill(g, dark ? '#ffd890' : '#a78a5c', x - 5, h * (0.1 + ((i + n) % 3) * 0.05), 10, h * 0.16);
    fill(g, dark ? '#7c3f14' : '#4c3a26', x - 5, h * (0.16 + ((i + n) % 3) * 0.05), 10, 2);
    if ((i + n) % 3 === 1) continue;
    g.fillStyle = dark ? '#4e2a16' : '#171514';
    g.beginPath(); g.arc(x + 7, h * 0.62, 5, 0, 7); g.fill();
    fill(g, dark ? '#4e2a16' : '#171514', x, h * 0.67, 15, h * 0.2);
  }
  fill(g, dark ? '#38200f' : '#141211', 0, h * 0.87, w, h * 0.13);
  for (let i = 0; i <= 5; i++) fill(g, '#1a1716', (i * w) / 5 - 1.6, 0, 3.2, h);
  for (const y of [0, 0.26, 0.975]) fill(g, '#1a1716', 0, h * y, w, 3);
});

/** Slabs of travertine laid in long low courses: the picture lies in metres. */
const slabs = (b: DistrictBuilder) => {
  const map = picture(b, 256, 256, (g) => {
    fill(g, '#cfc8ba', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 3; i++) {
      const v = 226 + ((i * 7 + j * 11 + 44) % 6) * 5;
      const [x, y] = [i * 96 + ((j * 41) % 96), j * 32];
      fill(g, `rgb(${v},${v - 2},${v - 6})`, x + 0.7, y + 0.7, 94.6, 30.6);
      for (let q = 0; q < 7; q++) fill(g, q % 2 ? 'rgba(112,88,60,0.10)' : 'rgba(255,250,238,0.16)', x + 1 + ((q * 29) % 40), y + 3 + ((q * 11 + i * 5 + j * 3) % 25), 50, 1.3);
    }
  }, true);
  map.repeat.set(1 / 5.6, 1 / 5.6);
  return map;
};

// ---- the hotel

const southAt = (x: number): number => T.south - (T.r - Math.sqrt(T.r ** 2 - (x - T.mid) ** 2));
/** A front that stands on the south side at `x` and looks straight out. */
const bow = (x: number): Frame => new Frame(x - O.x, southAt(x) - O.z, Math.asin((x - T.mid) / T.r));
const paces = (a: number, c: number, step: number): number[] => { const n = Math.max(1, Math.round(Math.abs(c - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n); };
const along = (x: number): number => (T.r * Math.asin((x - T.mid) / T.r)) / 1.5 + 60;

/** Glass on the curve from xa to xb, `v` metres before it. */
function skin(f: Faces, xa: number, xb: number, y0: number, y1: number, v: number, c = 0xffffff): void {
  const xs = paces(xa, xb, 5);
  for (let i = 1; i < xs.length; i++) {
    const [A, B] = [bow(xs[i - 1]), bow(xs[i])];
    f.quad(A.p(0, y0, v), B.p(0, y0, v), B.p(0, y1, v), A.p(0, y1, v), c, along(xs[i - 1]), along(xs[i]), y0 / T.floor, y1 / T.floor);
  }
}
/** A ledge on the curve. */
function ledge(f: Faces, xa: number, xb: number, y0: number, y1: number, v0: number, v1: number, c: number, step = 6): void {
  const xs = paces(xa, xb, step);
  for (let i = 1; i < xs.length; i++) {
    const [A, B] = [bow(xs[i - 1]), bow(xs[i])];
    f.quad(A.p(0, y0, v1), B.p(0, y0, v1), B.p(0, y1, v1), A.p(0, y1, v1), c, along(xs[i - 1]) * 1.5, along(xs[i]) * 1.5, y0, y1);
    f.quad(A.p(0, y1, v1), B.p(0, y1, v1), B.p(0, y1, v0), A.p(0, y1, v0), c, 0, 0, 0, 0);
    f.quad(A.p(0, y0, v0), B.p(0, y0, v0), B.p(0, y0, v1), A.p(0, y0, v1), c, 0, 0, 0, 0);
  }
  const [A, B] = [bow(xa), bow(xb)];
  f.quad(A.p(0, y0, v0), A.p(0, y0, v1), A.p(0, y1, v1), A.p(0, y1, v0), c, 0, 0, 0, 0);
  f.quad(B.p(0, y0, v1), B.p(0, y0, v0), B.p(0, y1, v0), B.p(0, y1, v1), c, 0, 0, 0, 0);
}

const mirrorDay: Panes = {
  cols: 8, rows: 8, w: 256, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const c = ((i * 5 + j * 3 + ((i * j) & 3)) % 5) * 4;
      fill(g, `rgb(${70 + c},${136 + c},${172 + c})`, i * pw, j * ph, pw, ph);
      fill(g, '#477f9f', i * pw, j * ph, 1.4, ph);
      fill(g, '#a6cbdd', i * pw, j * ph + ph * 0.95, pw, ph * 0.05);
      fill(g, '#477f9f', i * pw, j * ph + ph * 0.45, pw, 1);
    }
  },
};
const mirrorNight: Panes = { cols: 8, rows: 8, w: 64, h: 64, paint(g) { fill(g, '#0a1626', 0, 0, 64, 64); } };
const roomDay: Panes = {
  cols: 8, rows: 8, w: 256, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const c = ((i * 7 + j * 5 + ((i * j) & 3)) % 5) * 5;
      fill(g, `rgb(${46 + c},${88 + c},${116 + c})`, i * pw, j * ph, pw, ph);
      if ((i * 3 + j * 5) % 7 === 0) fill(g, 'rgba(190,206,214,0.22)', i * pw, j * ph, pw * 0.8, ph * 0.86);
      if (i % 3 === 0) fill(g, '#22404f', i * pw, j * ph, 2.6, ph);
      fill(g, '#96b4c4', i * pw, j * ph + ph * 0.92, pw, ph * 0.06);
    }
  },
};
const surface: Panes = {
  cols: 8, rows: 8, w: 128, h: 128,
  paint(g, pw, ph) {
    fill(g, shine(0.14, 1), 0, 0, 128, 128);
    for (let i = 0; i < 8; i++) { fill(g, shine(0.8, 0.2), i * pw - 0.5, 0, 1, 128); fill(g, shine(0.6, 0.4), 0, i * ph + ph * 0.92, 128, ph * 0.08); }
  },
};
const roomNight = (b: DistrictBuilder): Panes => ({
  cols: 18, rows: 16, w: 512, h: 512,
  paint(g, pw, ph) {
    fill(g, '#04090f', 0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 18; i += 3) {
      const r = b.rand();
      if (r > 0.15) continue;
      g.globalAlpha = 0.35 + r * 3.4;
      fill(g, ['#ffb46a', '#ffd09a', '#ffa556', '#e8e0d0'][Math.floor(r * 397) % 4], i * pw + 2, j * ph + 3, pw * (r < 0.03 ? 3 : r < 0.08 ? 2 : 1) - 4, ph * 0.7);
      g.globalAlpha = 1;
    }
  },
});

function* tower(w: Works): Generator<string> {
  const { b, k } = w;
  const [mirror, rooms] = [new Faces(), new Faces()];
  const nz = T.north - O.z;
  const N = new Frame(T.mid - O.x, nz, Math.PI);
  const [u0, u1] = [T.mid - T.x1, T.mid - T.x0]; // (of the high part, seen from the north: its east end is on the left)
  const curve = (xa: number, xb: number, v = 0, step = 5): P2[] => paces(xa, xb, step).map((x) => bow(x).g(0, v));
  const whole: P2[] = [...curve(T.e0, T.e1), [T.e1 - O.x, nz], [T.e0 - O.x, nz]];
  const high: P2[] = [...curve(T.x0, T.x1), [T.x1 - O.x, nz], [T.x0 - O.x, nz]];
  footprintColliders(b, whole, T.band, T.end);
  footprintColliders(b, high, T.end, T.top);
  // ---- the curved side: two panels of plain blue glass that stand out, the deep rows of rooms between them, a line of silver at every floor in the middle
  const deckY = T.foot + T.rows * T.floor;
  for (const [a, c, y] of [[153, 179, 0], [245, 264, 0], [T.x0, T.x1, 1]] as const) skin(mirror, a, c, y ? deckY : T.foot, y ? T.top : deckY, 0.4);
  for (const [a, c, v, tint] of [[T.e0, T.x0, 0, 0xffffff], [T.x0, 153, 0, 0xa8b4c4], [179, 189.4, 0, 0x8c98a8], [189.4, 226.6, 0.12, 0xffffff], [226.6, 245, 0, 0x8c98a8], [264, T.x1, 0, 0xa8b4c4], [T.x1, T.e1, 0, 0xffffff]] as const) {
    skin(rooms, a, c, T.foot, a >= T.x0 && c <= T.x1 ? deckY : T.end, v, tint);
  }
  ledge(w.plain, T.x0, T.x1, deckY - 0.12, deckY, 0, 0.42, STEEL);
  for (let i = 1; i <= T.rows; i++) ledge(w.plain, 189.4, 226.6, T.foot + i * T.floor - (i === T.rows ? 0.3 : 0.18), T.foot + i * T.floor - (i === T.rows ? 0.13 : 0), 0.12, 0.42, SILVER, 9);
  for (const x of [153, 179, 245, 264]) { const F = bow(x); box(w.plain, F, -0.1, 0.1, T.foot, deckY, -0.1, 0.46, SILVER, false); }
  for (const x of [189.4, 226.6]) box(w.plain, bow(x), -0.12, 0.12, T.foot, T.top, -0.1, 0.5, SILVER, false);
  for (const y of [deckY + 3.4, deckY + 6.9]) ledge(w.plain, T.x0, T.x1, y, y + 0.1, 0.4, 0.5, SILVER, 9);
  yield 'M Resort glass';
  // ---- the north side: glass from the roofs up, a line of light metal at every floor
  const pane = (a: number, c: number, y0: number, y1: number, v: number, f: Faces, tint = 0xffffff): void => f.quad(N.p(a, y0, v), N.p(c, y0, v), N.p(c, y1, v), N.p(a, y1, v), tint, a / 1.5 + 60, c / 1.5 + 60, y0 / T.floor, y1 / T.floor);
  pane(u0, u1, 8, deckY, 0.12, rooms);
  pane(u0, u1, deckY, T.top, 0.3, mirror);
  pane(T.mid - T.e1, u0, 8, T.end, 0, rooms);
  pane(u1, T.mid - T.e0, 8, T.end, 0, rooms);
  for (let y = T.foot + T.floor; y < deckY + 1; y += T.floor) box(w.plain, N, u0, u1, y - 0.14, y, 0.12, 0.34, 0x9fb6c6, false);
  for (const u of [u0, u1]) box(w.plain, N, u - 0.14, u + 0.14, 8, T.top, -0.1, 0.44, SILVER, false);
  box(w.plain, N, u0, u1, deckY + 5.4, deckY + 7, 0.3, 0.34, 0x1b2f40, false);
  // ---- its roof: a cap of silver, machines, the two walls that stand up over the lower ends
  ledge(w.plain, T.x0, T.x1, T.top, T.top + 0.5, -0.3, 0.6, SILVER, 9);
  box(w.plain, N, u0, u1, T.top, T.top + 0.5, -0.3, 0.5, SILVER);
  w.plain.flat(high, T.top - 0.1, true, 0xc9c2b4);
  plantRoom(w.plain, high, T.top - 0.1, 14, 5, (_x, z) => z < bow(T.mid).z - 4);
  for (const s of [-1, 1]) {
    const x = s < 0 ? T.x0 : T.x1;
    const deep = southAt(x) - T.north;
    const E = new Frame(x - O.x, nz + deep / 2, (s * Math.PI) / 2);
    mirror.quad(E.p(-deep / 2, T.end, 0.05), E.p(deep / 2, T.end, 0.05), E.p(deep / 2, T.top, 0.05), E.p(-deep / 2, T.top, 0.05), 0xffffff, 0, deep / 1.5, T.end / T.floor, T.top / T.floor);
    box(w.plain, E, -deep / 2 - 0.4, deep / 2 + 0.4, T.top, T.top + 0.5, -0.3, 0.3, SILVER);
    // ---- the open roof over the lower end: a deck with a rail of glass, three tiers of thin blades on white posts, yellow light under each
    const X = (t: number): number => x + s * t * (T.e1 - T.x1);
    const lens = (grow: number, from = 0): P2[] => {
      const [a, c] = s > 0 ? [X(from), T.e1] : [T.e0, X(from)];
      const side = curve(a, c, grow, 3.4);
      const tip: P2 = [(s > 0 ? T.e1 : T.e0) + s * grow * 1.9 - O.x, nz - grow * 0.3];
      return s > 0 ? [...side, tip, [T.e1 - O.x, nz - grow], [a - O.x, nz - grow]] : [...side, [c - O.x, nz - grow], [T.e0 - O.x, nz - grow], tip];
    };
    const floor = lens(0);
    w.plain.flat(floor, T.end - 0.02, true, 0xb9a98c);
    const [ca, cc] = s > 0 ? [T.x1, T.e1] : [T.e0, T.x0];
    ledge(w.plain, ca, cc, T.end - 0.2, T.end + 0.12, -0.1, 0.16, SILVER);
    ledge(w.plain, ca, cc, T.end + 0.12, T.end + 1.1, 0.02, 0.06, 0x5f8ba6);
    const nu: P2 = s > 0 ? [T.mid - T.e1, u0] : [u1, T.mid - T.e0];
    box(w.plain, N, ...nu, T.end - 0.2, T.end + 0.12, -0.1, 0.16, SILVER);
    box(w.plain, N, ...nu, T.end + 0.12, T.end + 1.1, 0.02, 0.06, 0x5f8ba6, false);
    for (const [i, y] of [49.6, 51.3, 53].entries()) {
      const ring = lens(0.9 - i * 0.12, 0.02);
      w.plain.flat(ring, y + 0.34, true, 0xe9e4d8);
      k.lamp.flat(ring, y, false, 0xdfae58);
      const turn = ring.reduce((q, p, j) => { const r = ring[(j + 1) % ring.length]; return q + p[0] * r[1] - r[0] * p[1]; }, 0) > 0 ? ring : [...ring].reverse();
      w.plain.wall([...turn, turn[0]], y, y + 0.34, { c: 0xf1ede2, m: 1e6 });
    }
    for (const t of [0.16, 0.5]) for (const back of [0, 1]) {
      const px = X(t);
      const [p, z] = [px - O.x, back ? nz + 1 : southAt(px) - O.z - 1.2];
      k.plain.post(p, z, 0.17, T.end, 53, 0xf2eee4, 8);
    }
  }
  yield 'M Resort ends';
  // ---- the letter, on the curve at the west end and on the straight side at the east end
  raised(k, bow(158.9), mark(13.6), 0, 46.7, 0.62, 0.4, 0xf4f8ff, 0x8fa0ae);
  raised(k, N, mark(13.6), T.mid - 257.2, 46.4, 0.5, 0.4, 0xf4f8ff, 0x8fa0ae);
  // ---- the band of pale metal under it all
  ledge(w.lit, T.e0 + 0.4, T.e1 - 0.4, T.band, T.foot, -0.4, 0.5, METAL);
  w.plain.flat(whole, T.band - 0.02, false, 0x6b5f52);
  const sheet = (day: Panes, nightly: Panes, lamp: number) => curtain(b, { day, surface, night: nightly, rough: 0.9, metal: 0.86, lean: 0.012, sky: [1.2, 0.45], lamp, foot: { color: 0x3f6f92, y: T.foot, reach: 22 } });
  mirror.mesh(b, sheet(mirrorDay, mirrorNight, 0.7));
  rooms.mesh(b, sheet(roomDay, roomNight(b), 0.85));
  yield* w.lay({ up: { glow: 0xcfe0f0, night: 0.34, y: T.band, reach: 5 }, night: 0.3 });
}

// ---- the low house

/** Whether a side of one part of the house leans on another part of it, and up to what height. */
const leansOn = (x: number, z: number, along: 'x' | 'z'): number => {
  if (along === 'x' && Math.abs(z - 16690) < 0.5 && x > 141) return W.walls.base;
  if (along === 'z' && Math.abs(x - 194) < 0.4 && z > 16659) return W.walls.link;
  if (along === 'z' && Math.abs(x - 223.03) < 0.12 && z > 16647.8) return W.walls.link;
  if (along === 'z' && Math.abs(x - 310.33) < 0.4 && z < 16694.4) return W.walls.base;
  return 0;
};

/** A side of the house that looks at the pool: tall warm glass between piers of travertine, a balcony with a rail of glass, more glass, and a wide dark roof with boards and a line of light
 *  beneath. `left` and `right`: how far that roof goes past the ends of the wall. */
function terrace(w: Works, F: Frame, l: number, top: number, left: number, right: number, seed: number): void {
  const { b, k } = w;
  const n = Math.max(1, Math.round(l / 6));
  const s = l / n;
  for (let i = 0; i < n; i++) {
    const u = -l / 2 + (i + 0.5) * s;
    hangCell(k.art, hall(k, (i + seed) % 3), F, u, 0.25, s - 0.9, 3.9, 0.1);
    hangCell(k.art, hall(k, (i + seed + 1) % 3), F, u, 5, s - 0.3, top - 6.1, 0.1);
  }
  for (let i = 0; i <= n; i++) {
    const u = Math.min(l / 2 - 0.5, Math.max(-l / 2 + 0.5, -l / 2 + i * s));
    box(w.lit, F, u - 0.5, u + 0.5, 0, 4.3, 0, 0.8, CREAM, false);
    box(w.plain, F, u - 0.16, u + 0.16, 5, top - 1, 0.1, 0.3, BRONZE, false);
    solid(b, F, u - 0.5, u + 0.5, 0, 0.8, 0, 4.3, true);
  }
  const q = 2.3 / 3.7;
  const [a, c] = [-l / 2 - left * q, l / 2 + right * q];
  box(w.plain, F, a, c, 4.3, 4.95, 0, 2.3, BRONZE);
  box(k.lamp, F, a + 0.3, c - 0.3, 4.22, 4.29, 1.9, 2.02, AMBER, false);
  box(w.plain, F, a, c, 5, 5.85, 2.2, 2.23, 0x7ea0a6, false);
  box(k.metal, F, a, c, 5.85, 5.92, 2.17, 2.26, 0xb9c0c4, false);
  const [p, r] = [-l / 2 - left, l / 2 + right];
  box(w.plain, F, p, r, top - 0.9, top + 0.35, -0.2, 3.7, BRONZE);
  sheetOf(w.plain, F, [p + 0.2, top - 0.92, 0.1], [r - 0.2, top - 0.92, 0.1], [r - 0.2, top - 0.92, 3.5], [p + 0.2, top - 0.92, 3.5], WOOD);
  box(k.lamp, F, p + 0.4, r - 0.4, top - 1.02, top - 0.94, 3.1, 3.24, AMBER, false);
}

function* house(w: Works): Generator<string> {
  const { b, k } = w;
  footprintColliders(b, near(W.house, O), 0, W.walls.base);
  footprintColliders(b, near(W.main, O), W.walls.base, W.walls.main);
  footprintColliders(b, near(W.west, O), W.walls.base, W.walls.west);
  for (const part of ['main', 'west', 'link', 'base', 'plant'] as const) {
    const ring = near(W[part], O);
    const h = W.walls[part];
    w.plain.flat(ring, h - 0.02, true, part === 'base' ? 0x9b9184 : 0xcfc3ac);
    for (const { F, l } of sides(ring)) {
      if (l < 0.6) continue;
      const [x, z] = [F.x + O.x, F.z + O.z];
      const low = leansOn(x, z, Math.abs(Math.cos(F.yaw)) > 0.7 ? 'x' : 'z');
      if (low >= h) continue;
      // (the wall between the casino and its plant)
      if (part === 'plant' && x < 385 && z > 16548.6) continue;
      const curved = part === 'base' && !(x > 153 && x < 174) && x < 246;
      wall(w.lit, F, -l / 2, 0, l / 2, 0, low ? low - 0.1 : 0, h, curved ? GRANITE : part === 'plant' ? 0xb9aa90 : CREAM);
      if (part === 'base' && x < 246) continue;
      box(w.plain, F, -l / 2 - 0.2, l / 2 + 0.2, h - 0.5, h + 0.4, -0.4, 0.25, BRONZE);
    }
  }
  const [mainRing, westRing] = [near(W.main, O), near(W.west, O)];
  plantRoom(w.plain, mainRing, W.walls.main, 40, 11, (x, z) => { const [a, c] = [x + O.x, z + O.z]; return c < 16682 && a > 246 && !(a < 268 && c < 16602); });
  yield 'M Resort walls';
  // ---- toward the pool: balconies and wide roofs; between them a tall block of travertine
  const of = (ring: readonly P2[], i: number): { F: Frame; l: number } => sides(ring)[i];
  for (const [ring, i, h, left, right] of [
    [mainRing, 10, 10.5, 0, 0], [mainRing, 11, 10.5, 0, 3.7], [mainRing, 12, 10.5, 0, -3.7], [mainRing, 13, 10.5, 0, 3.7], [westRing, 6, 9.6, 3.7, 3.7], [westRing, 7, 9.6, 0, 0],
  ] as const) { const { F, l } = of(ring, i); terrace(w, F, l, h + (i % 2) * 0.05 + 0.1, left, right, i); }
  yield 'M Resort terraces';
  const block = ([[223.03, 16647.7], [223.18, 16630], [233.92, 16629.98], [234.09, 16622.54], [241.45, 16622.46], [241.45, 16647.7]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]);
  w.lit.prism(block, W.walls.main - 0.4, 13, CREAM, false, 0xc9bb9e);
  { const { F, l } = of(mainRing, 6); hangCell(k.art, hall(k, 1), F, 0, 0.25, l - 3, 4.2, 0.1); box(w.plain, F, -l / 2 + 0.6, l / 2 - 0.6, 4.6, 5.2, 0, 2, BRONZE); box(k.lamp, F, -l / 2 + 1, l / 2 - 1, 4.5, 4.57, 1.5, 1.64, AMBER, false); }
  // ---- the glass between the two wings: four black gates before it, lamps in them, three strips of red cloth over the way to the pool
  {
    const { F, l } = of(near(W.link, O), 4);
    for (const u of [-l / 4, l / 4]) { hangCell(k.art, hall(k, 0), F, u, 0.2, l / 2 - 0.2, 3.9, 0.1); hangCell(k.art, hall(k, 2), F, u, 4.4, l / 2 - 0.2, 3.7, 0.1); }
    for (const u of [-5.4, -1.8, 1.8, 5.4]) {
      for (const s of [-1.1, 1.1]) { box(w.plain, F, u + s - 0.16, u + s + 0.16, 0, 9.6, 1.4, 1.9, DARK, false); solid(b, F, u + s - 0.16, u + s + 0.16, 1.4, 1.9, 0, 9.6, true); }
      box(w.plain, F, u - 1.26, u + 1.26, 9.6, 10.1, 1.3, 2, DARK);
      for (const y of [4.6, 6.6, 8.4]) box(k.lamp, F, u - 0.35, u + 0.35, y, y + 0.7, 1.55, 1.75, AMBER, false);
    }
    const G = new Frame(209.6 - O.x, 16633.6 - O.z, 0);
    for (const u of [-3.2, 0, 3.2]) { box(k.plain, G, u - 1.4, u + 1.4, 3.3, 3.36, -6.2, 6.2, RED); }
    for (const u of [-4.7, -1.6, 1.6, 4.7]) box(w.plain, G, u - 0.09, u + 0.09, 3.2, 3.46, -6.4, 6.4, DARK);
    for (const u of [-4.7, 4.7]) for (const v of [-6, 0, 6]) { box(w.plain, G, u - 0.12, u + 0.12, 0, 3.2, v - 0.12, v + 0.12, DARK, false); solid(b, G, u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 3.2, true); }
  }
  // ---- the travertine block at the west end, the plain sides to the car parks: deep joints, tall slits of dark glass
  for (const [ring, i] of [[westRing, 3], [westRing, 1], [mainRing, 0], [near(W.base, O), 2]] as const) {
    const { F, l } = of(ring, i);
    const n = Math.max(1, Math.round(l / 9));
    for (let j = 0; j < n; j++) { const u = -l / 2 + ((j + 0.5) * l) / n; box(w.plain, F, u - 0.7, u + 0.7, 1.2, 6.4, 0, 0.06, 0x28323a, false); for (const s of [-0.75, 0.75]) box(w.plain, F, u + s - 0.08, u + s + 0.08, 1.1, 6.5, 0, 0.22, BRONZE, false); }
  }
  yield* w.lay({ up: { glow: 0xffcf94, night: 0.52, y: 0, reach: 6, map: slabs(b) }, night: 0.2 });
}

// ---- the way in

function* door(w: Works): Generator<string> {
  const { b, k } = w;
  const F = new Frame(DOOR.x - O.x, DOOR.z - O.z, 0);
  hangCell(k.art, k.art.cell(300, 150, (g, x, y, dark) => {
    fill(g, dark ? '#e8a55a' : '#5a544d', 0, 0, x, y);
    fill(g, dark ? '#b8452c' : '#5c3a30', 0, 0, x, y * 0.2);
    for (let i = 0; i < 9; i++) fill(g, dark ? '#ffd890' : '#8d7a5e', ((i + 0.3) / 9) * x, y * (0.34 + ((i * 7) % 4) * 0.05), x * 0.03, y * 0.12);
    fill(g, dark ? '#8a5a32' : '#2c2724', 0, y * 0.82, x, y * 0.18);
    for (let i = 0; i <= 6; i++) fill(g, '#8f9aa2', (x * i) / 6 - 3, 0, 6, y);
    for (const q of [0, 0.975]) fill(g, '#8f9aa2', 0, y * q, x, 6);
    for (let i = 0; i < 6; i++) fill(g, '#b0502c', ((i + (i % 2 ? 0.12 : 0.84)) * x) / 6, y * 0.36, 5, y * 0.4);
  }), F, 0, 0.02, DOOR.half * 2 + 0.5, DOOR.h + 0.1, 0.1);
  // a wall of clear glass round the doors, as high as the lobby, held by fins of glass and small bolts of steel
  const glass = (n: number) => once(k, `lobby${n}`, 150, 150, (g, x, y, dark) => {
    const s = g.createLinearGradient(0, 0, 0, y);
    s.addColorStop(0, dark ? '#c0432a' : '#6d4036'); s.addColorStop(0.24, dark ? '#d8683a' : '#5d4a40'); s.addColorStop(0.3, dark ? '#e8a55a' : '#59605f'); s.addColorStop(1, dark ? '#b8783e' : '#3a3f40');
    g.fillStyle = s; g.fillRect(0, 0, x, y);
    for (let i = 0; i < 4; i++) fill(g, dark ? '#ffd890' : '#a08a66', x * (0.1 + i * 0.24), y * (0.42 + ((i + n) % 3) * 0.06), 9, 20);
    fill(g, dark ? '#6a4424' : '#2a2826', 0, y * 0.88, x, y * 0.12);
    for (let i = 0; i <= 5; i++) fill(g, '#a9b8bf', (i * x) / 5 - 0.8, 0, 1.6, y);
    for (let j = 0; j <= 4; j++) fill(g, '#a9b8bf', 0, (j * y) / 4 - 0.8, x, 1.6);
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 4; j++) fill(g, '#dfe6ea', (i * x) / 5 - 2, (j * y) / 4 - 2, 4, 4);
  });
  hangCell(k.art, glass(2), F, 0, DOOR.h + 0.12, DOOR.half * 2 + 0.5, 4.3, 0.1);
  for (const [i, u] of [-12.2, -7, 6.9, 11.8].entries()) hangCell(k.art, glass(i % 2), F, u + (u < 0 ? 0.6 : 0.4), 0.05, u < 0 ? 5.2 : 4.9, 7.55, 0.1);
  for (const u of [-14.4, -9, -3.9, 3.9, 8.9, 14.4]) box(k.metal, F, u - 0.07, u + 0.07, 0, 7.7, 0.1, 0.62, 0x9fb2ba, false);
  box(w.plain, F, -15.1, 15.2, 7.7, 8, 0, 0.9, SILVER);
  box(w.plain, F, -DOOR.half - 0.4, DOOR.half + 0.4, DOOR.h + 0.1, DOOR.h + 0.34, 0.1, 1.5, SILVER);
  box(k.lamp, F, -DOOR.half, DOOR.half, DOOR.h + 0.03, DOOR.h + 0.09, 0.9, 1.1, WARM, false);
  // ---- the porch: seven beams, the lighter bars across them, thin blades between, piers of travertine
  const xs = paces(Q.x0 + 0.6, Q.x1 - 0.6, (Q.x1 - Q.x0 - 1.2) / 6);
  const end = (x: number): number => Q.front[0] + ((x - Q.x0) / (Q.x1 - Q.x0)) * (Q.front[1] - Q.front[0]);
  const [y0, y1] = [Q.y, Q.y + Q.deep];
  for (const [i, x] of xs.entries()) {
    const B = new Frame(x - O.x, Q.wall - O.z, 0);
    const deep = end(x) - Q.wall;
    box(w.plain, B, -0.09, 0.09, y0, y1, 0, deep, STEEL);
    for (const y of [y0 - 0.1, y1]) box(w.plain, B, -0.32, 0.32, y, y + 0.1, 0, deep + 0.2, STEEL);
    // its feet: before the front, and between the drive and the doors (not in the doors' own way)
    for (const v of i < 2 || i > 4 ? [deep - 1.7, 8.2] : [deep - 1.7]) {
      stoneBlock(w.lit, B, -0.85, 0.85, v - 0.6, v + 0.6, 0, y0 - 0.1, TRAV, { h: 0.95, w: 1.7, seed: i });
      solid(b, B, -0.85, 0.85, v - 0.6, v + 0.6, 0, y0, true);
      box(k.lamp, B, -0.3, 0.3, 0.04, 0.12, v + 0.75, v + 1.05, WARM, false);
    }
    for (let v = 5; v < deep - 3; v += 8) box(k.lamp, B, -0.16, 0.16, y0 - 0.2, y0 - 0.11, v - 0.16, v + 0.16, WARM);
  }
  const P = new Frame((Q.x0 + Q.x1) / 2 - O.x, Q.wall - O.z, 0);
  const wide = (Q.x1 - Q.x0) / 2;
  const reach = (v: number): number => Math.max(-wide, ((Q.wall + v - Q.front[0]) / (Q.front[1] - Q.front[0])) * wide * 2 - wide); // (the front edge is aslant: how far west a bar can go)
  for (let v = 0.8; v < Q.front[1] - Q.wall - 0.4; v += 7.4) box(w.plain, P, reach(v), wide, y0 + 0.4, y0 + 0.9, v - 0.12, v + 0.12, STEEL);
  for (let v = 1.7; v < Q.front[1] - Q.wall - 0.6; v += 1.05) box(w.plain, P, reach(v), wide, y1 - 0.42, y1 - 0.06, v - 0.03, v + 0.03, 0x74808a);
  b.light(0xffc88a, 12, 34, ...P.p(-2, 7, 12), 0);
  b.light(0xffc88a, 9, 28, ...P.p(3, 7, 36), 0);
  // ---- paving of pale stone on both sides of the drive
  for (const ring of [[[180, 16715.6], [197, 16715.2], [197.2, 16712.4], [227.2, 16712.4], [227.6, 16715], [246, 16712.6], [262, 16714], [250, 16723.4], [234, 16727.4], [212, 16728.4], [187, 16728.6], [170, 16725], [173, 16713]], [[190, 16738.8], [212, 16738.4], [236, 16737.6], [240, 16760], [236, 16770.6], [196, 16763.4]]] as const) {
    const f = new Faces();
    f.flat(ring.map(([x, z]): P2 => [x - O.x, z - O.z]), LOT_Y, true, 0xffffff, 0.45);
    f.mesh(b, overLot(b, '#b9ab94', '#978a74'), false);
  }
  // a stand for the porters, planters of travertine, benches, people
  const D = new Frame(DOOR.x - O.x, DOOR.z - O.z, 0);
  box(k.plain, D, 6.4, 8.2, 0, 1.08, 3.4, 4, WOOD); box(k.plain, D, 6.3, 8.3, 1.08, 1.16, 3.3, 4.1, CREAM); solid(b, D, 6.3, 8.3, 3.3, 4.1, 0, 1.16, true);
  for (const u of [-13, 14.6]) { stoneBlock(w.lit, D, u - 1.6, u + 1.6, 2.4, 3.6, 0, 0.8, TRAV, { h: 0.8, w: 1.6 }); solid(b, D, u - 1.6, u + 1.6, 2.4, 3.6, 0, 0.8, true); for (let i = 0; i < 5; i++) tuft(w.plain, ...D.g(u - 1.2 + i * 0.6, 3), 0.7, 0.8); }
  for (const u of [-8.4, 10.8]) {
    const X = D.at(u, 1.9, 0);
    box(k.plain, X, -1.1, 1.1, 0.36, 0.48, -0.3, 0.3, WOOD);
    for (const a of [-0.9, 0.9]) box(k.plain, X, a - 0.12, a + 0.12, 0, 0.36, -0.3, 0.3, DARK, false);
    solid(b, X, -1.1, 1.1, -0.3, 0.3, 0, 0.48);
    b.seat({ kind: 'bench', x: X.x, y: 0, z: X.z, h: 0.48, yaw: X.yaw, furniture: true, reach: 1.5 });
  }
  const who = (u: number, v: number, yaw: number) => ({ x: D.g(u, v)[0], y: 0, z: D.g(u, v)[1], yaw: D.yaw + yaw, pose: 'talk' as const });
  standers(b, 'm-resort-door', [who(7.3, 2.7, 0), who(-5.2, 6.4, 0.9), who(-4.3, 7.3, -2.2), who(5, 9.6, 0.4)]);
  yield* w.lay({ up: { glow: 0xffd09a, night: 0.62, y: 0, reach: 8 }, night: 0.24 });
  yield 'M Resort porch';
}

// ---- the garage, the plain houses east of it

function* garage(w: Works): Generator<string> {
  const { b, k } = w;
  const ring = near(W.garage, O);
  const H = W.walls.garage;
  footprintColliders(b, ring, 0, H);
  w.plain.flat(ring, H - 1.1, true, 0x74716b);
  const bay = once(k, 'bay', 128, 144, (g, x, y, dark) => {
    for (let i = 0; i < 3; i++) {
      const [top, h] = [(i * y) / 3, y / 3];
      const s = g.createLinearGradient(0, top, 0, top + h);
      s.addColorStop(0, dark ? '#b99a68' : '#4b4843'); s.addColorStop(0.5, dark ? '#6e5a40' : '#302e2b'); s.addColorStop(1, '#1d1b19');
      g.fillStyle = s; g.fillRect(0, top, x, h);
      for (let j = 0; j < 2; j++) { fill(g, dark ? '#ffeec8' : '#8f8a7e', x * (0.2 + j * 0.5), top + h * 0.1, x * 0.12, 3); g.fillStyle = ['#c9ccd0', '#34455a', '#8d2f2a', '#2b2c2e', '#e4e2dc'][(i * 3 + j) % 5]; g.beginPath(); g.ellipse(x * (0.28 + j * 0.45), top + h * 0.62, x * 0.16, h * 0.16, 0, Math.PI, 0); g.fill(); }
    }
  });
  const down = once(k, 'down', 96, 64, (g, x, y, dark) => { for (let i = 0; i < 12; i++) fill(g, i % 2 ? (dark ? '#4c4238' : '#8d877c') : dark ? '#3f362d' : '#7e786e', 0, (i * y) / 12, x, y / 12); });
  for (const { F, l } of sides(ring)) {
    // (the casino is on its other side)
    if (l < 0.6 || F.x + O.x < 384.4) continue;
    if (l < 4) { box(w.lit, F, -l / 2, l / 2, 0, H, -0.3, 0.3, CREAM, false); continue; }
    const n = Math.max(1, Math.round(l / 9));
    const step = l / n;
    for (let j = 0; j < n; j++) hangCell(k.art, bay, F, -l / 2 + (j + 0.5) * step, 0, step, H - 1, 0.02);
    for (let j = 0; j <= n; j++) box(w.lit, F, Math.max(-l / 2, -l / 2 + j * step - 0.35), Math.min(l / 2, -l / 2 + j * step + 0.35), 0, H - 0.6, 0.02, 0.26, 0xbfae92, false);
    for (const y of [0, 3.1, 6.2]) box(w.lit, F, -l / 2, l / 2, y ? y - 0.5 : 0, y + 1.05, 0.02, 0.4, CREAM);
    box(w.lit, F, -l / 2, l / 2, H - 1.2, H, -0.3, 0.42, CREAM);
  }
  // two stairs with roofs, the name, the way in with its gate down
  for (const [x, z] of [[449, 16672.4], [560, 16575.4]] as const) { const X = new Frame(x - O.x, z - O.z, 0); box(w.lit, X, -5, 5, 0, 14.4, -4.4, 4.4, CREAM, false); box(w.plain, X, -5.4, 5.4, 14.4, 15, -4.8, 4.8, BRONZE); solid(b, X, -5, 5, -4.4, 4.4, 0, 14.4, true); }
  const S = new Frame(424 - O.x, 16676.5 - O.z, 0);
  raised(k, S, words('M RESORT PARKING', PLAIN_FONT, 17, 1.3), 0, H - 0.55, 0.44, 0.14, 0xf4f0e4, 0x6a5a46);
  for (const [u, t] of [[-9, 'GARAGE FULL'], [9, 'EXIT ONLY']] as const) {
    hangCell(k.art, down, S, u, 0, 7, 3.1, 0.46);
    hangCell(k.art, k.art.cell(170, 26, (g, x, y) => { fill(g, '#241f1c', 0, 0, x, y); type(g, t, x / 2, y / 2, x * 0.8, y * 0.66, { color: u < 0 ? '#ff7a5a' : '#ffe2b0' }); }), S, u, 3.2, 5.2, 0.8, 0.5);
  }
  yield* w.lay({ up: { glow: 0xffd29a, night: 0.32, y: 0, reach: 9 }, night: 0.22 });
}

// ---- the road sign

function* sign(w: Works): Generator<string> {
  const { b, k } = w;
  const { x, z, out, half: a, deep: d, h } = W.sign;
  const F = new Frame(x - O.x, z - O.z, yawOf(out));
  box(w.plain, F, -a, a, 0, h, -d, d, 0x2b211c, false);
  for (let y = 0.3; y < h; y += 0.6) box(w.plain, F, -a - 0.05, a + 0.05, y, y + 0.22, -d - 0.05, d + 0.05, 0x40322a, false);
  box(w.plain, F, -a - 0.1, a + 0.1, h, h + 0.25, -d - 0.1, d + 0.1, 0x40322a);
  solid(b, F, -a, a, -d, d, 0, h);
  const screen = k.art.cell(330, 190, (g, p, q) => {
    const s = g.createLinearGradient(0, 0, p, q);
    s.addColorStop(0, '#d32a20'); s.addColorStop(1, '#7e100e');
    g.fillStyle = s; g.fillRect(0, 0, p, q);
    // a grand piano's lid and its keys, two ears over them
    g.fillStyle = '#0c0a0a';
    g.beginPath(); g.moveTo(16, q * 0.62); g.quadraticCurveTo(p * 0.04, q * 0.1, p * 0.3, q * 0.12); g.quadraticCurveTo(p * 0.44, q * 0.2, p * 0.4, q * 0.62); g.fill();
    for (const e of [0.2, 0.3]) { g.beginPath(); g.moveTo(p * (e - 0.035), q * 0.14); g.lineTo(p * e, q * -0.02); g.lineTo(p * (e + 0.035), q * 0.14); g.fill(); }
    fill(g, '#f6f2ea', 16, q * 0.62, p * 0.37, q * 0.12);
    for (let i = 0; i < 17; i++) fill(g, '#0c0a0a', 20 + i * 7.1, q * 0.62, i % 7 === 2 || i % 7 === 6 ? 0.8 : 3.6, q * 0.075);
    type(g, 'LOBBY BAR', p * 0.7, q * 0.24, p * 0.5, q * 0.2, { color: '#ffffff' });
    type(g, 'NINE LIVES,', p * 0.7, q * 0.5, p * 0.5, q * 0.15, { color: '#ffd98a' });
    type(g, 'ONE LAST SET', p * 0.7, q * 0.68, p * 0.52, q * 0.15, { color: '#ffd98a' });
    type(g, 'NIGHTLY  •  CATS IN FREE', p * 0.5, q * 0.9, p * 0.86, q * 0.12, { color: '#ffffff' });
    for (const [e, f, m, n] of [[0, 0, p, 4], [0, q - 4, p, 4], [0, 0, 4, q], [p - 4, 0, 4, q]]) fill(g, '#fff4e0', e, f, m, n);
  });
  const board = k.art.cell(330, 100, (g, p, q, dark) => {
    fill(g, dark ? '#e6dfcc' : '#f4f1e8', 0, 0, p, q);
    for (const [i, t] of ['SUNDAY BRUNCH FROM 9', 'PRIME RIB  $24.99', 'THE POOL IS OPEN'].entries()) type(g, t, p / 2, q * (0.2 + i * 0.3), p * 0.9, q * 0.24, { font: "bold 100px 'Arial Narrow', Arial, sans-serif", color: '#1b1a19' });
  });
  for (const q of [0, 2]) {
    const X = F.turn(0, 0, q);
    raised(k, X, mark(5.4), -3.5, h - 3.7, d + 0.06, 0.24, 0xfff0cc, 0x6a5038);
    raised(k, X, words('RESORT • SPA', PLAIN_FONT, 5.6, 0.86), 3.4, h - 4.1, d + 0.06, 0.18, 0xfff0cc, 0x6a5038);
    raised(k, X, words('CASINO', PLAIN_FONT, 3.9, 0.94), 2.6, h - 5.4, d + 0.06, 0.18, 0xfff0cc, 0x6a5038);
    hangCell(k.art, screen, X, 0, 9.7, a * 2 - 1.4, 7.6, d + 0.1);
    hangCell(k.art, board, X, 0, 5, a * 2 - 1.4, 4.2, d + 0.1);
    // rows of bulbs down both edges
    for (const u of [-a + 0.22, a - 0.22]) for (let y = 0.8; y < h - 0.3; y += 0.62) wall(k.lamp, X, u - 0.11, d + 0.09, u + 0.11, d + 0.09, y, y + 0.22, 0xffe2a8);
    const E = F.turn(0, 0, q + 1);
    for (const u of [-0.8, 0, 0.8]) for (let y = 0.8; y < h - 0.3; y += 0.62) wall(k.lamp, E, u - 0.11, a + 0.09, u + 0.11, a + 0.09, y, y + 0.22, 0xffe2a8);
    for (const u of [-a + 2, a - 2]) box(k.lamp, X, u - 0.3, u + 0.3, 0.05, 0.3, d + 2, d + 2.4, WARM);
  }
  // ---- by the way in from the Boulevard: a wall of travertine with a sail of silver ribs, the letter on a stone
  const M = new Frame(163 - O.x, 16752.6 - O.z, -0.3);
  stoneBlock(w.lit, M, -6.4, 3.4, -0.6, 0.6, 0, 4.2, TRAV, { h: 0.84, w: 2.4 });
  solid(b, M, -6.4, 3.4, -0.6, 0.6, 0, 4.2, true);
  for (let i = 0; i < 17; i++) { const t = i / 17; box(k.metal, M, 3.4, 3.7 + 3.2 * Math.sqrt(1 - t * t), 0.1 + i * 0.27, 0.24 + i * 0.27, -0.5, 0.5, 0xc4ccd2); }
  solid(b, M, 3.4, 6.7, -0.5, 0.5, 0, 3, true);
  const R = new Frame(30 - O.x, 16744.4 - O.z, -0.5);
  stoneBlock(w.lit, R, -1.4, 1.4, -0.5, 0.5, 0, 2.7, TRAV, { h: 0.68, w: 1.4 });
  solid(b, R, -1.4, 1.4, -0.5, 0.5, 0, 2.7, true);
  for (const q of [0, 2]) raised(k, R.turn(0, 0, q), mark(1.5), 0, 1.6, 0.52, 0.06, 0xf4f0e4, 0x6a5038);
  yield* w.lay({ up: { glow: 0xffdcae, night: 0.5, y: 0, reach: 5 }, night: 0.26 });
  yield 'M Resort sign';
}

// ---- what grows here, and the pool

/** A tuft of long leaves, `s` high, on ground or in a trough `y` high. */
function tuft(f: Faces, x: number, z: number, s: number, y = 0.02): void {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const [out, up] = [s * (0.3 + (i % 3) * 0.22), s * (1 - (i % 3) * 0.2)];
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const e = s * 0.09;
    f.tri([x - dz * e, y, z + dx * e], [x + dz * e, y, z - dx * e], [x + dx * out, y + up, z + dz * out], 0x4f7a45);
    f.tri([x + dz * e, y, z - dx * e], [x - dz * e, y, z + dx * e], [x + dx * out, y + up, z + dz * out], 0x3f6638);
  }
}

const boxOf = ([x0, x1, z0, z1]: readonly [number, number, number, number]): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  for (const d of W.drives) driveway(b, near(d.line, O), d.wide);
  gravel(b, [
    // round the sign and along the parkway; the garden between the parkway and the pool; the strip by the car park; both sides of the road along the front
    [[34, 16580], [90, 16543], [108, 16543], [128, 16526], [141, 16512], [143, 16494], [132, 16474], [116, 16484], [60, 16520], [34, 16538]],
    [[155, 16500], [150.6, 16478], [146, 16466], [176, 16452], [236, 16452], [262, 16470], [262, 16505], [171, 16505], [171, 16584], [157, 16587], [124.6, 16587], [118, 16560], [130, 16540], [150, 16518]],
    [[118, 16587], [157, 16587], [157, 16606], [153, 16606], [153, 16631], [151, 16634.6], [151, 16675], [141, 16675], [141, 16689.6], [134, 16690], [138, 16693.4], [153.4, 16703.4], [153.4, 16712.6], [152, 16722], [139, 16731], [136, 16746], [139.6, 16761], [128, 16758.6], [105, 16753], [86, 16749.4], [80, 16748.6], [90, 16739], [110, 16729], [118, 16704]],
    [[150, 16764], [146, 16747], [148.6, 16736.6], [155, 16732.8], [168, 16735], [189, 16738.8], [195.6, 16763.6], [236, 16771], [240.4, 16760], [236.6, 16737.4], [254, 16733.6], [266, 16729.8], [277, 16730], [293, 16738.4], [309, 16747.6], [318, 16752], [287, 16763], [270, 16768.6], [250, 16772.8], [228, 16775], [205, 16774.6], [178, 16770.6]],
    [[262, 16714], [310.6, 16713], [333, 16700], [333, 16746], [328, 16745.6], [312, 16737.6], [296, 16728.6], [279, 16719.8], [266, 16719.4]],
    [[256, 16506], [280, 16506], [280, 16564], [256, 16564]],
    [[60, 16759], [86, 16761.6], [128, 16771], [150, 16776.8], [178, 16783], [205, 16787], [228, 16787.4], [250, 16785.4], [270, 16781], [287, 16775.6], [312, 16766.6], [335, 16759], [356, 16772], [380, 16787], [356, 16790], [275, 16790], [214, 16791], [98, 16789.6]],
  ], O, { y: LOT_Y - 0.004, offset: 1 });
  yield 'M Resort beds';
  // two flat roofs on posts, a bench under each
  for (const r of W.shades) {
    const [x0, x1, z0, z1] = r;
    const X = new Frame((x0 + x1) / 2 - O.x, (z0 + z1) / 2 - O.z, Math.PI / 2);
    const [a, c] = [(z1 - z0) / 2, (x1 - x0) / 2];
    box(w.plain, X, -a, a, 3, 3.28, -c, c, 0xb7a88e);
    box(w.plain, X, -a - 0.05, a + 0.05, 2.86, 3, -c - 0.05, c + 0.05, BRONZE);
    for (const u of [-a + 0.6, -a / 3, a / 3, a - 0.6]) for (const v of [-c + 0.5, c - 0.5]) { box(w.plain, X, u - 0.1, u + 0.1, 0, 2.86, v - 0.1, v + 0.1, BRONZE, false); solid(b, X, u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, 2.86, true); }
    for (const u of [-a / 1.6, 0, a / 1.6]) box(k.lamp, X, u - 0.5, u + 0.5, 2.8, 2.86, -0.08, 0.08, WARM);
    const B = X.at(0, 0, 0);
    box(k.plain, B, -1.1, 1.1, 0.36, 0.48, -0.3, 0.3, WOOD);
    for (const e of [-0.9, 0.9]) box(k.plain, B, e - 0.12, e + 0.12, 0, 0.36, -0.3, 0.3, DARK, false);
    solid(b, B, -1.1, 1.1, -0.3, 0.3, 0, 0.48);
    b.seat({ kind: 'bench', x: B.x, y: 0, z: B.z, h: 0.48, yaw: B.yaw, furniture: true, reach: 1.5 });
  }
  yield* yard(w);
  // ---- what is planted: palms before the hotel and round the pool, dense groves of green trees everywhere else, as here
  const rows: number[] = [];
  const clear = (x: number, z: number, r: number): boolean => {
    if (blocked(x, z, r) || inside(x, z, W.house) || inside(x, z, W.yard) || inside(x, z, W.garage) || Math.hypot(x - W.sign.x, z - W.sign.z) < 11 || inside(x, z, W.pools[2])) return false;
    // (nothing tall between the road sign and whoever drives by, on both its sides)
    const [e, f] = [x - W.sign.x, z - W.sign.z];
    const [away, along] = [Math.abs(e * W.sign.out[0] + f * W.sign.out[1]), Math.abs(e * W.sign.out[1] - f * W.sign.out[0])];
    if (away < 40 && along < 6 + away * 0.28) return false;
    for (const [a, c, p, q] of W.shades) if (x > a - 1.6 && x < c + 1.6 && z > p - 1.6 && z < q + 1.6) return false;
    for (const d of W.drives) for (let i = 1; i < d.line.length; i++) {
      const [[ax, az], [cx, cz]] = [d.line[i - 1], d.line[i]];
      const t = Math.max(0, Math.min(1, ((x - ax) * (cx - ax) + (z - az) * (cz - az)) / ((cx - ax) ** 2 + (cz - az) ** 2)));
      if (Math.hypot(x - ax - (cx - ax) * t, z - az - (cz - az) * t) < d.wide / 2 + 0.6 + r) return false;
    }
    return !(x > Q.x0 - 2 && x < Q.x1 + 2 && z > 16700 && z < 16766);
  };
  let s = 97;
  const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  /** Trees and bushes over a box, `n` of them. */
  const grove = (x0: number, x1: number, z0: number, z1: number, n: number, high = 5.4): void => {
    const at: P2[] = [];
    for (let i = 0; i < n * 6 && at.length < n; i++) {
      const [x, z] = [x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0)];
      if (!clear(x, z, 1.4) || at.some(([a, c]) => Math.hypot(a - x, c - z) < 4.6)) continue;
      at.push([x, z]);
      rows.push(LEAF, x, z, high * (0.75 + rnd() * 0.5));
      for (const e of at.length % 3 ? [1] : [1, 2]) { const [bx, bz] = [x + Math.cos(e * 2 + i) * 2.1, z + Math.sin(e * 2 + i) * 2.1]; if (clear(bx, bz, 0.5)) rows.push(SHRUB, bx, bz, 0.6 + rnd() * 0.3); }
    }
  };
  grove(117, 140, 16490, 16530, 7); grove(152, 250, 16456, 16500, 16); grove(124, 149, 16540, 16604, 11); grove(118, 150, 16608, 16672, 11); grove(118, 150, 16694, 16726, 6);
  grove(84, 136, 16734, 16756, 7); grove(148, 192, 16738, 16768, 8); grove(240, 312, 16732, 16766, 11); grove(262, 330, 16716, 16736, 6); grove(100, 350, 16776, 16790, 15, 4.6);
  grove(258, 279, 16508, 16560, 6); grove(36, 92, 16536, 16570, 4, 4.4); grove(172, 254, 16500, 16505, 6, 4.6);
  const palm = (x: number, z: number, h: number, free = true): void => { if (!free || clear(x, z, 0.7)) rows.push(DATE, x, z, h); };
  for (const [x, z, h] of [[158, 16742, 9], [168, 16748, 8.6], [178, 16745, 9.4], [186, 16755, 8.6], [244, 16748, 9], [254, 16740, 9.4], [264, 16752, 8.6], [276, 16745, 9], [160, 16718, 8], [176, 16719.6, 8.4], [246, 16718, 8.2], [258, 16717.4, 8.6]] as const) palm(x, z, h);
  // round the pool: in their own troughs
  for (const [x, z] of TROUGHS) palm(x, z, 7.4 + ((x + z) % 3) * 0.5, false);
  for (let i = 0; i < 12; i++) rows.push(SHRUB, 84 + i * 3.1, 16546.6 - i * 1.9 + (i % 3), 0.6);
  for (let i = 0; i < 14; i++) rows.push(HEDGE, 172 + i * 6 - (i > 7 ? 1 : 0), 16507, 0);
  yield* plant(b, rows.flatMap((_, i) => (i % 4 ? [] : rows.slice(i, i + 4))), O, blocked);
  for (const [x, z] of [[150.6, 16632.4], [160.6, 16633.2], [128, 16533.6], [146, 16524.6], [160, 16519.6]] as const) pathLight(b, k, x - O.x, z - O.z, 0.9, DARK);
  yield 'M Resort grounds';
}

/** Where the palms by the pool stand, each in a square trough of dark stone. */
const TROUGHS: readonly P2[] = [[190.6, 16551], [190.6, 16562], [190.6, 16573], [181, 16551], [181, 16573], [230, 16551], [230, 16562], [230, 16573], [230, 16584], [230, 16595], [241, 16551], [241, 16580], [204, 16619], [216, 16619]];

/** The pool and what stands round it: a lens of water in two halves, black cabanas in its notches, loungers in rows, couches with red cushions, lanterns, the bar, a stage under a lit frame. */
function* yard(w: Works): Generator<string> {
  const { b, k } = w;
  deck(b, near(W.yard, O), 0.03, '#cdbfa6', '#b2a488', 2.6, UNDER_WATER);
  // from the car park to the pool, round the corner of the spa's house, and from the road sign's side
  for (const line of [[[116, 16640], [150, 16632.7], [172, 16628.4]], [[118, 16543], [146, 16526], [172, 16518]]] as readonly P2[][]) {
    const [p, m, q] = line;
    deck(b, ([[p[0], p[1] - 1], [m[0], m[1] - 1], [q[0], q[1] - 1], [q[0], q[1] + 1], [m[0], m[1] + 1], [p[0], p[1] + 1]] as P2[]).map(([x, z]): P2 => [x - O.x, z - O.z]), 0.028, '#cdbfa6', '#b2a488', 1.4);
  }
  pool(b, 'M Resort pool', [near(W.pools[0], O), near(W.pools[1], O), near(W.pools[2], O)], { rim: 0xd9ccb2, water: 0x3fa8e0 });
  // the shelf round the deep water, a hand deep: what is left of the two basins beside the lens
  const arc = (mx: number, mz: number, r: number, side: number, z0: number, z1: number): P2[] => Array.from({ length: 19 }, (_, i) => { const z = z0 + ((z1 - z0) * i) / 18; return [mx + side * (r - Math.sqrt(r * r - (z - mz) ** 2)), z] as const; });
  const shelf = new Faces();
  for (const r of [[[196.66, 16556.93] as const, ...arc(198.4, 16581.6, 42, 1, 16556.98, 16607.6), [196.82, 16607.6] as const], [[222.12, 16547.65] as const, [222.05, 16598.6] as const, ...arc(221.2, 16573, 43.4, -1, 16598.3, 16547.7)]]) shelf.flat(near(r, O), 0.252, true, 0xffffff, 1);
  shelf.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ color: 0xe2ebff, transparent: true, opacity: 0.36, roughness: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), false);
  // two round spas by the cabanas
  pool(b, 'M Resort spa', [177.4, 241].map((x) => Array.from({ length: 20 }, (_, i) => [x - O.x + Math.cos(i * 0.3142) * 2.5, 16528 - O.z + Math.sin(i * 0.3142) * 2.5] as const)), { rim: 0xb9a684, water: 0x62cfe0, y: 0.42 });
  const spa = new Faces();
  spa.flat(boxOf([143, 171, 16552, 16587]).map(([x, z]): P2 => [x - O.x, z - O.z]), LOT_Y, true, 0xffffff, 0.45);
  spa.mesh(b, overLot(b, '#c9bba2', '#aa9c82'), false);
  const bed = (F: Frame, cloth = RED): void => {
    box(w.plain, F, -1.1, 1.1, 0.06, 0.32, -0.85, 0.85, 0x2f2522); box(w.plain, F, -1.05, 1.05, 0.32, 0.46, -0.8, 0.8, 0xf0e8d8); box(w.plain, F, -1.05, 1.05, 0.46, 0.8, -0.84, -0.62, cloth);
    b.collider(F.x - 0.8, F.x + 0.8, F.z - 0.8, F.z + 0.8, 0, 0.46, true);
    b.seat({ kind: 'lounger', x: F.g(0, 0.1)[0], y: 0, z: F.g(0, 0.1)[1], h: 0.46, yaw: F.yaw, furniture: true, reach: 1.7 });
  };
  /** A black frame with white cloth at its corners, a wide bed inside. */
  const cabana = (x: number, z: number, yaw: number): void => {
    const C = new Frame(x - O.x, z - O.z, yaw);
    for (const p of [-1.55, 1.55]) for (const q of [-1.45, 1.45]) {
      const [px, pz] = C.g(p, q);
      box(w.plain, C, p - 0.1, p + 0.1, 0, 2.6, q - 0.1, q + 0.1, DARK, false);
      box(w.plain, C, p - Math.sign(p) * 0.36 - 0.26, p - Math.sign(p) * 0.36 + 0.26, 0.1, 2.5, q - 0.05, q + 0.05, 0xf6f1e6, false);
      b.collider(px - 0.12, px + 0.12, pz - 0.12, pz + 0.12, 0, 2.6, true);
    }
    box(w.plain, C, -1.75, 1.75, 2.6, 2.82, -1.65, 1.65, DARK);
    box(w.plain, C, -1.45, 1.45, 2.57, 2.6, -1.35, 1.35, 0xf6f1e6);
    box(k.lamp, C, -0.3, 0.3, 2.5, 2.56, -0.3, 0.3, WARM, false);
    bed(C.at(0, 0, 0));
  };
  for (const [x, z] of [[206.2, 16570.7], [206.3, 16579.75], [206.3, 16589.1]] as const) cabana(x, z, Math.PI / 2);
  for (const [x, z] of [[212.2, 16566.1], [212.2, 16575.25], [212.2, 16584.6]] as const) cabana(x, z, -Math.PI / 2);
  for (const x of [178, 184.4, 190.8, 227, 233.4, 239.8, 246.2]) cabana(x, 16510.6, 0);
  for (let i = 0; i < 3; i++) cabana(147, 16558 + i * 8.6, Math.PI / 2);
  // ---- the stage at the north end: a floor one step up, eight posts, a roof of lit bars, water that falls behind it
  const S = new Frame(208.6 - O.x, 16512 - O.z, 0);
  box(w.lit, S, -11, 11, 0, 0.34, -4.4, 4.4, CREAM); solid(b, S, -11, 11, -4.4, 4.4, 0, 0.34, false);
  box(k.lamp, S, -10.8, 10.8, 0.22, 0.28, 4.4, 4.44, WARM, false);
  for (const u of [-10, -3.4, 3.4, 10]) for (const v of [-3.8, 3.8]) { box(w.plain, S, u - 0.18, u + 0.18, 0.34, 5, v - 0.18, v + 0.18, CREAM, false); solid(b, S, u - 0.18, u + 0.18, v - 0.18, v + 0.18, 0, 5, true); }
  for (const v of [-3.8, 3.8]) box(w.plain, S, -11.4, 11.4, 5, 5.4, v - 0.14, v + 0.14, CREAM);
  for (let u = -10.8; u < 11; u += 1.2) box(w.plain, S, u - 0.07, u + 0.07, 5.4, 5.7, -4.8, 4.8, CREAM);
  for (const v of [-2.4, 0, 2.4]) box(k.lamp, S, -10, 10, 5.3, 5.38, v - 0.05, v + 0.05, AMBER, false);
  box(w.lit, S, -7, 7, 0.34, 3, -4.2, -3.6, TRAV[1], false); solid(b, S, -7, 7, -4.2, -3.6, 0, 3, true);
  for (let i = 0; i < 20; i++) box(k.plain, S, -6.6 + i * 0.66, -6.1 + i * 0.66, 0.4, 2.9, -3.59, -3.56, [0x8fc3d0, 0xb4dbe2, 0x7ab2c4][i % 3], false);
  // ---- the bar under its green roof
  {
    const [x0, x1, z0, z1] = W.bar;
    const G = new Frame((x0 + x1) / 2 - O.x, (z0 + z1) / 2 - O.z, Math.PI / 2);
    const [a, c] = [(z1 - z0) / 2, (x1 - x0) / 2];
    for (const u of [-a + 0.7, a - 0.7]) for (const v of [-c + 0.7, 0, c - 0.7]) { stoneBlock(w.lit, G, u - 0.45, u + 0.45, v - 0.45, v + 0.45, 0, 3.4, TRAV, { h: 0.85, w: 0.9 }); solid(b, G, u - 0.45, u + 0.45, v - 0.45, v + 0.45, 0, 3.4, true); }
    box(w.plain, G, -a, a, 3.4, 4.1, -c, c, BRONZE);
    box(w.plain, G, -a + 0.3, a - 0.3, 4.1, 4.2, -c + 0.3, c - 0.3, 0x355630, false);
    for (const u of [-4.4, 0, 4.4]) for (const v of [-4.4, 0, 4.4]) { box(w.plain, G, u - 1.6, u + 1.6, 4.2, 4.5, v - 1.6, v + 1.6, 0xe6e2d6, false); box(k.lamp, G, u - 0.5, u + 0.5, 3.32, 3.39, v - 0.5, v + 0.5, WARM); }
    sheetOf(w.plain, G, [-a + 0.2, 3.38, -c + 0.2], [a - 0.2, 3.38, -c + 0.2], [a - 0.2, 3.38, c - 0.2], [-a + 0.2, 3.38, c - 0.2], WOOD);
    // the back wall with bottles, the counter toward the water, stools
    box(w.lit, G, -5.6, 5.6, 0, 3.4, -2.6, -2, TRAV[1], false); solid(b, G, -5.6, 5.6, -2.6, -2, 0, 3.4, true);
    for (let u = -5.4; u < 5.4; u += 0.36) box(k.plain, G, u, u + 0.2, 0.1, 3.2, -2.7, -2.6, WOOD, false);
    hangCell(k.art, k.art.cell(300, 90, (q, x, y, dark) => {
      fill(q, dark ? '#e0a250' : '#6e5236', 0, 0, x, y);
      for (let i = 0; i < 46; i++) fill(q, ['#3a78b8', '#c8502a', '#d8d0c0', '#e2b23a', '#5a8a4a'][(i * 7) % 5], 6 + (i % 23) * 12.6, 12 + Math.floor(i / 23) * 28, 6, 18);
      for (const e of [31, 59]) fill(q, '#3c2816', 0, e, x, 4);
      fill(q, '#2a1c12', 0, y * 0.8, x, y * 0.2);
    }), G, 0, 1.1, 9.8, 1.9, -1.96);
    box(w.plain, G, -5, 5, 0, 1.06, 1.6, 2, 0x5a2a22, false); box(k.plain, G, -5.2, 5.2, 1.06, 1.14, 1.5, 2.5, CREAM); solid(b, G, -5.2, 5.2, 1.5, 2.5, 0, 1.14, true);
    for (const s of [-1, 1]) { box(w.plain, G, s * 5.1 - 0.1, s * 5.1 + 0.1, 0, 1.1, -2, 1.6, 0x5a2a22, false); solid(b, G, s * 5.1 - 0.1, s * 5.1 + 0.1, -2, 1.6, 0, 1.1, true); }
    for (let i = 0; i < 6; i++) {
      const [x, z] = G.g(-4.2 + i * 1.68, 3.1);
      k.metal.post(x, z, 0.05, 0, 0.72, 0x8a8f94, 6); k.plain.post(x, z, 0.21, 0.72, 0.8, 0x2f2522, 12);
      b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: G.yaw + Math.PI, furniture: true, reach: 1.4 });
    }
    raised(k, G, words('POOL BAR', PLAIN_FONT, 4.2, 0.46), 0, 3.75, c + 0.02, 0.08, 0xfff0d4, 0x8a7a62);
    standers(b, 'm-resort-pool-bar', [{ x: G.g(-1.4, 0.4)[0], y: 0, z: G.g(-1.4, 0.4)[1], yaw: G.yaw, pose: 'talk' }]);
    const [p, q] = [G.g(-4.6, 3.6), G.g(4.6, 3.6)];
    b.shopSpots.push({ kind: 'bar', catalog: 'mre-pool', position: b.toWorld(p[0], 0, p[1]), end: b.toWorld(q[0], 0, q[1]), radius: 1.8, label: 'Pool Bar (M Resort)', hint: 'something blue, a club sandwich, a towel' });
  }
  // ---- the spa's house and the pergola beside it
  {
    const [x0, x1, z0, z1] = W.spa;
    const ring = near(boxOf([x0, x1, z0, z1]), O);
    footprintColliders(b, ring, 0, 4.4);
    for (const { F, l } of sides(ring)) { wall(w.lit, F, -l / 2, 0, l / 2, 0, 0, 4.4, TRAV[1]); box(w.plain, F, -l / 2 - 0.5, l / 2 + 0.5, 4, 4.7, -0.3, 0.5, BRONZE); if (l > 16) for (const u of [-6, 0, 6]) { box(w.plain, F, u - 1.4, u + 1.4, 0.8, 3.4, 0, 0.05, 0x28323a, false); for (let e = -1.3; e < 1.4; e += 0.4) box(w.plain, F, u + e - 0.05, u + e + 0.05, 0.7, 3.5, 0.05, 0.16, WOOD, false); } }
    w.plain.flat(ring, 4.5, true, 0x5a5048);
    const [p0, p1, q0, q1] = W.pergola;
    const G = new Frame((p0 + p1) / 2 - O.x, (q0 + q1) / 2 - O.z, 0);
    const [a, c] = [(p1 - p0) / 2, (q1 - q0) / 2];
    for (const u of [-a + 0.2, 0, a - 0.2]) for (const v of [-c + 0.2, c - 0.2]) { box(w.plain, G, u - 0.12, u + 0.12, 0, 3.1, v - 0.12, v + 0.12, DARK, false); solid(b, G, u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 3.1, true); }
    for (const v of [-c + 0.2, c - 0.2]) box(w.plain, G, -a, a, 3.1, 3.32, v - 0.1, v + 0.1, DARK);
    for (let u = -a + 0.3; u < a; u += 0.7) box(w.plain, G, u - 0.05, u + 0.05, 3.32, 3.5, -c - 0.3, c + 0.3, DARK);
  }
  // ---- wide steps up to the east terrace, a line of light under each
  for (const [i, h] of [0.3, 0.6, 0.9].entries()) {
    const [x0, z0] = [245.6 + i * 1.3, 16566 + i * 1.3];
    const X = new Frame((x0 + 259.2) / 2 - O.x, (z0 + 16592.4) / 2 - O.z, 0);
    const [a, c] = [(259.2 - x0) / 2, (16592.4 - z0) / 2];
    box(w.plain, X, -a, a, h - 0.3, h, -c, c, 0xd6c8ac, false);
    box(k.lamp, X, -a - 0.03, -a, h - 0.12, h - 0.06, -c, c, WARM, false); box(k.lamp, X, -a, a, h - 0.12, h - 0.06, -c - 0.03, -c, WARM, false);
    solid(b, X, -a, a, -c, c, 0, h, false);
  }
  // ---- troughs for the palms, couches of dark wicker with red cushions, lanterns
  for (const [x, z] of TROUGHS) {
    const X = new Frame(x - O.x, z - O.z, 0);
    for (const q of [0, 1, 2, 3]) { const E = X.turn(0, 0, q); box(w.plain, E, -1.3, 1.3, 0, 0.62, 1.1, 1.3, 0x40322a); }
    b.collider(X.x - 1.3, X.x + 1.3, X.z - 1.3, X.z + 1.3, 0, 0.62, true);
    w.plain.box(X.x, 0.25, X.z, 2.2, 0.5, 2.2, 0, 0x4a3a2c, false);
    for (let i = 0; i < 5; i++) tuft(w.plain, X.x + Math.cos(i * 1.26) * 0.75, X.z + Math.sin(i * 1.26) * 0.75, 0.55, 0.5);
    box(k.lamp, X, -0.12, 0.12, 0.62, 0.72, 1.12, 1.24, WARM, false);
  }
  for (const [x, z, yaw] of [[200, 16532, 0], [217, 16532, 0], [184, 16538, Math.PI / 2], [238, 16538, -Math.PI / 2], [246, 16612, -Math.PI / 2], [198, 16625, Math.PI], [186, 16556, Math.PI / 2], [186, 16567, Math.PI / 2], [235.8, 16556.6, -Math.PI / 2], [235.8, 16567, -Math.PI / 2]] as const) {
    if (inside(x, z, W.house)) continue;
    const C = new Frame(x - O.x, z - O.z, yaw);
    for (const [u, v, r] of [[0, -1.5, 0], [-2, 0.2, Math.PI / 2]] as const) {
      const E = C.at(u, v, r);
      box(w.plain, E, -1.3, 1.3, 0.04, 0.3, -0.42, 0.42, 0x2f2522); box(w.plain, E, -1.24, 1.24, 0.3, 0.44, -0.36, 0.4, RED); box(w.plain, E, -1.3, 1.3, 0.3, 0.8, -0.56, -0.42, 0x2f2522);
      solid(b, E, -1.3, 1.3, -0.56, 0.42, 0, 0.44, true);
      b.seat({ kind: 'bench', x: E.x, y: 0, z: E.z, h: 0.44, yaw: E.yaw, furniture: true, reach: 1.5 });
    }
    box(w.plain, C, -0.6, 0.6, 0.04, 0.34, -0.3, 0.6, 0x2f2522); solid(b, C, -0.6, 0.6, -0.3, 0.6, 0, 0.34, true);
    const L = C.at(1.9, -1.4, 0);
    box(k.plain, L, -0.2, 0.2, 0, 0.06, -0.2, 0.2, DARK); box(k.plain, L, -0.22, 0.22, 0.72, 0.8, -0.22, 0.22, DARK); box(k.lamp, L, -0.12, 0.12, 0.08, 0.5, -0.12, 0.12, AMBER, false);
    for (const [p, q] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(k.plain, L, p - 0.02, p + 0.02, 0.06, 0.72, q - 0.02, q + 0.02, DARK, false);
    b.collider(L.x - 0.2, L.x + 0.2, L.z - 0.2, L.z + 0.2, 0, 0.8, true);
  }
  // ---- loungers of dark wicker in rows
  const beds: [number, number, number, boolean?][] = [];
  for (let i = 0; i < 5; i++) { beds.push([194.2 - O.x, 16557 + i * 5.4 - O.z, Math.PI / 2, false]); beds.push([225 - O.x, 16552 + i * 5.4 - O.z, -Math.PI / 2, false]); beds.push([225 - O.x, 16582 + i * 5.4 - O.z, -Math.PI / 2, false]); }
  for (const z of [16521, 16527]) for (const x of [184.8, 190.6, 196.2, 221, 226.8, 232.6]) beds.push([x - O.x, z - O.z, 0, false]);
  for (const x of [199, 204, 214, 219]) beds.push([x - O.x, 16612.6 - O.z, Math.PI, false]);
  for (let i = 0; i < 3; i++) beds.push([160 - O.x, 16561 + i * 6 - O.z, -Math.PI / 2, false]);
  loungers(w, beds, 0x3b302b, RED);
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 8 === 1);
  // ---- where the doors are, for whoever comes from this side
  const post = new Frame(196.6 - O.x, 16642 - O.z, 2.6);
  stoneBlock(w.lit, post, -1.5, 1.5, -0.3, 0.3, 0, 2.4, TRAV, { h: 0.6, w: 1.5 });
  solid(b, post, -1.5, 1.5, -0.3, 0.3, 0, 2.4, true);
  hangCell(k.art, k.art.cell(170, 100, (g, x, y, dark) => { fill(g, dark ? '#d8c39a' : '#ece2ce', 0, 0, x, y); type(g, 'CASINO DOORS', x / 2, y * 0.3, x * 0.86, y * 0.22, { color: '#33261f' }); type(g, 'SOUTH SIDE, ROUND THE', x / 2, y * 0.58, x * 0.84, y * 0.13, { color: '#5a4636' }); type(g, 'HOTEL, UNDER THE PORCH', x / 2, y * 0.78, x * 0.86, y * 0.13, { color: '#5a4636' }); }), post, 0, 0.5, 2.6, 1.6, 0.33);
  yield* w.lay({ up: { glow: 0xffd29a, night: 0.42, y: 0, reach: 5 }, night: 0.24 });
  yield 'M Resort pool';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* tower(w);
  yield* house(w);
  yield* door(w);
  yield* garage(w);
  yield* sign(w);
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 200000, geometryMB: 11, canvasMB: 22 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
