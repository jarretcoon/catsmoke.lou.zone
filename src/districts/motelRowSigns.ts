// The signs of the Boulevard's old motels (motelRowPlan.ts), after photographs by day and by night. In metres in the sign's own frame: u to the right of
// somebody looking at its front, y up; the back shows the same. Made with the tools of the neon trail (neonTrailSigns.ts).
import { BLOCK_FONT, HAND_FONT, ROMAN_FONT, SLAB_FONT, Stand, drawn } from './boneyardKit.ts';
import { boxed, path } from './boneyardPens.ts';
import type { Pen } from './boneyardPens.ts';
import type { P2 } from './heroFaces.ts';
import { both, down, glass, neon, paper, plate, post, reader, round, shine, there, tin } from './neonTrailSigns.ts';
import type { Tools } from './neonTrailSigns.ts';
import { HEAVY, SANS, SCRIPT, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

export const SLANT = "italic 900 #px 'Rockwell Extra Bold', Rockwell, Georgia, serif";
const [DARK, WHITE, MINT, BLUE, RED, PINK, TURQ] = [0x24252a, 0xf6f5f0, 0xbfe0cc, 0x3b78c8, 0xc6262c, 0xe6a2cc, 0x35c0b4];

export const filled = (bw: number, bh: number, d: string): Pen => (g, w, h) => {
  boxed(g, w, h, bw, bh);
  path(g, d);
  g.fill();
};
/** Lines of one colour each on a lit plastic face. */
export const face = (back: string, night: string, lines: readonly (readonly [string, number, number, string, string?])[]): Paint => (g, w, h, dark) => {
  fill(g, dark ? night : back, 0, 0, w, h);
  for (const [text, y, tall, ink, font] of lines) type(g, text, w / 2, h * y, w * 0.88, h * tall, { font: font ?? SANS, color: ink });
};
/** A square post that nobody walks through, from `y0` up. */
export function column(t: Tools, u: number, w: number, y0: number, y1: number, c: number, deep = w): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.06);
  t.y.box(S, u - w / 2, u + w / 2, y0, y1, -deep / 2, deep / 2, c);
  if (y0 < 0.5) t.y.stop(S, w + 0.06, -deep / 2 - 0.03, deep / 2 + 0.03, y1, u);
}
/** A low planter of brick under a sign. */
export function planter(t: Tools, w: number, deep: number, h: number, c: number): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffe0b0, 0.1);
  t.y.box(S, -w / 2, w / 2, 0, h, -deep / 2, deep / 2, c);
  t.y.box(S, -w / 2 - 0.05, w / 2 + 0.05, h, h + 0.08, -deep / 2 - 0.05, deep / 2 + 0.05, 0xa8a49c);
  t.y.stop(S, w + 0.1, -deep / 2 - 0.05, deep / 2 + 0.05, h + 0.08);
}
export const star = (r: number, k = 0.42, turn = 0): P2[] => Array.from({ length: 10 }, (_, i): P2 => {
  const a = Math.PI / 2 + turn + (i / 10) * Math.PI * 2;
  return [Math.cos(a) * r * (i % 2 ? k : 1), Math.sin(a) * r * (i % 2 ? k : 1)];
});

function shalimar(t: Tools): void {
  planter(t, 3.9, 1.5, 0.85, 0x7c7a74);
  for (const u of [-1.2, 1.2]) column(t, u, 0.56, 0.85, 8.5, MINT);
  const arch: P2[] = [[-2.75, -1.35], [2.75, -1.35], ...Array.from({ length: 13 }, (_, i): P2 => [2.75 - (i / 12) * 5.5, 0.95 + Math.sin((i / 12) * Math.PI) * 0.5])];
  tin(t, there(...arch), 0, 9.85, 0.75, WHITE);
  tin(t, there(...arch.map(([a, c]): P2 => [a * 0.95, c * 0.92])), 0, 9.86, 0.8, RED, { tube: 0xff8a80, r: 0.018, inset: 0.05, power: 0.55 });
  neon(t, 'HOTEL', 0, 10.68, 1.5, 0.36, 0.4, 0xfff4e8, { d: 0.04, r: 0.012, inset: 0.012 });
  neon(t, 'Shalimar', 0, 9.82, 4.5, 1.2, 0.4, 0xfff4e8, { font: HAND_FONT, r: 0.024, d: 0.06 });
  neon(t, 'LAS VEGAS', 0, 8.95, 2.2, 0.36, 0.4, 0xfff4e8, { d: 0.04, r: 0.012, inset: 0.012 });
  tin(t, plate(2.7, 1.32), 0, 7.62, 0.62, WHITE);
  paper(t, 2.54, 1.16, 0, 7.62, 0.32, face('#17171b', '#101014', [['Shalimar', 0.32, 0.4, '#f8f6f0', SCRIPT], ['Wedding Chapel', 0.72, 0.38, '#ff86b0', SCRIPT]]));
  const pill: P2[] = [...round(0.68, 24).slice(18), ...round(0.68, 24).slice(0, 7)].map(([a, c]): P2 => [a + 1.62, c]);
  tin(t, there(...pill, ...pill.map(([a, c]): P2 => [-a, -c])), 0, 6.16, 0.9, WHITE, { bulbs: 0.16 });
  tin(t, there([-2.1, -0.3], [-1.75, -0.56], [0, -0.56], [0, 0.56], [-1.75, 0.56], [-2.1, 0.3]), 0, 6.16, 0.94, RED);
  tin(t, there([2.1, -0.3], [2.1, 0.3], [1.75, 0.56], [0, 0.56], [0, -0.56], [1.75, -0.56]), 0, 6.16, 0.94, 0x1f4f86);
  neon(t, 'HOTEL', -0.98, 6.16, 1.55, 0.52, 0.47, 0xfff0e0, { font: BLOCK_FONT, r: 0.018 });
  neon(t, 'AQUA', 1, 6.16, 1.45, 0.52, 0.47, 0xaee6ff, { font: BLOCK_FONT, r: 0.018 });
  paper(t, 0.62, 0.32, 1.2, 4.7, 0.3, face('#1c1c20', '#141418', [['1401', 0.5, 0.66, '#ffffff']]));
}

function highHat(t: Tools): void {
  post(t, 1.55, 0.3, 13, WHITE, false);
  tin(t, plate(3.7, 0.7), 0.1, 3.25, 0.5, BLUE);
  neon(t, 'VACANCY', 0.1, 3.25, 2.7, 0.4, 0.25, 0xff6a5a, { r: 0.018, inset: 0.016 });
  tin(t, plate(3.7, 2.15), 0.1, 4.72, 0.56, 0x2f62a8, { tube: 0x9fc8ff, inset: 0.05, power: 0.3 });
  paper(t, 3.46, 1.92, 0.1, 4.72, 0.29, reader(['POOL', 'KING QUEEN BEDS', 'DAILY WEEKLY RATES', 'CABLE TV • WIFI'], 5));
  tin(t, plate(1.25, 6.1), -1.12, 8.88, 0.56, BLUE, { tube: 0x9fc8ff, power: 0.35 });
  down(t, 'MOTEL', -1.12, 11.32, 0.86, 0.9, 1.22, 0.29, 0xf4f8ff, { font: SLAB_FONT, bed: 0x24406e, r: 0.026 });
  // the arrow bends out to the pole and back
  tin(t, there([-0.45, 11.9], [0.2, 11.9], [2.35, 8.85], [0.1, 5.85], [-0.42, 5.85], [-0.1, 6.5], [1.25, 8.85], [-0.45, 11.2]), 0, 0, 0.3, 0x3f86d8, { bulbs: 0.19, tube: 0xaad4ff, r: 0.02 });
  tin(t, there([-2.05, -0.62], [2.15, -0.5], [2.15, 0.72], [-2.05, 0.6]), 0, 12.62, 0.6, BLUE, { tube: 0x9fc8ff, power: 0.35 });
  neon(t, 'High Hat', 0, 12.82, 3.5, 0.78, 0.3, 0xf2f8ff, { font: HAND_FONT, r: 0.024 });
  neon(t, 'REGENCY', 0.55, 12.28, 1.8, 0.26, 0.3, 0xf2f8ff, { r: 0.012, inset: 0.012, d: 0.04 });
  // the hat, tipped
  const a = 0.24;
  const tip = (p: readonly P2[]): P2[] => p.map(([p0, q]) => [p0 * Math.cos(a) - q * Math.sin(a), p0 * Math.sin(a) + q * Math.cos(a)]);
  tin(t, there(...tip([[-0.6, 0.1], [0.6, 0.1], [0.74, 1.4], [-0.74, 1.4]])), 0.95, 13.55, 0.7, WHITE, { bulbs: 0.16, tube: 0xffffff, r: 0.02 });
  tin(t, there(...tip([[-0.62, 0.12], [0.62, 0.12], [0.65, 0.42], [-0.65, 0.42]])), 0.95, 13.55, 0.76, 0x2f62a8);
  tin(t, there(...tip(round(1, 20).map(([u, v]): P2 => [u * 1.25, v * 0.2]))), 0.95, 13.55, 0.9, WHITE, { tube: 0xffffff, r: 0.022 });
}

function thunderbird(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffb070, 0.35);
  t.y.box(S, -3.6, -0.7, 0, 10.8, -2.6, 0, 0xe8792e);
  t.y.stop(S, 2.9, -2.6, 0, 10.8, -2.15);
  shine(t, 0x9ad8e8, 0.08);
  t.y.box(S, -0.7, 4.9, 4.3, 10.1, -1.9, -0.25, 0x2c2c31);
  // black board: the name in a diamond of green and red glass
  const line = (pts: readonly P2[], c: number, r = 0.03): void => shine(t, c, 0.8).tube(S, pts, -0.2, r, c);
  for (const [k, c] of [[1, 0x4aff8a], [0.92, 0xff4a3a], [0.84, 0x4aff8a]] as const) line([[2.1 - 2.55 * k, 8.1], [2.1 - 1.7 * k, 8.1 + 1.45 * k], [2.1 + 1.7 * k, 8.1 + 1.45 * k], [2.1 + 2.55 * k, 8.1], [2.1 + 1.7 * k, 8.1 - 1.45 * k], [2.1 - 1.7 * k, 8.1 - 1.45 * k], [2.1 - 2.55 * k, 8.1]], c, 0.022);
  const name = drawn('Thunderbird|motel', 3.7, 1.05, (g, w, h) => type(g, 'Thunderbird', w / 2, h / 2, w * 0.96, h * 0.92, { font: SCRIPT, color: '#000' }));
  shine(t, 0xff5a40, 0.9);
  t.y.cut(S, name, { face: 0xf4e2d8, d: 0.06 }, 2.1, 8.1, -0.25);
  t.y.outline(S, name, -0.17, 0.02, 0xff5a40, 0.02, 2.1, 8.1);
  t.y.picture(t.art, t.art.cell(400, 86, face('#2c2c31', '#1a1a1e', [['RETRO-BOUTIQUE HOTEL', 0.3, 0.36, '#ffd9a0'], ['LOUNGE & WEDDING CHAPEL', 0.74, 0.32, '#ffd9a0']])), S, 2.1, 5.35, 4.6, 0.98, -0.23);
  // the blade on the tower's edge: a bird on top
  const blade = { ...t, F: t.F.at(-3.6, 0.2, 1.1) } as Tools;
  tin(blade, plate(1.05, 5), -0.75, 7.1, 0.4, 0x23504e, { tube: 0xffb04a, power: 0.35 });
  down(blade, 'HOTEL', -0.75, 9.1, 0.72, 0.74, 0.98, 0.2, 0xffa03a, { r: 0.022 });
  tin(blade, plate(1.2, 0.62), -0.75, 4.25, 0.36, 0xe8792e);
  neon(blade, 'BAR', -0.75, 4.25, 0.9, 0.4, 0.18, 0xfff0d0, { r: 0.016 });
  tin(blade, drawn('thunder bird', 1.9, 1.35, filled(190, 135, 'M 6 40 L 34 28 Q 52 14 68 34 Q 92 44 118 26 Q 150 6 186 6 Q 160 24 150 44 Q 176 38 184 44 Q 150 62 128 78 Q 104 100 76 92 L 60 128 L 54 96 Q 30 80 34 50 Z')), -0.75, 10.35, 0.3, 0x2f9a94, { edge: 0xe8792e, tube: 0xff7a3a, r: 0.022 });
}

function superEight(t: Tools): void {
  // (its tower is the house's own: EXTRA in motelRow.district.ts)
  const S = new Stand(t.F, 0, 0);
  const shield = drawn('eight shield', 2.7, 3.9, filled(270, 390, 'M 40 12 L 96 12 Q 135 -4 174 12 L 230 12 Q 262 18 262 60 L 250 320 Q 244 358 196 360 Q 160 360 135 388 Q 110 360 74 360 Q 26 358 20 320 L 8 60 Q 8 18 40 12 Z'));
  shine(t, 0xffd84a, 0.35);
  t.y.cut(S, shield, { face: 0xf2c81e, edge: 0x2a2a2e, d: 0.24 }, 0, 7.35, 0.02);
  t.y.outline(S, shield, 0.29, 0.022, 0xfff0a0, 0.08, 0, 7.35);
  const cut = (text: string, font: string, y: number, w: number, h: number, c: number): void => {
    const s = drawn(`${text}|eight`, w, h, (g, cw, ch) => type(g, text, cw / 2, ch / 2, cw * 0.98, ch * 0.96, { font, color: '#000' }));
    shine(t, c, 0.7);
    t.y.cut(S, s, { face: c, d: 0.05 }, 0, y, 0.27);
  };
  cut('Super', SCRIPT, 8.35, 1.9, 0.75, 0xc0242a);
  cut('8', "900 100px 'Cooper Black', Georgia, serif", 7.1, 1.35, 1.6, 0xc0242a);
  cut('BY WYNDHAM', SANS, 6.08, 1.3, 0.18, 0x2a2a2e);
}

function desertStar(t: Tools): void {
  post(t, 0.95, 0.42, 14.6, DARK, false);
  tin(t, there([-2.1, -0.62], [2, -0.62], [2.2, 0.62], [-2.1, 0.62]), 0, 14.75, 0.7, RED, { edge: 0x8f1a20 });
  neon(t, 'DESERT', 0, 15.05, 2.7, 0.5, 0.35, 0xfff0e8, { font: SLANT, r: 0.018 });
  neon(t, 'STAR', 0, 14.45, 1.9, 0.5, 0.35, 0xfff0e8, { font: SLANT, r: 0.018 });
  [...'MOTEL'].forEach((c, i) => {
    const y = 13.15 - i * 1.62;
    tin(t, plate(1.5, 1.42), -0.75, y, 0.62, WHITE, { edge: 0x3a3a3e });
    neon(t, c, -0.75, y, 1.1, 1.08, 0.31, 0xff4a40, { font: SLANT, face: 0xd0242a, r: 0.026 });
    tin(t, plate(0.9, 0.09), 0.4, y, 0.09, DARK);
  });
  tin(t, there(...star(1.5, 0.46)), -0.75, 5.02, 0.6, WHITE, { edge: 0x3a3a3e, tube: 0xff5a50, r: 0.022 });
  neon(t, 'DESERT\nSTAR', -0.75, 5, 1.24, 0.62, 0.3, 0xff4a40, { face: 0xd0242a, r: 0.012, inset: 0.012, d: 0.04 });
  tin(t, plate(2.2, 0.42), -0.4, 3.62, 0.4, DARK);
  neon(t, 'VACANCY', -0.4, 3.62, 1.6, 0.26, 0.2, 0xffb04a, { r: 0.014, inset: 0.012 });
  tin(t, plate(2.9, 0.86), -0.2, 2.94, 0.36, RED);
  paper(t, 2.8, 0.76, -0.2, 2.94, 0.19, face('#c6262c', '#a01c22', [['Check Our Weekly Rates', 0.28, 0.36, '#ffffff', SCRIPT], ['Free Local Calls', 0.74, 0.4, '#ffffff', SCRIPT]]));
}
function desertStarWayIn(t: Tools): void {
  for (const u of [-0.95, 0.95]) post(t, u, 0.16, 5.4, DARK, false);
  tin(t, plate(2.8, 0.95), 0.1, 5.75, 0.36, WHITE, { edge: 0x5a5a5e });
  paper(t, 2.7, 0.85, 0.1, 5.75, 0.19, face('#f4f3ee', '#d8d4c4', [['FREE', 0.28, 0.42, '#c6262c', HEAVY], ['INTERNET Wi-Fi', 0.74, 0.32, '#c6262c', SANS]]));
  tin(t, plate(3.1, 1.02), 0.1, 4.72, 0.44, DARK);
  neon(t, 'MOTEL', 0.1, 4.72, 2.6, 0.7, 0.22, 0xfff4e0, { font: SLAB_FONT, r: 0.024 });
  tin(t, plate(3.1, 0.68), 0.1, 3.85, 0.44, WHITE, { edge: 0x5a5a5e });
  shine(t, 0xffffff, 0.35);
  both(t, (S) => t.y.cut(S, drawn('ENTRANCE|ds', 2.7, 0.46, (g, w, h) => type(g, 'ENTRANCE', w / 2, h / 2, w * 0.98, h * 0.96, { font: SANS, color: '#000' })), { face: 0x1c1c20, d: 0.03 }, 0.1, 3.85, 0.22));
  tin(t, there([-2.3, 0], [-1.6, 0.62], [-1.6, 0.2], [1.65, 0.2], [1.65, -0.2], [-1.6, -0.2], [-1.6, -0.62]), 0, 3.2, 0.5, 0xf4cc22, { bulbs: 0.15, tube: 0xffd84a, r: 0.018 });
  tin(t, plate(2, 0.5), 0.6, 2.68, 0.36, WHITE);
  neon(t, 'VACANCY', 0.6, 2.68, 1.7, 0.32, 0.18, 0xff4a40, { face: 0xd0242a, r: 0.014, inset: 0.012 });
}

function sinCity(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.05);
  t.y.bar(S, [0.85, 0, 0], [0.7, 10.4, 0], 0.32, 0xe2462c);
  t.y.stop(S, 0.6, -0.3, 0.3, 4, 0.82);
  t.y.box(S, 0.45, 1.25, 0, 0.35, -0.4, 0.4, 0xe2462c);
  // a flag cut like a fish's tail at both ends
  tin(t, there([-0.68, -3.5], [0, -3.1], [0.68, -3.5], [0.68, 3.5], [0, 3.1], [-0.68, 3.5]), -0.12, 6.9, 0.5, 0x1b1c20, { edge: 0x34353b, tube: 0xffd23a, power: 0.35, r: 0.02 });
  down(t, 'HOSTEL', -0.12, 9.18, 0.76, 0.76, 0.93, 0.25, 0xffd23a, { font: BLOCK_FONT, face: 0xf5cf2a, r: 0.022 });
}

function bungalows(t: Tools): void {
  for (const u of [-1.35, 1.35]) column(t, u, 0.16, 0, 4.7, 0x4f6a54);
  tin(t, plate(3.3, 1.5), 0, 4, 0.34, 0x86a07c, { edge: 0x4f6a54, tube: 0xd8ffc8, r: 0.02, power: 0.4 });
  neon(t, 'Bungalows', 0, 4.22, 2.8, 0.72, 0.17, 0xfff2d8, { font: HAND_FONT, r: 0.02 });
  neon(t, 'HOSTEL • 1236', 0, 3.56, 2.1, 0.28, 0.17, 0xffa04a, { face: 0xf0a050, r: 0.012, inset: 0.012, d: 0.04 });
  tin(t, plate(3.6, 0.14), 0, 4.86, 1, 0x4f6a54);
}

function onTheBoulevard(t: Tools): void {
  // a white pylon that leans as it climbs
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xfff0d8, 0.22);
  const sheet = (u0: number, u1: number, y0: number, y1: number, lean: number): void => {
    for (const k of [1, -1]) {
      const D = new Stand(t.F, 0, 0, k > 0 ? {} : { turn: Math.PI });
      const [a, c, d, e] = [u0 * k, u1 * k, (u1 + lean) * k, (u0 + lean) * k];
      if (k > 0) t.y.quad(D, [a, y0, 0.36], [c, y0, 0.36], [d, y1, 0.36], [e, y1, 0.36], WHITE);
      else t.y.quad(D, [c, y0, 0.36], [a, y0, 0.36], [e, y1, 0.36], [d, y1, 0.36], WHITE);
    }
    t.y.quad(S, [u1, y0, 0.36], [u1, y0, -0.36], [u1 + lean, y1, -0.36], [u1 + lean, y1, 0.36], 0xd8d5cc);
    t.y.quad(S, [u0, y0, -0.36], [u0, y0, 0.36], [u0 + lean, y1, 0.36], [u0 + lean, y1, -0.36], 0xd8d5cc);
    t.y.quad(S, [u0 + lean, y1, 0.36], [u1 + lean, y1, 0.36], [u1 + lean, y1, -0.36], [u0 + lean, y1, -0.36], 0xd8d5cc);
  };
  sheet(-0.65, 0.65, 0, 11.7, 0.84);
  t.y.stop(S, 1.6, -0.4, 0.4, 5, 0.1);
  tin(t, plate(5.2, 2.5), 0.72, 10.2, 1, 0x7a4e30, { edge: 0x4a2e1c, tube: 0xffc07a, r: 0.026 });
  neon(t, 'On The', -0.7, 10.98, 1.7, 0.52, 0.5, 0xffe2b0, { font: HAND_FONT, r: 0.016 });
  neon(t, 'VEGAS BOULEVARD', 0.72, 10.28, 4.7, 0.6, 0.5, 0xfff0d8, { font: BLOCK_FONT, r: 0.022 });
  neon(t, 'HOTEL', 0.72, 9.46, 2.3, 0.56, 0.5, 0xffb04a, { font: SLAB_FONT, spread: 0.08, r: 0.02 });
  paper(t, 0.8, 0.36, 0.22, 3.1, 0.37, face('#f4f3ee', '#8a867a', [['1150', 0.5, 0.7, '#1c1c20']]));
}

function starMotel(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.08);
  t.y.bar(S, [-1.35, 0, 0], [0.55, 9.6, 0], 0.34, WHITE);
  t.y.stop(S, 1.1, -0.35, 0.35, 3.4, -1.1);
  // rungs beside the pole
  for (let i = 0; i < 5; i++) t.y.bar(S, [-1.9 + i * 0.3, 4 + i * 1.05, 0], [-0.5 + i * 0.21, 4 + i * 1.05, 0], 0.05, WHITE);
  // the crescent: bulbs from amber at its foot to white at its head
  const crescent = drawn('star crescent', 3.2, 7.2, filled(320, 720, 'M 150 6 C 330 130 372 430 96 712 C 82 720 66 712 74 698 C 262 440 220 210 40 60 Z'));
  tin(t, crescent, 1.5, 6.15, 0.44, 0xf0b81c, { edge: 0xc88a14, bulbs: 0.2, tube: 0xffd45a, r: 0.022 });
  tin(t, there(...star(1.75, 0.42, -0.12)), 0.62, 9.95, 0.5, 0x2f9fd8, { tube: 0x6adcff, r: 0.034, inset: 0.05 });
  tin(t, there(...star(1.05, 0.42, -0.12)), 0.62, 9.95, 0.6, WHITE, { tube: 0xd8f4ff, r: 0.024 });
  tin(t, there([-3.1, 0], [-2.55, 0.72], [2.65, 0.72], [2.35, 0], [2.65, -0.72], [-2.55, -0.72]), 0.2, 5.5, 0.66, 0x2f9fd8, { edge: 0x1c6a96, tube: 0x6adcff, r: 0.026 });
  neon(t, 'MOTEL', 0.05, 5.5, 4.1, 0.92, 0.33, 0xf4fbff, { font: BLOCK_FONT, r: 0.03, bed: 0x1a3a4c });
  tin(t, there([-1.4, -0.34], [1.35, -0.34], [1.15, 0], [1.35, 0.34], [-1.4, 0.34]), 2.1, 4.42, 0.44, DARK);
  neon(t, 'VACANCY', 1.95, 4.42, 2.1, 0.4, 0.22, 0xff6a4a, { r: 0.018, inset: 0.014 });
}

function travelers(t: Tools): void {
  for (const u of [-1.5, 1.5]) column(t, u, 0.18, 0, 5.4, 0x2a4f6c);
  tin(t, plate(3.7, 2), 0, 4.5, 0.42, 0x2f6a94, { edge: 0x1c4460, tube: 0x9fdcff, r: 0.022, power: 0.35 });
  neon(t, 'TRAVELERS', 0, 5.02, 3.2, 0.5, 0.21, 0xf0faff, { font: BLOCK_FONT, r: 0.018 });
  neon(t, 'Bed & Breakfast', 0, 4.42, 2.9, 0.5, 0.21, 0xffe08a, { font: HAND_FONT, face: 0xf4dc90, r: 0.014 });
  neon(t, 'HOSTEL', 0, 3.86, 1.9, 0.36, 0.21, 0xf0faff, { spread: 0.1, r: 0.014, inset: 0.014 });
}

function tod(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, TURQ, 0.4);
  // the V: two horns out of one foot
  tin(t, there([-0.42, 0], [0.42, 0], [0.62, 4.6], [2.35, 11.2], [1.95, 11.2], [0, 5.3], [-1.95, 11.2], [-2.35, 11.2], [-0.62, 4.6]), 0, 0, 0.46, TURQ, { edge: 0x259a90 });
  t.y.stop(S, 1, -0.3, 0.3, 4.6);
  const board = (w: number, h: number, y: number, up: number): void => {
    // (out to points at both ends, its long edges bent like a bow)
    const pts: P2[] = [[-w / 2, h / 2 - up], [-w / 2 + 0.22, -h / 2 + 0.06], [0, -h / 2 - 0.12], [w / 2 - 0.22, -h / 2 + 0.06], [w / 2, h / 2 - up], [0, h / 2 + 0.14]];
    tin(t, there(...pts), 0, y, 0.74, PINK, { edge: 0xa8689a, tube: 0xff9ad8, r: 0.028, inset: 0.05 });
  };
  board(4.1, 1.5, 9.95, -0.04);
  board(6, 1.5, 8.4, -0.1);
  board(5.7, 1.5, 6.84, -0.04);
  neon(t, 'TOD', 0, 9.95, 2.9, 0.98, 0.37, 0xffe04a, { font: SLAB_FONT, face: 0xf4d42a, bed: 0x5a3a4c, r: 0.028 });
  neon(t, 'motor', 0, 8.38, 3.9, 0.96, 0.37, 0xffe04a, { font: SLAB_FONT, face: 0xf4d42a, bed: 0x5a3a4c, r: 0.026 });
  neon(t, 'Motel', 0, 6.84, 3.5, 0.98, 0.37, 0xffe04a, { font: SLAB_FONT, face: 0xf4d42a, bed: 0x5a3a4c, r: 0.026 });
  // the ball of wire on its rod
  shine(t, 0xffffff, 0.15);
  t.y.bar(S, [0, 10.7, 0], [0, 13.6, 0], 0.07, 0xd8dcdc);
  for (let i = 0; i < 6; i++) {
    const D = new Stand(t.F, 0, 0, { turn: (i / 6) * Math.PI });
    t.y.tube(D, round(0.62, 20).map(([a, c]): P2 => [a, 12.9 + c * 1.1]), 0, 0.018, 0xe8f4ff, true, 0.5);
  }
  tin(t, plate(2.7, 0.56), 0, 3.95, 0.7, 0x2a7fc0);
  neon(t, 'VACANCY', 0, 3.95, 2, 0.34, 0.35, 0xffffff, { r: 0.016, inset: 0.014 });
  tin(t, plate(2.4, 1.1), 0, 3.06, 0.62, WHITE, { edge: 0x6a6a6e });
  paper(t, 2.3, 1, 0, 3.06, 0.32, face('#f4f3ee', '#d8d4c4', [['WEEKLY RATES $150', 0.27, 0.36, '#c6262c', HEAVY], ['STUDIOS • FULL KITCHEN', 0.72, 0.26, '#1b2350', SANS]]));
}

function oasis(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffe8c0, 0.16);
  t.y.box(S, -0.9, 0.9, 2.9, 6.2, -0.5, 0.5, 0xe4dccb);
  // a tall white box over the arch, a step wider at its top
  t.y.box(S, -1.55, 1.55, 6, 9.6, -0.62, 0.62, 0xf0ebde);
  t.y.box(S, -1.75, 1.75, 9.6, 12.4, -0.72, 0.72, 0xf0ebde);
  t.y.box(S, -1.85, 1.85, 12.4, 12.62, -0.82, 0.82, 0xe4dccb, { front: 0xe4dccb });
  neon(t, 'OASIS\nMOTEL', 0, 11, 3, 2.1, 0.72, 0x3affe8, { font: SLAB_FONT, face: 0x2fb8b4, edge: 0x146a68, d: 0.16, r: 0.034 });
  tin(t, plate(2.9, 3.2), 0, 7.8, 1.3, 0xe03040, { edge: 0xa81c28 });
  paper(t, 2.76, 3.06, 0, 7.8, 0.67, face('#e02a3c', '#c02030', [['1-844-BOOK-OYO', 0.13, 0.08, '#ffffff', SANS], ['OYO', 0.45, 0.38, '#ffffff', "900 100px 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif"], ['HOTEL', 0.76, 0.12, '#ffffff', SANS]]));
}

function gateway(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.06);
  t.y.box(S, -0.85, 0.85, 0, 3.2, -0.3, 0.3, 0x3a8cc4);
  t.y.stop(S, 1.8, -0.34, 0.34, 3.2);
  shine(t, 0xffffff, 0.3);
  both(t, (Q) => t.y.cut(Q, drawn('928|gw', 1.1, 0.5, (g, w, h) => type(g, '928', w / 2, h / 2, w * 0.98, h * 0.96, { font: SANS, color: '#000' })), { face: WHITE, d: 0.03 }, 0, 2.15, 0.3));
  tin(t, plate(2, 0.4), -1.35, 3.24, 0.4, 0x1d1e24);
  neon(t, 'VACANCY', -1.35, 3.24, 1.6, 0.25, 0.2, 0xff5a5a, { r: 0.014, inset: 0.012 });
  tin(t, plate(4.5, 2.2), 0, 4.62, 0.62, 0x3a8cc4);
  paper(t, 4.1, 1.8, 0, 4.62, 0.32, reader([['$26  SUN THU', '#c6262c'], 'FREE', 'HBO WIFI'], 5));
  tin(t, there([-2.75, -0.82], [2.4, -0.82], [2.9, 0], [2.4, 0.82], [-2.75, 0.82]), 0, 6.62, 0.7, 0x3a8cc4, { edge: 0x26608c, tube: 0x8fd0ff, r: 0.026 });
  neon(t, 'MOTEL', -0.2, 6.62, 4.4, 1.06, 0.35, 0xf6f8ff, { font: SLAB_FONT, bed: 0x24466a, r: 0.03 });
  tin(t, drawn('gateway top', 4.5, 2.7, filled(450, 270, 'M 34 268 L 8 70 Q 4 14 70 6 Q 160 -4 300 28 L 380 46 L 386 150 L 444 268 Z')), -0.1, 8.75, 0.56, 0xe6d2a4, { edge: 0xa88a5a, tube: 0xffe6b0, r: 0.022, power: 0.35 });
  // the bridge between two lamps
  const lines: P2[][] = [
    Array.from({ length: 11 }, (_, i): P2 => [-1.2 + i * 0.2, 9 + Math.sin((i / 10) * Math.PI) * 0.26]),
    [[-1.35, 8.72], [0.95, 8.72]],
    ...Array.from({ length: 10 }, (_, i): P2[] => [[-1.1 + i * 0.2, 8.72], [-1.1 + i * 0.2, 9 + Math.sin(((i + 0.5) / 10) * Math.PI) * 0.26]]),
    [[-1.35, 8.55], [-1.35, 9.5]], [[0.95, 8.55], [0.95, 9.42]],
  ];
  glass(t, lines, 0.3, 0.02, 0xffb060);
  neon(t, 'GATEWAY', -0.05, 8.02, 3.4, 0.6, 0.28, 0xfff4e0, { font: ROMAN_FONT, edge: 0x3a2a1c, d: 0.12, r: 0.018 });
}

/** The signs by their motels' names in the plan, and the light each throws on the road. */
export const RAISE_MOTEL: Readonly<Record<string, readonly [(t: Tools) => void, number]>> = {
  shalimar: [shalimar, 0xff9a90], 'high-hat': [highHat, 0xb8d8ff], thunderbird: [thunderbird, 0xffa870], 'super-8': [superEight, 0xffe08a],
  'desert-star': [desertStar, 0xff9a80], 'desert-star-way-in': [desertStarWayIn, 0xffd070], 'sin-city': [sinCity, 0xffd860], bungalows: [bungalows, 0xe8ffd0],
  'on-the-boulevard': [onTheBoulevard, 0xffd0a0], star: [starMotel, 0x9adcff], travelers: [travelers, 0xb8e0ff], tod: [tod, 0xffa8dc], oasis: [oasis, 0x8affea],
  gateway: [gateway, 0xbfe0ff],
};
