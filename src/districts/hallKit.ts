// What the convention center's halls and the Westgate share: flat pieces given in world metres, the white ribbon roof (ribbonRoof.ts), walls of glass
// with their fins, and what stands in front of a hall (bollards, lamp masts, wayfinding posts). All pictures are painted here.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { lampGround } from '../world/groundGlow.ts';
import { lit, mesh, picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { Pile, throughHaze } from './heroNynyKit.ts';
import { fill, SANS, type } from './placeKit.ts';
import type { Sheet } from './placeKit.ts';
import type { Place } from './rowGeo.ts';
import { net } from './ribbonRoof.ts';
import type { Ribbon, Tri, V } from './ribbonRoof.ts';

export type { V } from './ribbonRoof.ts';
export type P = readonly [number, number];
type Height = number | ((i: number) => number);

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const toward = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A ring of a building turned so that its outside is on the right of whoever walks along it: `band` then shows its outside. */
export function outward(ring: readonly P[]): P[] {
  let area = 0;
  ring.forEach(([x, z], i) => {
    const [a, c] = ring[(i + 1) % ring.length];
    area += x * c - a * z;
  });
  return area < 0 ? [...ring] : [...ring].reverse();
}

/** Flat and curved pieces of one material, given in world metres and gathered into one mesh. */
export class Faces {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly nor: number[] = [];
  private readonly o: Place;

  constructor(o: Place) {
    this.o = o;
  }

  get corners(): number {
    return this.pos.length / 3;
  }

  tri(a: V, b: V, c: V, ua: P = [0, 0], ub: P = [1, 0], uc: P = [0.5, 1]): void {
    const n = unit(cross(sub(b, a), sub(c, a)));
    for (const p of [a, b, c]) this.pos.push(p[0] - this.o.x, p[1], p[2] - this.o.z);
    this.uv.push(...ua, ...ub, ...uc);
    this.nor.push(...n, ...n, ...n);
  }

  /** Four corners seen from the front: bottom left, bottom right, top right, top left. */
  quad(bl: V, br: V, tr: V, tl: V, u0 = 0, u1 = 1, v0 = 0, v1 = 1): void {
    this.tri(bl, br, tr, [u0, v0], [u1, v0], [u1, v1]);
    this.tri(bl, tr, tl, [u0, v0], [u1, v1], [u0, v1]);
  }

  /** An upright band along a line, seen from the right of whoever walks along it (`flip`: from the left). `u` and `v`: metres a picture covers; `from`: how far up the picture it starts; `whole`: whole pictures on every stretch, so that no pane or door is cut at a corner, or, as a number, whole parts of one. */
  band(line: readonly P[], y0: Height, y1: Height, u: number, v: number, o: { flip?: boolean; closed?: boolean; whole?: boolean | number; from?: number } = {}): void {
    const pts = o.closed ? [...line, line[0]] : line;
    const y = (h: Height, i: number): number => (typeof h === 'number' ? h : h(i % line.length));
    const base = Math.min(...pts.map((_, i) => y(y0, i)));
    const up = (p: V): number => (p[1] - base) / v + (o.from ?? 0);
    let s = 0;
    for (let i = 1; i < pts.length; i++) {
      const [a, c] = [pts[i - 1], pts[i]];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 0.02) continue;
      const parts = Number(o.whole ?? 0);
      const n = parts ? Math.max(1, Math.round((len / u) * parts)) / parts : len / u;
      const [p, q] = [[a, i - 1], [c, i]] as const;
      const at = ([[x, z], k]: readonly [P, number], h: Height): V => [x, y(h, k), z];
      const four = [at(p, y0), at(q, y0), at(q, y1), at(p, y1)];
      const uvs: P[] = [[s, up(four[0])], [s + n, up(four[1])], [s + n, up(four[2])], [s, up(four[3])]];
      if (o.flip) {
        this.tri(four[1], four[0], four[3], [-uvs[1][0], uvs[1][1]], [-uvs[0][0], uvs[0][1]], [-uvs[3][0], uvs[3][1]]);
        this.tri(four[1], four[3], four[2], [-uvs[1][0], uvs[1][1]], [-uvs[3][0], uvs[3][1]], [-uvs[2][0], uvs[2][1]]);
      } else {
        this.tri(four[0], four[1], four[2], uvs[0], uvs[1], uvs[2]);
        this.tri(four[0], four[2], four[3], uvs[0], uvs[2], uvs[3]);
      }
      s += n;
    }
  }

  /** A level piece with that outline; `down`: seen from below. */
  deck(ring: readonly P[], y: number, tile: number, down = false): void {
    const pts = ring.map(([x, z]) => new THREE.Vector2(x, z));
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) {
      const [a, b, c] = t.map((i): V => [pts[i].x, y, pts[i].y]);
      const up = cross(sub(b, a), sub(c, a))[1] > 0;
      const [p, q] = up !== down ? [b, c] : [c, b];
      this.tri(a, p, q, [a[0] / tile, a[2] / tile], [p[0] / tile, p[2] / tile], [q[0] / tile, q[2] / tile]);
    }
  }

  /** A curved sheet through rows of as many places, shaded smoothly. Seen from the side where row, then next row, then along run against the clock. */
  sheet(rows: readonly (readonly V[])[], u: number, v: number, flip = false): void {
    const [m, n] = [rows.length, rows[0].length];
    const normal = (i: number, j: number): V => {
      const a = sub(rows[Math.min(m - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const run = (r: readonly V[]): V => sub(r[Math.min(n - 1, j + 1)], r[Math.max(0, j - 1)]);
      // (where a row's places fall together, the other row says which way it runs: no direction at all is drawn black)
      const c = Math.hypot(...run(rows[i])) > 1e-6 ? run(rows[i]) : run(rows[i > 0 ? i - 1 : 1]);
      const k = unit(cross(a, c));
      return flip ? [-k[0], -k[1], -k[2]] : k;
    };
    const along: number[][] = rows.map((r) => {
      const out = [0];
      for (let j = 1; j < n; j++) out.push(out[j - 1] + Math.hypot(...sub(r[j], r[j - 1])));
      return out;
    });
    let back = 0;
    for (let i = 1; i < m; i++) {
      const step = Math.hypot(...sub(rows[i][n >> 1], rows[i - 1][n >> 1]));
      for (let j = 1; j < n; j++) {
        const at: [number, number][] = flip ? [[i - 1, j - 1], [i - 1, j], [i, j], [i, j - 1]] : [[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j]];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const [r, c] = at[k];
          const p = rows[r][c];
          this.pos.push(p[0] - this.o.x, p[1], p[2] - this.o.z);
          this.nor.push(...normal(r, c));
          this.uv.push(along[r][c] / u, (r === i ? back + step : back) / v);
        }
      }
      back += step;
    }
  }

  /** A box that need not lie along the axes: its middle, half its length along (ux, uz), its foot and top, and half its thickness. */
  bar(x: number, z: number, ux: number, uz: number, half: number, thick: number, y0: number, y1: number, tile = 4): void {
    const [ax, az, bx, bz] = [ux * half, uz * half, -uz * thick, ux * thick];
    const ring: P[] = [[x - ax - bx, z - az - bz], [x + ax - bx, z + az - bz], [x + ax + bx, z + az + bz], [x - ax + bx, z - az + bz]];
    this.band(outward(ring), y0, y1, tile, tile, { closed: true });
    this.deck(ring, y1, tile);
    if (y0 > 0.5) this.deck(ring, y0, tile, true);
  }

  mesh(b: DistrictBuilder, m: THREE.Material, cast = true): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const o = mesh(b, g, m);
    o.castShadow = cast;
    return o;
  }
}

export interface Raise {
  ribbon: Ribbon;
  s0: number;
  s1: number;
  /** Rows of triangles from the lip to the glass, and how wide each is. */
  rows: number;
  side: number;
  sag?: number;
  /** How high the lip stands, and how far its top leans out over its foot. */
  lip: number | ((s: number) => number);
  lean?: number;
  /** How thick the roof is behind the lip. */
  thick?: number;
  /** Which triangles are open to the sky. */
  open?: (t: Tri) => boolean;
  /** Where the top goes on to behind the glass, for each place along. */
  back?: (s: number) => V;
  /** How far down the back edge of the top is closed off, where the roof behind it lies lower. */
  drop?: (at: V) => number;
  ceiling: Faces;
  skin: Faces;
  /** Lamps let into the underside: every so many closed triangles has one. */
  lamps?: Faces;
  every?: number;
  /** An open triangle's corners are drawn in toward its middle by this much: near 1 the beams between them are thin. */
  hole?: number;
}

/** A stretch of ribbon: the net of triangles underneath, some of them open to the sky, the lip in front and the top. Walk it with the building on the left. */
export function raiseRibbon(r: Raise): void {
  const { ribbon, s0, s1, ceiling, skin, lamps } = r;
  const [sag, thick, lean] = [r.sag ?? 0, r.thick ?? 1.5, r.lean ?? 0.7];
  const lip = (s: number): number => (typeof r.lip === 'number' ? r.lip : r.lip(s));
  // (flat at both ends, where the next stretch of the ribbon goes on)
  const low = (s: number, v: number): V => ribbon.under(s, v, sag * Math.min(1, (s - s0) / 10, (s1 - s) / 10));
  const brow = (s: number): V => {
    const [a, c] = [ribbon.at(s - 0.5).f, ribbon.at(s + 0.5).f];
    const l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1;
    const f = ribbon.at(s).f;
    return [f[0] - ((c[2] - a[2]) / l) * lean, f[1] + lip(s), f[2] + ((c[0] - a[0]) / l) * lean];
  };
  const high = (s: number, v: number): V => {
    if (v < 1e-6) return brow(s);
    const p = low(s, v);
    return [p[0], p[1] + Math.min(thick, lip(s)), p[2]];
  };
  const plain: [P, P, P] = [[0.4, 0.3], [0.6, 0.3], [0.5, 0.45]];
  let count = 0;
  for (const t of net(s0, s1, r.rows, r.side)) {
    const down = t.at.map(([s, v]) => low(s, v));
    const up = t.at.map(([s, v]) => high(s, v));
    if (!r.open?.(t)) {
      ceiling.tri(down[0], down[2], down[1]);
      skin.tri(up[0], up[1], up[2], ...(up.map((p): P => [p[0] / 3, p[2] / 3]) as [P, P, P]));
      if (lamps && count++ % (r.every ?? 3) === 0) {
        const mid = down.reduce<V>((a, p) => [a[0] + p[0] / 3, a[1] + p[1] / 3, a[2] + p[2] / 3], [0, -0.04, 0]);
        const e = 0.22;
        lamps.quad([mid[0] - e, mid[1], mid[2] - e], [mid[0] + e, mid[1], mid[2] - e], [mid[0] + e, mid[1], mid[2] + e], [mid[0] - e, mid[1], mid[2] + e]);
      }
      continue;
    }
    const inner = (list: V[]): V[] => {
      const mid = list.reduce<V>((a, p) => [a[0] + p[0] / 3, a[1] + p[1] / 3, a[2] + p[2] / 3], [0, 0, 0]);
      return list.map((p) => toward(mid, p, r.hole ?? 0.74));
    };
    const [d2, u2] = [inner(down), inner(up)];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      ceiling.tri(down[i], d2[i], d2[j], ...plain);
      ceiling.tri(down[i], d2[j], down[j], ...plain);
      skin.tri(up[i], up[j], u2[j], ...plain);
      skin.tri(up[i], u2[j], u2[i], ...plain);
      ceiling.tri(d2[i], u2[i], u2[j], ...plain);
      ceiling.tri(d2[i], u2[j], d2[j], ...plain);
    }
  }
  // each end is closed, so that no daylight comes through where the next stretch has its triangles laid another way
  for (const s of [s0 + 0.02, s1 - 0.02]) for (let i = 1; i <= r.rows; i++) {
    const [v0, v1] = [(i - 1) / r.rows, i / r.rows];
    const [a, c, d, e] = [low(s, v0), low(s, v1), high(s, v1), high(s, v0)];
    skin.quad(a, c, d, e, 0.4, 0.6, 0.3, 0.45);
    skin.quad(c, a, e, d, 0.4, 0.6, 0.3, 0.45);
  }
  const n = Math.max(1, Math.round((s1 - s0) / r.side));
  const at = Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n);
  // the lip, its panels standing upright
  const [foot, head] = [at.map((s) => ribbon.at(s).f), at.map(brow)];
  let u = 0;
  for (let i = 1; i <= n; i++) {
    const w = Math.max(1, Math.round((at[i] - at[i - 1]) / 1.6));
    skin.quad(foot[i - 1], foot[i], head[i], head[i - 1], u, u + w, 0.02, 0.98);
    u += w;
  }
  if (r.back) {
    // on over the lobby and down to the hall's roof
    const rows = [0, 0.33, 0.67, 1].map((t) => at.map((s) => {
      const [a, c] = [high(s, 1), r.back!(s)];
      const k = t * t * (3 - 2 * t);
      return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * t] as V;
    }));
    skin.sheet(rows, 3, 3, true);
    // (and from below: whoever stands under the glass sees a roof there, not the sky)
    for (let i = 1; i < rows.length; i++) for (let j = 1; j <= n; j++) {
      const [a, c, d, e] = [rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j]];
      ceiling.tri(a, c, d, ...plain);
      ceiling.tri(a, d, e, ...plain);
    }
    const edge = rows[3];
    if (r.drop) for (let i = 1; i <= n; i++) {
      const [p, q] = [edge[i - 1], edge[i]];
      const [p0, q0]: [V, V] = [[p[0], r.drop(p), p[2]], [q[0], r.drop(q), q[2]]];
      if (p[1] - p0[1] > 0.05 && q[1] - q0[1] > 0.05) skin.quad(q0, p0, p, q, 0, 2, 0.02, 0.98);
    }
  }
}

/** The end of a ribbon, where it stops in the air: a lip across from the front to the glass. */
export function endLip(skin: Faces, r: { ribbon: Ribbon; s: number; lip: number; sag?: number }, first: boolean): void {
  const cut = [0, 0.25, 0.5, 0.75, 1].map((v) => r.ribbon.under(r.s, v, r.sag ?? 0));
  for (let i = 1; i < cut.length; i++) {
    const [a, c] = first ? [cut[i], cut[i - 1]] : [cut[i - 1], cut[i]];
    skin.quad(a, c, [c[0], c[1] + r.lip, c[2]], [a[0], a[1] + r.lip, a[2]], 0, 4, 0.02, 0.98);
  }
}

// ---------------------------------------------------------------- materials

const kept = new WeakMap<DistrictBuilder, Map<string, THREE.MeshStandardMaterial>>();
/** A material the pieces of one district share: made the first time a piece asks for it. */
export function once(b: DistrictBuilder, name: string, make: () => THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  let all = kept.get(b);
  if (!all) kept.set(b, (all = new Map()));
  let m = all.get(name);
  if (!m) all.set(name, (m = make()));
  return m;
}

export type HallLook = 'ceiling' | 'skin' | 'pane';

/** The ribbon's white, inside and out, its glass and the dark frames of it. */
export function hallLook(b: DistrictBuilder, name: HallLook): THREE.MeshStandardMaterial {
  return once(b, name, () => LOOKS[name](b));
}

const LOOKS: Record<HallLook, (b: DistrictBuilder) => THREE.MeshStandardMaterial> = {
  ceiling(b) {
    // one triangle of the ceiling with its joints
    const facet = picture(b, 128, 128, (g) => {
      fill(g, '#f3f3f1', 0, 0, 128, 128);
      g.strokeStyle = '#b9bcbc';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(0, 128);
      g.lineTo(128, 128);
      g.lineTo(64, 0);
      g.closePath();
      g.stroke();
    }, false);
    // (the desert floor throws sand-coloured light up at it: a cool white under it and a little of its own light keep it white)
    return lit(b, { map: facet, emissiveMap: facet, emissive: 0xf4f1ec, color: 0xc9d8ea, roughness: 0.7 }, 0.3, 0.5);
  },
  skin(b) {
    const panel = picture(b, 128, 128, (g) => {
      fill(g, '#eff0ef', 0, 0, 128, 128);
      fill(g, '#c6c9c9', 0, 0, 2, 128);
      fill(g, '#d3d6d6', 0, 0, 128, 1);
    });
    return lit(b, { map: panel, emissiveMap: panel, emissive: 0xf4f1ea, roughness: 0.55 }, 0, 0.2);
  },
  pane(b) {
    // what stands in the glass by day: the sky, a bank of cloud, and the dark curve of the roof (64 by 32 metres of it)
    const sky = picture(b, 256, 128, (g) => {
      const wash = g.createLinearGradient(0, 0, 0, 128);
      wash.addColorStop(0, '#6f9fb4');
      wash.addColorStop(0.55, '#3f6c78');
      wash.addColorStop(1, '#16343c');
      g.fillStyle = wash;
      g.fillRect(0, 0, 256, 128);
      for (const [x, y, w, h, a] of [[60, 34, 58, 9, 0.35], [92, 44, 44, 7, 0.3], [190, 26, 50, 8, 0.32], [214, 40, 36, 6, 0.25], [20, 58, 46, 6, 0.2]]) {
        g.fillStyle = `rgba(214,232,236,${a})`;
        g.beginPath();
        g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(28,54,48,0.62)';
      g.beginPath();
      g.moveTo(96, 0);
      g.bezierCurveTo(140, 20, 150, 70, 236, 104);
      g.lineTo(256, 70);
      g.bezierCurveTo(230, 30, 220, 12, 210, 0);
      g.fill();
    });
    return b.res.material(new THREE.MeshStandardMaterial({ map: sky, transparent: true, opacity: 0.6, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  },
};

// ---------------------------------------------------------------- plain colours

/** The plain things of a landmark by name: their colour, the colour they glow in and how much at night (a fifth of it by day). */
const TINTS = {
  steel: [0x2b3438, 0, 0],
  lamp: [0xfffbf0, 0xfff0d0, 2.2],
  /** White undersides: over a lit way in, and out of doors. The desert floor throws sand-coloured light up at them, so they are a cool white with some light of their own. */
  under: [0xdbe6f2, 0xfff0d6, 0.85],
  soffit: [0xd3e2f2, 0xf4f1ec, 0.8],
  white: [0xf0f0ed, 0xe8dfcb, 0.32],
  /** A gallery's ceiling, with a few small lamps under it. */
  porch: [0xdad9d2, 0xb98a52, 0.2],
  bright: [0xe9eceb, 0xe9f4ff, 0.8],
  floor: [0xb9b6ad, 0x9a917f, 0.45],
  stair: [0xd9dcdb, 0xb9b4a6, 0.5],
  wood: [0x8a6242, 0x8a6242, 0.4],
  cloth: [0xf4f1ea, 0xffe9c4, 0.3],
  plaster: [0xefe6d3, 0xd9c49a, 0.5],
  urn: [0xf2e6cc, 0xffd998, 1.6],
  /** The light strips under the Loop's roofs. */
  blueStrip: [0x7fd6ff, 0x7fd6ff, 1.5],
  pinkStrip: [0xe08cff, 0xe08cff, 1.5],
  water: [0x37b7c9, 0x3fd2e6, 0.6],
  gold: [0xcdb98f, 0xb08a4a, 0.35],
  /** The ribbon round the children's museum's window. */
  ribbon: [0xd8262c, 0xff3a30, 0.7],
} as const;
export type Tint = keyof typeof TINTS;

const [NIGHT, DAY, SIDE, CELL] = [2.2, 0.44, 12, 4];
const paints = new WeakMap<DistrictBuilder, { m: THREE.MeshStandardMaterial; color: Ctx; glow: Ctx; seen: Map<string, number> }>();

/**
 * Hangs a shape in one plain colour. All of a district's plain colours, lit ones too, are squares of one little picture, so that however many there are
 * they are one material and, once joined, one or two draws.
 */
export function tint(b: DistrictBuilder, shape: { mesh(b: DistrictBuilder, m: THREE.Material, cast?: boolean): unknown }, as: Tint | number): void {
  let p = paints.get(b);
  if (!p) {
    const [color, glow] = [0, 1].map(() => b.res.canvas(SIDE * CELL, SIDE * CELL).getContext('2d') as Ctx);
    const [map, emissiveMap] = [color, glow].map((g) => {
      const t = b.res.texture(new THREE.CanvasTexture(g.canvas));
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      return t;
    });
    p = { m: throughHaze(lit(b, { map, emissiveMap, roughness: 0.5 }, DAY, NIGHT)), color, glow, seen: new Map() };
    paints.set(b, p);
  }
  const [color, glow, night] = typeof as === 'number' ? [as, 0, 0] : TINTS[as];
  let i = p.seen.get(String(as));
  if (i === undefined) {
    i = p.seen.size;
    if (i >= SIDE * SIDE) throw new Error('hallKit: too many plain colours');
    p.seen.set(String(as), i);
    const at = [(i % SIDE) * CELL, Math.floor(i / SIDE) * CELL] as const;
    p.color.fillStyle = `#${new THREE.Color(color).getHexString()}`;
    p.color.fillRect(...at, CELL, CELL);
    p.glow.fillStyle = `#${new THREE.Color(glow).multiplyScalar(night / NIGHT).getHexString()}`;
    p.glow.fillRect(...at, CELL, CELL);
    for (const t of [p.m.map, p.m.emissiveMap]) t!.needsUpdate = true;
  }
  const was = b.root.children.length;
  shape.mesh(b, p.m, true);
  if (b.root.children.length === was) return;
  const uv = (b.root.children[b.root.children.length - 1] as THREE.Mesh).geometry.attributes.uv as THREE.BufferAttribute;
  const [u, v] = [((i % SIDE) + 0.5) / SIDE, 1 - (Math.floor(i / SIDE) + 0.5) / SIDE];
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u, v);
}

/** Twelve metres by one floor of lobby seen through its glass: dark sea green by day, all lit up at night. `top`: another floor's ceiling and rail show. */
export function lobbyGlass(b: DistrictBuilder, o: { metres?: number; tall?: number; fins?: boolean; night?: number } = {}): THREE.MeshStandardMaterial {
  const [w, h, m] = [1024, 512, 1024 / (o.metres ?? 12)];
  const tall = o.tall ?? 6;
  const v = h / tall;
  const people = Array.from({ length: 7 }, () => [b.rand(), b.rand(), b.rand()]);
  const paint = (dark: boolean) => (g: Ctx): void => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, dark ? '#c9c2b0' : '#3f646b');
    sky.addColorStop(0.55, dark ? '#a19f93' : '#2f5157');
    sky.addColorStop(1, dark ? '#6d736f' : '#25383d');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // the lobby behind: its lamps, a white wall with two doorways to the halls, somebody walking
    for (let i = 0; i < 6; i++) fill(g, dark ? '#fffdf2' : '#7f9fa3', (0.6 + i * 2) * m, 0.35 * v, 1.1 * m, 0.09 * v);
    fill(g, dark ? '#d8d2c2' : '#4a6d72', 0, 1.2 * v, w, 0.12 * v);
    for (const x of [2.1, 7.6]) fill(g, dark ? '#56625f' : '#1d3338', x * m, h - 3 * v, 2.2 * m, 3 * v);
    for (const [i, [x, t, c]] of people.entries()) {
      const [px, py] = [x * w, h - (1.55 + t * 0.25) * v];
      g.fillStyle = dark ? ['#26303a', '#3a2c2c', '#20242a'][i % 3] : `rgba(14,26,30,${(0.45 + c * 0.2).toFixed(2)})`;
      g.beginPath();
      g.ellipse(px, py + 0.55 * v, 0.2 * m, 0.4 * v, 0, 0, Math.PI * 2);
      g.arc(px, py, 0.11 * m, 0, Math.PI * 2);
      g.fill();
      g.fillRect(px - 0.14 * m, py + 0.7 * v, 0.28 * m, 0.95 * v);
    }
    if (!dark) {
      // the sky in the panes
      for (let i = 0; i < 8; i++) {
        g.fillStyle = `rgba(176,214,224,${(0.08 + ((i * 37) % 10) * 0.016).toFixed(3)})`;
        g.beginPath();
        g.moveTo((i * w) / 8, h * (0.62 + ((i * 13) % 5) * 0.05));
        g.lineTo(((i + 1) * w) / 8, h * (0.2 + ((i * 7) % 5) * 0.05));
        g.lineTo(((i + 1) * w) / 8, 0);
        g.lineTo((i * w) / 8, 0);
        g.fill();
      }
    }
    const bar = dark ? '#20282b' : '#1b2a2e';
    // the edge of the floor behind dark blue glass
    fill(g, dark ? '#1c2a33' : '#274a52', 0, 0, w, 0.16 * h);
    for (let i = 0; i <= 8; i++) fill(g, bar, i * (w / 8) - 3, 0, 6, h);
    for (const y of [0, h * 0.34, h * 0.67, h - 6]) fill(g, bar, 0, y, w, 6);
    if (o.fins) for (let i = 0; i < 16; i++) fill(g, dark ? '#9fb2b4' : '#a9c6c9', i * (w / 16) + 14, 0, 5, h);
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.16, metalness: 0.25 }, 0.05, o.night ?? 0.62);
}

/** Twelve metres of hall doors that are for badge holders: four pairs of glass doors under a dark head that says so (`says`). */
export function badgeDoors(b: DistrictBuilder, tall = 4.2, says: readonly string[] = ['SHOW BADGE REQUIRED', 'EVENT ENTRANCE ONLY']): THREE.MeshStandardMaterial {
  const [w, h] = [1024, 384];
  const [m, v] = [w / 12, h / tall];
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#cfd6d2' : '#2f4b50', 0, 0, w, h);
    fill(g, dark ? '#9aa3a0' : '#24383c', 0, h * 0.55, w, h * 0.45);
    for (let i = 0; i < 4; i++) fill(g, dark ? '#fffdf0' : '#6f8e92', (0.8 + i * 3) * m, h - 3 * v, 1.4 * m, 0.08 * v);
    const bar = '#1c2326';
    const head = h - 2.5 * v;
    for (let i = 0; i < 4; i++) {
      const x = (0.5 + i * 3) * m;
      fill(g, bar, x - 5, head, 10, h - head);
      fill(g, bar, x + m - 3, head, 6, h - head);
      fill(g, bar, x + 2 * m - 5, head, 10, h - head);
      for (const d of [0.84, 1.1]) fill(g, '#c9d1d4', x + d * m, h - 1.35 * v, 0.06 * m, 0.5 * v);
      fill(g, bar, x, h - 0.24 * v, 2 * m, 0.24 * v);
      // the reader beside each pair, its lamp red
      fill(g, '#101416', x + 2.14 * m, h - 1.3 * v, 0.2 * m, 0.3 * v);
      fill(g, '#ff3b2e', x + 2.19 * m, h - 1.24 * v, 0.1 * m, 0.07 * v);
      fill(g, '#ffffff', x + 0.24 * m, h - 1.75 * v, 0.5 * m, 0.22 * v);
      fill(g, '#c22a22', x + 0.24 * m, h - 1.75 * v, 0.5 * m, 0.08 * v);
    }
    for (let i = 0; i <= 12; i += 3) fill(g, bar, i * m - 4, 0, 8, h);
    fill(g, bar, 0, 0, w, 8);
    fill(g, '#12181b', 0, head - 0.5 * v, w, 0.5 * v);
    for (let i = 0; i < 4; i++) type(g, says[i % says.length], w * (0.125 + i * 0.25), head - 0.25 * v, w * 0.21, 0.26 * v, { color: '#e9eef0' });
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.3, metalness: 0.2 }, 0.06, 0.7);
}

/** A hall's blind wall: tall insulated panels, a darker foot, now and then an exit door with its lamp. Twelve metres by the wall's height. */
export function hallPanels(b: DistrictBuilder, o: { base: string; joint: string; foot: string; night?: string; door?: boolean; tall: number; rib?: boolean; lamp?: number }): THREE.MeshStandardMaterial {
  const [w, h] = [512, 512];
  const [m, v] = [w / 12, h / o.tall];
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? (o.night ?? '#3b3a38') : o.base, 0, 0, w, h);
    if (o.rib) for (let i = 0; i < 48; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)', (i * w) / 48, 0, w / 96, h);
    for (let i = 0; i < 8; i++) fill(g, `rgba(${i % 3 ? '0,0,0' : '255,255,255'},${0.02 + ((i * 7) % 4) * 0.012})`, (i * w) / 8, 0, w / 8, h);
    for (let i = 0; i <= 8; i++) fill(g, o.joint, (i * w) / 8 - 1, 0, 2, h);
    for (let y = 4; y < o.tall - 1; y += 4.6) fill(g, o.joint, 0, h - y * v, w, 2);
    fill(g, dark ? '#24231f' : o.foot, 0, h - 1.2 * v, w, 1.2 * v);
    if (o.door) {
      const x = 5.2 * m;
      fill(g, '#5c6266', x, h - 2.3 * v, 1.9 * m, 2.3 * v);
      fill(g, '#2b2f32', x + 0.93 * m, h - 2.3 * v, 0.05 * m, 2.3 * v);
      fill(g, '#c9ced1', x + 0.2 * m, h - 1.1 * v, 0.6 * m, 0.09 * v);
      fill(g, '#c9ced1', x + 1.1 * m, h - 1.1 * v, 0.6 * m, 0.09 * v);
      fill(g, '#ffffff', x + 0.45 * m, h - 1.85 * v, 1 * m, 0.24 * v);
      type(g, 'EXIT ONLY', x + 0.95 * m, h - 1.73 * v, 0.9 * m, 0.2 * v, { color: '#b3261e' });
      fill(g, dark ? '#ffe9b8' : '#8c8f90', x + 0.65 * m, h - 2.95 * v, 0.6 * m, 0.25 * v);
      if (dark) {
        const pool = g.createRadialGradient(x + 0.95 * m, h - 2.6 * v, 4, x + 0.95 * m, h - 1.6 * v, 3 * m);
        pool.addColorStop(0, 'rgba(255,225,160,0.55)');
        pool.addColorStop(1, 'rgba(255,225,160,0)');
        g.fillStyle = pool;
        g.fillRect(0, h * 0.4, w, h * 0.6);
      }
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.85 }, 0, o.lamp ?? 0.5);
}

/** Twelve metres of loading dock: three numbered roll-up doors with their bumpers, a rail of lamps over them, panels above. */
export function dockWall(b: DistrictBuilder, o: { base: string; joint: string; tall: number }): THREE.MeshStandardMaterial {
  const [w, h] = [512, 512];
  const [m, v] = [w / 12, h / o.tall];
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#35332f' : o.base, 0, 0, w, h);
    for (let i = 0; i <= 8; i++) fill(g, o.joint, (i * w) / 8 - 1, 0, 2, h);
    for (let y = 6; y < o.tall - 1; y += 4.6) fill(g, o.joint, 0, h - y * v, w, 2);
    fill(g, dark ? '#1d1c1a' : '#8d8a84', 0, h - 1.2 * v, w, 1.2 * v);
    for (let i = 0; i < 3; i++) {
      const x = (0.6 + i * 4) * m;
      fill(g, '#23272a', x - 0.2 * m, h - 4.4 * v, 3.2 * m, 3.25 * v);
      for (let k = 0; k < 9; k++) fill(g, k % 2 ? (dark ? '#4b4f52' : '#b9bec0') : dark ? '#43474a' : '#a9afb1', x, h - (4.25 - k * 0.34) * v, 2.8 * m, 0.33 * v);
      for (const d of [0.05, 2.45]) fill(g, '#0d0e0f', x + d * m, h - 1.15 * v, 0.3 * m, 0.55 * v);
      fill(g, '#e8b52b', x - 0.2 * m, h - 1.2 * v, 3.2 * m, 0.1 * v);
      fill(g, dark ? '#ffe7b0' : '#5a5f62', x + 1.1 * m, h - 5 * v, 0.6 * m, 0.2 * v);
      type(g, 'DOCK', x + 1.4 * m, h - 4.68 * v, 1 * m, 0.3 * v, { color: dark ? '#e9e2d0' : '#30363a' });
      if (dark) {
        const pool = g.createRadialGradient(x + 1.4 * m, h - 4.7 * v, 3, x + 1.4 * m, h - 3.4 * v, 2.6 * m);
        pool.addColorStop(0, 'rgba(255,226,165,0.6)');
        pool.addColorStop(1, 'rgba(255,226,165,0)');
        g.fillStyle = pool;
        g.fillRect(x - 1.5 * m, h - 6 * v, 6 * m, 6 * v);
      }
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.85 }, 0, 0.55);
}

/** Pale broomed concrete of a forecourt, laid under the roads (SITE_PAVING). */
export function forecourt(b: DistrictBuilder, color = '#c9c5bb', joint = '#aba69b'): THREE.MeshStandardMaterial {
  const map = picture(b, 256, 256, (g) => {
    fill(g, color, 0, 0, 256, 256);
    for (let i = 0; i < 900; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(60,55,45,0.07)', (i * 97) % 256, (i * 57) % 256, 3, 2);
    fill(g, joint, 0, 0, 2, 256);
    fill(g, joint, 0, 0, 256, 2);
  });
  return lampGround(b, std(b, { map, roughness: 0.95, ...SITE_PAVING }));
}
/** The level of that paving. */
export const PAVED_Y = SITE_PAVING_Y;

// ---------------------------------------------------------------- what stands in front

/** Places every `gap` metres along a line. */
export function every(line: readonly P[], gap: number, start = 0): { x: number; z: number; ux: number; uz: number }[] {
  const out: { x: number; z: number; ux: number; uz: number }[] = [];
  let next = start;
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    for (; next <= run + l; next += gap) out.push({ x: a[0] + ux * (next - run), z: a[1] + uz * (next - run), ux, uz });
    run += l;
  }
  return out;
}

/** The grey bollards with their two bright bands. */
export function bollards(b: DistrictBuilder, o: Place, at: readonly P[]): void {
  const [posts, bands] = [new Pile(), new Pile()];
  for (const [x, z] of at) {
    posts.add(new THREE.CylinderGeometry(0.16, 0.17, 1.02, 8), x - o.x, 0.51, z - o.z);
    for (const y of [0.72, 0.88]) bands.add(new THREE.CylinderGeometry(0.168, 0.168, 0.06, 8, 1, true), x - o.x, y, z - o.z);
    b.collider(x - o.x - 0.17, x - o.x + 0.17, z - o.z - 0.17, z - o.z + 0.17, 0, 1.02, true);
  }
  tint(b, posts, 0x6b7175);
  tint(b, bands, 'bright');
}

/** Strips of gravel with low desert plants in them: middles in world metres, half their length east and north. */
export function desertBeds(b: DistrictBuilder, o: Place, beds: readonly (readonly [number, number, number, number])[], gravel = 0xb08d6c): void {
  const ground = new Faces(o);
  const plants = [new Pile(), new Pile(), new Pile()];
  for (const [x, z, hx, hz] of beds) {
    ground.deck([[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], 0.03, 1);
    const n = Math.max(2, Math.round(hx * hz * 2));
    for (let i = 0; i < n; i++) {
      const r = 0.14 + b.rand() * 0.24;
      const at = [x + (b.rand() * 2 - 1) * (hx - r), z + (b.rand() * 2 - 1) * (hz - r)];
      plants[i % 3].add(new THREE.IcosahedronGeometry(r, 0), at[0] - o.x, r * 0.55, at[1] - o.z, 0, b.rand() * 6);
    }
  }
  tint(b, ground, gravel);
  for (const [i, c] of [0x5f7a45, 0x8a9a6a, 0xa85d58].entries()) tint(b, plants[i], c);
}

/** Dark masts with a cluster of round spots, as they stand round the halls. */
export function masts(b: DistrictBuilder, o: Place, at: readonly P[], tall = 9): void {
  const [posts, heads] = [new Pile(), new Pile()];
  for (const [i, [x, z]] of at.entries()) {
    const [px, pz] = [x - o.x, z - o.z];
    posts.add(new THREE.CylinderGeometry(0.42, 0.46, 0.7, 10), px, 0.35, pz);
    posts.add(new THREE.CylinderGeometry(0.09, 0.13, tall, 8), px, tall / 2, pz);
    for (let k = 0; k < 5; k++) {
      const a = i + k * 2.1;
      const y = tall - 0.2 - k * 0.62;
      posts.add(new THREE.CylinderGeometry(0.2, 0.17, 0.34, 10), px + Math.cos(a) * 0.32, y, pz + Math.sin(a) * 0.32, 0.5, Math.PI / 2 - a);
      heads.add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 10), px + Math.cos(a) * 0.41, y - 0.16, pz + Math.sin(a) * 0.41, 0.5, Math.PI / 2 - a);
    }
    b.collider(px - 0.42, px + 0.42, pz - 0.42, pz + 0.42, 0, tall, true);
  }
  tint(b, posts, 'steel');
  tint(b, heads, 'lamp');
}

/** A wall of clear glass along a line, its uprights every `gap` metres and its rails every `rise`; `top` for each corner of the line. */
export function curtain(o: Place, pane: Faces, frame: Pile, line: readonly P[], y0: number, top: (x: number, z: number) => number, s: { gap: number; rise: number; flip?: boolean; deep?: number }): void {
  const uprights = every(line, s.gap);
  const last = line[line.length - 1];
  const pts: P[] = [...uprights.map((p): P => [p.x, p.z]), last];
  for (let i = 1; i < pts.length; i++) {
    const [a, c] = [pts[i - 1], pts[i]];
    if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 0.05) continue;
    {
      const at = (p: P, h: number): V => [p[0], h, p[1]];
      const [u0, u1] = [(i - 1) * s.gap / 64, (i * s.gap) / 64];
      const four: [V, V, V, V] = [at(a, y0), at(c, y0), at(c, top(...c)), at(a, top(...a))];
      const uv = (p: V, u: number): P => [u, p[1] / 32];
      pane.tri(four[0], four[1], four[2], uv(four[0], u0), uv(four[1], u1), uv(four[2], u1));
      pane.tri(four[0], four[2], four[3], uv(four[0], u0), uv(four[2], u1), uv(four[3], u0));
    }
  }
  for (const p of uprights) {
    const y1 = top(p.x, p.z);
    if (y1 - y0 < 0.4) continue;
    frame.add(new THREE.BoxGeometry(0.12, y1 - y0, s.deep ?? 0.34), p.x - o.x, (y0 + y1) / 2, p.z - o.z, 0, Math.atan2(-p.uz, p.ux));
  }
  const high = Math.max(...pts.map((p) => top(...p)));
  for (let y = y0 + s.rise; y < high; y += s.rise) {
    for (let i = 1; i < pts.length; i++) {
      const [a, c] = [pts[i - 1], pts[i]];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l < 0.05 || Math.min(top(...a), top(...c)) < y) continue;
      frame.add(new THREE.BoxGeometry(l, 0.09, 0.14), (a[0] + c[0]) / 2 - o.x, y, (a[1] + c[1]) / 2 - o.z, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    }
  }
}

/**
 * The white box over a way in: two cheeks and a head standing out from the wall, with the doors in it. `at` is the middle of the wall behind it, (ux, uz)
 * the way to the right for somebody who looks at it; it stands out toward that person.
 */
export function portal(skin: Faces, doors: Faces, under: Faces, p: { at: P; ux: number; uz: number; half: number; deep: number; y: number; head?: number; back?: number }): void {
  const [nx, nz] = [-p.uz, p.ux]; // out of the wall
  const at = (k: number, out: number): P => [p.at[0] + p.ux * k + nx * out, p.at[1] + p.uz * k + nz * out];
  const head = p.head ?? 1.1;
  const cheek = 1;
  for (const s of [-1, 1]) {
    const [cx, cz] = at(s * (p.half - cheek / 2), p.deep / 2);
    skin.bar(cx, cz, nx, nz, p.deep / 2, cheek / 2, 0, p.y - head, 1.6);
  }
  const [hx, hz] = at(0, p.deep / 2);
  skin.bar(hx, hz, p.ux, p.uz, p.half, p.deep / 2, p.y - head, p.y, 1.6);
  under.deck([at(-p.half + cheek, 0), at(p.half - cheek, 0), at(p.half - cheek, p.deep), at(-p.half + cheek, p.deep)], p.y - head - 0.02, 3, true);
  doors.band([at(-p.half + cheek, p.back ?? 0.5), at(p.half - cheek, p.back ?? 0.5)], 0, p.y - head, 12, p.y - head, { whole: 4 });
}

/** The walls of a ring of a building, each stretch in the look `pick` gives it for its middle and the way it faces (null: none). */
export function dress(ring: readonly P[], y0: number, y1: number, tall: number, pick: (x: number, z: number, nx: number, nz: number) => Faces | null, wide = 12): void {
  const pts = outward(ring);
  pts.forEach((a, i) => {
    const c = pts[(i + 1) % pts.length];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 0.05) return;
    const f = pick((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -(c[1] - a[1]) / l, (c[0] - a[0]) / l);
    f?.band([a, c], y0, y1, wide, tall, { whole: l > 8 });
  });
}

/** How wide a word is for a height of 1, in the bold face of the signs. */
export function widthOf(text: string, font = SANS): number {
  const g = (document.createElement('canvas') as HTMLCanvasElement).getContext('2d')!;
  g.font = font;
  return g.measureText(text).width / 72; // (a capital stands 72 of the 100 pixels)
}

/** Free-standing letters `h` metres high in a row about `at`, a cell of the sheet for each word so that every one is sharp. (ux, uz): to the reader's right. */
export function words(sheet: Sheet, o: Place, text: string, at: V, ux: number, uz: number, h: number, s: { color?: string; font?: string; px?: number } = {}): void {
  const list = text.split(' ');
  const font = s.font ?? SANS;
  const gap = 0.34;
  const wide = list.map((t) => widthOf(t, font));
  const full = wide.reduce((a, w) => a + w, 0) + gap * (list.length - 1);
  let x = (-full / 2) * h;
  for (const [i, t] of list.entries()) {
    const w = wide[i] * h;
    const px = Math.min(s.px ?? 90, 960 / wide[i]);
    const cell = sheet.cell(wide[i] * px + 8, px + 8, (g, cw, ch) => {
      g.clearRect(0, 0, cw, ch);
      g.font = font.replace('100px', `${(px / 0.72).toFixed(1)}px`);
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
      g.fillStyle = s.color ?? '#ffffff';
      g.fillText(t, 4, ch - 4);
    });
    const edge = (4 / px) * h;
    const p = (k: number, y: number): V => [at[0] - o.x + ux * k, at[1] + y, at[2] - o.z + uz * k];
    sheet.quad(cell, p(x - edge, h + edge), p(x + w + edge, h + edge), p(x + w + edge, -edge), p(x - edge, -edge));
    x += w + gap * h;
  }
}

/** A dark post with the way to the halls on it, `face` the way it looks (0: south). */
export function pylon(b: DistrictBuilder, sheet: Sheet, o: Place, at: P, face: number, lines: readonly string[]): void {
  const [x, z] = [at[0] - o.x, at[1] - o.z];
  const box = new Pile();
  box.add(new THREE.BoxGeometry(1.3, 3.3, 0.34), x, 1.65, z, 0, face);
  tint(b, box, 'steel');
  b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 3.3, true);
  const cell = sheet.cell(260, 640, (g, w, h) => {
    fill(g, '#2a3338', 0, 0, w, h);
    fill(g, '#e6eaeb', 24, 176, w - 48, 3);
    type(g, 'LAS VEGAS', 24 + 90, 50, 180, 30, { color: '#ffffff', align: 'left' });
    type(g, 'CONVENTION', 24 + 90, 88, 180, 30, { color: '#ffffff', align: 'left' });
    type(g, 'CENTER', 24 + 90, 126, 180, 30, { color: '#ffffff', align: 'left' });
    for (const [i, t] of lines.entries()) type(g, t, w / 2, 224 + i * 62, w - 48, 30, { color: '#f4f6f7', align: 'left' });
  });
  const [ux, uz, nx, nz] = [Math.cos(face), -Math.sin(face), Math.sin(face), Math.cos(face)];
  for (const s of [1, -1]) {
    const p = (k: number, y: number): V => [x + ux * k * s + nx * 0.18 * s, y, z + uz * k * s + nz * 0.18 * s];
    sheet.quad(cell, p(-0.6, 3.2), p(0.6, 3.2), p(0.6, 0.25), p(-0.6, 0.25));
  }
}
