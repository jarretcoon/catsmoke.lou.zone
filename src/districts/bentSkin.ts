// Metal sheets that bend both ways, with windows that bend along with them: what the Lou Ruvo Center is made of (heroRuvo.district.ts). A sheet is given by a
// net of places, seen from outside: rows from its foot to its top, each row from the left to the right.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { outward } from './hallKit.ts';
import type { Faces, P, V } from './hallKit.ts';
import { carry } from './heroNynyKit.ts';
import type { Place } from './rowGeo.ts';

export type Net = readonly (readonly V[])[];
/** The part of a window's cell that is open: from and to, across and up, 0 to 1. */
export type Hole = readonly [number, number, number, number];
export type RGB = readonly [number, number, number];

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mix = (a: V, b: V, t: number): V => add(a, sub(b, a), t);

/** A place on the smooth curve through a row of places, `t` 0 to 1 from the first to the last. */
export function curve(row: readonly V[], t: number): V {
  const n = row.length - 1;
  const s = Math.min(n - 1e-9, Math.max(0, t * n));
  const i = Math.floor(s);
  const f = s - i;
  const at = (k: number): V => (k < 0 ? add(row[0], sub(row[0], row[1])) : k > n ? add(row[n], sub(row[n], row[n - 1])) : row[k]);
  const [p, a, c, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const out = [0, 0, 0];
  for (let k = 0; k < 3; k++) out[k] = 0.5 * (2 * a[k] + (c[k] - p[k]) * f + (2 * p[k] - 5 * a[k] + 4 * c[k] - q[k]) * f * f + (3 * a[k] - p[k] - 3 * c[k] + q[k]) * f * f * f);
  return [out[0], out[1], out[2]];
}

/** A smooth sheet through a net: `u` from the left to the right, `v` from its foot to its top. */
export class Bend {
  private readonly net: Net;
  constructor(net: Net) {
    this.net = net;
  }

  at(u: number, v: number): V {
    return curve(this.net.map((row) => curve(row, u)), v);
  }

  /** The way its outside looks. */
  normal(u: number, v: number): V {
    const e = 0.004;
    const [u0, u1, v0, v1] = [Math.max(0, u - e), Math.min(1, u + e), Math.max(0, v - e), Math.min(1, v + e)];
    return unit(cross(sub(this.at(u1, v), this.at(u0, v)), sub(this.at(u, v1), this.at(u, v0))));
  }

  /** Where to cut it for `n` parts of one length, across (`up` false) or up between v0 and v1, measured at `mid` of the other way. */
  cuts(n: number, up: boolean, from = 0, to = 1, mid = 0.5): number[] {
    const N = 120;
    const at = (t: number): V => (up ? this.at(mid, t) : this.at(t, mid));
    const run = [0];
    for (let i = 1; i <= N; i++) run.push(run[i - 1] + Math.hypot(...sub(at(from + ((to - from) * i) / N), at(from + ((to - from) * (i - 1)) / N))));
    const out = [from];
    for (let k = 1, i = 1; k < n; k++) {
      const want = (run[N] * k) / n;
      while (run[i] < want) i++;
      out.push(from + ((to - from) * (i - 1 + (want - run[i - 1]) / (run[i] - run[i - 1]))) / N);
    }
    return [...out, to];
  }
}

/** Sheets of one metal, gathered into one mesh. Every corner has its own tone, and the light the lamps at its foot throw on it at night. */
export class Clad {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly flood: number[] = [];
  /** The colour of what is added next, times the metal's own: some of the sheets are browner than others. */
  hue: RGB = [1, 1, 1];
  private readonly o: Place;
  private readonly light: (p: V, n: V) => RGB;
  private readonly tone: (p: V, n: V) => number;

  constructor(o: Place, light: (p: V, n: V) => RGB, tone: (p: V, n: V) => number = () => 1) {
    this.o = o;
    this.light = light;
    this.tone = tone;
  }

  get corners(): number {
    return this.pos.length / 3;
  }

  private put(p: V, n: V, u: number, v: number, dim: number): void {
    this.pos.push(p[0] - this.o.x, p[1], p[2] - this.o.z);
    this.nor.push(n[0], n[1], n[2]);
    this.uv.push(u, v);
    const t = this.tone(p, n) * dim;
    this.col.push(t * this.hue[0], t * this.hue[1], t * this.hue[2]);
    const f = this.light(p, n);
    this.flood.push(f[0] * dim, f[1] * dim, f[2] * dim);
  }

  /** Four corners seen from the front, against the clock from the lower left. */
  private quad(p: readonly V[], n: readonly V[], uv: readonly (readonly [number, number])[], dim = 1): void {
    for (const i of [0, 1, 2, 0, 2, 3]) this.put(p[i], n[i], uv[i][0], uv[i][1], dim);
  }

  /** A flat piece in the same metal, seen from the front. */
  flat(bl: V, br: V, tr: V, tl: V, dim = 1): void {
    const n = unit(cross(sub(br, bl), sub(tl, bl)));
    const [w, h] = [Math.hypot(...sub(br, bl)), Math.hypot(...sub(tl, bl))];
    this.quad([bl, br, tr, tl], [n, n, n, n], [[0, 0], [w, 0], [w, h], [0, h]], dim);
  }

  /** An upright (or, with `q1`, leaning) wall from p to q, seen from the right of whoever walks along it, cut small enough for the lamps' light to fall off over it. The picture runs on from wall to wall by its height. */
  wall(p: P, q: P, y0: number, y1: number, o: { cell?: number; dim?: number; top?: readonly [P, P]; from?: number } = {}): void {
    const { cell = 3, dim = 1, top = [p, q], from = 0 } = o;
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (long < 0.01 || y1 - y0 < 0.01) return;
    const [m, k] = [Math.max(1, Math.round(long / cell)), Math.max(1, Math.round((y1 - y0) / cell))];
    const at = (i: number, j: number): V => {
      const [t, v] = [i / m, j / k];
      const [a, c] = [mix([p[0], y0, p[1]], [q[0], y0, q[1]], t), mix([top[0][0], y1, top[0][1]], [top[1][0], y1, top[1][1]], t)];
      return mix(a, c, v);
    };
    const n = unit(cross(sub(at(1, 0), at(0, 0)), sub(at(0, 1), at(0, 0))));
    const uv = (i: number, j: number): readonly [number, number] => [from + (long * i) / m, y0 + ((y1 - y0) * j) / k];
    for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) this.quad([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], [n, n, n, n], [uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)], dim);
  }

  /** A level piece; `down`: seen from below. */
  level(ring: readonly P[], y: number, o: { dim?: number; down?: boolean } = {}): void {
    const n: V = [0, o.down ? -1 : 1, 0];
    for (const t of THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
      const [a, c, e] = t.map((i): V => [ring[i][0], y, ring[i][1]]);
      const up = cross(sub(c, a), sub(e, a))[1] > 0;
      for (const p of up !== !!o.down ? [a, c, e] : [a, e, c]) this.put(p, n, p[0], p[2], o.dim ?? 1);
    }
  }

  /** A block on any ring, with its top; `top`: the ring up there, for one that tapers. */
  block(ring: readonly P[], y0: number, y1: number, o: { cell?: number; dim?: number; top?: readonly P[]; lid?: number | false; under?: boolean } = {}): void {
    const r = outward(ring);
    const t = o.top ? outward(o.top) : r;
    let from = 0;
    r.forEach((p, i) => {
      const k = (i + 1) % r.length;
      this.wall(p, r[k], y0, y1, { cell: o.cell, dim: o.dim, top: [t[i], t[k]], from });
      from += Math.hypot(r[k][0] - p[0], r[k][1] - p[1]);
    });
    if (o.lid !== false) this.level(t, y1, { dim: o.lid ?? o.dim });
    if (o.under) this.level(r, y0, { dim: 0.7, down: true });
  }

  /** A pilaster on a wall that runs from p to q: its middle `s` metres along, how wide it is and how far it stands out. */
  pier(p: P, q: P, s: number, wide: number, y0: number, y1: number, out: number, o: { cell?: number; dim?: number; lid?: number | false; under?: boolean } = {}): void {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const e = (k: number, d: number): P => [p[0] + ux * (s + k) - uz * d, p[1] + uz * (s + k) + ux * d];
    const h = wide / 2;
    const ring = [e(-h, 0), e(-h, out), e(h, out), e(h, 0)];
    for (let i = 0; i < 3; i++) this.wall(ring[i], ring[i + 1], y0, y1, { cell: o.cell ?? 4, dim: o.dim });
    if (o.lid !== false) this.level(ring, y1, { dim: o.lid ?? o.dim });
    if (o.under) this.level(ring, y0, { dim: 0.6, down: true });
  }

  /**
   * A sheet cut into cells, a window in each that `hole` gives one: the metal turned in round it, and a flat pane at the back, which goes into `panes`.
   * `us`, `vs`: where the cells begin and end. `deep`: how far back the pane lies. Without `panes` the holes stay open.
   */
  skin(s: Bend, us: readonly number[], vs: readonly number[], hole: (i: number, j: number) => Hole | null, panes: Faces | null, deep = 0.35, dim = 1): void {
    // metres along the middle of the sheet, for the picture of its plates
    const far = (list: readonly number[], at: (t: number) => V): ((t: number) => number) => {
      const run = [0];
      for (let i = 1; i < list.length; i++) run.push(run[i - 1] + Math.hypot(...sub(at(list[i]), at(list[i - 1]))));
      return (t) => {
        let i = 1;
        while (i < list.length - 1 && t > list[i]) i++;
        return run[i - 1] + ((t - list[i - 1]) / (list[i] - list[i - 1])) * (run[i] - run[i - 1]);
      };
    };
    const [mu, mv] = [(us[0] + us[us.length - 1]) / 2, (vs[0] + vs[vs.length - 1]) / 2];
    const [U, W] = [far(us, (t) => s.at(t, mv)), far(vs, (t) => s.at(mu, t))];
    for (let j = 1; j < vs.length; j++) for (let i = 1; i < us.length; i++) {
      const h = hole(i - 1, j - 1);
      const [a, c, d, e] = h ?? [1 / 3, 2 / 3, 1 / 3, 2 / 3];
      // three by three pieces: the borders are cut in thirds, whatever the window's size, so that cells beside each other meet
      const grid: { p: V; n: V; uv: [number, number] }[][] = [];
      for (let y = 0; y < 4; y++) {
        grid.push([]);
        for (let x = 0; x < 4; x++) {
          const inner = x % 3 !== 0 && y % 3 !== 0;
          const [fx, fy] = inner ? [x === 1 ? a : c, y === 1 ? d : e] : [x / 3, y / 3];
          const [u, v] = [us[i - 1] + (us[i] - us[i - 1]) * fx, vs[j - 1] + (vs[j] - vs[j - 1]) * fy];
          grid[y].push({ p: s.at(u, v), n: s.normal(u, v), uv: [U(u), W(v)] });
        }
      }
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
        if (h && x === 1 && y === 1) continue;
        const q = [grid[y][x], grid[y][x + 1], grid[y + 1][x + 1], grid[y + 1][x]];
        this.quad(q.map((k) => k.p), q.map((k) => k.n), q.map((k) => k.uv), dim);
      }
      if (!h) continue;
      const rim = [grid[1][1], grid[1][2], grid[2][2], grid[2][1]].map((k) => k.p);
      const n = unit(rim.reduce<V>((t, _, k) => add(t, [grid[1][1], grid[1][2], grid[2][2], grid[2][1]][k].n), [0, 0, 0]));
      const mid = rim.reduce<V>((t, p) => add(t, p, 0.25), [0, 0, 0]);
      const back = rim.map((p) => add(add(p, n, -dot(sub(p, mid), n)), n, -deep));
      for (let k = 0; k < 4; k++) {
        const m = (k + 1) % 4;
        const side = unit(cross(sub(rim[k], rim[m]), n));
        this.quad([rim[k], rim[m], back[m], back[k]], [side, side, side, side], [[0, 0], [1, 0], [1, 0.4], [0, 0.4]], dim * 0.62);
      }
      if (panes) panes.quad(back[0], back[1], back[2], back[3], ((i * 7 + j * 3) % 4) / 4, (((i * 7 + j * 3) % 4) + 1) / 4, 0, 1);
    }
  }

  /** A sheet with a window hole in every cell that can be seen through from both sides, `thick` metres of box between its two faces. */
  lattice(s: Bend, us: readonly number[], vs: readonly number[], hole: (i: number, j: number) => Hole | null, thick = 0.45): void {
    const at = (u: number, v: number): { p: V; n: V } => ({ p: s.at(u, v), n: s.normal(u, v) });
    const [m, k] = [vs.length - 1, us.length - 1];
    for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) {
      const cell = (x: number, y: number): { p: V; n: V } => at(us[i] + (us[i + 1] - us[i]) * x, vs[j] + (vs[j + 1] - vs[j]) * y);
      const out = [cell(0, 0), cell(1, 0), cell(1, 1), cell(0, 1)];
      const h = hole(i, j);
      const size = [Math.hypot(...sub(out[1].p, out[0].p)), Math.hypot(...sub(out[3].p, out[0].p))];
      const plain = (list: readonly { p: V; n: V }[], uv: readonly (readonly [number, number])[]): void => {
        this.quad(list.map((q) => q.p), list.map((q) => q.n), uv);
        const b = [1, 0, 3, 2].map((q) => ({ p: add(list[q].p, list[q].n, -thick), n: [-list[q].n[0], -list[q].n[1], -list[q].n[2]] as V }));
        this.quad(b.map((q) => q.p), b.map((q) => q.n), [1, 0, 3, 2].map((q) => uv[q]), 0.86);
      };
      const wall = (a: { p: V; n: V }, c: { p: V; n: V }): void => {
        // from the front edge a-c back through the thickness
        const [a1, c1] = [add(a.p, a.n, -thick), add(c.p, c.n, -thick)];
        const n = unit(cross(sub(c.p, a.p), sub(a1, a.p)));
        this.quad([a.p, c.p, c1, a1], [n, n, n, n], [[0, 0], [1, 0], [1, 0.4], [0, 0.4]], 0.7);
      };
      if (!h) plain(out, [[0, 0], [size[0], 0], [size[0], size[1]], [0, size[1]]]);
      else {
        const inn = [cell(h[0], h[2]), cell(h[1], h[2]), cell(h[1], h[3]), cell(h[0], h[3])];
        for (let q = 0; q < 4; q++) {
          const r = (q + 1) % 4;
          const w = size[q % 2];
          plain([out[q], out[r], inn[r], inn[q]], [[0, 0], [w, 0], [w * 0.8, 0.6], [w * 0.2, 0.6]]);
          wall(inn[q], inn[r]);
        }
      }
      if (j === 0) wall(out[1], out[0]);
      if (i === k - 1) wall(out[2], out[1]);
      if (j === m - 1) wall(out[3], out[2]);
      if (i === 0) wall(out[0], out[3]);
    }
  }

  mesh(b: DistrictBuilder, m: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3], ['flood', this.flood, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.castShadow = o.receiveShadow = true;
    b.add(o);
    return o;
  }
}

/** The metal's material: its own light at night is only what `flood` says the lamps throw on it. */
export function cladding(b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters, night = 1): THREE.MeshStandardMaterial {
  const m = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, ...p }));
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute vec3 flood;\nvarying vec3 vFlood;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlood = flood;')}`;
    sh.fragmentShader = carry(`varying vec3 vFlood;\n${sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vFlood * diffuseColor.rgb * emissive.r;')}`);
  };
  m.customProgramCacheKey = () => 'bent-skin';
  b.nightGlow(m, 0, night);
  return m;
}

/** What lamps on the ground throw on a wall: each with its place, its colour (times how strong it is) and how far it reaches. */
export function lamps(list: readonly { at: V; color: number; power: number; reach: number }[], low: RGB): (p: V, n: V) => RGB {
  const all = list.map((l) => ({ ...l, c: new THREE.Color(l.color) }));
  return (p, n) => {
    const out: [number, number, number] = [low[0], low[1], low[2]];
    for (const l of all) {
      const to = sub(l.at, p);
      const d = Math.hypot(...to);
      const facing = Math.max(0, dot(n, to) / d) * 0.8 + 0.2 * Math.max(0, 1 + dot(n, to) / d);
      const k = (l.power * facing) / (1 + (d / l.reach) ** 2);
      out[0] += l.c.r * k;
      out[1] += l.c.g * k;
      out[2] += l.c.b * k;
    }
    return out;
  };
}

export { mix };
