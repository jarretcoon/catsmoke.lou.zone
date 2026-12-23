// Street level on the true-size Strip: shop windows, doors, awnings and name boards on the walls that face the Boulevard, so there is no blank wall at eye
// height. One mesh per district, all pictures from one painted atlas. The names are the real shops (realShops.ts): each has its lit window, its board and
// a glass door where F opens what it sells. A wall with no known shop gets blinds, panels, posters and a steel door without a handle: nothing on it looks
// like a way in. No colliders are added (the fronts sit 14 cm off walls that are solid already).
import * as THREE from 'three';
import type { ResourceScope } from '../streaming/resources.ts';
import { hash32, inRing, polyArea, ringArea } from './buildingGen.ts';
import type { AreaPoly, Ring } from './buildingGen.ts';
import { STREET_SHOPS } from './realShops.ts';
import type { StreetShop } from './realShops.ts';

/** Las Vegas Boulevard's centre line, south to north, traced from the road data (x, z). */
export const BOULEVARD: [number, number][] = [
  [-7, 3700], [-13, 3400], [-18, 3100], [-18, 2800], [-20, 2350], [-23, 2050], [-25, 1600], [-24, 1450], [-26, 1150], [-27, 850], [-26, 550], [-23, 250], [-18, -50], [-15, -350], [5, -500], [45, -650], [104, -800],
  [186, -950], [264, -1100], [427, -1400], [587, -1700], [744, -2000], [903, -2300], [1062, -2600], [1219, -2900], [1379, -3200], [1460, -3350], [1519, -3449], [1571, -3578], [1665, -3706], [1792, -3961], [1880, -4140], [1990, -4370],
];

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

/** The nearest point of the Boulevard's centre line to (x, z), and how far it is. */
export function nearestBoulevard(x: number, z: number): { d: number; x: number; z: number } {
  let best = { d: Infinity, x: 0, z: 0 };
  for (let i = 0; i + 1 < BOULEVARD.length; i++) {
    const [ax, az] = BOULEVARD[i];
    const dx = BOULEVARD[i + 1][0] - ax;
    const dz = BOULEVARD[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, x: px, z: pz };
  }
  return best;
}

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

/** Atlas cells: 0..3 are lit shop windows and 4 their open door; the rest are for walls with no shop. */
export const CELL = { display: 0, cafe: 1, gifts: 2, fashion: 3, doors: 4, shutter: 5, poster: 6, grille: 7, blinds: 8, steel: 9, lobby: 10, panel: 11 } as const;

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
  for (let k = 0; k < n; k++) {
    const h = hash32(`${k} ${seed}`);
    if (here.length) {
      const near = here.reduce((p, q) => (Math.abs((k + 0.5) / n - q.t) < Math.abs((k + 0.5) / n - p.t) ? q : p));
      const shop = shops[near.shop];
      const far = Math.abs(k - doorOf(near));
      // three bays either side of its door are the shop's own; past that the wall is anybody's
      if (far <= 3) {
        const door = far === 0 && !!shop.catalog;
        out.push({ cell: door ? CELL.doors : shop.catalog ? CELL[shop.look] : CELL.lobby, sign: near.shop, awning: !door && far === 1 && near.shop % 3 === 0 ? near.shop % 4 : -1 });
        continue;
      }
    } else if (within.length && shops[within[0]].catalog) {
      out.push({ cell: h % 4 === 0 ? CELL.poster : h % 3 === 0 ? CELL.panel : CELL[shops[within[0]].look], sign: -1, awning: -1 });
      continue;
    }
    if (wall.plain) out.push({ cell: k === service ? CELL.steel : h % 5 === 0 ? CELL.shutter : h % 3 === 0 ? CELL.poster : CELL.grille, sign: -1, awning: -1 });
    else out.push({ cell: k === service ? CELL.steel : [CELL.blinds, CELL.blinds, CELL.lobby, CELL.panel, CELL.blinds, CELL.panel, CELL.poster][h % 7], sign: -1, awning: -1 });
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

const ATLAS = 1024;
const AWNING_Y = 768;
const SIGN_Y = 832;
const ATLAS_H = SIGN_Y + Math.ceil(STREET_SHOPS.length / 4) * 64;
/** A rectangle of the atlas in pixels, as texture coordinates [u0, v0, u1, v1] (v up). */
const uvRect = (x: number, y: number, w: number, h: number): [number, number, number, number] => [(x + 1) / ATLAS, 1 - (y + h - 1) / ATLAS_H, (x + w - 1) / ATLAS, 1 - (y + 1) / ATLAS_H];
const bayUv = (cell: number): [number, number, number, number] => uvRect((cell % 4) * 256, Math.floor(cell / 4) * 256, 256, 256);
const signUv = (i: number): [number, number, number, number] => uvRect((i % 4) * 256, SIGN_Y + Math.floor(i / 4) * 64, 256, 64);
const awningUv = (i: number): [number, number, number, number] => uvRect(i * 256, AWNING_Y, 256, 64);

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
      span(t0, t1, 0, BAY_H * k, OFF_M, bayUv(row[i].cell));
      if (row[i].awning >= 0) {
        const low = 2.85 * k;
        const high = 3.45 * k;
        quad([at(t0 + inset, 1.15, low), at(t1 - inset, 1.15, low), at(t1 - inset, OFF_M + 0.06, high), at(t0 + inset, OFF_M + 0.06, high)], [w.nx * 0.45, 0.89, w.nz * 0.45], awningUv(row[i].awning));
      }
    }
    // one board to a shop, over its door, as wide as the letters need and the wall allows
    for (const p of here) {
      const half = Math.min(4.4, wallLen(w) * 0.46) / 2 / wallLen(w);
      const t = Math.max(half, Math.min(1 - half, (Math.min(row.length - 1, Math.floor(p.t * row.length)) + 0.5) / row.length));
      span(t - half, t + half, 3.52 * k, 4.6 * k, OFF_M + 0.04, signUv(p.shop));
    }
  }
  return out;
}

// ---------------------------------------------------------------- the pictures

type Ctx = CanvasRenderingContext2D;

function paint(map: Ctx, glow: Ctx): void {
  map.fillStyle = '#777';
  map.fillRect(0, 0, ATLAS, ATLAS_H);
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, ATLAS, ATLAS_H);
  const both = (color: string, light: string | null, x: number, y: number, w: number, h: number): void => {
    map.fillStyle = color;
    map.fillRect(x, y, w, h);
    glow.fillStyle = light ?? '#000';
    glow.fillRect(x, y, w, h);
  };
  const noise = (i: number): number => (hash32(`atlas ${i}`) % 1000) / 1000;
  // a lit window bay: stone surround, a sill, two panes, and what is on show
  const window = (x: number, y: number, inside: string, lamp: string): void => {
    both('#c9bfae', null, x, y, 256, 256);
    both('#2c3036', null, x + 12, y + 30, 232, 196);
    both(inside, lamp, x + 18, y + 36, 220, 184);
    both('#1d2024', null, x + 125, y + 36, 6, 184);
    both('#6d6459', null, x, y + 226, 256, 30);
    both('#e4dccd', null, x, y, 256, 14);
  };
  // display: shelves with bright goods
  window(0, 0, '#59636e', '#6d5c3c');
  for (let s = 0; s < 3; s++) {
    both('#d8d2c4', '#4a4030', 22, 90 + s * 48, 212, 5);
    for (let i = 0; i < 12; i++) both(['#c8453c', '#3f7fb5', '#e0b23f', '#4f9a68'][(i + s) % 4], '#6a5838', 28 + i * 17, 68 + s * 48 + Math.floor(noise(s * 20 + i) * 8), 11, 22 - Math.floor(noise(s * 20 + i) * 8));
  }
  // cafe: menu boards over a counter
  window(256, 0, '#7a5a41', '#8a6a3a');
  for (let i = 0; i < 3; i++) {
    both('#2a211c', null, 286 + i * 68, 52, 58, 44);
    for (let r = 0; r < 4; r++) both('#efe3c2', '#b9a477', 292 + i * 68, 60 + r * 9, 30 + Math.floor(noise(i * 9 + r) * 16), 3);
  }
  both('#4a3326', null, 274, 156, 220, 64);
  for (let i = 0; i < 5; i++) both('#e9d9b0', '#a88d52', 290 + i * 40, 128, 22, 28);
  // gifts: racks of shirts
  window(512, 0, '#6b7482', '#70664c');
  for (let i = 0; i < 6; i++) {
    const c = ['#d9534a', '#f2f0ea', '#3c6fa8', '#222428', '#e3a53a', '#7ba05b'][i];
    both(c, '#5a4c34', 538 + i * 33, 76, 26, 52);
    both(c, '#5a4c34', 531 + i * 33, 76, 40, 14);
    both(c, '#4a3f2c', 540 + i * 33, 148, 22, 60);
  }
  // fashion: two mannequins in a bright room
  window(768, 0, '#d9d4cb', '#a89877');
  for (const [mx, c] of [[830, '#1f2126'], [950, '#a33a4e']] as const) {
    both('#8d8577', '#4a4436', mx - 2, 90, 16, 18);
    both(c, '#2a2622', mx - 14, 108, 40, 62);
    both('#8d8577', '#4a4436', mx - 4, 170, 6, 46);
    both('#8d8577', '#4a4436', mx + 10, 170, 6, 46);
  }
  // a shop's glass doors in a metal frame, the lit room behind them, an OPEN card
  both('#c9bfae', null, 0, 256, 256, 256);
  both('#3a3d42', null, 30, 286, 196, 226);
  for (const x of [38, 132]) {
    both('#5d6a72', '#9a7c4a', x, 294, 86, 218);
    both('#8a7458', '#7a5f34', x, 440, 86, 72);
    both('#e0c07a', '#c8a25a', x + 12, 330, 62, 8);
    both('#e4e8ea', '#4a463c', x === 38 ? x + 72 : x + 6, 380, 7, 74);
  }
  both('#8f9499', null, 125, 294, 6, 218);
  both('#e4dccd', null, 0, 256, 256, 14);
  both('#0f6a3a', null, 48, 316, 66, 30);
  for (const [ctx, color] of [[map, '#ffffff'], [glow, '#8affb0']] as const) {
    ctx.fillStyle = color;
    ctx.font = 'bold 21px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OPEN', 81, 332);
  }
  // roller shutter, pulled down
  both('#b4ab9b', null, 256, 256, 256, 256);
  both('#80858a', null, 272, 282, 224, 230);
  for (let r = 0; r < 19; r++) both('#5f6468', null, 272, 290 + r * 12, 224, 3);
  both('#44484c', null, 272, 282, 224, 10);
  both('#c9a53a', null, 372, 486, 24, 12);
  // a pier with a framed poster
  both('#b9ae9c', null, 512, 256, 256, 256);
  for (let r = 0; r < 4; r++) both('#9d9383', null, 512, 320 + r * 64, 256, 3);
  both('#26272b', null, 576, 296, 128, 172);
  both('#7b2f6b', '#4b1c42', 584, 304, 112, 156);
  both('#f0b93a', '#8a6a20', 596, 322, 88, 26);
  both('#f2ece0', '#57544e', 604, 420, 72, 8);
  both('#f2ece0', '#57544e', 616, 436, 48, 6);
  // a louvred grille over a plain base
  both('#a9a398', null, 768, 256, 256, 256);
  both('#4a4c4f', null, 788, 292, 216, 150);
  for (let r = 0; r < 9; r++) both('#8b8e90', null, 788, 298 + r * 16, 216, 6);
  both('#8d877c', null, 768, 470, 256, 42);
  // an office window with its blinds down
  both('#beb4a4', null, 0, 512, 256, 256);
  both('#4a4d52', null, 24, 556, 208, 140);
  both('#8d9296', '#2c2a24', 32, 564, 192, 124);
  for (let r = 0; r < 15; r++) both('#70757a', '#1c1b18', 32, 570 + r * 8, 192, 3);
  both('#4a4d52', null, 125, 556, 6, 140);
  both('#8a8174', null, 0, 742, 256, 26);
  both('#d8d0c2', null, 14, 700, 228, 8);
  // a flush steel door with a kick plate, no handle on this side
  both('#b8ae9d', null, 256, 512, 256, 256);
  both('#5c6166', null, 330, 572, 108, 196);
  both('#74797e', null, 338, 580, 92, 188);
  both('#8f9499', null, 338, 736, 92, 28);
  both('#5c6166', null, 338, 660, 92, 2);
  both('#d8b860', '#8a7440', 372, 548, 24, 12);
  both('#8a8174', null, 256, 742, 74, 26);
  both('#8a8174', null, 438, 742, 74, 26);
  // a lobby's tall glass behind sheer curtains
  both('#c4baa9', null, 512, 512, 256, 256);
  both('#2c3036', null, 524, 534, 232, 212);
  both('#8c8474', '#6a5836', 532, 542, 216, 196);
  for (let i = 0; i < 18; i++) both(i % 2 ? '#a59c8a' : '#948b7a', i % 2 ? '#7a663e' : '#5c4c2e', 532 + i * 12, 542, 12, 196);
  for (const x of [600, 672]) both('#2c3036', null, x, 542, 6, 196);
  // stone panels
  both('#b9ae9c', null, 768, 512, 256, 256);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
    const v = 176 + Math.floor(noise(300 + r * 2 + c) * 22);
    both(`rgb(${v},${v - 11},${v - 28})`, null, 768 + c * 128 + 2, 512 + r * 64 + 2, 124, 60);
  }
  // name boards
  for (const [i, shop] of STREET_SHOPS.entries()) {
    const [ground, ink] = shop.colors;
    const x = (i % 4) * 256;
    const y = SIGN_Y + Math.floor(i / 4) * 64;
    // a pale board is lit from inside, a dark one only by its letters
    const pale = parseInt(ground.slice(1, 3), 16) + parseInt(ground.slice(3, 5), 16) + parseInt(ground.slice(5, 7), 16) > 560;
    both(ground, pale ? '#8a857a' : null, x, y, 256, 64);
    both(ink, null, x + 4, y + 57, 248, 3);
    for (const ctx of [map, glow]) {
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 38px Arial, Helvetica, sans-serif';
      ctx.fillText(shop.name, x + 128, y + 31, 236);
    }
  }
  // awnings: broad stripes with a darker hem
  const cloth = [['#a8322c', '#f1e6d2'], ['#1f5f8b', '#e9eef2'], ['#2f6b4a', '#eae6cf'], ['#2b2b30', '#c9a24a']];
  for (let i = 0; i < 4; i++) {
    for (let s = 0; s < 8; s++) both(cloth[i][s % 2], null, i * 256 + s * 32, AWNING_Y, 32, 64);
    both(cloth[i][0], null, i * 256, AWNING_Y + 52, 256, 12);
  }
}

interface Pictures {
  map: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
}
/** Painted once and shared by every district (as buildingKit's pictures are). */
let shared: Pictures | null = null;

function atlasOf(res: ResourceScope): Pictures {
  if (shared) return shared;
  // the night picture is half size: it is only ever seen as glow
  const canvases = [ATLAS, ATLAS / 2].map((size) => Object.assign(document.createElement('canvas'), { width: size, height: (ATLAS_H * size) / ATLAS }));
  const [map, glow] = canvases.map((c) => c.getContext('2d') as Ctx);
  glow.scale(0.5, 0.5);
  paint(map, glow);
  const [day, night] = canvases.map((c) => {
    const t = res.shared(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
  shared = { map: day, glow: night };
  return shared;
}

/** The mesh of a district's fronts and its material (which glows at night), or null when no wall faces the street. */
export function frontMesh(part: FrontPart, res: ResourceScope): { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial } | null {
  if (!part.idx.length) return null;
  const { map, glow } = atlasOf(res);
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
