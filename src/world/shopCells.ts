// The shop windows of Town Square are cells of one picture (painted by src/districts/s2ShopArt.ts): eight trades, two rooms each, and a sign board for each trade.
// This half is only where the cells are, so the kit that lays the fronts (mediterranean.ts) stays free of canvases.

export const TRADES = ['clothes', 'shoes', 'jewelry', 'books', 'toys', 'coffee', 'beauty', 'home'] as const;
export type Trade = (typeof TRADES)[number];

/** The picture: 8 columns of rooms in two rows, and a strip of 8 sign boards under them. */
export const SHEET = { w: 2048, h: 1024, cellW: 256, cellH: 448, signH: 128 } as const;

/** A cell as [u0, v0, u1, v1], v up. A pixel is kept off each side so that a neighbour never bleeds in. */
export type Cell = readonly [number, number, number, number];
const cell = (x: number, y: number, w: number, h: number, pad = 2): Cell => [(x + pad) / SHEET.w, 1 - (y + h - pad) / SHEET.h, (x + w - pad) / SHEET.w, 1 - (y + pad) / SHEET.h];

export const roomCell = (trade: number, room: 0 | 1): Cell => cell((trade % 8) * SHEET.cellW, room * SHEET.cellH, SHEET.cellW, SHEET.cellH);
export const signCell = (trade: number): Cell => cell((trade % 8) * SHEET.cellW, 2 * SHEET.cellH, SHEET.cellW, SHEET.signH);

/** The trade behind arch `k` of a front: a shop is two arches wide, and the next one along is always another trade. */
export const tradeOf = (seed: number, k: number): number => (Math.floor(seed * TRADES.length) + (k >> 1) * 3) % TRADES.length;
