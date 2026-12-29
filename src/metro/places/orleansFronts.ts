// The street of New Orleans houses that The Orleans wears on its south and east sides: galleries of iron lace on thin posts, French doors between louvred shutters, loggias
// under slate roofs with dormers, a white temple, a house of turquoise plaster, the brick and trellis of the picture house. Each stands on a front of its own (Frame: u along it,
// v towards the street). What stands before the wall is solid where it meets the ground, so that he walks under the galleries and not through their posts.
import { clad, raised, sash, shade, slope, surround } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { ROMAN_FONT, words } from '../../districts/boneyardKit.ts';
import { Frame, arc, box, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx, Paint } from '../../districts/placeKit.ts';
import { Works, archPane, once } from './valleyKit.ts';

export const C = { cream: 0xe4d6b2, white: 0xefe9da, teal: 0x67a793, green: 0x3a7355, slate: 0x7d848c, yellow: 0xdcbc66, pink: 0xcf7d88, rose: 0xe3a3a6, lilac: 0xb4a2c4, turquoise: 0x7cc4bc, iron: 0x2e3634, warm: 0xffdf96, neon: 0xb6f07c } as const;
const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

/** The brick walls of a place, laid down with a picture of their own (orleans.ts). */
const bricksOf = new WeakMap<Works, Faces>();
export const brick = (w: Works): Faces => { let f = bricksOf.get(w); if (!f) bricksOf.set(w, (f = new Faces())); return f; };
/** Lays down the houses gathered so far, in light of one colour: at night no two of them have the same. */
export function* layHouses(w: Works, glow: number, night = 0.5, reach = 10, plain = 0.26): Generator<string> {
  yield* w.lay({ up: { glow, night, y: 0, reach }, night: plain });
  const f = bricksOf.get(w);
  bricksOf.delete(w);
  if (f) clad(w.b, f, 'bricks', glow, night * 0.5);
  yield 'orleans bricks';
}
/** A ball of stone on a pier. */
export function ball(f: Faces, F: Frame, u: number, y: number, v: number, r: number, c: number): void {
  const [x, z] = F.g(u, v);
  const at = (i: number): [number, number] => { const a = -Math.PI / 2 + (i * Math.PI) / 5; return [Math.cos(a) * r, y + r + Math.sin(a) * r]; };
  for (let i = 0; i < 5; i++) { const [[r0, y0], [r1, y1]] = [at(i), at(i + 1)]; f.post(x, z, Math.max(0.01, r0), y0, y1, c, 9, Math.max(0.01, r1)); }
}

// ---- painted parts

/** French doors of small panes in white, a yellow room behind them after dark. */
export const french = (k: Kit, i = 0) => once(k, `french${i % 3}`, 72, 144, (g, w, h, dark) => {
  fill(g, dark ? '#a89c74' : '#f3efe2', 0, 0, w, h);
  for (const s of [0, 1]) for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) fill(g, dark ? ['#ffe06e', '#ffd45c', '#d9a84a'][i % 3] : r < 2 ? '#7f97a0' : '#5c7078', 6 + s * 32 + c * 14.5, 6 + r * 27, 12, 24);
  fill(g, dark ? '#5a5038' : '#b9b2a0', w / 2 - 0.8, 0, 1.6, h);
});
/** Louvred leaves in a frame. */
export const louvre = (k: Kit, c: number) => once(k, `louvre${c}`, 34, 128, (g, w, h, dark) => {
  const [a, d] = [hex(shade(c, dark ? 0.5 : 1)), hex(shade(c, dark ? 0.26 : 0.62))];
  fill(g, a, 0, 0, w, h);
  for (const [y0, y1] of [[6, 58], [68, 122]] as const) { fill(g, d, 5, y0, w - 10, y1 - y0); for (let y = y0 + 1; y < y1; y += 5) fill(g, a, 5, y, w - 10, 3); }
});
const curls = (g: Ctx, w: number, y0: number, y1: number, n: number, t: number): void => {
  g.lineWidth = t;
  const p = w / n;
  const m = (y0 + y1) / 2;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * p;
    g.beginPath(); g.ellipse(x, m, p * 0.3, (y1 - y0) * 0.36, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(x - p / 2, y0); g.lineTo(x, m); g.lineTo(x - p / 2, y1); g.moveTo(x + p / 2, y0); g.lineTo(x, m); g.lineTo(x + p / 2, y1); g.stroke();
  }
};
/** A rail of cast iron, cut out: bars, and a band of curls. */
export const railing = (k: Kit, c: number) => once(k, `rail${c}`, 160, 56, (g, w, h, dark) => {
  g.strokeStyle = g.fillStyle = hex(shade(c, dark ? 0.5 : 1));
  g.fillRect(0, 0, w, 6); g.fillRect(0, h - 7, w, 6); g.fillRect(0, 17, w, 3);
  curls(g, w, 20, h - 7, 8, 3.4);
});
/** The lace that hangs from the edge of a gallery: a band of crosses, scallops under it. */
export const valance = (k: Kit, c: number) => once(k, `valance${c}`, 160, 60, (g, w, h, dark) => {
  g.strokeStyle = g.fillStyle = hex(shade(c, dark ? 0.55 : 1));
  g.fillRect(0, 0, w, 6); g.fillRect(0, 31, w, 5);
  curls(g, w, 6, 31, 9, 3.2);
  g.lineWidth = 4;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse((i + 0.5) * 40, 36, 19, 20, 0, 0, Math.PI, false); g.stroke(); }
  for (let i = 0; i < 5; i++) g.fillRect(i * 40 - 2.5, 30, 5, 30);
});
/** The low fence along a roof's top. */
const crest = (k: Kit) => once(k, 'crest', 160, 30, (g, w, h) => {
  g.fillStyle = g.strokeStyle = '#59705f';
  g.fillRect(0, h - 5, w, 5); g.fillRect(0, 10, w, 3);
  for (let i = 0; i < 16; i++) g.fillRect(i * 10 + 3.5, i % 2 ? 4 : 0, 3.4, h);
});
export const fan = (k: Kit, lit = true) => once(k, `fanlight${lit}`, 76, 150, archPane({ frame: '#efe9da', cols: 3, rows: 5, fan: 5, day: ['#8fa6ac', '#55696f'], lit: lit ? ['#ffe67e', '#f0bc54'] : ['#8b9a72', '#4c5a48'] }));

/** A mask of the carnival, painted. */
export const mask = (k: Kit, i: number) => once(k, `mask${i}`, 128, 128, (g, w, h, dark) => {
  const [face, ray, eye] = ([['#d99ab8', '#3f9a72', '#5a2a6a'], ['#e8c25a', '#d8a838', '#7a3a2a'], ['#8cc4a2', '#b8903c', '#3a2a5a']] as const)[i % 3];
  g.translate(w / 2, h / 2);
  g.globalAlpha = 1;
  g.fillStyle = ray;
  for (let j = 0; j < 14; j++) { g.save(); g.rotate((j / 14) * Math.PI * 2); g.beginPath(); g.moveTo(-9, -26); g.quadraticCurveTo(-13, -50, 0, -61); g.quadraticCurveTo(13, -50, 9, -26); g.fill(); g.restore(); }
  g.fillStyle = face; g.beginPath(); g.ellipse(0, 4, 31, 38, 0, 0, 7); g.fill();
  g.fillStyle = eye;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -4); g.quadraticCurveTo(s * 20, -24, s * 31, -12); g.quadraticCurveTo(s * 18, 8, s * 5, -4); g.fill(); }
  g.fillStyle = '#f6f0e0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 17, -8, 5, 3.6, 0, 0, 7); g.fill(); }
  g.fillStyle = '#b03048'; g.beginPath(); g.ellipse(0, 24, 9, 4.6, 0, 0, 7); g.fill();
  if (dark) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fill(); }
});

// ---- small pieces

/** A round column on a square foot with a square head. */
export const column = (f: Faces, F: Frame, u: number, v: number, y0: number, y1: number, r: number, c: number, n = 10): void => {
  const [x, z] = F.g(u, v);
  f.post(x, z, r, y0 + r, y1 - r, c, n);
  for (const [a, d] of [[y0, y0 + r], [y1 - r, y1]] as const) box(f, F, u - r * 1.35, u + r * 1.35, a, d, v - r * 1.35, v + r * 1.35, c);
};
/** A post of iron: rings at its foot and head, a bracket to each side. */
const iron = (f: Faces, F: Frame, u: number, v: number, y0: number, y1: number, c: number): void => {
  const [x, z] = F.g(u, v);
  f.post(x, z, 0.075, y0, y1, c, 6);
  for (const y of [y0 + 0.1, y0 + 0.5, y1 - 1.25]) f.post(x, z, 0.13, y, y + 0.12, c, 6);
  for (const s of [-1, 1]) f.bar(F.p(u, y1 - 1.2, v), F.p(u + s * 0.7, y1 - 0.5, v), 0.06, c);
};
export interface Door { h?: number; w?: number; shutter?: number; seed?: number; cap?: 'flat' | 'peak'; arch?: boolean }
/** A pair of French doors with shutters laid back beside them, a white head over them, a lamp on each side. */
export function window(w: Works, F: Frame, u: number, y: number, v: number, o: Door = {}): void {
  const { k, plain } = w;
  const { h = 3, shutter = C.white, seed = 0 } = o;
  const wide = o.w ?? 1.55;
  hangCell(k.art, o.arch ? fan(k) : french(k, seed), F, u, y, wide, h, v + 0.07);
  for (const s of [-1, 1]) {
    const m = u + s * (wide / 2 + 0.42);
    box(plain, F, m - 0.34, m + 0.34, y + 0.05, y + h * (o.arch ? 0.76 : 0.97), v, v + 0.1, shutter, false);
    hangCell(k.art, louvre(k, shutter), F, m, y + 0.05, 0.68, h * (o.arch ? 0.76 : 0.97) - 0.05, v + 0.115);
    box(plain, F, u + s * (wide / 2 + 0.05) - 0.06, u + s * (wide / 2 + 0.05) + 0.06, y, y + (o.arch ? h - wide / 2 : h), v, v + 0.14, C.white, false);
  }
  if (o.arch) return;
  box(plain, F, u - wide / 2 - 0.25, u + wide / 2 + 0.25, y + h, y + h + 0.24, v, v + 0.26, C.white);
  if (o.cap === 'peak') plate(plain, F, [[u - wide / 2 - 0.25, y + h + 0.24], [u + wide / 2 + 0.25, y + h + 0.24], [u, y + h + 0.72]], v + 0.22, C.white, 0.2);
}
export const lantern = (w: Works, F: Frame, u: number, y: number, v: number): void => {
  box(w.k.lamp, F, u - 0.12, u + 0.12, y, y + 0.36, v + 0.16, v + 0.4, C.warm);
  box(w.k.metal, F, u - 0.16, u + 0.16, y + 0.36, y + 0.46, v + 0.02, v + 0.44, 0x22201e);
};

/** A roof of slates that leans in on up to three sides, flat on top, a fence along its edge. `sides`: which of front, right, back and left slope. */
export function mansard(w: Works, F: Frame, u0: number, u1: number, v0: number, v1: number, y: number, rise: number, run: number, o: { sides?: readonly [number, number, number, number]; tile?: number; fence?: boolean; over?: number } = {}): void {
  const { sides = [1, 1, 1, 1], tile = C.slate, fence = true, over = 0.3 } = o;
  const f = w.k.roof;
  const [a0, a1, c0, c1] = [u0 - over * sides[3], u1 + over * sides[1], v0 - over * sides[2], v1 + over * sides[0]];
  const [i0, i1, j0, j1] = [a0 + run * sides[3], a1 - run * sides[1], c0 + run * sides[2], c1 - run * sides[0]];
  const hi = y + rise;
  slope(f, F, [[a0, y, c1], [a1, y, c1]], [[i0, hi, j1], [i1, hi, j1]], tile);
  slope(f, F, [[a1, y, c1], [a1, y, c0]], [[i1, hi, j1], [i1, hi, j0]], tile);
  slope(f, F, [[a1, y, c0], [a0, y, c0]], [[i1, hi, j0], [i0, hi, j0]], tile);
  slope(f, F, [[a0, y, c0], [a0, y, c1]], [[i0, hi, j0], [i0, hi, j1]], tile);
  sheetOf(w.plain, F, [i0, hi, j1], [i1, hi, j1], [i1, hi, j0], [i0, hi, j0], 0x9a9a94);
  if (!fence) return;
  const q = crest(w.k);
  const run2 = (G: Frame, a: number, b: number, v: number): void => { const n = Math.max(1, Math.round((b - a) / 4.2)); for (let i = 0; i < n; i++) hangCell(w.k.art, q, G, a + ((i + 0.5) * (b - a)) / n, hi, (b - a) / n, 0.62, v); };
  if (sides[0]) run2(F, i0, i1, j1 - 0.05);
  if (sides[2]) run2(F, i0, i1, j0 + 0.05);
  if (sides[1]) run2(F.turn(i1, 0, 1), -j1, -j0, -0.05);
  if (sides[3]) run2(F.turn(i0, 0, 3), j0, j1, -0.05);
}

/** A small window in a roof: a teal house with a pointed gable. */
function dormer(w: Works, F: Frame, u: number, y: number, v: number): void {
  const { plain, k } = w;
  box(plain, F, u - 0.62, u + 0.62, y, y + 1.75, v - 2.2, v, C.teal, false);
  hangCell(k.art, once(k, 'dormer', 40, 62, sash('#e8f0e6', 2, 3, { lit: '#ffe67e' })), F, u, y + 0.3, 0.8, 1.3, v + 0.03);
  for (const s of [-1, 1]) box(plain, F, u + s * 0.52 - 0.08, u + s * 0.52 + 0.08, y, y + 1.75, v, v + 0.1, C.white, false);
  plate(plain, F, [[u - 0.85, y + 1.75], [u + 0.85, y + 1.75], [u, y + 2.75]], v + 0.12, C.white, 0.14);
  for (const s of [-1, 1]) { const [a, b]: P3[] = [[u + s * 0.85, y + 1.75, v + 0.14], [u, y + 2.75, v + 0.14]]; const [d, e]: P3[] = [[u, y + 2.75, v - 2.6], [u + s * 0.85, y + 1.75, v - 2.6]]; const q = [a, b, d, e].map((p) => F.p(...p)) as [P3, P3, P3, P3]; if (s > 0) k.roof.quad(...q, C.slate); else k.roof.quad(q[1], q[0], q[3], q[2], C.slate); }
}

// ---- the houses

export interface Gallery {
  floors?: number;
  fh?: number;
  wall?: number;
  brick?: number;
  iron: number;
  trim: number;
  shutter: number;
  tile: number;
  bays: number;
  deep?: number;
  /** No doors on the ground (a blank wall where the real one is, too). */
  blank?: boolean;
  ends?: readonly [boolean, boolean];
}
/** A house of galleries: on every floor French doors behind iron lace, thin posts to the kerb, a roof that leans out over the last. */
export function gallery(w: Works, F: Frame, u0: number, u1: number, o: Gallery): number {
  const { plain, lit, k, b } = w;
  const { floors = 3, fh = 5.05, deep = 2.1, trim } = o;
  const top = floors * fh;
  const face = o.brick === undefined ? lit : brick(w);
  wall(face, F, u0, 0, u1, 0, 0, top + 0.4, o.brick ?? o.wall ?? C.cream);
  const p = (u1 - u0) / o.bays;
  for (let r = 0; r < floors; r++) {
    const y = r * fh;
    if (r) {
      box(plain, F, u0, u1, y - 0.24, y, 0, deep, trim);
      box(k.lamp, F, u0 + 0.4, u1 - 0.4, y - 0.3, y - 0.25, 0.1, 0.18, C.warm);
    }
    for (let i = 0; i < o.bays; i++) {
      const u = u0 + (i + 0.5) * p;
      const n = Math.max(1, Math.round(p / 4.4));
      if (r) for (let q = 0; q < n; q++) hangCell(k.art, railing(k, o.iron), F, u - p / 2 + ((q + 0.5) * p) / n, y, p / n, 1, deep - 0.06);
      for (let q = 0; q < n; q++) hangCell(k.art, valance(k, o.iron), F, u - p / 2 + ((q + 0.5) * p) / n, y + fh - 1.16, p / n, 0.94, deep - 0.06);
      if (r || !o.blank) window(w, F, u, y + (r ? 0 : 0.14), 0, { h: 3.1, shutter: o.shutter, seed: i + r, cap: r === 1 ? 'peak' : 'flat' });
      if (!r) box(plain, F, u - 1.7, u + 1.7, 0, 0.16, 0, 0.3, C.white, false);
      for (const s of [-1, 1]) lantern(w, F, u + s * Math.min(2.05, p / 2 - 0.3), y + 1.9, 0);
    }
  }
  for (let i = 0; i <= o.bays; i++) {
    const u = Math.min(u1 - 0.12, Math.max(u0 + 0.12, u0 + i * p));
    iron(plain, F, u, deep - 0.06, 0, top, o.iron);
    solid(b, F, u - 0.14, u + 0.14, deep - 0.2, deep + 0.08, 0, top);
  }
  // the ends of the floors, where nothing stands beside them
  for (const [i, u] of [u0, u1].entries()) if (o.ends?.[i]) for (let r = 0; r < floors; r++) { const G = F.turn(u, deep / 2, i ? 1 : 3); if (r) hangCell(k.art, railing(k, o.iron), G, 0, r * fh, deep, 1, 0); hangCell(k.art, valance(k, o.iron), G, 0, (r + 1) * fh - 1.16, deep, 0.94, 0); }
  roofOver(w, F, u0, u1, top, deep, o.tile, trim);
  return top;
}
/** The roof over a gallery: a beam, a slope of tin, the wall behind it. */
export function roofOver(w: Works, F: Frame, u0: number, u1: number, y: number, deep: number, tile: number, trim: number, rise = 1.5, back = -2.6): void {
  box(w.plain, F, u0, u1, y - 0.24, y + 0.16, 0, deep + 0.12, trim);
  slope(w.k.roof, F, [[u0, y + 0.16, deep + 0.5], [u1, y + 0.16, deep + 0.5]], [[u0, y + rise, back], [u1, y + rise, back]], tile);
  sheetOf(w.plain, F, [u0, y + 0.15, back], [u1, y + 0.15, back], [u1, y + 0.15, deep + 0.5], [u0, y + 0.15, deep + 0.5], trim);
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) { const t = [F.p(u, y + 0.16, deep + 0.5), F.p(u, y + 0.16, back), F.p(u, y + rise, back)] as const; if (s > 0) w.plain.tri(t[0], t[1], t[2], trim); else w.plain.tri(t[1], t[0], t[2], trim); }
  wall(w.plain, F, u1, back, u0, back, 10, y + rise, C.cream);
}

/** Two floors under a slate roof: piers of big blocks below, an open loggia with teal ironwork above, a dormer over every bay. */
export function loggia(w: Works, F: Frame, u0: number, u1: number, bays: number, o: { ends?: readonly [boolean, boolean]; blank?: boolean } = {}): void {
  const { plain, lit, k, b } = w;
  const p = (u1 - u0) / bays;
  const D = 1.9;
  const [Y1, Y2, EAVE] = [6.1, 7.1, 14.1];
  wall(brick(w), F, u0, 0, u1, 0, 0, Y1, 0xb58a78);
  wall(lit, F, u0, 0, u1, 0, Y1, EAVE, C.yellow);
  box(lit, F, u0, u1, Y1, Y2, 0, D + 0.12, C.cream);
  box(plain, F, u0 - 0.1, u1 + 0.1, Y2 - 0.16, Y2, 0, D + 0.3, C.white);
  box(plain, F, u0, u1, EAVE - 0.7, EAVE - 0.3, 0, D + 0.1, C.white);
  box(plain, F, u0 - 0.2, u1 + 0.2, EAVE - 0.3, EAVE + 0.12, -0.2, D + 0.7, C.white);
  for (let i = 0; i <= bays; i++) {
    const u = Math.min(u1 - 0.62, Math.max(u0 + 0.62, u0 + i * p));
    for (let y = 0; y < Y1 - 0.4; y += 0.76) box(lit, F, u - 0.6, u + 0.6, y + 0.03, Math.min(Y1, y + 0.73), 0, D, C.cream, false);
    box(lit, F, u - 0.55, u + 0.55, 0, Y1, 0, D - 0.05, shade(C.cream, 0.72), false);
    solid(b, F, u - 0.6, u + 0.6, 0, D, 0, Y1);
    lantern(w, F, u, 2.7, D - 0.05);
    box(plain, F, u - 0.24, u + 0.24, Y2, EAVE - 0.7, D - 0.5, D - 0.05, C.teal);
    hangCell(k.art, once(k, 'trellis', 30, 150, (g, x, y, dark) => { fill(g, dark ? '#4c7a68' : '#9fd0bd', 0, 0, x, y); g.strokeStyle = dark ? '#264a3c' : '#4f9079'; g.lineWidth = 3; for (let q = -20; q < y; q += 15) { g.beginPath(); g.moveTo(3, q); g.lineTo(x - 3, q + 24); g.moveTo(x - 3, q); g.lineTo(3, q + 24); g.stroke(); } }), F, u, Y2 + 0.2, 0.42, EAVE - Y2 - 1, D - 0.03);
  }
  for (let i = 0; i < bays; i++) {
    const u = u0 + (i + 0.5) * p;
    const half = p / 2 - 0.62;
    if (!o.blank) window(w, F, u, 0.16, 0, { h: 3.5, w: 1.75, shutter: C.teal, seed: i, cap: 'flat' });
    hangCell(k.art, fan(k), F, u, 4, 1.75, 1.75, 0.06);
    hangCell(k.art, valance(k, C.teal), F, u, 5.05, half * 2, 1, D - 0.3);
    window(w, F, u, Y2 + 0.05, 0, { h: 4.1, w: 1.8, shutter: C.teal, seed: i + 1, arch: true });
    for (const s of [-1, 1]) lantern(w, F, u + s * 2, Y2 + 2.1, 0);
    hangCell(k.art, railing(k, C.teal), F, u - half / 2, Y2, half, 1.05, D - 0.14);
    hangCell(k.art, railing(k, C.teal), F, u + half / 2, Y2, half, 1.05, D - 0.14);
    hangCell(k.art, valance(k, C.teal), F, u, EAVE - 1.7, p - 0.5, 1, D - 0.14);
    dormer(w, F, u, EAVE + 0.55, D - 0.1);
  }
  box(k.lamp, F, u0 + 0.3, u1 - 0.3, EAVE - 0.36, EAVE - 0.3, D + 0.3, D + 0.4, C.warm);
  for (const [i, u] of [u0, u1].entries()) if (o.ends?.[i]) { const G = F.turn(u, D / 2, i ? 1 : 3); hangCell(k.art, railing(k, C.teal), G, 0, Y2, D, 1.05, 0); hangCell(k.art, valance(k, C.teal), G, 0, EAVE - 1.7, D, 1, 0); }
  mansard(w, F, u0, u1, -5, D + 0.5, EAVE + 0.12, 3.4, 2.2, { sides: [1, 0, 0, 0] });
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) { const q = [F.p(u, EAVE, D + 0.8), F.p(u, EAVE, -5), F.p(u, EAVE + 3.5, -5), F.p(u, EAVE + 3.5, D - 1.4)] as [P3, P3, P3, P3]; if (s > 0) k.roof.quad(...q, C.slate); else k.roof.quad(q[1], q[0], q[3], q[2], C.slate); }
  wall(plain, F, u1, -5, u0, -5, 11, EAVE + 3.5, C.cream);
}

/** The white house with the pediment: a blank ground floor behind posts, over it three tall arched windows behind pairs of iron columns. */
export function pediment(w: Works, F: Frame, u0: number, u1: number): void {
  const { plain, lit, k, b } = w;
  const m = (u0 + u1) / 2;
  const h = (u1 - u0) / 2;
  const [D, Y, T] = [2.5, 5.6, 14.6];
  wall(lit, F, u0, 0, u1, 0, 0, T, 0xe6d6b0);
  const arches = [-h * 0.6, 0, h * 0.6].map((q): Hole => ({ u: m + q, w: q ? 2 : 2.8, y0: Y + 0.3, y1: Y + 6.1, arch: true }));
  for (const [i, a] of arches.entries()) {
    hangCell(k.art, once(k, `tall${i % 2}`, 90, 190, archPane({ frame: '#f4efe0', cols: 3, rows: 7, fan: 5, day: ['#b4cbbf', '#7f998e'], lit: ['#b8e8a0', '#7cba86'] })), F, a.u, a.y0, a.w, a.y1 - a.y0, 0.06);
    surround(lit, F, a, 0.3, 0, 0.16, C.white);
  }
  // plaster leaves over the arches
  hangCell(k.art, once(k, 'plaster', 260, 40, (g, x, y, dark) => { g.strokeStyle = dark ? '#a59c70' : '#cbbf9e'; g.lineWidth = 4; for (let i = 0; i < 13; i++) { g.beginPath(); g.arc(10 + i * 20, i % 2 ? 14 : 26, 11, i % 2 ? 0.3 : 3.4, i % 2 ? 4.4 : 7.4); g.stroke(); } void x; void y; }), F, m, Y + 6.5, h * 1.9, 1.4, 0.05);
  box(lit, F, u0, u1, Y - 0.5, Y, 0, D + 0.2, C.white);
  for (const [i, u] of [-1, -0.36, 0.36, 1].map((q) => m + q * (h - 0.25)).entries()) {
    for (const s of i === 0 ? [0, 0.62] : i === 3 ? [-0.62, 0] : [-0.31, 0.31]) iron(plain, F, u + s, D, Y, T, C.iron);
    iron(plain, F, u, D, 0, Y - 0.5, C.iron);
    solid(b, F, u - 0.16, u + 0.16, D - 0.16, D + 0.16, 0, Y);
  }
  for (let i = 0; i < 3; i++) { hangCell(k.art, railing(k, C.white), F, m + (i - 1) * (h * 0.66), Y, h * 0.66, 1.05, D); hangCell(k.art, valance(k, C.iron), F, m + (i - 1) * (h * 0.66), Y - 1.5, h * 0.66, 1, D); hangCell(k.art, valance(k, C.iron), F, m + (i - 1) * (h * 0.66), T - 1.1, h * 0.66, 1.1, D); }
  box(lit, F, u0 - 0.1, u1 + 0.1, T, T + 1, 0, D + 0.2, C.white);
  box(lit, F, u0 - 0.4, u1 + 0.4, T + 1, T + 1.4, -2, D + 0.55, C.white);
  const P = T + 1.4;
  const peak = P + 3.9;
  plate(lit, F, [[u0 - 0.2, P], [u1 + 0.2, P], [m, peak - 0.3]], D + 0.1, 0xe9e2cf);
  for (const s of [-1, 1]) {
    const e = m + s * (h + 0.4);
    const band = (y: number, d: number, v: number, c: number): void => { const q: P2[] = s > 0 ? [[m, peak - y], [m, peak - y - d], [e, P - y - d + 0.55], [e, P - y + 0.55]] : [[m, peak - y - d], [m, peak - y], [e, P - y + 0.55], [e, P - y - d + 0.55]]; plate(lit, F, [...q].reverse(), v, c, v - D); };
    band(0, 0.55, D + 0.6, C.white);
    band(0.55, 0.3, D + 0.36, 0xdcd4bf);
    const q = [F.p(e, P + 0.55, D + 0.6), F.p(m, peak, D + 0.6), F.p(m, peak, -4), F.p(e, P + 0.55, -4)] as [P3, P3, P3, P3];
    if (s > 0) k.roof.quad(...q, C.slate); else k.roof.quad(q[1], q[0], q[3], q[2], C.slate);
  }
  plate(plain, F, [[u1, 11], [u0, 11], [u0, P + 0.5], [m, peak], [u1, P + 0.5]], -4, C.cream, 0.1);
  hangCell(k.art, once(k, 'relief', 180, 70, (g, x, y, dark) => {
    const [a, c] = dark ? ['#b0aa94', '#75705e'] : ['#ffffff', '#b8b09c'];
    for (const [q, col] of [[2, c], [0, a]] as const) { g.fillStyle = g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.ellipse(x / 2 + q, y * 0.46 + q, 17, 13, 0, 0, 7); g.fill(); g.fillRect(x / 2 - 6 + q, y * 0.6 + q, 12, 20); g.fillRect(x / 2 - 13 + q, y - 7 + q, 26, 5); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x / 2 + s * (30 + i * 17) + q, y * (0.56 + i * 0.1) + q, 11 - i * 2, s > 0 ? 2.4 : -0.6, s > 0 ? 7.4 : 4.2); g.stroke(); } }
  }), F, m, P + 0.35, 7.4, 2.4, D + 0.14);
}

/** The picture house: yellow blocks, tall panels of brick laid in patterns, an arched window under each, posters behind iron on the ground. */
export function pictures(w: Works, F: Frame, u0: number, u1: number): void {
  const { plain, lit, k } = w;
  const T = 15.6;
  const Y = 0xdfc27a;
  const BROWN = 0x9c6e5a;
  wall(lit, F, u0, 0, u1, 0, 0, T, Y);
  const bays = 4;
  const pier = 2.6;
  const p = (u1 - u0 - pier) / bays;
  for (let i = 0; i <= bays; i++) {
    const u = u0 + pier / 2 + i * p;
    for (let y = 0.1; y < T - 0.7; y += 0.86) box(lit, F, u - pier / 2, u + pier / 2, y, y + 0.78, 0, 0.55, Y, false);
    box(lit, F, u - pier / 2 + 0.05, u + pier / 2 - 0.05, 0, T, 0, 0.46, shade(Y, 0.78), false);
    box(plain, F, u - pier / 2 - 0.15, u + pier / 2 + 0.15, T - 0.8, T, 0, 0.8, C.white);
    lantern(w, F, u, 2.8, 0.55);
    ball(plain, F, u, T + 1.05, 0.1, 0.6, C.white);
  }
  const posters = (i: number): Paint => (g, x, y, dark) => {
    const [a, c, t, s] = ([['#20344a', '#e0a040', 'NINE', 'LIVES'], ['#5a1e2a', '#f0d8a0', 'THE LAST', 'SARDINE'], ['#1e4438', '#e86a4a', 'BAYOU', 'MOON'], ['#3a2450', '#8ad0c8', 'PAWS', 'OF THUNDER']] as const)[i % 4];
    fill(g, '#15120f', 0, 0, x, y);
    for (const q of [0, 1]) {
      const e = 8 + q * (x / 2 - 4);
      fill(g, dark ? c : a, e, 12, x / 2 - 16, y - 24);
      fill(g, a, e + 3, 15, x / 2 - 22, y - 30);
      g.fillStyle = c; g.beginPath(); g.arc(e + x / 4 - 8, y * 0.4, x * 0.11, 0, 7); g.fill();
      type(g, q ? s : t, e + x / 4 - 8, y * 0.74, x / 2 - 30, 17, { color: c });
    }
  };
  for (let i = 0; i < bays; i++) {
    const u = u0 + pier + (i + 0.5) * p - p / 2 + (p - pier) / 2;
    const h = (p - pier) / 2;
    // posters behind a gate of iron
    hangCell(k.art, k.art.cell(130, 92, posters(i)), F, u, 0.7, h * 1.7, 3, 0.05);
    for (const s of [-1, 1]) { box(k.metal, F, u + s * h * 0.95 - 0.12, u + s * h * 0.95 + 0.12, 0, 4.3, 0, 0.3, 0x1d1c1b); plain.post(...F.g(u + s * h * 0.95, 0.15), 0.2, 4.3, 4.6, 0x1d1c1b, 6); }
    for (let q = -3; q <= 3; q++) k.metal.bar(F.p(u + (q * h) / 4, 0.1, 0.16), F.p(u + (q * h) / 4, 0.75, 0.16), 0.05, 0x1d1c1b);
    box(k.metal, F, u - h, u + h, 3.8, 3.95, 0.05, 0.25, 0x1d1c1b);
    box(plain, F, u - h - 0.2, u + h + 0.2, 4.95, 5.35, 0, 0.6, C.white);
    box(lit, F, u - h, u + h, 5.35, 6.3, 0, 0.3, 0xe9dfc6);
    box(plain, F, u - h - 0.2, u + h + 0.2, 6.3, 6.6, 0, 0.7, C.white);
    const last = i === bays - 1;
    if (last) {
      // a white bay of windows, trellis over brick above it
      box(plain, F, u - h + 0.2, u + h - 0.2, 6.6, 8.9, 0, 0.9, C.white);
      hangCell(k.art, once(k, 'whitebay', 200, 90, sash('#f4efe0', 6, 3, { lit: '#ffe67e' })), F, u, 6.9, h * 2 - 1, 1.75, 0.93);
      plate(plain, F, [[u - h + 0.1, 8.9], [u + h - 0.1, 8.9], [u, 9.9]], 0.95, C.white, 0.95);
    } else {
      const r = Math.min(h - 0.1, 2.3);
      plate(plain, F, [...arc(u, 6.6, r + 0.6, r + 0.6, 0, Math.PI, 14)], 0.3, BROWN, 0.3);
      hangCell(k.art, once(k, 'halfmoon', 180, 90, (g, x, y, dark) => {
        g.fillStyle = dark ? '#e6b45a' : '#3c474d'; g.beginPath(); g.arc(x / 2, y, x / 2, Math.PI, 0); g.fill();
        g.strokeStyle = '#17150f'; g.lineWidth = 4;
        for (let q = 0; q <= 6; q++) { const a = Math.PI * (1 + q / 6); g.beginPath(); g.moveTo(x / 2 + Math.cos(a) * 26, y + Math.sin(a) * 26); g.lineTo(x / 2 + Math.cos(a) * (x / 2), y + Math.sin(a) * (x / 2)); g.stroke(); }
        for (const q of [26, 58, x / 2 - 3]) { g.beginPath(); g.arc(x / 2, y, q, Math.PI, 0); g.stroke(); }
      }), F, u, 6.6, r * 2, r, 0.34);
    }
    hangCell(k.art, last
      ? once(k, 'trellisbrick', 150, 130, (g, x, y, dark) => { fill(g, dark ? '#8a4c44' : '#c98c84', 0, 0, x, y); for (let j = 0; j < 22; j++) for (let q = 0; q < 14; q++) fill(g, (q * 5 + j * 3) % 7 < 3 ? 'rgba(255,230,220,0.22)' : 'rgba(90,30,30,0.14)', q * 11 + (j % 2) * 5, j * 6, 10, 5); g.strokeStyle = dark ? '#b8ac94' : '#f1e8dc'; g.lineWidth = 4; for (let q = -5; q < 9; q++) { g.beginPath(); g.moveTo(q * 26, 0); g.lineTo(q * 26 + 104, y); g.moveTo(q * 26 + 104, 0); g.lineTo(q * 26, y); g.stroke(); } })
      : once(k, 'herring', 110, 150, (g, x, y, dark) => { fill(g, dark ? '#8a4c44' : '#c98c84', 0, 0, x, y); for (let j = 0; j < 20; j++) for (let q = 0; q < 14; q++) { g.save(); g.translate(q * 9, j * 8); g.rotate((q + j) % 2 ? 0.78 : -0.78); fill(g, (q * 3 + j * 5) % 7 < 3 ? 'rgba(255,228,220,0.4)' : 'rgba(110,40,40,0.26)', -5, -1.6, 10, 3.2); g.restore(); } }),
      F, u, last ? 10 : 9.8, h * 2 - (last ? 0.3 : 1.2), last ? 4.4 : 4.6, 0.06);
    if (!last) { for (const [a, c, y0, y1] of [[-h + 0.3, -h + 0.6, 9.5, 14.7], [h - 0.6, h - 0.3, 9.5, 14.7], [-h + 0.3, h - 0.3, 14.4, 14.7], [-h + 0.3, h - 0.3, 9.5, 9.8]] as const) box(plain, F, u + a, u + c, y0, y1, 0, 0.24, C.white); }
  }
  const [a, c] = [u0 - 0.1, u1 + 0.1];
  box(lit, F, a, c, T, T + 0.7, -0.4, 0.75, BROWN);
  box(plain, F, a - 0.2, c + 0.2, T + 0.7, T + 1.05, -0.4, 1.1, C.white);
  wall(plain, F, c, -0.4, a, -0.4, 11, T + 1, C.cream);
  const g = u0 + pier + p * 1.5 - 0.9;
  plate(plain, F, [[g - 5, T + 1.05], [g + 5, T + 1.05], [g + 5, T + 1.6], [g, T + 3.7], [g - 5, T + 1.6]], 0.9, C.white, 0.8);
  raised(k, F, words('CINEMAS', ROMAN_FONT, 4.8, 0.95), g, T + 1.95, 0.92, 0.12, 0xffdca0, 0x6a2a2a);
}

/** Turquoise plaster behind white columns: a tall floor over a low one, whose columns end in shells. */
export function plasterHouse(w: Works, F: Frame, u0: number, u1: number): void {
  const { plain, lit, k, b } = w;
  const [Y, T, D] = [5.6, 13.2, 1.7];
  const T0 = C.turquoise;
  wall(lit, F, u0, 0, u1, 0, 0, T + 1.6, T0);
  const n = 5;
  const at = (i: number): number => u0 + 0.8 + (i * (u1 - u0 - 1.6)) / (n - 1);
  box(lit, F, u0, u1, Y - 0.9, Y, 0, D + 0.3, C.white);
  box(plain, F, u0, u1, Y - 0.55, Y - 0.32, D + 0.3, D + 0.36, T0);
  for (let i = 0; i < n; i++) {
    const u = at(i);
    column(lit, F, u, D - 0.3, Y, T, 0.32, C.white);
    column(lit, F, u, D - 0.3, 0.9, 3.9, 0.36, C.white);
    box(lit, F, u - 0.55, u + 0.55, 0, 0.9, D - 0.85, D + 0.25, 0x3f9a92, false);
    solid(b, F, u - 0.55, u + 0.55, D - 0.85, D + 0.25, 0, Y);
    for (let j = 0; j < 5; j++) { const a = Math.PI * (0.14 + j * 0.18); const [x, z] = F.g(u + Math.cos(a) * 0.5, D + 0.1); plain.box(x, 4.15 + Math.sin(a) * 0.42, z, 0.3, 0.62, 0.34, F.yaw, C.rose); }
  }
  for (let i = 0; i < n - 1; i++) {
    const u = (at(i) + at(i + 1)) / 2;
    hangCell(k.art, once(k, 'sea', 60, 130, archPane({ frame: '#2f8a84', cols: 2, rows: 5, fan: 4, day: ['#7e9ea4', '#4c666c'], lit: ['#ffe67e', '#e8b454'] })), F, u, Y + 1, 1.7, 4.4, 0.06);
    surround(lit, F, { u, w: 1.7, y0: Y + 1, y1: Y + 5.4, arch: true }, 0.22, 0, 0.14, C.rose);
    hangCell(k.art, railing(k, T0), F, u, Y, at(1) - at(0) - 0.6, 1, D - 0.3);
    box(plain, F, u - 1, u + 1, 0.5, 0.9, 0, 0.3, C.rose, false);
    hangCell(k.art, once(k, 'seashop', 90, 90, sash('#e6a6a8', 2, 3, { lit: '#ffdf8a' })), F, u, 0.9, 2, 2.7, 0.06);
  }
  box(lit, F, u0 - 0.1, u1 + 0.1, T, T + 0.9, 0, D + 0.2, T0);
  box(lit, F, u0 - 0.3, u1 + 0.3, T + 0.9, T + 1.6, -0.4, D + 0.5, C.white);
  const m = (u0 + u1) / 2;
  plate(plain, F, [[m - 3.2, T + 1.6], [m + 3.2, T + 1.6], ...arc(m, T + 1.9, 2.6, 1.7, 0, Math.PI, 10)], D + 0.3, C.rose, 0.5);
  hangCell(k.art, once(k, 'shell', 90, 56, (g, x, y, dark) => { g.fillStyle = dark ? '#8a6a6a' : '#fbeee6'; g.beginPath(); g.arc(x / 2, y, y * 0.92, Math.PI, 0); g.fill(); g.strokeStyle = dark ? '#5a3c3c' : '#d99a98'; g.lineWidth = 3; for (let i = 1; i < 9; i++) { const a = Math.PI * (1 + i / 9); g.beginPath(); g.moveTo(x / 2, y); g.lineTo(x / 2 + Math.cos(a) * y, y + Math.sin(a) * y); g.stroke(); } }), F, m, T + 1.95, 3.4, 1.5, D + 0.33);
  wall(plain, F, u1, -0.4, u0, -0.4, 11, T + 1.6, C.cream);
}

/** The white temple: four tall columns on a step, a heavy beam, plain walls behind. */
export function temple(w: Works, F: Frame, u0: number, u1: number): void {
  const { plain, lit, k, b } = w;
  const T = 11.6;
  wall(lit, F, u0, 0, u1, 0, 0, T + 2.8, C.white);
  for (const u of [-1, -0.36, 0.36, 1].map((q) => (u0 + u1) / 2 + q * ((u1 - u0) / 2 - 1.2))) {
    box(lit, F, u - 1, u + 1, 0, 0.7, 0.3, 2.3, C.white, false);
    column(lit, F, u, 1.3, 0.7, T, 0.72, C.white, 16);
    solid(b, F, u - 1, u + 1, 0.3, 2.3, 0, T);
  }
  for (let i = 0; i < 3; i++) {
    const u = (u0 + u1) / 2 + (i - 1) * ((u1 - u0) / 2 - 1.2) * 0.68;
    hangCell(k.art, once(k, 'bank', 80, 170, sash('#f2ecde', 3, 6, { lit: '#ffe08a' })), F, u, 1.6, 2.1, 6.4, 0.06);
    box(plain, F, u - 1.3, u + 1.3, 8, 8.4, 0, 0.35, C.white);
    box(plain, F, u - 1.3, u + 1.3, 1.2, 1.6, 0, 0.35, C.rose);
  }
  for (const [y, h, v] of [[T, 0.8, 2.2], [T + 0.8, 0.9, 1.9], [T + 1.7, 0.45, 2.5], [T + 2.15, 0.65, 2.2]] as const) box(lit, F, u0 - (v - 1.9) * 0.4, u1 + (v - 1.9) * 0.4, y, y + h, -0.4, v, C.white);
  for (let i = 0; i < 26; i++) { const u = u0 + 0.4 + (i * (u1 - u0 - 0.8)) / 25; box(plain, F, u - 0.12, u + 0.12, T + 1.42, T + 1.7, 1.9, 2.15, C.white, false); }
  wall(plain, F, u1, -0.4, u0, -0.4, 11, T + 2.8, C.cream);
}

/** The name in the hotel's letters: a small The, a big O and S. `w`: how wide in all. */
export function nameOf(k: Kit, F: Frame, u: number, y: number, v: number, w: number, d: number, face: number, edge: number, front?: Faces): void {
  const m = w / 27;
  const font = "900 #px 'Cooper Black', 'Rockwell Extra Bold', Rockwell, 'Roboto Slab', Georgia, serif";
  raised(k, F, words('The', font, 5.4 * m, 2.7 * m), u - 10.8 * m, y + 0.3 * m, v, d, face, edge, front);
  raised(k, F, words('O', font, 3.9 * m, 4.1 * m), u - 5.6 * m, y, v, d, face, edge, front);
  raised(k, F, words('RLEAN', font, 12.6 * m, 2.9 * m), u + 3 * m, y + 0.2 * m, v, d, face, edge, front);
  raised(k, F, words('S', font, 3.2 * m, 4 * m), u + 11.4 * m, y, v, d, face, edge, front);
}
