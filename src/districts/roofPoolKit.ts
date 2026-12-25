// What the pool decks on the resorts' roofs (roofPools.district.ts) are made of. They are looked down on from a tower or from the air, 50 to 900 metres
// off, and nobody walks on them: so there are no legs under a lounger and no bottoms under anything, and a whole deck is five or six meshes.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { offset, signedArea } from './roofPoolsPlan.ts';
import type { Pt, Ring } from './roofPoolsPlan.ts';

type V = readonly [number, number, number];

const tint = new THREE.Color();

/** One mesh in the making: positions in the district's own metres, a colour at every corner, and pictures laid on in metres. */
export class Soup {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];
  private o: V = [0, 0, 0];
  private c = 1;
  private s = 0;
  private readonly tile: number;

  /** `tile`: metres one picture covers. */
  constructor(tile = 1) {
    this.tile = tile;
  }

  get corners(): number {
    return this.pos.length / 3;
  }

  /** Draws `fn` about a spot, turned so that its +z looks along `yaw` (0 = south, as a seat's). */
  at(x: number, y: number, z: number, yaw: number, fn: () => void): void {
    const was = [this.o, this.c, this.s] as const;
    this.o = this.place(x, y, z);
    [this.c, this.s] = [was[1] * Math.cos(yaw) - was[2] * Math.sin(yaw), was[2] * Math.cos(yaw) + was[1] * Math.sin(yaw)];
    fn();
    [this.o, this.c, this.s] = was;
  }

  private place(x: number, y: number, z: number): V {
    return [this.o[0] + x * this.c + z * this.s, this.o[1] + y, this.o[2] - x * this.s + z * this.c];
  }

  private corner(p: V, n: V, color: number, shade: number): number {
    const q = this.place(...p);
    const [nx, nz] = [n[0] * this.c + n[2] * this.s, -n[0] * this.s + n[2] * this.c];
    this.pos.push(...q);
    this.nor.push(nx, n[1], nz);
    // the picture lies flat on what is flat and runs along what stands
    if (Math.abs(n[1]) > 0.7) this.uv.push(q[0] / this.tile, q[2] / this.tile);
    else this.uv.push((q[0] * nz - q[2] * nx) / this.tile, q[1] / this.tile);
    tint.setHex(color).multiplyScalar(shade);
    this.col.push(tint.r, tint.g, tint.b);
    return this.pos.length / 3 - 1;
  }

  /** Any flat polygon, its corners anticlockwise as seen from the side it is lit on. `shades`: one for each corner; `both`: seen from behind as well. */
  face(p: readonly V[], color: number, shades: number | readonly number[] = 1, n?: V, both = false): void {
    if (!n) {
      const [a, b, c] = p;
      const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
      const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...w) || 1;
      n = [w[0] / l, w[1] / l, w[2] / l];
    }
    const k = p.map((q, i) => this.corner(q, n, color, typeof shades === 'number' ? shades : shades[i]));
    for (let i = 1; i + 1 < k.length; i++) this.idx.push(k[0], k[i], k[i + 1]);
    if (both) for (let i = 1; i + 1 < k.length; i++) this.idx.push(k[0], k[i + 1], k[i]);
  }

  /** A box standing at `y`, without a bottom. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, lid = color): void {
    const [a, b, c, e, t] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h];
    this.face([[a, t, e], [b, t, e], [b, t, c], [a, t, c]], lid);
    this.face([[a, y, e], [b, y, e], [b, t, e], [a, t, e]], color);
    this.face([[b, y, c], [a, y, c], [a, t, c], [b, t, c]], color);
    this.face([[b, y, e], [b, y, c], [b, t, c], [b, t, e]], color);
    this.face([[a, y, c], [a, y, e], [a, t, e], [a, t, c]], color);
  }

  /** A cushion: a box of eight corners, lit from above all over, its foot in another colour. For things there are hundreds of. */
  slab(x: number, y: number, z: number, w: number, h: number, d: number, color: number, foot: number): void {
    const up: V = [0, 1, 0];
    const k = [[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([i, j]) => [this.corner([x + (i * w) / 2, y + h, z + (j * d) / 2], up, color, 1), this.corner([x + (i * w) / 2, y, z + (j * d) / 2], up, foot, 0.55)]);
    this.idx.push(k[0], k[2], k[4], k[0], k[4], k[6]);
    for (let i = 0; i < 8; i += 2) {
      const n = (i + 2) % 8;
      this.idx.push(k[i + 1], k[n + 1], k[n], k[i + 1], k[n], k[i]);
    }
  }

  /** A post, a pot, a round pavilion's drum: `n` smooth sides from radius `r0` up to `r1`, with a lid if it has a colour. */
  drum(x: number, y: number, z: number, r0: number, r1: number, h: number, n: number, color: number, lid?: number): void {
    const first = this.corners;
    const slope = (r0 - r1) / h;
    const l = Math.hypot(1, slope);
    for (let i = 0; i <= n; i++) {
      const [c, s] = [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)];
      this.corner([x + c * r0, y, z + s * r0], [c / l, slope / l, s / l], color, 0.88);
      this.corner([x + c * r1, y + h, z + s * r1], [c / l, slope / l, s / l], color, 1);
    }
    for (let i = 0; i < n; i++) {
      const k = first + i * 2;
      this.idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
    if (lid === undefined) return;
    this.face(Array.from({ length: n }, (_v, i): V => [x + Math.cos((-i / n) * Math.PI * 2) * r1, y + h, z + Math.sin((-i / n) * Math.PI * 2) * r1]), lid, 1, [0, 1, 0]);
  }

  /** A tent of `n` flat sides over a spot, in one colour or in two that take turns; `hem` metres of cloth hang from its rim. */
  tent(x: number, y: number, z: number, r: number, h: number, n: number, colors: readonly number[], hem = 0, turn = 0): void {
    const p = (i: number, up: number): V => [x + Math.cos(turn - (i / n) * Math.PI * 2) * r, y + up, z + Math.sin(turn - (i / n) * Math.PI * 2) * r];
    for (let i = 0; i < n; i++) {
      const c = colors[i % colors.length];
      this.face([p(i, 0), p(i + 1, 0), [x, y + h, z]], c, [0.94, 0.94, 1.02]);
      if (hem) this.face([p(i, -hem), p(i + 1, -hem), p(i + 1, 0), p(i, 0)], c, 0.92);
    }
  }

  /** A dome or a clipped bush: rings of a ball from its top down to `cut` (1 = half a ball, 2 = nearly all of it). `rough` pushes its corners about. */
  ball(x: number, y: number, z: number, r: number, color: number, cut = 1.7, n = 8, rings = 4, rough = 0, tall = 1): void {
    const first = this.corners;
    for (let j = 0; j <= rings; j++) {
      const a = (j / rings) * (Math.PI / 2) * cut;
      for (let i = 0; i <= n; i++) {
        const b = ((i % n) / n) * Math.PI * 2 + j * 0.4;
        const [nx, ny, nz] = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
        const k = r * (1 + (hash((i % n) + x * 7.3, j + z * 3.1) - 0.5) * rough * (j ? 1 : 0));
        this.corner([x + nx * k, y + ny * k * tall, z + nz * k], [nx, ny, nz], color, 0.62 + 0.4 * (0.5 + ny / 2) + (hash(i % n, j + x) - 0.5) * rough * 0.6);
      }
    }
    const w = n + 1;
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) {
      const k = first + j * w + i;
      this.idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w);
    }
  }

  /** A flat patch of ground with holes in it. */
  flat(ring: Ring, y: number, color: number, holes: readonly Ring[] = [], shade = 1): void {
    const v2 = (r: Ring) => r.map(([x, z]) => new THREE.Vector2(x, z));
    const all = [ring, ...holes].flat();
    const k = all.map(([x, z]) => this.corner([x, y, z], [0, 1, 0], color, shade));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2))) {
      const up = (all[b][1] - all[a][1]) * (all[c][0] - all[a][0]) - (all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) > 0;
      this.idx.push(k[a], up ? k[b] : k[c], up ? k[c] : k[b]);
    }
  }

  /** The strip between a ring and the same ring moved out. */
  band(ring: Ring, from: number, to: number, y: number, color: number): void {
    const [a, b] = [offset(ring, from), offset(ring, to)];
    const turned = signedArea(ring) < 0;
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      const p: V[] = [[a[i][0], y, a[i][1]], [a[j][0], y, a[j][1]], [b[j][0], y, b[j][1]], [b[i][0], y, b[i][1]]];
      this.face(turned ? p.reverse() : p, color, 1, [0, 1, 0]);
    }
  }

  /** An upright face all along a ring, looking out of it or into it. */
  wall(ring: Ring, y0: number, y1: number, color: number, out: boolean, foot = 1): void {
    const flip = signedArea(ring) > 0 !== out;
    for (let i = 0; i < ring.length; i++) {
      const [p, q] = flip ? [ring[(i + 1) % ring.length], ring[i]] : [ring[i], ring[(i + 1) % ring.length]];
      this.face([[q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]], color, [foot, foot, 1, 1]);
    }
  }

  /** A clipped hedge from a to b: its top is not quite level and no two of its yards are quite one green. */
  hedge(a: Pt, b: Pt, y: number, w: number, h: number, color: number): void {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 2.3));
    this.at(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), () => {
      const up = (i: number, side: number) => h * (0.95 + hash(a[0] + i * 1.7, a[1] + side * 3.3) * 0.1);
      const v = (i: number, side: number) => 0.78 + hash(i * 2.9 + a[1], side + a[0]) * 0.44;
      for (let i = 0; i < n; i++) {
        const [z0, z1] = [(i * len) / n, ((i + 1) * len) / n];
        const e = w / 2;
        this.face([[-e, up(i + 1, 0), z1], [e, up(i + 1, 1), z1], [e, up(i, 1), z0], [-e, up(i, 0), z0]], color, [v(i + 1, 0), v(i + 1, 1), v(i, 1), v(i, 0)], [0, 1, 0]);
        this.face([[e, 0, z1], [e, 0, z0], [e, up(i, 1), z0], [e, up(i + 1, 1), z1]], color, [0.5, 0.5, 0.85, 0.85]);
        this.face([[-e, 0, z0], [-e, 0, z1], [-e, up(i + 1, 0), z1], [-e, up(i, 0), z0]], color, [0.5, 0.5, 0.85, 0.85]);
      }
      this.face([[w / 2, 0, 0], [-w / 2, 0, 0], [-w / 2, up(0, 0), 0], [w / 2, up(0, 1), 0]], color, [0.5, 0.5, 0.85, 0.85]);
      this.face([[-w / 2, 0, len], [w / 2, 0, len], [w / 2, up(n, 1), len], [-w / 2, up(n, 0), len]], color, [0.5, 0.5, 0.85, 0.85]);
    });
  }

  mesh(b: DistrictBuilder, m: THREE.Material, name: string, cast = true): THREE.Mesh | null {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.name = name;
    o.castShadow = cast;
    o.receiveShadow = true;
    b.root.add(o);
    return o;
  }
}

/** A number from 0 to 1 that is the same for the same place on every visit. */
export function hash(a: number, b: number): number {
  const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return h - Math.floor(h);
}
