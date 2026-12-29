// The fifteen old signs on the median of Las Vegas Boulevard (neonTrailPlan.ts), after photographs by day and by night: fresh paint, new glass, every bulb lit.
// All in metres in the sign's own frame: u to the right of somebody looking at its front, y up. Each has two faces, the same words on both, its outline the same
// piece of tin. Made with the Neon Museum's kit (boneyardKit.ts); hand-drawn outlines in neonTrailPens.ts.
import { BLOCK_FONT, HAND_FONT, NARROW_FONT, SANS_FONT, SLAB_FONT, Stand, corners, drawn, mirrored, words } from './boneyardKit.ts';
import type { Cut, Yard } from './boneyardKit.ts';
import * as old from './boneyardPens.ts';
import type { Frame } from './heroChapelKit.ts';
import type { P2 } from './heroFaces.ts';
import * as pens from './neonTrailPens.ts';
import { SANS, fill, type } from './placeKit.ts';
import type { Paint, Sheet } from './placeKit.ts';
import { wordsPen } from './signLetters.ts';

export interface Tools {
  y: Yard;
  art: Sheet;
  F: Frame;
  /** The median under it (m). */
  wide: number;
}
/** 1: its front; -1: its back, where the right hand is on the other side. */
export type Side = 1 | -1;

const ROUND_FONT = "900 #px 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif";
const SLANT_FONT = "italic 900 #px 'Arial Black', Arial, sans-serif";
const BOOK_FONT = "italic bold #px Georgia, 'Times New Roman', serif";
const [DARK, WHITE, CREAM, RED, TURQ, NAVY, GOLD] = [0x2a2b30, 0xf6f5f0, 0xf5ead0, 0xcf3328, 0x45b5c6, 0x26326e, 0xe9b04a];

export function both(t: Tools, draw: (S: Stand, k: Side) => void): void {
  draw(new Stand(t.F, 0, 0), 1);
  draw(new Stand(t.F, 0, 0, { turn: Math.PI }), -1);
}
const seen = (c: Cut, k: Side): Cut => (k > 0 ? c : mirrored(c));
/** What is drawn next shines like this after dark: the light of its own tubes, the same at any height. */
export const shine = (t: Tools, c: number, power = 0.5): Yard => t.y.lit({ c, power, reach: 400 });
export const plate = (w: number, h: number): Cut => corners([[[0, 0], [1, 0], [1, 1], [0, 1]]], w, h);
/** An outline by its corners, where they really are on the sign. */
export const there = (...p: P2[]): Cut => corners([p], 1, 1, true);
export const round = (r: number, n = 20): P2[] => Array.from({ length: n }, (_, i): P2 => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);

interface Tin { edge?: number; bulbs?: number; pan?: number; tube?: number; inset?: number; power?: number; r?: number }
/** A cabinet cut to an outline, `d` deep in all, with a tube round each face if it has one. */
export function tin(t: Tools, shape: Cut, u: number, y: number, d: number, face: number, o: Tin = {}): void {
  shine(t, o.tube ?? 0xffffff, o.power ?? (o.tube === undefined ? 0.1 : 0.42));
  both(t, (S, k) => {
    const c = seen(shape, k);
    t.y.cut(S, c, { face, edge: o.edge ?? face, d: d / 2, bulbs: o.bulbs, lamp: o.bulbs ? 1 : 0, pan: o.pan }, k * u, y, 0);
    if (o.tube !== undefined) t.y.outline(S, c, d / 2 + 0.015, o.r ?? 0.032, o.tube, o.inset ?? 0.05, k * u, y);
  });
}

interface Neon { font?: string; face?: number; edge?: number; d?: number; r?: number; inset?: number; spread?: number; power?: number; tilt?: number; bed?: number; right?: number }
/** Letters in a slanted line: they climb by `a` (radians) to the right. */
const climbing = (text: string, font: string, w: number, h: number, a: number): Cut => drawn(`${text}|${font}|climbs ${a}`, w, h, (g, cw, ch) => {
  g.translate(cw / 2, ch / 2);
  g.rotate(-a);
  const [iw, ih] = [cw * 0.96, Math.max(8, ch - Math.sin(Math.abs(a)) * cw * 0.72)];
  g.translate(-iw / 2, -ih / 2);
  wordsPen(text, font)(g, iw, ih);
}, 300);
/** Words in glass on both faces, `v` out from the middle of the sign, in a box of `w` by `h`; `right`: metres to the right of whoever reads it, on either face (a row of single letters). */
export function neon(t: Tools, text: string, u: number, y: number, w: number, h: number, v: number, tube: number, o: Neon = {}): void {
  const { font = SANS_FONT, face = WHITE, d = 0.07, r = 0.022, inset = 0.03, right = 0 } = o;
  const c = o.tilt ? climbing(text, font, w, h, o.tilt) : words(text, font, w, h, o.spread ?? 0);
  both(t, (S, k) => {
    if (o.bed !== undefined) {
      shine(t, tube, 0.2);
      t.y.cut(S, words(text, font, w * 1.05, h * 1.1, o.spread ?? 0), { face: o.bed, d: d * 0.5 }, k * u + right, y, v);
    }
    shine(t, tube, o.power ?? 0.85);
    t.y.cut(S, c, { face, edge: o.edge ?? face, d }, k * u + right, y, v);
    t.y.outline(S, c, v + d + 0.012, r, tube, inset, k * u + right, y);
  });
}
/** A word that runs down a sign, a letter at a time: the first at (u, y), each next `step` lower and `du` to the right. */
export function down(t: Tools, word: string, u: number, y: number, w: number, h: number, step: number, v: number, tube: number, o: Neon = {}, du = 0): void {
  [...word].forEach((ch, i) => neon(t, ch, u + du * i, y - step * i, w, h, v, tube, o));
}
/** Loose glass on both faces: lines in the sign's own numbers. */
export function glass(t: Tools, lines: readonly (readonly P2[])[], v: number, r: number, c: number, closed = false): void {
  both(t, (S, k) => {
    for (const l of lines) t.y.tube(S, l.map(([a, b]): P2 => [k * a, b]), v, r, c, closed);
  });
}
/** A picture on both faces. */
export function paper(t: Tools, w: number, h: number, u: number, y: number, v: number, paint: Paint): void {
  const cell = t.art.cell(Math.round(w * 74), Math.round(h * 74), paint);
  both(t, (S, k) => t.y.picture(t.art, cell, S, k * u, y, w, h, v));
}
/** A white board with rails for loose letters, lit from inside. */
export const reader = (lines: readonly (string | readonly [string, string])[], rails = 6): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#cfcab8' : '#f3f2ec', 0, 0, w, h);
  for (let i = 1; i < rails; i++) fill(g, dark ? 'rgba(120,116,100,0.35)' : 'rgba(110,108,100,0.4)', 0, (h * i) / rails, w, 1.5);
  const step = h / lines.length;
  lines.forEach((l, i) => {
    const [text, color] = typeof l === 'string' ? [l, '#17181c'] : l;
    if (text) type(g, text, w / 2, step * (i + 0.5), w * 0.9, step * 0.66, { font: "900 #px 'Arial Black', Arial, sans-serif", color });
  });
};
/** One line on a white strip. */
const strip = (text: string, ink = '#1b2350'): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#d6d2c2' : '#f4f3ee', 0, 0, w, h);
  type(g, text, w / 2, h / 2, w * 0.92, h * 0.68, { font: SANS, color: ink });
};
const WELCOME = ['WELCOME TO', 'LAS VEGAS', 'DRIVE SAFELY'];

/** A round post on its drum of concrete, solid; the drum stays inside the curbs. */
export function post(t: Tools, u: number, w: number, top: number, c: number, drum = true): void {
  shine(t, 0xffffff, 0.04);
  const S = new Stand(t.F, 0, 0);
  const lathe = (line: readonly P2[], n: number, col: number): void => t.y.net(n, line.length - 1, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    return { p: S.p(u + Math.sin(a) * line[j][0], line[j][1], Math.cos(a) * line[j][0]), c: col };
  }, { across: 3, up: 3 });
  lathe([[w / 2, 0], [w / 2, top]], 10, c);
  const r = drum ? Math.min(0.5, t.wide / 2 - Math.abs(u) - 0.06) : w / 2;
  if (drum) lathe([[r, 0], [r, 0.72], [r - 0.03, 0.75], [0, 0.75]], 14, 0xb3aea4);
  t.y.stop(S, r * 2, -r, r, top, u);
}

// ---- Oakey

function rummel(t: Tools): void {
  post(t, 0, 0.34, 5.9, DARK);
  tin(t, plate(4.4, 2.15), 0, 6.72, 0.62, TURQ, { tube: 0x59e0ee, inset: 0.1 });
  paper(t, 4, 1.72, 0, 6.72, 0.318, reader(WELCOME));
  tin(t, plate(0.55, 2.8), 2.2, 9.16, 0.56, TURQ);
  tin(t, plate(4.05, 2.75), -0.1, 9.14, 0.5, RED);
  tin(t, drawn('rummel-bean', 3.4, 1.95, pens.bean), -0.1, 9.32, 0.58, 0x17171a, { tube: 0x7be38f, inset: 0.05 });
  neon(t, 'Rummel\nMotel', -0.1, 9.34, 2.95, 1.6, 0.29, 0xff8f8a, { font: HAND_FONT, face: 0xf8e2dc, r: 0.026 });
  neon(t, 'NO VACANCY', 0.2, 8.07, 1.9, 0.24, 0.25, 0xffb48a, { r: 0.012, inset: 0.012, d: 0.04 });
  tin(t, drawn('rummel-lean', 4.35, 1.3, pens.lean), 0.12, 11.13, 0.5, RED);
  neon(t, 'HEATED', -0.1, 11.44, 2.3, 0.3, 0.25, 0xfff0d8, { spread: 0.16, r: 0.014, inset: 0.016 });
  neon(t, 'POOL', -0.1, 10.92, 2.2, 0.5, 0.25, 0xfff0d8, { font: BLOCK_FONT, spread: 0.08 });
  // the ball of bulbs, a rainbow and rays of red glass round it
  const [hub, r] = [12.45, 0.62];
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.25).net(18, 10, (i, j) => {
    const [a, f] = [(i / 18) * Math.PI * 2, (j / 10 - 0.5) * Math.PI];
    return { p: S.p(Math.sin(a) * Math.cos(f) * r, hub + Math.sin(f) * r, Math.cos(a) * Math.cos(f) * r), c: 0xc4e2d4 };
  }, { bulbs: 0.13, lamp: 1, across: 3.9, up: 1.95 });
  t.y.box(S, -0.07, 0.07, 11.6, 12, -0.07, 0.07, DARK);
  const arc = (q: number): P2[] => Array.from({ length: 19 }, (_, i): P2 => [-Math.cos((i / 18) * Math.PI) * q, hub + Math.sin((i / 18) * Math.PI) * q]);
  glass(t, [arc(0.84), arc(1)], 0.04, 0.026, 0xff4a3a);
  glass(t, Array.from({ length: 9 }, (_, i): P2[] => [1.06, 1.24].map((q): P2 => [-Math.cos(((i + 0.5) / 9) * Math.PI) * q, hub + Math.sin(((i + 0.5) / 9) * Math.PI) * q])), 0.04, 0.022, 0xffe2a8);
}

function paradice(t: Tools): void {
  post(t, 0, 0.36, 5.9, DARK);
  tin(t, there([-2.35, 8.2], [2.3, 8.2], [2.3, 5.7], [2.5, 5.7], [3.1, 9.95], [-2.1, 9.95]), 0, 0, 0.5, NAVY, { tube: 0x6a86ff, power: 0.3 });
  tin(t, plate(4.62, 2.5), -0.02, 6.95, 0.6, 0x1f5f60, { tube: 0x8ff0e0, inset: 0.08 });
  paper(t, 4.2, 2.1, -0.02, 6.95, 0.31, reader(WELCOME));
  neon(t, 'PAR-A-DICE', 0.98, 9.5, 2.95, 0.5, 0.25, 0xff86ac, { font: BOOK_FONT, face: 0xf8d6dd, r: 0.018, inset: 0.02 });
  neon(t, 'MOTEL', 0.92, 8.76, 3, 0.66, 0.25, 0xffa0a8, { face: 0xf8dfe0 });
  tin(t, plate(1.9, 0.76), 1.05, 5.28, 0.3, NAVY);
  paper(t, 1.8, 0.66, 1.05, 5.28, 0.156, (g, w, h) => {
    fill(g, '#26326e', 0, 0, w, h);
    type(g, 'ENTRANCE', w / 2, h * 0.3, w * 0.9, h * 0.36, { font: SANS, color: '#fff6dc' });
    type(g, 'OFFICE', w / 2, h * 0.72, w * 0.66, h * 0.36, { font: SANS, color: '#fff6dc' });
  });
  // the throw: a five and a two
  for (const [u, y, a, pips] of [[-1.92, 9.5, 0.36, [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]]], [-0.98, 9.18, -0.32, [[-1, 1], [1, -1]]]] as const) {
    const turn = ([p, q]: readonly [number, number]): P2 => [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)];
    tin(t, there(...([[-0.46, -0.46], [0.46, -0.46], [0.46, 0.46], [-0.46, 0.46]] as const).map(turn)), u, y, 0.72, 0xd42a24, { tube: 0xff5a50 });
    shine(t, 0xffffff, 0.9);
    both(t, (S, k) => {
      for (const p of pips) {
        const [du, dy] = turn([p[0] * 0.24, p[1] * 0.24]);
        t.y.cut(S, there(...round(0.085, 10)), { face: WHITE, d: 0.03 }, k * (u + du), y + dy, 0.36);
      }
    });
  }
}

// ---- Charleston

function funCity(t: Tools): void {
  post(t, 0, 0.42, 9.9, 0x1d1e22);
  tin(t, plate(0.98, 4.25), -0.76, 4.98, 0.42, 0x3aa5d8, { tube: 0xfff0a0, power: 0.35 });
  down(t, 'MOTEL', -0.76, 6.72, 0.76, 0.68, 0.86, 0.21, 0xffd85a, { r: 0.02 });
  tin(t, drawn('fun-zigzag', 1.1, 4.1, pens.zigzag), 0.82, 5.02, 0.34, 0xf4c62c, { bulbs: 0.13, tube: 0xffc22e, inset: 0.02 });
  tin(t, drawn('fun-cloud', 6.8, 2.4, pens.cloud), 0, 8.24, 0.62, 0x2f9fd6, { edge: 0xf2c833, tube: 0xffa62e, inset: 0.07, r: 0.045 });
  glass(t, drawn('fun-cloud', 6.3, 2.02, pens.cloud).parts.flatMap((p) => p.rings.map((r) => r.map(([a, c]): P2 => [a, 8.24 + c]))), 0.325, 0.026, 0xffe04a, true);
  for (const [ch, u, dy, w, c] of [['F', -2.62, 0.12, 0.72, 0x5dff6a], ['U', -1.76, -0.04, 0.86, 0xff4a4a], ['n', -0.86, -0.16, 0.8, 0x4a9cff], ['C', 0.48, -0.16, 0.86, 0x5dff6a], ['I', 1.16, -0.08, 0.36, 0xff4a4a], ['T', 1.78, 0.02, 0.82, 0x4a9cff], ['Y', 2.6, 0.14, 0.86, 0x5dff6a]] as const)
    neon(t, ch, u, 8.24 + dy, w, 1.16, 0.31, c, { font: ROUND_FONT, face: 0xf4f6f6, bed: 0x1c2a44, r: 0.036, inset: 0.05, d: 0.1 });
  // the little wheel
  const hub = 10.72;
  tin(t, there(...round(0.98, 24)), 0, hub, 0.2, 0x3a9fce);
  tin(t, corners([round(1.06, 28), round(0.86, 28)], 1, 1, true), 0, hub, 0.34, 0xf4c62c, { bulbs: 0.12 });
  glass(t, Array.from({ length: 18 }, (_, i): P2[] => [0.12, 0.84].map((q): P2 => [Math.cos((i / 18) * Math.PI * 2) * q, hub + Math.sin((i / 18) * Math.PI * 2) * q])), 0.115, 0.018, 0x9fe8ff);
  tin(t, there(...round(0.15, 12)), 0, hub, 0.3, 0xf4c62c);
}

function domino(t: Tools): void {
  post(t, 0, 0.42, 5.9, DARK);
  tin(t, drawn('domino-board', 5.2, 2.7, pens.board), 0, 7, 0.7, 0x86afc3, { edge: 0x9aa7ad, tube: 0xcfeaff, inset: 0.09, r: 0.02 });
  neon(t, 'MOTEL', 0, 7.72, 3.7, 0.84, 0.35, 0xf2f6ff, { font: BLOCK_FONT, bed: 0x1f2a32, r: 0.032, inset: 0.05, spread: 0.05 });
  neon(t, 'DOMINO', 0, 6.78, 3.95, 0.74, 0.35, 0xdff0ff, { face: 0xe9eef0, r: 0.028, inset: 0.045, spread: 0.16 });
  shine(t, 0xdfefff, 0.55);
  both(t, (S) => t.y.cut(S, words('DELUXE ACCOMODATIONS', NARROW_FONT, 4.5, 0.42), { face: WHITE, d: 0.02 }, 0, 6.08, 0.35));
}

// ---- Clark, Bridger, to Fremont

function lonePalm(t: Tools): void {
  for (const u of [-0.38, 0.38]) post(t, u, 0.2, 6, DARK);
  tin(t, drawn('palm-loop', 4.9, 3.15, pens.loop), 0.15, 7.25, 0.26, 0xf4c42a, { bulbs: 0.15, tube: 0xffb52e, inset: 0.02 });
  tin(t, plate(1, 4.75), -0.85, 8.04, 0.5, 0x2f8f6e, { tube: 0x8fffd0, power: 0.3 });
  down(t, 'MOTEL', -0.85, 9.86, 0.78, 0.74, 0.92, 0.25, 0xe9fff6);
  tin(t, plate(2.25, 1.5), 0.86, 6.42, 0.56, 0xdf5427, { edge: 0x9a3218, tube: 0xff7a2e, power: 0.5 });
  neon(t, 'LONE\nPALM', 0.86, 6.42, 1.95, 1.22, 0.28, 0xffc63a, { font: SLANT_FONT, face: 0xfbeecb });
  // the palm: a bent trunk in rungs of glass, a crown of leaves
  tin(t, drawn('palm-trunk', 1.1, 4.3, pens.trunk), 0.55, 9.3, 0.2, 0xc9a24c, { tube: 0xffb52e, inset: 0.02 });
  glass(t, Array.from({ length: 12 }, (_, i): P2[] => { const q = i / 12; const u = 0.1 + 0.84 * q ** 0.7; return [[u, 11.1 - q * 3.7], [u + 0.2, 11.16 - q * 3.7]]; }), 0.11, 0.018, 0xffd46a);
  tin(t, drawn('palm-fronds', 2.3, 1.85, pens.fronds), 0.12, 11.66, 0.22, 0x3f9a4c, { tube: 0x4dff6a, inset: 0.03 });
  tin(t, there([-0.7, 0], [-0.5, 0.26], [-0.32, 0.08], [-0.1, 0.32], [0.12, 0.08], [0.34, 0.28], [0.52, 0.06], [0.7, 0]), 0.95, 7.18, 0.3, 0x3f9a4c, { tube: 0x4dff6a, inset: 0.02 });
}

function clarkInn(t: Tools): void {
  post(t, 0, 0.42, 6.4, DARK);
  tin(t, plate(2, 0.46), 0.6, 5.86, 0.4, 0x2a7fb4);
  neon(t, 'VACANCY', 0.6, 5.86, 1.6, 0.27, 0.2, 0xff4a2e, { r: 0.016, inset: 0.014 });
  tin(t, there([2.05, 6.1], [-0.6, 6.1], [-0.6, 7.15], [-2.1, 7.15], [-2.1, 8.2], [2.05, 8.2]), 0, 0, 0.6, 0x3a9fd8);
  paper(t, 3.95, 0.88, -0.02, 7.7, 0.306, reader(['ENJOY'], 4));
  paper(t, 2.45, 1.02, 0.73, 6.7, 0.306, reader([''], 5));
  tin(t, drawn('clark-arrow', 5.1, 1.85, pens.pointing), 0.5, 9.2, 0.5, 0x2f93cf, { tube: 0xff7a24, inset: 0.06, r: 0.042 });
  neon(t, 'MOTEL', -0.32, 9.34, 3.05, 0.76, 0.25, 0xffd890, { font: BLOCK_FONT, bed: 0xc24a1c, r: 0.03, inset: 0.05 });
  shine(t, 0xff8a3a, 0.5);
  both(t, (S, k) => t.y.cut(S, words('AIR CONDITIONED', SANS_FONT, 2.4, 0.2, 0.08), { face: 0x14202c, d: 0.02 }, k * -0.32, 8.8, 0.25));
  tin(t, drawn('clark-bracket', 3.3, 2.2, pens.boomerang), 0.25, 10.95, 0.3, 0xe9ca2c);
  tin(t, drawn('clark-puff', 3.3, 1, pens.puff), -0.55, 10.72, 0.56, 0x2d9a58, { tube: 0xc8ffe4, inset: 0.05, r: 0.026 });
  neon(t, 'Clark Inn', -0.55, 10.72, 2.6, 0.52, 0.28, 0xeafff6, { font: ROUND_FONT, r: 0.02, inset: 0.024 });
}

function goldenInn(t: Tools): void {
  post(t, 0.5, 0.3, 12.2, 0xdba428);
  const flag = corners([[[0, 1], [0.5, 0.87], [1, 1], [1, 0.13], [0.5, 0], [0, 0.13]]], 1.2, 1.3);
  for (const [i, ch] of [...'MOTEL'].entries()) {
    const y = 11.86 - i * 1.22;
    tin(t, flag, -0.34, y, 0.6, 0x9e1f2a, { tube: 0xff5078, inset: 0.05, r: 0.026, power: 0.36 });
    neon(t, ch, -0.34, y - 0.05, 0.72, 0.74, 0.3, 0xffd23a, { font: SLAB_FONT, face: 0xf3cf4a, r: 0.026, inset: 0.035 });
  }
  tin(t, plate(2.5, 0.72), 0, 5.72, 0.5, 0x4a2250);
  neon(t, 'GOLDEN INN', 0, 5.72, 2.15, 0.34, 0.25, 0xffd23a, { font: BLOCK_FONT, face: 0xf5d860, r: 0.014, inset: 0.016 });
  const wave = (y: number): P2[] => Array.from({ length: 41 }, (_, i): P2 => [-1.2 + i * 0.06, y + Math.sin((i / 40) * Math.PI * 12) * 0.045]);
  glass(t, [wave(6), wave(5.44)], 0.27, 0.02, 0xff7ae0);
  for (const [i, text] of ['REFRIGERATED', 'POOL   AAA', 'TV · PHONES'].entries()) {
    tin(t, plate(2.5, 0.44), 0, 5.06 - i * 0.5, 0.44, 0x8a2226);
    paper(t, 2.38, 0.34, 0, 5.06 - i * 0.5, 0.226, strip(text));
  }
}

function apache(t: Tools): void {
  post(t, 0.66, 0.36, 10.9, 0x2f9aa8);
  // the arrow goes through behind both boards, from its feathers to its head
  const [tail, head]: [P2, P2] = [[-1.15, 11.35], [2.15, 6.75]];
  const l = Math.hypot(head[0] - tail[0], head[1] - tail[1]);
  const on = (a: number, s: number): P2 => [tail[0] + ((head[0] - tail[0]) * a - (head[1] - tail[1]) * s) / l, tail[1] + ((head[1] - tail[1]) * a + (head[0] - tail[0]) * s) / l];
  tin(t, there(on(0.5, -0.07), on(l - 0.8, -0.07), on(l - 0.8, 0.07), on(0.5, 0.07)), 0, 0, 0.16, 0xc22a22, { tube: 0xff5a36, inset: 0.01 });
  tin(t, there(on(l - 0.85, -0.42), on(l, 0), on(l - 0.85, 0.42), on(l - 0.66, 0)), 0, 0, 0.2, 0xc22a22, { tube: 0xff5a36, inset: 0.03 });
  tin(t, there(on(-0.2, -0.3), on(0.1, 0), on(-0.2, 0.3), on(0.75, 0.3), on(1.05, 0), on(0.75, -0.3)), 0, 0, 0.2, 0xc22a22, { tube: 0xff5a36, inset: 0.03 });
  tin(t, drawn('apache-eye', 3.7, 1.2, pens.eye), -0.1, 9.72, 0.52, 0x2a93a2, { tube: 0x59ffa0, inset: 0.06, power: 0.35 });
  neon(t, 'Apache', -0.1, 9.72, 2.4, 0.68, 0.26, 0x66ff96, { font: SANS_FONT.replace('bold', 'italic bold'), r: 0.024 });
  tin(t, drawn('apache-eye', 3.8, 1.3, pens.eye), -0.1, 8.3, 0.52, 0xcc2c28, { tube: 0xff7ab0, inset: 0.06, power: 0.35 });
  neon(t, 'MOTEL', -0.1, 8.3, 2.35, 0.62, 0.26, 0xffb4d0, { font: BLOCK_FONT, r: 0.028, inset: 0.04 });
  for (const [y, a, c] of [[7.2, 'MASTER CHARGE', 'VISA  AMERICAN EXPRESS'], [6.6, 'AIR CONDITIONED', 'COLOR TV · TUBS · ICE']] as const) {
    tin(t, plate(2.5, 0.54), -0.1, y, 0.4, 0x2a93a2);
    paper(t, 2.38, 0.44, -0.1, y, 0.206, (g, w, h, dark) => {
      fill(g, dark ? '#ced4d8' : '#f1f2ee', 0, 0, w, h);
      type(g, a, w / 2, h * 0.29, w * 0.8, h * 0.4, { font: SANS, color: '#24408e' });
      type(g, c, w / 2, h * 0.73, w * 0.94, h * 0.4, { font: SANS, color: '#b3262a' });
    });
  }
  tin(t, plate(2.3, 0.4), -0.1, 6.02, 0.36, 0x54181a);
  neon(t, 'NO VACANCY', -0.1, 6.02, 2, 0.25, 0.18, 0xff4a30, { r: 0.014, inset: 0.012 });
}

function hacienda(t: Tools): void {
  post(t, 0, 0.42, 6.2, DARK);
  // every piece of him is drawn in the same box
  const [w, h, u, y] = [5.4, 5.74, -0.42, 8.86];
  const piece = (name: string, pen: old.Pen, d: number, face: number, tube: number, o: Tin = {}): void => tin(t, drawn(`rider-${name}`, w, h, pen, 420), u, y, d, face, { tube, inset: 0.025, r: 0.03, ...o });
  piece('tail', pens.tail, 0.2, CREAM, 0xfff2d0);
  piece('hind', pens.hindLeg, 0.24, 0xb8791f, 0xffc23a, { bulbs: 0.14 });
  piece('horse', pens.horse, 0.46, 0xd9962c, 0xffd23a, { bulbs: 0.14 });
  piece('mane', pens.mane, 0.54, CREAM, 0xfff4dc, { bulbs: 0.14 });
  piece('hooves', pens.hooves, 0.5, WHITE, 0xf2f6ff);
  piece('saddle', pens.saddle, 0.58, 0xa8241f, 0xff5040);
  piece('coat', pens.coat, 0.66, 0x1d6b43, 0x39e08a);
  piece('shirt', pens.shirt, 0.7, WHITE, 0xffd0b0);
  piece('leg', pens.leg, 0.74, 0x1f7a4a, 0x39e08a);
  piece('boot', pens.boot, 0.78, 0xb8261f, 0xff4030);
  piece('hand', pens.hand, 0.7, 0xf0cf4a, 0xffe04a);
  piece('face', pens.face, 0.74, 0xe28a68, 0xff5a4a);
  piece('hat', pens.hat, 0.78, 0x2a3a78, 0x6a9cff);
  // glass drawn over it all: bridle, reins and girth, the horse's eye, his smile
  const at = (...p: P2[]): P2[] => p.map(([a, c]): P2 => [u + (a / 800 - 0.5) * w, y + (0.5 - c / 850) * h]);
  glass(t, [at([366, 72], [392, 54], [410, 82], [448, 118], [472, 132]), at([446, 146], [452, 122], [470, 106], [490, 110]), at([266, 220], [330, 222], [400, 200], [474, 184])], 0.29, 0.034, 0x6aa4ff);
  glass(t, [at([430, 348], [500, 346], [552, 332]), at([430, 362], [500, 362], [546, 350])], 0.31, 0.03, 0x6aa4ff);
  glass(t, [at([444, 62], [452, 58], [458, 64]), at([282, 300], [300, 282], [322, 292], [318, 312], [300, 312]), at([246, 262], [330, 300], [384, 372])], 0.31, 0.022, 0xffe9b0);
  glass(t, [at([134, 86], [142, 84]), at([154, 84], [162, 86]), at([136, 104], [150, 109], [164, 102])], 0.385, 0.014, 0xfff0e0);
}

// ---- past Fremont: Stewart

function luckyCuss(t: Tools): void {
  // its post is the sign: a pink pier with the letters on it
  const S = new Stand(t.F, 0, 0);
  shine(t, 0x6aa8ff, 0.16);
  both(t, (Q) => t.y.cut(Q, plate(0.86, 11.3), { face: 0xe7a9ab, d: 0.27 }, 0, 5.65, 0));
  t.y.stop(S, 0.86, -0.27, 0.27, 11.3);
  down(t, 'MOTEL', 0, 10.12, 0.72, 0.72, 0.92, 0.27, 0x5fb4ff, { font: ROUND_FONT, bed: 0x9fb4d8, r: 0.028, inset: 0.04 });
  for (let i = 0; i < 5; i++) tin(t, corners([[[-0.3, -0.38], [0.3, -0.38], [0.3, 0.38], [-0.3, 0.38]], [[-0.17, -0.25], [0.17, -0.25], [0.17, 0.25], [-0.17, 0.25]]], 1, 1, true), 0.71, 10.12 - i * 0.92, 0.36, 0xeccb3a, { edge: 0xc8a524 });
  tin(t, plate(1.7, 0.36), 0.1, 5.82, 0.62, 0x5a1a1c);
  neon(t, 'NO VACANCY', 0.1, 5.82, 1.5, 0.21, 0.31, 0xff4030, { r: 0.012, inset: 0.01 });
  tin(t, drawn('cuss-cap', 4, 1.5, pens.cap), 0.1, 11.72, 0.72, 0xc8252a, { edge: 0xe0564a, tube: 0xff3a30, inset: 0.06, power: 0.4 });
  neon(t, '“Lucky Cuss”', 0.14, 11.72, 3.5, 0.94, 0.36, 0xffd27a, { font: "italic 900 #px 'Comic Sans MS', 'Brush Script MT', cursive", face: 0xfbf0d4, tilt: -0.07, r: 0.024 });
}

function normandie(t: Tools): void {
  post(t, -1.05, 0.3, 6.2, DARK);
  post(t, 1.35, 0.32, 12.1, 0xd8d6d0);
  // the handle, the blade
  tin(t, plate(0.95, 5.5), -1.05, 8.9, 0.5, 0x9c2222, { edge: 0x54181a, tube: 0xff6a4a, power: 0.3 });
  down(t, 'MOTEL', -1.05, 10.95, 0.74, 0.74, 1, 0.25, 0xff5a3a, { font: BLOCK_FONT, face: 0xf8d8c8 });
  tin(t, drawn('hatchet', 4.3, 2.6, pens.blade), 0.62, 12.6, 0.42, 0x2b3050, { tube: 0xcfe2ff, inset: 0.05, r: 0.034 });
  neon(t, 'Normandie', 0.62, 12.62, 3.4, 1.5, 0.21, 0xffe24a, { font: HAND_FONT, face: 0xfaf0b8, tilt: 0.34, r: 0.022 });
  tin(t, there([-1.45, 11.7], [-0.68, 11.7], [-0.72, 12.6], [-1.02, 13.5], [-1.36, 12.7]), 0, 0, 0.42, 0x2b3050, { tube: 0xcfe2ff, inset: 0.04 });
  tin(t, plate(3.7, 2.2), 0, 4.95, 0.62, DARK);
  paper(t, 3.5, 2, 0, 4.95, 0.316, reader([['ELVIS', '#8c1c20'], 'SLEPT HERE'], 7));
  tin(t, plate(3.3, 0.62), 0, 3.5, 0.44, 0x4a1c24);
  neon(t, 'NO', -1.2, 3.5, 0.55, 0.32, 0.22, 0x4a6cff, { r: 0.018, inset: 0.018 });
  neon(t, 'VACANCY', 0.42, 3.5, 2.1, 0.32, 0.22, 0xff5038, { r: 0.018, inset: 0.018 });
}

function society(t: Tools): void {
  post(t, 0, 0.56, 4.9, 0x6a332c);
  tin(t, drawn('society-dome', 5.1, 2.15, pens.dome), 0, 7.05, 0.66, 0xc3252e, { edge: 0x35353c, power: 0.32, tube: 0x7a6aff, r: 0.018, inset: 0.05 });
  tin(t, plate(5.8, 1.42), 0, 5.35, 0.9, 0x7fd3da, { tube: 0xff6ab0, r: 0.016, inset: 0.06, power: 0.5 });
  neon(t, 'CLEANERS', 0, 5.35, 4.9, 0.92, 0.45, 0xffa0cc, { font: ROUND_FONT, bed: 0x6a2c44, spread: 0.12, r: 0.034, inset: 0.05 });
  neon(t, 'Society', -0.2, 6.92, 3.4, 1.35, 0.33, 0xd6f0ff, { font: HAND_FONT, r: 0.03, inset: 0.035 });
  tin(t, drawn('society-hat', 1.05, 0.72, pens.topHat), 0.62, 7.72, 0.74, 0x1b1c24, { tube: 0x4aa4ff, inset: 0.025, r: 0.024 });
  glass(t, [[[-1.35, 7.46], [-0.6, 7.54], [0.2, 7.6], [1.1, 7.58], [1.8, 7.5]], [[1.8, 7.42], [1.9, 7.5], [1.8, 7.58], [1.74, 7.5], [1.8, 7.42]]], 0.4, 0.028, 0xaad8ff);
}

// ---- Washington

function bowArrow(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xff3020, 0.08);
  both(t, (Q, k) => t.y.cut(Q, plate(1.2, 2.6), { face: 0x64302c, d: 0.3 }, k * -0.7, 1.3, 0));
  t.y.stop(S, 1.2, -0.3, 0.3, 3.4, -0.7);
  tin(t, there([-1.36, 3.3], [-0.05, 3.3], [1.95, 11.5], [-1.95, 10.9]), 0, 0, 0.7, 0xa92023, { edge: 0x6a1a1c, tube: 0xff3a2a, power: 0.32, r: 0.024 });
  tin(t, plate(2.3, 0.95), -0.7, 2.95, 1.1, 0xb82426, { edge: 0x8a1c1e });
  glass(t, [[[-1.85, 3.2], [0.45, 3.2]], [[-1.85, 2.72], [0.45, 2.72]]], 0.57, 0.05, 0xff5a40);
  down(t, 'MOTEL', -1.42, 10.3, 0.82, 0.7, 0.82, 0.35, 0xff5a34, { font: BLOCK_FONT, face: 0xf8d2b8, r: 0.028, inset: 0.04 }, 0.052);
  neon(t, 'BOW &\nARROW', 0.6, 10.42, 1.95, 1, 0.35, 0xff9a4a, { font: "italic bold #px 'Comic Sans MS', 'Segoe Print', cursive", face: 0xf8dcc0, tilt: 0.12, r: 0.02, inset: 0.024 });
  // the bow, strung and drawn
  shine(t, 0xffb0a0, 0.8);
  const bow = drawn('bow', 1.35, 2.3, pens.bow);
  both(t, (Q, k) => {
    t.y.cut(Q, seen(bow, k), { face: 0xf2d9c8, d: 0.06 }, k * 0.45, 8.62, 0.35);
    t.y.outline(Q, seen(bow, k), 0.425, 0.018, 0xffa090, 0.015, k * 0.45, 8.62);
  });
  const [ends, nock]: [readonly [P2, P2], P2] = [[[0.28, 9.72], [0.28, 7.52]], [-0.3, 8.62]];
  glass(t, [[ends[0], nock, ends[1]], [ends[0], [0.05, 8.62], ends[1]]], 0.4, 0.02, 0x6a90ff);
  glass(t, [[nock, [2.2, 8.62]], [[1.86, 8.84], [2.3, 8.62], [1.86, 8.4], [1.86, 8.84]], [[-0.5, 8.78], [-0.3, 8.62], [-0.5, 8.46]], [[-0.34, 8.78], [-0.14, 8.62], [-0.34, 8.46]]], 0.44, 0.024, 0xffc27a);
  neon(t, 'NO', 0.05, 6.72, 0.46, 0.27, 0.35, 0xff4a30, { r: 0.016, inset: 0.014 });
  neon(t, 'VACANCY', -0.45, 6.28, 1.8, 0.36, 0.35, 0xff5a34, { r: 0.018, inset: 0.018 });
  shine(t, 0xff4030, 0.12);
  both(t, (Q, k) => t.y.cut(Q, words('TV', BLOCK_FONT, 1, 0.6), { face: 0xd8b0a0, d: 0.05 }, k * -0.55, 5.55, 0.35));
}

/** The Silver Slipper: 16 feet from toe to heel, blue inside, a gold bow; every bulb on it lit. */
function slipper(t: Tools): void {
  post(t, 0, 0.36, 6.1, DARK);
  const [w, h, y] = [4.9, 3.33, 7.32];
  const shoe = drawn('slipper', w, h, old.slipper);
  tin(t, shoe, 0, y, 1.1, 0xdfe3ea, { edge: 0xc3c8d2, bulbs: 0.12, tube: 0xeef3ff, inset: 0.03, r: 0.026 });
  tin(t, drawn('slipper-mouth', w, h, old.slipperMouth, 200), 0, y, 1.14, 0x2f8fc4);
  for (const m of [-1, 1]) tin(t, there([0, 0], [m * 0.8, 0.5], [m * 0.86, -0.3]), -1.05, y - 0.12, 1.4, 0xf1c65a, { edge: 0xb98a2c, bulbs: 0.12, tube: 0xffe08a, inset: 0.02 });
}

function horseshoe(t: Tools): void {
  for (const u of [-1.08, 1.08]) post(t, u, 0.32, 5.9, DARK);
  const arch = drawn('binion-arch', 6.4, 4, pens.arch);
  tin(t, arch, 0, 8.7, 1.2, 0xe08d30, { edge: 0x2a2320, bulbs: 0.18 });
  // blue-green glass round its sides, one behind the other
  both(t, (S, k) => {
    shine(t, 0x2fe0d8, 0.4);
    for (const v of [0.12, 0.3, 0.48]) t.y.outline(S, seen(arch, k), v, 0.03, 0x34e6dc, -0.05, 0, 8.7);
    t.y.outline(S, seen(arch, k), 0.615, 0.034, 0x34e6dc, 0.03, 0, 8.7);
  });
  const half: P2[] = [[0.98, 1.42], [0.98, 1], [0.55, 1], [0.55, 0], [2.3, 0], [2.3, 1], [1.82, 1], [1.7, 2.5], [2.2, 2.5], [2.2, 3.25], [0.6, 3.25], [0.6, 2.5], [0.98, 2.5], [0.98, 1.94]];
  tin(t, there(...half, ...half.map(([a, c]): P2 => [-a, c]).reverse()), 0, 5.66, 1.3, GOLD, { edge: 0xa8742a, bulbs: 0.18, tube: 0xffd070, inset: 0.03, r: 0.024 });
  tin(t, plate(3.3, 0.6), 0, 9.44, 0.5, 0x1c1418);
  neon(t, 'CASINO', 0, 9.44, 2.95, 0.4, 0.25, 0xff6a80, { font: SLANT_FONT, face: 0xf6c8cc, spread: 0.12 });
}

/** The signs by their names in the plan, and the light each throws on the road. */
export const RAISE: Readonly<Record<string, readonly [(t: Tools) => void, number]>> = {
  rummel: [rummel, 0xff9a6a], 'par-a-dice': [paradice, 0xffd0d8], 'fun-city': [funCity, 0xffc060], domino: [domino, 0xd8ecff],
  'lone-palm': [lonePalm, 0xffc84a], 'clark-inn': [clarkInn, 0xffa860], 'golden-inn': [goldenInn, 0xff8a7a], apache: [apache, 0xff8a9a], hacienda: [hacienda, 0xffc860],
  'lucky-cuss': [luckyCuss, 0x8ab8ff], normandie: [normandie, 0xffd8b0], society: [society, 0xff8ac0],
  'bow-arrow': [bowArrow, 0xff4a34], slipper: [slipper, 0xe6ecff], horseshoe: [horseshoe, 0xffb450],
};
