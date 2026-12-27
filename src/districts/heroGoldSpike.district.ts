// The Gold Spike (`?district=heroGoldSpike`), Ogden Avenue at 4th Street downtown: a casino until 2013, a bar with a yard since. Six floors of white and rust
// bands over a stone ground floor, the lit letter board round the corner with the scripts in bulbs on it, and behind the house the yard: painted games on
// concrete, picnic tables, turf, strings of lamps, a stage, the old CASINO sign and a gold snake. The doors open on insideGoldSpike.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ALONG, DOOR, OUT, YARD_DOOR } from '../realMap/goldSpikeFacts.ts';
import '../world/smallCasinoCatalogs.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, forecourt, outward, tint, words } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { local, solidRing } from './heroChapelKit.ts';
import { back, base, bulbs, chess, court, dots, fins, front, letters, mural, oldSign, sign, squares } from './heroGoldSpikeArt.ts';
import { BODY, CHESS, COURT, CUPS, DEEP, DOTS, GATE, HUT, HUT_Y, LAMP, LINE, MARQUEE, OLD_SIGN, ORIGIN, PICNIC, PINGPONG, PODIUM_Y, POLES, SIGN, SITE, SLAB, SNAKE, SQUARES, STAGE, STAGE_Y, TOWER, TOWER_OF_WOOD, TOWER_RING, TREES, WAITING, WIDE, at, square } from './heroGoldSpikePlan.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { HEAVY } from './placeKit.ts';
import type { Paint } from './roadsideKit.ts';
import { boards, doorOf, hang, inset, leaves, look, round, stucco, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const V3 = ([x, z]: P, y: number) => new THREE.Vector3(X(x), y, Z(z));
const BULB = new THREE.Color(0xffd48a);
const RED = new THREE.Color(0xff3a28);
/** Which way a wall is read, for its four sides: along Ogden's from west to east, along the yard's the other way, 4th Street's from north to south, the alley's back. */
const [AX, AZ] = ALONG;
const [OX, OZ] = OUT;
const READ = { ogden: [AX, AZ], yard: [-AX, -AZ], fourth: [OX, OZ], alley: [-OX, -OZ] } as const;
const [NW, NE, SE, SW] = BODY;
/** A solid box standing askew with the house: p0, p1, q0, q1. */
const solid = (b: DistrictBuilder, p0: number, p1: number, q0: number, q1: number, y0: number, y1: number): void => solidRing(b, local(square(p0, p1, q0, q1), O), y0, y1);
/** A bar along the house. */
const bar = (f: Faces, p0: number, p1: number, q0: number, q1: number, y0: number, y1: number, tile = 4): void => {
  const [x, z] = at((p0 + p1) / 2, (q0 + q1) / 2);
  f.bar(x, z, AX, AZ, (p1 - p0) / 2, (q1 - q0) / 2, y0, y1, tile);
};

function* house(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [plain, stone, rooms, behind, ends, cap, rust, dark, panes, trim] = Array.from({ length: 10 }, () => new Faces(O));
  const sheet = boards(b);
  // the ground floor: stone and glass on both streets, plain on the alley, painted on the yard's side
  wall(stone, SW, SE, 0, 3.5, 6.5, 3.5, [DOOR]);
  wall(stone, NW, SW, 0, 3.5, 6.5, 3.5);
  wall(plain, SW, SE, 3.5, PODIUM_Y, 8, 8);
  wall(plain, NW, SW, 3.5, PODIUM_Y, 8, 8);
  wall(plain, SE, NE, 0, PODIUM_Y, 8, 8);
  wall(plain, NE, NW, 0, PODIUM_Y, 8, 8, [YARD_DOOR]);
  doorOf(DOOR, panes, trim);
  doorOf(YARD_DOOR, panes, trim);
  const [mx, mz] = at(9.6, 0.05);
  hang(sheet, O, sheet.cell(720, 130, mural), [mx, 2.3, mz], ...READ.yard, 17.6, 3.2);
  words(sheet, O, 'THE LOUNGE', [YARD_DOOR.x - OX * 0.06, YARD_DOOR.h + 0.35, YARD_DOOR.z - OZ * 0.06], ...READ.yard, 0.62, { font: HEAVY, color: '#ffd06a' });
  const rim = inset(outward(BODY), -0.14);
  cap.band(rim, PODIUM_Y - 0.3, PODIUM_Y, 4, 4, { closed: true });
  cap.deck(rim, PODIUM_Y - 0.02, 4);
  yield 'ground floor';
  // six floors of rooms
  const t = TOWER;
  const [tnw, tsw, tse, tne] = [at(t.p0, t.q1), at(t.p0, t.q0), at(t.p1, t.q0), at(t.p1, t.q1)];
  rooms.band([tsw, tse], t.y0, t.top, 6.5, 6, { whole: 1 });
  behind.band([tne, tnw], t.y0, t.top, 6.5, 6);
  ends.band([tnw, tsw], t.y0, t.top, 8, 8);
  ends.band([tse, tne], t.y0, t.top, 8, 8);
  // a dark shaft and a rust one on the yard's side, dark windows of the stairs in the ends
  bar(dark, 24, 27.4, t.q1 - 0.1, t.q1 + 0.35, t.y0, t.top + 0.8);
  bar(rust, t.p1 - 3.4, t.p1 + 0.06, t.q1 - 0.1, t.q1 + 0.3, t.y0, t.top + 0.4);
  bar(dark, t.p0 - 0.16, t.p0 + 0.1, t.q1 - 4.4, t.q1 - 2.4, t.y0 + 0.6, t.top - 4.6);
  // the rust parapet set back on the roof, and the lift's house
  cap.deck(TOWER_RING, t.top, 4);
  cap.band(outward(TOWER_RING), t.top - 0.02, t.top + 0.35, 4, 4, { closed: true });
  bar(rust, t.p0 + 3, t.p1 - 3, t.q0 + 1.8, t.q1 - 1.8, t.top, t.cap, 4);
  bar(dark, 5.6, 11, t.q0 + 4, t.q1 - 3, t.cap, t.cap + 2.1);
  yield 'rooms';
  words(sheet, O, 'GOLDSPIKE', [at(t.p0 - 0.14, -9.4)[0], t.top - 3.5, at(t.p0 - 0.14, -9.4)[1]], ...READ.fourth, 2.5, { font: HEAVY, color: '#ffffff' });
  words(sheet, O, 'GOLDSPIKE', [at(t.p1 + 0.14, -9)[0], t.top - 3.5, at(t.p1 + 0.14, -9)[1]], ...READ.alley, 2.5, { font: HEAVY, color: '#ffffff' });
  for (let p = t.p0 + 4; p < t.p1 - 3; p += 4.2) for (const q of [t.q0 + 1.7, t.q1 - 1.7]) glow.point(V3(at(p, q), t.cap + 0.1).x, t.cap + 0.1, V3(at(p, q), 0).z, BULB);
  plain.mesh(b, stucco(b, 'spike plain', '#d6d7d4', 'rgba(96,98,96,0.3)', '#44464c', 'rgba(255,220,170,0.25)'));
  stone.mesh(b, look(b, 'spike base', 512, 276, base, { night: 0.85, rough: 0.7 }));
  rooms.mesh(b, look(b, 'spike rooms', 512, 472, front, { night: 0.7 }));
  behind.mesh(b, look(b, 'spike back', 384, 354, back, { night: 0.7 }));
  ends.mesh(b, stucco(b, 'spike ends', '#dcddda', 'rgba(120,120,116,0.3)', '#5a5c64', 'rgba(230,236,255,0.6)'));
  tint(b, cap, 0x8a8d90);
  tint(b, rust, 0x8c3a22);
  tint(b, dark, 0x2c2e33);
  tint(b, trim, 0x1c1a1a);
  panes.mesh(b, leaves(b, 'spike doors', '#1c1a1a', '#ffb868'), false);
  yield 'names';
  solidRing(b, local(BODY, O), 0, PODIUM_Y);
  yield 'solid house';
  solidRing(b, local(TOWER_RING, O), PODIUM_Y, t.cap);
  b.building(X((NW[0] + SE[0]) / 2), Z((NW[1] + SE[1]) / 2), 40, 32, '#d6d7d4', 'Gold Spike');
  yield 'solid rooms';
}

function* marquee(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [body, under, fin] = [new Faces(O), new Faces(O), new Faces(O)];
  const lamps = new Pile();
  const sheet = boards(b);
  const m = MARQUEE;
  const [my, mh] = [(m.y0 + m.y1) / 2, m.y1 - m.y0];
  const q = -DEEP;
  // on Ogden Avenue and on 4th Street, one board round the corner
  bar(body, -m.out, m.ogden, q - m.out, q, m.y0, m.y1);
  bar(body, -m.out, 0, q, q + m.fourth, m.y0, m.y1);
  under.deck([at(-m.out, q - m.out), at(m.ogden, q - m.out), at(m.ogden, q), at(-m.out, q)], m.y0 - 0.01, 4, true);
  under.deck([at(-m.out, q), at(0, q), at(0, q + m.fourth), at(-m.out, q + m.fourth)], m.y0 - 0.01, 4, true);
  const put = (paint: Paint, px: [number, number], where: P, read: readonly [number, number], y: number, w: number, h: number): void => {
    const [x, z] = where;
    hang(sheet, O, sheet.cell(px[0], px[1], paint), [x, y, z], ...read, w, h);
  };
  const O1 = q - m.out - 0.03;
  const F1 = -m.out - 0.03;
  put(letters('OPEN EVERY HOUR   NO COVER   YARD GAMES', 'THE LOUNGE   THE COURTYARD   ARCADE   DANCE FLOOR'), [840, 88], at(8.3, O1), READ.ogden, my, 16.4, mh);
  put(letters('GAMES OUT BACK', 'WE KEPT THE SIGN'), [560, 88], at(24.7, O1), READ.ogden, my, 14.6, mh);
  put(letters('GOLD SPIKE   OPEN LATE, OPEN EARLY', 'ASK ABOUT THE SNAKE'), [760, 88], at(F1, q + 10.4), READ.fourth, my, 18.6, mh);
  put(fins, [70, 100], at(-0.7, O1 - 0.02), READ.ogden, my + 0.3, 1.5, mh + 0.9);
  put(fins, [70, 100], at(F1 - 0.02, q - 0.75), READ.fourth, my + 0.3, 1.5, mh + 0.9);
  put(fins, [70, 100], at(m.ogden - 0.7, O1 - 0.02), READ.ogden, my + 0.3, 1.5, mh + 0.9);
  bar(fin, -m.out + 0.02, -0.02, q - m.out + 0.02, q - 0.02, m.y0 - 0.1, m.y1 + 0.75);
  bar(fin, m.ogden - 1.4, m.ogden - 0.02, q - m.out + 0.02, q, m.y0 - 0.1, m.y1 + 0.75);
  yield 'letter board';
  // scripts in bulbs on top of it
  const script = (text: string, px: [number, number], where: P, read: readonly [number, number], w: number, h: number): void => {
    put(bulbs(text), px, where, read, m.y1 + 0.2 + h / 2, w, h);
    const [x, z] = where;
    for (const s of [-0.3, 0, 0.3]) glow.point(X(x + read[0] * w * s), m.y1 + 0.3 + h / 2, Z(z + read[1] * w * s), BULB);
  };
  script('Gold Spike', [420, 130], at(F1 + 0.3, q + 6.6), READ.fourth, 9.4, 2.9);
  script('Hotel', [230, 130], at(5.4, O1 + 0.3), READ.ogden, 5.2, 2.9);
  script('Gold Spike', [420, 130], at(26, O1 + 0.3), READ.ogden, 8.4, 2.6);
  for (let p = -1; p < m.ogden; p += 0.75) for (const o of [0.35, 1.2]) lamps.add(new THREE.SphereGeometry(0.06, 6, 4), ...V3(at(p, q - o), m.y0 - 0.04).toArray());
  for (let s = 0.6; s < m.fourth; s += 0.75) for (const o of [0.35, 1.2]) lamps.add(new THREE.SphereGeometry(0.06, 6, 4), ...V3(at(-o, q + s), m.y0 - 0.04).toArray());
  for (let p = 1; p < m.ogden; p += 4) glow.point(V3(at(p, q - 0.8), 0).x, m.y0 - 0.2, V3(at(p, q - 0.8), 0).z, BULB);
  for (let s = 3; s < m.fourth; s += 4) glow.point(V3(at(-0.8, q + s), 0).x, m.y0 - 0.2, V3(at(-0.8, q + s), 0).z, BULB);
  for (const [p, o] of [[-0.7, O1 - 0.1], [m.ogden - 0.7, O1 - 0.1]] as const) glow.line(V3(at(p, o), m.y0), V3(at(p, o), m.y1 + 0.7), RED);
  tint(b, body, 0x2a2624);
  tint(b, fin, 0xc42a1e);
  tint(b, under, 0x6a5a48);
  tint(b, lamps, 'lamp');
  yield 'scripts';
}

function* yard(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [paved, turf, white, black, wood, blue] = Array.from({ length: 6 }, () => new Faces(O));
  const sheet = boards(b);
  const s = SLAB;
  paved.deck(square(s.p0, s.p1, s.q0, s.q1), 0.03, 4);
  paved.deck(square(20, 25, 0, s.q0), 0.03, 4);
  paved.deck(square(-3, s.p0, GATE.q0, GATE.q1), 0.03, 4);
  for (const [p0, p1, q0, q1] of [[0.2, 20, 0, s.q0], [25, 41.9, 0, s.q0], [0.2, s.p0, s.q0, GATE.q0], [0.2, s.p0, GATE.q1, 45], [s.p1, 41.9, s.q0, 45], [s.p0, s.p1, s.q1, 45]]) turf.deck(square(p0, p1, q0, q1), 0.025, 4);
  // the way round the corner of the two streets
  paved.deck(square(-3.2, WIDE - 1.8, -DEEP - 3.4, -DEEP), 0.02, 4);
  paved.deck(square(-3.2, 0, -DEEP, 0), 0.02, 4);
  paved.mesh(b, forecourt(b, '#cfccc4', '#a09c94'));
  // the games painted on it
  const flat = (c: { p0: number; p1: number; q0: number; q1: number }, px: [number, number], paint: (g: Parameters<Paint>[0], w: number, h: number) => void): void => {
    const [x, y] = [0.045, sheet.cell(px[0], px[1], (g, w, h, dark) => {
      paint(g, w, h);
      if (dark) {
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(10,8,16,0.62)';
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'source-over';
      }
    })];
    const p = (a: number, q: number): [number, number, number] => [X(at(a, q)[0]), x, Z(at(a, q)[1])];
    // (its top lies toward the stage: read from the house)
    sheet.quad(y, p(c.p0, c.q1), p(c.p1, c.q1), p(c.p1, c.q0), p(c.p0, c.q0));
  };
  flat(COURT, [90, 470], court);
  flat(CHESS, [128, 128], chess);
  flat(SQUARES, [128, 128], squares);
  flat(DOTS, [192, 160], dots);
  yield 'ground';
  // the rail on 4th Street with its gap, the boards along the alley and at the end
  const rails = new Pile();
  for (const [q0, q1] of [[0.3, GATE.q0], [GATE.q1, 45]]) {
    for (const y of [0.18, 1.1]) rails.bar(V3(at(0.15, q0), y), V3(at(0.15, q1), y), 0.035, 5);
    for (let q = q0; q <= q1 + 0.01; q += (q1 - q0) / Math.round((q1 - q0) / 0.32)) rails.bar(V3(at(0.15, q), 0), V3(at(0.15, q), 1.1), 0.018, 4);
    solid(b, 0.05, 0.25, q0, q1, 0, 1.15);
  }
  bar(black, 41.7, 41.9, 0.2, 18.4, 0, 2.1);
  bar(black, 41.7, 41.9, 24.6, 45, 0, 2.1);
  bar(black, 0.2, 41.9, 44.9, 45.05, 0, 2.1);
  solid(b, 41.7, 41.9, 0.2, 18.4, 0, 2.1);
  solid(b, 41.7, 41.9, 24.6, 45, 0, 2.1);
  solid(b, 0.2, 41.9, 44.9, 45.05, 0, 2.1);
  yield 'fence';
  // picnic tables: a black top and two benches, eight places each
  for (const [p, q] of PICNIC) {
    bar(black, p - 1.1, p + 1.1, q - 0.4, q + 0.4, 0.7, 0.76);
    solid(b, p - 1.1, p + 1.1, q - 0.36, q + 0.36, 0, 0.76);
    for (const k of [-0.75, 0.75]) {
      bar(black, p - 1.1, p + 1.1, q + k - 0.15, q + k + 0.15, 0.42, 0.47);
      for (const u of [-0.6, 0.6]) {
        const [x, z] = at(p + u, q + k);
        b.seat({ kind: 'bench', x: X(x), y: 0, z: Z(z), h: 0.47, yaw: k > 0 ? Math.atan2(OX, OZ) : Math.atan2(-OX, -OZ), furniture: true, reach: 1.4 });
      }
    }
    for (const u of [-0.8, 0.8]) bar(black, p + u - 0.05, p + u + 0.05, q - 0.7, q + 0.7, 0, 0.7);
  }
  for (const [p, q] of PINGPONG) {
    bar(blue, p - 1.37, p + 1.37, q - 0.76, q + 0.76, 0.72, 0.77);
    bar(white, p - 0.01, p + 0.01, q - 0.8, q + 0.8, 0.77, 0.92);
    bar(white, p - 1.37, p + 1.37, q - 0.015, q + 0.015, 0.77, 0.775);
    for (const u of [-1, 1]) bar(black, p + u - 0.05, p + u + 0.05, q - 0.6, q + 0.6, 0, 0.72);
    solid(b, p - 1.37, p + 1.37, q - 0.76, q + 0.76, 0, 0.77);
  }
  const cups = new Pile();
  const rims = new Pile();
  for (const [p, q] of CUPS) {
    const c = V3(at(p, q), 0);
    cups.add(new THREE.CylinderGeometry(0.42, 0.32, 0.95, 14, 1, true), c.x, 0.48, c.z);
    cups.add(new THREE.CylinderGeometry(0.34, 0.32, 0.03, 14), c.x, 0.12, c.z);
    rims.add(new THREE.TorusGeometry(0.42, 0.03, 5, 16).rotateX(Math.PI / 2), c.x, 0.95, c.z);
    b.collider(c.x - 0.36, c.x + 0.36, c.z - 0.36, c.z + 0.36, 0, 0.95, true);
  }
  yield 'tables';
  // the wooden tower, eleven floors of three
  const [tp, tq] = TOWER_OF_WOOD;
  for (let i = 0; i < 9; i++) for (const k of [-0.28, 0, 0.28]) {
    if ((i * 3 + Math.round(k * 4)) % 7 === 5) continue;
    if (i % 2) bar(wood, tp - 0.42, tp + 0.42, tq + k - 0.13, tq + k + 0.13, 0.4 + i * 0.17, 0.56 + i * 0.17);
    else bar(wood, tp + k - 0.13, tp + k + 0.13, tq - 0.42, tq + 0.42, 0.4 + i * 0.17, 0.56 + i * 0.17);
  }
  bar(black, tp - 0.6, tp + 0.6, tq - 0.6, tq + 0.6, 0, 0.4);
  solid(b, tp - 0.6, tp + 0.6, tq - 0.6, tq + 0.6, 0, 1.9);
  // chessmen as high as he is, on their squares
  const men = [new Pile(), new Pile()];
  for (const [i, [a, c]] of [[0, 0], [3, 0], [4, 0], [7, 0], [1, 1], [5, 1], [6, 2], [2, 3], [4, 4], [3, 6], [6, 6], [0, 7], [4, 7], [7, 7]].entries()) {
    const step = (CHESS.p1 - CHESS.p0) / 8;
    const v = V3(at(CHESS.p0 + (a + 0.5) * step, CHESS.q0 + (c + 0.5) * step), 0);
    const [m, tall] = [men[c > 3 ? 1 : 0], c % 7 ? 0.4 : 0.66];
    m.add(new THREE.CylinderGeometry(0.07, 0.15, tall, 9), v.x, 0.05 + tall / 2, v.z);
    m.add(new THREE.SphereGeometry(i % 3 ? 0.1 : 0.13, 9, 6), v.x, tall + 0.1, v.z);
    b.collider(v.x - 0.13, v.x + 0.13, v.z - 0.13, v.z + 0.13, 0, tall + 0.15, true);
  }
  yield 'chess';
  // the lamp in its planter, the poles, strings of lamps between them
  const poles = new Pile();
  const wires = new Pile();
  const lampsP = new Pile();
  const lamp = V3(at(...(LAMP as [number, number])), 0);
  turf.deck(round(at(LAMP[0], LAMP[1])[0], at(LAMP[0], LAMP[1])[1], 2.1, 24), 0.05, 4);
  poles.add(new THREE.CylinderGeometry(0.62, 0.55, 1.5, 16), lamp.x, 0.75, lamp.z);
  poles.bar(lamp.clone().setY(1.4), lamp.clone().setY(9.4), 0.09, 8);
  b.collider(lamp.x - 0.55, lamp.x + 0.55, lamp.z - 0.55, lamp.z + 0.55, 0, 1.5, true);
  for (const [i, [u, w]] of [[-0.8, 0], [0.8, 0], [0, 0.8], [0, -0.8]].entries()) {
    const head = V3(at(LAMP[0] + u, LAMP[1] + w), 9.4);
    poles.bar(lamp.clone().setY(9.3), head, 0.04, 5);
    lampsP.add(new THREE.BoxGeometry(0.4, 0.12, 0.4), head.x, head.y, head.z);
    if (i % 2) glow.point(head.x, head.y - 0.2, head.z, BULB);
  }
  for (const [i, pole] of POLES.entries()) {
    const foot = V3(at(pole[0], pole[1]), 0);
    poles.bar(foot, foot.clone().setY(4.4), 0.06, 6);
    b.collider(foot.x - 0.1, foot.x + 0.1, foot.z - 0.1, foot.z + 0.1, 0, 4.4, true);
    for (const to of [lamp.clone().setY(6), V3(at(...(POLES[[1, 4, 0, 2, 3][i]] as [number, number])), 4.4)]) {
      const from = foot.clone().setY(4.4);
      const n = Math.round(from.distanceTo(to) / 1.1);
      const sag = (k: number): THREE.Vector3 => from.clone().lerp(to, k / n).setY(from.y + ((to.y - from.y) * k) / n - Math.sin((k / n) * Math.PI) * 0.9);
      for (let k = 0; k < n; k++) {
        wires.bar(sag(k), sag(k + 1), 0.012, 3);
        const c = sag(k);
        lampsP.add(new THREE.SphereGeometry(0.06, 5, 4), c.x, c.y - 0.06, c.z);
        if (k % 4 === 2) glow.point(c.x, c.y - 0.1, c.z, BULB);
      }
    }
  }
  yield 'strings';
  // the stage under its truss, the hut with the bar, the old sign over the way from the house, the sign on the street
  black.band(outward(STAGE), 0, STAGE_Y.deck, 4, 4, { closed: true });
  black.deck(STAGE, STAGE_Y.deck, 4);
  solidRing(b, local(STAGE, O), 0, STAGE_Y.deck);
  const truss = new Pile();
  const [s0, s1] = [STAGE[3], STAGE[2]].map((p) => V3(p, 0));
  for (const v of [s0, s1]) {
    truss.bar(v, v.clone().setY(STAGE_Y.truss), 0.16, 4);
    b.collider(v.x - 0.18, v.x + 0.18, v.z - 0.18, v.z + 0.18, 0, STAGE_Y.truss, true);
  }
  for (const y of [STAGE_Y.truss, STAGE_Y.truss - 0.4]) truss.bar(s0.clone().setY(y), s1.clone().setY(y), 0.05, 5);
  for (let k = 0; k < 14; k++) truss.bar(s0.clone().lerp(s1, k / 14).setY(STAGE_Y.truss - (k % 2) * 0.4), s0.clone().lerp(s1, (k + 1) / 14).setY(STAGE_Y.truss - ((k + 1) % 2) * 0.4), 0.025, 4);
  const beams = [0xff4a8a, 0x5ac0ff, 0xffd06a, 0x9a5aff, 0x5aff9a].map((c) => new THREE.Color(c));
  for (let k = 0; k < 9; k++) {
    const v = s0.clone().lerp(s1, (k + 0.5) / 9).setY(STAGE_Y.truss - 0.6);
    poles.add(new THREE.CylinderGeometry(0.1, 0.14, 0.3, 8), v.x, v.y, v.z);
    glow.point(v.x, v.y - 0.2, v.z, beams[k % 5]);
  }
  for (const v of [s0, s1]) {
    poles.add(new THREE.BoxGeometry(0.8, 1.7, 0.8), v.clone().lerp(s0.clone().lerp(s1, 0.5), 0.13).x, STAGE_Y.deck + 0.85, v.clone().lerp(s0.clone().lerp(s1, 0.5), 0.13).z);
  }
  yield 'stage';
  const hut = outward(HUT);
  wood.band(hut, 0, HUT_Y, 4, 4, { closed: true });
  black.deck(inset(hut, -0.5), HUT_Y, 4);
  black.band(inset(hut, -0.5), HUT_Y - 0.18, HUT_Y, 4, 4, { closed: true });
  black.deck(inset(hut, -0.5), HUT_Y - 0.18, 4, true);
  solidRing(b, local(HUT, O), 0, HUT_Y);
  yield* yardSigns(b, glow, { white, black, wood, blue, turf, poles, wires, lampsP, truss, rails, cups, rims, men });
}

interface Yard {
  readonly white: Faces;
  readonly black: Faces;
  readonly wood: Faces;
  readonly blue: Faces;
  readonly turf: Faces;
  readonly poles: Pile;
  readonly wires: Pile;
  readonly lampsP: Pile;
  readonly truss: Pile;
  readonly rails: Pile;
  readonly cups: Pile;
  readonly rims: Pile;
  readonly men: readonly Pile[];
}

function* yardSigns(b: DistrictBuilder, glow: Glow, y: Yard): Generator<string> {
  const sheet = boards(b);
  // the hut's long side toward the yard, its counter and its lamps
  const [a, c] = [HUT[3], HUT[0]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const m: P = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const n: P = [uz, -ux]; // away from the hut's middle
  const mid: P = [(HUT[0][0] + HUT[2][0]) / 2, (HUT[0][1] + HUT[2][1]) / 2];
  const o = Math.sign((m[0] - mid[0]) * n[0] + (m[1] - mid[1]) * n[1]);
  const out: P = [n[0] * o, n[1] * o];
  const read: [number, number] = [out[1], -out[0]];
  hang(sheet, O, sheet.cell(330, 100, (g, w, h, dark) => {
    g.fillStyle = dark ? '#ffcf86' : '#4a3a30';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = ['#3aa85a', '#c8783a', '#e8d8a8', '#6ab8e8', '#c8203a'][i % 5];
      g.fillRect(8 + i * 8, h * 0.3 - (i % 3) * 3, 5, h * 0.3);
    }
    g.fillStyle = '#1c1a1a';
    g.fillRect(0, h * 0.62, w, h * 0.06);
    g.fillStyle = dark ? '#5a2a14' : '#7a4a2c';
    g.fillRect(0, h * 0.7, w, h * 0.3);
  }), [m[0] + out[0] * 0.04, 1.35, m[1] + out[1] * 0.04], ...read, l - 1.6, 2.2);
  words(sheet, O, 'YARD BAR', [m[0] + out[0] * 0.56, HUT_Y + 0.1, m[1] + out[1] * 0.56], ...read, 0.8, { font: HEAVY, color: '#ffd06a' });
  y.wood.bar(m[0] + out[0] * 0.3, m[1] + out[1] * 0.3, ux, uz, l / 2 - 0.8, 0.3, 0.98, 1.06, 4);
  for (const k of [-0.3, 0, 0.3]) glow.point(X(m[0] + ux * l * k + out[0] * 0.4), HUT_Y - 0.3, Z(m[1] + uz * l * k + out[1] * 0.4), BULB);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(X(m[0] + out[0] * 1.1), 0, Z(m[1] + out[1] * 1.1)), radius: 2.3, label: 'The Yard Bar (Gold Spike)', catalog: 'gs-bar', hint: 'a slush, a can, a slice' });
  // the games: a spot at each
  const game = (p: number, q: number, label: string, hint: string, r = 2.2): void => {
    b.shopSpots.push({ kind: 'store', position: b.toWorld(...V3(at(p, q), 0).toArray()), radius: r, label, catalog: 'gs-yard', hint });
  };
  game(SNAKE[0] + 1.8, SNAKE[1] + 1.4, 'Yard Games (Gold Spike)', 'ask the snake who is winning', 1.6);
  game(CUPS[0][0], CUPS[0][1] - 1.4, 'Giant Beer Pong', 'cups the size of a cat');
  game((PINGPONG[0][0] + PINGPONG[1][0]) / 2, PINGPONG[0][1], 'Ping-Pong', 'he goes after the ball');
  game((COURT.p0 + COURT.p1) / 2, COURT.q0 + 1, 'Shuffleboard', 'push the puck, or sit on it');
  game(CHESS.p0 + 1.6, CHESS.q0 - 0.7, 'Garden Chess', 'the knights are his size');
  game(TOWER_OF_WOOD[0] - 1.4, TOWER_OF_WOOD[1], 'The Wooden Tower', 'take one out, slowly');
  yield 'hut';
  const s = OLD_SIGN;
  hang(sheet, O, sheet.cell(420, 90, oldSign), [at(s.p, s.q + 0.16)[0], s.y + 0.55, at(s.p, s.q + 0.16)[1]], ...READ.yard, s.half * 2, 1.15);
  hang(sheet, O, sheet.cell(420, 90, oldSign), [at(s.p, s.q - 0.16)[0], s.y + 0.55, at(s.p, s.q - 0.16)[1]], ...READ.ogden, s.half * 2, 1.15);
  bar(y.black, s.p - s.half, s.p + s.half, s.q - 0.14, s.q + 0.14, s.y - 0.02, s.y + 1.12);
  for (const k of [-1, 1]) {
    const foot = V3(at(s.p + k * (s.half - 0.1), s.q), 0);
    y.poles.bar(foot, foot.clone().setY(s.y), 0.09, 6);
    b.collider(foot.x - 0.11, foot.x + 0.11, foot.z - 0.11, foot.z + 0.11, 0, s.y, true);
  }
  // the snake: a coil and a neck of gold
  const v = V3(at(SNAKE[0], SNAKE[1]), 0);
  const path = [[1, 0.3, 0], [0.4, 0.32, 0.9], [-0.7, 0.36, 0.7], [-0.9, 0.5, -0.4], [0, 0.62, -0.9], [0.8, 0.8, -0.1], [0.2, 1.1, 0.5], [-0.4, 1.6, 0.1], [0.1, 2.2, -0.3], [0.5, 2.8, 0.1], [0.1, 3.15, 0.5], [-0.5, 3, 0.8]].map(([x, h, z]) => new THREE.Vector3(v.x + x, h, v.z + z));
  const curve = new THREE.CatmullRomCurve3(path);
  const snake = new Pile();
  snake.add(new THREE.TubeGeometry(curve, 60, 0.27, 10), 0, 0, 0);
  const head = path[path.length - 1];
  const skull = new THREE.SphereGeometry(0.36, 12, 8);
  skull.scale(1, 0.62, 1.35);
  snake.add(skull, head.x - 0.12, head.y, head.z + 0.2);
  b.collider(v.x - 1.15, v.x + 1.15, v.z - 1.15, v.z + 1.15, 0, 3.2, true);
  bar(y.black, SNAKE[0] - 1.4, SNAKE[0] + 1.4, SNAKE[1] - 1.4, SNAKE[1] + 1.4, 0, 0.12);
  tint(b, snake, 0xa8842e);
  yield 'snake';
  const g = SIGN;
  const pole = V3(at(g.p, g.q), 0);
  y.poles.bar(pole, pole.clone().setY(g.y0 + 0.4), 0.17, 8);
  b.collider(pole.x - 0.2, pole.x + 0.2, pole.z - 0.2, pole.z + 0.2, 0, g.y0, true);
  const face = sheet.cell(300, 300, sign);
  // (across 4th Street's traffic)
  for (const k of [1, -1]) hang(sheet, O, face, [at(g.p, g.q + k * 0.22)[0], (g.y0 + g.top) / 2, at(g.p, g.q + k * 0.22)[1]], ...(k > 0 ? READ.yard : READ.ogden), g.wide, g.top - g.y0);
  bar(y.black, g.p - g.wide / 2, g.p + g.wide / 2, g.q - 0.2, g.q + 0.2, g.y0, g.top);
  yield 'sign';
  const green = new Foliage();
  for (const [i, [p, q, h, kind]] of TREES.entries()) {
    const f = V3(at(p, q), 0);
    if (kind === 'palm') green.palm(f.x, 0, f.z, h, i * 5 + 3);
    else green.broadleaf(f.x, 0, f.z, h, i * 7 + 1);
    b.collider(f.x - 0.25, f.x + 0.25, f.z - 0.25, f.z + 0.25, 0, 5, true);
    if (i % 4 === 3) yield 'trees';
  }
  const trees = green.mesh(foliageMaterial(b));
  if (trees) b.root.add(trees);
  yield 'trees';
  tint(b, y.turf, 0x3f7a34);
  tint(b, y.white, 0xf0f0ec);
  tint(b, y.black, 0x222428);
  tint(b, y.wood, 0xa8744a);
  tint(b, y.blue, 0x2a4a7a);
  tint(b, y.poles, 0x2a2c30);
  tint(b, y.wires, 0x1a1a1c);
  tint(b, y.lampsP, 'lamp');
  tint(b, y.truss, 0xb8bcc0);
  tint(b, y.rails, 0xe8e8e4);
  tint(b, y.cups, 0xc42a1e);
  tint(b, y.rims, 0xf4f0e8);
  tint(b, y.men[0], 0xece8de);
  tint(b, y.men[1], 0x2a2a2e);
  yield 'paint';
  const poses = ['talk', 'free', 'phone', 'talk', 'pockets', 'free'] as const;
  standers(b, 'spike-yard', WAITING.map(([p, q, yaw], i) => ({ x: V3(at(p, q), 0).x, y: 0, z: V3(at(p, q), 0).z, yaw, pose: poses[i % poses.length] })));
  standers(b, 'spike-line', LINE.map(([p, k, yaw], i) => ({ x: V3(at(p, -DEEP - k), 0).x, y: 0, z: V3(at(p, -DEEP - k), 0).z, yaw, pose: poses[(i + 2) % poses.length] })));
  yield 'people';
  yield* boards(b).build(0.1, 0.95, { roughness: 0.5, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-gold-spike',
    zone: 'Gold Spike',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 420,
    paving: null,
    estimate: { vertices: 42000, geometryMB: 3, canvasMB: 24 },
    pieces: [house, marquee, yard],
  });
}
