// The BLVD boutique apartments (`?district=heroBlvdInn`), 2211 Las Vegas Boulevard South: the old Holiday Motel made new, with pale bricks, wooden posts, glass
// balconies and boxes of ferns under roofs of clay tile, the office's blue awnings, a pool behind a fence like water weeds and the tall white sign.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Faces, outward, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { board, brickWall, clayTiles, ferns, gateLeaf, laths, number, officeWall, officeWindow, pavers, reeds, roomWall, weeds } from './heroBlvdInnArt.ts';
import { BRICK, CORNER, DEEP, DESK, EAST, EAVES, FANS, FENCE, FLOORS, GATES, HALL, HALL_H, ISLAND, MIDDLE, NORTH, NORTH_HEAD, OFFICE, OFFICE_H, ORIGIN, ROOF, ROWS, SIDES, SIGN, SOUTH, STALL_W, WAITING, YAW, at, rect } from './heroBlvdInnPlan.ts';
import { local, solidRing } from './heroChapelKit.ts';
import type { Glow } from './heroParisKit.ts';
import { lit } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import type { Cell } from './placeKit.ts';
import { BED, CYPRESS, FAN, SHRUB, plant } from './plantingKit.ts';
import { boards, hang, inset, run, stucco } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { COLORS } from './s2LotCarSelect.ts';
import { standers } from './standers.ts';
import '../world/motelBlockCatalogs.ts';

type V = readonly [number, number, number];
const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const { cos, sin } = CORNER;
/** The reader's right on a wall that looks along +v, -v, +u and -u. */
type Way = readonly [number, number];
const RIGHT: Readonly<Record<'south' | 'north' | 'west', Way>> = { south: [cos, sin], north: [-cos, -sin], west: [-sin, cos] };
const v3 = (u: number, y: number, v: number): V => {
  const [x, z] = at(u, v);
  return [x, y, z];
};
/** A box in the motel's own metres. */
const block = (f: Faces, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, tile = 4): void => {
  const ring = rect(u0, u1, v0, v1);
  f.band(outward(ring), y0, y1, tile, tile, { closed: true });
  f.deck(ring, y1, tile);
  if (y0 > 0.05) f.deck(ring, y0, tile, true);
};
const solid = (b: DistrictBuilder, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number): void => solidRing(b, local(rect(u0, u1, v0, v1), O), y0, y1);

// ---------------------------------------------------------------- the wings

function* wings(b: DistrictBuilder): Generator<string> {
  const [brick, rooms, plain, wood, beam, under, cap, box, roof, fascia, stop, line, pane] = Array.from({ length: 13 }, () => new Faces(O));
  const sheet = boards(b);
  const screen = sheet.cell(512, 330, reeds);
  const fern = sheet.cell(256, 96, ferns);
  const cypress: number[] = [];
  for (const { from: a, to: c, n } of SIDES) {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    const [nx, nz] = [-uz, ux];
    const p = (s: number, out: number): P => [a[0] + ux * s + nx * out, a[1] + uz * s + nz * out];
    const q = (s: number, y: number, out: number): V => {
      const [x, z] = p(s, out);
      return [x, y, z];
    };
    const wide = (l - (n + 1) * BRICK) / n;
    for (let i = 0; i <= n; i++) {
      const s = i * (BRICK + wide);
      brick.band([p(s, 0), p(s + BRICK, 0)], 0, EAVES, BRICK * 2, EAVES, { whole: 2 });
      // (the picture's second half is its first in a mirror: every other wall takes it)
      if (i % 2) shift(brick, 0.5);
      // planters under the windows, on both floors
      for (const y of FLOORS) {
        const mid = s + (i % 2 ? BRICK - 1.43 : 1.43);
        box.bar(...p(mid, 0.17), ux, uz, 1.06, 0.17, y + 0.42, y + 0.78);
        const [x, , z] = q(mid, 0, 0.3);
        hang(sheet, O, fern, [x, y + 0.98, z], ux, uz, 2.1, 0.5);
      }
      // the end of a brick wall is seen from the bay beside it
      if (i < n) brick.band([p(s + BRICK, 0), p(s + BRICK, -DEEP)], 0, EAVES, BRICK * 2, EAVES);
      if (i > 0) brick.band([p(s, -DEEP), p(s, 0)], 0, EAVES, BRICK * 2, EAVES);
      if (i === n) break;
      const [s0, s1] = [s + BRICK, s + BRICK + wide];
      rooms.band([p(s0, -DEEP), p(s1, -DEEP)], 0, EAVES, wide, EAVES, { whole: 1 });
      // the floor between, its beam of wood, the posts, the balcony's glass
      const y = FLOORS[1];
      const ring = [p(s0, -0.05), p(s1, -0.05), p(s1, -DEEP), p(s0, -DEEP)];
      cap.deck(ring, y, 4);
      under.deck(ring, y - 0.28, 4, true);
      beam.band([p(s0, -0.05), p(s1, -0.05)], y - 0.42, y + 0.02, 4, 4);
      under.deck(ring, EAVES - 0.02, 4, true);
      for (const s2 of [s0 + 0.12, (s0 + s1) / 2, s1 - 0.12]) wood.bar(...p(s2, -0.16), ux, uz, 0.11, 0.11, 0, EAVES);
      for (const [g0, g1] of [[s0 + 0.24, (s0 + s1) / 2 - 0.12], [(s0 + s1) / 2 + 0.12, s1 - 0.24]]) {
        pane.quad(q(g0, y + 0.08, -0.12), q(g1, y + 0.08, -0.12), q(g1, y + 1.02, -0.12), q(g0, y + 1.02, -0.12));
        pane.quad(q(g1, y + 0.08, -0.13), q(g0, y + 0.08, -0.13), q(g0, y + 1.02, -0.13), q(g1, y + 1.02, -0.13));
        cap.bar(...p((g0 + g1) / 2, -0.125), ux, uz, (g1 - g0) / 2, 0.025, y + 1.02, y + 1.07);
      }
      // the iron screens on the ground, a hand behind the posts, and a cypress at either end of them
      const [x, z] = p((s0 + s1) / 2, -0.28);
      hang(sheet, O, screen, [x, 1.21, z], ux, uz, wide, 2.42);
      for (const s2 of [s0 - 0.25, s1 + 0.25]) cypress.push(CYPRESS, ...p(s2, 0.42), 3.4 + ((i * 7 + n) % 5) * 0.35);
      for (const t of [0.3, 0.5, 0.7]) cypress.push(SHRUB, ...p(s + BRICK * t, 0.4), 0.5);
    }
  }
  yield 'fronts';
  // the outer walls, which nobody but the alley sees; two floors of brick toward the Boulevard
  const [n, h, e, m, s] = [NORTH, NORTH_HEAD, EAST, MIDDLE, SOUTH];
  for (const [p, q] of [[at(n[0], n[2]), at(n[0], h[3])], [at(n[0], h[3]), at(h[1], h[3])], [at(h[1], h[3]), at(h[1], h[2])], [at(m[0], m[2]), at(m[0], m[3])]]) brick.band([p, q], 0, EAVES, BRICK * 2, EAVES, { whole: 2 });
  plain.band([at(s[0], s[2]), at(s[0], s[3]), at(n[1], s[3]), at(n[1], n[2]), at(n[0], n[2])], 0, EAVES, 8, 8);
  yield 'outer walls';
  // the roofs: one net of slopes, all of them as steep, so that their edges meet
  const o = ROOF.over;
  const [y0, y1] = [EAVES + 0.12, EAVES + 0.12 + ROOF.rise];
  const [N, E, M, S] = [[n[2] - o, n[3] + o], [e[0] - o, e[1] + o], [m[2] - o, m[3] + o], [s[2] - o, s[3] + o]];
  const mid = ([p, q]: number[]): number => (p + q) / 2;
  const [un, um, us, ur] = [n[0] - o, m[0] - o, s[0] - o, mid(E)];
  const hip = 5.6;
  const slope = (pts: readonly (readonly [number, number, boolean])[], along: 'u' | 'v'): void => {
    const three = pts.map(([u, v, top]) => v3(u, top ? y1 : y0, v));
    const uv = pts.map(([u, v, top]): P => [(along === 'u' ? u : v) / 2, top ? 2.9 : 0]);
    const tri = (i: number, j: number, k: number): void => {
      const [p, q, r] = [three[i], three[j], three[k]];
      const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
      if (up > 0) roof.tri(p, q, r, uv[i], uv[j], uv[k]);
      else roof.tri(p, r, q, uv[i], uv[k], uv[j]);
    };
    tri(0, 1, 2);
    if (pts.length > 3) tri(0, 2, 3);
  };
  slope([[un, N[0], false], [E[1], N[0], false], [ur, mid(N), true], [un + hip, mid(N), true]], 'u');
  slope([[un, N[1], false], [E[0], N[1], false], [ur, mid(N), true], [un + hip, mid(N), true]], 'u');
  slope([[un, N[0], false], [un, N[1], false], [un + hip, mid(N), true]], 'v');
  slope([[um, M[0], false], [E[0], M[0], false], [ur, mid(M), true], [um + hip, mid(M), true]], 'u');
  slope([[um, M[1], false], [E[0], M[1], false], [ur, mid(M), true], [um + hip, mid(M), true]], 'u');
  slope([[um, M[0], false], [um, M[1], false], [um + hip, mid(M), true]], 'v');
  slope([[us, S[0], false], [E[0], S[0], false], [ur, mid(S), true], [us + hip, mid(S), true]], 'u');
  slope([[us, S[1], false], [E[1], S[1], false], [ur, mid(S), true], [us + hip, mid(S), true]], 'u');
  slope([[us, S[0], false], [us, S[1], false], [us + hip, mid(S), true]], 'v');
  slope([[E[1], N[0], false], [E[1], S[1], false], [ur, mid(S), true], [ur, mid(N), true]], 'v');
  slope([[E[0], N[1], false], [E[0], M[0], false], [ur, mid(M), true], [ur, mid(N), true]], 'v');
  slope([[E[0], M[1], false], [E[0], S[0], false], [ur, mid(S), true], [ur, mid(M), true]], 'v');
  // the front house of the north wing: a slope of its own that runs into the big one
  const [hu, hv] = [(un + h[1] + o) / 2, h[3] + o];
  slope([[un, N[1] - 5.6, false], [un, hv, false], [hu, hv - hip, true], [hu, mid(N), true]], 'v');
  slope([[h[1] + o, N[1] - 5.6, false], [h[1] + o, hv, false], [hu, hv - hip, true], [hu, mid(N), true]], 'v');
  slope([[un, hv, false], [h[1] + o, hv, false], [hu, hv - hip, true]], 'u');
  // the white boards along the eaves, and the undersides
  const eaves = outward([[un, N[0]], [E[1], N[0]], [E[1], S[1]], [us, S[1]], [us, S[0]], [E[0], S[0]], [E[0], M[1]], [um, M[1]], [um, M[0]], [E[0], M[0]], [E[0], N[1]], [h[1] + o, N[1]], [h[1] + o, hv], [un, hv]].map(([u, v]) => at(u, v)));
  fascia.band(eaves, y0 - 0.24, y0 + 0.03, 4, 4, { closed: true });
  under.deck(eaves, y0 - 0.24, 4, true);
  yield 'roofs';
  // white wheel stops and lines on the pavers, and the cars
  const cars: LotCar[] = [];
  for (const row of ROWS) {
    const r = run(row.seed);
    const [du, dv] = row.along === 'u' ? [1, 0] : [0, 1];
    const [across, along]: Way[] = row.along === 'u' ? [RIGHT.west, RIGHT.south] : [RIGHT.south, RIGHT.west];
    const square = row.step === STALL_W;
    for (let i = 0; i <= row.n; i++) {
      const [u, v] = [row.u + du * row.step * (i - 0.5), row.v + dv * row.step * (i - 0.5)];
      if (square) line.bar(...at(u, v), ...(across as Way), 2.3, 0.05, 0, 0.032);
      if (i === row.n) break;
      const [cu, cv] = [row.u + du * row.step * i, row.v + dv * row.step * i];
      const [fu, fv] = [Math.sin(row.nose), Math.cos(row.nose)];
      const [su, sv] = [cu + fu * 2.62, cv + fv * 2.62];
      if (square) stop.bar(...at(su, sv), ...(along as Way), 0.9, 0.08, 0, 0.14);
      if (r() > row.full) continue;
      const kind = r() < 0.52 ? 0 : 1;
      const [x, z] = at(cu + (r() - 0.5) * 0.2, cv + (r() - 0.5) * 0.24);
      const back = r() < 0.2 ? Math.PI : 0;
      cars.push({ x: X(x), z: Z(z), yaw: row.nose + YAW + back + (r() - 0.5) * 0.05, kind, color: COLORS[Math.floor(r() * COLORS.length)] });
    }
  }
  plantLotCars(b, cars);
  brick.mesh(b, brickWall(b));
  rooms.mesh(b, roomWall(b));
  plain.mesh(b, stucco(b, 'blvd plaster', '#d3ccbf', 'rgba(110,100,88,0.10)', '#443d35', 'rgba(255,200,140,0.22)'));
  roof.mesh(b, clayTiles(b));
  pane.mesh(b, lit(b, { color: 0xa9c4c8, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false }, 0, 0.15), false);
  tint(b, wood, 0xc47a24);
  tint(b, beam, 0xd28a2e);
  tint(b, under, 'porch');
  tint(b, cap, 0x8d8f8e);
  tint(b, box, 0xa85e24);
  tint(b, fascia, 0xe9e7e0);
  tint(b, stop, 0xb9b6ae);
  tint(b, line, 0xdcdad2);
  yield 'colours';
  for (const w of [n, h, e, m, s]) {
    solid(b, w[0], w[1], w[2], w[3], 0, y0);
    solid(b, w[0] + 2, w[1] - 2, w[2] + 2, w[3] - 2, y0, y1 - 0.5);
  }
  const [mx, mz] = at(45, -10);
  b.building(X(mx), Z(mz), 86, 92, '#cdb5a4', 'The BLVD Apartments');
  yield* plant(b, cypress, O);
}

/** Moves the picture of the last six corners along by `d`. */
function shift(f: Faces, d: number): void {
  const uv = (f as unknown as { uv: number[] }).uv;
  for (let i = uv.length - 12; i < uv.length; i += 2) uv[i] += d;
}

// ---------------------------------------------------------------- the office, the sign, the white house

function* office(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [wall, wood, blue, dark, roof, white, hall, lamp, steel] = Array.from({ length: 9 }, () => new Faces(O));
  const sheet = boards(b);
  const [u0, u1, v0, v1] = OFFICE;
  wall.band([at(u0, v0), at(u0, v1), at(u1, v1), at(u1, MIDDLE[3])], 0, OFFICE_H, 4, OFFICE_H);
  wall.band([at(u1, v0), at(u0, v0)], 0, OFFICE_H, 4, OFFICE_H);
  roof.deck(rect(u0, u1, v0, v1), OFFICE_H - 0.25, 4);
  const rim = inset(outward(rect(u0, u1, v0, v1)), -0.1);
  wood.band(rim, OFFICE_H - 0.02, OFFICE_H + 0.16, 4, 4, { closed: true });
  wood.deck(rim, OFFICE_H - 0.02, 4, true);
  const inner = inset(outward(rect(u0, u1, v0, v1)), 0.2);
  rim.forEach((p, i) => {
    const j = (i + 1) % rim.length;
    wood.deck([p, rim[j], inner[j], inner[i]], OFFICE_H + 0.16, 4);
  });
  wood.band([...inner].reverse(), OFFICE_H - 0.25, OFFICE_H + 0.16, 4, 4, { closed: true });
  block(steel, 7.6, 9.4, -13, -11.4, OFFICE_H - 0.3, OFFICE_H + 1);
  yield 'office';
  // windows, screens and awnings: south toward the drive, west toward the Boulevard
  const lath = sheet.cell(150, 270, laths);
  const glass = sheet.cell(300, 256, officeWindow);
  const front = (along: (s: number, out: number) => P, right: readonly [number, number], items: readonly (readonly ['pane' | 'lath' | 'door', number, number])[]): void => {
    for (const [what, s0, s1] of items) {
      const mid = (s0 + s1) / 2;
      const w = s1 - s0;
      const put = (c: Cell, y: number, h: number, out: number, wide = w): void => {
        const [x, z] = along(mid, out);
        hang(sheet, O, c, [x, y, z], ...right, wide, h);
      };
      if (what === 'lath') {
        const ring = [along(s0, 0), along(s1, 0), along(s1, 0.24), along(s0, 0.24)];
        white.band(outward(ring), 0, 0.34, 4, 4, { closed: true });
        white.deck(ring, 0.34, 4);
        wood.band(outward(ring), 0.34, 2.66, 4, 4, { closed: true });
        wood.deck(ring, 2.66, 4);
        put(lath, 1.5, 2.3, 0.25);
        solidRing(b, local(ring, O), 0, 2.66);
        continue;
      }
      if (what === 'pane') put(glass, 1.3, 2.36, 0.03);
      else {
        const leaf = [along(s0, 0), along(s1, 0), along(s1, 0.06), along(s0, 0.06)];
        dark.band(outward(leaf), 0, DESK.h + 0.1, 4, 4, { closed: true });
        put(sheet.cell(150, 190, (g, ww, hh, night) => {
          officeWindow(g, ww, hh, night);
          g.fillStyle = '#22282c';
          g.fillRect(ww * 0.48, 0, ww * 0.04, hh);
          g.fillStyle = night ? '#fff2d0' : '#f0efe8';
          g.font = 'bold 30px Arial, sans-serif';
          g.textAlign = 'center';
          g.fillText('100', ww * 0.74, hh * 0.3);
        }), DESK.h / 2, DESK.h - 0.04, 0.07, w - 0.12);
      }
      // the awning: a quarter of a barrel, its ends round
      const [k, r, tall] = [9, 1.05, 1.0];
      const [a0, a1] = [s0 - 0.25, s1 + 0.25];
      const rows = Array.from({ length: k + 1 }, (_, i) => {
        const t = (i / k) * (Math.PI / 2);
        return Array.from({ length: 13 }, (_unused, j): V => {
          const e = (j / 12) * 2 - 1;
          const round = Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(e) - 0.72) ** 2 / 0.28 ** 2));
          const [x, z] = along((a0 + a1) / 2 + (e * (a1 - a0)) / 2, Math.cos(t) * r * round + 0.02);
          return [x, 2.42 + Math.sin(t) * tall * (0.35 + 0.65 * round), z];
        });
      });
      blue.sheet(rows, 2, 2);
      blue.sheet(rows, 2, 2, true);
      const lip = rows[0].map(([x, , z]): P => [x, z]);
      blue.band(lip, 2.2, 2.44, 2, 2);
      blue.band(lip, 2.2, 2.44, 2, 2, { flip: true });
    }
  };
  front((s, out) => at(s, v1 + out), RIGHT.south, [['lath', 0.35, 1.75], ['pane', 2.05, 4.75], ['lath', 5.05, 6.75], ['door', DESK.u - DESK.half, DESK.u + DESK.half], ['lath', 9.45, 10.35], ['lath', 10.75, 11.65]]);
  front((s, out) => at(u0 - out, v0 + s), RIGHT.west, [['lath', 1, 2.4], ['pane', 2.8, 5.4], ['lath', 5.8, 7.2], ['lath', 11.4, 12.8], ['pane', 13.2, 15.8], ['lath', 16.2, 17.6]]);
  for (const [u, v, du, dv] of [[1.05, 0, 0, 1], [5.9, 0, 0, 1], [9.9, 0, 0, 1], [0, -3, -1, 0], [0, -10.6, -1, 0]] as const) {
    const [x, z] = at(u + du * 0.3, v + dv * 0.3);
    lamp.bar(x, z, cos, sin, 0.12, 0.12, 3.12, 3.24);
    glow.point(X(x), 3.1, Z(z), new THREE.Color(0xffe0a8));
  }
  b.shopSpots.push({ kind: 'store', catalog: 'blvd-desk', hint: 'a pool key, a coffee, the ferns', position: b.toWorld(X(at(DESK.u, 0)[0]), 0, Z(at(DESK.u, 1)[1])), radius: 1.9, label: 'The BLVD Apartments • Front Office' });
  yield 'fronts';
  // the sign on its white shaft
  const g = SIGN;
  block(white, g.u - g.wide / 2, g.u + g.wide / 2, g.v - g.deep / 2, g.v + g.deep / 2, OFFICE_H - 0.3, g.y);
  block(white, g.board.u0, g.board.u1, g.v - g.deep / 2 - 0.05, g.v + g.deep / 2 + 0.05, g.y, g.y + g.board.h);
  const [face, no] = [sheet.cell(860, 450, board), sheet.cell(150, 270, number)];
  for (const [side, right] of [[1, RIGHT.south], [-1, RIGHT.north]] as [number, Way][]) {
    const [x, z] = at((g.board.u0 + g.board.u1) / 2, g.v + side * (g.deep / 2 + 0.07));
    hang(sheet, O, face, [x, g.y + g.board.h / 2, z], ...right, g.board.u1 - g.board.u0, g.board.h);
    const [x2, z2] = at(g.u, g.v + side * (g.deep / 2 + 0.02));
    hang(sheet, O, no, [x2, 6.4, z2], ...right, 1.9, 3.5);
    const [lx, lz] = at((g.board.u0 + g.board.u1) / 2, g.v + side * 3.4);
    b.light(0xfff2dc, 0.9, 10, X(lx), g.y + 0.6, Z(lz), 0);
  }
  solid(b, g.u - g.wide / 2, g.u + g.wide / 2, g.v - g.deep / 2, g.v + g.deep / 2, OFFICE_H, g.y);
  solid(b, g.board.u0, g.board.u1, g.v - g.deep / 2, g.v + g.deep / 2, g.y, g.y + g.board.h);
  yield 'sign';
  // the low white house by the pool
  const ring = outward(HALL);
  hall.band(ring, 0, HALL_H, 8, 8, { closed: true });
  const lip = inset(ring, -0.08);
  white.band(lip, HALL_H - 0.3, HALL_H + 0.1, 4, 4, { closed: true });
  white.deck(lip, HALL_H - 0.3, 4, true);
  roof.deck(lip, HALL_H + 0.1, 4);
  for (const [u, v] of [[2, 30], [9, 27], [15, 29.6], [22, 33.4], [31, 34.4]]) block(steel, u - 0.7, u + 0.7, v - 0.6, v + 0.6, HALL_H, HALL_H + 0.95);
  front((s, out) => at(-2.8 - out, 25 + s), RIGHT.west, [['lath', 0.6, 1.9], ['pane', 2.3, 5], ['lath', 5.4, 6.7], ['pane', 7.1, 9.8], ['lath', 10.2, 11.5]]);
  solidRing(b, local(HALL, O), 0, HALL_H + 0.1);
  solid(b, u0, u1, v0, v1, 0, OFFICE_H);
  wall.mesh(b, officeWall(b, OFFICE_H));
  hall.mesh(b, stucco(b, 'blvd hall', '#dfe0dc', 'rgba(110,110,110,0.08)', '#46443f', 'rgba(255,216,160,0.3)'));
  tint(b, wood, 0xcf8428);
  tint(b, blue, 0x1764b4);
  tint(b, dark, 0x22282c);
  tint(b, roof, 0xc9c6be);
  tint(b, white, 0xe8e9e5);
  tint(b, lamp, 0x9a9c9c);
  tint(b, steel, 0xa9adad);
  yield 'white house';
}

// ---------------------------------------------------------------- the courts

function* courts(b: DistrictBuilder): Generator<string> {
  const [floor, iron, stone] = [new Faces(O), new Faces(O), new Faces(O)];
  const sheet = boards(b);
  const ring = (uv: readonly P[]): P[] => uv.map(([u, v]) => at(u, v));
  const m = MIDDLE;
  floor.deck(ring([[-0.9, 0], [12, 0], [12, m[3]], [79.1, m[3]], [79.1, 26.6], [42.6, 26.5], [42, 22], [41, 19], [41, 12], [40.6, 9.4], [39.6, 7.4], [37, 6.6], [32, 7.2], [27, 9], [22.4, 12.4], [19, 17], [17.2, 22.6], [4.4, 23], [4.4, 25], [-2.8, 25], [-1.6, 12]]), 0.02, 2.4);
  floor.deck(ring([[-0.2, -20], [12, -20], [12, m[2]], [79.1, m[2]], [79.1, -47.5], [12, -47.5], [12, -41], [0.6, -41]]), 0.02, 2.4);
  floor.mesh(b, pavers(b), false);
  yield 'pavers';
  const weed = sheet.cell(300, 230, weeds);
  const panel = (p: P, q: P, c: Cell, h: number): void => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    hang(sheet, O, c, [x - uz * 0.01, h / 2 + 0.06, z + ux * 0.01], ux, uz, l, h);
    hang(sheet, O, c, [x + uz * 0.01, h / 2 + 0.06, z - ux * 0.01], -ux, -uz, l, h);
    const w = 0.07;
    solidRing(b, local([[p[0] - uz * w, p[1] + ux * w], [q[0] - uz * w, q[1] + ux * w], [q[0] + uz * w, q[1] - ux * w], [p[0] + uz * w, p[1] - ux * w]], O), 0, h);
  };
  const post = (p: P, h: number, half = 0.06): void => iron.bar(p[0], p[1], cos, sin, half, half, 0, h);
  for (let i = 1; i < FENCE.length; i++) {
    const [p, q] = [FENCE[i - 1], FENCE[i]];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.6));
    const on = (k: number): P => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
    for (let k = 0; k < n; k++) {
      panel(on(k), on(k + 1), weed, 1.95);
      post(on(k), 2.15);
    }
  }
  post(FENCE[FENCE.length - 1], 2.15);
  yield 'fence';
  const leaf = sheet.cell(520, 170, gateLeaf);
  for (const g of GATES) {
    const [a, c] = [at(g.u, g.leaf[0]), at(g.u, g.leaf[1])];
    panel(a, c, leaf, 1.9);
    for (const v of [g.leaf[0], g.leaf[1], g.v1, ...g.post]) {
      post(at(g.u, v), 2.3, 0.11);
      solid(b, g.u - 0.13, g.u + 0.13, v - 0.13, v + 0.13, 0, 2.3);
    }
    // from the last post to the wing beside it a stretch of the fence
    if (g.post.length) panel(at(g.u, g.v1), at(g.u, g.post[0]), weed, 1.95);
  }
  // beds along the fence, a brick planter before the office
  const low = rect(-0.95, -0.3, -18, -13.6);
  stone.band(outward(low), 0, 0.55, 4, 4, { closed: true });
  stone.deck(low, 0.55, 4);
  solidRing(b, local(low, O), 0, 0.55);
  // the island in the drive's loop: a curb round it, earth in it
  const soil = new Faces(O);
  const isle = rect(...ISLAND);
  stone.band(outward(isle), 0, 0.18, 4, 4, { closed: true });
  stone.deck(isle, 0.18, 4);
  soil.deck(rect(ISLAND[0] + 0.25, ISLAND[1] - 0.25, ISLAND[2] + 0.25, ISLAND[3] - 0.25), 0.2, 4);
  solidRing(b, local(isle, O), 0, 0.18);
  tint(b, soil, 0x6e5040);
  tint(b, iron, 0x26323a);
  tint(b, stone, 0xa8765e);
  yield 'gates';
  const plants: number[] = FANS.flatMap(([u, v, h]) => [FAN, ...at(u, v), h]);
  // (none along its last stretch: the drive runs close by there)
  for (let i = 1; i < 7; i++) {
    const [p, q] = [FENCE[i - 1], FENCE[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let s = 1.6; s < l - 1; s += 3.1) plants.push(BED, p[0] + ((q[0] - p[0]) * s) / l + ((q[1] - p[1]) / l) * 0.85, p[1] + ((q[1] - p[1]) * s) / l - ((q[0] - p[0]) / l) * 0.85, Math.atan2(q[0] - p[0], q[1] - p[1]));
  }
  for (const [u, v] of [[55.6, 8.2], [59, 8.4], [62.2, 8.2], [55.6, 10.8], [58.6, 11], [62.4, 10.9]]) plants.push(SHRUB, ...at(u, v), 0.85);
  for (const v of [-17.4, -16.2, -15, -14.2]) plants.push(SHRUB, ...at(-0.62, v), 0.9);
  yield* plant(b, plants, O);
  const poses = ['phone', 'talk', 'pockets'] as const;
  standers(b, 'blvd-inn', WAITING.map(([u, v, yaw], i) => {
    const [x, z] = at(u, v);
    return { x: X(x), y: 0, z: Z(z), yaw: yaw + YAW, pose: poses[i % 3] };
  }));
  for (const [u, v] of [[14, 3], [60, -2], [40, -34], [66, -36]]) {
    const [x, z] = at(u, v);
    b.light(0xffdca8, 2, 14, X(x), 4.4, Z(z), 0);
  }
  yield 'planting';
  yield* boards(b).build(0.1, 0.9, { roughness: 0.55, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-blvd-inn',
    zone: 'The BLVD Apartments',
    origin: ORIGIN,
    site: { x0: 1488, x1: 1618, z0: -3462, z1: -3331 },
    seenFrom: 260,
    paving: null,
    estimate: { vertices: 40000, geometryMB: 3, canvasMB: 26 },
    pieces: [wings, office, courts],
  });
}
