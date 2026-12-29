// The signs across from Mandalay Bay (motelBayPlan.ts) and what only one of those houses has, after photographs: the jackalope that laughs by its slot machine (our own
// drawing), the arches before the bar, the Desert Oasis's pierced screens, Motel 8's fence with PLUNGE on it.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Stand } from './boneyardKit.ts';
import { Frame, arc, box, bulbs, hangCell, plate as slab, sheetOf, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { P2 } from './heroFaces.ts';
import { DO, EE, JACK, JS, TEAL, TV } from './motelBayPlan.ts';
import type { Motel } from './motelRowPlan.ts';
import { column, face } from './motelRowSigns.ts';
import { loungers } from './motelTownExtras.ts';
import type { Extra } from './motelTownExtras.ts';
import type { Front } from './motelTownPlan.ts';
import { sideOf } from './motelYard.ts';
import { neon, paper, plate, shine, there, tin } from './neonTrailSigns.ts';
import type { Tools } from './neonTrailSigns.ts';
import { HEAVY, SANS, SCRIPT, SLAB, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const framed = (q: Front, m: Motel): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };

// ---------------------------------------------------------------- the signs

/** Motel 8 by the way in: a white box on two green posts, like the box on its roof line. */
function motelEight(t: Tools): void {
  for (const u of [-1.1, 1.1]) column(t, u, 0.2, 0, 3.6, TEAL);
  tin(t, plate(3.6, 1.7), 0, 4.3, 0.4, 0xf1f0ea, { edge: TEAL });
  paper(t, 3.4, 1.5, 0, 4.3, 0.21, face('#f1f0ea', '#aca695', [['MOTEL 8', 0.38, 0.5, '#c8342a', SLAB], ['POOL • COLOR TV', 0.8, 0.2, '#1f7f78', SANS]]));
  tin(t, plate(2, 0.56), 0, 3.05, 0.16, TEAL);
  neon(t, 'VACANCY', 0, 3.05, 1.6, 0.3, 0.1, 0xff5a4a, { face: 0xf4f4ee, r: 0.014, d: 0.03 });
}

/** The Desert Oasis: cream over a red band, a palm in its corner, on three posts with an empty frame between them. */
const desert: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ada692' : '#efe8d4', 0, 0, w, h * 0.68);
  fill(g, dark ? '#c03038' : '#a83238', 0, h * 0.68, w, h * 0.32);
  type(g, 'Desert Oasis', w * 0.42, h * 0.2, w * 0.66, h * 0.3, { font: SCRIPT, color: '#b8323a' });
  type(g, 'MOTEL', w * 0.46, h * 0.49, w * 0.66, h * 0.3, { font: SLAB, color: '#3a3a40' });
  type(g, 'APARTMENTS', w / 2, h * 0.85, w * 0.88, h * 0.24, { font: SLAB, color: '#f4ecd8' });
  g.strokeStyle = '#2f7a58';
  g.lineCap = 'round';
  g.lineWidth = w * 0.014;
  g.beginPath();
  g.moveTo(w * 0.88, h * 0.4);
  g.quadraticCurveTo(w * 0.865, h * 0.24, w * 0.885, h * 0.13);
  g.stroke();
  for (const a of [-2.7, -2.1, -1.5, -0.9, -0.3]) { g.beginPath(); g.moveTo(w * 0.885, h * 0.13); g.quadraticCurveTo(w * (0.885 + Math.cos(a) * 0.05), h * (0.13 + Math.sin(a) * 0.1), w * (0.885 + Math.cos(a) * 0.075), h * (0.19 + Math.sin(a) * 0.04)); g.stroke(); }
};
function desertOasis(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  for (const u of [-1.15, 0, 1.15]) column(t, u, 0.34, 0, 6.6, 0x8a2f2a, 0.3);
  shine(t, 0xffffff, 0.05);
  for (const y of [2.7, 5]) t.y.box(S, -1.9, 1.9, y, y + 0.2, -0.32, 0.32, 0x5a3a30);
  for (const u of [-1.8, 1.8]) t.y.box(S, u - 0.1, u + 0.1, 2.7, 5.2, -0.32, 0.32, 0x5a3a30);
  tin(t, plate(5, 2.9), 0, 8, 0.6, 0xe6dcc0, { edge: 0xc8b88c });
  paper(t, 4.8, 2.7, 0, 8, 0.31, desert);
}

/** A hare with a deer's antlers, white dinner jacket, eyes shut with laughter, one paw on the lever of a slot machine. */
const jackalope: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#6f6786' : '#aca6bc', 0, 0, w, h);
  for (let x = 0; x < w; x += w / 9) fill(g, dark ? '#655d7c' : '#a39db4', x, 0, w / 60, h);
  const ink = '#23202c';
  const fur = dark ? '#d8d2c8' : '#c9c2b6';
  const path = (c: string, pts: readonly (readonly [number, number])[], line = 0): void => {
    g.beginPath();
    pts.forEach(([x, y], i) => { if (i) g.lineTo(x * w, y * h); else g.moveTo(x * w, y * h); });
    if (line) { g.strokeStyle = c; g.lineWidth = line * w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } else { g.closePath(); g.fillStyle = c; g.fill(); }
  };
  // the machine: red cabinet, three reels, coins that pour out of it
  path(ink, [[0.1, 0.3], [0.42, 0.3], [0.44, 0.98], [0.08, 0.98]]);
  path(dark ? '#e0483c' : '#b8322e', [[0.12, 0.32], [0.4, 0.32], [0.42, 0.96], [0.1, 0.96]]);
  for (let i = 0; i < 9; i++) path(dark ? '#ffd24a' : '#e8b030', [[0.26, 0.3], [0.26 + Math.cos(-0.25 - i * 0.33) * 0.17, 0.3 + Math.sin(-0.25 - i * 0.33) * 0.13], [0.26 + Math.cos(-0.4 - i * 0.33) * 0.1, 0.3 + Math.sin(-0.4 - i * 0.33) * 0.08]]);
  fill(g, '#f6f2e6', w * 0.145, h * 0.4, w * 0.23, h * 0.16);
  ['7', '7', '7'].forEach((c, i) => { type(g, c, w * (0.184 + i * 0.077), h * 0.48, w * 0.06, h * 0.12, { font: HEAVY, color: '#c8241c' }); if (i) fill(g, ink, w * (0.143 + i * 0.077), h * 0.4, w * 0.006, h * 0.16); });
  fill(g, '#2c6a5a', w * 0.17, h * 0.6, w * 0.18, h * 0.07);
  type(g, '25¢', w * 0.26, h * 0.636, w * 0.14, h * 0.055, { font: HEAVY, color: '#ffe28a' });
  for (let i = 0; i < 26; i++) disc(g, i % 3 ? '#f0c040' : '#ffe28a', w * (0.13 + ((i * 37) % 26) / 100), h * (0.76 + ((i * 53) % 19) / 100), w * 0.018);
  // legs, tails of the jacket, body
  path(ink, [[0.6, 0.68], [0.78, 0.68], [0.8, 0.9], [0.9, 0.95], [0.9, 0.99], [0.68, 0.99], [0.66, 0.82], [0.58, 0.99], [0.42, 0.99], [0.42, 0.95], [0.52, 0.93]]);
  for (const x of [0.51, 0.79]) path('#f4f2ec', [[x - 0.09, 0.95], [x + 0.09, 0.95], [x + 0.11, 0.99], [x - 0.1, 0.99]]);
  path(ink, [[0.55, 0.42], [0.8, 0.42], [0.88, 0.74], [0.54, 0.76]]);
  path('#f8f6f0', [[0.57, 0.435], [0.785, 0.435], [0.86, 0.725], [0.56, 0.745]]);
  path(ink, [[0.63, 0.43], [0.71, 0.43], [0.67, 0.58]]);
  path('#1f8a5a', [[0.625, 0.44], [0.67, 0.46], [0.715, 0.44], [0.715, 0.49], [0.67, 0.47], [0.625, 0.49]]);
  // one arm to the lever, one held to the belly
  path(ink, [[0.6, 0.48], [0.5, 0.56], [0.45, 0.5]], 0.085);
  path('#f8f6f0', [[0.6, 0.48], [0.5, 0.56], [0.46, 0.51]], 0.068);
  path(ink, [[0.44, 0.4], [0.44, 0.5]], 0.018);
  disc(g, '#e0483c', w * 0.44, h * 0.385, w * 0.03);
  disc(g, fur, w * 0.45, h * 0.49, w * 0.036);
  path(ink, [[0.8, 0.49], [0.87, 0.6], [0.72, 0.63]], 0.085);
  path('#f8f6f0', [[0.8, 0.49], [0.865, 0.597], [0.73, 0.627]], 0.068);
  disc(g, fur, w * 0.715, h * 0.63, w * 0.036);
  // antlers, ears thrown back, a head with its mouth wide open
  for (const s of [-1, 1]) {
    path(ink, [[0.66 + s * 0.03, 0.24], [0.66 + s * 0.13, 0.14], [0.66 + s * 0.12, 0.03]], 0.034);
    path(ink, [[0.66 + s * 0.1, 0.17], [0.66 + s * 0.2, 0.1]], 0.03);
    path(dark ? '#f0d8a0' : '#d8c090', [[0.66 + s * 0.03, 0.24], [0.66 + s * 0.13, 0.14], [0.66 + s * 0.12, 0.03]], 0.02);
    path(dark ? '#f0d8a0' : '#d8c090', [[0.66 + s * 0.1, 0.17], [0.66 + s * 0.2, 0.1]], 0.016);
  }
  path(ink, [[0.72, 0.25], [0.86, 0.19], [0.97, 0.22], [0.86, 0.27], [0.74, 0.3]]);
  path(fur, [[0.73, 0.255], [0.86, 0.2], [0.95, 0.22], [0.86, 0.26], [0.74, 0.29]]);
  g.fillStyle = ink;
  g.beginPath(); g.ellipse(w * 0.655, h * 0.325, w * 0.115, h * 0.105, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = fur;
  g.beginPath(); g.ellipse(w * 0.655, h * 0.325, w * 0.102, h * 0.094, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(w * 0.585, h * 0.345, w * 0.062, h * 0.045, 0, 0, Math.PI * 2); g.fill();
  path('#7a1f28', [[0.55, 0.362], [0.69, 0.352], [0.655, 0.408], [0.585, 0.412]]);
  path('#fffdf4', [[0.575, 0.36], [0.62, 0.357], [0.615, 0.382], [0.58, 0.384]]);
  disc(g, '#d86a7a', w * 0.535, h * 0.33, w * 0.016);
  for (const x of [0.61, 0.68]) path(ink, [[x - 0.022, 0.3], [x, 0.28], [x + 0.022, 0.3]], 0.011);
  path(ink, [[0.74, 0.3], [0.775, 0.33], [0.77, 0.36]], 0.008);
};
function laughing(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  const [YELLOW, LILAC] = [0xe8b820, 0xa59cba];
  // a fork of two yellow arms on a lilac stem
  column(t, 0, 1.7, 0, 4.4, LILAC, 0.8);
  for (const s of [-1, 1]) column(t, s * 0.95, 0.22, 0, 4.4, YELLOW, 0.86);
  tin(t, there([-0.85, 4.4], [0.85, 4.4], [2.3, 6.1], [-2.3, 6.1]), 0, 0, 0.76, LILAC, { edge: YELLOW });
  neon(t, 'NO VACANCY', 0, 5.62, 2.3, 0.3, 0.4, 0xff5a4a, { face: 0xf4f0fa, r: 0.012, d: 0.03 });
  shine(t, 0xffffff, 0.05);
  t.y.box(S, -2.95, 2.95, 6.1, 8, -0.45, 0.45, 0x8d84a6);
  paper(t, 5.6, 1.7, 0, 7.05, 0.46, face('#9a92b2', '#4a3f6a', [['MOTEL', 0.29, 0.46, '#f0c62a', SLAB], ['BAR & GRILL', 0.75, 0.42, '#f0c62a', SLAB]]));
  t.y.box(S, -2.9, 2.9, 8, 8.9, -0.4, 0.4, 0x2b2933);
  paper(t, 5.4, 0.66, 0, 8.45, 0.41, face('#1b1a20', '#120f16', [['LOOSE SLOTS  •  COLD BEER  •  HOT CAT', 0.52, 0.5, '#ff9a3a', SANS]]));
  // the tall board, wider at its top, bulbs along its edge
  tin(t, there([-2.9, 8.9], [2.9, 8.9], [3.75, 17.1], [-3.75, 17.1]), 0, 0, 0.8, 0xa7a0b8, { edge: YELLOW, bulbs: 0.32 });
  paper(t, 5.4, 5, 0, 11.65, 0.41, jackalope);
  neon(t, 'Laughing', -0.3, 16, 5.6, 1.2, 0.44, 0xffd23a, { font: SCRIPT, face: 0xf0c62a, d: 0.12, r: 0.02 });
  neon(t, 'Jackalope', 0.1, 14.75, 5.9, 1.25, 0.44, 0xffd23a, { font: SCRIPT, face: 0xf0c62a, d: 0.12, r: 0.02 });
}

/** The Travelodge's: a blue board high up on one blue leg, a line under the name. */
const lodge: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a1a6b1' : '#dfe6f0', 0, 0, w, h);
  fill(g, dark ? '#2050c8' : '#1c4298', h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  type(g, 'Travelodge', w / 2, h * 0.46, w * 0.88, h * 0.62, { font: SLAB, color: '#f6f8ff' });
  fill(g, '#f6f8ff', w * 0.1, h * 0.78, w * 0.8, h * 0.035);
};
function koval(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  column(t, 0, 0.75, 0, 8.6, 0x3a5876, 0.75);
  shine(t, 0xffffff, 0.05);
  t.y.box(S, -1.6, 1.6, 8.4, 8.7, -0.3, 0.3, 0x3a5876);
  tin(t, plate(5.9, 2.4), 0, 9.9, 0.7, 0x1d2430, { edge: 0x1d2430 });
  paper(t, 5.6, 2.1, 0, 9.9, 0.36, lodge);
}

// ---------------------------------------------------------------- what only one of them has

/** The high roof before the office, on four stout piers; the drive runs between them. */
function carport(b: DistrictBuilder, k: Kit, m: Motel): void {
  const F = framed(TV, m);
  const [WALL, BAND, TILE] = [0xd3ae72, 0xc09a62, 0xc8766c];
  const [LOW, l, out] = [4.6, TV.l, 8.3];
  for (const u of [0.1, l - 0.95]) for (const v of [0.05, out - 1.9]) { box(k.plain, F, u, u + 0.85, 0, LOW, v, v + 0.85, WALL); box(k.plain, F, u - 0.06, u + 0.91, 0, 0.3, v - 0.03, v + 0.91, BAND); solid(b, F, u, u + 0.85, v, v + 0.85, 0, LOW); }
  box(k.plain, F, -0.35, l + 0.35, LOW, LOW + 0.55, -0.4, out, WALL);
  box(k.plain, F, -0.5, l + 0.5, LOW + 0.5, LOW + 0.68, -0.5, out + 0.15, BAND);
  solid(b, F, -0.35, l + 0.35, -0.4, out, LOW, LOW + 0.68);
  // its tiles: four slopes to a short ridge
  const [y0, y1, a, c] = [LOW + 0.68, LOW + 2.3, -0.52, out + 0.17];
  const [r0, r1] = [F.p(l / 2 - 0.8, y1, (a + c) / 2), F.p(l / 2 + 0.8, y1, (a + c) / 2)];
  const [p, q, r, s] = [F.p(-0.52, y0, c), F.p(l + 0.52, y0, c), F.p(l + 0.52, y0, a), F.p(-0.52, y0, a)];
  k.plain.quad(p, q, r1, r0, TILE, 0, 0, 1, 0);
  k.plain.quad(r, s, r0, r1, TILE, 0, 0, 1, 0);
  k.plain.tri(q, r, r1, 0xb8685f);
  k.plain.tri(s, p, r0, 0xb8685f);
  for (const v of [2, 5]) box(k.lamp, F, l / 2 - 0.35, l / 2 + 0.35, LOW - 0.03, LOW + 0.03, v - 0.35, v + 0.35, 0xffe2b0, false);
  b.light(0xffd49a, 5, 13, ...F.p(l / 2, 3.9, 3.6), 0);
  // a skirt of the same tiles along the galleries' roofs, mitred in both corners of the lot
  for (const [i, s, e] of [[4, 0, 1], [5, 1, 1], [6, 1, 0]] as const) {
    const { l: w, F: E } = sideOf(m.blocks[0], i, m.at);
    const [a0, a1] = s ? [0.3, -0.9] : [-0.25, -0.25];
    const [c0, c1] = e ? [w - 0.3, w + 0.9] : [w + 0.25, w + 0.25];
    sheetOf(k.plain, E, [a0, 5.97, 0.3], [c0, 5.97, 0.3], [c1, 6.8, -0.9], [a1, 6.8, -0.9], TILE);
    sheetOf(k.plain, E, [c1, 5.9, -0.9], [a1, 5.9, -0.9], [a1, 6.8, -0.9], [c1, 6.8, -0.9], BAND);
    for (const u of [s ? null : -0.25, e ? null : w + 0.25]) if (u !== null) { const [p1, p2, p3] = [E.p(u, 5.97, 0.3), E.p(u, 6.8, -0.9), E.p(u, 5.97, -0.9)]; k.plain.tri(p1, p2, p3, BAND); k.plain.tri(p1, p3, p2, BAND); }
  }
}

const windowsUnder = (posters: readonly string[]): Paint => (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const n = posters.length;
  posters.forEach((s, i) => {
    const [x, l] = [((i + 0.5) * w) / n, (w / n) * 0.62];
    for (const [c, e] of [['#a98f66', 0.05], [dark ? '#f0b050' : '#3a3f4a', 0]] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(x, h * 0.36, l * (0.5 + e), h * (0.32 + e * 0.5), 0, Math.PI, 0); g.lineTo(x + l * (0.5 + e), h); g.lineTo(x - l * (0.5 + e), h); g.fill(); }
    if (dark) { const r = g.createLinearGradient(0, h * 0.1, 0, h); r.addColorStop(0, 'rgba(120,40,140,0.55)'); r.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = r; g.fillRect(x - l / 2, h * 0.36, l, h * 0.64); }
    type(g, s, x, h * 0.62, l * 0.84, h * 0.17, { font: SCRIPT, color: dark ? '#ff5ab0' : '#e07ab8' });
  });
};
const poker = (s: string): Paint => (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = dark ? '#d4a623' : '#e0b020';
  g.beginPath(); g.roundRect(0, 0, w, h, h * 0.42); g.fill();
  g.fillStyle = dark ? '#7a4aa8' : '#8f7fae';
  g.beginPath(); g.roundRect(h * 0.12, h * 0.12, w - h * 0.24, h * 0.76, h * 0.34); g.fill();
  type(g, s, w / 2, h * 0.52, w * 0.84, h * 0.5, { font: SLAB, color: dark ? '#fff4c8' : '#f4d860' });
};
function arcade(b: DistrictBuilder, k: Kit, m: Motel): void {
  const W = framed(JS, m);
  const [STONE, WALL, EDGE] = [0xa98f66, 0xcdb184, 0xb89a6a];
  const deep = JACK.z1 - JACK.wall;
  const L = JS.l;
  // the south front: a wide arch at each end, two narrower ones between, stone piers
  const F = W.at(0, deep);
  const holes = [[1.2, 6.2], [7.3, 9.9], [10.9, 12.7], [13.7, 17.7]] as const;
  const under = (hs: readonly (readonly [number, number])[], l: number): P2[] => [[0, 0], ...hs.flatMap(([a, c]): P2[] => [[a, 0], ...arc((a + c) / 2, 2.7, (c - a) / 2, 1.25, Math.PI, 0, 10), [c, 0]]), [l, 0], [l, 5.5], [0, 5.5]];
  slab(k.plain, F, under(holes, L), 0, WALL, 0.6, EDGE);
  const piers = [[0, 1.2], [6.2, 7.3], [9.9, 10.9], [12.7, 13.7], [17.7, L]] as const;
  for (const [a, c] of piers) { box(k.plain, F, a - 0.04, c + 0.04, 0, 2.9, -0.64, 0.05, STONE); solid(b, F, a, c, -0.6, 0, 0, 5.5); for (const y of [0.7, 1.4, 2.1, 2.85]) box(k.plain, F, a - 0.05, c + 0.05, y, y + 0.04, -0.65, 0.06, 0x86704e, false); }
  // the ends, where the drive goes in and out
  for (const T of [F.turn(0, 0, 3), F.turn(L, 0, 1)]) {
    const s = T.p(1, 0, 0)[2] > T.p(0, 0, 0)[2] ? 1 : -1;
    const [a, c] = s > 0 ? [-deep, 0] : [0, deep];
    slab(k.plain, T.at(a, 0), under([[0.7, deep - 0.75]], c - a), 0, WALL, 0.6, EDGE);
  }
  box(k.plain, W, 0.05, L - 0.05, 4.6, 5.45, 0, deep - 0.05, 0xd8c29a);
  solid(b, W, 0, L, 0, deep, 4.6, 5.5);
  box(k.plain, W, -0.12, L + 0.12, 5.5, 5.72, -0.1, deep + 0.12, EDGE);
  for (let i = 0; i < 6; i++) box(k.lamp, W, 1.6 + i * 3.1, 2 + i * 3.1, 4.56, 4.61, deep / 2 - 0.2, deep / 2 + 0.2, 0xffdc9a, false);
  hangCell(k.art, k.art.cell(760, 200, windowsUnder(['Lounge', 'Poker', 'Grill'])), W, 5.6, 0.5, 9.6, 2.6, 0.03);
  hangCell(k.art, k.art.cell(300, 230, windowsUnder(['Open'])), W, 16, 0.5, 3.4, 2.6, 0.03);
  const [video, grill] = [k.art.cell(480, 90, poker('VIDEO POKER')), k.art.cell(480, 90, poker('BAR & GRILL'))];
  hangCell(k.art, video, F, 4.2, 4.35, 5.2, 0.98, 0.05);
  hangCell(k.art, grill, F, 13.6, 4.35, 5.2, 0.98, 0.05);
  hangCell(k.art, video, W.turn(0, 0, 3), deep / 2, 4.35, 4.9, 0.94, 0.05);
  // two windows and a board on the wall to the Boulevard
  const H = W.turn(0, 0, 3);
  hangCell(k.art, k.art.cell(420, 210, windowsUnder(['Cocktails', 'Breakfast'])), H, -8.8, 0.6, 7, 2.6, 0.12);
  hangCell(k.art, grill, H, -8.8, 4, 5.2, 0.98, 0.12);
  bulbs(k.lamp, F, [[0, 5.6], [L, 5.6]], 0.16, 0.5);
  b.light(0xffc878, 7, 15, ...W.p(5, 3.6, deep / 2), 0);
  b.light(0xc890ff, 5, 14, ...F.p(9, 3.6, 2.6), 0);
}

function screens(b: DistrictBuilder, k: Kit, m: Motel): void {
  // between the two end walls: four panels of pierced brown blocks over the way in, white fins between them
  const F = framed(DO, m).at(10.4, 0.42);
  const [WHITE, CLAY] = [0xe6dcc4, 0x8a4a34];
  const [P, n, low, high] = [2.5, 4, 2.55, 6.35];
  for (let i = 0; i <= n; i++) { box(k.plain, F, i * P - 0.13, i * P + 0.13, 0, high, -0.12, 0.34, WHITE); solid(b, F, i * P - 0.13, i * P + 0.13, -0.12, 0.34, 0, high); }
  for (let i = 0; i < n; i++) {
    const [a, c] = [i * P + 0.13, (i + 1) * P - 0.13];
    for (let j = 0; j <= 6; j++) { const u = a + ((c - a) * j) / 6; box(k.plain, F, Math.max(a, u - 0.055), Math.min(c, u + 0.055), low, high, 0, 0.16, CLAY); }
    for (let j = 0; j <= 10; j++) { const y = low + ((high - low - 0.11) * j) / 10; box(k.plain, F, a, c, y, y + 0.11, 0.02, 0.14, CLAY); }
    solid(b, F, a, c, 0, 0.16, low, high);
  }
  // the gate's lamp, the empty tubs by the way in
  for (const u of [2.5, 7.5]) box(k.lamp, F, u - 0.12, u + 0.12, 2.3, 2.52, 0.34, 0.5, 0xffd890, false);
  b.light(0xffc060, 6, 13, ...F.p(5, 2.4, 1.8), 0);
  b.light(0xff8a50, 4, 10, ...F.p(5, 3.6, -2.4), 0);
  loungers(b, k, new Frame(50.6 - m.at.x, 2608.6 - m.at.z, 0), [-3.4, -1.7, 0, 1.7], [0xf2f1ec, 0xf2f1ec]);
}

const plunge: Paint = (g, w, h, dark) => { fill(g, dark ? '#1c6a64' : '#2fa39a', 0, 0, w, h); type(g, 'PLUNGE', w / 2, h * 0.53, w * 0.86, h * 0.62, { font: HEAVY, color: dark ? '#fffbe6' : '#f6f4ea' }); };
function pool(b: DistrictBuilder, k: Kit, m: Motel): void {
  // the end wall behind the pool is green, with the name of the thing over it
  const E = framed(EE, m);
  box(k.plain, E, 0.1, 9.3, 0, 2.7, 0, 0.05, TEAL);
  box(k.plain, E, 3.6, 5.8, 3, 3.6, 0.8, 0.92, TEAL);
  hangCell(k.art, k.art.cell(300, 80, plunge), E, 4.7, 3.02, 2.1, 0.56, 0.93);
  loungers(b, k, new Frame(47.4 - m.at.x, 2595.7 - m.at.z, Math.PI), [-6.4, -4.8, -3.2], [0xf2f1ec]);
  b.light(0x7af0e0, 5, 14, 49.7 - m.at.x, 1.4, 2590 - m.at.z, 0);
}

export const RAISE_BAY: Readonly<Record<string, readonly [(t: Tools) => void, number]>> = { 'travelodge-koval': [koval, 0x9ab8ff], 'motel-8': [motelEight, 0xffb0a0], 'desert-oasis': [desertOasis, 0xffe0b0], 'laughing-jackalope': [laughing, 0xffd86a] };
export const BAY_EXTRA: Readonly<Record<string, Extra>> = { 'travelodge-koval': carport, 'motel-8': pool, 'desert-oasis': screens, 'laughing-jackalope': arcade };
