// The pavement before Paris: Mon Ami Gabi with its green iron corner and its red awning against the City Hall front; Alexxa's under the blue stripes with
// Beer Park on its roof, a stair up to it and the lift tower between; the long fountain in the middle of the drive; the Arc's stones and chains; and every
// figure of the fronts (heroParisFront.ts `statues`). From photographs of 2023 to 2025, places from the map (way/1424222077 to 1424222079).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/frontageCatalogs';
import '../world/monAmiGabi';
import { waters } from './heroCaesarsPorch.ts';
import type { Fountain } from './heroCaesarsPorch.ts';
import { fence, solid, solidRing } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { statues } from './heroParisFront.ts';
import { ARC } from './heroParisPlan.ts';
import { paint } from './heroLinqKit.ts';
import { picture, std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { Frame, IRON, PALE, STONE, Stone, box, column, dim, hangCell, sheetOf, wall } from './parisStone.ts';
import { PATIO, ROOF, STAIR, SITE, SPOTS } from './parisTerracePlan.ts';
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, fill, glass, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { PLANTING_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const O = { x: 20, z: 290 } as const;
const west = (x: number, z: number): Frame => new Frame(x - O.x, z - O.z, -Math.PI / 2);
const south = (x: number, z: number): Frame => new Frame(x - O.x, z - O.z, 0);
const north = (x: number, z: number): Frame => new Frame(x - O.x, z - O.z, Math.PI);

/** What the pieces share: the stone kit and its sheet, hedges, planks, clear glass, and who sits where. */
interface Works { s: Stone; hedge: Faces; planks: Faces; clear: Faces; folk: Stander[] }
const works = new WeakMap<DistrictBuilder, Works>();
function kit(b: DistrictBuilder): Works {
  let w = works.get(b);
  if (!w) works.set(b, (w = { s: new Stone(b), hedge: new Faces(), planks: new Faces(), clear: new Faces(), folk: [] }));
  return w;
}

// ---- small things

/** An umbrella of eight sails with its valance; `shut`: furled round its pole. */
function parasol(s: Stone, x: number, z: number, r: number, high: number, c: number, shut = false, y = 0): void {
  s.metal.post(x, z, 0.03, y, y + high + 0.06, 0x8a6a44, 6);
  s.trim.post(x, z, 0.24, y, y + 0.07, 0x2a2c2c, 10, 0.2);
  if (shut) {
    s.cloth.post(x, z, 0.2, y + high - 1.5, y + high - 1.1, c, 8, 0.15);
    s.cloth.post(x, z, 0.15, y + high - 1.1, y + high, dim(c, 0.92), 8, 0.03);
    return;
  }
  const at = (i: number, q: number, dy: number): P3 => [x + Math.cos((i * Math.PI) / 4 + 0.3) * q, y + high + dy, z + Math.sin((i * Math.PI) / 4 + 0.3) * q];
  for (let i = 0; i < 8; i++) {
    const k = dim(c, [1, 0.93, 0.86, 0.93][i % 4]);
    s.cloth.quad(at(i + 1, r, -0.42), at(i, r, -0.42), at(i, 0.16, 0), at(i + 1, 0.16, 0), k);
    s.cloth.quad(at(i + 1, r, -0.58), at(i, r, -0.58), at(i, r, -0.42), at(i + 1, r, -0.42), dim(k, 0.88));
  }
}

const CANE = 0xb98a52;
/** A round table with a cloth and two to four cane chairs; some have somebody on them, on the others Lou may sit. */
function table(b: DistrictBuilder, w: Works, x: number, z: number, turn: number, chairs: number, n: number, y = 0): void {
  const { s } = w;
  s.trim.post(x, z, 0.36, y + 0.7, y + 0.74, 0xf4f0e6, 14);
  s.trim.post(x, z, 0.035, y, y + 0.7, 0x23282a, 6);
  s.trim.post(x, z, 0.2, y, y + 0.05, 0x23282a, 8, 0.16);
  s.trim.post(x + 0.12, z + 0.06, 0.035, y + 0.74, y + 0.9, 0xdfe8ea, 6, 0.045);
  s.trim.post(x - 0.13, z - 0.1, 0.1, y + 0.74, y + 0.76, 0xffffff, 10, 0.12);
  s.trim.post(x - 0.13, z - 0.1, 0.055, y + 0.76, y + 0.8, [0xb5602c, 0x6f8f3a, 0xc8a24a][n % 3], 7, 0.03);
  b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, y, y + 0.74, true);
  for (let i = 0; i < chairs; i++) {
    const a = turn + (i * Math.PI * 2) / chairs;
    const [cx, cz] = [x + Math.sin(a) * 0.72, z + Math.cos(a) * 0.72];
    const F = new Frame(cx, cz, a + Math.PI);
    box(s.trim, F, -0.21, 0.21, y + 0.42, y + 0.46, -0.21, 0.21, CANE);
    box(s.trim, F, -0.2, 0.2, y + 0.58, y + 0.92, -0.24, -0.205, CANE);
    box(s.trim, F, -0.2, 0.2, y + 0.68, y + 0.75, -0.246, -0.2, 0xa8262c);
    for (const [u, v, h] of [[-0.19, -0.21, 0.92], [0.19, -0.21, 0.92], [-0.19, 0.19, 0.42], [0.19, 0.19, 0.42]]) box(s.trim, F, u - 0.015, u + 0.015, y, y + h, v - 0.015, v + 0.015, dim(CANE, 0.75), false);
    if ((n * 3 + i * 2) % 5 < 3) w.folk.push({ x: cx, y: y + 0.02, z: cz, yaw: F.yaw, pose: 'sit' });
    else b.seat({ kind: 'chair', x: cx, y, z: cz, h: 0.46, yaw: F.yaw, furniture: true });
  }
}

/** A green iron post with three lanterns. */
function lamp(b: DistrictBuilder, s: Stone, wx: number, wz: number, road: Lanes): void {
  if (road.blocks(wx, wz, 0.4)) return;
  const [x, z] = [wx - O.x, wz - O.z];
  const M = s.metal;
  M.post(x, z, 0.2, 0, 0.5, IRON, 8, 0.15);
  M.post(x, z, 0.1, 0.5, 1, IRON, 8, 0.06);
  M.post(x, z, 0.055, 1, 3.5, IRON, 8, 0.045);
  const light = (px: number, py: number, pz: number) => {
    M.post(px, pz, 0.05, py - 0.08, py, IRON, 6, 0.09);
    s.lamp.post(px, pz, 0.085, py, py + 0.3, 0xffecc4, 6, 0.14);
    M.post(px, pz, 0.17, py + 0.3, py + 0.44, IRON, 6, 0.02);
  };
  light(x, 3.5, z);
  for (const q of [-1, 1]) {
    M.bar([x, 2.95, z], [x, 3.05, z + q * 0.45], 0.045, IRON);
    M.bar([x, 3.05, z + q * 0.45], [x, 3.2, z + q * 0.5], 0.045, IRON);
    light(x, 3.2, z + q * 0.5);
  }
  b.collider(x - 0.16, x + 0.16, z - 0.16, z + 0.16, 0, 3.6, true);
}

/** The edge of a patio: a clipped hedge outside, an iron railing on it. */
function edge(b: DistrictBuilder, w: Works, line: readonly P2[], tall: number): void {
  for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const F = new Frame(a[0], a[1], Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    box(w.hedge, F, -0.02, l + 0.02, 0, tall * 0.8, -0.24, 0.24, 0xffffff, false);
    box(w.hedge, F, 0.02, l - 0.02, tall * 0.8, tall, -0.19, 0.19, 0xf4ffe8, false);
    solid(b, F, 0, l, -0.24, 0.24, 0, 1.15);
  }
  const y = tall - 0.05;
  fence(b, w.s.metal, line, { h: 1.2 - y, y, gap: 0.15, bar: 0.018, c: IRON, span: 2.2, solid: false });
}

/** A striped or plain cloth that slopes out from a wall, with its valance. */
function awning(f: Faces, F: Frame, u0: number, u1: number, y0: number, v0: number, y1: number, v1: number, c: number, drop = 0.28): void {
  const n = Math.max(1, Math.round((u1 - u0) / 1.1));
  for (let i = 0; i < n; i++) {
    const [a, d] = [u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n];
    sheetOf(f, F, [a, y1, v1], [d, y1, v1], [d, y0, v0], [a, y0, v0], i % 2 ? c : dim(c, 0.95));
    if (drop) sheetOf(f, F, [a, y1 - drop, v1], [d, y1 - drop, v1], [d, y1, v1], [a, y1, v1], dim(c, i % 2 ? 0.9 : 0.84));
  }
  for (const u of [u0, u1]) f.tri(F.p(u, y0, v0), F.p(u, y1, v0), F.p(u, y1, v1), dim(c, 0.8));
}

/** Words on a coloured band. */
const band = (ground: string, ink: string, words: readonly string[], font: string, size = 0.5): Paint => (g, w, h, dark) => {
  fill(g, ground, 0, 0, w, h);
  if (dark) fill(g, 'rgba(0,0,0,0.35)', 0, 0, w, h);
  words.forEach((t, i) => type(g, t, ((i + 0.5) * w) / words.length, h * 0.5, (w / words.length) * 0.8, h * size, { font, color: ink }));
};

// ---- Mon Ami Gabi

function* gabi(b: DistrictBuilder): Generator<string> {
  const w = kit(b);
  const { s } = w;
  const P = PATIO.gabi;
  // the terrace's own paving
  w.planks.flat([[P.x0, P.z0], [P.x1, P.z0], [P.x1, P.z1], [P.x0, P.z1]].map(([x, z]) => [x - O.x, z - O.z] as const), 0.02, true, 0xb9a083, 1);
  // the long front: dark green joinery, tables behind the glass, a flat roof back to the stone
  const F = west(P.x1, P.z0 + 9.5);
  const l = P.z1 - P.z0 - 9.5;
  const bays = 6;
  for (let i = 0; i < bays; i++) {
    const [u0, u1] = [(i * l) / bays, ((i + 1) * l) / bays];
    const wide = u1 - u0 - 0.36;
    hangCell(s.art, s.art.cell(wide * 40, 3.3 * 40, glass({ goods: i === 2 ? 'counter' : 'tables', metres: wide, tall: 3.3, ...(i % 3 === 1 ? { door: 0.5 } : {}), frame: '#1f4a3a', room: '#ffd48a', paint: ['#7a1f24', '#c9a24a', '#e8dcc0'] })), F, (u0 + u1) / 2, 0.05, wide, 3.3, 0.06);
    box(s.metal, F, u0 - 0.18, u0 + 0.18, 0, 3.9, -0.1, 0.22, 0x2f5f4c, false);
  }
  box(s.metal, F, l - 0.18, l + 0.18, 0, 3.9, -0.1, 0.22, 0x2f5f4c, false);
  box(s.metal, F, 0, l, 3.4, 3.95, -0.1, 0.16, 0x2f5f4c);
  box(s.trim, F, -0.1, l + 0.1, 3.95, 4.9, -3.6, 0.1, 0x5c5046);
  wall(s.ashlar, F, l, 0, l, -3.5, 0, 4.9, STONE);
  solid(b, F, 0, l, -3.6, 0.1, 0, 4.9);
  // the red awning and the long red board with what the kitchen cooks
  awning(s.cloth, F, 0, l, 5, 0.1, 4.45, 2.5, 0xb01f2c, 0);
  const says = ['POISSON', 'FRUITS DE MER', 'PLAT DU JOUR', 'MON AMI GABI', 'VINS', 'ENTRÉES', 'FRITES'];
  hangCell(s.art, s.art.cell(1000, 1000 * (0.72 / l), band('#b01f2c', '#f2dcae', says, "bold 100px 'Bodoni MT', Georgia, serif", 0.66)), F, l / 2, 3.78, l, 0.72, 2.52);
  for (let i = 0; i < Math.round(l / 0.4); i++) {
    const u = (i + 0.5) * 0.4;
    s.cloth.tri(F.p(u - 0.2, 3.8, 2.5), F.p(u, 3.62, 2.5), F.p(u + 0.2, 3.8, 2.5), 0x98192a);
  }
  for (let i = 0; i <= bays; i++) s.metal.bar(F.p((i * l) / bays, 3.6, 0.1), F.p((i * l) / bays, 4.4, 2.4), 0.05, IRON);
  // heaters that hang under the cloth
  for (let i = 0; i < bays; i++) {
    const [hx, , hz] = F.p(((i + 0.5) * l) / bays, 0, 1.6);
    s.metal.post(hx, hz, 0.34, 3.45, 3.55, 0x9aa0a0, 10, 0.08);
    s.lamp.post(hx, hz, 0.12, 3.36, 3.45, 0xff9a4a, 8, 0.14);
  }
  yield 'gabi front';

  // the iron corner: a glazed room of green posts under a wavy crest
  const G = west(P.x1 - 7.4, P.z0);
  const [gw, gd, gh] = [9, 7.4, 4.5];
  const sides: [Frame, number][] = [[G, gw], [G.turn(gw, 0, 1), 3], [G.turn(0, -gd, 3), gd]];
  for (const [Q, len] of sides) {
    const n = Math.max(1, Math.round(len / 3));
    for (let i = 0; i <= n; i++) {
      const [px, pz] = Q.g((i * len) / n, 0);
      s.metal.post(px, pz, 0.26, 0, 0.6, IRON, 8, 0.2);
      s.metal.post(px, pz, 0.15, 0.6, gh - 0.5, IRON, 8, 0.12);
      s.metal.post(px, pz, 0.13, gh - 0.5, gh, IRON, 8, 0.32);
    }
    // the crest: a swag between every two posts, a shell over it
    for (let i = 0; i < n; i++) {
      const [a, c] = [(i * len) / n, ((i + 1) * len) / n];
      const k = 8;
      for (let j = 0; j < k; j++) {
        const [t, q] = [j / k, (j + 1) / k];
        const up = (r: number): number => gh + 0.55 + 0.3 * Math.sin(r * Math.PI);
        const down = (r: number): number => gh - 0.05 - 0.22 * Math.abs(Math.cos(r * Math.PI));
        for (const v of [0.12, -0.12]) {
          const e: [P3, P3, P3, P3] = [[a + (c - a) * t, down(t), v], [a + (c - a) * q, down(q), v], [a + (c - a) * q, up(q), v], [a + (c - a) * t, up(t), v]];
          if (v > 0) sheetOf(s.metal, Q, ...e, j % 2 ? IRON : dim(IRON, 1.08));
          else sheetOf(s.metal, Q, e[1], e[0], e[3], e[2], IRON);
        }
        sheetOf(s.metal, Q, [a + (c - a) * t, up(t), 0.12], [a + (c - a) * q, up(q), 0.12], [a + (c - a) * q, up(q), -0.12], [a + (c - a) * t, up(t), -0.12], dim(IRON, 1.15));
      }
      const [sx, , sz] = Q.p((a + c) / 2, 0, 0.16);
      s.metal.post(sx, sz, 0.05, gh + 0.42, gh + 0.98, 0x7fb59f, 7, 0.24);
      // glass between the posts, a painted board in each
      const wide = (c - a) / 2;
      sheetOf(w.clear, Q, [a, 0.7, 0], [c, 0.7, 0], [c, gh - 0.2, 0], [a, gh - 0.2, 0], 0xa8c8c0);
      for (const y of [0.7, 2.7]) s.metal.bar(Q.p(a, y, 0), Q.p(c, y, 0), 0.07, IRON);
      s.metal.bar(Q.p(a + wide, 0.7, 0), Q.p(a + wide, gh - 0.2, 0), 0.06, IRON);
      box(s.metal, Q, a, c, 0, 0.7, -0.06, 0.06, dim(IRON, 0.82), false);
      hangCell(s.art, s.art.cell(140, 34, band('#f6f2e6', '#2a2a2a', ['MON AMI GABI'], NARROW, 0.6)), Q, a + wide * 0.5, 2.3, 1.2, 0.3, 0.05);
    }
  }
  box(s.metal, G, 0, gw, gh + 0.1, gh + 0.35, -gd, 0, 0x54685e);
  solid(b, G, 0, gw, -0.12, 0.12, 0, gh);
  solid(b, G, -0.12, 0.12, -gd, 0, 0, gh);
  solid(b, G, gw - 0.12, gw + 0.12, -3, 0, 0, gh);
  for (const [i, [u, v]] of ([[2, -1.7], [4.6, -1.6], [7.1, -1.7], [2.2, -4.4], [5, -4.6]] as const).entries()) {
    const [tx, tz] = G.g(u, v);
    table(b, w, tx, tz, i * 0.9, 2, i + 1);
    s.lamp.post(tx, tz, 0.1, 3.1, 3.3, 0xffdca0, 8, 0.16);
    s.metal.bar([tx, 3.3, tz], [tx, gh + 0.1, tz], 0.02, 0x2a2c2c);
  }
  yield 'gabi corner';

  // the terrace: two rows of tables, red umbrellas open and furled, hedge and railing to the pavement
  const x0 = P.x0 - O.x;
  const z = (v: number): number => v - O.z;
  const gate = SPOTS.gabi.z;
  edge(b, w, [[x0, z(P.z1)], [x0, z(gate + 1.1)]].map(([x, q]) => [x, q] as const), 0.75);
  edge(b, w, [[x0, z(gate - 1.1)], [x0, z(P.z0)]].map(([x, q]) => [x, q] as const), 0.75);
  edge(b, w, [[P.x1 - O.x, z(P.z1)], [x0, z(P.z1)]].map(([x, q]) => [x, q] as const), 0.75);
  let n = 0;
  for (let q = P.z0 + 1.6; q < P.z1 - 1; q += 2.5) for (const [row, x] of [6.6, 9.3].entries()) {
    n++;
    if (row && q < P.z0 + 10.4) continue; // (the iron corner stands there)
    if (Math.abs(q - gate) < 1.3) continue;
    table(b, w, x - O.x, z(q), n * 0.8, n % 3 ? 2 : 4, n);
    if (n % 4 === 1 || n % 4 === 2) parasol(s, x - O.x + 0.55, z(q + 1.25), 1.55, 2.75, 0xc01f2e, n % 8 === 2);
  }
  // the stand with the menu, somebody at it, a sign on the hedge
  const H = west(SPOTS.gabi.x + 0.9, gate - 0.9);
  box(s.metal, H, -0.35, 0.35, 0, 1.12, -0.24, 0.24, 0x2f5f4c);
  hangCell(s.art, s.art.cell(180, 90, band('#f6f2e6', '#7a1f24', ['MON AMI GABI'], SERIF, 0.4)), west(P.x0, P.z0 + 4.6), 0, 0.5, 1.7, 0.6, 0.27);
  const [hx, hz] = H.g(0, -0.7);
  w.folk.push({ x: hx, y: 0.02, z: hz, yaw: H.yaw, pose: 'free' });
  solid(b, H, -0.35, 0.35, -0.24, 0.24, 0, 1.12);
  yield 'gabi terrace';
}

// ---- Alexxa's, and Beer Park over it

const BLUE = '#1f56c4';
const stripes = (big: string, small: readonly string[]): Paint => (g, w, h, dark) => {
  const n = Math.round(w / 17);
  for (let i = 0; i < n; i++) fill(g, i % 2 ? '#14306e' : BLUE, (i * w) / n, 0, w / n + 1, h);
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? 'rgba(0,0,10,0.05)' : 'rgba(255,255,255,0.12)');
  s.addColorStop(1, dark ? 'rgba(0,0,10,0.5)' : 'rgba(0,0,20,0.18)');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  if (big) type(g, big, w * 0.52, h * 0.42, Math.min(w * 0.5, h * 2.2), h * 0.44, { font: SCRIPT, color: '#ffcf4a', edge: '#0c1c44', edgeW: 0.05 });
  small.forEach((t, i) => type(g, t, ((i + 0.5) * w) / small.length, h * 0.9, (w / small.length) * 0.72, h * 0.085, { font: SANS, color: '#ffd873' }));
};

function* alexxas(b: DistrictBuilder): Generator<string> {
  const w = kit(b);
  const { s } = w;
  const { x0, x1, z0, z1, y: Y } = ROOF;
  const F = west(x0, z0);
  const l = z1 - z0;
  const [t0, t1] = ROOF.lift; // along the front: the lift tower
  const parts: { u0: number; u1: number; big: string; small: string[]; room: string; goods: 'tables' | 'counter' | 'shelves' }[] = [
    { u0: 0, u1: 17.4, big: 'Alexxa’s', small: ['PRIVATE DINING', 'STEAKS', 'PIZZA & WINE', 'BRUNCH', 'PATIO DINING'], room: '#ffcf8a', goods: 'tables' },
    { u0: 17.4, u1: t0, big: '', small: [], room: '#ffd9a0', goods: 'shelves' },
    { u0: t1, u1: l, big: 'Alexxa’s', small: ['HANDCRAFTED COCKTAILS', 'PATIO DINING'], room: '#ffcf8a', goods: 'counter' },
  ];
  // the house itself: stone at its sides, a white gutter, a deck of planks
  wall(s.ashlar, north(x1, z0), 0, 0, x1 - x0, 0, 0, Y - 0.35, STONE);
  wall(s.ashlar, south(x0, z1), 0, 0, x1 - x0, 0, 0, Y - 0.35, STONE);
  for (const Q of [F, north(x1, z0), south(x0, z1)]) {
    const len = Q === F ? l : x1 - x0;
    box(s.trim, Q, -0.35, len + 0.35, Y - 0.4, Y, -0.4, 0.35, 0xf0ebe0);
  }
  w.planks.flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x - O.x, z - O.z] as const), Y, true, 0x9a7650, 1);
  solid(b, F, 0, l, -(x1 - x0), 0, 0, Y, false);
  for (const p of parts) {
    const wide = p.u1 - p.u0;
    const n = Math.max(1, Math.round(wide / 4.4));
    for (let i = 0; i < n; i++) {
      const [a, c] = [p.u0 + (i * wide) / n, p.u0 + ((i + 1) * wide) / n];
      hangCell(s.art, s.art.cell((c - a - 0.5) * 40, 3.2 * 40, glass({ goods: p.goods, metres: c - a - 0.5, tall: 3.2, ...(i === Math.floor(n / 2) ? { door: 0.5 } : {}), frame: '#4a3a26', room: p.room, paint: ['#c8742a', '#e0b050', '#7a4a2a'] })), F, (a + c) / 2, 0.05, c - a - 0.5, 3.2, 0.04);
      column(s.trim, F, a + 0.1, 0.12, 0, 3.4, 0.24, 0xe6dcc6);
    }
    box(s.trim, F, p.u0, p.u1, 3.35, 3.6, -0.1, 0.3, 0xe6dcc6);
    if (!p.big) {
      // the chocolate shop: a dark board with its four letters
      box(s.trim, F, p.u0 + 0.1, p.u1 - 0.1, 3.6, Y - 0.4, -0.1, 0.5, 0x241a14);
      hangCell(s.art, s.art.cell(220, 100, band('#241a14', '#e8c888', ['HEXX'], HEAVY, 0.62)), F, (p.u0 + p.u1) / 2, 4.1, wide - 0.6, 1.5, 0.53);
      awning(s.cloth, F, p.u0 + 0.1, p.u1 - 0.1, 3.55, 0.4, 3.1, 1.7, 0x5a3a24);
      continue;
    }
    // the blue stripes: a sail that leans out over the glass, lamps on goosenecks, the yellow awning under it
    const cell = s.art.cell(Math.min(1000, wide * 56), 2.75 * 56, stripes(p.big, p.small));
    s.art.quad(cell, F.p(p.u0, Y - 0.38, 0.42), F.p(p.u1, Y - 0.38, 0.42), F.p(p.u1, 3.5, 1.05), F.p(p.u0, 3.5, 1.05));
    for (const u of [p.u0, p.u1]) {
      s.cloth.tri(F.p(u, Y - 0.38, 0.42), F.p(u, 3.5, 0.1), F.p(u, 3.5, 1.05), 0x14306e);
      s.cloth.tri(F.p(u, Y - 0.38, 0.42), F.p(u, Y - 0.38, 0.05), F.p(u, 3.5, 0.1), 0x14306e);
    }
    awning(s.cloth, F, p.u0 + 0.2, p.u1 - 0.2, 3.5, 0.95, 2.95, 3.1, 0xf2be2e);
    for (let i = 0; i < Math.round(wide / 3.2); i++) {
      const u = p.u0 + ((i + 0.5) * wide) / Math.round(wide / 3.2);
      s.metal.bar(F.p(u, Y - 0.1, 0.3), F.p(u, Y + 0.05, 1.15), 0.05, 0xe8e4da);
      const [lx, , lz] = F.p(u, 0, 1.2);
      s.metal.post(lx, lz, 0.2, Y - 0.22, Y + 0.02, 0xf4f0e6, 8, 0.05);
      s.lamp.post(lx, lz, 0.13, Y - 0.25, Y - 0.21, 0xfff0cc, 8);
    }
  }
  // the stripes turn the corner to the north
  const N = north(x1, z0);
  const turn = s.art.cell(8.4 * 56, 2.75 * 56, stripes('', ['ITALIAN', 'STEAKS']));
  s.art.quad(turn, N.p(x1 - x0 - 8.4, Y - 0.38, 0.4), N.p(x1 - x0, Y - 0.38, 0.4), N.p(x1 - x0, 3.5, 0.95), N.p(x1 - x0 - 8.4, 3.5, 0.95));
  awning(s.cloth, N, x1 - x0 - 8.2, x1 - x0, 3.5, 0.9, 2.95, 2.4, 0xf2be2e);
  for (const u of [4.8, 9]) hangCell(s.art, s.art.cell(3.4 * 40, 3 * 40, glass({ goods: 'tables', metres: 3.4, tall: 3, frame: '#4a3a26', room: '#ffcf8a' })), N, u + 0.4, 0.05, 3.4, 3, 0.04);
  yield 'alexxas front';

  // the lift tower: bronze frames round arched panes, a lead roof in three slopes, the blade with the roof's name
  const T = west(x0 - 0.8, z0 + t0);
  const [tw, td, th] = [t1 - t0, 5.6, 13];
  const BRONZE = 0x6a5442;
  const pane = s.art.cell(170, 400, (g, cw, ch, dark) => {
    fill(g, '#5a4636', 0, 0, cw, ch);
    const light = g.createLinearGradient(0, 0, cw, ch);
    light.addColorStop(0, dark ? '#ffdc9c' : '#a9c0c4');
    light.addColorStop(1, dark ? '#b8803c' : '#4f676e');
    g.fillStyle = light;
    const r = cw * 0.42;
    g.beginPath();
    g.moveTo(cw * 0.08, ch);
    g.lineTo(cw * 0.08, ch * 0.05 + r);
    g.arc(cw / 2, ch * 0.05 + r, r, Math.PI, 0);
    g.lineTo(cw * 0.92, ch);
    g.fill();
    g.fillStyle = '#5a4636';
    for (const x of [0.3, 0.5, 0.7]) g.fillRect(cw * x - 3, 0, 6, ch);
    for (let y = 0.24; y < 1; y += 0.19) g.fillRect(0, ch * y, cw, 6);
  });
  for (const [Q, len] of [[T, tw], [T.turn(tw, 0, 1), td], [T.turn(tw, -td, 2), tw], [T.turn(0, -td, 3), td]] as const) {
    wall(s.metal, Q, 0, 0, len, 0, 0, th, BRONZE);
    for (const u of [0.25, len - 0.25]) box(s.metal, Q, u - 0.3, u + 0.3, 0, th, -0.1, 0.16, dim(BRONZE, 1.12), false);
    for (const [y, h] of [[0.3, 5.4], [7, 5.4]]) hangCell(s.art, pane, Q, len / 2, y, len - 1.2, h, 0.05);
    for (const y of [6, th - 0.5]) box(s.metal, Q, -0.2, len + 0.2, y, y + 0.55, -0.1, 0.34, dim(BRONZE, 1.2));
  }
  let [ya, inA] = [th, -0.35];
  for (const [up, lean] of [[1.1, 0.35], [0.85, 0.85], [0.35, 1.1]]) {
    const q = inA + lean;
    const at = (d: number, y: number): P3[] => [T.p(d, y, -d), T.p(tw - d, y, -d), T.p(tw - d, y, d - td), T.p(d, y, d - td)];
    const [lo, hi] = [at(inA, ya), at(q, ya + up)];
    for (let i = 0; i < 4; i++) s.metal.quad(lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i], [0x7d7268, 0x74695f][i % 2], 0, 0, 0, 0);
    [ya, inA] = [ya + up, q];
  }
  s.metal.quad(T.p(inA, ya, -inA), T.p(tw - inA, ya, -inA), T.p(tw - inA, ya, inA - td), T.p(inA, ya, inA - td), 0x7d7268, 0, 0, 0, 0);
  solid(b, T, 0, tw, -td, 0, 0, th);
  const blade = s.art.cell(180, 230, (g, cw, ch) => {
    fill(g, '#16181c', 0, 0, cw, ch);
    fill(g, '#c9ccd0', 0, 0, cw, 5);
    fill(g, '#c9ccd0', 0, ch - 5, cw, 5);
    type(g, 'BEER', cw / 2, ch * 0.24, cw * 0.8, ch * 0.26, { font: HEAVY });
    type(g, 'PARK', cw / 2, ch * 0.5, cw * 0.8, ch * 0.26, { font: HEAVY });
    type(g, 'ROOFTOP', cw / 2, ch * 0.72, cw * 0.7, ch * 0.09, { color: '#ffb52e' });
    type(g, 'BAR & GRILL', cw / 2, ch * 0.85, cw * 0.7, ch * 0.09, { color: '#ffb52e' });
  });
  box(s.metal, T, 0.2, 0.55, 8.1, 11.3, 0.3, 2.7, 0x16181c);
  hangCell(s.art, blade, T.turn(0.2, 1.5, 3), 0, 8.15, 2.35, 3.1, 0.03);
  hangCell(s.art, blade, T.turn(0.55, 1.5, 1), 0, 8.15, 2.35, 3.1, 0.03);
  // its door, with a stand before it
  box(s.metal, T, tw / 2 - 1.1, tw / 2 + 1.1, 2.55, 2.8, 0, 0.5, 0x16181c);
  hangCell(s.art, s.art.cell(180, 26, band('#16181c', '#ffb52e', ['LIFT TO THE ROOF'], SANS, 0.6)), T, tw / 2, 2.56, 1.9, 0.24, 0.52);
  yield 'beer park lift';

  // the stair up along the Opera's front, between two parapets, to a landing at the deck
  const { x0: sx, x1: ex, z0: s0, z1: s1, steps } = STAIR;
  const S = south(sx, s0);
  const run = (ex - sx) / steps;
  const rise = Y / steps;
  const deep = s1 - s0;
  for (let i = 0; i < steps; i++) {
    const [u0, u1, top] = [i * run, (i + 1) * run, (i + 1) * rise];
    sheetOf(s.trim, S, [u0, top, deep], [u1, top, deep], [u1, top, 0], [u0, top, 0], dim(PALE, i % 2 ? 1 : 0.96));
    s.trim.quad(S.p(u0, top - rise, 0), S.p(u0, top - rise, deep), S.p(u0, top, deep), S.p(u0, top, 0), dim(PALE, 0.8), 0, 0, 0, 0);
    solid(b, S, u0, u1, 0, deep, 0, top, false);
    solid(b, S, u0, u1, deep, deep + 0.24, 0, top + 0.95);
  }
  const all = ex - sx;
  const land = STAIR.landing - ex;
  const rail = (v: number): void => {
    const pts: P2[] = [[0, 0], [all + land, 0], [all + land, Y + 1], [all, Y + 1], [0, 1.1]];
    const [a, d] = [pts.map(([u, y]) => S.p(u, y, v + 0.24)), pts.map(([u, y]) => S.p(u, y, v))];
    for (let i = 1; i < 4; i++) {
      s.trim.tri(a[0], a[i], a[i + 1], STONE);
      s.trim.tri(d[0], d[i + 1], d[i], STONE);
    }
    s.trim.quad(a[4], a[3], d[3], d[4], PALE, 0, 0, 0, 0);
    s.trim.quad(a[3], a[2], d[2], d[3], PALE, 0, 0, 0, 0);
    s.trim.quad(d[0], a[0], a[4], d[4], STONE, 0, 0, 0, 0);
    s.metal.bar(S.p(0, 1.2, v + 0.12), S.p(all, Y + 1.1, v + 0.12), 0.07, IRON);
  };
  rail(deep);
  box(s.trim, S, all, all + land, 0, Y, 0, deep, PALE);
  solid(b, S, all, all + land, 0, deep, 0, Y, false);
  solid(b, S, all, all + land, deep, deep + 0.24, 0, Y + 1);
  solid(b, S, all + land - 0.14, all + land, 0, deep, Y, Y + 1);
  box(s.trim, S, all + land - 0.14, all + land, Y, Y + 1, 0, deep, STONE);
  hangCell(s.art, s.art.cell(230, 60, band('#7a1618', '#ffffff', ['BEER PARK  ↑'], HEAVY, 0.62)), west(sx, s0), deep / 2, 2.55, deep, 0.58, 0.06);
  for (const v of [0.08, deep + 0.12]) {
    const [px, pz] = S.g(0, v);
    s.metal.post(px, pz, 0.05, 0, 3.15, 0x2a2c2c, 6);
  }
  yield 'beer park stair';
}

function* beerPark(b: DistrictBuilder): Generator<string> {
  const w = kit(b);
  const { s } = w;
  const { x0, x1, z0, z1, y: Y } = ROOF;
  const F = west(x0, z0);
  const l = z1 - z0;
  const [t0, t1] = ROOF.lift;
  // a glass rail along the street and at both ends, open where the stair comes up
  const guard = (Q: Frame, u0: number, u1: number): void => {
    sheetOf(w.clear, Q, [u0, Y, -0.12], [u1, Y, -0.12], [u1, Y + 1.05, -0.12], [u0, Y + 1.05, -0.12], 0xb8d0d0);
    s.metal.bar(Q.p(u0, Y + 1.08, -0.12), Q.p(u1, Y + 1.08, -0.12), 0.06, 0xb9bdc0);
    for (let i = 0; i <= Math.round((u1 - u0) / 2); i++) { const [px, pz] = Q.g(u0 + (i * (u1 - u0)) / Math.round((u1 - u0) / 2), -0.12); s.metal.post(px, pz, 0.03, Y, Y + 1.08, 0xb9bdc0, 6); }
    solid(b, Q, u0, u1, -0.2, -0.04, Y, Y + 1.1);
  };
  guard(F, 0, t0);
  guard(F, t1, l);
  guard(north(x1, z0), 0, x1 - x0);
  guard(south(x0, z1), 0, STAIR.x1 - x0);
  // the wall with the big red name
  const W = west(20.6, z0 + 0.8);
  box(s.ashlar, W, 0, 8.6, Y, Y + 3.9, -0.4, 0, STONE);
  box(s.trim, W, -0.15, 8.75, Y + 3.9, Y + 4.25, -0.5, 0.15, PALE);
  hangCell(s.art, s.art.cell(500, 105, (g, cw, ch) => { g.clearRect(0, 0, cw, ch); type(g, 'BEER PARK', cw / 2, ch / 2, cw * 0.98, ch * 0.8, { font: HEAVY, color: '#e01c2a', edge: '#7a0c14', edgeW: 0.05 }); }), W, 4.3, Y + 2, 7.6, 1.6, 0.05);
  solid(b, W, 0, 8.6, -0.4, 0, Y, Y + 3.9);
  // the bar under the white sails, with its taps and screens
  const B = west(19.6, 304);
  const RED = 0xa81c20;
  box(s.trim, B, 0, 8.4, Y, Y + 1.05, -0.35, 0.35, 0x6a4628);
  box(s.trim, B, -0.1, 8.5, Y + 1.05, Y + 1.12, -0.42, 0.42, 0x2a2420);
  box(s.trim, B, 0, 8.4, Y + 0.12, Y + 0.95, 0.35, 0.38, RED);
  solid(b, B, 0, 8.4, -0.35, 0.38, Y, Y + 1.12);
  box(s.trim, B, 0, 8.4, Y, Y + 2.6, -2, -1.8, 0x3a2a20);
  solid(b, B, 0, 8.4, -2, -1.8, Y, Y + 2.6);
  for (let i = 0; i < 20; i++) {
    const [px, , pz] = B.p(0.5 + i * 0.39, 0, -1.62);
    s.trim.post(px, pz, 0.05, Y + 1.5 + (i % 2) * 0.42, Y + 1.74 + (i % 2) * 0.42, [0x3a6a2a, 0x8a4a1c, 0xc8a24a, 0x2a4a7a][i % 4], 6, 0.03);
  }
  for (const y of [1.46, 1.88]) box(s.trim, B, 0.2, 8.2, Y + y, Y + y + 0.04, -1.8, -1.5, 0x8a6a44);
  for (let i = 0; i < 12; i++) {
    const [px, , pz] = B.p(1.4 + i * 0.5, 0, -0.1);
    s.metal.post(px, pz, 0.025, Y + 1.12, Y + 1.4, 0xb9bdc0, 6);
    s.trim.post(px, pz, 0.035, Y + 1.4, Y + 1.62, [RED, 0xf0c040, 0x2a4a7a, 0xe8e4d8][i % 4], 6, 0.045);
  }
  const game = s.art.cell(150, 84, (g, cw, ch) => {
    fill(g, '#2f7a34', 0, 0, cw, ch);
    for (let i = 0; i < 9; i++) fill(g, 'rgba(255,255,255,0.75)', (i + 0.5) * (cw / 9), 0, 1.6, ch);
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#c8202a' : '#f2f2f2'; g.beginPath(); g.arc(cw * (0.3 + ((i * 7) % 11) * 0.035), ch * (0.14 + ((i * 5) % 9) * 0.085), 3, 0, 7); g.fill(); }
    fill(g, '#101418', 0, ch * 0.86, cw, ch * 0.14);
    type(g, 'LV 21   KC 17   4TH', cw / 2, ch * 0.93, cw * 0.8, ch * 0.1);
  });
  for (const u of [1.6, 4.2, 6.8]) {
    box(s.trim, B, u - 0.8, u + 0.8, Y + 2.2, Y + 3.1, -1.78, -1.7, 0x101216);
    hangCell(s.art, game, B, u, Y + 2.24, 1.5, 0.84, -1.68);
  }
  for (const u of [2.4, 5.8]) { const [px, pz] = B.g(u, -1.05); w.folk.push({ x: px, y: Y, z: pz, yaw: B.yaw, pose: 'free' }); }
  for (let i = 0; i < 6; i++) {
    const [px, pz] = B.g(0.9 + i * 1.3, 0.95);
    s.trim.post(px, pz, 0.2, Y + 0.7, Y + 0.76, RED, 10);
    s.metal.post(px, pz, 0.03, Y, Y + 0.7, 0xb9bdc0, 6);
    if (i === 2 || i === 3) continue; // (room to order)
    b.seat({ kind: 'stool', x: px, y: Y, z: pz, h: 0.76, yaw: B.yaw + Math.PI, furniture: true });
  }
  yield 'beer park bar';
  // the sails on their steel frame
  const sail = { x0: 11.6, x1: 20.4, z0: 303, z1: 313.6, y: Y + 3.7 };
  const at = (x: number, z: number, dy: number): P3 => [x - O.x, sail.y + dy, z - O.z];
  const n = 5;
  const step = (sail.z1 - sail.z0) / n;
  for (let i = 0; i <= n; i++) {
    const q = sail.z0 + i * step;
    s.metal.bar(at(sail.x0, q, 0), at((sail.x0 + sail.x1) / 2, q, 0.7), 0.1, 0xd8dada);
    s.metal.bar(at((sail.x0 + sail.x1) / 2, q, 0.7), at(sail.x1, q, 0), 0.1, 0xd8dada);
    if (i % 2 === 0 || i === n) for (const x of [sail.x0, sail.x1]) {
      s.metal.post(x - O.x, q - O.z, 0.07, Y, sail.y, 0xd8dada, 8);
      b.collider(x - O.x - 0.1, x - O.x + 0.1, q - O.z - 0.1, q - O.z + 0.1, Y, sail.y, true);
    }
    if (i === n) break;
    const mid = (sail.x0 + sail.x1) / 2;
    for (const [xa, xb, ya, yb] of [[sail.x0, mid, 0, 0.7], [mid, sail.x1, 0.7, 0]]) for (const [za, zb, d0, d1] of [[q, q + step / 2, 0.1, -0.2], [q + step / 2, q + step, -0.2, 0.1]]) {
      s.cloth.quad(at(xa, zb, ya + d1), at(xb, zb, yb + d1), at(xb, za, yb + d0), at(xa, za, ya + d0), 0xf6f4ee);
    }
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) {
    const t = j / 11;
    const [px, py, pz] = at(sail.x0 + 1.2 + i * 2.2, sail.z0 + t * (sail.z1 - sail.z0), -0.5 - 0.35 * Math.sin(t * Math.PI));
    s.lamp.box(px, py, pz, 0.09, 0.12, 0.09, 0, 0xffe2a0, false);
  }
  // long red tables with their benches, and round ones by the rail
  const seats: readonly (readonly [number, number])[] = [[12.6, 296.2], [12.6, 299.4], [16.2, 296.2], [16.2, 299.4], [13.2, 305.4], [16.4, 305.4], [13.2, 309.4], [16.4, 309.4], [16.6, 322], [16.6, 325.6], [12.6, 325.6]];
  for (const [i, [tx, tz]] of seats.entries()) {
    const T = new Frame(tx - O.x, tz - O.z, Math.PI / 2);
    box(s.trim, T, -0.95, 0.95, Y + 0.7, Y + 0.76, -0.38, 0.38, i % 2 ? 0x8a5a30 : 0x7a4e2a);
    for (const u of [-0.75, 0.75]) box(s.trim, T, u - 0.05, u + 0.05, Y, Y + 0.7, -0.3, 0.3, 0x2a2c2c, false);
    solid(b, T, -0.95, 0.95, -0.38, 0.38, Y, Y + 0.76);
    for (const v of [-0.72, 0.72]) {
      box(s.trim, T, -0.95, 0.95, Y + 0.42, Y + 0.47, v - 0.14, v + 0.14, RED);
      for (const u of [-0.7, 0.7]) box(s.trim, T, u - 0.03, u + 0.03, Y, Y + 0.42, v - 0.1, v + 0.1, 0x2a2c2c, false);
      const yaw = T.yaw + (v < 0 ? 0 : Math.PI);
      for (const u of [-0.45, 0.45]) {
        const [px, pz] = T.g(u, v);
        const k = i * 4 + (v > 0 ? 2 : 0) + (u > 0 ? 1 : 0);
        if (k % 3 === 0) w.folk.push({ x: px, y: Y + 0.02, z: pz, yaw, pose: 'sit' });
        else if (k % 3 === 1) b.seat({ kind: 'bench', x: px, y: Y, z: pz, h: 0.47, yaw, furniture: true });
      }
    }
    for (const u of [-0.4, 0.3]) { const [px, pz] = T.g(u, 0.1); s.trim.post(px, pz, 0.04, Y + 0.76, Y + 0.9, 0xe8a83a, 7, 0.05); s.trim.post(px, pz, 0.05, Y + 0.9, Y + 0.93, 0xfffaf0, 7); }
  }
  for (const [i, q] of [294.6, 298, 301.4, 307, 311, 321.6, 325, 328.4].entries()) table(b, w, 10.6 - O.x, q - O.z, 0, 2, i + 3, Y);
  // heaters like steel mushrooms, and people on their feet
  for (const [px, pz] of [[14.4, 297.8], [14.8, 307.4], [14.6, 323.8]] as const) {
    s.metal.post(px - O.x, pz - O.z, 0.22, Y, Y + 0.7, 0x9aa0a0, 8, 0.16);
    s.metal.post(px - O.x, pz - O.z, 0.035, Y + 0.7, Y + 2.1, 0xb9bdc0, 6);
    s.metal.post(px - O.x, pz - O.z, 0.42, Y + 2.2, Y + 2.35, 0xb9bdc0, 12, 0.08);
    s.lamp.post(px - O.x, pz - O.z, 0.1, Y + 2.06, Y + 2.2, 0xff8a3a, 8);
    b.collider(px - O.x - 0.2, px - O.x + 0.2, pz - O.z - 0.2, pz - O.z + 0.2, Y, Y + 2.2, true);
  }
  for (const [px, pz, yaw, pose] of [[11.4, 303.2, -1.6, 'photo'], [18.2, 302.4, 1.2, 'talk'], [18.9, 303, -2, 'talk'], [17.6, 317.4, 0.4, 'phone'], [15.2, 320.2, -1.2, 'sip'], [19.4, 327.4, 2.6, 'wave']] as const) w.folk.push({ x: px - O.x, y: Y, z: pz - O.z, yaw, pose });
  yield 'beer park tables';

  // ---- down on the street: Alexxa's patio behind its green wall
  const P = PATIO.alexxas;
  const [px0, pz] = [P.x0 - O.x, (v: number): number => v - O.z];
  w.planks.flat([[P.x0, P.z0], [P.x1, P.z0], [P.x1, P.z1], [P.x0, P.z1]].map(([x, z]) => [x - O.x, z - O.z] as const), 0.02, true, 0xb9a083, 1);
  const gates = [SPOTS.alexxas.z, SPOTS.hexx.z, SPOTS.beer.z, SPOTS.bar.z];
  let from: number = P.z0;
  for (const g of [...gates, P.z1 + 1.1]) {
    const to = Math.min(P.z1, g - 1.1);
    if (to - from > 0.6) edge(b, w, [[px0, pz(to)], [px0, pz(from)]], 0.9);
    from = g + 1.1;
  }
  edge(b, w, [[px0, pz(P.z0)], [x0 - O.x, pz(P.z0)]], 0.9);
  edge(b, w, [[x0 - O.x, pz(P.z1)], [px0, pz(P.z1)]], 0.9);
  let k = 0;
  for (let q = P.z0 + 1.5; q < P.z1 - 1; q += 2.3) for (const x of [5.4, 7.7]) {
    k++;
    if (gates.some((g) => Math.abs(q - g) < 1.5)) continue;
    if (x > 7 && q > z0 + t0 - 1 && q < z0 + t1 + 1) continue;
    table(b, w, x - O.x, pz(q), k * 0.7, k % 3 ? 2 : 3, k);
    if (x < 6) parasol(s, x - O.x + 0.4, pz(q + 1.15), 1.3, 2.6, 0xe07a2c, k % 5 < 3);
  }
  for (const [i, g] of [SPOTS.alexxas, SPOTS.bar].entries()) {
    const H = west(P.x0 + 1, g.z - 0.95);
    box(s.trim, H, -0.3, 0.3, 0, 1.1, -0.2, 0.2, 0x14306e);
    solid(b, H, -0.3, 0.3, -0.2, 0.2, 0, 1.1);
    const [fx, fz] = H.g(0, -0.6);
    w.folk.push({ x: fx, y: 0.02, z: fz, yaw: H.yaw, pose: i ? 'phone' : 'free' });
  }
  yield 'alexxas patio';
}

// ---- lamps, the fountain, the Arc's stones, the figures

function street(road: Lanes) {
  return function* rest(b: DistrictBuilder): Generator<string> {
    const w = kit(b);
    const { s } = w;
    for (const z of [212, 220, 236, 244, 297, 303.6, 309.4, 322, 329]) lamp(b, s, z < 260 ? PATIO.gabi.x0 + 0.75 : PATIO.alexxas.x0 + 0.75, z, road);
    for (const [x, z] of [[20.5, 256], [26, 279], [27, 345.6], [41.4, 349], [56, 346.5]]) lamp(b, s, x, z, road);

    // the fountain down the middle of the drive: two long basins with round bays, arcs of water over them
    const basins: { x0: number; x1: number; z: number; half: number; bays: number }[] = [{ x0: 4, x1: 22, z: 366.7, half: 2.4, bays: 3 }, { x0: 27.5, x1: 63, z: 365.8, half: 1.5, bays: 6 }];
    const jets: Fountain[] = [];
    const teal = new Faces();
    for (const q of basins) {
      const long = q.x1 - q.x0;
      const n = q.bays * 10;
      const ring = (grow: number): P2[] => {
        const side = (sign: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => {
          const t = i / n;
          const end = Math.min(1, Math.min(t, 1 - t) * q.bays * 3.2);
          const h = (q.half - 0.45 + grow) * (0.66 + 0.34 * Math.abs(Math.sin(t * q.bays * Math.PI))) * Math.sqrt(end) + 0.02;
          return [q.x0 - grow + t * (long + grow * 2) - O.x, q.z + sign * h - O.z];
        });
        return [...side(1), ...side(-1).reverse()];
      };
      const [out, inn] = [ring(0.45), ring(0)];
      const shut = (r: P2[]): P2[] => [...r, r[0]];
      s.trim.wall(shut(out).reverse(), 0, 0.5, { c: dim(PALE, 0.9), m: 1e6 });
      s.trim.shelf(shut(inn), shut(ring(0.52)), 0.62, true, PALE);
      s.trim.wall(shut(ring(0.52)).reverse(), 0.48, 0.62, { c: PALE, m: 1e6 });
      s.trim.wall(shut(inn), 0.2, 0.62, { c: 0x4f8a86, m: 1e6 });
      teal.flat(inn, 0.44, true, 0xffffff, 2);
      solidRing(b, out, 0, 0.62);
      for (let i = 0; i < q.bays; i++) {
        const [cx, cz] = [q.x0 + ((i + 0.5) * long) / q.bays - O.x, q.z - O.z];
        jets.push({ x: cx, z: cz, rx: Math.min(long / q.bays / 2 - 0.4, q.half - 0.7), rz: q.half - 0.8, h: 1, bare: true });
        s.trim.post(cx, cz, 0.3, 0.3, 0.75, PALE, 10, 0.18);
      }
    }
    teal.mesh(b, paint(b, { map: ripples(b), emissive: 0x3fb8b0, roughness: 0.12, metalness: 0.25 }, 0.1, 0.55, 1), false);
    b.add(waters(b, 0.32, jets));
    yield 'paris fountain';

    // round the Arc: short stone posts with chains between them, wherever no car drives
    const line: P2[] = [];
    const [ax0, ax1, az0, az1] = [ARC.x0 - 3.6, ARC.x1 + 3.6, ARC.z0 - 3.2, ARC.z1 + 3.2];
    for (let z = az0; z <= az1; z += 2.9) line.push([ax0, z]);
    for (let x = ax0 + 2.9; x <= ax1; x += 2.9) line.push([x, az1]);
    for (let z = az1 - 2.9; z >= az0; z -= 2.9) line.push([ax1, z]);
    for (let x = ax1 - 2.9; x > ax0; x -= 2.9) line.push([x, az0]);
    let last: P2 | null = null;
    for (const [i, p] of line.entries()) {
      // open in the middle of each side, so that Lou walks through the Arc
      const open = Math.abs(p[1] - (ARC.z0 + ARC.z1) / 2) < 3.4 || Math.abs(p[0] - (ARC.x0 + ARC.x1) / 2) < 2.4;
      if (open || road.blocks(p[0], p[1], 0.45)) { last = null; continue; }
      const [x, z] = [p[0] - O.x, p[1] - O.z];
      s.trim.post(x, z, 0.24, 0, 0.78, dim(PALE, 0.94), 10, 0.2);
      s.trim.post(x, z, 0.22, 0.78, 0.9, PALE, 10, 0.06);
      b.collider(x - 0.22, x + 0.22, z - 0.22, z + 0.22, 0, 0.9, true);
      if (last && Math.hypot(last[0] - p[0], last[1] - p[1]) < 4.2) {
        const [lx, lz] = [last[0] - O.x, last[1] - O.z];
        const links = 6;
        for (let j = 0; j < links; j++) {
          const at = (t: number): P3 => [lx + (x - lx) * t, 0.68 - 0.3 * 4 * t * (1 - t), lz + (z - lz) * t];
          s.metal.bar(at(j / links), at((j + 1) / links), 0.05, 0x24272a);
        }
      }
      last = i === line.length - 1 ? null : p;
    }
    yield 'arc stones';

    for (const q of statues()) {
      const [x, y, z] = [q.at[0] - O.x, q.at[1], q.at[2] - O.z];
      s.figure(q.kind, x, y, z, q.h, q.yaw, q.c);
      if (y > 1.2) continue;
      // these stand on the street, on a block of their own
      const F = new Frame(x, z, q.yaw);
      box(s.trim, F, -0.5, 0.5, 0, y, -0.5, 0.5, PALE);
      box(s.trim, F, -0.58, 0.58, 0, 0.2, -0.58, 0.58, dim(PALE, 0.9));
      solid(b, F, -0.5, 0.5, -0.5, 0.5, 0, y + q.h);
    }
    yield 'paris figures';

    const green: number[] = [];
    for (const [x, z, k] of [[23.4, 366.4, 1], [24.6, 367.6, 0.8], [26, 365.4, 0.9], [64.4, 365.6, 0.8]]) if (!road.blocks(x, z, 0.6)) green.push(SHRUB, x, z, k);
    if (green.length) yield* plant(b, green, O, (x, z, r) => road.blocks(x, z, r));

    for (const q of Object.values(SPOTS)) b.shopSpots.push({ kind: 'store', catalog: q.catalog, hint: q.hint, label: q.label, position: b.toWorld(q.x - O.x, q.y, q.z - O.z), radius: 2.4 });
    standers(b, 'terraces', w.folk);
    b.light(0xffcf8a, 7, 14, 10 - O.x, 3.3, 232 - O.z, 0);
    b.light(0xffcf8a, 6, 13, 5.4 - O.x, 2.5, 302 - O.z, 0);
    b.light(0xffe2b0, 6, 14, 15 - O.x, ROOF.y + 2.4, 308 - O.z, 0);
    yield 'terrace folk';
    yield* s.finish(0.5);
    w.hedge.mesh(b, std(b, { roughness: 0.95, vertexColors: true, map: picture(b, 64, 64, (g) => {
      fill(g, '#2f4a24', 0, 0, 64, 64);
      for (let i = 0; i < 560; i++) fill(g, ['#4a7034', '#5f8a42', '#26401c', '#3d5e2b'][i % 4], b.rand() * 64, b.rand() * 64, 2.6, 2);
    }) }));
    w.planks.mesh(b, std(b, { roughness: 0.9, vertexColors: true, map: picture(b, 128, 128, (g) => {
      fill(g, '#e8e2d8', 0, 0, 128, 128);
      for (let i = 0; i < 6; i++) fill(g, `rgba(70,50,30,${0.04 + (i % 3) * 0.05})`, 0, (i * 128) / 6, 128, 128 / 6), fill(g, 'rgba(50,34,20,0.55)', 0, (i * 128) / 6, 128, 1.6);
      fill(g, 'rgba(50,34,20,0.4)', 40, 0, 1.4, 64);
      fill(g, 'rgba(50,34,20,0.4)', 96, 64, 1.4, 64);
    }) }), false);
    w.clear.mesh(b, paint(b, { roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }), false);
    works.delete(b);
  };
}

/** Water with the light moving in it. */
function ripples(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 128, 128, (g) => {
    fill(g, '#3aa39c', 0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = i % 3 ? 'rgba(210,255,248,0.35)' : 'rgba(10,80,84,0.35)';
      g.lineWidth = 1 + (i % 3);
      g.beginPath();
      const [x, y] = [b.rand() * 128, b.rand() * 128];
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 9, y + 5 - (i % 3) * 5, x + 18, y + 1);
      g.stroke();
    }
  });
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  return raiseDistrict(await clearing(registry), {
    id: 'hero-paris-terrace',
    zone: null,
    origin: O,
    site: SITE,
    seenFrom: 60,
    near: PLANTING_NEAR,
    paving: null,
    estimate: { vertices: 150000, geometryMB: 12, canvasMB: 24 },
    pieces: [gabi, alexxas, beerPark, street(road)],
  });
}
