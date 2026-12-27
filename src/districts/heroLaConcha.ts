// The lobby of the La Concha Motel (Paul Revere Williams, 1961), brought here in eight pieces in 2006 as the Neon Museum's front door: a thin white shell of
// steep arches over walls of glass, with the desk inside. And the low house behind it. After photographs; numbers in neonMuseumPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { HAND_FONT, Stand, words } from './boneyardKit.ts';
import type { Yard } from './boneyardKit.ts';
import { FLOOR_Y, box, hangCell, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import type { Frame, Kit } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import { paint, washed } from './heroLinqKit.ts';
import { mesh } from './heroParisKit.ts';
import { HOUSE, LINK, SHADE, SHELL } from './neonMuseumPlan.ts';
import { SANS, SCRIPT, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const { foot, tip, crown, peak, glass: GLASS } = SHELL;
const [T30, C30] = [Math.tan(Math.PI / 6), Math.cos(Math.PI / 6)];
const valley = (t: number): number => crown * (1 - t ** 2.4);
const edgeAt = (s: number): number => tip - (tip - foot * C30) * s * s;

/** One lobe in its own frame: `t` from the middle (0) to the free edge (1), `s` from one valley (-1) to the other: across, up, out. */
export function lobe(t: number, s: number): P3 {
  const x = t * edgeAt(s);
  const ridge = crown + (peak - crown) * (x / tip) ** 2;
  return [s * x * T30, ridge * (1 - s * s) + valley(t) * s * s, x];
}
/** The shell's height over a line across a lobe at `x` from the middle. */
function over(x: number, s: number): P3 {
  return lobe(x / edgeAt(s), s);
}
/** The frame of a lobe: v runs out along it. */
const lobeFrame = (F: Frame, deg: number): Frame => F.at(SHELL.u, SHELL.v, ((90 - deg) * Math.PI) / 180);
/** The wall behind the desk stands on the line where the shell was cut: v runs out over the desk to the street corner. */
export const deskFrame = (F: Frame): Frame => F.at(SHELL.u, SHELL.v, (-120 * Math.PI) / 180);

/** A smooth sheet of (n + 1) by (m + 1) points with one colour each, seen from where it runs against the clock. */
function sheet(b: DistrictBuilder, parts: readonly { n: number; m: number; at: (i: number, j: number) => P3; c: (i: number, j: number) => number; turn: boolean }[], m: THREE.Material): THREE.Mesh {
  const [pos, col, index]: [number[], number[], number[]] = [[], [], []];
  const tint = new THREE.Color();
  for (const p of parts) {
    const first = pos.length / 3;
    for (let j = 0; j <= p.m; j++) for (let i = 0; i <= p.n; i++) {
      pos.push(...p.at(i, j));
      tint.setHex(0xffffff).multiplyScalar(p.c(i, j));
      col.push(tint.r, tint.g, tint.b);
    }
    for (let j = 0; j < p.m; j++) for (let i = 0; i < p.n; i++) {
      const a = first + j * (p.n + 1) + i;
      const q = [a, a + 1, a + p.n + 2, a, a + p.n + 2, a + p.n + 1];
      index.push(...(p.turn ? [q[0], q[2], q[1], q[3], q[5], q[4]] : q));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return mesh(b, g, m);
}

const THICK = 0.17;
/** What the floodlights under the arches go through in a night, each for a while. */
const LIGHTS = [0xff2f9a, 0xff7a1e, 0x2a5bff, 0x18d05a, 0xff2424, 0xb04cff];

export function* shell(b: DistrictBuilder, k: Kit, F: Frame): Generator<string> {
  const [n, m] = [22, 12];
  const frames = SHELL.lobes.map((d) => lobeFrame(F, d));
  const grid = (L: Frame, down: number) => (i: number, j: number): P3 => {
    const [u, y, v] = lobe(j / m, (i / n) * 2 - 1);
    return L.p(u, Math.max(0, y - down), v);
  };
  // seen from over it a lobe runs outward, so its sheet lies the other way round than an upright one
  sheet(b, frames.map((L) => ({ n, m, at: grid(L, 0), c: () => 0.93, turn: true })), washed(b, { color: 0xfaf0ec, roughness: 0.88 }, 0.07));
  yield 'la concha shell';
  const under = paint(b, { color: 0xf6ebe6, emissive: LIGHTS[0], roughness: 0.9 }, 0, 0.95, 1);
  sheet(b, [
    ...frames.map((L) => ({ n, m, at: grid(L, THICK), c: (i: number, j: number) => 0.3 + 0.7 * Math.min(1, (j / m) ** 2 * (0.75 + 0.35 * Math.abs((i / n) * 2 - 1))), turn: false })),
    // the thin edge itself
    ...frames.map((L) => ({ n, m: 1, at: (i: number, j: number) => grid(L, j ? 0 : THICK)(i, m), c: () => 0.8, turn: false })),
  ], under);
  const [from, to] = [new THREE.Color(), new THREE.Color()];
  b.every((_dt, t) => {
    const s = (t / 24) % LIGHTS.length;
    const i = Math.floor(s);
    under.emissive.copy(from.setHex(LIGHTS[i])).lerp(to.setHex(LIGHTS[(i + 1) % LIGHTS.length]), Math.max(0, (s - i - 0.8) / 0.2));
  });
  yield 'la concha arches';

  // ---- the glass under each arch, its bars, the doors
  const clear = paint(b, { color: 0x8fa9b0, roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }, 0, 0);
  const panes: { bl: P3; br: P3; tr: P3; tl: P3 }[] = [];
  const bar = 0x33363a;
  const cols = 16;
  for (const [q, L] of frames.entries()) {
    const open = q < 2;
    const at = (i: number): P3 => over(GLASS, ((i / cols) * 2 - 1) * 0.985);
    for (let i = 0; i < cols; i++) {
      const [p, r] = [at(i), at(i + 1)];
      const door = open && i >= cols / 2 - 2 && i < cols / 2 + 2;
      const y0 = door ? 2.5 : 0;
      const [h0, h1] = [Math.max(0.02, p[1] - THICK), Math.max(0.02, r[1] - THICK)];
      if (Math.min(h0, h1) <= y0) continue;
      panes.push({ bl: L.p(p[0], y0, GLASS), br: L.p(r[0], y0, GLASS), tr: L.p(r[0], h1, GLASS), tl: L.p(p[0], h0, GLASS) });
    }
    for (let i = 0; i <= cols; i += 2) {
      const [u, y] = at(i);
      if (y > 0.5) box(k.plain, L, u - 0.035, u + 0.035, open && i === cols / 2 ? 2.5 : 0, y - THICK + 0.02, GLASS - 0.09, GLASS + 0.05, bar, false);
    }
    const w = over(GLASS, 0.74)[0];
    box(k.plain, L, -w, w, 2.46, 2.56, GLASS - 0.08, GLASS + 0.05, bar);
    const half = Math.abs(at(cols / 2 + 2)[0]);
    if (open) {
      // two leaves, folded back against the glass beside them
      for (const s of [-1, 1]) {
        const D = L.at(s * half, GLASS + 0.05, s * 1.95);
        const [u0, u1] = s > 0 ? [-half + 0.06, 0] : [0, half - 0.06];
        for (const [a, c, y0, y1] of [[u0, u0 + 0.07, 0.05, 2.42], [u1 - 0.07, u1, 0.05, 2.42], [u0, u1, 0.05, 0.26], [u0, u1, 2.32, 2.42], [u0, u1, 1.02, 1.1]]) box(k.plain, D, a, c, y0, y1, -0.03, 0.03, bar);
        panes.push({ bl: D.p(u0, 0.05, 0), br: D.p(u1, 0.05, 0), tr: D.p(u1, 2.42, 0), tl: D.p(u0, 2.42, 0) });
        solid(b, D, u0, u1, -0.05, 0.05, 0, 2.4);
        solid(b, L, s > 0 ? half : -4.55, s > 0 ? 4.55 : -half, GLASS - 0.1, GLASS + 0.08, 0, 3);
      }
    } else solid(b, L, -4.55, 4.55, GLASS - 0.1, GLASS + 0.08, 0, 3);
    if (q === 1) hangCell(k.art, k.art.cell(120, 52, (g, W, H) => type(g, '770', W / 2, H / 2, W * 0.9, H * 0.9, { color: '#f4f4f0' })), L, 0.62, 2.9, 0.95, 0.41, GLASS + 0.04);
    // the two feet of the lobe, where its edge comes down
    for (const s of [-1, 1]) solid(b, L, s * foot * 0.5 - 0.4, s * foot * 0.5 + 0.4, foot * C30 - 0.7, foot * C30 + 0.35, 0, 1.6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(panes.flatMap((p) => [...p.bl, ...p.br, ...p.tr, ...p.bl, ...p.tr, ...p.tl]), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(panes.length * 18).fill(1), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(panes.length * 12), 2));
  g.computeVertexNormals();
  mesh(b, g, clear).castShadow = false;
  yield 'la concha glass';
}

const poster = (top: string, name: string, bg: string, ink: string): Paint => (g, w, h) => {
  fill(g, '#1b1a1d', 0, 0, w, h);
  fill(g, bg, 3, 3, w - 6, h - 6);
  type(g, top, w / 2, h * 0.16, w * 0.8, h * 0.12, { font: SANS, color: ink });
  type(g, name, w / 2, h * 0.46, w * 0.88, h * 0.3, { font: SCRIPT, color: ink });
  disc(g, ink, w / 2, h * 0.78, h * 0.1);
  disc(g, bg, w / 2, h * 0.78, h * 0.06);
};
const shelves: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#d9c7a4' : '#e9e4da', 0, 0, w, h);
  const c = ['#e8488a', '#2f6fc4', '#f2c230', '#1f1f24', '#36a08c', '#f4f2ec', '#c8322c'];
  for (let r = 0; r < 4; r++) {
    fill(g, '#8a6a48', 0, h * (0.24 + r * 0.245), w, 4);
    for (let i = 0; i < 15; i++) {
      const [x, t] = [w * (0.02 + i * 0.065), r === 1 ? 0.1 : 0.14 + ((i * 7 + r) % 3) * 0.02];
      fill(g, c[(i * 3 + r * 5) % 7], x, h * (0.24 + r * 0.245 - t), w * (r === 1 ? 0.036 : 0.05), h * t);
      if (r === 1) fill(g, '#ffffff', x + w * 0.036, h * (0.24 + r * 0.245 - t * 0.7), w * 0.01, h * t * 0.4);
    }
  }
};

/** The room under the shell: a white wall where it was cut, the desk with the motel's old name over it, shelves and shirts. Then the link and the house. */
export function* lobby(b: DistrictBuilder, k: Kit, y: Yard, F: Frame): Generator<string> {
  const D = deskFrame(F);
  const P = k.plain;
  // polished concrete, a hair over the gravel round it
  const feet = SHELL.lobes.flatMap((d) => [-1, 1].map((s) => lobeFrame(F, d).g(s * foot * 0.5, foot * C30)));
  P.flat([feet[0], ...feet.slice(1)].filter((p, i, all) => all.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.1) === i), FLOOR_Y + 0.012, true, 0xbdb6aa);
  // the wall, up to the shell's valley, and its back over the link's roof
  const n = 18;
  const line = (i: number): P2 => {
    const u = -foot + (2 * foot * i) / n;
    return [u, Math.max(0.02, valley(Math.abs(u) / foot) - 0.02)];
  };
  for (let i = 0; i < n; i++) {
    const [p, q] = [line(i), line(i + 1)];
    sheetOf(k.lamp, D, [p[0], 0, 0.06], [q[0], 0, 0.06], [q[0], q[1], 0.06], [p[0], p[1], 0.06], 0x8f8678);
    sheetOf(P, D, [q[0], 0, -0.06], [p[0], 0, -0.06], [p[0], p[1], -0.06], [q[0], q[1], -0.06], 0xe4e4e0);
  }
  solid(b, D, -foot + 0.3, foot - 0.3, -0.12, 0.12, 0, 4);
  // the desk of pale wood with a dark top
  box(P, D, -2.7, 2.7, 0, 1.02, 1.62, 2.3, 0xb98c56);
  box(k.lamp, D, -2.7, 2.7, 0.04, 0.09, 2.3, 2.33, 0xe8b070);
  box(P, D, -2.8, 2.8, 1.02, 1.08, 1.55, 2.4, 0x2c2a2a);
  for (let u = -2.25; u < 2.6; u += 0.9) box(P, D, u - 0.012, u + 0.012, 0, 1.02, 2.3, 2.315, 0x7a5a36);
  solid(b, D, -2.8, 2.8, 1.55, 2.4, 0, 1.08);
  for (const u of [-1.4, 1.2]) {
    box(P, D, u - 0.2, u + 0.2, 1.08, 1.14, 1.75, 2.05, 0x24262b);
    box(k.lamp, D, u - 0.22, u + 0.22, 1.2, 1.5, 1.84, 1.87, 0x9db8d0);
  }
  // `La Concha` in black on yellow, between two of the motel's yellow wedges
  y.lit({ c: 0xfff0c0, power: 0.75, reach: 40 });
  const B = new Stand(D, 0, 0.1);
  y.box(B, -2.05, 2.05, 1.95, 3.3, 0, 0.1, 0xb48a1c, { front: 0xf0c22c });
  y.cut(B, words('La Concha', HAND_FONT, 3.7, 1.05), { face: 0x17171a, d: 0.05 }, 0, 2.62, 0.1);
  for (const s of [-1, 1]) for (const [u, h] of [[2.55, 3.1], [3.15, 2.7]]) {
    y.quad(B, [s * u - 0.02, 1.75, 0.14], [s * u + 0.02, 1.75, 0.14], [s * u + 0.3, h + 0.4, 0.14], [s * u - 0.3, h + 0.4, 0.14], 0xf4cc34, { bulbs: 0.11, lamp: 0.9 });
  }
  hangCell(k.art, k.art.cell(205, 164, shelves), D, 5.3, 0.25, 2.6, 2, 0.1);
  box(P, D, 4, 6.6, 0, 0.25, 0.06, 0.46, 0x8a6a48);
  solid(b, D, 4, 6.6, 0, 0.5, 0, 1.5);
  for (const [i, [a, c, d, e]] of ([['LAS VEGAS', 'Stardust', '#5a2f86', '#f6d24a'], ['TONIGHT', 'Moulin Rouge', '#f2b6cf', '#7a1430'], ['THE', 'La Concha', '#f4efe4', '#c22c2c']] as const).entries()) hangCell(k.art, k.art.cell(84, 116, poster(a, c, d, e)), D, -3.6 - i * 1.05, 1.15, 0.85, 1.17, 0.1);
  // a rail of shirts
  const R = D.at(-6.7, 1.35, 0.16);
  box(k.metal, R, -0.8, 0.8, 1.34, 1.38, -0.02, 0.02, 0xb9bcc0);
  for (const u of [-0.8, 0.8]) box(k.metal, R, u - 0.02, u + 0.02, 0, 1.38, -0.02, 0.02, 0xb9bcc0, false);
  for (let i = 0; i < 13; i++) box(P, R, -0.74 + i * 0.12, -0.68 + i * 0.12, 0.62, 1.32, -0.24, 0.24, [0xe8488a, 0xf4f2ec, 0x2f6fc4, 0x3a3a44, 0xf2c230][(i * 2) % 5]);
  solid(b, R, -0.85, 0.85, -0.28, 0.28, 0, 1.38);
  for (const [u, v] of [[-1.6, 3.6], [1.6, 3.6], [0, 5.6], [-3.4, 1.4], [3.4, 1.4]]) box(k.lamp, D, u - 0.09, u + 0.09, 3.66, 3.8, v - 0.09, v + 0.09, 0xffe2b0);
  const [lx, lz] = D.g(0, 3.4);
  b.light(0xffdca8, 7, 14, lx, 3.2, lz, 0.2);
  yield 'la concha desk';

  // ---- the dark glass link and the house
  const link = LINK.map(([u, v]) => F.g(u, v));
  const inner = (ring: readonly P2[], d: number): P2[] => {
    const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]);
    return ring.map((p) => [p[0] + (p[0] - c[0]) * d, p[1] + (p[1] - c[1]) * d] as const);
  };
  P.wall([...link, link[0]], 0, 4.55, { c: 0x2c343a, m: 1e6 });
  P.prism(inner(link, 0.03), 4.55, 4.95, 0xeef0ee, true);
  solidRing(b, link, 0, 4.9);
  for (const [i, j] of [[0, 1], [2, 3]]) {
    const [p, q] = [LINK[i], LINK[j]];
    const m = 5;
    for (let s = 0; s <= m; s++) {
      const [u, v] = [p[0] + ((q[0] - p[0]) * s) / m, p[1] + ((q[1] - p[1]) * s) / m];
      const [x, z] = F.g(u, v);
      P.box(x, 2.28, z, 0.09, 4.5, 0.09, F.yaw, 0x565c60, false);
    }
  }
  const { u0, u1, v0, v1, h } = HOUSE;
  const [white, teal] = [0xdce3e4, 0x35a7bd];
  box(P, F, u0, u1, 0, h, v0, v1, white, false);
  box(P, F, u0 - 0.05, u1 + 0.05, h, h + 0.42, v0 - 0.05, v1 + 0.05, teal);
  box(P, F, u0 + 0.2, u1 - 0.2, h + 0.42, h + 0.44, v0 + 0.2, v1 - 0.2, 0xe9eceb);
  for (const [u, v, w, d, t] of [[11, 0.6, 1.8, 1.4, 1], [14, 1.4, 1.7, 1.4, 1.1], [17.8, -1.5, 1.6, 1.2, 0.9], [12.4, 6.2, 1.8, 1.4, 1]]) box(P, F, u - w / 2, u + w / 2, h + 0.44, h + 0.44 + t, v - d / 2, v + d / 2, 0xb8bcbb);
  solid(b, F, u0, u1, v0, v1, 0, h + 0.4);
  const win: Paint = (g, W, H, dark) => {
    fill(g, '#5a6064', 0, 0, W, H);
    fill(g, dark ? '#e8c68a' : '#33424c', W * 0.05, H * 0.05, W * 0.42, H * 0.9);
    fill(g, dark ? '#d9b67c' : '#3c4e59', W * 0.53, H * 0.05, W * 0.42, H * 0.9);
  };
  const glazed = k.art.cell(120, 96, win);
  const staff = k.art.cell(110, 232, (g, W, H, dark) => {
    fill(g, dark ? '#6b7f86' : '#8fa3a9', 0, 0, W, H);
    fill(g, '#5a6a70', W * 0.06, H * 0.03, W * 0.88, H * 0.94);
    fill(g, dark ? '#8fa3a9' : '#b4c4c8', W * 0.1, H * 0.05, W * 0.8, H * 0.9);
    fill(g, '#f2f0ea', W * 0.2, H * 0.28, W * 0.6, H * 0.14);
    type(g, 'STAFF', W / 2, H * 0.32, W * 0.5, H * 0.06, { color: '#23262a' });
    type(g, 'ONLY', W / 2, H * 0.385, W * 0.5, H * 0.06, { color: '#23262a' });
    fill(g, '#3a3f42', W * 0.8, H * 0.52, W * 0.06, H * 0.1);
  });
  const N = F.turn(0, v0, 2);
  for (const u of [-10.4, -13.6, -20.6]) hangCell(k.art, glazed, N, u, 1.1, 1.9, 1.5, 0.03);
  hangCell(k.art, staff, N, -17.2, 0, 1.05, 2.2, 0.03);
  const E = F.turn(u1, 0, 1);
  for (const v of [-6.6, -3.6, 0.4, 3.2]) hangCell(k.art, glazed, E, v, 0.35, 2.4, 2.6, 0.03);
  hangCell(k.art, staff, E, -1.6, 0, 1.05, 2.2, 0.03);
  yield 'neon museum house';

  // ---- three sails over the terrace, each with its south edge over the next one's north edge
  const [w0, w1, z0] = [SHADE.u0, SHADE.u1, SHADE.v0];
  const deep = (SHADE.v1 - SHADE.v0) / 3;
  for (let i = 0; i < 3; i++) {
    const [a, c] = [z0 + i * deep - 0.3, z0 + (i + 1) * deep + 0.3];
    const [lo, hi] = [3.75, 4.85];
    sheetOf(P, F, [w0, lo + 0.09, c], [w1, lo + 0.09, c], [w1, hi + 0.09, a], [w0, hi + 0.09, a], 0xf3f0e4);
    sheetOf(k.lamp, F, [w0, hi, a], [w1, hi, a], [w1, lo, c], [w0, lo, c], 0x98907c);
    wall(P, F, w0, c, w1, c, lo, lo + 0.09, 0xd8d4c6);
    wall(P, F, w1, a, w0, a, hi, hi + 0.09, 0xd8d4c6);
    for (const u of [w0 + 0.5, w1 - 0.5]) P.bar(F.p(u, hi - 0.1, a), F.p(u, lo - 0.1, c), 0.14, 0x33363a);
  }
  for (const u of [w0 + 0.5, w1 - 0.5]) for (const v of [z0 + 0.2, z0 + deep * 1.5, SHADE.v1 - 0.2]) {
    P.box(...((p) => [p[0], 2.05, p[1]] as const)(F.g(u, v)), 0.16, 4.1, 0.16, F.yaw, 0x33363a, false);
    solid(b, F, u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, 4);
  }
  for (const v of [z0 + deep * 0.5, z0 + deep * 1.5, z0 + deep * 2.5]) box(k.lamp, F, w0 + 3, w1 - 3, 3.62, 3.68, v - 0.05, v + 0.05, 0xffdfae);
  yield 'neon museum terrace';
}
