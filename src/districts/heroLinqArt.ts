// The pictures of The LINQ and its Promenade: every shop's sign as it is lettered in 2026, the rooms behind the windows, and what the screens show.
// The lettering is drawn here; most of it uses the normal map's own sign painters (world/linqAtlas.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { interiorPainter, linqPaint, paintSign } from '../world/linqAtlas.ts';
import type { Interior, SignSpec } from '../world/linqAtlas.ts';
import type { Room } from './heroLinqPlan.ts';
import type { Ctx } from './heroParisKit.ts';
import { fill, person, round, SANS, Sheet, stacked, type, upward } from './signSheet.ts';
import type { Spot } from './signSheet.ts';

const THIN = `300 $ 'Century Gothic', 'Futura', ${SANS}`;
const SCRIPT = "italic bold $ 'Brush Script MT', 'Segoe Script', cursive";
const SLAB = "bold $ Rockwell, 'Roboto Slab', Georgia, serif";

/** A name in one of the normal map's three ways of lighting it. */
const NAMES: Record<string, SignSpec> = {
  squeeze: { text: 'SQUEEZE', sub: 'BAR', style: 'block', fg: '#b8ff5a', bg: '#101410', look: 'neon', border: '#ffd24d' },
  linq: { text: 'THE LINQ', sub: 'HOTEL + EXPERIENCE', style: 'thin', fg: '#ffffff', bg: '#17132c', look: 'channel', border: '#a89aff' },
  sweetsin: { text: 'Sweet Sin', sub: 'PATISSERIE', style: 'script', fg: '#ff8ad8', bg: '#1a0c16', look: 'neon' },
  offstrip: { text: 'OFF THE STRIP', style: 'slab', fg: '#ff5a3a', bg: '#16161a', look: 'channel', border: '#ffb000' },
  hatloft: { text: 'THE HAT LOFT', style: 'deco', fg: '#ffe6b0', bg: '#2a2018', look: 'channel' },
  magicians: { text: 'THE MAGICIANS ROOM', style: 'deco', fg: '#ffd98a', bg: '#1c0f26', look: 'channel', border: '#c9a24a' },
  virgils: { text: "VIRGIL'S", sub: 'REAL BBQ', style: 'slab', fg: '#ffd9a0', bg: '#6e1a14', look: 'channel', border: '#ffe0a0' },
  jaburritos: { text: 'JABURRITOS', sub: 'SUSHI BURRITOS', style: 'block', fg: '#ff3a34', bg: '#17100f', look: 'channel', border: '#ffffff' },
  favorite: { text: 'FAVORITE', sub: 'BISTRO', style: 'deco', fg: '#f0a860', bg: '#1a1210', look: 'channel' },
  vr: { text: 'VR ADVENTURES', style: 'block', fg: '#7af0ff', bg: '#14163a', look: 'neon', border: '#ff5ad0' },
  socks: { text: 'SOCKS & BOTTOMS', style: 'sans', fg: '#ffffff', bg: '#2f8a80', look: 'panel' },
  kimmel: { text: "JIMMY KIMMEL'S", sub: 'COMEDY CLUB', style: 'block', fg: '#ffffff', bg: '#0c0c0e', look: 'neon', border: '#ff3a3a' },
  yardhouse: { text: 'YARD HOUSE', style: 'slab', fg: '#ffffff', bg: '#18181a', look: 'channel' },
  tix4: { text: 'TIX4', sub: 'SHOWS  DINNERS  ATTRACTIONS', style: 'block', fg: '#ffd23a', bg: '#12203e', look: 'panel', border: '#ffd23a' },
  starbucks: { text: 'STARBUCKS', style: 'sans', fg: '#ffffff', bg: '#26231f', look: 'channel' },
  haute: { text: 'Haute Doggery', style: 'script', fg: '#ffe08a', bg: '#a3141a', look: 'panel', border: '#ffd84a' },
  nectar: { text: 'nectar life', style: 'serif', fg: '#ffffff', bg: '#d86aa0', look: 'panel' },
  gordon: { text: 'GORDON RAMSAY', sub: 'FISH & CHIPS', style: 'sans', fg: '#ffffff', bg: '#0c1a3a', look: 'panel', border: '#d62a2a' },
  breeze: { text: 'BREEZE', sub: 'DAIQUIRI BAR', style: 'block', fg: '#7df9ff', bg: '#06141a', look: 'neon', border: '#ff6ec7' },
  flamingo: { text: 'Flamingo', style: 'script', fg: '#ff5fb4', bg: '#1a060e', look: 'neon' },
  honolulu: { text: 'HONOLULU COOKIE CO.', style: 'serif', fg: '#fff2d8', bg: '#7a4a22', look: 'panel' },
  kilt: { text: 'TILTED KILT', sub: 'PUB & EATERY', style: 'slab', fg: '#ff5a48', bg: '#1a1712', look: 'channel', border: '#f0d8a0' },
  flour: { text: 'FLOUR & BARLEY', sub: 'BRICK OVEN PIZZA', style: 'slab', fg: '#f4e8c8', bg: '#2a1a12', look: 'channel', border: '#e8641c' },
  icebar: { text: 'ICEBAR', style: 'block', fg: '#eaf8ff', bg: '#123a66', look: 'channel' },
  pier30: { text: 'PIER 30', sub: 'SURF  SWIM  STYLE', style: 'sans', fg: '#0a3a6a', bg: '#f4f4ee', look: 'panel' },
  maxies: { text: "Maxie's", style: 'script', fg: '#ffd24d', bg: '#2a1014', look: 'neon' },
  harley: { text: 'HARLEY-DAVIDSON', style: 'block', fg: '#ff7a1a', bg: '#0c0c0c', look: 'panel', border: '#ff7a1a' },
  skyshop: { text: 'SKY SHOP', style: 'sans', fg: '#35e0ff', bg: '#0c1016', look: 'neon' },
  highroller: { text: 'HIGH ROLLER', sub: 'OBSERVATION WHEEL', style: 'thin', fg: '#ffffff', bg: '#1a1030', look: 'channel', border: '#d08aff' },
};

/** Lamps round the edge of a blade sign. */
function bulbs(g: Ctx, w: number, h: number, c: string, gap = 15): void {
  g.fillStyle = c;
  for (let y = gap / 2; y < h; y += gap) for (const x of [7, w - 7]) (g.beginPath(), g.arc(x, y, 4, 0, 7), g.fill());
  for (let x = 7 + gap; x < w - 7; x += gap) for (const y of [7, h - 7]) (g.beginPath(), g.arc(x, y, 4, 0, 7), g.fill());
}

/** THE LINQ as it is lettered: a small THE over the L. */
function linq(g: Ctx, x: number, y: number, w: number, c: string, sub?: string): void {
  type(g, 'THE', THIN, c, x, y, w * 0.2, w * 0.05);
  type(g, 'LINQ', THIN, c, x, y + w * 0.085, w, w * 0.2);
  if (sub) type(g, sub, `$ ${SANS}`, c, x, y + w * 0.33, w, w * 0.07);
}

/** FLY LINQ with somebody hanging from the F. */
function flyLinq(g: Ctx, w: number, h: number, c = '#ffffff'): void {
  type(g, 'FLY', `900 $ ${SANS}`, c, w * 0.09, h * 0.2, w * 0.3, h * 0.36);
  type(g, 'LINQ', THIN, c, w * 0.42, h * 0.2, w * 0.49, h * 0.37);
  type(g, 'ZIPLINE', `$ ${SANS}`, c, w * 0.44, h * 0.68, w * 0.46, h * 0.13);
  g.strokeStyle = g.fillStyle = '#9fe4ff';
  g.lineWidth = h * 0.03;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(w * 0.1, h * 0.55);
  g.lineTo(w * 0.15, h * 0.72);
  g.lineTo(w * 0.22, h * 0.84);
  g.moveTo(w * 0.15, h * 0.72);
  g.lineTo(w * 0.13, h * 0.92);
  g.stroke();
  g.beginPath();
  g.arc(w * 0.165, h * 0.62, h * 0.045, 0, 7);
  g.fill();
}

/** The wheel in a circle of cabins. */
function wheel(g: Ctx, x: number, y: number, r: number, c: string): void {
  g.strokeStyle = g.fillStyle = c;
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.stroke();
  g.lineWidth = r * 0.012;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    g.stroke();
    g.beginPath();
    g.arc(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1, r * 0.06, 0, 7);
    g.fill();
  }
}

/** The glass flowers the new sign tower opened with: blue petals, gold hearts. */
function flowers(g: Ctx, w: number, h: number, shift: number): void {
  fill(g, '#04060f', 0, 0, w, h);
  const at: [number, number, number][] = [[0.66, 0.06, 1], [0.2, 0.24, 0.8], [0.78, 0.4, 0.9], [0.28, 0.55, 1.05], [0.8, 0.72, 0.95], [0.2, 0.86, 0.85], [0.6, 1, 0.8]];
  for (const [i, [u, v, s]] of at.entries()) {
    const x = u * w;
    const y = ((v + shift) % 1.08) * h;
    const r = w * 0.42 * s;
    for (let k = 0; k < 6; k++) {
      g.save();
      g.translate(x, y);
      g.rotate((k * Math.PI) / 3 + i + shift * 2);
      const wash = g.createRadialGradient(r * 0.5, 0, r * 0.05, r * 0.5, 0, r * 0.55);
      wash.addColorStop(0, i % 3 === 1 ? '#9a4be0' : '#0b2f8f');
      wash.addColorStop(0.75, i % 3 === 1 ? '#5a1fb8' : '#1277e6');
      wash.addColorStop(1, '#bff0ff');
      g.fillStyle = wash;
      g.beginPath();
      g.ellipse(r * 0.55, 0, r * 0.46, r * 0.27, 0, 0, 7);
      g.fill();
      g.restore();
    }
    g.strokeStyle = '#ffb31a';
    g.fillStyle = '#ffd23a';
    g.lineWidth = w * 0.008;
    for (let k = 0; k < 18; k++) {
      const a = k * 0.349 + i;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46);
      g.stroke();
      g.beginPath();
      g.arc(x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, w * 0.013, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.arc(x, y, r * 0.16, 0, 7);
    g.fill();
  }
}

/** A beer hall, 256 squares for three and a half metres of height. */
function tapRoom(g: Ctx, w: number, h: number): void {
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, '#2a1a10');
  wash.addColorStop(0.5, '#5a3820');
  wash.addColorStop(1, '#24160e');
  fill(g, wash, 0, 0, w, h);
  for (let y = 62; y < 150; y += 8) for (let x = -((y / 8) % 2) * 9; x < w; x += 18) fill(g, (x + y * 3) % 5 ? '#6e452a' : '#7d5232', x + 1, y + 1, 16, 6);
  // the screens, each with a match on
  for (const [i, c] of ['#2c7a3a', '#28508c', '#2c7a3a', '#8c3a2c'].entries()) {
    fill(g, '#08090b', 8 + i * 62, 20, 54, 33);
    fill(g, c, 10 + i * 62, 22, 50, 29);
    fill(g, 'rgba(255,255,255,0.75)', 10 + i * 62, 46, 50, 3);
    for (let n = 0; n < 5; n++) fill(g, n % 2 ? '#ffffff' : '#ffd24a', 16 + i * 62 + n * 9, 32 + ((n * 7) % 9), 2, 5);
  }
  // the taps: one long steel pipe, a handle and a spout for each
  fill(g, '#cfd4d8', 0, 104, w, 9);
  fill(g, '#8d949a', 0, 111, w, 2);
  const handles = ['#d8362c', '#e9b52c', '#f0ece2', '#2c6a48', '#2a4e92', '#17181b', '#d87a2c'];
  for (let i = 0; i < 26; i++) {
    fill(g, handles[(i * 5) % handles.length], 3 + i * 9.8, 84, 5, 20);
    fill(g, '#dfe3e6', 4.5 + i * 9.8, 113, 2, 9);
  }
  for (const x of [24, 118, 208]) fill(g, '#9aa1a6', x, 113, 8, 48);
  // who pours, and the bar with its glasses
  for (const [x, c] of [[70, '#17181b'], [168, '#17181b']] as const) person(g, x, 236, 122, c);
  fill(g, '#3a2010', 0, 166, w, 90);
  for (let x = 0; x < w; x += 32) fill(g, '#4c2c18', x + 3, 178, 26, 64);
  fill(g, '#c08a4c', 0, 161, w, 7);
  for (const [i, x] of [12, 40, 52, 96, 134, 146, 190, 232].entries()) beer(g, x, 161, i % 3 ? 14 : 30);
  for (const x of [32, 96, 160, 224]) {
    const glow = g.createRadialGradient(x, 74, 2, x, 74, 34);
    glow.addColorStop(0, 'rgba(255,226,160,0.95)');
    glow.addColorStop(0.2, 'rgba(255,190,100,0.4)');
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    fill(g, glow, x - 34, 40, 68, 68);
    fill(g, '#0c0d0f', x - 0.5, 0, 1, 68);
  }
}

/** A glass of beer standing on `y`; the tall ones are the half yards the house is named for. */
function beer(g: Ctx, x: number, y: number, tall: number): void {
  fill(g, '#e0962a', x, y - tall, tall > 20 ? 5 : 7, tall);
  fill(g, '#fff6e0', x, y - tall - 3, tall > 20 ? 5 : 7, 4);
}

/** Four people on stools at two high tables, seen from the side. */
function highTables(g: Ctx, w: number, h: number): void {
  const seat = h - 58;
  const sitter = (x: number, way: 1 | -1, shirt: string, skin: string, hair: string, legs: string) => {
    const box = (c: string, x0: number, y0: number, bw: number, bh: number, r = 3) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(way > 0 ? x + x0 : x - x0 - bw, y0, bw, bh, r);
      g.fill();
    };
    fill(g, '#15161a', x - 9, seat, 18, 4);
    for (const s of [-7, 5]) fill(g, '#15161a', x + s, seat + 4, 2.5, 54);
    box(legs, -8, seat - 11, 30, 12, 5);
    box(legs, 14, seat - 6, 9, 36, 4);
    box('#f0ece4', 14, seat + 28, 15, 6, 2);
    box(shirt, -9, seat - 52, 19, 46, 6);
    box(shirt, -3, seat - 46, 9, 22, 4);
    box(skin, -1, seat - 27, 27, 6, 3);
    box(skin, -3, seat - 58, 7, 8, 2);
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(x - way * 1.5, seat - 67, 10, 11, 0, 0, 7);
    g.fill();
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(x + way * 2.5, seat - 65, 7.5, 9.5, 0, 0, 7);
    g.fill();
  };
  for (const [x, a, b] of [[64, ['#2d4a6b', '#e0b08c', '#5a3a22', '#23262e'], ['#b3402c', '#9a6644', '#1b1412', '#4b5f7d']], [190, ['#e9e4da', '#7a4c30', '#1b1412', '#3a4a66'], ['#5a6b4a', '#eac4a2', '#b98a4a', '#2a2c33']]] as const) {
    fill(g, '#101114', x - 2, h - 78, 4, 76);
    fill(g, '#101114', x - 14, h - 4, 28, 3);
    sitter(x - 40, 1, a[0], a[1], a[2], a[3]);
    sitter(x + 40, -1, b[0], b[1], b[2], b[3]);
    fill(g, '#8a5a30', x - 24, h - 82, 48, 5);
    beer(g, x - 16, h - 82, 28);
    beer(g, x + 8, h - 82, 14);
  }
}

export const SECOND = ['bar', 'diner', 'cafe', 'pub', 'casino', 'candy'] as const;
/** What people wear on a night out. */
const TOPS = ['#22262e', '#e9e4da', '#7c2431', '#2d4a6b', '#b98a4e', '#5a6b4a', '#c9c2b6', '#4a3350', '#a85a3c', '#33525a'];

export interface LinqArt {
  signs: THREE.CanvasTexture;
  spot: Record<string, Spot>;
  rooms: THREE.CanvasTexture;
  /** The people in them, on a clear sheet of the same squares (roomGlass.ts). */
  folk: THREE.CanvasTexture;
  room: Record<Room | 'upper' | `${(typeof SECOND)[number]}2`, Spot>;
  shows: THREE.CanvasTexture;
  /** Portrait pictures for the sign tower. */
  show: readonly Spot[];
}

/** The size of the sheet with the signs. */
const SHEET = { w: 2048, h: 3072 } as const;
/** How wide a sign is for its height. */
export const shape = (s: Spot): number => ((s[2] - s[0]) * SHEET.w) / ((s[3] - s[1]) * SHEET.h);

export function paintLinq(b: DistrictBuilder): LinqArt {
  const s = new Sheet(SHEET.w, SHEET.h);
  for (const [name, spec] of Object.entries(NAMES)) s.add(name, spec.text.length > 16 ? 640 : 512, 112, paintSign(spec));
  for (const [name, from, h] of [['ilovesugar', 'ilovesugar', 192], ['osheas', 'osheas', 160], ['chayo', 'chayo', 160], ['brooklyn', 'brooklyn-bowl', 256]] as const) s.add(name, 512, h, linqPaint(from));

  s.add('welcome', 512, 224, (g, w, h) => {
    fill(g, '#24386e', 0, 0, w, h);
    g.beginPath();
    g.moveTo(w * 0.06, h * 0.46);
    g.quadraticCurveTo(w * 0.2, h * 0.14, w * 0.5, h * 0.14);
    g.quadraticCurveTo(w * 0.8, h * 0.14, w * 0.94, h * 0.46);
    g.lineTo(w * 0.5, h * 0.97);
    g.closePath();
    g.fillStyle = '#fbf7ea';
    g.fill();
    g.strokeStyle = '#f0b82a';
    g.lineWidth = 9;
    g.stroke();
    [...'WELCOME'].forEach((c, i) => {
      const x = w * (0.26 + i * 0.08);
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#7a8aa8';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, h * 0.2, 19, 0, 7);
      g.fill();
      g.stroke();
      type(g, c, `bold $ ${SANS}`, '#d8242a', x - 9, h * 0.2 - 10, 18, 20);
    });
    type(g, 'to Fabulous', SCRIPT, '#1f56c8', w * 0.33, h * 0.33, w * 0.34, h * 0.13);
    type(g, 'LAS VEGAS', `900 $ ${SANS}`, '#d8242a', w * 0.23, h * 0.5, w * 0.54, h * 0.18);
    type(g, 'NEVADA', `bold $ ${SANS}`, '#1f56c8', w * 0.39, h * 0.73, w * 0.22, h * 0.07);
  });
  s.add('bojangles', 512, 112, (g, w, h) => {
    fill(g, '#f4b41c', 0, 0, w, h);
    round(g, 10, 10, w - 20, h - 20, 26, '#c8202c');
    type(g, 'Bojangles', SCRIPT, '#ffd84a', w * 0.1, h * 0.2, w * 0.8, h * 0.62, '#7a0f16');
  });
  s.add('ghirardelli', 512, 96, (g, w, h) => {
    fill(g, '#3a2418', 0, 0, w, h);
    type(g, 'GHIRARDELLI CHOCOLATE', SLAB, '#f0d090', w * 0.06, h * 0.32, w * 0.88, h * 0.38);
  });
  // the gold script standing on the roof's edge: cut out, so the sky shows between the letters
  s.add('ghirardelli-roof', 1024, 224, (g, w, h) => {
    type(g, 'Ghirardelli', "bold $ 'Old English Text MT', Georgia, serif", '#ffd060', w * 0.02, h * 0.06, w * 0.96, h * 0.86, '#8a5a12');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = '#fff3c0';
    for (let y = 6; y < h; y += 14) for (let x = (y / 14) % 2 ? 4 : 11; x < w; x += 14) (g.beginPath(), g.arc(x, y, 2.6, 0, 7), g.fill());
  });
  s.add('coming', 512, 256, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, '#5b2ca8');
    wash.addColorStop(1, '#d83a8c');
    fill(g, wash, 0, 0, w, h);
    linq(g, w * 0.3, h * 0.2, w * 0.4, '#ffffff', 'PROMENADE');
    type(g, 'SOMETHING NEW IS COMING', `bold $ ${SANS}`, '#ffffff', w * 0.14, h * 0.76, w * 0.72, h * 0.08);
  });

  // blade signs
  s.add('virgils-blade', 128, 512, linqPaint('virgils-blade'));
  const blade = (name: string, h: number, board: string, rim: string, text: string, c: string, side = false) =>
    s.add(name, 128, h, (g, w, hh) => {
      fill(g, rim, 0, 0, w, hh);
      fill(g, board, 15, 15, w - 30, hh - 30);
      if (side) upward(g, text, SLAB, c, w, hh, 0.05, 0.95, 0.5);
      else stacked(g, text, c, w, hh, 0.04, 0.96);
      bulbs(g, w, hh, '#ffe9a8');
    });
  blade('favorite-blade', 512, '#3a1216', '#17100e', 'FAVORITE', '#ffffff');
  blade('ghirardelli-blade', 512, '#e8d9b4', '#8a6a34', 'Ghirardelli', '#4a2a14', true);
  blade('yardhouse-blade', 512, '#eef4fa', '#3a3c40', 'YARD HOUSE', '#1c2c4a');
  blade('brooklyn-blade', 768, '#b81a1c', '#5a1010', 'BROOKLYN BOWL', '#fff2d0');

  // the hotel's name in letters that stand on the wall: white here, the wall's builder tints them
  s.add('letters', 512, 160, (g) => linq(g, 14, 8, 484, '#ffffff'));

  // the Strip front
  s.add('franco', 768, 384, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, '#071a34');
    wash.addColorStop(0.55, '#0f4b86');
    wash.addColorStop(1, '#061022');
    fill(g, wash, 0, 0, w, h);
    g.fillStyle = 'rgba(150,215,255,0.16)';
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(w * 0.24, -20);
      g.lineTo(w * (i * 0.16 - 0.02), h);
      g.lineTo(w * (i * 0.16 + 0.06), h);
      g.fill();
    }
    person(g, w * 0.21, h * 1.5, h * 1.34, '#1a1c24');
    // a fan of cards leaves his hand
    for (let i = 0; i < 7; i++) {
      g.save();
      g.translate(w * 0.36 + i * 17, h * 0.72 - Math.sin(i * 0.5) * 60);
      g.rotate(-0.7 + i * 0.24);
      round(g, -20, -28, 40, 56, 5, '#fbfaf5');
      type(g, i % 2 ? 'A' : 'K', `bold $ ${SANS}`, i % 3 ? '#c8202c' : '#1a1a20', -10, -14, 20, 26);
      g.restore();
    }
    type(g, 'WINNER OF AMERICA’S GOT TALENT', `bold $ ${SANS}`, '#bfe4ff', w * 0.5, h * 0.12, w * 0.44, h * 0.045);
    type(g, 'MAT', `900 $ ${SANS}`, '#ffffff', w * 0.5, h * 0.22, w * 0.26, h * 0.22);
    type(g, 'FRANCO', `900 $ ${SANS}`, '#ffffff', w * 0.5, h * 0.48, w * 0.44, h * 0.22);
    type(g, 'MAGIC REINVENTED NIGHTLY', `bold $ ${SANS}`, '#ffd24a', w * 0.5, h * 0.77, w * 0.44, h * 0.06);
  });
  s.add('franco-poster', 192, 320, (g, w, h) => {
    fill(g, '#a8323a', 0, 0, w, h);
    fill(g, '#efe6d6', 10, 64, w - 20, h - 74);
    type(g, 'MAT FRANCO', `900 $ ${SANS}`, '#ffffff', 14, 22, w - 28, 26);
    person(g, w / 2, h + 60, 280, '#1c1e26');
  });
  s.add('rollermural', 1024, 224, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, w, 0);
    wash.addColorStop(0, '#101a48');
    wash.addColorStop(0.5, '#4a2a9a');
    wash.addColorStop(1, '#c23a8a');
    fill(g, wash, 0, 0, w, h);
    wheel(g, w * 0.2, h * 0.52, h * 0.38, '#e8f0ff');
    type(g, 'HIGH ROLLER', THIN, '#ffffff', w * 0.38, h * 0.24, w * 0.54, h * 0.26);
    type(g, '550 FEET UP  AT THE END OF THE PROMENADE', `bold $ ${SANS}`, '#ffd8f0', w * 0.38, h * 0.62, w * 0.54, h * 0.09);
  });
  // the High Roller's own front: louvred green screens with a board at the foot, the name through a ring of cabins, the way in, the painted wall
  s.add('roller-screen', 256, 640, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, '#0b3a1e');
    wash.addColorStop(0.45, '#1f9a4c');
    wash.addColorStop(0.7, '#0f6a34');
    wash.addColorStop(1, '#2fc46a');
    fill(g, wash, 0, 0, w, h);
    g.strokeStyle = 'rgba(190,255,205,0.5)';
    g.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.beginPath();
      g.moveTo(w * 0.55, h * 0.3);
      g.quadraticCurveTo(w * 0.55 + Math.cos(a) * 120, h * 0.3 + Math.sin(a) * 120, w * 0.55 + Math.cos(a + 0.5) * 230, h * 0.3 + Math.sin(a + 0.5) * 230);
      g.stroke();
    }
    for (let y = 8; y < h * 0.85; y += 27) {
      fill(g, '#cfd4d8', 0, y, w, 5);
      fill(g, 'rgba(0,0,0,0.35)', 0, y + 5, w, 4);
    }
    fill(g, '#c9ccd2', 0, h * 0.85, w, h * 0.15);
    fill(g, '#0a0c12', 10, h * 0.862, w - 20, h * 0.126);
    type(g, '30 MINUTES', `900 $ ${SANS}`, '#5fd8ff', 24, h * 0.878, w - 48, h * 0.042);
    type(g, 'OF FUN', `900 $ ${SANS}`, '#5fd8ff', 56, h * 0.934, w - 112, h * 0.042);
  });
  s.add('roller-name', 640, 256, (g, w, h) => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const y = h / 2 + Math.sin(a) * 104;
      if (Math.abs(y - h / 2) < 40) continue;
      g.fillStyle = '#22b8d8';
      g.beginPath();
      g.arc(w / 2 + Math.cos(a) * 104, y, 17, 0, 7);
      g.fill();
    }
    type(g, 'HIGH ROLLER', THIN, '#2a2d34', w * 0.08, h * 0.41, w * 0.84, h * 0.19, '#2a2d34');
  });
  s.add('roller-way', 640, 96, (g, w, h) => {
    fill(g, '#14161c', 0, 0, w, h);
    g.fillStyle = '#5fd8ff';
    g.beginPath();
    for (const [x, y] of [[26, 48], [66, 18], [66, 36], [104, 36], [104, 60], [66, 60], [66, 78]]) g.lineTo(x, y);
    g.fill();
    type(g, 'BOARDING AT THE WHEEL', `bold $ ${SANS}`, '#ffffff', 130, 32, w - 160, 32);
  });
  s.add('roller2', 512, 276, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#0c1030');
    wash.addColorStop(0.62, '#7a2f86');
    wash.addColorStop(1, '#f08a4a');
    fill(g, wash, 0, 0, w, h);
    // the Strip at dusk, small under the wheel
    g.fillStyle = '#1a1030';
    for (let i = 0; i < 26; i++) g.fillRect(i * 20, h * 0.86 - ((i * 37) % 44), 17, h);
    wheel(g, w * 0.76, h * 0.52, h * 0.4, '#ffffff');
    type(g, 'HIGH ROLLER', THIN, '#ffffff', w * 0.05, h * 0.2, w * 0.46, h * 0.14);
    type(g, '550 FEET UP', `900 $ ${SANS}`, '#5fd8ff', w * 0.05, h * 0.42, w * 0.38, h * 0.1);
    type(g, '28 CABINS', `bold $ ${SANS}`, '#ffffff', w * 0.05, h * 0.58, w * 0.25, h * 0.07);
  });
  s.add('roller-mural', 512, 352, (g, w, h) => {
    fill(g, '#e2483c', 0, 0, w, h);
    // long teal arms that curl, white between them, a wheel for a sun
    wheel(g, w * 0.7, h * 0.3, h * 0.24, '#fff3dc');
    const arms = ['#0f8f9c', '#ffffff', '#15b3bd', '#0a5f74', '#f7c548', '#1aa7b5'];
    arms.forEach((c, i) => {
      const y = h * (1.02 - i * 0.12);
      g.strokeStyle = c;
      g.lineWidth = 34 - i * 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-20, y);
      g.bezierCurveTo(w * 0.25, y - 150, w * 0.4, y + 120, w * (0.55 + i * 0.05), y - 60);
      const [cx, cy] = [w * (0.55 + i * 0.05), y - 60 - 34];
      for (let a = 0; a < 5.4; a += 0.2) g.lineTo(cx + Math.cos(Math.PI / 2 - a) * (34 - a * 4.4), cy + Math.sin(Math.PI / 2 - a) * (34 - a * 4.4));
      g.stroke();
    });
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      g.arc((i * 97) % w, (i * 53) % h, 3 + (i % 4) * 2, 0, 7);
      g.fill();
    }
  });
  s.add('rematch', 1024, 96, (g, w, h) => {
    fill(g, '#f4f4f2', 0, 0, w, h);
    const mid = g.createLinearGradient(w * 0.24, 0, w * 0.76, 0);
    mid.addColorStop(0, '#2f7fd0');
    mid.addColorStop(0.5, '#6a3aa8');
    mid.addColorStop(1, '#d8327a');
    fill(g, mid, w * 0.24, 0, w * 0.52, h);
    for (const x of [0.03, 0.8]) type(g, 'RE:MATCH', `bold $ ${SANS}`, '#16181c', w * x, h * 0.3, w * 0.17, h * 0.4);
    type(g, 'BEER', `bold $ ${SANS}`, '#ffffff', w * 0.31, h * 0.32, w * 0.09, h * 0.36);
    type(g, 'SPORTS', `bold $ ${SANS}`, '#ffffff', w * 0.56, h * 0.32, w * 0.13, h * 0.36);
  });
  s.add('fly', 768, 288, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#0c2f78');
    wash.addColorStop(1, '#1f77c8');
    fill(g, wash, 0, 0, w, h);
    flyLinq(g, w, h);
  });
  s.add('fly-wide', 1024, 224, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, w, 0);
    wash.addColorStop(0, '#0a4a5a');
    wash.addColorStop(1, '#0d6a70');
    fill(g, wash, 0, 0, w, h);
    g.save();
    g.scale(0.5, 1);
    flyLinq(g, w, h, '#f4e6c8');
    g.restore();
    type(g, 'HIGH ROLLER', THIN, '#f4e6c8', w * 0.54, h * 0.32, w * 0.4, h * 0.3);
  });
  s.add('gate', 512, 160, (g, w, h) => {
    fill(g, '#17181c', 0, 0, w, h);
    linq(g, w * 0.26, h * 0.12, w * 0.48, '#ffffff');
    type(g, 'PROMENADE', `$ ${SANS}`, '#ffffff', w * 0.26, h * 0.68, w * 0.48, h * 0.15);
  });
  s.add('innout', 512, 86, (g, w, h) => {
    fill(g, '#f4f0e4', 0, 0, w, h);
    type(g, 'IN-N-OUT BURGER', `bold $ ${SANS}`, '#d8202c', w * 0.05, h * 0.2, w * 0.9, h * 0.6);
  });
  s.add('closed', 128, 56, (g, w, h) => {
    fill(g, '#f3efe4', 0, 0, w, h);
    fill(g, '#b3202a', 4, 4, w - 8, h - 8);
    type(g, 'CLOSED', `bold $ ${SANS}`, '#ffffff', 16, 17, w - 32, 22);
  });
  s.add('flag', 192, 104, (g, w, h) => {
    for (let i = 0; i < 13; i++) fill(g, i % 2 ? '#f6f2ea' : '#b3202c', 0, (i * h) / 13, w, h / 13 + 1);
    fill(g, '#26356e', 0, 0, w * 0.4, (h * 7) / 13);
    g.fillStyle = '#ffffff';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(7 + x * 12, 6 + y * 10, 4, 4);
  });
  const signs = s.paint(b);

  // painted at one and a half times the size, with people as tall as people are behind a pane of three and a half metres
  const r = new Sheet(2048, 1536);
  const people = new Sheet(2048, 1536);
  const spare = document.createElement('canvas').getContext('2d') as Ctx;
  const add = (name: string, kind: Interior, seed: number) => {
    r.add(name, 384, 384, (g, w, h) => {
      g.scale(1.5, 1.5);
      interiorPainter(kind, seed, () => {})(g, w / 1.5, h / 1.5);
    });
    // the same evening again, keeping only who is in it
    people.add(name, 384, 384, (g, w, h) => {
      g.scale(1.5, 1.5);
      interiorPainter(kind, seed, (_c, x, size) => person(g, x, (h / 1.5) * 0.985, 122 + (size - 1) * 24, TOPS[Math.round(x * 7 + size * 100) % TOPS.length]))(spare, w / 1.5, h / 1.5);
    });
  };
  const kinds: Exclude<Room, 'tap'>[] = ['bar', 'diner', 'candy', 'shop', 'cafe', 'bowl', 'ice', 'hats', 'pizza', 'sweets', 'pub', 'casino'];
  for (const [i, kind] of kinds.entries()) add(kind, kind, 91 + i * 17);
  add('upper', 'upper', 7);
  // Yard House: the long bar with its row of taps, screens over it, and people sitting at high tables
  r.add('tap', 384, 384, (g, w, h) => (g.scale(1.5, 1.5), tapRoom(g, w / 1.5, h / 1.5)));
  people.add('tap', 384, 384, (g, w, h) => (g.scale(1.5, 1.5), highTables(g, w / 1.5, h / 1.5)));
  // the rooms seen most often have a second evening, with other people in it
  for (const [i, kind] of SECOND.entries()) add(`${kind}2`, kind, 407 + i * 23);
  const rooms = r.paint(b);
  const folk = people.paint(b);

  const f = new Sheet(1024, 1024);
  for (const [i, k] of [0, 0.36, 0.72].entries()) f.add(`flowers${i}`, 170, 1024, (g, w, h) => flowers(g, w, h, k));
  f.add('linq', 170, 1024, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#d8262e');
    wash.addColorStop(0.5, '#e8488a');
    wash.addColorStop(1, '#5a2ac8');
    fill(g, wash, 0, 0, w, h);
    linq(g, w * 0.12, h * 0.05, w * 0.76, '#ffffff');
    upward(g, 'THE LINQ PROMENADE', `bold $ ${SANS}`, 'rgba(255,255,255,0.92)', w, h, 0.2, 0.96, 0.42);
  });
  f.add('roller', 170, 1024, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#0a1038');
    wash.addColorStop(0.6, '#38217a');
    wash.addColorStop(1, '#c84a96');
    fill(g, wash, 0, 0, w, h);
    wheel(g, w / 2, h * 0.2, w * 0.38, '#dff0ff');
    wheel(g, w / 2, h * 0.86, w * 0.6, 'rgba(255,220,245,0.5)');
    stacked(g, 'HIGH ROLLER', '#ffffff', w, h, 0.32, 0.78);
  });
  f.add('fly', 170, 1024, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#0d3f9a');
    wash.addColorStop(1, '#19a0d8');
    fill(g, wash, 0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++) (g.beginPath(), g.moveTo(0, h * (0.08 + i * 0.03)), g.lineTo(w, h * (0.2 + i * 0.05)), g.stroke());
    for (const [x, y] of [[0.3, 0.17], [0.7, 0.27]]) person(g, w * x, h * y + 88, 90, '#ff7a2a');
    stacked(g, 'FLY LINQ', '#ffffff', w, h, 0.42, 0.92);
  });
  const shows = f.paint(b);
  const show = ['flowers0', 'flowers1', 'flowers2', 'linq', 'roller', 'fly'].map((n) => f.spots[n]);
  return { signs, spot: s.spots, rooms, folk, room: r.spots as LinqArt['room'], shows, show };
}
