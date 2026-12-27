// What The Shops at Crystals' outside is made of (heroCrystals.district.ts): flat facets clad in metal, each vertex with the lamplight that falls on it at
// night, and flat many-cornered panes (glass, windows, signs) cut from one painted sheet.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import type { P, V } from './heroCrystalsPlan.ts';
import { carry } from './heroNynyKit.ts';
import { lit, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { pack } from './placeKit.ts';

export type RGB = readonly [number, number, number];
/** The light a place gets at night from the lamps, by where it is and the way it faces. */
export type Lamps = (p: V, n: V) => RGB;

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const half = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const far = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const middle = (ring: readonly V[]): V => [0, 1, 2].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length) as unknown as V;

/** The way a flat piece faces (away from `back`), and in it the way to the right and the way up, as someone before it sees them. */
export interface Frame {
  readonly n: V;
  readonly u: V;
  readonly v: V;
}
export function frameOf(ring: readonly V[], back: V): Frame {
  let n: V = [0, 0, 0];
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    n = [n[0] + (p[1] - q[1]) * (p[2] + q[2]), n[1] + (p[2] - q[2]) * (p[0] + q[0]), n[2] + (p[0] - q[0]) * (p[1] + q[1])];
  }
  n = unit(n);
  if (dot(n, sub(middle(ring), back)) < 0) n = [-n[0], -n[1], -n[2]];
  // a piece that lies almost flat is read from the south
  const u = unit(Math.abs(n[1]) > 0.985 ? [1, 0, 0] : [n[2], 0, -n[0]]);
  return { n, u, v: cross(n, u) };
}
const triangles = (ring: readonly V[], { u, v }: Frame): number[][] => THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(dot(p, u), dot(p, v))), []);

/** Facets of one metal, gathered into one mesh. The picture repeats every `tile` metres. */
export class Clad {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly flood: number[] = [];
  private readonly at: { readonly x: number; readonly z: number };
  private readonly tile: number;
  private turn = 0;

  constructor(at: { readonly x: number; readonly z: number }, tile: number) {
    this.at = at;
    this.tile = tile;
  }

  private vert(p: V, n: V, s: V, t: V, c: THREE.Color, f: RGB): void {
    this.pos.push(p[0] - this.at.x, p[1], p[2] - this.at.z);
    this.nor.push(...n);
    this.uv.push(dot(p, s) / this.tile + this.turn, dot(p, t) / this.tile + this.turn * 1.7);
    this.col.push(c.r, c.g, c.b);
    this.flood.push(...f);
  }

  /** A flat piece seen from the side away from `back`; its seams run `seam` degrees from level. Cut small enough (`step` metres) for the lamplight to fade over it. */
  face(ring: readonly V[], back: V, seam: number, tint: number, lamps: Lamps, step = 4): void {
    const f = frameOf(ring, back);
    const [cos, sin] = [Math.cos((seam * Math.PI) / 180), Math.sin((seam * Math.PI) / 180)];
    const s = [0, 1, 2].map((k) => f.u[k] * cos + f.v[k] * sin) as unknown as V;
    const t = [0, 1, 2].map((k) => f.v[k] * cos - f.u[k] * sin) as unknown as V;
    const c = new THREE.Color(tint);
    this.turn = (this.turn + 0.37) % 1;
    const put = (a: V, b: V, d: V): void => {
      const [ab, bd, da] = [far(a, b), far(b, d), far(d, a)];
      const long = Math.max(ab, bd, da);
      if (long > step) {
        if (long === ab) put(a, half(a, b), d), put(half(a, b), b, d);
        else if (long === bd) put(a, b, half(b, d)), put(a, half(b, d), d);
        else put(a, b, half(d, a)), put(half(d, a), b, d);
        return;
      }
      for (const p of dot(cross(sub(b, a), sub(d, a)), f.n) > 0 ? [a, b, d] : [a, d, b]) this.vert(p, f.n, s, t, c, lamps(p, f.n));
    };
    for (const [i, j, k] of triangles(ring, f)) put(ring[i], ring[j], ring[k]);
  }

  /** A curved piece: `at(i, j)` for i to `m` and j to `n`; smooth, facing the side `out` is on. The seams run along i. */
  curve(at: (i: number, j: number) => V, m: number, n: number, out: V, tint: number, lamps: Lamps): void {
    const c = new THREE.Color(tint);
    const normal = (i: number, j: number): V => {
      const k = unit(cross(sub(at(Math.min(m, i + 1), j), at(Math.max(0, i - 1), j)), sub(at(i, Math.min(n, j + 1)), at(i, Math.max(0, j - 1)))));
      return dot(k, out) < 0 ? [-k[0], -k[1], -k[2]] : k;
    };
    const cell = (i: number, j: number): [V, V] => [at(i, j), normal(i, j)];
    const mid = normal(m >> 1, n >> 1);
    const along = unit(sub(at(m, n >> 1), at(0, n >> 1)));
    const s = unit([along[0] - mid[0] * dot(along, mid), along[1] - mid[1] * dot(along, mid), along[2] - mid[2] * dot(along, mid)]);
    const t = cross(mid, s);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
      const [p, q, r, o] = [cell(i, j), cell(i + 1, j), cell(i + 1, j + 1), cell(i, j + 1)];
      for (const [a, b, d] of [[p, q, r], [p, r, o]] as const) {
        const right = dot(cross(sub(b[0], a[0]), sub(d[0], a[0])), a[1]) > 0;
        for (const [x, k] of right ? [a, b, d] : [a, d, b]) this.vert(x, k, s, t, c, lamps(x, k));
      }
    }
  }

  /** Level ground or roof, once round. */
  level(ring: readonly P[], y: number, seam: number, tint: number, lamps: Lamps, step = 9): void {
    this.face(ring.map(([x, z]) => [x, y, z]), [0, y - 100, 0], seam, tint, lamps, step);
  }

  mesh(b: DistrictBuilder, m: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3], ['flood', this.flood, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.castShadow = o.receiveShadow = true;
    b.root.add(o);
    return o;
  }
}

/** The metal under the lamps: what a facet is lit with at night comes with its corners (`flood`). */
export function lamplit(b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = std(b, { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide, ...p });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute vec3 flood;\nvarying vec3 vFlood;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlood = flood;')}`;
    // `emissive` is white times the night, so it is the switch for the lamps
    sh.fragmentShader = carry(`varying vec3 vFlood;\n${sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vFlood * diffuseColor.rgb;')}`);
  };
  m.customProgramCacheKey = () => 'crystals-lamps';
  b.nightGlow(m, 0, 1);
  return m;
}

/** Draws one pane, in pixels from its top left corner: `at` is where a place in the world is on it, `m` how many pixels a metre is, `dark` whether it is night. */
export type PanePaint = (g: Ctx, at: (p: V) => readonly [number, number], m: number, dark: boolean, w: number, h: number) => void;
interface Pane {
  readonly ring: readonly V[];
  readonly f: Frame;
  readonly u0: number;
  readonly v1: number;
  readonly m: number;
  readonly paint: PanePaint;
  readonly w: number;
  readonly h: number;
  x: number;
  y: number;
}

/** Flat pieces with a picture of their own each, all on one sheet, painted for the day and for the night. */
export class Panes {
  private readonly list: Pane[] = [];
  private readonly at: { readonly x: number; readonly z: number };
  constructor(at: { readonly x: number; readonly z: number }) {
    this.at = at;
  }

  /** `m`: pixels a metre; `out`: how far it stands before the ring, metres. */
  add(ring: readonly V[], back: V, m: number, paint: PanePaint, out = 0): void {
    const f = frameOf(ring, back);
    const at = ring.map((p): V => [p[0] + f.n[0] * out, p[1] + f.n[1] * out, p[2] + f.n[2] * out]);
    const [us, vs] = [at.map((p) => dot(p, f.u)), at.map((p) => dot(p, f.v))];
    const [u0, v1] = [Math.min(...us), Math.max(...vs)];
    this.list.push({ ring: at, f, u0, v1, m, paint, w: Math.ceil((Math.max(...us) - u0) * m) + 2, h: Math.ceil((v1 - Math.min(...vs)) * m) + 2, x: 0, y: 0 });
  }

  *build(b: DistrictBuilder, width: number, day: number, night: number, p: THREE.MeshStandardMaterialParameters): Generator<string, THREE.Mesh, void> {
    const tall = pack(this.list, width);
    if (tall > 1024) throw new Error(`crystals: a sheet ${width} by ${tall}: ${this.list.map((q) => `${q.w}x${q.h}`).join(' ')}`);
    const px = (q: Pane, w: V): readonly [number, number] => [(dot(w, q.f.u) - q.u0) * q.m + 1, (q.v1 - dot(w, q.f.v)) * q.m + 1];
    const texs: THREE.CanvasTexture[] = [];
    for (const dark of [false, true]) {
      const c = b.res.canvas(width, tall);
      const g = c.getContext('2d') as Ctx;
      for (const q of this.list) {
        g.save();
        g.beginPath();
        g.rect(q.x, q.y, q.w, q.h);
        g.clip();
        g.translate(q.x, q.y);
        q.paint(g, (w) => px(q, w), q.m, dark, q.w, q.h);
        g.restore();
        paintNow(g);
        yield 'crystals pane';
      }
      const t = b.res.texture(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      texs.push(t);
    }
    const [pos, nor, uv]: number[][] = [[], [], []];
    for (const q of this.list) for (const [i, j, k] of triangles(q.ring, q.f)) {
      const [a, c, d] = [q.ring[i], q.ring[j], q.ring[k]];
      for (const w of dot(cross(sub(c, a), sub(d, a)), q.f.n) > 0 ? [a, c, d] : [a, d, c]) {
        const [x, y] = px(q, w);
        pos.push(w[0] - this.at.x, w[1], w[2] - this.at.z);
        nor.push(...q.f.n);
        uv.push((q.x + x) / width, 1 - (q.y + y) / tall);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const o = new THREE.Mesh(b.res.geometry(g), lit(b, { map: texs[0], emissiveMap: texs[1], ...p }, day, night));
    o.receiveShadow = true;
    b.root.add(o);
    return o;
  }
}
