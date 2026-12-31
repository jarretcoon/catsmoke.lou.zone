// Chinatown Plaza on Spring Mountain Road, after photographs: the gate over the drive with its red columns, painted beams and glazed orange roofs; the long cream house
// with an arcade of red columns, shops upstairs along a red-capped walk, orange roofs and two blue ones; the market; and the gold travellers of the Journey to the West on
// their rock. Where everything stands: chinatownPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import '../../world/chinatownCatalogs';
import { slope } from '../../districts/civicKit.ts';
import { Frame, box, grown, hangCell, sheetOf, solid, solidRing, wall } from '../../districts/heroChapelKit.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { washed } from '../../districts/heroLinqKit.ts';
import type { Ctx } from '../../districts/heroParisKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { HEAVY, SANS, disc, fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { FAN, HEDGE, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { standers } from '../../districts/standers.ts';
import { ARCADE, DRIVE, EAST, GATE, H, MAIN, MAIN_FRONTS, PAD, PLAZA, STAIRS, STATUE, STRIPS, WEST } from './chinatownPlan.ts';
import { Works, deck, driveway, hip, near, plantRoom, sides } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = PLAZA.origin;
const [CREAM, PALE, RED, ORANGE, BLUE, JADE, STONE] = [0xc4b9a4, 0xd2c9b7, 0x8a2a24, 0xdc7a1e, 0x2f4a98, 0x4aa79c, 0xc2bbae];
const HAN = 'bold 100px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Noto Sans SC",sans-serif';

/** About where both wings have their front. */
const FRONT_Z = -1172.5;
const at = (x: number, z: number): P2 => [x - O.x, z - O.z];
/** A point of the plaza in a front's own numbers. */
const loc = (F: Frame, p: P2): P2 => {
  const [dx, dz, c, s] = [p[0] - F.x, p[1] - F.z, Math.cos(F.yaw), Math.sin(F.yaw)];
  return [dx * c - dz * s, dx * s + dz * c];
};

// ---- painted

interface Shop { en: string; han: string; board: string; ink: string; seed: number }
const SHOPS: Record<string, Shop> = {
  spa: { en: 'FOOT SPA', han: '足療', board: '#7a1c24', ink: '#ffe9b0', seed: 3 },
  pho: { en: 'PHO & GRILL', han: '河粉', board: '#1c5a3a', ink: '#f8f4e4', seed: 5 },
  gifts: { en: 'PLAZA GIFTS & JADE', han: '玉器禮品', board: '#0f6a5c', ink: '#ffe08a', seed: 7 },
  bakery: { en: 'BAKERY', han: '餅家', board: '#e8a43c', ink: '#5a1c14', seed: 11 },
  optical: { en: 'OPTICAL', han: '眼鏡', board: '#24489c', ink: '#ffffff', seed: 13 },
  herbs: { en: 'GINSENG & HERBS', han: '參茸藥材', board: '#8c1c1c', ink: '#ffd86a', seed: 17 },
  travel: { en: 'TRAVEL', han: '旅行社', board: '#e4e0d4', ink: '#a8201c', seed: 19 },
  noodle: { en: 'NOODLE HOUSE', han: '春山麵家', board: '#b01c1c', ink: '#fff0b8', seed: 23 },
  bbq: { en: 'BBQ DUCK', han: '燒臘', board: '#c84a1c', ink: '#fff4d8', seed: 29 },
  nails: { en: 'HAIR & NAILS', han: '美容', board: '#a83c78', ink: '#ffffff', seed: 31 },
  books: { en: 'BOOKS & MUSIC', han: '書店', board: '#2c2c34', ink: '#ffd050', seed: 37 },
  dimsum: { en: 'DIM SUM', han: '點心', board: '#d8b040', ink: '#6a1414', seed: 41 },
};
const UPPER: Record<string, Shop> = {
  tea: { en: 'TEA HOUSE', han: '奶茶', board: '#3a7a4c', ink: '#fff6d8', seed: 43 },
  hotpot: { en: 'HOT POT', han: '火鍋', board: '#a81818', ink: '#ffe28a', seed: 47 },
  dental: { en: 'DENTAL', han: '牙科', board: '#e8eef2', ink: '#1c5a8c', seed: 53 },
  karaoke: { en: 'KARAOKE', han: '卡拉OK', board: '#4a1c78', ink: '#ff9ae0', seed: 59 },
  sichuan: { en: 'SICHUAN', han: '川菜', board: '#d8d0c0', ink: '#7c1c3c', seed: 61 },
  school: { en: 'TAI CHI', han: '太極', board: '#1c1c22', ink: '#f0e8d0', seed: 67 },
};
const roller = (seed: number): (() => number) => {
  let n = seed * 7919;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
};

/** One shop's bay: a pier on each side, the board with both its names, glass with things behind it, a door. */
const bay = (s: Shop, up: boolean): Paint => (g, w, h, dark) => {
  const r = roller(s.seed);
  fill(g, dark ? '#6e6350' : '#d8cfbd', 0, 0, w, h);
  const top = h * (up ? 0.33 : 0.27);
  fill(g, s.board, w * 0.05, h * 0.03, w * 0.9, top - h * 0.05);
  fill(g, 'rgba(0,0,0,0.25)', w * 0.05, top - h * 0.035, w * 0.9, h * 0.015);
  type(g, s.han, w * 0.24, h * 0.03 + (top - h * 0.05) / 2, w * 0.32, (top - h * 0.05) * 0.74, { font: HAN, color: s.ink });
  type(g, s.en, w * 0.67, h * 0.03 + (top - h * 0.05) / 2, w * 0.48, (top - h * 0.05) * 0.6, { font: HEAVY, color: s.ink });
  const [x0, x1, y0] = [w * 0.05, w * 0.95, top + h * 0.015];
  fill(g, '#33231c', x0, y0, x1 - x0, h - y0);
  const lit = r() < 0.86;
  const door = 1 + Math.floor(r() * 2);
  for (let i = 0; i < 4; i++) {
    const [a, b] = [x0 + ((x1 - x0) * i) / 4 + w * 0.008, x0 + ((x1 - x0) * (i + 1)) / 4 - w * 0.008];
    const low = i === door ? h : h * 0.86;
    const f = g.createLinearGradient(0, y0, 0, low);
    f.addColorStop(0, dark ? (lit ? '#fff0c8' : '#20242c') : '#6a7c84');
    f.addColorStop(1, dark ? (lit ? '#d89a54' : '#14161c') : '#2c363c');
    g.fillStyle = f;
    g.fillRect(a, y0 + h * 0.015, b - a, low - y0 - h * 0.02);
    if (i === door) {
      fill(g, '#c8b078', b - w * 0.02, h * 0.6, w * 0.007, h * 0.14);
      type(g, dark && lit ? 'OPEN' : '歡迎', (a + b) / 2, y0 + h * 0.09, (b - a) * 0.7, h * 0.05, { font: HAN, color: dark ? '#e8202c' : '#e8dcc0' });
    } else {
      // shelves, posters, a red paper on the glass
      for (let j = 0; j < 9; j++) fill(g, ['#c8302c', '#e8b83c', '#3c8c5c', '#e8e0d0', '#4a6ca8'][Math.floor(r() * 5)], a + r() * (b - a) * 0.8, low - h * (0.1 + 0.12 * (j % 3)), w * 0.018, h * 0.06);
      if (r() < 0.6) {
        fill(g, '#c81c24', a + (b - a) * 0.3, y0 + h * 0.05, (b - a) * 0.36, h * 0.2);
        type(g, ['福', '發', '茶', '食'][Math.floor(r() * 4)], a + (b - a) * 0.48, y0 + h * 0.15, (b - a) * 0.3, h * 0.13, { font: HAN, color: '#ffd85a' });
      }
    }
  }
};

/** The painted beam of a gate: blue and green clouds, two gold dragons on red. */
const beam: Paint = (g, w, h, dark) => {
  const k = dark ? 0.8 : 1;
  const c = (r: number, q: number, b: number): string => `rgb(${r * k},${q * k},${b * k})`;
  fill(g, c(38, 128, 150), 0, 0, w, h);
  for (const [d, col] of [[0.05, c(232, 226, 206)], [0.075, c(24, 62, 118)], [0.13, c(94, 196, 186)]] as const) fill(g, col, h * d, h * d, w - 2 * h * d, h * (1 - 2 * d));
  for (const s of [0, 1]) for (let i = 0; i < 3; i++) {
    const x = s ? w - h * (0.34 + i * 0.42) : h * (0.34 + i * 0.42);
    for (const [q, col] of [[0.3, c(28, 78, 142)], [0.23, c(232, 226, 206)], [0.17, c(40, 140, 150)], [0.09, c(240, 196, 72)]] as const) disc(g, col, x, h * 0.5, h * q);
  }
  const [x0, x1] = [h * 1.55, w - h * 1.55];
  fill(g, c(232, 190, 70), x0, h * 0.15, x1 - x0, h * 0.7);
  fill(g, c(172, 34, 28), x0 + h * 0.05, h * 0.2, x1 - x0 - h * 0.1, h * 0.6);
  g.strokeStyle = c(244, 200, 78);
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.lineWidth = h * 0.09;
    g.beginPath();
    for (let i = 0; i <= 30; i++) g.lineTo((x0 + x1) / 2 + s * ((x1 - x0) * (0.06 + 0.4 * (i / 30))), h * (0.5 + 0.17 * Math.sin(i * 0.62)));
    g.stroke();
    g.lineWidth = h * 0.035;
    for (let i = 3; i < 30; i += 4) {
      const [x, y] = [(x0 + x1) / 2 + s * ((x1 - x0) * (0.06 + 0.4 * (i / 30))), h * (0.5 + 0.17 * Math.sin(i * 0.62))];
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + s * h * 0.05, y + (i % 8 === 3 ? 0.17 : -0.17) * h);
      g.stroke();
    }
  }
  disc(g, c(250, 226, 130), (x0 + x1) / 2, h * 0.5, h * 0.11);
};
const han = (text: string, color: string, edge: string): Paint => (g: Ctx, w, h) => {
  g.clearRect(0, 0, w, h);
  type(g, text, w / 2, h / 2, w * 0.96, h * 0.9, { font: HAN, color, edge, edgeW: 0.06 });
};
const words = (text: string, color: string, edge: string): Paint => (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  type(g, text, w / 2, h / 2, w * 0.97, h * 0.9, { font: SANS, color, edge: dark ? color : edge, edgeW: 0.05 });
};

// ---- roofs

/** The horns at the end of a ridge or a hip: a curl of glazed clay. `s`: which way along u. */
function horn(w: Works, F: Frame, u: number, y: number, v: number, s: number, k = 1): void {
  const line: P2[] = [[0, 0], [0.35, 0.12], [0.62, 0.42], [0.66, 0.8], [0.42, 1.02]];
  for (let i = 1; i < line.length; i++) w.k.plain.bar(F.p(u + s * line[i - 1][0] * k, y + line[i - 1][1] * k, v), F.p(u + s * line[i][0] * k, y + line[i][1] * k, v), (0.22 - i * 0.028) * k, 0xe8a03c);
}

/** A hip roof with a ridge that ends in horns, and horns on its corners. */
function temple(w: Works, F: Frame, u0: number, u1: number, v0: number, v1: number, y: number, rise: number, tile: number, over: number): void {
  hip(w, F, u0, u1, v0, v1, y, rise, { over, tile, trim: PALE, lamp: 0xffc878 });
  const [a0, a1, c0, c1] = [u0 - over, u1 + over, v0 - over, v1 + over];
  const d = Math.min(a1 - a0, c1 - c0) / 2;
  const top = y + 0.22 + rise;
  const [along, mid] = [a1 - a0 >= c1 - c0, [(a0 + a1) / 2, (c0 + c1) / 2]];
  if (along && a1 - a0 - 2 * d > 0.6) {
    box(w.k.plain, F, a0 + d - 0.2, a1 - d + 0.2, top - 0.12, top + 0.32, mid[1] - 0.16, mid[1] + 0.16, tile);
    for (const [u, s] of [[a0 + d - 0.2, -1], [a1 - d + 0.2, 1]] as const) horn(w, F, u, top + 0.2, mid[1], s, 1.1);
  } else w.k.plain.post(...F.g(mid[0], mid[1]), 0.22, top - 0.15, top + 0.9, 0xe8a03c, 8);
  // a round tile along every hip, turned up at the corner
  for (const [u, s] of [[a0, 1], [a1, -1]] as const) for (const [v, t] of [[c1, -1], [c0, 1]] as const) {
    w.k.plain.bar(F.p(u, y + 0.3, v), F.p(u + s * d, top, v + t * d), 0.13, tile);
    horn(w, F, u + s * 0.1, y + 0.26, v + t * 0.1, -s, 0.62);
  }
}

/** The leaning band of tiles round a flat roof: out over the wall, back over the house. */
function skirt(w: Works, ring: readonly P2[], y: number, out: number, back: number, rise: number, tile: number): void {
  const [o, n] = [grown(ring, out), grown(ring, -back)];
  sides(ring).forEach(({ F }, i) => {
    const j = (i + 1) % ring.length;
    const pair = (r: readonly P2[]): [P2, P2] => {
      const [p, q] = [loc(F, r[i]), loc(F, r[j])];
      return p[0] < q[0] ? [p, q] : [q, p];
    };
    const [[a, b], [c, d], [e, f]] = [pair(o), pair(n), pair(ring)];
    slope(w.roof, F, [[a[0], y, a[1]], [b[0], y, b[1]]], [[c[0], y + rise, c[1]], [d[0], y + rise, d[1]]], tile);
    wall(w.plain, F, a[0], a[1], b[0], b[1], y - 0.34, y, PALE);
    sheetOf(w.plain, F, [e[0], y - 0.34, e[1]], [f[0], y - 0.34, f[1]], [b[0], y - 0.34, b[1]], [a[0], y - 0.34, a[1]], 0xb9b0a0);
    box(w.k.lamp, F, e[0], f[0], y - 0.5, y - 0.4, 0.05, 0.14, 0xffc878);
    // the ridge along the top
    const [l, m] = [F.p(c[0], y + rise, c[1]), F.p(d[0], y + rise, d[1])];
    w.k.plain.bar(l, m, 0.17, tile);
  });
  w.plain.flat(n, y + rise - 0.04, true, 0xbcb6aa, 1);
}

// ---- the houses

const cells = new WeakMap<Works, Map<string, ReturnType<Works['k']['art']['cell']>>>();
function bayCell(w: Works, name: string): ReturnType<Works['k']['art']['cell']> {
  let m = cells.get(w);
  if (!m) cells.set(w, (m = new Map()));
  let c = m.get(name);
  if (!c) m.set(name, (c = w.k.art.cell(336, name in SHOPS ? 212 : 204, bay(SHOPS[name] ?? UPPER[name], !(name in SHOPS)))));
  return c;
}

/** Which shop is in which bay of the long house, from the left as one looks at it: [side][bay], below and above. */
const LOW = [['spa', 'optical', 'gifts', 'bakery', 'herbs', 'travel'], ['books'], ['bbq', 'noodle', 'dimsum'], ['nails'], ['pho', 'bakery', 'spa', 'books', 'travel', 'optical']];
const HIGH = [['school', 'dental', 'hotpot', 'karaoke', 'dental', 'sichuan'], ['karaoke'], ['hotpot', 'sichuan', 'hotpot'], ['dental'], ['karaoke', 'school', 'tea', 'dental', 'hotpot', 'school']];

function spot(b: DistrictBuilder, F: Frame, u: number, v: number, y: number, catalog: string, label: string, hint: string): void {
  const [x, z] = F.g(u, v);
  b.shopSpots.push({ kind: 'store', catalog, position: b.toWorld(x, y, z), radius: 2.2, label, hint });
}

function* longHouse(w: Works): Generator<string> {
  const { b, plain, lit, k } = w;
  const outer = near(MAIN, O);
  const pushed = grown(outer, -ARCADE);
  const inner = outer.map((p, i): P2 => (i >= 1 && i <= 4 ? pushed[i] : i === 0 || i === 5 ? [p[0], p[1] + ARCADE] : p));
  const [front, back] = [sides(outer), sides(inner)];
  for (const [i, { F, l }] of back.entries()) wall(i < 5 ? lit : plain, F, -l / 2, 0, l / 2, 0, 0, H.wall, CREAM);
  for (const i of MAIN_FRONTS) {
    const { F, l } = back[i];
    const n = LOW[i].length;
    // (the corner towers stand on the outer ends of both wings)
    const [u0, u1] = i === 0 ? [-l / 2, l / 2 - 4.2] : i === 4 ? [-l / 2 + 4.6, l / 2] : [-l / 2, l / 2];
    const step = (u1 - u0) / n;
    for (let j = 0; j < n; j++) {
      const u = u0 + (j + 0.5) * step;
      const bw = Math.min(step, 5.9);
      hangCell(k.art, bayCell(w, LOW[i][j]), F, u, 0.02, bw, 3.6, 0.05);
      hangCell(k.art, bayCell(w, HIGH[i][j]), F, u, H.walk + 0.02, bw, 3.5, 0.05);
      if (LOW[i][j] === 'gifts') spot(b, F, u, 1.3, 0, 'ct-gifts', 'Plaza Gifts & Jade', 'lucky cats, lanterns, lighters');
      if (LOW[i][j] === 'noodle') spot(b, F, u, 1.3, 0, 'ct-noodle', 'Spring Mountain Noodle House', 'noodles, dumplings, roast duck');
      if (HIGH[i][j] === 'tea') spot(b, F, u, 1.3, H.walk, 'ct-tea', 'Upstairs Tea House', 'milk tea and egg tarts');
    }
    yield `long house ${i}`;
  }
  // the walk: its floor, its boards underneath, its wall with the red cap, open where the stairs arrive
  for (const i of MAIN_FRONTS) {
    const band: P2[] = [outer[i], outer[i + 1], inner[i + 1], inner[i]];
    plain.flat(band, H.walk, true, 0xb8ab98, 1);
    plain.flat(band, H.low, false, 0xc9c0b0, 1);
    solidRing(b, band, H.low, H.walk, false);
    const { F, l } = front[i];
    const stair = i === 0 ? STAIRS[0] : i === 4 ? STAIRS[1] : null;
    const gap = stair ? [loc(F, at(stair.x1, FRONT_Z))[0], loc(F, at(stair.x1 + Math.sign(stair.x1 - stair.x0) * 1.7, FRONT_Z))[0]].sort((p, q) => p - q) : null;
    for (const [u0, u1] of gap ? [[-l / 2, gap[0]], [gap[1], l / 2]] : [[-l / 2, l / 2]]) {
      box(lit, F, u0, u1, H.low - 0.35, H.rail, -0.24, 0, CREAM);
      box(plain, F, u0 - 0.05, u1 + 0.05, H.rail, H.rail + 0.17, -0.34, 0.1, RED);
      solid(b, F, u0, u1, -0.3, 0, H.walk, H.rail + 0.17);
    }
    if (gap) box(lit, F, gap[0], gap[1], H.low - 0.35, H.walk, -0.24, 0, CREAM);
    // red columns with their feet, a lantern between every two
    const n = Math.max(1, Math.round(l / 6.2));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) {
      const [x, z] = F.g(-l / 2 + (j * l) / n, -0.45);
      k.plain.post(x, z, 0.3, 0.7, H.low - 0.3, RED, 12);
      k.plain.post(x, z, 0.42, 0, 0.62, STONE, 12);
      k.plain.post(x, z, 0.45, 0.62, 0.76, JADE, 12);
      b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, H.low);
    }
    for (let j = 0; j < n; j++) {
      const [x, z] = F.g(-l / 2 + ((j + (j % 2 ? 0.86 : 0.14)) * l) / n, -0.7);
      k.lamp.post(x, z, 0.24, 2.72, 3.12, 0xe8281c, 10);
      k.plain.post(x, z, 0.12, 2.6, 2.72, 0xe8b23c, 6);
      k.plain.post(x, z, 0.03, 3.12, H.low, 0x3a2a20, 4);
    }
  }
  solidRing(b, inner, 0, H.wall + 1.7);
  yield 'walk';
  // the stairs
  for (const [i, s] of [[0, STAIRS[0]], [4, STAIRS[1]]] as const) {
    const { F } = front[i];
    const [a, c] = [loc(F, at(s.x0, FRONT_Z))[0], loc(F, at(s.x1, FRONT_Z))[0]];
    const n = 14;
    const run = (c - a) / n;
    const step = (u0: number, u1: number, y: number): void => {
      const [p, q] = u0 < u1 ? [u0, u1] : [u1, u0];
      box(plain, F, p, q, 0, y, 0.02, 1.75, 0xc4baa8, false);
      solid(b, F, p, q, 0, 1.75, 0, y, false);
    };
    for (let j = 0; j < n; j++) step(a + j * run, a + (j + 1) * run, ((j + 1) * H.walk) / n);
    const end = c + Math.sign(run) * 1.7;
    step(c, end, H.walk);
    // (nobody walks off the landing)
    solid(b, F, Math.min(end - Math.sign(run) * 0.2, end), Math.max(end - Math.sign(run) * 0.2, end), 0, 1.75, H.walk, H.walk + 1.05);
    solid(b, F, Math.min(c, end), Math.max(c, end), 1.62, 1.78, H.walk, H.walk + 1.05);
    for (const v of [1.68]) {
      k.plain.bar(F.p(a, 1.05, v), F.p(c, H.walk + 1, v), 0.09, RED);
      k.plain.bar(F.p(c, H.walk + 1, v), F.p(end, H.walk + 1, v), 0.09, RED);
      k.plain.bar(F.p(end, H.walk + 1, v), F.p(end, H.walk + 1, 0), 0.09, RED);
      for (let j = 0; j <= 5; j++) k.plain.bar(F.p(a + ((c - a) * j) / 5, (H.walk * j) / 5, v), F.p(a + ((c - a) * j) / 5, (H.walk * j) / 5 + 1.02, v), 0.07, RED);
    }
  }
  // the roofs: tiles all round, the great one over the middle, blue ones on the corners
  skirt(w, inner, H.wall, 1.25, 2.3, 1.7, ORANGE);
  const S = new Frame(0, 0, 0);
  const [m0, m1] = [at(-2117, -1175.4), at(-2096.7, -1162.4)];
  box(lit, S, m0[0], m1[0], H.wall, 10.4, m0[1], m1[1], CREAM);
  temple(w, S, m0[0], m1[0], m0[1], m1[1], 11.2, 4.6, ORANGE, 1.3);
  solidRing(b, [m0, [m1[0], m0[1]], m1, [m0[0], m1[1]]], 0, 12.5);
  for (const [x, z] of [[-2160.6, -1172.6], [-2053.2, -1175.4]] as const) {
    const [cx, cz] = at(x, z);
    box(lit, S, cx - 4.2, cx + 4.2, 0, 9, cz - 4.2, cz + 4.2, CREAM);
    temple(w, S, cx - 4.2, cx + 4.2, cz - 4.2, cz + 4.2, 9.8, 2.9, BLUE, 1.1);
    solidRing(b, [[cx - 4.2, cz - 4.2], [cx + 4.2, cz - 4.2], [cx + 4.2, cz + 4.2], [cx - 4.2, cz + 4.2]], 0, 11);
    for (const F of [S.turn(cx, cz, 2)]) hangCell(k.art, bayCell(w, x < -2100 ? 'dimsum' : 'herbs'), F, 0, 0.02, 5.6, 3.5, 4.25);
  }
  plantRoom(plain, near([[-2154, -1165], [-2126, -1166], [-2126, -1158], [-2154, -1158]], O), H.wall + 1.66, 6, 17);
  plantRoom(plain, near([[-2088, -1167], [-2060, -1168], [-2060, -1160], [-2088, -1160]], O), H.wall + 1.66, 6, 23);
  b.building(...at(-2106.8, -1164), 107, 25, '#d8cfbd', 'Chinatown Plaza');
  yield 'long house roofs';
}

/** A plain corner of the plaza: shops along the sides given, tiles round the roof. */
function corner(w: Works, ring: readonly P2[], h: number, shops: Readonly<Record<number, readonly string[]>>): { F: Frame; l: number }[] {
  const r = near(ring, O);
  const all = sides(r);
  for (const [i, { F, l }] of all.entries()) {
    wall(w.lit, F, -l / 2, 0, l / 2, 0, 0, h, CREAM);
    const list = shops[i] ?? [];
    list.forEach((name, j) => hangCell(w.k.art, bayCell(w, name), F, -l / 2 + ((j + 0.5) * l) / list.length, 0.02, Math.min(6.4, l / list.length), 3.7, 0.05));
    if (list.length) box(w.k.plain, F, -l / 2, l / 2, 3.85, 4.15, 0, 0.5, RED);
  }
  skirt(w, r, h, 1.1, 2.1, 1.6, ORANGE);
  solidRing(w.b, r, 0, h + 1.6);
  return all;
}

function* corners(w: Works): Generator<string> {
  const { k, b } = w;
  const east = corner(w, EAST, H.corner, { 2: [] });
  // the market: its name, a wide glass front with the carts before it
  const [diag, north] = [east[1], east[3]];
  const name = k.art.cell(900, 130, words('99 RANCH MARKET', '#d81c24', '#ffffff'));
  hangCell(k.art, name, diag.F, 0, 4.7, 11.5, 1.66, 0.1);
  hangCell(k.art, k.art.cell(430, 130, han('大華超級市場', '#1c7a3c', '#ffffff')), north.F, 0, 4.9, 9, 1.5, 0.1);
  const glass = k.art.cell(620, 180, (g, gw, gh, dark) => {
    fill(g, '#3a3e44', 0, 0, gw, gh);
    for (let i = 0; i < 8; i++) {
      const f = g.createLinearGradient(0, 0, 0, gh);
      f.addColorStop(0, dark ? '#fff8e0' : '#7c9098');
      f.addColorStop(1, dark ? '#e8c890' : '#2e3a40');
      g.fillStyle = f;
      g.fillRect((i * gw) / 8 + 4, 5, gw / 8 - 7, gh - 8);
      for (let j = 0; j < 5; j++) fill(g, ['#e84c2c', '#f0c03c', '#5cac4c', '#f0a0a0'][(i * 3 + j) % 4], (i * gw) / 8 + 8 + j * 13, gh * (0.62 + 0.1 * ((i + j) % 3)), 11, 13);
      if (i % 3 === 1) type(g, ['魚', '菜', '茶'][Math.floor(i / 3)], ((i + 0.5) * gw) / 8, gh * 0.3, 46, 44, { font: HAN, color: '#d81c24' });
    }
  });
  hangCell(k.art, glass, diag.F, 0, 0.02, 12.6, 3.6, 0.06);
  box(k.plain, diag.F, -7, 7, 3.75, 4.05, 0, 1.9, RED);
  spot(b, diag.F, 0, 1.5, 0, 'ct-market', '99 Ranch Market', 'live fish, buns, shrimp chips');
  for (let i = 0; i < 6; i++) {
    const [u, v] = [4.4 + i * 0.36, 1.1];
    box(k.metal, diag.F, u, u + 0.3, 0.5, 0.95, v - 0.4, v + 0.4, 0xb8bcc2);
    k.metal.bar(diag.F.p(u + 0.15, 0.95, v + 0.4), diag.F.p(u + 0.15, 1.1, v + 0.55), 0.04, 0xd81c24);
    for (const s of [-0.35, 0.35]) k.metal.bar(diag.F.p(u + 0.15, 0.05, v + s), diag.F.p(u + 0.15, 0.5, v + s), 0.04, 0x707478);
  }
  solid(b, diag.F, 4.3, 6.6, 0.6, 1.6, 0, 1);
  b.building(...at(-2033, -1171), 40, 42, '#d8cfbd', '99 Ranch Market');
  yield 'market';
  corner(w, WEST, H.corner, { 0: ['pho', 'nails', 'bakery', 'dimsum'], 1: ['books', 'bbq', 'herbs', 'travel', 'gifts'].slice(0, 4) });
  b.building(...at(-2186, -1175), 50, 50, '#d8cfbd', 'Chinatown Plaza');
  yield 'west corner';
  // the restaurant by the road
  const S = new Frame(0, 0, 0);
  const [p0, p1] = [at(PAD.x0, PAD.z0), at(PAD.x1, PAD.z1)];
  box(w.lit, S, p0[0], p1[0], 0, H.pad, p0[1], p1[1], CREAM);
  const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
  const [hw, hd] = [(p1[0] - p0[0]) / 2, (p1[1] - p0[1]) / 2];
  for (const [q, half, deep] of [[2, hw, hd], [3, hd, hw]] as const) {
    const F = S.turn(mid[0], mid[1], q);
    const n = Math.round((half * 2) / 6);
    for (let i = 0; i < n; i++) hangCell(k.art, bayCell(w, ['dimsum', 'noodle', 'dimsum', 'bbq', 'dimsum'][i % 5]), F, -half + ((i + 0.5) * half * 2) / n, 0.02, 5.6, 3.6, deep + 0.05);
    for (let i = 0; i <= n; i++) {
      const [x, z] = F.g(-half + (i * half * 2) / n, deep + 0.25);
      k.plain.post(x, z, 0.24, 0, H.pad - 0.9, RED, 10);
    }
  }
  temple(w, S, p0[0], p1[0], p0[1], p1[1], H.pad + 0.6, 4.4, ORANGE, 1.4);
  solidRing(b, [p0, [p1[0], p0[1]], p1, [p0[0], p1[1]]], 0, H.pad + 1.5);
  b.building(mid[0], mid[1], hw * 2, hd * 2, '#d8cfbd', 'Chinatown Plaza');
  yield 'restaurant';
}

// ---- the gate

function* gate(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const F = new Frame(...at(GATE.x, GATE.z), GATE.yaw);
  const deep = 2.7;
  const paintedBeam = k.art.cell(640, 116, beam);
  const small = k.art.cell(430, 116, beam);
  for (const [u, r, high] of [[-10.3, 0.42, 4.6], [-6.4, 0.5, 6.4], [6.4, 0.5, 6.4], [10.3, 0.42, 4.6]] as const) for (const v of [-deep, deep]) {
    const [x, z] = F.g(u, v);
    k.plain.post(x, z, r + 0.28, 0, 1.05, STONE, 14);
    k.plain.post(x, z, r + 0.32, 1.05, 1.24, JADE, 14);
    k.plain.post(x, z, r, 1.24, high, RED, 14);
    for (let y = 1.6; y < high - 0.3; y += 0.42) k.plain.post(x, z, r + 0.035, y, y + 0.07, 0x6c1a18, 14);
    b.collider(x - r - 0.25, x + r + 0.25, z - r - 0.25, z + r + 0.25, 0, high);
    // the carved brackets under the beam
    const s = u < 0 ? 1 : -1;
    for (const t of Math.abs(u) > 8 ? [s] : [s, -s]) {
      const pts: P3[] = [F.p(u + t * r, high - 0.05, v), F.p(u + t * (r + 1.15), high - 0.05, v), F.p(u + t * (r + 0.7), high - 0.4, v), F.p(u + t * r, high - 1.1, v)];
      for (let i = 0; i < 4; i++) k.plain.bar(pts[i], pts[(i + 1) % 4], 0.13, i === 0 ? JADE : PALE);
      k.plain.bar(pts[0], pts[2], 0.1, 0xc8a24a);
    }
  }
  yield 'gate columns';
  // a room of beams on each side, the great one between them
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-11.4, -5.6] : [5.6, 11.4];
    box(plain, F, u0, u1, 4.6, 7, -deep - 0.6, deep + 0.6, CREAM);
    box(plain, F, u0 - 0.15, u1 + 0.15, 4.55, 4.95, -deep - 0.75, deep + 0.75, PALE);
    for (const G of [F, F.turn(0, 0, 2)]) {
      const m = ((G === F ? 1 : -1) * (u0 + u1)) / 2;
      hangCell(k.art, small, G, m, 5.35, 4.9, 1.32, deep + 0.63);
    }
    const E = F.turn(s < 0 ? u0 : u1, 0, s < 0 ? 3 : 1);
    hangCell(k.art, small, E, 0, 5.35, 4.9, 1.32, 0.03);
    temple(w, F, u0, u1, -deep - 0.6, deep + 0.6, 7.6, 2.1, ORANGE, 0.95);
    solid(b, F, u0, u1, -deep - 0.6, deep + 0.6, 4.55, 8.6, false);
  }
  box(plain, F, -6.9, 6.9, 6.4, 9.2, -deep - 0.75, deep + 0.75, CREAM);
  box(plain, F, -7, 7, 6.35, 6.7, -deep - 0.85, deep + 0.85, PALE);
  for (const G of [F, F.turn(0, 0, 2)]) {
    for (const s of [-1, 1]) hangCell(k.art, paintedBeam, G, s * 4.75, 7.25, 4.1, 1.4, deep + 0.79);
    ['中', '國', '城'].forEach((c, i) => hangCell(k.art, k.art.cell(110, 110, han(c, '#e8b83c', '#7a5414')), G, (i - 1) * 1.75, 7.35, 1.2, 1.2, deep + 0.81));
  }
  temple(w, F, -6.9, 6.9, -deep - 0.75, deep + 0.75, 9.9, 3.1, ORANGE, 1.35);
  solid(b, F, -7, 7, -deep - 0.8, deep + 0.8, 6.35, 11, false);
  yield 'gate roofs';
}

// ---- the travellers

function* statue(w: Works): Generator<string> {
  const { b, k } = w;
  const [cx, cz] = at(STATUE.x, STATUE.z);
  const ring = (r: number): P2[] => Array.from({ length: 8 }, (_, i) => [cx + Math.cos(((i + 0.5) / 4) * Math.PI) * r, cz + Math.sin(((i + 0.5) / 4) * Math.PI) * r] as const);
  k.stone.prism(ring(STATUE.r), 0, 0.62, 0xb8a894, true, 0x9a8468);
  k.plain.prism(ring(STATUE.r - 0.42), 0.55, 0.66, 0x7a6a4c, true, 0x6a7a44);
  solidRing(b, ring(STATUE.r), 0, 0.64, false);
  // the rock, brown and split
  const rand = roller(97);
  const rocks: [number, number, number, number, number][] = [[0, 0, 1.75, 0.5, 2.2], [-1.05, 0.5, 1.1, 0.5, 1.6], [1.1, 0.35, 1.05, 0.5, 1.85], [0.2, -1.1, 1.2, 0.5, 1.45], [-0.4, 1.15, 0.9, 0.5, 1.2]];
  for (const [x, z, r, y0, y1] of rocks) {
    const n = 7;
    const low = Array.from({ length: n }, (_, i): P2 => [cx + x + Math.cos((i / n) * 6.283) * r * (0.9 + rand() * 0.35), cz + z + Math.sin((i / n) * 6.283) * r * (0.9 + rand() * 0.35)]);
    const high = low.map(([a, c]): P2 => [cx + x + (a - cx - x) * (0.6 + rand() * 0.2), cz + z + (c - cz - z) * (0.6 + rand() * 0.2)]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      k.plain.quad([low[j][0], y0, low[j][1]], [low[i][0], y0, low[i][1]], [high[i][0], y1, high[i][1]], [high[j][0], y1, high[j][1]], [0x6e4a34, 0x5c3c2a, 0x7c563c][i % 3]);
      k.plain.tri([high[j][0], y1, high[j][1]], [high[i][0], y1, high[i][1]], [cx + x, y1 + 0.12, cz + z], 0x84603f);
    }
  }
  b.collider(cx - 1.6, cx + 1.6, cz - 1.5, cz + 1.5, 0, 2.3);
  yield 'rock';
  const gold = washed(b, { color: 0xd2982c, roughness: 0.36, metalness: 0.55 }, 0.2);
  const G = new THREE.Group();
  // (that paint takes a colour from every corner)
  const white = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
  const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw = 0): void => {
    const g = new THREE.SphereGeometry(1, 12, 9).scale(rx, ry, rz).rotateY(yaw).translate(x, y, z);
    G.add(new THREE.Mesh(b.res.geometry(white(g)), gold));
  };
  const limb = (a: P3, c: P3, r0: number, r1 = r0): void => {
    const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...c)];
    const d = q.clone().sub(p);
    const g = new THREE.CylinderGeometry(r1, r0, d.length(), 9, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const m = p.add(q).multiplyScalar(0.5);
    G.add(new THREE.Mesh(b.res.geometry(white(g.translate(m.x, m.y, m.z))), gold));
  };
  // the white horse, stepping towards the road (-z), and the monk on it
  const y = 2.25;
  ball(0, y + 1.55, 0.05, 0.46, 0.5, 1.02);
  ball(0, y + 1.62, -0.72, 0.42, 0.5, 0.46);
  ball(0, y + 1.62, 0.78, 0.45, 0.5, 0.46);
  limb([0, y + 1.75, -0.9], [0, y + 2.65, -1.42], 0.36, 0.2);
  ball(0, y + 2.66, -1.68, 0.17, 0.2, 0.42);
  for (const s of [-1, 1]) limb([s * 0.1, y + 2.8, -1.45], [s * 0.13, y + 3.04, -1.42], 0.07, 0.02);
  limb([0, y + 2.75, -1.28], [0, y + 1.95, -0.62], 0.12, 0.08);
  for (const [sx, z0, z1, lift] of [[-0.25, -0.78, -0.92, 0], [0.25, -0.78, -1.25, 0.42], [-0.25, 0.82, 0.62, 0], [0.25, 0.82, 1.05, 0]] as const) {
    limb([sx, y + 1.45, z0], [sx, y + 0.74 + lift * 0.6, (z0 + z1) / 2 + 0.05], 0.18, 0.11);
    limb([sx, y + 0.74 + lift * 0.6, (z0 + z1) / 2 + 0.05], [sx, y + 0.04 + lift, z1], 0.1, 0.08);
    ball(sx, y + 0.06 + lift, z1 - 0.03, 0.12, 0.08, 0.14);
  }
  limb([0, y + 1.85, 1.16], [0, y + 1.1, 1.52], 0.14, 0.05);
  limb([0, y + 1.95, 0.08], [0, y + 3.05, 0], 0.46, 0.27);
  for (const s of [-1, 1]) {
    limb([s * 0.3, y + 2.2, -0.05], [s * 0.52, y + 1.5, -0.32], 0.19, 0.12);
    limb([s * 0.3, y + 2.95, 0], [s * 0.4, y + 2.5, -0.32], 0.13, 0.11);
    limb([s * 0.4, y + 2.5, -0.32], [s * 0.05, y + 2.62, -0.5], 0.11, 0.07);
  }
  ball(0, y + 3.3, 0, 0.2, 0.25, 0.21);
  limb([0, y + 3.42, 0], [0, y + 3.8, 0], 0.26, 0.15);
  limb([0, y + 1.85, 0.3], [0, y + 1.35, 0.4], 0.52, 0.62);
  /** One on foot: where, how high the ground, which way, how stout. */
  const walker = (x: number, z: number, y0: number, yaw: number, fat: number, arms: readonly [P3, P3][]): void => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const q = (u: number, h: number, v: number): P3 => [x + u * c + v * s, y0 + h, z - u * s + v * c];
    for (const m of [-1, 1]) {
      limb(q(m * 0.15 * fat, 0.85, 0), q(m * 0.18, 0.05, m * 0.2), 0.17 * fat, 0.1);
      limb(q(m * 0.18, 0.07, m * 0.2 + 0.12), q(m * 0.18, 0.05, m * 0.2 - 0.05), 0.08, 0.1);
    }
    limb(q(0, 0.7, 0), q(0, 1.5, 0), 0.34 * fat, 0.27 * fat);
    if (fat > 1.2) ball(...q(0, 1.05, 0.12), 0.42, 0.4, 0.42);
    ball(...q(0, 1.78, 0.03), 0.19, 0.23, 0.2);
    for (const [e, hand] of arms) {
      const m = Math.sign(e[0]) || 1;
      limb(q(m * 0.28 * fat, 1.42, 0), q(...e), 0.11, 0.09);
      limb(q(...e), q(...hand), 0.09, 0.06);
    }
  };
  // the monkey in front, a hand over his eyes and his staff on his shoulder; the pig with his rake; the last with the loads on a pole
  walker(1.15, -0.75, 1.95, Math.PI - 0.35, 0.92, [[[-0.5, 1.6, 0.2], [-0.12, 1.92, 0.24]], [[0.5, 1.2, 0.1], [0.4, 1.5, 0.22]]]);
  limb([0.45, 3.1, -1.25], [1.7, 3.75, 0.3], 0.045);
  walker(-1.2, -0.35, 1.72, Math.PI + 0.3, 1.32, [[[-0.55, 1.1, 0.2], [-0.3, 1.4, 0.35]], [[0.58, 1.1, 0.15], [0.5, 1.45, 0.35]]]);
  ball(-1.28, 3.47, -0.6, 0.08, 0.07, 0.12);
  limb([-1.75, 1.95, -0.7], [-1.62, 4.15, -0.5], 0.045);
  limb([-1.98, 4.1, -0.52], [-1.26, 4.14, -0.5], 0.05);
  for (let i = 0; i < 6; i++) limb([-1.94 + i * 0.13, 4.1, -0.52], [-1.94 + i * 0.13, 3.86, -0.62], 0.025);
  walker(0.25, 1.45, 1.5, Math.PI, 1.1, [[[-0.5, 1.35, 0.15], [-0.3, 1.62, 0.12]], [[0.5, 1.35, 0.15], [0.3, 1.62, 0.12]]]);
  limb([-0.95, 3.12, 1.42], [1.45, 3.12, 1.42], 0.045);
  for (const s of [-1, 1]) {
    ball(0.25 + s * 1.12, 2.45, 1.42, 0.27, 0.3, 0.27);
    limb([0.25 + s * 1.12, 2.7, 1.42], [0.25 + s * 1.12, 3.12, 1.42], 0.02);
  }
  G.position.set(cx, 0, cz);
  G.traverse((o) => (o.castShadow = true));
  b.add(G);
  yield 'travellers';
}

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  const [dx] = at(DRIVE.x, 0);
  driveway(b, [[dx, DRIVE.z0 - O.z], [dx, (DRIVE.z0 + DRIVE.z1) / 2 - O.z], [dx, DRIVE.z1 - O.z]], DRIVE.wide);
  // (between the gate and the street the drive crosses the sidewalk and its strip of gravel)
  deck(b, near([[DRIVE.x - 4.4, -1271.4], [DRIVE.x + 4.4, -1271.4], [DRIVE.x + 3.9, -1263.6], [DRIVE.x - 3.9, -1263.6]], O), 0.17, '#6b6864', '#5d5a57', 8);
  // the paving round the statue and along the fronts
  deck(b, near([[-2119, -1199.4], [-2096, -1199.4], [-2096, -1178.9], [-2117.2, -1178.5], [-2119, -1180]], O), 0.02, '#8f5f4c', '#744a3a', 2.4);
  deck(b, near([[-2156.4, -1175.2], [-2123.2, -1176.2], [-2117, -1178.6], [-2117.6, -1172], [-2123.4, -1169.4], [-2156.4, -1168.4]], O), 0.018, '#a59b8b', '#8a8072', 2.4);
  deck(b, near([[-2096.6, -1178.8], [-2090.6, -1177.2], [-2057.4, -1178], [-2057.4, -1171.2], [-2091, -1170.3], [-2096, -1172.6]], O), 0.018, '#a59b8b', '#8a8072', 2.4);
  const rows: number[] = [];
  for (const s of [-1, 1]) {
    const x = DRIVE.x + s * (STRIPS.off + STRIPS.wide / 2);
    const [x0, z0] = at(x - STRIPS.wide / 2, STRIPS.z0);
    const [x1, z1] = at(x + STRIPS.wide / 2, STRIPS.z1);
    k.stone.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, 0.16, 0xc8c2b6, true, 0x8a7a5c);
    b.collider(x0, x1, z0, z1, 0, 0.16, false);
    for (let i = 0; i < 7; i++) rows.push(FAN, x, STRIPS.z0 + 3 + i * 6.4, 7.6 + ((i * 5) % 3) * 0.6);
    for (let i = 0; i < 12; i++) if (i % 3 !== 1) rows.push(HEDGE, x, STRIPS.z0 + 1.6 + i * 3.7, 0);
    for (const [u, v] of [[8.6, 4.2], [11.6, 4.4], [8.6, -4], [11.8, -4.2]] as const) rows.push(SHRUB, GATE.x + s * u, GATE.z + v, 1);
  }
  yield* plant(b, rows, O, blocked);
  const who = (x: number, z: number, yaw: number): { x: number; y: number; z: number; yaw: number; pose: 'talk' } => ({ x: x - O.x, y: 0, z: z - O.z, yaw, pose: 'talk' });
  standers(b, 'ct-front', [who(-2103.6, -1196.6, -2.5), who(-2104.6, -1197.2, 0.9), who(-2134, -1174.6, 0.7), who(-2133, -1173.9, -2.3), who(-2080.4, -1175.4, 1.4), who(-2079.2, -1175.2, -1.7), who(-2046.4, -1188.6, 0.4)]);
  yield 'plaza grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* longHouse(w);
  yield* corners(w);
  yield* gate(w);
  yield* statue(w);
  yield* w.lay({ up: { glow: 0xffd49a, night: 0.4, y: 0, reach: 8 }, night: 0.26 });
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { ...PLAZA, seenFrom: 700, paving: null, estimate: { vertices: 60000, geometryMB: 4, canvasMB: 14 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
