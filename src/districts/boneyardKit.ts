// What the old signs in the Neon Museum's yard are made of (heroBoneyard.ts): painted tin with rust, letters cut from it, faces full of bulbs, glass tubes. A sign
// stands on a `Stand` (it may lean and tip), and everything goes into two skins, each one mesh: plain tin, and faces with bulbs. Every corner has a
// colour of its own and the colour of the floodlight on it, so forty signs in twelve lights are two draws.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { trace } from './glyphTrace.ts';
import { Frame, solidRing } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import { mesh, picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import type { Cell, Sheet } from './placeKit.ts';
import { wordsPen } from './signLetters.ts';

export const SLAB_FONT = "900 #px 'Rockwell Extra Bold', Rockwell, 'Roboto Slab', Georgia, serif";
export const BLOCK_FONT = "900 #px 'Arial Black', Arial, sans-serif";
export const SANS_FONT = 'bold #px Arial, Helvetica, sans-serif';
export const NARROW_FONT = "bold #px 'Arial Narrow', 'Liberation Sans Narrow', Arial, sans-serif";
export const HAND_FONT = "italic bold #px 'Brush Script MT', 'Segoe Script', cursive";
export const ROMAN_FONT = "bold #px Georgia, 'Times New Roman', serif";

/** Where a sign stands: u to the right of somebody looking at it, y up its face, v out of it. It leans back about its foot, and tips to its left. */
export class Stand {
  readonly F: Frame;
  private readonly m = new THREE.Matrix4();
  private static readonly v = new THREE.Vector3();
  constructor(F: Frame, u: number, v: number, o: { turn?: number; lean?: number; tip?: number; y?: number } = {}) {
    this.F = F.at(u, v, o.turn ?? 0);
    this.m.makeRotationFromEuler(new THREE.Euler(-(o.lean ?? 0), this.F.yaw, o.tip ?? 0, 'YXZ')).setPosition(this.F.x, o.y ?? 0, this.F.z);
  }
  p(u: number, y: number, v: number): P3 {
    const p = Stand.v.set(u, y, v).applyMatrix4(this.m);
    return [p.x, p.y, p.z];
  }
}

/** An outline cut from tin: rings in metres round its middle (the first against the clock, its holes with it), and how it is filled. */
export interface Cut {
  readonly parts: readonly { readonly rings: readonly (readonly P2[])[]; readonly pts: readonly P2[]; readonly tris: readonly number[][] }[];
}

const area = (r: readonly P2[]): number => r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) / 2;

function part(outer: readonly P2[], holes: readonly (readonly P2[])[]): Cut['parts'][number] {
  const rings = [area(outer) < 0 ? [...outer].reverse() : outer, ...holes.map((h) => (area(h) > 0 ? [...h].reverse() : h))];
  const V = rings.map((r) => r.map(([x, y]) => new THREE.Vector2(x, y)));
  const pts = rings.flat();
  const tris = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)).map((t) => {
    const [a, b, c] = t.map((i) => pts[i]);
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? t : [t[0], t[2], t[1]];
  });
  return { rings, pts, tris };
}

/** Straight-edged shapes by their corners, in a box of 1 by 1 (from 0, or round the middle): `w` by `h` metres. */
export function corners(rings: readonly (readonly P2[])[], w: number, h: number, middle = false): Cut {
  const [first, ...holes] = rings.map((r) => r.map(([x, y]): P2 => [(middle ? x : x - 0.5) * w, (middle ? y : y - 0.5) * h]));
  return { parts: [part(first, holes)] };
}

/** The same outline seen from behind. */
export const mirrored = (c: Cut): Cut => ({ parts: c.parts.map((p) => ({ rings: p.rings.map((r) => r.map(([x, y]) => [-x, y] as const).reverse()), pts: p.pts.map(([x, y]) => [-x, y] as const), tris: p.tris.map(([a, b, d]) => [a, d, b]) })) });

const cuts = new Map<string, Cut>();
/** What `pen` fills or strokes in a box of `w` by `h` metres, traced once for each `key`. `texels` on the longer side; `eps`: how far a corner may be off. */
export function drawn(key: string, w: number, h: number, pen: (g: Ctx, cw: number, ch: number) => void, texels = 300, eps = 0.6): Cut {
  const id = `${key}|${w}|${h}|${texels}`;
  let cut = cuts.get(id);
  if (cut) return cut;
  const k = texels / Math.max(w, h);
  const c = document.createElement('canvas');
  const [cw, ch] = [(c.width = Math.round(w * k)), (c.height = Math.round(h * k))];
  const g = c.getContext('2d', { willReadFrequently: true }) as Ctx;
  g.fillStyle = g.strokeStyle = '#000';
  pen(g, cw, ch);
  const px = g.getImageData(0, 0, cw, ch).data;
  const alpha = new Uint8Array(cw * ch);
  for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3];
  const m = (p: readonly (readonly [number, number])[]): P2[] => p.map(([x, y]) => [((x + 0.5) / cw - 0.5) * w, (0.5 - (y + 0.5) / ch) * h] as const);
  cut = { parts: trace(alpha, cw, ch, eps).map((o) => part(m(o.outer), o.holes.map(m))) };
  c.width = c.height = 0;
  cuts.set(id, cut);
  return cut;
}
/** Words in a type, as large as `w` by `h` allows. */
export const words = (text: string, font: string, w: number, h: number, spread = 0, texels = 260): Cut => drawn(`${text}|${font}|${spread}`, w, h, wordsPen(text, font, spread), texels);

/** A light on the ground in front of a sign: its colour, and how much of it there is. */
export interface Flood {
  c: number;
  power?: number;
  /** How high it still reaches (m). */
  reach?: number;
}

export interface Dress {
  face: number;
  edge?: number;
  /** Metres from back to front. */
  d?: number;
  /** The face lies this deep in its rim: a pan letter. */
  pan?: number;
  /** Metres between bulbs; none: bare tin. */
  bulbs?: number;
  /** How many of them are lit after dark: 0 (none) to 1. */
  lamp?: number;
  back?: number;
}

/** Where on the tin's picture nothing is painted (glass tubes take their colour whole there). */
const CLEAN: P2 = [0.004, 0.996];

/** Corners with a colour, a light and a place on the picture. */
class Skin {
  readonly pos: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  readonly flood: number[] = [];
  readonly index: number[] = [];
  get size(): number {
    return this.pos.length / 3;
  }
}

const tint = new THREE.Color();
const rgb = (c: number): readonly [number, number, number] => {
  tint.setHex(c);
  return [tint.r, tint.g, tint.b];
};

export class Yard {
  private readonly tin = new Skin();
  private readonly sock = new Skin();
  /** The light everything drawn next stands in. */
  private light: readonly [number, number, number] = [0, 0, 0];
  private power = 0;
  private reach = 9;
  readonly b: DistrictBuilder;
  /** Restored signs: new paint and all their bulbs. */
  private readonly fresh: boolean;

  constructor(b: DistrictBuilder, fresh = false) {
    this.b = b;
    this.fresh = fresh;
  }

  get corners(): number {
    return this.tin.size + this.sock.size;
  }

  /** From here on, this floodlight. */
  lit(f: Flood): this {
    this.light = rgb(f.c);
    [this.power, this.reach] = [f.power ?? 0.8, f.reach ?? 9];
    return this;
  }

  /** One corner: returns its number. `share`: how much of the light falls on it; `lamp`: its bulbs. */
  private corner(s: Skin, p: P3, c: readonly [number, number, number], u: number, v: number, share: number, lamp = 0): number {
    const k = this.power * share * Math.max(0.1, Math.min(1, 1.12 - p[1] / this.reach));
    s.pos.push(p[0], p[1], p[2]);
    s.uv.push(u, v);
    s.col.push(c[0], c[1], c[2]);
    s.flood.push(this.light[0] * k, this.light[1] * k, this.light[2] * k, lamp);
    return s.size - 1;
  }

  /** A shape cut out of tin, its middle at (u, y) and its back at v. */
  cut(S: Stand, shape: Cut, o: Dress, u = 0, y = 0, v = 0): void {
    const { face, edge = face, d = 0.3, pan = 0, bulbs = 0, lamp = 0, back } = o;
    const [cf, ce] = [rgb(face), rgb(edge)];
    const s = bulbs ? this.sock : this.tin;
    const t = this.tin;
    const m = bulbs ? 1 / (bulbs * 8) : 0.4;
    const at = v + d - pan;
    for (const { rings, pts, tris } of shape.parts) {
      const first = s.size;
      for (const [a, b] of pts) this.corner(s, S.p(u + a, y + b, at), cf, a * m, b * m, 1, lamp);
      for (const [i, j, k] of tris) s.index.push(first + i, first + j, first + k);
      if (back !== undefined) {
        const n = t.size;
        const cb = rgb(back);
        for (const [a, b] of pts) this.corner(t, S.p(u + a, y + b, v), cb, a * 0.4, b * 0.4, 0.15);
        for (const [i, j, k] of tris) t.index.push(n + k, n + j, n + i);
      }
      for (const ring of rings) {
        let run = 0;
        for (let i = 0; i < ring.length; i++) {
          const [a, c] = [ring[i], ring[(i + 1) % ring.length]];
          const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
          this.strip(S, [u + a[0], y + a[1]], [u + c[0], y + c[1]], v, v + d, ce, run, l, false);
          if (pan) this.strip(S, [u + a[0], y + a[1]], [u + c[0], y + c[1]], at, v + d, ce, run, l, true);
          run += l;
        }
      }
    }
  }

  /** The tin round the edge of a shape, from depth v0 to v1; `inside`: the inner side of its rim. */
  private strip(S: Stand, a: P2, c: P2, v0: number, v1: number, col: readonly [number, number, number], run: number, l: number, inside: boolean): void {
    const t = this.tin;
    const n = t.size;
    const [r0, r1] = [run * 0.4, (run + l) * 0.4];
    this.corner(t, S.p(a[0], a[1], v0), col, r0, 0, 0.4);
    this.corner(t, S.p(c[0], c[1], v0), col, r1, 0, 0.4);
    this.corner(t, S.p(c[0], c[1], v1), col, r1, 0.3, 0.75);
    this.corner(t, S.p(a[0], a[1], v1), col, r0, 0.3, 0.75);
    if (inside) t.index.push(n, n + 2, n + 1, n, n + 3, n + 2);
    else t.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  /** A flat piece by four corners seen from the front (bottom left, bottom right, top right, top left), in the stand's numbers. */
  quad(S: Stand, bl: P3, br: P3, tr: P3, tl: P3, c: number, o: { bulbs?: number; lamp?: number; share?: number } = {}): void {
    const s = o.bulbs ? this.sock : this.tin;
    const m = o.bulbs ? 1 / (o.bulbs * 8) : 0.4;
    const [w, h] = [Math.hypot(br[0] - bl[0], br[1] - bl[1], br[2] - bl[2]), Math.hypot(tl[0] - bl[0], tl[1] - bl[1], tl[2] - bl[2])];
    const n = s.size;
    const col = rgb(c);
    [bl, br, tr, tl].forEach((p, i) => this.corner(s, S.p(...p), col, (i === 1 || i === 2 ? w : 0) * m, (i > 1 ? h : 0) * m, o.share ?? 1, o.lamp ?? 0));
    s.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  /** A box by its edges; `front`: the colour of its face, which may have bulbs. */
  box(S: Stand, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: number, o: { front?: number; bulbs?: number; lamp?: number } = {}): void {
    this.quad(S, [u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], o.front ?? c, o);
    this.quad(S, [u1, y0, v1], [u1, y0, v0], [u1, y1, v0], [u1, y1, v1], c, { share: 0.4 });
    this.quad(S, [u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], c, { share: 0.4 });
    this.quad(S, [u1, y0, v0], [u0, y0, v0], [u0, y1, v0], [u1, y1, v0], c, { share: 0.12 });
    this.quad(S, [u0, y1, v1], [u1, y1, v1], [u1, y1, v0], [u0, y1, v0], c, { share: 0.1 });
    this.quad(S, [u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], c, { share: 0.6 });
  }

  /** A square bar between two points of the stand. */
  bar(S: Stand, a: P3, c: P3, w: number, col: number): void {
    this.barAt(S.p(...a), S.p(...c), w, col);
  }
  barAt(a: P3, c: P3, w: number, col: number): void {
    const [A, C] = [new THREE.Vector3(...a), new THREE.Vector3(...c)];
    const along = C.clone().sub(A).normalize();
    const side = new THREE.Vector3(0, 1, 0).cross(along);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize().multiplyScalar(w * 0.7);
    const up = along.clone().cross(side.clone().normalize()).normalize().multiplyScalar(w * 0.7);
    // three sides with their corners shared: at this size nobody sees the difference
    const t = this.tin;
    const n = t.size;
    const k = rgb(col);
    for (const P of [A, C]) for (const [s, u] of [[0, 1], [-0.87, -0.5], [0.87, -0.5]]) {
      const q = P.clone().addScaledVector(side, s).addScaledVector(up, u);
      this.corner(t, [q.x, q.y, q.z], k, ...CLEAN, 0.35);
    }
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      t.index.push(n + i, n + 3 + j, n + j, n + i, n + 3 + i, n + 3 + j);
    }
  }

  /** What holds a sign up from behind: two legs back to the ground, their braces and a rail across. `w`: between the legs, `h`: how high they hold it. */
  trestle(S: Stand, w: number, h: number, v = 0, out = h * 0.45, u = 0, col = 0x3b3431): void {
    const feet: P3[] = [];
    const heads: P3[] = [];
    const F = S.F;
    for (const s of [-1, 1]) {
      const head = S.p(u + (s * w) / 2, h, v);
      const [fx, fz] = F.g(u + (s * w) / 2, 0);
      const back = (head[0] - fx) * Math.sin(F.yaw) + (head[2] - fz) * Math.cos(F.yaw);
      const [x, z] = F.g(u + (s * w) / 2, back - out);
      const foot: P3 = [x, 0, z];
      const near = S.p(u + (s * w) / 2, 0, v);
      this.barAt(head, foot, 0.09, col);
      this.barAt([near[0], 0, near[2]], head, 0.08, col);
      this.barAt([(head[0] + near[0]) / 2, head[1] * 0.5, (head[2] + near[2]) / 2], [x * 0.55 + near[0] * 0.45, 0, z * 0.55 + near[2] * 0.45], 0.06, col);
      feet.push(foot);
      heads.push(head);
    }
    this.barAt(heads[0], heads[1], 0.07, col);
    this.barAt([(heads[0][0] + feet[0][0]) / 2, heads[0][1] / 2, (heads[0][2] + feet[0][2]) / 2], [(heads[1][0] + feet[1][0]) / 2, heads[1][1] / 2, (heads[1][2] + feet[1][2]) / 2], 0.06, col);
  }

  /** A glass tube along a line of the stand's u and y, at depth v: milky by day, `c` after dark. */
  tube(S: Stand, line: readonly P2[], v: number, r: number, c: number, closed = false, glow = 1): void {
    const t = this.tin;
    const day = tint.setHex(c).lerp(new THREE.Color(0xffffff), 0.72);
    const [dr, dg, db] = [day.r, day.g, day.b];
    const on = rgb(c);
    const n = t.size;
    const m = line.length;
    line.forEach((p, i) => {
      const [q, s] = [line[closed ? (i + m - 1) % m : Math.max(0, i - 1)], line[closed ? (i + 1) % m : Math.min(m - 1, i + 1)]];
      const l = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1;
      const [nx, ny] = [(-(s[1] - q[1]) / l) * r, ((s[0] - q[0]) / l) * r];
      for (const [k, h] of [[1, 0], [0, 1.2], [-1, 0]]) {
        t.pos.push(...S.p(p[0] + nx * k, p[1] + ny * k, v + h * r));
        t.uv.push(...CLEAN);
        t.col.push(dr, dg, db);
        t.flood.push((on[0] / dr) * glow, (on[1] / dg) * glow, (on[2] / db) * glow, 0);
      }
    });
    for (let i = 0; i < (closed ? m : m - 1); i++) {
      const [a, c2] = [n + i * 3, n + ((i + 1) % m) * 3];
      for (const k of [0, 1]) t.index.push(a + k, a + k + 1, c2 + k + 1, a + k, c2 + k + 1, c2 + k);
    }
  }
  /** Tubes round every edge of a shape, `inset` metres in from it. */
  outline(S: Stand, shape: Cut, v: number, r: number, c: number, inset = 0, u = 0, y = 0, glow = 1): void {
    for (const { rings } of shape.parts) for (const ring of rings) if (ring.length > 2) this.tube(S, pulled(ring, inset).map(([a, b]) => [u + a, y + b] as const), v, r, c, true, glow);
  }

  /** A piece of the painted sheet on the stand, its middle at (u, y). */
  picture(s: Sheet, c: Cell, S: Stand, u: number, y: number, w: number, h: number, v: number): void {
    s.quad(c, S.p(u - w / 2, y + h / 2, v), S.p(u + w / 2, y + h / 2, v), S.p(u + w / 2, y - h / 2, v), S.p(u - w / 2, y - h / 2, v));
  }

  /** Any smooth body: a net of (n + 1) by (m + 1) points, each with its colour; its sides are seen from where the net runs against the clock. */
  net(n: number, m: number, at: (i: number, j: number) => { p: P3; c: number; share?: number }, o: { bulbs?: number; lamp?: number; across?: number; up?: number } = {}): void {
    const s = o.bulbs ? this.sock : this.tin;
    const first = s.size;
    const k = o.bulbs ? 1 / (o.bulbs * 8) : 0.4;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const { p, c, share = 1 } = at(i, j);
      this.corner(s, p, rgb(c), (i / n) * (o.across ?? 1) * k, (j / m) * (o.up ?? 1) * k, share, o.lamp ?? 0);
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const a = first + j * (n + 1) + i;
      s.index.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  }

  /** The ground under a sign, solid up to `h`: `w` along it, from v0 to v1 behind and before its foot. */
  stop(S: Stand, w: number, v0: number, v1: number, h: number, u = 0): void {
    const F = S.F;
    solidRing(this.b, [F.g(u - w / 2, v0), F.g(u + w / 2, v0), F.g(u + w / 2, v1), F.g(u - w / 2, v1)], 0, h);
  }

  /** Once, at the end: the two meshes. */
  *finish(): Generator<string> {
    const { b, fresh } = this;
    const dusk = { value: 0 };
    b.every((_dt, _t, night) => {
      dusk.value = night;
    });
    const dark = picture(b, 4, 4, (g) => ((g.fillStyle = '#000'), g.fillRect(0, 0, 4, 4)));
    for (const [s, map, glow, rough] of [[this.tin, picture(b, 512, 512, fresh ? freshTin : tinArt), dark, fresh ? 0.42 : 0.62], [this.sock, picture(b, 512, 512, (g) => sockets(g, false, fresh)), picture(b, 512, 512, (g) => sockets(g, true, fresh)), 0.5]] as const) {
      if (!s.size) continue;
      yield 'boneyard paint';
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
      yield 'boneyard skin';
      g.setAttribute('flood', new THREE.Float32BufferAttribute(s.flood, 4));
      g.setIndex(s.index);
      yield 'boneyard lights';
      g.computeVertexNormals();
      const m = std(b, { map, emissiveMap: glow, emissive: 0xffffff, vertexColors: true, roughness: rough, metalness: 0.08, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.dusk = dusk;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 flood;\nvarying vec4 vFlood;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlood = flood;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float dusk;\nvarying vec4 vFlood;')
          .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = (vFlood.rgb * diffuseColor.rgb + texture2D(emissiveMap, vEmissiveMapUv).rgb * mix(vec3(1.0, 0.82, 0.52), diffuseColor.rgb, 0.35) * vFlood.a) * dusk;');
      };
      m.customProgramCacheKey = () => 'boneyard';
      mesh(b, g, m).name = 'boneyard';
      for (const list of [s.pos, s.uv, s.col, s.flood, s.index]) list.length = 0;
      yield 'boneyard signs';
    }
  }
}

/** A ring drawn in by `d` (out when below nothing). */
export function pulled(r: readonly P2[], d: number): P2[] {
  if (!d) return [...r];
  return r.map((p, i) => {
    const [a, c] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]];
    const n = (u: P2, v: P2): P2 => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l];
    };
    const [m, q] = [n(a, p), n(p, c)];
    const t = Math.min(2.5, 1 / Math.max(0.2, 1 + m[0] * q[0] + m[1] * q[1])) * d;
    return [p[0] + (m[0] + q[0]) * t, p[1] + (m[1] + q[1]) * t] as const;
  });
}

let seed = 1;
const roll = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Painted sheet metal that stood in the sun for fifty years: chalky, streaked, rust round its seams and rivets. Greys and browns; the corners bring the colour. */
function tinArt(g: Ctx): void {
  const n = 512;
  seed = 4711;
  g.fillStyle = '#f4f1ec';
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) {
    const [x, y, w] = [roll() * n, roll() * n, 6 + roll() * 60];
    g.fillStyle = `rgba(${roll() < 0.5 ? '255,255,255' : '150,142,134'},${0.05 + roll() * 0.1})`;
    g.fillRect(x, y, w, 2 + roll() * 26);
  }
  // rust: a crowd of small blots, most of them where water stands (under a seam, round a rivet), a few with a dark heart, all with a run below
  for (let i = 0; i < 64; i++) {
    const [x, y, r] = [roll() * n, i % 3 ? roll() * n : (i % 2) * 256 + 4 + roll() * 14, 1.6 + roll() ** 3 * 15];
    for (const [k, c] of [[1.25, 'rgba(196,140,98,0.2)'], [0.9, 'rgba(176,106,64,0.34)'], [0.5, 'rgba(128,70,42,0.5)']] as const) {
      g.fillStyle = c;
      g.beginPath();
      for (let a = 0; a < 11; a++) {
        const t = (a / 11) * Math.PI * 2;
        const q = r * k * (0.55 + 0.75 * roll());
        g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q * 0.8);
      }
      g.fill();
    }
    const run = g.createLinearGradient(0, y, 0, y + r * 7 + 14);
    run.addColorStop(0, 'rgba(160,98,60,0.26)');
    run.addColorStop(1, 'rgba(160,98,60,0)');
    g.fillStyle = run;
    g.fillRect(x - r * 0.35, y, r * 0.7, r * 7 + 14);
  }
  g.fillStyle = 'rgba(60,52,48,0.35)';
  for (const y of [0, 256]) g.fillRect(0, y, n, 2);
  for (const x of [0, 256]) g.fillRect(x, 0, 2, n);
  for (let i = 0; i < 16; i++) for (const k of [8, 264]) {
    g.fillRect(i * 32 + 14, k, 3, 3);
    g.fillRect(k, i * 32 + 14, 3, 3);
  }
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 8, 8);
}

/** Painted sheet metal from this year: a seam and its rivets now and then, and a little dust. */
function freshTin(g: Ctx): void {
  const n = 512;
  seed = 4711;
  g.fillStyle = '#fbfaf8';
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(150,144,136,${0.02 + roll() * 0.04})`;
    g.fillRect(roll() * n, roll() * n, 8 + roll() * 60, 6 + roll() * 60);
  }
  g.fillStyle = 'rgba(70,66,62,0.22)';
  g.fillRect(0, 0, n, 1.5);
  g.fillRect(0, 0, 1.5, n);
  for (let i = 0; i < 8; i++) {
    g.fillRect(i * 64 + 30, 8, 3, 3);
    g.fillRect(8, i * 64 + 30, 3, 3);
  }
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 8, 8);
}

/** A face with 8 by 8 bulbs in their holes, a few gone unless it is `fresh`; `on`: only what shines after dark. */
function sockets(g: Ctx, on: boolean, fresh: boolean): void {
  const n = 512;
  const step = n / 8;
  seed = 90210;
  g.fillStyle = on ? '#2c2c2c' : '#f6f3ee';
  g.fillRect(0, 0, n, n);
  if (!on && !fresh) for (let i = 0; i < 70; i++) {
    g.fillStyle = roll() < 0.6 ? `rgba(140,96,64,${0.05 + roll() * 0.13})` : `rgba(120,116,112,${0.05 + roll() * 0.12})`;
    g.fillRect(roll() * n, roll() * n, 4 + roll() * 44, 8 + roll() * 70);
  }
  seed = 777;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const [x, y, gone] = [(i + 0.5) * step, (j + 0.5) * step, roll() < 0.14 && !fresh];
    const r = step * 0.2;
    if (on) {
      if (gone) continue;
      const halo = g.createRadialGradient(x, y, r * 0.4, x, y, step * 0.5);
      halo.addColorStop(0, '#ffffff');
      halo.addColorStop(0.35, '#d8d8d8');
      halo.addColorStop(1, 'rgba(44,44,44,0)');
      g.fillStyle = halo;
      g.fillRect(x - step / 2, y - step / 2, step, step);
      continue;
    }
    // the hole, the socket's brass, the bulb with its light spot, and its long shadow to the lower right
    g.fillStyle = 'rgba(70,62,58,0.35)';
    g.beginPath();
    g.ellipse(x + r * 0.9, y + r * 1.2, r * 0.8, r * 1.5, -0.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3c332c';
    g.beginPath();
    g.arc(x, y, r * 0.95, 0, Math.PI * 2);
    g.fill();
    if (gone) continue;
    const glass = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 0.95);
    glass.addColorStop(0, '#ffffff');
    glass.addColorStop(0.45, '#d9d6cc');
    glass.addColorStop(1, '#8d8678');
    g.fillStyle = glass;
    g.beginPath();
    g.arc(x - r * 0.05, y - r * 0.05, r * 0.86, 0, Math.PI * 2);
    g.fill();
  }
}
