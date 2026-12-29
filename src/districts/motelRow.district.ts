// The old motels of Las Vegas Boulevard between Wyoming and Charleston, each in its own paint: rooms with a door on the yard, galleries with a stair Lou can
// climb, an office that sells, its cars, its sign. Where and how big: motelRowPlan.ts; paints: motelRowArt.ts; signs: motelRowSigns.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import '../world/motelRowCatalogs.ts';
import { Yard } from './boneyardKit.ts';
import { gallery, indent } from './galleryKit.ts';
import { Faces, tint } from './hallKit.ts';
import { Frame, Kit, box, bulbs, hangCell, local, solid, solidRing } from './heroChapelKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { asphalt, bare, cactus, doodles, hibiscus, officeDoor, plaque, railOf, wallOf } from './motelRowArt.ts';
import type { Face } from './motelRowArt.ts';
import { BAY, DEEP, MOTELS, STAIR, districtId } from './motelRowPlan.ts';
import type { Block, Motel, P } from './motelRowPlan.ts';
import { RAISE_MOTEL } from './motelRowSigns.ts';
import { Sheet } from './placeKit.ts';
import type { Cell } from './placeKit.ts';
import { FAN, SHRUB, plant } from './plantingKit.ts';
import { boards, inset, mansard } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { PLANTING_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';

const COLORS = [0xe8e8e4, 0x1c1e22, 0x8d9298, 0x7c1f24, 0x24406e, 0xb9b2a0, 0x3a4a3c, 0xc9ccd0];
const FACE: Readonly<Record<string, Face>> = { d: 'rooms', g: 'rooms', u: 'rooms', w: 'windows', b: 'windows', a: 'arches', o: 'office', k: 'glass', s: 'shop' };

/** A side of a block: its corners, its length, a front whose u runs along it from its first corner. */
function sideOf(bl: Block, i: number, o: { x: number; z: number }): { a: P; c: P; l: number; F: Frame } {
  const [a, c] = [bl.ring[i], bl.ring[(i + 1) % bl.ring.length]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return { a, c, l, F: new Frame(a[0] - o.x, a[1] - o.z, Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l)) };
}
/** Whether an outline turns outward at this corner, not into a yard. */
function convex(ring: readonly P[], i: number): boolean {
  const n = ring.length;
  const [p, q, r] = [ring[(i + n - 1) % n], ring[i], ring[(i + 1) % n]];
  return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) < 0;
}

/** How far a place is from an outline. */
function near(ring: readonly P[], x: number, z: number): number {
  return Math.min(...ring.map((a, i) => {
    const c = ring[(i + 1) % ring.length];
    const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
  }));
}

function* walls(b: DistrictBuilder, m: Motel): Generator<string> {
  const O = m.at;
  const k = Kit.of(b, 'block');
  const sheet = boards(b);
  const rail = sheet.cell(300, 92, railOf(m.rail, m.iron));
  const [slab, post, under, roof, tiles, cap] = Array.from({ length: 6 }, () => new Faces(O));
  const looks = new Map<string, { f: Faces; mat: () => THREE.Material }>();
  const face = (key: string, mat: () => THREE.Material): Faces => {
    let l = looks.get(key);
    if (!l) looks.set(key, (l = { f: new Faces(O), mat }));
    return l.f;
  };
  for (const bl of m.blocks) {
    const skin = m.skins[bl.skin];
    const name = `${m.key} ${bl.skin}`;
    const kinds = [...bl.sides];
    const { floors, eaves, ring } = bl;
    const plain = face(`${name} bare`, () => bare(b, name, skin));
    const wall = (f: Face, fl: readonly number[], e: number): Faces => face(`${name} ${f} ${fl.length} ${e}`, () => wallOf(b, name, skin, f, fl, e));
    const open = (i: number): boolean => kinds[i] === 'g' || kinds[i] === 'u';
    for (const [i, kind] of kinds.entries()) {
      if (kind === 'x') continue;
      const { a, c, l, F } = sideOf(bl, i, O);
      const on = (s: number): P => [a[0] + ((c[0] - a[0]) * s) / l, a[1] + ((c[1] - a[1]) * s) / l];
      if (kind === '.') {
        plain.band([a, c], 0, eaves + 0.1, 8, 8);
        continue;
      }
      if (!open(i)) {
        wall(FACE[kind], floors, eaves).band([a, c], 0, eaves, BAY * 2, eaves, { whole: 2 });
        if (kind === 'b') balconies(b, k, sheet, rail, F, l, floors, m.slab);
        continue;
      }
      const from = kind === 'u' ? floors[1] : 0;
      if (from) wall('arches', [0], from).band([a, c], 0, from, BAY * 2, from, { whole: 2 });
      // (where two galleries meet at an outer corner the second begins behind the first)
      const before = (i + kinds.length - 1) % kinds.length;
      const e0 = open(before) && convex(ring, i) ? DEEP : 0;
      if (e0) plain.band([a, on(e0)], from, eaves + 0.1, 8, 8);
      const bays = Math.max(1, Math.round((l - e0) / BAY));
      const w = (l - e0) / bays;
      const flight = bl.stairs?.find((s) => s[0] === i);
      const way = flight ? stair(b, k, F, flight[1], floors[1], m) : null;
      const gaps = way ? Array.from({ length: bays }, (_, j) => j).filter((j) => e0 + j * w < way[1] && e0 + (j + 1) * w > way[0]) : [];
      const posts = gallery({ wall: wall('rooms', floors, eaves), slab, post, under, sheet, rail, o: O }, a, c, { deep: DEEP, bay: BAY, floors, eaves, arched: bl.arched ?? [], rise: 0.95, ends: [e0, 0], from, rooms: 2, gaps });
      for (const [x, z] of posts) b.collider(x - O.x - 0.13, x - O.x + 0.13, z - O.z - 0.13, z - O.z + 0.13, from, eaves, true);
      for (const y of floors.filter((f) => f > 0.1)) {
        // (a wide box that runs askew is a row of steps: its edge gets small ones of its own, or it would stick out over the stair)
        solid(b, F, e0, l, -DEEP, askew(F) ? -0.4 : 0.06, y - 0.3, y, false);
        if (askew(F)) for (const v of [-0.1, -0.32]) thin(b, F, e0, l, v, y - 0.3, y, false);
        for (let j = 0; j < bays; j++) {
          const [s0, s1] = [e0 + j * w, e0 + (j + 1) * w];
          const parts = way && gaps.includes(j) && y === floors[1] ? [[s0, Math.min(s1, way[0])], [Math.max(s0, way[1]), s1]] : [[s0, s1]];
          for (const [p, q] of parts) {
            if (q - p < 0.2) continue;
            thin(b, F, p, q, -0.12, y, y + 1.02);
            if (gaps.includes(j)) for (const back of [false, true]) {
              const [u, v] = back ? [q, p] : [p, q];
              sheet.quad(rail, F.p(u, y + 1.05, -0.12), F.p(v, y + 1.05, -0.12), F.p(v, y + 0.02, -0.12), F.p(u, y + 0.02, -0.12));
            }
          }
        }
      }
      yield 'motel gallery';
    }
    // solid: the rooms behind the galleries, the roof over all
    const deep = (up: boolean): number[] => kinds.map((q) => (q === 'g' || (up && q === 'u') ? DEEP : 0));
    const low = kinds.includes('u') ? floors[1] : 0;
    const some = kinds.some((_, i) => open(i));
    const at = (r: readonly P[]): [number, number][] => local(r, O).map(([x, z]) => [x, z]);
    if (low) footprintColliders(b, at(ring), 0, low);
    footprintColliders(b, at(some ? indent(ring, deep(true)) : ring), low, eaves + 0.38, 1);
    if (some) solidRing(b, local(ring, O), eaves, eaves + 0.38);
    const rim = inset(ring, -(bl.over ?? 0.14));
    slab.band(rim, eaves + 0.02, eaves + 0.38, 4, 4, { closed: true });
    under.deck(rim, eaves + 0.02, 4, true);
    roof.deck(rim, eaves + 0.38, 4);
    if (m.cap && floors.length > 2) cap.band(rim, eaves + 0.38, eaves + 0.72, 4, 4, { closed: true });
    if (m.cap && floors.length > 2) cap.deck(rim, eaves + 0.72, 4);
    if (bl.hip) tiles.deck(mansard(tiles, rim, eaves + 0.38, eaves + 0.38 + bl.hip[1], bl.hip[0], 4), eaves + 0.38 + bl.hip[1], 4);
    else coolers(k, bl, O, m.cap && floors.length > 2 ? 0.72 : 0.38);
    yield 'motel block';
  }
  for (const { f, mat } of looks.values()) {
    f.mesh(b, mat());
    yield 'motel wall';
  }
  tint(b, slab, m.slab);
  tint(b, post, m.post);
  tint(b, under, 'porch');
  tint(b, roof, m.roof);
  tint(b, tiles, m.roof);
  tint(b, cap, m.cap ?? 0);
  yield 'motel trim';
}

/** Whether a front runs across the axes. */
const askew = (F: Frame): boolean => Math.min(Math.abs(Math.cos(F.yaw)), Math.abs(Math.sin(F.yaw))) > 0.008;
/** What stops him at a rail along a front: one box, or short ones where the front runs askew. */
function thin(b: DistrictBuilder, F: Frame, u0: number, u1: number, v: number, y0: number, y1: number, shut = true): void {
  const [cos, sin] = [Math.abs(Math.cos(F.yaw)), Math.abs(Math.sin(F.yaw))];
  const n = Math.max(1, Math.ceil(((u1 - u0) * Math.min(cos, sin)) / 0.3));
  const half = (u1 - u0) / n / 2;
  for (let i = 0; i < n; i++) {
    const [x, z] = F.g(u0 + half * (2 * i + 1), v);
    const [dx, dz] = [cos * half + 0.05, sin * half + 0.05];
    b.collider(x - dx, x + dx, z - dz, z + dz, y0, y1, shut);
  }
}

/** Air coolers on a flat roof, one over every few rooms. */
function coolers(k: Kit, bl: Block, o: { x: number; z: number }, lift: number): void {
  const R = makeRng(hashString(bl.ring.join('|')));
  bl.ring.forEach((p, i) => {
    const { l, F } = sideOf(bl, i, o);
    if (l < 14 || !'gdwb'.includes(bl.sides[i])) return;
    for (let s = 6 + R() * 4; s < l - 5; s += 13 + R() * 8) box(k.plain, F, s - 0.55, s + 0.55, bl.eaves + lift, bl.eaves + lift + 0.95, -4.2, -3.2, 0xb9bab4);
  });
}

/** A small balcony before every window of the upper floors. */
function balconies(b: DistrictBuilder, k: Kit, sheet: Sheet, rail: Cell, F: Frame, l: number, floors: readonly number[], c: number): void {
  const n = Math.max(1, Math.round(l / BAY));
  const w = l / n;
  for (let i = 0; i < n; i++) for (const y of floors.slice(1)) {
    const [u0, u1, v] = [(i + 0.5) * w - 1.15, (i + 0.5) * w + 1.15, 0.72];
    box(k.plain, F, u0, u1, y - 0.14, y, 0, v, c);
    solid(b, F, u0, u1, 0, v, y - 0.14, y + 0.95);
    for (const back of [false, true]) {
      const [p, q] = back ? [u1, u0] : [u0, u1];
      sheet.quad(rail, F.p(p, y + 0.98, v), F.p(q, y + 0.98, v), F.p(q, y, v), F.p(p, y, v));
      for (const u of [u0, u1]) sheet.quad(rail, F.p(u, y + 0.98, back ? v : 0), F.p(u, y + 0.98, back ? 0 : v), F.p(u, y, back ? 0 : v), F.p(u, y, back ? v : 0));
    }
  }
}

/** A stair along a gallery's front, up to its first floor: treads between two beams, a rail on both sides, a landing. Returns where its landing lies along the side. */
function stair(b: DistrictBuilder, k: Kit, F: Frame, s0: number, top: number, m: Motel): [number, number] {
  const n = Math.round(top / STAIR.rise);
  const rise = top / n;
  const [v0, v1] = [0.1, 0.1 + STAIR.wide];
  const iron = new THREE.Color(m.iron).getHex();
  const s1 = s0 + (n - 1) * STAIR.run;
  const end = s1 + STAIR.landing;
  for (let i = 1; i < n; i++) {
    const [u, y] = [s0 + (i - 1) * STAIR.run, i * rise];
    box(k.plain, F, u - 0.02, u + STAIR.run, y - 0.07, y, v0, v1, 0xbdb8ac);
    solid(b, F, u, u + STAIR.run, v0, v1, Math.max(0, y - 0.9), y, false);
  }
  box(k.plain, F, s1, end, top - 0.14, top, v0 - 0.06, v1, 0xbdb8ac);
  solid(b, F, s1, end, v0 - 0.06, v1, top - 0.3, top, false);
  for (const v of [v0 + 0.04, v1 - 0.04]) k.metal.bar(F.p(s0 - 0.1, 0.02, v), F.p(s1, top - 0.12, v), 0.16, iron);
  for (const [u, v] of [[end - 0.06, v1 - 0.06], [s1 + 0.06, v1 - 0.06]]) {
    box(k.metal, F, u - 0.05, u + 0.05, 0, top + 1, v - 0.05, v + 0.05, iron);
    solid(b, F, u - 0.08, u + 0.08, v - 0.08, v + 0.08, 0, top);
  }
  const bar = (p: readonly [number, number, number], q: readonly [number, number, number]): void => k.metal.bar(F.p(...p), F.p(...q), 0.045, iron);
  for (const v of [v0, v1 - 0.03]) {
    for (const h of [0.95, 0.5]) bar([s0, rise + h, v], [s1, top + h, v]);
    for (let i = 1; i <= n; i += 3) bar([s0 + (i - 1) * STAIR.run, i * rise, v], [s0 + (i - 1) * STAIR.run, i * rise + 0.95, v]);
  }
  for (const h of [0.95, 0.5]) {
    bar([s1, top + h, v1 - 0.03], [end, top + h, v1 - 0.03]);
    bar([end - 0.03, top + h, v0], [end - 0.03, top + h, v1]);
  }
  thin(b, F, s1, end, v1 - 0.04, top, top + 1.02);
  solid(b, F, end - 0.08, end, v0, v1, top, top + 0.98);
  return [s1, end];
}

// ---------------------------------------------------------------- the office, boards, the sign

function* front(b: DistrictBuilder, m: Motel): Generator<string> {
  const O = m.at;
  const k = Kit.of(b, 'block');
  const accent = m.skins[0].door[0];
  const D = new Frame(m.door[0] - O.x, m.door[1] - O.z, m.door[2]);
  for (const u of [-1.02, 1.02]) box(k.plain, D, u - 0.07, u + 0.07, 0, 2.42, 0, 0.14, 0xdedcd4);
  box(k.plain, D, -1.09, 1.09, 2.32, 2.46, 0, 0.14, 0xdedcd4);
  hangCell(k.art, k.art.cell(170, 200, officeDoor(accent)), D, 0, 0.02, 1.9, 2.3, 0.06);
  // (over a porch, or up on the edge of a roof that is too low for one)
  const home = m.blocks.find((q) => near(q.ring, m.door[0], m.door[1]) < 0.4) ?? m.blocks[0];
  const low = home.eaves < 3.5;
  const [sy, sv] = low ? [home.eaves + 0.4, (home.over ?? 0.14) - 0.12] : [2.66, 0.5];
  if (!low) box(k.plain, D, -1.45, 1.45, 2.5, 2.62, 0, 0.95, new THREE.Color(accent).getHex());
  box(k.metal, D, -0.98, 0.98, sy - 0.02, sy + 0.44, sv, sv + 0.1, 0x3a3a3c);
  hangCell(k.art, k.art.cell(170, 40, plaque(['OFFICE'], '#f7f4ea', '#b0221c')), D, 0, sy, 1.9, 0.42, sv + 0.11);
  box(k.lamp, D, -0.3, 0.3, 2.44, 2.5, 0.35, 0.65, 0xffe8c0);
  b.light(0xffd9a0, 1.6, 7, ...D.p(0, 2.3, 0.9), 0);
  const [x, z] = D.g(0, 1.25);
  b.shopSpots.push({ kind: 'store', catalog: districtId(m), hint: m.hint, position: b.toWorld(x, 0, z), radius: 2.4, label: `${m.name} • Office` });
  // what is painted or hung on its walls
  for (const q of m.boards ?? []) {
    const { F } = sideOf(m.blocks[q.on[0]], q.on[1], O);
    const paint = q.paint === 'hibiscus' ? hibiscus : q.paint === 'cactus' ? cactus : q.paint === 'doodles' ? doodles : plaque(q.lines ?? [], q.back ?? '#ffffff', q.ink ?? '#1c1c20', q.font);
    const px = Math.min(420, Math.round(q.w * 90));
    if (!q.paint) box(k.plain, F, q.on[2] - q.w / 2 - 0.05, q.on[2] + q.w / 2 + 0.05, q.on[3] - 0.05, q.on[3] + q.h + 0.05, 0, 0.12, new THREE.Color(q.back ?? '#ffffff').multiplyScalar(0.7).getHex());
    hangCell(k.art, k.art.cell(px, Math.round((px * q.h) / q.w), paint), F, q.on[2], q.on[3], q.w, q.h, q.paint ? 0.05 : 0.13);
  }
  if (m.bulbs) for (const [n, i] of m.bulbs) {
    const { l, F } = sideOf(m.blocks[n], i, O);
    bulbs(k.lamp, F, [[0, m.blocks[n].eaves + 0.2], [l, m.blocks[n].eaves + 0.2]], (m.blocks[n].over ?? 0.14) + 0.03, 0.4, 0.06);
  }
  EXTRA[m.key]?.(b, k, m);
  yield 'motel office';
  const y = new Yard(b, true);
  const art = new Sheet(b, 512, true);
  for (const [sx, sz, yaw, which] of [[...m.sign, m.key] as const, ...(m.more ?? [])]) {
    const F = new Frame(sx - O.x, sz - O.z, yaw);
    const [raise, light] = RAISE_MOTEL[which];
    raise({ y, art, F, wide: 2.2 });
    for (const v of [2.6, -2.6]) b.light(light, 2.2, 15, ...F.p(0, 4.6, v), 0);
    yield 'motel sign';
  }
  yield* y.finish();
  yield* art.build(0, 0.8, { side: THREE.DoubleSide, roughness: 0.55, alphaTest: 0.4 });
}

type Extra = (b: DistrictBuilder, k: Kit, m: Motel) => void;
const EXTRA: Readonly<Record<string, Extra>> = {
  /** White posts that lean out over the terrace, a white rail between them. */
  thunderbird: (b, k, m) => {
    const line: P[] = [[2099.8, -4535.6], [2102.4, -4525.6], [2125.6, -4525.4]];
    for (let i = 0; i < 2; i++) {
      const [a, c] = [line[i], line[i + 1]];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const F = new Frame(a[0] - m.at.x, a[1] - m.at.z, Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l));
      const n = Math.round(l / 3.4);
      for (let j = 0; j <= n; j++) {
        const u = (j * l) / n;
        k.plain.bar(F.p(u, 0, 0), F.p(u, 3.7, 0.7), 0.2, 0xf2f1ec);
        solid(b, F, u - 0.14, u + 0.14, -0.14, 0.3, 0, 1.6);
      }
      for (const y of [3.35, 2.9]) k.plain.bar(F.p(0, y, 0.6), F.p(l, y, 0.6), 0.1, 0xf2f1ec);
    }
  },
  /** The grey tower with the ends of its beams, two red umbrellas on the grass behind an iron fence. */
  'super-8': (b, k, m) => {
    const F = new Frame(m.sign[0] - m.at.x, m.sign[1] - m.at.z, m.sign[2]);
    box(k.plain, F, -2.3, 2.3, 0, 10.6, -2, 0, 0xaebabe);
    solid(b, F, -2.3, 2.3, -2, 0, 0, 10.6);
    for (let i = 0; i < 6; i++) box(k.plain, F, -2 + i * 0.75, -1.8 + i * 0.75, 9.7, 9.92, 0, 0.55, 0x9aa6aa);
    hangCell(k.art, k.art.cell(400, 340, doodles), F, 0, 0.15, 4.4, 3.8, 0.03);
    const at = (x: number, z: number): [number, number] => [x - m.at.x, z - m.at.z];
    for (const [x, z] of [[2130.4, -4564.4], [2130.6, -4561]] as const) {
      const [u, v] = at(x, z);
      k.metal.post(u, v, 0.03, 0, 2.5, 0xd8d8d4, 6);
      k.plain.post(u, v, 1.45, 2.05, 2.6, 0xd62a30, 8, 0.05);
      k.plain.post(u, v, 0.5, 0.7, 0.75, 0xe8e6e0, 10);
      b.collider(u - 0.45, u + 0.45, v - 0.45, v + 0.45, 0, 0.75, true);
    }
    const fence: P[] = [[2135, -4566], [2127.6, -4566], [2127.6, -4559.6], [2135, -4559.6]];
    for (let i = 0; i < 3; i++) {
      const [[x0, z0], [x1, z1]] = [at(...fence[i]), at(...fence[i + 1])];
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.16);
      for (let j = 0; j <= n; j++) k.metal.bar([x0 + ((x1 - x0) * j) / n, 0.02, z0 + ((z1 - z0) * j) / n], [x0 + ((x1 - x0) * j) / n, 1, z0 + ((z1 - z0) * j) / n], 0.025, 0x1c1d20);
      for (const y of [0.15, 1]) k.metal.bar([x0, y, z0], [x1, y, z1], 0.04, 0x1c1d20);
      // (its gate stands open by the tower)
      b.collider(Math.min(x0, x1) - 0.06, Math.max(x0, x1) + 0.06, Math.min(z0, z1) - 0.06, Math.max(z0, z1) + 0.06, 0, 1, false);
    }
  },
  /** The white arch over the way into the court, from the chapel's corner to the smoke shop. */
  oasis: (b, k, m) => {
    const [p, q]: [P, P] = [[1776.1, -3914.9], [1774.8, -3906.9]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = new Frame(p[0] - m.at.x, p[1] - m.at.z, Math.atan2(-(q[1] - p[1]) / l, (q[0] - p[0]) / l));
    box(k.plain, F, -0.6, l + 0.4, 4.7, 5.9, -3.4, 0.35, 0xf0ede4);
    box(k.plain, F, -0.7, l + 0.5, 5.9, 6.05, -3.5, 0.45, 0x5a5e66);
    solid(b, F, -0.6, l + 0.4, -3.4, 0.35, 4.7, 6.05);
    box(k.lamp, F, l / 2 - 0.5, l / 2 + 0.5, 4.64, 4.7, -1.8, -1.4, 0xffe8c0);
    b.light(0xffe0b0, 2, 9, ...F.p(l / 2, 4.2, -1.5), 0);
  },
};

// ---------------------------------------------------------------- the yard

function* yard(b: DistrictBuilder, m: Motel, road: Lanes): Generator<string> {
  const O = m.at;
  const k = Kit.of(b, 'block');
  const [paved, lawn] = [new Faces(O), new Faces(O)];
  for (const r of m.yards ?? []) paved.deck(r, 0.02, 4);
  for (const r of m.lawns ?? []) lawn.deck(r, 0.03, 4);
  paved.mesh(b, asphalt(b), false);
  lawn.mesh(b, std(b, { color: 0x4c7a30, roughness: 1 }), false);
  const R = makeRng(hashString(`${m.key} cars`));
  const cars: LotCar[] = [];
  for (const [x, z, dx, dz, n, yaw] of m.cars ?? []) for (let i = 0; i <= n; i++) {
    const [cx, cz] = [x + dx * i, z + dz * i];
    // the line between two places, then the car
    const F = new Frame(cx - dx / 2 - O.x, cz - dz / 2 - O.z, yaw);
    if (!road.blocks(cx - dx / 2, cz - dz / 2, 2.3)) box(k.plain, F, -0.06, 0.06, 0.022, 0.034, -2.3, 2.3, 0xd9d6cc, false);
    if (i === n || R() > 0.62 || road.blocks(cx, cz, 2.4)) continue;
    cars.push({ x: cx - O.x + (R() - 0.5) * 0.2, z: cz - O.z, yaw: yaw + (R() < 0.25 ? Math.PI : 0), kind: R() < 0.55 ? 0 : R() < 0.7 ? 1 : 3, color: COLORS[Math.floor(R() * COLORS.length)] });
  }
  plantLotCars(b, cars);
  yield 'motel cars';
  const green: number[] = [];
  for (const [x, z, h] of m.palms ?? []) green.push(FAN, x, z, h);
  for (const [x, z, s] of m.shrubs ?? []) green.push(SHRUB, x, z, s);
  if (green.length) yield* plant(b, green, O, (x, z, r) => road.blocks(x, z, r));
  const POSES = ['phone', 'talk', 'pockets', 'sip', 'free'] as const;
  standers(b, 'motel', (m.folk ?? []).filter(([x, z]) => !road.blocks(x, z, 0.5)).map(([x, z, yaw], i) => ({ x: x - O.x, y: 0, z: z - O.z, yaw, pose: POSES[(i + hashString(m.key)) % POSES.length] })));
  yield 'motel people';
  yield* k.finish();
  yield* boards(b).build(0.1, 0.9, { roughness: 0.5, alphaTest: 0.4, side: THREE.DoubleSide });
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  const open = await clearing(registry);
  const ids: string[] = [];
  for (const m of MOTELS) {
    const all: P[] = [...m.blocks.flatMap((q) => q.ring), [m.sign[0], m.sign[1]], ...(m.yards ?? []).flat(), ...(m.lawns ?? []).flat(), ...(m.cars ?? []).flatMap(([x, z, dx, dz, n]): P[] => [[x, z], [x + dx * n, z + dz * n]])];
    const [xs, zs] = [all.map((p) => p[0]), all.map((p) => p[1])];
    ids.push(...await raiseDistrict(open, {
      id: districtId(m),
      zone: m.name,
      origin: m.at,
      site: { x0: Math.min(...xs) - 5, x1: Math.max(...xs) + 5, z0: Math.min(...zs) - 5, z1: Math.max(...zs) + 5 },
      seenFrom: 30,
      near: PLANTING_NEAR,
      paving: null,
      estimate: { vertices: 40000, geometryMB: 4, canvasMB: 20 },
      pieces: [(q) => walls(q, m), (q) => front(q, m), (q) => yard(q, m, road)],
    }));
  }
  return ids;
}
