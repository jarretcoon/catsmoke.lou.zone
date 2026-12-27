// The Boneyard of the Neon Museum: the old signs of Las Vegas on their gravel, after photographs by day and by night. Where each stands is in
// neonMuseumPlan.ts, what they are made of in boneyardKit.ts, the hand-drawn outlines in boneyardPens.ts. A few still burn; the rest stand in coloured floodlight.
import { BLOCK_FONT, HAND_FONT, NARROW_FONT, ROMAN_FONT, SANS_FONT, SLAB_FONT, Stand, corners, drawn, words } from './boneyardKit.ts';
import type { Cut, Yard } from './boneyardKit.ts';
import * as pens from './boneyardPens.ts';
import type { Frame } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import { SIGNS } from './neonMuseumPlan.ts';
import type { SignName } from './neonMuseumPlan.ts';
import { SANS, SERIF, disc, fill, type } from './placeKit.ts';
import type { Paint, Sheet } from './placeKit.ts';

const RED = 0xc6242b;
const CREAM = 0xf1e6c8;
const WHITE = 0xf4f2ec;
const GOLD = 0xe7b32a;
const BLUE = 0x24489a;
const STEEL = 0x3b3431;
const [PINK, HOT, AMBER, LIME, SKY] = [0xff5aa8, 0xff2b2b, 0xffa22e, 0x9dff4a, 0x4fb4ff];

type Turn = { lean?: number; tip?: number; y?: number };
/** What a piece of the yard is drawn with. */
interface Tools {
  y: Yard;
  art: Sheet;
  F: Frame;
}
const stand = (t: Tools, n: SignName, o: Turn = {}, du = 0, dv = 0): Stand => {
  const { at: [u, v], look } = SIGNS[n];
  const F = t.F.at(u, v, (look * Math.PI) / 2);
  return new Stand(F, du, dv, o);
};
/** The ground a sign takes is solid. */
const shut = (t: Tools, n: SignName): void => {
  const p = SIGNS[n];
  t.y.stop(stand(t, n), p.w, -p.back, p.front, Math.min(p.h, 4));
};

/** Paint on a flat board: weathered by day, and after dark in the floodlight that stands in front of it. */
const board = (flood: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): Paint => (g, w, h, dark) => {
  draw(g, w, h);
  let s = w * 7 + h;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) fill(g, `rgba(${r() < 0.5 ? '120,74,46' : '236,232,224'},${0.08 + r() * 0.16})`, r() * w, r() * h, 2 + r() * w * 0.05, 3 + r() * h * 0.22);
  if (!dark) return;
  g.globalCompositeOperation = 'multiply';
  const light = g.createLinearGradient(0, h, 0, 0);
  light.addColorStop(0, flood);
  light.addColorStop(1, '#4a4350');
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
};

// ---- along the wall to McWilliams

function concha(t: Tools): void {
  const S = stand(t, 'concha', { lean: 0.14 });
  const y = t.y.lit({ c: 0xff4438, power: 0.75 });
  const shape = drawn('concha', 6.6, 2.83, pens.conchaBoard);
  y.cut(S, shape, { face: RED, edge: 0xe9e2d6, d: 0.42, pan: 0.07, back: 0x7a4b40 }, 0, 1.85);
  y.outline(S, shape, 0.44, 0.035, 0xffe0d8, 0.12, 0, 1.85);
  const name = words('La Concha', HAND_FONT, 5.2, 1.3);
  y.cut(S, name, { face: WHITE, edge: 0xb8b0a8, d: 0.12 }, 0, 2.02, 0.36);
  y.outline(S, name, 0.49, 0.018, PINK, 0.03, 0, 2.02);
  for (const u of [-1.5, 1.5]) y.box(S, u - 0.1, u + 0.1, 0, 1.1, -0.12, 0.08, STEEL);
  y.trestle(S, 3.4, 2.3);
}

function planet(t: Tools): void {
  const S = stand(t, 'planet', { lean: 0.1 });
  const y = t.y.lit({ c: 0x6a4cff, power: 0.95, reach: 6 });
  y.box(S, -4.8, 4.8, 0.25, 2.45, -0.3, 0, 0x2c2752, { front: 0x5a49a4, bulbs: 0.13 });
  const star = (u: number, h: number, d: number, c: number, turn = 0): void => {
    const shape = corners([pens.spark(0.15).map(([a, b]) => [a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)] as const)], d, d, true);
    y.cut(S, shape, { face: c, edge: 0xcfc9dc, d: 0.14 }, u, h);
  };
  for (const [u, h, d, c, a] of [[-3.7, 1.5, 1.9, 0xf0b3d2, 0], [-2.3, 0.95, 1.1, 0xbfe6e2, 0.3], [-1.1, 1.75, 1.3, 0xf6f2ff, 0], [0.4, 1.2, 2, 0x9fd4d2, 0.12], [1.9, 1.85, 1, 0xf0b3d2, 0.4], [2.7, 1.05, 1.5, 0xf6f2ff, 0], [4, 1.6, 1.7, 0xe99cc4, 0.2]] as const) star(u, h, d, c, a);
  y.box(S, -1.9, 1.7, 2.45, 3.3, -0.55, 0.05, 0xd9d5cc, { front: 0xf3efe6 });
  y.lit({ c: SKY, power: 0.8 });
  y.cut(S, words('STARDUST', NARROW_FONT, 3.1, 0.55, 0.06), { face: 0x6b2f86, edge: 0x4a2060, d: 0.05 }, -0.1, 2.87, 0.05);
  y.trestle(S, 7, 2.2, -0.3);
}

/** The Hard Rock Cafe's Les Paul: 22 m from its strap button to its head, the same on both sides. */
function guitar(t: Tools): void {
  const { y } = t;
  const S = stand(t, 'guitar');
  const [bw, bh, by, d] = [7, 8.87, 4.95, 0.62];
  y.lit({ c: 0xff3a2a, power: 0.85, reach: 14 });
  const body = drawn('guitar-body', bw, bh, pens.guitarBody);
  y.cut(S, body, { face: 0x8d1015, edge: 0xf0e2c0, d, back: 0x8d1015 }, 0, by, -d / 2);
  // the sunburst: each ring of colour a little further in and a little further out of the body
  const faces = [1, -1];
  for (const s of faces) {
    const Q = s > 0 ? S : new Stand(t.F.at(...SIGNS.guitar.at, (SIGNS.guitar.look * Math.PI) / 2 + Math.PI), 0, 0);
    [[0.93, 0xb8191a], [0.83, 0xd23c1c], [0.72, 0xe2701f], [0.58, 0xeb9a2c], [0.42, 0xf2bd4c]].forEach(([k, c], i) => {
      const shape = drawn('guitar-body', bw * k, bh * k, pens.guitarBody);
      const flip: Cut = s > 0 ? shape : mirrored(shape);
      y.cut(Q, flip, { face: c, d: 0.012 }, s * -0.05 * i, by - 0.25 * i * 0.6, d / 2 + i * 0.012);
    });
    const at = d / 2 + 0.07;
    // the scratch plate, two pickups, the bridge and the tailpiece, four knobs
    y.quad(Q, [s * 0.95 - 0.5, 3.1, at], [s * 0.95 + 0.7, 3.5, at], [s * 0.95 + 0.6, 6.3, at], [s * 0.95 - 0.55, 6.6, at], CREAM);
    for (const h of [7.4, 5.4]) y.box(Q, -0.78, 0.78, h - 0.32, h + 0.32, at, at + 0.14, 0xb9bbc0, { front: 0xe6e7ea });
    y.box(Q, -0.85, 0.85, 4.32, 4.52, at, at + 0.16, 0xc9a24a);
    y.box(Q, -0.75, 0.75, 3.7, 3.98, at, at + 0.14, 0xb9bbc0);
    for (const [u, h] of [[1.9, 3.3], [2.55, 2.75], [1.75, 2.35], [2.35, 1.85]]) y.box(Q, s * u - 0.2, s * u + 0.2, h - 0.2, h + 0.2, at, at + 0.2, 0x7a3c12, { front: GOLD });
    // the name across the strings
    y.lit({ c: 0xffb070, power: 0.8, reach: 14 });
    const name = words('Hard Rock', SLAB_FONT, 5.3, 1.35);
    y.cut(Q, name, { face: WHITE, edge: 0x8d1015, d: 0.26, bulbs: 0.17, lamp: 0.8 }, -0.1, 4.95, at + 0.1);
    y.cut(Q, words('CAFE', SLAB_FONT, 2.3, 0.72), { face: WHITE, edge: 0x8d1015, d: 0.22 }, -0.1, 3.72, at + 0.1);
    y.outline(Q, name, at + 0.38, 0.024, AMBER, -0.03, -0.1, 4.95);
    y.lit({ c: 0xff3a2a, power: 0.85, reach: 14 });
    const edge = s > 0 ? body : mirrored(body);
    y.outline(Q, edge, d / 2 + 0.05, 0.07, 0xff2c60, 0.14, 0, by, 1.15);
    y.outline(Q, edge, d / 2 + 0.05, 0.045, 0xff7a3a, 0.42, 0, by);
    // the neck: rosewood between two bright edges, frets, mother of pearl
    const [n0, n1] = [8.5, 18.7];
    y.quad(Q, [-0.56, n0, 0.24], [0.56, n0, 0.24], [0.42, n1, 0.24], [-0.42, n1, 0.24], 0x4a2614);
    for (let i = 0; i < 15; i++) {
      const h = n1 - (n1 - n0) * (1 - 0.88 ** (i + 1)) * 1.12;
      if (h < n0) break;
      const w = 0.42 + (0.14 * (n1 - h)) / (n1 - n0);
      y.quad(Q, [-w, h - 0.035, 0.26], [w, h - 0.035, 0.26], [w, h + 0.035, 0.26], [-w, h + 0.035, 0.26], 0xd8c388);
      if ([2, 4, 6, 8, 11].includes(i)) y.quad(Q, [-w * 0.62, h + 0.16, 0.255], [w * 0.62, h + 0.16, 0.255], [w * 0.62, h + 0.42, 0.255], [-w * 0.62, h + 0.42, 0.255], 0xf4efe0);
    }
    for (const m of [-1, 1]) {
      y.tube(Q, [[m * 0.63, n0], [m * 0.49, n1]], 0.26, 0.055, LIME, false, 1.1);
      y.tube(Q, [[m * 0.3, 4.4], [m * 0.2, n1 + 0.4]], 0.3, 0.022, 0xffe07a);
    }
    y.tube(Q, [[0, 4.4], [0, n1 + 0.4]], 0.3, 0.022, 0xffe07a);
    const head = drawn('guitar-head', 2.1, 3.5, pens.guitarHead, 160);
    y.cut(Q, head, { face: 0x17110f, edge: 0xf0e2c0, d: 0.06 }, 0, n1 + 1.72, 0.2);
    y.outline(Q, head, 0.28, 0.045, 0x5cff9a, 0.09, 0, n1 + 1.72);
    y.cut(Q, words('Gibson', HAND_FONT, 1.1, 0.42), { face: 0xf0d68a, d: 0.03 }, 0, n1 + 2.7, 0.26);
    for (const m of [-1, 1]) for (const h of [0.95, 1.65, 2.35]) y.box(Q, m * 1.12 - 0.19, m * 1.12 + 0.19, n1 + h - 0.12, n1 + h + 0.12, -0.1, 0.12, 0xd8d6cc);
  }
  y.box(S, -0.5, 0.5, 8.4, 18.8, -0.22, 0.22, 0x5b1712);
  // what it stands on
  y.box(S, -1.6, -1.3, 0, 7, -0.16, 0.16, STEEL);
  y.box(S, 1.3, 1.6, 0, 7, -0.16, 0.16, STEEL);
  y.box(S, -2.2, 2.2, 0, 0.35, -0.9, 0.9, 0x9b958a);
}
const mirrored = (c: Cut): Cut => ({ parts: c.parts.map((p) => ({ rings: p.rings.map((r) => r.map(([x, y]) => [-x, y] as const).reverse()), pts: p.pts.map(([x, y]) => [-x, y] as const), tris: p.tris.map(([a, b, d]) => [a, d, b]) })) });

// ---- the east side

/** Letters by themselves, each at its own slant: [letter, u, height, lean, tip, face, edge]. */
type Letter = readonly [string, number, number, number, number, number, number];
function letters(t: Tools, n: SignName, list: readonly Letter[], font: string, light: number, lamp = 0): void {
  const y = t.y.lit({ c: light, power: 0.85, reach: 6 });
  for (const [ch, u, h, lean, tip, face, edge] of list) {
    const S = stand(t, n, { lean, tip, y: Math.abs(tip) * h * 0.3 }, u, (list.indexOf(list.find((l) => l[1] === u)!) % 3) * -0.22);
    const shape = words(ch, font, h * 0.98, h, 0, 130);
    y.cut(S, shape, { face, edge, d: 0.32, pan: 0.09, bulbs: h > 1.6 ? 0.19 : 0.13, lamp, back: 0x5d5148 }, 0, h / 2);
    if (lean > 0.05) y.bar(S, [0, h * 0.8, 0], [0, h * 0.25, -h * 0.34], 0.06, STEEL);
  }
}

function sahara(t: Tools): void {
  const S = stand(t, 'sahara', { lean: 0.3, tip: 0.03 });
  const y = t.y.lit({ c: 0x4a7bff, power: 0.8, reach: 6 });
  y.box(S, -4, 4, 0.2, 3.2, -0.42, 0, 0x7a8288, { front: 0x1d2c57 });
  y.box(S, -4, 4, 0.2, 0.36, 0, 0.12, WHITE);
  y.box(S, -4, 4, 3.04, 3.2, 0, 0.12, WHITE);
  y.lit({ c: 0xd6e2ff, power: 0.95, reach: 7 });
  const name = words('SAHARA', "italic 900 #px 'Arial Black', Arial, sans-serif", 7.2, 1.75, 0.02);
  y.cut(S, name, { face: WHITE, edge: 0x9aa4b8, d: 0.26, pan: 0.06, bulbs: 0.17, lamp: 0.35 }, 0, 1.7);
  y.trestle(S, 6, 2.8, -0.42, 1.1);
}

function horseshoe(t: Tools): void {
  const S = stand(t, 'horseshoe', { lean: 0.1 });
  const y = t.y.lit({ c: 0xffb03a, power: 0.6 });
  const shoe = drawn('horseshoe', 3.7, 4.26, pens.horseshoe);
  y.cut(S, shoe, { face: GOLD, edge: 0xb07a18, d: 0.4, pan: 0.1, bulbs: 0.17, lamp: 0.95, back: 0x6b5030 }, -2.35, 2.35);
  y.outline(S, shoe, 0.42, 0.03, AMBER, -0.02, -2.35, 2.35);
  y.lit({ c: 0x5d7dff, power: 0.7 });
  y.box(S, -0.35, 4.3, 0.75, 2.75, -0.3, 0, 0x1a2f6b, { front: BLUE });
  y.cut(S, words('HORSE\nSHOE', SLAB_FONT, 4.3, 1.9), { face: 0xffe27a, edge: RED, d: 0.2, bulbs: 0.11, lamp: 0.8 }, 1.97, 1.76);
  y.lit({ c: 0xff3030, power: 0.8 });
  const name = words("Binion's", HAND_FONT, 4.7, 1.35);
  y.cut(S, name, { face: RED, edge: 0xf3e3b8, d: 0.24, back: 0x6b2a22 }, 1.9, 3.62);
  y.outline(S, name, 0.26, 0.024, HOT, 0.05, 1.9, 3.62);
  for (const u of [0.4, 3.6]) y.box(S, u - 0.07, u + 0.07, 0, 4.1, -0.36, -0.22, STEEL);
  y.trestle(S, 6.4, 3.2, -0.3);
}

function moulin(t: Tools): void {
  const S = stand(t, 'moulin', { lean: 0.1 });
  const y = t.y.lit({ c: 0xff6fae, power: 0.7, reach: 10 });
  const name = drawn('moulin', 13, 5.46, pens.moulin, 640, 0.75);
  y.cut(S, name, { face: 0xf6b3cd, edge: 0xe489b0, d: 0.42, pan: 0.13, back: 0x8a6070 }, 0, 2.95);
  y.outline(S, name, 0.33, 0.026, PINK, 0.1, 0, 2.95, 1.15);
  for (const u of [-5, -2.4, 0.4, 3, 5.4]) y.trestle(S, 0.9, 1.9, 0, 1.2, u);
  y.bar(S, [-6, 1.5, -0.05], [6.2, 1.5, -0.05], 0.09, STEEL);
  y.bar(S, [-2, 3.4, -0.05], [6.2, 3.1, -0.05], 0.09, STEEL);
}

function nugget(t: Tools): void {
  const S = stand(t, 'nugget', { lean: 0.12 });
  const y = t.y.lit({ c: 0xffb020, power: 0.75 });
  // ribbed yellow sheet between two rails of bulbs
  const ribs = 26;
  for (let i = 0; i < ribs; i++) {
    const [u, w] = [-4.2 + (8.4 * i) / ribs, 8.4 / ribs];
    const out = i % 2 ? 0.07 : 0;
    y.quad(S, [u, 0.55, out], [u + w, 0.55, 0.07 - out], [u + w, 3.65, 0.07 - out], [u, 3.65, out], i % 2 ? 0xd99a12 : 0xf4bd1f);
  }
  y.quad(S, [4.2, 0.55, -0.02], [-4.2, 0.55, -0.02], [-4.2, 3.65, -0.02], [4.2, 3.65, -0.02], 0x7d6630, { share: 0.1 });
  for (const h of [0.3, 3.65]) y.box(S, -4.3, 4.3, h, h + 0.32, -0.1, 0.2, 0xc48a10, { front: 0xffcf2e, bulbs: 0.16, lamp: 0.95 });
  y.cut(S, words('NUGGET', SLAB_FONT, 7.7, 2.1), { face: WHITE, edge: 0x7c2230, d: 0.34, pan: 0.09, bulbs: 0.15, lamp: 0.75 }, 0, 2.12, 0.05);
  y.cut(S, words('Golden', HAND_FONT, 3.6, 1.05), { face: 0xffd84a, edge: 0x9c6a12, d: 0.2, back: 0x7d6630 }, -1.6, 4.3);
  y.trestle(S, 6.4, 3.4, -0.05);
}

function yucca(t: Tools): void {
  const S = stand(t, 'yucca', { lean: 0.08 });
  const y = t.y.lit({ c: 0x35ff8a, power: 0.6, reach: 7 });
  const n = 17;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.04 + (0.92 * i) / (n - 1));
    const long = 3.1 + 1.3 * Math.sin(a) + (i % 2) * 0.5;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (r: number, k: number): P2 => [c * r - s * k, 1.5 + s * r + c * k];
    const leaf: Cut = { parts: [{ rings: [[at(0.3, -0.13), at(long * 0.45, -0.24), at(long, 0), at(long * 0.45, 0.24), at(0.3, 0.13)]], pts: [at(0.3, -0.13), at(long * 0.45, -0.24), at(long, 0), at(long * 0.45, 0.24), at(0.3, 0.13)], tris: [[0, 1, 4], [1, 3, 4], [1, 2, 3]] }] };
    y.cut(S, leaf, { face: i % 2 ? 0x2f7d4a : 0x4f9c54, edge: 0x1d4a30, d: 0.1, back: 0x4d5a48 }, 0, 0, (i % 2) * 0.12);
    y.tube(S, [at(0.5, 0), at(long * 0.92, 0)], (i % 2) * 0.12 + 0.12, 0.03, 0x49ff7c);
  }
  y.lit({ c: 0xfff0d8, power: 0.8, reach: 9 });
  y.box(S, -0.07, 0.07, 1.5, 5.3, 0.24, 0.34, 0x6f8b4c);
  for (const [u, h] of [[-0.3, 4.6], [0.34, 4.8], [-0.2, 5.15], [0.24, 5.4], [0, 5.65]]) y.cut(S, corners([pens.star5(0.3)], 0.62, 0.62, true), { face: WHITE, edge: 0xd9d2b8, d: 0.08 }, u, h, 0.32);
  const name = words('Yucca', HAND_FONT, 3.4, 1.35);
  y.box(S, -2, 2, 0.9, 2.3, 0.26, 0.42, 0xd8d2c2, { front: 0xf0ead8 });
  y.cut(S, name, { face: RED, edge: 0x7c1a1c, d: 0.12 }, 0, 1.6, 0.42);
  y.outline(S, name, 0.56, 0.02, HOT, 0.04, 0, 1.6);
  y.box(S, -1.7, 1.7, 0.12, 0.84, 0.2, 0.4, 0x24563a, { front: 0x2d6d48 });
  y.cut(S, words('MOTEL', BLOCK_FONT, 2.9, 0.5, 0.12), { face: CREAM, edge: 0x8d866e, d: 0.08 }, 0, 0.48, 0.4);
  y.trestle(S, 2.4, 2.6);
}

function duck(t: Tools): void {
  const S = stand(t, 'duck', { lean: 0.12 });
  const y = t.y.lit({ c: 0xffc23a, power: 0.7 });
  const body = drawn('duck', 4.4, 3.96, pens.duck);
  y.cut(S, body, { face: 0xf3cf22, edge: 0xb8901a, d: 0.34, pan: 0.07, bulbs: 0.17, lamp: 0.8, back: 0x7a6636 }, 0.25, 2.35);
  y.outline(S, body, 0.36, 0.028, 0xffd23a, -0.02, 0.25, 2.35);
  y.cut(S, drawn('bill', 1.25, 0.75, pens.bill, 120), { face: 0xf39a1c, edge: 0xb8641a, d: 0.3, bulbs: 0.13, lamp: 0.6 }, -1.55, 3.36, 0.03);
  y.cut(S, corners([pens.star5(0.42)], 0.62, 0.62, true), { face: WHITE, d: 0.05 }, -0.5, 3.6, 0.32);
  y.cut(S, corners([pens.star5(0.42)], 0.3, 0.3, true), { face: 0x15161a, d: 0.05 }, -0.56, 3.6, 0.37);
  y.lit({ c: SKY, power: 0.75 });
  y.box(S, -2.5, 2.5, 0.12, 1.12, 0.2, 0.5, 0x1b3a70, { front: 0x2a5cab });
  y.cut(S, words('UGLY DUCKLING', NARROW_FONT, 4.6, 0.5, 0.02), { face: 0xffe04a, edge: 0x8a6d1a, d: 0.06 }, 0, 0.78, 0.5);
  y.cut(S, words('CAR SALES', NARROW_FONT, 2.4, 0.26, 0.05), { face: WHITE, d: 0.04 }, 0, 0.32, 0.5);
  y.trestle(S, 2.8, 2.6);
}

function barn(t: Tools): void {
  const S = stand(t, 'barn', { lean: 0.04 });
  const y = t.y.lit({ c: 0xff2f4c, power: 0.9 });
  // a tall fin like a splinter, the board across it, a kinked arrow to the door
  const fin: readonly P2[] = [[-0.5, 2.9], [0.1, 2.4], [1.25, 5.9], [0.95, 6.1]];
  y.cut(S, corners([fin.map(([a, b]) => [a + 0.5, b + 0.5] as const)], 1, 1), { face: 0xf6cdd6, edge: 0xb23a52, d: 0.3, back: 0x7a4a50 });
  y.tube(S, fin, 0.33, 0.035, PINK, true);
  y.box(S, -1.9, 1.7, 2.35, 4.3, -0.05, 0.4, 0x7c1a20, { front: 0xb71f2b });
  y.cut(S, words('RED\nBARN', BLOCK_FONT, 2.9, 1.7), { face: 0xffe9e4, edge: 0x7c1a20, d: 0.14 }, -0.1, 3.32, 0.4);
  y.tube(S, [[-1.8, 2.45], [1.6, 2.45], [1.6, 4.2], [-1.8, 4.2]], 0.42, 0.03, HOT, true);
  const dart: readonly P2[] = [[-1.9, 2.3], [-1.1, 2.3], [-0.7, 1.35], [-1.15, 1.35], [-0.35, 0.3], [0.35, 1.45], [-0.12, 1.45], [-0.5, 2.3], [-0.5, 2.3]];
  y.cut(S, corners([dart.slice(0, 8).map(([a, b]) => [a + 0.5, b + 0.5] as const)], 1, 1), { face: 0xffd6de, edge: 0xb23a52, d: 0.25, back: 0x7a4a50 }, 0, 0, 0.05);
  y.tube(S, dart.slice(0, 8), 0.34, 0.03, PINK, true);
  // a cocktail glass that waited for its drink since 1960
  y.cut(S, corners([[[1.7, 1.9], [2.5, 0.9], [2.42, 0.3], [2.1, 0.12], [2.9, 0.12], [2.62, 0.3], [2.56, 0.9], [3.35, 1.9]].map(([a, b]) => [a + 0.5, b + 0.5] as const)], 1, 1), { face: 0xd8f1f4, edge: 0x7fa8b0, d: 0.16, back: 0x6a7a7c }, -0.4, 0, 0.1);
  y.tube(S, [[1.3, 1.9], [2.1, 0.92], [2.95, 1.9]], 0.3, 0.03, SKY, true);
  for (const u of [-1.4, 1.2]) y.box(S, u - 0.08, u + 0.08, 0, 2.4, -0.05, 0.1, STEEL);
  y.trestle(S, 2.4, 3.6);
}

function blackjack(t: Tools): void {
  const S = stand(t, 'blackjack', { lean: 0.22, tip: -0.07, y: 0.14 });
  const y = t.y.lit({ c: 0xff7a2a, power: 0.8 });
  y.cut(S, corners([[[0, 0.06], [1, 0], [0.96, 1], [0.03, 0.86]]], 5.4, 3.3), { face: 0xd9583a, edge: 0x6b4a3c, d: 0.4, back: 0x5d4a40 }, 0, 1.75);
  y.cut(S, words('MOTEL', SANS_FONT, 4.7, 1.25, 0.03), { face: 0xe9ecdf, edge: 0x6b7a74, d: 0.12 }, 0.05, 1.1, 0.4);
  y.cut(S, words('BLACK JACK', NARROW_FONT, 3.9, 0.62, 0.02), { face: 0xbfc6c2, edge: 0x59605e, d: 0.09 }, -0.2, 2.35, 0.4);
  for (const [i, r] of [-0.16, 0.16].entries()) {
    const Q = stand(t, 'blackjack', { lean: 0.22, tip: r, y: 0.14 }, 1.9 + i * 0.55, -0.45);
    y.box(Q, -0.42, 0.42, 3, 4.2, 0, 0.05, 0xd8d2c4, { front: 0xf6f3ea });
    y.cut(Q, words(i ? 'J' : 'A', ROMAN_FONT, 0.5, 0.7, 0, 90), { face: i ? 0x17181c : RED, d: 0.03 }, 0, 3.62, 0.05);
  }
  y.trestle(S, 4, 2.7, 0, 1);
}

// ---- the south wall

function rose(t: Tools): void {
  const S = stand(t, 'rose', { lean: 0.05 });
  const y = t.y.lit({ c: 0x5b8cff, power: 0.8 });
  y.box(S, -4.3, 5.8, 1.6, 3.7, -0.35, 0, 0x1f3f86, { front: 0x2c5fb8 });
  y.box(S, -4.3, 5.8, 1.5, 1.62, -0.35, 0.08, WHITE);
  y.box(S, -4.3, 5.8, 3.68, 3.8, -0.35, 0.08, WHITE);
  y.lit({ c: 0xe8f0ff, power: 0.9 });
  const name = words('DESERT ROSE', SANS_FONT, 8.9, 1.3, 0.04, 420);
  y.cut(S, name, { face: WHITE, edge: 0x8fa3c8, d: 0.2, pan: 0.05 }, 1.1, 2.66);
  y.outline(S, name, 0.17, 0.022, 0xf3f6ff, 0.07, 1.1, 2.66, 0.9);
  y.cut(S, words('MOTEL', SANS_FONT, 3, 0.5, 0.2), { face: RED, edge: 0x701a1e, d: 0.12, back: 0x5d4a40 }, 3.8, 1.2);
  // the rose: petals round a heart, a stem with two leaves
  y.lit({ c: 0xff5a90, power: 0.8 });
  for (let i = 0; i < 4; i++) {
    const [r, k] = [1.35 - i * 0.3, 7 - i];
    const ring = Array.from({ length: k * 4 }, (_, j): P2 => {
      const a = (j / (k * 4)) * Math.PI * 2 + i * 0.5;
      const q = r * (0.86 + 0.14 * Math.abs(Math.cos((a * k) / 2)));
      return [Math.cos(a) * q, Math.sin(a) * q];
    });
    y.cut(S, corners([ring], 1, 1, true), { face: [0xd8386c, 0xea6390, 0xd8386c, 0xf6a3bd][i], edge: 0x8a1f44, d: 0.13, back: i ? undefined : 0x6d4450 }, -4.95, 3.1, i * 0.12);
    if (i % 2 === 0) y.tube(S, ring.map(([a, b]) => [a - 4.95, b + 3.1] as const), i * 0.12 + 0.16, 0.026, PINK, true);
  }
  y.lit({ c: 0x4dff8a, power: 0.6 });
  y.box(S, -5.03, -4.87, 0, 1.9, -0.05, 0.1, 0x2f6b3e);
  for (const s of [-1, 1]) y.cut(S, corners([[[0, 0], [s * 0.5, 0.42], [s * 1.05, 0.46], [s * 0.7, 0.05]].map(([a, b]) => [a, b] as const)], 1, 1, true), { face: 0x3f8a4c, d: 0.08 }, -4.95, 0.7 + (s > 0 ? 0.35 : 0));
  for (const u of [-3, 0.6, 4.6]) y.box(S, u - 0.1, u + 0.1, 0, 1.6, -0.3, -0.1, STEEL);
  y.trestle(S, 7, 3, -0.35, 1);
}

function center(t: Tools): void {
  const S = stand(t, 'center', { lean: 0.1, tip: 0.02 });
  const y = t.y.lit({ c: 0xff4a4a, power: 0.8 });
  y.box(S, -2.6, 2.6, 0.2, 1.9, -0.35, 0, 0x8a1c22, { front: 0xc42830 });
  y.cut(S, words('MOTEL', SLAB_FONT, 4.6, 1.15), { face: WHITE, edge: 0x7c5a5a, d: 0.14 }, 0, 1.05);
  y.lit({ c: SKY, power: 0.8 });
  const arch: P2[] = [[-2.4, 1.95], [2.4, 1.95], ...Array.from({ length: 9 }, (_, i): P2 => [2.4 * Math.cos((i / 8) * Math.PI), 2.35 + 1.5 * Math.sin((i / 8) * Math.PI)])];
  y.cut(S, corners([arch.map(([a, b]) => [a + 0.5, b + 0.5] as const)], 1, 1), { face: 0x3a6f9c, edge: 0xdfe6ea, d: 0.3, pan: 0.05, back: 0x4c565c });
  const name = words('City\nCenter', HAND_FONT, 3.4, 1.65);
  y.cut(S, name, { face: WHITE, edge: 0x8ea4b4, d: 0.12 }, 0, 2.75, 0.25);
  y.outline(S, name, 0.38, 0.018, 0xbfe2ff, 0.03, 0, 2.75);
  y.trestle(S, 3.8, 2.4, -0.3);
}

// ---- the west side

function arrow(t: Tools): void {
  const S = stand(t, 'arrow', { lean: 0.16, tip: 0.05 });
  const y = t.y.lit({ c: 0xffa820, power: 0.75 });
  y.cut(S, drawn('arrow', 4.4, 3.14, pens.arrow, 200), { face: 0xf7cf23, edge: 0xa67d14, d: 0.4, pan: 0.05, bulbs: 0.18, lamp: 0.95, back: 0x7a6636 }, 0, 2.2);
  const Q = stand(t, 'arrow', { lean: 0.34, tip: -0.12, y: 0.2 }, 1.6, -0.5);
  y.cut(Q, corners([[[0, 0.35], [0.12, 0.05], [0.88, 0], [1, 0.4], [0.85, 0.95], [0.15, 1]]], 3.4, 1.5), { face: 0xe2962a, edge: 0x7a4b1a, d: 0.3, back: 0x5d4a40 }, 0, 1.1);
  y.cut(Q, words('Cocktails', HAND_FONT, 2.7, 0.8), { face: 0x6e2318, d: 0.05 }, 0, 1.15, 0.3);
  y.trestle(S, 2, 2.6);
}

function plume(t: Tools): void {
  const y = t.y.lit({ c: 0xff66b4, power: 0.85, reach: 7 });
  for (const [i, [u, h, lean, flip]] of ([[-1.35, 4.7, 0.1, 1], [0.9, 4.1, 0.2, -1], [2.1, 2.9, 0.3, 1]] as const).entries()) {
    const S = stand(t, 'plume', { lean, tip: flip * -0.08, y: 0.05 }, u, -0.35 * i);
    const shape = drawn(`plume${flip}`, h * 0.65, h, (g, w, k) => {
      if (flip < 0) (g.translate(w, 0), g.scale(-1, 1));
      pens.plume(g, w, k);
    }, 240);
    y.cut(S, shape, { face: 0xf7b6cf, edge: 0xf4f1ee, d: 0.42, pan: 0.16, back: 0xa88a94 }, 0, h / 2);
    y.outline(S, shape, 0.44, 0.045, 0xffe9d2, 0.02, 0, h / 2);
    y.outline(S, shape, 0.28, 0.02, PINK, 0.16, 0, h / 2);
    y.outline(S, shape, 0.28, 0.02, PINK, 0.3, 0, h / 2);
    y.bar(S, [0, h * 0.7, 0], [0, h * 0.18, -h * 0.35], 0.07, STEEL);
  }
}

function chapel(t: Tools): void {
  const { y, art } = t;
  const S = stand(t, 'chapel', { lean: 0.03 });
  y.lit({ c: 0xb07aff, power: 0.7 });
  const upright = (text: string, bg: string, ink: string, font: string): Paint => board('#b98cff', (g, w, h) => {
    fill(g, bg, 0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 2);
    type(g, text, 0, 0, h * 0.92, w * 0.86, { font, color: ink });
    g.restore();
  });
  y.box(S, -1.9, -1.15, 0.5, 5.2, -0.3, 0, 0xe8e6df);
  y.picture(art, art.cell(56, 336, upright('Mon Bel Ami', '#f3f1ea', '#1e2140', SERIF)), S, -1.525, 2.85, 0.75, 4.7, 0.02);
  y.box(S, 0.9, 1.85, 0.2, 6, -0.35, 0, 0x55606c);
  y.picture(art, art.cell(66, 400, upright('WEDDING CHAPEL', '#6d7985', '#f2f2ee', SANS)), S, 1.375, 3.1, 0.95, 5.8, 0.02);
  // slats between them, an arch, a pair of bells
  for (let i = 0; i < 15; i++) y.box(S, -1.15, 0.9, 1 + i * 0.27, 1.17 + i * 0.27, -0.22, -0.12, 0xc9ccca);
  const heart = drawn('heart', 1.7, 1.5, (g, w, h) => {
    g.beginPath();
    g.moveTo(w / 2, h);
    g.bezierCurveTo(-w * 0.35, h * 0.45, w * 0.1, -h * 0.35, w / 2, h * 0.25);
    g.bezierCurveTo(w * 0.9, -h * 0.35, w * 1.35, h * 0.45, w / 2, h);
    g.fill();
  }, 90);
  y.lit({ c: 0xff5c8c, power: 0.8 });
  y.cut(S, heart, { face: 0xf0688c, edge: WHITE, d: 0.2, back: 0x8a6070 }, -0.12, 3.6, -0.1);
  y.outline(S, heart, 0.13, 0.03, PINK, 0.09, -0.12, 3.6);
  y.trestle(S, 2.8, 3.6, -0.3);
}

function hotel(t: Tools): void {
  const S = stand(t, 'hotel', { lean: 0.12 });
  const y = t.y.lit({ c: 0xff5f8f, power: 0.75 });
  y.box(S, -3.5, 3.5, 1.1, 3.7, -0.35, 0, 0xa9808c, { front: 0xf3ece4 });
  y.box(S, -3.5, 3.5, 3.2, 3.7, 0, 0.05, 0xb14a72);
  y.box(S, -3.5, 3.5, 0.95, 1.12, -0.2, 0.12, 0xd9a21c, { bulbs: 0.13, lamp: 0.7, front: 0xf4c53a });
  const name = words('HOTEL', SLAB_FONT, 6, 1.7, 0.04);
  y.cut(S, name, { face: 0xb8406a, edge: 0x6d2440, d: 0.16 }, 0, 2.18, 0.02);
  y.outline(S, name, 0.2, 0.024, 0xff7ab8, 0.05, 0, 2.18);
  const Q = stand(t, 'hotel', { lean: 0.35 }, -0.9, 0.35);
  y.lit({ c: 0x40ff90, power: 0.7 });
  y.box(Q, -1.7, 1.7, 0.04, 1.05, -0.12, 0, 0x2c4a3a, { front: 0x3f7a55 });
  y.cut(Q, words('POKER', SLAB_FONT, 3, 0.72, 0.03), { face: 0xf0ead6, edge: 0x1d3527, d: 0.07 }, 0, 0.54);
  y.trestle(S, 5.4, 3, -0.35);
}

function mart(t: Tools): void {
  const { y, art } = t;
  const S = stand(t, 'mart', { lean: 0.1, tip: -0.04, y: 0.16 });
  y.lit({ c: 0x7aa8ff, power: 0.6 });
  y.box(S, -3.3, 3.3, 0.95, 3.25, -0.28, 0, 0x5b6a78);
  y.picture(art, art.cell(344, 120, board('#8fb4ff', (g, w, h) => {
    fill(g, '#5f7488', 0, 0, w, h);
    type(g, 'MINIMART', w * 0.5, h * 0.24, w * 0.86, h * 0.4, { color: '#f4f2ea' });
    type(g, 'Snacks, Cold Drinks, Film', w * 0.5, h * 0.56, w * 0.8, h * 0.2, { color: '#f4f2ea' });
    fill(g, '#f4f2ea', w * 0.03, h * 0.7, w * 0.94, 2);
    type(g, 'FREE ASPIRIN & TENDER SYMPATHY', w * 0.5, h * 0.85, w * 0.9, h * 0.19, { font: "italic bold 100px 'Arial Narrow', Arial, sans-serif", color: '#f4f2ea' });
  })), S, 0, 2.1, 6.6, 2.3, 0.02);
  const Q = stand(t, 'mart', { lean: 0.3 }, 0.4, 0.3);
  y.box(Q, -1.3, 1.3, 0.05, 0.78, -0.16, 0, 0x8a8a84);
  y.picture(art, art.cell(170, 48, board('#c8d8ff', (g, w, h) => {
    fill(g, '#ece9e0', 0, 0, w, h);
    type(g, '#2 DIESEL', w / 2, h / 2, w * 0.9, h * 0.8, { color: '#2c3550' });
  })), Q, 0, 0.415, 2.6, 0.73, 0.02);
  y.trestle(S, 5, 2.8, -0.28);
}

function jackpot(t: Tools): void {
  const S = stand(t, 'jackpot');
  const y = t.y.lit({ c: 0xffd080, power: 0.4 });
  const name = words('JACKPOT', SLAB_FONT, 6.2, 1.2, 0.05);
  y.cut(S, name, { face: CREAM, edge: 0xb4a37c, d: 0.28, pan: 0.05, bulbs: 0.13, lamp: 0.95, back: 0x7a6c50 }, 0, 4.8);
  y.box(S, -3.1, 3.1, 4.06, 4.18, -0.05, 0.25, STEEL);
  for (const u of [-2.6, 0, 2.6]) y.box(S, u - 0.07, u + 0.07, 0, 4.1, 0, 0.14, STEEL);
  y.bar(S, [-2.6, 0.2, 0.07], [0, 4, 0.07], 0.06, STEEL);
  y.bar(S, [2.6, 0.2, 0.07], [0, 4, 0.07], 0.06, STEEL);
}

function ernie(t: Tools): void {
  const S = stand(t, 'ernie', { lean: 0.09 });
  const y = t.y.lit({ c: 0xff8a7a, power: 0.8 });
  const [w, h] = [5.2, 2];
  // the board swells up in the middle
  const ring = (d: number): P2[] => [[-w / 2 + d, 0.2 + d], [w / 2 - d, 0.2 + d], ...Array.from({ length: 9 }, (_, i): P2 => [(w / 2 - d) * (1 - i / 4), 0.2 + h - 0.35 - d + 0.35 * Math.sin((i / 8) * Math.PI)])];
  y.cut(S, corners([ring(0)], 1, 1, true), { face: 0xe4b52a, edge: 0xa37c1c, d: 0.35, back: 0x6b5a3a });
  y.cut(S, corners([ring(0.14)], 1, 1, true), { face: 0x7c1f33, d: 0.02 }, 0, 0, 0.35);
  y.cut(S, words("Ernie's", HAND_FONT, 4.2, 1.5), { face: WHITE, edge: 0xb8a8a8, d: 0.07 }, 0, 1.2, 0.36);
  y.trestle(S, 3.6, 1.8);
}

// ---- the bed in the middle

function jerry(t: Tools): void {
  const S = stand(t, 'jerry', { lean: 0.16 });
  const y = t.y.lit({ c: 0xff4040, power: 0.85 });
  y.cut(S, corners([[[0, 0.1], [0.5, 0], [1, 0.1], [0.94, 0.95], [0.5, 1], [0.06, 0.95]]], 3.7, 2), { face: 0xd8323a, edge: 0xf0dcc8, d: 0.3, pan: 0.04, back: 0x7a4a44 }, 0, 1.2);
  const name = words("Jerry's", HAND_FONT, 3, 1);
  y.cut(S, name, { face: WHITE, edge: 0x9c8a84, d: 0.1 }, 0, 1.6, 0.27);
  y.outline(S, name, 0.39, 0.018, 0xffd0b8, 0.03, 0, 1.6);
  y.lit({ c: 0xffb52e, power: 0.8 });
  y.cut(S, words('NUGGET', SLAB_FONT, 2.9, 0.62, 0.03), { face: 0xffd348, edge: 0x8a5f14, d: 0.12 }, 0, 0.66, 0.27);
  // the lump of gold itself
  const c = S.p(0, 2.75, 0.05);
  y.net(12, 7, (i, j) => {
    const [a, q] = [(i / 12) * Math.PI * 2, (j / 7 - 0.5) * Math.PI];
    const r = 0.72 * (1 + 0.16 * Math.sin(a * 3 + j * 1.9) + 0.1 * Math.cos(a * 5 - j));
    const p: P3 = [c[0] + Math.cos(q) * Math.sin(a) * r * 1.25, c[1] + Math.sin(q) * r * 0.75, c[2] + Math.cos(q) * Math.cos(a) * r];
    return { p, c: (i + j) % 3 ? 0xe8b23a : 0xffd76a };
  });
}

/** Eight splinters of a name, 5 m high, each on its own legs: yellow bulbs in red tin. */
function stardust(t: Tools): void {
  const y = t.y;
  const step = 2.62;
  [...'STARDUST'].forEach((ch, i) => {
    const S = stand(t, 'stardust', { lean: 0.12 + (i % 3) * 0.035, tip: [0.05, -0.02, 0.03, -0.05, 0.02, 0.06, -0.03, 0.04][i], y: 0.3 }, (i - 3.5) * step, (i % 2) * -0.3);
    y.lit({ c: 0xff2f22, power: 0.7, reach: 9 });
    const h = [5.2, 4.9, 5.1, 4.8, 4.9, 4.7, 5, 4.9][i];
    y.cut(S, corners(pens.STARDUST[ch], 2.35, h), { face: 0xf6d77a, edge: 0xd6341f, d: 0.46, pan: 0.12, bulbs: 0.2, lamp: 1, back: 0x7b2c22 }, 0, h / 2);
    y.trestle(S, 1.1, 3.1, 0, 1.3);
  });
}

function riviera(t: Tools): void {
  const S = stand(t, 'riviera');
  const y = t.y.lit({ c: 0xff8a50, power: 0.4, reach: 14 });
  const name = words('RIVIERA', SLAB_FONT, 7.4, 1.55, 0.02, 320);
  y.cut(S, name, { face: 0xfff1dc, edge: 0xdc5a2c, d: 0.3, pan: 0.07, bulbs: 0.13, lamp: 1, back: 0x7a5040 }, 0, 6.5);
  y.outline(S, name, 0.32, 0.026, 0xff6a30, -0.02, 0, 6.5);
  y.box(S, -3.7, 3.7, 5.6, 5.74, -0.1, 0.3, STEEL);
  for (const u of [-2.9, 2.9]) y.box(S, u - 0.1, u + 0.1, 0, 5.7, 0, 0.2, STEEL);
  y.bar(S, [-2.9, 1, 0.1], [2.9, 5.5, 0.1], 0.07, STEEL);
  y.bar(S, [2.9, 1, 0.1], [-2.9, 5.5, 0.1], 0.07, STEEL);
}

function liberace(t: Tools): void {
  const S = stand(t, 'liberace', { lean: 0.05 });
  const y = t.y.lit({ c: 0xff5ad0, power: 0.6 });
  const name = words('Liberace', HAND_FONT, 5.4, 1.9, 0.01, 320);
  y.cut(S, name, { face: 0x3c2a3a, edge: 0x241a24, d: 0.08 }, 0, 3.1);
  y.outline(S, name, 0.13, 0.04, 0xff4fc0, 0.02, 0, 3.1, 1.15);
  // a grand piano's lid with keys below the name
  y.cut(S, corners([[[0, 0], [1, 0], [1, 0.35], [0.72, 0.42], [0.55, 0.85], [0.2, 1], [0, 0.8]]], 4.4, 1.5), { face: 0x1a1a1f, edge: 0xcfcad8, d: 0.2, back: 0x3a3438 }, 0, 1.1, -0.1);
  for (let i = 0; i < 22; i++) y.box(S, -2.1 + i * 0.19, -1.93 + i * 0.19, 0.3, 0.62, 0.1, 0.16, i % 3 === 1 ? 0x141418 : WHITE);
  y.trestle(S, 4, 3.4);
}

/** The Stardust's tower of stars: a lattice mast with four-pointed stars up its side. */
function sparks(t: Tools): void {
  const S = stand(t, 'sparks');
  const y = t.y.lit({ c: 0x5a7dff, power: 0.8, reach: 12 });
  const [r, h] = [0.42, 9.6];
  const legs: readonly P2[] = [[-r, r], [r, r], [r, -r], [-r, -r]];
  const at = (i: number, k: number): P3 => [legs[i % 4][0], k, legs[i % 4][1]];
  for (let i = 0; i < 4; i++) y.bar(S, at(i, 0), at(i, h), 0.1, 0x4a63b8);
  for (let k = 0; k < 8; k++) for (let i = 0; i < 4; i++) y.bar(S, at(i, (k * h) / 8), at(i + 1, ((k + 1) * h) / 8), 0.05, 0x4a63b8);
  for (const [i, [u, k, d, c]] of ([[-0.9, 9.5, 2.4, 0xf6d25a], [0.95, 8.1, 1.8, 0xf0a2c8], [-0.95, 6.9, 1.7, 0x9ad8d2], [0.9, 5.6, 2.1, 0xf6d25a], [-0.8, 4.3, 1.6, 0xf0a2c8], [0.8, 3.1, 1.7, 0x9ad8d2]] as const).entries()) {
    const star = corners([pens.spark(0.14)], d, d * 1.15, true);
    for (const q of [0, 2]) {
      const Q = q ? new Stand(S.F, 0, 0, { turn: Math.PI }) : S;
      y.cut(Q, star, { face: c, edge: 0xe8e2f0, d: 0.16, bulbs: 0.15, lamp: i % 2 ? 0.3 : 0.9 }, q ? -u : u, k, r);
      if (i % 2) y.outline(Q, star, r + 0.18, 0.026, i === 1 ? PINK : 0x7ff0ff, 0.02, q ? -u : u, k);
    }
  }
}

/** The Silver Slipper: 5 m from toe to heel, on its post. */
function slipper(t: Tools): void {
  const S = stand(t, 'slipper');
  const y = t.y.lit({ c: 0xd8e4ff, power: 0.7, reach: 7 });
  const [w, h, up] = [4.9, 3.33, 2.35];
  for (const q of [0, 1]) {
    const Q = q ? new Stand(S.F, 0, 0, { turn: Math.PI }) : S;
    const flip = (c: Cut): Cut => (q ? mirrored(c) : c);
    const shoe = flip(drawn('slipper', w, h, pens.slipper));
    y.cut(Q, shoe, { face: 0xe6e9ee, edge: 0xb9bec8, d: 0.5, bulbs: 0.12, lamp: 1 }, 0, up);
    y.cut(Q, flip(drawn('slipper-mouth', w, h, pens.slipperMouth, 200)), { face: 0x6a2c7a, d: 0.02 }, 0, up, 0.5);
    y.outline(Q, shoe, 0.52, 0.03, 0xe9f0ff, 0.03, 0, up);
    // the bow on its toe
    const s = q ? 1 : -1;
    for (const m of [-1, 1]) y.cut(Q, corners([[[0, 0], [m * 0.75, 0.42], [m * 0.8, -0.28]]], 1, 1, true), { face: 0xf0a2c8, edge: 0xb05a88, d: 0.16 }, s * 1.05, up - 0.15, 0.46);
  }
  y.box(S, -0.16, 0.16, 0, 1.3, -0.16, 0.16, STEEL);
  y.box(S, 1.95, 2.1, 0, 0.9, -0.1, 0.1, STEEL);
  y.box(S, -1.6, 1.6, 0, 0.3, -0.7, 0.7, 0x9b958a);
}

/** Treasure Island's skull, 6 m from chin to crown, set down on the gravel to stare over the path at the sky. */
function skull(t: Tools): void {
  const S = stand(t, 'skull', { lean: 0.3, tip: 0.13, y: 2.62 });
  const y = t.y.lit({ c: 0xb06aff, power: 0.7, reach: 7 });
  const R = 3.05;
  const near = (d: P3, x: number, k: number, z: number, wide: number): number => {
    const l = Math.hypot(x, k, z);
    return Math.exp(-((d[0] - x / l) ** 2 + (d[1] - k / l) ** 2 + (d[2] - z / l) ** 2) / wide);
  };
  y.net(60, 40, (i, j) => {
    const q = (i / 60) * 2 - 1;
    const a = Math.sign(q) * Math.abs(q) ** 1.55 * Math.PI; // most of the net is on the face
    const f = (j / 40 - 0.5) * Math.PI;
    const d: P3 = [Math.cos(f) * Math.sin(a), Math.sin(f), Math.cos(f) * Math.cos(a)];
    const low = Math.max(0, -d[1]);
    const eye = near(d, -0.4, 0.0, 0.9, 0.062) + near(d, 0.4, 0.0, 0.9, 0.062);
    const nose = near(d, 0, -0.27, 0.96, 0.009) + near(d, -0.07, -0.37, 0.93, 0.008) + near(d, 0.07, -0.37, 0.93, 0.008);
    const brow = near(d, -0.42, 0.36, 0.84, 0.028) + near(d, 0.42, 0.36, 0.84, 0.028) + 0.8 * near(d, 0, 0.12, 0.99, 0.012);
    const cheek = near(d, -0.72, -0.3, 0.62, 0.03) + near(d, 0.72, -0.3, 0.62, 0.03);
    const hollow = near(d, -0.74, -0.62, 0.34, 0.06) + near(d, 0.74, -0.62, 0.34, 0.06);
    const jut = near(d, 0, -0.6, 0.8, 0.09);
    const r = 1 - 0.36 * Math.min(1, eye * 1.3) - 0.2 * Math.min(1, nose * 1.3) + 0.08 * brow + 0.13 * cheek - 0.24 * hollow + 0.07 * jut;
    const front = d[2] > 0.3 && Math.abs(d[0]) < 0.44;
    const teeth = front && d[1] < -0.52 && d[1] > -0.78;
    const gap = teeth && (Math.abs(d[1] + 0.65) < 0.022 || Math.abs(Math.sin(d[0] * 21)) < 0.26);
    const p = S.p(d[0] * r * R * (0.9 - 0.34 * low), (d[1] * r * (d[1] < 0 ? 1.04 : 0.98) + 0.05) * R, d[2] * r * R * (0.98 + 0.06 * low) - (gap ? 0.12 : 0));
    const dark = eye > 0.45 || nose > 0.55;
    return { p, c: dark ? 0x17120f : gap ? 0x40382c : teeth ? 0xf6efd8 : 0xe9dfc6, share: dark ? 0.12 : 1 };
  }, { across: 14, up: 7 });
}

/** The Aladdin's lamp: gold, its lid a cage of gilt ribs full of bulbs. */
function lamp(t: Tools): void {
  const S = stand(t, 'lamp');
  const y = t.y.lit({ c: 0xffb23a, power: 0.6, reach: 6 });
  /** Something turned on a lathe, squeezed by `k` along u. */
  const turned = (line: readonly P2[], n: number, c: number, o: { bulbs?: number; lamp?: number } = {}, k = 1, u = 0): void => y.net(n, line.length - 1, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    return { p: S.p(u + Math.sin(a) * line[j][0] * k, line[j][1], Math.cos(a) * line[j][0]), c };
  }, { across: 6.4 * k, up: 2, ...o });
  turned([[1.3, 0], [1.3, 0.3], [0.7, 0.42], [0.4, 0.6]], 20, 0xe9b9b2);
  turned([[0.4, 0.6], [1, 0.8], [1.3, 1.1], [1.36, 1.35], [1.2, 1.62], [0.9, 1.76]], 22, 0xe9ae2c, { bulbs: 0.17, lamp: 0.8 }, 1.35);
  turned([[0.98, 1.74], [1, 1.95], [0.92, 1.98]], 22, 0xffd45a, { bulbs: 0.13, lamp: 1 });
  // the spout to the left with its flame, the handle to the right
  const curl = (line: readonly (readonly [number, number, number])[], c: number): void => y.net(10, line.length - 1, (i, j) => {
    const a = (i / 10) * Math.PI * 2;
    const [u, k, r] = line[j];
    const [p, q] = [line[Math.max(0, j - 1)], line[Math.min(line.length - 1, j + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { p: S.p(u - ((q[1] - p[1]) / l) * Math.cos(a) * r, k + ((q[0] - p[0]) / l) * Math.cos(a) * r, Math.sin(a) * r), c };
  }, { across: 2, up: 3 });
  curl([[-1.5, 1.2, 0.42], [-2, 1.24, 0.32], [-2.4, 1.5, 0.24], [-2.62, 1.85, 0.2], [-2.7, 2.05, 0.24]], 0xe9ae2c);
  curl([[1.55, 1.05, 0.13], [2.2, 0.95, 0.13], [2.66, 1.3, 0.13], [2.6, 1.8, 0.13], [2.15, 1.95, 0.13], [1.85, 1.7, 0.11]], 0xffd45a);
  const flame = drawn('flame', 0.8, 1.3, (g, w, h) => {
    g.beginPath();
    g.moveTo(w * 0.5, h);
    g.bezierCurveTo(-w * 0.2, h * 0.8, w * 0.2, h * 0.4, w * 0.62, 0);
    g.bezierCurveTo(w * 0.6, h * 0.35, w * 1.25, h * 0.75, w * 0.5, h);
    g.fill();
  }, 80);
  for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const Q = new Stand(S.F.at(-2.7, 0), 0, 0, { turn });
    y.cut(Q, flame, { face: 0xff8a2a, edge: 0xffd06a, d: 0.05 }, 0, 2.75);
    if (turn === 0 || turn === Math.PI) y.outline(Q, flame, 0.07, 0.03, HOT, 0.04, 0, 2.75, 1.1);
  }
  // the cage
  const rib = (k: number): number => 0.86 * Math.sin(Math.min(1, k * 1.04) * Math.PI) ** 0.72 * (1 - 0.18 * k);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (let j = 0; j < 9; j++) {
      const [k0, k1] = [0.06 + (j / 9) * 0.92, 0.06 + ((j + 1) / 9) * 0.92];
      const e = (k: number, m: number): P3 => {
        const r = rib(k) + 0.06;
        return [s * r + c * m * 0.09, 1.95 + k * 2, c * r - s * m * 0.09];
      };
      y.quad(S, e(k0, -1), e(k0, 1), e(k1, 1), e(k1, -1), 0xffd45a, { bulbs: 0.09, lamp: 1 });
    }
  }
  turned([[0.2, 3.85], [0.12, 4.05], [0, 4.4]], 8, 0xffd45a);
}

function star(t: Tools): void {
  const S = stand(t, 'star', { lean: 0.18, tip: 0.1, y: 0.1 });
  const y = t.y.lit({ c: 0x3f6cff, power: 0.9 });
  y.cut(S, corners([pens.star5(0.22)], 2.9, 2.9, true), { face: 0x2a4fae, edge: 0x1a3478, d: 0.3, back: 0x46506c }, 0, 1.4);
  y.cut(S, corners([pens.star5(0.2)], 2, 2, true), { face: WHITE, edge: 0xc9cfe0, d: 0.06, bulbs: 0.13, lamp: 1 }, 0, 1.4, 0.3);
  for (const k of [2.75, 2.3]) y.outline(S, corners([pens.star5(0.21)], k, k, true), 0.33, 0.024, k > 2.5 ? 0x6fa0ff : 0xffe9a8, 0, 0, 1.4);
  y.bar(S, [0, 2.2, 0], [0, 0.4, -1], 0.07, STEEL);
}

const LOOSE: readonly Letter[] = [
  ['S', -2.7, 1.9, 0.2, 0.12, 0xf4e04a, 0x3560b0], ['O', -1.3, 1.5, 0.45, -0.14, CREAM, 0x8a5a3c], ['H', 0, 2.1, 0.12, 0.03, WHITE, RED], ['I', 1.1, 2, 0.16, -0.05, WHITE, RED], ['E', 2.1, 1.7, 0.3, 0.2, 0xd9a074, 0x6b4a34], ['R', 3, 2.3, 0.22, -0.1, WHITE, 0x7a3040],
];
const TAN: readonly Letter[] = [
  ['M', -2, 2.1, 0.5, 0.05, 0xe2cd9c, 0xa07c48], ['O', -0.9, 2, 0.42, -0.08, 0xe2cd9c, 0xa07c48], ['T', 0.2, 2.2, 0.36, 0.1, 0xe2cd9c, 0xa07c48], ['E', 1.2, 2, 0.46, -0.03, 0xe2cd9c, 0xa07c48], ['L', 2.1, 2.1, 0.4, 0.12, 0xe2cd9c, 0xa07c48],
];

const PIECES: readonly (readonly [SignName, (t: Tools) => void])[] = [
  ['concha', concha], ['planet', planet], ['guitar', guitar], ['letters', (t) => letters(t, 'letters', TAN, SLAB_FONT, 0xffa860)], ['sahara', sahara], ['horseshoe', horseshoe], ['moulin', moulin], ['nugget', nugget],
  ['yucca', yucca], ['duck', duck], ['barn', barn], ['blackjack', blackjack], ['rose', rose], ['center', center], ['arrow', arrow], ['plume', plume], ['chapel', chapel], ['hotel', hotel], ['mart', mart],
  ['jackpot', jackpot], ['ernie', ernie], ['loose', (t) => letters(t, 'loose', LOOSE, SLAB_FONT, 0x7a7aff)], ['jerry', jerry], ['stardust', stardust], ['riviera', riviera], ['liberace', liberace], ['sparks', sparks], ['slipper', slipper], ['skull', skull], ['lamp', lamp], ['star', star],
];

/** The light that lies on the ground before each. */
export const FLOODS: Readonly<Partial<Record<SignName, number>>> = {
  concha: 0xff4438, planet: 0x6a4cff, guitar: 0xff3a2a, sahara: 0x4a7bff, horseshoe: 0xffa83a, moulin: 0xff5fa8, nugget: 0xffb020, yucca: 0x30ff80, barn: 0xff2f4c, blackjack: 0xff7a2a, rose: 0x5b8cff, center: 0xff4a4a, plume: 0xff66b4,
  chapel: 0xb07aff, hotel: 0xff5f8f, mart: 0x7aa8ff, ernie: 0xff6a6a, loose: 0x7a7aff, jerry: 0xff4040, stardust: 0xff2f22, liberace: 0xff5ad0, sparks: 0x5a7dff, slipper: 0xc8d8ff, skull: 0xb06aff, star: 0x3f6cff,
};
/** All the signs, one a step. `y`, `art`: what they are drawn with; the caller makes the meshes. */
export function* boneyard(y: Yard, art: Sheet, F: Frame): Generator<string> {
  const t: Tools = { y, art, F };
  for (const [name, raise] of PIECES) {
    raise(t);
    shut(t, name);
    yield `boneyard ${name}`;
  }
}
/** Painted on a small board by the path: the sign's name and a few lines nobody can read from a cat's height. */
export const placard = (title: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#cfc9bc' : '#f2efe6', 0, 0, w, h);
  fill(g, '#23242a', 3, 3, w - 6, 2);
  type(g, title, w / 2, h * 0.2, w * 0.84, h * 0.2, { font: SERIF, color: '#23242a' });
  for (let i = 0; i < 6; i++) fill(g, '#8d8b86', w * 0.42, h * (0.4 + i * 0.085), w * (i === 5 ? 0.3 : 0.5), 2);
  fill(g, '#b9617f', w * 0.08, h * 0.38, w * 0.28, h * 0.46);
  disc(g, '#f3d27a', w * 0.22, h * 0.6, h * 0.12);
};
