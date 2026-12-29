// The Hofbräuhaus Las Vegas (`?district=heroHofbrau`), across from the Virgin: the beer hall of Munich again, in white with a red roof. An arcade on Harmon
// Avenue with the door behind it, the dark bay on the corner, gables with scrolls, windows with flowers, tables under umbrellas on Paradise Road and a wagon
// of barrels. The door opens on insideHofbrau.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/hofbrauFacts.ts';
import { Faces, bollards, forecourt, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import * as A from './heroHofbrauArt.ts';
import { ARCADE, ARCHES, BACK, BAY, CUT, EAVES, END, GABLE, GROUND_FLOOR, HARMON, HEDGES, HEDGE_OUT, HEEL, HOUSE, LEAN, NOTCH, ON_BACK, ON_END, ON_HARMON, ON_PARADISE, ON_YARD, ORIGIN, PARADISE, RIDGE, RISER, SITE, TABLES, WAGON, WAITING, WINGS, YARD, on } from './heroHofbrauPlan.ts';
import type { Openings, Side } from './heroHofbrauPlan.ts';
import { local, solidRing } from './heroChapelKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { boards, doorOf, gardenTable, hang, leaves, mansard, stucco, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const WARM = new THREE.Color(0xffca80);
const yaw = (w: Side): number => Math.atan2(-w.u[1], w.u[0]);
const white = (b: DistrictBuilder): THREE.MeshStandardMaterial => stucco(b, 'hofbrau white', '#efebe1', 'rgba(120,110,92,0.12)', '#5a4c38', 'rgba(255,206,140,0.55)');
/** A shape drawn on a wall (x to the reader's right, y up), so thick, `out` metres before it. */
function onWall(p: Pile, w: Side, s: number, shape: THREE.Shape, thick: number, out: number, tile = 8): void {
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 10 });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  const [x, z] = on(w, s, out);
  p.add(g, X(x), 0, Z(z), 0, yaw(w));
}

/** The windows of a wall, with sills, flowers and hoods. */
function windows(b: DistrictBuilder, w: Side, o: Openings, trim: Faces, green: Faces, red: Faces): void {
  const sheet = boards(b);
  const put = (paint: (typeof A)['narrow'], cw: number, ch: number, s: number, y: number, wide: number, tall: number): void => {
    const [x, z] = on(w, s, 0.05);
    hang(sheet, O, sheet.cell(cw, ch, paint), [x, y + tall / 2, z], w.u[0], w.u[1], wide, tall);
  };
  const sill = (s: number, y: number, half: number): void => { const [x, z] = on(w, s, 0.1); trim.bar(x, z, w.u[0], w.u[1], half + 0.1, 0.13, y - 0.14, y); };
  for (const [at, k] of [...o.pair.map((s) => [s, [-0.62, 0.62]] as const), ...o.trio.map((s) => [s, [-1.25, 0, 1.25]] as const)]) {
    for (const d of k) put(A.narrow, 64, 144, at + d, 8, 1, 2.35);
    sill(at, 8, Math.max(...k) + 0.55);
  }
  for (const s of o.fan) { put(A.fan, 168, 90, s, 8.3, 3.3, 1.75); sill(s, 8.3, 1.7); }
  for (const s of o.low) {
    put(PANES, 76, 80, s, 4.95, 1.15, 1.2);
    sill(s, 4.95, 0.6);
    const [x, z] = on(w, s, 0.24);
    green.bar(x, z, w.u[0], w.u[1], 0.58, 0.13, 4.9, 5.14);
    for (let i = 0; i < 6; i++) { const [u, v] = on(w, s - 0.48 + i * 0.19, 0.27 + (i % 2) * 0.05); (i % 3 === 1 ? green : red).bar(u, v, w.u[0], w.u[1], 0.075, 0.075, 5.1 + (i % 2) * 0.05, 5.24 + (i % 2) * 0.07); }
  }
  for (const s of o.great) { put(A.great, 216, 270, s, 0.9, 4.3, 5.2); sill(s, 0.9, 2.25); }
}
const PANES = A.panes('#4c7a78', 2, 2);
const LATTICE = A.panes('#1c211e', 3, 5, 3);
const DORMER = A.panes('#4c7a78', 4, 1);

function* house(b: DistrictBuilder): Generator<string> {
  const [plain, trim, green, red, soffit, glassy, dressed] = Array.from({ length: 7 }, () => new Faces(O));
  const [stucced, stones] = [new Pile(), new Pile()];
  // the walls down to the ground; on Harmon Avenue the arcade stands in for the foot of it
  for (const w of [PARADISE, CUT, BACK, NOTCH, YARD, END, HEEL]) wall(plain, w.a, on(w, w.long), 0, EAVES, 8, 8);
  wall(plain, HARMON.a, on(HARMON, HARMON.long), ARCADE.top, EAVES, 8, 8);
  // its arches: a stretch of wall with six round openings, dressed in stone round them and at the feet
  const front = new THREE.Shape([[0, 0], [HARMON.long, 0], [HARMON.long, ARCADE.top], [0, ARCADE.top]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const s of ARCHES) {
    const hole = new THREE.Path();
    hole.moveTo(s - ARCADE.r, 0.001);
    hole.lineTo(s - ARCADE.r, ARCADE.spring);
    hole.absarc(s, ARCADE.spring, ARCADE.r, Math.PI, 0, true);
    hole.lineTo(s + ARCADE.r, 0.001);
    front.holes.push(hole);
    const ring = new THREE.Shape();
    ring.absarc(s, ARCADE.spring, ARCADE.r + 0.42, 0, Math.PI, false);
    ring.lineTo(s - ARCADE.r, ARCADE.spring);
    ring.absarc(s, ARCADE.spring, ARCADE.r, Math.PI, 0, true);
    onWall(stones, HARMON, 0, ring, 0.12, 0, 2);
  }
  onWall(stucced, HARMON, 0, front, ARCADE.thick, -ARCADE.thick);
  for (let i = 0; i <= ARCHES.length; i++) {
    // (a little into the openings, so stone and wall never share a face)
    const [l, r] = [i ? ARCHES[i - 1] + ARCADE.r - 0.04 : 0.5, i < ARCHES.length ? ARCHES[i] - ARCADE.r + 0.04 : HARMON.long - 0.4];
    const [px, pz] = on(HARMON, (l + r) / 2, 0.04 - ARCADE.thick / 2);
    dressed.bar(px, pz, HARMON.u[0], HARMON.u[1], (r - l) / 2, ARCADE.thick / 2 + 0.08, 0, ARCADE.spring, 2);
    const [a, c] = [on(HARMON, r), on(HARMON, l)];
    b.collider(X(a[0]), X(c[0]), Z(Math.min(a[1], c[1]) - 0.12), Z(Math.max(a[1], c[1]) + ARCADE.thick + 0.04), 0, ARCADE.top, true);
  }
  yield 'arches';
  const { x0, x1, z } = ARCADE;
  wall(plain, [x1, z], [x0, z], 0, ARCADE.top, 8, 8, [DOOR]);
  wall(plain, [x0, z], [x0, 783.9], 0, ARCADE.top, 8, 8);
  wall(plain, [x1, 784.4], [x1, z], 0, ARCADE.top, 8, 8);
  soffit.deck([[x0, 783.9], [x1, 784.4], [x1, z], [x0, z]], ARCADE.top, 4, true);
  doorOf(DOOR, glassy, trim);
  // a cornice under the eaves, a belt over the arcade
  for (const w of [PARADISE, CUT, HARMON, BACK, NOTCH, YARD, END, HEEL]) {
    const [cx, cz] = on(w, w.long / 2, 0.16);
    trim.bar(cx, cz, w.u[0], w.u[1], w.long / 2 + 0.16, 0.18, EAVES - 0.35, EAVES);
    trim.bar(cx, cz, w.u[0], w.u[1], w.long / 2 + 0.3, 0.32, EAVES - 0.12, EAVES + 0.06);
  }
  yield 'walls';
  windows(b, PARADISE, ON_PARADISE, trim, green, red);
  windows(b, HARMON, ON_HARMON, trim, green, red);
  windows(b, BACK, ON_BACK, trim, green, red);
  windows(b, YARD, ON_YARD, trim, green, red);
  windows(b, END, ON_END, trim, green, red);
  yield 'windows';
  plain.mesh(b, white(b));
  stucced.mesh(b, white(b), true);
  stones.mesh(b, A.stone(b), true);
  dressed.mesh(b, A.stone(b));
  tint(b, trim, 'white');
  tint(b, green, 0x3f6a34);
  tint(b, red, 0xc02c34);
  tint(b, soffit, 'soffit');
  glassy.mesh(b, leaves(b, 'hofbrau doors', '#4a2a16', '#ffc46a'), false);
  solidRing(b, local(GROUND_FLOOR, O), 0, ARCADE.top);
  solidRing(b, local(HOUSE, O), ARCADE.top, EAVES);
  b.building(X(1904), Z(812), 30, 58, '#efebe1', 'Hofbräuhaus');
  yield 'solid house';
}

/** A gable with scrolls: seen from the front, x from its middle. */
function gableShape(): THREE.Shape {
  const { half, foot } = GABLE;
  const s = new THREE.Shape();
  s.moveTo(-half, foot);
  s.lineTo(half, foot);
  s.lineTo(half, foot + 1.9);
  s.quadraticCurveTo(half - 0.9, foot + 1.9, half - 1.1, foot + 3.5);
  s.lineTo(half - 1.5, foot + 3.5);
  s.lineTo(half - 1.5, foot + 3.9);
  s.quadraticCurveTo(half - 2.5, foot + 4, half - 2.7, foot + 5.6);
  s.lineTo(1.05, foot + 5.6);
  s.absarc(0, foot + 5.6, 1.05, 0, Math.PI, false);
  s.lineTo(-half + 2.7, foot + 5.6);
  s.quadraticCurveTo(-half + 2.5, foot + 4, -half + 1.5, foot + 3.9);
  s.lineTo(-half + 1.5, foot + 3.5);
  s.lineTo(-half + 1.1, foot + 3.5);
  s.quadraticCurveTo(-half + 0.9, foot + 1.9, -half, foot + 1.9);
  s.closePath();
  return s;
}

function* roof(b: DistrictBuilder): Generator<string> {
  const [red, flat, face, trim] = Array.from({ length: 4 }, () => new Faces(O));
  const [gables, balls] = [new Pile(), new Pile()];
  const sheet = boards(b);
  WINGS.forEach((ring, i) => flat.deck(mansard(red, ring, EAVES + 0.04, RIDGE, LEAN, 2), RIDGE - i * 0.02, 4));
  // the windows in the roof, each under a little roof of its own
  for (const [w, o] of [[PARADISE, ON_PARADISE], [HARMON, ON_HARMON], [BACK, ON_BACK], [YARD, ON_YARD], [END, ON_END]] as const) for (const s of o.dormers) {
    const [cx, cz] = on(w, s, -2.2);
    face.bar(cx, cz, w.u[0], w.u[1], 1.5, 1.05, EAVES + 0.5, 13.5, 8);
    const [hx, hz] = on(w, s, -2.35);
    red.bar(hx, hz, w.u[0], w.u[1], 1.75, 1.45, 13.5, 13.66, 2);
    const [gx, gz] = on(w, s, -1.1);
    hang(sheet, O, sheet.cell(150, 62, DORMER), [gx, 12.82, gz], w.u[0], w.u[1], 2.5, 1.02);
  }
  yield 'dormers';
  // the two gables, a ridge running back from each into the roof, balls on their steps
  for (const [w, at] of [[PARADISE, GABLE.at], [BACK, GABLE.back]] as const) {
    onWall(gables, w, at, gableShape(), 0.5, -0.38);
    const top = GABLE.foot + 4.4;
    for (const d of [-1, 1]) {
      const [e0, e1, m0, m1] = [on(w, at + d * 3, -0.3), on(w, at + d * 3, -4), on(w, at, -0.3), on(w, at, -6.4)];
      const slope: [number, number, number][] = [[e0[0], EAVES, e0[1]], [e1[0], EAVES, e1[1]], [m1[0], top, m1[1]], [m0[0], top, m0[1]]];
      if (d > 0) red.quad(slope[0], slope[1], slope[2], slope[3], 0, 2, 0, 2.4);
      else red.quad(slope[1], slope[0], slope[3], slope[2], 0, 2, 0, 2.4);
    }
    for (const [u, y, r] of [[-3.7, 1.9, 0.24], [3.7, 1.9, 0.24], [-2.7, 3.9, 0.2], [2.7, 3.9, 0.2], [0, 6.65, 0.26]] as const) {
      const [x, z] = on(w, at + u, -0.12);
      balls.add(new THREE.CylinderGeometry(r * 0.4, r * 0.8, 0.5, 8), X(x), GABLE.foot + y + 0.25, Z(z));
      balls.add(new THREE.SphereGeometry(r, 10, 8), X(x), GABLE.foot + y + 0.5 + r * 0.8, Z(z));
    }
    const put = (cell: ReturnType<typeof sheet.cell>, y: number, wide: number, tall: number): void => { const [x, z] = on(w, at, 0.17); hang(sheet, O, cell, [x, y, z], w.u[0], w.u[1], wide, tall); };
    put(sheet.cell(330, 78, A.words('Hofbräuhaus', A.BLUE, A.FRAKTUR)), GABLE.foot + 1.25, 5.8, 1.35);
    put(sheet.cell(150, 150, A.roundel), GABLE.foot + 4.9, 1.9, 1.9);
    for (const y of [2.1, 3.7]) { const [x, z] = on(w, at, 0.14); trim.bar(x, z, w.u[0], w.u[1], y < 3 ? 3.4 : 2.4, 0.1, GABLE.foot + y, GABLE.foot + y + 0.16); }
  }
  // the wall that rises through the roof half way along
  const [rx, rz] = on(PARADISE, RISER, 0);
  const rise = new THREE.Shape([[-LEAN - 0.6, EAVES - 0.4], [0.12, EAVES - 0.4], [0.12, 12.4], [-0.5, 12.6], [-LEAN + 0.6, 17.4], [-LEAN + 0.6, 18.6], [-LEAN - 0.6, 18.6]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(rise, { depth: 0.45, bevelEnabled: false });
  g.translate(0, 0, -0.22);
  // (drawn along the way out of the wall instead of along it)
  gables.add(g, X(rx), 0, Z(rz), 0, Math.atan2(-PARADISE.n[1], PARADISE.n[0]));
  const [tx, tz] = on(PARADISE, RISER, -LEAN);
  balls.add(new THREE.CylinderGeometry(0.16, 0.4, 1, 8), X(tx), 19.1, Z(tz));
  balls.add(new THREE.SphereGeometry(0.34, 10, 8), X(tx), 19.8, Z(tz));
  red.mesh(b, A.tiles(b));
  tint(b, flat, 0x8f8a80);
  face.mesh(b, white(b));
  gables.mesh(b, white(b), true);
  tint(b, trim, 'white');
  tint(b, balls, 'white');
  yield 'roof';
}

/** The dark bay on the corner, the letters, the banners, the lamps. */
function* corner(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [metal, copper, iron, lamps] = [new Pile(), new Pile(), new Pile(), new Pile()];
  const sheet = boards(b);
  const { x, z, r, y0, y1 } = BAY;
  const eight = (r0: number, r1: number, h: number, y: number, p = metal): void => p.add(new THREE.CylinderGeometry(r0, r1, h, 8), X(x), y, Z(z), 0, Math.PI / 8);
  eight(r, r, y1 - y0, (y0 + y1) / 2);
  eight(r, 1.35, 0.9, y0 - 0.45);
  eight(1.35, 0.35, 0.8, y0 - 1.3);
  for (const [y, k] of [[y0, 0.16], [y0 + 1.05, 0.1], [y0 + 3.45, 0.14], [y0 + 4.4, 0.1], [y1, 0.24]] as const) eight(r + k, r + k * 0.5, 0.18, y);
  const cap = new THREE.SphereGeometry(r + 0.12, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.scale(1, 0.62, 1);
  copper.add(cap, X(x), y1 + 0.08, Z(z));
  copper.add(new THREE.CylinderGeometry(0.05, 0.16, 0.9, 6), X(x), y1 + 1.7, Z(z));
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const [nx, nz] = [Math.cos(a), Math.sin(a)];
    if (nx > 0.3 && nz > -0.3) continue; // (in the house)
    const d = r * Math.cos(Math.PI / 8) + 0.03;
    for (const y of [y0 + 1.15, y0 + 4.5]) hang(sheet, O, sheet.cell(80, 128, LATTICE), [x + nx * d, y + 1.12, z + nz * d], nz, -nx, 1.32, 2.1);
    const p = r + 0.02;
    metal.add(new THREE.CylinderGeometry(0.09, 0.09, y1 - y0, 6), X(x + Math.cos(a + Math.PI / 8) * p), (y0 + y1) / 2, Z(z + Math.sin(a + Math.PI / 8) * p));
  }
  b.collider(X(x - r), X(x + r), Z(z - r), Z(z + r), y0 - 1.7, y1 + 1.4);
  tint(b, metal, 0x353d39);
  tint(b, copper, 0x6fa88f);
  yield 'bay';
  const put = (w: Side, s: number, y: number, cell: ReturnType<typeof sheet.cell>, wide: number, tall: number, out = 0.14): void => { const [u, v] = on(w, s, out); hang(sheet, O, cell, [u, y, v], w.u[0], w.u[1], wide, tall); };
  const [name, more, bavarian, open, disc, flag] = [
    sheet.cell(620, 44, A.words('HOFBRÄUHAUS LAS VEGAS', A.BLUE)),
    sheet.cell(520, 40, A.words('MORE THAN BRATS & BEER', A.BLUE)),
    sheet.cell(470, 40, A.words('BAVARIAN RESTAURANT', A.BLUE)),
    sheet.cell(36, 150, A.down('OPEN', '#c0282c')),
    sheet.cell(150, 150, A.roundel),
    sheet.cell(60, 220, A.banner),
  ];
  put(PARADISE, 6.6, 7.15, name, 7.6, 0.56);
  put(PARADISE, 21.4, 7.15, bavarian, 9.4, 0.8);
  put(PARADISE, 43, 7.15, more, 11, 0.84);
  put(PARADISE, 53, 9, open, 0.62, 2.7);
  put(PARADISE, 32.7, 5.4, sheet.cell(170, 130, A.board), 3.2, 2.45, 0.2);
  put(HARMON, 21.4, 7.05, name, 11.6, 0.86);
  put(HARMON, 8.2, 7.05, bavarian, 8.6, 0.73);
  put(HARMON, 21.4, 9.1, disc, 2.1, 2.1);
  put(HARMON, 24, 9.1, open, 0.6, 2.6);
  put(BACK, 12, 7.05, name, 10.4, 0.78);
  for (const s of [10.9, 17.8, 25]) put(PARADISE, s, 3.6, flag, 0.8, 3.1);
  put(HARMON, ARCHES[3], 3.45, sheet.cell(260, 40, A.words('WILLKOMMEN', '#5a3a1c', A.FRAKTUR, '#ffd890')), 2.2, 0.36, -2.72);
  // lanterns between the arches and by the great windows
  const lantern = (px: number, pz: number, y: number): void => {
    iron.add(new THREE.CylinderGeometry(0.2, 0.13, 0.08, 6), X(px), y + 0.24, Z(pz));
    iron.add(new THREE.ConeGeometry(0.22, 0.2, 6), X(px), y + 0.37, Z(pz));
    lamps.add(new THREE.CylinderGeometry(0.16, 0.1, 0.4, 6), X(px), y, Z(pz));
    glow.point(X(px), y, Z(pz), WARM);
  };
  for (const s of [...ARCHES.slice(1).map((v, i) => (v + ARCHES[i]) / 2)]) { const [u, v] = on(HARMON, s, 0.34); lantern(u, v, 2.7); }
  for (const s of [10, 33.6, 40]) { const [u, v] = on(PARADISE, s, 0.34); lantern(u, v, 3.2); }
  for (const s of [ARCHES[1], ARCHES[3], ARCHES[5]]) { const [u, v] = on(HARMON, s, -1.7); lantern(u, v, 3.7); }
  tint(b, iron, 0x1c1c1e);
  tint(b, lamps, 'lamp');
  yield 'letters';
}

function* ground(b: DistrictBuilder): Generator<string> {
  const [paved, blue, pale, wood, hedge, sign] = Array.from({ length: 6 }, () => new Faces(O));
  const [poles, barrels, hoops, wheels] = [new Pile(), new Pile(), new Pile(), new Pile()];
  const patch = (s0: number, s1: number, out: number): void => paved.deck([on(PARADISE, s0, 0), on(PARADISE, s1, 0), on(PARADISE, s1, out), on(PARADISE, s0, out)].reverse(), 0.02, 4);
  patch(8, 34, 7.8);
  paved.deck([[1876, 779.6], [1921, 779.6], [1921, 786.6], [1876, 786.6]], 0.018, 4);
  paved.mesh(b, forecourt(b, '#b9ad9c', '#8f8474'));
  TABLES.forEach(([x, z], i) => gardenTable(b, O, x, z, blue, pale, wood, poles, 0.4 + i * 0.5));
  for (const [s0, s1] of HEDGES) {
    const [cx, cz] = on(PARADISE, (s0 + s1) / 2, HEDGE_OUT);
    hedge.bar(cx, cz, PARADISE.u[0], PARADISE.u[1], (s1 - s0) / 2, 0.34, 0, 0.85, 2);
    for (let s = s0 + 0.35; s < s1; s += 0.7) {
      const [x, z] = on(PARADISE, s, HEDGE_OUT);
      hedge.bar(x, z, PARADISE.u[1], PARADISE.u[0], 0.3, 0.3, 0.8, 0.94 + ((Math.round(s * 7) * 5) % 4) * 0.04, 2);
      b.collider(X(x) - 0.42, X(x) + 0.42, Z(z) - 0.42, Z(z) + 0.42, 0, 0.9, true);
    }
  }
  yield 'patio';
  // the beer wagon: a rack of barrels on four wheels
  const w = WAGON;
  wood.bar(w.x, w.z, 0, 1, w.half, 0.75, 0.86, 1);
  for (const s of [-0.74, 0.74]) { wood.bar(w.x + s, w.z, 0, 1, w.half, 0.05, 1, 1.24); sign.bar(w.x + s * 1.06, w.z, 0, 1, 1.6, 0.02, 0.98, 1.3); }
  wood.bar(w.x, w.z - w.half - 0.7, 0, 1, 0.75, 0.06, 0.7, 0.82);
  for (const [n, y] of [[5, 1.42], [4, 2.06]] as const) for (let i = 0; i < n; i++) {
    const z = w.z + (i - (n - 1) / 2) * 0.8;
    const staves = new THREE.SphereGeometry(0.42, 14, 8, 0, Math.PI * 2, 0.62, Math.PI - 1.24);
    staves.scale(0.95, 1.65, 0.95);
    barrels.add(staves, X(w.x), y, Z(z), 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) barrels.add(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 14), X(w.x + s * 0.55), y, Z(z), 0, 0, Math.PI / 2);
    for (const s of [-0.42, -0.2, 0.2, 0.42]) { const g = new THREE.CylinderGeometry(1, 1, 0.045, 14, 1, true); const k = 0.4 * Math.sqrt(Math.max(0.1, 1 - (s / 0.72) ** 2)) + 0.012; g.scale(k, 1, k); hoops.add(g, X(w.x + s), y, Z(z), 0, 0, Math.PI / 2); }
  }
  for (const sx of [-0.92, 0.92]) for (const sz of [-1.35, 1.35]) {
    wheels.add(new THREE.TorusGeometry(0.52, 0.05, 5, 20), X(w.x + sx), 0.56, Z(w.z + sz), 0, Math.PI / 2);
    wheels.add(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), X(w.x + sx), 0.56, Z(w.z + sz), 0, 0, Math.PI / 2);
    for (let k = 0; k < 5; k++) { const a = (k * Math.PI) / 5; wheels.bar(new THREE.Vector3(X(w.x + sx), 0.56 + Math.sin(a) * 0.5, Z(w.z + sz) + Math.cos(a) * 0.5), new THREE.Vector3(X(w.x + sx), 0.56 - Math.sin(a) * 0.5, Z(w.z + sz) - Math.cos(a) * 0.5), 0.025); }
  }
  b.collider(X(w.x - 0.95), X(w.x + 0.95), Z(w.z - w.half - 0.2), Z(w.z + w.half + 0.2), 0, 2.4, true);
  const sheet = boards(b);
  const plate = sheet.cell(420, 44, A.words('HOFBRÄU MÜNCHEN', '#ffffff', undefined, '#ffffff'));
  for (const s of [-1, 1]) hang(sheet, O, plate, [w.x + s * 0.82, 1.14, w.z], 0, -s, 3, 0.26);
  tint(b, blue, 0x2a54a8);
  tint(b, pale, 0xe8ecf4);
  tint(b, wood, 0x7a5230);
  tint(b, sign, 0x1d3780);
  tint(b, hedge, 0x47683a);
  tint(b, poles, 0x4a4a4c);
  tint(b, barrels, 0x9a6a36);
  tint(b, hoops, 0x2a2a2c);
  tint(b, wheels, 0x5a3a20);
  bollards(b, O, [[1884, 779.4], [1926, 779.6]] satisfies P[]);
  yield 'wagon';
  const poses = ['talk', 'free', 'phone', 'phone', 'pockets'] as const;
  standers(b, 'hofbrau', WAITING.map(([x, z, turn], i) => ({ x: X(x), y: 0, z: Z(z), yaw: turn, pose: poses[i % poses.length] })));
  yield 'people';
  yield* sheet.build(0.1, 0.95, { roughness: 0.5, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-hofbrau',
    zone: 'Hofbräuhaus',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 420,
    paving: null,
    estimate: { vertices: 30000, geometryMB: 3, canvasMB: 14 },
    pieces: [house, roof, corner, ground],
  });
}
