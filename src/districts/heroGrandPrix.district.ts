// Grand Prix Plaza (`?district=heroGrandPrix`), the pit building at Koval Lane and Harmon Avenue: a thousand feet of white terraces and glass over a row of
// forty-one garages, a great red roof over the terrace at one end of it, and before it the pit lane, its wall, and the straight with its grid and its bridge
// of lights. (The real roof is the race's own mark, seen from the air; this one is plain racing stripes between two bands of checkers.) One garage is open.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/grandPrixCatalog.ts';
import { Faces, tint, words } from './hallKit.ts';
import type { V } from './hallKit.ts';
import { GLASS_WIDE, blocks, checkers, concrete, garage, glass, panels, plinth, speed, track, wire } from './heroGrandPrixArt.ts';
import {
  ALONG, APRON, BACK, BANDS, BARRIER, BAY, BOXES, BRIDGE, CANOPY, DECK_Y, DEEP, FLAGS, FOLK, GATES, GRID, LANE, LONG, MASTS, NORTH_END, OPEN_BAY, ORIGIN, OUT, PIT_WALL, SCREENS, SOUTH_END, STANDS, START, STRAIGHT, TERRACE, TOP, TOWERS, WALL_GAPS, at as place,
} from './heroGrandPrixPlan.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { SANS, Sheet, fill, shop, type } from './placeKit.ts';
import { clearSolid, raiseDistrict, roofFloor } from './rowKit.ts';
import { slantSolid } from './slantSolid.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const RED = 0xe02418;
const BLACK = 0x17191c;
const WHITE = 0xe8ebec;
type P = [number, number];
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const at = (s: number, out: number): P => [...place(s, out)] as P;
/** A place in the building's terms, in world metres, `y` up. */
const v = (s: number, y: number, out: number): V => [at(s, out)[0], y, at(s, out)[1]];
/** The same in the district's own numbers. */
const p3 = (s: number, y: number, out: number): THREE.Vector3 => new THREE.Vector3(X(at(s, out)[0]), y, Z(at(s, out)[1]));
/** How far the pit side turns from due south. */
const YAW = Math.atan2(OUT[0], OUT[1]);
const BEHIND: P = [-ALONG[0], -ALONG[1]];

const sheets = new WeakMap<DistrictBuilder, Sheet>();
function boards(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, true)));
  return s;
}
/** A block along the building (its long side beside it), or straight out from it. */
const block = (f: Faces, s: number, out: number, half: number, thick: number, y0: number, y1: number, tile = 4, turned = false): void => {
  const [x, z] = at(s, out);
  const [ux, uz] = turned ? OUT : ALONG;
  f.bar(x, z, ux, uz, half, thick, y0, y1, tile);
};
const blockSolid = (b: DistrictBuilder, s: number, out: number, half: number, thick: number, y1: number, y0 = 0, turned = false): void => {
  const [x, z] = at(s, out);
  const [ux, uz] = turned ? OUT : ALONG;
  slantSolid(b, X(x), Z(z), ux, uz, half, thick, y1, y0);
};
/** A long wall's solid, in steps of a metre and a half: half as many boxes, none thicker than the wall is long in a step. */
const wallSolid = (b: DistrictBuilder, s0: number, s1: number, out: number, y0: number, y1: number, turned = false): void => {
  const n = Math.max(1, Math.round((s1 - s0) / 1.5));
  const step = (s1 - s0) / n;
  for (let i = 0; i < n; i++) {
    const a = turned ? p3(out, 0, s0 + step * i) : p3(s0 + step * i, 0, out);
    const c = turned ? p3(out, 0, s0 + step * (i + 1)) : p3(s0 + step * (i + 1), 0, out);
    b.collider(Math.min(a.x, c.x) - 0.08, Math.max(a.x, c.x) + 0.08, Math.min(a.z, c.z) - 0.08, Math.max(a.z, c.z) + 0.08, y0, y1, true);
  }
};
const box = (s0: number, s1: number, o0: number, o1: number): P[] => [at(s0, o0), at(s0, o1), at(s1, o1), at(s1, o0)];
const flat = (f: Faces, s0: number, s1: number, o0: number, o1: number, y: number, tile = 4): void => f.deck(box(s0, s1, o0, o1), y, tile);
/** What is left of [from, to] between gaps [middle, half]. */
const between = (from: number, to: number, gaps: readonly (readonly [number, number])[]): P[] => {
  const out: P[] = [];
  let a = from;
  for (const [m, half] of gaps) {
    out.push([a, m - half]);
    a = m + half;
  }
  out.push([a, to]);
  return out;
};

// ---------------------------------------------------------------- the long house

const NICHE = { s0: (OPEN_BAY - 1) * BAY + 0.25, s1: OPEN_BAY * BAY - 0.25, back: -7.4 } as const;

function* house(b: DistrictBuilder, glow: Glow): Generator<string> {
  const mid = LONG / 2;
  const [white, deck, soffit, doors, dark, panes] = Array.from({ length: 6 }, () => new Faces(O));
  // two storeys of white all round, then the deck with its parapet
  for (const [y0, y1] of BANDS.slice(0, 2)) block(white, mid, -DEEP / 2, mid, DEEP / 2, y0, y1, 6);
  const [e0, e1] = BANDS[2];
  block(white, mid, -DEEP / 2, mid, DEEP / 2, e0, DECK_Y, 6);
  for (const o of [-0.15, 0.15 - DEEP]) block(white, mid, o, mid, 0.15, DECK_Y, e1, 6);
  for (const s of [0.15, LONG - 0.15]) block(white, s, -DEEP / 2, DEEP / 2 - 0.3, 0.15, DECK_Y, e1, 6, true);
  flat(deck, 0.3, LONG - 0.3, 0.3 - DEEP, -0.3, DECK_Y + 0.02, 5);
  yield 'bands';
  // glass between them, set back on every side
  const g = BACK.glass;
  const ring = [at(g, -g), at(LONG - g, -g), at(LONG - g, g - DEEP), at(g, g - DEEP), at(g, -g)];
  for (const [y0, y1] of [[BANDS[0][1], BANDS[1][0]], [BANDS[1][1], BANDS[2][0]]]) panes.band(ring, y0, y1, GLASS_WIDE, y1 - y0);
  // the garages, all shut but one
  const r = BACK.garages;
  const h = BANDS[0][0];
  doors.band([at(0.4, -r), at(NICHE.s0, -r)], 0, h, BAY, h);
  doors.band([at(NICHE.s1, -r), at(LONG - 0.4, -r)], 0, h, BAY, h);
  dark.band([at(LONG - 0.4, -r), at(LONG - 0.4, r - DEEP), at(0.4, r - DEEP), at(0.4, -r)], 0, h, 9, h);
  yield 'fronts';
  // lamps under the first terrace, and its columns
  for (let i = 0; i < 41; i++) {
    const s = (i + 0.5) * BAY;
    block(soffit, s, -1.5, 1.1, 0.12, h - 0.03, h - 0.005);
    if (i % 4 === 1) glow.point(p3(s, 0, -1.4).x, h - 0.4, p3(s, 0, -1.4).z, new THREE.Color(0xfff0d0));
    if (i && i !== OPEN_BAY - 1 && i !== OPEN_BAY) words(boards(b), O, String(i + 1), v(s, 3.95, 0.04 - r), ALONG[0], ALONG[1], 0.42, { color: '#f2f4f4' });
  }
  const posts = new Faces(O);
  for (let i = 1; i < 41; i += 2) for (const o of [-0.55, 0.55 - DEEP]) {
    if (o < -10 && i < 9) continue; // the two storeys' canopy stands there
    block(posts, i * BAY, o, 0.24, 0.24, 0, h);
    blockSolid(b, i * BAY, o, 0.24, 0.24, h);
  }
  white.mesh(b, panels(b));
  panes.mesh(b, glass(b));
  doors.mesh(b, garage(b));
  dark.mesh(b, plinth(b));
  tint(b, deck, 0xa9abaa);
  tint(b, soffit, 'lamp');
  tint(b, posts, WHITE);
  yield 'garages';
  // solid: the ground floor round the open garage, the storeys set back, the terraces
  const back = NICHE.back - 0.1;
  for (const [s0, s1, o1] of [[0.4, NICHE.s0, -r], [NICHE.s0, NICHE.s1, back], [NICHE.s1, LONG - 0.4, -r]]) clearSolid(b, box(s0, s1, r - DEEP, o1), O, 0, h, [], 0.7);
  clearSolid(b, box(g, LONG - g, g - DEEP, -g), O, h, DECK_Y, [], 1);
  yield 'solid floors';
  for (const [y0, y1] of BANDS.slice(0, 2)) clearSolid(b, box(0, LONG, -DEEP, 0), O, y0, y1, [], 1);
  clearSolid(b, box(0, LONG, -DEEP, 0), O, e0, DECK_Y - 0.05, [], 1);
  roofFloor(b, box(0, LONG, -DEEP, 0), O, DECK_Y);
  for (const o of [-0.15, 0.15 - DEEP]) wallSolid(b, 0, LONG, o, DECK_Y, e1);
  for (const s of [0.15, LONG - 0.15]) wallSolid(b, -DEEP, 0, s, DECK_Y, e1, true);
  yield 'solid terraces';
  // its name: on the pit side, and on the side that looks to the Strip
  words(boards(b), O, 'GRAND PRIX PLAZA', v(228, 9.72, 0.06), ALONG[0], ALONG[1], 1.05, { color: '#c8201a', px: 90 });
  words(boards(b), O, 'GRAND PRIX PLAZA', v(120, 9.72, -DEEP - 0.06), BEHIND[0], BEHIND[1], 1.05, { color: '#c8201a', px: 90 });
  yield 'names';
}

/** The one open garage: a counter where the car would be, three kinds of tyre on the wall, and somebody who has nothing else to do until November. */
function* open(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { s0, s1, back } = NICHE;
  const h = BANDS[0][0];
  const m = (s0 + s1) / 2;
  const [wall, lamp, desk, top] = Array.from({ length: 4 }, () => new Faces(O));
  wall.quad(v(s0, 0, back), v(s1, 0, back), v(s1, h, back), v(s0, h, back));
  wall.quad(v(s0, 0, 0 - BACK.garages), v(s0, 0, back), v(s0, h, back), v(s0, h, -BACK.garages));
  wall.quad(v(s1, 0, back), v(s1, 0, -BACK.garages), v(s1, h, -BACK.garages), v(s1, h, back));
  wall.deck(box(s0, s1, back, -BACK.garages), h - 0.01, 4, true);
  flat(wall, s0, s1, back, -BACK.garages, 0.03);
  for (const o of [-4.2, -6]) block(lamp, m, o, 2.6, 0.08, h - 0.12, h - 0.06);
  block(desk, m, -4, 2.6, 0.35, 0, 1.02);
  block(top, m, -4, 2.7, 0.45, 1.02, 1.08);
  blockSolid(b, m, -4, 2.7, 0.45, 1.08);
  // the shutter, rolled up; the garage's number under it
  block(desk, m, -BACK.garages + 0.02, (s1 - s0) / 2, 0.16, h - 0.55, h - 0.02);
  const name = boards(b).cell(420, 60, (g, w, hh, night) => {
    fill(g, night ? '#1a1c20' : '#17191c', 0, 0, w, hh);
    type(g, 'GARAGE 24  •  OPEN, SOMEHOW', w / 2, hh / 2, w * 0.92, hh * 0.52, { font: SANS, color: night ? '#ffffff' : '#f2f4f4' });
  });
  const front = 0.2 - BACK.garages;
  const q = (s: number, y: number, o: number): V => [p3(s, y, o).x, y, p3(s, y, o).z];
  boards(b).quad(name, q(s0 + 1, h - 0.05, front), q(s1 - 1, h - 0.05, front), q(s1 - 1, h - 0.52, front), q(s0 + 1, h - 0.52, front));
  const menu = boards(b).cell(330, 110, (g, w, hh, night) => {
    fill(g, '#101114', 0, 0, w, hh);
    const rows = [['SOFT', 'PRETZEL', '#ff4a3c'], ['MEDIUM', 'COFFEE', '#ffd23c'], ['HARD', 'EGG', '#f4f4f0']];
    for (const [i, [a, c, color]] of rows.entries()) {
      type(g, a, w * 0.27, hh * (0.2 + i * 0.3), w * 0.44, hh * 0.24, { font: SANS, color });
      type(g, c, w * 0.73, hh * (0.2 + i * 0.3), w * 0.44, hh * 0.24, { font: SANS, color: night ? '#ffffff' : '#e8eaea' });
    }
  });
  boards(b).quad(menu, q(m - 1.5, 3.72, back + 0.05), q(m + 1.5, 3.72, back + 0.05), q(m + 1.5, 2.72, back + 0.05), q(m - 1.5, 2.72, back + 0.05));
  const [rubber, soft, medium, hard] = Array.from({ length: 4 }, () => new Pile());
  for (const [i, ring] of [soft, medium, hard].entries()) for (const k of [0, 1]) {
    const c = p3(m - 2.4 + i * 0.86 + (i === 2 ? 2.2 : 0) + (i === 1 ? 1.1 : 0), 1.5 + k * 0.82, back + 0.22);
    rubber.add(new THREE.TorusGeometry(0.29, 0.12, 6, 14), c.x, c.y, c.z, 0, YAW);
    ring.add(new THREE.TorusGeometry(0.33, 0.018, 4, 20), c.x + OUT[0] * 0.115, c.y, c.z + OUT[1] * 0.115, 0, YAW);
  }
  tint(b, wall, 'stair');
  tint(b, lamp, 'lamp');
  tint(b, desk, RED);
  tint(b, top, BLACK);
  tint(b, rubber, 0x1a1b1d);
  tint(b, soft, 0xff3a2c);
  tint(b, medium, 0xffd23c);
  tint(b, hard, 0xf4f4f0);
  const c = p3(m, 0, -5.1);
  standers(b, 'gp-garage', [{ x: c.x, y: 0.03, z: c.z, yaw: YAW, pose: 'free' }]);
  const spot = at(m, -2.5);
  shop(b, O, spot[0], spot[1], 'Garage 24 (Grand Prix Plaza)', 'soft, medium or hard', 'gp-garage');
  const l = p3(m, 3.4, -4.4);
  glow.point(l.x, l.y, l.z, new THREE.Color(0xfff2dc));
  yield 'open garage';
}

// ---------------------------------------------------------------- on the roof

function* roof(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { s0, s1, lean, out0, out1, y0, y1 } = CANOPY;
  const [stripes, edge, under, posts, black, white, squares, lamp] = Array.from({ length: 8 }, () => new Faces(O));
  const ring = [at(s0, out1), at(s1, out1), at(s1 + lean, out0), at(s0 + lean, out0)];
  const top = (a: number, c: number, y: number): [V, V, V, V] => [v(a, y, out1), v(c, y, out1), v(c + lean, y, out0), v(a + lean, y, out0)];
  stripes.quad(...top(s0, s1, y1));
  for (const a of [s0 + 0.6, s1 - 11.1]) squares.quad(...top(a, a + 10.5, y1 + 0.04), 0, 2.5, 0, 7.5);
  edge.band([...ring, ring[0]], y0, y1, 6, 6);
  under.deck(ring, y0, 6, true);
  // posts in three rows, lamps between them
  for (let i = 0; i < 10; i++) for (const [j, o] of [-4.2, -16.5, -28.6].entries()) {
    const s = s0 + 4 + i * 14.9 + (lean * (out1 - o)) / (out1 - out0);
    if (o < -20 && s < 12) continue;
    block(posts, s, o, 0.2, 0.2, DECK_Y, y0);
    blockSolid(b, s, o, 0.2, 0.2, y0, DECK_Y);
    if (i < 9) block(lamp, s + 7.4, o, 1.6, 0.09, y0 - 0.08, y0 - 0.02);
    if (i < 9 && j === 0 && i % 2 === 0) glow.point(p3(s + 7.4, 0, o).x, y0 - 0.4, p3(s + 7.4, 0, o).z, new THREE.Color(0xffc8b0));
  }
  clearSolid(b, ring, O, y0, y1 - 0.05, [], 1);
  roofFloor(b, ring, O, y1);
  yield 'canopy';
  // the stair towers from the ground up, the boxes on the deck under thin red lids
  const shaft = new Faces(O);
  for (const [a, c, o0, o1] of TOWERS) {
    shaft.band([at(a, o1), at(c, o1), at(c, o0), at(a, o0), at(a, o1)], 0, TOP, 9, TOP / 4);
    shaft.deck(box(a, c, o0, o1), TOP, 4);
    clearSolid(b, box(a, c, o0, o1), O, 0, TOP, [], 0.7);
  }
  const lids = new Faces(O);
  for (const [a, c, o0, o1] of BOXES) {
    block(white, (a + c) / 2, (o0 + o1) / 2, (c - a) / 2, (o1 - o0) / 2, DECK_Y, TOP - 0.7, 6);
    block(lids, (a + c) / 2, (o0 + o1) / 2 + 1.4, (c - a) / 2 + 1.2, (o1 - o0) / 2 + 2.6, TOP - 0.7, TOP - 0.25, 6);
    clearSolid(b, box(a, c, o0, o1), O, DECK_Y, TOP - 0.3, [], 0.7);
  }
  // machines in the open middle
  const units = new Faces(O);
  for (let i = 0; i < 9; i++) for (const o of [-9, -25]) {
    const s = 182 + i * 12.4;
    if (o < -15 && BOXES.some(([a, c]) => s > a - 5 && s < c + 5)) continue;
    const [w, d, h] = [2 + (i % 3) * 0.5, 1.1, 1.5 + (i % 2) * 0.5];
    block(units, s, o, w, d, DECK_Y, DECK_Y + h);
    blockSolid(b, s, o, w, d, DECK_Y + h, DECK_Y);
  }
  yield 'on the deck';
  // screens on the edge, for the seats across the way
  for (const [i, [s, one, two]] of SCREENS.entries()) {
    const o = -0.75;
    block(black, s, o, 5.2, 0.2, BANDS[2][1] - 0.4, 20.6);
    blockSolid(b, s, o, 5.2, 0.2, 20.6, DECK_Y);
    const cell = boards(b).cell(300, 140, (g, w, h) => {
      fill(g, '#08090c', 0, 0, w, h);
      for (let k = 0; k < 20; k++) fill(g, k % 2 ? '#f4f4f0' : '#08090c', k * (w / 20), 0, w / 20, 7);
      type(g, one, w / 2, h * 0.36, w * 0.9, h * 0.26, { font: SANS, color: i % 2 ? '#ffd23c' : '#ff4a3c' });
      type(g, two, w / 2, h * 0.7, w * 0.9, h * 0.26, { font: SANS, color: '#ffffff' });
    });
    const q = (u: number, y: number): V => [p3(u, y, o + 0.24).x, y, p3(u, y, o + 0.24).z];
    boards(b).quad(cell, q(s - 5, 20.4), q(s + 5, 20.4), q(s + 5, 15.8), q(s - 5, 15.8));
  }
  // checkered flags along the rest of the edge
  const cloth = new Faces(O);
  for (const [i, s] of FLAGS.entries()) {
    if (SCREENS.some(([m]) => Math.abs(m - s) < 6.5)) continue;
    block(posts, s, -0.5, 0.045, 0.045, BANDS[2][1], 21);
    for (let k = 0; k < 5; k++) {
      const w = (n: number): number => Math.sin(n * 1.3 + i) * 0.16 * (n / 5);
      const [a, c] = [s + 0.05 + k * 0.42, s + 0.05 + (k + 1) * 0.42];
      cloth.quad(v(a, 19.6 + w(k), -0.5 + w(k) * 1.6), v(c, 19.6 + w(k + 1), -0.5 + w(k + 1) * 1.6), v(c, 20.9 + w(k + 1), -0.5 + w(k + 1) * 1.6), v(a, 20.9 + w(k), -0.5 + w(k) * 1.6), k * 0.5, k * 0.5 + 0.5, 0, 1.5);
    }
  }
  shaft.mesh(b, plinth(b), true);
  stripes.mesh(b, speed(b), true);
  squares.mesh(b, checkers(b));
  cloth.mesh(b, checkers(b));
  white.mesh(b, panels(b), true);
  tint(b, edge, 'ribbon');
  tint(b, lids, 'ribbon');
  tint(b, under, 0x3c4146);
  tint(b, posts, 0x9a9ea2);
  tint(b, black, BLACK);
  tint(b, lamp, 'lamp');
  tint(b, units, 0xb4b8b8);
  yield 'screens and flags';
}

// ---------------------------------------------------------------- the paddock side

function* paddock(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [slab, under, posts, lamp, paving, leaf, frame] = Array.from({ length: 7 }, () => new Faces(O));
  const canopy = (ring: readonly (readonly [number, number])[], y: number, thick: number): void => {
    const o = ring.map(([s, out]) => at(s, out));
    slab.deck(o, y + thick, 6);
    under.deck(o, y, 6, true);
    const line = [...o, o[0]];
    slab.band(line, y, y + thick, 6, 6, { flip: turns(o) });
    clearSolid(b, o, O, y, y + thick - 0.05, [], 1);
    roofFloor(b, o, O, y + thick);
    paving.deck(o, 0.02, 5);
  };
  canopy(NORTH_END, 4.1, 0.6);
  canopy(SOUTH_END, 8.8, 0.7);
  const column = (s: number, o: number, y: number): void => {
    block(posts, s, o, 0.22, 0.22, 0, y);
    blockSolid(b, s, o, 0.22, 0.22, y);
  };
  for (const [s, o] of [[289.6, -52.8], [301.6, -51.4], [303.8, -40.4], [287.4, -43]]) column(s, o, 4.1);
  for (const [s, o] of [[5.6, -60.6], [5.4, -46.6], [20.4, -50.8], [35, -42]]) column(s, o, 8.8);
  for (const [s, o, y] of [[294, -40, 4.1], [297, -47, 4.1], [28, -36.4, 8.8], [14, -45, 8.8], [9, -54, 8.8]]) {
    block(lamp, s, o, 1.4, 0.1, y - 0.08, y - 0.02);
    glow.point(p3(s, 0, o).x, y - 0.4, p3(s, 0, o).z, new THREE.Color(0xfff0d8));
  }
  yield 'canopies';
  // the big dark wall under the high one: streaks of light, the name, and doors that say when
  const wall = -DEEP + BACK.garages - 0.05;
  const streaks = boards(b).cell(500, 118, (g, w, h) => {
    fill(g, '#121318', 0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const y = h * (0.62 + ((i * 7) % 26) / 70);
      const s = g.createLinearGradient(w * 0.25, 0, w, 0);
      s.addColorStop(0, 'rgba(255,60,120,0)');
      s.addColorStop(1, ['rgba(255,60,90,0.95)', 'rgba(130,70,255,0.9)', 'rgba(60,160,255,0.9)', 'rgba(255,190,80,0.95)'][i % 4]);
      g.fillStyle = s;
      g.beginPath();
      g.moveTo(w * (0.2 + (i % 5) * 0.08), y + h * 0.16);
      g.lineTo(w, y - h * 0.32);
      g.lineTo(w, y - h * 0.32 + 1.6);
      g.fill();
    }
    type(g, 'GRAND PRIX PLAZA', w * 0.36, h * 0.24, w * 0.6, h * 0.3, { font: SANS, color: '#ffffff' });
    type(g, 'SEE YOU IN NOVEMBER', w * 0.24, h * 0.52, w * 0.4, h * 0.15, { font: SANS, color: '#ff5a48' });
  });
  const q = (s: number, y: number, o: number): V => [p3(s, y, o).x, y, p3(s, y, o).z];
  // (it hangs before the first terrace, from its foot down to over the doors)
  boards(b).quad(streaks, q(50, 8.75, -DEEP - 0.12), q(24, 8.75, -DEEP - 0.12), q(24, 4.55, -DEEP - 0.12), q(50, 4.55, -DEEP - 0.12));
  block(frame, 37, -DEEP - 0.04, 13.2, 0.05, 4.4, 8.8);
  for (const s of [28, 33, 38, 43, 290, 296]) {
    for (const k of [-0.62, 0.62]) block(leaf, s + k, wall, 0.58, 0.04, 0.02, 2.6);
    for (const k of [-1.26, 0, 1.26]) block(frame, s + k, wall - 0.04, 0.05, 0.05, 0, 2.72);
    block(frame, s, wall - 0.04, 1.31, 0.05, 2.62, 2.74);
    words(boards(b), O, 'SHUT UNTIL NOVEMBER', v(s, 2.95, wall - 0.08), BEHIND[0], BEHIND[1], 0.17, { color: '#ffffff' });
  }
  slab.mesh(b, panels(b), true);
  paving.mesh(b, concrete(b), true);
  tint(b, under, 'stair');
  tint(b, posts, WHITE);
  tint(b, lamp, 'lamp');
  tint(b, leaf, 0x3a4c56);
  tint(b, frame, BLACK);
  yield 'doors';
}
/** Which way round a ring runs: `band` is seen from the right of whoever walks along it. */
function turns(ring: readonly P[]): boolean {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a > 0;
}

// ---------------------------------------------------------------- the pit lane and the straight

function* pits(b: DistrictBuilder): Generator<string> {
  const [apron, road, paint, yellow, red, squares] = Array.from({ length: 6 }, () => new Faces(O));
  const { s0, s1, out0, out1 } = STRAIGHT;
  flat(apron, -4, LONG + 4, -BACK.garages, APRON, 0.02, 5);
  flat(road, s0, s1, APRON, out1 + 0.3, 0.014, 8);
  // the boxes before the garages, one to a pair of them; the lane's lines
  for (let i = 0; i <= 20; i++) flat(paint, i * 2 * BAY - 0.06, i * 2 * BAY + 0.06, 0.4, APRON - 0.5, 0.032);
  for (let i = 0; i < 20; i++) {
    const s = (i * 2 + 1) * BAY;
    for (const k of [-2.6, 2.6]) flat(yellow, s + k - 0.07, s + k + 0.07, 3.6, 6.4, 0.034);
    flat(yellow, s - 0.6, s + 0.6, 4.9, 5.04, 0.034);
  }
  for (const [o, w] of [[APRON - 0.35, 0.12], [LANE, 0.1], [out0 + 0.35, 0.14], [out1 - 0.35, 0.14]]) flat(paint, s0, s1, o - w, o + w, 0.034);
  yield 'lane';
  // the grid: a bracket for each car, left and right in turn, and the line they start from
  for (let i = 0; i < GRID.cars; i++) {
    const s = START - GRID.first - i * GRID.step;
    const o = i % 2 ? 18.6 : 24.4;
    flat(paint, s - 0.1, s + 0.1, o - 1.35, o + 1.35, 0.034);
    for (const k of [-1.35, 1.35]) flat(paint, s - 1.5, s, o + k - 0.08, o + k + 0.08, 0.034);
  }
  const line = (y: number): [V, V, V, V] => [v(START, y, out1 - 0.5), v(START + 1.6, y, out1 - 0.5), v(START + 1.6, y, out0 + 0.5), v(START, y, out0 + 0.5)];
  squares.quad(...line(0.036), 0, 1.5, 0, 11.5);
  // red and white where the straight ends and a car would have to turn
  for (let i = 0; i < 30; i++) for (const [o0, o1] of [[out0 + 0.55, out0 + 1.25], [out1 - 1.25, out1 - 0.55]]) flat(i % 2 ? red : paint, s1 - 1 - (i + 1) * 1.4, s1 - 1 - i * 1.4, o0, o1, 0.038);
  yield 'grid';
  // the wall between lane and straight, with ways through it; the barrier and its fence on the far side, and across the end
  const [low, cap, wires, rods] = Array.from({ length: 4 }, () => new Faces(O));
  const w = PIT_WALL;
  for (const [a, e] of between(8, LONG - 4, WALL_GAPS)) {
    block(low, (a + e) / 2, w.out, (e - a) / 2, w.thick, 0, w.h);
    block(cap, (a + e) / 2, w.out, (e - a) / 2 + 0.03, w.thick + 0.06, w.h, w.h + 0.07);
    wallSolid(b, a, e, w.out, 0, w.h + 0.07);
  }
  const f = BARRIER;
  for (const [a, e] of between(s0, s1, GATES)) {
    block(low, (a + e) / 2, f.out, (e - a) / 2, f.thick, 0, f.h);
    wires.band([at(a, f.out), at(e, f.out)], f.h, f.fence, 1, 1);
    const n = Math.round((e - a) / 4);
    for (let i = 0; i <= n; i++) block(rods, a + 0.1 + ((e - a - 0.2) * i) / n, f.out + 0.12, 0.05, 0.07, 0, f.fence + 0.05);
    wallSolid(b, a, e, f.out, 0, f.fence);
  }
  block(low, s1, (out0 + f.out) / 2, (f.out - out0) / 2 + 0.3, f.thick, 0, f.h, 4, true);
  blockSolid(b, s1, (out0 + f.out) / 2, (f.out - out0) / 2 + 0.3, f.thick, f.h, 0, true);
  yield 'walls';
  // stacks of tyres before the end wall, a row of white in the black
  const [tyres, pale] = [new Pile(), new Pile()];
  for (let i = 0; i < 18; i++) for (let k = 0; k < 4; k++) {
    const c = p3(s1 - 0.75, 0.13 + k * 0.25, out0 + 0.5 + i * 0.75);
    (k === 2 ? pale : tyres).add(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 10), c.x, c.y, c.z);
    if (k === 3) tyres.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 8), c.x, c.y + 0.1, c.z);
  }
  blockSolid(b, s1 - 0.75, (out0 + out1) / 2, (out1 - out0) / 2, 0.38, 1.1, 0, true);
  apron.mesh(b, concrete(b), true);
  road.mesh(b, track(b), true);
  low.mesh(b, blocks(b));
  squares.mesh(b, checkers(b));
  wires.mesh(b, wire(b));
  tint(b, paint, 'white');
  tint(b, yellow, 0xf0c030);
  tint(b, red, RED);
  tint(b, cap, WHITE);
  tint(b, rods, 0x8a9094);
  tint(b, tyres, 0x1c1d1f);
  tint(b, pale, 0xe6e6e2);
  yield 'tyres';
}

/** The teams' stands on the wall, the bridge with the five red lights, the floodlights, and who has come to look. */
function* lights(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [white, black, screen, steel, lamp] = Array.from({ length: 5 }, () => new Faces(O));
  for (const s of STANDS) {
    const o = PIT_WALL.out - 0.95;
    block(black, s, o, 2.5, 0.5, 0, 0.35);
    block(black, s, o + 0.42, 2.5, 0.06, 0.35, 1.95);
    for (const k of [-1.65, -0.55, 0.55, 1.65]) block(screen, s + k, o + 0.34, 0.46, 0.03, 1.25, 1.8);
    for (const k of [-2.4, 2.4]) block(steel, s + k, o + 0.4, 0.05, 0.05, 0.35, 2.75);
    block(white, s, o + 0.05, 2.7, 0.75, 2.75, 2.88);
    blockSolid(b, s, o, 2.5, 0.5, 1.95);
  }
  yield 'stands';
  // the bridge: two legs, four chords and the lattice between them
  const legs = [PIT_WALL.out, BARRIER.out + 0.75];
  const tube = new Pile();
  const rod = (p: THREE.Vector3, q: THREE.Vector3, r: number): void => {
    const d = q.clone().sub(p);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const m = p.clone().add(q).multiplyScalar(0.5);
    tube.add(g, m.x, m.y, m.z);
  };
  const { s, y } = BRIDGE;
  for (const o of legs) {
    for (const k of [-0.5, 0.5]) for (const j of [-0.35, 0.35]) rod(p3(s + k, 0, o + j), p3(s + k, y + 1.5, o + j), 0.06);
    for (let i = 0; i < 7; i++) for (const k of [-0.5, 0.5]) rod(p3(s + k, i * 1.1, o + (i % 2 ? 0.35 : -0.35)), p3(s + k, (i + 1) * 1.1, o + (i % 2 ? -0.35 : 0.35)), 0.035);
    blockSolid(b, s, o, 0.6, 0.45, y + 1.5);
  }
  for (const k of [-0.5, 0.5]) for (const h of [y, y + 1.5]) rod(p3(s + k, h, legs[0]), p3(s + k, h, legs[1]), 0.06);
  for (let i = 0; i < 12; i++) {
    const [a, c] = [0, 1].map((q) => legs[0] + ((legs[1] - legs[0]) * (i + q)) / 12);
    for (const k of [-0.5, 0.5]) rod(p3(s + k, i % 2 ? y : y + 1.5, a), p3(s + k, i % 2 ? y + 1.5 : y, c), 0.035);
  }
  blockSolid(b, s, (legs[0] + legs[1]) / 2, (legs[1] - legs[0]) / 2, 0.55, y + 1.5, y, true);
  const mid = (STRAIGHT.out0 + STRAIGHT.out1) / 2;
  for (const [k, face] of [[-0.66, -1], [0.66, 1]] as const) {
    block(black, s + k * 0.95, mid, 4.6, 0.04, y + 0.1, y + 1.42, 4, true);
    words(boards(b), O, 'GRAND PRIX PLAZA', v(s + k * 1.02, y + 0.76, mid), face > 0 ? BEHIND_OUT[0] : OUT[0], face > 0 ? BEHIND_OUT[1] : OUT[1], 0.62, { color: '#ffffff' });
  }
  yield 'bridge';
  // five lamps under it, seen by whoever stands on the grid
  const off = b.res.material(new THREE.MeshBasicMaterial({ color: 0x3a0c0a }));
  const on = b.res.material(new THREE.MeshBasicMaterial({ color: 0xff2214 }));
  const disc = b.res.geometry(new THREE.CircleGeometry(0.27, 18));
  const five = Array.from({ length: 5 }, (_, i) => {
    const o = mid - 1.8 + i * 0.9;
    block(black, s - 0.72, o, 0.36, 0.1, y - 0.86, y + 0.02, 4, true);
    const m = new THREE.Mesh(disc, off);
    m.position.copy(p3(s - 0.86, y - 0.42, o));
    m.rotation.y = Math.atan2(-ALONG[0], -ALONG[1]);
    m.userData.dynamic = true; // (its paint changes: it is not joined to what stands still)
    b.root.add(m);
    return m;
  });
  let clock = -1;
  let turn = 0;
  const LINES = ['Five red lights, one by one. Then none. He is already facing the wrong way.', 'Lights out. Nobody moves. He wins.', 'He goes on the fourth light. There is nobody here to tell on him.'];
  const by = p3(s - 5, 0, PIT_WALL.out - 1.1);
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(by.x, 0, by.z), radius: 1.8, label: 'Start lights', hint: 'press it and wait', say: () => {
    clock = 0;
    return LINES[turn++ % LINES.length];
  } });
  b.every((dt) => {
    if (clock < 0) return;
    clock += dt;
    const lit = clock > 6.4 ? 0 : Math.min(5, Math.floor(clock));
    five.forEach((m, i) => (m.material = i < lit ? on : off));
    if (clock > 7) clock = -1;
  });
  block(steel, s - 5, PIT_WALL.out - 0.45, 0.16, 0.1, 0, 1.15);
  const button = new Faces(O);
  block(button, s - 5, PIT_WALL.out - 0.58, 0.07, 0.04, 0.96, 1.08);
  tint(b, button, RED);
  yield 'five lights';
  // floodlights on the far side
  const heads = new Faces(O);
  for (const m of MASTS) {
    const o = BARRIER.out + 0.75;
    block(steel, m, o, 0.13, 0.13, 0, 15);
    blockSolid(b, m, o, 0.13, 0.13, 15);
    block(heads, m, o - 0.3, 1.8, 0.16, 14.4, 15.3);
    for (const k of [-1.35, -0.45, 0.45, 1.35]) block(lamp, m + k, o - 0.48, 0.36, 0.03, 14.5, 15.2);
    const q = p3(m, 0, o - 0.8);
    for (const k of [-1, 1]) glow.point(q.x + ALONG[0] * k, 14.8, q.z + ALONG[1] * k, new THREE.Color(0xe6f0ff));
  }
  tint(b, white, WHITE);
  tint(b, black, BLACK);
  tint(b, screen, 'blueStrip');
  tint(b, steel, 0x9ba1a5);
  tint(b, tube, 0xc3c8ca);
  tint(b, heads, 0x2a2d30);
  tint(b, lamp, 'lamp');
  standers(b, 'gp-folk', [...FOLK.map((f) => [...f, 0.02] as const), ...TERRACE.map((f) => [...f, DECK_Y + 0.02] as const)].map(([q, out, yaw, pose, h]) => {
    const c = p3(q, 0, out);
    return { x: c.x, y: h, z: c.z, yaw: YAW + yaw, pose };
  }));
  yield 'folk';
  yield* boards(b).build(0.14, 1, { roughness: 0.5, alphaTest: 0.4 });
  yield 'boards';
}
const BEHIND_OUT: P = [-OUT[0], -OUT[1]];

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-grand-prix',
    zone: 'Grand Prix Plaza',
    origin: ORIGIN,
    site: { x0: 836, x1: 1120, z0: 418, z1: 720 },
    seenFrom: 560,
    paving: null,
    estimate: { vertices: 48000, geometryMB: 3, canvasMB: 14 },
    pieces: [house, open, roof, paddock, pits, lights],
  });
}
