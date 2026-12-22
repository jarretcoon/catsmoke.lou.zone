/**
 * Everything in front of the stands: the lobby on the plaza's level, the atrium with its columns, balconies and moving stairs, the ring galleries at its
 * sides, and the two galleries over it. Drawn from the plan (plan.ts); the light is light.ts's.
 */
import * as THREE from 'three';
import { BANDS } from './light.ts';
import { counter } from './counters.ts';
import { Draft, K, polar } from './kit.ts';
import type { Gap, Rect, Rgb } from './kit.ts';
import {
  ATRIUM_HALF, BACK_OFF, BRIDGE, COLUMNS, COLUMN_R, COUNTERS, DOORS, DOOR_H, FIXTURES, FLIGHTS, HANDRAIL, HOLES, LANDING, LOBBY, PORTALS, PORTAL_H, PORTAL_HALF, R, RAIL_H, RING_HALF, RISER,
  SLAB, TABLES, TABLE_R, WALL_IN, WALL_OUT, Y,
} from './plan.ts';
import type { Flight } from './plan.ts';

const WHITE: Rgb = [0.72, 0.75, 0.8];
const DARK: Rgb = [0.035, 0.04, 0.05];
const BLACK: Rgb = [0.012, 0.013, 0.017];
/** The polished stone (light.ts lays the slabs). */
const STONE: Rgb = [0.115, 0.122, 0.145];
const STEEL: Rgb = [0.3, 0.32, 0.36];
const CARPET: Rgb = [0.05, 0.055, 0.075];
const GOLD: Rgb = [1, 0.62, 0.22];
const ICE: Rgb = [0.55, 0.85, 1];

const holesAt = (y: number): Rect[] => HOLES.filter((h) => h.y === y).map((h) => [h.t0, h.t1, h.s0, h.s1]);
const portals = (floor: number): Gap[] => PORTALS.map((phi) => ({ phi, half: PORTAL_HALF, y0: floor, y1: floor + PORTAL_H }));

/** The rim of a floor's opening: the slab's edge below, a glass rail with a lit cap round it. */
function rims(d: Draft): void {
  for (const h of HOLES) {
    const mid: [number, number] = [(h.t0 + h.t1) / 2, (h.s0 + h.s1) / 2];
    const c: Array<[number, number]> = [[h.t0, h.s0], [h.t1, h.s0], [h.t1, h.s1], [h.t0, h.s1]];
    for (let i = 0; i < 4; i++) {
      const a = c[i];
      const b = c[(i + 1) % 4];
      d.plane(a, b, h.y - SLAB, h.y, mid, WHITE);
      if (a[0] === b[0] && a[0] === h.open) continue;
      rail(d, a, b, h.y);
    }
  }
}
/** A solid parapet with a line of light under its cap. */
function rail(d: Draft, a: readonly [number, number], b: readonly [number, number], y: number): void {
  const w = Math.abs(a[0] - b[0]);
  const l = Math.abs(a[1] - b[1]);
  const t = (a[0] + b[0]) / 2;
  const s = (a[1] + b[1]) / 2;
  d.box(t, y, s, Math.max(0.1, w), RAIL_H - 0.12, Math.max(0.1, l), 0, WHITE, K.paint, 0, 'b');
  d.box(t, y + RAIL_H - 0.12, s, Math.max(0.1, w), 0.05, Math.max(0.1, l), 0, ICE, K.shine, 0.7, 'b');
  d.box(t, y + RAIL_H - 0.07, s, Math.max(0.16, w + 0.06), 0.07, Math.max(0.16, l + 0.06), 0, STEEL);
}

function lobby(d: Draft): void {
  const [p0, p1] = LOBBY;
  const top = Y.l2 - SLAB;
  d.sector(R.lobbyIn, WALL_IN, p0, p1, 0.04, true, STONE, K.floor, { rings: 6 });
  d.sector(R.lobbyIn, WALL_IN, p0, p1, top, false, DARK, K.ceiling, { holes: holesAt(Y.l2) });
  d.wall(R.lobbyIn, p0, p1, 0, top, true, WHITE, K.wash);
  const doors: Gap[] = DOORS.map((x) => ({ phi: x.phi, half: x.half, y0: 0, y1: DOOR_H }));
  d.wall(WALL_IN, p0, p1, 0, top, false, WHITE, K.wash, { gaps: doors });
  for (const p of [p0, p1]) d.plane(polar(R.lobbyIn, p), polar(WALL_IN, p), 0, top, polar(60, 0), WHITE, K.wash);
  for (const x of DOORS) {
    // the doorway through the wall: its cheeks and lintel, and ribs of light from the doors into the hall
    for (const side of [-1, 1]) {
      const a = polar(WALL_IN - 0.02, x.phi + (side * x.half) / WALL_IN);
      const b = polar(WALL_OUT + 0.02, x.phi + (side * x.half) / WALL_OUT);
      d.plane(a, b, 0, DOOR_H, polar(WALL_OUT, x.phi), STEEL);
    }
    d.sector(WALL_IN, WALL_OUT, x.phi - x.half / WALL_IN, x.phi + x.half / WALL_IN, DOOR_H, false, ICE, K.shine, { u: 0.5 });
    d.sector(WALL_IN, WALL_OUT + 0.05, x.phi - x.half / WALL_IN, x.phi + x.half / WALL_IN, 0.05, true, STONE, K.floor);
    for (let i = 0; i < 6; i++) rib(d, x.phi, WALL_IN - 1.2 - i * 1.7, x.half + 0.9, 5.25);
  }
  // white fins along the inner wall, in fours, between the first stand's columns of light
  for (let i = 0; i < 22; i++) {
    const phi = p0 + ((i + 0.5) / 22) * (p1 - p0);
    d.boxAt(phi, R.lobbyIn + 0.12, 0, 0.12, top, 0.24, WHITE, K.wash, 0.8, 'tb');
  }
}

/** A hanging rib: a line of light across the ceiling that curves down at both ends and stops over people's heads. */
function rib(d: Draft, phi: number, r: number, half: number, y: number): void {
  const bend = 1.3;
  const pts: Array<[number, number]> = [[-half, y - 2.6]];
  for (let i = 0; i <= 6; i++) pts.push([-half + bend * (1 - Math.cos((i / 12) * Math.PI)), y - bend + bend * Math.sin((i / 12) * Math.PI)]);
  for (let i = 6; i >= 0; i--) pts.push([half - bend * (1 - Math.cos((i / 12) * Math.PI)), y - bend + bend * Math.sin((i / 12) * Math.PI)]);
  pts.push([half, y - 2.6]);
  const [t0, s0] = polar(r, phi);
  const at = (x: number, yy: number, o: number): [number, number, number] => [t0 + x * Math.cos(phi) + o * Math.sin(phi), yy, s0 - x * Math.sin(phi) + o * Math.cos(phi)];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0);
    // inward normal of the curve
    const nx = (y1 - y0) / l;
    const ny = -(x1 - x0) / l;
    const n = [nx * Math.cos(phi), ny, -nx * Math.sin(phi)] as const;
    d.face([at(x0, y0, -0.09), at(x1, y1, -0.09), at(x1, y1, 0.09), at(x0, y0, 0.09)], n, ICE, K.shine, 1.5);
    for (const o of [-1, 1]) {
      const nn = [o * Math.sin(phi), 0, o * Math.cos(phi)] as const;
      d.face([at(x0, y0, o * 0.09), at(x1, y1, o * 0.09), at(x1 - nx * 0.24, y1 - ny * 0.24, o * 0.09), at(x0 - nx * 0.24, y0 - ny * 0.24, o * 0.09)], nn, WHITE);
    }
  }
}

/** One storey of a gallery's inner wall with its portals: the wall, the lit frames of the openings. */
function backWall(d: Draft, r: number, half: number, floor: number, top: number): void {
  d.wall(r, -half, half, floor, top, true, WHITE, K.wash, { gaps: portals(floor) });
  for (const phi of PORTALS) {
    for (const side of [-1, 1]) d.boxAt(phi + (side * (PORTAL_HALF + 0.09)) / r, r + 0.06, floor, 0.18, PORTAL_H + 0.18, 0.2, ICE, K.shine, 0.9, 'b');
    d.boxAt(phi, r + 0.06, floor + PORTAL_H, PORTAL_HALF * 2, 0.18, 0.2, ICE, K.shine, 0.9);
  }
}

function atrium(d: Draft): void {
  const A = ATRIUM_HALF;
  const G = RING_HALF;
  const holes2 = holesAt(Y.l2);
  // ---- the main floor
  d.sector(R.back2, R.front, -A, A, Y.l2 + 0.02, true, STONE, K.floor, { holes: holes2, rings: 6 });
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-G, -A] : [A, G];
    d.sector(R.back2, R.ring2, a, b, Y.l2 + 0.02, true, STONE, K.floor, { rings: 4 });
    d.sector(R.back2, R.ring2, a, b, Y.l3 - SLAB, false, DARK, K.ceiling);
    d.wall(R.ring2, a, b, Y.l2, Y.l3 - SLAB, false, WHITE, K.wash);
    // the fourth floor's side galleries
    d.sector(R.back4, R.ring2, a, b, Y.l4 + 0.02, true, CARPET, K.carpet);
    d.sector(R.back4, R.ring2, a, b, Y.l5 - SLAB, false, DARK, K.ceiling);
    d.wall(R.ring2, a, b, Y.l4, Y.l5 - SLAB, false, WHITE, K.wash);
    // their ends, toward the atrium and away from it
    const e = s * A;
    const inward: [number, number] = [0, 60];
    d.plane(polar(R.back2, e), polar(R.ring2, e), Y.l3 - SLAB, Y.l4, inward, WHITE);
    d.plane(polar(R.back4, e), polar(R.ring2, e), Y.l5 - SLAB, Y.l6, inward, WHITE);
    d.plane(polar(R.ring2, e), polar(R.front, e), Y.l2, Y.l6 - SLAB, inward, WHITE, K.wash);
    d.plane(polar(R.edge4, e), polar(R.ring2, e), Y.l4, Y.l4 + RAIL_H, inward, WHITE);
    d.plane(polar(R.edge4, e + (s * 0.2) / 60), polar(R.ring2, e + (s * 0.2) / 60), Y.l4, Y.l4 + RAIL_H, polar(60, s * G), WHITE);
    const f = s * G;
    for (const [r0, r1, y0, y1] of [[R.back2, R.ring2, Y.l2, Y.l3 - SLAB], [R.back4, R.ring2, Y.l4, Y.l5 - SLAB], [R.back6, R.ring6, Y.l6, Y.l7 - SLAB], [R.back7, R.ring6, Y.l7, Y.top]] as const)
      d.plane(polar(r0, f), polar(r1, f), y0, y1, inward, WHITE, K.wash);
  }
  // ---- the tall outer wall, open where the bridge comes in
  d.wall(R.front, -A, A, Y.l2, Y.l6 - SLAB, false, [0.2, 0.24, 0.34], K.pleats, { gaps: [{ phi: BRIDGE.phi, half: BRIDGE.half, y0: Y.l2, y1: Y.l2 + BRIDGE.h }], step: 1.5 });
  // ---- the balconies of the third, fourth and fifth floors
  backWall(d, R.back2, G, Y.l2, Y.l3 - SLAB);
  d.sector(R.back2, R.edge3, -A, A, Y.l3 - SLAB, false, WHITE, K.ceiling);
  d.sector(R.back2, R.edge3, -A, A, Y.l3 + 0.02, true, CARPET, K.carpet);
  d.wall(R.back2 + 0.1, -A, A, Y.l3, Y.l4 - SLAB, true, [0.1, 0.11, 0.14], K.wash);
  d.sector(R.back2, R.edge4, -A, A, Y.l4 - SLAB, false, WHITE, K.ceiling);
  d.sector(R.back4, R.edge4, -A, A, Y.l4 + 0.02, true, CARPET, K.carpet);
  backWall(d, R.back4, G, Y.l4, Y.l5 - SLAB);
  d.sector(R.back4, R.edge5, -A, A, Y.l5 - SLAB, false, WHITE, K.ceiling);
  d.sector(R.back4, R.edge5, -A, A, Y.l5 + 0.02, true, CARPET, K.carpet);
  d.wall(R.back4 + 0.1, -A, A, Y.l5, Y.l6 - SLAB, true, [0.1, 0.11, 0.14], K.wash);
  for (const [r, y0, y1] of BANDS) {
    const l4 = r === R.edge4;
    // (the fourth floor's band stops where the platform of the moving stairs joins)
    const a = Math.atan2(LANDING.t0, Math.sqrt(r * r - LANDING.t0 ** 2));
    const b = Math.atan2(LANDING.t1, Math.sqrt(r * r - LANDING.t1 ** 2));
    const parts: Array<[number, number, number]> = l4 ? [[-A, a, y1], [a, b, Y.l4 - SLAB], [b, A, y1]] : [[-A, A, y1]];
    for (const [p, q, top] of parts) {
      d.wall(r, p, q, y0, top, true, WHITE, K.band, { step: 2 });
      d.sector(r - 0.5, r + 0.04, p, q, y0, false, WHITE, K.paint, { step: 2 });
      d.wall(r - 0.5, p, q, y0, y0 + 1.1, false, WHITE, K.paint, { step: 2 });
      if (top < y1) continue;
      d.wall(r - 0.2, p, q, top - RAIL_H, top, false, WHITE, K.paint, { step: 2 });
      d.sector(r - 0.24, r + 0.06, p, q, top, true, STEEL, K.paint, { step: 2 });
    }
  }
  // the suites behind the third and fifth floors' balconies: closed glass fronts with a warm light behind
  for (const [r, y] of [[R.back2, Y.l3], [R.back4, Y.l5]] as const)
    for (let i = 0; i < 12; i++) {
      const phi = -A + ((i + 0.5) / 12) * 2 * A;
      d.boxAt(phi, r + 0.16, y + 0.2, 3.4, 2.7, 0.1, [0.75, 0.42, 0.18], K.shine, 0.16 + 0.1 * (i % 3), 'bt');
      for (const x of [-1.72, 0, 1.72]) d.boxAt(phi + x / r, r + 0.2, y, 0.08, 2.95, 0.14, STEEL);
    }
  // ---- the platform of the moving stairs
  const L = LANDING;
  const inner = (t: number): number => Math.sqrt(R.edge4 ** 2 - t * t) - 0.1;
  d.face([[L.t0, Y.l4 + 0.02, inner(L.t0)], [L.t1, Y.l4 + 0.02, inner(L.t1)], [L.t1, Y.l4 + 0.02, L.s1], [L.t0, Y.l4 + 0.02, L.s1]], [0, 1, 0], CARPET, K.carpet);
  d.face([[L.t0, Y.l4 - SLAB, inner(L.t0)], [L.t1, Y.l4 - SLAB, inner(L.t1)], [L.t1, Y.l4 - SLAB, L.s1], [L.t0, Y.l4 - SLAB, L.s1]], [0, -1, 0], WHITE);
  const sides: Array<[[number, number], [number, number]]> = [[[L.t0, inner(L.t0)], [L.t0, L.s1]], [[L.t0, L.s1], [L.t1, L.s1]], [[L.t1, L.s1], [L.t1, inner(L.t1)]]];
  for (const [a, b] of sides) {
    const out: [number, number] = [a[0] + b[0] - 15.7, a[0] === b[0] ? a[1] : 90];
    d.plane(a, b, Y.l4 - SLAB, Y.l4, out, WHITE);
  }
  const mouths = FLIGHTS.filter((f) => f.id === 'atrium' || f.id === 'high').sort((a, b) => a.s0 - b.s0);
  let s = inner(L.t0);
  for (const f of [...mouths, null]) {
    const to = f ? f.s0 : L.s1;
    if (to - s > 0.2) rail(d, [L.t0 + 0.1, s], [L.t0 + 0.1, to], Y.l4);
    if (f) s = f.s1;
  }
  rail(d, [L.t0, L.s1 - 0.1], [L.t1, L.s1 - 0.1], Y.l4);
  rail(d, [L.t1 - 0.1, L.s1], [L.t1 - 0.1, inner(L.t1) + 0.1], Y.l4);
  // ---- the columns, each with a ring of light at its head
  for (const [t, u] of COLUMNS) {
    d.drum(t, u, 0, Y.l6 - SLAB, COLUMN_R, COLUMN_R, 28, WHITE);
    d.drum(t, u, Y.l6 - SLAB - 1.5, Y.l6 - SLAB - 1.05, COLUMN_R + 0.32, COLUMN_R + 0.36, 28, ICE, K.shine, { u: 1.7, bottom: true });
    d.drum(t, u, Y.l6 - SLAB - 1.05, Y.l6 - SLAB, COLUMN_R + 0.4, COLUMN_R + 0.6, 28, WHITE);
  }
}

function galleries(d: Draft): void {
  const A = ATRIUM_HALF;
  const G = RING_HALF;
  const parts: Array<[number, number, number]> = [[-G, -A, R.ring6], [-A, A, R.front], [A, G, R.ring6]];
  for (const [a, b, r] of parts) {
    d.sector(R.back4, r, a, b, Y.l6 - SLAB, false, DARK, K.ceiling, { holes: holesAt(Y.l6) });
    d.sector(R.back6, r, a, b, Y.l6 + 0.02, true, CARPET, K.carpet, { holes: holesAt(Y.l6), rings: 5 });
    d.sector(R.back6, r, a, b, Y.l7 - SLAB, false, DARK, K.ceiling, { holes: holesAt(Y.l7) });
    d.wall(r, a, b, Y.l6, Y.l7 - SLAB, false, WHITE, K.wash);
    d.sector(R.back7, r, a, b, Y.l7 + 0.02, true, CARPET, K.carpet, { holes: holesAt(Y.l7), rings: 5 });
    d.sector(R.back7, r, a, b, Y.top, false, DARK, K.ceiling);
    d.wall(r, a, b, Y.l7, Y.top, false, WHITE, K.wash);
  }
  for (const s of [-1, 1]) for (const [y0, y1] of [[Y.l6, Y.l7 - SLAB], [Y.l7, Y.top]] as const) d.plane(polar(R.ring6, s * A), polar(R.front, s * A), y0, y1, [0, 60], WHITE, K.wash);
  backWall(d, R.back6, G, Y.l6, Y.l7 - SLAB);
  backWall(d, R.back7, G, Y.l7, Y.top);
}

/** The body of a pair of moving stairs: sides lit gold from inside, the black rubber rails, the soffit. (The steps move: `steps`.) */
function flight(d: Draft, f: Flight): void {
  const mid = (f.s0 + f.s1) / 2;
  const side = (s: number, w: number, to: number): void => {
    for (const o of [-1, 1]) {
      const at = s + (o * w) / 2;
      const n = [0, 0, o] as const;
      const strip = (a: number, b: number, c: Rgb, kind: number, u: number): void => d.face([[f.t0, f.y0 + a, at], [f.t1, f.y1 + a, at], [f.t1, f.y1 + b, at], [f.t0, f.y0 + b, at]], n, c, kind as 0, u);
      strip(-1.05, -0.35, STEEL, K.paint, 0);
      strip(-0.35, -0.22, GOLD, K.shine, 1.5);
      strip(-0.22, HANDRAIL - 0.12, GOLD, K.shine, o === to ? 0.34 : 0.2);
      strip(HANDRAIL - 0.12, HANDRAIL - 0.06, GOLD, K.shine, 1.8);
    }
    const n = Math.hypot(f.t1 - f.t0, f.y1 - f.y0);
    const up = [-(f.y1 - f.y0) / n, (Math.abs(f.t1 - f.t0) / n), 0] as [number, number, number];
    if (f.t1 < f.t0) up[0] = -up[0];
    const w2 = w / 2 + 0.03;
    d.face([[f.t0, f.y0 + HANDRAIL, s - w2], [f.t1, f.y1 + HANDRAIL, s - w2], [f.t1, f.y1 + HANDRAIL, s + w2], [f.t0, f.y0 + HANDRAIL, s + w2]], up, BLACK);
    for (const o of [-1, 1]) d.face([[f.t0, f.y0 + HANDRAIL, s + o * w2], [f.t1, f.y1 + HANDRAIL, s + o * w2], [f.t1, f.y1 + HANDRAIL - 0.07, s + o * w2], [f.t0, f.y0 + HANDRAIL - 0.07, s + o * w2]], [0, 0, o], BLACK);
  };
  side(f.s0, 0.16, -1);
  side(mid, 0.26, 0);
  side(f.s1, 0.16, 1);
  // the soffit, three lines of light along it
  const low = -1.05;
  const strips: Array<[number, number, Rgb, number]> = [[f.s0, f.s1, WHITE, 0]];
  for (const [a, b, c] of strips) d.face([[f.t0, f.y0 + low, a], [f.t1, f.y1 + low, a], [f.t1, f.y1 + low, b], [f.t0, f.y0 + low, b]], [0, -1, 0], c);
  for (const s of [f.s0 + 0.5, mid, f.s1 - 0.5]) d.face([[f.t0, f.y0 + low - 0.02, s - 0.04], [f.t1, f.y1 + low - 0.02, s - 0.04], [f.t1, f.y1 + low - 0.02, s + 0.04], [f.t0, f.y0 + low - 0.02, s + 0.04]], [0, -1, 0], GOLD, K.shine, 1.2);
  // the newels: the ends of the rails, and the comb plates
  for (const [t, yy] of [[f.t0, f.y0], [f.t1, f.y1]] as const) {
    const o = Math.sign(t === f.t0 ? f.t0 - f.t1 : f.t1 - f.t0) * 0.25;
    for (const s of [f.s0, mid, f.s1]) d.box(t + o, yy, s, 0.5, HANDRAIL, 0.16, 0, BLACK);
    d.face([[t - 0.7, yy + 0.035, f.s0], [t + 0.7, yy + 0.035, f.s0], [t + 0.7, yy + 0.035, f.s1], [t - 0.7, yy + 0.035, f.s1]], [0, 1, 0], STEEL);
  }
}

/** The moving steps of every flight as one instanced mesh; the shader of `stepMaterial` carries them (light.ts's material would leave them still). */
export function stepRows(): { geometry: THREE.BufferGeometry; count: number; place: (time: number, out: THREE.InstancedMesh) => void } {
  const d = new Draft();
  d.box(0, -0.2, 0, 0.44, 0.2, 1.08, 0, [0.22, 0.23, 0.25], K.paint, 0, 'b');
  d.box(0.2, 0.002, 0, 0.04, 0.004, 1.08, 0, [1, 0.75, 0.2], K.shine, 0.7, 'b');
  const lanes = FLIGHTS.flatMap((f) => {
    const n = Math.round((f.y1 - f.y0) / RISER);
    const mid = (f.s0 + f.s1) / 2;
    return [
      { f, n, s: (f.s0 + 0.12 + mid - 0.16) / 2, dir: 1 },
      { f, n, s: (mid + 0.16 + f.s1 - 0.12) / 2, dir: -1 },
    ];
  });
  const count = lanes.reduce((a, l) => a + l.n, 0);
  const m = new THREE.Matrix4();
  return {
    geometry: d.geometry(),
    count,
    place: (time, out) => {
      let i = 0;
      for (const { f, n, s, dir } of lanes) {
        const run = f.t1 - f.t0;
        const long = Math.abs(run) / n / 0.42;
        const slide = (((time * BELT * dir) / Math.abs(run)) * n) % 1;
        for (let k = 0; k < n; k++) {
          const u = Math.min(1, Math.max(0, (k + 0.5 + slide) / n));
          const lift = f.y0 + (f.y1 - f.y0) * Math.min(1, Math.max(0, u + 0.5 / n));
          m.makeScale(long * (run > 0 ? -1 : 1), 1, 1.0).setPosition(-(f.t0 + run * u), lift, s);
          m.elements[0] = long;
          out.setMatrixAt(i++, m);
        }
      }
      out.instanceMatrix.needsUpdate = true;
    },
  };
}
/** How fast the moving stairs run along the floor (m/s); a little quicker than the real ones. */
export const BELT = 1.1;

/** Chandeliers of hanging rings: two loose swirls at the sides and a chain between them. */
function rings(d: Draft): void {
  const put = (t: number, y: number, s: number, size: number, yaw: number, tilt: number): void => {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')).setPosition(-t, y, s);
    const seg = size > 1.6 ? 28 : 18;
    const flat = new THREE.RingGeometry(size * 0.72, size, seg);
    const back = flat.clone().rotateY(Math.PI);
    const w = size * 0.12;
    d.add(flat.translate(0, 0, w), m, [0.5, 0.52, 0.6]);
    d.add(back.translate(0, 0, -w), m, [0.5, 0.52, 0.6]);
    d.add(new THREE.CylinderGeometry(size, size, w * 2, seg, 1, true).rotateX(Math.PI / 2), m, [0.5, 0.52, 0.6]);
    // the inner face shines
    const inner = new THREE.CylinderGeometry(size * 0.72, size * 0.72, w * 2, seg, 1, true).rotateX(Math.PI / 2);
    const n = inner.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const ix = inner.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, a);
    }
    d.add(inner, m, [0.7, 0.86, 1], K.shine, 1.7);
    for (const x of [-0.6, 0.6]) d.box(t + x * size * 0.7 * Math.cos(yaw), y + size * 0.75, s, 0.02, Y.l6 - SLAB - y - size * 0.75, 0.02, 0, STEEL, K.paint, 0, 'tb');
  };
  for (const side of [-1, 1])
    for (let i = 0; i < 15; i++) {
      const a = i * 0.62;
      const rr = 3.1 + 0.5 * Math.sin(i * 1.3);
      put(side * (19.6 + rr * Math.cos(a) * 0.62), 12.5 + i * 1.15, 63.4 + rr * Math.sin(a) * 0.8, 0.75 + 0.045 * i, a + 0.6 * side, 0.22 * Math.sin(i));
    }
  for (let i = 0; i < 9; i++) put(-15 + i * 2.5, 27.4 - 3.4 * Math.sin((i / 8) * Math.PI), 60 + 0.7 * Math.sin(i * 1.1), 1.15 + 0.5 * Math.sin((i / 8) * Math.PI), 0.35 * Math.sin(i * 1.7) + 0.2, 0.1);
}

/** The glowing globes of the upper galleries and the lobby: a bright ball in a cage of thin bars. */
function globes(d: Draft): void {
  const put = (t: number, y: number, s: number, r: number, c: Rgb, ceiling: number): void => {
    d.add(new THREE.IcosahedronGeometry(r * 0.72, 2), new THREE.Matrix4().makeTranslation(-t, y, s), c, K.shine, 1.15);
    const ico = new THREE.IcosahedronGeometry(r, 1);
    const p = ico.attributes.position;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const seen = new Set<string>();
    const up = new THREE.Vector3(0, 1, 0);
    const bar = new THREE.CylinderGeometry(0.014, 0.014, 1, 3, 1, true);
    for (let i = 0; i < p.count; i += 3)
      for (let k = 0; k < 3; k++) {
        a.fromBufferAttribute(p, i + k);
        b.fromBufferAttribute(p, i + ((k + 1) % 3));
        const key = [a, b].map((v) => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`).sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        const l = a.distanceTo(b);
        const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(-t, y, s)), new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).divideScalar(l)), new THREE.Vector3(1, l, 1));
        d.add(bar, m, [0.4, 0.45, 0.5]);
      }
    d.box(t, y + r, s, 0.03, ceiling - y - r, 0.03, 0, BLACK, K.paint, 0, 'tb');
  };
  const cyan: Rgb = [0.12, 0.62, 1];
  const violet: Rgb = [0.42, 0.34, 1];
  for (const [y, r0, n, size, ceiling] of [[Y.l6 + 4.3, 63, 13, 0.85, Y.l7 - SLAB], [Y.l7 + 4.1, 64.6, 12, 0.8, Y.top]] as const)
    for (let i = 0; i < n; i++) {
      const phi = -RING_HALF + ((i + 0.5) / n) * 2 * RING_HALF;
      const r = r0 + (Math.abs(phi) > ATRIUM_HALF ? -2.2 : 1.6 * Math.sin(i * 2.1));
      const [t, s] = polar(r, phi);
      if (HOLES.some((h) => h.y === Y.l7 && t > h.t0 - 6 && t < h.t1 + 1.4 && s > h.s0 - 1.4 && s < h.s1 + 1.4)) continue;
      put(t, y + 0.25 * Math.sin(i * 1.7), s, size, i % 3 === 1 ? violet : cyan, ceiling);
    }
}

/** What hangs and stands in the halls: walls of light between the portals, small round tables. */
function dressing(d: Draft, floors: readonly number[]): void {
  const wall = (r: number, phi: number, y: number, w: number, h: number, style: number, out: boolean): void => {
    const k = out ? 1 : -1;
    const [t, s] = polar(r + k * 0.09, phi);
    const c = Math.cos(phi);
    const n = Math.sin(phi);
    // left to right as somebody in front of it sees it
    const at = (x: number, yy: number): [number, number, number] => [t - k * x * c, yy, s + k * x * n];
    d.screen([at(-w / 2, y), at(w / 2, y), at(w / 2, y + h), at(-w / 2, y + h)], [n * k, 0, c * k], style);
    d.boxAt(phi, r + k * 0.04, y - 0.07, w + 0.14, h + 0.14, 0.08, STEEL, K.paint, 0, out ? 'i' : 'o');
  };
  const backs = new Map<number, number>([[Y.l2, R.back2], [Y.l4, R.back4], [Y.l6, R.back6], [Y.l7, R.back7]]);
  for (const y of floors) {
    const r = backs.get(y);
    if (r !== undefined) for (let i = 0; i < 4; i++) wall(r, (PORTALS[i] + PORTALS[i + 1]) / 2, y + 1.15, 6.4, 2.7, ((i + Math.round(y)) % 4) / 4 + 0.12, true);
    if (y === Y.l1) for (const [deg, st] of [[-39, 0.12], [-27, 0.62], [13, 0.87], [33, 0.37]] as const) wall(WALL_IN, (deg * Math.PI) / 180, 1.3, 4.6, 2.3, st, false);
    if (y === Y.l1) for (const [deg, st] of [[-32, 0.37], [-14, 0.87], [4, 0.12], [22, 0.62], [40, 0.12]] as const) wall(R.lobbyIn + 0.2, (deg * Math.PI) / 180, 1.3, 5.4, 2.7, st, true);
  }
  for (const c of TABLES) {
    if (!floors.includes(c.y)) continue;
    const [t, s] = polar(c.r, c.phi);
    d.drum(t, s, c.y, c.y + 0.03, 0.26, 0.24, 20, STEEL, K.paint, { top: true });
    d.drum(t, s, c.y + 0.03, c.y + c.h - 0.05, 0.035, 0.035, 10, STEEL);
    d.drum(t, s, c.y + c.h - 0.05, c.y + c.h, TABLE_R, TABLE_R, 24, ICE, K.shine, { u: 0.9 });
    d.drum(t, s, c.y + c.h - 0.004, c.y + c.h, TABLE_R + 0.01, TABLE_R + 0.01, 24, [0.13, 0.14, 0.17], K.paint, { top: true });
    // what is left of somebody's drinks
    d.drum(t + 0.12, s + 0.08, c.y + c.h, c.y + c.h + 0.14, 0.035, 0.045, 8, [1, 0.6, 0.2], K.shine, { u: 0.6, top: true });
    d.drum(t - 0.1, s - 0.12, c.y + c.h, c.y + c.h + 0.17, 0.03, 0.04, 8, [0.2, 0.55, 1], K.shine, { u: 0.7, top: true });
  }
}

/** The store on the atrium's floor: a wall of shirts and globes behind the desk, two tables in front. */
function store(d: Draft): void {
  const c = COUNTERS.find((x) => x.id === 'store')!;
  const back = c.r + c.d / 2 + BACK_OFF - 0.24;
  const cloth: Rgb[] = [[0.08, 0.09, 0.12], [0.55, 0.57, 0.62], [0.1, 0.3, 0.8], [0.7, 0.2, 0.5], [0.12, 0.5, 0.45]];
  for (let row = 0; row < 3; row++) {
    d.boxAt(c.phi, back - 0.02, c.y + 0.5 + row * 0.8, c.w, 0.04, 0.5, ICE, K.shine, 0.5);
    for (let i = 0; i < 12; i++) d.boxAt(c.phi + ((i - 5.5) * 0.64) / back, back - 0.04, c.y + 0.54 + row * 0.8, 0.42, 0.1 + 0.07 * ((i * 5 + row) % 4), 0.34, cloth[(i + row * 2) % 5]);
  }
  for (const f of FIXTURES) {
    if (!f.id.startsWith('store')) continue;
    d.boxAt(f.phi, f.r, f.y, f.w, f.h, f.d, [0.62, 0.64, 0.68]);
    for (let i = 0; i < 8; i++) {
      const [t, s] = polar(f.r + (i % 2 ? 0.3 : -0.3), f.phi + (((i >> 1) - 1.5) * 0.6) / f.r);
      if (i % 3 === 0) {
        d.drum(t, s, f.y + f.h, f.y + f.h + 0.07, 0.1, 0.09, 12, BLACK, K.paint, { top: true });
        d.add(new THREE.SphereGeometry(0.1, 12, 9), new THREE.Matrix4().makeTranslation(-t, f.y + f.h + 0.15, s), [0.35, 0.65, 1], K.shine, 0.8);
      } else d.box(t, f.y + f.h, s, 0.36, 0.1 + 0.05 * (i % 4), 0.3, f.phi, cloth[i % 5], K.paint, 0, 'b');
    }
  }
}

/** The hall where the bridge from the Venetian comes in: ribs of blue light, as in the photos. */
function bridgeHall(d: Draft): void {
  const { phi, half, h } = BRIDGE;
  const y = Y.l2;
  const a = (o: number, r: number): [number, number] => polar(r, phi + o / r);
  d.sector(R.front, WALL_OUT, phi - half / R.front, phi + half / R.front, y + 0.02, true, STONE, K.floor);
  d.sector(R.front, WALL_OUT, phi - half / R.front, phi + half / R.front, y + h, false, DARK, K.ceiling);
  for (const s of [-1, 1]) d.plane(a(s * half, R.front), a(s * half, WALL_OUT), y, y + h, a(0, 72), [0.12, 0.16, 0.4], K.wash);
  for (let i = 0; i < 3; i++) rib(d, phi, R.front - 0.7 + i * 1.7, half - 0.12, y + h - 0.12);
}

/** Builds the front, a mesh a storey (they are looked through separately). Yields between them. */
export function* buildFront(put: (name: string, d: Draft) => void): Generator<string> {
  let d = new Draft();
  lobby(d);
  dressing(d, [Y.l1]);
  for (const c of COUNTERS) if (c.y === 0) counter(d, c);
  put('lobby', d);
  yield 'lobby';
  d = new Draft();
  atrium(d);
  bridgeHall(d);
  rims(d);
  put('atrium', d);
  yield 'atrium';
  d = new Draft();
  for (const f of FLIGHTS) flight(d, f);
  for (const c of COUNTERS) if (c.y === Y.l2 || c.y === Y.l4) counter(d, c);
  store(d);
  dressing(d, [Y.l2, Y.l4]);
  put('stairs and bars', d);
  yield 'stairs and bars';
  d = new Draft();
  rings(d);
  put('rings', d);
  yield 'rings';
  d = new Draft();
  galleries(d);
  for (const c of COUNTERS) if (c.y >= Y.l6) counter(d, c);
  globes(d);
  dressing(d, [Y.l6, Y.l7]);
  put('galleries', d);
  yield 'galleries';
}
