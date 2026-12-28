// ARIA's low buildings behind the Shops at Crystals, after the USGS aerial and photographs: the red sandstone base with the C of ribbed glass over its round
// drop-off, the fountain in the middle and the wall of falling water; the spa under its steel trellis; the convention center with the pleated sea-green front
// and the orange west end; the theater's grey drums; and between them the pool garden, open to the sky, which Lou walks into from Frank Sinatra Drive.
// Where everything is: ariaBasePlan.ts. The towers are heroCityCenter's, the pools' water and decks the ground's, the loungers streetPools', the trees plantingPlan's.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import { PAVER_M, ROOF_M, SEAM_M, STONE_H, STONE_M, STRIPE_H, STRIPE_M, ariaPaints, canopy, pavers, taper } from './ariaBaseKit.ts';
import type { AriaPaints, Canopy } from './ariaBaseKit.ts';
import { ARIA_BASE, CANOPY, COLUMNS, DRUMS, FAN, GARDEN, GATE, HALL, HARMON, MAIN, POOLS, ROUND, SAIL, SCREEN, SPA, THEATER, TRELLIS, WALKS } from './ariaBasePlan.ts';
import { SANS_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { saharaWater } from './heroSaharaWater.ts';
import { clearing } from './laneClear.ts';
import { HEAVY, fill, type } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';
import { glazed } from './towerGlass.ts';

const O = ARIA_BASE.origin;
const L = (r: readonly P2[]): P2[] => local(r, O);
const pt = ([x, z]: P2): P2 => [x - O.x, z - O.z];
const shut = <T>(l: readonly T[]): T[] => [...l, l[0]];
const middle = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const CREAM = 0xd9cfbd;
const GREY = 0xa9adb0;
const DARK = 0x54585c;

interface Faced { stone: Faces; stripes: Faces; metal: Faces; plain: Faces; roofs: Faces; lobby: Faces; teal: Faces; steel: Faces; glass: Faces; falls: Faces; water: Faces }
const works = new WeakMap<DistrictBuilder, { paints: AriaPaints; f: Faced }>();

function* start(b: DistrictBuilder): Generator<string, { paints: AriaPaints; f: Faced }> {
  const paints = yield* ariaPaints(b);
  const f = Object.fromEntries(['stone', 'stripes', 'metal', 'plain', 'roofs', 'lobby', 'teal', 'steel', 'glass', 'falls', 'water'].map((n) => [n, new Faces()])) as unknown as Faced;
  const w = { paints, f };
  works.set(b, w);
  return w;
}

/** Stone along one side of an outline, its courses unbroken from the ground up. */
const masonry = (f: Faces, p: P2, q: P2, y0: number, y1: number, c = 0xffffff): void => f.wall([p, q], y0, y1, { c, m: STONE_M, v0: y0 / STONE_H, v1: y1 / STONE_H });
const seamed = (f: Faces, line: readonly P2[], y0: number, y1: number, c: number): void => f.wall(line, y0, y1, { c, m: SEAM_M, v0: y0 / 4, v1: y1 / 4 });

/** What stands behind each side of the base at the ground: glass where the lobby, the restaurants and the garden's rooms are. */
function lobbySide([x, z]: P2): boolean {
  const [dx, dz] = [x - ROUND[0], z - ROUND[1]];
  if (Math.hypot(dx, dz) < 62 && x < -266 && z > 786 && z < 900) {
    if (z > 834 && z < 858) return true; // the doors
    return Math.floor(((Math.atan2(dz, dx) * 180) / Math.PI + 360) / 15) % 2 === 0;
  }
  if (x < -380 && z < 800 && z > 735) return Math.floor(x / 7) % 2 === 0;
  if (x > -270 && z < 789 && z > 700) return true;
  return x < -452 && z > 857 && z < 944;
}

function* base(b: DistrictBuilder): Generator<string> {
  const { f } = yield* start(b);
  const ring = L(MAIN);
  const top = ARIA_BASE.base;
  const sill = 9;
  glazed(f.lobby, ring, 0, sill, { pane: 1.5, floor: 3, base: 0 }, (_l, i) => (lobbySide(middle(MAIN[i], MAIN[(i + 1) % MAIN.length])) ? 0xffffff : null));
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const [mx, mz] = middle(MAIN[i], MAIN[(i + 1) % MAIN.length]);
    const back = mz > 943; // the service side, towards the theater and the garage
    if (back) f.plain.wall([p, q], 0, top, { c: CREAM, m: 1e6 });
    else masonry(f.stone, p, q, lobbySide([mx, mz]) ? sill : 0, top);
  });
  yield 'aria walls';
  belt(f.plain, ring, sill - 0.25, sill + 0.35, 0.28, 0x8a6c4a);
  belt(f.plain, ring, top - 0.3, top + 0.9, 0.35, 0xe2ddd2);
  f.plain.wall(shut([...ring].reverse()), top, top + 0.9, { c: 0xcfc8ba, m: 1e6 });
  f.roofs.flat(ring, top, true, 0xffffff, ROOF_M);
  // what stands on a hotel's low roof
  for (const [x, z, w, d, h] of [[-300, 720, 12, 8, 3], [-322, 744, 9, 9, 2.6], [-296, 760, 16, 6, 2.2], [-340, 700, 14, 7, 3.2], [-360, 912, 18, 9, 3.4], [-400, 925, 12, 8, 2.6], [-486, 830, 14, 10, 2.8], [-505, 842, 8, 6, 2]] as const) {
    f.plain.box(x - O.x, top + h / 2, z - O.z, w, h, d, 0.12, 0xb8b4aa, false);
    for (let n = 0; n < 3; n++) f.plain.post(x - O.x + (n - 1) * w * 0.28, z - O.z, Math.min(w, d) * 0.12, top + h, top + h + 0.5, 0x8c8a84, 8);
  }
  footprintColliders(b, ring, 0, top);
  yield 'aria base';
}

function* spa(b: DistrictBuilder): Generator<string> {
  const { f } = works.get(b)!;
  const ring = L(SPA);
  const top = ARIA_BASE.spa;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const [mx, mz] = middle(SPA[i], SPA[(i + 1) % SPA.length]);
    masonry(f.stone, p, q, 0, top);
    const garden = mz > 827 && mx < -528;
    if (garden) f.plain.wall([p, q], top - 1.5, top + 0.4, { c: 0xf0ebe0, m: 1e6 }, [p, q]);
    // tall windows on the garden, slots towards the street
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 7 || mx > -524) return;
    const F = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
    const n = Math.floor(len / 5.5);
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * (len / n);
      const [w, y0, y1] = garden ? [2.6, 0.5, 4.4] : [0.9, 2.2, 9.5];
      box(f.plain, F, u - w / 2 - 0.12, u + w / 2 + 0.12, y0 - 0.12, y1 + 0.12, 0, 0.1, 0x6a5440);
      const [a, d, e, g] = [F.p(u - w / 2, y0, 0.11), F.p(u + w / 2, y0, 0.11), F.p(u + w / 2, y1, 0.11), F.p(u - w / 2, y1, 0.11)];
      f.lobby.quad(a, d, e, g, 0xffffff, 0, w / 1.5, 0, (y1 - y0) / 3);
    }
  });
  belt(f.plain, ring, top - 0.2, top + 0.5, 0.2, 0xe9e3d6);
  f.roofs.flat(ring, top, true, 0xffffff, ROOF_M);
  yield 'aria spa';
  // the trellis: two long curved rails, ladders of steel between them on short legs
  const rows = TRELLIS.map(([g, n]) => [pt(g), pt(n)] as const);
  const y = top + 1.7;
  for (let i = 1; i < rows.length; i++) {
    const [[a, c], [d, e]] = [rows[i - 1], rows[i]];
    const steps = Math.max(2, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / 2.4));
    const on = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (const t of [0.04, 0.36, 0.68, 0.97]) {
      const [p, q] = [on(a, c, t), on(d, e, t)];
      f.plain.bar([p[0], y, p[1]], [q[0], y, q[1]], 0.26, DARK);
    }
    for (let k = 0; k < steps; k++) {
      const [p, q] = [on(a, d, k / steps), on(c, e, k / steps)];
      f.plain.bar([p[0], y + 0.24, p[1]], [q[0], y + 0.24, q[1]], 0.14, 0x64686c);
      if (k % 3 === 0) for (const t of [0.04, 0.97]) { const [x, z] = on(p, q, t); f.plain.bar([x, top, z], [x, y, z], 0.18, DARK); }
    }
  }
  footprintColliders(b, ring, 0, top);
  yield 'aria trellis';
}

function* hall(b: DistrictBuilder): Generator<string> {
  const { f } = works.get(b)!;
  const ring = L(HALL);
  const top = ARIA_BASE.hall;
  const kind = (i: number): 'pleat' | 'step' | 'west' | 'plain' => {
    const [p, q] = [HALL[i], HALL[(i + 1) % HALL.length]];
    const [mx, mz] = middle(p, q);
    if (mz < 969) return Math.abs(q[0] - p[0]) > 3 ? 'pleat' : 'step';
    return mx < -631 ? 'west' : 'plain';
  };
  glazed(f.teal, ring, 0, top - 0.6, { pane: 1.9, floor: 2.9, base: 0 }, (_l, i) => (kind(i) === 'pleat' ? 0xffffff : null));
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const k = kind(i);
    if (k === 'step') f.plain.wall([p, q], 0, top - 0.6, { c: 0x3c4a4a, m: 1e6 });
    else if (k === 'west') f.stripes.wall([p, q], 0, top, { m: STRIPE_M, v0: 0, v1: top / STRIPE_H });
    else if (k === 'plain') f.plain.wall([p, q], 0, top, { c: CREAM, m: 1e6 });
  });
  belt(f.plain, ring, top - 0.7, top + 0.5, 0.3, 0xd6d8d4);
  f.roofs.flat(ring, top, true, 0xffffff, ROOF_M);
  // the dark walk of machines behind the pleats, vents and boxes on the river roof
  f.plain.box(-546 - O.x, top + 1, 985 - O.z, 160, 2, 1.2, 0, DARK, false);
  for (const [x, z] of [[-600, 1010], [-590, 1040], [-560, 1022], [-552, 1026], [-530, 1050], [-500, 1012], [-490, 1060], [-478, 1030], [-610, 1066]] as const) f.plain.box(x - O.x, top + 0.8, z - O.z, 5, 1.6, 4, 0, 0xc4c0b6, false);
  footprintColliders(b, ring, 0, top);
  yield 'aria hall';
  // the west end: a ledge of small windows, the two orange towers at its corners and the trucks' door between them
  const F = new Frame(-632.9 - O.x, 1020 - O.z, -Math.PI / 2);
  const orange = (u0: number, u1: number, y0: number, y1: number, v: number): void => {
    for (const [a, c, d, e] of [[u0, u1, v, v], [u1, u1, v, 0], [u0, u0, 0, v]] as const) {
      const w = Math.abs(c - a) || Math.abs(e - d);
      f.stripes.quad(F.p(a, y0, d), F.p(c, y0, e), F.p(c, y1, e), F.p(a, y1, d), 0xffffff, 0, w / STRIPE_M, y0 / STRIPE_H, y1 / STRIPE_H);
    }
    const lid = [F.g(u0, 0), F.g(u1, 0), F.g(u1, v), F.g(u0, v)];
    f.plain.flat(lid, y1, true, 0xc9bba2);
    if (y0 > 0.1) f.plain.flat(lid, y0, false, 0x7a4a24);
  };
  orange(-37, -22, 0, 13, 2.4);
  orange(20, 36, 0, 13, 2.4);
  orange(-22, 20, 7.2, 11, 1.8);
  for (const [u0, u1, v] of [[-37, -22, 2.4], [20, 36, 2.4]] as const) solid(b, F, u0, u1, 0, v, 0, 13);
  for (let i = 0; i < 9; i++) box(f.plain, F, -19.5 + i * 4.6, -18.2 + i * 4.6, 15.4, 16.4, 0, 0.08, 0xd8dcd8);
  for (let i = 0; i < 7; i++) box(f.plain, F, -16.5 + i * 5, -15.2 + i * 5, 8.8, 9.7, 1.8, 1.88, 0xd8dcd8);
  for (const u of [-12, -4, 4]) { box(f.plain, F, u - 2.3, u + 2.3, 0, 4.7, 0, 0.07, 0x565a5e); for (let k = 1; k < 8; k++) box(f.plain, F, u - 2.2, u + 2.2, k * 0.58, k * 0.58 + 0.05, 0.07, 0.1, 0x74787c, false); }
  box(f.plain, F, -15, 7.4, 5, 5.35, 0, 3.6, 0xe06a1c);
  yield 'aria west end';
}

function* theater(b: DistrictBuilder): Generator<string> {
  const { f } = works.get(b)!;
  const ring = L(THEATER);
  const top = ARIA_BASE.stage;
  seamed(f.metal, shut(ring), 0, top, GREY);
  belt(f.metal, ring, top - 0.2, top + 0.6, 0.2, 0xb9bcbe);
  f.roofs.flat(ring, top, true, 0xf2eee6, ROOF_M);
  footprintColliders(b, ring, 0, top);
  for (const [n, d] of DRUMS.entries()) {
    const round = (k: number): P2[] => Array.from({ length: 44 }, (_, i) => {
      const a = (i / 44) * Math.PI * 2;
      const wave = 1 + 0.035 * Math.sin(a * 3 + n); // no drum here is quite a circle
      return [d.x - O.x + Math.cos(a) * d.rx * k * wave, d.z - O.z + Math.sin(a) * d.rz * k * wave];
    });
    const outer = round(1);
    seamed(f.metal, shut(outer), top - 0.4, d.y, 0xb4b7b9);
    seamed(f.metal, shut(round(0.965)).reverse(), d.y - 1.3, d.y, 0x9a9da0);
    f.plain.shelf(shut(round(0.965)), shut(outer), d.y, true, 0xc6c8c8);
    f.roofs.flat(round(0.965), d.y - 1.3, true, 0xf2eee6, ROOF_M);
    // the smaller shell that winds up out of it
    const shell = round(0.52);
    seamed(f.metal, shut(shell), d.y - 1.3, d.y + 2.6, 0xbfc2c3);
    f.roofs.flat(shell, d.y + 2.6, true, 0xe9e4da, ROOF_M);
    footprintColliders(b, outer, top, d.y, 5);
  }
  yield 'aria theater';
}

/** A flat outline with holes, in metres of picture. */
function ground(b: DistrictBuilder, ring: readonly P2[], holes: readonly (readonly P2[])[], y: number, m: THREE.Material, tile: number): void {
  const at = (r: readonly P2[]): THREE.Vector2[] => r.map(([x, z]) => new THREE.Vector2(x, -z));
  const s = new THREE.Shape(at(ring));
  for (const h of holes) s.holes.push(new THREE.Path(at(h)));
  const g = b.res.geometry(new THREE.ShapeGeometry(s));
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3));
  g.rotateX(-Math.PI / 2);
  const o = new THREE.Mesh(g, m);
  o.position.y = y;
  o.receiveShadow = true;
  b.add(o);
}

/** A walk of one width along a line, its bends mitred. */
function walk(f: Faces, line: readonly P2[], w: number, y: number, c: number): void {
  const side = (s: number): P2[] => line.map((p, i) => {
    const [a, d] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const len = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1;
    return [p[0] - ((d[1] - a[1]) / len) * s, p[1] + ((d[0] - a[0]) / len) * s];
  });
  f.shelf(side(-w / 2), side(w / 2), y, true, c, PAVER_M);
}

function* garden(b: DistrictBuilder): Generator<string> {
  const { f, paints } = works.get(b)!;
  const k = Kit.of(b, 'block');
  const under = washedGround(b, paints.green);
  ground(b, L(GARDEN), POOLS.map((p) => L(p.o)), SITE_PAVING_Y + 0.004, under, 2.4);
  const paving = new Faces();
  for (const [n, w] of WALKS.entries()) walk(paving, L(w.line), w.w, 0.031 + n * 0.0006, 0xf2e6d2);
  paving.flat(L([[-564, 936], [-531, 936], [-531, 951.5], [-564, 951.5]]), 0.035, true, 0xe6d6bc, PAVER_M); // under the sail
  // the drop-off: pavers from the fountain to the doors, under the drives
  const turn = Array.from({ length: 25 }, (_, i): P2 => { const a = ((78 + i * 8.4) * Math.PI) / 180; return [ROUND[0] + Math.cos(a) * 52.4, ROUND[1] + Math.sin(a) * 52.4]; });
  const drive = new Faces();
  drive.flat(L([...turn, [-256, 794], [-250, 820], [-248, 850], [-256, 884]]), -0.02, true, 0xd6d0c6, PAVER_M);
  const laid = pavers(b);
  paving.mesh(b, laid.walk, false);
  const apron = drive.mesh(b, laid.drive, false)!;
  apron.renderOrder = 2.9; // over the gravel, under the roads
  b.scene.add(apron); // (out of the bake, which knows no order)
  yield 'aria garden floor';
  // the screen along the drive: sheets of dark mesh that swell in and out, on posts that stand up over it
  const high = ARIA_BASE.screen;
  for (const [from, to] of SCREEN.map(([p, q]) => [pt(p), pt(q)] as const)) {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [ux, uz] = [(to[0] - from[0]) / len, (to[1] - from[1]) / len];
    const n = Math.round(len / 0.9);
    const line = Array.from({ length: n + 1 }, (_, i): P2 => {
      const s = (i / n) * len;
      const out = 0.5 * Math.sin((s / 6.4) * Math.PI * 2);
      return [from[0] + ux * s - uz * out, from[1] + uz * s + ux * out];
    });
    seamed(f.plain, line, 0.25, high, 0x8e8b86);
    seamed(f.plain, [...line].reverse(), 0.25, high, 0x827f7a);
    for (let i = 0; i < n; i++) for (const y of [2, 3.9, 5.8]) f.plain.bar([line[i][0], y, line[i][1]], [line[i + 1][0], y, line[i + 1][1]], 0.07, 0x5e5c58);
    for (let i = 0; i <= n; i += 7) {
      const [x, z] = line[i];
      f.plain.bar([x, 0, z], [x, high + 1.4, z], 0.16, DARK);
      if (i + 7 <= n) f.plain.bar([x, high + 1.3, z], [line[i + 7][0], high + 1.3, line[i + 7][1]], 0.12, DARK);
    }
    for (let i = 0; i < n; i += 3) {
      const [p, q] = [line[i], line[Math.min(n, i + 3)]];
      b.collider(Math.min(p[0], q[0]) - 0.35, Math.max(p[0], q[0]) + 0.35, Math.min(p[1], q[1]), Math.max(p[1], q[1]), 0, high, true);
    }
  }
  yield 'aria screen';
  // the gate at the end of the drive: two stone piers, a beam with the name, bollards so that only guests on foot go in
  const G = new Frame(...pt([GATE.x, GATE.z]), -Math.PI / 2);
  for (const s of [-1, 1]) {
    const u = s * (GATE.half + 0.55);
    const ring = [[u - 0.55, -0.6], [u - 0.55, 0.6], [u + 0.55, 0.6], [u + 0.55, -0.6]].map(([a, v]) => G.g(a, v));
    const loop = shut(ring);
    f.stone.wall(loop, 0, 4.6, { m: STONE_M, v0: 0, v1: 4.6 / STONE_H });
    f.stone.wall([...loop].reverse(), 0, 4.6, { m: STONE_M, v0: 0, v1: 4.6 / STONE_H });
    box(f.plain, G, u - 0.65, u + 0.65, 4.6, 4.8, -0.7, 0.7, 0xe9e3d6);
    box(k.lamp, G, u - 0.12, u + 0.12, 2.5, 2.9, 0.6, 0.72, 0xffe2b0);
    solid(b, G, u - 0.55, u + 0.55, -0.6, 0.6, 0, 4.8);
  }
  box(f.plain, G, -GATE.half - 0.2, GATE.half + 0.2, 3.7, 4.5, -0.2, 0.2, 0x4a3a2c);
  raised(k, G, words('ARIA POOLS', SANS_FONT, 4.2, 0.46), 0, 4.1, 0.2, 0.06, 0xfff0d2, 0xb89a68);
  for (const u of [-1.5, 0, 1.5]) { const [x, z] = G.g(u, -1.6); f.plain.post(x, z, 0.11, 0, 0.9, 0x5a5e62, 10); b.collider(x - 0.13, x + 0.13, z - 0.13, z + 0.13, 0, 0.9, true); }
  yield 'aria gate';
}

/** The garden's floor lies lowest of all: everything the ground lays (decks, copings, lawns) goes over it. */
function washedGround(b: DistrictBuilder, m: THREE.Material): THREE.Material {
  const g = b.res.material((m as THREE.MeshStandardMaterial).clone());
  b.nightGlow(g, 0, 0.4); // (a copy glows only if it is asked to)
  g.onBeforeCompile = m.onBeforeCompile;
  g.customProgramCacheKey = m.customProgramCacheKey;
  return Object.assign(g, SITE_PAVING);
}

const CANVAS = 0xf4f1ea;
function* comforts(b: DistrictBuilder): Generator<string> {
  const { f } = works.get(b)!;
  const k = Kit.of(b, 'block');
  // the white sail over the cafe: a mast in the middle, its corners tied down
  const corners = L(SAIL);
  const mast: P2 = [corners.reduce((s, p) => s + p[0], 0) / corners.length, corners.reduce((s, p) => s + p[1], 0) / corners.length];
  const cloth = new Faces();
  const ringAt = (t: number, y: number, sag: number): (readonly [number, number, number])[] => corners.flatMap((p, i) => {
    const q = corners[(i + 1) % corners.length];
    return [0, 0.25, 0.5, 0.75].map((s) => {
      const [x, z] = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
      const pull = 1 - sag * Math.sin(s * Math.PI); // the edge is drawn in between two corners
      return [mast[0] + (x - mast[0]) * t * pull, y + (t === 1 ? 0.5 * Math.sin(s * Math.PI) : 0), mast[1] + (z - mast[1]) * t * pull] as const;
    });
  });
  const rings = [ringAt(1, 3.5, 0.16), ringAt(0.62, 4.6, 0.08), ringAt(0.3, 6.1, 0.03), ringAt(0.06, 8.6, 0)];
  for (let j = 1; j < rings.length; j++) rings[j].forEach((_, i) => { const n = (i + 1) % rings[j].length; cloth.quad(rings[j - 1][i], rings[j - 1][n], rings[j][n], rings[j][i], CANVAS); });
  cloth.mesh(b, b.nightGlow(std(b, { roughness: 0.8, vertexColors: true, side: THREE.DoubleSide, emissive: 0xffecd2 }), 0.12, 0.24));
  f.plain.post(mast[0], mast[1], 0.14, 0, 8.9, 0xe6e6e2, 10);
  b.collider(mast[0] - 0.16, mast[0] + 0.16, mast[1] - 0.16, mast[1] + 0.16, 0, 8, true);
  for (const p of corners) { f.plain.bar([p[0], 0, p[1]], [p[0], 3.6, p[1]], 0.14, 0xe6e6e2); b.collider(p[0] - 0.1, p[0] + 0.1, p[1] - 0.1, p[1] + 0.1, 0, 3.6, true); }
  // its counter, open towards the pools
  const C = new Frame(...pt([-554.6, 941.4]), Math.PI);
  box(f.plain, C, -3.6, 3.6, 0, 1.02, -0.35, 0.35, 0x8a6446);
  box(f.plain, C, -3.75, 3.75, 1.02, 1.1, -0.45, 0.5, 0xece6da);
  box(f.plain, C, -3.6, 3.6, 0, 2.5, -2.5, -2.3, 0xe2dccf);
  const menu = k.art.cell(700, 150, (g, w, h, dark) => {
    fill(g, dark ? '#2a4a4c' : '#2f6f72', 0, 0, w, h);
    type(g, 'BREEZE CAFE', w * 0.27, h * 0.5, w * 0.46, h * 0.42, { font: HEAVY, color: '#fff6e2' });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const x = w * (0.55 + i * 0.15); fill(g, 'rgba(255,246,226,0.85)', x, h * (0.2 + j * 0.17), w * (0.06 + ((i * 3 + j) % 3) * 0.012), 5); fill(g, '#ffd98a', x + w * 0.105, h * (0.2 + j * 0.17), 14, 5); }
  });
  hangCell(k.art, menu, C, 0, 1.35, 5.2, 1.11, -2.29);
  for (let i = 0; i < 9; i++) { const [x, z] = C.g(-3.1 + i * 0.32, -0.1); if (i % 4 !== 3) f.plain.post(x, z, 0.045, 1.1, 1.26 + (i % 3) * 0.05, [0xe8503a, 0xf4c23c, 0x58a86a][i % 3], 7); }
  solid(b, C, -3.75, 3.75, -0.45, 0.5, 0, 1.1);
  solid(b, C, -3.6, 3.6, -2.5, -2.3, 0, 2.5);
  const { id, hint } = sideCatalog('burger', 'Breeze Cafe');
  const [sx, sz] = C.g(0, 1.4);
  b.shopSpots.push({ kind: 'store', catalog: id, hint, position: b.toWorld(sx, 0, sz), radius: 2.6, label: 'Breeze Cafe' });
  yield 'aria cafe';
  // tables under the sail
  const people: Stander[] = [{ ...spot(C, 0.6, -1.3), yaw: C.yaw, pose: 'free' }];
  for (const [i, [x, z]] of L([[-543.4, 938], [-537, 941.8], [-537, 947.8], [-545, 948.6]]).entries()) {
    f.plain.post(x, z, 0.46, 0.7, 0.75, 0xf2eee4, 14);
    f.plain.post(x, z, 0.04, 0, 0.7, 0x8a8e90, 8);
    b.collider(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0, 0.75, true);
    for (const s of [0, 1]) {
      const a = i * 0.8 + s * Math.PI;
      const [cx, cz] = [x + Math.cos(a) * 0.86, z + Math.sin(a) * 0.86];
      const F = new Frame(cx, cz, Math.atan2(x - cx, z - cz));
      box(f.plain, F, -0.22, 0.22, 0.4, 0.46, -0.22, 0.22, 0x3f8a8c);
      box(f.plain, F, -0.22, 0.22, 0.46, 0.9, -0.24, -0.19, 0x3f8a8c);
      for (const [u, v] of [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]]) box(f.plain, F, u - 0.014, u + 0.014, 0, 0.4, v - 0.014, v + 0.014, 0x8a8e90, false);
      if ((i + s) % 3 === 0) b.seat({ kind: 'chair', x: cx, y: 0, z: cz, h: 0.46, yaw: F.yaw });
      else people.push({ x: cx, y: 0.02, z: cz, yaw: F.yaw, pose: 'sit' });
    }
  }
  yield 'aria tables';
  // the cabanas along the pleated glass: white cloth on four posts, a daybed in each
  for (const [n, x] of [-616, -609, -602, -595, -588, -581, -574, -522, -515, -508, -501, -494, -487].entries()) {
    const F = new Frame(...pt([x, 956.6]), Math.PI);
    for (const u of [-1.7, 1.7]) for (const v of [-1.4, 1.4]) { box(f.plain, F, u - 0.06, u + 0.06, 0, 2.6, v - 0.06, v + 0.06, 0xf4f1ea, false); const [px, pz] = F.g(u, v); b.collider(px - 0.08, px + 0.08, pz - 0.08, pz + 0.08, 0, 2.6, true); }
    box(f.plain, F, -1.9, 1.9, 2.55, 2.72, -1.6, 1.6, CANVAS);
    box(f.plain, F, -1.7, 1.7, 0.05, 2.55, -1.44, -1.38, 0xe9e5da);
    for (const s of [-1, 1]) box(f.plain, F, s * 1.7 - 0.05, s * 1.7 + 0.05, 0.05, 2.55, -1.4, -0.3, 0xefebe1);
    for (const s of [-1, 1]) box(f.plain, F, s * 1.52 - 0.14, s * 1.52 + 0.14, 0.3, 2.55, 1.3, 1.42, CANVAS); // the drapes, tied back
    box(f.plain, F, -1.05, 1.05, 0.1, 0.34, -1.2, 0.5, 0x6a5440);
    box(f.plain, F, -1, 1, 0.34, 0.5, -1.15, 0.45, 0xf8f6f0);
    for (const u of [-0.5, 0.5]) box(f.plain, F, u - 0.34, u + 0.34, 0.5, 0.78, -1.15, -0.9, n % 2 ? 0x3f8a8c : 0xd9793a);
    box(k.lamp, F, -0.5, 0.5, 2.46, 2.54, -0.3, 0.1, 0xffdca8);
    solid(b, F, -1.05, 1.05, -1.2, 0.5, 0, 0.5);
    const [bx, bz] = F.g(0, -0.1);
    if (n % 3) b.seat({ kind: 'cabana', x: bx, y: 0, z: bz, h: 0.5, yaw: F.yaw, furniture: true });
    else people.push({ ...spot(F, 0.9, 1.1), yaw: F.yaw + 0.4, pose: n % 2 ? 'phone' : 'sip' });
  }
  standers(b, 'garden', [...people, ...L([[-612, 906], [-528, 910], [-490, 899], [-476, 938], [-606, 893], [-547, 899]]).map(([x, z], i): Stander => ({ x, y: 0.03, z, yaw: i * 1.7, pose: (['talk', 'sip', 'photo', 'phone', 'free', 'film'] as const)[i] }))]);
  yield 'aria cabanas';
  // low lamps along the walks, one side and then the other, and the pools' own light on the trees round them
  for (const [n, { line, w }] of WALKS.entries()) {
    let from = 4;
    let side = 1;
    for (let i = 1; i < line.length; i++) {
      const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
      const long = Math.hypot(bx - ax, bz - az);
      const [ux, uz] = [(bx - ax) / long, (bz - az) / long];
      for (; from < long; from += 7, side = -side) {
        const [x, z] = [ax + ux * from - uz * side * (w / 2 + 0.35), az + uz * from + ux * side * (w / 2 + 0.35)];
        if (WALKS.some((o, m) => m !== n && o.line.slice(1).some((q, j) => gap(x, z, o.line[j], q) < o.w / 2 + 0.3))) continue;
        const [lx, lz] = pt([x, z]);
        f.plain.post(lx, lz, 0.06, 0, 0.72, 0x4a4e52, 8);
        k.lamp.post(lx, lz, 0.11, 0.72, 0.84, 0xffdfae, 10);
        f.plain.post(lx, lz, 0.17, 0.84, 0.88, 0x4a4e52, 10);
      }
      from -= long;
    }
  }
  for (const [x, z] of L([[-580, 923], [-600, 876], [-547, 882], [-503, 919]])) b.light(0xc4ecff, 16, 20, x, 3.4, z, 0);
  yield 'aria lamps';
}
/** How far a point is from a piece of a line. */
const gap = (x: number, z: number, [ax, az]: P2, [bx, bz]: P2): number => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
const spot = (F: Frame, u: number, v: number): { x: number; y: number; z: number } => { const [x, z] = F.g(u, v); return { x, y: 0.03, z }; };

function* arrival(b: DistrictBuilder): Generator<string> {
  const { f } = works.get(b)!;
  const over = (ribs: Canopy['ribs']): Canopy['ribs'] => ribs.map(([w, e]) => [pt(w), pt(e)] as const);
  canopy(f.steel, f.glass, { ribs: over(CANOPY), low: 9.6, high: 13.2, rows: 5, blade: [3, 4.4] });
  yield 'aria canopy';
  canopy(f.steel, f.glass, { ribs: over(FAN), low: 9.6, high: 15.4, rows: 9, blade: [3.2, 4.8] });
  canopy(f.steel, f.glass, { ribs: over(HARMON), low: 9.6, high: 13.6, rows: 7, blade: [3, 4.2] });
  yield 'aria fan';
  for (const c of COLUMNS) {
    const [[x, z], [tx, tz]] = [pt(c.at), pt(c.to)];
    taper(f.steel, [x, 0, z], [tx, c.y, tz], [0.95, 0.62], [0.46, 0.4], 0xf1f3f1);
    f.plain.post(x, z, 0.78, 0, 0.18, 0x6e6a66, 14);
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 5, true);
  }
  // pots of purple flowers between the drive and the doors
  for (const d of [97, 111.5, 126.5, 141.5, 156.5, 203, 212, 230, 246, 262]) {
    const a = (d * Math.PI) / 180;
    const [x, z] = pt([ROUND[0] + Math.cos(a) * 38.6, ROUND[1] + Math.sin(a) * 38.6]);
    f.plain.post(x, z, 0.52, 0, 0.92, 0xb8aea2, 16, 0.86);
    for (let i = 0; i < 15; i++) {
      const [q, r] = [i * 2.4, 0.16 + 0.6 * ((i * 7) % 10) / 10];
      f.plain.post(x + Math.cos(q) * r, z + Math.sin(q) * r, 0.17, 0.86, 1.08 + 0.12 * ((i * 3) % 4) / 4, [0x9a3a9c, 0xb452b0, 0x7a2c84, 0x5a7a3c][i % 4], 6, 0.05);
    }
    b.collider(x - 0.7, x + 0.7, z - 0.7, z + 0.7, 0, 0.95, true);
  }
  yield 'aria columns';
  // the fountain: a low stone round, arching jets
  const [fx, fz] = pt(ROUND);
  const rim = (r: number): P2[] => Array.from({ length: 36 }, (_, i) => [fx + Math.cos((i / 36) * Math.PI * 2) * r, fz + Math.sin((i / 36) * Math.PI * 2) * r]);
  f.stone.wall(shut(rim(8.8)), 0, 0.55, { m: STONE_M, v0: 0, v1: 0.18 });
  f.plain.shelf(shut(rim(8)), shut(rim(8.9)), 0.55, true, 0xc9bfb2);
  f.plain.wall(shut(rim(8)).reverse(), 0.1, 0.55, { c: 0x5a6a6c, m: 1e6 });
  f.water.flat(rim(8), 0.4, true, 0xffffff);
  footprintColliders(b, rim(8.8), 0, 0.55);
  saharaWater(b, fx, 0.4, fz);
  // the wall of water along the lobby's south arc: rough stone that runs, in a long basin
  const along = MAIN.filter(([x, z]) => z > 877 && z < 897.5 && x > -317 && x < -283);
  const inward = (d: number): P2[] => along.map(([x, z]) => { const l = Math.hypot(ROUND[0] - x, ROUND[1] - z); return pt([x + ((ROUND[0] - x) / l) * d, z + ((ROUND[1] - z) / l) * d]); });
  const [face, lip, wallBack] = [inward(1), inward(2.6), inward(0.05)];
  f.falls.wall(face, 0.3, 7.2, { m: 5, v0: 0, v1: 1.6 });
  f.plain.shelf(wallBack, face, 7.2, true, 0x6a5a52);
  for (const e of [0, along.length - 1]) { const line = e ? [face[e], wallBack[e]] : [wallBack[e], face[e]]; f.plain.wall(line, 0, 7.2, { c: 0x5a4c46, m: 1e6 }); }
  f.stone.wall(lip, 0, 0.5, { m: STONE_M, v0: 0, v1: 0.17 });
  f.plain.shelf(inward(2.25), lip, 0.5, true, 0xc9bfb2);
  f.water.shelf(face, inward(2.25), 0.36, true, 0xffffff);
  for (const e of [0, along.length - 1]) { const line = e ? [lip[e], face[e]] : [face[e], lip[e]]; f.plain.wall(line, 0, 0.5, { c: 0x8a5a4a, m: 1e6 }); }
  footprintColliders(b, [...lip, ...[...wallBack].reverse()], 0, 0.5);
  footprintColliders(b, [...face, ...[...wallBack].reverse()], 0, 7.2);
  yield 'aria water';
  const at = (deg: number, r: number): P2 => pt([ROUND[0] + Math.cos((deg * Math.PI) / 180) * r, ROUND[1] + Math.sin((deg * Math.PI) / 180) * r]);
  standers(b, 'arrival', ([[112, 45, 'photo'], [126, 44, 'talk'], [127.2, 44.8, 'talk'], [142, 41, 'phone'], [156, 45, 'free'], [171, 42, 'wave'], [193, 44, 'talk'], [194.2, 45, 'talk'], [206, 41, 'phone'], [228, 43, 'film'], [246, 42, 'sip'], [262, 44, 'free']] as const)
    .map(([d, r, pose], i): Stander => { const [x, z] = at(d, r); const [cx, cz] = pt(ROUND); return { x, y: 0.02, z, yaw: Math.atan2(cx - x, cz - z) + (pose === 'talk' ? (i % 2 ? 1.6 : -1.5) : (i % 3) * 0.4), pose }; }));
  yield 'aria arrivals';
}

function* finish(b: DistrictBuilder): Generator<string> {
  const { f, paints } = works.get(b)!;
  for (const n of ['stone', 'stripes', 'metal', 'plain', 'roofs', 'lobby', 'teal', 'falls'] as const) { f[n].mesh(b, paints[n]); yield `aria ${n}`; }
  f.steel.mesh(b, paints.plain);
  f.water.mesh(b, paints.pool, false);
  f.glass.mesh(b, paints.canopy, false);
  for (const [x, z] of [[-306, 846], [-300, 872], [-303, 812], [-416, 757], [-545, 944]] as const) b.light(0xffe0b0, 14, 22, x - O.x, 7, z - O.z, 0.05);
  yield* Kit.of(b, 'block').finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  return raiseDistrict(tidy, { id: ARIA_BASE.id, zone: ARIA_BASE.zone, origin: O, site: ARIA_BASE.site, seenFrom: 700, paving: null, estimate: { vertices: 60000, geometryMB: 3, canvasMB: 26 }, pieces: [base, spa, hall, theater, garden, comforts, arrival, finish] });
}
