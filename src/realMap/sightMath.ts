// The arithmetic of indoorSight.ts, apart so that Node can test it.

/** A picture's pixels counted from its first corner: `at(x, y)` of them stand in the rectangle from (0, 0) up to, without, (x, y). */
export class Counted {
  readonly w: number;
  readonly h: number;
  private readonly sum: Uint32Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.sum = new Uint32Array((w + 1) * (h + 1));
  }

  /** Counts the pixels `is` says yes to; the first row is the picture's lowest. */
  take(is: (i: number) => boolean): void {
    const { w, h, sum } = this;
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) {
        if (is(y * w + x)) row++;
        sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row;
      }
    }
  }

  in(x0: number, y0: number, x1: number, y1: number): number {
    const { w, sum } = this;
    return sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0];
  }
}

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Where a camera's view lies in another view of the same place, in that view's own units (-1 to 1 across it), as the upright rectangle around it.
 * `rows` is the rotation from the camera into that view, row by row; `tan` is half a view's width and height at a distance of one.
 * Null when part of it is beside or behind that view.
 */
export function viewIn(rows: ArrayLike<number>, tanX: number, tanY: number, ofX: number, ofY: number, out: Rect): Rect | null {
  out.x0 = out.y0 = Infinity;
  out.x1 = out.y1 = -Infinity;
  for (let i = 0; i < 4; i++) {
    const x = i & 1 ? tanX : -tanX;
    const y = i & 2 ? tanY : -tanY;
    const depth = -(rows[6] * x + rows[7] * y - rows[8]);
    if (depth < 0.05) return null;
    const u = (rows[0] * x + rows[1] * y - rows[2]) / depth / ofX;
    const v = (rows[3] * x + rows[4] * y - rows[5]) / depth / ofY;
    out.x0 = Math.min(out.x0, u);
    out.x1 = Math.max(out.x1, u);
    out.y0 = Math.min(out.y0, v);
    out.y1 = Math.max(out.y1, v);
  }
  return out.x0 >= -1 && out.y0 >= -1 && out.x1 <= 1 && out.y1 <= 1 ? out : null;
}

/** Whether `c` has a hole in `r` (-1 to 1 across the picture), or within `edge` pixels of it. */
export function holeIn(c: Counted, r: Rect, edge: number): boolean {
  const px = (v: number, n: number): number => ((v + 1) / 2) * n;
  const x0 = Math.max(0, Math.floor(px(r.x0, c.w)) - edge);
  const x1 = Math.min(c.w, Math.ceil(px(r.x1, c.w)) + edge);
  const y0 = Math.max(0, Math.floor(px(r.y0, c.h)) - edge);
  const y1 = Math.min(c.h, Math.ceil(px(r.y1, c.h)) + edge);
  return x0 < x1 && y0 < y1 && c.in(x0, y0, x1, y1) > 0;
}

/** Nothing nearer than this (m) is seen. */
const NEAREST_M = 0.1;
/** A box's corners, seen from the camera: right, up and forward of it. */
const corners = new Float64Array(24);

/**
 * The upright rectangle around what a camera at (x, y, z) sees of a box, in a view's own units (-1 to 1 across it). `axes` are that view's right, up and back, three
 * numbers each; `box` is minX, minY, minZ, maxX, maxY, maxZ. A floor he stands on fills the view from its far edge down. Null: it is all behind the camera.
 */
export function boxIn(axes: ArrayLike<number>, x: number, y: number, z: number, box: ArrayLike<number>, tanX: number, tanY: number, out: Rect): Rect | null {
  out.x0 = out.y0 = Infinity;
  out.x1 = out.y1 = -Infinity;
  const take = (right: number, up: number, depth: number): void => {
    const u = right / depth / tanX;
    const v = up / depth / tanY;
    out.x0 = Math.min(out.x0, u);
    out.x1 = Math.max(out.x1, u);
    out.y0 = Math.min(out.y0, v);
    out.y1 = Math.max(out.y1, v);
  };
  for (let i = 0; i < 8; i++) {
    const dx = box[i & 1 ? 3 : 0] - x;
    const dy = box[i & 2 ? 4 : 1] - y;
    const dz = box[i & 4 ? 5 : 2] - z;
    corners[i * 3] = axes[0] * dx + axes[1] * dy + axes[2] * dz;
    corners[i * 3 + 1] = axes[3] * dx + axes[4] * dy + axes[5] * dz;
    corners[i * 3 + 2] = -(axes[6] * dx + axes[7] * dy + axes[8] * dz);
    if (corners[i * 3 + 2] >= NEAREST_M) take(corners[i * 3], corners[i * 3 + 1], corners[i * 3 + 2]);
  }
  // where an edge goes from before the camera to behind it, it is cut off
  for (let i = 0; i < 8; i++) {
    for (let bit = 1; bit < 8; bit <<= 1) {
      if (i & bit) continue;
      const a = i * 3;
      const b = (i | bit) * 3;
      const da = corners[a + 2];
      const db = corners[b + 2];
      if (da >= NEAREST_M === db >= NEAREST_M) continue;
      const f = (NEAREST_M - da) / (db - da);
      take(corners[a] + (corners[b] - corners[a]) * f, corners[a + 1] + (corners[b + 1] - corners[a + 1]) * f, NEAREST_M);
    }
  }
  return out.x0 <= out.x1 ? out : null;
}
