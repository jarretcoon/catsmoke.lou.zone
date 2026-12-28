// The Chapel of the Bells with the old Fun City Motel behind it, and the Strip Gun Club across the yard (`?district=heroFunCity`), 2233 and 2235 Las Vegas
// Boulevard South: two white beams over the chapel's door, a skirt of brown tiles, red doors behind white rails; black ribbed steel round a red tower; the
// lilac sign with the bells and the billboard whose pole is a heap of coloured drums.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { BLOCK_FONT, Stand, Yard, words as glassWords } from './boneyardKit.ts';
import { gallery } from './galleryKit.ts';
import { Faces, forecourt, outward, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { clayTiles } from './heroBlvdInnArt.ts';
import { CORNER, KERB_STEP, YAW, at, rect } from './heroBlvdInnPlan.ts';
import { Frame, local, solidRing } from './heroChapelKit.ts';
import { archWindow, billboard, chapelDoor, clubDoor, crossed, foot, hat, logo, name, openSign, ribbon, ribs, roller, roomWall, roughWhite, shopGlass, tall, weddings } from './heroFunCityArt.ts';
import { BEAMS, BELLS, BILLBOARD, CHAPEL, CLUB, CLUB_H, DOOR, DRUMS, FRONT, KERB, LAWN, LOFT, MOTEL, MOTEL_H, ORIGIN, PALMS, PATH, ROOMS, SHOP, SKIRT, TOWER, TREES, WAITING } from './heroFunCityPlan.ts';
import { Pile } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import type { Paint } from './roadsideKit.ts';
import { BED, FAN, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { boards, hang, look, run, stucco } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import { COLORS } from './s2LotCarSelect.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { standers } from './standers.ts';
import '../world/motelBlockCatalogs.ts';

type V = readonly [number, number, number];
type Way = readonly [number, number];
const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const { cos, sin } = CORNER;
const SOUTH: Way = [cos, sin];
const NORTH: Way = [-cos, -sin];
const WEST: Way = [-sin, cos];
const v3 = (u: number, y: number, v: number): V => {
  const [x, z] = at(u, v);
  return [x, y, z];
};
const block = (f: Faces, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, tile = 4): void => {
  const ring = rect(u0, u1, v0, v1);
  f.band(outward(ring), y0, y1, tile, tile, { closed: true });
  f.deck(ring, y1, tile);
  if (y0 > 0.05) f.deck(ring, y0, tile, true);
};
const solid = (b: DistrictBuilder, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number): void => solidRing(b, local(rect(u0, u1, v0, v1), O), y0, y1);
/** A painted piece on a wall that looks south (`to` = SOUTH), north or toward the Boulevard: its middle, its size. */
const board = (b: DistrictBuilder, to: Way, u: number, y: number, v: number, w: number, h: number, px: number, paint: Paint): void => {
  const s = boards(b);
  hang(s, O, s.cell(Math.round(w * px), Math.round(h * px), paint), v3(u, y, v), ...to, w, h);
};

// ---------------------------------------------------------------- the chapel and the rooms

function* motel(b: DistrictBuilder): Generator<string> {
  const [plain, glass, skirt, white, under, roof, dark, rooms, slab, post] = Array.from({ length: 10 }, () => new Faces(O));
  const sheet = boards(b);
  const [u0, u1, v0, v1] = MOTEL;
  const H = MOTEL_H;
  // the shop's end: windows under a skirt of tiles, round-headed windows over it
  const s = SKIRT;
  const low: P[] = [at(u0, 41.5), at(u0, v1), at(SHOP[1], v1)];
  glass.band(low, 0, s.y0, 4, s.y0, { whole: 3 });
  plain.band(low, s.y0, H, 8, 8, { from: s.y0 / 8 });
  plain.band([at(u0, v0), at(u0, 41.5)], 0, H, 8, 8);
  plain.band([at(SHOP[1], v1), at(CHAPEL[1], v1)], 0, H, 8, 8);
  plain.band([at(u1, v1), at(u1, v0), at(u0, v0)], 0, H, 8, 8);
  // the skirt: a slope of tiles round the corner, a white lip under it
  const [a, c, d] = [[u0 - s.out, 41.2], [u0 - s.out, v1 + s.out], [SHOP[1] + 0.4, v1 + s.out]] as const;
  const [a2, c2, d2] = [[u0, 41.2], [u0, v1], [SHOP[1] + 0.4, v1]] as const;
  const t = 2;
  skirt.quad(v3(a[0], s.y0, a[1]), v3(c[0], s.y0, c[1]), v3(c2[0], s.y1, c2[1]), v3(a2[0], s.y1, a2[1]), 0, 8.2 / t, 0, 1.6 / t);
  skirt.quad(v3(c[0], s.y0, c[1]), v3(d[0], s.y0, d[1]), v3(d2[0], s.y1, d2[1]), v3(c2[0], s.y1, c2[1]), 0, 16 / t, 0, 1.6 / t);
  skirt.tri(v3(d[0], s.y0, d[1]), v3(d2[0], s.y0, d2[1]), v3(d2[0], s.y1, d2[1]), [0, 0], [0.6, 0], [0.6, 0.8]);
  skirt.tri(v3(a2[0], s.y0, a2[1]), v3(a[0], s.y0, a[1]), v3(a2[0], s.y1, a2[1]), [0, 0], [0.6, 0], [0, 0.8]);
  white.band([a, c, d].map(([u, v]) => at(u, v)), s.y0 - 0.22, s.y0, 4, 4);
  under.deck([a, c, d, d2, c2, a2].map(([u, v]) => at(u, v)), s.y0 - 0.2, 4, true);
  for (const [u, v] of [[u0 - s.out + 0.12, v1 + s.out - 0.12], [5, v1 + s.out - 0.12], [SHOP[1] + 0.2, v1 + s.out - 0.12]]) {
    block(white, u - 0.08, u + 0.08, v - 0.08, v + 0.08, 0, s.y0 - 0.2);
    solid(b, u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, s.y0);
  }
  for (const u of [1.6, 5.2, 8.8, 12]) board(b, SOUTH, u, 4.98, v1 + 0.03, 1.15, 1.75, 90, archWindow);
  for (const u of [15, 26.6]) board(b, SOUTH, u, 4.7, v1 + 0.03, 1.05, 1.6, 90, archWindow);
  board(b, WEST, u0 - 0.03, 4.98, 45, 1.15, 1.75, 90, archWindow);
  yield 'shop';
  // the chapel: two beams that lean toward each other, the bells between them, the doors
  const B = BEAMS;
  for (const i of [0, 1]) {
    const [f0, h0] = [B.foot[i], B.head[i]];
    const [v2, v4] = [v1 + B.out, v1 + 0.15];
    const q = (u: number, y: number, v: number): V => v3(u, y, v);
    const w = B.half * 1.25;
    // (its foot a step before the wall, its head over the roof)
    const P0 = [q(f0 - w, 0, v2), q(f0 + w, 0, v2), q(f0 + w, 0, v2 - 0.36), q(f0 - w, 0, v2 - 0.36)];
    const P1 = [q(h0 - w, B.y, v4), q(h0 + w, B.y, v4), q(h0 + w, B.y, v4 - 0.36), q(h0 - w, B.y, v4 - 0.36)];
    for (let k = 0; k < 4; k++) white.quad(P0[k], P0[(k + 1) % 4], P1[(k + 1) % 4], P1[k]);
    white.quad(P1[0], P1[1], P1[2], P1[3]);
    solid(b, f0 - 0.3, f0 + 0.3, v2 - 0.4, v2 + 0.02, 0, 2.2);
  }
  board(b, SOUTH, (B.head[0] + B.head[1]) / 2, 4.75, v1 + 0.5, 7.2, 3.6, 110, ribbon);
  block(white, 17.7, 24.1, v1, v1 + 0.44, 2.86, 3.02);
  block(dark, DOOR.u - DOOR.half - 0.1, DOOR.u + DOOR.half + 0.1, v1, v1 + 0.05, 0, DOOR.h + 0.1);
  board(b, SOUTH, DOOR.u, DOOR.h / 2, v1 + 0.07, DOOR.half * 2, DOOR.h, 110, chapelDoor);
  const [dx, dz] = at(DOOR.u, v1 + 1.2);
  b.shopSpots.push({ kind: 'store', catalog: 'chapel-bells', hint: 'married in ten minutes, or just the rice', position: b.toWorld(X(dx), 0, Z(dz)), radius: 1.9, label: 'Chapel of the Bells' });
  b.light(0xffdca8, 2.4, 11, X(at(DOOR.u, 0)[0] - sin * (v1 + 2.4)), 3, Z(at(DOOR.u, 0)[1] + cos * (v1 + 2.4)), 0.2);
  yield 'chapel';
  // the rooms: two floors of red doors behind white rails
  const [from, to] = [at(ROOMS.from, v1), at(ROOMS.to, v1)];
  const rail = sheet.cell(330, 90, crossed);
  for (const [x, z] of gallery({ wall: rooms, slab, post, under, sheet, rail, o: O }, from, to, { deep: ROOMS.deep, bay: ROOMS.bay, floors: ROOMS.floors, eaves: H - 0.2, arched: [], rise: 0, ends: [0.2, 0.2] })) {
    b.collider(X(x) - 0.13, X(x) + 0.13, Z(z) - 0.13, Z(z) + 0.13, 0, H, true);
  }
  plain.band([from, at(ROOMS.from + 0.2, v1)], 0, H, 8, 8);
  plain.band([at(ROOMS.to - 0.2, v1), to], 0, H, 8, 8);
  // flat roofs with a brown edge that hangs over
  const rim = outward(rect(u0 - 0.5, u1 + 0.4, v0 - 0.3, v1 + 0.55));
  slab.band(rim, H, H + 0.3, 4, 4, { closed: true });
  under.deck(rim, H, 4, true);
  roof.deck(rim, H + 0.3, 4);
  for (let u = 8; u < u1; u += 9.5) block(dark, u - 0.55, u + 0.55, 41, 42.1, H + 0.3, H + 1.05);
  yield 'rooms';
  plain.mesh(b, roughWhite(b));
  glass.mesh(b, shopGlass(b));
  skirt.mesh(b, clayTiles(b));
  rooms.mesh(b, roomWall(b, ROOMS.floors, H - 0.2));
  tint(b, white, 0xf1ede4);
  tint(b, under, 'porch');
  tint(b, roof, 0xd8d4ca);
  tint(b, dark, 0x8a8a86);
  tint(b, slab, 0x6e4636);
  tint(b, post, 0xeee9de);
  solid(b, u0, ROOMS.from, v0, v1, 0, H + 0.3);
  solid(b, ROOMS.from, u1, v0, v1 - ROOMS.deep, 0, H + 0.3);
  solid(b, u0 - 0.5, u1 + 0.4, v0 - 0.3, v1 + 0.55, H, H + 0.3);
  solid(b, ROOMS.from, u1, v1 - ROOMS.deep, v1, ROOMS.floors[1] - 0.3, ROOMS.floors[1] + 0.05);
  const [mx, mz] = at(43, 43.6);
  b.building(X(mx), Z(mz), 80, 44, '#ebe6dc', 'Chapel of the Bells');
  yield 'motel';
}

// ---------------------------------------------------------------- the gun club

function* club(b: DistrictBuilder): Generator<string> {
  const [black, blue, red, trim, roof, loft, steel] = Array.from({ length: 7 }, () => new Faces(O));
  const [u0, u1, v0, v1] = CLUB;
  const h = CLUB_H;
  for (const [p, q, what] of FRONT) if (what !== 'tower') (what === 'black' ? black : blue).band([at(u0, p), at(u0, q)], 0, h, 4, 4.6);
  blue.band([at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)], 0, h, 4, 4.6);
  const rim = outward(rect(u0 - 0.12, u1 + 0.12, v0 - 0.12, v1 + 0.12));
  trim.band(rim, h - 0.05, h + 0.2, 4, 4, { closed: true });
  trim.deck(rim, h - 0.05, 4, true);
  roof.deck(rim, h + 0.2, 4);
  const L = LOFT;
  block(loft, L[0], L[1], L[2], L[3], h, h + 1.3);
  block(trim, L[0] - 0.4, L[1] + 0.4, L[2] - 0.4, L[3] + 0.4, h + 1.3, h + 1.55);
  for (const v of [64.4, 92, 98.5]) block(steel, 57, 58.8, v - 0.8, v + 0.8, h + 0.2, h + 1.4);
  // the tower, higher than anything on that side of the street but the signs
  const T = TOWER;
  red.band(outward(rect(T.u0, T.u1, T.v0, T.v1)), 0, T.h, 4, 4, { closed: true });
  roof.deck(rect(T.u0, T.u1, T.v0, T.v1), T.h, 4);
  block(trim, T.u0 - 1.1, T.u0 + 0.1, T.v0 - 0.4, T.v1 + 0.4, 4.2, 4.42);
  const mid = (T.v0 + T.v1) / 2;
  board(b, WEST, T.u0 - 0.1, T.h - 1.05, mid + 0.35, 4.5, 1.9, 120, logo);
  block(trim, T.u0 - 0.09, T.u0, mid - 1.9, mid + 2.6, T.h - 2.02, T.h - 0.08);
  board(b, WEST, T.u0 - 0.03, 7.9, mid, 3.3, 6.6, 70, tall);
  board(b, WEST, T.u0 - 0.03, 3.62, mid, 2, 0.75, 110, openSign);
  board(b, WEST, T.u0 - 0.05, 1.24, mid, 2.3, 2.46, 110, clubDoor);
  board(b, WEST, u0 - 0.04, 1.5, 65.6, 3.5, 3, 60, roller);
  board(b, WEST, u0 - 0.03, 1.75, 92.3, 2.8, 1, 60, (g, w, hh, night) => {
    g.fillStyle = night ? '#ffcf8a' : '#3a4448';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#1e2226';
    for (const x of [0, 0.32, 0.65, 0.97]) g.fillRect(w * x, 0, w * 0.03, hh);
  });
  for (const v of [97, 103.6]) block(red, u0 - 0.35, u0 + 0.05, v - 0.5, v + 0.5, 0, h + 0.05);
  const [dx, dz] = at(T.u0 - 1.2, mid);
  b.shopSpots.push({ kind: 'store', catalog: 'gun-club-shop', hint: 'ear muffs, a paper target, a loud T-shirt', position: b.toWorld(X(dx), 0, Z(dz)), radius: 1.9, label: 'Strip Gun Club • Front Desk' });
  yield 'club';
  black.mesh(b, ribs(b, 'club black', ['#2e3034', '#44474c', '#1b1c20'], ['#1c1d21', '#2a2c31', '#101114'], 'rgba(255,214,150,0.55)'));
  red.mesh(b, ribs(b, 'club red', ['#b81e24', '#d4343a', '#8a1418'], ['#5a1014', '#741a1e', '#3a0a0c'], 'rgba(255,120,90,0.45)'));
  blue.mesh(b, stucco(b, 'club plaster', '#66707c', 'rgba(20,24,30,0.12)', '#272b31', 'rgba(255,214,150,0.35)'));
  tint(b, trim, 0x1f2024);
  tint(b, roof, 0xbfc0bd);
  tint(b, loft, 0x22305a);
  tint(b, steel, 0xa9adad);
  solid(b, u0, u1, v0, v1, 0, h + 0.2);
  solid(b, L[0], L[1], L[2], L[3], h, h + 1.5);
  solid(b, T.u0, T.u1, T.v0, T.v1, 0, T.h);
  const [cx, cz] = at(57, 83.5);
  b.building(X(cx), Z(cz), 26, 40, '#2e3034', 'Strip Gun Club');
  const [lx, lz] = at(T.u0 - 2.6, mid);
  b.light(0xff8a6a, 2.4, 12, X(lx), 4.6, Z(lz), 0);
  yield 'gun club';
}

// ---------------------------------------------------------------- the signs

function* signs(b: DistrictBuilder): Generator<string> {
  const [lilac, plum, steel, black, mesh] = Array.from({ length: 5 }, () => new Faces(O));
  // the lilac one: a wide foot, the board that narrows upward, a hat on two posts; the same on both sides
  const s = BELLS;
  const slab = (w0: number, w1: number, d: number, y0: number, y1: number, f: Faces, paint: Paint | null, px = 90): void => {
    const sheet = boards(b);
    const q = (u: number, y: number, side: number): V => v3(s.u + u, y, s.v + (side * d) / 2);
    f.quad(q(w0, y0, 1), q(w0, y0, -1), q(w1, y1, -1), q(w1, y1, 1));
    f.quad(q(-w0, y0, -1), q(-w0, y0, 1), q(-w1, y1, 1), q(-w1, y1, -1));
    f.quad(q(-w1, y1, 1), q(w1, y1, 1), q(w1, y1, -1), q(-w1, y1, -1));
    for (const side of [1, -1]) {
      const [a, c, e, g] = [q(-w0 * side, y0, side), q(w0 * side, y0, side), q(w1 * side, y1, side), q(-w1 * side, y1, side)];
      f.quad(a, c, e, g);
      if (!paint) continue;
      const cell = sheet.cell(Math.round(w0 * 2 * px), Math.round((y1 - y0) * px), paint);
      const lift = ([x, y, z]: V): [number, number, number] => [X(x) - sin * side * 0.02, y, Z(z) + cos * side * 0.02];
      sheet.quad(cell, lift(g), lift(e), lift(c), lift(a));
    }
  };
  const w = s.wide / 2;
  slab(w + 0.12, w + 0.02, s.deep + 0.2, 0, 0.98, lilac, foot, 100);
  slab(w - 0.3, w - 0.3, s.deep - 0.3, 0.98, 1.16, plum, null);
  slab(w - 0.05, w - 0.28, s.deep, 1.16, 3.72, lilac, name, 130);
  slab(w - 0.5, w - 0.5, s.deep - 0.35, 3.72, 4.2, plum, weddings, 100);
  slab(w - 0.42, w - 0.55, s.deep, 4.2, 5.14, lilac, hat, 120);
  solid(b, s.u - w - 0.12, s.u + w + 0.12, s.v - 0.58, s.v + 0.58, 0, 5.1);
  yield 'the bells';
  // the billboard: a pole hung with drums, the black boards, a cloud of letters under them, red hoops at both ends
  const k = BILLBOARD;
  const [mx, mz] = at(k.u, k.v);
  steel.bar(mx, mz, cos, sin, 0.34, 0.34, 0, k.y + 0.3);
  solid(b, k.u - 0.36, k.u + 0.36, k.v - 0.36, k.v + 0.36, 0, k.y);
  block(black, k.u0, k.u1, k.v - k.deep / 2, k.v + k.deep / 2, k.y, k.y + k.h);
  for (let u = k.u0 + 0.6; u < k.u1; u += 1.2) block(steel, u - 0.05, u + 0.05, k.v - k.deep / 2, k.v + k.deep / 2, k.y - 0.24, k.y);
  solid(b, k.u0, k.u1, k.v - k.deep / 2, k.v + k.deep / 2, k.y - 0.24, k.y + k.h);
  for (const [side, to] of [[1, SOUTH], [-1, NORTH]] as [number, Way][]) board(b, to, (k.u0 + k.u1) / 2, k.y + k.h / 2, k.v + side * (k.deep / 2 + 0.03), k.u1 - k.u0 - 0.2, k.h - 0.2, 84, billboard);
  const y = new Yard(b, true);
  const hoops = new Pile();
  for (const [u, dir] of [[k.u0, -1], [k.u1, 1]] as const) for (const [r, dv] of [[1.5, 0.35], [1.32, -0.35]]) {
    const [x, z] = at(u + dir * 0.1, k.v + dv);
    hoops.add(new THREE.TorusGeometry(r, 0.06, 6, 22, Math.PI).rotateZ(dir > 0 ? -Math.PI / 2 : Math.PI / 2).rotateY(YAW), X(x), k.y + k.h / 2 + 0.25, Z(z));
  }
  const colors = [0x2fc060, 0xff5a50, 0x4a90ff, 0x2fc060, 0xffb040, 0xff5a50, 0x4a90ff];
  for (const side of [1, -1]) {
    const F = new Frame(X(mx), Z(mz), YAW + (side < 0 ? Math.PI : 0));
    const S = new Stand(F, 0, 0);
    // drums: a coloured face, a black rim that comes forward
    DRUMS.forEach(([u, at2, r, c], i) => {
      const [g, rim] = [new Pile(), new Pile()];
      const [x, z] = F.g(u * side, 0.5 + (i % 3) * 0.12);
      g.add(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.06, 20).rotateX(Math.PI / 2).rotateY(F.yaw), x, at2, z);
      const [x2, z2] = F.g(u * side, 0.34 + (i % 3) * 0.12);
      rim.add(new THREE.CylinderGeometry(r, r, 0.4, 20, 1, true).rotateX(Math.PI / 2).rotateY(F.yaw), x2, at2, z2);
      rim.add(new THREE.CylinderGeometry(r, r, 0.05, 20).rotateX(Math.PI / 2).rotateY(F.yaw), ...((): [number, number, number] => {
        const [x3, z3] = F.g(u * side, 0.36 + (i % 3) * 0.12);
        return [x3, at2, z3];
      })());
      tint(b, g, c);
      tint(b, rim, 0x17171b);
    });
    // FUN CITY, seven letters in seven colours, up and down
    const u = [-2.9, -1.95, -1, 0.45, 1.05, 1.75, 2.65];
    [...'FUNCITY'].forEach((c, i) => {
      const letter = glassWords(c, BLOCK_FONT, c === 'I' ? 0.42 : 0.86, 1.02);
      const up = k.y - 0.55 + Math.sin(i * 1.7) * 0.12;
      y.lit({ c: colors[i], power: 0.35, reach: 400 }).cut(S, letter, { face: 0x141418, edge: 0x2a2a30, d: 0.12 }, u[i], up, k.deep / 2 + 0.12);
      y.outline(S, letter, k.deep / 2 + 0.25, 0.03, colors[i], 0.05, u[i], up);
      y.outline(S, letter, k.deep / 2 + 0.25, 0.016, 0xffffff, 0.14, u[i], up);
    });
  }
  yield 'billboard';
  yield* y.finish();
  tint(b, hoops, 0xd02a28);
  tint(b, lilac, 0x8f86cc);
  tint(b, plum, 0x4a1a40);
  tint(b, steel, 0x2a2c30);
  tint(b, black, 0x17171c);
  tint(b, mesh, 0x3a3c40);
  for (const side of [1, -1]) {
    const [x, z] = at(k.u, k.v + side * 4);
    b.light(0xffd8b0, 2.2, 14, X(x), k.y - 1.4, Z(z), 0);
    const [x2, z2] = at(s.u, s.v + side * 2.2);
    b.light(0xd8ccff, 0.8, 7, X(x2), 2.6, Z(z2), 0);
  }
  yield 'signs';
}

// ---------------------------------------------------------------- the yard

function* yard(b: DistrictBuilder): Generator<string> {
  const [paved, lawn, path2, bed] = Array.from({ length: 4 }, () => new Faces(O));
  const [u0, u1, , v1] = MOTEL;
  paved.deck(([[u0 - 1.6, v1], [u1, v1], [u1, 52.6], [u0 - 1.6, 52.6]] as const).map(([u, v]) => at(u, v)), 0.02, 4);
  lawn.deck(LAWN, 0.03, 4);
  path2.deck(PATH, 0.025, 4);
  bed.deck(rect(50.2, 52.5, 68.8, 84.6), 0.03, 4);
  const st = KERB;
  const r = run(st.seed);
  const cars: LotCar[] = [];
  for (let i = 0; i < st.n; i++) {
    if (r() > st.full) continue;
    const [cx, cz] = at(st.u + KERB_STEP * i + (r() - 0.5) * 0.5, st.v);
    cars.push({ x: X(cx), z: Z(cz), yaw: Math.PI / 2 + YAW + (r() < 0.2 ? Math.PI : 0), kind: r() < 0.55 ? 0 : 1, color: COLORS[Math.floor(r() * COLORS.length)] });
  }
  plantLotCars(b, cars);
  // a white arch and a rail round the chapel's roses
  const sheet = boards(b);
  const arcs = sheet.cell(260, 110, (g, w, h, dark) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = dark ? '#77716a' : '#f4f1ea';
    g.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(((i + 0.5) * w) / 6, h * 0.42, w / 12 - 3, Math.PI, 0);
      g.stroke();
      for (const x of [0.1, 0.5, 0.9]) g.fillRect(((i + x) * w) / 6 - 2, h * 0.2, 4, h * 0.8);
    }
    g.fillStyle = dark ? '#77716a' : '#f4f1ea';
    g.fillRect(0, h * 0.42, w, 5);
    g.fillRect(0, h * 0.93, w, 6);
  });
  const rail = (p: P, q: P): void => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const n = Math.max(1, Math.round(l / 2.2));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      hang(sheet, O, arcs, [x, 0.5, z], ux, uz, l / n, 0.95);
      hang(sheet, O, arcs, [x, 0.5, z], -ux, -uz, l / n, 0.95);
    }
    solidRing(b, local([[p[0] - uz * 0.06, p[1] + ux * 0.06], [q[0] - uz * 0.06, q[1] + ux * 0.06], [q[0] + uz * 0.06, q[1] - ux * 0.06], [p[0] + uz * 0.06, p[1] - ux * 0.06]], O), 0, 0.95);
  };
  const R = [28.4, 37.4, v1 + 0.4, 51.3] as const;
  rail(at(R[0], R[2]), at(R[0], R[3]));
  rail(at(R[0], R[3]), at(31.9, R[3]));
  rail(at(33.9, R[3]), at(R[1], R[3]));
  rail(at(R[1], R[3]), at(R[1], R[2]));
  const hoop = new Pile();
  for (const dv of [-0.3, 0.1]) {
    const [x, z] = at(32.9, R[3] + dv);
    hoop.add(new THREE.TorusGeometry(1, 0.045, 6, 18, Math.PI).rotateY(YAW), X(x), 1.7, Z(z));
    for (const du of [-1, 1]) {
      const [px, pz] = at(32.9 + du, R[3] + dv);
      hoop.add(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 6), X(px), 0.85, Z(pz));
      b.collider(X(px) - 0.07, X(px) + 0.07, Z(pz) - 0.07, Z(pz) + 0.07, 0, 1.7, true);
    }
  }
  yield 'garden';
  paved.mesh(b, forecourt(b, '#6a6864', '#54524f'), false);
  lawn.mesh(b, std(b, { color: 0x4c7a30, roughness: 1 }), false);
  tint(b, path2, 0xc4beb2);
  tint(b, bed, 0x8a5a44);
  tint(b, hoop, 0xf1ede4);
  const plants: number[] = [...PALMS.flatMap(([u, v, h]) => [FAN, ...at(u, v), h]), ...TREES.flatMap(([u, v, h]) => [LEAF, ...at(u, v), h])];
  for (let v = 69.6; v < 84; v += 1.5) plants.push(SHRUB, ...at(50.7, v), 0.75);
  // (a hedge's last number is the way it runs)
  for (let v = 90; v < 104; v += 2) plants.push(HEDGE, ...at(44, v), YAW);
  for (let u = 45; u < 51; u += 2) plants.push(HEDGE, ...at(u, 88.9), YAW + Math.PI / 2);
  for (const [u, v, along] of [[30.2, 49.4, 1], [35.6, 49.4, 1]]) plants.push(BED, ...at(u, v), YAW + (along * Math.PI) / 2);
  for (const [u, v] of [[16.4, 49], [25.4, 49]]) plants.push(SHRUB, ...at(u, v), 1.1);
  yield* plant(b, plants, O);
  standers(b, 'fun-city', WAITING.map(([u, v, yaw], i) => {
    const [x, z] = at(u, v);
    return { x: X(x), y: 0, z: Z(z), yaw: yaw + YAW, pose: (['talk', 'free', 'phone'] as const)[i % 3] };
  }));
  yield 'planting';
  yield* boards(b).build(0.1, 0.95, { roughness: 0.5, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-fun-city',
    zone: 'Chapel of the Bells • Strip Gun Club',
    origin: ORIGIN,
    site: { x0: 1455, x1: 1582, z0: -3378, z1: -3283 },
    seenFrom: 260,
    paving: null,
    estimate: { vertices: 26000, geometryMB: 2, canvasMB: 24 },
    pieces: [motel, club, signs, yard],
  });
}
