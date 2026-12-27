import * as THREE from 'three';
import { releaseAfterUpload } from './textureKeep';
import { themeClock } from './themedKit';

/*
 * The screens of a sportsbook: a dozen and a half shots of games that are never the same twice at once, painted into one picture while the room is built,
 * and one draw call for every panel in the room, flat or bent. The shader does the rest: each panel's camera pans, it cuts to its other shot after a while,
 * a ticker runs. Nothing is painted or sent to the card while the game runs.
 *
 *   const tv = new TvWall();
 *   tv.panel((u, v) => [x, y, z], 8, 'football', 'quarterback');     // u from left to right, v from the foot up, as somebody who watches it sees them
 *   tv.ticker((u, v) => [x, y, z], 40, 64);                          // 64 m long
 *   yield* tv.build(group);
 */
type Ctx = CanvasRenderingContext2D;
type V = readonly [number, number, number];
const [W, H] = [512, 256];
const [COLS, ROWS] = [4, 4];
const TICK = 64;
const [AW, AH] = [W * COLS, H * ROWS + TICK * 2];
const SHOTS = ['football', 'quarterback', 'hoops', 'dunk', 'race', 'tote', 'soccer', 'tennis', 'golf', 'odds', 'lines', 'hockey', 'baseball', 'promo', 'studio', 'nap'] as const;
export type Shot = (typeof SHOTS)[number];
/** Boards of figures and words stand still: a camera that pans over them is hard to read. */
const STILL = new Set<Shot>(['tote', 'odds', 'lines', 'promo']);

const HEAVY = "900 100px 'Arial Black', Arial, sans-serif";
const SANS = 'bold 100px Arial, sans-serif';
const MONO = "bold 100px 'Courier New', monospace";
const box = (g: Ctx, c: string, x: number, y: number, w: number, h: number): void => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const oval = (g: Ctx, c: string, x: number, y: number, a: number, b = a, turn = 0): void => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, turn, 0, Math.PI * 2);
  g.fill();
};
const line = (g: Ctx, c: string, w: number, ...p: number[]): void => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
  g.stroke();
};
const poly = (g: Ctx, c: string, ...p: number[]): void => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
  g.fill();
};
const say = (g: Ctx, s: string, x: number, y: number, px: number, c: string, font = SANS, align: CanvasTextAlign = 'center', wide = 1e4): void => {
  g.font = font.replace('100px', `${px}px`);
  g.fillStyle = c;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y, wide);
};
const sweep = (g: Ctx, a: string, b: string, y0: number, y1: number): void => {
  const s = g.createLinearGradient(0, y0, 0, y1);
  s.addColorStop(0, a);
  s.addColorStop(1, b);
  g.fillStyle = s;
  g.fillRect(0, y0, W, y1 - y0);
};
/** Somebody `h` tall, his feet at (x, y): `lean` and `reach` give him something to do. */
const somebody = (g: Ctx, x: number, y: number, h: number, shirt: string, pants: string, skin = '#c98f63', lean = 0, reach = 0): void => {
  const u = h / 8;
  oval(g, 'rgba(0,0,0,0.25)', x + u, y, u * 2, u * 0.5);
  line(g, pants, u * 1.1, x - u * 0.8, y - u * 0.4, x - u * 0.3 + lean * u, y - u * 3.6);
  line(g, pants, u * 1.1, x + u * 1.2, y - u * 0.4, x + u * 0.3 + lean * u, y - u * 3.6);
  line(g, shirt, u * 2.1, x + lean * u, y - u * 3.9, x + lean * u * 1.7, y - u * 5.8);
  line(g, skin, u * 0.75, x + lean * u * 1.7 + u, y - u * 5.9, x + lean * u * 1.7 + u * (2 + reach), y - u * (4.6 + reach * 2));
  line(g, skin, u * 0.75, x + lean * u * 1.7 - u, y - u * 5.9, x + lean * u * 1.7 - u * 1.9, y - u * 4.3);
  oval(g, skin, x + lean * u * 2, y - u * 7.3, u * 0.8, u * 0.95);
};
const crowd = (g: Ctx, y0: number, y1: number, seed: number, dark = '#1a1c28'): void => {
  box(g, dark, 0, y0, W, y1 - y0);
  const c = ['#8a5a4a', '#5a6a9a', '#a8a090', '#7a2a30', '#3a4a6a', '#c0a060', '#4a3a5a'];
  let s = seed;
  for (let y = y0 + 4; y < y1; y += 7) for (let x = (y % 2) * 3; x < W; x += 8) {
    s = (s * 16807) % 2147483647;
    if (s % 7 < 6) oval(g, c[s % 7], x + (s % 5), y + (s % 3), 3, 3.4);
  }
};
/** The bar of the score at the foot of a shot. */
const score = (g: Ctx, a: string, n: string, b: string, m: string, when: string, c1: string, c2: string): void => {
  const y = H - 42;
  box(g, '#0d1016', 40, y, 340, 26);
  box(g, c1, 40, y, 118, 26);
  box(g, c2, 194, y, 118, 26);
  say(g, a, 99, y + 14, 17, '#ffffff', SANS, 'center', 108);
  say(g, b, 253, y + 14, 17, '#ffffff', SANS, 'center', 108);
  say(g, n, 176, y + 14, 19, '#ffe27a', HEAVY, 'center', 34);
  say(g, m, 330, y + 14, 19, '#ffe27a', HEAVY, 'center', 34);
  say(g, when, 364, y + 14, 12, '#d8dde6', SANS, 'center', 34);
};
const board = (g: Ctx, title: string, rows: readonly (readonly [string, string, string, string])[], seed: number): void => {
  box(g, '#04100a', 0, 0, W, H);
  say(g, title, W / 2, 13, 17, '#ffffff', SANS);
  for (const [i, t] of ['SPREAD', 'TOTAL', 'MONEY'].entries()) say(g, t, 312 + i * 74, 31, 11, '#ffd23a', SANS);
  let s = seed;
  const n = rows.length;
  for (const [i, r] of rows.entries()) {
    const y = 48 + (i * (H - 58)) / n + 5;
    s = (s * 16807) % 2147483647;
    if (i % 2 === 0) box(g, '#0a2416', 4, y - 8, W - 8, ((H - 58) / n) * 2 - 3);
    say(g, `${101 + i + (seed % 5) * 40}`, 30, y, 14, '#ffd23a', MONO);
    say(g, r[0], 58, y, 14.5, '#4dff7c', MONO, 'left', 206);
    for (const [j, v] of r.slice(1).entries()) say(g, v, 312 + j * 74, y, 14.5, (s + j) % 5 ? '#4dff7c' : '#ffffff', MONO, 'center', 68);
  }
};

const PAINT: Record<Shot, (g: Ctx) => void> = {
  football(g) {
    crowd(g, 0, 62, 77);
    sweep(g, '#2c7a34', '#3f9a42', 62, H);
    for (let i = 0; i < 9; i++) if (i % 2) poly(g, 'rgba(255,255,255,0.05)', 40 + i * 54, 62, 94 + i * 54, 62, i * 72 - 60, H, i * 72 - 132, H);
    for (let i = 0; i < 9; i++) line(g, 'rgba(255,255,255,0.8)', 2, 60 + i * 52, 64, i * 76 - 90, H);
    for (const [i, t] of ['3 0', '4 0', '5 0', '4 0'].entries()) say(g, t, 108 + i * 98, 196, 22, 'rgba(255,255,255,0.8)', HEAVY);
    line(g, '#2f6aff', 3, 268, 64, 214, H);
    line(g, '#ffe14a', 3, 340, 64, 322, H);
    for (let i = 0; i < 11; i++) {
      const y = 92 + ((i * 47) % 116);
      somebody(g, 226 - ((i * 29) % 70), y + 14, 30 + y * 0.06, '#b51f2c', '#e8d9b0', '#8a5a3a', 0.6, 0.4);
      somebody(g, 270 + ((i * 37) % 92), y + 8, 30 + y * 0.06, '#f4f4f0', '#20386e', '#c98f63', -0.6, 0.3);
    }
    oval(g, '#7a3f1c', 330, 84, 7, 4, -0.5);
    score(g, 'ALLEY', '24', 'PORCH', '17', '4TH', '#8c1622', '#20386e');
  },
  quarterback(g) {
    crowd(g, 0, H, 91, '#141824');
    box(g, 'rgba(10,14,24,0.45)', 0, 0, W, H);
    poly(g, '#a81f2e', 110, H, 142, 168, 216, 142, 316, 142, 390, 168, 424, H);
    poly(g, '#e8d9b0', 142, 168, 216, 142, 232, 158, 152, 188);
    poly(g, '#e8d9b0', 390, 168, 316, 142, 300, 158, 380, 188);
    say(g, '9', 266, 222, 74, '#f6ecd2', HEAVY);
    box(g, '#a8744c', 238, 118, 56, 34);
    oval(g, '#8f1424', 262, 74, 64, 60);
    oval(g, '#c99468', 284, 92, 36, 34);
    box(g, '#8f1424', 226, 40, 40, 82);
    oval(g, '#201410', 288, 86, 5, 4);
    oval(g, '#201410', 308, 86, 4, 4);
    for (const y of [98, 110, 122]) line(g, '#e6e6ea', 5, 262, y, 322, y - 4);
    line(g, '#e6e6ea', 5, 318, 74, 326, 120);
    line(g, '#e6e6ea', 6, 262, 92, 262, 128);
    line(g, '#f6ecd2', 9, 222, 24, 262, 13, 302, 26);
    box(g, '#101420', 34, 188, 190, 40);
    box(g, '#c8a040', 34, 188, 6, 40);
    say(g, 'NO. 9 WHISKERS', 48, 201, 17, '#ffffff', SANS, 'left', 170);
    say(g, '311 YDS  3 TD  0 NAPS', 48, 219, 13, '#c8d0e0', SANS, 'left', 170);
  },
  hoops(g) {
    crowd(g, 0, 78, 13);
    box(g, '#c22a2a', 0, 74, W, 14);
    say(g, 'SIT  •  STAY  •  NO, THAT IS DOGS', W / 2, 82, 11, '#ffffff', SANS);
    sweep(g, '#c98a4c', '#e2ac6a', 88, H);
    for (let y = 92; y < H; y += 9) line(g, 'rgba(120,70,30,0.2)', 1, 0, y, W, y);
    poly(g, '#1f4f8f', 330, 104, 512, 104, 512, 200, 296, 200);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(316, 152, 30, 46, 0, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.ellipse(520, 152, 330, 96, 0, Math.PI * 0.62, Math.PI * 1.38);
    g.stroke();
    line(g, '#ffffff', 3, 60, 90, 0, H);
    box(g, '#e8ecf2', 462, 18, 8, 74);
    box(g, 'rgba(230,240,250,0.85)', 446, 6, 12, 62);
    line(g, '#ff6a2a', 5, 418, 60, 446, 60);
    for (let i = 0; i < 5; i++) {
      somebody(g, 160 + ((i * 83) % 280), 150 + ((i * 31) % 80), 62, '#f6c33a', '#f6c33a', '#7a4a2c', i % 2 ? 0.5 : -0.3, i === 2 ? 1.6 : 0.5);
      somebody(g, 210 + ((i * 71) % 260), 140 + ((i * 43) % 84), 60, '#3b2a78', '#3b2a78', '#a8714a', i % 2 ? -0.5 : 0.4, 0.8);
    }
    oval(g, '#e2752c', 352, 84, 7);
    score(g, 'STRAYS', '88', 'LAPS', '80', 'Q4', '#c89a1e', '#3b2a78');
  },
  dunk(g) {
    const s = g.createRadialGradient(300, 90, 20, 280, 120, 330);
    s.addColorStop(0, '#5a4a8a');
    s.addColorStop(1, '#120c22');
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) oval(g, `rgba(255,240,210,${0.1 + ((i * 7) % 5) * 0.07})`, (i * 97) % W, (i * 53) % 120, 2 + (i % 3));
    box(g, 'rgba(240,246,255,0.9)', 372, 14, 16, 116);
    line(g, '#ff5a22', 8, 300, 104, 372, 104);
    for (let i = 0; i < 6; i++) line(g, '#ffffff', 2, 302 + i * 13, 108, 312 + i * 8, 150);
    line(g, '#8a5636', 22, 214, 132, 276, 62, 302, 84);
    oval(g, '#e2752c', 306, 74, 23);
    line(g, '#7a3a14', 2, 284, 74, 328, 74);
    line(g, '#f6c33a', 58, 196, 158, 176, 204);
    line(g, '#8a5636', 20, 176, 142, 122, 170, 96, 146);
    line(g, '#f6c33a', 40, 180, 212, 214, 236);
    line(g, '#8a5636', 24, 214, 238, 252, 256);
    oval(g, '#8a5636', 214, 96, 20, 24);
    oval(g, '#1a1210', 210, 82, 20, 13);
    say(g, '23', 186, 176, 30, '#3b2a78', HEAVY);
    box(g, '#c22a2a', 30, 212, 212, 26);
    say(g, 'REPLAY  •  HE HAD FOUR LEGS', 136, 226, 13, '#ffffff', SANS, 'center', 204);
  },
  race(g) {
    sweep(g, '#8fc4ec', '#d6ebf6', 0, 70);
    for (let i = 0; i < 16; i++) oval(g, ['#2f6a38', '#3a7a40', '#28592f'][i % 3], i * 36, 72, 28, 22);
    sweep(g, '#4f9a46', '#3f8438', 78, 132);
    sweep(g, '#b08a5c', '#94703f', 132, H);
    for (const y of [130, 236]) {
      line(g, '#ffffff', 5, 0, y, W, y);
      for (let x = 8; x < W; x += 44) line(g, '#ffffff', 4, x, y, x + 3, y + 18);
    }
    const silk = ['#e03a3a', '#ffffff', '#2f5ad8', '#ffd23a', '#2fa04a', '#f07a2a', '#111111'];
    for (let i = 0; i < 7; i++) {
      const [x, y] = [50 + i * 62 + (i % 2) * 14, 166 + ((i * 41) % 56)];
      const c = ['#5a3218', '#2c1a10', '#8a5426', '#3f2414', '#a8a29a', '#6a3a1a', '#1c120c'][i];
      oval(g, c, x, y, 31, 12);
      line(g, c, 11, x + 24, y - 4, x + 44, y - 21, x + 58, y - 16);
      line(g, c, 5, x - 28, y - 6, x - 46, y + 1);
      for (const [a, d] of [[-24, -42], [-18, -6], [18, 44], [24, 30]]) line(g, c, 5, x + a, y + 6, x + (a + d) / 2, y + 16, x + d, y + 26);
      line(g, silk[i], 12, x - 2, y - 16, x + 15, y - 27);
      oval(g, silk[(i + 3) % 7], x + 23, y - 31, 7, 6);
      line(g, '#f0ece2', 6, x - 4, y - 9, x + 8, y - 4);
    }
    box(g, '#0d1016', 24, 14, 196, 40);
    say(g, 'RACE 7  •  6 FURLONGS', 122, 26, 14, '#ffe27a', SANS, 'center', 186);
    say(g, 'LEADER: LITTER OF TROUBLE', 122, 44, 12, '#ffffff', SANS, 'center', 186);
  },
  tote(g) {
    box(g, '#1c1040', 0, 0, W, H);
    box(g, '#3a2480', 0, 0, W, 34);
    say(g, 'RACE 7  •  WIN  PLACE  SHOW', W / 2, 18, 19, '#ffffff', HEAVY, 'center', 480);
    const cloth = ['#e03a3a', '#f4f4f4', '#2f5ad8', '#ffd23a', '#2fa04a', '#18181c', '#f07a2a', '#f29ac0'];
    const names = ['LITTER OF TROUBLE', 'NINE LIVES LEFT', 'HOUSE PANTHER', 'TUNA TUESDAY', 'SECOND BREAKFAST', 'CLOSED DOOR', 'THREE A.M. ZOOMIES', 'WHO MOVED MY BOX'];
    for (let i = 0; i < 8; i++) {
      const y = 50 + i * 26;
      if (i % 2) box(g, 'rgba(255,255,255,0.06)', 0, y - 12, W, 25);
      box(g, cloth[i], 16, y - 10, 30, 20);
      say(g, `${i + 1}`, 31, y + 1, 17, i === 1 || i === 3 || i === 7 ? '#111111' : '#ffffff', HEAVY);
      say(g, names[i], 58, y, 16, '#ffffff', SANS, 'left', 214);
      for (const [j, v] of [[0, 3.2 + ((i * 37) % 23) * 1.4], [1, 2.4 + ((i * 29) % 17) * 0.7], [2, 2.2 + ((i * 11) % 13) * 0.4]] as const) say(g, v.toFixed(2), 316 + j * 76, y, 17, j ? '#b9e4ff' : '#ffe27a', MONO);
    }
  },
  soccer(g) {
    for (let i = 0; i < 9; i++) box(g, i % 2 ? '#2f8a3a' : '#38983f', i * 58, 0, 58, H);
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 3;
    g.strokeRect(14, 14, W - 28, H - 28);
    g.strokeRect(14, 62, 76, 132);
    g.strokeRect(W - 90, 62, 76, 132);
    line(g, 'rgba(255,255,255,0.9)', 3, W / 2, 14, W / 2, H - 14);
    g.beginPath();
    g.arc(W / 2, H / 2, 42, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 11; i++) {
      for (const [x, y, c] of [[60 + ((i * 97) % 380), 34 + ((i * 59) % 186), '#f4f4f4'], [90 + ((i * 71) % 370), 30 + ((i * 83) % 190), '#d8342a']] as const) {
        oval(g, 'rgba(0,0,0,0.3)', x + 5, y + 6, 7, 4);
        oval(g, c, x, y, 7, 7);
        oval(g, '#6a4630', x, y - 1, 3.4);
      }
    }
    oval(g, '#ffffff', 300, 104, 3.6);
    score(g, 'REAL NAPS', '2', 'INTER MEW', '1', '88', '#3a3f4a', '#b8241c');
  },
  tennis(g) {
    crowd(g, 0, 56, 31);
    box(g, '#1c3f7a', 0, 52, W, 18);
    say(g, 'THE STRING OPEN', W / 2, 61, 13, '#ffffff', SANS);
    sweep(g, '#2f7f6a', '#2a7460', 70, H);
    poly(g, '#2a5fb0', 150, 78, 362, 78, 468, 236, 44, 236);
    for (const p of [[150, 78, 362, 78], [44, 236, 468, 236], [150, 78, 44, 236], [362, 78, 468, 236], [176, 78, 96, 236], [336, 78, 416, 236], [140, 108, 372, 108], [92, 186, 420, 186], [256, 108, 256, 186]]) line(g, '#ffffff', 2.4, ...p);
    box(g, 'rgba(20,24,30,0.55)', 112, 126, 288, 16);
    line(g, '#ffffff', 4, 112, 126, 400, 126);
    somebody(g, 236, 98, 42, '#ffffff', '#ffffff', '#c98f63', 0.3, 1.2);
    somebody(g, 300, 226, 66, '#f29a3a', '#ffffff', '#8a5a3a', -0.4, 1.5);
    line(g, '#d8d8d8', 3, 324, 172, 336, 156);
    oval(g, '#e6ff4a', 270, 116, 4);
    score(g, 'BALL', '6', 'STRING', '4', '40', '#24406e', '#8a4a1c');
  },
  golf(g) {
    sweep(g, '#8ec6ee', '#e4f1f8', 0, 104);
    for (let i = 0; i < 14; i++) oval(g, ['#2c6636', '#357842', '#24532c'][i % 3], i * 42 - 6, 100 - (i % 4) * 7, 34, 32);
    sweep(g, '#5cae4c', '#4a9a3e', 112, H);
    oval(g, '#7cc862', 352, 186, 150, 34);
    oval(g, '#e6d6a4', 170, 210, 62, 13);
    line(g, '#ffffff', 3, 392, 190, 392, 78);
    poly(g, '#e03a3a', 392, 78, 430, 90, 392, 102);
    oval(g, '#1c3a1c', 392, 190, 7, 3);
    somebody(g, 118, 240, 136, '#f4f4f4', '#26365a', '#c98f63', 0.4, 0.2);
    line(g, '#d8dbe0', 4, 164, 158, 208, 232);
    oval(g, '#e03a3a', 130, 108, 20, 8);
    oval(g, '#ffffff', 222, 232, 4);
    box(g, '#0d1016', 270, 214, 214, 26);
    say(g, 'T. GRASSEATER  −11  THRU 14', 377, 228, 13, '#ffffff', SANS, 'center', 204);
  },
  odds(g) {
    board(g, 'PRO FOOTBALL  •  SUNDAY', [['ALLEY CATS', '−3½', '47', '−165'], ['PORCH HOUNDS', '+3½', 'OV 47', '+145'], ['BOBCATS', '−7', '44½', '−310'], ['LAWN GNOMES', '+7', 'OV 44½', '+255'], ['TABBIES', 'PK', '51', '−110'], ['TOMS', 'PK', 'OV 51', '−110'], ['MOUSERS', '−1', '39½', '−118'], ['CHEESE', '+1', 'OV 39½', '−102'], ['VACUUMS', '−13', '42', '−800'], ['CALM CATS', '+13', 'OV 42', '+550']], 7);
  },
  lines(g) {
    board(g, 'COLLEGE HOOPS  •  TONIGHT', [['ST. SCRATCH', '−9', '151', '−420'], ['UPPER SHELF', '+9', 'OV 151', '+330'], ['COLD FLOOR ST.', '−2½', '138', '−140'], ['WARM LAPTOP', '+2½', 'OV 138', '+120'], ['A & MEOW', '−5', '144½', '−210'], ['NORTH COUCH', '+5', 'OV 144½', '+175'], ['TECH SUPPORT', '−6½', '133', '−260'], ['CORD CHEWERS', '+6½', 'OV 133', '+215'], ['SUNBEAM U.', '−1½', '129', '−125'], ['EMPTY BOWL', '+1½', 'OV 129', '+105']], 11);
  },
  hockey(g) {
    crowd(g, 0, 58, 57);
    box(g, '#f2f4f8', 0, 58, W, 24);
    box(g, '#ffd23a', 0, 80, W, 5);
    for (const [i, t] of ['TUNA', 'YARN', 'NIP', 'TUNA'].entries()) say(g, t, 64 + i * 128, 70, 15, ['#c22a2a', '#2f5ad8', '#2fa04a', '#c22a2a'][i], HEAVY);
    sweep(g, '#e6eff6', '#f6fafc', 85, H);
    line(g, '#d8342a', 7, 250, 86, 206, H);
    line(g, '#2f5ad8', 8, 112, 86, 34, H);
    line(g, '#2f5ad8', 8, 390, 86, 392, H);
    g.strokeStyle = '#d8342a';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(306, 188, 78, 32, 0, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 5; i++) {
      const [x, y] = [90 + ((i * 87) % 340), 146 + ((i * 47) % 84)];
      somebody(g, x, y, 54, '#c8a040', '#2c2f36', '#e8e8e8', 1, 0.2);
      line(g, '#7a4a22', 3, x + 22, y - 30, x + 40, y);
      somebody(g, x + 46, y - 14, 52, '#1f5a4a', '#17332c', '#e8e8e8', -0.9, 0.2);
      line(g, '#7a4a22', 3, x + 34, y - 40, x + 16, y - 10);
    }
    oval(g, '#101010', 262, 196, 7, 3);
    score(g, 'KNIGHT CATS', '3', 'THAW', '2', 'OT', '#8a6a1c', '#1f5a4a');
  },
  baseball(g) {
    crowd(g, 0, 46, 5);
    box(g, '#1f4a30', 0, 44, W, 20);
    sweep(g, '#3f9a42', '#378a3c', 64, H);
    poly(g, '#b8794a', 256, 92, 470, 186, 256, H + 20, 42, 186);
    poly(g, '#3f9a42', 256, 112, 412, 184, 256, 240, 100, 184);
    oval(g, '#b8794a', 256, 170, 34, 12);
    for (const [x, y] of [[256, 100], [444, 186], [68, 186]]) poly(g, '#ffffff', x, y - 5, x + 9, y, x, y + 5, x - 9, y);
    somebody(g, 256, 172, 50, '#f4f4f4', '#f4f4f4', '#a8714a', 0.8, 1.4);
    for (const [x, y] of [[150, 128], [362, 128], [230, 84], [110, 88], [404, 84]]) somebody(g, x, y, 28, '#f4f4f4', '#f4f4f4', '#8a5a3a');
    somebody(g, 330, 238, 74, '#22365e', '#c8ccd4', '#c98f63', -0.4, -0.4);
    line(g, '#c8a06a', 6, 352, 188, 372, 146);
    score(g, 'CATCHERS', '5', 'FETCHERS', '4', '▲9', '#3a4a5a', '#22365e');
  },
  promo(g) {
    const s = g.createLinearGradient(0, 0, W, H);
    s.addColorStop(0, '#0a0c12');
    s.addColorStop(1, '#2a1c0a');
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) line(g, 'rgba(226,178,80,0.16)', 5, W / 2, 128, W / 2 + Math.cos(i * 0.2618) * 420, 128 + Math.sin(i * 0.2618) * 420);
    say(g, 'NOW SEATING', W / 2, 58, 24, '#ffffff', SANS);
    say(g, 'EVERYBODY', W / 2, 114, 66, '#e2b250', HEAVY, 'center', 470);
    say(g, 'CATS SIT WHERE THEY LIKE', W / 2, 168, 23, '#ffffff', SANS);
    say(g, 'Bet with your head, not over it. 1-800-GAMBLER', W / 2, 222, 15, '#c8b890', SANS);
  },
  studio(g) {
    sweep(g, '#122a5a', '#0a1430', 0, H);
    for (let i = 0; i < 7; i++) poly(g, 'rgba(90,150,255,0.13)', i * 90 - 60, 0, i * 90, 0, i * 90 - 70, H, i * 90 - 130, H);
    box(g, '#1f4aa0', 150, 18, 212, 100);
    say(g, 'THE LINE', W / 2, 50, 34, '#ffffff', HEAVY);
    say(g, 'AND WHO CROSSED IT', W / 2, 86, 16, '#ffd23a', SANS);
    for (const [x, suit, skin, hair] of [[150, '#2c3444', '#c98f63', '#3a2414'], [262, '#7a2434', '#8a5a3a', '#15100c'], [372, '#3a4a3a', '#d8a47a', '#b0a89c']] as const) {
      poly(g, suit, x - 46, 200, x - 34, 150, x + 34, 150, x + 46, 200);
      poly(g, '#ffffff', x - 9, 150, x + 9, 150, x, 176);
      line(g, '#c22a2a', 5, x, 152, x, 180);
      oval(g, skin, x, 122, 20, 25);
      oval(g, hair, x, 104, 21, 12);
      oval(g, '#1a1210', x - 7, 122, 2.4);
      oval(g, '#1a1210', x + 7, 122, 2.4);
    }
    poly(g, '#d8dde6', 60, 194, 452, 194, 476, H, 36, H);
    box(g, '#c22a2a', 60, 194, 392, 8);
    box(g, '#0d1016', 40, 212, 432, 26);
    say(g, '“HE LANDS ON HIS FEET. EVERY TIME. I LOOKED IT UP.”', 256, 226, 14, '#ffffff', SANS, 'center', 420);
  },
  nap(g) {
    const s = g.createLinearGradient(0, 0, W, 0);
    s.addColorStop(0, '#e8b25a');
    s.addColorStop(1, '#8a4a5a');
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    poly(g, 'rgba(255,244,200,0.35)', 0, 0, 220, 0, 400, H, 60, H);
    box(g, '#6a3a4a', 0, 190, W, 66);
    oval(g, '#7a4456', 256, 196, 250, 26);
    // a cat asleep in a ring, grey stripes
    oval(g, '#8d8f96', 262, 160, 104, 46);
    for (let i = 0; i < 7; i++) line(g, '#5c5e66', 7, 220 + i * 22, 120 + Math.abs(i - 3) * 3, 226 + i * 22, 142 + Math.abs(i - 3) * 2);
    oval(g, '#96989f', 178, 164, 41, 34);
    poly(g, '#96989f', 146, 146, 144, 112, 170, 134);
    poly(g, '#96989f', 184, 134, 208, 112, 210, 146);
    poly(g, '#d8a0a0', 151, 140, 150, 121, 165, 134);
    line(g, '#33343a', 3, 156, 164, 163, 168, 170, 164);
    line(g, '#33343a', 3, 186, 164, 193, 168, 200, 164);
    oval(g, '#d88a8a', 178, 176, 4, 3);
    line(g, '#787a82', 18, 356, 170, 330, 202, 240, 206, 206, 198);
    say(g, 'z', 232, 106, 26, '#ffffff', HEAVY);
    say(g, 'Z', 254, 78, 36, '#ffffff', HEAVY);
    say(g, 'Z', 288, 42, 48, '#ffffff', HEAVY);
    box(g, '#c22a2a', 330, 20, 56, 24);
    say(g, 'LIVE', 358, 33, 16, '#ffffff', HEAVY);
    box(g, '#0d1016', 40, 216, 330, 24);
    say(g, 'SLEEP FINALS  •  HOUR 14  •  STILL HIS TO LOSE', 205, 229, 13, '#ffffff', SANS, 'center', 316);
  },
};
const TICKERS = [
  [['#ffd23a', 'FINAL'], ['#ffffff', 'ALLEY 24  PORCH 17'], ['#ff5ad0', '•'], ['#ffd23a', 'OT'], ['#ffffff', 'KNIGHT CATS 3  THAW 2'], ['#ff5ad0', '•'], ['#ffd23a', 'RACE 7'], ['#ffffff', '1 LITTER OF TROUBLE  4 TUNA TUESDAY  6 CLOSED DOOR'], ['#ff5ad0', '•']],
  [['#ff7ad8', 'BET WITH YOUR HEAD, NOT OVER IT'], ['#ffd23a', '•'], ['#ff7ad8', 'MOBILE SIGN-UP AT WINDOW 3, BRING A THUMB'], ['#ffd23a', '•'], ['#ff7ad8', 'NO SCRATCHING THE LEATHER'], ['#ffd23a', '•']],
] as const;

function paintTicker(g: Ctx, i: number): void {
  const y = H * ROWS + i * TICK;
  box(g, '#05060a', 0, y, AW, TICK);
  const all = TICKERS[i];
  const font = "900 40px 'Arial Black', Arial, sans-serif";
  g.font = font;
  const gap = 26;
  const long = all.reduce((a, [, t]) => a + g.measureText(t).width + gap, 0);
  g.save();
  g.translate(0, y);
  g.scale(AW / long, 1);
  let x = gap / 2;
  for (const [c, t] of all) {
    g.fillStyle = c;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(t, x, TICK / 2 + 2);
    x += g.measureText(t).width + gap;
  }
  g.restore();
}
function paintShot(g: Ctx, i: number): void {
  g.save();
  g.translate((i % COLS) * W, Math.floor(i / COLS) * H);
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  PAINT[SHOTS[i]](g);
  g.restore();
}

let made: { map: THREE.CanvasTexture; mat: THREE.MeshBasicMaterial } | null = null;
function* picture(): Generator<string, THREE.MeshBasicMaterial> {
  if (made) return made.mat;
  const canvas = document.createElement('canvas');
  canvas.width = AW;
  canvas.height = AH;
  const g = canvas.getContext('2d')!;
  for (let i = 0; i < SHOTS.length; i++) {
    paintShot(g, i);
    yield `shot ${SHOTS[i]}`;
  }
  for (const i of [0, 1]) paintTicker(g, i);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  releaseAfterUpload(t, (cv) => {
    const again = cv.getContext('2d')!;
    for (let i = 0; i < SHOTS.length; i++) paintShot(again, i);
    for (const i of [0, 1]) paintTicker(again, i);
  }, 'tvWall');
  const mat = new THREE.MeshBasicMaterial({ map: t });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tvClock = themeClock;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 tvA;\nattribute vec4 tvB;\nattribute vec4 tvK;\nuniform float tvClock;\nvarying vec2 vTv;\nflat varying vec4 vTvBox;\nflat varying vec4 vTvDo;')
      // tvK: seconds ahead, seconds a shot stays, how far its camera pans, lengths of the ticker a second
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTv = uv;\n{ float n = floor((tvClock + tvK.x) / tvK.y); vTvBox = mod(n, 2.0) < 0.5 ? tvA : tvB; vTvDo = vec4(tvK.x, tvK.z, tvK.w, n); }');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float tvClock;\nvarying vec2 vTv;\nflat varying vec4 vTvBox;\nflat varying vec4 vTvDo;')
      .replace('#include <map_fragment>', `{
  vec2 dx = dFdx(vTv) * vTvBox.zw;
  vec2 dy = dFdy(vTv) * vTvBox.zw;
  vec2 at = vTv;
  if (vTvDo.z > 0.0) at.x = fract(vTv.x + tvClock * vTvDo.z);
  else {
    float pan = vTvDo.y;
    float t = tvClock * 0.45 + vTvDo.x + vTvDo.w * 2.1;
    at = 0.5 + (vTv - 0.5) * (1.0 - 2.0 * pan) + pan * 0.94 * vec2(sin(t), sin(t * 0.63 + 1.0) * 0.6);
  }
  diffuseColor.rgb *= textureGrad(map, vTvBox.xy + at * vTvBox.zw, dx, dy).rgb * 0.9;
}`);
  };
  mat.customProgramCacheKey = () => 'tv-wall';
  made = { map: t, mat };
  return mat;
}

const rect = (x: number, y: number, w: number, h: number): number[] => [x / AW, 1 - (y + h) / AH, w / AW, h / AH];
const boxOf = (s: Shot): number[] => {
  const i = SHOTS.indexOf(s);
  return rect((i % COLS) * W + 1, Math.floor(i / COLS) * H + 1, W - 2, H - 2);
};

export class TvWall {
  private readonly p: number[] = [];
  private readonly uv: number[] = [];
  private readonly a: number[] = [];
  private readonly b: number[] = [];
  private readonly k: number[] = [];
  private n = 0;

  private sheet(at: (u: number, v: number) => V, segs: number, a: number[], b: number[], k: number[], u1 = 1): void {
    for (let i = 0; i < segs; i++) {
      const [u, w] = [i / segs, (i + 1) / segs];
      for (const [s, t] of [[u, 0], [w, 0], [w, 1], [u, 0], [w, 1], [u, 1]]) {
        this.p.push(...at(s, t));
        this.uv.push(s * u1, t);
        this.a.push(...a);
        this.b.push(...b);
        this.k.push(...k);
      }
    }
  }
  /** One screen: `u` runs from its left to its right and `v` up, for whoever watches it. It cuts to `then` and back. */
  panel(at: (u: number, v: number) => V, segs: number, shot: Shot, then: Shot = shot): this {
    const i = this.n++;
    this.sheet(at, segs, boxOf(shot), boxOf(then), [i * 3.7, 8 + (i % 4) * 2.5, STILL.has(shot) || STILL.has(then) ? 0 : 0.045, 0]);
    return this;
  }
  /** A flat screen centred at (x, y, z) that looks along `ry` (0 is +z). */
  flat(x: number, y: number, z: number, ry: number, w: number, h: number, shot: Shot, then?: Shot): this {
    return this.panel((u, v) => [x + Math.cos(ry) * (u - 0.5) * w, y + (v - 0.5) * h, z - Math.sin(ry) * (u - 0.5) * w], 1, shot, then);
  }
  /** A line of running words, `metres` long and `high` tall. */
  ticker(at: (u: number, v: number) => V, segs: number, metres: number, high: number, row: 0 | 1): this {
    const r = rect(1, H * ROWS + row * TICK + 1, AW - 2, TICK - 2);
    const one = high * 26; // metres of one whole line of it
    this.sheet(at, segs, r, r, [0, 1e6, 0, 1.6 / one], metres / one);
    return this;
  }
  *build(group: THREE.Object3D): Generator<string> {
    const mat = yield* picture();
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', this.p, 3], ['uv', this.uv, 2], ['tvA', this.a, 4], ['tvB', this.b, 4], ['tvK', this.k, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.name = 'tv-wall';
    m.matrixAutoUpdate = false;
    group.add(m);
    yield 'screens';
  }
}
