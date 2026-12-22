/**
 * Draws the inside of the Sphere out of arcs, slabs and boxes in the plan's own numbers (plan.ts: t along the front, s out from the axis, y up) into a few
 * big meshes for one shader (light.ts). In the meshes x is -t, so that the frame is a plain turn of the world's.
 */
import * as THREE from 'three';

/** What the shader does with a face. */
export const K = {
  /** Paint, in the room's light. */
  paint: 0,
  /** Shines in its own colour, `u` times as bright. */
  shine: 1,
  /** The glowing band along a balcony: `u` from its lower edge (0) to its upper (1). */
  band: 2,
  /** The polished black floor. */
  floor: 3,
  /** A ceiling with small lamps in it. */
  ceiling: 4,
  /** A step of the stands: small lights at the aisles. */
  step: 5,
  /** A wall with a line of light along its top: `u` 0 at the floor, 1 at the top. */
  wash: 6,
  /** The tall wall of the atrium: pleats, with light between them. */
  pleats: 7,
  /** The carpet of the upper floors, woven in long curves. */
  carpet: 8,
  /** A wall of light: the colour is where on it (across, up) and which picture (`Draft.screen`). */
  led: 9,
} as const;
export type Kind = (typeof K)[keyof typeof K];

export type Rgb = readonly [number, number, number];
export type P3 = readonly [t: number, y: number, s: number];

/** A hole in a floor: t from, t to, s from, s to. */
export type Rect = readonly [number, number, number, number];
/** A gap in a round wall: the bearing of its middle, half its width (m), from what height to what height. */
export interface Gap {
  phi: number;
  half: number;
  y0: number;
  y1: number;
}

/** What is left of a convex polygon (t, s) on one side of a line: `keep` is above zero there. */
function cut(poly: Array<[number, number]>, keep: (p: [number, number]) => number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = keep(a);
    const db = keep(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const k = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  }
  return out.length > 2 ? out : [];
}

export const polar = (r: number, phi: number): [number, number] => [Math.sin(phi) * r, Math.cos(phi) * r];

export class Draft {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  private readonly aux: number[] = [];
  private readonly idx: number[] = [];
  /** 0 in front of the stands, 1 in the bowl: which light falls on what is drawn next. */
  zone = 0;

  get vertices(): number {
    return this.pos.length / 3;
  }

  private vert(p: P3, n: P3, c: Rgb, kind: number, u: number): number {
    this.pos.push(-p[0], p[1], p[2]);
    this.nor.push(-n[0], n[1], n[2]);
    this.col.push(c[0], c[1], c[2]);
    this.aux.push(kind, u, this.zone);
    return this.pos.length / 3 - 1;
  }
  /** Three corners, turned so that they face along the normal of the first. */
  private tri(a: number, b: number, c: number): void {
    const p = this.pos;
    const ux = p[b * 3] - p[a * 3];
    const uy = p[b * 3 + 1] - p[a * 3 + 1];
    const uz = p[b * 3 + 2] - p[a * 3 + 2];
    const vx = p[c * 3] - p[a * 3];
    const vy = p[c * 3 + 1] - p[a * 3 + 1];
    const vz = p[c * 3 + 2] - p[a * 3 + 2];
    const n = this.nor;
    const d = (uy * vz - uz * vy) * n[a * 3] + (uz * vx - ux * vz) * n[a * 3 + 1] + (ux * vy - uy * vx) * n[a * 3 + 2];
    if (d >= 0) this.idx.push(a, b, c);
    else this.idx.push(a, c, b);
  }

  /** A flat face with any number of corners; `us` gives `u` a corner. */
  face(points: readonly P3[], n: P3, c: Rgb, kind: Kind = K.paint, us: number | readonly number[] = 0): void {
    const at = points.map((p, i) => this.vert(p, n, c, kind, typeof us === 'number' ? us : us[i]));
    for (let i = 1; i + 1 < at.length; i++) this.tri(at[0], at[i], at[i + 1]);
  }

  /** A picture wall, its corners given from the lower left round by the lower right. */
  screen(points: readonly [P3, P3, P3, P3], n: P3, style: number, u = 1): void {
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const at = points.map((p, i) => this.vert(p, n, [uv[i][0], uv[i][1], style], K.led, u));
    this.tri(at[0], at[1], at[2]);
    this.tri(at[0], at[2], at[3]);
  }

  /** A flat ring sector, or what is left of it round the holes. */
  sector(r0: number, r1: number, p0: number, p1: number, y: number, up: boolean, c: Rgb, kind: Kind = K.paint, o: { holes?: readonly Rect[]; step?: number; u?: number; rings?: number } = {}): void {
    const { holes = [], step = 2.5, u = 0, rings = 1 } = o;
    const n = Math.max(1, Math.ceil(((p1 - p0) * 180) / Math.PI / step));
    const m = holes.length ? Math.max(rings, Math.ceil((r1 - r0) / 3)) : rings;
    const nn: P3 = [0, up ? 1 : -1, 0];
    if (!holes.length) {
      const base = this.vertices;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const [t, s] = polar(r0 + ((r1 - r0) * j) / m, p0 + ((p1 - p0) * i) / n);
          this.vert([t, y, s], nn, c, kind, u);
        }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const a = base + i * (m + 1) + j;
          this.tri(a, a + 1, a + m + 2);
          this.tri(a, a + m + 2, a + m + 1);
        }
      return;
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a0 = p0 + ((p1 - p0) * i) / n;
        const a1 = p0 + ((p1 - p0) * (i + 1)) / n;
        const ra = r0 + ((r1 - r0) * j) / m;
        const rb = r0 + ((r1 - r0) * (j + 1)) / m;
        let left: Array<Array<[number, number]>> = [[polar(ra, a0), polar(rb, a0), polar(rb, a1), polar(ra, a1)]];
        for (const [t0, t1, s0, s1] of holes) {
          const next: typeof left = [];
          for (const q of left) {
            next.push(cut(q, (p) => t0 - p[0]), cut(q, (p) => p[0] - t1));
            const mid = cut(cut(q, (p) => p[0] - t0), (p) => t1 - p[0]);
            if (mid.length) next.push(cut(mid, (p) => s0 - p[1]), cut(mid, (p) => p[1] - s1));
          }
          left = next.filter((q) => q.length);
        }
        for (const q of left) this.face(q.map(([t, s]) => [t, y, s] as const), nn, c, kind, u);
      }
  }

  /** A round wall about the axis; `out` faces away from it. `gaps` stay open; `u` runs from 0 at y0 to 1 at y1. */
  wall(r: number, p0: number, p1: number, y0: number, y1: number, out: boolean, c: Rgb, kind: Kind = K.paint, o: { gaps?: readonly Gap[]; step?: number; u?: number } = {}): void {
    const { gaps = [], step = 2.5 } = o;
    const cuts = new Set<number>([p0, p1]);
    const n = Math.max(1, Math.ceil(((p1 - p0) * 180) / Math.PI / step));
    for (let i = 1; i < n; i++) cuts.add(p0 + ((p1 - p0) * i) / n);
    const mine = gaps.filter((g) => g.phi - g.half / r > p0 - 1e-6 && g.phi + g.half / r < p1 + 1e-6 && g.y1 > y0 && g.y0 < y1);
    for (const g of mine) cuts.add(g.phi - g.half / r).add(g.phi + g.half / r);
    const at = [...cuts].sort((a, b) => a - b);
    const k = out ? 1 : -1;
    for (let i = 0; i + 1 < at.length; i++) {
      if (at[i + 1] - at[i] < 1e-7) continue;
      const mid = (at[i] + at[i + 1]) / 2;
      const g = mine.find((x) => Math.abs(mid - x.phi) * r < x.half);
      const parts: Array<[number, number]> = g ? [[y0, Math.max(y0, g.y0)], [Math.min(y1, g.y1), y1]] : [[y0, y1]];
      for (const [a, b] of parts) {
        if (b - a < 1e-6) continue;
        const v = [at[i], at[i + 1]].flatMap((phi) => {
          const [t, s] = polar(r, phi);
          const nn: P3 = [Math.sin(phi) * k, 0, Math.cos(phi) * k];
          return [a, b].map((y) => this.vert([t, y, s], nn, c, kind, o.u ?? (y - y0) / (y1 - y0)));
        });
        this.tri(v[0], v[1], v[3]);
        this.tri(v[0], v[3], v[2]);
      }
    }
  }

  /** A sloping ring from (r0, y0) to (r1, y1); `up` says which side shows. */
  cone(r0: number, y0: number, r1: number, y1: number, p0: number, p1: number, up: boolean, c: Rgb, kind: Kind = K.paint, step = 2.5): void {
    const n = Math.max(1, Math.ceil(((p1 - p0) * 180) / Math.PI / step));
    const l = Math.hypot(r1 - r0, y1 - y0);
    const k = up ? 1 : -1;
    const nr = (-(y1 - y0) / l) * k * Math.sign(r1 - r0 || 1);
    const ny = (Math.abs(r1 - r0) / l) * k;
    const base = this.vertices;
    for (let i = 0; i <= n; i++) {
      const phi = p0 + ((p1 - p0) * i) / n;
      const nn: P3 = [Math.sin(phi) * nr, ny, Math.cos(phi) * nr];
      for (const [r, y] of [[r0, y0], [r1, y1]] as const) {
        const [t, s] = polar(r, phi);
        this.vert([t, y, s], nn, c, kind, 0);
      }
    }
    for (let i = 0; i < n; i++) {
      const a = base + i * 2;
      this.tri(a, a + 1, a + 3);
      this.tri(a, a + 3, a + 2);
    }
  }

  /** An upright flat wall between two points (t, s); it faces to the left of the way from the first to the second when `left`. */
  plane(a: readonly [number, number], b: readonly [number, number], y0: number, y1: number, toward: readonly [number, number], c: Rgb, kind: Kind = K.paint, u?: number): void {
    let nt = b[1] - a[1];
    let ns = a[0] - b[0];
    const l = Math.hypot(nt, ns);
    if (nt * (toward[0] - a[0]) + ns * (toward[1] - a[1]) < 0) {
      nt = -nt;
      ns = -ns;
    }
    this.face([[a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]]], [nt / l, 0, ns / l], c, kind, u === undefined ? [0, 1, 1, 0] : u);
  }

  /** A box at (t, s), its bottom at y, w wide and d deep, its front turned to face along `turn` (0 faces the axis when `phi` is given as turn). */
  box(t: number, y: number, s: number, w: number, h: number, d: number, turn = 0, c: Rgb = [0.5, 0.5, 0.5], kind: Kind = K.paint, u = 0, skip = ''): void {
    const ct = Math.cos(turn);
    const st = Math.sin(turn);
    // (across, out) -> (t, s)
    const at = (x: number, yy: number, o: number): P3 => [t + x * ct + o * st, yy, s - x * st + o * ct];
    const dir = (x: number, yy: number, o: number): P3 => [x * ct + o * st, yy, -x * st + o * ct];
    const a = w / 2;
    const b = d / 2;
    const y1 = y + h;
    if (!skip.includes('t')) this.face([at(-a, y1, -b), at(a, y1, -b), at(a, y1, b), at(-a, y1, b)], dir(0, 1, 0), c, kind, u);
    if (!skip.includes('b')) this.face([at(-a, y, -b), at(a, y, -b), at(a, y, b), at(-a, y, b)], dir(0, -1, 0), c, kind, u);
    if (!skip.includes('i')) this.face([at(-a, y, -b), at(a, y, -b), at(a, y1, -b), at(-a, y1, -b)], dir(0, 0, -1), c, kind, u);
    if (!skip.includes('o')) this.face([at(-a, y, b), at(a, y, b), at(a, y1, b), at(-a, y1, b)], dir(0, 0, 1), c, kind, u);
    if (!skip.includes('l')) this.face([at(-a, y, -b), at(-a, y, b), at(-a, y1, b), at(-a, y1, -b)], dir(-1, 0, 0), c, kind, u);
    if (!skip.includes('r')) this.face([at(a, y, -b), at(a, y, b), at(a, y1, b), at(a, y1, -b)], dir(1, 0, 0), c, kind, u);
  }

  /** The same box placed by bearing and radius, facing the axis. */
  boxAt(phi: number, r: number, y: number, w: number, h: number, d: number, c: Rgb, kind: Kind = K.paint, u = 0, skip = ''): void {
    const [t, s] = polar(r, phi);
    this.box(t, y, s, w, h, d, phi, c, kind, u, skip);
  }

  /** An upright drum (r0 at its foot, r1 at its top). */
  drum(t: number, s: number, y0: number, y1: number, r0: number, r1: number, seg: number, c: Rgb, kind: Kind = K.paint, o: { u?: number; top?: boolean; bottom?: boolean } = {}): void {
    const base = this.vertices;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const n: P3 = [Math.sin(a), 0, Math.cos(a)];
      this.vert([t + n[0] * r0, y0, s + n[2] * r0], n, c, kind, o.u ?? 0);
      this.vert([t + n[0] * r1, y1, s + n[2] * r1], n, c, kind, o.u ?? 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = base + i * 2;
      this.tri(a, a + 1, a + 3);
      this.tri(a, a + 3, a + 2);
    }
    const ring = (y: number, r: number, up: number): void =>
      this.face(Array.from({ length: seg }, (_, i) => [t + Math.sin((i / seg) * Math.PI * 2) * r, y, s + Math.cos((i / seg) * Math.PI * 2) * r] as const), [0, up, 0], c, kind, o.u ?? 1);
    if (o.top) ring(y1, r1, 1);
    if (o.bottom) ring(y0, r0, -1);
  }

  /** Any three.js geometry already in the mesh frame (x = -t). */
  add(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, c: Rgb, kind: Kind = K.paint, u = 0): void {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const v = new THREE.Vector3();
    const nm = new THREE.Matrix3();
    if (m) nm.getNormalMatrix(m);
    const base = this.vertices;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (m) v.applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i);
      if (m) v.applyMatrix3(nm).normalize();
      this.nor.push(v.x, v.y, v.z);
      this.col.push(c[0], c[1], c[2]);
      this.aux.push(kind, u, this.zone);
    }
    const flip = m ? m.determinant() < 0 : false;
    const ix = g.index;
    const count = ix ? ix.count : p.count;
    for (let i = 0; i < count; i += 3) {
      const a = base + (ix ? ix.getX(i) : i);
      const b = base + (ix ? ix.getX(i + 1) : i + 1);
      const d = base + (ix ? ix.getX(i + 2) : i + 2);
      if (flip) this.idx.push(a, d, b);
      else this.idx.push(a, b, d);
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor, (x) => Math.round(x * 127)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(this.col, (x) => Math.round(Math.min(1, x) * 255)), 3, true));
    g.setAttribute('aux', new THREE.Float32BufferAttribute(this.aux, 3));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
}
