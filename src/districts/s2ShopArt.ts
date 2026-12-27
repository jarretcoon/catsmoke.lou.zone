// The one picture behind every shop window of Town Square (world/shopCells.ts says where the cells are): lit rooms seen through the glass, in one-point perspective, with the trade's own
// stock in them. The doors are not in this picture: each store's own glass door stands in the wall beside it (s2Stores.ts), and he shops there.
import { SHEET, TRADES } from '../world/shopCells.ts';
import type { Trade } from '../world/shopCells.ts';
import { makeRng } from '../streaming/rng.ts';

type Ctx = CanvasRenderingContext2D;
type Rnd = () => number;

/** wall, side walls, floor, ceiling, shelf */
const ROOM: Record<Trade, readonly [string, string, string, string, string]> = {
  clothes: ['#c9b08c', '#a98f6c', '#7a5638', '#efe6d6', '#4a3526'],
  shoes: ['#b9c0c6', '#8f979e', '#4d5258', '#eef0f1', '#f4f5f5'],
  jewelry: ['#3b2a3a', '#2a1d2b', '#4b3b3a', '#5b4757', '#caa55a'],
  books: ['#8a6242', '#6d4b32', '#5b3d28', '#e9ddc6', '#4b3120'],
  toys: ['#f3d36a', '#e0b545', '#4a8fb8', '#fbf3dc', '#ffffff'],
  coffee: ['#6f4e37', '#553a28', '#8a6a4e', '#3f2d22', '#2c1e15'],
  beauty: ['#f0cfd2', '#dcb1b6', '#d9c9c4', '#fdf5f4', '#ffffff'],
  home: ['#a9b8a4', '#889a84', '#9a7a55', '#f1eee4', '#6b4c31'],
};
const STOCK: Record<Trade, readonly string[]> = {
  clothes: ['#2b3a55', '#a8443a', '#e9e2d3', '#4f6b57', '#c79a4a', '#1f2227', '#7d8fa6', '#8b4b62'],
  shoes: ['#1f2125', '#c23b32', '#f2f0ea', '#2f5fa0', '#b98a55', '#5b3b2a', '#dfa437', '#5d8a6a'],
  jewelry: ['#f7e7b0', '#ffffff', '#cfe9ff', '#f4c4d4', '#e7c35a'],
  books: ['#8c2f2a', '#2c4a6b', '#3f6246', '#c89a3c', '#e8dfca', '#5a3a63', '#23262b', '#b5633a'],
  toys: ['#e23c35', '#2f7fd0', '#38a35b', '#f08a2c', '#8a55c4', '#ffffff', '#f06aa0'],
  coffee: ['#efe3cf', '#c98a4a', '#8c5a34', '#f6f0e4', '#b5683a'],
  beauty: ['#d76a86', '#ffffff', '#b98ad0', '#e9b35a', '#7fb7b0', '#2e2a30'],
  home: ['#d9793f', '#f0e6d2', '#3f6f86', '#c9a24a', '#7a9a62', '#b04a42'],
};
const SIGNS: Record<Trade, readonly [string, string, string]> = {
  clothes: ['CLOTHING', '#1c1c1e', 'Georgia, serif'],
  shoes: ['SHOES', '#23395f', 'Arial, sans-serif'],
  jewelry: ['JEWELRY', '#4a1f33', 'Georgia, serif'],
  books: ['BOOKS', '#2f5a3a', 'Georgia, serif'],
  toys: ['TOYS', '#b5322b', 'Arial, sans-serif'],
  coffee: ['COFFEE', '#4a3426', 'Georgia, serif'],
  beauty: ['BEAUTY', '#7a3350', 'Georgia, serif'],
  home: ['HOME', '#2c5560', 'Arial, sans-serif'],
};

/** The back wall of the room, in the cell. */
const BACK = { x0: 44, x1: 212, y0: 118, y1: 322 };
const W = SHEET.cellW;
const H = SHEET.cellH;

const poly = (g: Ctx, c: string | CanvasGradient, pts: readonly (readonly [number, number])[]): void => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const rect = (g: Ctx, c: string, x: number, y: number, w: number, h: number): void => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const oval = (g: Ctx, c: string, x: number, y: number, rx: number, ry: number): void => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};
const of = <T>(r: Rnd, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length];

function room(g: Ctx, trade: Trade): void {
  const [wall, side, floor, ceiling] = ROOM[trade];
  const { x0, x1, y0, y1 } = BACK;
  poly(g, ceiling, [[0, 0], [W, 0], [x1, y0], [x0, y0]]);
  poly(g, side, [[0, 0], [x0, y0], [x0, y1], [0, H]]);
  poly(g, side, [[W, 0], [x1, y0], [x1, y1], [W, H]]);
  rect(g, wall, x0, y0, x1 - x0, y1 - y0);
  const fg = g.createLinearGradient(0, y1, 0, H);
  fg.addColorStop(0, floor);
  fg.addColorStop(1, '#241a14');
  poly(g, fg, [[x0, y1], [x1, y1], [W, H], [0, H]]);
  // two rows of lamps in the ceiling, and what they throw on the back wall
  for (const [y, half, r] of [[26, 74, 9], [70, 56, 6.5], [100, 46, 5]] as const) for (const s of [-1, 1]) oval(g, '#fffaf0', W / 2 + s * half, y, r * 1.7, r * 0.6);
  for (const s of [-1, 0, 1]) {
    const lg = g.createRadialGradient(W / 2 + s * 56, y0 + 6, 2, W / 2 + s * 56, y0 + 26, 62);
    lg.addColorStop(0, 'rgba(255,246,222,0.5)');
    lg.addColorStop(1, 'rgba(255,246,222,0)');
    g.fillStyle = lg;
    g.fillRect(x0, y0, x1 - x0, 110);
  }
}

/** Shelves on the back wall and both side walls (theirs run toward the glass), `each` drawing the stock of a stretch of the back ones. */
function shelves(g: Ctx, trade: Trade, rows: number, each: (x: number, y: number, room: number) => number): void {
  const { x0, x1, y0, y1 } = BACK;
  const shelf = ROOM[trade][4];
  const pitch = (y1 - y0 - 26) / rows;
  for (let i = 0; i < rows; i++) {
    const y = y0 + 22 + pitch * (i + 1) - 4;
    for (let x = x0 + 5; x < x1 - 8; ) x += each(x, y, pitch - 5);
    rect(g, shelf, x0, y, x1 - x0, 3.5);
    rect(g, 'rgba(0,0,0,0.25)', x0, y + 3.5, x1 - x0, 2.5);
    const k = (y - y0) / (y1 - y0);
    for (const s of [0, 1]) {
      const at = (x: number): number => (s ? W - x : x);
      poly(g, shelf, [[at(x0), y], [at(x0), y + 3.5], [at(0), H * k + 7], [at(0), H * k]]);
    }
  }
}

function sideStock(g: Ctx, trade: Trade, r: Rnd, rows: number): void {
  const { x0, y0, y1 } = BACK;
  const pitch = (y1 - y0 - 26) / rows;
  for (let i = 0; i < rows; i++) {
    const k = (22 + pitch * (i + 1) - 4) / (y1 - y0);
    for (const s of [0, 1])
      for (let q = 0; q < 6; q++) {
        const t0 = q / 6 + 0.02;
        const t1 = t0 + 0.12;
        const base = (t: number): number => H * k * (1 - t) + (y0 + k * (y1 - y0)) * t;
        const tall = (t: number): number => (trade === 'shoes' ? 0.42 : 0.66) * (pitch * ((H / (y1 - y0)) * (1 - t) + t));
        const x = (t: number): number => (s ? W - x0 * t : x0 * t);
        poly(g, of(r, STOCK[trade]), [[x(t0), base(t0)], [x(t1), base(t1)], [x(t1), base(t1) - tall(t1)], [x(t0), base(t0) - tall(t0)]]);
      }
  }
}

function mannequin(g: Ctx, x: number, foot: number, h: number, top: string, legs: string, dress: boolean): void {
  const s = h / 200;
  const skin = '#ece5da';
  oval(g, 'rgba(0,0,0,0.35)', x, foot, 26 * s, 6 * s);
  if (!dress) for (const q of [-1, 1]) poly(g, legs, [[x + q * 2 * s, foot - 100 * s], [x + q * 19 * s, foot - 100 * s], [x + q * 14 * s, foot - 4 * s], [x + q * 5 * s, foot - 4 * s]]);
  else for (const q of [-1, 1]) rect(g, skin, x + q * 8 * s - 3.5 * s, foot - 62 * s, 7 * s, 58 * s);
  for (const q of [-1, 1]) poly(g, dress ? skin : top, [[x + q * 19 * s, foot - 158 * s], [x + q * 27 * s, foot - 152 * s], [x + q * 29 * s, foot - 100 * s], [x + q * 22 * s, foot - 100 * s]]);
  poly(g, top, [[x - 21 * s, foot - 160 * s], [x + 21 * s, foot - 160 * s], [x + 16 * s, foot - 122 * s], [x + (dress ? 30 : 19) * s, foot - (dress ? 56 : 94) * s], [x - (dress ? 30 : 19) * s, foot - (dress ? 56 : 94) * s], [x - 16 * s, foot - 122 * s]]);
  poly(g, 'rgba(0,0,0,0.16)', [[x + 5 * s, foot - 160 * s], [x + 21 * s, foot - 160 * s], [x + 16 * s, foot - 122 * s], [x + (dress ? 30 : 19) * s, foot - (dress ? 56 : 94) * s], [x + 5 * s, foot - (dress ? 56 : 94) * s]]);
  rect(g, skin, x - 4.5 * s, foot - 172 * s, 9 * s, 14 * s);
  oval(g, skin, x, foot - 184 * s, 11 * s, 15 * s);
}

/** A table in the middle of the floor. */
function table(g: Ctx, top: string, y = 366, half = 74): void {
  poly(g, top, [[W / 2 - half + 14, y - 18], [W / 2 + half - 14, y - 18], [W / 2 + half, y], [W / 2 - half, y]]);
  rect(g, 'rgba(0,0,0,0.45)', W / 2 - half, y, half * 2, 5);
  for (const s of [-1, 1]) rect(g, '#2a1d14', W / 2 + s * (half - 8) - 3, y + 5, 6, 44);
}

function shoe(g: Ctx, c: string, x: number, y: number, w: number): void {
  poly(g, c, [[x, y - w * 0.42], [x + w * 0.3, y - w * 0.44], [x + w * 0.55, y - w * 0.22], [x + w * 0.96, y - w * 0.14], [x + w, y - w * 0.05], [x, y - w * 0.05]]);
  rect(g, '#f6f4ee', x, y - w * 0.07, w, w * 0.07);
}

const FILL: Record<Trade, (g: Ctx, r: Rnd, v: 0 | 1) => void> = {
  clothes(g, r, v) {
    const { x0, x1, y0 } = BACK;
    // a shelf of folded knits over two rails of clothes
    for (let x = x0 + 6; x < x1 - 16; x += 21) for (let n = 0; n < 4; n++) rect(g, of(r, STOCK.clothes), x, y0 + 36 - n * 5, 17, 4.4);
    rect(g, ROOM.clothes[4], x0, y0 + 41, x1 - x0, 4);
    for (const [y, long] of [[y0 + 58, 56], [y0 + 128, 62]] as const) {
      rect(g, '#d8d4cb', x0 + 4, y, x1 - x0 - 8, 2.5);
      for (let x = x0 + 7; x < x1 - 10; x += 6.5) {
        const c = of(r, STOCK.clothes);
        const l = long * (0.72 + 0.28 * r());
        poly(g, c, [[x + 1.5, y + 3], [x + 4.5, y + 3], [x + 6.5, y + 9], [x + 6, y + l], [x, y + l], [x, y + 9]]);
        rect(g, 'rgba(0,0,0,0.22)', x + 5, y + 9, 1.5, l - 9);
      }
    }
    sideStock(g, 'clothes', r, 3);
    mannequin(g, 74, 424, 236, STOCK.clothes[v ? 1 : 0], '#25272c', v === 1);
    mannequin(g, 178, 430, 244, STOCK.clothes[v ? 4 : 3], '#c9b48f', v === 0);
  },
  shoes(g, r, v) {
    shelves(g, 'shoes', 5, (x, y) => (shoe(g, of(r, STOCK.shoes), x, y, 19), 24));
    sideStock(g, 'shoes', r, 5);
    for (const [x, h] of v ? [[58, 70], [128, 100], [198, 62]] : [[72, 96], [160, 66]]) {
      rect(g, '#f2f2f0', x - 27, 430 - h, 54, h);
      rect(g, 'rgba(0,0,0,0.12)', x + 9, 430 - h, 18, h);
      shoe(g, of(r, STOCK.shoes), x - 24, 430 - h, 50);
    }
  },
  jewelry(g, r) {
    shelves(g, 'jewelry', 3, (x, y, tall) => {
      oval(g, '#f3ece2', x + 11, y - tall * 0.42, 8, tall * 0.36);
      g.strokeStyle = of(r, STOCK.jewelry);
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x + 11, y - tall * 0.56, 6, 0.1, Math.PI - 0.1);
      g.stroke();
      return 27;
    });
    // the glass cases along the front, lit from inside
    poly(g, '#e9d9b8', [[8, 372], [248, 372], [256, 440], [0, 440]]);
    poly(g, '#7a5a3c', [[0, 440], [256, 440], [256, 448], [0, 448]]);
    rect(g, '#ffffff', 8, 370, 240, 3);
    for (let i = 0; i < 46; i++) {
      const [x, y] = [16 + r() * 224, 384 + r() * 48];
      oval(g, '#46283a', x, y + 3, 6, 2.6);
      oval(g, of(r, STOCK.jewelry), x, y, 2.6, 2.6);
      rect(g, '#ffffff', x - 0.6, y - 5, 1.2, 9);
      rect(g, '#ffffff', x - 4.5, y - 1, 9, 1.2);
    }
  },
  books(g, r, v) {
    shelves(g, 'books', 5, (x, y, tall) => {
      const w = 3 + r() * 4;
      const h = tall * (0.62 + 0.3 * r());
      rect(g, of(r, STOCK.books), x, y - h, w, h);
      rect(g, 'rgba(255,240,205,0.55)', x + 0.8, y - h * 0.8, w - 1.6, 1.6);
      return w + 0.5;
    });
    sideStock(g, 'books', r, 5);
    table(g, '#9a6b42');
    for (let i = 0; i < 5; i++) for (let n = 0, high = 3 + Math.floor(r() * 5) + (v ? 1 : 0); n < high; n++) rect(g, of(r, STOCK.books), 64 + i * 26 + r() * 2, 358 - n * 5.5, 22, 5);
  },
  toys(g, r, v) {
    shelves(g, 'toys', 4, (x, y, tall) => {
      const w = 14 + r() * 12;
      const h = tall * (0.5 + 0.4 * r());
      const c = of(r, STOCK.toys);
      rect(g, c, x, y - h, w, h);
      rect(g, '#ffffff', x + 2.5, y - h * 0.7, w - 5, h * 0.3);
      return w + 3;
    });
    sideStock(g, 'toys', r, 4);
    // a big bear in the window, and blocks or balls beside it
    const [bx, c] = v ? [178, '#d9b27a'] : [80, '#9b6a42'];
    oval(g, c, bx, 384, 42, 46);
    for (const s of [-1, 1]) (oval(g, c, bx + s * 27, 292, 13, 13), oval(g, '#e9cfa8', bx + s * 27, 293, 7, 7), oval(g, c, bx + s * 36, 422, 18, 15), oval(g, c, bx + s * 42, 372, 13, 22));
    oval(g, c, bx, 320, 35, 33);
    oval(g, '#f0dcbb', bx, 332, 16, 12);
    for (const s of [-1, 1]) oval(g, '#1b1513', bx + s * 12, 313, 3.4, 4);
    oval(g, '#1b1513', bx, 327, 5, 3.4);
    for (let i = 0; i < 4; i++) rect(g, STOCK.toys[i], (v ? 22 : 150) + (i % 2) * 42, 392 - Math.floor(i / 2) * 42, 38, 38);
  },
  coffee(g, r, v) {
    const { x0, x1, y0 } = BACK;
    rect(g, '#1d1a18', x0 + 8, y0 + 12, x1 - x0 - 16, 62);
    for (let c = 0; c < 3; c++) for (let i = 0; i < 6; i++) rect(g, i ? '#d9d2c4' : '#e8b45a', x0 + 16 + c * 49, y0 + 20 + i * 8.5, i ? 24 + r() * 14 : 30, 2.6);
    rect(g, '#2c1e15', x0, y0 + 116, x1 - x0, 4);
    for (let x = x0 + 6; x < x1 - 8; x += 12) rect(g, of(r, STOCK.coffee), x, y0 + 100 + r() * 4, 9, 14);
    // the machine, the counter with the pastry case, the lamps over it
    rect(g, '#c9ccd0', v ? 134 : 62, 252, 62, 44);
    rect(g, '#3a3d42', v ? 140 : 68, 262, 50, 14);
    poly(g, '#d8b98a', [[30, 296], [226, 296], [240, 312], [16, 312]]);
    poly(g, '#7a4f30', [[16, 312], [240, 312], [246, 432], [10, 432]]);
    for (let x = 28; x < 236; x += 26) rect(g, 'rgba(0,0,0,0.18)', x, 314, 3, 118);
    const cx = v ? 34 : 122;
    rect(g, '#fff1cf', cx, 326, 100, 58);
    for (let q = 0; q < 2; q++) for (let i = 0; i < 6; i++) oval(g, of(r, ['#c98a4a', '#8c5a34', '#e6b877', '#b5683a']), cx + 11 + i * 15.6, 350 + q * 27, 6.4, 4.6);
    rect(g, '#5b3b24', cx, 354, 100, 2.5);
    for (const x of [62, 128, 194]) {
      rect(g, '#1a1412', x - 0.8, 0, 1.6, 166);
      poly(g, '#1f2a2c', [[x - 5, 164], [x + 5, 164], [x + 17, 186], [x - 17, 186]]);
      oval(g, '#fff0c0', x, 187, 13, 4);
    }
  },
  beauty(g, r, v) {
    shelves(g, 'beauty', 4, (x, y, tall) => {
      const w = 6 + r() * 5;
      const h = tall * (0.36 + 0.42 * r());
      rect(g, of(r, STOCK.beauty), x, y - h, w, h);
      rect(g, r() < 0.5 ? '#2e2a30' : '#d9b45e', x + w * 0.25, y - h - 5, w * 0.5, 5);
      return w + 3.5;
    });
    sideStock(g, 'beauty', r, 4);
    // a mirror with bulbs round it on a white dresser
    const x = v ? 170 : 86;
    rect(g, '#ffffff', x - 46, 296, 92, 78);
    rect(g, '#c9dbe2', x - 38, 304, 76, 62);
    poly(g, 'rgba(255,255,255,0.6)', [[x - 38, 340], [x - 4, 304], [x + 12, 304], [x - 38, 356]]);
    for (let i = 0; i < 6; i++) (oval(g, '#fff6d8', x - 38 + i * 15.2, 300, 3.8, 3.8), oval(g, '#fff6d8', x + (i % 2 ? 42 : -42), 312 + Math.floor(i / 2) * 22, 3.8, 3.8));
    rect(g, '#f7ecec', x - 62, 376, 124, 60);
    rect(g, 'rgba(120,70,80,0.25)', x - 62, 404, 124, 2);
  },
  home(g, r, v) {
    const { x0, x1, y0 } = BACK;
    for (let i = 0; i < 4; i++) {
      const [x, h] = [x0 + 9 + i * 40, 34 + 14 * r()];
      rect(g, '#3a2a1d', x, y0 + 26, 32, h);
      rect(g, '#f4eee0', x + 2.5, y0 + 28.5, 27, h - 5);
      oval(g, of(r, STOCK.home), x + 16, y0 + 26 + h / 2, 9, h * 0.26);
    }
    rect(g, ROOM.home[4], x0, y0 + 132, x1 - x0, 4);
    for (let x = x0 + 14; x < x1 - 8; x += 21) {
      const h = 18 + r() * 24;
      oval(g, of(r, STOCK.home), x, y0 + 132 - h * 0.42, 7.5, h * 0.42);
      rect(g, '#e8dfca', x - 2.5, y0 + 132 - h, 5, h * 0.3);
    }
    // an armchair with a cushion, and a lamp that is on
    const [cx, lx] = v ? [168, 62] : [90, 200];
    const c = STOCK.home[v ? 2 : 0];
    rect(g, c, cx - 52, 300, 104, 84);
    poly(g, 'rgba(255,255,255,0.14)', [[cx - 40, 368], [cx + 40, 368], [cx + 46, 396], [cx - 46, 396]]);
    for (const s of [-1, 1]) (rect(g, c, cx + s * 54 - 11, 344, 22, 66), rect(g, '#3a2a1d', cx + s * 50 - 3, 410, 6, 16));
    rect(g, 'rgba(0,0,0,0.2)', cx - 43, 396, 86, 14);
    rect(g, STOCK.home[1], cx - 19, 330, 38, 36);
    rect(g, '#c9a24a', lx - 1.8, 292, 3.6, 134);
    oval(g, '#8a6a2e', lx, 427, 17, 4.5);
    poly(g, '#fff0c6', [[lx - 15, 254], [lx + 15, 254], [lx + 27, 294], [lx - 27, 294]]);
  },
};

/** Paints the whole sheet. The same picture every time. */
export function paintShops(g: Ctx): void {
  TRADES.forEach((trade, i) => {
    for (const v of [0, 1] as const) {
      g.save();
      g.beginPath();
      g.rect(i * W, v * H, W, H);
      g.clip();
      g.translate(i * W, v * H);
      room(g, trade);
      FILL[trade](g, makeRng(91 + i * 17 + v * 7), v);
      // the glass: a faint slant of the street in it, and the sill's shade along the foot
      poly(g, 'rgba(210,228,240,0.10)', [[150, 0], [214, 0], [70, H], [6, H]]);
      poly(g, 'rgba(210,228,240,0.07)', [[232, 0], [250, 0], [118, H], [100, H]]);
      g.restore();
    }
    const [word, bg, face] = SIGNS[trade];
    const y = 2 * H;
    rect(g, bg, i * W, y, W, SHEET.signH);
    g.strokeStyle = '#d9b96a';
    g.lineWidth = 4;
    g.strokeRect(i * W + 9, y + 9, W - 18, SHEET.signH - 18);
    g.fillStyle = '#fbf3df';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold 100px ${face}`;
    g.font = `bold ${Math.min(66, (100 * (W - 44)) / g.measureText(word).width)}px ${face}`;
    g.fillText(word, i * W + W / 2, y + SHEET.signH / 2 + 3);
  });
}
