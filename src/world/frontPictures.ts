// The pictures at street level on the Boulevard (streetFront.ts lays them on the walls): shop windows, doors, show posters, shutters, blinds. Twenty-two bays
// of 5 by 3.5 metres, the awnings, and a name board for every shop. Painted here, from nothing. The shows on the posters are the game's own.
import { CLOTH, Pen, ROOMS, both, figure, grain, hash, mix, room, shine } from './wallPictures.ts';
import type { Bay, Paint2D } from './wallPictures.ts';

export const FRONT_W = 2048;
const COLS = 5;
const CELL_W = 409;
const CELL_H = 288;
/** The bays: 0..3 a shop's lit window (12..15 the same kind of shop with other things in it), 4 its open door; the rest are for walls with no shop. */
export const CELL = { display: 0, cafe: 1, gifts: 2, fashion: 3, doors: 4, shutter: 5, poster: 6, grille: 7, blinds: 8, steel: 9, lobby: 10, panel: 11 } as const;
/** Added to a window's cell: the second kind of window. */
export const OTHER_WINDOW = 12;
/** The pairs of posters. */
export const POSTERS: readonly number[] = [CELL.poster, 16, 17, 18, 19, 20];
const BLINDS_2 = 21;
export const BLINDS: readonly number[] = [CELL.blinds, BLINDS_2];
const CELLS = 22;
const BAY_W = 5;
const BAY_H = 3.5;
const AWNING_Y = Math.ceil(CELLS / COLS) * CELL_H;
const SIGN_Y = AWNING_Y + 64;
const SIGNS = 8;
export const frontHeight = (signs: number): number => SIGN_Y + Math.ceil(signs / SIGNS) * 64;

type Box = [number, number, number, number];
/** Pixels [x, y, w, h] from the picture's top left. */
export const cellBox = (cell: number): Box => [(cell % COLS) * CELL_W, Math.floor(cell / COLS) * CELL_H, CELL_W, CELL_H];
export const signBox = (i: number): Box => [(i % SIGNS) * 256, SIGN_Y + Math.floor(i / SIGNS) * 64, 256, 64];
export const awningBox = (i: number): Box => [i * 256, AWNING_Y, 256, 64];

type Two = readonly [Pen, Pen];
const STONE = '#c9bfae';
/** The wall round a window or a poster: courses of stone, a plinth, a moulding at the head. */
function wall([d]: Two, tone: string): void {
  d.rect(0, 0, BAY_W, BAY_H, tone);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
    const v = hash(r, c, tone.charCodeAt(2));
    d.rect(c + (r % 2 ? 0 : 0.5) - 0.5 + 0.01, 0.42 + r * 0.5 + 0.01, 0.98, 0.48, v < 0.5 ? mix(tone, '#ffffff', v * 0.22) : mix(tone, '#4a4034', (v - 0.5) * 0.2));
  }
  d.fade(0, 0, BAY_W, 0.4, mix(tone, '#3a332a', 0.5), mix(tone, '#3a332a', 0.3));
  d.rect(0, 0.4, BAY_W, 0.05, mix(tone, '#ffffff', 0.35));
  d.rect(0, 3.32, BAY_W, 0.18, mix(tone, '#ffffff', 0.4));
  d.rect(0, 3.27, BAY_W, 0.05, mix(tone, '#3a332a', 0.45));
}

// ---------------------------------------------------------------- shop windows

/** Handbags and shoes on lit steps. */
const bags = (b: Bay): void => {
  room(b, '#e2d6cc', '#9a8878');
  for (let r = 0; r < 3; r++) {
    both(b, 0.12, (p, c) => { p.rect(b.x + 0.15, b.y + 0.4 + r * 0.64, b.w - 0.3, 0.05, c('#fff4dc')); p.rect(b.x + 0.15, b.y + 0.34 + r * 0.64, b.w - 0.3, 0.06, c('#a08a70')); });
    for (let i = 0; i < 5; i++) {
      const [x, y, k] = [b.x + 0.46 + i * 0.6, b.y + 0.45 + r * 0.64, c0(i * 4 + r * 3)];
      both(b, 0.12, (p, c) => {
        if ((i + r) % 2) {
          p.poly([[x - 0.17, y], [x + 0.17, y], [x + 0.13, y + 0.25], [x - 0.13, y + 0.25]], c(k));
          for (const s of [-0.09, 0.07]) p.rect(x + s, y + 0.25, 0.02, 0.13, c(k));
          p.rect(x - 0.08, y + 0.37, 0.16, 0.02, c(k));
          p.rect(x - 0.03, y + 0.13, 0.06, 0.05, c('#e8c860'));
        } else {
          p.poly([[x - 0.2, y + 0.02], [x + 0.16, y + 0.02], [x + 0.17, y + 0.2], [x + 0.1, y + 0.2], [x - 0.06, y + 0.09], [x - 0.2, y + 0.07]], c(k));
          p.rect(x + 0.12, y, 0.03, 0.12, c('#2a2622'));
        }
      });
    }
  }
};
const c0 = (i: number): string => CLOTH[i % CLOTH.length];
/** Cakes in a case, the menu over it, somebody at the machine. */
const bakery = (b: Bay): void => {
  room(b, '#5a7a74', '#4a3a2c');
  for (let i = 0; i < 3; i++) both(b, 0.12, (p, c) => {
    p.rect(b.x + 0.2 + i * 1.0, b.y + 1.62, 0.88, 0.5, c('#1e1b18'));
    p.text(['COFFEE', 'PASTRY', 'ICED'][i], b.x + 0.64 + i, b.y + 2.02, 0.12, 0.7, c('#ffd98a'));
    for (let r = 0; r < 3; r++) { p.rect(b.x + 0.28 + i, b.y + 1.86 - r * 0.09, 0.3 + hash(i, r, 7) * 0.16, 0.03, c('#e8e0d0')); p.rect(b.x + 0.92 + i, b.y + 1.86 - r * 0.09, 0.1, 0.03, c('#e8e0d0')); }
  });
  both(b, 0.15, (p, c) => { figure(p, b.x + 2.5, b.y, 1.62, c('#2f3a36'), c('#26262a'), c('#c99a78'), c('#3a2418'), 0.3); p.rect(b.x + 1.55, b.y + 0.92, 0.55, 0.42, c('#c8ccce')); p.rect(b.x + 1.62, b.y + 1.0, 0.4, 0.12, c('#3a3f44')); });
  both(b, 0.12, (p, c) => { p.rect(b.x, b.y, b.w, 0.92, c('#6a4a30')); p.rect(b.x, b.y + 0.9, b.w, 0.06, c('#d8c8a8')); p.rect(b.x + 0.15, b.y + 0.2, b.w - 0.3, 0.64, c('#fff0cc')); });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) both(b, 0.08, (p, c) => {
    const [x, y] = [b.x + 0.32 + i * 0.24, b.y + 0.24 + r * 0.32];
    p.rect(x - 0.1, y, 0.2, 0.02, c('#ffffff'));
    p.dot(x, y + 0.08, 0.085, 0.06, c(['#d89a4a', '#8a4a2a', '#e8a8b0', '#f0dca8', '#a83a3a'][(i + r * 2) % 5]));
    if (i % 3 === 0) p.dot(x, y + 0.14, 0.03, 0.03, c('#c02a2a'));
  });
};
/** Mugs, globes, dice and a neon sign. */
const trinkets = (b: Bay): void => {
  room(b, '#3f5a7a', '#5a4a38');
  for (let r = 0; r < 4; r++) {
    both(b, 0.15, (p, c) => p.rect(b.x + 0.1, b.y + 0.14 + r * 0.44, b.w - 0.2, 0.035, c('#d8c49a')));
    for (let i = 0; i < 11; i++) {
      const [x, y, k] = [b.x + 0.26 + i * 0.28, b.y + 0.175 + r * 0.44, c0(i * 3 + r * 7)];
      both(b, 0.1, (p, c) => {
        if (r % 4 === 0) { p.rect(x - 0.08, y, 0.16, 0.19, c(k)); p.rect(x + 0.08, y + 0.05, 0.04, 0.09, c(k)); p.rect(x - 0.05, y + 0.07, 0.1, 0.05, c('#ffffff')); }
        else if (r % 4 === 1) { p.rect(x - 0.08, y, 0.16, 0.06, c('#4a3020')); p.dot(x, y + 0.15, 0.1, 0.1, c('#bcd8ea')); p.rect(x - 0.03, y + 0.08, 0.06, 0.11, c(k)); }
        else if (r % 4 === 2) { p.rect(x - 0.09, y, 0.18, 0.18, c(i % 2 ? '#c02a2a' : '#f4f2ea')); for (const [u, v] of [[-0.045, 0.045], [0.045, 0.135], [0, 0.09]]) p.dot(x + u, y + v, 0.018, 0.018, c(i % 2 ? '#ffffff' : '#1c1c1c')); }
        else { p.dot(x, y + 0.1, 0.09, 0.1, c(k)); p.dot(x, y + 0.24, 0.07, 0.07, c(k)); for (const s of [-0.05, 0.05]) p.dot(x + s, y + 0.3, 0.03, 0.03, c(k)); }
      });
    }
  }
  both(b, 0, (p) => { p.text('VEGAS', b.x + b.w / 2, b.y + 2.08, 0.3, 2.2, '#ff5a8a'); p.rect(b.x + 0.7, b.y + 1.91, b.w - 1.4, 0.025, '#5ae0ff'); });
};
/** Boxes and bottles on stands, and what they cost. */
const boxes = (b: Bay): void => {
  room(b, '#d8d8d4', '#8a8680');
  for (let i = 0; i < 4; i++) {
    const x = b.x + 0.46 + i * 0.79;
    const tall = [0.55, 0.85, 0.7, 0.45][i];
    both(b, 0.12, (p, c) => { p.rect(x - 0.32, b.y, 0.64, tall, c('#f4f0e8')); p.rect(x - 0.32, b.y + tall - 0.03, 0.64, 0.03, c('#b8a888')); p.rect(x - 0.13, b.y + tall - 0.24, 0.26, 0.14, c('#c02a2a')); p.text(['$19', '$45', '$30', '$12'][i], x, b.y + tall - 0.17, 0.11, 0.22, c('#ffffff')); });
    for (let k = 0; k < 3; k++) both(b, 0.1, (p, c) => { const [w, h] = [0.15, 0.2 + hash(i, k, 9) * 0.28]; p.rect(x - 0.27 + k * 0.19, b.y + tall, w, h, c(c0(i * 5 + k * 3))); p.rect(x - 0.25 + k * 0.19, b.y + tall + h * 0.45, w - 0.04, h * 0.2, c('#f8f4ea')); if (k === 1) p.rect(x - 0.27 + k * 0.19 + 0.045, b.y + tall + h, 0.06, 0.06, c('#d8b850')); });
  }
  both(b, 0.05, (p, c) => { p.rect(b.x + 0.75, b.y + 1.62, b.w - 1.5, 0.42, c('#c02a2a')); p.text('NEW IN', b.x + b.w / 2, b.y + 1.83, 0.28, 1.6, c('#ffffff')); });
};

function shopWindow(t: Two, show: (b: Bay) => void, seed: number, frame: string): void {
  wall(t, STONE);
  const [d, l] = t;
  const S = 1.15; // the rooms are drawn for a window of 3.28 by 2.28
  const [x, y, w, h] = [(BAY_W - 3.28 * S) / 2, 0.52, 3.28 * S, 2.28 * S];
  d.rect(x - 0.14, y - 0.1, w + 0.28, h + 0.22, frame);
  d.rect(x - 0.22, y - 0.16, w + 0.44, 0.09, mix(STONE, '#ffffff', 0.5));
  const [rd, rl] = t.map((p) => new Pen(p.g, p.sx * S, p.sy * S, p.x0 + x * p.sx, p.foot - y * p.sy));
  const b: Bay = { d: rd, l: rl, x: 0, y: 0, w: 3.28, h: 2.28, seed };
  rd.inside(0, 0, b.w, b.h, () => rl.inside(0, 0, b.w, b.h, () => show(b)));
  shine(d, x, y, w, h, 0.75);
  for (const p of t) for (const f of [1 / 3, 2 / 3]) p.rect(x + w * f - 0.025, y, 0.05, h, p === l ? '#000' : frame);
}

function doors(t: Two): void {
  wall(t, STONE);
  const [d, l] = t;
  d.rect(0.7, 0, 3.6, 3.12, '#2f3338');
  // the shop behind the glass, side to side
  for (const [p, k] of [[d, 0.4], [l, 0]] as const) {
    const c = (q: string): string => mix(q, '#33404a', k);
    p.fade(0.78, 0.04, 3.44, 2.98, c('#6a5236'), c('#d8b478'));
    for (let i = 0; i < 4; i++) p.rect(1.0 + i * 0.85, 2.72, 0.5, 0.05, '#fff6df');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 20; i++) p.rect(0.86 + i * 0.166, 0.9 + r * 0.42, 0.12, 0.14 + hash(i, r, 5) * 0.16, c(c0(Math.floor(hash(r, i, 6) * 10))));
    p.poly([[1.5, 0.04], [3.5, 0.04], [2.9, 0.8], [2.1, 0.8]], c('#8a3030'));
  }
  shine(d, 0.78, 0.04, 3.44, 2.98, 0.7);
  for (const p of t) {
    const frame = p === l ? '#000' : '#8f9499';
    for (const x of [1.48, 2.46, 3.44]) p.rect(x, 0, 0.08, 2.5, frame);
    p.rect(0.78, 2.42, 3.44, 0.08, frame);
    p.rect(1.48, 0, 2.04, 0.1, frame);
  }
  for (const x of [2.3, 2.62]) d.rect(x, 0.85, 0.06, 0.85, '#eef0f0');
  for (const p of t) { p.rect(1.68, 1.5, 0.56, 0.24, p === l ? '#0a3a20' : '#0f6a3a'); p.text('OPEN', 1.96, 1.62, 0.18, 0.5, p === l ? '#8affb0' : '#ffffff'); }
  d.rect(1.3, 0, 2.4, 0.03, '#26282a');
}

// ---------------------------------------------------------------- the shows

type Poster = (p: Pen, x: number, y: number) => void;
const [PW, PH] = [1.45, 2.05];
const title = (p: Pen, x: number, y: number, s: string, tall: number, color: string): void => p.text(s, x + PW / 2, y, tall, PW - 0.14, color, '900 {}px Impact, "Arial Black", Arial, sans-serif');
const line = (p: Pen, x: number, y: number, s: string, tall: number, color: string): void => p.text(s, x + PW / 2, y, tall, PW - 0.2, color);
const SHOWS: readonly Poster[] = [
  // Lou in his dark glasses
  (p, x, y) => {
    p.fade(x, y, PW, PH, '#1c1030', '#7a2050');
    const c = x + PW / 2;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; p.poly([[c, y + 1.1], [c + Math.cos(a) * 1.6, y + 1.1 + Math.sin(a) * 1.6], [c + Math.cos(a + 0.2) * 1.6, y + 1.1 + Math.sin(a + 0.2) * 1.6]], 'rgba(255,190,90,0.22)'); }
    p.dot(c, y + 0.55, 0.42, 0.34, '#6a5a48');
    p.dot(c, y + 1.02, 0.36, 0.31, '#8a765c');
    for (const s of [-1, 1]) { p.poly([[c + s * 0.34, y + 1.1], [c + s * 0.32, y + 1.47], [c + s * 0.08, y + 1.3]], '#8a765c'); p.poly([[c + s * 0.29, y + 1.18], [c + s * 0.28, y + 1.38], [c + s * 0.14, y + 1.28]], '#d8a090'); }
    for (const s of [-0.12, 0, 0.12]) p.poly([[c + s - 0.02, y + 1.16], [c + s + 0.02, y + 1.16], [c + s * 0.8 + 0.01, y + 1.32], [c + s * 0.8 - 0.01, y + 1.32]], '#3c3228');
    for (const s of [-1, 1]) { p.dot(c + s * 0.15, y + 1.07, 0.13, 0.09, '#0c0c10'); p.poly([[c + s * 0.12, y + 1.1], [c + s * 0.2, y + 1.13], [c + s * 0.18, y + 1.05]], '#9ab8d0'); }
    p.rect(c - 0.05, y + 1.07, 0.1, 0.025, '#0c0c10');
    p.dot(c, y + 0.88, 0.17, 0.11, '#e8dcc8');
    p.poly([[c - 0.035, y + 0.95], [c + 0.035, y + 0.95], [c, y + 0.91]], '#c06a70');
    p.poly([[c + 0.08, y + 0.86], [c + 0.34, y + 0.8], [c + 0.35, y + 0.83], [c + 0.09, y + 0.89]], '#f4f0e6');
    p.dot(c + 0.355, y + 0.815, 0.025, 0.025, '#ff7a2a');
    title(p, x, y + 1.78, 'LUCKY LOU', 0.34, '#ffd25a');
    title(p, x, y + 0.24, 'LIVE TONIGHT', 0.2, '#ffffff');
    line(p, x, y + 0.08, 'THE COOLEST CAT ON THE STRIP', 0.09, '#ffd25a');
  },
  // a magician's hat
  (p, x, y) => {
    p.fade(x, y, PW, PH, '#0a1a3a', '#1f5a8a');
    const c = x + PW / 2;
    for (let i = 0; i < 40; i++) { const r = 0.012 + hash(i, 3, 1) * 0.02; p.dot(x + 0.06 + hash(i, 1, 1) * (PW - 0.12), y + 0.95 + hash(i, 2, 1) * 0.6, r, r, i % 3 ? '#ffffff' : '#ffd25a'); }
    p.poly([[c - 0.3, y + 0.48], [c + 0.3, y + 0.48], [c + 0.36, y + 1.0], [c - 0.36, y + 1.0]], '#0c0c12');
    p.poly([[c - 0.31, y + 0.56], [c + 0.31, y + 0.56], [c + 0.325, y + 0.68], [c - 0.325, y + 0.68]], '#c02a3a');
    p.dot(c, y + 1.0, 0.52, 0.09, '#1c1c26');
    p.dot(c, y + 1.01, 0.34, 0.05, '#050508');
    for (const s of [-0.1, 0.1]) { p.dot(c + s, y + 1.32, 0.055, 0.2, '#f4f0ea'); p.dot(c + s, y + 1.32, 0.026, 0.14, '#e8a8b0'); }
    p.dot(c, y + 1.1, 0.17, 0.15, '#f4f0ea');
    for (const s of [-0.06, 0.06]) p.dot(c + s, y + 1.13, 0.02, 0.026, '#1c1c1c');
    title(p, x, y + 1.86, 'SMOKE', 0.27, '#ffffff');
    title(p, x, y + 1.62, '& MIRRORS', 0.22, '#ffd25a');
    title(p, x, y + 0.32, 'MAGIC', 0.22, '#ffffff');
    line(p, x, y + 0.12, 'NIGHTLY AT 7 AND 9:30', 0.1, '#ffd25a');
  },
  // three sevens
  (p, x, y) => {
    p.fade(x, y, PW, PH, '#5a0a10', '#d8281e');
    const c = x + PW / 2;
    p.dot(c, y + 1.05, 0.66, 0.46, '#ffd25a');
    p.dot(c, y + 1.05, 0.61, 0.41, '#8a1414');
    for (const s of [-1, 0, 1]) p.text('7', c + s * 0.34, y + 1.03, 0.6, 0.34, '#ffe89a', 'bold {}px Georgia, "Times New Roman", serif');
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; p.dot(c + Math.cos(a) * 0.635, y + 1.05 + Math.sin(a) * 0.435, 0.024, 0.024, '#ffffff'); }
    title(p, x, y + 1.76, 'JACKPOT', 0.32, '#ffffff');
    title(p, x, y + 0.34, 'LOOSE SLOTS', 0.23, '#ffd25a');
    line(p, x, y + 0.13, 'SOMEBODY HAS TO WIN', 0.1, '#ffffff');
  },
  // a lobster on a plate
  (p, x, y) => {
    p.fade(x, y, PW, PH, '#0f4a4a', '#e8dcc0');
    const c = x + PW / 2;
    p.dot(c, y + 1.0, 0.6, 0.42, '#ffffff');
    p.dot(c, y + 1.0, 0.48, 0.32, '#e4ecee');
    for (let i = 0; i < 5; i++) p.dot(c, y + 1.1 - i * 0.075, 0.13 - i * 0.014, 0.06, i % 2 ? '#c8321e' : '#e0482c');
    p.dot(c, y + 1.18, 0.11, 0.1, '#d83c24');
    for (const s of [-1, 1]) { p.poly([[c + s * 0.1, y + 1.18], [c + s * 0.3, y + 1.24], [c + s * 0.32, y + 1.19], [c + s * 0.11, y + 1.13]], '#d83c24'); p.dot(c + s * 0.36, y + 1.26, 0.1, 0.065, '#e0482c'); p.poly([[c + s * 0.03, y + 1.26], [c + s * 0.14, y + 1.38], [c + s * 0.12, y + 1.38], [c + s * 0.015, y + 1.27]], '#a02414'); for (let k = 0; k < 3; k++) p.poly([[c + s * 0.11, y + 1.06 - k * 0.07], [c + s * 0.25, y + 1.0 - k * 0.07], [c + s * 0.25, y + 1.02 - k * 0.07], [c + s * 0.11, y + 1.085 - k * 0.07]], '#c8321e'); }
    p.dot(c - 0.33, y + 0.88, 0.1, 0.06, '#f0d040');
    p.dot(c + 0.33, y + 0.88, 0.1, 0.06, '#5a9a3a');
    title(p, x, y + 1.8, 'BUFFET', 0.34, '#0f4a4a');
    line(p, x, y + 1.56, 'ALL YOU CAN EAT', 0.13, '#b02a1a');
    title(p, x, y + 0.34, 'LOBSTER NIGHT', 0.21, '#ffffff');
    line(p, x, y + 0.13, 'OPEN LATE, COME HUNGRY', 0.1, '#ffd98a');
  },
  // a guitar and a rose
  (p, x, y) => {
    p.fade(x, y, PW, PH, '#2a1408', '#d88a3a');
    const c = x + PW / 2;
    p.dot(c, y + 1.02, 0.52, 0.52, '#f4c46a');
    p.poly([[c - 0.035, y + 0.9], [c + 0.035, y + 0.9], [c + 0.03, y + 1.66], [c - 0.03, y + 1.66]], '#3a2010');
    p.rect(c - 0.06, y + 1.6, 0.12, 0.15, '#2a1408');
    p.dot(c, y + 0.68, 0.27, 0.22, '#a8481c');
    p.dot(c, y + 0.95, 0.19, 0.17, '#a8481c');
    p.dot(c, y + 0.68, 0.22, 0.17, '#d07030');
    p.dot(c, y + 0.95, 0.145, 0.125, '#d07030');
    p.dot(c, y + 0.84, 0.075, 0.075, '#1c0c04');
    for (let k = 0; k < 4; k++) p.rect(c - 0.022 + k * 0.014, y + 0.6, 0.004, 1.05, '#f0e4c8');
    p.rect(c - 0.09, y + 0.58, 0.18, 0.03, '#1c0c04');
    for (let i = 0; i < 6; i++) { const a = i * 1.05; p.dot(c + 0.36 + Math.cos(a) * 0.06, y + 0.72 + Math.sin(a) * 0.06, 0.065, 0.065, i % 2 ? '#b01c30' : '#d8304a'); }
    p.dot(c + 0.36, y + 0.72, 0.05, 0.05, '#7a0c1c');
    title(p, x, y + 1.84, 'DESERT ROSES', 0.26, '#2a1408');
    title(p, x, y + 0.34, 'COUNTRY LIVE', 0.21, '#ffd98a');
    line(p, x, y + 0.13, 'BOOTS ON, HATS OFF', 0.1, '#ffffff');
  },
  // a mirror ball
  (p, x, y) => {
    p.fade(x, y, PW, PH, '#120428', '#3a0a5a');
    const c = x + PW / 2;
    const beam = ['#ff3a8a', '#3ae0ff', '#ffe03a', '#6aff7a'];
    for (let i = 0; i < 8; i++) { const a = Math.PI + (i + 0.5) * (Math.PI / 8); p.poly([[c, y + 1.15], [c + Math.cos(a) * 1.4, y + 1.15 + Math.sin(a) * 1.4], [c + Math.cos(a + 0.16) * 1.4, y + 1.15 + Math.sin(a + 0.16) * 1.4]], mix(beam[i % 4], '#2a0848', 0.35)); }
    p.rect(c - 0.008, y + 1.45, 0.016, 0.6, '#d8d8e8');
    p.dot(c, y + 1.15, 0.33, 0.33, '#8a90a8');
    for (let r = -4; r <= 4; r++) { const h = r * 0.07; const half = Math.sqrt(Math.max(0, 0.105 - h * h)); for (let k = 0; k < 8; k++) p.rect(c - half + (k * half) / 4 + 0.006, y + 1.12 + h, half / 4 - 0.012, 0.055, [beam[(k + r + 8) % 4], '#ffffff', '#c8d0e8', '#5a6080'][Math.floor(hash(k, r + 5, 4) * 4)]); }
    for (let i = 0; i < 7; i++) figure(p, x + 0.14 + i * 0.195, y + 0.36 + (i % 2) * 0.05, 0.42, '#0a0214', '#0a0214', '#0a0214', null, 0.5);
    p.rect(x, y, PW, 0.42, '#0a0214');
    title(p, x, y + 1.76, 'NEON NIGHTS', 0.27, '#3ae0ff');
    title(p, x, y + 0.29, 'DANCE TIL DAWN', 0.19, '#ff3a8a');
    line(p, x, y + 0.11, 'EVERY FRIDAY AND SATURDAY', 0.09, '#ffffff');
  },
];

/** Two light boxes on a stone wall. */
function posters(t: Two, first: number, tone: string): void {
  wall(t, tone);
  const [d, l] = t;
  for (const [i, x] of [0.72, 2.83].entries()) {
    const y = 0.72;
    d.rect(x - 0.1, y - 0.1, PW + 0.2, PH + 0.2, '#25262a');
    d.rect(x - 0.1, y + PH + 0.07, PW + 0.2, 0.03, '#8a8c92');
    for (const p of t) p.inside(x, y, PW, PH, () => SHOWS[(first + i * 2) % SHOWS.length](p, x, y));
    // the box is softer than the lamps round it
    l.rect(x, y, PW, PH, 'rgba(0,0,0,0.35)');
    d.fade(x, y, PW, PH, 'rgba(255,255,255,0)', 'rgba(255,255,255,0.1)');
  }
}

// ---------------------------------------------------------------- walls with nothing to sell

function blinds(t: Two, second: boolean): void {
  wall(t, second ? '#c4bcae' : '#beb4a4');
  const [d, l] = t;
  for (const [i, x] of (second ? [0.45, 2.65] : [0.55]).entries()) {
    const w = second ? 1.9 : 3.9;
    d.rect(x - 0.09, 0.86, w + 0.18, 2.08, '#4a4d52');
    d.rect(x - 0.16, 0.78, w + 0.32, 0.1, '#e4ddd0');
    d.fade(x, 0.95, w, 1.9, '#3a444c', '#6a7a86');
    l.fade(x, 0.95, w, 1.9, '#2a261e', '#4a4232');
    const down = second && i ? 11 : 21;
    for (let r = 0; r < down; r++) { d.rect(x + 0.02, 2.77 - r * 0.088, w - 0.04, 0.06, '#b8bcbc'); d.rect(x + 0.02, 2.762 - r * 0.088, w - 0.04, 0.014, '#7a7e80'); l.rect(x + 0.02, 2.77 - r * 0.088, w - 0.04, 0.05, '#3c3628'); }
    shine(d, x, 0.95, w, 1.9, 0.8);
    if (!second) d.rect(x + w / 2 - 0.04, 0.95, 0.08, 1.9, '#4a4d52');
  }
}
function shutter(t: Two): void {
  wall(t, '#b4ab9b');
  const [d] = t;
  d.rect(0.4, 0, 4.2, 3.08, '#4a4e52');
  d.fade(0.5, 0.08, 4.0, 2.74, '#7c8286', '#a4a9ac');
  for (let r = 0; r < 26; r++) { d.rect(0.5, 0.1 + r * 0.105, 4.0, 0.022, '#5a5f63'); d.rect(0.5, 0.122 + r * 0.105, 4.0, 0.02, '#c4c8ca'); }
  d.rect(0.5, 0, 4.0, 0.1, '#3c4044');
  d.rect(2.3, 0.02, 0.4, 0.09, '#c9a53a');
  d.fade(0.4, 2.82, 4.2, 0.26, '#6a6f73', '#8c9194');
}
function grille(t: Two): void {
  wall(t, '#a9a398');
  const [d] = t;
  d.rect(0.5, 0.75, 4.0, 2.2, '#3c3e42');
  for (let r = 0; r < 17; r++) d.fade(0.58, 0.8 + r * 0.125, 3.84, 0.09, '#6c6f72', '#a8abad');
  for (const x of [1.8, 3.12]) d.rect(x, 0.75, 0.08, 2.2, '#54575b');
}
function steel(t: Two): void {
  wall(t, '#b8ae9d');
  const [d, l] = t;
  d.rect(1.55, 0, 1.9, 2.42, '#4c5054');
  for (const x of [1.63, 2.52]) { d.fade(x, 0.02, 0.85, 2.32, '#6c7175', '#868b8f'); d.rect(x + 0.03, 0.04, 0.79, 0.3, '#a4a9ac'); d.rect(x + 0.82, 0.05, 0.02, 2.26, '#3c4044'); }
  d.text('STAFF ONLY', 2.05, 1.6, 0.09, 0.6, '#e8e4da');
  d.rect(2.35, 2.6, 0.3, 0.16, '#d8cfa8');
  l.rect(2.35, 2.6, 0.3, 0.16, '#d8b060');
  l.fade(1.7, 1.2, 1.6, 1.3, '#050403', '#4a3c22');
  d.rect(0.5, 0.75, 0.5, 0.75, '#8c9092');
  d.rect(0.53, 0.78, 0.44, 0.69, '#a8acae');
}
function lobby(t: Two): void {
  wall(t, '#c4baa9');
  const [d, l] = t;
  d.rect(0.2, 0.42, 4.6, 2.76, '#2c3036');
  for (let i = 0; i < 36; i++) { d.rect(0.27 + i * 0.124, 0.5, 0.126, 2.6, ['#978e7e', '#a99f8d', '#b8ad9a'][i % 3]); l.rect(0.27 + i * 0.124, 0.5, 0.126, 2.6, ['#5c4c2e', '#6e5a36', '#7f683e'][i % 3]); }
  shine(d, 0.27, 0.5, 4.46, 2.6, 1);
  for (const p of t) for (const x of [1.72, 3.2]) p.rect(x, 0.42, 0.08, 2.76, p === l ? '#000' : '#2c3036');
}
function stone(t: Two): void {
  wall(t, '#b9ae9c');
  // a bracket lamp between two pilasters
  const [d, l] = t;
  for (const x of [0.25, 4.3]) { d.rect(x, 0.45, 0.45, 2.82, '#cfc5b4'); d.rect(x + 0.42, 0.45, 0.05, 2.82, '#978c7a'); d.rect(x - 0.05, 3.1, 0.55, 0.17, '#ddd4c4'); }
  d.rect(2.42, 2.0, 0.16, 0.42, '#3a342c');
  d.rect(2.36, 2.1, 0.28, 0.24, '#f0e2b8');
  l.fade(1.5, 0.7, 2.0, 1.5, '#040302', '#5a4828');
  l.rect(2.36, 2.1, 0.28, 0.24, '#ffe8b0');
}

export interface Board {
  name: string;
  colors: readonly [string, string];
}

/** Paints the whole sheet: FRONT_W by frontHeight(boards.length), `glow` half the size, on black. */
export function* paintFronts(map: Paint2D, glow: Paint2D, boards: readonly Board[]): Generator<void, void, void> {
  grain(map, '#b9ae9c', 0, 1);
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, glow.canvas.width, glow.canvas.height);
  const k = glow.canvas.width / FRONT_W;
  const cell = (i: number, draw: (t: Two) => void): void => {
    const [x, y, w, h] = cellBox(i);
    const t: Two = [new Pen(map, w / BAY_W, h / BAY_H, x, y + h), new Pen(glow, (w / BAY_W) * k, (h / BAY_H) * k, x * k, (y + h) * k)];
    t[0].inside(0, 0, BAY_W, BAY_H, () => t[1].inside(0, 0, BAY_W, BAY_H, () => draw(t)));
  };
  cell(CELL.display, (t) => shopWindow(t, ROOMS[2], 3, '#2c3036'));
  cell(CELL.cafe, (t) => shopWindow(t, ROOMS[1], 7, '#4a2e20'));
  yield;
  cell(CELL.gifts, (t) => shopWindow(t, ROOMS[4], 4, '#2c3036'));
  cell(CELL.fashion, (t) => shopWindow(t, ROOMS[0], 1, '#1c1d20'));
  yield;
  cell(CELL.display + OTHER_WINDOW, (t) => shopWindow(t, boxes, 5, '#5a5e62'));
  cell(CELL.cafe + OTHER_WINDOW, (t) => shopWindow(t, bakery, 6, '#2f3a36'));
  yield;
  cell(CELL.gifts + OTHER_WINDOW, (t) => shopWindow(t, trinkets, 8, '#5a5e62'));
  cell(CELL.fashion + OTHER_WINDOW, (t) => shopWindow(t, bags, 9, '#8a7448'));
  yield;
  cell(CELL.doors, doors);
  cell(CELL.shutter, shutter);
  cell(CELL.grille, grille);
  cell(CELL.steel, steel);
  yield;
  cell(CELL.lobby, lobby);
  cell(CELL.panel, stone);
  cell(CELL.blinds, (t) => blinds(t, false));
  cell(BLINDS_2, (t) => blinds(t, true));
  for (const [i, c] of POSTERS.entries()) {
    yield;
    cell(c, (t) => posters(t, i, ['#b9ae9c', '#c4baa9', '#aba294'][i % 3]));
  }
  for (const [i, { name, colors: [ground, ink] }] of boards.entries()) {
    if (i % 12 === 0) yield;
    const [x, y] = signBox(i);
    // a pale board is lit from inside, a dark one only by its letters
    const pale = parseInt(ground.slice(1, 3), 16) + parseInt(ground.slice(3, 5), 16) + parseInt(ground.slice(5, 7), 16) > 560;
    for (const g of [map, glow]) {
      const q = g === map ? 1 : k;
      g.fillStyle = g === map ? ground : pale ? '#8a857a' : '#000';
      g.fillRect(x * q, y * q, 256 * q, 64 * q);
      g.fillStyle = ink;
      if (g === map) g.fillRect(x + 4, y + 57, 248, 3);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `bold ${38 * q}px Arial, Helvetica, sans-serif`;
      g.fillText(name, (x + 128) * q, (y + 31) * q, 236 * q);
    }
  }
  yield;
  // awnings: broad stripes with a darker hem
  const cloth = [['#a8322c', '#f1e6d2'], ['#1f5f8b', '#e9eef2'], ['#2f6b4a', '#eae6cf'], ['#2b2b30', '#c9a24a']];
  for (let i = 0; i < 4; i++) {
    const [x, y] = awningBox(i);
    for (let s = 0; s < 8; s++) { map.fillStyle = cloth[i][s % 2]; map.fillRect(x + s * 32, y, 32, 64); }
    map.fillStyle = cloth[i][0];
    map.fillRect(x, y + 52, 256, 12);
  }
}
