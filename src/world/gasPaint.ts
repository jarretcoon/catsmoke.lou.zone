// The one picture of all gas stations (gasKit.ts lays it on): a row for every brand with its name on its colours and a plain piece of the band, and below them the
// pump's face, the lit ceiling and three boards of prices. The names are plain letters in the brand's colours.
import { BRANDS } from './gasPlan.ts';
import type { Brand } from './gasPlan.ts';

type G = CanvasRenderingContext2D;
export const SHEET = { w: 1024, h: 1024, row: 64 } as const;
/** Where things lie in the sheet, in pixels from its top left corner: x, y, width, height. */
export type Tile = readonly [number, number, number, number];
const row = (b: Brand): number => BRANDS.indexOf(b) * SHEET.row;
export const TILES = {
  name: (b: Brand): Tile => [2, row(b) + 1, 252, SHEET.row - 2],
  band: (b: Brand): Tile => [262, row(b) + 1, 40, SHEET.row - 2],
  /** What a pump wears on its head. */
  cap: (b: Brand): Tile => [262, row(b) + 1, 40, SHEET.row - 2],
  pump: [2, 770, 124, 252] as Tile,
  side: [130, 770, 60, 252] as Tile,
  ceiling: [194, 770, 252, 252] as Tile,
  price: (i: number): Tile => [450 + (i % 3) * 180, 770, 176, 252],
  /** Concrete, one slab of it. */
  slab: [420, 60, 480, 480] as Tile,
} as const;

/** Ground, a stripe along the foot of the band (and its height), the letters. */
const LOOK: Record<Brand, { ground: string; stripe: string; share: number; ink: string; second?: string; italic?: boolean }> = {
  Chevron: { ground: '#f4f5f6', stripe: '#0b5ea8', share: 0.42, ink: '#0b5ea8', second: '#d3222e' },
  Sinclair: { ground: '#f3f4f1', stripe: '#1f8a3b', share: 0.3, ink: '#1f8a3b', italic: true },
  '7-Eleven': { ground: '#f5f5f2', stripe: '#0f7a4a', share: 0.2, ink: '#0f7a4a', second: '#ee7a22' },
  Arco: { ground: '#f4f5f7', stripe: '#1b3f9c', share: 0.24, ink: '#1b3f9c', second: '#e4572e', italic: true },
  Shell: { ground: '#f8cf1c', stripe: '#d7261e', share: 0.26, ink: '#d7261e' },
  '76': { ground: '#ee5a1c', stripe: '#c74310', share: 0.12, ink: '#ffffff' },
  'Circle K': { ground: '#d8262c', stripe: '#f08a1f', share: 0.22, ink: '#ffffff' },
  Rebel: { ground: '#b8141c', stripe: '#17181b', share: 0.22, ink: '#ffffff', italic: true },
  'Smith’s': { ground: '#f4f4f2', stripe: '#b3202c', share: 0.24, ink: '#b3202c' },
  Maverik: { ground: '#c9211f', stripe: '#1d1d1f', share: 0.24, ink: '#ffffff', italic: true },
  Texaco: { ground: '#1b1b1d', stripe: '#d3222e', share: 0.24, ink: '#ffffff' },
  Gas: { ground: '#eceae4', stripe: '#2b6f8f', share: 0.3, ink: '#2b6f8f' },
};

const PRICES = [['3.79', '4.09', '4.39', '4.29'], ['3.85', '4.15', '4.45', '4.35'], ['3.69', '3.99', '4.29', '4.19']] as const;

/** `lit`: what glows of it after dark, a picture of its own. The bands and the boards are lamps behind plastic, a pump only has its screen, and the slab shows the light that falls on it. */
export function paintGas(g: G, lit = false): void {
  const fill = (c: string, x: number, y: number, w: number, h: number): void => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  fill('#808080', 0, 0, SHEET.w, SHEET.h);
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const font = (px: number, italic = false): string => `${italic ? 'italic ' : ''}900 ${px}px "Arial Black", Arial, sans-serif`;
  for (const b of BRANDS) {
    const k = LOOK[b];
    const [y, h] = [row(b), SHEET.row];
    fill(k.ground, 0, y, 306, h);
    const foot = h * k.share;
    fill(k.stripe, 0, y + h - foot, 306, foot);
    if (k.second) fill(k.second, 0, y + h - foot - 5, 306, 5);
    g.fillStyle = k.ink;
    const text = b === 'Gas' ? 'GAS' : b === '76' ? '76' : b.toUpperCase();
    let px = 40;
    for (g.font = font(px, k.italic); g.measureText(text).width > 226 && px > 12; ) g.font = font(--px, k.italic);
    g.fillText(text, 128, y + (h - foot) / 2 + 2, 236);
  }
  // the pump: a screen, the keys, three grades, a nozzle hanging on either side
  {
    const [x, y, w, h] = TILES.pump;
    fill('#eceded', x - 2, y - 2, w + 4, h + 4);
    fill('#2a2d31', x + 8, y + 8, w - 16, 62);
    fill('#8fd0ff', x + 14, y + 14, w - 28, 34);
    g.font = font(13);
    g.fillStyle = '#0b2a44';
    g.fillText('PAY HERE', x + w / 2, y + 31, w - 32);
    for (let i = 0; i < 9; i++) fill('#d8dadc', x + 44 + (i % 3) * 13, y + 78 + Math.floor(i / 3) * 10, 10, 7);
    g.font = font(17);
    for (const [i, [n, c]] of ([['87', '#2d8a46'], ['89', '#2b62b8'], ['91', '#c0282d']] as const).entries()) {
      fill(c, x + 12 + i * 35, y + 118, 30, 30);
      g.fillStyle = '#ffffff';
      g.fillText(n, x + 27 + i * 35, y + 134);
    }
    fill('#c9cbcc', x + 8, y + 158, w - 16, 3);
    for (const s of [0, 1]) {
      const nx = x + (s ? w - 26 : 10);
      fill('#1c1e20', nx, y + 168, 16, 34);
      fill('#3a3d40', nx + 5, y + 196, 5, 26);
    }
    fill('#b9bbbd', x, y + h - 18, w, 18);
  }
  {
    const [x, y, w, h] = TILES.side;
    fill('#dcdddd', x - 2, y - 2, w + 4, h + 4);
    fill('#b9bbbd', x - 2, y + h - 18, w + 4, 20);
  }
  // the ceiling: white panels, two lamps in the middle of each piece
  {
    const [x, y, w, h] = TILES.ceiling;
    fill('#8d8f90', x - 2, y - 2, w + 4, h + 4);
    for (let i = 0; i <= 6; i++) fill('#7c7e80', x + (i * w) / 6 - 1, y - 2, 2, h + 4);
    for (const s of [0.28, 0.72]) {
      fill('#ffffff', x + w / 2 - 20, y + h * s - 20, 40, 40);
      g.strokeStyle = '#6a6c6e';
      g.lineWidth = 3;
      g.strokeRect(x + w / 2 - 21, y + h * s - 21, 42, 42);
    }
  }
  for (const [i, prices] of PRICES.entries()) {
    const [x, y, w, h] = TILES.price(i);
    fill('#f1f1ee', x - 2, y - 2, w + 4, h + 4);
    for (const [k, price] of prices.entries()) {
      const top = y + 6 + k * 61;
      fill(['#2d8a46', '#2b62b8', '#c0282d', '#2a2a2c'][k], x + 5, top, 62, 55);
      g.fillStyle = '#ffffff';
      g.font = font(11);
      g.fillText(['REGULAR', 'PLUS', 'PREMIUM', 'DIESEL'][k], x + 36, top + 28, 56);
      fill('#101214', x + 70, top, w - 75, 55);
      g.fillStyle = k === 3 ? '#4dff88' : '#ff5a3c';
      g.font = '700 36px "Courier New", monospace';
      g.fillText(price, x + 112, top + 30, 74);
      g.font = '700 14px "Courier New", monospace';
      g.fillText('9', x + 158, top + 17);
    }
  }
  // the slab: light broom-finished concrete with its joints, and what cars left on it
  {
    const [x, y, w, h] = TILES.slab;
    let s = 9;
    const r = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
    fill('#a5a097', x - 2, y - 2, w + 4, h + 4);
    for (let i = 0; i < 5200; i++) {
      const v = 142 + r() * 46;
      fill(`rgba(${v | 0},${(v - 4) | 0},${(v - 12) | 0},0.5)`, x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 2);
    }
    for (let i = 0; i < 9; i++) {
      const [px, py, pr] = [x + 40 + r() * (w - 80), y + 40 + r() * (h - 80), 10 + r() * 26];
      const drip = g.createRadialGradient(px, py, 0, px, py, pr);
      drip.addColorStop(0, 'rgba(52,48,44,0.45)');
      drip.addColorStop(1, 'rgba(52,48,44,0)');
      g.fillStyle = drip;
      g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
    fill('#6f6b64', x - 2, y - 2, w + 4, 5);
    fill('#6f6b64', x - 2, y - 2, 5, h + 4);
  }
  if (!lit) return;
  const dim = (share: number, x: number, y: number, w: number, h: number): void => {
    const v = Math.round(share * 255);
    g.globalCompositeOperation = 'multiply';
    fill(`rgb(${v},${v},${v})`, x, y, w, h);
    g.globalCompositeOperation = 'source-over';
  };
  dim(0.6, 0, 0, 308, BRANDS.length * SHEET.row);
  const [px, py, pw, ph] = TILES.pump;
  dim(0.34, px - 2, py - 2, pw + 4, ph + 4);
  fill('#9fd4f5', px + 14, py + 14, pw - 28, 34);
  dim(0.3, TILES.side[0] - 2, TILES.side[1] - 2, TILES.side[2] + 4, TILES.side[3] + 4);
  const [cx, cy, cw, ch] = TILES.ceiling;
  dim(0.5, cx - 2, cy - 2, cw + 4, ch * 0.28 - 18);
  dim(0.5, cx - 2, cy + ch * 0.28 + 22, cw + 4, ch * 0.44 - 44);
  dim(0.5, cx - 2, cy + ch * 0.72 + 22, cw + 4, ch * 0.28 - 18);
  dim(0.5, cx - 2, cy + ch * 0.28 - 20, cw / 2 - 20, 42);
  dim(0.5, cx + cw / 2 + 22, cy + ch * 0.28 - 20, cw / 2 - 20, 42);
  dim(0.5, cx - 2, cy + ch * 0.72 - 20, cw / 2 - 20, 42);
  dim(0.5, cx + cw / 2 + 22, cy + ch * 0.72 - 20, cw / 2 - 20, 42);
  for (const i of [0, 1, 2]) {
    const [x, y, , h] = TILES.price(i);
    dim(0.55, x - 2, y - 2, 71, h + 4);
  }
  dim(0.42, TILES.slab[0] - 2, TILES.slab[1] - 2, TILES.slab[2] + 4, TILES.slab[3] + 4);
}
