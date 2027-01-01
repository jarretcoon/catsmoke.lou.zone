// The Clark County Government Center (C. W. Fentress, 1995): red sandstone laid in split courses. The rotunda with its fin and beam, the offices that bend
// round behind it on tall columns, the pyramid with rows of slanting skylights, and the round lawn inside a ring of roofed walks, with the stage in its
// middle. Round them the desert: red gravel, boulders, agaves. Where everything stands: heroCountyPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import '../world/downtownCatalogs.ts';
import { Clad, cladding } from './bentSkin.ts';
import type { RGB } from './bentSkin.ts';
import { boards, gravel, hang, inside, patch, scrub, tuft, way, wob } from './downtownKit.ts';
import { Faces, outward, PAVED_Y, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { Pile } from './heroNynyKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import * as C from './heroCountyPlan.ts';
import type { Block } from './heroCountyPlan.ts';
import { clearing } from './laneClear.ts';
import { fill, SANS, SERIF, shop, type } from './placeKit.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { lampGround } from '../world/groundGlow.ts';

const O = { x: 1675, z: -5650 };
const [X, Z] = [(x: number): number => x - O.x, (z: number): number => z - O.z];
const AMBER = new THREE.Color(0xffc27a);

// ---------------------------------------------------------------- stone

/** Lamps at the feet of the walls: amber, strongest on the rotunda, and again on the storeys above the columns. */
function floodlight(p: V, n: V): RGB {
  const [x, y, z] = p;
  let k = 0.08 + 0.62 * Math.exp(-y / 5);
  if (Math.hypot(x - C.ROTUNDA.at[0], z - C.ROTUNDA.at[1]) < 13) k = 0.3 + 0.62 * Math.exp(-y / 14);
  else if (y > 17.9 && x > 1713 && x < 1745) k = 0.12 + 0.5 * Math.exp(-(y - 18) / 5);
  if (n[1] > 0.7) k *= 0.3;
  if (n[1] < -0.7) k *= 1.3;
  return [k, k * 0.74, k * 0.46];
}

/** Split sandstone: thin courses of long stones, every one a little redder or browner than the next. Eight metres by eight. */
function splitStone(b: DistrictBuilder): THREE.Texture {
  const t = picture(b, 512, 512, (g) => {
    fill(g, '#7d5242', 0, 0, 512, 512);
    let j = 0;
    for (let y = 0; y < 512; j++) {
      const h = Math.min(512 - y, 6 + Math.floor(wob(j, 1) * 4) * 2);
      const n = 4 + Math.floor(wob(j, 2) * 4);
      let x = -wob(j, 3) * 90;
      for (let i = 0; x < 512; i++) {
        const w = 512 / n * (0.55 + wob(i, j) * 0.9);
        const k = wob(i + 7, j + 3) * 44 - 22;
        const c = `rgb(${168 + k},${119 + k * 0.85},${97 + k * 0.75})`;
        fill(g, c, x + 0.7, y + 0.8, w - 1.4, h - 1.6);
        fill(g, 'rgba(255,214,180,0.2)', x + 0.7, y + 0.8, w - 1.4, 1);
        if (x + w > 512) fill(g, c, x + 0.7 - 512, y + 0.8, w - 1.4, h - 1.6);
        x += w;
      }
      y += h;
    }
  });
  t.repeat.set(1 / 8, 1 / 8);
  return t;
}

/** Smooth slabs, four feet by two, laid like bricks: the pyramid and the wall of the ring. */
function slabs(b: DistrictBuilder): THREE.Texture {
  const t = picture(b, 512, 512, (g) => {
    fill(g, '#b07f68', 0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) {
      const k = wob(i % 8, j) * 34 - 17;
      fill(g, `rgb(${208 + k},${156 + k * 0.9},${132 + k * 0.8})`, i * 64 - (j % 2) * 32 + 0.6, j * 32 + 0.6, 62.8, 30.8);
      if (wob(i % 8, j + 5) > 0.7) fill(g, 'rgba(255,225,200,0.12)', i * 64 - (j % 2) * 32 + 6, j * 32 + 8 + (i % 3) * 5, 48, 5);
    }
  });
  t.repeat.set(1 / 9.6, 1 / 9.6);
  return t;
}

/** Panes of four looks side by side: dark, dark, lit, half lit, each with its deep stone edge. */
function panes(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx): void => {
    for (let i = 0; i < 4; i++) {
      const x = i * 32;
      const on = i > 1;
      fill(g, dark ? '#1c0f0a' : '#5a3022', x, 0, 32, 32);
      const wash = g.createLinearGradient(0, 4, 0, 32);
      wash.addColorStop(0, dark ? (on ? '#ffe7a8' : '#10131c') : '#6d7690');
      wash.addColorStop(1, dark ? (on ? '#c78a3c' : '#0a0c12') : '#2a2f40');
      g.fillStyle = wash;
      g.fillRect(x + 3, 5, 27, 27);
      if (dark && i === 3) fill(g, '#5e4424', x + 3, 5, 27, 11);
      fill(g, dark ? '#120b08' : '#3a2620', x + 15.5, 5, 1.6, 27);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, 128, 32, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.22, metalness: 0.3 }, 0, 0.75);
}

const ALL: readonly Block[] = Object.values(C.BLOCKS);
/** Whether a place on a wall is behind another block. */
const covered = (x: number, z: number, y: number, own: Block): boolean =>
  ALL.some((o) => o !== own && o.y0 <= y - 1 && o.y1 > y + 0.6 && inside(o.ring, x, z)) || (y < C.ROTUNDA.top && Math.hypot(x - C.ROTUNDA.at[0], z - C.ROTUNDA.at[1]) < C.ROTUNDA.r + 0.4);

/** Square windows in a row on every storey of a block, but for its corners and where another block stands before them. */
function windowsOf(f: Faces, block: Block, from: number, seed: number): void {
  const r = outward(block.ring);
  const n = r.length;
  const turn = (i: number): number => {
    const [a, c, e] = [r[(i + n - 1) % n], r[i], r[(i + 1) % n]];
    const d = Math.atan2(e[1] - c[1], e[0] - c[0]) - Math.atan2(c[1] - a[1], c[0] - a[0]);
    return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
  };
  // stretches between real corners, each with windows at one even distance
  const start = Math.max(0, r.findIndex((_, i) => turn(i) > 0.5));
  let line: P[] = [r[start]];
  const lay = (): void => {
    const runs = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
    const long = runs.reduce((s, v) => s + v, 0);
    const count = Math.floor((long - 1.6) / 3.7);
    if (count < 1) return;
    const pitch = (long - 1.6) / count;
    for (let k = 0; k < count; k++) {
      let s = 0.8 + pitch * (k + 0.5);
      let i = 0;
      while (i < runs.length - 1 && s > runs[i]) s -= runs[i++];
      const [p, q] = [line[i], line[i + 1]];
      const [ux, uz] = [(q[0] - p[0]) / runs[i], (q[1] - p[1]) / runs[i]];
      const [x, z] = [p[0] + ux * s, p[1] + uz * s];
      for (let y = from; y + 4 < block.y1 + 0.1; y += 5) {
        if (covered(x - uz * 0.9, z + ux * 0.9, y + 2.4, block)) continue;
        const e = (d: number, h: number): V => [x + ux * d - uz * 0.05, y + h, z + uz * d + ux * 0.05];
        const look = Math.floor(wob(k + seed, Math.round(y) + i * 3) * 4) % 4;
        f.quad(e(-0.95, 1.5), e(0.95, 1.5), e(0.95, 3.4), e(-0.95, 3.4), look / 4, (look + 1) / 4, 0, 1);
      }
    }
  };
  for (let i = 1; i <= n; i++) {
    const k = (start + i) % n;
    line.push(r[k]);
    if (turn(k) > 0.5 || i === n) {
      lay();
      line = [r[k]];
    }
  }
}

const circle = ([x, z]: P, r: number, n = 40): P[] => Array.from({ length: n }, (_, i): P => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);

function* offices(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [split, glass] = [new Clad(O, floodlight), new Faces(O)];
  const B = C.BLOCKS;
  for (const [i, [name, m]] of Object.entries(B).entries()) {
    const block: Block = m;
    split.hue = i % 3 ? [1, 1, 1] : [0.94, 0.94, 0.95];
    split.block(block.ring, block.y0, block.y1, { cell: 5, under: block.y0 > 0 && name !== 'penthouse' && name !== 'northTop', lid: 0.92 });
    // a parapet: the roof lies behind a rim that is seen from the higher floors and the footbridges
    if (name !== 'link') windowsOf(glass, block, block.y0 === 4 ? 5 : name === 'curve' ? 20 : block.y0, i * 11);
    if (i % 5 === 4) yield 'blocks';
  }
  split.hue = [1, 1, 1];
  // the rotunda, a little wider at its foot, and small windows here and there
  const T = C.ROTUNDA;
  split.block(circle(T.at, T.r + 0.5), 0, T.top, { cell: 3.2, top: circle(T.at, T.r - 0.2), lid: false });
  for (const [a, y, s] of [[3.0, 27, 0.5], [2.62, 24.4, 0.5], [3.5, 22, 0.45], [2.3, 27.4, 0.5], [3.9, 27, 0.5], [2.75, 18.4, 0.45], [4.3, 24, 0.5], [2.1, 21, 0.45], [4.7, 27, 0.5], [3.36, 25.4, 0.4]] as const) {
    const r = T.r + 0.46 - (0.7 * y) / T.top;
    const e = (d: number, h: number): V => [T.at[0] + Math.cos(a - d / r) * r, y + h, T.at[1] + Math.sin(a - d / r) * r];
    // (from outside, the left of a round wall is the way against the clock)
    glass.quad(e(s, -s), e(-s, -s), e(-s, s), e(s, s), 0.5 * (Math.round(y) % 2), 0.5 * (Math.round(y) % 2) + 0.25, 0, 1);
  }
  // inside its rim: the roof of glass
  const inner = circle(T.at, T.r - 1.4);
  split.block(circle(T.at, T.r - 0.2), T.top - 0.02, T.top, { cell: 6 });
  const dome = new Faces(O);
  inner.slice(0, 40).forEach((p, i) => {
    const q = inner[(i + 1) % 40];
    dome.tri([q[0], T.top + 0.1, q[1]], [p[0], T.top + 0.1, p[1]], [T.at[0], T.top + 1.5, T.at[1]], [0, 0], [1, 0], [0.5, 1]);
  });
  yield 'rotunda';

  // the fin on its south side, and the beam that lies through it across the drum
  const [ux, uz] = [0.55, -0.835]; // the way the beam runs, up toward the south-west
  const fin: P = [1718.6, -5647.4];
  const e = (s: number, d: number): P => [fin[0] - ux * s - uz * d, fin[1] - uz * s + ux * d];
  split.block([e(-2.6, -0.45), e(2.2, -0.45), e(2.2, 0.45), e(-2.6, 0.45)], 24, 40.4, { cell: 4, top: [e(-0.7, -0.45), e(2.2, -0.45), e(2.2, 0.45), e(-0.7, 0.45)] });
  const beam = new Pile();
  const at = (s: number, y: number): THREE.Vector3 => new THREE.Vector3(X(fin[0] - ux * s), y, Z(fin[1] - uz * s));
  beam.bar(at(-13, 33.2), at(9.5, 42.6), 0.42, 4);
  // white hoods along the rim on the other side
  for (let i = 0; i < 7; i++) {
    const a = 3.75 + i * 0.13;
    beam.add(new THREE.BoxGeometry(1.7, 0.2, 0.9), X(T.at[0] + Math.cos(a) * (T.r + 0.5)), T.top - 0.5 - (i % 2) * 0.1, Z(T.at[1] + Math.sin(a) * (T.r + 0.5)), 0, -a, 0.16);
  }
  tint(b, beam, 0xb9a48e);
  // columns under the curve of offices
  for (const [list, foot] of [[C.COLUMNS, 5], [C.COLUMNS_SOUTH, 0]] as const) for (const [x, z] of list) {
    split.block(circle([x, z], 0.85, 8), foot, 18, { cell: 6.6, lid: false });
    if (!foot) b.collider(X(x) - 0.8, X(x) + 0.8, Z(z) - 0.8, Z(z) + 0.8, 0, 8, true);
    glow.point(X(x) - 1, foot + 0.4, Z(z), AMBER);
  }
  split.mesh(b, cladding(b, { map: splitStone(b), roughness: 0.95 }, 0.85));
  glass.mesh(b, panes(b), false);
  yield 'fin and columns';

  // purple glass in dark bars, from the floor to the third storey
  const purple = new Faces(O);
  purple.band(C.WINDOW, 0, 14.6, 6.4, 7.3);
  const grid = (dark: boolean) => (g: Ctx): void => {
    const wash = g.createLinearGradient(0, 0, 128, 128);
    wash.addColorStop(0, dark ? '#c9a4ff' : '#8a7fc0');
    wash.addColorStop(1, dark ? '#7a4cc8' : '#4a4380');
    g.fillStyle = wash;
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (wob(i, j) > 0.6) fill(g, dark ? 'rgba(255,220,170,0.4)' : 'rgba(220,214,255,0.25)', i * 32, j * 32, 32, 32);
    for (let i = 0; i < 4; i++) {
      fill(g, dark ? '#1c1428' : '#28222e', i * 32, 0, 3, 128);
      fill(g, dark ? '#1c1428' : '#28222e', 0, i * 32, 128, 3);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, 128, 128, grid(d), true));
  const pm = lit(b, { map: day, emissiveMap: night, roughness: 0.12, metalness: 0.4 }, 0, 0.7);
  purple.mesh(b, pm, true);
  dome.mesh(b, pm, false);
  const capping = new Faces(O);
  capping.deck([...C.WINDOW, [1716, -5658]], 14.6, 4);
  tint(b, capping, 0x8d5a44);
  for (const m of ALL) if (m.y0 < 5) clearSolid(b, m.ring, O, m.y0, m.y1, [], 4);
  clearSolid(b, circle(T.at, T.r, 24), O, 0, T.top, [], 2.4);
  clearSolid(b, [...C.WINDOW, [1716, -5658]], O, 0, 14, [], 1.2);
  b.building(X(1735), Z(-5640), 60, 100, '#a8654a', 'Clark County Government Center');
  yield 'glass';
}

// ---------------------------------------------------------------- the pyramid, the wall of the ring, the walks

function* pyramid(b: DistrictBuilder, glow: Glow): Generator<string> {
  const smooth = new Clad(O, (p, n) => {
    const k = n[1] > 0.95 ? 0.06 : 0.1 + 0.5 * Math.exp(-p[1] / 4.2);
    return [k, k * 0.72, k * 0.5];
  });
  const Q = C.PYRAMID;
  const tip: V = [Q.at[0], Q.tall, Q.at[1]];
  /** One side of it, in strips up to the point so that the light at its foot can fall off. */
  const side = (p: P, q: P): void => {
    for (let k = 0; k < 6; k++) {
      const lift = (o: P, t: number): V => [o[0] + (tip[0] - o[0]) * t, tip[1] * t, o[1] + (tip[2] - o[1]) * t];
      const [t0, t1] = [k / 6, Math.min(0.999, (k + 1) / 6)];
      smooth.flat(lift(p, t0), lift(q, t0), lift(q, t1), lift(p, t1));
    }
  };
  side(Q.w, Q.s); // (seen from outside, left to right: walking with the point on the left hand)
  side(Q.n, Q.w);
  side(Q.e, Q.n);
  // the south-east side: the same slope, but for the way in cut out of it
  const [sx, sz] = [Q.e[0] - Q.s[0], Q.e[1] - Q.s[1]];
  const sl = Math.hypot(sx, sz);
  const off = (p: P): number => ((p[0] - Q.s[0]) * sz - (p[1] - Q.s[1]) * sx) / sl;
  const slope = (p: P): number => (Q.tall * off(p)) / off(Q.at);
  const edge = [Q.s, ...Q.cut, Q.e];
  for (let i = 1; i < edge.length; i++) {
    const [p, q] = [edge[i - 1], edge[i]];
    const [a, c]: [V, V] = [[p[0], slope(p), p[1]], [q[0], slope(q), q[1]]];
    smooth.flat(a, c, [tip[0] + (c[0] - tip[0]) * 0.001, tip[1], tip[2] + (c[2] - tip[2]) * 0.001], [tip[0] + (a[0] - tip[0]) * 0.001, tip[1], tip[2] + (a[2] - tip[2]) * 0.001]);
    // the upright walls of the cut
    smooth.flat([p[0], 0, p[1]], [q[0], 0, q[1]], c, a, 0.9);
  }
  yield 'pyramid';

  // skylights: slanting strips of dark glass, a fan of them under the point and rows halfway up the two sides on the streets
  const glass = new Faces(O);
  const rim = new Faces(O);
  const on = (p: P, q: P, s: number, t: number, out: number): V => {
    // on a side whose foot runs from p to q: `s` along it (0..1 at the foot, straight up the slope), `t` up toward the point
    const foot: P = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
    const mid: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return [foot[0] + (tip[0] - mid[0]) * t, tip[1] * t + out, foot[1] + (tip[2] - mid[1]) * t];
  };
  const strip = (p: P, q: P, s: number, wide: number, t0: number, t1: number, lean: number): void => {
    for (const [f, w, up, g] of [[rim, wide * 0.72, 0.05, 0.012], [glass, wide * 0.5, 0.075, 0]] as const) {
      f.quad(on(p, q, s - w, t0 - g, up), on(p, q, s + w, t0 - g, up), on(p, q, s + lean + w, t1 + g, up), on(p, q, s + lean - w, t1 + g, up), 0.5, 0.75, 0.1, 0.8);
    }
  };
  for (const [p, q, rows] of [[Q.w, Q.s, true], [Q.n, Q.w, true], [Q.e, Q.n, false], [Q.s, Q.e, false]] as const) {
    for (let i = 0; i < 9; i++) strip(p, q, 0.5 + (i - 4) * 0.0185, 0.0105, 0.8, 0.945 - Math.abs(i - 4) * 0.0285, 0);
    if (rows) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) strip(p, q, 0.5 + s * (0.035 + i * 0.0245), 0.0125, 0.4 + (s > 0 ? i * 0.004 : 0), 0.51 - (s > 0 ? 0 : i * 0.003), s * 0.006 * i * 0.5);
  }
  tint(b, rim, 0xd9d0c0);
  glass.mesh(b, panes(b), false);

  // the wall of the ring, the store behind the stage, the wall beside the walk, the sign
  smooth.hue = [0.92, 0.86, 0.84];
  smooth.block(C.RINGWALL, 0, 5, { cell: 2.5 });
  smooth.block(C.STORE, 0, 4.6, { cell: 2.3 });
  const bar = ([p, q]: readonly [P, P], half: number): P[] => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nx, nz] = [(-(q[1] - p[1]) / l) * half, ((q[0] - p[0]) / l) * half];
    return [[p[0] - nx, p[1] - nz], [q[0] - nx, q[1] - nz], [q[0] + nx, q[1] + nz], [p[0] + nx, p[1] + nz]];
  };
  smooth.block(bar(C.AXIS, 0.35), 0, 3.2, { cell: 2.4 });
  smooth.block(bar(C.SIGN, 0.4), 0, 2.3, { cell: 1.6 });
  yield 'walls';

  // the hall of teeth: its roof rises toward the ring, and out of it stand sixteen skylights
  const hall = outward(C.HALL);
  const rise = ([x, z]: P): number => 4.7 + Math.max(0, (x - 1693.3) * 0.829 + (z + 5609.6) * 0.559) * 0.085;
  hall.forEach((p, i) => {
    const q = hall[(i + 1) % hall.length];
    smooth.flat([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], rise(q), q[1]], [p[0], rise(p), p[1]]);
  });
  const red = new Faces(O);
  for (const t of THREE.ShapeUtils.triangulateShape(hall.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
    const [a, c, d] = t.map((i): V => [hall[i][0], rise(hall[i]), hall[i][1]]);
    const up = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]) > 0;
    red.tri(a, up ? c : d, up ? d : c);
  }
  const teeth = new Faces(O);
  for (const [a, tipOf, c] of C.TEETH) {
    const lift = (p: P, h: number): V => [p[0], rise(p) + h, p[1]];
    const [a1, c1, t] = [lift(a, 2.3), lift(c, 2.3), lift(tipOf, 0.05)];
    for (const [i, j, k] of [[lift(a, 0), a1, t], [c1, lift(c, 0), t]] as const) { // both long sides, seen from either side
      teeth.tri(i, j, k, [0.5, 0.1], [0.5, 0.9], [0.7, 0.1]);
      teeth.tri(j, i, k, [0.5, 0.9], [0.5, 0.1], [0.7, 0.1]);
    }
    teeth.quad(lift(a, 0), lift(c, 0), c1, a1, 0.5, 0.72, 0.1, 0.8);
    teeth.quad(lift(c, 0), lift(a, 0), a1, c1, 0.5, 0.72, 0.1, 0.8);
    red.tri(a1, c1, t);
    red.tri(c1, a1, t);
  }
  teeth.mesh(b, panes(b), true);
  tint(b, red, 0xa25540);
  yield 'hall of skylights';

  // the roofed walks: two curved beams of stone on square posts, slats of dark metal between them
  const [beams, slats] = [new Clad(O, (p, n) => { const k = n[1] < -0.5 ? 0.75 : 0.34; return [k, k * 0.76, k * 0.5]; }), new Pile()];
  const { r0, r1, top, deep } = C.WALK;
  for (const [a, c] of C.WALKS) {
    const [p, q] = C.span(a, c);
    const n = Math.max(3, Math.round((Math.abs(q - p) * r1) / 4));
    for (const [near, far] of [[r0, r0 + 1.15], [r1 - 1.15, r1]] as const) {
      const ring = [...Array.from({ length: n + 1 }, (_, i) => C.on(near, p + ((q - p) * i) / n)), ...Array.from({ length: n + 1 }, (_, i) => C.on(far, q + ((p - q) * i) / n))];
      beams.block(ring, top - deep, top, { cell: 5, under: true });
    }
    for (const t of [p, q]) {
      const s = Math.sign(q - p) * (t === p ? 1 : -1) * 0.02;
      beams.block([C.on(r0 + 1.1, t), C.on(r1 - 1.1, t), C.on(r1 - 1.1, t + s), C.on(r0 + 1.1, t + s)], top - deep, top, { cell: 5, under: true });
    }
    const m = Math.round((Math.abs(q - p) * r1) / 1.5);
    for (let i = 1; i < m; i++) {
      const [e, d] = [C.on(r0 + 1.1, p + ((q - p) * i) / m), C.on(r1 - 1.1, p + ((q - p) * i) / m)];
      slats.bar(new THREE.Vector3(X(e[0]), top - 0.42, Z(e[1])), new THREE.Vector3(X(d[0]), top - 0.42, Z(d[1])), 0.09, 4);
    }
  }
  const square = ([x, z]: P, turn: number, h: number): P[] => [0, 1, 2, 3].map((i): P => [x + Math.cos(turn + Math.PI / 4 + (i * Math.PI) / 2) * h * 1.414, z + Math.sin(turn + Math.PI / 4 + (i * Math.PI) / 2) * h * 1.414]);
  for (const [i, { at, turn }] of C.POSTS.entries()) {
    beams.block(square(at, turn, 0.5), 0, top - deep, { cell: 4, lid: false });
    b.collider(X(at[0]) - 0.5, X(at[0]) + 0.5, Z(at[1]) - 0.5, Z(at[1]) + 0.5, 0, 5, true);
    if (i % 2) glow.point(X(at[0]), 3.6, Z(at[1]), AMBER);
  }
  for (const at of C.GALLERY_POSTS) {
    beams.block(square(at, C.bearing(at), 0.55), 0, 4, { cell: 4, lid: false });
    b.collider(X(at[0]) - 0.55, X(at[0]) + 0.55, Z(at[1]) - 0.55, Z(at[1]) + 0.55, 0, 4, true);
    glow.point(X(at[0]), 3.5, Z(at[1]) + 0.7, AMBER);
  }
  tint(b, slats, 0x4a3a34);
  const stone = splitStone(b);
  smooth.mesh(b, cladding(b, { map: slabs(b), roughness: 0.9 }, 0.85));
  beams.mesh(b, cladding(b, { map: stone, roughness: 0.95 }, 0.85));
  yield 'walks';
  for (const [ring, y] of [[C.RINGWALL, 5], [C.STORE, 4.6], [bar(C.AXIS, 0.35), 3.2], [bar(C.SIGN, 0.4), 2.3], [C.HALL, 6]] as const) clearSolid(b, ring, O, 0, y, [], ring.length > 8 ? 2.4 : 1.4);
  // the pyramid in five steps, so that Lou can climb it
  for (let k = 0; k < 5; k++) {
    const t = (k + 0.35) / 5;
    const ring = [Q.w, Q.n, Q.e, ...(k ? [] : [...Q.cut].reverse()), Q.s].map((p): P => [p[0] + (tip[0] - p[0]) * t, p[1] + (tip[2] - p[1]) * t]);
    clearSolid(b, ring, O, 0, tip[1] * t, [], 3);
  }
  b.building(X(1619.6), Z(-5684), 40, 40, '#cf9076', 'Commission Chambers');
  yield 'solid';
}

// ---------------------------------------------------------------- the lawn's stage, the gardens, people

function* grounds(b: DistrictBuilder, glow: Glow): Generator<string> {
  // red gravel to the streets, concrete inside the ring
  const [red, paved] = [new Faces(O), new Faces(O)];
  for (const r of C.GRAVEL) red.deck(r, PAVED_Y, 4);
  red.mesh(b, lampGround(b, std(b, { map: gravel(b, '#c68c72', ['#b5775c', '#dba68c', '#a4654c', '#e6bda6', '#9c705c']), roughness: 1, ...SITE_PAVING })), true);
  paved.deck(circle(C.RING, 57.4, 48), PAVED_Y + 0.004, 4);
  const slab = picture(b, 128, 128, (g) => {
    fill(g, '#c9b8a6', 0, 0, 128, 128);
    for (let i = 0; i < 500; i++) fill(g, i % 2 ? 'rgba(255,246,232,0.14)' : 'rgba(96,74,58,0.12)', b.rand() * 128, b.rand() * 128, 2, 2);
    for (const k of [0, 64]) {
      fill(g, '#a8947f', k, 0, 1.2, 128);
      fill(g, '#a8947f', 0, k, 128, 1.2);
    }
  }, true);
  const ground = lampGround(b, std(b, { map: slab, roughness: 0.95, ...SITE_PAVING }));
  paved.mesh(b, ground, true);

  // the stage: a round floor up three steps, a white roof on four masts of lattice
  const S = C.STAGE;
  const [floor, lattice, roof] = [new Faces(O), new Pile(), new Faces(O)];
  for (let i = 0; i < S.steps; i++) {
    const [r, y0, y1] = [S.r + (S.steps - 1 - i) * 0.55, (S.tall * i) / S.steps, (S.tall * (i + 1)) / S.steps];
    const ring = circle(S.at, r, 32);
    floor.band(outward(ring), y0, y1, 4, 4, { closed: true });
    floor.deck(ring, y1, 4);
    clearSolid(b, ring, O, 0, y1, [], 1.4);
  }
  floor.mesh(b, std(b, { map: slab, roughness: 0.95 }), true);
  const [ca, sa] = [Math.cos(-0.62), Math.sin(-0.62)];
  const at = (s: number, d: number, y: number): THREE.Vector3 => new THREE.Vector3(X(S.at[0] + ca * s - sa * d), y, Z(S.at[1] + sa * s + ca * d));
  for (const [s, d] of [[-4.6, -3.6], [4.6, -3.6], [4.6, 3.6], [-4.6, 3.6]]) {
    for (const [i, k] of [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]]) lattice.bar(at(s + i, d + k, S.tall), at(s + i, d + k, S.roof - 0.4), 0.035, 4);
    for (let y = S.tall, i = 0; y < S.roof - 0.9; y += 0.62, i++) for (const [p, q] of [[[-0.18, -0.18], [0.18, -0.18]], [[0.18, 0.18], [-0.18, 0.18]], [[-0.18, 0.18], [-0.18, -0.18]], [[0.18, -0.18], [0.18, 0.18]]]) {
      const [u, v] = i % 2 ? [p, q] : [q, p];
      lattice.bar(at(s + u[0], d + u[1], y), at(s + v[0], d + v[1], y + 0.62), 0.018, 3);
    }
    const m = at(s, d, 0);
    b.collider(m.x - 0.25, m.x + 0.25, m.z - 0.25, m.z + 0.25, 0, 6, true);
  }
  for (const y of [S.roof - 0.42, S.roof - 0.05]) for (const [p, q] of [[[-5.4, -4.2], [5.4, -4.2]], [[5.4, -4.2], [5.4, 4.2]], [[5.4, 4.2], [-5.4, 4.2]], [[-5.4, 4.2], [-5.4, -4.2]], [[-5.4, 0], [5.4, 0]]]) lattice.bar(at(p[0], p[1], y), at(q[0], q[1], y), 0.04, 4);
  const corner = (s: number, d: number, y: number): V => { const v = at(s, d, y); return [v.x + O.x, v.y, v.z + O.z]; };
  const [w, h] = [5.6, 4.4];
  for (const [p, q] of [[[-w, h], [w, h]], [[w, h], [w, -h]], [[w, -h], [-w, -h]], [[-w, -h], [-w, h]]]) {
    roof.tri(corner(p[0], p[1], S.roof), corner(q[0], q[1], S.roof), corner(0, 0, S.roof + 1));
    roof.tri(corner(q[0], q[1], S.roof), corner(p[0], p[1], S.roof), corner(0, 0, S.roof + 0.96));
  }
  tint(b, roof, 'white');
  tint(b, lattice, 'steel');
  for (const [s, d] of [[-3, -2], [0, -2], [3, -2], [-3, 2], [3, 2]]) {
    const v = at(s, d, S.roof - 0.6);
    glow.point(v.x, v.y, v.z, new THREE.Color(0xd9c4ff));
  }
  yield 'stage';

  // boulders, agaves and brush in the gravel, away from the walks and drives
  const [rock, grass] = [new Pile(), new Faces(O)];
  for (const [i, [x, z, r]] of C.BOULDERS.entries()) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const [px, py, pz] = [p.getX(k), p.getY(k), p.getZ(k)];
      const j = 0.8 + wob(Math.round(px * 9 + i * 5), Math.round(py * 7 + pz * 13)) * 0.36;
      p.setXYZ(k, px * r * j, Math.max(-0.2, py) * r * 0.72 * j, pz * r * 0.74 * j);
    }
    g.computeVertexNormals();
    rock.add(g, X(x), 0, Z(z), 0, i * 1.7);
    b.collider(X(x) - r * 0.7, X(x) + r * 0.7, Z(z) - r * 0.6, Z(z) + r * 0.6, 0, r * 0.6, true);
  }
  tint(b, rock, 0xb0714f);
  const plants: [number, number, number][] = [];
  const far = (x: number, z: number): boolean => inside([C.PYRAMID.w, C.PYRAMID.n, C.PYRAMID.e, C.PYRAMID.s], x, z) || inside(C.BLOCKS.link.ring, x, z) || inside(C.BLOCKS.north.ring, x, z) || Math.hypot(x - C.RING[0], z - C.RING[1]) < 59 || C.BOULDERS.some(([p, q, r]) => Math.hypot(p - x, q - z) < r + 0.7);
  for (const [i, ring] of C.GRAVEL.entries()) {
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    for (let k = 0; k < (i ? 90 : 150); k++) {
      const [x, z] = [x0 + b.rand() * (x1 - x0), z0 + b.rand() * (z1 - z0)];
      if (!inside(ring, x, z) || far(x, z) || C.WAYS.some(([p, q]) => Math.hypot(p - x, q - z) < 3.4)) continue;
      if (k % 3) plants.push([x, z, 0.4 + b.rand() * 0.55]);
      else for (let j = 0; j < 3; j++) tuft(grass, x + (j - 1) * 0.12, z + (j % 2) * 0.14, k + j, 0.8);
    }
  }
  scrub(b, O, plants);
  tint(b, grass, 0x7d8a4c);
  yield 'desert';

  // blocks to sit on round the lawn
  const seats = new Faces(O);
  for (const a of C.SEATS) {
    const [x, z] = C.on(29.6, a);
    seats.bar(x, z, -Math.sin(a), Math.cos(a), 1.5, 0.32, 0, 0.46);
    clearSolid(b, patch(x, z, 0.34, 1.5, a, 10), O, 0, 0.46, [], 0.6);
    for (const k of [-0.7, 0.7]) b.seat({ kind: 'bench', x: X(x - Math.sin(a) * k), y: 0, z: Z(z + Math.cos(a) * k), h: 0.46, yaw: Math.atan2(C.RING[0] - x, C.RING[1] - z), furniture: true });
  }
  tint(b, seats, 0xb77a5e);

  // the doors, the lunch window, the name in the garden
  const sheet = boards(b);
  const doors = way(sheet, 'COUNTY OFFICES', 'BADGES AND APPOINTMENTS', { room: '#ffdca4', bar: '#3a2a26' });
  hang(sheet, O, doors, C.WINDOW[1], C.WINDOW[3], 2.4, 3.2, 0, 3.3, 0.24);
  const chambers = way(sheet, 'COMMISSION CHAMBERS', 'DOORS OPEN WITH THE MEETING', { room: '#ffdca4', bar: '#3a2a26' });
  hang(sheet, O, chambers, C.PYRAMID.cut[1], C.PYRAMID.cut[2], 3.5, 2.9, 0, 3, 0.06);
  hang(sheet, O, chambers, C.PYRAMID.cut[2], C.PYRAMID.cut[3], 3.3, 2.9, 0, 3, 0.06);
  const records = way(sheet, 'COUNTY RECORDS', 'STAFF AND CASE NUMBERS', { room: '#ffdca4', bar: '#3a2a26' });
  hang(sheet, O, records, [1668, -5682.7], [1672, -5682.7], 2, 3.2, 0, 3.3, 0.1);
  hang(sheet, O, records, [1689.3, -5679.9], [1693.5, -5678.2], 2.2, 3.2, 0, 3.3, 0.1);
  const lunch = sheet.cell(260, 150, (g, cw, ch, dark) => {
    fill(g, dark ? '#4a2a1e' : '#7b4634', 0, 0, cw, ch);
    fill(g, '#f3e6cf', 0, 0, cw, 40);
    type(g, 'THE LUNCH WINDOW', cw / 2, 15, cw * 0.86, 19, { font: SERIF, color: '#7a2f1e' });
    type(g, 'TAMALES  •  FRY BREAD  •  CREAM', cw / 2, 31, cw * 0.8, 9, { font: SANS, color: '#5a4436' });
    const wash = g.createLinearGradient(0, 44, 0, 116);
    wash.addColorStop(0, dark ? '#fff0c4' : '#8a7a62');
    wash.addColorStop(1, dark ? '#d89a4a' : '#4a3c30');
    g.fillStyle = wash;
    g.fillRect(10, 46, cw - 20, 72);
    for (const x of [40, 80, 180, 215]) fill(g, dark ? '#a8642a' : '#2f2620', x, 62, 22, 30);
    fill(g, dark ? '#fff8e0' : '#c8b89c', 10, 58, cw - 20, 2);
    fill(g, '#d9d2c4', 4, 116, cw - 8, 8);
  });
  hang(sheet, O, lunch, C.LUNCH[0], C.LUNCH[1], 8.6, 5.2, 0, 3, 0.08);
  const middle = (t: number, out: number): P => {
    const [p, q] = C.LUNCH;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [p[0] + ((q[0] - p[0]) / l) * t - ((q[1] - p[1]) / l) * out, p[1] + ((q[1] - p[1]) / l) * t + ((q[0] - p[0]) / l) * out];
  };
  const [lx, lz] = middle(8.6, 1.5);
  shop(b, O, lx, lz, 'The Lunch Window', 'what the county eats', 'county-lunch');
  const name = sheet.cell(420, 90, (g, cw, ch, dark) => {
    fill(g, dark ? '#a4654a' : '#c78a70', 0, 0, cw, ch);
    type(g, 'CLARK COUNTY', cw / 2, ch * 0.3, cw * 0.84, ch * 0.34, { font: SERIF, color: dark ? '#fff0d0' : '#2f1d16' });
    type(g, 'GOVERNMENT CENTER', cw / 2, ch * 0.62, cw * 0.84, ch * 0.2, { font: SERIF, color: dark ? '#fff0d0' : '#2f1d16' });
    type(g, '500 SOUTH GRAND CENTRAL PARKWAY', cw / 2, ch * 0.85, cw * 0.7, ch * 0.1, { font: SANS, color: dark ? '#fff0d0' : '#3f2a20' });
  });
  const [sp, sq] = C.SIGN;
  hang(sheet, O, name, sp, sq, 5.02, 8.6, 0.25, 2.1, 0.43);
  hang(sheet, O, name, sq, sp, 5.02, 8.6, 0.25, 2.1, 0.43);
  yield 'doors';

  const say = [
    'The pyramid is where the commissioners meet. If you hear shouting, that is zoning.',
    'All that stone came out of the desert so the building would look like the desert. It worked. Tourists walk right past it.',
    'Summer nights they do jazz on this lawn. Bring a blanket. You can sit on mine.',
    'Room 200 is marriage licenses. Fifteen minutes and you are out the door. The other line, for getting out of it, is longer.',
  ];
  let said = 0;
  const who = C.on(26, 2.4);
  const toStage = (p: P): number => Math.atan2(S.at[0] - p[0], S.at[1] - p[1]);
  const guests: { p: P; yaw: number; pose: 'talk' | 'photo' | 'phone' | 'free' | 'hold' }[] = [
    { p: who, yaw: toStage(who) + 2.6, pose: 'talk' },
    { p: C.on(17, 3.5), yaw: toStage(C.on(17, 3.5)), pose: 'free' },
    { p: C.on(17.4, 3.44), yaw: toStage(C.on(17, 3.5)) + 0.8, pose: 'phone' },
    { p: middle(5.6, 2), yaw: 0.2, pose: 'hold' },
    { p: [1592.6, -5668.8], yaw: 1.9, pose: 'photo' },
  ];
  standers(b, 'county', guests.map(({ p, yaw, pose }) => ({ x: X(p[0]), y: 0, z: Z(p[1]), yaw, pose })));
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(X(who[0]), 0, Z(who[1])), radius: 1.6, label: 'Groundskeeper', hint: 'about the pyramid and the lawn', say: () => say[said++ % say.length] });
  yield 'people';
  yield* sheet.build(0.04, 0.8, { roughness: 0.6 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-county',
    zone: 'Clark County Government Center',
    origin: O,
    site: { x0: 1550, x1: 1792, z0: -5744, z1: -5526 },
    seenFrom: 440,
    paving: null,
    estimate: { vertices: 70000, geometryMB: 4, canvasMB: 8 },
    pieces: [offices, pyramid, grounds],
  });
}
