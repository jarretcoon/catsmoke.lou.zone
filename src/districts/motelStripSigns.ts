// The signs of the motels just off the Strip (motelStripPlan.ts) and what only one of them has, after photographs: the Motel 6's white pylon, its steel roof over
// the drive and the stepped wall before its office, the Red Roof Inn's drive-through with its red lattice. The lettering is drawn here.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SLAB_FONT, Stand } from './boneyardKit.ts';
import { Frame, box, hangCell, leaning, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { Motel } from './motelRowPlan.ts';
import { column, face, planter } from './motelRowSigns.ts';
import { M6, M6_ROOF, NR, RR_ROOF } from './motelStripPlan.ts';
import type { Extra } from './motelTownExtras.ts';
import type { Front } from './motelTownPlan.ts';
import { neon, paper, plate, shine, there, tin } from './neonTrailSigns.ts';
import type { Tools } from './neonTrailSigns.ts';
import { HEAVY, SANS, SCRIPT, SERIF, SLAB, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const framed = (q: Front, m: Motel): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };

/** At the way into the yard, low: the name, and where the lobby is. */
function travelodge(t: Tools): void {
  planter(t, 3.4, 0.9, 0.5, 0x24467c);
  for (const u of [-1.2, 1.2]) column(t, u, 0.2, 0.5, 1.4, 0xe8e4d8);
  tin(t, plate(3.5, 1.6), 0, 2.1, 0.4, 0x1f3f78, { edge: 0xe8e8e2 });
  neon(t, 'Travelodge', 0, 2.42, 3.1, 0.66, 0.2, 0xffffff, { font: SLAB_FONT, face: 0xf6f5f0, r: 0.012, d: 0.03 });
  paper(t, 3.2, 0.6, 0, 1.68, 0.21, face('#1f3f78', '#12264c', [['LOBBY  >  >', 0.5, 0.62, '#ffffff', SANS]]));
}

/** The blue board, the name in small, a red six with a white line round it. */
const six: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#3a72d8' : '#2f6cc4');
  s.addColorStop(1, dark ? '#1c4aa8' : '#1f4f9e');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  type(g, '6', w * 0.58, h * 0.52, w * 0.8, h * 0.98, { font: SLAB, color: dark ? '#ff4a30' : '#cf3524', edge: '#ffffff', edgeW: 0.075 });
  type(g, 'motel', w * 0.2, h * 0.3, w * 0.34, h * 0.13, { font: SANS, color: '#ffffff', turn: -Math.PI / 2 });
};
function motelSix(t: Tools): void {
  // a white column that widens under the board
  column(t, 0, 1.9, 0, 11.6, 0xf2f3f1, 1.1);
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.1);
  t.y.box(S, -1.7, 1.7, 11.6, 12.1, -0.65, 0.65, 0xf2f3f1);
  tin(t, plate(5.9, 1), 0, 12.6, 1.3, 0xf2f3f1);
  paper(t, 5.7, 0.86, 0, 12.6, 0.66, face('#f4f5f2', '#fdf6e0', [['WI-FI • POOL', 0.5, 0.66, '#20242a', SANS]]));
  tin(t, plate(6.4, 7.4), 0, 16.9, 1.3, 0xf2f3f1, { edge: 0xe2e4e2 });
  paper(t, 6.1, 7.1, 0, 16.9, 0.66, six);
}

/** The red board by the way in: a little gable drawn in one line over the name, an arrow. */
const roofed = (arrow: boolean): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#d81f2c' : '#c2202c', 0, 0, w, h);
  const c = '#ffffff';
  const m = arrow ? w * 0.3 : w / 2;
  g.strokeStyle = c;
  g.lineWidth = h * 0.05;
  g.lineCap = 'round';
  if (arrow) {
    g.beginPath();
    g.moveTo(m - w * 0.2, h * 0.36);
    g.lineTo(m, h * 0.12);
    g.lineTo(m + w * 0.2, h * 0.34);
    g.stroke();
    ['Red', 'Roof', 'INN'].forEach((s, i) => type(g, s, m, h * (0.4 + i * 0.22), w * 0.4, h * (i === 2 ? 0.14 : 0.25), { font: i === 2 ? SANS : SCRIPT, color: c }));
    type(g, 'Entrance', w * 0.76, h * 0.34, w * 0.4, h * 0.2, { font: SANS, color: c });
    g.beginPath();
    g.moveTo(w * 0.6, h * 0.66);
    g.lineTo(w * 0.92, h * 0.66);
    g.lineTo(w * 0.85, h * 0.56);
    g.moveTo(w * 0.92, h * 0.66);
    g.lineTo(w * 0.85, h * 0.76);
    g.stroke();
    return;
  }
  g.beginPath();
  g.moveTo(m - w * 0.17, h * 0.34);
  g.lineTo(m - w * 0.12, h * 0.14);
  g.lineTo(m + w * 0.02, h * 0.24);
  g.stroke();
  type(g, 'Red Roof', m - w * 0.04, h * 0.55, w * 0.3, h * 0.62, { font: SCRIPT, color: c });
  type(g, 'INN', m + w * 0.15, h * 0.62, w * 0.07, h * 0.34, { font: SANS, color: c });
};
function redRoof(t: Tools): void {
  planter(t, 2.2, 0.8, 0.4, 0xb08a68);
  column(t, 0, 0.9, 0.4, 1.2, 0x26262a, 0.3);
  tin(t, plate(2.7, 1.7), 0, 1.95, 0.34, 0xb01c28);
  paper(t, 2.6, 1.6, 0, 1.95, 0.18, roofed(true));
}

/** Orange over white over blue between two white posts, a lit line of letters on top. */
function elMirador(t: Tools): void {
  for (const u of [-1.75, 1.75]) column(t, u, 0.24, 0, 7.7, 0xeeeeea);
  tin(t, plate(3.4, 5), 0, 5.1, 0.44, 0xf4f4f0, { edge: 0x2a7ab4 });
  tin(t, plate(3.2, 0.5), 0, 7.95, 0.4, 0xeeeeea);
  paper(t, 3.1, 0.42, 0, 7.95, 0.21, face('#f4f4f0', '#aaa290', [['VACANCY', 0.5, 0.8, '#26262a', SANS]]));
  paper(t, 3.2, 2.1, 0, 6.45, 0.23, face('#e2582c', '#b4441e', [['El', 0.26, 0.4, '#fff8ec', SCRIPT], ['Mirador', 0.66, 0.44, '#fff8ec', SCRIPT]]));
  paper(t, 3.2, 1.1, 0, 4.8, 0.23, face('#f4f4f0', '#aaa698', [['MOTEL', 0.52, 0.94, '#2a7ab4', HEAVY]]));
  paper(t, 3.2, 1.5, 0, 3.45, 0.23, face('#f0f0ea', '#a8a08c', [['DAILY - WEEKLY', 0.2, 0.24, '#26262a', SANS], ['CABLE TV • POOL', 0.52, 0.24, '#26262a', SANS], ['WI-FI', 0.82, 0.24, '#26262a', SANS]]));
}

/** A white board with cut corners, a pink lotus, the grill's oval under it. */
const lotus: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#fff6ea' : '#f5f5f3', 0, 0, w, h);
  type(g, 'NIRVANA', w * 0.5, h * 0.3, w * 0.84, h * 0.34, { font: SERIF, color: '#1c1c1e' });
  type(g, 'HOTEL', w * 0.3, h * 0.72, w * 0.46, h * 0.34, { font: SERIF, color: '#1c1c1e' });
  for (const [i, a] of [-1.25, 1.25, -0.8, 0.8, -0.4, 0.4, 0].entries()) {
    g.save();
    g.translate(w * 0.75, h * 0.88);
    g.rotate(a);
    g.fillStyle = i % 2 ? '#d81f7a' : '#e84a98';
    g.beginPath();
    g.ellipse(0, -h * 0.17, h * 0.07, h * 0.18, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
};
const grill: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#1c1c1e';
  g.beginPath();
  g.ellipse(w / 2, h / 2, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = dark ? '#fff2dc' : '#f5f5f3';
  g.beginPath();
  g.ellipse(w / 2, h / 2, w * 0.48, h * 0.46, 0, 0, Math.PI * 2);
  g.fill();
  type(g, 'BLVD EATS', w / 2, h * 0.26, w * 0.4, h * 0.18, { font: HEAVY, color: '#d8342a' });
  type(g, 'SHISHLIK GRILL', w / 2, h * 0.52, w * 0.8, h * 0.26, { font: HEAVY, color: '#1c1c1e' });
  type(g, 'OPEN TO THE PUBLIC', w / 2, h * 0.78, w * 0.5, h * 0.13, { font: SANS, color: '#c0203a' });
};
function nirvana(t: Tools): void {
  for (const u of [-0.9, 0.9]) column(t, u, 0.26, 0, 5.2, 0xf0f0ee);
  tin(t, there([-2.1, -1.15], [2.1, -1.15], [2.35, -0.6], [2.1, 0], [2.35, 0.75], [1.5, 1.2], [0, 1.45], [-1.5, 1.2], [-2.35, 0.75], [-2.1, 0], [-2.35, -0.6]), 0, 6.95, 0.5, 0xf5f5f3, { edge: 0x26262a });
  paper(t, 3.9, 2.05, 0, 6.95, 0.26, lotus);
  paper(t, 2.6, 0.5, 0, 5.35, 0.2, face('#f5f5f3', '#fff2dc', [['BREAKFAST SERVED', 0.52, 0.7, '#1c1c1e', SANS]]));
  tin(t, plate(2.7, 0.56), 0, 5.35, 0.36, 0x2a2a2c);
  tin(t, plate(3.4, 0.9), 0, 4.1, 0.3, 0xf0f0ee);
  paper(t, 4.5, 1.9, 0, 4.1, 0.18, grill);
}

/** White on black, low by the sidewalk. */
function diplomat(t: Tools): void {
  planter(t, 3.4, 0.8, 0.5, 0xe9e6dc);
  for (const u of [-1.3, 1.3]) column(t, u, 0.16, 0.5, 1.1, 0x232427, 0.16);
  tin(t, plate(3, 1.5), 0, 1.8, 0.26, 0x232427, { edge: 0xe9e6dc });
  paper(t, 2.8, 1.3, 0, 1.8, 0.14, face('#1d1e20', '#1d1e20', [['The Diplomat', 0.4, 0.42, '#f6f2e6', SCRIPT], ['GARDEN APARTMENTS', 0.78, 0.17, '#f6f2e6', SANS]]));
}

/** A grey board between two white posts, a green belt under it, a small red one below. */
function royale(t: Tools): void {
  for (const u of [-1.75, 1.75]) column(t, u, 0.18, 0, 5.8, 0xe9e7e0, 0.2);
  tin(t, plate(3.7, 3.3), 0, 4.1, 0.24, 0xe9e7e0);
  paper(t, 3.5, 0.75, 0, 5.3, 0.13, face('#3f5a50', '#3f6a5c', [['NOW RENTING', 0.53, 0.66, '#f4f1e6', SANS]]));
  paper(t, 3.5, 1.7, 0, 4.05, 0.13, face('#d8dcd8', '#e8e2d2', [['PARADISE', 0.3, 0.38, '#3f5a50', HEAVY], ['Royale', 0.66, 0.42, '#c0384a', SCRIPT], ['APARTMENTS', 0.92, 0.1, '#3f5a50', SANS]]));
  paper(t, 3.5, 0.66, 0, 2.83, 0.13, face('#3f5a50', '#3f6a5c', [['STUDIOS • 1 BEDROOM', 0.32, 0.36, '#f4f1e6', SANS], ['TOWNHOMES', 0.74, 0.36, '#f4f1e6', SANS]]));
  tin(t, plate(2.3, 1.2), 0, 1.75, 0.16, 0x8a2438);
  paper(t, 2.2, 1.1, 0, 1.75, 0.09, face('#8a2438', '#a02c44', [['STORAGE UNITS', 0.36, 0.3, '#f6e4b8', SANS], ['ASK INSIDE', 0.72, 0.2, '#f6e4b8', SANS]]));
}

/** Blue over a line of orange, the way the boards on its walls are; no photograph shows the one on the avenue. */
function hojo(t: Tools): void {
  planter(t, 3, 1, 0.5, 0xb9502e);
  for (const u of [-1.7, 1.7]) column(t, u, 0.3, 0.5, 7.4, 0xf0eee8);
  tin(t, plate(5, 2.5), 0, 6.1, 0.5, 0x1f55b0, { edge: 0xe8e8e2 });
  neon(t, 'Howard Johnson', 0, 6.5, 4.4, 0.8, 0.26, 0xffffff, { font: SCRIPT, face: 0xf6f5f0, r: 0.012, d: 0.03 });
  paper(t, 4.7, 0.72, 0, 5.36, 0.26, face('#c2582c', '#a8441e', [['ROOMS • POOL', 0.52, 0.6, '#ffffff', SANS]]));
}

export const RAISE_STRIP: Readonly<Record<string, readonly [(t: Tools) => void, number]>> = {
  'travelodge-strip': [travelodge, 0xb8d0ff], 'motel-6-tropicana': [motelSix, 0xb8ccff], 'red-roof-paradise': [redRoof, 0xff9a80],
  'el-mirador': [elMirador, 0xffb088], nirvana: [nirvana, 0xffd8e8], diplomat: [diplomat, 0xfff0d8], 'paradise-royale': [royale, 0xffe8c8], 'howard-johnson': [hojo, 0xb8ccff],
};

function motelSixDrive(b: DistrictBuilder, k: Kit, m: Motel): void {
  // the flat steel roof on four white posts, a grid of bars under it
  const R = framed(M6_ROOF, m);
  const [L, D] = [M6_ROOF.l, 19.8];
  box(k.plain, R, -0.4, L + 0.4, 7.1, 7.35, -D, 0.4, 0xf0f1ef);
  for (let i = 0; i <= 6; i++) k.metal.bar(R.p((i * L) / 6, 6.5, 0.2), R.p((i * L) / 6, 6.5, -D + 0.2), 0.07, 0xdfe2e0);
  for (let i = 0; i <= 10; i++) k.metal.bar(R.p(0, 6.5, -(i * D) / 10), R.p(L, 6.5, -(i * D) / 10), 0.07, 0xdfe2e0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) k.metal.bar(R.p((i * L) / 6, 6.5, -(j * D) / 10), R.p(((i + 0.5) * L) / 6, 7.1, -((j + 0.5) * D) / 10), 0.045, 0xdfe2e0);
  for (const u of [1.4, L - 1.4]) for (const v of [-1.6]) {
    box(k.plain, R, u - 0.45, u + 0.45, 0, 7.1, v - 0.45, v + 0.45, 0xe9ebe9, false);
    solid(b, R, u - 0.45, u + 0.45, v - 0.45, v + 0.45, 0, 7.1);
  }
  solid(b, R, -0.4, L + 0.4, -D, 0.4, 6.45, 7.35, false);
  for (const u of [3, L / 2, L - 3]) for (const v of [-2.2, -4.6]) box(k.lamp, R, u - 0.35, u + 0.35, 6.38, 6.44, v - 0.35, v + 0.35, 0xfff2d8);
  b.light(0xfff0d4, 7, 18, ...R.p(L / 2, 5.6, -2.4), 0);
  // the stepped wall before the office, the six on it
  const F = framed(M6, m);
  for (const [u0, u1, h] of [[14.6, 21.2, 3.4], [16.2, 19.6, 5.6]] as const) box(k.plain, F, u0, u1, 0, h, 0.55, 0.95, 0xe9ebe9);
  solid(b, F, 14.6, 21.2, 0, 0.95, 0, 5.6);
  hangCell(k.art, k.art.cell(220, 250, six), F, 17.9, 3.15, 1.9, 2.15, 0.98);
}

function redRoofDrive(b: DistrictBuilder, k: Kit, m: Motel): void {
  const R = framed(RR_ROOF, m);
  const [L, D, TAN, RED] = [RR_ROOF.l, 11.4, 0xd8c09a, 0xb0262c];
  // the deck, its broad edge, the red line on top of it
  box(k.plain, R, 0, L, 5.1, 6.4, -D, 0, TAN);
  box(k.plain, R, -0.08, L + 0.08, 6.4, 6.62, -D, 0.08, RED);
  box(k.plain, R, 0.4, L - 0.4, 5.02, 5.1, -D, -0.4, 0x5c4a36);
  solid(b, R, 0, L, -D, 0, 5.05, 6.6, false);
  hangCell(k.art, k.art.cell(700, 120, roofed(false)), R, L / 2, 5.24, 6.4, 1.06, 0.03);
  for (const [T, u] of [[R.turn(0, 0, 3), -D / 2], [R.turn(L, 0, 1), D / 2]] as const) hangCell(k.art, k.art.cell(700, 120, roofed(false)), T, u, 5.24, 6.4, 1.06, 0.03);
  // two pairs of piers with a red lattice between them
  for (const v of [-0.6, -8.4]) for (const s of [0, 1]) {
    const u = s ? L - 0.55 : 0.55;
    for (const q of [v, v - 1.7]) { box(k.plain, R, u - 0.45, u + 0.45, 0, 5.1, q - 0.45, q + 0.45, TAN, false); solid(b, R, u - 0.45, u + 0.45, q - 0.45, q + 0.45, 0, 5.1); }
    for (let i = 0; i < 9; i++) box(k.plain, R, u - 0.05, u + 0.05, 0.4 + i * 0.5, 0.52 + i * 0.5, v - 1.25, v - 0.45, RED);
    for (const q of [-0.62, -0.85, -1.08]) box(k.plain, R, u - 0.05, u + 0.05, 0.2, 4.8, v + q - 0.04, v + q + 0.04, RED);
    solid(b, R, u - 0.08, u + 0.08, v - 1.25, v - 0.45, 0, 4.8);
  }
  for (const u of [L * 0.3, L * 0.7]) for (const v of [-2.6, -5.4, -8.2]) box(k.lamp, R, u - 0.2, u + 0.2, 4.96, 5.02, v - 0.2, v + 0.2, 0xffe2b0);
  b.light(0xffd8a0, 7, 16, ...R.p(L / 2, 4.4, -5), 0);
  b.light(0xff5a4a, 3, 12, ...R.p(L / 2, 5.6, 3), 0);
}

/** A chair of blue plastic between every two doors. */
function chairs(b: DistrictBuilder, k: Kit, m: Motel): void {
  const F = framed(NR, m);
  for (let i = 0; i < 7; i++) {
    const [u, c] = [4.4 + i * 6.4, i % 3 ? 0x4fc0c4 : 0xe9e9e4];
    box(k.plain, F, u - 0.26, u + 0.26, 0.4, 0.46, 0.35, 0.9, c);
    leaning(k.plain, F, u - 0.24, u + 0.24, [0.44, 0.38], [0.98, 0.24], c);
    for (const s of [-0.22, 0.22]) for (const v of [0.4, 0.86]) box(k.plain, F, u + s - 0.02, u + s + 0.02, 0, 0.4, v - 0.02, v + 0.02, 0x8a8d8e, false);
    solid(b, F, u - 0.26, u + 0.26, 0.3, 0.9, 0, 0.46, false);
  }
}

export const STRIP_MOTEL_EXTRA: Readonly<Record<string, Extra>> = { 'motel-6-tropicana': motelSixDrive, 'red-roof-paradise': redRoofDrive, nirvana: chairs };
