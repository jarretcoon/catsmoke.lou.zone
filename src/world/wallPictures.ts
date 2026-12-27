// The pictures on the walls of every building that has no front of its own: shops, motels, offices, warehouses, garages. Each shows 24 metres of wall, six
// bays that all differ, 85 pixels to the metre, so that a street of them does not read as one window copied forty times. Painted here from nothing (no
// photograph), from a hash of the bay and never from Math.random: the same picture on every machine. Metres, y up from the foot of the picture.
//
// By day a shop is darker than the street: what is in the window is seen through glass that holds the sky, so every room is mixed towards the glass. The
// second canvas is what is lit at night, on black.

export type Paint2D = CanvasRenderingContext2D;
export type WallKind = 'shop' | 'glass' | 'stucco' | 'motel' | 'boarded' | 'panel' | 'garage';
export const WALL_W = 2048;
export const WALL_H = 512;
/** Metres of wall in a picture. A wall takes whole bays of it (buildingGen.ts FACADE_BAYS), so no window is cut at a corner. */
export const WALL_M = 24;
/** A row of shops is twice as long, twelve windows that all differ, on a canvas twice as wide. */
export const SHOPS_M = 48;

export const hash = (a: number, b: number, c: number): number => {
  let h = (Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b) ^ Math.imul(c + 1, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const hex = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
export const mix = (a: string, b: string, f: number): string => {
  const [p, q] = [hex(a), hex(b)];
  return `rgb(${p.map((v, i) => Math.round(v * (1 - f) + q[i] * f)).join(',')})`;
};

/** A rectangle of a canvas in metres: `sx`, `sy` pixels to the metre, x from pixel `x0`, y up from pixel `foot`. */
export class Pen {
  readonly g: Paint2D;
  readonly sx: number;
  readonly sy: number;
  readonly x0: number;
  readonly foot: number;
  /** This picture goes on its wall right to left (addWalls in buildingGen.ts runs along the outline, and from the street that is leftward): its words are painted back to front. */
  readonly mirrored: boolean;
  constructor(g: Paint2D, sx: number, sy: number, x0: number, foot: number, mirrored = false) {
    this.mirrored = mirrored;
    this.g = g;
    this.sx = sx;
    this.sy = sy;
    this.x0 = x0;
    this.foot = foot;
  }
  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.g.fillStyle = color;
    this.g.fillRect(this.x0 + x * this.sx, this.foot - (y + h) * this.sy, w * this.sx, h * this.sy);
  }
  /** `low` at the foot to `high` at the head. */
  fade(x: number, y: number, w: number, h: number, low: string, high: string): void {
    const f = this.g.createLinearGradient(0, this.foot - y * this.sy, 0, this.foot - (y + h) * this.sy);
    f.addColorStop(0, low);
    f.addColorStop(1, high);
    this.rect(x, y, w, h, f as unknown as string);
  }
  poly(points: ReadonlyArray<readonly [number, number]>, color: string): void {
    this.g.fillStyle = color;
    this.g.beginPath();
    points.forEach(([x, y], i) => (i ? this.g.lineTo(this.x0 + x * this.sx, this.foot - y * this.sy) : this.g.moveTo(this.x0 + x * this.sx, this.foot - y * this.sy)));
    this.g.fill();
  }
  dot(x: number, y: number, rx: number, ry: number, color: string): void {
    this.g.fillStyle = color;
    this.g.beginPath();
    this.g.ellipse(this.x0 + x * this.sx, this.foot - y * this.sy, rx * this.sx, ry * this.sy, 0, 0, 7);
    this.g.fill();
  }
  text(s: string, x: number, y: number, tall: number, wide: number, color: string, font = 'bold {}px Arial, Helvetica, sans-serif'): void {
    this.g.fillStyle = color;
    this.g.textAlign = 'center';
    this.g.textBaseline = 'middle';
    this.g.font = font.replace('{}', String(Math.round(tall * this.sy)));
    if (!this.mirrored) {
      this.g.fillText(s, this.x0 + x * this.sx, this.foot - y * this.sy, wide * this.sx);
      return;
    }
    this.g.save();
    this.g.translate(this.x0 + x * this.sx, this.foot - y * this.sy);
    this.g.scale(-1, 1);
    this.g.fillText(s, 0, 0, wide * this.sx);
    this.g.restore();
  }
  /** Draws only inside a rectangle. */
  inside(x: number, y: number, w: number, h: number, draw: () => void): void {
    this.g.save();
    this.g.beginPath();
    this.g.rect(this.x0 + x * this.sx, this.foot - (y + h) * this.sy, w * this.sx, h * this.sy);
    this.g.clip();
    draw();
    this.g.restore();
  }
}

/** The grain of plaster or concrete over the whole picture: a small tile of noise, many times. */
export function grain(g: Paint2D, base: string, amp: number, seed: number): void {
  const { width: w, height: h } = g.canvas;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const N = 128;
  const tile = document.createElement('canvas');
  tile.width = tile.height = N;
  const t = tile.getContext('2d')!;
  const px = t.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const v = hash(i % N, (i / N) | 0, seed) - 0.5;
    px.data.fill(v > 0 ? 255 : 0, i * 4, i * 4 + 3);
    px.data[i * 4 + 3] = Math.abs(v) * 2 * amp;
  }
  t.putImageData(px, 0, 0);
  g.fillStyle = g.createPattern(tile, 'repeat')!;
  g.fillRect(0, 0, w, h);
}

export const CLOTH = ['#b8433a', '#2f5f8f', '#e8e4da', '#26282e', '#d9a23c', '#5f8a56', '#8a4f84', '#3f8a8c', '#d8795a', '#6b6f78'];
const SKIN = ['#d8b294', '#a87858', '#7a5238', '#c99a78'];

export interface Bay {
  d: Pen;
  l: Pen;
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
}
/** A thing in a room: as it is in the room's light at night, and dimmed behind the glass by day. */
export const both = (b: Bay, dim: number, draw: (p: Pen, c: (color: string) => string) => void): void => {
  draw(b.d, (c) => mix(c, '#3a4750', dim));
  draw(b.l, (c) => mix(c, '#1c140b', 0.28));
};
export const room = (b: Bay, wall: string, floor: string): void => {
  b.d.fade(b.x, b.y, b.w, b.h, mix(floor, '#28323a', 0.6), mix(wall, '#35424b', 0.55));
  b.l.fade(b.x, b.y, b.w, b.h, mix(floor, '#1c140b', 0.35), mix(wall, '#ffe2ae', 0.35));
  for (let i = 0; i < 4; i++) both(b, 0.15, (p) => p.rect(b.x + b.w * (0.08 + i * 0.24), b.y + b.h * 0.93, b.w * 0.13, b.h * 0.025, '#fff6df'));
};
/** Somebody dressed up to be looked at: a dummy has no face, a guest has hair. */
export function figure(p: Pen, x: number, y: number, tall: number, top: string, legs: string, skin: string, hair: string | null, arm: number): void {
  const u = tall / 7.5;
  p.rect(x - 0.85 * u, y, 0.72 * u, 3.6 * u, legs);
  p.rect(x + 0.12 * u, y, 0.72 * u, 3.6 * u, legs);
  p.poly([[x - 0.95 * u, y + 3.4 * u], [x + 0.95 * u, y + 3.4 * u], [x + 1.25 * u, y + 6 * u], [x - 1.25 * u, y + 6 * u]], top);
  p.poly([[x - 1.2 * u, y + 5.95 * u], [x - 0.75 * u, y + 5.95 * u], [x - (1.05 + arm) * u, y + 3.3 * u], [x - (1.5 + arm) * u, y + 3.4 * u]], top);
  p.poly([[x + 1.2 * u, y + 5.95 * u], [x + 0.75 * u, y + 5.95 * u], [x + (1.15 + arm * 1.6) * u, y + 3.9 * u], [x + (1.6 + arm * 1.6) * u, y + 4 * u]], top);
  p.rect(x - 0.22 * u, y + 5.9 * u, 0.44 * u, 0.5 * u, skin);
  p.dot(x, y + 6.8 * u, 0.48 * u, 0.62 * u, skin);
  if (hair) p.dot(x, y + 7.08 * u, 0.55 * u, 0.42 * u, hair);
}

/** What is in the twelve windows of a row of shops: clothes, a diner, bottles, an office, souvenirs, a papered-over window; a laundry, a barber, a pizza counter, a florist, a
 * pawnbroker, a gym. Each fits 3.28 by 2.28 metres. */
export const ROOMS: ReadonlyArray<(b: Bay) => void> = [
  // clothes: three dummies on a step before a rail of shirts
  (b) => {
    room(b, '#cfc6b6', '#8d7a62');
    for (let i = 0; i < 16; i++) both(b, 0.42, (p, c) => p.rect(b.x + 0.2 + i * 0.19, b.y + 1.05, 0.15, 0.72, c(CLOTH[(i * 7 + b.seed) % CLOTH.length])));
    both(b, 0.3, (p, c) => { p.rect(b.x + 0.1, b.y + 1.78, b.w - 0.2, 0.03, c('#d8d8d8')); p.rect(b.x, b.y, b.w, 0.22, c('#e6dfd2')); });
    ([[0.62, 3, 5, 0.1], [1.72, 0, 3, 0.5], [2.8, 7, 2, 0.2]] as const).forEach(([x, top, legs, arm]) => both(b, 0.2, (p, c) => figure(p, b.x + x, b.y + 0.22, 1.72, c(CLOTH[top]), c(CLOTH[legs]), c('#e9e2d6'), null, arm)));
  },
  // a diner: lamps over the booths, people at the tables, the counter behind
  (b) => {
    room(b, '#a8573c', '#5a3a2a');
    both(b, 0.4, (p, c) => { p.rect(b.x, b.y + 1.0, b.w, 0.75, c('#d9b27a')); p.rect(b.x, b.y + 1.0, b.w, 0.05, c('#7a4a2a')); });
    for (let i = 0; i < 3; i++) {
      const x = b.x + 0.35 + i * 1.1;
      both(b, 0.18, (p, c) => {
        p.rect(x + 0.3, b.y + 2.0, 0.02, 0.6, c('#1c1c1c'));
        p.poly([[x + 0.12, b.y + 1.86], [x + 0.5, b.y + 1.86], [x + 0.38, b.y + 2.06], [x + 0.24, b.y + 2.06]], c('#e8b84a'));
        p.rect(x - 0.14, b.y, 0.2, 1.02, c('#8f2a2a'));
        p.rect(x + 0.1, b.y + 0.62, 0.62, 0.05, c('#e9dcc2'));
        p.rect(x + 0.38, b.y, 0.05, 0.62, c('#555555'));
        if (hash(b.seed, i, 1) < 0.75) figure(p, x + 0.2, b.y - 0.2, 1.45, c(CLOTH[(b.seed + i * 3) % CLOTH.length]), c('#2a2d33'), c(SKIN[(b.seed + i) % 4]), c(['#2a1c12', '#6a4424', '#c8a860'][i]), 0.2);
      });
    }
  },
  // bottles and boxes to the ceiling, a cooler with a lit header
  (b) => {
    room(b, '#c8c4b8', '#77726a');
    for (let r = 0; r < 4; r++) {
      both(b, 0.28, (p, c) => p.rect(b.x + 0.1, b.y + 0.42 + r * 0.52, 2.1, 0.03, c('#efe9da')));
      for (let i = 0; i < 17; i++) both(b, 0.22, (p, c) => p.rect(b.x + 0.14 + i * 0.12, b.y + 0.45 + r * 0.52, 0.085, 0.2 + hash(i, r, b.seed) * 0.2, c(CLOTH[Math.floor(hash(r, i, b.seed + 3) * CLOTH.length)])));
    }
    both(b, 0.12, (p, c) => { p.rect(b.x + 2.35, b.y, 1.05, 2.4, c('#dfe9ee')); p.rect(b.x + 2.35, b.y + 1.98, 1.05, 0.3, c('#c22a2a')); });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) both(b, 0.15, (p, c) => p.rect(b.x + 2.42 + i * 0.12, b.y + 0.2 + r * 0.46, 0.085, 0.3, c(['#2f7f4f', '#c8342c', '#e0a52c', '#2f5fa8'][(i + r) % 4])));
    both(b, 0.12, (p, c) => p.text('COLD DRINKS', b.x + 2.8, b.y + 2.12, 0.17, 0.85, c('#ffffff')));
  },
  // an office to the street: blinds half down, a plant, a desk
  (b) => {
    room(b, '#b9c0c0', '#666a68');
    both(b, 0.35, (p, c) => { p.rect(b.x + 1.3, b.y + 0.7, 1.7, 0.08, c('#8a6a48')); p.rect(b.x + 1.8, b.y + 0.78, 0.55, 0.4, c('#22262b')); p.rect(b.x + 1.35, b.y, 0.08, 0.7, c('#5c4630')); p.rect(b.x + 2.9, b.y, 0.08, 0.7, c('#5c4630')); });
    both(b, 0.3, (p, c) => { p.rect(b.x + 0.42, b.y, 0.36, 0.42, c('#d9d2c4')); for (let i = 0; i < 9; i++) p.dot(b.x + 0.6 + Math.cos(i * 2.4) * 0.26, b.y + 0.75 + (i % 4) * 0.17, 0.2, 0.09, c(i % 2 ? '#4f7a3e' : '#3b6231')); });
    for (let r = 0; r < 15; r++) both(b, 0.1, (p, c) => p.rect(b.x, b.y + b.h - 0.08 - r * 0.075, b.w, 0.045, c('#dcd8cc')));
  },
  // souvenirs: shirts on the wall, a stand of cards, caps
  (b) => {
    room(b, '#d9b86a', '#7a6440');
    for (let i = 0; i < 6; i++) {
      const [x, y, k] = [b.x + 0.35 + (i % 3) * 0.72, b.y + 1.05 + (i > 2 ? 0.78 : 0), (i * 3 + b.seed) % CLOTH.length];
      both(b, 0.16, (p, c) => { p.poly([[x - 0.18, y], [x + 0.18, y], [x + 0.18, y + 0.42], [x + 0.31, y + 0.36], [x + 0.35, y + 0.5], [x + 0.12, y + 0.62], [x - 0.12, y + 0.62], [x - 0.35, y + 0.5], [x - 0.31, y + 0.36], [x - 0.18, y + 0.42]], c(CLOTH[k])); p.text(['LV', '702', 'LUCKY', '777', 'VEGAS', '21'][i], x, y + 0.32, 0.15, 0.3, c(k === 2 ? '#a02020' : '#ffffff')); });
    }
    for (let r = 0; r < 6; r++) for (let i = 0; i < 5; i++) both(b, 0.16, (p, c) => p.rect(b.x + 2.5 + i * 0.17, b.y + 0.35 + r * 0.29, 0.14, 0.2, c(CLOTH[(i * 5 + r * 3) % CLOTH.length])));
    both(b, 0.2, (p, c) => { p.rect(b.x + 2.9, b.y, 0.05, 0.35, c('#cccccc')); p.rect(b.x, b.y, 2.2, 0.7, c('#6a4a2c')); });
    for (let i = 0; i < 6; i++) both(b, 0.18, (p, c) => { p.dot(b.x + 0.25 + i * 0.36, b.y + 0.76, 0.14, 0.11, c(CLOTH[(i * 2 + 1) % CLOTH.length])); });
  },
  // a window papered over with a picture of the desert at sundown
  (b) => {
    for (const [p, dim] of [[b.d, 0.12], [b.l, 0.45]] as const) {
      const c = (q: string): string => mix(q, p === b.d ? '#3a4750' : '#000000', dim);
      p.fade(b.x, b.y, b.w, b.h, c('#e8763a'), c('#5a2a6a'));
      p.dot(b.x + b.w * 0.5, b.y + 1.15, 0.62, 0.62, c('#ffd25a'));
      for (let i = 0; i < 4; i++) p.rect(b.x, b.y + 0.72 + i * 0.16, b.w, 0.03 + i * 0.012, c('#d8603a'));
      p.poly([[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + 0.75], [b.x + 2.7, b.y + 1.0], [b.x + 2.1, b.y + 0.62], [b.x + 1.2, b.y + 0.85], [b.x + 0.5, b.y + 0.55], [b.x, b.y + 0.8]], c('#2c1838'));
      for (const x of [0.55, 2.85]) {
        p.poly([[b.x + x - 0.035, b.y + 0.3], [b.x + x + 0.035, b.y + 0.3], [b.x + x + 0.06, b.y + 1.95], [b.x + x + 0.01, b.y + 1.95]], c('#1a0f24'));
        for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI * 1.25 - 0.4; p.poly([[b.x + x, b.y + 1.99], [b.x + x + Math.cos(a) * 0.28, b.y + 1.98 + Math.sin(a) * 0.24], [b.x + x + Math.cos(a) * 0.52, b.y + 1.86 + Math.sin(a) * 0.22], [b.x + x + Math.cos(a) * 0.26, b.y + 1.92 + Math.sin(a) * 0.2]], c('#1a0f24')); }
      }
    }
  },
  // a laundry: two rows of round doors, the wash going round behind them, a bench
  (b) => {
    room(b, '#bcd3d6', '#8d8f90');
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const [x, y] = [b.x + 0.12 + i * 0.78, b.y + 0.02 + r * 0.92];
      both(b, 0.16, (p, c) => {
        p.rect(x, y, 0.72, 0.87, c('#e9ecec'));
        p.rect(x, y + 0.74, 0.72, 0.13, c('#4a6f9a'));
        p.dot(x + 0.36, y + 0.4, 0.29, 0.29, c('#9aa2a6'));
        p.dot(x + 0.36, y + 0.4, 0.23, 0.23, c('#2a3a44'));
        p.dot(x + 0.36 + (hash(i, r, 5) - 0.5) * 0.16, y + 0.32, 0.17, 0.11, c(CLOTH[(i * 3 + r * 5 + b.seed) % CLOTH.length]));
      });
    }
    both(b, 0.08, (p, c) => { p.rect(b.x + 0.5, b.y + 1.9, b.w - 1, 0.26, c('#1f4e8c')); p.text('COIN LAUNDRY', b.x + b.w / 2, b.y + 2.03, 0.19, 1.9, c('#ffffff')); });
  },
  // a barber: a mirror and a lamp for each chair, somebody in one of them
  (b) => {
    room(b, '#d8cdb8', '#4a4642');
    for (let i = 0; i < 3; i++) {
      const x = b.x + 0.28 + i * 1.02;
      both(b, 0.2, (p, c) => {
        p.rect(x, b.y + 1.0, 0.72, 0.95, c('#5a3a24'));
        p.rect(x + 0.05, b.y + 1.05, 0.62, 0.85, c('#b7c9d0'));
        p.rect(x + 0.1, b.y + 1.98, 0.52, 0.06, c('#fff2cc'));
        p.rect(x - 0.05, b.y + 0.86, 0.82, 0.07, c('#7a5232'));
        p.rect(x + 0.3, b.y + 0.05, 0.1, 0.35, c('#a8adb0'));
        p.rect(x + 0.08, b.y + 0.02, 0.54, 0.05, c('#a8adb0'));
        p.rect(x + 0.06, b.y + 0.38, 0.58, 0.16, c('#8f2a2a'));
        p.rect(x + 0.02, b.y + 0.5, 0.16, 0.66, c('#a53232'));
        if (i === 1) { p.poly([[x + 0.12, b.y + 0.5], [x + 0.62, b.y + 0.5], [x + 0.5, b.y + 1.12], [x + 0.24, b.y + 1.12]], c('#f2f2ee')); p.dot(x + 0.36, b.y + 1.27, 0.1, 0.13, c(SKIN[1])); p.dot(x + 0.36, b.y + 1.35, 0.11, 0.08, c('#20160f')); }
      });
    }
    both(b, 0.1, (p, c) => { for (let k = 0; k < 7; k++) p.poly([[b.x + 0.05, b.y + 1.0 + k * 0.13], [b.x + 0.19, b.y + 1.06 + k * 0.13], [b.x + 0.19, b.y + 1.12 + k * 0.13], [b.x + 0.05, b.y + 1.06 + k * 0.13]], c(['#c8342c', '#ffffff', '#2f5fa8'][k % 3])); });
  },
  // a pizza counter: the menu over it in three boards, pies under glass, the cook
  (b) => {
    room(b, '#8f3a2c', '#5b4a3c');
    for (let i = 0; i < 3; i++) both(b, 0.1, (p, c) => {
      const x = b.x + 0.12 + i * 1.04;
      p.rect(x, b.y + 1.5, 0.96, 0.62, c('#1d1a18'));
      p.rect(x + 0.06, b.y + 1.98, 0.5, 0.07, c('#f0b83c'));
      for (let r = 0; r < 5; r++) { p.rect(x + 0.06, b.y + 1.58 + r * 0.075, 0.3 + hash(i, r, 9) * 0.28, 0.028, c('#efe6d2')); p.rect(x + 0.78, b.y + 1.58 + r * 0.075, 0.1, 0.028, c('#f0b83c')); }
    });
    both(b, 0.2, (p, c) => { figure(p, b.x + 2.35, b.y - 0.15, 1.7, c('#f4f2ec'), c('#303338'), c(SKIN[0]), null, 0.4); p.dot(b.x + 2.35, b.y + 1.5, 0.15, 0.12, c('#ffffff')); });
    both(b, 0.16, (p, c) => {
      p.rect(b.x, b.y, b.w, 0.62, c('#c8b08a'));
      p.rect(b.x, b.y + 0.62, 2.0, 0.42, c('#d9e4e6'));
      for (let i = 0; i < 4; i++) { p.dot(b.x + 0.28 + i * 0.48, b.y + 0.76, 0.2, 0.07, c('#d89a3c')); p.dot(b.x + 0.28 + i * 0.48, b.y + 0.775, 0.16, 0.05, c(i % 2 ? '#c8442c' : '#e8c860')); }
      p.rect(b.x, b.y + 1.02, 2.0, 0.035, c('#b9bdc0'));
      for (let i = 0; i < 9; i++) p.rect(b.x + i * 0.38, b.y + 0.1, 0.19, 0.2, c('#a5322a'));
    });
  },
  // a florist: buckets on steps, every colour, a wreath at the back
  (b) => {
    room(b, '#dfe6d2', '#6b6a5c');
    both(b, 0.24, (p, c) => { p.dot(b.x + 2.62, b.y + 1.72, 0.36, 0.36, c('#3f6b38')); p.dot(b.x + 2.62, b.y + 1.72, 0.19, 0.19, c('#cfd6c2')); for (let k = 0; k < 9; k++) p.dot(b.x + 2.62 + Math.cos(k * 0.7) * 0.28, b.y + 1.72 + Math.sin(k * 0.7) * 0.28, 0.055, 0.055, c(k % 2 ? '#e8e0f0' : '#d8486a')); });
    for (let r = 2; r >= 0; r--) {
      both(b, 0.26, (p, c) => p.rect(b.x, b.y, b.w, 0.14 + r * 0.4, c(['#8a6a48', '#7b5d3e', '#6d5136'][r])));
      for (let i = 0; i < 7; i++) both(b, 0.14, (p, c) => {
        const [x, y] = [b.x + 0.26 + i * 0.46, b.y + 0.14 + r * 0.4];
        p.poly([[x - 0.1, y], [x + 0.1, y], [x + 0.14, y + 0.24], [x - 0.14, y + 0.24]], c('#c5cbce'));
        const bloom = ['#e0455e', '#f2c23c', '#f4eef6', '#c85ab8', '#f08a3c', '#7a5ac8', '#f7a8bc'][(i * 3 + r * 2) % 7];
        for (let k = 0; k < 7; k++) p.dot(x + (hash(k, i, r) - 0.5) * 0.34, y + 0.24 + hash(i, k, r + 7) * 0.12, 0.07, 0.06, c('#4c7a3c'));
        for (let k = 0; k < 10; k++) p.dot(x + (hash(k, i, r + 20) - 0.5) * 0.36, y + 0.32 + hash(i, k, r + 27) * 0.2, 0.052, 0.05, c(bloom));
      });
    }
  },
  // a pawnbroker: guitars on the wall, a shelf of screens, watches on a tray
  (b) => {
    room(b, '#7f7568', '#4d443a');
    for (let i = 0; i < 5; i++) both(b, 0.16, (p, c) => {
      const x = b.x + 0.32 + i * 0.44;
      const wood = c(['#c8742c', '#1e1e22', '#a3202a', '#e0c07a', '#2f5f8f'][i]);
      p.rect(x - 0.025, b.y + 1.45, 0.05, 0.62, c('#4a2e1c'));
      p.rect(x - 0.05, b.y + 2.04, 0.1, 0.14, c('#2a1c12'));
      p.dot(x, b.y + 1.2, 0.17, 0.2, wood);
      p.dot(x, b.y + 1.42, 0.12, 0.13, wood);
      p.dot(x, b.y + 1.27, 0.045, 0.05, c('#17110c'));
    });
    for (let r = 0; r < 3; r++) both(b, 0.12, (p, c) => { p.rect(b.x + 2.45, b.y + 0.72 + r * 0.5, 0.74, 0.44, c('#141518')); p.rect(b.x + 2.49, b.y + 0.77 + r * 0.5, 0.66, 0.35, c(['#4aa0d8', '#58b878', '#d8a04a'][r])); });
    both(b, 0.18, (p, c) => {
      p.rect(b.x, b.y, b.w, 0.55, c('#5c3f28'));
      p.rect(b.x, b.y + 0.55, 2.3, 0.1, c('#16305a'));
      for (let i = 0; i < 14; i++) p.dot(b.x + 0.12 + i * 0.16, b.y + 0.6, 0.045, 0.04, c(i % 3 ? '#e8c860' : '#dfe4e8'));
    });
    both(b, 0.06, (p, c) => p.text('CASH FOR GOLD', b.x + 1.3, b.y + 0.28, 0.26, 2.3, c('#f7d23c')));
  },
  // a gym: people on the machines along the window, a mirror behind
  (b) => {
    room(b, '#8fa0ac', '#33363a');
    both(b, 0.3, (p, c) => { p.rect(b.x + 0.1, b.y + 1.0, b.w - 0.2, 1.05, c('#b5c4cc')); p.rect(b.x, b.y + 2.06, b.w, 0.07, c('#e0382c')); });
    for (let i = 0; i < 3; i++) {
      const x = b.x + 0.25 + i * 1.05;
      both(b, 0.16, (p, c) => {
        p.poly([[x - 0.1, b.y + 0.1], [x + 0.72, b.y + 0.1], [x + 0.72, b.y + 0.24], [x - 0.1, b.y + 0.18]], c('#1b1d20'));
        p.rect(x + 0.66, b.y + 0.2, 0.06, 1.0, c('#54595e'));
        p.rect(x + 0.44, b.y + 1.02, 0.3, 0.05, c('#54595e'));
        p.rect(x + 0.56, b.y + 1.16, 0.2, 0.16, c('#35c0e0'));
        if (i !== 1) figure(p, x + 0.26, b.y + 0.2, 1.62, c(CLOTH[i ? 7 : 4]), c(i ? '#20242c' : '#5a2f6a'), c(SKIN[i]), c(i ? '#2a1c12' : '#8a5a2c'), 0.7);
      });
    }
  },
];

/** The sky in a pane: paler to the top, with a slanting streak. */
export function shine(p: Pen, x: number, y: number, w: number, h: number, k = 1): void {
  p.fade(x, y, w, h, 'rgba(120,150,170,0)', `rgba(176,200,214,${0.5 * k})`);
  p.inside(x, y, w, h, () => {
    p.poly([[x + w * 0.1, y], [x + w * 0.3, y], [x + w * 0.62, y + h], [x + w * 0.42, y + h]], `rgba(214,228,236,${0.16 * k})`);
    p.poly([[x + w * 0.36, y], [x + w * 0.42, y], [x + w * 0.74, y + h], [x + w * 0.68, y + h]], `rgba(214,228,236,${0.12 * k})`);
  });
}

function shop(d: Pen, l: Pen): void {
  grain(d.g, '#ecebe6', 26, 11);
  for (let i = 0; i < ROOMS.length; i++) {
    const x = i * 4 + 0.42;
    const w = 3.42;
    // the pier: a base, a joint, its shaded side
    d.rect(i * 4, 0, 0.42, 3.72, '#e2ded5');
    d.rect(i * 4 + 0.36, 0, 0.06, 3.72, '#b3aea3');
    d.rect(i * 4, 0, 0.42, 0.5, '#a9a297');
    // under the window: tile, and the sill
    d.fade(x, 0, w, 0.48, '#6e685f', '#8b857a');
    for (let k = 1; k < 9; k++) d.rect(x + (w * k) / 9, 0, 0.012, 0.44, '#5a554d');
    d.rect(x - 0.03, 0.44, w + 0.06, 0.09, '#d6d2c8');
    d.rect(x - 0.02, 0.5, w + 0.04, 3.02, '#2b3036');
    const b: Bay = { d, l, x: x + 0.07, y: 0.58, w: w - 0.14, h: 2.28, seed: i * 5 + 2 };
    d.inside(b.x, b.y, b.w, b.h, () => l.inside(b.x, b.y, b.w, b.h, () => ROOMS[i](b)));
    shine(d, b.x, b.y, b.w, b.h, i === 5 ? 0.6 : 1);
    // the panes over the transom
    d.fade(x + 0.07, 2.95, w - 0.14, 0.48, '#4d5f6b', '#8ea5b2');
    l.fade(x + 0.07, 2.95, w - 0.14, 0.48, '#4a3a20', '#8a6c3c');
    for (const f of [1 / 3, 2 / 3]) { d.rect(x + w * f - 0.025, 0.55, 0.05, 2.9, '#23272c'); l.rect(x + w * f - 0.025, 0.55, 0.05, 2.9, '#000'); }
    d.rect(x, 3.5, w, 0.22, '#8d897f');
    d.rect(x, 3.5, w, 0.05, '#5f5c55');
  }
  // the board over the shops: joints, a drip edge, the shadow under the cornice
  d.rect(0, 3.72, SHOPS_M, 1.75, '#dedad0');
  d.fade(0, 3.72, SHOPS_M, 0.16, '#a29d92', '#dedad0');
  for (let k = 0; k < 24; k++) d.rect(k * 2, 3.86, 0.018, 1.5, '#bfbab0');
  d.rect(0, 5.42, SHOPS_M, 0.1, '#8b877e');
  d.fade(0, 5.52, SHOPS_M, 0.28, '#f6f4ee', '#d3cfc5');
  for (let k = 0; k < 24; k++) l.fade(k * 2 + 0.6, 3.76, 0.8, 1.2, '#6a5632', '#0a0804');
}

function pane(d: Pen, l: Pen, x: number, y: number, w: number, h: number, seed: number, light: number): void {
  const lit = hash(seed, 1, 43) < light;
  const curtain = ['#cfc4ae', '#b9a68a', '#d8d2c6', '#9fa8a4'][Math.floor(hash(seed, 2, 41) * 4)];
  const open = hash(seed, 3, 42); // how far the curtains are drawn apart
  d.fade(x, y, w, h, '#28323a', '#4a5b68');
  if (lit) l.fade(x, y, w, h, '#7a5526', '#d29a52');
  const half = (w / 2) * (1 - open * 0.75);
  for (const s of [0, 1]) for (let k = 0; k < 6; k++) {
    const cx = s ? x + w - half + (half * k) / 6 : x + (half * k) / 6;
    d.rect(cx, y, half / 6 + 0.004, h, mix(curtain, '#39454d', k % 2 ? 0.42 : 0.3));
    if (lit) l.rect(cx, y, half / 6 + 0.004, h, k % 2 ? '#a8763a' : '#bd8846');
  }
  if (lit && open > 0.45) l.rect(x + w * 0.44, y + h * 0.3, w * 0.12, h * 0.22, '#ffe9b8');
  shine(d, x, y, w, h, 0.85);
}

function stucco(d: Pen, l: Pen, kind: WallKind): void {
  const boards = kind === 'boarded';
  const door = kind === 'motel'; // each room has its own door to the walk outside
  grain(d.g, '#f0eee8', 30, boards ? 23 : 22);
  for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) {
    const seed = f * 6 + i + (boards ? 50 : door ? 80 : 0);
    const y = f * 3.4 + 0.95;
    const x = i * 4 + (door ? 0.45 : 1.05);
    const w = door ? 1.75 : 1.9;
    // rain has run down from the sill's ends
    for (const s of [x + 0.05, x + w - 0.1]) d.fade(s, y - 0.75, 0.07, 0.6, 'rgba(120,112,98,0)', 'rgba(120,112,98,0.35)');
    d.rect(x - 0.12, y - 0.1, w + 0.24, 1.78, '#ffffff');
    d.rect(x - 0.12, y + 1.62, w + 0.24, 0.06, '#c6c1b6');
    d.rect(x, y, w, 1.58, '#23292f');
    if (boards) {
      for (let k = 0; k < 2; k++) for (let r = 0; r < 24; r++) d.rect(x + 0.03 + (k * w) / 2, y + 0.03 + r * 0.064, w / 2 - 0.05, 0.062, mix('#b08d5c', '#8a6a40', hash(r, k, seed)));
      for (const [u, v] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) d.dot(x + w * u, y + 1.58 * v, 0.02, 0.02, '#4a3a26');
    } else {
      pane(d, l, x + 0.05, y + 0.05, w - 0.1, 1.48, seed, door ? 0.5 : 0.35);
      d.rect(x + w / 2 - 0.03, y, 0.06, 1.58, '#e4e2dc');
      l.rect(x + w / 2 - 0.03, y, 0.06, 1.58, '#000');
    }
    d.rect(x - 0.18, y - 0.16, w + 0.36, 0.1, '#fbfaf6');
    d.fade(x - 0.18, y - 0.34, w + 0.36, 0.18, 'rgba(110,104,92,0)', 'rgba(110,104,92,0.55)');
    // the room's own cooler under every third window
    if (seed % 3 === 1 && !door) {
      d.rect(x + 0.35, y - 0.72, 1.2, 0.46, '#c9c6bd');
      for (let k = 0; k < 7; k++) d.rect(x + 0.4, y - 0.68 + k * 0.06, 1.1, 0.024, '#85837c');
    }
    // a shallow balcony on some of the upper windows
    if (f && !door && !boards && i % 3 === 1) {
      d.fade(x - 0.3, y - 0.42, w + 0.6, 0.2, 'rgba(110,104,92,0)', 'rgba(90,84,74,0.6)');
      d.rect(x - 0.3, y - 0.24, w + 0.6, 0.14, '#fbfaf6');
      for (let k = 0; k <= 16; k++) d.rect(x - 0.28 + (k * (w + 0.54)) / 16, y - 0.1, 0.022, 0.72, '#2e2c2a');
      d.rect(x - 0.3, y + 0.6, w + 0.6, 0.05, '#2e2c2a');
    }
    // the room's door on the walk, with its number and a lamp
    if (door) {
      const c = '#6f5a4c';
      const s = f * 3.4;
      d.rect(i * 4 + 2.72, s, 1.02, 2.2, '#f7f5ef');
      d.rect(i * 4 + 2.79, s, 0.88, 2.12, c);
      for (const [px, py, pw, ph] of [[0.12, 0.2, 0.64, 0.7], [0.12, 1.08, 0.64, 0.85]]) { d.rect(i * 4 + 2.79 + px, s + py, pw, ph, mix(c, '#000000', 0.25)); d.rect(i * 4 + 2.82 + px, s + 0.02 + py, pw - 0.05, ph - 0.05, c); }
      d.dot(i * 4 + 3.56, s + 1.0, 0.03, 0.03, '#d8c070');
      d.text(String((f + 1) * 100 + i + 1), i * 4 + 3.23, s + 1.8, 0.16, 0.4, '#f0e6c8');
      d.rect(i * 4 + 2.5, s + 1.8, 0.12, 0.22, '#4a4a46');
      l.rect(i * 4 + 2.5, s + 1.8, 0.12, 0.22, '#ffe6b0');
      l.fade(i * 4 + 2.2, s + 0.9, 0.75, 0.9, '#0a0703', '#5a4526');
    }
  }
}

function glass(d: Pen, l: Pen): void {
  grain(d.g, '#e6e6e3', 18, 33);
  for (let f = 0; f < 2; f++) {
    const y = f * 3.4;
    d.fade(0, y, WALL_M, 0.95, '#c9c9c4', '#ecece8');
    d.rect(0, y + 0.86, WALL_M, 0.1, '#8c9294');
    for (let i = 0; i < 16; i++) {
      const seed = f * 16 + i;
      const x = i * 1.5;
      const on = hash(seed >> 1, f, 60) < 0.42;
      d.fade(x, y + 0.96, 1.5, 2.2, '#25323b', '#5c7686');
      if (on) {
        l.fade(x, y + 0.96, 1.5, 2.2, '#3a444a', '#c4d2d4');
        for (const u of [0.15, 0.85]) l.rect(x + u, y + 2.98, 0.45, 0.05, '#ffffff');
        l.rect(x + 0.2 + hash(seed, 1, 61) * 0.5, y + 0.96, 0.6, 0.7, '#20282c');
      }
      const down = [0, 0.35, 0.8, 1.3, 0.55, 0][Math.floor(hash(seed, 2, 62) * 6)];
      for (let r = 0; r * 0.09 < down; r++) { d.rect(x, y + 3.1 - r * 0.09, 1.5, 0.055, '#a9b1b2'); if (on) l.rect(x, y + 3.1 - r * 0.09, 1.5, 0.055, '#8f9c9e'); }
      // the sky with its clouds, all along the wall
      const cloud = 0.5 + 0.5 * Math.sin(i * 0.9 + f * 2.1) * Math.sin(i * 0.37 + 1);
      d.fade(x, y + 0.96, 1.5, 2.2, 'rgba(150,176,192,0.05)', `rgba(196,214,224,${(0.22 + cloud * 0.4).toFixed(2)})`);
      d.rect(x - 0.03, y + 0.96, 0.06, 2.2, i % 2 ? '#3d474d' : '#a7adae');
      l.rect(x - 0.03, y + 0.96, 0.06, 2.2, '#000');
    }
    d.rect(0, y + 3.14, WALL_M, 0.08, '#6f777a');
    d.fade(0, y + 3.22, WALL_M, 0.18, '#a9aaa6', '#d6d6d2');
  }
}

function panel(d: Pen, l: Pen): void {
  grain(d.g, '#ebe8e0', 22, 44);
  for (let i = 0; i < 4; i++) {
    const x = i * 6;
    d.rect(x, 0, 0.05, 8, '#9c988e');
    d.rect(x + 0.05, 0, 0.03, 8, '#f8f6f0');
    if (i % 2 === 0) {
      // a loading door: slats, a dock bumper either side, the lamp over it
      d.rect(x + 1.2, 0, 3.4, 3.75, '#74777b');
      d.fade(x + 1.32, 0.05, 3.16, 3.58, '#a3a6a8', '#c6c8c9');
      for (let y = 0.24; y < 3.6; y += 0.24) { d.rect(x + 1.32, y, 3.16, 0.03, '#7b7e82'); d.rect(x + 1.32, y + 0.03, 3.16, 0.03, '#d9dadb'); }
      for (const u of [0.95, 4.68]) { d.rect(x + u, 0, 0.18, 1.0, '#d8b326'); d.rect(x + u, 0.3, 0.18, 0.16, '#23231f'); d.rect(x + u, 0.7, 0.18, 0.16, '#23231f'); }
      d.text(String(i / 2 + 1), x + 2.9, 4.2, 0.5, 0.6, '#6d6a62');
      l.fade(x + 1.4, 1.2, 3, 2.6, '#060504', '#6a5a3a');
    } else {
      // high windows, a vent, a downpipe
      for (let k = 0; k < 3; k++) { d.rect(x + 0.9 + k * 1.45, 5.0, 1.3, 1.1, '#f4f2ec'); d.fade(x + 0.97 + k * 1.45, 5.07, 1.16, 0.96, '#3b4a54', '#7f97a5'); if (k !== 1) l.fade(x + 0.97 + k * 1.45, 5.07, 1.16, 0.96, '#4a4a3a', '#8a8a70'); }
      d.rect(x + 1.4, 1.5, 1.1, 0.9, '#a5a39b');
      for (let k = 0; k < 7; k++) d.rect(x + 1.45, 1.55 + k * 0.12, 1.0, 0.04, '#67655f');
      d.rect(x + 5.3, 0.1, 0.14, 7.9, '#c9c5ba');
      d.rect(x + 5.4, 0.1, 0.04, 7.9, '#8d897f');
      d.rect(x + 3.6, 0.8, 0.55, 0.8, '#8a8c8c');
      d.rect(x + 3.63, 0.83, 0.49, 0.74, '#a8aaa9');
    }
    d.rect(x + 2.85, 4.55, 0.3, 0.16, '#e9e7df');
    l.rect(x + 2.85, 4.55, 0.3, 0.16, '#fff4d6');
  }
  for (const y of [4.75, 6.6]) { d.rect(0, y, WALL_M, 0.03, '#a8a499'); d.rect(0, y - 0.03, WALL_M, 0.03, '#fbf9f4'); }
  // dust at the foot, streaks from the roof
  d.fade(0, 0, WALL_M, 0.9, 'rgba(126,108,82,0.45)', 'rgba(126,108,82,0)');
  for (let k = 0; k < 26; k++) d.fade(hash(k, 1, 70) * 24, 8 - 0.6 - hash(k, 2, 71) * 2, 0.05 + hash(k, 3, 72) * 0.1, 0.6 + hash(k, 2, 71) * 2, 'rgba(110,104,92,0)', 'rgba(110,104,92,0.32)');
}

function garage(d: Pen, l: Pen): void {
  grain(d.g, '#d9d6cd', 24, 55);
  const paint = ['#c9ccce', '#8f1f22', '#2d3a4c', '#e4e2dc', '#4c5257', '#7a7462', '#1c1e22', '#365a78'];
  for (let f = 0; f < 2; f++) {
    const y = f * 3.4;
    // looking in: the deck's far side in daylight, the ceiling darker towards you with its lamps in rows
    d.fade(0, y + 1.05, WALL_M, 1.95, '#6a6862', '#3a3937');
    d.rect(0, y + 1.75, WALL_M, 0.42, '#a7aca9');
    l.fade(0, y + 1.05, WALL_M, 1.95, '#5c553f', '#2c281d');
    for (let r = 0; r < 3; r++) for (let k = 0; k < 8 + r * 4; k++) {
      const x = ((k + 0.5) * WALL_M) / (8 + r * 4);
      d.rect(x - 0.35 + r * 0.08, y + 2.82 - r * 0.2, 0.7 - r * 0.16, 0.05, '#f2efdf');
      l.rect(x - 0.35 + r * 0.08, y + 2.82 - r * 0.2, 0.7 - r * 0.16, 0.05, '#fff6da');
    }
    for (let k = 0; k < 8; k++) { d.rect(k * 3 + 1.3, y + 1.05, 0.28, 1.6, '#8c8a83'); l.rect(k * 3 + 1.3, y + 1.05, 0.28, 1.6, '#4a4433'); }
    // the cars nosed up to the wall: the roof and glass of each shows over it
    for (let k = 0; k < 9; k++) {
      const seed = f * 9 + k;
      if (hash(seed, 1, 80) < 0.22) continue;
      const x = k * 2.66 + 0.25 + hash(seed, 2, 81) * 0.3;
      const c = paint[Math.floor(hash(seed, 3, 82) * paint.length)];
      const up = hash(seed, 4, 83) < 0.4 ? 0.22 : 0;
      for (const [p, k2] of [[d, 0.12], [l, 0.62]] as const) {
        p.poly([[x, y + 1.05], [x + 1.95, y + 1.05], [x + 1.9, y + 1.24 + up], [x + 1.6, y + 1.62 + up], [x + 0.35, y + 1.62 + up], [x + 0.05, y + 1.24 + up]], mix(c, '#16130e', k2));
        p.poly([[x + 0.2, y + 1.25 + up], [x + 1.75, y + 1.25 + up], [x + 1.52, y + 1.55 + up], [x + 0.43, y + 1.55 + up]], mix('#33424e', '#16130e', k2));
      }
    }
    // the wall of the deck, its cap and its joints; the edge of the deck above
    d.fade(0, y, WALL_M, 1.08, '#c4c0b6', '#dedbd2');
    d.rect(0, y + 1.02, WALL_M, 0.08, '#f1eee7');
    d.rect(0, y + 3.0, WALL_M, 0.4, '#cbc7bd');
    d.rect(0, y + 2.98, WALL_M, 0.05, '#77746c');
    l.rect(0, y, WALL_M, 1.1, '#000');
    for (let c = 0; c < 4; c++) { d.rect(c * 6 - 0.3, y, 0.6, 3.4, '#d4d0c6'); d.rect(c * 6 + 0.22, y + 1.1, 0.08, 1.9, '#97938a'); l.rect(c * 6 - 0.3, y, 0.6, 3.4, '#000'); }
    d.rect(WALL_M - 0.3, y, 0.3, 3.4, '#d4d0c6');
    l.rect(WALL_M - 0.3, y, 0.3, 3.4, '#000');
  }
}

/** Paints one kind on two canvases, `map` WALL_W by WALL_H (a row of shops twice as wide) and `glow` (on black) any size of the same shape. `tall`: the metres of wall they show. */
export function paintWall(kind: WallKind, map: Paint2D, glow: Paint2D, tall: number): void {
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, glow.canvas.width, glow.canvas.height);
  const [d, l] = [map, glow].map(({ canvas: c }, i) => new Pen(i ? glow : map, c.width / (kind === 'shop' ? SHOPS_M : WALL_M), c.height / tall, 0, c.height, true));
  if (kind === 'shop') shop(d, l);
  else if (kind === 'glass') glass(d, l);
  else if (kind === 'panel') panel(d, l);
  else if (kind === 'garage') garage(d, l);
  else stucco(d, l, kind);
}
