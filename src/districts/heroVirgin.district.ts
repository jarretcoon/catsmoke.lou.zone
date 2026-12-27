// Virgin Hotels Las Vegas (`?district=heroVirgin`), the Hard Rock Hotel until 2020: a curved white tower with its balconies to the pools, two slabs of blue
// glass with a line of light round their roofs, the low cream casino house and the Theater's box down Paradise Road, and at the corner toward Harmon the way
// in: a folded sheet of quilted gold between walls of banded sandstone. The doors open on the lobby and the casino (insideVirgin.district.ts); the gardens
// behind, with their pools, lawn and cabanas, are open to a cat who walks round from the west.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { BAY, DOOR, RECESS, atDoor } from '../realMap/virginFacts.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, dress, every, forecourt, once, outward, tint, words } from './hallKit.ts';
import type { V } from './hallKit.ts';
import { DRIVE_TILE, GLASS_TILE, POOL_TILE, arcade, balcony, blueGlass, driveRooms, felt, flags, gold, lattice, lobbyPane, plaster, poolRooms, redTiles, rim, sandstone } from './heroVirginArt.ts';
import {
  BEDS, CABANAS, CANOPY, CORNER, CORNER_Y, CURVE, CURVE_ENDS, CURVE_Y, DRIVE_FACE, FLOORS, GARDEN, GATE, GATE_Y, ISLAND, LAMPS, LATTICE, LAWN, MONEY, NAME_STONE, NORTH_SLAB, ORIGIN, PALMS, PODIUM, PODIUM_Y, POOLS, POOL_FACE,
  SHAFT, SLAB_Y, SOUTH_SLAB, STONES, TERRACE, TERRACE_Y, THEATER, THEATER_Y, WAITING, WEST_ISLAND,
} from './heroVirginPlan.ts';
import type { P } from './heroVirginPlan.ts';
import { lid, lit, picture, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { HEAVY, SANS, SCRIPT, Sheet, disc, fill, type } from './placeKit.ts';
import { clearSolid, local, raiseDistrict, roofFloor } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const RED = 0xff2a1e;
const VIOLET = 0xa040ff;

const sheets = new WeakMap<DistrictBuilder, Sheet>();
/** One sheet for every painted board of the place; the last piece paints it. */
function boards(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, true)));
  return s;
}

/** A line moved `d` metres out, to the right of whoever walks along it. */
function beside(line: readonly P[], d: number): P[] {
  return line.map((p, i) => {
    const [a, c] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [p[0] - ((c[1] - a[1]) / l) * d, p[1] + ((c[0] - a[0]) / l) * d];
  });
}
/** The piece of a line between two lengths along it. */
function piece(line: readonly P[], from: number, to: number): P[] {
  const out: P[] = [];
  let at = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const on = (s: number): P => [a[0] + ((c[0] - a[0]) * (s - at)) / l, a[1] + ((c[1] - a[1]) * (s - at)) / l];
    if (!out.length && from < at + l) out.push(on(Math.max(from, at)));
    if (out.length && to <= at + l) return [...out, on(to)];
    if (out.length) out.push(c);
    at += l;
  }
  return out;
}
const length = (line: readonly P[]): number => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
/** A flat floor with holes in it, seen from above. */
function floor(f: Faces, ring: readonly P[], holes: readonly (readonly P[])[], y: number, tile: number): void {
  const [o, ...h] = [ring, ...holes].map((r) => r.map(([x, z]) => new THREE.Vector2(x, z)));
  const all = [o, ...h].flat();
  for (const t of THREE.ShapeUtils.triangulateShape(o, h)) {
    const [p, q, r] = t.map((i) => all[i]);
    const up = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) < 0;
    const [a, c, d] = (up ? [p, q, r] : [p, r, q]).map((v): V => [v.x, y, v.y]);
    f.tri(a, c, d, [a[0] / tile, a[2] / tile], [c[0] / tile, c[2] / tile], [d[0] / tile, d[2] / tile]);
  }
}
const turned = (deg: number): P => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

// ---------------------------------------------------------------- the towers

/** The curved tower: rooms with balconies all along the pools, square windows to the drive, white ends. */
function* curve(b: DistrictBuilder): Generator<string> {
  const { first, n, rise } = FLOORS;
  const top = first + n * rise;
  const [front, back, white, shaft] = Array.from({ length: 4 }, () => new Faces(O));
  front.band(DRIVE_FACE, PODIUM_Y - 0.4, top, DRIVE_TILE[0], DRIVE_TILE[1], { whole: 8, from: (PODIUM_Y - 0.4 - first) / DRIVE_TILE[1] });
  back.band(POOL_FACE, first, top, POOL_TILE[0], POOL_TILE[1], { whole: 8 });
  front.mesh(b, driveRooms(b));
  back.mesh(b, poolRooms(b));
  yield 'rooms';
  // white ends, the parapet all round, the brown shaft in the pool face
  const plain = new Faces(O);
  for (const line of CURVE_ENDS) plain.band(line, 0, CURVE_Y, 12, PODIUM_Y, {});
  plain.band(DRIVE_FACE, top, CURVE_Y + 0.6, 12, PODIUM_Y, {});
  plain.band(POOL_FACE, 0, first, 12, PODIUM_Y, {});
  plain.band(beside(POOL_FACE, 0.5), top - 0.2, CURVE_Y + 0.6, 12, PODIUM_Y, {});
  plain.mesh(b, plaster(b));
  lid(b, local(CURVE, O), CURVE_Y, felt(b));
  yield 'ends';
  const total = length(POOL_FACE);
  // a slab and a solid rail to each floor, broken where the lifts' shaft comes through
  for (const [s0, s1] of [[0, SHAFT[0]], [SHAFT[1], total]] as const) {
    const wall = piece(POOL_FACE, s0, s1);
    const edge = piece(beside(POOL_FACE, 1.5), s0, s1 - 0.01);
    const pairs: [P, P][] = wall.map((p) => {
      const near = edge.reduce((a, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? q : a));
      return [p, near];
    });
    const line = pairs.map((q) => q[1]);
    for (let k = 0; k < n; k++) {
      const y = first + k * rise;
      white.band(line, y - 0.28, y + 0.86, 4, 4, {});
      white.band(line.map((p, i): P => [p[0] + (pairs[i][0][0] - p[0]) * 0.1, p[1] + (pairs[i][0][1] - p[1]) * 0.1]), y, y + 0.86, 4, 4, { flip: true });
      for (let i = 1; i < pairs.length; i++) {
        const [[a, a1], [c, c1]] = [pairs[i - 1], pairs[i]];
        white.quad([a1[0], y, a1[1]], [c1[0], y, c1[1]], [c[0], y, c[1]], [a[0], y, a[1]]);
        white.quad([a[0], y - 0.28, a[1]], [c[0], y - 0.28, c[1]], [c1[0], y - 0.28, c1[1]], [a1[0], y - 0.28, a1[1]]);
      }
      for (const [p, q] of [pairs[0], pairs[pairs.length - 1]]) {
        white.quad([p[0], y - 0.28, p[1]], [q[0], y - 0.28, q[1]], [q[0], y + 0.86, q[1]], [p[0], y + 0.86, p[1]]);
        white.quad([q[0], y - 0.28, q[1]], [p[0], y - 0.28, p[1]], [p[0], y + 0.86, p[1]], [q[0], y + 0.86, q[1]]);
      }
    }
    yield 'balconies';
  }
  white.mesh(b, balcony(b));
  const strip = piece(POOL_FACE, ...SHAFT);
  shaft.band(beside(strip, 0.9), 0, CURVE_Y + 0.2, 4, 4, {});
  for (const i of [0, strip.length - 1]) {
    const [p, q] = [strip[i], beside(strip, 0.9)[i]];
    shaft.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], CURVE_Y + 0.2, q[1]], [p[0], CURVE_Y + 0.2, p[1]]);
    shaft.quad([q[0], 0, q[1]], [p[0], 0, p[1]], [p[0], CURVE_Y + 0.2, p[1]], [q[0], CURVE_Y + 0.2, q[1]]);
  }
  tint(b, shaft, 0x8a6246);
  // the lifts' heads on the roof
  const heads = new Pile();
  for (const [x, z, w, d, h, turn] of [[1690, 520, 9, 14, 3.6, 0.12], [1683, 580, 10, 8, 3, 0.4], [1640, 620, 14, 8, 3.4, 0.22], [1699, 476, 8, 9, 2.6, 0.12]] as const) heads.add(new THREE.BoxGeometry(w, h, d), X(x), CURVE_Y + h / 2, Z(z), 0, turn);
  tint(b, heads, 0xd9d2c2);
  yield 'shaft';
  clearSolid(b, CURVE, O, 0, CURVE_Y, [], 4);
  yield 'solid curve';
}

/** The two slabs: glass all round over the podium, a line of light at the top, the name in red over Harmon Avenue. */
function* slabs(b: DistrictBuilder, glow: Glow): Generator<string> {
  const glass = new Faces(O);
  const heads = new Pile();
  for (const [ring, name, color, y0] of [[NORTH_SLAB, 'violet', VIOLET, PODIUM_Y], [SOUTH_SLAB, 'red', RED, PODIUM_Y]] as const) {
    const pts = outward(ring);
    glass.band(pts, y0, SLAB_Y, GLASS_TILE[0], GLASS_TILE[1], { closed: true });
    lid(b, local(ring, O), SLAB_Y - 0.5, felt(b));
    const line = new Faces(O);
    const out = beside([...pts, pts[0]], 0.3);
    line.band(out, SLAB_Y - 0.55, SLAB_Y + 0.35, 4, 4, {});
    for (let i = 1; i < out.length; i++) line.quad([out[i - 1][0], SLAB_Y + 0.35, out[i - 1][1]], [out[i][0], SLAB_Y + 0.35, out[i][1]], [[...pts, pts[0]][i][0], SLAB_Y + 0.35, [...pts, pts[0]][i][1]], [pts[i - 1][0], SLAB_Y + 0.35, pts[i - 1][1]]);
    line.mesh(b, rim(b, name, color), false);
    for (let i = 1; i < out.length; i++) glow.line(new THREE.Vector3(X(out[i - 1][0]), SLAB_Y, Z(out[i - 1][1])), new THREE.Vector3(X(out[i][0]), SLAB_Y, Z(out[i][1])), new THREE.Color(color));
    clearSolid(b, ring, O, y0, SLAB_Y, [], 6);
    yield 'slab';
  }
  glass.mesh(b, blueGlass(b));
  for (const [x, z, w, d, h] of [[1586, 460, 26, 9, 4], [1626, 465, 14, 9, 3.4], [1520, 624, 30, 9, 4], [1572, 624, 18, 9, 3.4]] as const) heads.add(new THREE.BoxGeometry(w, h, d), X(x), SLAB_Y + h / 2 - 0.5, Z(z), 0, w > 20 && z < 500 ? -0.08 : 0);
  tint(b, heads, 0xb9bec2);
  yield 'glass';
  // free letters: over Harmon near the east end, on the east end itself, and on the north slab over the gardens
  const sheet = boards(b);
  const red = { font: SANS, color: '#ff3a2c' };
  words(sheet, O, 'VIRGIN HOTELS', [1574, SLAB_Y - 5.6, 634.4], 1, 0, 3.2, red);
  words(sheet, O, 'VIRGIN HOTELS', [1601.7, SLAB_Y - 5, 623.3], 0, -1, 1.9, red);
  words(sheet, O, 'VIRGIN HOTELS', [1608, SLAB_Y - 5.6, 474.95], 0.996, 0.0888, 3, red);
  yield 'letters';
}

// ---------------------------------------------------------------- the podium

function* podium(b: DistrictBuilder): Generator<string> {
  const [cream, glazed] = [new Faces(O), new Faces(O)];
  const inRecess = (x: number, z: number): boolean => Math.abs((x - DOOR.x) * DOOR.out[0] + (z - DOOR.z) * DOOR.out[1] - RECESS / 2) < RECESS / 2 - 0.05 + 0.1 * Number(Math.hypot(x - DOOR.x, z - DOOR.z) < BAY) && Math.hypot(x - DOOR.x, z - DOOR.z) < BAY + RECESS;
  dress(PODIUM, 0, PODIUM_Y, PODIUM_Y, (x, z, _nx, nz) => {
    if (inRecess(x, z)) return null; // the entrance's piece
    if (z < 611 && z > 598 && x < 1616) return glazed; // the terraces along the gardens
    if (x > 1613 && x < 1684 && z < 616 && z > 484 && !(nz > 0.9)) return null; // the curved tower comes down there
    if (nz > 0.6 && z < 484 && x < 1660) return glazed;
    return cream;
  });
  const flat = new Faces(O);
  flat.deck(PODIUM, PODIUM_Y - 0.5, 8);
  yield 'podium';
  dress(THEATER, PODIUM_Y - 0.5, THEATER_Y, PODIUM_Y, () => cream);
  dress(CORNER, PODIUM_Y - 0.5, CORNER_Y, PODIUM_Y, () => cream);
  flat.deck(THEATER, THEATER_Y - 0.5, 8);
  flat.deck(CORNER, CORNER_Y - 0.5, 8);
  flat.mesh(b, felt(b));
  cream.mesh(b, plaster(b));
  glazed.mesh(b, arcade(b));
  yield 'walls';
  // machines on the roofs, in rows as on the photographs
  const boxes = new Pile();
  const r = (i: number): number => (((i * 7919) % 97) / 97);
  let k = 0;
  for (const [x0, x1, z0, z1, y] of [[1712, 1746, 604, 648, PODIUM_Y], [1664, 1694, 636, 676, PODIUM_Y], [1580, 1640, 646, 722, PODIUM_Y], [1500, 1564, 640, 655, PODIUM_Y], [1734, 1764, 500, 580, THEATER_Y]] as const) {
    for (let x = x0 + 4; x < x1 - 3; x += 11) for (let z = z0 + 4; z < z1 - 3; z += 12) {
      if (r(++k) < 0.3) continue;
      const [w, d, h] = [2.4 + r(k * 3) * 3, 2.2 + r(k * 5) * 2.4, 1.3 + r(k * 11) * 1.2];
      boxes.add(new THREE.BoxGeometry(w, h, d), X(x + r(k * 13) * 4), y - 0.5 + h / 2, Z(z + r(k * 17) * 4));
    }
  }
  tint(b, boxes, 0xb4b3ae);
  yield 'machines';
  // the screens on the Theater's corner, seen from the crossing and from Paradise Road
  const screen = led(b, { w: 15, h: 7.5, px: 26, hold: 7, pages: [
    { move: 'rays', change: 'wipe', paint: (g, w, h) => {
      fill(g, '#5c0d1a', 0, 0, w, h);
      type(g, 'THE THEATER', w / 2, h * 0.36, w * 0.86, h * 0.36, { font: HEAVY });
      type(g, 'LIVE MUSIC  •  DOORS AT 7', w / 2, h * 0.7, w * 0.7, h * 0.14, { font: SANS, color: '#ffd9a0' });
    } },
    { move: 'drift', change: 'push', paint: (g, w, h) => {
      fill(g, '#f3efe6', 0, 0, w, h);
      type(g, 'POOLS, PALMS, NO DOGS', w / 2, h * 0.38, w * 0.88, h * 0.26, { font: HEAVY, color: '#c2221f' });
      type(g, 'THE DESERT, WITH TOWELS', w / 2, h * 0.7, w * 0.7, h * 0.14, { font: SANS, color: '#5a3a24' });
    } },
    { move: 'sparkle', change: 'blinds', paint: (g, w, h) => {
      fill(g, '#1a0c2c', 0, 0, w, h);
      type(g, 'MONEY, BABY!', w / 2, h * 0.4, w * 0.8, h * 0.36, { font: SCRIPT, color: '#7dff8a' });
      type(g, 'EVERY GAME ON EVERY WALL', w / 2, h * 0.74, w * 0.72, h * 0.14, { font: SANS });
    } },
  ] });
  // (on the corner's south wall and on the long wall down Paradise Road)
  screen.face(X(1779.4) + 0.14, 8.6, Z(648.45) + 0.55, Math.atan2(0.244, 0.97));
  screen.face(X(1785.45) + 0.45, 8.6, Z(615.9) - 0.1, Math.atan2(0.973, -0.23));
  yield 'screens';
  clearSolid(b, PODIUM.map((p, i) => (p === PODIUM[62] ? atDoor(BAY + 1.4, RECESS) : p === PODIUM[63] ? atDoor(BAY + 1.4, -2) : p === PODIUM[64] ? atDoor(-BAY - 1.4, -2) : p === PODIUM[65] ? atDoor(-BAY - 1.4, RECESS) : PODIUM[i])), O, 0, PODIUM_Y, [], 3);
  yield 'solid podium';
  clearSolid(b, THEATER, O, 0, THEATER_Y, [], 6);
  clearSolid(b, CORNER, O, 0, CORNER_Y, [], 4);
  b.building(X(1690), Z(600), 190, 200, '#ece5d6', 'Virgin Hotels Las Vegas');
  yield 'solid';
}

// ---------------------------------------------------------------- the way in

function* entrance(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [stone, red, panes, leaves, sheetTop, sheetUnder, block, trim, ceiling] = Array.from({ length: 9 }, () => new Faces(O));
  const top = 6.2;
  // the recess: sandstone cheeks, a wall of red tiles with the glass and the doors in it
  stone.band([atDoor(-BAY, RECESS), atDoor(-BAY, 0)], 0, PODIUM_Y, 8, 8, {});
  stone.band([atDoor(BAY, RECESS), atDoor(BAY, 0)], 0, PODIUM_Y, 8, 8, { flip: true });
  const { half, h } = DOOR;
  red.band([atDoor(-BAY, 0), atDoor(BAY, 0)], h, PODIUM_Y, 4, 4, {});
  panes.band([atDoor(-BAY, 0), atDoor(-half, 0)], 0, h, 3.2, h, { whole: 1 });
  panes.band([atDoor(half, 0), atDoor(BAY, 0)], 0, h, 3.2, h, { whole: 1 });
  // the leaves, a hand behind the frame: the room behind them takes them away when it is there (src/gameplay/insides.ts)
  leaves.band([atDoor(-half, -0.08), atDoor(half, -0.08)], 0, h, 2.3, h, { whole: 1 });
  for (const s of [-half - 0.09, half + 0.09]) {
    const [x, z] = atDoor(s, 0.1);
    trim.bar(x, z, DOOR.out[0], DOOR.out[1], 0.12, 0.09, 0, h + 0.16, 300);
  }
  const [tx, tz] = atDoor(0, 0.1);
  trim.bar(tx, tz, DOOR.out[1], -DOOR.out[0], half + 0.18, 0.12, h, h + 0.18, 300);
  ceiling.deck([atDoor(-BAY, 0), atDoor(BAY, 0), atDoor(BAY, RECESS), atDoor(-BAY, RECESS)], top + 0.4, 6, true);
  yield 'recess';

  // the folded sheet, its two sides a foot apart, a gold edge between
  const c = CANOPY;
  type Corner = keyof typeof c;
  const v = (k: Corner, dy = 0): V => [c[k][0], c[k][2] + dy, c[k][1]];
  const uv = (p: V): P => [p[0] / 8, p[2] / 8];
  const fold = (f: Faces, k: [Corner, Corner, Corner], dy: number, down: boolean): void => {
    const [p, q, r] = k.map((n) => v(n, dy));
    const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0;
    const [a, d, e] = up !== down ? [p, q, r] : [p, r, q];
    f.tri(a, d, e, uv(a), uv(d), uv(e));
  };
  for (const k of [['doorWest', 'doorEast', 'midWest'], ['doorEast', 'midEast', 'midWest'], ['midWest', 'midEast', 'farWest'], ['midEast', 'farEast', 'farWest']] as [Corner, Corner, Corner][]) {
    fold(sheetTop, k, 0.45, false);
    fold(sheetUnder, k, 0, true);
  }
  const edge = ['doorWest', 'midWest', 'farWest', 'farEast', 'midEast', 'doorEast'] as Corner[];
  edge.forEach((k, i) => {
    const n = edge[(i + 1) % edge.length];
    const [p, q] = [v(k), v(n)];
    sheetTop.quad(p, q, [q[0], q[1] + 0.45, q[2]], [p[0], p[1] + 0.45, p[2]], 0, 2, 0, 0.1);
    sheetTop.quad(q, p, [p[0], p[1] + 0.45, p[2]], [q[0], q[1] + 0.45, q[2]], 0, 2, 0, 0.1);
  });
  sheetTop.mesh(b, gold(b));
  sheetUnder.mesh(b, gold(b));
  // small lamps let into it
  const lamps = new Pile();
  for (const [s, t] of [[0.2, 0.2], [0.5, 0.2], [0.8, 0.2], [0.2, 0.5], [0.5, 0.5], [0.8, 0.5], [0.3, 0.8], [0.7, 0.8]]) {
    const [w0, w1] = t < 0.5 ? [v('doorWest'), v('midWest')] : [v('midWest'), v('farWest')];
    const [e0, e1] = t < 0.5 ? [v('doorEast'), v('midEast')] : [v('midEast'), v('farEast')];
    const k = (t % 0.5) * 2;
    const m = [0, 1, 2].map((i) => (w0[i] + (w1[i] - w0[i]) * k) * (1 - s) + (e0[i] + (e1[i] - e0[i]) * k) * s);
    lamps.add(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 8), X(m[0]), m[1] - 0.12, Z(m[2]));
    if (t > 0.3) glow.point(X(m[0]), m[1] - 0.5, Z(m[2]), new THREE.Color(0xffd08a));
  }
  tint(b, lamps, 'lamp');
  yield 'canopy';

  // walls of banded stone, the lattice under the high corner, the stone with the name
  for (const [x, z, l, t, y, turn] of STONES) {
    const [ux, uz] = turned(turn);
    stone.bar(x, z, ux, uz, l, t, 0, y, 8);
    slantSolid(b, x, z, ux, uz, l, t, y);
  }
  const name = NAME_STONE;
  const [ux, uz] = turned(name.turn);
  stone.bar(name.x, name.z, ux, uz, name.half, name.thick, 0, name.y, 8);
  slantSolid(b, name.x, name.z, ux, uz, name.half, name.thick, name.y);
  const l = LATTICE;
  const [lx, lz] = turned(l.turn);
  block.bar(l.x, l.z, lx, lz, l.half, l.thick, 0, l.y, 4);
  slantSolid(b, l.x, l.z, lx, lz, l.half, l.thick, l.y);
  stone.mesh(b, sandstone(b));
  block.mesh(b, lattice(b));
  red.mesh(b, redTiles(b));
  panes.mesh(b, lobbyPane(b, false), false);
  leaves.mesh(b, lobbyPane(b, true), false);
  tint(b, trim, 'gold');
  tint(b, ceiling, 'soffit');
  const sheet = boards(b);
  for (const s of [1, -1]) {
    const face = (y: number): V => [name.x - uz * (name.thick + 0.07) * s, y, name.z + ux * (name.thick + 0.07) * s];
    words(sheet, O, 'VIRGIN', face(5.1), ux * s, uz * s, 1.15, { color: '#e02420', font: HEAVY });
    words(sheet, O, 'HOTELS', face(4.15), ux * s, uz * s, 0.62, { color: '#e02420' });
  }
  const [nx, nz] = atDoor(0, 0.08);
  words(sheet, O, 'VIRGIN HOTELS LAS VEGAS', [nx, 4.4, nz], DOOR.out[1], -DOOR.out[0], 0.42, { color: '#fff3e0' });
  yield 'stones';

  // solid: the glass and the leaves, the cheeks
  for (const [ring, y] of [
    [[atDoor(-BAY - 1.6, 0), atDoor(BAY + 1.6, 0), atDoor(BAY + 1.6, -2.6), atDoor(-BAY - 1.6, -2.6)], PODIUM_Y],
    [[atDoor(BAY, RECESS), atDoor(BAY + 1.6, RECESS), atDoor(BAY + 1.6, 0), atDoor(BAY, 0)], PODIUM_Y],
    [[atDoor(-BAY, RECESS), atDoor(-BAY - 1.6, RECESS), atDoor(-BAY - 1.6, 0), atDoor(-BAY, 0)], PODIUM_Y],
  ] as const) clearSolid(b, ring, O, 0, y, [], 0.5);
  for (const s of [-4, 4]) {
    const [x, z] = atDoor(s, 1.2);
    glow.point(X(x), 4.4, Z(z), new THREE.Color(0xff6a50));
  }
  yield 'solid entrance';
}

/** A slanted block as a run of small boxes along it. */
function slantSolid(b: DistrictBuilder, x: number, z: number, ux: number, uz: number, half: number, thick: number, y: number): void {
  const n = Math.max(1, Math.ceil(half * 2 / 0.7));
  const step = (half * 2) / n;
  for (let i = 0; i < n; i++) {
    const s = -half + step * (i + 0.5);
    const [cx, cz] = [x + ux * s, z + uz * s];
    const [hx, hz] = [Math.abs(ux) * step * 0.5 + Math.abs(uz) * thick, Math.abs(uz) * step * 0.5 + Math.abs(ux) * thick];
    b.collider(X(cx) - hx, X(cx) + hx, Z(cz) - hz, Z(cz) + hz, 0, y, true);
  }
}

// ---------------------------------------------------------------- the gardens

function* garden(b: DistrictBuilder, glow: Glow): Generator<string> {
  const y = 0.03;
  const paved = new Faces(O);
  floor(paved, GARDEN, [LAWN, ...POOLS], y, 4);
  paved.mesh(b, flags(b));
  yield 'flags';
  const [white, wood, cloth, pale, thatch, water, pane] = Array.from({ length: 7 }, () => new Faces(O));
  // the curb of the lawn
  const curb = outward(LAWN);
  for (let i = 0; i < curb.length; i++) {
    const [p, q] = [curb[i], curb[(i + 1) % curb.length]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    pale.bar((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / len, (q[1] - p[1]) / len, len / 2 + 0.1, 0.18, 0, 0.12, 4);
  }
  // a row of white cabanas that looks at the lawn: three walls and a flat roof to each, two beds inside
  const { x: cx, z0, z1, n, wide, deep, h } = CABANAS;
  for (let i = 0; i < n; i++) {
    const z = z0 + ((i + 0.5) * (z1 - z0)) / n;
    for (const s of [-1, 1]) {
      white.bar(cx - deep / 2, z + (s * wide) / 2, 1, 0, deep / 2, 0.12, 0, h, 4);
      b.collider(X(cx - deep), X(cx), Z(z + (s * wide) / 2) - 0.12, Z(z + (s * wide) / 2) + 0.12, 0, h, true);
    }
    b.collider(X(cx - deep) - 0.12, X(cx - deep) + 0.12, Z(z - wide / 2) - 0.12, Z(z + wide / 2) + 0.12, 0, h, true);
    white.bar(cx - deep / 2 + 0.2, z, 0, 1, wide / 2 + 0.35, deep / 2 + 0.5, h, h + 0.26, 4);
    // the back is boards with daylight between them
    for (let k = 0; k < 11; k++) wood.bar(cx - deep, z, 0, 1, wide / 2, 0.05, 0.06 + k * 0.26, 0.26 + k * 0.26, 4);
    for (const s of [-1, 1]) {
      const bz = z + s * wide * 0.24;
      cloth.bar(cx - 1.6, bz, 1, 0, 0.95, 0.5, 0.22, 0.42, 4);
      cloth.bar(cx - 2.5, bz, 1, 0, 0.1, 0.5, 0.42, 0.86, 4);
      b.collider(X(cx - 2.6), X(cx - 0.65), Z(bz) - 0.5, Z(bz) + 0.5, 0, 0.42, true);
      b.seat({ kind: 'lounger', x: X(cx - 1.5), y: 0, z: Z(bz), h: 0.44, yaw: Math.PI / 2, furniture: true, reach: 1.5 });
    }
    glow.point(X(cx - 1.4), h - 0.3, Z(z), new THREE.Color(0xffd9a0));
  }
  yield 'cabanas';
  // the terrace house between the pools: white walls with glass in them, umbrellas and a pool with a glass side on its roof
  const ring = outward([...TERRACE]);
  white.band(ring, 0, TERRACE_Y, 4, 4, { closed: true });
  pale.deck([...TERRACE], TERRACE_Y, 4);
  pane.band(beside([...ring, ring[0]], 0.05), 0.3, 3.1, 4, 2.8, {});
  pane.band([...ring, ring[0]].map((p): P => [1561.1 + (p[0] - 1561.1) * 0.985, 520 + (p[1] - 520) * 0.985]), TERRACE_Y, TERRACE_Y + 1.05, 4, 2.8, {});
  roofFloor(b, TERRACE, O, TERRACE_Y);
  clearSolid(b, TERRACE, O, 0, TERRACE_Y - 0.7, [], 1);
  const tub: P[] = [[1571.6, 519.9], [1566.4, 525], [1562.2, 520.7], [1567.4, 515.6]];
  pane.band(outward(tub), TERRACE_Y, TERRACE_Y + 1.25, 4, 2.8, { closed: true });
  water.deck(tub, TERRACE_Y + 1.1, 4);
  clearSolid(b, tub, O, TERRACE_Y, TERRACE_Y + 1.1, [], 0.6);
  const poles = new Pile();
  const umbrella = (x: number, z: number, y0: number, r: number, f: Faces): void => {
    const pts = Array.from({ length: 8 }, (_, i): P => [x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r]);
    for (let i = 0; i < 8; i++) {
      const [p, q] = [pts[i], pts[(i + 1) % 8]];
      f.tri([p[0], y0 + 2.3, p[1]], [x, y0 + 2.95, z], [q[0], y0 + 2.3, q[1]]);
      f.tri([p[0], y0 + 2.3, p[1]], [q[0], y0 + 2.3, q[1]], [x, y0 + 2.95, z]);
    }
    poles.bar(new THREE.Vector3(X(x), y0, Z(z)), new THREE.Vector3(X(x), y0 + 2.9, Z(z)), 0.05, 5);
  };
  for (const [x, z] of [[1555, 520], [1560.6, 513.6], [1560.4, 526.4], [1564.6, 511.6]]) umbrella(x, z, TERRACE_Y, 1.9, cloth);
  for (const [x, z] of [[1586, 498], [1586.4, 490], [1566, 566], [1568, 574.6], [1556, 583.6], [1609.6, 582.6], [1610, 572], [1657.4, 569], [1656, 585], [1643, 598]]) umbrella(x, z, 0, 1.7, cloth);
  yield 'terrace';
  // thatched shade by the west pool: posts and a shaggy roof
  for (const [x, z] of [[1517.6, 551.6], [1514.4, 566], [1534, 583.4], [1548.8, 584.4]]) {
    for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]]) {
      poles.bar(new THREE.Vector3(X(x + dx), 0, Z(z + dz)), new THREE.Vector3(X(x + dx), 2.6, Z(z + dz)), 0.09, 6);
      b.collider(X(x + dx) - 0.1, X(x + dx) + 0.1, Z(z + dz) - 0.1, Z(z + dz) + 0.1, 0, 2.6, true);
    }
    const eaves: P[] = [[x - 2.6, z - 2.6], [x + 2.6, z - 2.6], [x + 2.6, z + 2.6], [x - 2.6, z + 2.6]];
    eaves.forEach((p, i) => {
      const q = eaves[(i + 1) % 4];
      thatch.tri([p[0], 2.4, p[1]], [x, 3.8, z], [q[0], 2.4, q[1]]);
      thatch.tri([p[0], 2.4, p[1]], [q[0], 2.4, q[1]], [x, 3.8, z]);
    });
  }
  tint(b, thatch, 0xb09155);
  yield 'thatch';
  // the gate house: banded stone, a slab roof that stands out, its name to the way in
  const rocks = new Faces(O);
  rocks.band(outward(GATE), 0, GATE_Y, 8, 8, { closed: true });
  rocks.mesh(b, sandstone(b));
  lid(b, local(GATE, O), GATE_Y, felt(b));
  clearSolid(b, GATE, O, 0, GATE_Y, [], 1);
  words(boards(b), O, 'THE POOLS', [1486.86, 2.1, 577.8], -0.72, 0.694, 0.7, { color: '#fff3e0' });
  words(boards(b), O, 'TOWELS NOT INCLUDED', [1486.86, 1.5, 577.8], -0.72, 0.694, 0.26, { color: '#fff3e0' });
  yield 'gate';
  // the sports bar's corner by the main pool: black and red under its green neon; its doors are inside
  const { x0: mx0, x1: mx1, z: mz } = MONEY;
  const [dark, fascia] = [new Faces(O), new Faces(O)];
  const front: P[] = [[mx1, mz], [mx1, mz - 0.5], [mx0, mz - 0.5], [mx0, mz]];
  dark.band(front, 0, 3.2, 8.6, 3.2, {});
  fascia.band(front, 3.2, PODIUM_Y - 1, 4, 4, {});
  dark.deck([[mx0, mz - 0.5], [mx1, mz - 0.5], [mx1, mz], [mx0, mz]], PODIUM_Y - 1, 4);
  b.collider(X(mx0), X(mx1), Z(mz) - 0.5, Z(mz) + 0.4, 0, PODIUM_Y, true);
  tint(b, dark, 0x15161a);
  fascia.mesh(b, redTiles(b));
  const sheet = boards(b);
  const neon = sheet.cell(512, 130, (g, w, hh, night) => {
    g.clearRect(0, 0, w, hh);
    type(g, 'Money, Baby!', w / 2, hh / 2, w * 0.92, hh * 0.86, { font: SCRIPT, color: night ? '#d6ffd8' : '#4fe06a', edge: '#1fae3c', edgeW: 0.1 });
  });
  const on = (k: number, yy: number): V => [X((mx0 + mx1) / 2) - k, yy, Z(mz) - 0.6];
  sheet.quad(neon, on(-3.8, 7.6), on(3.8, 7.6), on(3.8, 5.6), on(-3.8, 5.6));
  const shut = sheet.cell(300, 40, (g, w, hh) => {
    fill(g, '#15161a', 0, 0, w, hh);
    type(g, 'THE BAR IS THROUGH THE CASINO', w / 2, hh / 2, w * 0.92, hh * 0.6, { font: SANS, color: '#ffe9b4' });
  });
  sheet.quad(shut, on(-2.6, 2.5), on(2.6, 2.5), on(2.6, 1.9), on(-2.6, 1.9));
  tint(b, white, 0xf1ede4);
  tint(b, wood, 0x9a7148);
  tint(b, cloth, 'cloth');
  tint(b, pale, 0xd9cfbc);
  tint(b, water, 'water');
  tint(b, poles, 0x6b5a44);
  pane.mesh(b, once(b, 'virgin rail', () => lit(b, { map: picture(b, 64, 64, (g) => {
    fill(g, '#5a7f8c', 0, 0, 64, 64);
    fill(g, '#86a9b2', 0, 0, 64, 20);
    fill(g, '#dfe8ea', 0, 0, 64, 3);
    fill(g, '#dfe8ea', 0, 0, 2, 64);
  }), emissive: 0x4aa0b4, roughness: 0.15, metalness: 0.2 }, 0, 0.5)), false);
  yield 'bar corner';
}

/** A column cactus: a star of ribs with a rounded top, its foot at the ground. */
function ribbed(r: number, h: number): THREE.BufferGeometry {
  const n = 12;
  const pos: number[] = [];
  const at = (i: number, y: number, s: number): number[] => {
    const a = (i / n) * Math.PI * 2;
    const w = r * (i % 2 ? 1 : 0.76) * s;
    return [Math.cos(a) * w, y, Math.sin(a) * w];
  };
  const rows = [[0, 0.9], [h - r * 1.2, 1], [h - r * 0.3, 0.62], [h, 0]];
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) {
    const [a, c, d, e] = [at(i, rows[k - 1][0], rows[k - 1][1]), at(i + 1, rows[k - 1][0], rows[k - 1][1]), at(i + 1, rows[k][0], rows[k][1]), at(i, rows[k][0], rows[k][1])];
    pos.push(...a, ...d, ...c, ...a, ...e, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** Palms, desert plants, lamps, and who waits for a car. */
function* grounds(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [stones, walk] = [new Faces(O), new Faces(O)];
  for (const r of [ISLAND, WEST_ISLAND]) stones.deck(r, 0.05, 2);
  for (const [x, z, hx, hz] of BEDS) stones.deck([[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], 0.05, 2);
  tint(b, stones, 0xb59878);
  walk.deck([atDoor(-BAY - 6, RECESS + 1.4), atDoor(BAY + 6, RECESS + 1.4), atDoor(BAY, 0), atDoor(-BAY, 0)], -0.02, 6);
  walk.mesh(b, forecourt(b, '#cfc2ab', '#a89c86'), true);
  // a low curb round both islands
  const curb = new Faces(O);
  for (const r of [ISLAND, WEST_ISLAND]) for (let i = 0; i < r.length; i++) {
    const [p, q] = [r[i], r[(i + 1) % r.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    curb.bar((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / l, (q[1] - p[1]) / l, l / 2, 0.12, 0, 0.16, 4);
  }
  tint(b, curb, 0xcfc9bc);
  yield 'ground';
  const leaves = new Foliage();
  for (const [i, [x, z, h]] of PALMS.entries()) {
    leaves.palm(X(x), 0, Z(z), h, i * 5 + 3);
    b.collider(X(x) - 0.26, X(x) + 0.26, Z(z) - 0.26, Z(z) + 0.26, 0, 6, true);
    if (i % 12 === 11) yield 'palms';
  }
  const green = leaves.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  yield 'palms';
  // columns of cactus, golden barrels, agaves and one Joshua tree on the island, as in the photographs
  const [cactus, barrels, agave, joshua, spikes] = Array.from({ length: 5 }, () => new Pile());
  const inRing = (r: readonly P[], x: number, z: number): boolean => {
    let hit = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
    return hit;
  };
  const free = (x: number, z: number): boolean => ![...STONES.map((s) => [s[0], s[1], s[2]]), [LATTICE.x, LATTICE.z, LATTICE.half], [NAME_STONE.x, NAME_STONE.z, NAME_STONE.half]].some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r + 0.8);
  let k = 0;
  for (const r of [ISLAND, WEST_ISLAND, ...BEDS.map(([x, z, hx, hz]): P[] => [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]])]) {
    const xs = r.map((p) => p[0]);
    const zs = r.map((p) => p[1]);
    for (let x = Math.min(...xs) + 0.9; x < Math.max(...xs); x += 1.7) for (let z = Math.min(...zs) + 0.8; z < Math.max(...zs); z += 1.6) {
      const [px, pz] = [x + (((++k * 37) % 11) / 11 - 0.5) * 0.9, z + (((k * 53) % 13) / 13 - 0.5) * 0.9];
      if (!inRing(r, px, pz) || !inRing(r, px + 0.6, pz) || !inRing(r, px - 0.6, pz) || !free(px, pz)) continue;
      const pick = k % 7;
      if (pick === 0) {
        // a clump of ribbed columns, no two as tall
        for (let i = 0; i < 4; i++) {
          const h = 0.7 + ((k * 7 + i * 5) % 11) * 0.17;
          const [cx2, cz2] = [X(px) + Math.cos(i * 2.1 + k) * 0.3 * Math.min(1, i), Z(pz) + Math.sin(i * 2.1 + k) * 0.3 * Math.min(1, i)];
          cactus.add(ribbed(0.1 + (i % 2) * 0.03, h), cx2, 0, cz2);
        }
        b.collider(X(px) - 0.4, X(px) + 0.4, Z(pz) - 0.4, Z(pz) + 0.4, 0, 1.6, true);
      } else if (pick < 4) for (let i = 0; i < 1 + (k % 3); i++) barrels.add(new THREE.SphereGeometry(0.15 + ((k + i) % 3) * 0.05, 9, 6), X(px) + (i % 2) * 0.42, 0.15, Z(pz) + (i > 1 ? 0.4 : 0));
      else for (let i = 0; i < 9; i++) agave.add(new THREE.ConeGeometry(0.07, 0.75, 4), X(px) + Math.cos(i * 0.7) * 0.2, 0.28, Z(pz) + Math.sin(i * 0.7) * 0.2, Math.sin(i * 0.7) * (0.5 + (i % 3) * 0.25), 0, -Math.cos(i * 0.7) * (0.5 + (i % 3) * 0.25));
    }
    yield 'cactus';
  }
  const [jx, jz] = [X(1721.4), Z(692.4)];
  const limb = (a: [number, number, number], c: [number, number, number], r: number): void => {
    joshua.bar(new THREE.Vector3(jx + a[0], a[1], jz + a[2]), new THREE.Vector3(jx + c[0], c[1], jz + c[2]), r, 7);
    for (let i = 0; i < 9; i++) spikes.add(new THREE.ConeGeometry(0.07, 0.8, 4), jx + c[0] + Math.cos(i * 2.4) * 0.22, c[1] + 0.12 + (i % 3) * 0.14, jz + c[2] + Math.sin(i * 2.4) * 0.22, Math.sin(i * 2.4) * 1.1, 0, -Math.cos(i * 2.4) * 1.1);
  };
  limb([0, 0, 0], [0.1, 2, 0], 0.28);
  for (const q of [[1.2, 3.4, 0.2], [-1.1, 3.2, 0.5], [0.3, 4.2, -0.8], [0.2, 3.6, 1.2], [-0.6, 4.4, -0.2]] as const) limb([0.1, 1.9, 0], [...q], 0.17);
  b.collider(jx - 0.35, jx + 0.35, jz - 0.35, jz + 0.35, 0, 3, true);
  tint(b, cactus, 0x5a7d55);
  tint(b, barrels, 0xa99a3a);
  tint(b, agave, 0x7f9c8c);
  tint(b, joshua, 0x7c6447);
  tint(b, spikes, 0x6c8a4a);
  yield 'joshua';
  const [post, head] = [new Pile(), new Pile()];
  for (const [x, z] of LAMPS) {
    post.add(new THREE.CylinderGeometry(0.06, 0.1, 4.4, 8), X(x), 2.2, Z(z));
    head.add(new THREE.CylinderGeometry(0.24, 0.16, 0.4, 10), X(x), 4.5, Z(z));
    b.collider(X(x) - 0.12, X(x) + 0.12, Z(z) - 0.12, Z(z) + 0.12, 0, 4.4, true);
    glow.point(X(x), 4.5, Z(z), new THREE.Color(0xffe2b0));
  }
  tint(b, post, 'steel');
  tint(b, head, 'lamp');
  const poses = ['tow', 'phone', 'talk', 'free', 'pockets'] as const;
  standers(b, 'virgin-doors', WAITING.map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % poses.length] })));
  yield* boards(b).build(0.12, 0.95, { roughness: 0.5, alphaTest: 0.4 });
  yield 'grounds';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-virgin',
    zone: 'Virgin Hotels Las Vegas',
    origin: ORIGIN,
    site: { x0: 1470, x1: 1800, z0: 430, z1: 745 },
    seenFrom: 520,
    paving: null,
    estimate: { vertices: 40000, geometryMB: 2, canvasMB: 30 },
    pieces: [curve, slabs, podium, entrance, garden, grounds],
  });
}
