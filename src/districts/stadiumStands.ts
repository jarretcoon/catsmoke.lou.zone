// The stands inside Allegiant Stadium as they are drawn: the steps of three tiers, the walls in front of them and behind them, the seats, and the people.
//
// A row of seats from aisle to aisle is one leaning strip with a crowd painted on it, for as long as it is far off; the rows round the camera are taken out of
// that and stand there as real seats with real people, the same ones on the same places (stadiumBowl.ts says who sits where, and which seats are free).
import * as THREE from 'three';
import { CLUB, CONCOURSE, LEVEL, STADIUM_AT, STADIUM_YAW, outOf, radiusAt } from '../realMap/stadiumFacts.ts';
import {
  AISLE, AISLES, AISLE_T, FACES, FRONT, LEDGE, ROWS, TIERS, TOP, VOMS, VOM_S, WALK, WHO, endOf, isVom, rowY, rowsIn, runT, seatOf, whoIn,
} from '../realMap/stadiumBowl.ts';
import type { Row, Tier } from '../realMap/stadiumBowl.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Ctx } from './heroParisKit.ts';
import { paint } from './heroLinqKit.ts';
import { Sheeting } from './stadiumShell.ts';

export type V3 = readonly [number, number, number];
const linear = new Map<number, V3>();
/** A colour as the corners of a mesh carry it. */
export function rgb(hex: number): V3 {
  let c = linear.get(hex);
  if (!c) {
    const q = new THREE.Color(hex);
    linear.set(hex, (c = [q.r, q.g, q.b]));
  }
  return c;
}
/** The way from the stadium's own frame into the district's. */
export const placed = (b: DistrictBuilder): THREE.Matrix4 => new THREE.Matrix4().makeRotationY(STADIUM_YAW).setPosition(STADIUM_AT[0] - b.frame.x, -b.frame.y, STADIUM_AT[1] - b.frame.z);

/** A mesh of the inside, standing where it stands. */
export function stand(b: DistrictBuilder, name: string, g: THREE.BufferGeometry, m: THREE.Material, into: THREE.Object3D = b.root): THREE.Mesh {
  g.applyMatrix4(placed(b));
  const o = new THREE.Mesh(b.res.geometry(g), m);
  o.name = name;
  o.matrixAutoUpdate = false;
  o.receiveShadow = false;
  into.add(o);
  return o;
}
/** The paint of everything built in here. */
const walls = new WeakMap<DistrictBuilder, THREE.Material>();
export function wallPaint(b: DistrictBuilder): THREE.Material {
  let m = walls.get(b);
  if (!m) walls.set(b, (m = paint(b, { roughness: 0.82 }, 0.16, 0.3, 1)));
  return m;
}

export const C = {
  tread: rgb(0x6a6d72), riser: rgb(0x43464b), aisle: rgb(0x85888d), step: rgb(0x54575c), front: rgb(0x1a1c20), dark: rgb(0x24272c), wall: rgb(0x32363d), rail: rgb(0x9aa1aa),
} as const;
const P = (t: number, s: number, y: number): V3 => {
  const [x, z] = outOf(t, radiusAt(t, s));
  return [x, y, z];
};
/** Round an outline of constant `s`, seen from the field (`inward`) or from behind. */
export function ring(h: Sheeting, ts: readonly number[], s: number, y0: number, y1: number, c: V3, inward = true): void {
  for (let i = 1; i < ts.length; i++) {
    const [a, b] = inward ? [ts[i - 1], ts[i]] : [ts[i], ts[i - 1]];
    h.flat(P(a, s, y0), P(b, s, y0), P(b, s, y1), P(a, s, y1), c);
  }
}
/** A level strip between two of them, seen from above (or below). `t2`: other bearings at the farther one. */
export function level(h: Sheeting, ts: readonly number[], s0: number, s1: number, y: number, c: V3, up = true, t2: readonly number[] = ts): void {
  for (let i = 1; i < ts.length; i++) {
    const [p, q, r, e] = [P(ts[i - 1], s0, y), P(ts[i], s0, y), P(t2[i], s1, y), P(t2[i - 1], s1, y)];
    if (up) h.flat(p, q, r, e, c);
    else h.flat(q, p, e, r, c);
  }
}
/** Even bearings between two. */
export const between = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const TAU = Math.PI * 2;
/** All the way round. */
export const ROUND = between(0, TAU, 144);
/** A spot along an aisle: `s` back, `c` to the right looking out. (Its steps lie along the rows, which are not square to it in the corners.) */
const along = (a: number, s: number, c: number, y: number): V3 => {
  const t = AISLE_T[a];
  let e = t;
  for (let i = 0; i < 3; i++) e = t + Math.asin(c / radiusAt(e, s));
  const [x, z] = outOf(e, radiusAt(e, s));
  return [x, y, z];
};
/** A box along an aisle, seen from the field, from above and from its sides. */
function block(h: Sheeting, a: number, s0: number, s1: number, c0: number, c1: number, y0: number, y1: number, c: V3, sides = true, back = false): void {
  const q = (s: number, e: number, y: number): V3 => along(a, s, e, y);
  h.flat(q(s0, c0, y0), q(s0, c1, y0), q(s0, c1, y1), q(s0, c0, y1), c);
  h.flat(q(s0, c0, y1), q(s0, c1, y1), q(s1, c1, y1), q(s1, c0, y1), c);
  if (back) h.flat(q(s1, c1, y0), q(s1, c0, y0), q(s1, c0, y1), q(s1, c1, y1), c);
  if (!sides) return;
  h.flat(q(s1, c0, y0), q(s0, c0, y0), q(s0, c0, y1), q(s1, c0, y1), c);
  h.flat(q(s0, c1, y0), q(s1, c1, y0), q(s1, c1, y1), q(s0, c1, y1), c);
}

/** The bearings along a run at `s`, between its two aisles. */
function edgeTs(q: Tier, run: number, k: number, s: number, n = 3): number[] {
  const [a, b] = runT(run);
  const half = (i: number): number => (q.id === 1 && k >= VOMS.row && isVom(i) ? VOMS.half : AISLE.half);
  return between(a + Math.asin(half(run) / radiusAt(a, s)), b - Math.asin(half((run + 1) % AISLES) / radiusAt(b, s)), n);
}

export function* buildStands(b: DistrictBuilder): Generator<string> {
  const m = wallPaint(b);
  for (const q of TIERS) {
    let h = new Sheeting();
    for (let run = 0; run < AISLES; run++) {
      const rows = rowsIn(q, run);
      for (let k = 0; k < rows; k++) {
        const [s0, y] = [k ? q.s0 + q.deep * k : q.id === 1 ? FRONT.wall : q.s0, rowY(q, k)];
        const s1 = q.s0 + q.deep * (k + 1);
        const [near, far] = [edgeTs(q, run, k, s0), edgeTs(q, run, k, s1)];
        level(h, near, s0, s1, y, C.tread, true, far);
        if (k) ring(h, near, s0, y - q.rise, y, C.riser);
        // the aisle at the run's first side: two half steps to a row
        if (q.id === 1 && k >= VOMS.row && isVom(run)) continue;
        const half = AISLE.half;
        const [at, up] = [q.s0 + q.deep * k, k ? q.rise / 2 : 0.25];
        block(h, run, at, at + q.deep / 2, -half, half, y - up, y, C.aisle, false);
        if (k < rows - 1) block(h, run, at + q.deep / 2, s1, -half, half, y, y + q.rise / 2, C.step, false);
        else block(h, run, at + q.deep / 2, s1, -half, half, y, y + 0.001, C.aisle, false);
      }
      if (run % 9 === 8) {
        stand(b, `tier ${q.id}`, h.geometry(), m);
        h = new Sheeting();
        yield `stadium tier ${q.id}`;
      }
    }
  }
  const h = new Sheeting();
  // ---- round the field: the wall, its top, the gates with their two steps
  for (let run = 0; run < AISLES; run++) {
    const [a, e] = runT(run);
    const cut = (s: number, half = AISLE.half): number[] => between(a + Math.asin(half / radiusAt(a, s)), e - Math.asin(half / radiusAt(e, s)), 3);
    ring(h, cut(0), 0, 0, FRONT.y1, C.front);
    level(h, cut(0), 0, FRONT.wall, FRONT.y1, C.rail, true, cut(FRONT.wall));
    ring(h, cut(FRONT.wall), FRONT.wall, TIERS[0].y0, FRONT.y1, C.front, false);
    for (const c of [-1, 1]) block(h, run, 0, FRONT.wall, c * AISLE.half - 0.04, c * AISLE.half + 0.04, 0, FRONT.y1 + 0.06, C.rail);
    block(h, run, -0.6, 0, -AISLE.half, AISLE.half, 0, 0.35, C.step);
    block(h, run, 0, FRONT.wall, -AISLE.half, AISLE.half, 0, 0.65, C.aisle, false);
    block(h, run, FRONT.wall, TIERS[0].s0, -AISLE.half, AISLE.half, 0.65, 0.95, C.step, false);
    // ---- behind the first tier: a wall up to the concourse's ceiling, open where the ways through are
    const back = endOf(TIERS[0]);
    const mouth = (s: number): number[] => {
      const half = (i: number): number => (isVom(i) ? VOMS.half : 0);
      return between(a + Math.asin(half(run) / radiusAt(a, s)), e - Math.asin(half((run + 1) % AISLES) / radiusAt(e, s)), 4);
    };
    ring(h, mouth(back), back, rowY(TIERS[0], 23), LEVEL.concourse + CONCOURSE.h, C.dark);
    ring(h, between(a, e, 4), back, LEVEL.concourse + CONCOURSE.h, LEVEL.concourse + CONCOURSE.h + LEDGE, C.front);
    level(h, between(a, e, 4), back, TIERS[1].s0 - FRONT.lip, LEVEL.concourse + CONCOURSE.h + LEDGE, C.tread);
    ring(h, mouth(CONCOURSE.s0), CONCOURSE.s0, LEVEL.concourse, LEVEL.concourse + CONCOURSE.h, C.wall, false);
    if (isVom(run)) {
      const floor = LEVEL.concourse;
      block(h, run, VOM_S, CONCOURSE.s0, -VOMS.half, VOMS.half, floor - 0.01, floor + 0.004, C.aisle, false);
      for (const c of [-1, 1]) {
        const [c0, c1] = c > 0 ? [VOMS.half, VOMS.half + VOMS.cheek] : [-VOMS.half - VOMS.cheek, -VOMS.half];
        for (let k = VOMS.row; k < TIERS[0].rows; k++) {
          const s = TIERS[0].s0 + TIERS[0].deep * k;
          block(h, run, s, s + TIERS[0].deep, c0, c1, floor, rowY(TIERS[0], k) + 0.95, C.wall);
        }
        block(h, run, back, CONCOURSE.s0, c0, c1, floor, floor + CONCOURSE.h, C.wall);
      }
      // the beam over it
      block(h, run, back - 0.05, CONCOURSE.s0 + 0.05, -VOMS.half, VOMS.half, 9.7, floor + CONCOURSE.h, C.front, false, true);
      const under = (s: number, c: number): V3 => along(run, s, c, 9.7);
      h.flat(under(back - 0.05, VOMS.half), under(back - 0.05, -VOMS.half), under(CONCOURSE.s0 + 0.05, -VOMS.half), under(CONCOURSE.s0 + 0.05, VOMS.half), C.dark);
    }
    // ---- the short stairs from the walk up to the third tier
    if (rowsIn(TIERS[2], run) || rowsIn(TIERS[2], (run + AISLES - 1) % AISLES)) {
      const [n, s0] = [8, WALK.stair];
      const [deep, rise] = [(WALK.s1 - s0) / n, (TIERS[2].y0 - LEVEL.club) / n];
      for (let i = 0; i < n; i++) block(h, run, s0 + deep * i, s0 + deep * (i + 1), -AISLE.half, AISLE.half, LEVEL.club, LEVEL.club + rise * (i + 1), i % 2 ? C.aisle : C.step);
      for (const c of [-1, 1]) block(h, run, s0, WALK.s1, c * (AISLE.half + 0.12) - 0.1, c * (AISLE.half + 0.12) + 0.1, LEVEL.club, TIERS[2].y0 + 0.55, C.wall);
    }
  }
  stand(b, 'stadium first walls', h.geometry(), m);
  yield 'stadium walls';
  const u = new Sheeting();
  const [, two, three] = TIERS;
  const ceil = LEVEL.concourse + CONCOURSE.h;
  // ---- the front of the second tier, and the low wall behind its last row
  ring(u, ROUND, two.s0 - FRONT.lip, ceil, two.y0 + FRONT.up, C.front);
  level(u, ROUND, two.s0 - FRONT.lip, two.s0, two.y0 + FRONT.up, C.rail);
  ring(u, ROUND, two.s0, two.y0, two.y0 + FRONT.up, C.front, false);
  level(u, ROUND, endOf(TIERS[0]), two.s0 - FRONT.lip, ceil, C.dark, false);
  for (let run = 0; run < AISLES; run++) {
    const [a, e] = runT(run);
    const cut = (s: number): number[] => between(a + Math.asin(AISLE.half / radiusAt(a, s)), e - Math.asin(AISLE.half / radiusAt(e, s)), 3);
    const [s0, s1, y1] = [WALK.s0, WALK.s0 + 0.2, LEVEL.club + 0.95];
    ring(u, cut(s0), s0, LEVEL.club, y1, C.front);
    level(u, cut(s0), s0, s1, y1, C.rail, true, cut(s1));
    ring(u, cut(s1), s1, LEVEL.club, y1, C.front, false);
    // ---- the third: its front wall over the walk, and the wall behind its last row up to the roof
    const rows = rowsIn(three, run);
    if (!rows) continue;
    const [f0, f1, top] = [three.s0, three.s0 + FRONT.wall, three.y0 + FRONT.up];
    ring(u, cut(f0), f0, LEVEL.club, top, C.front);
    level(u, cut(f0), f0, f1, top, C.rail, true, cut(f1));
    ring(u, cut(f1), f1, three.y0, top, C.front, false);
    const end = endOf(three, rows);
    ring(u, between(a, e, 4), end, rowY(three, rows - 1), TOP, C.dark);
    // where the rows stop short, the side of the wall
    for (const [n, t, first] of [[rowsIn(three, (run + AISLES - 1) % AISLES), a, true], [rowsIn(three, (run + 1) % AISLES), e, false]] as const) {
      if (n >= rows || !n) continue;
      const s = endOf(three, n);
      const [p, q] = first ? [s, end] : [end, s];
      u.flat(P(t, p, three.y0), P(t, q, three.y0), P(t, q, TOP), P(t, p, TOP), C.dark);
    }
  }
  // ---- the walk itself (the club's floor and the rest of it: stadiumRooms.ts)
  level(u, between(CLUB.half, TAU - CLUB.half, 130), WALK.s0, WALK.s1, LEVEL.club, C.tread);
  stand(b, 'stadium upper walls', u.geometry(), m);
  yield 'stadium upper walls';
}

// ---- the crowd --------------------------------------------------------------------------------------------------------------------

interface Look {
  readonly shirt: string;
  readonly skin: string;
  readonly hair: string;
  readonly legs: string;
  readonly cap?: string;
}
/** Who comes: mostly black and silver, as on any Sunday. */
const LOOKS: readonly Look[] = [
  { shirt: '#26282d', skin: '#c2977a', hair: '#2a1d14', legs: '#2b3448' },
  { shirt: '#a9b0ba', skin: '#80573d', hair: '#15110f', legs: '#1c1e23' },
  { shirt: '#111215', skin: '#654331', hair: '#0f0d0c', legs: '#33363d', cap: '#b4bac3' },
  { shirt: '#dcdfe3', skin: '#cda68c', hair: '#8a5a2c', legs: '#2f3b52' },
  { shirt: '#34373d', skin: '#a8836a', hair: '#3b2616', legs: '#4a4d54', cap: '#16171a' },
  { shirt: '#7e858f', skin: '#c79d82', hair: '#a7a29a', legs: '#24262c' },
  { shirt: '#6a2c31', skin: '#94694f', hair: '#1c1512', legs: '#23283a' },
  { shirt: '#46546a', skin: '#b8937b', hair: '#5a3a1e', legs: '#6b6456' },
];
const [CELL_W, CELL_H] = [32, 80];
/** One picture for all of them: 4 rows of 32 places, and the same people below with their arms up. Empty places show the seat. */
function* crowdPicture(g: Ctx): Generator<string> {
  const [w, h] = [CELL_W * FACES.across, CELL_H * FACES.rows * 2];
  g.fillStyle = '#17191c';
  g.fillRect(0, 0, w, h);
  for (let up = 0; up < 2; up++) for (let v = 0; v < FACES.rows; v++) {
    for (let i = 0; i < FACES.across; i++) {
      const who = WHO[v * FACES.across + i];
      const [x, y] = [i * CELL_W, (up * FACES.rows + v) * CELL_H];
      const m = x + CELL_W / 2;
      // the seat: its back, its cushion
      g.fillStyle = '#2f333a';
      g.fillRect(x + 3, y + 26, CELL_W - 6, 30);
      g.fillStyle = who ? '#1f2227' : '#474d57';
      g.fillRect(x + 3, y + 56, CELL_W - 6, 12);
      if (!who) continue;
      const q = LOOKS[who - 1];
      const lift = up ? 4 : 0;
      // knees, trunk, arms, head
      g.fillStyle = q.legs;
      g.fillRect(m - 9, y + 56 - lift, 8, 24);
      g.fillRect(m + 1, y + 56 - lift, 8, 24);
      g.fillStyle = q.shirt;
      g.beginPath();
      g.roundRect(m - 11, y + 27 - lift, 22, 32, 6);
      g.fill();
      if (up) {
        g.fillRect(m - 14, y + 10, 6, 24);
        g.fillRect(m + 8, y + 10, 6, 24);
        g.fillStyle = q.skin;
        g.fillRect(m - 14, y + 2, 6, 10);
        g.fillRect(m + 8, y + 2, 6, 10);
      } else {
        g.fillRect(m - 14, y + 31, 5, 20);
        g.fillRect(m + 9, y + 31, 5, 20);
        g.fillStyle = q.skin;
        g.fillRect(m - 12, y + 50, 7, 6);
        g.fillRect(m + 5, y + 50, 7, 6);
      }
      g.fillStyle = q.skin;
      g.beginPath();
      g.ellipse(m, y + 18 - lift, 6.6, 8.4, 0, 0, TAU);
      g.fill();
      g.fillStyle = q.cap ?? q.hair;
      g.beginPath();
      g.ellipse(m, y + 13.5 - lift, 7.2, 6.4, 0, Math.PI, TAU);
      g.fill();
      if (!q.cap && i % 3 === 0) g.fillRect(m - 7.2, y + 13 - lift, 3, 12);
    }
    yield 'stadium faces';
  }
}

/** Somebody on a seat, facing +z, the seat's floor at 0. Colours at the corners; a little darker below. */
function person(q: Look, up: boolean): THREE.BufferGeometry {
  const h = new Sheeting();
  const col = (s: string, k = 1): V3 => {
    const c = new THREE.Color(s);
    return [c.r * k, c.g * k, c.b * k];
  };
  // a rounded bar of `n` sides from a to b
  const bar = (a: V3, b: V3, r0: number, r1: number, c: string, n = 6): void => {
    const [d, s, t] = [new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), new THREE.Vector3(), new THREE.Vector3()];
    s.crossVectors(Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), d).normalize();
    t.crossVectors(d, s);
    const at = (o: V3, r: number, i: number): [V3, number] => {
      const e = (i / n) * TAU;
      const [x, y, z] = [s.x * Math.cos(e) + t.x * Math.sin(e), s.y * Math.cos(e) + t.y * Math.sin(e), s.z * Math.cos(e) + t.z * Math.sin(e)];
      return [[o[0] + x * r, o[1] + y * r, o[2] + z * r], 0.72 + 0.22 * y + 0.16 * z];
    };
    for (let i = 0; i < n; i++) {
      const [[p0, k0], [p1, k1], [p2, k2], [p3, k3]] = [at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i)];
      const [v0, v1, v2, v3] = [h.at(p0, [0, 1, 0], 0, 0, col(c, k0)), h.at(p1, [0, 1, 0], 0, 0, col(c, k1)), h.at(p2, [0, 1, 0], 0, 0, col(c, k2)), h.at(p3, [0, 1, 0], 0, 0, col(c, k3))];
      h.quad(v0, v1, v2, v3);
    }
  };
  const ball = (o: V3, rx: number, ry: number, rz: number, c: string, from = 0, to = Math.PI, n = 8, m = 5, only?: (y: number, z: number) => boolean): void => {
    const way = (i: number, j: number): V3 => {
      const [e, a] = [(i / n) * TAU, from + ((to - from) * j) / m];
      return [Math.sin(a) * Math.cos(e), Math.cos(a), Math.sin(a) * Math.sin(e)];
    };
    const at = (i: number, j: number): number => {
      const [x, y, z] = way(i, j);
      return h.at([o[0] + x * rx, o[1] + y * ry, o[2] + z * rz], [x, y, z], 0, 0, col(c, 0.74 + 0.22 * y + 0.14 * z));
    };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const [, y, z] = way(i + 0.5, j + 0.5);
      if (!only || only(y, z)) h.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    }
  };
  const y = 0.46;
  for (const s of [-1, 1]) {
    bar([s * 0.1, y + 0.08, -0.02], [s * 0.12, y + 0.08, 0.36], 0.085, 0.065, q.legs);
    bar([s * 0.12, y + 0.08, 0.36], [s * 0.12, 0.05, 0.33], 0.062, 0.05, q.legs);
    ball([s * 0.12, 0.05, 0.39], 0.055, 0.05, 0.12, '#1b1c1f', 0, Math.PI, 6, 3);
    if (up) {
      bar([s * 0.2, y + 0.5, -0.05], [s * 0.3, y + 0.78, 0.02], 0.055, 0.045, q.shirt);
      bar([s * 0.3, y + 0.78, 0.02], [s * 0.24, y + 1.08, 0.03], 0.04, 0.034, q.skin);
      ball([s * 0.24, y + 1.12, 0.03], 0.045, 0.055, 0.03, q.skin, 0, Math.PI, 6, 3);
    } else {
      bar([s * 0.2, y + 0.5, -0.05], [s * 0.235, y + 0.24, 0.02], 0.055, 0.045, q.shirt);
      bar([s * 0.235, y + 0.24, 0.02], [s * 0.14, y + 0.17, 0.26], 0.042, 0.034, q.skin);
      ball([s * 0.13, y + 0.17, 0.29], 0.042, 0.035, 0.05, q.skin, 0, Math.PI, 6, 3);
    }
  }
  for (const s of [-1, 1]) ball([s * 0.185, y + 0.485, -0.05], 0.07, 0.068, 0.072, q.shirt, 0, Math.PI, 7, 4); // the shoulders, over the open ends of the arms
  bar([0, y, -0.06], [0, y + 0.34, -0.06], 0.155, 0.175, q.shirt, 8);
  bar([0, y + 0.34, -0.06], [0, y + 0.55, -0.05], 0.175, 0.07, q.shirt, 8);
  bar([0, y + 0.53, -0.05], [0, y + 0.64, -0.03], 0.05, 0.05, q.skin);
  ball([0, y + 0.74, -0.02], 0.088, 0.118, 0.1, q.skin);
  // hair over the top and down the back of the head: whoever looks at the field shows that to the row behind
  ball([0, y + 0.745, -0.026], 0.099, 0.124, 0.109, q.hair, 0, Math.PI, 12, 8, (up1, z) => up1 > 0.6 || (z < 0.2 && up1 > -0.62));
  if (q.cap) ball([0, y + 0.775, -0.024], 0.106, 0.108, 0.116, q.cap, 0, 1.4, 10, 4);
  if (q.cap) ball([0, y + 0.79, 0.08], 0.078, 0.012, 0.085, q.cap, 0, Math.PI, 8, 2);
  for (const s of [-1, 1]) ball([s * 0.034, y + 0.75, 0.072], 0.012, 0.013, 0.01, '#141414', 0, Math.PI, 6, 3);
  ball([0, y + 0.722, 0.078], 0.013, 0.02, 0.016, q.skin, 0, Math.PI, 5, 3);
  ball([0, y + 0.682, 0.066], 0.026, up ? 0.016 : 0.005, 0.01, '#5a2a26', 0, Math.PI, 6, 2);
  return h.geometry();
}
/** A folding seat, facing +z. */
function chair(): THREE.BufferGeometry {
  const h = new Sheeting();
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: V3, lean = 0): void => {
    const q = (x: number, y: number, z: number): V3 => [x, y, z - (y - y0) * lean];
    const [d, e] = [[c[0] * 0.6, c[1] * 0.6, c[2] * 0.6] as V3, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8] as V3];
    h.flat(q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1), c);
    h.flat(q(x1, y0, z0), q(x0, y0, z0), q(x0, y1, z0), q(x1, y1, z0), d);
    h.flat(q(x0, y1, z1), q(x1, y1, z1), q(x1, y1, z0), q(x0, y1, z0), c);
    h.flat(q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1), q(x0, y1, z0), e);
    h.flat(q(x1, y0, z1), q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), e);
  };
  box(-0.23, 0.23, 0.37, 0.44, -0.18, 0.22, rgb(0x3a3f48));
  box(-0.23, 0.23, 0.42, 0.93, -0.22, -0.17, rgb(0x343942), 0.14);
  for (const s of [-1, 1]) box(s * 0.255 - 0.02, s * 0.255 + 0.02, 0.05, 0.62, -0.16, 0.08, rgb(0x23262b));
  return h.geometry();
}

export interface Crowd {
  /** Every frame: the camera (in the district's own metres) and the look of the hour. `cheer`: 0 calm, 1 everybody up; `wave`: the bearing where a wave is now, or null. */
  update(cam: THREE.Vector3, time: number, bright: number, cheer: number, wave: number | null): void;
  /** Nobody in the way of a camera over the shoulder of whoever sits here; null puts them back. */
  clear(seat: { x: number; y: number; z: number } | null): void;
  readonly objects: readonly THREE.Object3D[];
  readonly people: number;
}
/** Rows closer to the camera than this stand there for real, and there is room for this many seats (and people of one look). */
const NEAR_M = 11;
const [ROOM, PER_LOOK] = [1500, 260];

export function* buildCrowd(b: DistrictBuilder, into: THREE.Object3D): Generator<string, Crowd> {
  const canvas = b.res.canvas(CELL_W * FACES.across, CELL_H * FACES.rows * 2);
  yield* crowdPicture(canvas.getContext('2d') as Ctx);
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  const calm = b.res.material(new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide }));
  const upMap = b.res.texture(map.clone());
  upMap.offset.y = -0.5;
  const upPaint = b.res.material(new THREE.MeshBasicMaterial({ map: upMap, vertexColors: true, side: THREE.DoubleSide }));
  const plain = b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const m4 = placed(b);
  const back4 = m4.clone().invert();

  // ---- far off: strips, two runs of a tier to a mesh
  interface Strip {
    row: Row;
    /** Its two ends and its middle, in the stadium's frame. */
    at: readonly THREE.Vector3[];
    from: number;
    count: number;
    near: boolean;
  }
  interface Part {
    mesh: THREE.Mesh;
    strips: Strip[];
    all: Uint16Array;
    ball: THREE.Sphere;
    t: number;
    stale: boolean;
  }
  const parts: Part[] = [];
  let people = 0;
  for (const tier of TIERS) for (let pair = 0; pair < AISLES / 2; pair++) {
    const rows = ROWS.filter((r) => r.tier === tier && r.run >> 1 === pair);
    if (!rows.length) continue;
    const h = new Sheeting();
    const strips: Strip[] = [];
    const [lean0, lean1] = [tier.deep - 0.5, tier.deep - 0.14];
    let corners = 0;
    for (const r of rows) {
      const s = tier.s0 + tier.deep * r.k;
      const y = rowY(tier, r.k);
      const cuts = 3;
      const from = corners * 1.5;
      for (let i = 0; i < cuts; i++) {
        const [t0, t1] = [r.a + ((r.b - r.a) * i) / cuts, r.a + ((r.b - r.a) * (i + 1)) / cuts];
        const [u0, u1] = [(r.col + (r.n * i) / cuts) / FACES.across, (r.col + (r.n * (i + 1)) / cuts) / FACES.across];
        const v1 = 1 - r.face / (FACES.rows * 2) - 0.002;
        const v0 = 1 - (r.face + 1) / (FACES.rows * 2) + 0.002;
        const n: V3 = [0, 1, 0];
        const [lo, hi]: [V3, V3] = [[0.55, 0.55, 0.58], [1, 1, 1]];
        // (seen from the field, the bearing grows from the left to the right)
        h.quad(h.at(P(t0, s + lean0, y + 0.12), n, u0, v0, lo), h.at(P(t1, s + lean0, y + 0.12), n, u1, v0, lo), h.at(P(t1, s + lean1, y + 1.24), n, u1, v1, hi), h.at(P(t0, s + lean1, y + 1.24), n, u0, v1, hi));
        corners += 4;
      }
      const spot = (t: number): THREE.Vector3 => new THREE.Vector3(...P(t, s + 0.5, y + 0.8));
      strips.push({ row: r, at: [spot(r.a), spot((r.a + r.b) / 2), spot(r.b)], from, count: cuts * 6, near: false });
      for (let i = 0; i < r.n; i++) if (whoIn(r, i)) people++;
    }
    const g = h.geometry();
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(g.index!.array), 1));
    const mesh = stand(b, `stadium crowd ${tier.id}`, g, calm, into);
    g.computeBoundingSphere();
    const ball = new THREE.Box3().setFromPoints(strips.flatMap((q) => [...q.at])).getBoundingSphere(new THREE.Sphere());
    parts.push({ mesh, strips, all: (g.index!.array as Uint16Array).slice(), ball, t: runT(pair * 2)[1], stale: false });
    if (pair % 3 === 2) yield 'stadium crowd';
  }

  // ---- close by: real seats, and people of eight looks
  const pool = (g: THREE.BufferGeometry, n: number, name: string): THREE.InstancedMesh => {
    const o = new THREE.InstancedMesh(g, plain, n);
    o.count = 0;
    o.name = name;
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    into.add(o);
    b.res.onDispose(() => o.dispose());
    return o;
  };
  const chairs = pool(b.res.geometry(chair()), ROOM, 'stadium seats');
  const shapes = LOOKS.map((q) => [person(q, false), person(q, true)].map((g) => b.res.geometry(g)));
  const folk = shapes.map(([g], i) => pool(g, PER_LOOK, `stadium people ${i}`));
  yield 'stadium people';
  const one = new THREE.Matrix4();
  const here = new THREE.Vector3(Infinity, 0, 0);
  const eye = new THREE.Vector3();
  let kept: { x: number; y: number; z: number } | null = null;
  let stale = true;
  const close = (q: Strip): boolean => {
    // the nearest spot of the line from end to end
    const [p, , r] = q.at;
    const [dx, dz] = [r.x - p.x, r.z - p.z];
    const u = Math.min(1, Math.max(0, ((eye.x - p.x) * dx + (eye.z - p.z) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p.x + dx * u - eye.x, p.y - eye.y, p.z + dz * u - eye.z) < NEAR_M;
  };
  const sort = (): void => {
    const list: Strip[] = [];
    let seats = 0;
    for (const q of parts) {
      const may = q.ball.center.distanceTo(eye) < q.ball.radius + NEAR_M;
      for (const s of q.strips) {
        const now = may && close(s) && seats + s.row.n <= ROOM;
        if (now) {
          seats += s.row.n;
          list.push(s);
        }
        if (now === s.near) continue;
        s.near = now;
        q.stale = true;
      }
      if (!q.stale) continue;
      q.stale = false;
      const index = q.mesh.geometry.index!;
      const to = index.array as Uint16Array;
      for (const s of q.strips) for (let i = 0; i < s.count; i++) to[s.from + i] = s.near ? 0 : q.all[s.from + i];
      index.needsUpdate = true;
    }
    chairs.count = 0;
    for (const o of folk) o.count = 0;
    for (const s of list) for (let i = 0; i < s.row.n; i++) {
      const seat = seatOf(s.row, i);
      // (facing the field: the frame's south is +z, and a bearing's outward way is (sin, -cos))
      one.makeRotationY(-seat.t).setPosition(seat.x, seat.y, seat.z).premultiply(m4);
      chairs.setMatrixAt(chairs.count++, one);
      const who = whoIn(s.row, i);
      if (!who || (kept && Math.hypot(seat.x - kept.x, seat.z - kept.z) < 1.9 && Math.abs(seat.y - kept.y) < 1.7)) continue;
      const o = folk[who - 1];
      if (o.count < PER_LOOK) o.setMatrixAt(o.count++, one);
    }
    for (const o of [chairs, ...folk]) o.instanceMatrix.needsUpdate = true;
  };
  let wasUp = false;
  return {
    people,
    objects: [...parts.map((q) => q.mesh), chairs, ...folk],
    clear(seat) {
      kept = seat;
      stale = true;
    },
    update(cam, time, bright, cheer, wave) {
      for (const m of [calm, upPaint, plain]) m.color.setScalar(bright);
      eye.copy(cam).applyMatrix4(back4);
      if (stale || eye.distanceTo(here) > 1.2) {
        here.copy(eye);
        stale = false;
        sort();
      }
      const hop = (t: number): number => 0.1 * Math.abs(Math.sin(time * 7 + t * 5));
      let closeUp = false;
      for (const q of parts) {
        const d = wave === null ? 9 : Math.abs(Math.atan2(Math.sin(q.t - wave), Math.cos(q.t - wave)));
        const up = cheer > 0.01 || d < 0.3;
        if (up && q.ball.center.distanceTo(eye) < q.ball.radius + 4) closeUp = true;
        q.mesh.material = up ? upPaint : calm;
        q.mesh.position.y = cheer > 0.01 ? 0.12 + cheer * hop(q.t) : up ? 0.3 * Math.cos((d / 0.3) * (Math.PI / 2)) : 0;
        q.mesh.updateMatrix();
      }
      if (closeUp !== wasUp) {
        wasUp = closeUp;
        folk.forEach((o, i) => (o.geometry = shapes[i][wasUp ? 1 : 0]));
      }
      const y = closeUp ? 0.05 + hop(0) : 0;
      for (const o of folk) if (o.position.y !== y) {
        o.position.y = y;
        o.updateMatrix();
      }
    },
  };
}
