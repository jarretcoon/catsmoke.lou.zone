// Street level on the true-size Strip: shop windows, doors, awnings and name boards on the walls that face the Boulevard, so there is no blank wall at eye
// height. One mesh per district, all pictures from one painted atlas. The names are the real shops (realShops.ts): each has its lit window, its board and
// a glass door where F opens what it sells. A wall with no known shop gets blinds, panels, posters and a steel door without a handle: nothing on it looks
// like a way in. No colliders are added (the fronts sit 14 cm off walls that are solid already).
import * as THREE from 'three';
import { releaseAfterUpload } from './textureKeep.ts';
import type { ResourceScope } from '../streaming/resources.ts';
import { hash32, inRing, polyArea, ringArea } from './buildingGen.ts';
import type { AreaPoly, Ring } from './buildingGen.ts';
import { nearestBoulevard } from './boulevardLine.ts';
import { BLINDS, CELL, FRONT_W, OTHER_WINDOW, POSTERS, awningBox, cellBox, frontHeight, paintFronts, signBox } from './frontPictures.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { allAtOnce } from './steps.ts';
import { STREET_SHOPS } from './realShops.ts';
import type { StreetShop } from './realShops.ts';

export { BOULEVARD, nearestBoulevard } from './boulevardLine.ts';
export { CELL } from './frontPictures.ts';

/** How far from the centre line a wall may stand and still get a front. */
export const FRONT_REACH_M = 110;
const MIN_EDGE_M = 4;
const BAY_M = 5;
/** Window bays are this tall, the name board sits above them; lower buildings shrink both. */
const BAY_H = 3.5;
const FULL_H = 4.6;
const OFF_M = 0.14;
/** A footprint smaller than this is a post, a sign leg or a kiosk. */
const MIN_AREA_M2 = 80;

/** Buildings other lanes are making by hand: their street level is theirs. */
export const BY_HAND = /planet hollywood|miracle mile|horseshoe|cromwell|fontainebleau|park mgm|t-mobile|circus circus|adventuredome|sahara/i;

/** A solid that stands on the ground, in world metres. `plain` is a garage or a warehouse: shutters and grilles rather than shops. */
export interface Fronted {
  poly: AreaPoly;
  top: number;
  plain: boolean;
  id: string;
}

export interface Wall {
  /** Seen from the street, `a` is at the right end and `b` at the left; the outward normal is (dz, -dx) of a→b. */
  a: [number, number];
  b: [number, number];
  nx: number;
  nz: number;
  top: number;
  plain: boolean;
  id: string;
}

/**
 * The walls of `solids` that face the Boulevard: within reach, turned towards it or along it, and with nothing built right in front.
 * `others` are the outlines that can stand in the way (every building, hand-made ones included); a wall of a building inside `skip` is left out.
 */
export function streetWalls(solids: readonly Fronted[], others: readonly Ring[], skip: readonly Ring[] = []): Wall[] {
  const boxes = others.map((r) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of r) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    return { r, x0, x1, z0, z1 };
  });
  const within = (x: number, z: number): number[] => {
    const hit: number[] = [];
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inRing([x, z], b.r)) hit.push(i);
    }
    return hit;
  };
  const out: Wall[] = [];
  const done = new Set<string>();
  const large = solids.filter((s) => s.top >= 2.6 && polyArea(s.poly) >= MIN_AREA_M2);
  for (const s of large) {
    const sign = ringArea(s.poly.o) < 0 ? -1 : 1;
    for (let i = 0; i < s.poly.o.length; i++) {
      let a = s.poly.o[i];
      let b = s.poly.o[(i + 1) % s.poly.o.length];
      if (sign < 0) [a, b] = [b, a];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < MIN_EDGE_M) continue;
      const nx = (b[1] - a[1]) / len;
      const nz = -(b[0] - a[0]) / len;
      const mx = (a[0] + b[0]) / 2;
      const mz = (a[1] + b[1]) / 2;
      const street = nearestBoulevard(mx, mz);
      if (street.d > FRONT_REACH_M || street.d < 12) continue;
      if ((nx * (street.x - mx) + nz * (street.z - mz)) / street.d < -0.15) continue;
      const key = `${Math.round(mx)},${Math.round(mz)}`;
      if (done.has(key)) continue;
      // another solid of the same set just outside (a tower inside its podium), or a building across the way
      if (large.some((o) => o !== s && inRing([mx + nx * 0.6, mz + nz * 0.6], o.poly.o))) continue;
      // tested wall by wall: a concave outline's own centre can lie outside it
      if (skip.some((r) => inRing([mx - nx * 0.6, mz - nz * 0.6], r))) continue;
      const inside = within(mx - nx * 0.6, mz - nz * 0.6);
      if (within(mx + nx * 3, mz + nz * 3).some((k) => !inside.includes(k))) continue;
      done.add(key);
      out.push({ a, b, nx, nz, top: s.top, plain: s.plain, id: s.id });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the bays

export interface Bay {
  cell: number;
  /** Index into STREET_SHOPS, or -1 for a bay with no board. */
  sign: number;
  /** Awning colour, or -1 for none. */
  awning: number;
}

/** A shop on a wall: which one, and how far along the wall its door is (0..1). */
export interface Placed {
  wall: Wall;
  /** Index into `shops`. */
  shop: number;
  t: number;
}

const wallLen = (w: Wall): number => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);

/**
 * Which wall each shop is on and where. A shop that shares its building goes to the nearest point of the nearest wall that is long enough; one that has it to
 * itself takes the middle of the wall that looks at the Boulevard best.
 */
export function placeShops(walls: readonly Wall[], shops: readonly StreetShop[] = STREET_SHOPS): Placed[] {
  const out: Placed[] = [];
  for (const [shop, s] of shops.entries()) {
    const own = walls.filter((w) => w.id === s.id);
    if (!own.length) continue;
    const longest = Math.max(...own.map(wallLen));
    let best: Placed | null = null;
    let bestScore = -Infinity;
    for (const wall of own) {
      const len = wallLen(wall);
      const mx = (wall.a[0] + wall.b[0]) / 2;
      const mz = (wall.a[1] + wall.b[1]) / 2;
      let t = 0.5;
      let score: number;
      if (s.at) {
        t = ((s.at[0] - wall.a[0]) * (wall.b[0] - wall.a[0]) + (s.at[1] - wall.a[1]) * (wall.b[1] - wall.a[1])) / (len * len);
        const edge = Math.min(0.5, BAY_M / len);
        t = Math.max(edge, Math.min(1 - edge, t));
        score = -Math.hypot(wall.a[0] + (wall.b[0] - wall.a[0]) * t - s.at[0], wall.a[1] + (wall.b[1] - wall.a[1]) * t - s.at[1]) - (len < BAY_M * 1.6 ? 30 : 0);
      } else {
        const street = nearestBoulevard(mx, mz);
        const facing = (wall.nx * (street.x - mx) + wall.nz * (street.z - mz)) / street.d;
        score = facing + 0.6 * Math.min(1, len / Math.min(longest, 20));
      }
      if (score > bestScore) {
        bestScore = score;
        best = { wall, shop, t };
      }
    }
    if (best) out.push(best);
  }
  return out;
}

/** What stands in each bay of a wall. `here` are the shops on it, `within` the ones in its building (their windows run round the corner, without a door). */
export function bays(wall: Wall, here: readonly Placed[] = [], within: readonly number[] = [], shops: readonly StreetShop[] = STREET_SHOPS): Bay[] {
  const n = Math.max(1, Math.round(wallLen(wall) / BAY_M));
  const seed = `${wall.id}@${Math.round(wall.a[0])},${Math.round(wall.a[1])}`;
  const out: Bay[] = [];
  const service = n >= 4 ? hash32(`door ${seed}`) % n : -1;
  const doorOf = (p: Placed): number => Math.min(n - 1, Math.floor(p.t * n));
  const first = hash32(`poster ${seed}`);
  // along a wall no two posters or windows next to each other are the same
  const poster = (k: number): number => POSTERS[(first + k) % POSTERS.length];
  const show = (look: StreetShop['look'], k: number): number => CELL[look] + ((first + k) % 2 ? OTHER_WINDOW : 0);
  for (let k = 0; k < n; k++) {
    const h = hash32(`${k} ${seed}`);
    if (here.length) {
      const near = here.reduce((p, q) => (Math.abs((k + 0.5) / n - q.t) < Math.abs((k + 0.5) / n - p.t) ? q : p));
      const shop = shops[near.shop];
      const far = Math.abs(k - doorOf(near));
      // three bays either side of its door are the shop's own; past that the wall is anybody's
      if (far <= 3) {
        const door = far === 0 && !!shop.catalog;
        out.push({ cell: door ? CELL.doors : shop.catalog ? show(shop.look, k) : CELL.lobby, sign: near.shop, awning: !door && far === 1 && near.shop % 3 === 0 ? near.shop % 4 : -1 });
        continue;
      }
    } else if (within.length && shops[within[0]].catalog) {
      out.push({ cell: h % 4 === 0 ? poster(k) : h % 3 === 0 ? CELL.panel : show(shops[within[0]].look, k), sign: -1, awning: -1 });
      continue;
    }
    if (wall.plain) out.push({ cell: k === service ? CELL.steel : h % 5 === 0 ? CELL.shutter : h % 3 === 0 ? poster(k) : CELL.grille, sign: -1, awning: -1 });
    else out.push({ cell: k === service ? CELL.steel : [BLINDS[0], BLINDS[1], CELL.lobby, CELL.panel, BLINDS[(h >>> 4) % 2], CELL.panel, poster(k)][h % 7], sign: -1, awning: -1 });
  }
  return out;
}

/** World (x, z) of the spot in front of a placed shop's door, `out` metres off its wall. */
export function doorSpot(p: Placed, out: number): [number, number] {
  const n = Math.max(1, Math.round(wallLen(p.wall) / BAY_M));
  const t = (Math.min(n - 1, Math.floor(p.t * n)) + 0.5) / n;
  const { a, b, nx, nz } = p.wall;
  return [a[0] + (b[0] - a[0]) * t + nx * out, a[1] + (b[1] - a[1]) * t + nz * out];
}

export interface FrontPart {
  pos: number[];
  nrm: number[];
  uv: number[];
  idx: number[];
}

const FRONT_H = frontHeight(STREET_SHOPS.length);
/** A rectangle of the picture in pixels, as texture coordinates [u0, v0, u1, v1] (v up), a pixel inside its edge. */
const uvRect = ([x, y, w, h]: readonly [number, number, number, number]): [number, number, number, number] => [(x + 1) / FRONT_W, 1 - (y + h - 1) / FRONT_H, (x + w - 1) / FRONT_W, 1 - (y + 1) / FRONT_H];

/** The fronts of `walls` as one indexed buffer, in district-local metres. */
export function frontPart(walls: readonly Wall[], origin: [number, number]): FrontPart {
  const out: FrontPart = { pos: [], nrm: [], uv: [], idx: [] };
  const quad = (p: [number, number, number][], n: [number, number, number], [u0, v0, u1, v1]: [number, number, number, number]): void => {
    const base = out.pos.length / 3;
    // p: right-bottom, left-bottom, left-top, right-top as seen from the street
    const uv = [[u1, v0], [u0, v0], [u0, v1], [u1, v1]];
    for (let i = 0; i < 4; i++) {
      out.pos.push(...p[i]);
      out.nrm.push(...n);
      out.uv.push(uv[i][0], uv[i][1]);
    }
    out.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };
  const placed = placeShops(walls);
  for (const w of walls) {
    const here = placed.filter((p) => p.wall === w);
    const row = bays(w, here, here.length ? [] : placed.filter((p) => p.wall.id === w.id).map((p) => p.shop));
    const k = Math.min(1, w.top / FULL_H);
    const dx = w.b[0] - w.a[0];
    const dz = w.b[1] - w.a[1];
    // a point `t` of the way along the wall, `off` metres out from it
    const at = (t: number, off: number, y: number): [number, number, number] => [w.a[0] + dx * t + w.nx * off - origin[0], y, w.a[1] + dz * t + w.nz * off - origin[1]];
    const n: [number, number, number] = [w.nx, 0, w.nz];
    const span = (t0: number, t1: number, y0: number, y1: number, off: number, uv: [number, number, number, number]): void => quad([at(t0, off, y0), at(t1, off, y0), at(t1, off, y1), at(t0, off, y1)], n, uv);
    for (let i = 0; i < row.length; i++) {
      const t0 = i / row.length;
      const t1 = (i + 1) / row.length;
      const inset = (t1 - t0) * 0.06;
      span(t0, t1, 0, BAY_H * k, OFF_M, uvRect(cellBox(row[i].cell)));
      if (row[i].awning >= 0) {
        const low = 2.85 * k;
        const high = 3.45 * k;
        quad([at(t0 + inset, 1.15, low), at(t1 - inset, 1.15, low), at(t1 - inset, OFF_M + 0.06, high), at(t0 + inset, OFF_M + 0.06, high)], [w.nx * 0.45, 0.89, w.nz * 0.45], uvRect(awningBox(row[i].awning)));
      }
    }
    // one board to a shop, over its door, as wide as the letters need and the wall allows
    for (const p of here) {
      const half = Math.min(4.4, wallLen(w) * 0.46) / 2 / wallLen(w);
      const t = Math.max(half, Math.min(1 - half, (Math.min(row.length - 1, Math.floor(p.t * row.length)) + 0.5) / row.length));
      span(t - half, t + half, 3.52 * k, 4.6 * k, OFF_M + 0.04, uvRect(signBox(p.shop)));
    }
  }
  return out;
}

// ---------------------------------------------------------------- the pictures

type Ctx = CanvasRenderingContext2D;
interface Pictures {
  map: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
}
/** Painted once and shared by every district (as buildingKit's pictures are). */
let shared: Pictures | null = null;

function* picturesOf(res: ResourceScope): Generator<string, Pictures, void> {
  if (shared) return shared;
  const sized = (c: HTMLCanvasElement, w: number): Ctx => {
    c.width = w;
    c.height = (FRONT_H * w) / FRONT_W;
    return c.getContext('2d') as Ctx;
  };
  const fresh = (w: number): Ctx => sized(document.createElement('canvas'), w);
  // the night picture is half size: it is only ever seen as glow
  const [map, glow] = [fresh(FRONT_W), fresh(FRONT_W / 2)];
  for (const _ of paintFronts(map, glow, STREET_SHOPS)) {
    paintNow(map);
    paintNow(glow);
    yield 'street front pictures'; // (a few windows or a dozen signs a step)
  }
  if (shared) return shared; // (another tile was at it too)
  const [day, night] = [map, glow].map((g) => {
    const t = res.shared(new THREE.CanvasTexture(g.canvas));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
  releaseAfterUpload(day, (c) => allAtOnce(paintFronts(sized(c, FRONT_W), fresh(FRONT_W / 2), STREET_SHOPS)), 'street fronts');
  releaseAfterUpload(night, (c) => allAtOnce(paintFronts(fresh(FRONT_W), sized(c, FRONT_W / 2), STREET_SHOPS)), 'street fronts lit');
  shared = { map: day, glow: night };
  return shared;
}

/** The mesh of a district's fronts and its material (which glows at night), or null when no wall faces the street. */
export function* frontMesh(part: FrontPart, res: ResourceScope): Generator<string, { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial } | null, void> {
  if (!part.idx.length) return null;
  const { map, glow } = yield* picturesOf(res);
  const material = res.material(new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.75, side: THREE.DoubleSide }));
  const g = res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(part.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(part.nrm), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(part.uv), 2));
  g.setIndex(part.idx);
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'real/front';
  mesh.receiveShadow = true;
  return { mesh, material };
}
