// Palace Station's tower: two long fronts of tall windows between flat columns, arches in the top row, ends of banded stone, dark mansards edged with bulbs,
// three round glass elevators on the front (the middle one in a line of red neon) and the name on the parapet. Numbers: palaceStationPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SLAB_FONT, words } from './boneyardKit.ts';
import { boxOf, pierced, raised, surround } from './civicKit.ts';
import type { Hole } from './civicKit.ts';
import { Frame, box, hangCell, sheetOf } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { PALACE as W } from './palaceStationPlan.ts';
import { fill } from './placeKit.ts';
import { curtain, shine } from './towerGlass.ts';
import type { Panes } from './towerGlass.ts';

const [WALL, LIGHT, SHADE, SLATES, CAP] = [0xd8cdb9, 0xebe3d3, 0xc3b7a1, 0x4c3a33, 0x5d4a41];
const [RED, BULB, WARM] = [0xe0241a, 0xff8f4a, 0xffc46a];
const t = W.tower;

/** A word as on their signs: the first letter tall, the rest smaller on the same line. `w` and `h`: of the whole word. */
export function smallCaps(k: Kit, F: Frame, word: string, u: number, y: number, v: number, w: number, h: number, d: number, face: number, edge: number, front: Faces = k.glow): void {
  const first = (w / word.length) * 1.12;
  const rest = w - first - 0.12 * h;
  const low = h * 0.76;
  raised(k, F, words(word[0].toUpperCase(), SLAB_FONT, first, h), u - w / 2 + first / 2, y + h / 2, v, d, face, edge, front);
  raised(k, F, words(word.slice(1).toUpperCase(), SLAB_FONT, rest, low), u + w / 2 - rest / 2, y + low / 2, v, d, face, edge, front);
}

// one window: three rows of small panes over a taller one, white bars; at night every second or third room is lit
const day: Panes = {
  cols: 4, rows: 4, w: 256, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const [x, y] = [i * pw, j * ph];
      const c = 34 + ((i * 7 + j * 5) % 4) * 6;
      fill(g, `rgb(${c},${c + 9},${c + 20})`, x, y, pw, ph);
      fill(g, `rgb(${c - 10},${c - 6},${c})`, x, y + ph * 0.47, pw, ph * 0.08);
      if ((i + j * 3) % 5 === 0) fill(g, 'rgba(214,200,176,0.35)', x, y, pw, ph * 0.2);
      for (const q of [0.33, 0.66]) fill(g, '#cfc8ba', x + pw * q - 1, y, 2.4, ph);
      for (const q of [0.16, 0.32, 0.47, 0.55, 0.72]) fill(g, '#cfc8ba', x, y + ph * q - 1, pw, 2.2);
    }
  },
};
const surface: Panes = {
  cols: 4, rows: 4, w: 128, h: 128,
  paint(g, pw, ph) {
    fill(g, shine(0.24, 1), 0, 0, 128, 128);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      for (const q of [0.33, 0.66]) fill(g, shine(1, 0), (i + q) * pw - 0.5, j * ph, 1.4, ph);
      for (const q of [0.16, 0.32, 0.47, 0.55, 0.72]) fill(g, shine(1, 0), i * pw, (j + q) * ph - 0.5, pw, 1.3);
    }
  },
};
const night = (b: DistrictBuilder): Panes => ({
  cols: 16, rows: 16, w: 512, h: 512,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) for (const s of [0, 1]) {
      const r = b.rand();
      if (r > 0.3) continue;
      g.globalAlpha = 0.4 + r * 1.8;
      fill(g, ['#ffb870', '#ffcf94', '#ff9f58', '#f0dcc0'][Math.floor(r * 97) % 4], i * pw + 1, (j + s * 0.55) * ph + 1, pw - 2, ph * 0.43);
      g.globalAlpha = 1;
    }
  },
});

/** A half round tower of glass: a lift with its rings and its dark shaft behind. */
function lift(glass: Faces, f: Faces, F: Frame, u: number, r: number, v: number, y0: number, y1: number): void {
  const n = 10;
  const at = (i: number, y: number, k = 1): P3 => F.p(u - Math.cos((i / n) * Math.PI) * r * k, y, v + Math.sin((i / n) * Math.PI) * r * k);
  for (let i = 0; i < n; i++) glass.quad(at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1), 0x9fc4d8, i * 0.4, (i + 1) * 0.4, y0 / t.row, y1 / t.row);
  for (let y = y0 + 1.4; y < y1; y += t.row / 2) for (let i = 0; i < n; i++) f.quad(at(i, y, 1.03), at(i + 1, y, 1.03), at(i + 1, y + 0.16, 1.03), at(i, y + 0.16, 1.03), 0x8d98a0);
  for (const [a, b, k] of [[y1, y1 + 0.7, 1.14], [y1 + 0.7, y1 + 1.7, 1.02]] as const) for (let i = 0; i < n; i++) f.quad(at(i, a, k), at(i + 1, a, k), at(i + 1, b, k), at(i, b, k), a > y1 ? SHADE : LIGHT);
  for (let i = 0; i < n; i++) f.tri(F.p(u, y1 + 1.7, v), at(i, y1 + 1.7, 1.02), at(i + 1, y1 + 1.7, 1.02), LIGHT);
}

/** A dark roof that leans in on all four sides, a line of bulbs along its edges. */
function mansard(k: Kit, f: Faces, F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, inn: number): void {
  const low: P3[] = [[u0, y0, v1], [u1, y0, v1], [u1, y0, v0], [u0, y0, v0]];
  const top: P3[] = [[u0 + inn, y1, v1 - inn], [u1 - inn, y1, v1 - inn], [u1 - inn, y1, v0 + inn], [u0 + inn, y1, v0 + inn]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    sheetOf(f, F, low[i], low[j], top[j], top[i], SLATES);
    const strings: [P3, P3][] = [[low[i], top[i]], [top[i], top[j]]];
    for (const [a, b] of strings) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const n = Math.round(l / 0.9);
      for (let q = 0; q <= n; q++) {
        const s = q / n;
        const [x, y, z] = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
        const e = 0.13;
        k.lamp.quad(F.p(x - e, y - e, z + 0.1), F.p(x + e, y - e, z + 0.1), F.p(x + e, y + e, z + 0.1), F.p(x - e, y + e, z + 0.1), WARM);
        k.lamp.quad(F.p(x + e, y - e, z - 0.1), F.p(x - e, y - e, z - 0.1), F.p(x - e, y + e, z - 0.1), F.p(x + e, y + e, z - 0.1), WARM);
      }
    }
  }
  sheetOf(f, F, top[0], top[1], top[2], top[3], CAP);
  box(f, F, u0 + inn - 0.2, u1 - inn + 0.2, y1, y1 + 0.35, v0 + inn - 0.2, v1 - inn + 0.2, CAP);
  box(f, F, u0 - 0.35, u1 + 0.35, y0 - 0.7, y0, v0 - 0.35, v1 + 0.35, LIGHT);
}

const BAYS: readonly (readonly [number, number])[] = [[9.9, 3.2], [16.4, 8], [25.4, 8], [34.4, 8]];

/** One long front: windows, arches, columns, the cornice. `front`: the side with the lifts and the neon. */
function* face(k: Kit, glass: Faces, f: Faces, F: Frame, front: boolean): Generator<string> {
  const back = -0.55;
  for (const s of [-1, 1]) for (const [c, w] of BAYS) {
    const u = s * c;
    const pair = w > 5;
    const [half, wide] = [w / 2, pair ? 3.1 : 2.3];
    const mids = pair ? [u - 1.95, u + 1.95] : [u];
    // the glass behind the whole bay, a cell of the picture to each window and each row
    for (const [i, m] of mids.entries()) glass.quad(F.p(m - wide / 2 - 0.1, t.foot, back), F.p(m + wide / 2 + 0.1, t.foot, back), F.p(m + wide / 2 + 0.1, t.cornice - 0.6, back), F.p(m - wide / 2 - 0.1, t.cornice - 0.6, back), 0xffffff, c + i + (s > 0 ? 8 : 0), c + i + (s > 0 ? 9 : 1), 0, (t.cornice - 0.6 - t.foot) / t.row);
    for (let r = 0; r < t.rows; r++) {
      const y = t.foot + r * t.row;
      const holes: Hole[] = mids.map((m) => ({ u: m, w: wide, y0: y + 0.75, y1: y + t.row - 0.25 }));
      pierced(f, F, u - half, u + half, y, y + t.row, holes, 0, WALL, 0.5, LIGHT);
      boxOf(f, F, u - half, u + half, y - 0.02, y + 0.42, 0, 0.16, LIGHT);
      if (pair) boxOf(f, F, u - 0.24, u + 0.24, y + 1.3, y + t.row - 0.9, 0, 0.12, LIGHT);
    }
    const tops: Hole[] = mids.map((m) => ({ u: m, w: wide, y0: t.arch + 0.75, y1: t.arch + 6.7, arch: true }));
    pierced(f, F, u - half, u + half, t.arch, t.cornice - 0.4, tops, 0, WALL, 0.5, LIGHT);
    for (const h of tops) surround(f, F, h, 0.26, 0, 0.12, LIGHT);
    boxOf(f, F, u - half, u + half, t.arch - 0.05, t.arch + 0.5, 0, 0.2, LIGHT);
    // a ring of red neon between each pair of arches
    if (front && pair) for (const [r, c2] of [[0.62, RED], [0.3, RED]] as const) {
      const ring = Array.from({ length: 12 }, (_, i): P2 => [u + Math.cos((i / 6) * Math.PI) * r, t.arch + 6.4 + Math.sin((i / 6) * Math.PI) * r]);
      for (let i = 0; i < 12; i++) { const [a, b] = [ring[i], ring[(i + 1) % 12]]; k.glow.bar(F.p(a[0], a[1], 0.2), F.p(b[0], b[1], 0.2), 0.09, c2); }
    }
    yield 'palace tower bay';
  }
  // flat columns between the bays, from the foot to the cornice
  for (const s of [-1, 1]) for (const c of [7.8, 11.9, 20.9, 29.9, 38.4]) {
    const u = s * c;
    boxOf(f, F, u - 0.5, u + 0.5, t.foot, t.cornice - 1, 0, 0.62, LIGHT);
    boxOf(f, F, u - 0.68, u + 0.68, t.cornice - 1.5, t.cornice - 0.7, 0, 0.85, LIGHT);
  }
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-38.9, -7.4] : [7.4, 38.9];
    boxOf(f, F, a, b, t.cornice - 0.7, t.cornice + 0.5, 0, 0.9, LIGHT);
    boxOf(f, F, a, b, t.cornice + 0.5, t.cornice + 0.9, 0, 1.3, SHADE);
    for (let u = a + 0.6; u < b; u += 1.5) boxOf(f, F, u - 0.22, u + 0.22, t.cornice + 0.05, t.cornice + 0.5, 0.9, 1.2, SHADE);
    // a rail of stone on the parapet, a line of white light under it
    box(f, F, a, b, t.cornice + 1.9, t.cornice + 2.1, 0.5, 0.85, LIGHT);
    for (let u = a + 0.4; u < b; u += 1.1) box(f, F, u - 0.12, u + 0.12, t.cornice + 0.9, t.cornice + 1.9, 0.6, 0.78, LIGHT);
    box(k.lamp, F, a, b, t.cornice + 0.92, t.cornice + 1, 1.2, 1.28, 0xfff4e2);
  }
  yield 'palace tower cornice';
}

export function* tower(b: DistrictBuilder, k: Kit): Generator<string> {
  const O = W.origin;
  const yaw = Math.atan2(t.out[0], t.out[1]);
  const M = new Frame(t.x - O.x, t.z - O.z, yaw);
  const F = M.at(0, t.deep);
  const B = M.turn(0, -t.deep, 2);
  const [glass, f] = [new Faces(), new Faces()];
  const mid = t.half - t.end;
  // what the fronts stand before: the body, to the roof
  const ring = ([[-t.half, t.deep], [t.half, t.deep], [t.half, -t.deep], [-t.half, -t.deep]] as const).map(([u, v]) => M.g(u, v));
  box(f, M, -t.half + 0.6, t.half - 0.6, 0, t.foot, -t.deep + 0.6, t.deep - 0.6, WALL);
  box(f, M, -mid, mid, t.cornice - 0.6, t.cornice + 0.9, -t.deep + 0.7, t.deep - 0.7, 0xbab2a4);
  footprintColliders(b, ring, 0, t.cornice);
  // the ground floor below the rooms: a foot of darker stone, flat columns, tall lobby windows between them
  const lobby = k.art.cell(120, 190, (g, w, h, dark) => {
    fill(g, dark ? '#efc68e' : '#34444e', 0, 0, w, h);
    fill(g, dark ? '#9a6a3e' : '#1f2a31', 0, h * 0.8, w, h * 0.2);
    if (dark) for (let i = 0; i < 4; i++) fill(g, '#fff2d6', w * (0.12 + i * 0.22), h * 0.12, w * 0.08, h * 0.03);
    for (const q of [0, 0.333, 0.667, 1]) fill(g, '#e2d9c6', w * q - 3, 0, 6, h);
    for (const q of [0, 0.3, 0.65, 0.985]) fill(g, '#e2d9c6', 0, h * q, w, 5);
  });
  for (const G of [F, B]) for (const s of [-1, 1]) for (const c of [12, 19, 26, 33]) {
    hangCell(k.art, lobby, G, s * c, 1.1, 3.6, 5.6, -0.42);
    for (const q of [-3.1, 3.1]) boxOf(f, G, s * c + q - 0.45, s * c + q + 0.45, 0, t.foot, -0.6, 0.1, LIGHT);
    boxOf(f, G, s * c - 3.5, s * c + 3.5, 0, 0.9, -0.6, -0.3, SHADE);
    boxOf(f, G, s * c - 2.1, s * c + 2.1, 6.8, 7.2, -0.6, -0.2, LIGHT);
    boxOf(f, G, s * c - 3.5, s * c + 3.5, t.foot - 0.7, t.foot, -0.6, 0.3, LIGHT);
  }
  yield* face(k, glass, f, F, true);
  yield* face(k, glass, f, B, false);
  // the ends: stone in broad bands with a dark joint between them, a tall slot of windows on the outer side
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-t.half, -mid] : [mid, t.half];
    box(f, M, u0 + 0.35, u1 - 0.35, 0, t.cornice + 2, -t.deep - 0.75, t.deep + 0.75, 0x9d917d);
    const n = 24;
    const step = (t.cornice + 1.4) / n;
    for (let i = 0; i < n; i++) box(f, M, u0, u1, i * step + 0.14, (i + 1) * step - 0.06, -t.deep - 1.1, t.deep + 1.1, i % 2 ? WALL : 0xdfd5c3);
    const E = M.turn(s < 0 ? u0 : u1, 0, s);
    for (const m of [-6, 0, 6]) {
      glass.quad(E.p(m - 1.1, t.foot, 0.06), E.p(m + 1.1, t.foot, 0.06), E.p(m + 1.1, t.cornice - 4, 0.06), E.p(m - 1.1, t.cornice - 4, 0.06), 0xffffff, m + 40, m + 41, 0, (t.cornice - 4 - t.foot) / t.row);
      for (const q of [-1.25, 1.25]) box(f, E, m + q - 0.16, m + q + 0.16, t.foot - 0.3, t.cornice - 3.6, 0, 0.2, LIGHT);
    }
    mansard(k, f, M, u0 - 0.2, u1 + 0.2, -t.deep - 1.3, t.deep + 1.3, t.cornice + 2.2, t.mansard, 3.1);
    const c = (u0 + u1) / 2;
    lift(glass, f, F, c, 1.75, 1.05, t.foot, t.cornice + 1.6);
    // the little arched window in the mansard over it
    boxOf(f, F, c - 1.5, c + 1.5, t.cornice + 3.3, t.cornice + 7.2, -2.6, 0.9, LIGHT);
    plateArch(k, f, F, c, t.cornice + 3.8, 1.8, 3, 0.94);
    yield 'palace tower end';
  }
  // the middle: a bay that stands out, tall arched windows either side of the lift, the mansard and the spire
  for (const [G, front] of [[F, true], [B, false]] as const) {
    const holes: Hole[] = [-4.6, 4.6].map((u) => ({ u, w: 1.7, y0: t.cornice - 13, y1: t.cornice + 4.6, arch: true }));
    pierced(f, G, -7.2, 7.2, 0, t.cornice + 6, holes, 1.3, LIGHT, 0.4);
    for (const s of [-1, 1]) sheetOf(f, G, [s * 7.2, 0, s > 0 ? 1.3 : 0], [s * 7.2, 0, s > 0 ? 0 : 1.3], [s * 7.2, t.cornice + 6, s > 0 ? 0 : 1.3], [s * 7.2, t.cornice + 6, s > 0 ? 1.3 : 0], LIGHT);
    for (const h of holes) {
      surround(f, G, h, 0.3, 1.3, 0.16, LIGHT);
      glass.quad(G.p(h.u - 0.9, h.y0, 0.92), G.p(h.u + 0.9, h.y0, 0.92), G.p(h.u + 0.9, h.y1, 0.92), G.p(h.u - 0.9, h.y1, 0.92), 0xffffff, h.u + 60, h.u + 60.8, 0, 17.6 / t.row);
    }
    for (const u of [-6.6, -2.95, 2.95, 6.6]) boxOf(f, G, u - 0.3, u + 0.3, t.foot, t.cornice - 13.6, 1.3, 1.62, WALL);
    lift(glass, f, G, 0, 2.2, 1.3, t.foot, t.cornice + 3.4);
    boxOf(f, G, -7.6, 7.6, t.cornice + 6, t.cornice + 6.5, -1, 1.8, SHADE);
    if (front) {
      // up one side of the lift, round over it and down the other, twice
      for (const [r, c] of [[2.7, RED], [3.1, RED]] as const) {
        const top = t.cornice + 5.6;
        const line: P2[] = [[-r, t.foot], ...Array.from({ length: 15 }, (_, i): P2 => [-Math.cos((i / 14) * Math.PI) * r, top + Math.sin((i / 14) * Math.PI) * r]), [r, t.foot]];
        for (let i = 1; i < line.length; i++) k.glow.bar(G.p(line[i - 1][0], line[i - 1][1], 1.75), G.p(line[i][0], line[i][1], 1.75), 0.13, c);
      }
      plateArch(k, f, G, 0, t.cornice + 5.4, 3.4, 3.6, 1.7);
    }
  }
  mansard(k, f, M, -12.6, 12.6, -t.deep - 0.4, t.deep + 0.4, t.cornice + 6.6, t.crown + 1.4, 3.6);
  box(f, M, -12.2, 12.2, t.cornice + 0.9, t.cornice + 6.6, -t.deep, t.deep, WALL);
  k.metal.bar(M.p(0, t.crown + 1.4, 0), M.p(0, t.spire, 0), 0.32, 0xd6dade);
  k.glow.bar(M.p(0, t.spire, 0), M.p(0, t.spire + 0.5, 0), 0.5, 0xff3a2a);
  yield 'palace tower middle';
  // the name in bulbs, on both parapets of the front
  for (const [word, u, w] of [['Palace', -25.6, 22], ['Station', 25.8, 23]] as const) {
    box(k.metal, F, u - w / 2 - 0.4, u + w / 2 + 0.4, t.cornice + 2.2, t.cornice + 2.5, 0.1, 0.4, 0x3a2c28);
    smallCaps(k, F, word, u, t.cornice + 2.4, 0.3, w + 0.7, 5.6, 0.3, RED, 0x5e120c);
    smallCaps(k, F, word, u, t.cornice + 2.6, 0.62, w, 5.1, 0.12, BULB, RED);
  }
  glass.mesh(b, curtain(b, { day, surface, night: night(b), rough: 0.9, metal: 0.85, lean: 0.01, sky: [0.9, 0.4], foot: { color: 0x5a4026, y: t.foot, reach: 14 }, lamp: 0.95 }));
  f.mesh(b, washed(b, { roughness: 0.88, vertexColors: true }, 0.3));
  yield 'palace tower name';
}

/** A dark arched pane with pale bars. */
function plateArch(k: Kit, f: Faces, F: Frame, u: number, y: number, w: number, h: number, v: number): void {
  const pts: P2[] = [[u - w / 2, y], [u + w / 2, y], ...Array.from({ length: 11 }, (_, i): P2 => [u + Math.cos((i / 10) * Math.PI) * (w / 2), y + h - w / 2 + Math.sin((i / 10) * Math.PI) * (w / 2)])];
  k.plain.fan(pts.map(([a, q]) => F.p(a, q, v)), pts, 0x2a3038);
  for (const s of [-0.17, 0.17]) box(f, F, u + w * s - 0.05, u + w * s + 0.05, y, y + h - w * 0.18, v, v + 0.06, LIGHT);
  for (const s of [0.3, 0.6]) box(f, F, u - w / 2, u + w / 2, y + h * s - 0.05, y + h * s + 0.05, v, v + 0.06, LIGHT);
}
