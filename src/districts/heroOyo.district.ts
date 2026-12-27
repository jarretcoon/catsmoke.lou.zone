// The OYO Las Vegas Hotel & Casino (`?district=heroOyo`), the San Rémo until 2006 and Hooters until 2019: ten floors to Tropicana Avenue between two blind
// walls with palms on them, nineteen floors behind, grey tin roofs with little turrets, the arched red sign; Steak 'n Shake's front on the car park, the
// low mansard over the drive with its red lines and bulbs and the Indian kitchen's glass pavilion under it, the black sign by the road, and the pools behind.
// The doors open on insideOyo.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, PAVILION, STEAK_DOOR, TAJ_DOOR } from '../realMap/oyoFacts.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, desertBeds, dress, forecourt, outward, tint, words } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { archSign, badge, frontRooms, mastBoards, palmWall, sideRooms, steakFront } from './heroOyoArt.ts';
import { BEDS, CABANAS, DECK, FRONT, FRONT_Z, LOUNGERS, MAST, NORTH, NORTH_Y, ORIGIN, PALMS, PODIUM, PODIUM_Y, PORCH, PORCH_Y, SITE, SOUTH, SOUTH_Y, WAITING } from './heroOyoPlan.ts';
import { local, solidRing } from './heroChapelKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { HEAVY, SANS, fill, glass, type } from './placeKit.ts';
import { boards, box, doorOf, hang, inset, leaves, lounger, mansard, seam, stucco, umbrella, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const RED = new THREE.Color(0xff3626);
const BULB = new THREE.Color(0xffd890);

const white = (b: DistrictBuilder) => stucco(b, 'oyo white', '#e6e8e8', 'rgba(120,128,132,0.35)', '#4a4d52', 'rgba(235,228,216,0.4)');
const tin = (b: DistrictBuilder) => seam(b, 'oyo tin', '#8d969c', 'rgba(60,70,78,0.45)', '#2c3036');
const dark = (b: DistrictBuilder) => seam(b, 'oyo mansard', '#5b4a45', 'rgba(20,14,12,0.5)', '#1f1817');

/** A little square turret on a roof: a white neck, a tin skirt that flares, a cap. */
function turret(necks: Faces, skirts: Faces, x: number, z: number, half: number, y: number): void {
  const ring = (d: number): P[] => [[x - d, z - d], [x + d, z - d], [x + d, z + d], [x - d, z + d]];
  necks.band(outward(ring(half)), y - 0.6, y + 1.6, 8, 8, { closed: true });
  mansard(skirts, ring(half + 0.5), y + 1.5, y + 3.2, 1.1, 4);
  const top = half - 0.6;
  skirts.band(outward(ring(top)), y + 3.1, y + 4.1, 4, 4, { closed: true });
  skirts.deck(ring(top + 0.12), y + 4.1, 4);
}

// ---------------------------------------------------------------- the two towers

function* towers(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [plain, rooms, side, grey, roof] = Array.from({ length: 5 }, () => new Faces(O));
  const sheet = boards(b);
  const { shaftE, shaftW, east, west } = FRONT;
  const face = (x0: number, x1: number, z = FRONT_Z): [P, P] => [[x0, z], [x1, z]];
  // the ten floors: the avenue's side in its five parts
  rooms.band(face(shaftE[1], shaftW[0]), PODIUM_Y, NORTH_Y.rooms, shaftE[1] - shaftW[0], NORTH_Y.rooms - PODIUM_Y);
  for (const [a, c] of [shaftE, shaftW]) box(plain, c, a, FRONT_Z - 0.7, FRONT_Z + 1, 0, NORTH_Y.rooms + 1.4, 8);
  const mural = (x0: number, x1: number, y0: number, y1: number, z: number, palms: readonly (readonly [number, number, number])[]): void => {
    const [w, h] = [Math.abs(x0 - x1), y1 - y0];
    const px = Math.min(22, 330 / w);
    hang(sheet, O, sheet.cell(w * px, h * px, palmWall(w, h, palms)), [(x0 + x1) / 2, (y0 + y1) / 2, z], -1, 0, w, h);
  };
  mural(east, shaftE[0], PODIUM_Y, NORTH_Y.rooms, FRONT_Z - 0.03, [[5, 12, 1.6], [10.6, 17, -1.4]]);
  mural(shaftW[1], west, PODIUM_Y, NORTH_Y.rooms, FRONT_Z - 0.03, [[4.4, 15, 1.8]]);
  // its back and its ends
  dress(NORTH, 0, NORTH_Y.rooms, 8, (_x, z, nx, nz) => (nz < -0.9 && z < FRONT_Z + 0.5 ? null : nz > 0.9 && z > 1700 && z < 1701.6 ? side : Math.abs(nx) > 2 ? null : plain), 8);
  yield 'ten floors';
  dress(SOUTH, NORTH_Y.rooms - 1, SOUTH_Y.rooms, 8, (_x, z, nx) => (Math.abs(nx) > 0.9 && z > 1720 ? side : plain), 8);
  dress(SOUTH, PODIUM_Y - 0.4, NORTH_Y.rooms - 1, 8, (_x, z, nx) => (Math.abs(nx) > 0.9 && z > 1720 ? side : z > 1762 ? plain : null), 8);
  mural(445.2, 425.2, NORTH_Y.roof - 2, SOUTH_Y.rooms, 1697.5, [[13.4, 16, -2.6]]);
  yield 'nineteen floors';
  // tin roofs, a cornice under each, turrets on the shafts and the corners
  for (const [ring, y] of [[NORTH, NORTH_Y], [SOUTH, SOUTH_Y]] as const) {
    const eaves = inset(outward(ring), -0.7);
    grey.band(eaves, y.rooms - 0.5, y.rooms + 0.35, 4, 4, { closed: true });
    grey.deck(eaves, y.rooms - 0.5, 4, true);
    const top = mansard(roof, eaves, y.rooms + 0.35, y.roof, 1.9, 4);
    grey.deck(top, y.roof, 4);
  }
  for (const [x, z, half, y] of [
    [484.7, FRONT_Z + 1.2, 2.3, NORTH_Y.roof - 1.4], [442.7, FRONT_Z + 1.2, 2.3, NORTH_Y.roof - 1.4], [498, 1698, 2.3, NORTH_Y.roof - 1],
    [428.6, 1707.6, 2.6, SOUTH_Y.roof - 1.2], [441.4, 1701.4, 2.6, SOUTH_Y.roof - 1.2], [429, 1759, 2.4, SOUTH_Y.roof - 1.2], [441.2, 1759.6, 2.4, SOUTH_Y.roof - 1.2],
  ] as const) turret(plain, roof, x, z, half, y);
  // the raised middle that carries the arched sign
  const cx = (shaftE[1] + shaftW[0]) / 2;
  box(plain, cx - 6.4, cx + 6.4, FRONT_Z - 0.75, FRONT_Z + 3, NORTH_Y.rooms - 0.4, 38.2, 8);
  box(grey, cx - 6.9, cx + 6.9, FRONT_Z - 1.1, FRONT_Z + 3.4, 38.2, 38.8);
  hang(sheet, O, sheet.cell(420, 400, archSign), [cx, 35.7, FRONT_Z - 0.95], -1, 0, 8.4, 8);
  plain.mesh(b, white(b));
  rooms.mesh(b, frontRooms(b));
  side.mesh(b, sideRooms(b));
  roof.mesh(b, tin(b));
  tint(b, grey, 0x7a8389);
  yield 'roofs';
  // the upright red name on the taller tower's north end
  hang(sheet, O, sheet.cell(120, 360, (g, w, h, night) => {
    for (let i = 0; i < 3; i++) {
      fill(g, night ? '#e8261f' : '#cc211c', 2, (i * h) / 3 + 3, w - 4, h / 3 - 6);
      type(g, 'OYO'[i], w / 2, ((i + 0.5) * h) / 3, w * 0.74, h * 0.26, { font: HEAVY });
    }
  }), [430.6, 47.4, 1697.4], -1, 0, 4.6, 13.8);
  for (const x of [433.4, 427.8]) for (let y = 41; y < 55; y += 1.6) glow.point(X(x), y, Z(1697.2), RED);
  for (let x = shaftW[0] + 3; x < shaftE[1]; x += 5.48) glow.point(X(x), PODIUM_Y + 0.6, Z(FRONT_Z - 1), RED);
  solidRing(b, local(NORTH, O), 0, NORTH_Y.roof - 1);
  yield 'solid ten';
  solidRing(b, local(SOUTH, O), 0, SOUTH_Y.roof - 1);
  yield 'solid nineteen';
}

// ---------------------------------------------------------------- the casino's house and Steak 'n Shake

function* house(b: DistrictBuilder): Generator<string> {
  const [plain, cap, trim, glassy, stone, red] = Array.from({ length: 6 }, () => new Faces(O));
  const sheet = boards(b);
  const casinoWall = (z: number, x: number): boolean => Math.abs(z - 1611.35) < 0.06 && x < 464;
  dress(PODIUM, 0, PODIUM_Y - 0.5, 8, (x, z, _nx, nz) => {
    if (casinoWall(z, x)) return null;
    if (nz < -0.9 && z > 1618 && z < 1618.4 && x < 494) return null;
    return plain;
  }, 8);
  const edge = inset(outward(PODIUM), -0.25);
  cap.band(edge, PODIUM_Y - 0.55, PODIUM_Y, 4, 4, { closed: true });
  cap.deck(edge, PODIUM_Y - 0.55, 4, true);
  cap.deck(PODIUM, PODIUM_Y - 0.02, 4);
  yield 'house';
  // the wall behind the drive: white, then wood and glass round the doors
  wall(plain, [463.97, 1611.33], [457.6, 1611.34], 0, PODIUM_Y - 0.5, 8, 8);
  wall(plain, [438, 1611.35], [429.39, 1611.35], 0, PODIUM_Y - 0.5, 8, 8);
  const shop = (metres: number, tall: number) => glass({ goods: 'counter', metres, tall, room: '#ffd9a0', frame: '#3a2a20', paint: ['#7a2a1c', '#c4201b', '#2a5a8a', '#d8a03a'] });
  for (const s of [-1, 1]) {
    const w = 457.6 - DOOR.x - DOOR.half;
    hang(sheet, O, sheet.cell(w * 46, 5.6 * 46, shop(w, 5.6)), [DOOR.x + s * (DOOR.half + w / 2), 2.8, DOOR.z], -1, 0, w, 5.6);
  }
  hang(sheet, O, sheet.cell(420, 150, (g, w, h, night) => {
    fill(g, '#2a1d16', 0, 0, w, h);
    fill(g, night ? '#e8261f' : '#cc211c', w * 0.05, h * 0.12, w * 0.32, h * 0.76);
    type(g, 'OYO', w * 0.21, h * 0.5, w * 0.27, h * 0.5, { font: HEAVY });
    type(g, 'CASINO', w * 0.68, h * 0.38, w * 0.5, h * 0.42, { font: HEAVY, color: '#ffe2a8' });
    type(g, 'HOTEL DESK  •  STEAK N SHAKE', w * 0.68, h * 0.76, w * 0.54, h * 0.15, { font: SANS });
  }), [DOOR.x, (DOOR.h + 5.6) / 2, DOOR.z - 0.02], -1, 0, DOOR.half * 2 + 0.3, 5.6 - DOOR.h - 0.1);
  wall(plain, [457.6, DOOR.z], [438, DOOR.z], 5.6, PODIUM_Y - 0.5, 8, 8);
  doorOf(DOOR, glassy, trim);
  yield 'casino door';
  // Steak 'n Shake: its long black board with the name standing on it, its posts
  const [sx0, sx1, sz] = [464, 494.6, STEAK_DOOR.z];
  const front = sheet.cell(1000, 164, steakFront);
  const [wide, mid] = [sx1 - sx0, (sx0 + sx1) / 2];
  // (cut round the door, which stands between the two pictures of the shakes)
  const cut = (u0: number, u1: number, y0: number, y1: number): void => {
    const x = (u: number): number => X(sx1 - u * wide);
    sheet.quad({ ...front, u0, u1, v0: y0 / 5, v1: y1 / 5 }, [x(u0), y1, Z(sz)], [x(u1), y1, Z(sz)], [x(u1), y0, Z(sz)], [x(u0), y0, Z(sz)]);
  };
  const [d0, d1] = [(sx1 - STEAK_DOOR.x - STEAK_DOOR.half) / wide, (sx1 - STEAK_DOOR.x + STEAK_DOOR.half) / wide];
  cut(0, d0, 0, 5);
  cut(d1, 1, 0, 5);
  cut(d0, d1, STEAK_DOOR.h, 5);
  doorOf(STEAK_DOOR, glassy, trim);
  wall(plain, [sx1, sz], [sx0, sz], 5, PODIUM_Y - 0.5, 8, 8);
  box(trim, mid - 13.4, mid + 13.4, sz - 1.5, sz - 0.02, 4.95, 5.6);
  // (a dark screen behind the letters: white on the white parapet nobody would read them)
  box(trim, mid - 8.2, mid + 8.2, sz - 1.1, sz - 0.9, 5.6, 7.3);
  words(sheet, O, 'STEAK N SHAKE', [mid, 5.72, sz - 1.3], -1, 0, 1.35, { font: SANS, color: '#ffffff' });
  for (const [x0, x1, top] of [[492.7, 496, 9], [464.2, 465.6, 8.4]] as const) {
    box(red, x0, x1, sz - 1.3, sz + 0.7, 0, top);
    b.collider(X(x0), X(x1), Z(sz - 1.3), Z(sz + 0.7), 0, top, true);
    const r = Math.min(2.5, x1 - x0 - 0.12);
    hang(sheet, O, sheet.cell(150, 150, badge), [(x0 + x1) / 2, top - 1.7, sz - 1.34], -1, 0, r, r);
  }
  plain.mesh(b, white(b));
  tint(b, cap, 0xaeb5b8);
  tint(b, trim, 0x1b1c1e);
  tint(b, red, 0xc4201b);
  tint(b, stone, 0x8c775d);
  glassy.mesh(b, leaves(b, 'oyo doors', '#2a1d16', '#ffd9a0'), false);
  yield 'steak n shake';
  solidRing(b, local(PODIUM, O), 0, PODIUM_Y - 0.1);
  b.building(X(466), Z(1650), 74, 78, '#e6e8e8', 'OYO Las Vegas');
  yield 'solid house';
}

// ---------------------------------------------------------------- the drive's roof, the Indian kitchen under it, the black sign

function* porch(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [band, slope, under, lamps, line, stone, plain, panes, trim] = Array.from({ length: 9 }, () => new Faces(O));
  const sheet = boards(b);
  const ring = outward(PORCH);
  const { under: y0, band: y1, top, lean } = PORCH_Y;
  band.band(ring, y0, y1, 4, 4, { closed: true });
  under.deck(PORCH, y0, 4, true);
  const flat = mansard(slope, PORCH, y1, top, lean, 4);
  slope.deck(flat, top, 4);
  // two red lines round it and a row of bulbs under its edge
  const [x0, x1, z0, z1] = [PORCH[0][0], PORCH[1][0], PORCH[0][1], PORCH[2][1]];
  const bulbs = new Pile();
  for (const y of [y0 + 0.55, y0 + 0.85]) {
    line.band(inset(ring, -0.07), y, y + 0.09, 4, 4, { closed: true });
    const c = inset(ring, -0.09);
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length];
      if (p[1] < z1 - 1 || q[1] < z1 - 1) glow.line(new THREE.Vector3(X(p[0]), y, Z(p[1])), new THREE.Vector3(X(q[0]), y, Z(q[1])), RED);
    });
  }
  for (let x = x0 + 0.4; x < x1; x += 0.8) bulbs.add(new THREE.SphereGeometry(0.07, 6, 4), X(x), y0 - 0.02, Z(z0 + 0.12));
  for (const x of [x0 + 0.12, x1 - 0.12]) for (let z = z0 + 0.9; z < z1 - 0.3; z += 0.8) bulbs.add(new THREE.SphereGeometry(0.07, 6, 4), X(x), y0 - 0.02, Z(z));
  for (let x = x0 + 2; x < x1; x += 3.4) for (const z of [1595.6, 1599.8, 1604, 1608]) {
    lamps.deck([[x - 0.4, z - 0.4], [x + 0.4, z - 0.4], [x + 0.4, z + 0.4], [x - 0.4, z + 0.4]], y0 - 0.02, 4, true);
    if (z !== 1599.8) glow.point(X(x), y0 - 0.4, Z(z), BULB);
  }
  yield 'mansard';
  // the kitchen's pavilion: stone at the corners, glass between, its door on the east
  const p = PAVILION;
  const room = (metres: number, x: number, z: number, ux: number, uz: number, from = 0, to = 1): void => {
    const w = metres * (to - from);
    const cell = sheet.cell(metres * 40, y0 * 40, glass({ goods: 'tables', metres, tall: y0, room: '#ffcf94', frame: '#2a1d16', paint: ['#7a2a1c', '#c8622a', '#8a3a1c'] }));
    hang(sheet, O, { ...cell, u0: from, u1: to }, [x, y0 / 2, z], ux, uz, w, y0);
  };
  room(p.x1 - p.x0, (p.x0 + p.x1) / 2, p.z0, -1, 0);
  room(p.x1 - p.x0, (p.x0 + p.x1) / 2, p.z1, 1, 0);
  room(p.z1 - p.z0, p.x0, (p.z0 + p.z1) / 2, 0, 1);
  const d = TAJ_DOOR;
  const deep = p.z1 - p.z0;
  const at = (s: number): number => (p.z1 - s) / deep; // (seen from the east, its south end is on the left)
  room(deep, p.x1, (p.z1 + d.z + d.half) / 2, 0, -1, 0, at(d.z + d.half));
  room(deep, p.x1, (p.z0 + d.z - d.half) / 2, 0, -1, at(d.z - d.half), 1);
  hang(sheet, O, sheet.cell(150, 170, (g, w, h) => {
    fill(g, '#2a1d16', 0, 0, w, h);
    type(g, 'taj palace', w / 2, h * 0.36, w * 0.88, h * 0.26, { font: "italic bold 100px Georgia, serif" });
    type(g, 'COME IN, NAMASTE', w / 2, h * 0.66, w * 0.84, h * 0.13, { font: SANS, color: '#ff9a5a' });
  }), [d.x + 0.01, (d.h + y0) / 2, d.z], 0, -1, d.half * 2 + 0.24, y0 - d.h);
  doorOf(d, panes, trim);
  for (const [x, z] of [[p.x0, p.z0], [p.x1, p.z0], [p.x0, p.z1], [p.x1, p.z1]]) box(stone, x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, y0);
  const T = 0.4;
  for (const [a0, a1, c0, c1] of [[p.x0, p.x1, p.z0, p.z0 + T], [p.x0, p.x1, p.z1 - T, p.z1], [p.x0, p.x0 + T, p.z0, p.z1], [p.x1 - T, p.x1, p.z0, p.z1]]) b.collider(X(a0), X(a1), Z(c0), Z(c1), 0, y0, true);
  b.collider(X(p.x0), X(p.x1), Z(p.z0), Z(p.z1), 0, y0, true);
  // two piers on the casino's side of the lane
  for (const x of [438.4, 457.2]) {
    box(stone, x - 0.45, x + 0.45, 1602.1, 1603, 0, y0);
    b.collider(X(x - 0.45), X(x + 0.45), Z(1602.1), Z(1603), 0, y0, true);
  }
  yield 'pavilion';
  // the names on the roof's band and standing on it
  const names = sheet.cell(520, 190, (g, w, h, night) => {
    g.clearRect(0, 0, w, h);
    type(g, 'taj palace', w / 2, h * 0.32, w * 0.86, h * 0.6, { font: "italic bold 100px 'Segoe Script', Georgia, serif", color: '#ffffff', edge: night ? '#cfe4ff' : '#c9d2d8', edgeW: 0.05 });
    fill(g, night ? '#d8301c' : '#b9301c', w * 0.08, h * 0.74, w * 0.84, h * 0.22);
    type(g, 'INDIAN KITCHEN & BAR', w / 2, h * 0.85, w * 0.76, h * 0.17, { font: SANS });
  });
  hang(sheet, O, names, [445.4, y1 + 1.55, z0 - 0.12], -1, 0, 9.4, 3.4);
  hang(sheet, O, names, [x0 - 0.12, y1 + 1.55, 1591], 0, 1, 9.4, 3.4);
  const open = sheet.cell(360, 60, (g, w, h) => {
    fill(g, '#f1ede4', 0, 0, w, h);
    type(g, 'Indian Kitchen Now Open', w / 2, h / 2, w * 0.86, h * 0.6, { font: SANS, color: '#3a3a3a' });
  });
  hang(sheet, O, open, [452.6, y0 + 0.4, z0 - 0.1], -1, 0, 5.6, 0.72);
  words(sheet, O, 'OYO', [x1 + 0.12, y1 + 0.2, 1600], 0, -1, 1.6, { font: HEAVY, color: '#ff3a2c' });
  words(sheet, O, 'OYO', [x0 - 0.12, y1 + 0.2, 1602.6], 0, 1, 1.6, { font: HEAVY, color: '#ff3a2c' });
  // the black sign by the avenue
  const m = MAST;
  box(trim, m.x - m.thick / 2, m.x + m.thick / 2, m.z - m.wide / 2, m.z + m.wide / 2, 0, m.top);
  b.collider(X(m.x - m.thick / 2), X(m.x + m.thick / 2), Z(m.z - m.wide / 2), Z(m.z + m.wide / 2), 0, m.top, true);
  const list = sheet.cell(250, 760, mastBoards);
  for (const s of [1, -1]) hang(sheet, O, list, [m.x + s * (m.thick / 2 + 0.03), m.top - 6.1, m.z], 0, -s, m.wide - 0.1, 12);
  tint(b, band, 0xe9e4da);
  slope.mesh(b, dark(b));
  tint(b, under, 'soffit');
  tint(b, lamps, 'lamp');
  tint(b, bulbs, 'lamp');
  tint(b, line, 'ribbon');
  tint(b, stone, 0x8c775d);
  tint(b, plain, 0xe6e8e8);
  tint(b, trim, 0x16171a);
  panes.mesh(b, leaves(b, 'oyo doors', '#2a1d16', '#ffd9a0'), false);
  yield 'black sign';
}

// ---------------------------------------------------------------- the pools behind, the ground, palms, people

function* court(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paved = new Faces(O);
  for (const [x0, x1, z0, z1] of DECK) paved.deck([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.02, 4);
  for (const [x0, x1, z0, z1] of [[421.8, 463.6, 1601.2, 1611.3], [458.4, 463.8, 1583.4, 1594.4], [437.4, 458.2, 1583.4, 1594.4], [464, 495.6, 1612.6, 1618], [421.6, 437.4, 1601.2, 1604]] as const) paved.deck([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -0.02, 4);
  paved.mesh(b, forecourt(b, '#d5d1c8', '#aaa69c'));
  yield 'paved';
  const [yellow, cream, cloth, frame] = Array.from({ length: 4 }, () => new Faces(O));
  const poles = new Pile();
  for (const [x, z] of [[455.6, 1731.6], [455.6, 1748.6], [484.4, 1733], [467.2, 1721.4], [473.4, 1721.4]]) umbrella(O, x, z, 0, 1.7, yellow, cream, poles);
  for (const [x, z, hx, hz] of LOUNGERS) lounger(b, O, x, z, hx, hz, cloth);
  const c = CABANAS;
  for (const x of c.xs) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const [px, pz] = [x + (s * c.wide) / 2 - s * 0.1, c.z + (t * c.deep) / 2];
      box(frame, px - 0.06, px + 0.06, pz - 0.06, pz + 0.06, 0, c.h);
      b.collider(X(px) - 0.08, X(px) + 0.08, Z(pz) - 0.08, Z(pz) + 0.08, 0, c.h, true);
    }
    const eaves: P[] = [[x - c.wide / 2, c.z - c.deep / 2], [x + c.wide / 2, c.z - c.deep / 2], [x + c.wide / 2, c.z + c.deep / 2], [x - c.wide / 2, c.z + c.deep / 2]];
    outward(eaves).forEach((q, i, all) => {
      const n = all[(i + 1) % 4];
      yellow.tri([q[0], c.h, q[1]], [n[0], c.h, n[1]], [x, c.h + 0.9, c.z]);
      yellow.tri([n[0], c.h, n[1]], [q[0], c.h, q[1]], [x, c.h + 0.9, c.z]);
      yellow.quad([q[0], c.h - 0.35, q[1]], [n[0], c.h - 0.35, n[1]], [n[0], c.h, n[1]], [q[0], c.h, q[1]]);
    });
    yellow.band([[x + c.wide / 2 - 0.2, c.z - c.deep / 2 + 0.05], [x - c.wide / 2 + 0.2, c.z - c.deep / 2 + 0.05]], 0.1, c.h, 4, 4, { flip: true });
    lounger(b, O, x, c.z + 0.1, 0, -1, cloth);
    glow.point(X(x), c.h - 0.3, Z(c.z + 1), BULB);
  }
  tint(b, yellow, 0xe8ae3c);
  tint(b, cream, 0xf4efe2);
  tint(b, cloth, 0xeef0f0);
  tint(b, frame, 0xd8d4ca);
  tint(b, poles, 0xc9ccce);
  yield 'pools';
  desertBeds(b, O, BEDS);
  const green = new Foliage();
  for (const [i, [x, z, h]] of PALMS.entries()) {
    green.palm(X(x), 0, Z(z), h, i * 7 + 2);
    b.collider(X(x) - 0.26, X(x) + 0.26, Z(z) - 0.26, Z(z) + 0.26, 0, 6, true);
    if (i % 6 === 5) yield 'palms';
  }
  const trees = green.mesh(foliageMaterial(b));
  if (trees) b.root.add(trees);
  yield 'palms';
  const poses = ['tow', 'phone', 'talk', 'free', 'pockets'] as const;
  standers(b, 'oyo-doors', WAITING.map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % poses.length] })));
  yield 'people';
  yield* boards(b).build(0.1, 0.95, { roughness: 0.5, alphaTest: 0.4 });
}


/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-oyo',
    zone: 'OYO Las Vegas',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 520,
    paving: null,
    estimate: { vertices: 26000, geometryMB: 2, canvasMB: 26 },
    pieces: [towers, house, porch, court],
  });
}
