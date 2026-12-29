// Flat pieces with a colour at every corner, gathered into one mesh: walls along a mapped line, roofs over an outline, boxes, bars and prisms. One paint
// (`vertexColors`) can then be a whole street front. Everything is in the district's own numbers.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { mesh } from './heroParisKit.ts';

export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];

export interface Look {
  /** The colour (white leaves the picture as it is). */
  c?: number;
  /** Where on the picture, bottom and top. */
  v0?: number;
  v1?: number;
  /** Metres of wall to one picture's width. */
  m?: number;
}

export class Faces {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly index: number[] = [];
  private readonly tint = new THREE.Color();

  get corners(): number {
    return this.pos.length / 3;
  }

  /** Four corners seen from the front: bottom left, bottom right, top right, top left. */
  quad(bl: P3, br: P3, tr: P3, tl: P3, c = 0xffffff, u0 = 0, u1 = 1, v0 = 0, v1 = 1): void {
    const n = this.corners;
    this.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    this.pos.push(...bl, ...br, ...tr, ...tl);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.paint(c, 4);
  }

  tri(a: P3, b: P3, d: P3, c = 0xffffff): void {
    const n = this.corners;
    this.index.push(n, n + 1, n + 2);
    this.pos.push(...a, ...b, ...d);
    this.uv.push(0, 0, 1, 0, 1, 1);
    this.paint(c, 3);
  }

  /** A flat piece of any number of corners in a fan, seen from the front, each with its place on the picture. */
  fan(pts: readonly P3[], uv: readonly P2[], c = 0xffffff): void {
    const n = this.corners;
    for (let i = 2; i < pts.length; i++) this.index.push(n, n + i - 1, n + i);
    for (const [i, p] of pts.entries()) {
      this.pos.push(...p);
      this.uv.push(...uv[i]);
    }
    this.paint(c, pts.length);
  }

  /** Moves the corners drawn last to these places on the picture. */
  place(uv: readonly P2[]): void {
    this.uv.length -= uv.length * 2;
    for (const p of uv) this.uv.push(...p);
  }

  private paint(c: number, n: number): void {
    this.tint.setHex(c);
    for (let i = 0; i < n; i++) this.col.push(this.tint.r, this.tint.g, this.tint.b);
  }

  /** A wall along a line, from y0 to y1, seen with the line running from the viewer's right to the left (the building is on the line's right hand). `upper`: its top edge runs along another line. */
  wall(line: readonly P2[], y0: number, y1: number, o: Look = {}, upper: readonly P2[] = line): void {
    const { c = 0xffffff, v0 = 0, v1 = 1, m = 1 } = o;
    let s = 0;
    for (let i = 1; i < line.length; i++) {
      const [p, q, pu, qu] = [line[i - 1], line[i], upper[i - 1], upper[i]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.01) continue;
      this.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [pu[0], y1, pu[1]], [qu[0], y1, qu[1]], c, -(s + len) / m, -s / m, v0, v1);
      s += len;
    }
  }

  /** The level strip between two lines of as many points; the picture lies on it in metres. */
  shelf(inner: readonly P2[], outer: readonly P2[], y: number, up: boolean, c = 0xffffff, m = 1, y2 = y): void {
    for (let i = 1; i < inner.length; i++) {
      const ring: P3[] = [[inner[i - 1][0], y, inner[i - 1][1]], [inner[i][0], y, inner[i][1]], [outer[i][0], y2, outer[i][1]], [outer[i - 1][0], y2, outer[i - 1][1]]];
      this.poly(ring, up, c, m);
    }
  }

  private poly(ring: P3[], up: boolean, c: number, m: number): void {
    for (const t of [[0, 1, 2], [0, 2, 3]]) this.level(t.map((i) => ring[i]), up, c, m);
  }

  private level(t: P3[], up: boolean, c: number, m: number): void {
    const [a, b, d] = t;
    const n = this.corners;
    this.index.push(n, n + 1, n + 2);
    const looksUp = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0;
    for (const p of looksUp === up ? [a, b, d] : [a, d, b]) {
      this.pos.push(...p);
      this.uv.push(p[0] / m, -p[2] / m);
    }
    this.paint(c, 3);
  }

  /** A level floor, roof or ceiling over an outline. */
  flat(ring: readonly P2[], y: number, up = true, c = 0xffffff, m = 1): void {
    const pts = ring.map(([x, z]) => new THREE.Vector2(x, z));
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) this.level(t.map((i) => [ring[i][0], y, ring[i][1]] as const), up, c, m);
  }

  /** An outline raised from y0 to y1, closed on top (and below when `under`). */
  prism(ring: readonly P2[], y0: number, y1: number, c = 0xffffff, under = false, cap = c): void {
    let area = 0;
    for (let i = 0; i < ring.length; i++) area += ring[i][0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * ring[i][1];
    const loop = area > 0 ? ring : [...ring].reverse();
    this.wall([...loop, loop[0]], y0, y1, { c, m: 1e6 });
    this.flat(loop, y1, true, cap);
    if (under) this.flat(loop, y0, false, c);
  }

  /** A box by its middle and size, turned `yaw` about the upright. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, c = 0xffffff, under = true): void {
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const at = (u: number, v: number): P2 => [x + u * cos + v * sin, z - u * sin + v * cos];
    this.prism([at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)], y - h / 2, y + h / 2, c, under);
  }

  /** A square bar between two points. */
  bar(a: P3, b: P3, w: number, c = 0xffffff): void {
    const from = new THREE.Vector3(...a);
    const along = new THREE.Vector3(...b).sub(from);
    const len = along.length();
    along.normalize();
    const side = new THREE.Vector3(0, 1, 0).cross(along);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize().multiplyScalar(w / 2);
    const up = along.clone().cross(side).normalize().multiplyScalar(w / 2);
    const q = (t: number, s: number, u: number): P3 => {
      const p = from.clone().addScaledVector(along, t).addScaledVector(side, s).addScaledVector(up, u);
      return [p.x, p.y, p.z];
    };
    const turn = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const [s0, u0] = turn[i];
      const [s1, u1] = turn[(i + 1) % 4];
      this.quad(q(0, s0, u0), q(0, s1, u1), q(len, s1, u1), q(len, s0, u0), c, 0, 0, 0, 0);
    }
  }

  /** An upright round post. */
  post(x: number, z: number, r: number, y0: number, y1: number, c = 0xffffff, sides = 10, top = r): void {
    const at = (i: number, rr: number): P2 => [x + Math.cos((i / sides) * Math.PI * 2) * rr, z + Math.sin((i / sides) * Math.PI * 2) * rr];
    for (let i = 0; i < sides; i++) {
      const [a, b, bu, au] = [at(i, r), at(i + 1, r), at(i + 1, top), at(i, top)];
      this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [au[0], y1, au[1]], [bu[0], y1, bu[1]], c, 0, 0, 0, 0);
      if (top > 0) this.tri([x, y1, z], [bu[0], y1, bu[1]], [au[0], y1, au[1]], c);
    }
  }

  /** Empty again: a mesh made of it keeps its own copy. */
  clear(): void {
    for (const list of [this.pos, this.uv, this.col, this.index]) list.length = 0;
  }

  mesh(b: DistrictBuilder, m: THREE.Material, cast = true): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const o = mesh(b, g, m);
    o.castShadow = cast;
    return o;
  }
}
