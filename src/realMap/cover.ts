// What the big walls hide. On the real-size map two thirds of what the near pass drew never came onto the screen: it stood behind a building. Here the largest
// solid walls in view are drawn once a frame into a small picture of distances, by hand and at once (no GPU, so no waiting for an answer), and whatever stands
// wholly behind them is not drawn at all. It goes by where the camera is in this very frame, so nothing comes into view late.
//
// The picture is a grid of points, not of pixels: between four neighbouring points on one wall there is wall, so a thing is asked about with the points around it.
// Only the numbers are here, so Node can test them; which walls and which things: src/streaming/coverWalls.ts and partCull.ts.

/** Points across and up. */
export const COVER_W = 320;
export const COVER_H = 180;
/** Squares of points with the least of each kept, so that a big thing is not asked about point by point. */
const SQUARE = 8;
const BW = Math.ceil(COVER_W / SQUARE);
const BH = Math.ceil(COVER_H / SQUARE);
/** A wall is cut off this near the camera (m). */
const NEAREST_M = 0.25;
/** A thing this little (m) behind a wall is not hidden: a sign on it, a sheet of glass before it. */
const BEHIND_M = 0.05;
/** A wall smaller than this share of the picture is not worth its while. */
const LEAST_SHARE = 0.0012;

/** Numbers of a wall (a triangle) in `heads`: its middle, the way it looks, its size (m2), and 1 when it is seen from both sides. In `corners`: its three. */
export const HEAD = 8;
export const CORNERS = 9;
/** Walls that stand together: the box round them (six numbers), and their first and the one after their last. The largest is the first. */
export const BLOCK = 8;

export interface Walls {
  blocks: Float32Array;
  heads: Float32Array;
  corners: Float32Array;
}

export class Cover {
  /** For the timing scripts: walls looked at and drawn in the last picture. */
  readonly stats = { asked: 0, drawn: 0 };
  /** One over the distance of the nearest wall at each point; 0: none. */
  private readonly inv = new Float32Array(COVER_W * COVER_H);
  private readonly least = new Float32Array(BW * BH);
  /** The camera: where it is, and its right, up and forward. */
  private readonly eye = new Float64Array(3);
  private readonly axes = new Float64Array(9);
  /** Points for each metre to the side (up) at a metre's distance. */
  private kx = 1;
  private ky = 1;
  private far = Infinity;
  private leastArea = 0;
  /** The wall being drawn, as the camera sees it: right, up, forward; up to four corners once it is cut off. */
  private readonly seen = new Float64Array(12);
  private readonly cut = new Float64Array(12);
  private readonly at = new Float64Array(8);

  /** A new picture. `m`: the camera's place in the world, as three keeps it; `tan`: half the view's width and height at a metre; walls beyond `far` are left out. */
  begin(m: ArrayLike<number>, tanX: number, tanY: number, far: number): void {
    const { eye, axes } = this;
    for (let k = 0; k < 3; k++) {
      eye[k] = m[12 + k];
      axes[k] = m[k];
      axes[3 + k] = m[4 + k];
      axes[6 + k] = -m[8 + k];
    }
    this.kx = (COVER_W - 1) / 2 / tanX;
    this.ky = (COVER_H - 1) / 2 / tanY;
    this.far = far;
    this.leastArea = LEAST_SHARE * 4 * tanX * tanY;
    this.inv.fill(0);
    this.stats.asked = this.stats.drawn = 0;
  }

  /** The least size (m2) of a wall within that box that can count in this view; Infinity: the box is too far away. */
  private least2(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number {
    const { eye } = this;
    const dx = Math.max(x0 - eye[0], 0, eye[0] - x1);
    const dy = Math.max(y0 - eye[1], 0, eye[1] - y1);
    const dz = Math.max(z0 - eye[2], 0, eye[2] - z1);
    const d2 = dx * dx + dy * dy + dz * dz;
    return d2 <= this.far * this.far ? Math.min(this.leastArea, 0.25) * d2 : Infinity;
  }

  /** Draws those of the walls that face the camera and are large enough in its view. */
  walls(w: Walls): void {
    const { blocks: b, heads } = w;
    for (let i = 0; i < b.length; i += BLOCK) {
      const least = this.least2(b[i], b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5]);
      if (heads[b[i + 6] * HEAD + 6] < least || this.beside(b[i], b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5])) continue;
      this.some(w, b[i + 6], b[i + 7], least);
    }
  }

  private some({ heads, corners }: Walls, from: number, to: number, least: number): void {
    const ex = this.eye[0];
    const ey = this.eye[1];
    const ez = this.eye[2];
    const a = this.axes;
    for (let i = from, h = from * HEAD; i < to && heads[h + 6] >= least; i++, h += HEAD) {
      this.stats.asked++;
      const dx = heads[h] - ex;
      const dy = heads[h + 1] - ey;
      const dz = heads[h + 2] - ez;
      const away = heads[h + 3] * dx + heads[h + 4] * dy + heads[h + 5] * dz;
      if (away >= 0 && heads[h + 7] === 0) continue;
      const d2 = dx * dx + dy * dy + dz * dz;
      const area = heads[h + 6];
      // (its reach round its middle is at most its longest side, and that is some times the root of its size: walls are not needles)
      if (area * Math.abs(away) < this.leastArea * d2 * Math.sqrt(d2) && d2 > area * 4) continue;
      if (a[6] * dx + a[7] * dy + a[8] * dz < -4 * Math.sqrt(area)) continue;
      if (d2 > this.far * this.far) continue;
      this.wall(corners, i * CORNERS);
    }
  }

  private wall(c: Float32Array, i: number): void {
    const [ex, ey, ez] = this.eye;
    const { axes: a, seen: s } = this;
    let near = 0;
    for (let k = 0; k < 3; k++) {
      const dx = c[i + k * 3] - ex;
      const dy = c[i + k * 3 + 1] - ey;
      const dz = c[i + k * 3 + 2] - ez;
      s[k * 3] = a[0] * dx + a[1] * dy + a[2] * dz;
      s[k * 3 + 1] = a[3] * dx + a[4] * dy + a[5] * dz;
      s[k * 3 + 2] = a[6] * dx + a[7] * dy + a[8] * dz;
      if (s[k * 3 + 2] < NEAREST_M) near++;
    }
    if (near === 3) return;
    // one over the distance is a plain slope across the picture: from the plane the wall is in
    const ux = s[3] - s[0];
    const uy = s[4] - s[1];
    const uz = s[5] - s[2];
    const vx = s[6] - s[0];
    const vy = s[7] - s[1];
    const vz = s[8] - s[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const off = nx * s[0] + ny * s[1] + nz * s[2];
    if (Math.abs(off) < 1e-6 * (Math.abs(nx) + Math.abs(ny) + Math.abs(nz))) return; // seen edge on
    const mx = (COVER_W - 1) / 2;
    const my = (COVER_H - 1) / 2;
    const px = nx / off / this.kx;
    const py = ny / off / this.ky;
    const p0 = nz / off - px * mx - py * my;
    // its corners in the picture
    let from = s;
    let n = 3;
    if (near) {
      n = 0;
      from = this.cut;
      for (let k = 0; k < 3; k++) {
        const p = k * 3;
        const q = ((k + 1) % 3) * 3;
        const inP = s[p + 2] >= NEAREST_M;
        if (inP) {
          from[n * 3] = s[p];
          from[n * 3 + 1] = s[p + 1];
          from[n++ * 3 + 2] = s[p + 2];
        }
        if (inP !== s[q + 2] >= NEAREST_M) {
          const f = (NEAREST_M - s[p + 2]) / (s[q + 2] - s[p + 2]);
          from[n * 3] = s[p] + (s[q] - s[p]) * f;
          from[n * 3 + 1] = s[p + 1] + (s[q + 1] - s[p + 1]) * f;
          from[n++ * 3 + 2] = NEAREST_M;
        }
      }
    }
    const at = this.at;
    let y0 = Infinity;
    let y1 = -Infinity;
    let x0 = Infinity;
    let x1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const x = (at[k * 2] = mx + (from[k * 3] / from[k * 3 + 2]) * this.kx);
      const y = (at[k * 2 + 1] = my + (from[k * 3 + 1] / from[k * 3 + 2]) * this.ky);
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
    }
    if (x1 < 0 || x0 > COVER_W - 1) return;
    const top = Math.min(COVER_H - 1, Math.floor(y1));
    const { inv } = this;
    let drew = false;
    for (let y = Math.max(0, Math.ceil(y0)); y <= top; y++) {
      let l = Infinity;
      let r = -Infinity;
      for (let k = 0; k < n; k++) {
        const j = k + 1 === n ? 0 : k + 1;
        const ya = at[k * 2 + 1];
        const yb = at[j * 2 + 1];
        if (ya < y === yb < y) continue;
        const x = at[k * 2] + ((at[j * 2] - at[k * 2]) * (y - ya)) / (yb - ya);
        if (x < l) l = x;
        if (x > r) r = x;
      }
      // (two walls that share a slanted side work it out from its two ends: neither may leave the point on it to the other)
      const end = y * COVER_W + Math.min(COVER_W - 1, Math.floor(r + 1e-6));
      const start = Math.max(0, Math.ceil(l - 1e-6));
      let v = p0 + py * y + px * start;
      for (let k = y * COVER_W + start; k <= end; k++, v += px) if (v > inv[k]) inv[k] = v;
      drew = true;
    }
    if (drew) this.stats.drawn++;
  }

  /** The walls are all in. */
  end(): void {
    const { inv, least } = this;
    for (let j = 0, b = 0; j < BH; j++) {
      const y1 = Math.min(COVER_H, (j + 1) * SQUARE);
      for (let i = 0; i < BW; i++, b++) {
        const x0 = i * SQUARE;
        const x1 = Math.min(COVER_W, x0 + SQUARE);
        let min = Infinity;
        for (let y = j * SQUARE; y < y1 && min > 0; y++) for (let k = y * COVER_W + x0; k < y * COVER_W + x1; k++) if (inv[k] < min) min = inv[k];
        least[b] = min;
      }
    }
  }

  /** Whether a box is beside this view, behind the camera or too far away: from its middle and its reach along each axis, that is soon known. */
  beside(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    const { eye, axes: a } = this;
    const hx = (x1 - x0) / 2;
    const hy = (y1 - y0) / 2;
    const hz = (z1 - z0) / 2;
    const cx = x0 + hx - eye[0];
    const cy = y0 + hy - eye[1];
    const cz = z0 + hz - eye[2];
    const ahead = a[6] * cx + a[7] * cy + a[8] * cz;
    const deep = Math.abs(a[6]) * hx + Math.abs(a[7]) * hy + Math.abs(a[8]) * hz;
    if (ahead + deep <= 0 || ahead - deep >= this.far) return true;
    const side = Math.abs(a[0] * cx + a[1] * cy + a[2] * cz) - Math.abs(a[0]) * hx - Math.abs(a[1]) * hy - Math.abs(a[2]) * hz;
    if (side > 0 && side * this.kx > ((COVER_W - 1) / 2 + 1) * (ahead + deep)) return true;
    const over = Math.abs(a[3] * cx + a[4] * cy + a[5] * cz) - Math.abs(a[3]) * hx - Math.abs(a[4]) * hy - Math.abs(a[5]) * hz;
    return over > 0 && over * this.ky > ((COVER_H - 1) / 2 + 1) * (ahead + deep);
  }

  /** Whether nothing of a box can be seen: it is behind walls, or not in the view at all. */
  hides(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    const ex = this.eye[0];
    const ey = this.eye[1];
    const ez = this.eye[2];
    const a = this.axes;
    if (this.beside(x0, y0, z0, x1, y1, z1)) return true;
    const ahead = a[6] * (x0 + x1 - 2 * ex) + a[7] * (y0 + y1 - 2 * ey) + a[8] * (z0 + z1 - 2 * ez);
    const deep = Math.abs(a[6]) * (x1 - x0) + Math.abs(a[7]) * (y1 - y0) + Math.abs(a[8]) * (z1 - z0);
    if (ahead - deep < 2 * (NEAREST_M + BEHIND_M)) return false; // (it reaches round the camera)
    // its eight corners, right, up and forward of the camera: from the first one, three steps
    const dx = x0 - ex;
    const dy = y0 - ey;
    const dz = z0 - ez;
    const r0 = a[0] * dx + a[1] * dy + a[2] * dz;
    const u0 = a[3] * dx + a[4] * dy + a[5] * dz;
    const f0 = a[6] * dx + a[7] * dy + a[8] * dz;
    const sx = x1 - x0;
    const sy = y1 - y0;
    const sz = z1 - z0;
    let near = Infinity;
    let l = Infinity;
    let r = -Infinity;
    let b = Infinity;
    let t = -Infinity;
    for (let i = 0; i < 8; i++) {
      const wx = i & 1 ? sx : 0;
      const wy = i & 2 ? sy : 0;
      const wz = i & 4 ? sz : 0;
      const f = f0 + a[6] * wx + a[7] * wy + a[8] * wz;
      if (f < near) near = f;
      const x = (r0 + a[0] * wx + a[1] * wy + a[2] * wz) / f;
      const y = (u0 + a[3] * wx + a[4] * wy + a[5] * wz) / f;
      if (x < l) l = x;
      if (x > r) r = x;
      if (y < b) b = y;
      if (y > t) t = y;
    }
    const px0 = Math.max(0, Math.floor((COVER_W - 1) / 2 + l * this.kx));
    const px1 = Math.min(COVER_W - 1, Math.ceil((COVER_W - 1) / 2 + r * this.kx));
    const py0 = Math.max(0, Math.floor((COVER_H - 1) / 2 + b * this.ky));
    const py1 = Math.min(COVER_H - 1, Math.ceil((COVER_H - 1) / 2 + t * this.ky));
    if (px0 > px1 || py0 > py1) return true;
    return this.covered(px0, py0, px1, py1, 1 / (near - BEHIND_M));
  }

  private covered(x0: number, y0: number, x1: number, y1: number, than: number): boolean {
    const { inv, least } = this;
    // most of what can be seen is seen at its middle
    if (inv[((y0 + y1) >> 1) * COVER_W + ((x0 + x1) >> 1)] <= than) return false;
    for (let j = (y0 / SQUARE) | 0; j * SQUARE <= y1; j++) {
      for (let i = (x0 / SQUARE) | 0; i * SQUARE <= x1; i++) {
        if (least[j * BW + i] > than) continue;
        const ye = Math.min(y1, j * SQUARE + SQUARE - 1);
        const xs = Math.max(x0, i * SQUARE);
        const xe = Math.min(x1, i * SQUARE + SQUARE - 1);
        for (let y = Math.max(y0, j * SQUARE); y <= ye; y++) for (let k = y * COVER_W + xs; k <= y * COVER_W + xe; k++) if (inv[k] <= than) return false;
      }
    }
    return true;
  }
}
