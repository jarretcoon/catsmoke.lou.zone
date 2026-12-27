// Allegiant Stadium behind the stands: the concourse with its counters, the lobby of the north doors with the two flights up, the four halls at the street, the
// club with the torch and the round bar at its foot, and the roof over everything. What is solid of it, and where: stadiumBowl.ts.
import * as THREE from 'three';
import { BACK, CLUB, CONCOURSE, DEG, HALLS, HALL_H, LANAI, LEVEL, STADIUM_AT, STADIUM_YAW, coreR, fromHall, hallBack, hallFront, outOf, paleR, radiusAt, toWorld, wallR } from '../realMap/stadiumFacts.ts';
import type { Hall } from '../realMap/stadiumFacts.ts';
import { AISLES, AISLE_T, COLUMNS, COUNTER, COUNTERS, DOOR_POSTS, FLIGHTS, HALL_STEPS, LOBBY, TOP, TORCH_AT, WALK, flightY, hallTop, hallY, isVom } from '../realMap/stadiumBowl.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Frame, Kit, box, hangCell, solid, wall } from './heroChapelKit.ts';
import { lit } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { SANS, fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';
import { C, between, level, placed, rgb, ring, stand, wallPaint } from './stadiumStands.ts';
import { paint } from './heroLinqKit.ts';
import type { V3 } from './stadiumStands.ts';
import { Sheeting, theName, torchMouth, torchShape } from './stadiumShell.ts';

const TAU = Math.PI * 2;
const F0 = LEVEL.concourse;
const CEIL = F0 + CONCOURSE.h;
const TONE = { floor: rgb(0xa3a19d), band: rgb(0x6b6d72), under: rgb(0x34373d), panel: rgb(0x596069), silver: rgb(0xc3c9d1), night: rgb(0x26292e), club: rgb(0x3b3531), stair: rgb(0x9a9da2), stairDark: rgb(0x5d6066) } as const;

/** The stadium's frame in this district's numbers. */
export const frameOf = (b: DistrictBuilder): Frame => new Frame(STADIUM_AT[0] - b.frame.x, STADIUM_AT[1] - b.frame.z, STADIUM_YAW);
/** Standing at bearing `t`, `d` metres from the middle, with one's face to the wall outside: u to the right, v back towards the field. */
export const facing = (L: Frame, t: number, d: number): Frame => L.at(...outOf(t, d), -t);
/** World metres of a frame's spot. */
export const worldOf = (b: DistrictBuilder, F: Frame, u: number, y: number, v: number): THREE.Vector3 => {
  const [x, z] = F.g(u, v);
  return new THREE.Vector3(x + b.frame.x, y + b.frame.y, z + b.frame.z);
};

/** Where a curve of constant `s` (or the glass) is, `x` to the side of the middle, on the north side. */
const zAt = (x: number, r: (t: number) => number): number => {
  let z = -110;
  for (let i = 0; i < 8; i++) {
    const t = Math.atan2(x, -z);
    z = -Math.sqrt(Math.max(1, r(t) ** 2 - x * x));
  }
  return z;
};
const sAt = (s: number) => (t: number): number => radiusAt(t, s);

/** A floor or a ceiling over the north end as strips from the field's side out, with the well of the two flights left open. */
function north(h: Sheeting, half: number, from: (x: number) => number, to: (x: number) => number, y: number, c: V3, up: boolean): void {
  const xs = [-FLIGHTS.x1, -FLIGHTS.x0, FLIGHTS.x0, FLIGHTS.x1].filter((x) => Math.abs(x) < half);
  for (const [a, b] of [[-half, -20], [-20, -15], [-15, 15], [15, 20], [20, half]] as const) for (let i = 1, n = Math.max(1, Math.round((b - a) / 3)); i < n; i++) xs.push(a + ((b - a) * i) / n);
  xs.push(-half, half);
  xs.sort((p, q) => p - q);
  for (let i = 1; i < xs.length; i++) {
    const [a, b] = [xs[i - 1], xs[i]];
    const m = Math.abs((a + b) / 2);
    const spans: Array<[(x: number) => number, (x: number) => number]> = m > FLIGHTS.x0 && m < FLIGHTS.x1 ? [[from, () => FLIGHTS.open], [() => FLIGHTS.head, to]] : [[from, to]];
    for (const [z0, z1] of spans) {
      const q: [V3, V3, V3, V3] = [[a, y, z0(a)], [b, y, z0(b)], [b, y, z1(b)], [a, y, z1(a)]];
      if (up) h.flat(...q, c);
      else h.flat(q[1], q[0], q[3], q[2], c);
    }
  }
}

export function* buildShell(b: DistrictBuilder): Generator<string> {
  // (behind the stands no daylight comes in: these walls carry some of the lamps' light themselves)
  const m = paint(b, { roughness: 0.7 }, 0.5, 0.5, 1);
  const h = new Sheeting();
  const { half } = LOBBY;
  // ---- the concourse: its floor in three bands and its dark ceiling, a ring that the lobby's square part interrupts
  const open = (s: number): number[] => between(Math.asin(half / radiusAt(0.22, s)), TAU - Math.asin(half / radiusAt(0.22, s)), 120);
  for (const [s0, s1, c] of [[CONCOURSE.s0, 24.6, TONE.band], [24.6, 26, TONE.silver], [26, COUNTER.front, TONE.floor], [COUNTER.front, CONCOURSE.s1, TONE.band]] as const) level(h, open(s0), s0, s1, F0, c, true, open(s1));
  level(h, open(CONCOURSE.s0), CONCOURSE.s0, CONCOURSE.s1, CEIL, TONE.under, false, open(CONCOURSE.s1));
  const inner = (x: number): number => zAt(x, sAt(CONCOURSE.s0));
  const outer = (x: number): number => zAt(x, sAt(BACK));
  north(h, half, inner, outer, CEIL, TONE.under, false);
  // (the lobby's floor has no well in it: the flights stand on it)
  for (let i = 0; i < 18; i++) {
    const [x0, x1] = [-half + (half * i) / 9, -half + (half * (i + 1)) / 9];
    h.flat([x0, F0, inner(x0)], [x1, F0, inner(x1)], [x1, F0, outer(x1)], [x0, F0, outer(x0)], i % 6 === 2 || i % 6 === 3 ? TONE.floor : i % 2 ? rgb(0x8f8d89) : rgb(0x999793));
  }
  yield 'stadium concourse floor';
  // ---- its outer wall: silver over charcoal, open at the halls
  const holes = HALLS.filter((q) => q.id !== 'north').map((q) => [q.t, Math.asin(q.half / hallBack(q))] as const);
  const lobbyEnd = Math.asin(half / radiusAt(0.24, CONCOURSE.s1));
  const edges = [lobbyEnd, ...holes.flatMap(([t, e]) => [t - e, t + e]), TAU - lobbyEnd];
  for (let i = 0; i < edges.length; i += 2) {
    const ts = between(edges[i], edges[i + 1], Math.max(2, Math.round((edges[i + 1] - edges[i]) / (3 * DEG))));
    ring(h, ts, CONCOURSE.s1, F0, F0 + 1.1, C.front);
    ring(h, ts, CONCOURSE.s1 - 0.02, F0 + 1.1, F0 + 1.22, TONE.silver);
    ring(h, ts, CONCOURSE.s1, F0 + 1.22, CEIL, TONE.panel);
  }
  // the lobby's sides and its end, with the doorway in it
  for (const s of [-1, 1]) {
    const [z0, z1] = [zAt(half, sAt(CONCOURSE.s1)), outer(half)];
    const [p, q] = s > 0 ? [z1, z0] : [z0, z1];
    h.flat([s * half, F0, p], [s * half, F0, q], [s * half, CEIL, q], [s * half, CEIL, p], TONE.panel);
    const [a, e] = [Math.asin(HALLS[0].half / coreR(0)), Math.asin(half / coreR(0.2))];
    ring(h, s > 0 ? between(a, e, 5) : between(-e, -a, 5), BACK, F0, CEIL, TONE.panel);
  }
  ring(h, between(-Math.asin(HALLS[0].half / coreR(0)), Math.asin(HALLS[0].half / coreR(0)), 4), BACK, F0 + HALL_H.door, CEIL, C.front);
  // beams under the ceiling, one to an aisle
  for (let a = 0; a < AISLES; a++) {
    const t = AISLE_T[a] + 0.5 * (AISLE_T[(a + 1) % AISLES] + (a + 1 === AISLES ? TAU : 0) - AISLE_T[a]);
    const p = (s: number, c: number, y: number): V3 => {
      const d = radiusAt(t, s);
      return [d * Math.sin(t) + c * Math.cos(t), y, -d * Math.cos(t) + c * Math.sin(t)];
    };
    const [s0, s1, w, lo] = [CONCOURSE.s0, CONCOURSE.s1, 0.22, CEIL - 0.42];
    if (Math.abs(p(s1, 0, 0)[0]) < half + 1 && t % TAU < 1) continue;
    if (Math.abs(p(s1, 0, 0)[0]) < half + 1 && t > 5) continue;
    h.flat(p(s0, w, lo), p(s0, -w, lo), p(s1, -w, lo), p(s1, w, lo), C.front);
    h.flat(p(s1, -w, lo), p(s0, -w, lo), p(s0, -w, CEIL), p(s1, -w, CEIL), C.front);
    h.flat(p(s0, w, lo), p(s1, w, lo), p(s1, w, CEIL), p(s0, w, CEIL), C.front);
  }
  stand(b, 'stadium concourse', h.geometry(), m);
  yield 'stadium concourse walls';
  // ---- the halls
  const e = new Sheeting();
  for (const q of HALLS) hall(e, q);
  // ---- the flights from the lobby up to the club
  for (const s of [-1, 1]) {
    const [x0, x1] = s > 0 ? [FLIGHTS.x0, FLIGHTS.x1] : [-FLIGHTS.x1, -FLIGHTS.x0];
    const run = (FLIGHTS.foot - FLIGHTS.head) / FLIGHTS.n;
    for (let i = 0; i < FLIGHTS.n; i++) {
      const [z0, z1] = [FLIGHTS.foot - run * i, FLIGHTS.foot - run * (i + 1)];
      const [y0, y1] = [flightY(z0 + 0.001), flightY((z0 + z1) / 2)];
      e.flat([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], TONE.stairDark);
      e.flat([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], i % 2 ? TONE.stair : rgb(0x93969b));
    }
    // its cheeks, up to a hand's height over the steps, and the sides of the well over them
    const top = (z: number): number => flightY(z) + 0.95;
    for (const [x, out] of [[x0, -1], [x1, 1]] as const) {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const [za, zb] = [FLIGHTS.foot + ((FLIGHTS.head - FLIGHTS.foot) * i) / n, FLIGHTS.foot + ((FLIGHTS.head - FLIGHTS.foot) * (i + 1)) / n];
        const [ya, yb] = [i ? top(za) : F0 + 0.95, top(zb)];
        for (const [o, side] of [[out * 0.12, 1], [-out * 0.1, -1]] as const) {
          const xx = x + o;
          const west = out * side < 0;
          const k: [V3, V3, V3, V3] = west ? [[xx, F0, zb], [xx, F0, za], [xx, ya, za], [xx, yb, zb]] : [[xx, F0, za], [xx, F0, zb], [xx, yb, zb], [xx, ya, za]];
          e.flat(...k, side > 0 ? TONE.panel : C.wall);
        }
        e.flat([x - 0.12, ya, za], [x + 0.12, ya, za], [x + 0.12, yb, zb], [x - 0.12, yb, zb], TONE.silver);
      }
      // the well from the ceiling to the club's floor
      const k: [V3, V3, V3, V3] = [[x, CEIL, FLIGHTS.open], [x, CEIL, FLIGHTS.head], [x, LEVEL.club, FLIGHTS.head], [x, LEVEL.club, FLIGHTS.open]];
      if (out < 0) e.flat(...k, C.wall);
      else e.flat(k[1], k[0], k[3], k[2], C.wall);
    }
    e.flat([x1, CEIL, FLIGHTS.open], [x0, CEIL, FLIGHTS.open], [x0, LEVEL.club, FLIGHTS.open], [x1, LEVEL.club, FLIGHTS.open], C.wall);
  }
  yield 'stadium flights';
  theClub(e);
  stand(b, 'stadium halls', e.geometry(), m);
  yield 'stadium club';
}

/** One way in: floor, stairs, walls and ceiling from the doors to the concourse. */
function hall(h: Sheeting, q: Hall): void {
  const [back, front] = [q.id === 'north' ? coreR(0) - 0.2 : hallBack(q) - 0.2, hallFront(q) - 0.25];
  const p = (d: number, c: number, y: number): V3 => {
    const [x, z] = fromHall(q, d, c);
    return [x, y, z];
  };
  const w = q.half;
  const cuts = new Set([back, front]);
  if (!q.y) for (let i = 0; i <= HALL_STEPS.n; i++) cuts.add(hallBack(q) + HALL_STEPS.land + HALL_STEPS.run * i);
  cuts.add(coreR(q.t) - 1.2);
  const ds = [...cuts].sort((a, e) => a - e);
  const walls = q.y ? TONE.panel : rgb(0x3b3f47);
  for (let i = 1; i < ds.length; i++) {
    const [a, e] = [ds[i - 1], ds[i]];
    const mid = (a + e) / 2;
    const [y, top] = [hallY(q, mid), hallTop(q, mid)];
    // (from the doors one looks in: the greater `c` is on the left, the bearing's right hand)
    h.flat(p(e, w, y), p(e, -w, y), p(a, -w, y), p(a, w, y), i % 2 && !q.y ? TONE.stair : TONE.floor);
    if (i > 1 && ds.length > 4) {
      const was = hallY(q, (ds[i - 2] + a) / 2);
      if (was > y) h.flat(p(a, w, y), p(a, -w, y), p(a, -w, was), p(a, w, was), TONE.stairDark);
    }
    h.flat(p(a, w, top), p(a, -w, top), p(e, -w, top), p(e, w, top), TONE.under);
    const next = i + 1 < ds.length ? hallTop(q, (e + ds[i + 1]) / 2) : top;
    if (Math.abs(next - top) > 0.02) {
      const [lo, hi] = [Math.min(top, next), Math.max(top, next)];
      if (next < top) h.flat(p(e, -w, lo), p(e, w, lo), p(e, w, hi), p(e, -w, hi), C.front);
      else h.flat(p(e, w, lo), p(e, -w, lo), p(e, -w, hi), p(e, w, hi), C.front);
    }
    h.flat(p(a, -w, y), p(e, -w, y), p(e, -w, top), p(a, -w, top), walls);
    h.flat(p(e, w, y), p(a, w, y), p(a, w, top), p(e, w, top), walls);
  }
}

function theClub(h: Sheeting): void {
  const y = LEVEL.club;
  const { half } = CLUB;
  const glass = (t: number): number => wallR(t, LANAI.y0) - 0.35;
  const side = (x: number): number => -Math.abs(x) / Math.tan(half);
  const from = (x: number): number => Math.min(zAt(x, sAt(WALK.s0)), side(x));
  const to = (x: number): number => zAt(x, glass);
  const reach = Math.sin(half) * glass(half);
  north(h, reach - 0.01, from, to, y, TONE.club, true);
  // the walls at both sides: high as far as the building's own wall, then as high as the glass
  const hi = LANAI.y1 + 0.95;
  for (const s of [-1, 1]) {
    const at = (r: number, yy: number): V3 => [Math.sin(half) * r * s, yy, -Math.cos(half) * r];
    const face = (r0: number, r1: number, top: number): void => (s > 0 ? h.flat(at(r1, y), at(r0, y), at(r0, top), at(r1, top), TONE.night) : h.flat(at(r0, y), at(r1, y), at(r1, top), at(r0, top), TONE.night));
    face(radiusAt(half, WALK.s1), coreR(half), TOP);
    face(coreR(half), glass(half), hi);
    // and dark panels beside the glass doors
    const ts = s > 0 ? between(LANAI.half, half, 5) : between(-half, -LANAI.half, 5);
    curve(h, ts, glass, y, hi, TONE.night);
  }
  const all = between(-half, half, 20);
  curve(h, all, glass, LANAI.y1, hi, C.front);
  curve(h, all, coreR, hi, TOP, C.dark);
  for (let i = 1; i < all.length; i++) {
    const q = (t: number, r: number): V3 => {
      const [x, z] = outOf(t, r);
      return [x, hi, z];
    };
    const [a, b] = [all[i - 1], all[i]];
    h.flat(q(b, coreR(b)), q(a, coreR(a)), q(a, glass(a)), q(b, glass(b)), TONE.under);
  }
}
/** Round an outline given by its distance from the middle, seen from inside. */
export function curve(h: Sheeting, ts: readonly number[], r: (t: number) => number, y0: number, y1: number, c: V3): void {
  for (let i = 1; i < ts.length; i++) {
    const [[x0, z0], [x1, z1]] = [outOf(ts[i - 1], r(ts[i - 1])), outOf(ts[i], r(ts[i]))];
    h.flat([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], c);
  }
}

// ---- the roof from below ----------------------------------------------------------------------------------------------------------

/** The film between the cables, as it looks up from the field: pale panels, the net crossing under them. */
const net = (g: Ctx): void => {
  const n = 1024;
  g.fillStyle = '#dfe6ee';
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 36; i++) for (let j = 0; j < 3; j++) {
    const v = 206 + ((i * 37 + j * 91) % 38);
    g.fillStyle = `rgb(${v},${v + 5},${v + 11})`;
    g.fillRect((i * n) / 36, (j * n) / 3, n / 36, n / 3);
  }
  g.strokeStyle = '#a9b1bb';
  g.lineWidth = 2;
  for (let i = 0; i <= 36; i++) {
    g.beginPath();
    g.moveTo((i * n) / 36, 0);
    g.lineTo((i * n) / 36, n);
    g.stroke();
  }
  g.strokeStyle = '#737d89';
  g.lineWidth = 2.6;
  for (let k = -9; k <= 18; k++) for (const s of [1, -1]) {
    g.beginPath();
    g.moveTo(s > 0 ? k * 114 : n - k * 114, 0);
    g.lineTo(s > 0 ? k * 114 + n * 0.62 : n - k * 114 - n * 0.62, n);
    g.stroke();
  }
};
export interface Roof {
  /** 0 noon to 1 night. */
  night(n: number): void;
}
export function* buildRoof(b: DistrictBuilder): Generator<string, Roof> {
  const canvas = b.res.canvas(1024, 1024);
  net(canvas.getContext('2d') as Ctx);
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const film = b.res.material(new THREE.MeshBasicMaterial({ map, vertexColors: true }));
  yield 'stadium film';
  const pale = new Sheeting();
  const deck = new Sheeting();
  const lamps = new Sheeting();
  const step = 3 * DEG;
  for (let i = 0; i < 120; i++) {
    const [t0, t1] = [i * step, (i + 1) * step];
    const c = (t: number, k: number): number => {
      const [x, z] = outOf(t, paleR(t) * k);
      return pale.at([x, TOP - 0.6 + 1.7 * (1 - k * k), z], [0, -1, 0], x / 214 + 0.5, z / 214 + 0.5);
    };
    const rings = [0, 0.3, 0.55, 0.78, 1];
    for (let k = 1; k < rings.length; k++) {
      if (k === 1) pale.tri(c(t0, 0), c(t0, rings[1]), c(t1, rings[1]));
      else pale.quad(c(t0, rings[k - 1]), c(t0, rings[k]), c(t1, rings[k]), c(t1, rings[k - 1]));
    }
    const q = (t: number, r: number, y: number): V3 => {
      const [x, z] = outOf(t, r);
      return [x, y, z];
    };
    const [r0, r1, e0, e1] = [paleR(t0), paleR(t1), coreR(t0) + 0.3, coreR(t1) + 0.3];
    deck.flat(q(t1, r1, TOP - 0.1), q(t0, r0, TOP - 0.1), q(t0, e0, TOP - 0.1), q(t1, e1, TOP - 0.1), TONE.under);
    // the steel ring the cables pull on, and a walk under it with the lights
    deck.flat(q(t0, r0, TOP - 2.1), q(t1, r1, TOP - 2.1), q(t1, r1, TOP - 0.4), q(t0, r0, TOP - 0.4), C.front);
    deck.flat(q(t1, r1, TOP - 2.1), q(t0, r0, TOP - 2.1), q(t0, r0 + 2.4, TOP - 2.1), q(t1, r1 + 2.4, TOP - 2.1), C.dark);
    deck.flat(q(t1, r1 + 2.4, TOP - 2.1), q(t0, r0 + 2.4, TOP - 2.1), q(t0, r0 + 2.4, TOP - 0.1), q(t1, r1 + 2.4, TOP - 0.1), C.front);
    // trusses from the ring out to the wall
    if (i % 3 === 0) {
      const [w, y0] = [0.35 / r0, TOP - 1.7];
      deck.flat(q(t0 + w, r0 + 2.4, y0), q(t0 - w, r0 + 2.4, y0), q(t0 - w, e0, y0), q(t0 + w, e0, y0), C.dark);
      deck.flat(q(t0 - w, e0, y0), q(t0 - w, r0 + 2.4, y0), q(t0 - w, r0 + 2.4, TOP), q(t0 - w, e0, TOP), C.dark);
      deck.flat(q(t0 + w, r0 + 2.4, y0), q(t0 + w, e0, y0), q(t0 + w, e0, TOP), q(t0 + w, r0 + 2.4, TOP), C.dark);
    }
    if (i % 2 === 0) {
      const [w, y] = [0.9 / r0, TOP - 2.16];
      lamps.flat(q(t0 + w, r0 + 0.4, y), q(t0 - w, r0 + 0.4, y), q(t0 - w, r0 + 1.5, y), q(t0 + w, r0 + 1.5, y), [1, 0.98, 0.94]);
      lamps.flat(q(t0 - w, r0 - 0.04, y), q(t0 + w, r0 - 0.04, y), q(t0 + w, r0 - 0.04, y + 0.7), q(t0 - w, r0 - 0.04, y + 0.7), [1, 0.98, 0.94]);
    }
  }
  stand(b, 'stadium film', pale.geometry(), film);
  stand(b, 'stadium roof deck', deck.geometry(), wallPaint(b));
  stand(b, 'stadium floodlights', lamps.geometry(), b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })));
  yield 'stadium roof inside';
  // the name over the glass, bent along the wall
  const R = coreR(0) - 0.2;
  theName(b, 27, (l, dx, dy) => {
    for (const g of [l.face, l.side]) {
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const [x, z] = outOf((dx + p.getX(i)) / R, R - p.getZ(i));
        p.setXYZ(i, x, 43.1 + dy + p.getY(i), z);
      }
      g.applyMatrix4(placed(b));
      g.computeVertexNormals();
    }
    return l;
  });
  yield 'stadium name inside';
  const [day, dark] = [new THREE.Color(0xf4f7fb), new THREE.Color(0x232c3a)];
  return { night: (n) => void film.color.lerpColors(day, dark, n) };
}

// ---- what stands on the concourse and in the club ------------------------------------------------------------------------------------

const [BLACK, GREY, SILVER] = [0x1a1c20, 0x4a4e56, 0xa9afb8];
interface Stall {
  readonly name: string;
  readonly hint: string;
  readonly catalog: string;
  readonly color: string;
  readonly menu: readonly string[];
}
/** What the counters are called and which menu they open (stadiumCatalogs.ts). */
export const STALLS: Readonly<Record<string, Stall>> = {
  grill: { name: 'FOURTH AND SHORT RIB', hint: 'hot dogs, nachos, short rib', catalog: 'stadium-grill', color: '#c8452b', menu: ['HOT DOG  $14', 'NACHOS  $17', 'SHORT RIB  $21', 'PRETZEL  $12'] },
  beer: { name: 'TWO MINUTE WARNING', hint: 'beer, frozen drinks, water', catalog: 'stadium-beer', color: '#d9a21b', menu: ['TALL CAN  $18', 'DRAFT  $16', 'FROZEN  $22', 'WATER  $8'] },
  tacos: { name: 'BLITZ TACOS', hint: 'fish tacos, elote, horchata', catalog: 'stadium-tacos', color: '#2f8f5b', menu: ['FISH TACOS  $16', 'ELOTE  $11', 'QUESADILLA  $15', 'HORCHATA  $9'] },
  pizza: { name: 'OFFSIDE SLICE', hint: 'pizza by the slice, garlic knots', catalog: 'stadium-pizza', color: '#b3262b', menu: ['CHEESE  $12', 'PEPPERONI  $13', 'WHOLE PIE  $42', 'KNOTS  $9'] },
  smokes: { name: 'HALFTIME SMOKES', hint: 'packs, lighters, a cigar', catalog: 'stadium-smokes', color: '#6d7480', menu: ['A PACK  $19', 'MENTHOL  $19', 'CIGAR  $25', 'LIGHTER  $8'] },
  swag: { name: 'THE EQUIPMENT ROOM', hint: 'foam paws, caps, small jerseys', catalog: 'stadium-store', color: '#aeb5bf', menu: ['FOAM PAW  $20', 'CAP  $38', 'JERSEY  $95', 'TOWEL  $15'] },
};
const menuBoard = (q: Stall): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#101216' : '#15171c', 0, 0, w, h);
  fill(g, q.color, 0, 0, w, h * 0.05);
  q.menu.forEach((line, i) => type(g, line, w / 2, h * (0.2 + i * 0.22), w * 0.88, h * 0.15, { font: SANS, color: i % 2 ? '#cfd4db' : '#ffffff' }));
};
const shelf = (q: Stall): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#24272d' : '#1a1d22', 0, 0, w, h);
  const swag = q.catalog === 'stadium-store';
  for (let j = 0; j < 3; j++) {
    const y = h * (0.3 + j * 0.32);
    for (let i = 0; i < (swag ? 6 : 11); i++) {
      const x = w * (0.06 + (i * 0.9) / (swag ? 6 : 11));
      const c = swag ? ['#101114', '#c9ced6', '#101114', '#f2f4f8'][(i + j) % 4] : [q.color, '#e8dcc0', '#8b2f2a', '#cfd4db', '#3f6a8a'][(i * 3 + j) % 5];
      if (swag) fill(g, c, x, y - h * 0.24, w * 0.11, h * 0.22);
      else fill(g, c, x, y - h * (0.14 + ((i * 7 + j) % 3) * 0.03), w * 0.05, h * (0.14 + ((i * 7 + j) % 3) * 0.03));
    }
    fill(g, '#7d848d', w * 0.03, y, w * 0.94, h * 0.02);
  }
};
const fascia = (q: Stall): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#0d0e11' : '#121317', 0, 0, w, h);
  fill(g, q.color, 0, h * 0.86, w, h * 0.14);
  type(g, q.name, w / 2, h * 0.44, w * 0.93, h * 0.62, { font: SANS, color: '#ffffff' });
};

export interface Fittings {
  /** Faces for the television pictures: boards.ts lays the game's own screen on them. */
  readonly screens: Sheeting;
}

export function* buildFittings(b: DistrictBuilder): Generator<string, Fittings> {
  const k = Kit.of(b, 'block');
  const L = frameOf(b);
  const P = k.plain;
  const y = F0;
  const screens = new Sheeting();
  const staff: Stander[] = [];
  const sign = (text: string, w = 300, color = '#f4f6fa', bg = '#14161b'): Cell => k.art.cell(w, 44, (g, cw, ch) => {
    fill(g, bg, 0, 0, cw, ch);
    type(g, text, cw / 2, ch / 2, cw * 0.92, ch * 0.72, { font: SANS, color });
  });
  // ---- the counters
  const cells = new Map<string, { menu: Cell; shelf: Cell; name: Cell }>();
  for (const [id, q] of Object.entries(STALLS)) cells.set(id, { menu: k.art.cell(150, 110, menuBoard(q)), shelf: k.art.cell(200, 110, shelf(q)), name: k.art.cell(420, 56, fascia(q)) });
  for (const [i, c] of COUNTERS.entries()) {
    const q = STALLS[c.id];
    const art = cells.get(c.id)!;
    const [front, back] = [radiusAt(c.t, COUNTER.front), radiusAt(c.t, COUNTER.back)];
    const F = facing(L, c.t, front);
    const deep = back - front - 0.35;
    const w = c.w / 2;
    box(P, F, -w, w, y, y + COUNTER.h - 0.06, -0.82, 0, BLACK, false);
    box(k.metal, F, -w - 0.05, w + 0.05, y + COUNTER.h - 0.06, y + COUNTER.h, -0.88, 0.06, SILVER, false);
    wall(k.glow, F, -w, 0.012, w, 0.012, y + 0.86, y + 0.94, parseInt(q.color.slice(1), 16));
    for (const s of [-1, 1]) box(P, F, s * w - 0.15, s * w + 0.15, y, CEIL - 0.42, -deep, 0.1, GREY);
    box(P, F, -w, w, CEIL - 1.5, CEIL - 0.45, -0.5, 0.12, BLACK);
    hangCell(k.art, art.name, F, 0, CEIL - 1.46, Math.min(c.w - 0.8, 8.4), 1, 0.135);
    box(k.glow, F, -w + 0.2, w - 0.2, CEIL - 1.56, CEIL - 1.5, -0.3, -0.12, 0xfff0d8);
    // the kitchen: shelves under the boards, a worktop, a till on the counter
    const n = Math.floor((c.w - 1) / 3);
    for (let j = 0; j < n; j++) {
      const u = (j - (n - 1) / 2) * 3;
      hangCell(k.art, art.menu, F, u, y + 2.35, 2.5, 1.4, -deep + 0.22);
      hangCell(k.art, art.shelf, F, u, y + 0.95, 2.7, 1.3, -deep + 0.02);
    }
    box(k.metal, F, -w + 0.4, w - 0.4, y, y + 0.92, -deep, -deep + 0.6, SILVER, false);
    for (const u of [-w * 0.45, w * 0.45]) {
      box(P, F, u - 0.18, u + 0.18, y + COUNTER.h, y + COUNTER.h + 0.28, -0.5, -0.3, BLACK);
      const [x, z] = F.g(u, -1.45);
      staff.push({ x, y, z, yaw: F.yaw, pose: i % 2 ? 'talk' : 'free', look: { top: 0x1b1d22 } });
    }
    const [p, e] = [worldOf(b, F, -w + 0.7, y, 0.45), worldOf(b, F, w - 0.7, y, 0.45)];
    b.shopSpots.push({ kind: 'store', catalog: q.catalog, position: p, end: e, radius: 1.8, label: title(q.name), hint: q.hint });
    b.light(0xffe6c4, 7, 11, ...F.p(0, y + 3.2, 1.6));
    if (i % 3 === 2) yield 'stadium counters';
  }
  // ---- columns down the middle, a television on every other one, a bin at its foot
  COLUMNS.forEach(([x, z], i) => {
    const t = Math.atan2(x, -z);
    const F = L.at(x, z, -t);
    k.stone.post(...L.g(x, z), 0.5, y, CEIL, 0x6d7178, 14);
    k.metal.post(...L.g(x, z), 0.52, y + 1.1, y + 1.18, SILVER, 14);
    if (i % 2) return;
    for (const s of [1, -1]) {
      const G = s > 0 ? F : F.turn(0, 0, 2);
      box(P, G, -1.15, 1.15, y + 2.45, y + 3.72, 0.5, 0.62, BLACK);
      tv(screens, L, G, 0, y + 2.52, 2.16, 1.14, 0.63);
    }
  });
  yield 'stadium columns';
  // ---- hung from the ring round the roof: clusters of speakers, each a curved string of boxes
  for (let i = 0; i < 18; i++) {
    const t = (i + 0.5) * 20 * DEG;
    const F = facing(L, t, paleR(t) - 1.4).turn(0, 0, 2);
    for (const u of [-1.3, 1.3]) for (let j = 0; j < 8; j++) box(P, F, u - 0.62, u + 0.62, 42.4 - j * 0.62, 42.95 - j * 0.62, -0.1 - j * j * 0.045, 0.75 - j * j * 0.045, 0x8d939c);
    for (const u of [-1.3, 1.3]) k.metal.bar(F.p(u, 42.9, 0.3), F.p(u, TOP - 1.9, 0.3), 0.08, 0x5b6068);
  }
  // ---- the sections over the ways through, and rooms that are shut tonight
  for (let a = 0; a < AISLES; a++) if (isVom(a)) {
    const F = facing(L, AISLE_T[a], radiusAt(AISLE_T[a], CONCOURSE.s0) + 0.07).turn(0, 0, 2);
    hangCell(k.art, sign(`SECTION ${101 + a}`, 170), F, 0, 9.78, 3, 0.78, 0);
    for (const s of [-1, 1]) {
      box(k.glow, F, s * 1.68 - 0.04, s * 1.68 + 0.04, y + 0.1, 9.7, -0.01, 0.03, 0xf2f5fa);
      hangCell(k.art, wayTo(k, a), F, s * 2.9, y + 1.2, 1.5, 1.5, 0.03);
    }
  }
  for (const [t, who] of SHUT) {
    const F = facing(L, t * DEG, radiusAt(t * DEG, CONCOURSE.s1) - 0.12);
    box(P, F, -2.6, 2.6, y, y + 3.1, -0.1, 0.05, GREY, false);
    hangCell(k.art, sign(`RESTROOM  ${who}`, 300), F, 0, y + 2.45, 4.4, 0.56, 0.07);
    for (const s of [-1, 1]) {
      box(P, F, s * 1.1 - 0.62, s * 1.1 + 0.62, y, y + 2.2, 0.05, 0.1, 0x30343b, false);
      box(k.metal, F, s * 1.1 - 0.5, s * 1.1 + 0.5, y + 0.95, y + 1.05, 0.1, 0.14, SILVER);
    }
    // a yellow board on the floor says why nobody goes in
    box(P, F, -0.36, 0.36, y, y + 0.78, 0.55, 0.62, 0xf2c21c);
    hangCell(k.art, closed(k), F, 0, y + 0.06, 0.66, 0.68, 0.63);
    solid(b, F, -0.36, 0.36, 0.5, 0.66, y, y + 0.78);
  }
  yield 'stadium signs';
  // ---- what is painted on the wall between the counters
  for (const [i, t] of [24, 39.5, 56.5, 74, 98.5, 119, 137, 152.5, 171.5, 188.5, 205.5, 224, 246, 267, 291, 312.5, 335].entries()) {
    if (SHUT.some(([q]) => Math.abs(q - t) < 3.4)) continue;
    const F = facing(L, t * DEG, radiusAt(t * DEG, CONCOURSE.s1) - 0.55);
    hangCell(k.art, mural(k, i % MURALS.length), F, 0, y + 1.35, 5.4, 2.7, 0);
  }
  // ---- rings of light under the concourse's ceiling and in the lobby
  for (const s of [28.4, 37.6]) for (let i = 0; i < 90; i++) {
    const t = (i + 0.5) * 4 * DEG;
    const F = facing(L, t, radiusAt(t, s));
    if (Math.abs(outOf(t, radiusAt(t, s))[0]) < 21.5 && Math.cos(t) > 0) continue;
    box(k.glow, F, -1.5, 1.5, CEIL - 0.1, CEIL - 0.02, -0.09, 0.09, 0xfff3e0);
  }
  for (let j = 0; j < 7; j++) for (const u of [-10, 0, 10]) {
    const z = -92 - j * 5.6;
    box(k.glow, L, u - 2.4, u + 2.4, CEIL - 0.1, CEIL - 0.02, z - 0.09, z + 0.09, 0xfff3e0);
  }
  // ---- the lobby: the way on in big letters over the first way through, posters by the doors
  const H = L.at(0, -coreR(0) + 0.25);
  hangCell(k.art, sign('LAS VEGAS SAYS GOOD NIGHT', 430), H, 0, 10.05, 11, 0.92, 0);
  for (const s of [-1, 1]) for (const [n, u] of [[0, 11.5], [1, 16.5], [2, 21.5]] as const) hangCell(k.art, poster(k, n), H, s * u, y + 1.35, 3.6, 2.7, 0.9 + (u * u) / 400);
  yield 'stadium lobby';
  // ---- doors: standing open, two glass leaves folded against every post
  const glass = b.res.material(new THREE.MeshStandardMaterial({ color: 0x8ea3b8, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.25, depthWrite: false }));
  const leaves = new Sheeting();
  for (const h of HALLS) {
    const { n, from, to } = DOOR_POSTS;
    const count = h.half > 6 ? n + 2 : n;
    for (let i = 0; i <= count; i++) {
      const c = -h.half + (2 * h.half * i) / count;
      const F = L.at(...fromHall(h, hallFront(h), c), Math.PI - h.t);
      const inset = i === 0 ? -0.09 : i === count ? 0.09 : 0;
      const fy = h.y + 0.05;
      box(k.metal, F, inset - 0.07, inset + 0.07, fy, fy + 2.75, -to - 0.02, -to + 0.12, 0x2c3037);
      for (const s of [-1, 1]) {
        if ((i === 0 && s > 0) || (i === count && s < 0)) continue;
        const u = inset + s * 0.06;
        for (const [y0, y1] of [[fy, fy + 0.1], [fy + 2.5, fy + 2.6]] as const) box(k.metal, F, u - 0.02, u + 0.02, y0, y1, -from, -to, 0x2c3037);
        box(k.metal, F, u - 0.02, u + 0.02, fy, fy + 2.6, -from, -from + 0.06, 0x2c3037);
        box(k.metal, F, u - 0.04, u + 0.04, fy + 0.85, fy + 1.35, -from + 0.12, -from + 0.17, SILVER);
        const at = (v: number, yy: number): V3 => {
          const [gx, gz] = fromHall(h, hallFront(h) + v, c - u);
          return [gx, yy, gz];
        };
        leaves.flat(at(-from, fy + 0.1), at(-to, fy + 0.1), at(-to, fy + 2.5), at(-from, fy + 2.5));
        leaves.flat(at(-to, fy + 0.1), at(-from, fy + 0.1), at(-from, fy + 2.5), at(-to, fy + 2.5));
      }
    }
    // the hall's own light, and the way on
    const mid = L.at(...fromHall(h, hallFront(h) - 7, 0), Math.PI - h.t);
    b.light(0xfff0dc, 7, 18, ...mid.p(0, h.y + 1.9, 0));
    if (h.y) continue;
    for (let j = 0; j < 2; j++) box(k.glow, mid.at(0, -j * 2.6 + 1.6), -h.half + 1, h.half - 1, h.y + HALL_H.room - 0.1, h.y + HALL_H.room - 0.03, -0.09, 0.09, 0xfff3e0);
    const end = facing(L, h.t, hallBack(h) - 0.3).turn(0, 0, 2);
    hangCell(k.art, sign('CONCOURSE   SEATS   FOOD', 380), end, 0, CEIL - 0.95, 6.4, 0.72, 0.02);
    box(P, end, -h.half, h.half, CEIL - 1.05, CEIL, -0.2, 0, BLACK);
  }
  const pane = stand(b, 'stadium door glass', leaves.geometry(), glass);
  pane.renderOrder = 2;
  yield 'stadium doors open';
  yield* clubRoom(b, k, L, staff, sign);
  standers(b, 'stadium-staff', staff);
  yield 'stadium staff';
  yield* k.finish();
  return { screens };
}
/** A television's face, laid out in the stadium's frame for the board's own picture. */
function tv(s: Sheeting, L: Frame, F: Frame, u: number, y: number, w: number, h: number, v: number): void {
  // (the sheeting is put in its place later: back to the stadium's own numbers here)
  const [c, n] = [Math.cos(-L.yaw), Math.sin(-L.yaw)];
  const at = (uu: number, yy: number): V3 => {
    const [x, z] = F.g(uu, v);
    const [dx, dz] = [x - L.x, z - L.z];
    return [dx * c + dz * n, yy, dz * c - dx * n];
  };
  const nn: V3 = [0, 0, 1];
  s.quad(s.at(at(u - w / 2, y), nn, 0.19, 0), s.at(at(u + w / 2, y), nn, 0.81, 0), s.at(at(u + w / 2, y + h), nn, 0.81, 1), s.at(at(u - w / 2, y + h), nn, 0.19, 1));
}
const title = (s: string): string => s.toLowerCase().replace(/(^|\s)\S/g, (q) => q.toUpperCase()).replace(/ (?:And|Of|The|At|On)(?= )/g, (q) => q.toLowerCase());

/** Where the restrooms are (degrees round the building), all of them shut tonight. */
const SHUT = [[20, 'MEN'], [57, 'WOMEN'], [100, 'EVERYONE'], [137, 'MEN'], [170, 'WOMEN'], [226, 'EVERYONE'], [246, 'WOMEN'], [292, 'MEN'], [313, 'WOMEN']] as const;
const MURALS = [
  ['LAS VEGAS', 'SINCE 2020, INDOORS SINCE THE FIRST SUMMER'],
  ['LOUDER', 'THE ROOF CAN TAKE IT'],
  ['SILVER', 'AND THE OTHER ONE'],
  ['65,000', 'SEATS, AND EVERY ONE OF THEM A BED'],
] as const;
const mural = (k: Kit, n: number): Cell => cellOf(k, `mural${n}`, 216, 108, (g, w, h) => {
  fill(g, n % 2 ? '#c3c9d1' : '#121317', 0, 0, w, h);
  g.save();
  g.globalAlpha = 0.5;
  g.fillStyle = n % 2 ? '#a4abb5' : '#262a31';
  for (let i = -2; i < 9; i++) {
    g.beginPath();
    g.moveTo(i * 34, h);
    g.lineTo(i * 34 + 16, h);
    g.lineTo(i * 34 + 70, 0);
    g.lineTo(i * 34 + 54, 0);
    g.fill();
  }
  g.restore();
  type(g, MURALS[n][0], w / 2, h * 0.44, w * 0.86, h * 0.5, { font: SANS, color: n % 2 ? '#121317' : '#f1f3f6' });
  type(g, MURALS[n][1], w / 2, h * 0.83, w * 0.86, h * 0.13, { font: SANS, color: n % 2 ? '#8a1f12' : '#ff8a3c' });
});

const once = new WeakMap<Kit, Map<string, Cell>>();
const cellOf = (k: Kit, key: string, w: number, h: number, draw: Paint): Cell => {
  let m = once.get(k);
  if (!m) once.set(k, (m = new Map()));
  let c = m.get(key);
  if (!c) m.set(key, (c = k.art.cell(w, h, draw)));
  return c;
};
/** A plan of the bowl with a dot where one is. */
const wayTo = (k: Kit, aisle: number): Cell => cellOf(k, `way${aisle}`, 90, 90, (g, w, h) => {
  fill(g, '#1b1d22', 0, 0, w, h);
  g.strokeStyle = '#9aa1aa';
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(w / 2, h / 2, w * 0.33, h * 0.4, 0, 0, TAU);
  g.stroke();
  fill(g, '#3f8a34', w * 0.39, h * 0.32, w * 0.22, h * 0.36);
  const t = AISLE_T[aisle];
  g.fillStyle = '#ff5a2a';
  g.beginPath();
  g.arc(w / 2 + Math.sin(t) * w * 0.33, h / 2 - Math.cos(t) * h * 0.4, 6, 0, TAU);
  g.fill();
});
const closed = (k: Kit): Cell => cellOf(k, 'closed', 66, 68, (g, w, h) => {
  fill(g, '#f2c21c', 0, 0, w, h);
  type(g, 'CLOSED', w / 2, h * 0.3, w * 0.86, h * 0.26, { font: SANS, color: '#16171a' });
  type(g, 'FOR CLEANING', w / 2, h * 0.58, w * 0.86, h * 0.18, { font: SANS, color: '#16171a' });
  type(g, 'SINCE 2 PM', w / 2, h * 0.8, w * 0.7, h * 0.13, { font: SANS, color: '#16171a' });
});
const POSTERS = [
  { a: '#c9ced6', b: '#101114', top: 'GAME DAY', low: 'EVERY SEAT HAS A LAP' },
  { a: '#c41230', b: '#1a0608', top: 'MAKE NOISE', low: 'HISSING COUNTS' },
  { a: '#ff8a1c', b: '#221005', top: 'THE TORCH', low: 'UPSTAIRS, MIND YOUR TAIL' },
] as const;
const poster = (k: Kit, n: number): Cell => cellOf(k, `poster${n}`, 160, 120, (g, w, h) => {
  const q = POSTERS[n];
  const s = g.createLinearGradient(0, 0, w, h);
  s.addColorStop(0, q.b);
  s.addColorStop(1, '#30343b');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  // a ball in flight, or the torch
  g.save();
  g.translate(w * 0.5, h * 0.42);
  g.rotate(-0.5);
  g.fillStyle = q.a;
  g.beginPath();
  g.ellipse(0, 0, w * 0.2, h * 0.14, 0, 0, TAU);
  g.fill();
  g.fillStyle = q.b;
  g.fillRect(-w * 0.08, -1.5, w * 0.16, 3);
  for (let i = -3; i <= 3; i++) g.fillRect(i * w * 0.024 - 1, -5, 2, 10);
  g.restore();
  type(g, q.top, w / 2, h * 0.74, w * 0.9, h * 0.2, { font: SANS, color: '#ffffff' });
  type(g, q.low, w / 2, h * 0.9, w * 0.86, h * 0.09, { font: SANS, color: q.a });
});

/** The club: the torch, its bar with fourteen stools, couches that look at the Strip. */
function* clubRoom(b: DistrictBuilder, k: Kit, L: Frame, staff: Stander[], sign: (t: string, w?: number, c?: string, bg?: string) => Cell): Generator<string> {
  const y = LEVEL.club;
  const P = k.plain;
  const { z, bar0, bar1, h } = TORCH_AT;
  const silver = lit(b, { color: 0xc3c9d1, emissive: 0x7f8896, roughness: 0.32, metalness: 0.6 }, 0.22, 0.3);
  const torch = torchShape(0, y, z);
  torch.deleteAttribute('color');
  stand(b, 'stadium torch', torch, silver);
  stand(b, 'stadium torch mouth', torchMouth(0, y, z), b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })));
  // ---- the round bar
  const n = 32;
  const q = (i: number, r: number): readonly [number, number] => {
    const a = (i / n) * TAU;
    return [Math.sin(a) * r, z - Math.cos(a) * r];
  };
  for (let i = 0; i < n; i++) {
    const [o0, o1, i0, i1] = [q(i, bar1), q(i + 1, bar1), q(i, bar0), q(i + 1, bar0)];
    const p = ([x, zz]: readonly [number, number], yy: number): readonly [number, number, number] => L.p(x, yy, zz);
    // (seen from outside the ring, the bearing grows to the left)
    P.quad(p(o1, y), p(o0, y), p(o0, y + h), p(o1, y + h), 0x24272c, 0, 0, 0, 0);
    P.quad(p(i0, y), p(i1, y), p(i1, y + h), p(i0, y + h), 0x24272c, 0, 0, 0, 0);
    k.metal.quad(p(o1, y + h), p(o0, y + h), p(i0, y + h), p(i1, y + h), 0xb9bfc8, 0, 0, 0, 0);
    const [g0, g1] = [q(i, bar1 + 0.015), q(i + 1, bar1 + 0.015)];
    k.glow.quad(p(g1, y + h - 0.2), p(g0, y + h - 0.2), p(g0, y + h - 0.1), p(g1, y + h - 0.1), 0xff9a3c);
    // bottles round the torch's foot
    const [s0, s1] = [q(i, 2.95), q(i + 1, 2.95)];
    P.quad(p(s1, y), p(s0, y), p(s0, y + 1.3), p(s1, y + 1.3), 0x1c1e22, 0, 0, 0, 0);
    if (i % 2 === 0) for (const e of [0.25, 0.75]) {
      const [bx, bz] = q(i + e * 2, 3.02);
      k.glow.post(...L.g(bx, bz), 0.05, y + 1.3, y + 1.62, [0xc97a2a, 0x7fae5a, 0xd9c48a, 0x8a3b2a][(i / 2 + (e > 0.5 ? 1 : 0)) % 4], 6, 0.02);
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * TAU;
    const [x, zz] = [Math.sin(a) * (bar1 + 0.62), z - Math.cos(a) * (bar1 + 0.62)];
    const [gx, gz] = L.g(x, zz);
    k.metal.post(gx, gz, 0.03, y, y + 0.68, SILVER, 6);
    k.metal.post(gx, gz, 0.2, y, y + 0.03, SILVER, 10);
    P.post(gx, gz, 0.19, y + 0.68, y + 0.76, 0x17181b, 12);
    b.seat({ kind: 'stool', x: gx, y, z: gz, h: 0.76, yaw: STADIUM_YAW - a, serves: 'The Torch Bar' });
  }
  for (const a of [0.6, 2.7, 4.6]) {
    const [x, zz] = L.g(Math.sin(a) * 3.85, z - Math.cos(a) * 3.85);
    staff.push({ x, y, z: zz, yaw: STADIUM_YAW + Math.PI - a, pose: 'free', look: { top: 0x1b1d22 } });
  }
  const [wx, wz] = toWorld(0, z);
  b.shopSpots.push({ kind: 'bar', catalog: 'stadium-torch', position: new THREE.Vector3(wx, y, wz), radius: bar1 + 1.5, label: 'The Torch Bar', hint: 'cocktails at the foot of the torch' });
  b.light(0xff9a4a, 46, 34, ...L.p(1.6, y + 19.5, z));
  b.light(0xffe0b8, 20, 20, ...L.p(0, y + 5, z + 9));
  yield 'stadium torch bar';
  // ---- couches in rows of two, their faces to the glass; low tables; a carpet under each group
  for (const u of [-34, -26, 26, 34]) {
    const zz = -(Math.sqrt(132 ** 2 - u * u) - 2.4);
    const F = L.at(u, zz, Math.PI - Math.atan2(u, -zz) * 0.6);
    couch(b, k, F, y);
    box(P, F, -0.7, 0.7, y + 0.34, y + 0.4, 1.5, 2.1, 0x8d939c);
    box(P, F, -0.1, 0.1, y, y + 0.34, 1.7, 1.9, BLACK);
    solid(b, F, -0.7, 0.7, 1.5, 2.1, y, y + 0.4, false);
  }
  for (const u of [-9.5, 9.5]) couch(b, k, L.at(u, -132.5, Math.PI), y);
  // tall tables by the rail over the field
  for (const u of [-30, -24, -8, 0, 8, 24, 30]) {
    const zz = u === 0 || Math.abs(u) === 8 ? -103.6 : -101;
    const [x, zw] = L.g(u, zz);
    k.metal.post(x, zw, 0.04, y, y + 1.02, SILVER, 6);
    k.metal.post(x, zw, 0.26, y, y + 0.03, SILVER, 12);
    P.post(x, zw, 0.36, y + 1.02, y + 1.07, 0x17181b, 16);
    b.collider(x - 0.1, x + 0.1, zw - 0.1, zw + 0.1, y, y + 1.07, true);
  }
  // the rails round the wells of the flights
  for (const s of [-1, 1]) {
    const line = [[FLIGHTS.x0, FLIGHTS.head], [FLIGHTS.x0, FLIGHTS.open], [FLIGHTS.x1, FLIGHTS.open], [FLIGHTS.x1, FLIGHTS.head]] as const;
    for (let i = 1; i < line.length; i++) {
      const [a, e] = [line[i - 1], line[i]];
      for (const yy of [0.95, 0.5, 0.12]) k.metal.bar(L.p(s * a[0], y + yy, a[1]), L.p(s * e[0], y + yy, e[1]), yy > 0.9 ? 0.07 : 0.03, SILVER);
      const m = Math.max(1, Math.round(Math.hypot(e[0] - a[0], e[1] - a[1]) / 2));
      for (let j = 0; j <= m; j++) k.metal.post(...L.g(s * (a[0] + ((e[0] - a[0]) * j) / m), a[1] + ((e[1] - a[1]) * j) / m), 0.03, y, y + 0.95, SILVER, 6);
    }
  }
  // what hangs over the club's floor: long lamps, and its name at both sides
  for (const u of [-28, -20, -12, 12, 20, 28]) box(k.glow, L, u - 0.08, u + 0.08, y + 6.2, y + 6.3, -127, -108, 0xffdfb4);
  for (const s of [-1, 1]) {
    const t = s * (CLUB.half - 0.004);
    const F = L.at(...outOf(t, 121), s > 0 ? -Math.PI / 2 - t : Math.PI / 2 - t);
    hangCell(k.art, sign('THE TORCH CLUB', 300), F, 0, y + 3.2, 10, 1.4, 0.1);
  }
  yield 'stadium couches';
}
function couch(b: DistrictBuilder, k: Kit, F: Frame, y: number): void {
  const P = k.plain;
  const c = 0x2f333a;
  box(P, F, -1.2, 1.2, y + 0.08, y + 0.42, -0.42, 0.42, c);
  box(P, F, -1.2, 1.2, y + 0.42, y + 0.86, -0.42, -0.2, 0x282b31);
  for (const s of [-1, 1]) box(P, F, s * 1.2 - (s > 0 ? 0.16 : 0), s * 1.2 + (s > 0 ? 0 : 0.16), y + 0.42, y + 0.62, -0.42, 0.42, 0x282b31);
  solid(b, F, -1.2, 1.2, -0.42, 0.42, y, y + 0.42, false);
  solid(b, F, -1.2, 1.2, -0.42, -0.2, y, y + 0.86);
  for (const u of [-0.55, 0.55]) {
    const [x, z] = F.g(u, 0.08);
    b.seat({ kind: 'bench', x, y, z, h: 0.42, yaw: F.yaw, furniture: true });
  }
}
