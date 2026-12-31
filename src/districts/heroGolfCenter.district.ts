// The Las Vegas Golf Center (`?district=heroGolfCenter`), the Boulevard at Sunset Road across from Town Square: the red and grey clubhouse with its tiled roofs,
// the porch the drive runs under, two decks of forty bays each that look north-east over the range, the net round it, a white car on an island of turf for whoever
// can hit it, and the lamps over the nine short holes. After photographs of 2010 to 2024 and the USGS aerial. The ground and the trees: golf.district.ts.
import * as THREE from 'three';
import { FEE } from '../golfTargets.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { footprintBoxes } from '../world/buildingGen.ts';
import { cartModel, parkVehicles } from '../world/parkedRigs.ts';
import '../world/golfCenterCatalogs.ts';
import { clad, pierced, rail, snug, steps } from './civicKit.ts';
import type { Hole, Steps } from './civicKit.ts';
import { showCars } from './exhibitCars.ts';
import { ARBOURS, CARTS, DECK, DEEP, DOOR, EAVES, FENCE, FLIGHT, FLIGHTS, HOUSE, ISLAND, LAMPS, LAMP_M, NET, NET_TOP, ORIGIN, PANEL, PAVED, PORCH, PORCH_Y, RIDGE, ROAD_SIGN, SITE, WINDOW, WINGS, YARDS } from './golfCenterPlan.ts';
import { happy, mesh, plate, roadSign, stucco, tiles, windows, yards } from './heroGolfCenterArt.ts';
import { Faces as Skin, dress, desertBeds, every, forecourt, outward, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { Frame, box, local, sheetOf, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import { Pile, glowing } from './heroNynyKit.ts';
import { picture } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { shop } from './placeKit.ts';
import { boards, box as crate, doorOf, hang, inset, leaves, look, mansard, round, wall as front } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const [RUST, CONCRETE, BLACK, GREY, MAT] = [0xb4552a, 0xc4bcb0, 0x1c1e20, 0x565a55, 0x2f6a3a];
const FLOOD = new THREE.Color(0xfff2d8);
const LABEL = 'Las Vegas Golf Center';

/** A wing's own frame: `u` along its front from the east, `v` out over the range. */
const frameOf = (w: (typeof WINGS)[number]): { F: Frame; long: number; pitch: number } => {
  const [dx, dz] = [w.to[0] - w.from[0], w.to[1] - w.from[1]];
  const long = Math.hypot(dx, dz);
  return { F: new Frame(X(w.from[0]), Z(w.from[1]), Math.atan2(-dz, dx)), long, pitch: long / w.bays };
};

function* clubhouse(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [plain, glazed, eaves, under, roof, lid, stone, red, panes, trim, lamps] = Array.from({ length: 11 }, () => new Skin(O));
  const sheet = boards(b);
  const ring = outward(HOUSE);
  dress(HOUSE, 0, EAVES, EAVES, (_x, _z, nx, nz) => (nx < -0.9 ? null : nz > 0.9 ? plain : glazed), 6);
  front(plain, HOUSE[0], HOUSE[6], 0, EAVES, 6, EAVES, [DOOR]);
  const out = inset(ring, -0.9);
  under.deck(out, EAVES, 4, true);
  eaves.band(out, EAVES, EAVES + 0.75, 4, 4, { closed: true });
  lid.deck(mansard(roof, out, EAVES + 0.75, RIDGE, 6, 2), RIDGE, 4);
  doorOf(DOOR, panes, trim);
  yield 'house';
  // the porch the drive runs under: four red piers on stone feet, a deep brow, a low tiled roof
  const { under: y0, eaves: y1, top } = PORCH_Y;
  const square = outward(PORCH);
  const brow = inset(square, -0.6);
  under.deck(brow, y0, 4, true);
  eaves.band(brow, y0, y1, 4, 4, { closed: true });
  lid.deck(mansard(roof, brow, y1, top, 6, 2), top, 4);
  const [ex, ez] = [PORCH[1][0] - PORCH[0][0], PORCH[1][1] - PORCH[0][1]];
  const el = Math.hypot(ex, ez);
  for (const [x, z] of inset(square, 1.1)) {
    stone.bar(x, z, ex / el, ez / el, 0.92, 0.92, 0, 0.95, 1.2);
    red.bar(x, z, ex / el, ez / el, 0.78, 0.78, 0.95, y0, 4);
    b.collider(X(x) - 0.85, X(x) + 0.85, Z(z) - 0.85, Z(z) + 0.85, 0, y0, true);
    for (const s of [-0.82, 0.82]) {
      lamps.bar(x + (ex / el) * s, z + (ez / el) * s, ex / el, ez / el, 0.07, 0.11, 2.1, 2.62, 1);
      glow.point(X(x + (ex / el) * s * 1.1), 2.36, Z(z + (ez / el) * s * 1.1), FLOOD);
    }
  }
  const [mx, mz] = [PORCH.reduce((s, p) => s + p[0], 0) / 4, PORCH.reduce((s, p) => s + p[1], 0) / 4];
  for (const [u, v] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) {
    lamps.deck(round(mx + u, mz + v, 0.16, 10), y0 - 0.02, 1, true);
    glow.point(X(mx + u), y0 - 0.1, Z(mz + v), FLOOD);
  }
  yield 'porch';
  // the board with the name, and the bar's window on the patio
  crate(eaves, PANEL.x - 0.5, PANEL.x + 0.6, PANEL.z0, PANEL.z1, PANEL.y0, PANEL.y1);
  crate(red, PANEL.x - 0.42, PANEL.x + 0.6, PANEL.z0 + 0.1, PANEL.z1 - 0.1, 0.95, PANEL.y0);
  crate(stone, PANEL.x - 0.5, PANEL.x + 0.6, PANEL.z0, PANEL.z1, 0, 0.95);
  const wide = PANEL.z1 - PANEL.z0;
  hang(sheet, O, sheet.cell(620, 318, plate), [PANEL.x - 0.52, (PANEL.y0 + PANEL.y1) / 2, (PANEL.z0 + PANEL.z1) / 2], 0, 1, wide - 0.2, PANEL.y1 - PANEL.y0 - 0.2);
  crate(trim, WINDOW.x - 0.1, WINDOW.x + 0.5, WINDOW.z - 2.2, WINDOW.z + 2.2, 0.98, 1.08);
  hang(sheet, O, sheet.cell(420, 210, happy), [WINDOW.x + 0.12, 2.3, WINDOW.z], 0, -1, 4, 2);
  shop(b, O, WINDOW.x + 1.5, WINDOW.z, 'The Tenth Hole', 'happy hour, all hours', 'gc-bar', 'bar');
  shop(b, O, DOOR.x - 1.4, DOOR.z, LABEL, 'balls, visors, very small clubs', 'gc-shop');
  // the sign by the drive, for both ways of the Boulevard
  const S = ROAD_SIGN;
  crate(red, S.x - S.half - 0.4, S.x - S.half, S.z - 0.2, S.z + 0.2, 0, S.y1);
  crate(red, S.x + S.half, S.x + S.half + 0.4, S.z - 0.2, S.z + 0.2, 0, S.y1);
  crate(eaves, S.x - S.half, S.x + S.half, S.z - 0.14, S.z + 0.14, S.y0, S.y1);
  for (const s of [-1, 1]) {
    hang(sheet, O, sheet.cell(420, 262, roadSign), [S.x, (S.y0 + S.y1) / 2, S.z + s * 0.16], s, 0, S.half * 2, S.y1 - S.y0);
    b.collider(X(S.x + s * (S.half + 0.2)) - 0.2, X(S.x + s * (S.half + 0.2)) + 0.2, Z(S.z) - 0.2, Z(S.z) + 0.2, 0, S.y1, true);
  }
  plain.mesh(b, look(b, 'gc wall', 384, 262, stucco, { rough: 0.9, night: 0.4 }));
  glazed.mesh(b, look(b, 'gc windows', 384, 262, windows, { rough: 0.7, night: 0.8 }));
  roof.mesh(b, look(b, 'gc tiles', 256, 256, tiles, { rough: 0.95, night: 0.25 }));
  panes.mesh(b, leaves(b, 'gc doors', '#26282a', '#6a4426'), false);
  tint(b, eaves, GREY);
  tint(b, under, 'soffit');
  tint(b, lid, 0xa08468);
  tint(b, stone, 0x8b8a86);
  tint(b, red, 0xa8221e);
  tint(b, trim, BLACK);
  tint(b, lamps, 'lamp');
  solidRing(b, local(HOUSE, O), 0, RIDGE);
  b.collider(X(PANEL.x - 0.5), X(PANEL.x + 0.6), Z(PANEL.z0), Z(PANEL.z1), 0, PANEL.y1, true);
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: local(brow, O) as [number, number][], h: [] }, 1, 0.8)) b.collider(x0, x1, z0, z1, y0, y1);
  b.building(X(173), Z(5317), 39, 38, '#8a4a3a', LABEL);
  b.zone(LABEL, X(120), X(260), Z(5250), Z(5342));
  yield 'clubhouse';
}

/** The two decks of one wing. */
function* wing(b: DistrictBuilder, glow: Glow, k: number, people: Stander[], c: { plain: Faces; block: Faces; metal: Faces; lamp: Faces; turf: Faces }): Generator<string> {
  const { F, long, pitch } = frameOf(WINGS[k]);
  const [y, low] = [DECK.y, DECK.y - DECK.thick];
  const back = F.turn(long, -DEEP, 2);
  box(c.plain, F, 0, long, low, y, -DEEP, 0, CONCRETE);
  snug(b, F, 0, long, -DEEP, 0, low, y, 0.5);
  yield 'deck';
  // the block wall behind the lower bays, with ways through to the patio
  const gaps = Array.from({ length: k ? 2 : 3 }, (_, i) => (long * (i + 0.5)) / (k ? 2 : 3));
  const holes = (turn: boolean): Hole[] => gaps.map((u) => ({ u: turn ? long - u : u, w: 3.2, y0: 0, y1: 2.5 }));
  pierced(c.block, back, 0, long, 0, low, holes(true), 0, 0xa08070, 0.28, 0x8a6a5a);
  pierced(c.block, F, 0, long, 0, low, holes(false), -DEEP + 0.28, 0xb09080, 0, 0x8a6a5a);
  let from = 0;
  for (const u of [...gaps, long + 1.6]) {
    snug(b, F, from, Math.min(u - 1.6, long), -DEEP, -DEEP + 0.28, 0, low, 0.4, true);
    from = u + 1.6;
  }
  yield 'back wall';
  // rust-red steel: posts, the beam along the lip, a shade over every bay below
  box(c.metal, F, 0, long, low - 0.32, y + 0.02, -0.02, 0.16, RUST);
  const bay = WINGS[k].bays;
  for (let i = 0; i <= bay; i += 2) {
    const u = Math.min(Math.max(i * pitch, 0.2), long - 0.2);
    box(c.metal, F, u - 0.14, u + 0.14, 0, low, -0.34, -0.06, RUST);
    const [px, pz] = F.g(u, -0.2);
    b.collider(px - 0.18, px + 0.18, pz - 0.18, pz + 0.18, 0, low, true);
  }
  for (let i = 0; i < bay; i++) {
    const [a, e] = [i * pitch + 0.1, (i + 1) * pitch - 0.1];
    for (const s of [1, -1]) {
      const [p, q] = s > 0 ? [a, e] : [e, a];
      const t = s > 0 ? 0.32 : -0.32;
      sheetOf(c.metal, F, [p + t, 2.62, 1.5], [q - t, 2.62, 1.5], [q, 2.94, 0.16], [p, 2.94, 0.16], s > 0 ? 0xa04a26 : 0x9a5230);
    }
  }
  yield 'steel';
  // railings: behind the upper deck but where the stairs go down, and at the wings' free ends
  const flights = FLIGHTS.filter((f) => f.wing === k);
  const runs: [number, number, number, number][] = [];
  from = 0;
  for (const u of [...flights.map((f) => f.u), Infinity]) {
    const to = Math.min(u - FLIGHT.w / 2, long);
    if (to - from > 0.3) runs.push([from, -DEEP + 0.06, to, -DEEP + 0.06]);
    from = u + FLIGHT.w / 2;
  }
  const end = k ? 0.06 : long - 0.06;
  runs.push([end, -DEEP + 0.06, end, -0.1]);
  for (const [u0, v0, u1, v1] of runs) {
    const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / 1.8));
    for (let i = 0; i <= n; i++) {
      const [u, v] = [u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n];
      c.metal.bar(F.p(u, y, v), F.p(u, y + 1.05, v), 0.05, 0x26302e);
    }
    for (const h of [0.16, 0.6, 1.05]) c.metal.bar(F.p(u0, y + h, v0), F.p(u1, y + h, v1), h > 1 ? 0.06 : 0.03, 0x26302e);
    snug(b, F, Math.min(u0, u1) - 0.03, Math.max(u0, u1) + 0.03, Math.min(v0, v1) - 0.03, Math.max(v0, v1) + 0.03, y, y + 1.05, 0.3, true);
  }
  for (const f of flights) {
    const S = F.turn(f.u + FLIGHT.w / 2, -DEEP, 2);
    const s: Steps = { u0: 0, u1: FLIGHT.w, v: 0, n: FLIGHT.n, rise: y / FLIGHT.n, run: FLIGHT.run, c: CONCRETE };
    steps(b, c.plain, S, s);
    for (let i = 0; i < s.n - 1; i++) {
      const [v, h] = [i * s.run, y - (i + 1) * s.rise];
      wall(c.plain, S, 0, v, 0, v + s.run, 0, h, 0xb4aca0);
      wall(c.plain, S, s.u1, v + s.run, s.u1, v, 0, h, 0xb4aca0);
    }
    for (const u of [0.06, FLIGHT.w - 0.06]) rail(c.metal, S, u, s, 0x26302e);
    yield 'stairs';
  }
  // the bays
  const sheet = boards(b);
  const cell = sheet.cell(128, 64, mesh);
  for (let i = 0; i < bay; i++) for (const floor of [0, y]) {
    const mid = (i + 0.5) * pitch;
    const h = floor + (floor ? 0 : 0.03);
    box(c.turf, F, mid - 0.8, mid + 0.8, h, h + 0.05, -2.1, -0.5, MAT);
    box(c.metal, F, mid + 0.95, mid + 1.15, h, h + 0.1, -2, -0.7, BLACK);
    // the bucket, and what is in it
    const [bx, bz] = F.g(mid + 1.25, -2.4);
    c.metal.post(bx, bz, 0.13, h, h + 0.27, BLACK, 8, 0.17);
    c.lamp.post(bx, bz, 0.13, h + 0.24, h + 0.3, 0xe8d23a, 7, 0.06);
    const at = (v: number, up: number) => F.p(i * pitch, h + up, v);
    if (i) {
      sheet.quad(cell, at(-3, 1.2), at(-0.5, 1.2), at(-0.5, 0.06), at(-3, 0.06));
      sheet.quad({ ...cell, u0: 1, u1: 0 }, at(-0.5, 1.2), at(-3, 1.2), at(-3, 0.06), at(-0.5, 0.06));
    }
    const n = i * 2 + (floor ? 1 : 0) + k * 7;
    if (n % 5 === 2) {
      const [px, pz] = F.g(mid + 0.35, -1.2);
      people.push({ x: px, y: h, z: pz, yaw: F.yaw + (n % 2 ? 0.5 : -0.4), pose: 'hold' });
      c.metal.bar(F.p(mid + 0.1, h + 0.86, -0.92), F.p(mid - 0.1, h + 0.08, -0.62), 0.02, 0xb9bdc2);
    } else if (i % 4 === 1) b.shopSpots.push({ kind: 'golf', position: b.toWorld(...F.p(mid, h, -1.6)), radius: 4.6, label: LABEL, hint: `a bucket of ten for $${FEE}, a good card pays` });
    if (i % 3 === 0) {
      box(c.metal, F, mid - 0.9, mid + 0.9, h + 0.4, h + 0.46, -5, -4.55, 0x4a3a2c);
      for (const u of [-0.7, 0.7]) box(c.metal, F, mid + u - 0.04, mid + u + 0.04, h, h + 0.4, -4.96, -4.6, BLACK);
      const [sx, sz] = F.g(mid, -4.78);
      b.seat({ kind: 'bench', x: sx, y: h, z: sz, h: 0.46, yaw: F.yaw, furniture: true });
    }
    if (!floor && i % 2) {
      box(c.lamp, F, mid - 0.7, mid + 0.7, low - 0.09, low - 0.01, -2.9, -2.7, 0xfff4dc);
      if (i % 4 === 1) glow.point(...F.p(mid, low - 0.2, -2.8), FLOOD);
    }
    if (i % 6 === 5) yield 'bays';
  }
  // tall lamps behind the upper deck, turned on the range
  for (let u = 7; u < long - 3; u += 14.6) {
    if (flights.some((f) => Math.abs(f.u - u) < FLIGHT.w)) continue;
    const [px, pz] = F.g(u, -DEEP - 0.35);
    c.metal.post(px, pz, 0.13, 0, 11.4, 0x2a2c2e, 8, 0.09);
    b.collider(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 0, 11, true);
    floods(c.metal, c.lamp, glow, F.at(u, -DEEP - 0.35), 11.2, 3);
  }
  yield 'lamps';
}

/** A bar of floodlights on top of a post, turned the way `G` looks. */
function floods(metal: Faces, lamp: Faces, glow: Glow, G: Frame, y: number, n: number): void {
  box(metal, G, -0.5 * n * 0.62, 0.5 * n * 0.62, y, y + 0.09, -0.05, 0.05, 0x2a2c2e);
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 0.62;
    box(metal, G, u - 0.22, u + 0.22, y + 0.12, y + 0.52, -0.12, 0.2, 0x1e2022);
    wall(lamp, G, u - 0.18, 0.21, u + 0.18, 0.21, y + 0.16, y + 0.48, 0xfff4dc);
    glow.point(...G.p(u, y + 0.32, 0.26), FLOOD);
  }
}

function* range(b: DistrictBuilder, glow: Glow): Generator<string> {
  const c = { plain: new Faces(), block: new Faces(), metal: new Faces(), lamp: new Faces(), turf: new Faces() };
  const people: Stander[] = [];
  for (const k of [0, 1]) yield* wing(b, glow, k, people, c);
  // where the wings meet at an angle: the wedge between them
  const [A, E] = [frameOf(WINGS[0]), frameOf(WINGS[1])];
  const wedge = [A.F.g(0, 0), A.F.g(0, -DEEP), E.F.g(E.long, -DEEP)] as [number, number][];
  c.plain.prism(wedge, DECK.y - DECK.thick, DECK.y, CONCRETE, true);
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: wedge, h: [] }, 0.4, 0.3)) b.collider(x0, x1, z0, z1, DECK.y - DECK.thick, DECK.y);
  for (const h of [0.6, 1.05]) c.metal.bar([wedge[1][0], DECK.y + h, wedge[1][1]], [wedge[2][0], DECK.y + h, wedge[2][1]], 0.05, 0x26302e);
  b.collider(Math.min(wedge[1][0], wedge[2][0]), Math.max(wedge[1][0], wedge[2][0]), Math.min(wedge[1][1], wedge[2][1]) - 0.05, Math.max(wedge[1][1], wedge[2][1]) + 0.05, DECK.y, DECK.y + 1.05, true);
  standers(b, 'at the bays', people);
  yield 'golfers';
  // the net round the range on its black poles
  for (const { x, z } of every(NET, 15.2)) {
    c.metal.post(X(x), Z(z), 0.15, 0, NET_TOP + 0.4, BLACK, 7, 0.1);
    b.collider(X(x) - 0.16, X(x) + 0.16, Z(z) - 0.16, Z(z) + 0.16, 0, NET_TOP, true);
  }
  const net = new Skin(O);
  net.band(NET, 0, NET_TOP, 6, 6);
  const knots = picture(b, 128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(16,18,20,0.5)';
    g.lineWidth = 1.2;
    for (let i = 0; i <= 8; i++) {
      g.beginPath();
      g.moveTo(i * 16, 0);
      g.lineTo(i * 16, 128);
      g.moveTo(0, i * 16);
      g.lineTo(128, i * 16);
      g.stroke();
    }
  }, true);
  net.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ map: knots, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })), false);
  for (let i = 1; i < NET.length; i++) {
    const [p, q] = [NET[i - 1], NET[i]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = new Frame(X(p[0]), Z(p[1]), Math.atan2(p[1] - q[1], q[0] - p[0]));
    for (const h of [NET_TOP, NET_TOP / 2]) c.metal.bar(F.p(0, h, 0), F.p(long, h, 0), 0.03, BLACK);
    // (a chain of boxes that share their corners: no gap on the slant)
    const n = Math.max(1, Math.ceil(Math.min(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) / 0.8));
    for (let k = 0; k < n; k++) {
      const [a, e] = [k / n, (k + 1) / n].map((t) => [X(p[0] + (q[0] - p[0]) * t), Z(p[1] + (q[1] - p[1]) * t)]);
      b.collider(Math.min(a[0], e[0]) - 0.05, Math.max(a[0], e[0]) + 0.05, Math.min(a[1], e[1]) - 0.05, Math.max(a[1], e[1]) + 0.05, 0, NET_TOP, true);
    }
  }
  yield 'net';
  // what there is to hit
  const sheet = boards(b);
  const tee: P = [200, 5299];
  const l = Math.hypot(70, 218);
  const [dx, dz] = [70 / l, -218 / l];
  for (const yd of YARDS) {
    const [x, z] = [tee[0] + dx * yd * 0.9144, tee[1] + dz * yd * 0.9144];
    for (const s of [-0.85, 0.85]) c.metal.post(X(x - dz * s), Z(z + dx * s), 0.05, 0, 1.5, 0xf0eee8, 6);
    hang(sheet, O, sheet.cell(150, 96, yards(yd)), [x - dx * 0.06, 1.45, z - dz * 0.06], -dz, dx, 2, 1.28);
    b.collider(X(x) - 0.9, X(x) + 0.9, Z(z) - 0.3, Z(z) + 0.3, 0, 2, true);
  }
  const I = ISLAND;
  const rim = Array.from({ length: 32 }, (_, i): [number, number] => [I.x + I.rx * Math.cos((i * Math.PI) / 16), I.z + I.rz * Math.sin((i * Math.PI) / 16)]);
  const wood = new Skin(O);
  wood.band(outward(rim), 0, 0.32, 1, 1, { closed: true });
  wood.band(outward(rim), 0, 0.32, 1, 1, { closed: true, flip: true });
  tint(b, wood, 0x6a4a30);
  c.turf.flat(rim.map(([x, z]) => [X(x), Z(z)] as const), 0.3, true, 0x4c7a34);
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: local(rim, O) as [number, number][], h: [] }, 0.6, 0.5)) b.collider(x0, x1, z0, z1, 0, 0.3);
  yield 'targets';
  const balls = [new Pile(), new Pile()];
  for (let i = 0, n = 0; i < 1600 && n < 260; i++) {
    const [x, z] = [130 + b.rand() * 220, 5290 - b.rand() ** 1.4 * 240];
    if (!within(FENCE, x, z)) continue;
    balls[n++ % 4 ? 0 : 1].add(new THREE.OctahedronGeometry(0.05), X(x), 0.045, Z(z), 0, b.rand() * 3);
  }
  tint(b, balls[0], 0xe8d43a);
  tint(b, balls[1], 0xf4f4f0);
  // the lamps of the short holes
  for (const [i, [x, z]] of LAMPS.entries()) {
    c.plain.post(X(x), Z(z), 0.3, 0, 0.45, 0xa88a72, 10);
    c.metal.post(X(x), Z(z), 0.11, 0.45, LAMP_M, 0x5a4a3c, 8, 0.08);
    b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, LAMP_M, true);
    floods(c.metal, c.lamp, glow, new Frame(X(x), Z(z), i * 2.4), LAMP_M, 2);
  }
  yield 'lamps';
  clad(b, c.plain, 'panels', 0xffe2bd, 0.08);
  clad(b, c.block, 'bricks', 0xffd9a8, 0.12);
  const paint = (rough: number) => b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }));
  c.metal.mesh(b, paint(0.6));
  c.turf.mesh(b, paint(1), false);
  const lit = glowing(b, 0xffffff, 0xfff0d0, 1);
  lit.vertexColors = true;
  c.lamp.mesh(b, lit, false);
  yield 'range';
  yield* showCars(b, O, [{ kind: 'suv', color: 0xf2f2ee, x: I.x, z: I.z, yaw: 1.35, y: 0.3 }], 220);
}

const within = (r: readonly P[], x: number, z: number): boolean => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};

function* patio(b: DistrictBuilder): Generator<string> {
  const paved = new Skin(O);
  for (const o of PAVED) paved.deck(o, 0.02, 4);
  paved.mesh(b, forecourt(b, '#bdb3a4', '#978d80'));
  const [steel, wood] = [new Faces(), new Faces()];
  for (const [x, z] of ARBOURS) {
    const G = new Frame(X(x), Z(z), -0.3);
    for (const u of [-3, 3]) for (const v of [-2, 2]) {
      box(steel, G, u - 0.08, u + 0.08, 0, 3.1, v - 0.08, v + 0.08, BLACK);
      const [px, pz] = G.g(u, v);
      b.collider(px - 0.1, px + 0.1, pz - 0.1, pz + 0.1, 0, 3.1, true);
    }
    for (const v of [-2, 2]) box(steel, G, -3.5, 3.5, 3.1, 3.28, v - 0.06, v + 0.06, BLACK);
    for (let u = -3.4; u <= 3.41; u += 0.68) box(steel, G, u - 0.04, u + 0.04, 3.28, 3.4, -2.6, 2.6, BLACK);
    for (const u of [-1.55, 1.55]) {
      box(wood, G, u - 0.4, u + 0.4, 0.7, 0.76, -0.95, 0.95, 0xb8a48a);
      for (const s of [-0.72, 0.72]) box(wood, G, u + s - 0.14, u + s + 0.14, 0.4, 0.45, -0.95, 0.95, 0xb8a48a);
      for (const v of [-0.6, 0.6]) box(steel, G, u - 0.78, u + 0.78, 0.34, 0.4, v - 0.04, v + 0.04, BLACK);
      for (const v of [-0.6, 0.6]) for (const s of [-0.34, 0.34]) box(steel, G, u + s - 0.03, u + s + 0.03, 0, 0.7, v - 0.03, v + 0.03, BLACK);
      const [tx, tz] = G.g(u, 0);
      b.collider(tx - 0.5, tx + 0.5, tz - 0.9, tz + 0.9, 0, 0.76, true);
      for (const s of [-1, 1]) {
        const [sx, sz] = G.g(u + s * 0.72, 0.3 * s);
        b.seat({ kind: 'bench', x: sx, y: 0, z: sz, h: 0.45, yaw: G.yaw - (s * Math.PI) / 2, furniture: true });
      }
    }
  }
  steel.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })));
  wood.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
  yield 'patio';
  desertBeds(b, O, [[126.5, 5316, 4, 5], [146, 5333, 3.2, 1.6], [202, 5310.6, 1.4, 4]], 0xb89a7c);
  for (const roof of [0x2a2c2e, 0xf1efe8]) {
    parkVehicles(b, cartModel({ body: 0xf1efe8, roof }), CARTS.flatMap(([x, z], i) => ((i % 3 ? 0x2a2c2e : 0xf1efe8) === roof ? [{ x: X(x), z: Z(z), yaw: 0.53 }] : [])));
    yield 'carts';
  }
  standers(b, 'on the patio', [[214, 5313.6, 0.4, 'talk'], [214.9, 5314.4, -2.6, 'talk'], [196, 5315.2, -1.6, 'phone'], [150, 5290.4, 2.4, 'pockets'], [149.4, 5319, -1.2, 'free']].map(([x, z, yaw, pose]) => ({ x: X(x as number), y: 0, z: Z(z as number), yaw: yaw as number, pose: pose as Stander['pose'] })));
  yield 'people';
  yield* boards(b).build(0.1, 0.95, { roughness: 0.6, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-golf-center',
    zone: LABEL,
    origin: ORIGIN,
    site: SITE,
    seenFrom: 420,
    paving: null,
    estimate: { vertices: 90000, geometryMB: 6, canvasMB: 16 },
    pieces: [clubhouse, range, patio],
  });
}
