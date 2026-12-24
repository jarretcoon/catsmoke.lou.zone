// Painting for street fronts: many signs laid out on one canvas (so a street of them is one texture), type set to fill a box, and the few things every
// shop window wants. Drawn here with the canvas; no pictures are loaded.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';

/** A place on a sheet: left, bottom, right, top in the texture's own 0 to 1. */
export type Spot = readonly [number, number, number, number];

/** Pictures laid out in rows on one canvas, the tallest first, so that a whole street of signs is one texture. */
export class Sheet {
  private readonly jobs: { name: string; w: number; h: number; paint: (g: Ctx, w: number, h: number) => void }[] = [];
  readonly spots: Record<string, Spot> = {};
  constructor(private readonly w: number, private readonly h: number) {}

  add(name: string, w: number, h: number, paint: (g: Ctx, w: number, h: number) => void): void {
    this.jobs.push({ name, w, h, paint });
  }

  /** The sheet, laid out; its pictures are painted one a step when the build is over (`paints`). */
  paint(b: DistrictBuilder): THREE.CanvasTexture {
    // shelves, tallest pictures first; each one goes on the first shelf with room for it
    const shelves: { x: number; y: number }[] = [];
    let end = 0;
    const placed = [...this.jobs]
      .sort((a, c) => c.h - a.h)
      .map((j) => {
        let shelf = shelves.find((t) => t.x + j.w <= this.w);
        if (!shelf) {
          shelf = { x: 0, y: end };
          shelves.push(shelf);
          end += j.h;
          if (end > this.h) throw new Error(`signSheet: the sheet is full at ${j.name} (${end} of ${this.h})`);
        }
        const { x, y } = shelf;
        const at = { ...j, x, y };
        this.spots[j.name] = [(x + 1) / this.w, 1 - (y + j.h - 1) / this.h, (x + j.w - 1) / this.w, 1 - (y + 1) / this.h];
        shelf.x += j.w;
        return at;
      });
    return picture(
      b,
      this.w,
      this.h,
      (g) => {
        for (const j of placed) b.paints.push(() => {
          g.save();
          g.beginPath();
          g.rect(j.x + 1, j.y + 1, j.w - 2, j.h - 2);
          g.clip();
          g.translate(j.x, j.y);
          j.paint(g, j.w, j.h);
          g.restore();
          paintNow(g);
        });
      },
      false,
    );
  }
}

export const SANS = 'Arial, Helvetica, sans-serif';
export const HEAVY = "'Arial Black', Arial, sans-serif";

export const fill = (g: Ctx, c: string | CanvasGradient, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

/** Type set to fill a box: `font` without its size; the letters are stretched to the width they are given. */
export function type(g: Ctx, s: string, font: string, c: string, x: number, y: number, w: number, h: number, outline?: string): void {
  g.save();
  g.font = font.replace('$', `${Math.round(h * 1.34)}px`);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const m = g.measureText(s);
  const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || h;
  const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || w;
  g.translate(x, y);
  g.scale(w / wide, h / tall);
  if (outline) {
    g.strokeStyle = outline;
    g.lineJoin = 'round';
    g.lineWidth = tall * 0.16;
    g.strokeText(s, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  }
  g.fillStyle = c;
  g.fillText(s, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  g.restore();
}

/** Letters reading upward along a blade sign. */
export function upward(g: Ctx, s: string, font: string, c: string, w: number, h: number, from: number, to: number, thick: number): void {
  g.save();
  g.translate(w / 2, to * h);
  g.rotate(-Math.PI / 2);
  type(g, s, font, c, 0, (-thick * w) / 2, (to - from) * h, thick * w);
  g.restore();
}

/** Letters one under the other. */
export function stacked(g: Ctx, s: string, c: string, w: number, h: number, y0: number, y1: number): void {
  const step = ((y1 - y0) * h) / s.length;
  // an I keeps the narrow shape it has beside the other letters
  const wide = (ch: string) => (ch === 'I' || ch === 'l' ? 0.15 : ch === '\'' || ch === '’' ? 0.12 : 0.52);
  [...s].forEach((ch, i) => ch !== ' ' && type(g, ch, `bold $ ${SANS}`, c, w * (0.5 - wide(ch) / 2), y0 * h + i * step + step * 0.12, w * wide(ch), step * 0.76));
}

export const round = (g: Ctx, x: number, y: number, w: number, h: number, r: number, c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};

/** Somebody in a photograph: hair, face, a top, trousers, one hand on the hip. `c` is the colour of the top. */
export function person(g: Ctx, x: number, foot: number, h: number, c: string): void {
  const seed = Math.round(x + h);
  const skin = ['#c98f66', '#8a5a3a', '#e8bd98', '#6b4229'][seed % 4];
  const legs = ['#23262e', '#4b5f7d', '#d8cdb8', '#3a2f2c'][(seed >> 1) % 4];
  const part = (col: string, pts: readonly (readonly [number, number])[]) => {
    g.fillStyle = col;
    g.beginPath();
    pts.forEach(([u, v], i) => (i ? g.lineTo(x + u * h, foot - v * h) : g.moveTo(x + u * h, foot - v * h)));
    g.fill();
  };
  part(legs, [[-0.085, 0.5], [0.095, 0.5], [0.13, 0.26], [0.12, 0.02], [0.06, 0.02], [0.045, 0.26], [0.0, 0.42], [-0.035, 0.24], [-0.075, 0.02], [-0.13, 0.02], [-0.11, 0.28]]);
  part('#f0ece4', [[-0.145, 0.03], [-0.07, 0.03], [-0.07, 0], [-0.17, 0]]);
  part('#f0ece4', [[0.055, 0.03], [0.125, 0.03], [0.165, 0], [0.055, 0]]);
  part(skin, [[-0.13, 0.78], [-0.09, 0.76], [-0.15, 0.6], [-0.07, 0.51], [-0.1, 0.48], [-0.2, 0.6]]);
  part(skin, [[0.12, 0.78], [0.16, 0.6], [0.17, 0.44], [0.13, 0.44], [0.12, 0.6], [0.08, 0.72]]);
  part(c, [[-0.05, 0.83], [0.05, 0.83], [0.14, 0.79], [0.15, 0.66], [0.095, 0.66], [0.1, 0.48], [-0.095, 0.48], [-0.09, 0.66], [-0.15, 0.68], [-0.14, 0.79]]);
  part(skin, [[-0.025, 0.87], [0.025, 0.87], [0.035, 0.81], [-0.035, 0.81]]);
  g.fillStyle = ['#1b1412', '#5a3a22', '#2a1c18', '#b98a4a'][(seed >> 2) % 4];
  g.beginPath();
  g.ellipse(x, foot - h * 0.925, h * 0.062, h * 0.072, 0, 0, Math.PI * 2);
  g.fill();
  if (seed % 2) g.fillRect(x - h * 0.06, foot - h * 0.92, h * 0.12, h * 0.12);
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(x + h * 0.006, foot - h * 0.905, h * 0.043, h * 0.055, 0, 0, Math.PI * 2);
  g.fill();
}

/** A lit room behind glass: a wash of colour, a floor, a row of track lights. */
export const shell = (g: Ctx, w: number, h: number, top: string, low: string, floor: string) => {
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, top);
  wash.addColorStop(1, low);
  fill(g, wash, 0, 0, w, h);
  fill(g, floor, 0, h * 0.84, w, h * 0.16);
  g.fillStyle = '#fff6e0';
  for (let i = 0; i < 9; i++) g.fillRect(24 + i * 56, 22 + (i % 2) * 10, 26, 6); // track lights
  g.fillStyle = 'rgba(255,238,205,0.16)';
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(26 + i * 56, 34);
    g.lineTo(48 + i * 56, 34);
    g.lineTo(80 + i * 56, 200);
    g.lineTo(-6 + i * 56, 200);
    g.fill();
  }
};
/** The bars of a shop window. */
export const mullions = (g: Ctx, w: number, h: number, nx: number, ny: number, c = '#1b1c20') => {
  g.fillStyle = c;
  for (let i = 0; i <= nx; i++) g.fillRect((i * w) / nx - 4, 0, 8, h);
  for (let j = 0; j <= ny; j++) g.fillRect(0, (j * h) / ny - 3, w, 6);
};

/** A shirt on a hanger, `w` across. */
export function shirt(g: Ctx, x: number, y: number, w: number, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  for (const [u, v] of [[0.3, 0], [0.7, 0], [1, 0.25], [0.86, 0.45], [0.78, 0.38], [0.78, 1.15], [0.22, 1.15], [0.22, 0.38], [0.14, 0.45], [0, 0.25]]) g.lineTo(x + u * w, y + v * w);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillRect(x + w * 0.36, y + w * 0.42, w * 0.28, w * 0.18);
}
