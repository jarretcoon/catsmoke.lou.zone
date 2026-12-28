// Four towers of the middle Strip, a district each, after photographs: the Jockey Club's two houses beside the Bellagio's lake, Hilton's club with its brown
// towers behind the Flamingo, Park Towers with their bows of green glass round a fountain, and the pink granite of the Wells Fargo Tower. Numbers: midTowersPlan.ts.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { falls } from '../world/gardenKit.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { BLOCK_FONT, SANS_FONT, SLAB_FONT, words } from './boneyardKit.ts';
import { raised, shade } from './civicKit.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import type { Flats } from './flatsKit.ts';
import { Frame, Kit, arc, box, grown, hangCell, local, lowWall, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { HGV, JOCKEY, PARK, WELLS, stepped } from './midTowersPlan.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, FAN, HEDGE, LEAF, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise, curtain, glazed, shine } from './towerGlass.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
/** The wall between two corners of an outline: a frame at its middle that looks out of it, and its length. */
function side(ring: readonly P2[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}
const moved = (walls: Flats['walls'], o: { x: number; z: number }): Flats['walls'] => walls.map(([p, s]) => [local([p], o)[0], s]);
function counter(b: DistrictBuilder, F: Frame, v: number, name: string, person: P2): void {
  const sells = mallStore(/Front Desk/.test(name) ? 'front' : 'lobby', name);
  const [x, z] = F.g(0, v);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(x, 0, z), radius: 2.4, label: name });
  const [px, pz] = F.g(...person);
  standers(b, b.def.id, [{ x: px, y: 0, z: pz, yaw: F.yaw, pose: 'talk' }]);
}
/** `n` glass doors in a row, a lit lobby behind them after dark. */
const doors = (n: number, frame: string, day = '#2c3c42'): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#e9c28a' : day, 0, 0, w, h);
  if (dark) for (let i = 0; i < 6; i++) fill(g, '#fff4d8', w * (0.07 + i * 0.16), h * 0.1, w * 0.05, h * 0.05);
  fill(g, dark ? '#8c6238' : '#1a2226', 0, h * 0.74, w, h * 0.26);
  for (let i = 0; i <= n; i++) fill(g, frame, (w * i) / n - 4, 0, 8, h);
  for (const y of [0.004, 0.28, 0.98]) fill(g, frame, 0, h * y - 2, w, 8);
  for (let i = 0; i < n; i++) fill(g, '#dcdcd6', (w * (i + (i % 2 ? 0.14 : 0.8))) / n, h * 0.56, 6, h * 0.18);
};

// ---- the Jockey Club

function* jockey(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, J] = [JOCKEY.origin, JOCKEY];
  const paint = { wall: '#c6b5a5', glass: [92, 110, 132] as [number, number, number], frame: '#3b3a3c' };
  const bare = { pier: J.wall, slab: J.wall, rail: J.wall, deep: 1, floor: J.floor, paint };
  const top = J.foot + J.floors * J.floor; // (the last floor is a strip of glass)
  const [glass, plain] = [new Faces(), new Faces()];
  for (const h of [0, 1]) {
    const ring = local(J.houses[h], O);
    plain.prism(ring, 0, J.foot, shade(J.wall, 0.86));
    yield* flats(glass, plain, { ...bare, foot: J.foot, top: top - J.floor, walls: moved(J.walls[h], O) });
    yield* flats(glass, plain, { ...bare, foot: top - J.floor, top, walls: moved(J.strips[h], O) });
    // a ledge at every floor
    for (let f = 0; f <= J.floors; f++) belt(plain, ring, J.foot + f * J.floor - 0.16, J.foot + f * J.floor + 0.16, 0.36, 0xdccfc0);
    belt(plain, ring, top, top + 1.1, 0.36, J.wall);
    footprintColliders(b, ring, 0, top);
    roof(b, clockwise(ring), top + 0.2, std(b, { color: 0xb9b2a6, roughness: 0.95 }));
    yield 'jockey floors';
    // the floor on the roof: white, blue panes, posts that carry an orange eave
    const t = J.tops[h];
    const [x0, x1, z0, z1] = [t.x0 - O.x, t.x1 - O.x, t.z0 - O.z, t.z1 - O.z];
    const box4: P2[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    plain.prism(box4, top, top + 3.5, 0xe4e0dc);
    belt(plain, grown(box4, 1.4), top + 3.5, top + 4.1, 0.05, 0xc98650, 0xa66a3c);
    plain.flat(grown(box4, 1.4), top + 4.1, true, 0xcfc8bc);
    for (let i = 0; i < 4; i++) {
      const [F, l] = side(box4, i);
      const n = Math.round(l / 5.4);
      for (let j = 0; j <= n; j++) box(plain, F, -l / 2 + (l * j) / n - 0.2, -l / 2 + (l * j) / n + 0.2, top, top + 3.6, 0.9, 1.3, 0xe9e5e0, false);
      for (let j = 0; j < n; j++) { const u = -l / 2 + (l * (j + 0.5)) / n; glass.quad(F.p(u - 1.7, top + 1.1, 0.04), F.p(u + 1.7, top + 1.1, 0.04), F.p(u + 1.7, top + 2.7, 0.04), F.p(u - 1.7, top + 2.7, 0.04), 0x9cc0ff, j * 8, j * 8 + 2, 0, 0.6); }
    }
    // its name on a piece of parapet over the middle of the long wall, lit green
    const [N] = side(ring, J.named[h]);
    box(k.plain, N, -13, 13, top - 0.2, top + 5, -0.5, 0.42, 0xb9a898);
    raised(k, N, words('JOCKEY CLUB', SLAB_FONT, 21, 2.7), 0, top + 2.7, 0.43, 0.25, 0xa8ecc4, 0x5f8a72);
    yield 'jockey roof';
  }
  // the low house between the drive and the towers, with the doors in its corner
  const low = local(J.lobby, O);
  plain.prism(low, 0, J.lobbyTop, 0xc8b7a6, false, 0xb9b0a3);
  belt(plain, low, J.lobbyTop - 0.7, J.lobbyTop + 0.3, 0.25, 0xe2d6c8);
  belt(plain, low, 0, 0.9, 0.08, 0x8f7f72);
  footprintColliders(b, low, 0, J.lobbyTop);
  for (const i of [0, 2]) { const [F, l] = side(low, i); for (let u = -l / 2 + 2.6; u < l / 2 - 2; u += 5.2) { const [wx, wz] = F.g(u, 0); if (i === 0 && Math.hypot(wx - (J.door.x - O.x), wz - (J.door.z - O.z)) < 8) continue; box(plain, F, u - 1.5, u + 1.5, 1.5, 4.6, 0, 0.1, 0xe2d6c8, false); glass.quad(F.p(u - 1.35, 1.65, 0.11), F.p(u + 1.35, 1.65, 0.11), F.p(u + 1.35, 4.45, 0.11), F.p(u - 1.35, 4.45, 0.11), 0xffffff, Math.round(u) * 8, Math.round(u) * 8 + 2, 0, 1); } }
  glass.mesh(b, flatsPaint(b, { ...bare, foot: J.foot, top, walls: [] }));
  plain.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.12));
  const D = new Frame(J.door.x - O.x, J.door.z - O.z, Math.PI);
  hangCell(k.art, k.art.cell(360, 170, doors(6, '#d8cfc2')), D, 0, 0, 7.6, 3.5, 0.12);
  box(k.plain, D, -5.4, 5.4, 4.7, 5.5, 0, 4.4, 0x2f5a45);
  box(k.lamp, D, -5, 5, 4.62, 4.7, 0.4, 4, 0xffecc2, false);
  raised(k, D, words('JOCKEY CLUB', SLAB_FONT, 7.4, 0.62), 0, 5.12, 4.42, 0.06, 0xf4ecd8, 0xb9a87c);
  for (const u of [-5, 5]) { box(k.plain, D, u - 0.2, u + 0.2, 0, 4.7, 3.9, 4.3, 0xe2d6c8); solid(b, D, u - 0.25, u + 0.25, 3.85, 4.35, 0, 4.7); }
  counter(b, D, 1.6, 'Jockey Club Front Desk', [2.8, 0.9]);
  b.light(0xffe0b0, 9, 14, ...D.p(0, 4, 3), 0);
  yield 'jockey lobby';
  yield* plant(b, [FAN, -254, 503.6, 9, FAN, -250, 505.8, 10, LEAF, -226, 504.6, 4.4, HEDGE, -231, 507.4, 1, HEDGE, -249, 507, 1], O, blocked);
  yield* k.finish();
}

// ---- Hilton's club at the Flamingo

function* hgv(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, H] = [HGV.origin, HGV];
  const o: Flats = { ...H.flats, walls: moved(H.flats.walls, O) };
  const ring = o.walls.map(([p]) => p);
  const [glass, plain] = [new Faces(), new Faces()];
  yield* flats(glass, plain, o, undefined, (i) => H.hues[i]);
  // brown at its foot, tall panes in white frames there; a white edge along the roof
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    const white = H.hues[i] === 0xf2eeea;
    box(plain, F, -l / 2, l / 2, 0, o.foot, -0.2, 0.3, white ? 0xe9e4de : H.brown);
    box(plain, F, -l / 2 - 0.1, l / 2 + 0.1, o.top - 0.2, o.top + 1, -0.3, 0.42, white ? 0xffffff : 0xe6e0da);
    if (l > 8 && i !== 9) for (let u = -l / 2 + 2.4; u < l / 2 - 1.6; u += 4.3) { box(plain, F, u - 1, u + 1, 0.7, 4.7, 0.3, 0.36, 0xf4f2ec, false); glass.quad(F.p(u - 0.88, 0.8, 0.37), F.p(u + 0.88, 0.8, 0.37), F.p(u + 0.88, 4.6, 0.37), F.p(u - 0.88, 4.6, 0.37), 0xffffff, Math.round(u) * 8, Math.round(u) * 8 + 2, 0, 1.3); }
  }
  plain.prism(ring, 0, o.foot, H.brown);
  footprintColliders(b, ring, 0, o.top);
  roof(b, clockwise(ring), o.top + 0.3, std(b, { color: 0xc2bdb4, roughness: 0.95 }));
  yield 'hgv walls';
  // the two brown towers over the roof with their grids of small vents, white caps, pipes and lift houses behind
  const grid = k.art.cell(220, 130, (g, w, h) => { fill(g, '#5a3a36', 0, 0, w, h); for (let c = 0; c < 3; c++) for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) fill(g, '#efe9e2', w * (0.1 + c * 0.31 + i * 0.1), h * (0.08 + j * 0.23), w * 0.075, h * 0.17); });
  for (const t of H.towers) {
    const [zc, d] = [(t.z0 + t.z1) / 2 - O.z, t.z1 - t.z0];
    const x1 = 342.98 - O.x;
    plain.box(x1 - 6, (o.top + H.towerTop) / 2, zc, 12, H.towerTop - o.top, d + 0.5, 0, H.brown);
    plain.box(x1 - 6, H.towerTop + 0.3, zc, 12.5, 0.6, d + 1, 0, 0xe6e0da);
    hangCell(k.art, grid, new Frame(x1, zc, Math.PI / 2), 0, H.towerTop - 4.6, 6.4, 3.8, 0.05);
  }
  for (const z of [-243, -226, -165, -143]) plain.box(333.4 - O.x, o.top + 1.6, z - O.z, 5, 3, 5.6, 0, 0xd7d0c8);
  for (const z of [-198.6, -194.6]) k.metal.post(334 - O.x, z - O.z, 0.35, o.top, H.towerTop + 4.2, 0xc7c9c9, 10);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.88, vertexColors: true }, 0.12));
  yield 'hgv towers';
  // the porch over the drive: white posts with dark rings, a deep white edge with the name
  const p = H.porch;
  const [cx, cz] = [(p.x0 + p.x1) / 2 - O.x, (p.z0 + p.z1) / 2 - O.z];
  k.plain.box(cx, (p.y0 + p.y1) / 2, cz, p.x1 - p.x0, p.y1 - p.y0, p.z1 - p.z0, 0, 0xf3f0ea);
  k.plain.box(cx, p.y1 + 0.15, cz, p.x1 - p.x0 + 0.5, 0.3, p.z1 - p.z0 + 0.5, 0, 0x9c8a7c);
  for (const [x, z] of [[351.9, -202.3], [351.9, -196.7], [351.9, -191.1], [343, -202.3], [343, -191.1]] as const) {
    if (blocked(x, z, 0.4)) continue;
    k.plain.box(x - O.x, 2.5, z - O.z, 0.9, 5, 0.9, 0, 0xf3f0ea);
    for (const y of [0.9, 3.7, 4.1, 4.5]) k.plain.box(x - O.x, y, z - O.z, 1, 0.16, 1, 0, 0x5a3a36);
    b.collider(x - O.x - 0.5, x - O.x + 0.5, z - O.z - 0.5, z - O.z + 0.5, 0, 5, false);
  }
  const E = new Frame(p.x1 - O.x, cz, Math.PI / 2);
  raised(k, E, words('Hilton Grand Vacations Club', SANS_FONT, 9.6, 0.62), 0, 5.95, 0.02, 0.06, 0x3c4a66, 0x2a3448, k.plain);
  for (const u of [-3, 0, 3]) box(k.lamp, new Frame(345.4 - O.x, cz, Math.PI / 2), u - 0.5, u + 0.5, 4.92, 5, -0.5, 0.5, 0xffeccc, false);
  const D = new Frame(H.door.x - O.x, H.door.z - O.z, Math.PI / 2);
  hangCell(k.art, k.art.cell(400, 190, doors(7, '#e8e4dc')), D, 0, 0, 9.4, 4.3, 0.42);
  counter(b, D, 2.4, 'Hilton Club Flamingo Front Desk', [3, 1.6]);
  b.light(0xffe6c0, 11, 16, ...D.p(0, 4.2, 5), 0);
  yield 'hgv porch';
  const green: number[] = [];
  for (let z = -258; z < -216; z += 5.2) green.push(FAN, 345.2, z, 9 + ((z * 7) % 3));
  for (let z = -178; z < -138; z += 5.2) green.push((z | 0) % 2 ? FAN : DATE, 346, z, 8.6 + ((z * 5) % 2));
  for (const z of [-254, -244, -236, -224, -172, -160, -150, -142]) green.push(HEDGE, 342.4, z, 1.1);
  yield* plant(b, green, O, blocked);
  yield* k.finish();
}

// ---- Park Towers

function* parkTower(b: DistrictBuilder, n: 0 | 1): Generator<string> {
  const [O, t] = [PARK.origin, PARK.towers[n]];
  const o: Flats = { ...t.flats, walls: moved(t.flats.walls, O) };
  const ring = o.walls.map(([p]) => p);
  const [glass, plain] = [new Faces(), new Faces()];
  const STONE = 0xd3c5af;
  plain.prism(ring, 0, o.foot, 0xc4b59d);
  for (const y of [1.5, 3, 4.5]) belt(plain, ring, y, y + 0.06, 0.03, 0xa99b85);
  belt(plain, ring, o.foot - 0.7, o.foot, 0.5, 0xe2d6c2);
  for (let i = 0; i < ring.length; i++) { const [F, l] = side(ring, i); if (l > 3.4) for (let u = -l / 2 + 1.7; u < l / 2 - 1.2; u += 3.4) { box(plain, F, u - 0.95, u + 0.95, 0.7, 4.7, 0, 0.12, 0xe2d6c2, false); glass.quad(F.p(u - 0.8, 0.85, 0.13), F.p(u + 0.8, 0.85, 0.13), F.p(u + 0.8, 4.55, 0.13), F.p(u - 0.8, 4.55, 0.13), 0xffffff, Math.round(u) * 8, Math.round(u) * 8 + 2, 0, 1.2); } }
  if (n === 1) { // the drive that ends at this wall goes in under it
    const [F] = side(ring, 2);
    const art = Kit.of(b, 'block'); // (the court's piece, the last, finishes it)
    hangCell(art.art, art.art.cell(220, 150, (g, w, h, dark) => { fill(g, dark ? '#e8d9b0' : '#8f8d86', 0, 0, w, h); for (let i = 0; i < 9; i++) fill(g, dark ? '#b9a878' : '#6f6d67', 0, (h * i) / 9, w, 2); fill(g, '#2c3a36', 0, 0, w, h * 0.17); type(g, 'RESIDENTS', w / 2, h * 0.09, w * 0.6, h * 0.12, { color: '#ffffff' }); }), F, 0.4, 0, 4.8, 3.3, 0.14);
  }
  yield 'park foot';
  yield* flats(glass, plain, o);
  for (const f of [3, 16]) belt(plain, ring, o.foot + f * o.floor - 0.3, o.foot + f * o.floor + 0.15, 0.5, 0xe2d6c2);
  belt(plain, ring, o.top - 0.4, o.top + 1.3, 0.45, 0xe2d6c2);
  footprintColliders(b, ring, 0, o.top);
  roof(b, clockwise(ring), o.top + 0.3, std(b, { color: 0xbcb3a3, roughness: 0.95 }));
  yield 'park walls';
  // round tops over the bows, the higher block in the middle with a low dome at each end
  for (const w of t.bows) {
    const [x, z] = [w.x - O.x, w.z - O.z];
    plain.post(x, z, w.r - 0.3, o.top, o.top + 3.2, STONE, 28);
    plain.post(x, z, w.r + 0.1, o.top + 3.2, o.top + 3.8, 0xe2d6c2, 28);
    plain.post(x, z, w.r - 0.6, o.top + 3.8, o.top + 5, 0x6b5f55, 28, w.r * 0.3);
  }
  const c = t.core;
  const [x, z] = [c.x - O.x, c.z - O.z];
  plain.box(x, o.top + 4, z, c.w, 8, c.d, 0, STONE);
  plain.box(x, o.top + 8.2, z, c.w + 0.9, 0.7, c.d + 0.9, 0, 0xe2d6c2);
  plain.box(x, o.top + 9.6, z, c.w * 0.55, 2.2, c.d * 0.55, 0, STONE);
  const long = c.w > c.d;
  for (const s of [-1, 1]) { const [dx, dz] = long ? [(s * c.w) / 2, 0] : [0, (s * c.d) / 2]; plain.post(x + dx, z + dz, 3.1, o.top, o.top + 5.6, STONE, 20); for (let j = 0; j < 4; j++) { const [e0, e1] = [(j * Math.PI) / 8, ((j + 1) * Math.PI) / 8]; plain.post(x + dx, z + dz, 3.2 * Math.cos(e0), o.top + 5.6 + 1.7 * Math.sin(e0), o.top + 5.6 + 1.7 * Math.sin(e1), 0x5d534b, 20, Math.max(0.05, 3.2 * Math.cos(e1))); } }
  const red = new Faces();
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) red.box(x + (u * c.w) / 2, o.top + 8.8, z + (v * c.d) / 2, 0.35, 0.5, 0.35, 0, 0xff3a2a);
  const beacon = std(b, { color: 0x551410, roughness: 0.6, emissive: 0xff3220, emissiveIntensity: 0 });
  b.nightGlow(beacon, 0.1, 1);
  red.mesh(b, beacon, false);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.88, vertexColors: true }, 0.16));
  yield 'park roof';
}
function* parkCourt(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, P] = [PARK.origin, PARK];
  const [L, R] = [local([[P.lobby.x, P.lobby.z]], O)[0], P.lobby.r];
  const STONE = 0xd3c5af;
  // the round lobby: stone below, a band of lit panes, a dark roof that climbs to a lantern
  const drum = arc(...L, R, R, 0, Math.PI * 2, 36).slice(0, 36);
  k.plain.prism(drum, 0, 5, STONE);
  belt(k.plain, drum, 4.7, 5.3, 0.4, 0xe2d6c2);
  footprintColliders(b, drum, 0, 7.4);
  const pane = k.art.cell(256, 80, (g, w, h, dark) => { fill(g, dark ? '#f2c677' : '#46605c', 0, 0, w, h); for (let i = 0; i <= 6; i++) fill(g, '#d9cdb9', (w * i) / 6 - 3, 0, 6, h); fill(g, '#d9cdb9', 0, h * 0.48, w, 4); });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; hangCell(k.art, pane, new Frame(L[0] + Math.sin(a) * (R - 0.55), L[1] + Math.cos(a) * (R - 0.55), a), 0, 5.3, 3.62, 1.9, 0); }
  k.plain.post(...L, R + 1.1, 7.2, 7.7, 0xe2d6c2, 36);
  k.plain.post(...L, R + 0.9, 7.7, 9.6, 0x51493f, 36, 3);
  k.plain.post(...L, 2.9, 9.6, 10.6, 0x6b6257, 24, 2.7);
  const q = P.link;
  k.plain.box((q.x0 + q.x1) / 2 - O.x, 2.6, (q.z0 + q.z1) / 2 - O.z, q.x1 - q.x0, 5.2, q.z1 - q.z0, 0, STONE);
  b.collider(q.x0 - O.x, q.x1 - O.x, q.z0 - O.z, q.z1 - O.z, 0, 5.2, true);
  yield 'park lobby';
  // the doors, toward the fountain, under a fan of glass on white ribs
  const [rx, rz] = [P.round.x - O.x, P.round.z - O.z];
  const yaw = Math.atan2(rx - L[0], rz - L[1]);
  const D = new Frame(L[0] + Math.sin(yaw) * R, L[1] + Math.cos(yaw) * R, yaw);
  hangCell(k.art, k.art.cell(320, 200, doors(5, '#e6dccb')), D, 0, 0, 6.6, 4, 0.12);
  const fan = new Faces();
  const spoke = (a: number, r: number, y: number): P3 => D.p(Math.sin(a) * r, y, Math.cos(a) * r - 1.4);
  for (let i = 0; i < 12; i++) {
    const [a0, a1] = [-1.15 + (i * 2.3) / 12, -1.15 + ((i + 1) * 2.3) / 12];
    for (const [r0, r1, y0, y1] of [[2, 5.4, 4.9, 5.4], [5.4, 9.2, 5.4, 6.2]] as const) { fan.quad(spoke(a0, r1, y1), spoke(a1, r1, y1), spoke(a1, r0, y0), spoke(a0, r0, y0), 0xffffff, i, i + 1, 0, 1); fan.quad(spoke(a1, r1, y1 - 0.02), spoke(a0, r1, y1 - 0.02), spoke(a0, r0, y0 - 0.02), spoke(a1, r0, y0 - 0.02), 0xffffff, i, i + 1, 0, 1); }
    k.metal.bar(spoke(a0, 1.8, 4.86), spoke(a0, 9.4, 6.2), 0.16, 0xf0ece2);
    for (const r of [5.4, 9.2]) k.metal.bar(spoke(a0, r, r > 6 ? 6.2 : 5.4), spoke(a1, r, r > 6 ? 6.2 : 5.4), 0.14, 0xf0ece2);
  }
  fan.mesh(b, std(b, { color: 0xbfe0da, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.42, depthWrite: false, vertexColors: true }), false);
  for (const a of [-0.95, 0.95]) { const [x, , z] = spoke(a, 5.4, 0); k.plain.post(x, z, 0.34, 0, 5.3, 0xe6dccb, 14); b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 5.3, false); }
  counter(b, D, 1.6, 'Park Towers Concierge', [2.7, 0.9]);
  b.light(0xffd9a0, 12, 18, ...D.p(0, 4.4, 4), 0);
  yield 'park canopy';
  // the fountain in the roundabout: steps of water round a ribbed drum with a dark cap
  const r = P.round.r;
  lowWall(b, k.plain, arc(rx, rz, r + 0.3, r + 0.3, 0, Math.PI * 2, 32), 0.45, () => 0.55, 0xe2d6c2);
  const spill: Parameters<typeof falls>[1][number][] = [];
  const STEPS = 5;
  for (let i = 0; i < STEPS; i++) {
    const [rr, y] = [r - 0.7 - i * 0.62, 0.45 + i * 0.4];
    k.plain.post(rx, rz, rr, 0.1, y, i % 2 ? 0xd3e6ea : 0xc4dce2, 36);
    for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; spill.push({ x: rx + Math.sin(a) * (rr + 0.02), z: rz + Math.cos(a) * (rr + 0.02), y0: y - 0.42, y1: y + 0.02, w: (2 * Math.PI * rr) / 14, yaw: a, out: 0.12 }); }
  }
  falls(b, spill);
  k.plain.post(rx, rz, 1.35, 2, 6.4, 0xd9ccb4, 24);
  for (let j = 0; j < 16; j++) { const a = (j / 16) * Math.PI * 2; k.plain.post(rx + Math.sin(a) * 1.42, rz + Math.cos(a) * 1.42, 0.14, 2, 6.1, 0xefe5d2, 6); }
  k.plain.post(rx, rz, 1.75, 6.1, 6.6, 0xe9dec9, 24);
  k.plain.post(rx, rz, 1.65, 6.6, 7.2, 0x4d463d, 24, 0.5);
  b.collider(rx - 3, rx + 3, rz - 3, rz + 3, 0, 2, false);
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; k.lamp.box(rx + Math.sin(a) * (r - 0.35), 0.24, rz + Math.cos(a) * (r - 0.35), 0.3, 0.1, 0.3, a, 0xe4fbff); }
  b.light(0xc4ecff, 9, 14, rx, 2.6, rz + 3, 0);
  yield 'park fountain';
  const green: number[] = [];
  for (const [x, z] of [[1216, -161.6], [1219, -160], [1213.4, -148.6], [1210, -152.4], [1208, -148]]) green.push(DATE, x, z, 6.6);
  for (const [x, z] of [[1183, -150], [1183, -100], [1240, -158.6], [1252, -161.6], [1262, -162], [1220, -111], [1224, -108], [1183, -120], [1183, -135]]) green.push(FAN, x, z, 9.4);
  for (const [x, z] of [[1219.4, -160.6], [1212.4, -146.6]]) green.push(HEDGE, x, z, 1);
  yield* plant(b, green, O, blocked);
  yield* k.finish();
}

// ---- the Wells Fargo Tower

const granite = (b: DistrictBuilder): THREE.Material => curtain(b, {
  day: { cols: 6, rows: 4, w: 512, h: 384, paint(g, pw, ph) {
    fill(g, '#b48f7e', 0, 0, 512, 384);
    for (let i = 0; i < 1400; i++) { g.globalAlpha = 0.18; fill(g, b.rand() < 0.5 ? '#8d6a5c' : '#d6b6a6', b.rand() * 512, b.rand() * 384, 2.4, 2.4); } g.globalAlpha = 1;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const v = Math.round(b.rand() * 26); fill(g, '#8a6759', i * pw + pw * 0.18, j * ph + ph * 0.15, pw * 0.64, ph * 0.66); fill(g, `rgb(${44 + v},${66 + v},${104 + v})`, i * pw + pw * 0.21, j * ph + ph * 0.18, pw * 0.58, ph * 0.6); fill(g, '#2a3a54', i * pw + pw * 0.49, j * ph + ph * 0.18, 2, ph * 0.6); }
    for (let i = 0; i <= 6; i++) { g.globalAlpha = 0.4; fill(g, '#7b5d50', i * pw - 1, 0, 2, 384); } for (let j = 0; j <= 4; j++) fill(g, '#7b5d50', 0, j * ph - 1, 512, 2); g.globalAlpha = 1;
  } },
  surface: { cols: 6, rows: 4, w: 512, h: 384, paint(g, pw, ph) { fill(g, shine(0.75, 0.05), 0, 0, 512, 384); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) fill(g, shine(0.12, 0.9), i * pw + pw * 0.21, j * ph + ph * 0.18, pw * 0.58, ph * 0.6); } },
  night: { cols: 24, rows: 16, w: 1024, h: 768, paint(g, pw, ph) { fill(g, '#050403', 0, 0, 1024, 768); for (let j = 0; j < 16; j++) for (let i = 0; i < 24; i++) if (b.rand() < 0.3) { g.globalAlpha = 0.4 + b.rand() * 0.6; fill(g, b.rand() < 0.7 ? '#ffe9bf' : '#e6f0ff', i * pw + pw * 0.21, j * ph + ph * 0.18, pw * 0.58, ph * 0.6); g.globalAlpha = 1; } } },
  rough: 0.7, metal: 0.75, lean: 0.008, sky: [1, 0.4], foot: { color: 0x5a4234, y: 0, reach: 12 }, lamp: 1,
});
const ribs = (b: DistrictBuilder): THREE.Material => curtain(b, {
  day: { cols: 4, rows: 8, w: 256, h: 512, paint(g, pw, ph) { for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const v = Math.round(b.rand() * 14) + (j % 2 ? 0 : 12); fill(g, `rgb(${26 + v},${44 + v},${86 + v})`, i * pw, j * ph, pw, ph); } for (let j = 0; j <= 8; j++) fill(g, '#16213c', 0, j * ph - 1, 256, 2.5); for (let i = 0; i <= 4; i++) fill(g, '#16213c', i * pw - 1, 0, 2.5, 512); } },
  surface: { cols: 4, rows: 8, w: 64, h: 128, paint(g) { fill(g, shine(0.12, 0.9), 0, 0, 64, 128); } },
  night: { cols: 16, rows: 32, w: 256, h: 512, paint(g, pw, ph) { fill(g, '#02040a', 0, 0, 256, 512); for (let j = 0; j < 32; j += 2) for (let i = 0; i < 16; i++) if (b.rand() < 0.16) { g.globalAlpha = 0.4 + b.rand() * 0.4; fill(g, '#ffe2ac', i * pw + 1, j * ph + 1, pw - 2, ph * 1.4); g.globalAlpha = 1; } } },
  rough: 0.8, metal: 0.85, lean: 0.008, sky: [1.1, 0.5], lamp: 0.9,
});
function* wells(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, W] = [WELLS.origin, WELLS];
  const rock = 0xb48f7e;
  const [stone, blue] = [new Faces(), new Faces()];
  const ring = local(W.ring, O);
  // the foot: taller, darker, glass between granite posts
  k.plain.prism(ring, 0, W.foot, 0x7e6154);
  for (let i = 0; i < 8; i++) {
    const [F, l] = side(ring, i);
    const n = Math.max(1, Math.round(l / 5));
    for (let j = 0; j < n; j++) { const [ua, uc] = [-l / 2 + (l * j) / n + 0.55, -l / 2 + (l * (j + 1)) / n - 0.55]; blue.quad(F.p(ua, 0.3, 0.06), F.p(uc, 0.3, 0.06), F.p(uc, W.foot - 1.3, 0.06), F.p(ua, W.foot - 1.3, 0.06), 0xffffff, j * 3, j * 3 + 3, 0, 4); }
    for (let j = 0; j <= n; j++) box(k.plain, F, Math.max(-l / 2, -l / 2 + (l * j) / n - 0.5), Math.min(l / 2, -l / 2 + (l * j) / n + 0.5), 0, W.foot - 1.2, 0, 0.5, rock);
  }
  belt(k.plain, ring, W.foot - 1.2, W.foot, 0.6, 0xc6a392);
  // three stages: the corners step back near the top, the long sides go all the way up
  let from: number = W.foot;
  for (const [n, s] of W.stages.entries()) {
    const r = local(stepped(s.d), O);
    glazed(stone, r, from, n === 2 ? s.to - 3.95 : s.to, { pane: W.pane, floor: W.floor, base: W.foot });
    if (n < 2) { k.plain.flat(r, s.to, true, 0xa98a7b); belt(k.plain, r, s.to - 0.5, s.to + 0.5, 0.25, 0xc6a392); } else { k.plain.prism(r, s.to - 3.95, s.to, rock, false, 0xa98a7b); belt(k.plain, r, s.to - 0.6, s.to + 0.4, 0.3, 0xc6a392); }
    footprintColliders(b, r, n ? from : 0, s.to);
    from = s.to;
    yield 'wells stage';
  }
  const last = W.stages[2].to;
  k.plain.box(0, last + 1.2, 0, 14, 2.4, 14, Math.PI / 4, 0x9c7f71);
  // four folds of dark blue glass up the middle of each long side
  for (const i of [1, 3, 5, 7]) {
    const [F] = side(ring, i);
    for (let j = 0; j < 4; j++) {
      const u = -4.5 + j * 3;
      const top = last - (j % 3 ? 2.2 : 4.4);
      for (const [ua, va, uc, vc] of [[u - 1.35, 0.05, u, 1.35], [u, 1.35, u + 1.35, 0.05]] as const) blue.quad(F.p(ua, W.foot, va), F.p(uc, W.foot, vc), F.p(uc, top, vc), F.p(ua, top, va), 0xffffff, j * 2 + (ua < u ? 0 : 1), j * 2 + (ua < u ? 1 : 2), 0, (top - W.foot) / 1.975);
      blue.tri(F.p(u - 1.35, top, 0.05), F.p(u, top, 1.35), F.p(u + 1.35, top, 0.05), 0x9fb0d0);
    }
    for (const u of [-6.15, 6.15]) box(k.plain, F, u - 0.3, u + 0.3, W.foot, last - 0.6, 0, 0.7, 0xc6a392);
  }
  yield 'wells ribs';
  // the red square with the yellow name on two of the stepped corners; lamps on the ledges wash the top at night
  const high = local(stepped(W.stages[2].d), O);
  const board = k.art.cell(256, 256, (g, w, h) => { fill(g, '#c5201f', 0, 0, w, h); type(g, 'WELLS', w / 2, h * 0.34, w * 0.82, h * 0.25, { font: 'bold 100px "Rockwell", "Roboto Slab", Georgia, serif', color: '#ffd23f' }); type(g, 'FARGO', w / 2, h * 0.67, w * 0.82, h * 0.25, { font: 'bold 100px "Rockwell", "Roboto Slab", Georgia, serif', color: '#ffd23f' }); });
  for (const i of [0, 4]) { const [F] = side(high, i); box(k.metal, F, -2.9, 2.9, last - 6.6, last - 0.8, 0, 0.3, 0x6b1513); hangCell(k.art, board, F, 0, last - 6.5, 5.6, 5.6, 0.32); }
  for (const s of [0, 1]) { const r = local(stepped(W.stages[s].d), O); for (const i of [0, 2, 4, 6]) { const [F, l] = side(r, i); box(k.lamp, F, -l / 2 + 0.4, l / 2 - 0.4, W.stages[s].to + 0.5, W.stages[s].to + 0.62, -0.5, -0.2, 0xffcf96, false); } }
  stone.mesh(b, granite(b));
  blue.mesh(b, ribs(b));
  const D = new Frame(W.door.x - O.x, W.door.z - O.z, Math.atan2(-0.747, 0.665));
  hangCell(k.art, k.art.cell(300, 220, doors(4, '#c9b27c')), D, 0, 0, 6, 4.6, 0.62);
  box(k.plain, D, -4.4, 4.4, 5, 5.9, 0, 3.2, rock);
  raised(k, D, words('3800', BLOCK_FONT, 2.4, 0.7), 0, 5.45, 3.22, 0.05, 0xf0dca8, 0xa98c54);
  box(k.lamp, D, -3.6, 3.6, 4.92, 5, 0.6, 2.8, 0xffe8c0, false);
  let said = 0;
  const LINES = ['Nice day. Sign in, floor please, and no smoking in the elevator.', 'The vault is on another floor. So is my supervisor. Why do you ask?', 'Eighteen floors of lawyers. You will want one eventually.', 'We do not accept cigarettes as identification.'];
  { const [x, z] = D.g(0, 2.4); b.shopSpots.push({ kind: 'talk', position: b.toWorld(x, 0, z), radius: 2.2, label: 'Tower Security', hint: 'the man at the door', say: () => LINES[said++ % LINES.length] }); const [px, pz] = D.g(2.4, 1.4); standers(b, `${b.def.id}-guard`, [{ x: px, y: 0, z: pz, yaw: D.yaw, pose: 'talk' }]); }
  b.light(0xffe0b0, 9, 14, ...D.p(0, 4.2, 3), 0);
  yield 'wells door';
  const green: number[] = [];
  for (const [x, z] of [[1424, -441], [1431, -432], [1439, -424], [1424, -466], [1434, -476], [1468, -425], [1480, -468], [1470, -479]]) green.push(FAN, x, z, 9);
  for (const [x, z] of [[1428, -436], [1444, -424.6], [1426, -472], [1482, -442], [1474, -474]]) green.push(LEAF, x, z, 5);
  yield* plant(b, green, O, blocked);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.9);
  const ids: string[] = [];
  for (const [t, vertices, pieces] of [
    [JOCKEY, 50000, [(b: DistrictBuilder) => jockey(b, blocked)]],
    [HGV, 50000, [(b: DistrictBuilder) => hgv(b, blocked)]],
    [PARK, 90000, [(b: DistrictBuilder) => parkTower(b, 0), (b: DistrictBuilder) => parkTower(b, 1), (b: DistrictBuilder) => parkCourt(b, blocked)]],
    [WELLS, 30000, [(b: DistrictBuilder) => wells(b, blocked)]],
  ] as const) ids.push(...await raiseDistrict(tidy, { id: t.id, zone: t.zone, origin: t.origin, site: t.site, seenFrom: 1000, paving: null, estimate: { vertices, geometryMB: vertices / 18000, canvasMB: 20 }, pieces }));
  return ids;
}
