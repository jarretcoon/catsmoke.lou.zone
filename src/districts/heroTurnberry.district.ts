// Turnberry Place, after photographs from the air: four white towers with green glass, stacked balconies and curved crowns, each with a glazed dome over its
// door and a fountain before it; the Stirling Club with its tiled roofs, clock tower and star in the pool; the gatehouse on Paradise Road. Numbers: turnberryPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { falls } from '../world/gardenKit';
import { mallStore } from '../world/mallCatalogs.ts';
import { ROMAN_FONT, words } from './boneyardKit.ts';
import { clay, hip } from './casinoKit.ts';
import { clear, raised } from './civicKit.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import { Faces as Tiles } from './hallKit.ts';
import { Frame, Kit, arc, box, hangCell, local, lowWall, plate, sheetOf, solid, urn } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { CYPRESS, DATE, FAN, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise } from './towerGlass.ts';
import * as T from './turnberryPlan.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = T.ORIGIN;
const WHITE = 0xeeeae0;
const TEAL = 0x3f8f94;
const YELLOW = 0xf0d08a;
const PEACH = 0xdba06c;
const CREAM = 0xf7f0de;

// ---- pictures

/** The tall windows at the foot of a tower, a lobby behind them. */
const tall = (n: number): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#f3cf94' : '#4c6f6c', 0, 0, w, h);
  fill(g, dark ? '#c48f52' : '#35504e', 0, h * 0.62, w, h * 0.38);
  if (dark) for (let i = 0; i < 3; i++) fill(g, '#fff2cc', w * (0.16 + i * 0.3), h * (0.2 + ((n + i) % 3) * 0.07), w * 0.06, h * 0.05);
  for (let i = 0; i <= 3; i++) fill(g, '#e6e6de', (w * i) / 3 - 3, 0, 6, h);
  for (const y of [0.01, 0.3, 0.99]) fill(g, '#e6e6de', 0, h * y - 3, w, 6);
};
const doors: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ffe0a8' : '#56716f', 0, 0, w, h);
  fill(g, dark ? '#cd9a5c' : '#3a4f4e', 0, h * 0.6, w, h * 0.4);
  for (let i = 0; i <= 6; i++) fill(g, '#cfa858', (w * i) / 6 - 3, 0, 6, h);
  for (const y of [0.02, 0.24, 0.98]) fill(g, '#cfa858', 0, h * y - 3, w, 6);
  for (const x of [0.47, 0.53, 0.3, 0.7]) fill(g, '#fff4d8', w * x - 2, h * 0.52, 4, h * 0.18);
};
/** A window of the club: round-headed, white round it. */
const arched = (n: number): Paint => (g, w, h, dark) => {
  g.fillStyle = '#fbf4e4';
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, w / 2); g.arc(w / 2, w / 2, w / 2, Math.PI, 0); g.lineTo(w, h); g.fill();
  g.fillStyle = dark ? (n % 3 ? '#ffcf86' : '#d8954a') : '#33302f';
  g.beginPath(); g.moveTo(w * 0.15, h * 0.94); g.lineTo(w * 0.15, w / 2); g.arc(w / 2, w / 2, w * 0.35, Math.PI, 0); g.lineTo(w * 0.85, h * 0.94); g.fill();
  fill(g, '#efe3c8', w * 0.48, w * 0.15, w * 0.04, h * 0.8);
  for (const y of [0.42, 0.68]) fill(g, '#efe3c8', w * 0.15, h * y, w * 0.7, 4);
};
const face: Paint = (g, w, h, dark) => {
  g.fillStyle = dark ? '#fff0c4' : '#fbf6e8'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.48, 0, 7); g.fill();
  g.strokeStyle = '#6e5232'; g.lineWidth = w * 0.05; g.stroke();
  g.lineWidth = w * 0.03;
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.35, h / 2 + Math.sin(a) * w * 0.35); g.lineTo(w / 2 + Math.cos(a) * w * 0.42, h / 2 + Math.sin(a) * w * 0.42); g.stroke(); }
  g.lineWidth = w * 0.045;
  for (const [a, l] of [[-0.9, 0.2], [0.5, 0.31]]) { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w * l, h / 2 + Math.sin(a) * w * l); g.stroke(); }
};

function counter(b: DistrictBuilder, F: Frame, v: number, sort: string, name: string, person: P2 | null): void {
  const sells = mallStore(sort, name);
  const [x, z] = F.g(0, v);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(x, 0, z), radius: 2.4, label: name });
  if (person) { const [px, pz] = F.g(...person); standers(b, name, [{ x: px, y: 0, z: pz, yaw: F.yaw, pose: 'talk' }]); }
}

// ---- a tower

const tower = (t: T.Turnberry) => function* (b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const ring = local(T.ringOf(t), O);
  const o0 = T.flatsOf(t);
  const o = { ...o0, walls: o0.walls.map(([p, s]): readonly [P2, string] => [local([p], O)[0], s]) };
  const walls = o.walls.map(([p]) => p);
  const [glass, plain] = [new Faces(), new Faces()];
  yield* flats(glass, plain, o);
  yield 'turnberry flats';
  // the foot: piers and tall windows, a course of stone over them
  plain.prism(ring, 0, T.FOOT, WHITE);
  belt(plain, ring, T.FOOT - 0.5, T.FOOT, 0.5, 0xf7f4ec);
  belt(plain, ring, 0, 0.7, 0.14, 0xb9ad98);
  const lobby = [0, 1, 2].map((n) => k.art.cell(170, 220, tall(n)));
  for (const [i, long] of [[0, true], [1, false], [2, true], [3, false]] as const) {
    const [p, q] = [ring[i], ring[(i + 1) % 4]];
    const F = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
    const l = long ? T.LONG : T.DEEP;
    const n = long ? 12 : 4;
    const front = long && (i === 0) === (t.front === 0);
    for (let j = 0; j < n; j++) {
      const u = (l * (j + 0.5)) / n - l / 2;
      box(plain, F, u - l / n / 2 - 0.4, u - l / n / 2 + 0.4, 0, T.FOOT - 0.5, 0, 0.36, 0xf7f4ec, false);
      if (front && Math.abs(u) < 5) continue;
      hangCell(k.art, lobby[(j + i) % 3], F, u, 0.7, (l / n) * 0.72, 5.4, 0.05);
    }
    if (front) yield* entrance(b, k, F, t);
    // the crowns: a quarter curve over each wing, white at both ends, green metal between
    if (long) for (const s of [-1, 1]) {
      const line = Array.from({ length: 11 }, (_, j): P2 => { const a = j / 10; return [s * (l / 2 - T.WING * a), T.TOP + 1.2 + (T.CROWN - T.TOP - 1.2) * Math.sin((a * Math.PI) / 2)]; });
      const edge = [[s * l / 2, T.TOP - 0.3], ...line, [s * (l / 2 - T.WING), T.TOP - 0.3]] as P2[];
      plate(plain, F, s < 0 ? [...edge].reverse() : edge, 0.35, 0xf3f0e8, 1.1);
      if (i === 0) for (let j = 1; j < line.length; j++) {
        const [a, c] = s < 0 ? [line[j - 1], line[j]] : [line[j], line[j - 1]];
        sheetOf(plain, F, [a[0], a[1] - 0.5, -0.7], [c[0], c[1] - 0.5, -0.7], [c[0], c[1] - 0.5, 0.7 - T.DEEP], [a[0], a[1] - 0.5, 0.7 - T.DEEP], TEAL);
      }
      // the wall of a wing toward the middle, and its outer one
      if (i === 0) for (const [u, y1, d] of [[s * (l / 2 - T.WING), T.CROWN - 0.5, -s], [s * (l / 2), T.TOP + 0.9, s]] as const) box(plain, F, Math.min(u, u - d * 0.4), Math.max(u, u - d * 0.4), T.TOP - 0.3, y1, -T.DEEP, 0, WHITE);
    }
    if (i % 2) yield 'turnberry foot';
  }
  // the roof between the crowns, with the lift house
  roof(b, clockwise(walls), T.TOP + 0.02, std(b, { color: 0xbcb7ac, roughness: 0.95 }));
  const [p, q] = [ring[0], ring[1]];
  const F = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
  for (const v of [-T.STEP, T.STEP - T.DEEP]) box(plain, F, -T.LONG / 2 + T.WING, T.LONG / 2 - T.WING, T.TOP, T.TOP + 1.3, v - 0.2, v + 0.2, 0xf3f0e8);
  box(plain, F, -8.5, 8.5, T.TOP, T.TOP + 5.4, -17.5, -7.5, 0xdedace);
  for (const u of [-6, -2, 2, 6]) box(plain, F, u - 1.1, u + 1.1, T.TOP + 5.4, T.TOP + 6.5, -14.5, -10.5, 0x9da3a3);
  footprintColliders(b, ring, 0, T.TOP, 6);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.8, vertexColors: true }, 0.16));
  yield 'turnberry tower';
};

/** The doors under a half dome of green glass, and the fountain in the drive before them. */
function* entrance(b: DistrictBuilder, k: Kit, F: Frame, t: T.Turnberry): Generator<string> {
  hangCell(k.art, k.art.cell(320, 170, doors), F, 0, 0, 9.4, 4.9, 0.08);
  const [R, y0, up] = [8.4, 5.15, 3.6];
  const dome = new Faces();
  const pt = (a: number, e: number): P3 => F.p(-Math.cos(a) * R * Math.cos(e), y0 + 0.45 + Math.sin(e) * up, 0.3 + Math.sin(a) * R * Math.cos(e));
  for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) {
    const [a0, a1, e0, e1] = [(i * Math.PI) / 16, ((i + 1) * Math.PI) / 16, (j * Math.PI) / 10, ((j + 1) * Math.PI) / 10];
    dome.quad(pt(a0, e0), pt(a1, e0), pt(a1, e1), pt(a0, e1), 0x7fd0c8);
    if (i % 2 === 0) k.metal.bar(pt(a0, e0), pt(a0, e1), 0.12, 0xf2f2ec);
    if (j === 2) k.metal.bar(pt(a0, e0), pt(a1, e0), 0.1, 0xf2f2ec);
  }
  dome.mesh(b, clear(b, 0x4fa39c, 0.72), false);
  // the beam that carries it, and its four columns on the island's side of the drive
  const rim = arc(0, 0.3, R + 0.15, R + 0.15, 0, Math.PI, 16);
  for (let i = 1; i < rim.length; i++) k.plain.bar(F.p(rim[i - 1][0], y0 + 0.22, rim[i - 1][1]), F.p(rim[i][0], y0 + 0.22, rim[i][1]), 0.5, 0xf7f4ec);
  for (const a of [0.12, 0.36, 0.64, 0.88]) {
    const [u, v] = [Math.cos(a * Math.PI) * (R - 0.1), 0.3 + Math.sin(a * Math.PI) * (R - 0.1)];
    const [x, z] = F.g(u, v);
    k.plain.post(x, z, 0.42, 0, 0.5, 0xd9d1c0, 12);
    k.plain.post(x, z, 0.27, 0.5, y0, 0xf7f4ec, 12);
    b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, y0, false);
  }
  for (const [u, v] of [[-3.4, 3.4], [3.4, 3.4], [0, 6]] as const) box(k.lamp, F, u - 0.22, u + 0.22, y0 - 0.1, y0 + 0.02, v - 0.22, v + 0.22, 0xffe2a4);
  b.light(0xffe2b4, 9, 16, ...F.p(0, 4.4, 4.4), 0);
  raised(k, F, words(`TOWER ${['ONE', 'TWO', 'THREE', 'FOUR'][t.n - 1]}`, ROMAN_FONT, 4.6, 0.55), 9.6, 5.9, 0.36, 0.08, 0xffe9b8, 0x9c7a3c);
  counter(b, F, 1.4, 'lobby', `${t.name} Front Desk`, [2.8, 0.9]);
  yield 'turnberry door';
  // the fountain: a rim of stone round the mapped water, three bowls, water over the edge of each
  const [cx, cz] = local([t.pond], O)[0];
  const out = arc(cx, cz, 5.75, 5.75, 0, Math.PI * 2, 32);
  lowWall(b, k.plain, out, 0.5, () => 0.5, 0xe6dfcf);
  const spill: Parameters<typeof falls>[1][number][] = [];
  k.plain.post(cx, cz, 0.55, 0, 3.1, 0xe6dfcf, 12, 0.3);
  for (const [r, y] of [[2.1, 1.15], [1.35, 2.2], [0.75, 3.1]]) {
    k.plain.post(cx, cz, r * 0.4, y - 0.34, y, 0xe6dfcf, 20, r);
    k.plain.post(cx, cz, r, y, y + 0.1, 0xf3eddf, 20, r + 0.04);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; spill.push({ x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, y0: r > 2 ? 0.1 : y - 0.95, y1: y + 0.12, w: r * 0.72, yaw: a, out: 0.35 }); }
  }
  falls(b, spill);
  b.collider(cx - 0.6, cx + 0.6, cz - 0.6, cz + 0.6, 0, 3.1, false);
  b.light(0xbfe8ff, 5, 10, cx, 1.4, cz, 0);
}

// ---- the Stirling Club

function* club(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { x1, z0, z1 } = T.CLUB;
  const F = new Frame(x1 - O.x, (z0 + z1) / 2 - O.z, Math.PI / 2); // before its door, looking at it: u to the right is north
  const [tiles, trim] = [new Tiles(O), new Tiles(O)];
  const wins = [0, 1, 2, 3].map((n) => k.art.cell(70, 130, arched(n)));
  const deep = T.CLUB.x1 - T.CLUB.x0;
  /** One of its houses: walls with a peach foot, two rows of windows, a tiled roof. `u`, `v` in the frame. */
  const house = (u0: number, u1: number, v0: number, v1: number, eaves: number, rise: number, sides: readonly number[]): void => {
    box(k.plain, F, u0, u1, 0, eaves, v0, v1, YELLOW, false);
    box(k.plain, F, u0 - 0.12, u1 + 0.12, 0, 1.1, v0 - 0.12, v1 + 0.12, PEACH, false);
    for (const [y, h, d] of [[4.4, 0.3, 0.2], [eaves - 0.55, 0.5, 0.35]]) box(k.plain, F, u0 - d, u1 + d, y, y + h, v0 - d, v1 + d, CREAM);
    solid(b, F, u0, u1, v0, v1, 0, eaves);
    const [a, c] = [F.g(u0, v0), F.g(u1, v1)];
    hip(tiles, trim, { x0: Math.min(a[0], c[0]) + O.x, x1: Math.max(a[0], c[0]) + O.x, z0: Math.min(a[1], c[1]) + O.z, z1: Math.max(a[1], c[1]) + O.z, y: eaves, rise, over: 1 });
    for (const s of sides) {
      const [G, l] = s === 0 ? [F.at((u0 + u1) / 2, v1), u1 - u0] : s === 1 ? [F.at(u1, (v0 + v1) / 2, Math.PI / 2), v1 - v0] : s === 2 ? [F.at((u0 + u1) / 2, v0, Math.PI), u1 - u0] : [F.at(u0, (v0 + v1) / 2, -Math.PI / 2), v1 - v0];
      const n = Math.max(1, Math.round(l / 4.3));
      for (let j = 0; j < n; j++) {
        const u = (l * (j + 0.5)) / n - l / 2;
        hangCell(k.art, wins[(j + s) % 4], G, u, 1.3, 1.5, 2.8, 0.16);
        if (eaves > 8) hangCell(k.art, wins[(j * 3 + s) % 4], G, u, 5.1, 1.35, 2.4, 0.06);
      }
    }
  };
  house(-20, 22, -deep, -2.2, 9.6, 6, [0, 2]);
  yield 'stirling hall';
  house(-33.4, -20, -24, -7, 8.3, 3.6, [0, 1, 3]);
  house(-32, -20, -deep, -26, 9.2, 3, [2, 3]);
  house(22, 33.4, -31, -9.5, 8.3, 3.8, [1, 2]);
  yield 'stirling wings';
  // the terrace on the left, its rail; the round porch on the right under a cone of tiles
  box(k.plain, F, -33.4, -20, 0, 4.3, -7, -0.4, PEACH);
  solid(b, F, -33.4, -20, -7, -0.4, 0, 4.3);
  for (let u = -33.2; u <= -20.1; u += 0.55) box(k.plain, F, u - 0.08, u + 0.08, 4.3, 5.1, -0.62, -0.46, CREAM, false);
  box(k.plain, F, -33.4, -20, 5.1, 5.25, -0.7, -0.38, CREAM);
  for (const u of [-31, -28.4, -25.8, -23.2]) hangCell(k.art, wins[1], F, u, 1.2, 1.5, 2.6, -0.36);
  const [gx, gz] = F.g(26.4, -4.6);
  k.plain.post(gx, gz, 5.2, 0, 0.35, 0xe6dfcf, 28);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const [x, z] = [gx + Math.cos(a) * 4.6, gz + Math.sin(a) * 4.6];
    k.plain.post(x, z, 0.24, 0.35, 5, CREAM, 10);
    b.collider(x - 0.26, x + 0.26, z - 0.26, z + 0.26, 0, 5, false);
  }
  k.plain.post(gx, gz, 5.3, 5, 5.6, CREAM, 28);
  const cone = (x: number, z: number, r: number, y: number, h: number): void => { for (let i = 0; i < 24; i++) { const [a, c] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12]; const p = (q: number): P3 => [x + O.x + Math.cos(q) * r, y, z + O.z + Math.sin(q) * r]; const s = Math.hypot(r, h) / 3; tiles.tri(p(c), p(a), [x + O.x, y + h, z + O.z], [((i + 1) * r) / 12, 0], [(i * r) / 12, 0], [((i + 0.5) * r) / 12, s]); } };
  cone(gx, gz, 6, 5.6, 3.2);
  urn(k.plain, gx, gz, 0.9, CREAM, 8.7);
  // the lantern on the ridge behind, the chimney
  const [lx, lz] = F.g(-4, -27);
  k.plain.post(lx, lz, 2.4, 11, 15.6, CREAM, 20);
  for (let i = 0; i < 8; i++) { const G = new Frame(lx, lz, (i * Math.PI) / 4); hangCell(k.art, wins[i % 4], G, 0, 13, 1, 1.9, 2.42); }
  cone(lx, lz, 3, 15.6, 2.3);
  box(k.plain, F, -16, -13.6, 9, 17.4, -28, -26.4, YELLOW);
  box(k.plain, F, -16.3, -13.3, 17.4, 17.9, -28.3, -26.1, CREAM);
  yield 'stirling porch';
  // the clock tower
  const [t0, t1] = [-11.8, -6];
  box(k.plain, F, t0, t1, 0, 17.4, -3, 2.4, YELLOW);
  box(k.plain, F, t0 - 0.14, t1 + 0.14, 0, 1.1, -3.14, 2.54, PEACH, false);
  for (const y of [4.4, 9.8, 13.1, 17.2]) box(k.plain, F, t0 - 0.45, t1 + 0.45, y, y + 0.5, -3.45, 2.85, CREAM);
  solid(b, F, t0, t1, -3, 2.4, 0, 17.4);
  const C = F.at((t0 + t1) / 2, 2.4);
  hangCell(k.art, wins[1], C, 0, 1.3, 1.9, 3, 0.06);
  hangCell(k.art, wins[2], C, 0, 5.6, 1.7, 3, 0.06);
  for (let s = 0; s < 4; s++) { const G = F.at((t0 + t1) / 2, -0.3, (s * Math.PI) / 2); const v = s % 2 ? 2.9 : 2.7; hangCell(k.art, k.art.cell(120, 120, face), G, 0, 10.6, 2.2, 2.2, v + 0.06); hangCell(k.art, wins[s], G, 0, 14, 1.6, 2.9, v + 0.06); }
  for (const [u, v] of [[t0 + 0.3, 2.1], [t1 - 0.3, 2.1], [t0 + 0.3, -2.7], [t1 - 0.3, -2.7]]) urn(k.plain, ...F.g(u, v), 1.2, CREAM, 17.7);
  const [mx, mz] = F.g((t0 + t1) / 2, -0.3);
  k.plain.post(mx, mz, 2.5, 17.7, 18.5, CREAM, 20);
  for (let j = 0; j < 5; j++) { const [e0, e1] = [(j * Math.PI) / 10, ((j + 1) * Math.PI) / 10]; k.metal.post(mx, mz, 2.4 * Math.cos(e0), 18.5 + 2.2 * Math.sin(e0), 18.5 + 2.2 * Math.sin(e1), 0x55504c, 20, 2.4 * Math.cos(e1) + 0.02); }
  k.metal.post(mx, mz, 0.08, 20.6, 22, 0x55504c, 6);
  yield 'stirling clock';
  // the roof over the drive, on four pairs of columns either side of the lane
  const P = F.at(3.4, 0);
  box(k.plain, P, -6, 6, 5.3, 6.7, -2.2, 9.4, CREAM);
  box(k.plain, P, -6.4, 6.4, 6.7, 7, -2.2, 9.8, 0xfffaf0);
  for (let u = -6; u <= 6.01; u += 0.6) box(k.plain, P, u - 0.09, u + 0.09, 7, 7.8, 9.35, 9.55, CREAM, false);
  box(k.plain, P, -6.2, 6.2, 7.8, 7.95, 9.25, 9.65, CREAM);
  for (const u of [-5.3, 5.3]) {
    for (const v of [0.4, 8.6]) { const [x, z] = P.g(u, v); box(k.plain, P, u - 0.6, u + 0.6, 0, 1, v - 0.6, v + 0.6, PEACH); k.plain.post(x, z, 0.36, 1, 5.3, CREAM, 14); solid(b, P, u - 0.6, u + 0.6, v - 0.6, v + 0.6, 0, 5.3); }
    urn(k.plain, ...P.g(u, 8.9), 1.6, CREAM, 7);
  }
  hangCell(k.art, k.art.cell(320, 170, doors), F.at(3.4, -2.2), 0, 0, 6.6, 4, 0.2);
  raised(k, P, words('THE STIRLING CLUB', ROMAN_FONT, 8.4, 0.62), 0, 5.7, 9.42, 0.08, 0xffe9b8, 0x8c6a34);
  for (const u of [-2.6, 2.6]) box(k.lamp, P, u - 0.25, u + 0.25, 5.2, 5.3, 4.4, 4.9, 0xffe2a4);
  b.light(0xffe2b4, 9, 16, ...P.p(0, 4.6, 5), 0);
  counter(b, F.at(3.4, 0), -0.4, 'lobby', 'The Stirling Club Front Desk', [2.6, -1]);
  yield 'stirling door';
  // the pool house: a low hall with a curved porch, its counter toward the water
  const H = T.POOL_HOUSE;
  const W = new Frame(H.x1 - O.x, (H.z0 + H.z1) / 2 - O.z, Math.PI / 2);
  const w = (H.z1 - H.z0) / 2;
  box(k.plain, W, -w, w, 0, 4, H.x0 - H.x1, 0, PEACH);
  solid(b, W, -w, w, H.x0 - H.x1, 0, 0, 4);
  box(k.plain, W, -w - 0.3, w + 0.3, 3.6, 4, H.x0 - H.x1 - 0.3, 0.3, CREAM);
  hip(tiles, trim, { x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z1, y: 4, rise: 2, over: 0.9 });
  for (const u of [-9.6, -7.2, 7.2, 9.6]) hangCell(k.art, wins[2], W, u, 0.9, 1.4, 2.5, 0.05);
  const bow = arc(0, 0, 5.4, 3, 0, Math.PI, 12);
  plate(k.plain, W, [[-5.4, 3.5], [5.4, 3.5], [5.4, 4.6], [2.6, 4.9], [0, 5.5], [-2.6, 4.9], [-5.4, 4.6]], 0.32, CREAM, 0.3);
  for (let i = 1; i < bow.length; i++) k.plain.bar(W.p(bow[i - 1][0], 3.6, bow[i - 1][1]), W.p(bow[i][0], 3.6, bow[i][1]), 0.36, CREAM);
  const lid = bow.map(([u, v]) => W.g(u, v));
  k.plain.flat([...lid], 3.78, true, CREAM);
  k.plain.flat([...lid], 3.42, false, CREAM);
  for (const i of [1, 4, 8, 11]) { const [x, z] = lid[i]; k.plain.post(x, z, 0.17, 0, 3.5, CREAM, 10); b.collider(x - 0.18, x + 0.18, z - 0.18, z + 0.18, 0, 3.5, false); }
  box(k.plain, W, -3.2, 3.2, 0, 1.08, 0.9, 1.4, 0xb87a48);
  box(k.plain, W, -3.4, 3.4, 1.08, 1.16, 0.75, 1.5, 0xf3eddf);
  solid(b, W, -3.4, 3.4, 0.75, 1.5, 0, 1.16, false);
  b.light(0xffd9a0, 5, 9, ...W.p(0, 3, 1), 0);
  counter(b, W, 2.4, 'nightclub', 'Stirling Club Pool Bar', [0, 0.5]);
  tiles.mesh(b, clay(b, 'turnberry', ['#b5563c', '#c0634a', '#a94c34', '#c97357', '#b25a42']));
  trim.mesh(b, std(b, { color: CREAM, roughness: 0.85 }));
  yield 'stirling pool house';
}

// ---- the grounds

function* grounds(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  // the star on the floor of the pool: eight points in dark tile, seen through the water
  const { x: px, z: pz, rx, rz } = T.POOL;
  const [cx, cz] = [px - O.x, pz - O.z];
  const star = new Faces();
  for (let i = 0; i < 8; i++) {
    const [a, l] = [(i * Math.PI) / 4, i % 2 ? 0.5 : 0.86];
    const p = (q: number, r: number): P3 => [cx + Math.cos(q) * r * (i % 2 ? rz * 1.2 : i % 4 ? rz : rx * 0.75), 0.05, cz + Math.sin(q) * r * (i % 2 ? rz * 1.2 : rz)];
    for (const [s, c] of [[-1, 0x0c5a68], [1, 0x14788a]] as const) { const [tip, side, mid] = [p(a, l), p(a + s * 0.36, 0.2), [cx, 0.05, cz] as P3]; if (s > 0) star.tri(mid, side, tip, c); else star.tri(mid, tip, side, c); }
  }
  for (const [r0, r1] of [[0.4, 0.45]]) { const [i0, i1] = [arc(cx, cz, rz * r0, rz * r0, 0, 6.2832, 32), arc(cx, cz, rz * r1, rz * r1, 0, 6.2832, 32)]; for (let i = 1; i < i0.length; i++) star.quad([i1[i][0], 0.055, i1[i][1]], [i1[i - 1][0], 0.055, i1[i - 1][1]], [i0[i - 1][0], 0.055, i0[i - 1][1]], [i0[i][0], 0.055, i0[i][1]], 0x0c5a68); }
  star.mesh(b, std(b, { vertexColors: true, roughness: 0.3, transparent: true, opacity: 0.62, depthWrite: false }), false);
  // beds along both long sides, their feet to the water
  for (let i = 0; i < 14; i++) {
    const north = i % 2 === 0;
    const x = cx - 13 + Math.floor(i / 2) * 4.3;
    const z = cz + (north ? -1 : 1) * (rz + 3.1);
    const B = new Frame(x, z, north ? 0 : Math.PI);
    box(k.plain, B, -0.36, 0.36, 0.26, 0.36, -1, 0.95, 0xf6f3ea);
    k.plain.quad(B.p(-0.36, 0.36, -0.35), B.p(0.36, 0.36, -0.35), B.p(0.36, 0.86, -1.05), B.p(-0.36, 0.86, -1.05), 0xf6f3ea);
    k.plain.quad(B.p(0.36, 0.36, -0.35), B.p(-0.36, 0.36, -0.35), B.p(-0.36, 0.86, -1.05), B.p(0.36, 0.86, -1.05), 0xe4dfd2);
    for (const [u, v] of [[-0.3, -0.9], [0.3, -0.9], [-0.3, 0.85], [0.3, 0.85]]) box(k.plain, B, u - 0.04, u + 0.04, 0, 0.26, v - 0.04, v + 0.04, 0x5c4636, false);
    b.seat({ kind: 'lounger', x, y: 0, z, h: 0.42, yaw: B.yaw });
  }
  yield 'turnberry pool';
  // the garage deck beside Tower Three
  const deck = local(T.DECK.ring, O);
  k.plain.prism(clockwise(deck), 0, 4.4, 0xf0ece2);
  belt(k.plain, clockwise(deck), 4.4, 5.5, 0.12, 0xf7f4ec);
  for (let i = 0; i < 8; i++) { const F = new Frame(deck[9][0], deck[9][1] + 2.6 + (i - 0) * 0 - i * 4.1 + 0, Math.PI / 2); box(k.plain, F, 0.2, 3.6, 1.3, 3.2, 0, 0.06, 0x4a4c4c, false); }
  footprintColliders(b, clockwise(deck), 0, 5.5);
  // the gatehouse: a tower between two arches over the lanes, a small house at each end
  const G = new Frame(T.GATE.x - O.x, T.GATE.z - O.z, Math.PI / 2);
  const [tiles, trim] = [new Tiles(O), new Tiles(O)];
  const wins = [0, 1].map((n) => k.art.cell(70, 130, arched(n)));
  const tile = (u0: number, u1: number, v: number, y: number, rise: number): void => hip(tiles, trim, { x0: T.GATE.x - v, x1: T.GATE.x + v, z0: T.GATE.z - u1, z1: T.GATE.z - u0, y, rise, over: 0.8 });
  const part = (u0: number, u1: number, v: number, top: number, rise: number): void => {
    box(k.plain, G, u0, u1, 0, top, -v, v, YELLOW);
    box(k.plain, G, u0 - 0.1, u1 + 0.1, 0, 1, -v - 0.1, v + 0.1, PEACH, false);
    box(k.plain, G, u0 - 0.25, u1 + 0.25, top - 0.5, top, -v - 0.25, v + 0.25, CREAM);
    solid(b, G, u0, u1, -v, v, 0, top);
    tile(u0, u1, v, top, rise);
    for (const s of [0, 1]) hangCell(k.art, wins[s], G.at((u0 + u1) / 2, s ? -v : v, s * Math.PI), 0, 1.3, 1.3, 2.4, 0.12);
  };
  part(-2.6, 2.6, 2.6, 9.4, 2.2);
  for (const s of [0, 1]) hangCell(k.art, wins[s], G.at(0, s ? -2.6 : 2.6, s * Math.PI), 0, 6, 1.5, 2.6, 0.06);
  for (const s of [-1, 1]) {
    part(Math.min(s * 12.4, s * 16.6), Math.max(s * 12.4, s * 16.6), 2.3, 4.9, 1.7);
    const [u0, u1] = [Math.min(s * 2.6, s * 12.4), Math.max(s * 2.6, s * 12.4)];
    box(k.plain, G, u0, u1, 5.1, 6.4, -1.7, 1.7, CREAM);
    tile(u0, u1, 1.7, 6.4, 1.2);
    // the arch's curve in its corners
    for (const v of [-1.7, 1.7]) for (const q of [0, 1]) plate(k.plain, G, q ? [[u1 - 1.7, 5.12], [u1, 3.4], [u1, 5.12]] : [[u0, 3.4], [u0 + 1.7, 5.12], [u0, 5.12]], v, CREAM, v > 0 ? 0.4 : -0.4);
    box(k.lamp, G, s * 7.5 - 0.3, s * 7.5 + 0.3, 5, 5.1, -0.3, 0.3, 0xffe2a4);
    b.light(0xffe2b4, 6, 13, ...G.p(s * 7.5, 4.5, 0), 0);
  }
  tiles.mesh(b, clay(b, 'turnberry', ['#b5563c', '#c0634a', '#a94c34', '#c97357', '#b25a42']));
  trim.mesh(b, std(b, { color: CREAM, roughness: 0.85 }));
  yield 'turnberry gate';
  // the white wall along Paradise Road with its posts, the name at the way in
  const green: number[] = [];
  for (const [z0, z1] of T.ROADSIDE.runs) {
    const n = Math.round((z1 - z0) / 8.6);
    const free = (z: number): boolean => !blocked(T.ROADSIDE.x, z, 1.2);
    for (let i = 0; i <= n; i++) {
      const z = z0 + ((z1 - z0) * i) / n;
      if (!free(z)) continue;
      const [x, y] = [T.ROADSIDE.x - O.x, z - O.z];
      k.plain.box(x, 1.15, y, 0.9, 2.3, 0.9, 0, 0xf3f0e8);
      k.plain.box(x, 2.4, y, 1.15, 0.2, 1.15, 0, 0xfbf9f2);
      k.lamp.box(x, 2.66, y, 0.34, 0.32, 0.34, 0, 0xffe9bc);
      b.collider(x - 0.45, x + 0.45, y - 0.45, y + 0.45, 0, 2.5, false);
      const next = z0 + ((z1 - z0) * (i + 1)) / n;
      if (i < n && free(next) && free((z + next) / 2)) lowWall(b, k.plain, [[x, y + 0.45], [x, next - O.z - 0.45]], 0.3, () => 1.7, 0xf0ece2);
      green.push(i % 2 ? LEAF : FAN, T.ROADSIDE.x - 4.6, z + 3, i % 2 ? 6.4 : 11.5);
      if (i % 2) green.push(HEDGE, T.ROADSIDE.x - 1.5, z + 4.3, 1.1);
    }
  }
  for (const s of [-1, 1]) {
    const N = new Frame(T.ROADSIDE.x - O.x - 0.2, T.GATE.z - O.z - s * 17.4, Math.PI / 2);
    box(k.plain, N, -2.9, 2.9, 0, 2, -0.35, 0.35, 0xf3f0e8);
    box(k.plain, N, -3.1, 3.1, 2, 2.2, -0.5, 0.5, 0xfbf9f2);
    solid(b, N, -2.9, 2.9, -0.35, 0.35, 0, 2.2, false);
    raised(k, N, words('TURNBERRY PLACE', ROMAN_FONT, 4.9, 0.44), 0, 0.9, 0.36, 0.07, 0xffe9b8, 0x8c6a34);
  }
  yield 'turnberry wall';
  // palms round the pool, the fountains, the club's drive; cypresses behind the beds
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + 0.26; green.push(DATE, px + Math.cos(a) * (rx + 5.6), pz + Math.sin(a) * (rz + 5.8), 6.4); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) green.push(CYPRESS, px - 15 + i * 6, pz + s * (rz + 9.6), 5.2);
  for (const t of T.TOWERS) {
    for (let i = 0; i < 5; i++) { const a = (i * Math.PI) / 2.5 + 0.3; green.push(HEDGE, t.pond[0] + Math.cos(a) * 7, t.pond[1] + Math.sin(a) * 7, 0.8); }
    const p = T.at(t);
    const d = t.front ? T.DEEP : 0;
    const v = t.front ? 1 : -1;
    for (const s of [6, 11, 16, 21, 45, 50, 55, 60]) { const [x, z] = p(s, d + v * 4.2); green.push(s === 50 ? DATE : FAN, x, z, s === 50 ? 5.6 : 10 + (s % 3)); if (s % 2) green.push(SHRUB, ...p(s + 2.2, d + v * 2.4), 0.6); }
    for (const s of [8, 18, 28, 38, 48, 58]) { const [x, z] = p(s, d ? -4.4 : T.DEEP + 4.4); green.push(LEAF, x, z, 6 + (s % 3) * 0.5); }
  }
  for (const [x, z, h] of [[1534, -2511, 6.2], [1537, -2516, 6.4], [1537, -2506, 6], [1524, -2531, 6.4], [1524, -2537, 6], [1523, -2488, 6.2], [1523, -2481, 6.4], [1543, -2536, 6], [1543, -2486, 6]]) green.push(DATE, x, z, h);
  yield* plant(b, green, O, blocked, true);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear2, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: 'hero-turnberry', zone: 'Turnberry Place', origin: O, site: T.SITE, seenFrom: 900, paving: null, estimate: { vertices: 310000, geometryMB: 15, canvasMB: 24 },
    pieces: [...T.TOWERS.map(tower), club, (b) => grounds(b, (x, z, r) => clear2.blocks(x, z, r) || clear2.paved(x, z, 1))],
  });
}
