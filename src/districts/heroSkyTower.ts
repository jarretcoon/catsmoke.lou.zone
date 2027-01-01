// Sky Las Vegas, after photographs: the white tower of forty-five floors with teal glass, its four corners round and hung with balconies, its stepped head;
// under it Sky Plaza on the Boulevard: a corner of glass with a white fin, offices in white bands over an open walk with the drug store's windows, the
// residents' porch under its louvres, and the long white garage with the palms of the pool deck over its edge. Numbers: heroNorthTowersPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import '../world/northBlockCatalogs.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { Garden } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, arc, box, hangCell, solid, solidRing } from './heroChapelKit.ts';
import { on } from './heroChapelsPlan.ts';
import type { P } from './heroChapelsPlan.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import * as A from './heroNorthArt.ts';
import { around, belt, gravel, pathLight, skinWall } from './heroNorthKit.ts';
import * as T from './heroNorthTowersPlan.ts';
import { Skin, roof } from './heroNynyKit.ts';
import { picture, std } from './heroParisKit.ts';
import { DATE, FAN, HEDGE, LEAF, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { adopt } from './s1Welcome.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';
import { standers } from './standers.ts';

const ME = T.NORTH_TOWERS.sky;
const WHITE = 0xeceae5;
const SHADE = 0xd3d1cb;
const STEEL = 0xb9bdc0;
const W = T.PLAZA_WALK;
const B = T.PLAZA_BOX;
const N = T.PLAZA_NORTH;

export function* skyPlaza(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = Frame.of(T.PLAZA, ME.origin);
  const lamp = '#ffe6b8';
  const pane = new Skin({ wall: '#e4e6e6', glass: '#1f6672', trim: '#e2e6e6', pattern: 'curtain', bayW: 1.6, floorH: 1.65, lit: 0.24, light: lamp, rough: 0.35, metal: 0.1 });
  const bands = new Skin({ wall: '#e9e7e2', glass: '#23505e', trim: '#dedcd6', pattern: 'ribbon', bayW: 4, floorH: 4.1, lit: 0.3, light: lamp });
  const decks = new Skin({ wall: '#e9e7e2', glass: '#3a3c40', trim: '#dcdad4', pattern: 'deck', bayW: 8, floorH: 3.1, lit: 0.5, light: '#ffe2a8' });
  const O = T.OFFICES;
  const R = T.PLAZA_RING;
  const pale = std(b, { color: 0xcfccc5, roughness: 0.95 });

  // ---- the garage and the deck on it: white walls with slots, a parapet
  around(decks, F, R, 0, T.DECK - 0.2, {}, (_, i) => i >= 3);
  around(bands, F, R, T.DECK - 0.2, T.DECK + 1, { plain: true }, (_, i) => i >= 3);
  const deck = R.map(([u, v]) => F.g(u, v));
  roof(b, deck, T.DECK, pale);
  solidRing(b, ([[-22.2, W.v], [21.4, W.v], ...R.slice(2)] as P[]).map(([u, v]) => F.g(u, v)), 0, T.DECK);

  // ---- the offices over the walk: four floors in white bands, the top one set back
  const south = (v: number): number => -17.7 + (v * 6.7) / 22.2;
  const north = (v: number): number => (v > -5 ? 20.9 - v * 0.28 : 22.3 + (v + 5) * 0.025);
  const floor = (v0: number, y0: number, y1: number): P[] => {
    const ring: P[] = [[south(v0), v0], [north(v0), v0], [north(O.back), O.back], [south(O.back), O.back]];
    around(bands, F, ring, y0, y1, { base: W.h });
    return ring;
  };
  const low = floor(0, W.h, 13);
  const high = floor(-1.6, 13, O.top - 0.6);
  belt(k.plain, low.map(([u, v]) => F.g(u, v)), 12.5, 13.1, 0.18, WHITE);
  belt(k.plain, high.map(([u, v]) => F.g(u, v)), O.top - 0.9, O.top + 0.5, 0.22, WHITE);
  belt(k.plain, low.map(([u, v]) => F.g(u, v)), W.h, W.h + 1.15, 0.12, WHITE, SHADE);
  roof(b, low.map(([u, v]) => F.g(u, v)), 13, pale);
  roof(b, high.map(([u, v]) => F.g(u, v)), O.top, pale);
  solidRing(b, low.map(([u, v]) => F.g(u, v)), W.h, 13);
  solidRing(b, high.map(([u, v]) => F.g(u, v)), 13, O.top);

  // ---- the glass corner with its fin
  const corner: P[] = [[B.u0, B.v], [B.u1, B.v], [B.u1, B.back], [-20.8, B.back]];
  around(pane, F, corner, 0.35, B.top - 0.35);
  belt(k.plain, corner.map(([u, v]) => F.g(u, v)), 0, 0.35, 0.06, 0x8d9396);
  belt(k.plain, corner.map(([u, v]) => F.g(u, v)), B.top - 0.35, B.top + 0.45, 0.14, WHITE);
  roof(b, corner.map(([u, v]) => F.g(u, v)), B.top, pale);
  solidRing(b, corner.map(([u, v]) => F.g(u, v)), 0, B.top);
  const fin = B.u0 + 1.9;
  box(k.plain, F, fin - 1.15, fin + 1.15, 3.6, 11.9, B.v, B.v + 0.42, WHITE);
  hangCell(k.art, k.art.cell(230, 830, A.plazaFin), F, fin, 3.62, 2.26, 8.2, B.v + 0.44);
  for (const [i, u] of [-13, -10.7].entries()) hangCell(k.art, k.art.cell(150, 200, A.poster(i)), F, u, 0.5, 1.9, 2.6, B.v + 0.03);
  const S = F.turn((B.u0 - 20.8) / 2, (B.v + B.back) / 2, 3).at(0, 0, Math.atan2(3.3, 11));
  for (const [i, u] of [-3.4, 0, 3.4].entries()) hangCell(k.art, k.art.cell(150, 200, A.poster(i + 1)), S, u, 0.5, 1.9, 2.6, 0.09);

  // ---- the open walk: columns, a lit ceiling, the drug store behind it
  k.plain.flat([[W.u0, W.v], [W.u1, W.v], [W.u1, 0], [W.u0, 0]].map(([u, v]) => F.g(u, v)), W.h, false, 0xf2ead8);
  hangCell(k.art, k.art.cell(460, 190, A.cvsGlass(0.3, 11)), F, -3.1, 0.02, 10.9, 4.3, W.v + 0.04);
  hangCell(k.art, k.art.cell(460, 190, A.cvsGlass(undefined, 11.3)), F, 8.1, 0.02, 11.3, 4.3, W.v + 0.04);
  box(k.plain, F, W.u0, W.u1, 4.3, W.h, W.v, W.v + 0.1, SHADE);
  box(k.metal, F, 2.3, 2.5, 0, 4.3, W.v, W.v + 0.12, STEEL);
  // the way in: a steel frame standing out from the glass, the hours on the pane beside it
  const D = F.at(T.CVS_DOOR - 0.23, W.v + 0.05);
  for (const s of [-1, 1]) box(k.metal, D, s * 1.2 - 0.11, s * 1.2 + 0.11, 0, 2.72, 0, 0.5, STEEL);
  box(k.metal, D, -1.31, 1.31, 2.5, 2.78, 0, 0.5, STEEL);
  hangCell(k.art, k.art.cell(300, 48, A.cvsOpen), D, 0, 2.8, 2.6, 0.42, 0.44);
  box(k.plain, F, T.CVS_DOOR - 2.9, T.CVS_DOOR + 2.9, W.h + 0.02, W.h + 1.32, 0.12, 0.34, WHITE);
  hangCell(k.art, k.art.cell(420, 90, A.cvsName), F, T.CVS_DOOR, W.h + 0.06, 5.7, 1.22, 0.36);
  for (let u = W.u0 + 1.6; u < W.u1; u += 2.7) box(k.lamp, F, u - 0.17, u + 0.17, W.h - 0.05, W.h - 0.01, -1.75, -1.41, 0xfff0d0);
  for (const u of W.posts) {
    box(k.plain, F, u - 0.42, u + 0.42, 0, W.h, -0.92, -0.08, WHITE, false);
    solid(b, F, u - 0.42, u + 0.42, -0.92, -0.08, 0, W.h);
    box(k.lamp, F, u - 0.12, u + 0.12, 2.6, 3, -0.08, 0.04, 0xffe6b4);
  }
  yield 'sky plaza front';

  // ---- the north end: glass to the second floor, the residents' porch with its louvres, the name over it
  const end: P[] = [[N.u0, 0.25], [N.u1, 0.25], [22.4, -5], [22.2, -9], [N.u0, -9]];
  around(pane, F, end, W.h, N.top, {}, (_, i) => i < 3);
  belt(k.plain, end.map(([u, v]) => F.g(u, v)), N.top - 0.1, N.top + 0.35, 0.1, WHITE);
  // (the residents' lobby looks out on the side street too; the wall behind it is the garage's)
  const lobby = (_: number, i: number): boolean => i === 1 || i === 2;
  around(bands, F, end, 0, W.h, { plain: true }, (n, i) => !lobby(n, i));
  around(pane, F, end, 0, W.h, {}, lobby);
  solidRing(b, end.map(([u, v]) => F.g(u, v)), 0, N.top);
  const P = T.PLAZA_PORCH;
  const mid = (P.u0 + P.u1) / 2;
  hangCell(k.art, k.art.cell(230, 220, A.residentsDoor), F, mid, 0.02, 2.9, 2.75, 0.28);
  for (const s of [-1, 1]) {
    box(k.lamp, F, mid + s * 1.85 - 0.09, mid + s * 1.85 + 0.09, 1.7, 2.3, 0.25, 0.37, 0xffe6b4);
    const u = s < 0 ? P.u0 + 0.2 : P.u1 - 0.2;
    box(k.plain, F, u - 0.16, u + 0.16, 0, P.h, P.out - 0.36, P.out - 0.04, WHITE, false);
    solid(b, F, u - 0.16, u + 0.16, P.out - 0.36, P.out - 0.04, 0, P.h);
    box(k.plain, F, u - 0.11, u + 0.11, P.h, P.h + 0.36, 0.25, P.out + 0.5, WHITE);
  }
  for (let v = 0.5; v < P.out + 0.4; v += 0.3) box(k.plain, F, P.u0 - 0.2, P.u1 + 0.2, P.h + 0.05, P.h + 0.3, v, v + 0.07, 0xf6f5f1);
  box(k.plain, F, P.u0 - 0.25, P.u1 + 0.25, P.h, P.h + 0.36, P.out + 0.44, P.out + 0.6, WHITE);
  const [x, z] = F.g(mid, P.out + 0.5);
  hang(b, placed(solidWords('SKY LAS VEGAS', "300 #px 'Century Gothic', 'Trebuchet MS', Arial, sans-serif", 5.6, 0.62, 0.12, 0.12), x, P.h + 0.74, z, F.yaw), letterFace(b, { color: 0x2a6fa8, glow: 0x7fc4ff, day: 0.05, night: 1 }), std(b, { color: 0x9aa2a8, roughness: 0.4, metalness: 0.6 }));
  yield 'sky plaza porch';

  // ---- the deck's own: palms along its south edge, white planters, a stair head
  const mg = new Merger();
  for (let i = 0; i < 7; i++) {
    const v = -15.5 - i * 3.2;
    const [px, pz] = F.g(-21 + (v < -22.2 ? (-22.2 - v) * 0.63 : (v + 22.2) * 0.29) + 1.3, v);
    palmInto(mg, px, pz, 5.6 + (i % 3) * 0.7, 40 + i, T.DECK);
  }
  for (let i = 0; i < 4; i++) palmInto(mg, ...F.g(17, -44 - i * 4.6), 6 + (i % 2) * 0.8, 60 + i, T.DECK);
  adopt(b, mg.flush(b));
  yield 'sky deck palms';
  for (const s of [pane, bands, decks]) {
    s.mesh(b);
    yield 'sky plaza walls';
  }
}

export function* skyShaft(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const X = T.SHAFT;
  const C = new Frame(X.x - ME.origin.x, X.z - ME.origin.z, X.yaw);
  const grid = new Skin({ wall: '#eef0ef', glass: '#2b8396', trim: '#f4f5f3', pattern: 'piers', bayW: 4.35, floorH: X.floor, lit: 0.34, light: '#ffe2ac', rough: 0.6 });
  const round = new Skin({ wall: '#e8ecec', glass: '#24566c', trim: '#cfd8da', pattern: 'curtain', bayW: 2.4, floorH: X.floor, lit: 0.22, light: '#ffe2ac', rough: 0.3, metal: 0.15 });
  const white = new Faces();
  const pale = std(b, { color: 0xc9c7c1, roughness: 0.95 });
  const from = T.DECK;
  /** One quarter of the outline, from the flat side round to the flat end, `d` outside the glass. */
  const bend = (d: number, n: number): P2[] => arc(X.flat, 3.4, X.long - X.flat + d, X.half - 3.4 + d, Math.PI / 2, 0, n);
  const quarter = bend(0, 9);
  /** The four corners: the same bend, mirrored. */
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const;
  const turned = (line: readonly P2[], su: number, sv: number): P[] => {
    const l = line.map(([u, v]) => [u * su, v * sv] as const);
    return su * sv > 0 ? l : [...l].reverse();
  };

  // ---- glass round the corners, white frames with teal windows between them and on the narrow ends
  for (const [su, sv] of corners) {
    const l = turned(quarter, su, sv);
    for (let i = 1; i < l.length; i++) skinWall(round, C, ...l[i - 1], ...l[i], from, X.ends, { base: from });
  }
  const flats = [[-X.flat, X.half + 0.5, X.flat, X.half + 0.5], [X.flat, -X.half - 0.5, -X.flat, -X.half - 0.5]] as const;
  for (const [u0, v0, u1, v1] of flats) {
    skinWall(grid, C, u0, v0, u1, v1, from, X.top - 3.2, { base: from });
    skinWall(grid, C, u0, v0, u1, v1, X.top - 3.2, X.top, { plain: true });
    const s = Math.sign(v0);
    for (const u of [u0, u1]) {
      const [near, far] = [v0, s * (X.half - 3)];
      // the cheeks where the flat front stands out from the round corners, and over their roofs
      if (Math.sign(u) === s) skinWall(grid, C, u, near, u, far, from, X.top, { plain: true });
      else skinWall(grid, C, u, far, u, near, from, X.top, { plain: true });
    }
  }
  for (const s of [1, -1]) skinWall(grid, C, s * X.long, s * 3.4, s * X.long, s * -3.4, from, X.ends, { base: from });
  yield 'sky shaft';

  // ---- balconies: a slab a floor round every corner with a glass rail, white boxes in two rows up each flat front
  const floors = Math.floor((X.ends - from) / X.floor);
  const lip = bend(1.35, 7);
  const inner = bend(-0.1, 7);
  const rail = new Faces();
  for (const [su, sv] of corners) {
    const [a, c] = [turned(inner, su, sv).map(([u, v]) => C.g(u, v)), turned(lip, su, sv).map(([u, v]) => C.g(u, v))];
    for (let i = 1; i <= floors; i++) white.shelf(a, c, from + i * X.floor - 0.3, false, SHADE);
    const back = [...c].reverse();
    rail.wall(back, from + 1, from + floors * X.floor + 1, { m: 1.6, v0: 0, v1: floors });
  }
  yield 'sky balconies';
  for (const v of [X.half + 0.5, -X.half - 0.5]) {
    const Y = C.at(0, v, v > 0 ? 0 : Math.PI);
    for (const u of [-6.5, 6.5]) {
      for (let i = 1; i <= floors + 2; i++) {
        const y = from + i * X.floor;
        box(white, Y, u - 1.15, u + 1.15, y - 0.2, y + 0.85, 0, 0.95, WHITE);
      }
    }
    for (const u of [-13, -8.7, -4.35, 0, 4.35, 8.7, 13]) {
      const X0 = Math.max(-12.6, Math.min(12.6, u));
      for (const [p, q, r, t] of [[-0.4, 0.4, 0.4, 0.4], [0.4, 0.4, 0.4, 0], [-0.4, 0, -0.4, 0.4]]) skinWall(grid, Y, X0 + p, q, X0 + r, t, from, X.tip - 1.5, { plain: true });
    }
  }
  // ---- the head: the round corners end lower with a white rim, the middle steps up twice under a comb of fins
  for (const [su, sv] of corners) {
    const l = turned(quarter, su, sv).map(([u, v]) => C.g(u, v));
    const cap = [...l, C.g(su * X.flat, sv * -0.01)];
    belt(white, cap, X.ends - 0.4, X.ends + 1, 0.5, WHITE);
    white.flat(cap, X.ends + 0.6, true, 0xc9c7c1);
  }
  const middle = [[-X.flat, X.half + 0.5], [X.flat, X.half + 0.5], [X.flat, -X.half - 0.5], [-X.flat, -X.half - 0.5]].map(([u, v]) => C.g(u, v));
  for (const s of [1, -1]) skinWall(grid, C, s * X.flat, s * (X.half - 3), s * X.flat, s * -(X.half - 3), X.ends, X.top, { plain: true });
  roof(b, middle, X.top, pale);
  belt(white, middle, X.top - 0.5, X.top + 0.5, 0.5, WHITE);
  const small = [[-8.5, 6.5], [8.5, 6.5], [8.5, -6.5], [-8.5, -6.5]].map(([u, v]) => C.g(u, v));
  white.prism(small, X.top, X.tip - 0.4, WHITE);
  belt(white, small, X.tip - 1, X.tip - 0.2, 0.8, WHITE);
  belt(k.lamp, middle, X.top + 0.5, X.top + 0.62, 0.3, 0xd8ecff);
  white.mesh(b, std(b, { vertexColors: true, roughness: 0.75 }));
  rail.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ map: railing(b), transparent: true, side: THREE.DoubleSide, roughness: 0.3, depthWrite: false })), false);
  yield 'sky head';
  for (const s of [grid, round]) {
    s.mesh(b);
    yield 'sky walls';
  }
  yield* k.finish();
}

/** One floor of balcony seen from outside: the slab's white edge, a glass rail with a steel top, and nothing over it. */
function railing(b: DistrictBuilder): THREE.CanvasTexture {
  const [w, h] = [64, 128];
  return picture(b, w, h, (g) => {
    const m = h / 3.2;
    // (from the top down: the rail, its glass, the slab under it, then the open air over the balcony below)
    const slabTop = m;
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(238,237,233,1)';
    g.fillRect(0, slabTop, w, m * 0.3);
    g.fillStyle = 'rgba(150,190,200,0.38)';
    g.fillRect(0, 0, w, slabTop);
    g.fillStyle = 'rgba(214,220,222,1)';
    g.fillRect(0, 0, w, m * 0.07);
    g.fillRect(0, 0, w * 0.05, slabTop);
  }, true);
}

export function* skyStreet(b: DistrictBuilder, blocked: (x: number, z: number, r: number) => boolean): Generator<string> {
  const k = Kit.of(b, 'block');
  const o = ME.origin;
  const F = Frame.of(T.PLAZA, o);
  const at = (u: number, v: number): P => on(T.PLAZA, u, v);
  // pavers under the open walk and out to the sidewalk; gravel in the beds
  plazaFloor(b, [at(-8.6, -3.2), at(20.8, -3.2), at(20.8, 0), at(20.8, 5.4), at(14.4, 5.4), at(14.4, 1.4), at(-2.2, 1.4), at(-2.2, 5.4), at(-9, 5.4), at(-9, 0)], { base: '#cbc4b7', joint: '#9c9588', along: [Math.cos(F.yaw), -Math.sin(F.yaw)], slabs: 10, metres: 6, pattern: 'grid' }, FLOOR_Y);
  gravel(b, [at(-2.2, 1.4), at(14.4, 1.4), at(14.4, 5.4), at(-2.2, 5.4)], o);
  gravel(b, [at(-16.9, 0.6), at(-9, 0.6), at(-9, 5.4), at(-15.4, 5.4)], o);
  /** A low white curb round a bed. */
  const curb = (u0: number, u1: number, v0: number, v1: number): void => {
    box(k.plain, F, u0, u1, 0, 0.3, v1 - 0.2, v1, SHADE);
    for (const u of [u0, u1 - 0.2]) box(k.plain, F, u, u + 0.2, 0, 0.3, v0, v1, SHADE);
  };
  curb(-2.2, 14.4, 1.4, 5.4);
  curb(-15.8, -9, 0.7, 5.4);
  yield 'sky paving';
  const g = new Garden();
  for (let i = 0; i < 14; i++) g.heap(...F.g(-1.5 + i * 1.18, 4.75 - (i % 2) * 0.22), 0.36, 20 + i, 6, i % 3 ? [0xf0567a, 0xffa9bd] : [0xffffff, 0xf4e6c0]);
  for (let i = 0; i < 5; i++) g.heap(...F.g(-14.6 + i * 1.2, 4.7), 0.38, 40 + i, 6, [0xf6c21e, 0xffe27a]);
  for (const [i, u] of [1.4, 6, 10.8].entries()) g.sago(...F.g(u, 2.5), 1.1, 71 + i, 0.3);
  g.plant(b);
  // the lights along the front, each with a flared head
  for (const [u, v] of [[-8.2, 5], [-2.9, 5], [3.4, 3.4], [9.2, 3.4], [15.1, 5], [20.2, 5]] as const) {
    const [x, z] = F.g(u, v);
    pathLight(b, k, x, z, 3.1, STEEL);
  }
  const yaw = F.yaw + Math.PI / 2;
  yield* plant(b, [
    ...[-0.6, 1.7, 4, 6.3, 8.6, 10.9, 13].flatMap((u) => [HEDGE, ...at(u, 3.7), yaw]),
    ...[-14.2, -11.9].flatMap((u) => [HEDGE, ...at(u, 1.6), yaw]),
    DATE, ...at(-14, 3.3), 8.6, DATE, ...at(-10.4, 3.4), 9.2, LEAF, ...at(4, 2.5), 4.6, LEAF, ...at(8.8, 2.5), 4.4, FAN, ...at(13.2, 2.6), 11.5,
  ], o, blocked);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(ME.door[0] - o.x, 0, ME.door[1] - o.z), radius: 2.6, label: 'CVS Pharmacy', hint: 'water, snacks, sunscreen, a phone charger', catalog: 'cvs-sky' });
  for (const [u, v, y, much] of [[T.CVS_DOOR, -1.4, 3.6, 5], [6, -1.4, 3.6, 4], [17.5, 1.6, 3.4, 3]] as const) {
    const [x, z] = F.g(u, v);
    b.light(0xfff0d8, much, 14, x, y, z, 0.1);
  }
  const stand = (u: number, v: number, turn: number, pose: 'photo' | 'talk' | 'phone' | 'gawk') => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + turn, pose });
  standers(b, 'plaza', [stand(2.4, -1.7, 1.3, 'talk'), stand(3.3, -1.8, -1.7, 'talk'), stand(16.2, 4.2, 0.6, 'phone')]);
}
