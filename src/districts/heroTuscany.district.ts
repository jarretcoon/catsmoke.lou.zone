// The Tuscany Suites & Casino, 255 East Flamingo Road (`?district=heroTuscany`): cream stucco under roofs of clay-pink tiles, spread out low behind its car
// park; the tall block with the red neon name over the casino's canopy; the smaller one over the hotel's; the bronze fountain in its ring of cypresses where
// the drive bends; rows of palms; the arched sign by the road; the spa at the back by the pools. Both doors open (insideTuscany.district.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, HOTEL_DOOR } from '../realMap/tuscanyFacts.ts';
import { Faces, PAVED_Y, dress, forecourt, outward, tint, words } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { archWindow, doorLeaves, page, shutDoor, woodCeiling } from './heroTuscanyArt.ts';
import { BEDS, BLOCKS, CANOPY, CANOPY_HOTEL, CASINO, DATES, FANS, FOUNTAIN, HEDGES, LOBBY, ORIGIN, PYLON, RIDGES, SPA, TOP } from './heroTuscanyPlan.ts';
import { beds, block, boards, clay, finishBoards, flatRoof, gable, hip, machines, stucco } from './casinoKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { HEAVY, SANS, SCRIPT, SERIF, fill, type } from './placeKit.ts';
import { CYPRESS, DATE, FAN, SHRUB, plant } from './plantingKit.ts';
import { clearSolid, raiseDistrict, roofFloor } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const RED = '#ff3a22';
const WARM = 0xffcf90;

const cream = (b: DistrictBuilder) => stucco(b, 'tuscany', { day: '#f6e3ba', night: '#5c4c32', cap: '#a98f68', foot: '#c0a878', wash: '255,204,134', power: 0.72 });
const tiles = (b: DistrictBuilder) => clay(b, 'tuscany', ['#bd8a7b', '#c99a8a', '#b07d6e', '#c29183', '#a87566']);
const oblong = (r: { x0: number; x1: number; z0: number; z1: number }): P[] => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];

// ---------------------------------------------------------------- the walls and the flat roofs

function* walls(b: DistrictBuilder): Generator<string> {
  const [skin, roof] = [new Faces(O), new Faces(O)];
  const N = BLOCKS.name;
  // (the tall block's own front stands in the casino's north wall)
  dress(CASINO, 0, TOP.casino, TOP.casino, (x, z, _nx, nz) => (nz < -0.9 && x > N.x0 - 0.1 && x < N.x1 && Math.abs(z - N.z0) < 0.3 ? null : skin));
  const door = (f: Faces, d: { x: number; z: number; half: number; h: number }, x0: number, x1: number, y: number): void => {
    f.band([[x1, d.z], [d.x + d.half, d.z]], 0, y, 12, y);
    f.band([[d.x - d.half, d.z], [x0, d.z]], 0, y, 12, y);
    f.band([[d.x + d.half, d.z], [d.x - d.half, d.z]], d.h, y, 12, y, { from: d.h / y });
  };
  door(skin, DOOR, N.x0, N.x1, N.y);
  skin.band([[1196.59, 172.24], [N.x1, N.z0]], 0, TOP.casino, 12, TOP.casino);
  skin.band([[N.x0, N.z0], [1133.6, N.z0]], 0, TOP.casino, 12, TOP.casino);
  skin.band([[N.x0, N.z0], [N.x0, N.z1], [N.x1, N.z1], [N.x1, N.z0]], TOP.casino - 1, N.y, 12, N.y, { from: 0.55 });
  const H = BLOCKS.hotel;
  dress(LOBBY, 0, TOP.lobby, TOP.lobby, (x, z, _nx, nz) => (nz < -0.9 && x > H.x0 && x < H.x1 && z < 145 ? null : skin));
  door(skin, HOTEL_DOOR, H.x0, H.x1, H.y);
  skin.band([[H.x0, HOTEL_DOOR.z], [H.x0, H.z1], [H.x1, H.z1], [H.x1, HOTEL_DOOR.z]], TOP.lobby - 1, H.y, 12, H.y, { from: 0.55 });
  for (const q of [BLOCKS.east, BLOCKS.corner, BLOCKS.bell]) skin.band(outward(oblong(q)), 0, q.y, 12, q.y, { closed: true, whole: 2 });
  yield 'plain walls';
  dress(SPA, 0, TOP.spa, TOP.spa, () => skin);
  skin.mesh(b, cream(b));
  roof.deck(CASINO, TOP.casino - 0.55, 8);
  roof.deck(LOBBY, TOP.lobby - 0.4, 8);
  roof.mesh(b, flatRoof(b, 'tuscany', '#dcd8cf'));
  yield 'flat roofs';
  const cap = new Pile();
  for (const [ring, y] of [[CASINO, TOP.casino], [LOBBY, TOP.lobby]] as const) {
    const pts = outward(ring);
    pts.forEach(([ax, az], i) => {
      const [cx, cz] = pts[(i + 1) % pts.length];
      const l = Math.hypot(cx - ax, cz - az);
      if (l < 1.6) return;
      cap.add(new THREE.BoxGeometry(l + 0.1, 0.5, 0.3), X((ax + cx) / 2 + (cz - az) / l * 0.14), y - 0.24, Z((az + cz) / 2 - (cx - ax) / l * 0.14), 0, -Math.atan2(cz - az, cx - ax));
    });
  }
  tint(b, cap, 0xd9caa8);
  machines(b, O, [[1118, 1172, 193, 199, TOP.casino - 0.55], [1118, 1172, 214, 221, TOP.casino - 0.55], [1176, 1186, 203, 230, TOP.casino - 0.55], [1106, 1116, 205, 231, TOP.casino - 0.55]], 0x8f918f);
  yield 'machines';
  // the line of stone under the eaves, two bands on the tall blocks, brown boards where the blocks meet the roofs
  const line = new Pile();
  for (const q of [N, H]) {
    block(line, O, q.x0 - 0.06, q.x1 + 0.06, q.y - 0.9, q.y - 0.62, q.z0 - 0.07, q.z0 + 0.05);
    for (const x of [q.x0, q.x1]) block(line, O, x - 0.06, x + 0.06, q.y - 0.9, q.y - 0.62, q.z0, q.z1);
  }
  tint(b, line, 0xc4ad84);
  yield 'bands';
  clearSolid(b, CASINO, O, 0, TOP.casino, [], 2);
  yield 'solid casino';
  clearSolid(b, LOBBY, O, 0, TOP.lobby, [], 1.5);
  yield 'solid lobby';
  clearSolid(b, SPA, O, 0, TOP.spa, [], 4);
  for (const q of Object.values(BLOCKS)) b.collider(X(q.x0), X(q.x1), Z(q.z0 + (q.z0 === N.z0 || q.z0 === H.z0 ? 0.5 : 0)), Z(q.z1), q === N || q === H ? TOP.lobby : 0, q.y + q.rise * 0.5, true);
  roofFloor(b, CASINO, O, TOP.casino);
  yield 'solid roofs';
}

// ---------------------------------------------------------------- the tiled roofs

function* roofs(b: DistrictBuilder): Generator<string> {
  const [roof, trim, ends] = [new Faces(O), new Faces(O), new Faces(O)];
  for (const q of Object.values(BLOCKS)) {
    hip(roof, trim, { x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, y: q.y, rise: q.rise, over: 0.9 });
    yield 'hip';
  }
  for (const [x0, x1, z0, z1, y, rise, along] of RIDGES) gable(roof, ends, trim, { x0, x1, z0, z1, y, rise, over: 0.5 }, along);
  yield 'ridges';
  hip(roof, trim, { x0: 1035.9, x1: 1057.95, z0: 268.4, z1: 288.5, y: TOP.spa, rise: 3, over: 1.1 });
  roof.mesh(b, tiles(b));
  ends.mesh(b, cream(b));
  tint(b, trim, 0x5a3c2a);
  yield 'tiles';
}

// ---------------------------------------------------------------- the canopies

type Canopy = { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number; readonly eaves: number; readonly rise: number; readonly spring: number; readonly crown: number; readonly pier: number };

/** A quad that looks along `want`, whichever way round its corners come. */
function facing(f: Faces, a: V, c: V, d: V, e: V, want: V, u0 = 0, u1 = 1, v0 = 0, v1 = 1): void {
  const [p, q] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]];
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] > 0) f.quad(a, c, d, e, u0, u1, v0, v1);
  else f.quad(c, a, e, d, u1, u0, v0, v1);
}

/** A wall from pier to pier with one wide flat arch in it, `thick` through; (nx, nz) the way it looks. */
function archWall(skin: Faces, a: P, c: P, nx: number, nz: number, k: Canopy, thick: number): void {
  const n = 16;
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const at = (i: number): P => [a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n];
  const y = (i: number): number => k.spring + (k.crown - k.spring) * Math.sqrt(Math.max(0, 1 - (2 * (i / n) - 1) ** 2));
  for (let i = 0; i < n; i++) {
    const [[px, pz], [qx, qz]] = [at(i), at(i + 1)];
    const [u0, u1] = [(i * l) / n / 12, ((i + 1) * l) / n / 12];
    for (const s of [1, -1]) {
      const [ox, oz] = [(nx * s * thick) / 2, (nz * s * thick) / 2];
      facing(skin, [px + ox, y(i), pz + oz], [qx + ox, y(i + 1), qz + oz], [qx + ox, k.eaves, qz + oz], [px + ox, k.eaves, pz + oz], [nx * s, 0, nz * s], u0, u1, 0.42, 0.75);
    }
    const [ox, oz] = [(nx * thick) / 2, (nz * thick) / 2];
    facing(skin, [px + ox, y(i), pz + oz], [qx + ox, y(i + 1), qz + oz], [qx - ox, y(i + 1), qz - oz], [px - ox, y(i), pz - oz], [0, -1, 0], u0, u1, 0.42, 0.48);
  }
}

function canopy(b: DistrictBuilder, glow: Glow, k: Canopy, f: { skin: Faces; roof: Faces; trim: Faces; under: Faces; pier: Pile; stone: Pile; lamp: Pile }): void {
  const w = k.pier;
  gable(f.roof, f.skin, f.trim, { x0: k.x0, x1: k.x1, z0: k.z0, z1: k.z1, y: k.eaves, rise: k.rise, over: 0.8 }, 'z');
  const [ix0, ix1, iz0, iz1] = [k.x0 + w, k.x1 - w, k.z0 + w, k.z1 - w];
  archWall(f.skin, [ix1, k.z0 + w / 2], [ix0, k.z0 + w / 2], 0, -1, k, w);
  archWall(f.skin, [k.x0 + w / 2, iz0], [k.x0 + w / 2, iz1], -1, 0, k, w);
  archWall(f.skin, [k.x1 - w / 2, iz1], [k.x1 - w / 2, iz0], 1, 0, k, w);
  for (const x of [k.x0, ix1]) for (const z of [k.z0, iz1]) {
    f.skin.band(outward(oblong({ x0: x, x1: x + w, z0: z, z1: z + w })), 0, k.eaves, 12, 8, { closed: true });
    block(f.stone, O, x - 0.12, x + w + 0.12, 0, 1.1, z - 0.12, z + w + 0.12);
    block(f.stone, O, x - 0.08, x + w + 0.08, k.spring - 0.1, k.spring + 0.12, z - 0.08, z + w + 0.08);
    b.collider(X(x - 0.12), X(x + w + 0.12), Z(z - 0.12), Z(z + w + 0.12), 0, k.eaves, true);
    // a lantern on the outer faces
    const out = x === k.x0 ? -0.22 : w + 0.22;
    block(f.lamp, O, x + out - 0.11, x + out + 0.11, 2.15, 2.6, z + w / 2 - 0.11, z + w / 2 + 0.11);
    if (z === k.z0) {
      block(f.lamp, O, x + w / 2 - 0.11, x + w / 2 + 0.11, 2.15, 2.6, z - 0.33, z - 0.11);
      glow.point(X(x + w / 2), 2.4, Z(z - 0.3), new THREE.Color(WARM));
    }
  }
  f.under.deck(oblong({ x0: ix0 - 0.05, x1: ix1 + 0.05, z0: iz0 - 0.05, z1: k.z1 }), k.eaves - 0.25, 4, true);
  for (const x of [ix0 + 3, ix1 - 3]) for (const z of [iz0 + 3.5, iz1 - 3.5]) glow.point(X(x), k.eaves - 0.5, Z(z), new THREE.Color(0xffb060));
  // solid over his head: the roof in steps
  for (let i = 0; i < 4; i++) {
    const [d, y] = [((k.x1 - k.x0) / 8) * i, k.eaves + (k.rise * (i + 0.6)) / 4];
    b.collider(X(k.x0 + d), X(k.x1 - d), Z(k.z0), Z(k.z1 - 0.1), i ? y - k.rise / 4 : k.eaves - 0.2, y, false);
  }
}

function* canopies(b: DistrictBuilder, glow: Glow): Generator<string> {
  const f = { skin: new Faces(O), roof: new Faces(O), trim: new Faces(O), under: new Faces(O), pier: new Pile(), stone: new Pile(), lamp: new Pile() };
  canopy(b, glow, CANOPY, f);
  yield 'casino canopy';
  canopy(b, glow, CANOPY_HOTEL, f);
  f.skin.mesh(b, cream(b));
  f.roof.mesh(b, tiles(b));
  f.under.mesh(b, woodCeiling(b), false);
  tint(b, f.trim, 0x5a3c2a);
  tint(b, f.stone, 0xc9b288);
  tint(b, f.lamp, 'urn');
  yield 'hotel canopy';

  // the doors, set back in stone: their leaves are pictures inside the rooms' boxes, gone when the rooms are there (src/gameplay/openings.ts)
  const [leaves, stone] = [new Faces(O), new Pile()];
  for (const d of [DOOR, HOTEL_DOOR]) {
    leaves.quad([d.x + d.half, 0, d.z + 0.16], [d.x - d.half, 0, d.z + 0.16], [d.x - d.half, d.h, d.z + 0.16], [d.x + d.half, d.h, d.z + 0.16]);
    for (const s of [-1, 1]) block(stone, O, d.x + s * (d.half + 0.35) - 0.35, d.x + s * (d.half + 0.35) + 0.35, 0, d.h + 0.1, d.z - 0.16, d.z + 0.04);
    block(stone, O, d.x - d.half - 0.9, d.x + d.half + 0.9, d.h, d.h + 0.55, d.z - 0.22, d.z + 0.02);
  }
  leaves.mesh(b, doorLeaves(b), false);
  tint(b, stone, 0xd3bd94);
  const s = boards(b);
  words(s, O, 'CASINO', [DOOR.x, DOOR.h + 0.14, DOOR.z - 0.25], -1, 0, 0.3, { color: '#7a1c1a', font: SERIF });
  words(s, O, 'LOBBY', [HOTEL_DOOR.x, HOTEL_DOOR.h + 0.14, HOTEL_DOOR.z - 0.25], -1, 0, 0.3, { color: '#7a1c1a', font: SERIF });
  yield 'doors';

  // the names: red neon on the tall block, the round-cornered plate in the casino's gable, script over the hotel's arch
  const N = BLOCKS.name;
  words(s, O, 'TUSCANY', [1146, 11.45, N.z0 - 0.16], -1, 0, 1.2, { color: RED, font: SERIF });
  words(s, O, 'CASINO', [1146, 9.3, N.z0 - 0.16], -1, 0, 1.8, { color: RED, font: SERIF });
  glow.line(new THREE.Vector3(X(1141), 10.6, Z(N.z0 - 0.4)), new THREE.Vector3(X(1151), 10.6, Z(N.z0 - 0.4)), new THREE.Color(0xff3a20));
  const plate = s.cell(330, 170, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f0e2c0';
    g.beginPath();
    g.roundRect(0, 0, w, h, 26);
    g.fill();
    g.fillStyle = '#0f2f8a';
    g.beginPath();
    g.roundRect(8, 8, w - 16, h - 16, 20);
    g.fill();
    type(g, 'CIRCA', w / 2, h * 0.4, w * 0.74, h * 0.42, { font: HEAVY });
    type(g, 'SPORTS', w / 2, h * 0.75, w * 0.6, h * 0.22, { font: SANS, color: '#ffd84a' });
  });
  const cx = (CANOPY.x0 + CANOPY.x1) / 2;
  const pz = CANOPY.z0 - 0.1;
  s.quad(plate, [X(cx + 1.6), 8.05, Z(pz)], [X(cx - 1.6), 8.05, Z(pz)], [X(cx - 1.6), 6.4, Z(pz)], [X(cx + 1.6), 6.4, Z(pz)]);
  words(s, O, 'Tuscany', [(CANOPY_HOTEL.x0 + CANOPY_HOTEL.x1) / 2, 6.35, CANOPY_HOTEL.z0 - 0.12], -1, 0, 1.15, { color: RED, font: SCRIPT });
  words(s, O, 'SUITES & CASINO', [CANOPY_HOTEL.x1 + 0.12, 5.5, 134.6], 0, -1, 0.42, { color: RED, font: SERIF });

  // little round-headed windows under the eaves of the bell tower and of the hotel's block, and the big one in its stone niche
  const small = s.cell(48, 84, archWindow);
  const big = s.cell(120, 210, archWindow);
  const T = BLOCKS.bell;
  for (let i = 0; i < 4; i++) {
    const x = T.x0 + 1.4 + i * 1.4;
    s.quad(small, [X(x + 0.32), 9.05, Z(T.z0 - 0.04)], [X(x - 0.32), 9.05, Z(T.z0 - 0.04)], [X(x - 0.32), 7.95, Z(T.z0 - 0.04)], [X(x + 0.32), 7.95, Z(T.z0 - 0.04)]);
    const z = T.z0 + 1.4 + i * 1.4;
    s.quad(small, [X(T.x1 + 0.04), 9.05, Z(z + 0.32)], [X(T.x1 + 0.04), 9.05, Z(z - 0.32)], [X(T.x1 + 0.04), 7.95, Z(z - 0.32)], [X(T.x1 + 0.04), 7.95, Z(z + 0.32)]);
  }
  const mid = (T.x0 + T.x1) / 2;
  s.quad(big, [X(mid + 1.5), 7.2, Z(T.z0 - 0.05)], [X(mid - 1.5), 7.2, Z(T.z0 - 0.05)], [X(mid - 1.5), 2.2, Z(T.z0 - 0.05)], [X(mid + 1.5), 2.2, Z(T.z0 - 0.05)]);
  for (const x of [1050, 1055, 1060, 1098.6]) s.quad(big, [X(x + 0.75), 4.6, Z(143.74)], [X(x - 0.75), 4.6, Z(143.74)], [X(x - 0.75), 2, Z(143.74)], [X(x + 0.75), 2, Z(143.74)]);
  yield 'names';
  // red awnings over the lobby wing's windows, dark ones along the casino
  const [red, dark] = [new Pile(), new Pile()];
  for (const x of [1050, 1055, 1060, 1098.6]) red.add(new THREE.BoxGeometry(2, 0.06, 1), X(x), 4.75, Z(143.35), 0.6);
  for (const x of [1118, 1124, 1130, 1168.8, 1174, 1179.2]) {
    const z = x > 1160 ? BLOCKS.east.z0 : 172.3;
    dark.add(new THREE.BoxGeometry(2.2, 0.06, 1), X(x), 3.1, Z(z - 0.42), 0.6);
    block(dark, O, x - 0.9, x + 0.9, 0.9, 2.8, z - 0.05, z + 0.02);
  }
  tint(b, red, 0xa01c22);
  tint(b, dark, 0x23252a);
  yield 'awnings';
}

// ---------------------------------------------------------------- the grounds

function* grounds(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paved = new Faces(O);
  // under both canopies and up to the doors; the walk between the fountain and the wall
  paved.deck([[1129, 163.8], [1155, 163.8], [1155, 172.3], [1129, 172.3]], PAVED_Y, 3);
  paved.deck([[1133, 142.6], [1151, 142.6], [1151, 157], [1133, 157]], PAVED_Y, 3);
  paved.deck([[1060, 140], [1085, 140], [1085, 144.1], [1060, 144.1]], PAVED_Y, 3);
  paved.deck([[1062, 124.8], [1083, 124.8], [1083, 133.4], [1062, 133.4]], PAVED_Y, 3);
  paved.deck([[1100.6, 160.4], [1129, 164.6], [1129, 166], [1100.6, 163.4]], PAVED_Y, 3);
  paved.mesh(b, forecourt(b, '#b9a184', '#9a8468'), false);
  beds(b, O, BEDS, '#6b4c36');
  yield 'paving';
  const [hedge, kerb] = [new Pile(), new Pile()];
  for (const [x, z, hx, hz] of HEDGES) {
    block(hedge, O, x - hx, x + hx, 0, 0.8, z - hz, z + hz);
    b.collider(X(x - hx), X(x + hx), Z(z - hz), Z(z + hz), 0, 0.8, false);
    for (let i = 0; i < hx * 3; i++) hedge.add(new THREE.IcosahedronGeometry(0.42, 1), X(x - hx + 0.3 + (i * 2 * (hx - 0.3)) / (hx * 3 - 1)), 0.62, Z(z + Math.sin(i * 2.4) * 0.3));
  }
  // red-painted kerbs, as fire lanes have them
  for (const [x0, x1, z] of [[1133, 1151, 142.5], [1129, 1155, 163.7], [1154, 1178, 144.4]] as const) block(kerb, O, x0, x1, 0, 0.12, z - 0.09, z + 0.09);
  yield 'hedges';

  // the fountain: a low round basin, three dishes of dark bronze one over the other, water off each rim
  const F = FOUNTAIN;
  const [bronze, water, soil, bloom, red] = [new Pile(), new Pile(), new Pile(), new Pile(), new Pile()];
  const [fx, fz] = [X(F.x), Z(F.z)];
  kerb.add(new THREE.TorusGeometry(F.r, 0.13, 6, 40), fx, 0.05, fz, Math.PI / 2);
  soil.add(new THREE.CylinderGeometry(F.r, F.r, 0.14, 40), fx, 0.07, fz);
  soil.mesh(b, forecourt(b, '#4a3a28', '#3a2c1e'), false);
  bronze.add(new THREE.CylinderGeometry(1.9, 2, 0.62, 28, 1, true), fx, 0.31, fz);
  bronze.add(new THREE.TorusGeometry(1.92, 0.12, 8, 30), fx, 0.62, fz, Math.PI / 2);
  water.add(new THREE.CylinderGeometry(1.85, 1.85, 0.04, 28), fx, 0.52, fz);
  for (const [y, r] of [[1.62, 1.12], [2.62, 0.74], [3.42, 0.44]] as const) {
    bronze.add(new THREE.CylinderGeometry(r, r * 0.3, r * 0.34, 24), fx, y, fz);
    bronze.add(new THREE.TorusGeometry(r, 0.05, 6, 26), fx, y + r * 0.17, fz, Math.PI / 2);
    water.add(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.03, 22), fx, y + r * 0.18, fz);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      water.add(new THREE.CylinderGeometry(0.018, 0.03, 0.75, 4), fx + Math.cos(a) * r * 1.04, y - 0.22, fz + Math.sin(a) * r * 1.04);
    }
  }
  for (const [y, h, r0, r1] of [[0.9, 0.9, 0.2, 0.42], [2.05, 0.85, 0.13, 0.26], [3, 0.6, 0.09, 0.17], [3.75, 0.5, 0.03, 0.12]] as const) bronze.add(new THREE.CylinderGeometry(r0, r1, h, 14), fx, y, fz);
  bronze.add(new THREE.SphereGeometry(0.13, 10, 8), fx, 4.05, fz);
  b.collider(fx - 1.9, fx + 1.9, fz - 1.9, fz + 1.9, 0, 0.66, true);
  b.collider(fx - 0.6, fx + 0.6, fz - 0.6, fz + 0.6, 0, 3.6, true);
  // flowers in two rings, red and white, box between them
  for (let i = 0; i < 90; i++) {
    const [a, r] = [i * 2.399, 2.5 + ((i * 13) % 20) * 0.09];
    (i % 3 ? red : bloom).add(new THREE.IcosahedronGeometry(0.14 + (i % 4) * 0.03, 0), fx + Math.cos(a) * r, 0.26, fz + Math.sin(a) * r);
  }
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    hedge.add(new THREE.IcosahedronGeometry(0.36, 1), fx + Math.cos(a) * (F.r - 0.45), 0.28, fz + Math.sin(a) * (F.r - 0.45));
  }
  for (const [x, z] of [[1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]]) glow.point(fx + x, 0.8, fz + z, new THREE.Color(0xffa0a0));
  tint(b, bronze, 0x4a2e22);
  tint(b, water, 'water');
  tint(b, bloom, 0xf4f0e6);
  tint(b, red, 0xb8202c);
  tint(b, hedge, 0x3f6a33);
  tint(b, kerb, 0xa8281f);
  yield 'fountain';

  // the sign on Flamingo Road: white with a black edge and an arched head, on a stone foot; the name, a screen, two of its rooms, the number
  const Q = PYLON;
  const [white, black, foot] = [new Pile(), new Pile(), new Pile()];
  const [w, t] = [5.2, 0.55];
  block(foot, O, Q.x - t - 0.3, Q.x + t + 0.3, 0, 1.6, Q.z - w / 2 - 0.3, Q.z + w / 2 + 0.3);
  const arch = (r: number, y0: number, y1: number, half: number, p: Pile): void => {
    const g = new THREE.Shape();
    g.moveTo(-r, y0);
    g.lineTo(r, y0);
    g.lineTo(r, y1);
    g.absellipse(0, y1, r, r * 0.42, 0, Math.PI, false, 0);
    g.lineTo(-r, y0);
    const e = new THREE.ExtrudeGeometry(g, { depth: half * 2, bevelEnabled: false, curveSegments: 18 });
    e.translate(0, 0, -half);
    p.add(e, X(Q.x), 0, Z(Q.z), 0, Math.PI / 2);
  };
  arch(w / 2, 1.6, 9.4, t, black);
  arch(w / 2 - 0.22, 1.8, 9.36, t + 0.05, white);
  tint(b, foot, 0xc4ad84);
  tint(b, black, 0x1b1a1c);
  tint(b, white, 0xf4efe2);
  b.collider(X(Q.x - t - 0.3), X(Q.x + t + 0.3), Z(Q.z - w / 2 - 0.3), Z(Q.z + w / 2 + 0.3), 0, 10.4, true);
  const s = boards(b);
  const head = s.cell(300, 150, (g, cw, ch, night) => {
    fill(g, night ? '#b3a78c' : '#f4efe2', 0, 0, cw, ch);
    type(g, 'TUSCANY', cw / 2, ch * 0.34, cw * 0.9, ch * 0.42, { font: SERIF, color: '#b81c1c' });
    type(g, 'SUITES & CASINO', cw / 2, ch * 0.72, cw * 0.86, ch * 0.2, { font: SERIF, color: '#2a2420' });
    fill(g, '#b81c1c', cw * 0.08, ch * 0.9, cw * 0.84, 3);
  });
  const rooms = s.cell(300, 100, (g, cw, ch, night) => {
    fill(g, night ? '#b3a78c' : '#f4efe2', 0, 0, cw, ch);
    fill(g, '#17181c', cw * 0.03, ch * 0.08, cw * 0.44, ch * 0.84);
    type(g, 'PUB', cw * 0.25, ch * 0.32, cw * 0.3, ch * 0.34, { font: HEAVY });
    type(g, '365', cw * 0.25, ch * 0.68, cw * 0.36, ch * 0.42, { font: HEAVY, color: '#ffb83a' });
    fill(g, '#5a1a18', cw * 0.53, ch * 0.08, cw * 0.44, ch * 0.84);
    type(g, 'PIAZZA', cw * 0.75, ch * 0.36, cw * 0.38, ch * 0.32, { font: SERIF, color: '#ffe0b0' });
    type(g, 'LOUNGE', cw * 0.75, ch * 0.7, cw * 0.3, ch * 0.2, { font: SANS, color: '#ffe0b0' });
  });
  const number = s.cell(100, 60, (g, cw, ch, night) => {
    fill(g, night ? '#b3a78c' : '#f4efe2', 0, 0, cw, ch);
    type(g, '255', cw / 2, ch / 2, cw * 0.86, ch * 0.86, { font: SERIF, color: '#2a2420' });
  });
  for (const f of [1, -1]) {
    const x = X(Q.x + f * (t + 0.08));
    const plate = (c: typeof head, half: number, y1: number, y0: number): void => s.quad(c, [x, y1, Z(Q.z + f * half)], [x, y1, Z(Q.z - f * half)], [x, y0, Z(Q.z - f * half)], [x, y0, Z(Q.z + f * half)]);
    plate(head, 2.2, 9.6, 7.5);
    plate(rooms, 2.2, 4.2, 2.75);
    plate(number, 0.6, 2.65, 1.95);
  }
  const screen = led(b, { w: 4.4, h: 2.9, px: 60, hold: 7, pages: [
    { move: 'sparkle', change: 'fade', paint: page('Tuscany Gardens', 'ITALIAN STEAKHOUSE', '#6a1a14', '#ffe9c0', true) },
    { move: 'drift', change: 'wipe', paint: page('PIAZZA LOUNGE', 'LIVE MUSIC  •  NO COVER', '#3a1050', '#ffb0e0') },
    { move: 'rays', change: 'push', paint: page('PUB 365', 'A BEER FOR EVERY DAY', '#5a3a10', '#ffd890') },
    { move: 'still', change: 'blinds', paint: page('FREE PARKING', 'YES, REALLY', '#10406a', '#ffffff') },
  ] });
  screen.face(X(Q.x + t + 0.09), 5.85, Z(Q.z), Math.PI / 2).face(X(Q.x - t - 0.09), 5.85, Z(Q.z), -Math.PI / 2);
  glow.point(X(Q.x + 1.2), 8, Z(Q.z), new THREE.Color(0xffe6c0));
  yield 'sign';

  // the spa's front: its name, its doors shut to all but guests with a towel
  const shut = s.cell(230, 220, shutDoor('GUESTS ONLY', 'CLOSED FOR THE EVENING'));
  s.quad(shut, [X(1058.02), 2.5, Z(279.8)], [X(1058.02), 2.5, Z(277)], [X(1058.02), 0, Z(277)], [X(1058.02), 0, Z(279.8)]);
  words(s, O, 'SPA', [1058.05, 2.9, 278.4], 0, -1, 0.6, { color: '#7a1c1a', font: SERIF });

  const [lx, lz] = [1142, 168.4];
  standers(b, 'tuscany-doors', [{ x: X(lx - 4.4), y: 0, z: Z(lz), yaw: 2.6, pose: 'phone' }, { x: X(lx + 4.8), y: 0, z: Z(lz + 0.6), yaw: -2.2, pose: 'talk' }, { x: X(lx + 5.5), y: 0, z: Z(lz - 0.2), yaw: 0.6, pose: 'free' }, { x: X(1077), y: 0, z: Z(142.6), yaw: 2.9, pose: 'pockets' }]);
  yield* finishBoards(b);
  yield 'boards';
}

function* green(b: DistrictBuilder, blocked: (x: number, z: number, radius: number) => boolean): Generator<string> {
  const F = FOUNTAIN;
  const ring = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    return [CYPRESS, F.x + Math.cos(a) * 3.6, F.z + Math.sin(a) * 3.6, 2.9 + (i % 3) * 0.25];
  });
  const GREEN = Array.from({ length: 30 }, (_, i) => [i < 9 ? 1115 + i * 2.1 : 1155.6 + (i - 9) * 1.95, 169.9 + Math.sin(i * 1.9) * 0.9, 0.8 + ((i * 7) % 5) * 0.1]);
  const low = BEDS.flatMap(([x, z, hx, hz]) => Array.from({ length: Math.round(hx * 0.8) }, (_, i): number[] => [SHRUB, x - hx + 0.8 + (i * 2 * (hx - 0.8)) / Math.max(1, Math.round(hx * 0.8) - 1), z + Math.sin(i * 2.7) * (hz - 0.9), 0.7 + (i % 3) * 0.16]));
  const plan = [...GREEN.map(([x, z, r]) => [SHRUB, x, z, r]), ...FANS.map(([x, z, h]) => [FAN, x, z, h]), ...DATES.map(([x, z, h]) => [DATE, x, z, h]), ...ring, ...low].flat();
  yield* plant(b, plan, O, blocked);
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ways = await lanes();
  return raiseDistrict(await clearing(registry), {
    id: 'hero-tuscany',
    zone: 'The Tuscany',
    origin: ORIGIN,
    site: { x0: 1034, x1: 1206, z0: 79, z1: 290 },
    seenFrom: 330,
    near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 60000, geometryMB: 3.4, canvasMB: 26 },
    pieces: [walls, roofs, canopies, grounds, (b) => green(b, (x, z, r) => ways.blocks(x, z, r))],
  });
}
