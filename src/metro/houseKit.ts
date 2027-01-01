// The houses of the valley (metroHouses.ts, houseNear.ts): one shape, drawn by the thousand in a call a square, that every house stretches to its own width and depth, turns to
// its own street and dresses its own way: which side the garage is on, a second storey, the roof's tiles, the stucco, a tree, a palm, a pool, a cooler on the roof. What tells one
// wall from the next (windows, which of them are lit, roof tiles, block joints, gravel or lawn) is in the shader.
import * as THREE from 'three';
import { hash32 } from '../world/hash.ts';
import type { Home } from './cells.ts';

type V3 = readonly [number, number, number];
type V2 = readonly [number, number];

/** One of a house's many dice, 0 to 1. */
export function roll(seed: number, k = 0): number {
  let h = (seed * 374761393 + k * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const rgb = (hex: number): [number, number, number] => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};

// ---------------------------------------------------------------- the shape

/** The parts of a house and its lot. */
const P = { stucco: 0, tile: 1, trim: 2, lot: 3, drive: 4, leaf: 5, bark: 6, block: 7, metal: 8, garage: 9, shade: 10, pool: 11, panel: 12, frond: 13 } as const;
/** What stands on a lot, by bits. */
export const H = { left: 1, right: 2, tree: 4, palm: 8, chimney: 16, unit: 32, pool: 64, panels: 128, house: 256, backTree: 512, leftWall: 1024 } as const;
/** A storey, and how high the eaves of a one-storey house are. */
export const STOREY = 2.85;
export const EAVE = 2.75;
/** The size of the shape before it is stretched, metres: the house's body with the garage before it. */
export const BASE = { wide: 12.2, deep: 13 } as const;
/** Its body: half its width, its front wall and its back wall (the front is north, -z; a house's own middle is the middle of body and garage together). */
const [HALF, FRONT, BACK] = [6.1, -2.5, 6.5];
/** The garage's front wall. */
const DOOR = -6.5;
export const BASE_SIDES = { half: HALF, front: FRONT, back: BACK, door: DOOR } as const;
/** The middle of the body, where the ridge of its roof runs. */
const MID = (FRONT + BACK) / 2;
/** How steep the roofs are: 5 in 12. */
const PITCH = 0.42;
const OVER = 0.55;

/**
 * How a corner moves when the house is stretched: out to the side by `x` times half the extra width and to the back by `z` times half the extra depth; and what else it is.
 * RIDGE: an end of the main roof's ridge (`x` says which), whose place and height follow from the roof's size. STREET: at the walk before the house. LEFT, RIGHT, REAR: at the
 * lot's side or back wall.
 */
const G = { none: 0, ridge: 1, street: 2, side: 3, rear: 4, corner: 5, streetCorner: 6 } as const;
interface Grow { x: number; z: number; how: number }

/** A house's faces, with how much of a face goes up with a second storey, which wall it is, and how each corner moves. */
class HouseFaces {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly uv: number[] = [];
  readonly what: number[] = [];
  readonly grow: number[] = [];
  readonly idx: number[] = [];
  group: number = H.house;
  wall = 0;
  /** How the corners of what is made next move, by where they are. */
  moves: (p: V3) => Grow = () => ({ x: 0, z: 0, how: G.none });

  face(c: readonly V3[], uv: readonly V2[], part: number, lift: number | readonly number[] = 0, normal?: V3, normals?: readonly V3[]): void {
    const at = this.pos.length / 3;
    const [a, b, d] = [c[0], c[1], c[c.length - 1]];
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(...m) || 1;
    for (let i = 0; i < c.length; i++) {
      this.pos.push(...c[i]);
      this.nrm.push(...(normals?.[i] ?? normal ?? ([m[0] / l, m[1] / l, m[2] / l] as V3)));
      this.uv.push(...uv[i]);
      this.what.push(part, this.group, typeof lift === 'number' ? lift : lift[i], this.wall);
      const g = this.moves(c[i]);
      this.grow.push(g.x, g.z, g.how);
    }
    for (let i = 1; i + 1 < c.length; i++) this.idx.push(at, at + i, at + i + 1);
  }

  /** Four walls about a rectangle, from y0 up to y1. */
  walls(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, lift: V2, part: number, sides = '-z+z-x+x'): void {
    const put = (name: string, a: V2, b: V2): void => {
      if (!sides.includes(name)) return;
      this.wall++;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u = Math.max(1, Math.round(len / 4)) * 4;
      this.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[0, y0], [u, y0], [u, y1], [0, y1]], part, [lift[0], lift[0], lift[1], lift[1]]);
    };
    put('-z', [x1, z0], [x0, z0]);
    put('+z', [x0, z1], [x1, z1]);
    put('-x', [x0, z0], [x0, z1]);
    put('+x', [x1, z1], [x1, z0]);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, part: number, lift = 0): void {
    const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    this.walls(x0, x1, z0, z1, y, y + h, [lift, lift], part);
    this.face([[x0, y + h, z1], [x1, y + h, z1], [x1, y + h, z0], [x0, y + h, z0]], [[0, 0], [w, 0], [w, d], [0, d]], part, lift);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aWhat', new THREE.Float32BufferAttribute(this.what, 4));
    g.setAttribute('aGrow', new THREE.Float32BufferAttribute(this.grow, 3));
    g.setIndex(this.idx);
    // (a square's bounds are set by hand: three would take the shape's own, without the second storey)
    return g;
  }
}

const body = ([x, , z]: V3): Grow => ({ x: Math.sign(x), z: z > MID ? 1 : -1, how: G.none });
const whole = (x: number, z: number, how: number = G.none) => (): Grow => ({ x, z, how });

/** The main roof: hipped, its ridge the long way of the house, whichever that is once it is stretched (the shader works its ends out). */
function mainRoof(f: HouseFaces, full: boolean): void {
  const [a, b, c, d] = [-HALF - OVER, HALF + OVER, FRONT - OVER, BACK + OVER];
  const y = EAVE - 0.08;
  const [r0, r1]: V3[] = [[-1, 99, MID], [1, 99, MID]]; // (the ends of the ridge: only which is which matters)
  f.moves = (p) => (p[1] === 99 ? { x: p[0], z: 0, how: G.ridge } : body(p));
  const flat = (n: number): V2[] => Array.from({ length: n }, (): V2 => [0, 0]);
  const up: V3 = [0, 1, 0];
  f.face([[a, y, d], [b, y, d], r1, r0], flat(4), P.tile, 1, up);
  f.face([[b, y, c], [a, y, c], r0, r1], flat(4), P.tile, 1, up);
  f.face([[a, y, c], [a, y, d], r0], flat(3), P.tile, 1, up);
  f.face([[b, y, d], [b, y, c], r1], flat(3), P.tile, 1, up);
  f.moves = body;
  eaves(f, a, b, c, d, y, 1, full);
}
/** The boards along a roof's edge, and its underside. */
function eaves(f: HouseFaces, a: number, b: number, c: number, d: number, y: number, lift: number, full: boolean, sides = '-z+z-x+x'): void {
  if (!full) return; // (from two hundred yards nobody sees under them)
  f.face([[a, y - 0.2, c], [b, y - 0.2, c], [b, y - 0.2, d], [a, y - 0.2, d]], [[0, 0], [1, 0], [1, 1], [0, 1]], P.shade, lift);
  f.walls(a, b, c, d, y - 0.2, y + 0.02, [lift, lift], P.trim, sides);
}

function palm(f: HouseFaces, x: number, z: number, h: number, full: boolean, lean = false): void {
  const n = full ? 6 : 3;
  for (let i = 0; i < n; i++) {
    const [p, q] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832];
    const at = (a: number, y: number, r: number): V3 => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    const out = (a: number): V3 => [Math.cos(a), 0, Math.sin(a)];
    f.face([at(q, 0, 0.24), at(p, 0, 0.24), at(p, h, 0.15), at(q, h, 0.15)], [[0, 0], [1, 0], [1, h], [0, h]], P.bark, 0, undefined, [out(q), out(p), out(p), out(q)]);
  }
  const fronds = full ? 17 : lean ? 5 : 8;
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.39996;
    const rise = 0.75 - (i / fronds) * 1.5; // the inner ones stand, the outer ones hang
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (out: number, y: number, side: number): V3 => [x + c * out - s * side, h + y, z + s * out + c * side];
    const up: V3 = [c * 0.35, 0.94, s * 0.35];
    const w = full ? 0.42 : lean ? 0.85 : 0.6;
    f.face([at(0.05, 0, 0), at(1.25, rise * 1.0 + 0.2, w), at(2.0, rise * 0.9 - 0.75, 0), at(1.25, rise * 1.0 + 0.2, -w)], [[0, 0], [0.6, 1], [1, 0], [0.6, -1]], P.frond, 0, up);
  }
}
/** A mesquite, an ash or an olive: a trunk and a few rounded heads of leaves. */
function tree(f: HouseFaces, x: number, z: number, h: number, r: number, full: boolean, lean = false): void {
  const at = (a: number, y: number, q: number): V3 => [x + Math.cos(a) * q, y, z + Math.sin(a) * q];
  if (!lean) for (let i = 0; i < 3; i++) {
    const [p, q] = [(i / 3) * 6.2832, ((i + 1) / 3) * 6.2832];
    f.face([at(q, 0, 0.16), at(p, 0, 0.16), at(p, h - r * 0.5, 0.1), at(q, h - r * 0.5, 0.1)], [[0, 0], [1, 0], [1, h], [0, h]], P.bark);
  }
  const heads = full ? [[0, 0, 0, 1], [0.52, -0.22, 0.2, 0.72], [-0.42, -0.16, 0.38, 0.76], [-0.1, -0.24, -0.5, 0.7]] : [[0, 0, 0, 1.12]];
  heads.forEach(([dx, dy, dz, size], k) => {
    const [sides, rings] = full ? [k ? 7 : 9, 4] : [lean ? 4 : 6, 2];
    const [cx, cy, cz, q] = [x + dx * r, h - r * 0.35 + dy * r, z + dz * r, r * size];
    const point = (i: number, j: number): V3 => {
      const [a, t] = [((i % sides) / sides) * 6.2832 + k, (j / rings) * Math.PI];
      const bump = j % rings === 0 ? 0.92 : 0.82 + ((hash32(`leaf/${k}/${i % sides}/${j}`) % 100) / 100) * 0.34;
      return [cx + Math.cos(a) * Math.sin(t) * q * bump, cy - Math.cos(t) * q * 0.78 * bump, cz + Math.sin(a) * Math.sin(t) * q * bump];
    };
    const away = (p: V3): V3 => {
      const v = [p[0] - cx, (p[1] - cy) * 1.2 + q * 0.18, p[2] - cz];
      const l = Math.hypot(...v) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
      const c = j === 0 ? [point(0, 0), point(i, 1), point(i + 1, 1)] : j === rings - 1 ? [point(i, j), point(0, rings), point(i + 1, j)] : [point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)];
      f.face(c, c.map((p): V2 => [p[0] + p[2] * 0.7, p[1]]), P.leaf, 0, undefined, c.map(away));
    }
  });
}


/** The house that all the houses are. `full`: as it is seen from its street. `lean`: from a third of a mile and more, where a chimney, a tree's trunk or a yard wall is less than a dot. */
export function houseShape(full: boolean, lean = false): THREE.BufferGeometry {
  const f = new HouseFaces();
  // the lot, from the walk to the back wall and from side to side
  f.moves = ([x, , z]) => ({ x: Math.sign(x), z: Math.sign(z), how: z < 0 ? G.streetCorner : G.corner });
  f.face([[-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1]], [[0, 0], [0, 0], [0, 0], [0, 0]], P.lot, 0, [0, 1, 0]);
  f.moves = body;
  f.walls(-HALF, HALF, FRONT, BACK, 0, EAVE, [0, 1], P.stucco);
  mainRoof(f, full);
  if (!lean) yard(f);
  for (const side of [-1, 1]) {
    f.group = side < 0 ? H.left : H.right;
    f.moves = whole(side, -1);
    const [a, b] = side < 0 ? [-HALF, 0.1] : [-0.1, HALF];
    f.walls(a, b, DOOR, FRONT, 0, EAVE, [0, 0], P.stucco, '-z-x+x');
    // its roof: a ridge that runs back into the house's own, hipped at the front
    const [l, r, y] = [a - OVER, b + OVER, EAVE - 0.08];
    const half = (r - l) / 2;
    const [mid, top, tip, back] = [(l + r) / 2, y + half * PITCH, DOOR - OVER + half, FRONT + 3.4];
    f.face([[l, y, DOOR - OVER], [l, y, back], [mid, top, back], [mid, top, tip]], [[0, 0], [0, 0], [0, 0], [0, 0]], P.tile);
    f.face([[r, y, back], [r, y, DOOR - OVER], [mid, top, tip], [mid, top, back]], [[0, 0], [0, 0], [0, 0], [0, 0]], P.tile);
    f.face([[r, y, DOOR - OVER], [l, y, DOOR - OVER], [mid, top, tip]], [[0, 0], [0, 0], [0, 0]], P.tile);
    eaves(f, l, r, DOOR - OVER, FRONT, y, 0, full, '-z-x+x');
    if (full) f.face([[b - 0.55, 0.02, DOOR - 0.03], [a + 0.55, 0.02, DOOR - 0.03], [a + 0.55, 2.2, DOOR - 0.03], [b - 0.55, 2.2, DOOR - 0.03]], [[0, 0], [5, 0], [5, 2.2], [0, 2.2]], P.garage);
    f.moves = ([, , z]) => ({ x: side, z: -1, how: z < DOOR - 1 ? G.street : G.none });
    f.face([[a + 0.4, 0.02, DOOR], [b - 0.4, 0.02, DOOR], [b - 0.4, 0.02, DOOR - 5], [a + 0.4, 0.02, DOOR - 5]], [[0, 0], [5.4, 0], [5.4, 5], [0, 5]], P.drive, 0, [0, 1, 0]);
  }
  if (lean) return f.geometry();
  furnish(f, full);
  f.group = H.tree;
  f.moves = whole(1, -1);
  tree(f, 4.6, DOOR - 2.7, 4.9, 2.2, full);
  f.group = H.backTree;
  f.moves = whole(-1, 1);
  tree(f, -4.6, BACK + 2.6, 5.6, 2.3, full);
  f.group = H.palm;
  f.moves = whole(1, 1);
  palm(f, HALF + 0.9, BACK + 2.4, 8.6, full);
  return f.geometry();
}
/** The wall between this yard and the next, the one at the back, and those across the sides of the house. */
function yard(f: HouseFaces): void {
  const [top, front] = [1.8, FRONT + 0.6];
  const run = (a: V2, b: V2, how: (p: V3) => Grow): void => {
    f.moves = how;
    f.face([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], [[0, 0], [1, 0], [1, top], [0, top]], P.block);
    f.face([[b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], top, a[1]], [b[0], top, b[1]]], [[1, 0], [0, 0], [0, top], [1, top]], P.block);
  };
  // (corners at `2` are the lot's own; the others are at the house's side, which stretches with it)
  const at = ([x, , z]: V3): Grow => (Math.abs(x) === 20 ? { x: Math.sign(x), z: z === 20 ? 1 : -1, how: z === 20 ? G.corner : G.side } : { x: Math.sign(x), z: -1, how: G.none });
  run([20, 20], [20, front], at);
  run([20, front], [HALF, front], at);
  run([-20, 20], [20, 20], at);
  run([-HALF, front], [-20, front], at);
  f.group = H.leftWall;
  run([-20, front], [-20, 20], at);
  f.group = H.house;
}
/** What a lot has besides its house and trees. */
function furnish(f: HouseFaces, full: boolean): void {
  f.group = H.chimney;
  f.moves = whole(1, 1);
  f.box(HALF - 0.9, 0, BACK + 0.4, 1.5, 5.2, 0.75, P.stucco, 0);
  if (full) f.box(HALF - 0.9, 5.2, BACK + 0.4, 1.7, 0.16, 0.95, P.trim);
  f.group = H.unit; // the cooler on the roof, as on the old houses
  f.moves = whole(0, 1);
  f.box(-1.2, EAVE + 1.1, BACK - 2.5, 1.15, 1.35, 1.15, P.metal, 1);
  f.group = H.panels;
  {
    const y = (z: number): number => EAVE + (BACK + OVER - z) * PITCH + 0.06;
    f.face([[-2.6, y(BACK - 0.2), BACK - 0.2], [2.2, y(BACK - 0.2), BACK - 0.2], [2.2, y(BACK - 3.2), BACK - 3.2], [-2.6, y(BACK - 3.2), BACK - 3.2]], [[0, 0], [5, 0], [5, 3.3], [0, 3.3]], P.panel, 1);
  }
  f.group = H.pool;
  f.face([[-4.0, 0.03, BACK + 4.6], [2.2, 0.03, BACK + 4.6], [2.2, 0.03, BACK + 1.9], [-4.0, 0.03, BACK + 1.9]], [[-3.1, -1.35], [3.1, -1.35], [3.1, 1.35], [-3.1, 1.35]], P.pool, 0, [0, 1, 0]);
}

// ---------------------------------------------------------------- the paint

const HASH = /* glsl */ `
float egHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float egNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(egHash(i), egHash(i + vec2(1.0, 0.0)), f.x), mix(egHash(i + vec2(0.0, 1.0)), egHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// how much of a band 2h wide shows at distance d from its middle, w to a pixel
float egBand(float d, float h, float w) { return clamp((h - d) / max(w, 0.0005) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * h / max(w, 0.0005)); }
`;


const ROOFS = [0x7d4a36, 0x8c5d45, 0x6a5143, 0x75695e, 0x8a7460, 0x5e5650];

const HOUSE_VERTEX = (full: boolean, shadow: boolean): { pars: string; begin: string } => ({
  pars: /* glsl */ `
attribute vec4 aWhat;
attribute vec3 aGrow;
attribute vec4 aHouse;
attribute vec3 aStucco;
attribute vec3 aSize;  // half its extra width, half its extra depth, from its door to the walk
attribute vec3 aLot;   // from its back wall and its sides to the lot's own walls: back, left, right
uniform float uEgNear;
varying vec2 vEgUv;
varying vec3 vEgAt;
varying vec3 vEgColor;
flat varying vec4 vEgHouse;
flat varying float vEgPart;
flat varying vec4 vEgWide;`,
  begin: /* glsl */ `
vec3 transformed = vec3(position);
int egHow = int(aGrow.z + 0.5);
float egSide = ${HALF.toFixed(2)} + aSize.x;
float egDoor = ${DOOR.toFixed(2)} - aSize.y;
if (egHow == ${G.ridge}) {
  // the ridge runs the long way, as far in from both ends as the roof is high for
  vec2 h = vec2(egSide + ${OVER.toFixed(2)}, ${((BACK - FRONT) / 2 + OVER).toFixed(3)} + aSize.y);
  float in0 = min(h.x, h.y);
  transformed = vec3(aGrow.x * (h.x - in0), ${(EAVE - 0.08).toFixed(3)} + in0 * ${PITCH.toFixed(3)}, ${MID.toFixed(2)} + aGrow.x * (h.y - in0));
} else {
  transformed.x += aGrow.x * aSize.x;
  transformed.z += aGrow.y * aSize.y;
}
float egWall = aGrow.x < 0.0 ? -egSide - aLot.y : egSide + aLot.z;
float egRear = ${BACK.toFixed(2)} + aSize.y + aLot.x;
if (egHow == ${G.street} || egHow == ${G.streetCorner}) transformed.z = egDoor - aSize.z - 0.9; // (in under the walk's edge: a strip of sand lay across every driveway)
if (egHow == ${G.side} || egHow == ${G.corner} || egHow == ${G.streetCorner}) transformed.x = egWall;
if (egHow == ${G.rear} || egHow == ${G.corner}) transformed.z = egRear;
transformed.y += aWhat.z * aHouse.y;
vEgUv = uv;
vEgPart = aWhat.x;
if (aWhat.x < 0.5) {
  // (as many windows' room as the stretched wall has, four metres each)
  vEgUv.y = transformed.y;
  if (int(aWhat.y + 0.5) == ${H.house}) vEgUv.x = step(0.5, uv.x) * max(1.0, floor((abs(normal.x) > 0.5 ? ${(BACK - FRONT).toFixed(2)} + 2.0 * aSize.y : 2.0 * egSide) / 4.0 + 0.5)) * 4.0;
} else if (aWhat.x > ${P.lot - 0.5} && aWhat.x < ${P.lot + 0.5}) vEgUv = transformed.xz;
else if (aWhat.x > ${P.block - 0.5} && aWhat.x < ${P.block + 0.5}) vEgUv.x = abs(normal.x) > 0.5 ? transformed.z : transformed.x;
else if (aWhat.x > ${P.drive - 0.5} && aWhat.x < ${P.drive + 0.5}) vEgUv.y = egDoor - transformed.z;
vEgAt = transformed;
vEgColor = aStucco;
vEgHouse = vec4(aHouse.yzw, aWhat.w);
vEgWide = vec4(egDoor, ${FRONT.toFixed(2)} - aSize.y, ${BACK.toFixed(2)} + aSize.y, egSide);
bool egShown = (int(aHouse.x + 0.5) & int(aWhat.y + 0.5)) != 0;
${shadow ? '' : `// near by the full shape is drawn, further off the simple one: both ask the same question, so each house is drawn once
float egFar = length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
egShown = egShown && ${full ? 'egFar < uEgNear' : 'egFar >= uEgNear'};`}
if (!egShown) transformed = vec3(0.0);`,
});

const HOUSE_FRAGMENT = {
  pars: /* glsl */ `
varying vec2 vEgUv;
varying vec3 vEgColor;
flat varying vec4 vEgHouse; // how far a second storey lifts it, its seed, its roof, which wall this is
flat varying float vEgPart;
varying vec3 vEgAt;          // where on the house this is, before it is turned
flat varying vec4 vEgWide;   // its door, its front wall and its back wall (z), half its width
uniform vec3 uEgRoofs[${ROOFS.length}];
#ifdef EG_FULL
// bunches of leaves lying over each other, so many to a metre: x how light this one is, y how far inside it the point is (0: between them)
vec2 egLeaves(vec2 p, float per) {
  p *= per;
  vec2 i = floor(p), f = p - i, best = vec2(0.34, 0.0);
  float top = -1.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
    vec2 c = vec2(float(a), float(b)), k = i + c;
    float h = egHash(k + 7.3), t = egHash(k + 31.7) * 6.2832, z = egHash(k + 53.9);
    vec2 d = c + 0.5 + 0.8 * (vec2(h, egHash(k + 19.1)) - 0.5) - f;
    d = vec2(d.x * cos(t) + d.y * sin(t), (d.y * cos(t) - d.x * sin(t)) * 1.9);
    float inside = 1.0 - length(d) / 0.82;
    if (inside > 0.0 && z > top) { top = z; best = vec2((0.5 + 0.75 * z) * (0.82 + 0.4 * inside), inside); }
  }
  return best;
}
#endif`,
  color: /* glsl */ `
int egPart = int(vEgPart + 0.5);
float egSeed = vEgHouse.y;
vec3 egC = vEgColor;
float egRough = 0.94;
// by day a wall in the shade still has the light of the bright ground before it: without it a yard wall's far side was as black as asphalt
float egBounce = egPart == ${P.stucco} || egPart == ${P.garage} ? 0.05 : 0.0;
vec3 egGlow = vec3(0.0);
vec2 egP = vEgUv;
vec2 egW = max(fwidth(egP), vec2(0.0005));
vec3 egFacet = abs(cross(dFdx(vEgAt), dFdy(vEgAt)));
float egAtW = length(fwidth(vEgAt));
const vec3 EG_LAMP = vec3(1.0, 0.82, 0.62);
if (egPart == ${P.stucco}) {
  // windows, one to a stretch of four metres and a storey, some left out; about a third are lit at night
  float storey = floor(egP.y / ${STOREY.toFixed(2)});
  vec2 cell = vec2(floor(egP.x / 4.0), storey);
  vec2 at = vec2(egP.x - cell.x * 4.0 - 2.0, egP.y - storey * ${STOREY.toFixed(2)} - 1.52);
  float r = egHash(cell + vec2(vEgHouse.w * 13.0, egSeed * 511.0));
  float r2 = egHash(cell.yx + vec2(egSeed * 731.0, vEgHouse.w * 7.0));
  vec2 half2 = vec2(r < 0.3 ? 0.55 : r < 0.75 ? 0.9 : 1.2, r < 0.14 ? 0.36 : 0.62);
  float has = step(0.2, r2) * step(egP.y, 5.6);
  float frame = has * egBand(abs(at.x), half2.x + 0.09, egW.x) * egBand(abs(at.y), half2.y + 0.09, egW.y);
  float glass = has * egBand(abs(at.x), half2.x, egW.x) * egBand(abs(at.y), half2.y, egW.y) * (1.0 - egBand(abs(at.x), 0.025, egW.x) * step(0.8, half2.x));
  egC *= 0.95 + 0.1 * egNoise(egP * 0.6 + egSeed * 9.0);
  egC *= mix(0.8, 1.0, smoothstep(0.0, 0.45, egP.y));
  egC *= mix(1.0, 0.72, smoothstep(0.42, 0.05, ${EAVE.toFixed(2)} + vEgHouse.x - egP.y)); // the eaves' own shade
  egGlow = egC * EG_LAMP * 0.085;
  egC = mix(egC, vec3(0.66, 0.64, 0.6), frame);
  // blinds behind some of it
  float blind = step(at.y, half2.y) * step(half2.y * (1.0 - 2.0 * egHash(cell + egSeed * 77.0)), at.y);
  vec3 pane = mix(vec3(0.035, 0.045, 0.055), vec3(0.34, 0.33, 0.3), blind * 0.7);
  egC = mix(egC, pane, glass);
  egRough = mix(egRough, 0.22, glass * (1.0 - blind * 0.7));
  float lit = step(0.66, egHash(cell * 3.1 + vec2(egSeed * 317.0, vEgHouse.w)));
  vec3 lamp = r < 0.08 ? vec3(0.42, 0.6, 1.0) : mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.8, 0.52), r2);
  egGlow = mix(egGlow, lit * lamp * mix(1.35, 0.7, blind) * (0.75 + 0.25 * egNoise(egP * 2.3)), glass);
} else if (egPart == ${P.tile}) {
  // courses of barrel tile, each row's edge a shade darker; how far up its slope and along it a point is follows from the way the slope lies
  vec3 egN = cross(dFdx(vEgAt), dFdy(vEgAt));
  vec2 egDown = normalize(egN.xz * sign(egN.y) + vec2(1e-6));
  egP = vec2(dot(vEgAt.xz, vec2(-egDown.y, egDown.x)), vEgAt.y * 2.582);
  egW = max(fwidth(egP), vec2(0.0005));
  egC = uEgRoofs[int(vEgHouse.z + 0.5)] * (0.86 + 0.28 * egSeed);
  float fine = 1.0 - smoothstep(0.05, 0.22, max(egW.x, egW.y));
  float row = egP.y / 0.36;
  vec2 one = vec2(floor(egP.x / 0.3), floor(row));
  float edge = 1.0 - smoothstep(0.0, 0.2 + fwidth(row), fract(row));
  egC *= mix(1.0, (0.84 + 0.32 * egHash(one)) * (0.9 + 0.16 * cos(egP.x * 20.944)) * (1.0 - 0.32 * edge), fine);
  egC *= 0.9 + 0.2 * egNoise(egP * 0.5 + egSeed * 31.0);
  egGlow = egC * EG_LAMP * 0.05;
} else if (egPart == ${P.trim}) {
  egC = mix(vEgColor * 1.12, vec3(0.62, 0.58, 0.52), 0.6);
  egGlow = egC * EG_LAMP * 0.07;
} else if (egPart == ${P.shade}) {
  egC = vEgColor * 0.62;
  egGlow = egC * EG_LAMP * 0.05;
} else if (egPart == ${P.lot}) {
  // gravel or a lawn before the house, bare soil, gravel or grass behind it; the edges of the lot are never quite straight
  float front = step(egP.y, vEgWide.y + 0.3);
  float r = egHash(vec2(egSeed * 97.0, front * 3.0 + 1.0));
  vec3 soil = mix(vec3(0.31, 0.25, 0.18), vec3(0.37, 0.29, 0.22), egHash(vec2(egSeed * 41.0, 2.0)));
  vec3 lawn = vec3(0.075, 0.12, 0.032) * (0.75 + 0.5 * egNoise(egP * 0.9));
  egC = mix(soil, lawn, step(0.74, r));
  // a slab behind the house to sit on
  egC = mix(egC, vec3(0.36, 0.34, 0.31), (1.0 - front) * egBand(abs(egP.x - 0.5), 4.2, egW.x) * egBand(abs(egP.y - vEgWide.z - 0.9), 1.3, egW.y));
  egC *= 0.86 + 0.28 * egNoise(egP * 1.7 + egSeed * 17.0);
  egGlow = egC * EG_LAMP * mix(0.07, 0.2, front);
} else if (egPart == ${P.drive}) {
  egC = vec3(0.4, 0.38, 0.35) * (0.86 + 0.24 * egNoise(egP * 0.8 + egSeed * 5.0)) * (1.0 - 0.25 * egBand(abs(fract(egP.y / 2.5) - 0.5) * 2.5, 0.012, egW.y));
  egGlow = egC * EG_LAMP * 0.24;
} else if (egPart == ${P.leaf}) {
  // a sage olive, a dark ash, or a mesquite's yellower green
  vec3 green = egSeed < 0.35 ? vec3(0.13, 0.15, 0.08) : egSeed < 0.7 ? vec3(0.075, 0.115, 0.042) : vec3(0.15, 0.17, 0.06);
#ifdef EG_FULL
  // ragged at the edges: leaves, not a ball
  // (laid on whichever way this part of the crown faces: on one slanting sheet they were drawn out into stripes)
  vec2 on = egFacet.y > max(egFacet.x, egFacet.z) ? vEgAt.xz : egFacet.x > egFacet.z ? vEgAt.zy : vEgAt.xy;
  float rim = abs(dot(normalize(vNormal), normalize(vViewPosition)));
  vec2 leaf = egLeaves(on + egSeed * 9.0, 4.2);
  if (leaf.y < 0.42 - 1.25 * rim) discard;
  float fine = 1.0 - smoothstep(0.07, 0.34, egAtW);
  egC = green * mix(0.92, leaf.x, fine) * (0.72 + 0.56 * egNoise(on * 1.1));
#else
  egC = green * (0.7 + 0.6 * egNoise(egP * 1.3));
#endif
  egBounce = 0.05;
  egGlow = egC * EG_LAMP * 0.12;
} else if (egPart == ${P.bark}) {
  egC = vec3(0.2, 0.16, 0.12) * (0.78 + 0.44 * egNoise(egP * vec2(9.0, 2.2)));
  egBounce = 0.08;
  egGlow = egC * 0.08;
} else if (egPart == ${P.frond}) {
  egC = vec3(0.055, 0.085, 0.026) * (0.75 + 0.6 * egP.x);
  egGlow = egC * 0.08;
} else if (egPart == ${P.block}) {
  float fine = 1.0 - smoothstep(0.04, 0.12, max(egW.x, egW.y));
  // blocks of 8 by 16 inches, each course half a block on from the one under it
  float course = floor(egP.y / 0.2032);
  vec2 to = vec2(0.2032 - abs(fract(egP.x / 0.4064 + 0.5 * mod(course, 2.0)) - 0.5) * 0.4064, 0.1016 - abs(fract(egP.y / 0.2032) - 0.5) * 0.2032);
  float line = max(egBand(to.x, 0.005, egW.x), egBand(to.y, 0.005, egW.y));
  float one = egHash(vec2(floor(egP.x / 0.4064 + 0.5 * mod(course, 2.0)), course) * 0.37 + egSeed);
  egC = vec3(0.44, 0.37, 0.29) * (0.88 + 0.24 * egNoise(egP * 0.5 + egSeed)) * (1.0 - 0.34 * line * fine) * (1.0 + 0.1 * (one - 0.5) * fine);
  egBounce = 0.15;
  egGlow = egC * EG_LAMP * 0.05;
} else if (egPart == ${P.metal}) {
  egC = vec3(0.5, 0.49, 0.46) * (0.72 + 0.28 * step(0.5, fract(egP.y * 9.0)));
  egGlow = egC * 0.05;
} else if (egPart == ${P.garage}) {
  vec2 d = abs(fract(egP / vec2(1.25, 0.55)) - 0.5);
  egC = mix(vEgColor * 1.1, vec3(0.62, 0.6, 0.56), 0.65) * (1.0 - 0.18 * step(0.46, max(d.x, d.y)));
  egGlow = egC * EG_LAMP * 0.3;
} else if (egPart == ${P.pool}) {
  vec2 e = abs(egP) - vec2(2.8, 1.1);
  float rim = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
  float water = 1.0 - smoothstep(0.0, 0.05 + egW.x, rim);
  egC = mix(vec3(0.45, 0.42, 0.38), vec3(0.03, 0.27, 0.33), water);
  egRough = mix(0.9, 0.12, water);
  egGlow = mix(egC * 0.07, vec3(0.02, 0.3, 0.36) * step(0.7, egSeed), water);
} else {
  // glass over blue cells
  vec2 d = abs(fract(egP / vec2(1.0, 1.65)) - 0.5);
  egC = mix(vec3(0.018, 0.024, 0.05), vec3(0.32), step(0.48, max(d.x, d.y)));
  egRough = 0.2;
}
diffuseColor.rgb = egC;`,
};


const houseUniforms = (near: THREE.IUniform): Record<string, THREE.IUniform> => ({ uEgNear: near, uEgRoofs: { value: ROOFS.map((h) => new THREE.Color(h)) } });
/** `near`: the distance (m) at which the full shape gives way to the simple one, one uniform for both. Register it with `b.nightGlow(m, 0, 1)`. */
export function houseMaterial(full: boolean, near: THREE.IUniform): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0 });
  m.userData.holes = full; // (between the leaves: streaming/coverWalls.ts)
  const vertex = HOUSE_VERTEX(full, false);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, houseUniforms(near));
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${vertex.pars}`).replace('#include <begin_vertex>', vertex.begin);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${full ? '#define EG_FULL\n' : ''}${HASH}\n${HOUSE_FRAGMENT.pars}`)
      .replace('#include <color_fragment>', HOUSE_FRAGMENT.color)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = egRough;')
      // (a stretched roof's slopes lean the way they lie, not the way they were made)
      .replace('#include <normal_fragment_maps>', `if (egPart == ${P.tile}) normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));`)
      .replace('#include <emissivemap_fragment>', '\ttotalEmissiveRadiance = totalEmissiveRadiance * egGlow + diffuseColor.rgb * egBounce * (1.0 - min(1.0, emissive.r));');
  };
  m.customProgramCacheKey = () => `metro-house-3-${full ? 'full' : 'far'}`;
  return m;
}
/** What draws the full houses' shadows: the same parts shown, the same storeys. */
export function houseShadow(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial();
  const v = HOUSE_VERTEX(true, true);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uEgNear: { value: 0 } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${v.pars}`).replace('#include <begin_vertex>', v.begin);
  };
  m.customProgramCacheKey = () => 'metro-house-1-shadow';
  return m;
}

// ---------------------------------------------------------------- one house

/** Stucco, as painted from tract to tract. */
const STUCCO = [0xc8b093, 0xd3c2a5, 0xbfa58c, 0xc9b9a6, 0xb79d80, 0xd8cdb9, 0xbcae9d, 0xc6a98a].map(rgb);
export interface Look { bits: number; lift: number; roof: number; paint: number; ex: number; ez: number; front: number; back: number; left: number; right: number }
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** What each house is: a tract is built in one go, so neighbours share their kinds of roof, their colours and how many have a second storey. */
export function houseLook(h: Home): Look {
  const tract = Math.floor(h.x / 340) * 7919 + Math.floor(h.z / 340) * 104729;
  const q = (k: number): number => roll(h.seed, k);
  const two = h.storeys ? h.storeys > 1 : q(1) < (roll(tract, 1) < 0.5 ? 0.62 : 0.08);
  const [ex, ez] = [clamp((h.wide - BASE.wide) / 2, -2.6, 7), clamp((h.deep - BASE.deep) / 2, -3, 8)];
  let bits: number = H.house | (q(2) < 0.5 ? H.left : H.right);
  if (q(3) < 0.7 && bits & H.left && h.front > 5.2) bits |= H.tree; // (where the other driveway is not)
  if (q(4) < 0.36 && h.back > 5) bits |= H.backTree;
  if (q(5) < 0.17 && h.back > 3 && h.right > 1.2) bits |= H.palm;
  if (q(6) < 0.24 && h.back > 1.4) bits |= H.chimney;
  if (!two && q(7) < 0.4) bits |= H.unit;
  if (q(8) < 0.24 && h.back > 5.4) bits |= H.pool;
  if (q(9) < 0.17) bits |= H.panels;
  if (h.left > 2.6) bits |= H.leftWall; // (the next house's right wall is this one's left, where there is a next house)
  const roof = Math.floor((roll(tract, 2) + (q(10) < 0.3 ? 0.17 : 0)) * ROOFS.length) % ROOFS.length;
  return { bits, lift: two ? STOREY : 0, roof, paint: (Math.floor(roll(tract, 3) * 8) + Math.floor(q(11) * 4)) % STUCCO.length, ex, ez, front: h.front, back: h.back, left: h.left, right: h.right };
}
/** The buffers of a mesh of houses, and the numbers in each for a house. */
export const HOUSE_PARTS = { aHouse: 4, aStucco: 3, aSize: 3, aLot: 3 } as const;
export type HouseBuffers = Record<keyof typeof HOUSE_PARTS, Float32Array>;
/** Writes house `h` as instance `i` of a mesh at (ox, oz). */
export function putHouse(h: Home, i: number, ox: number, oz: number, at: Float32Array, to: HouseBuffers): void {
  const a = (-h.deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  at.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, h.x - ox, -0.03 + roll(h.seed, 20) * 0.03, h.z - oz, 1], i * 16);
  const l = houseLook(h);
  to.aHouse.set([l.bits, l.lift, roll(h.seed, 21), l.roof], i * 4);
  to.aStucco.set(STUCCO[l.paint], i * 3);
  to.aSize.set([l.ex, l.ez, l.front], i * 3);
  to.aLot.set([l.back, l.left, l.right], i * 3);
}
/** A point of the house's own ground in the world: `x` to the right as one looks at its back (east when it faces north), `z` towards its back. */
export function fromHouse(h: Home, x: number, z: number): [number, number] {
  const a = (h.deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [h.x + x * c - z * s, h.z + x * s + z * c];
}
