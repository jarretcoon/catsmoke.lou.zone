// AREA15 (`?district=heroAreaFifteen`), the warehouse of odd things west of Interstate 15: one long slate-dark box with a small lamp over every panel, its name at
// one end and its place on the globe at the other, and in the middle a white portal with a bent strip of red light on it. Before it, across the drive, the
// walled yard of art. (The pieces in the yard are this game's own: the real ones belong to the people who made them.) The doors open on the Spine
// (insideArea15.district.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ALONG, DOOR, OUT, atFront } from '../realMap/area15Facts.ts';
import '../world/area15Catalogs.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, dockWall, forecourt, outward, tint, words } from './hallKit.ts';
import type { V } from './hallKit.ts';
import { PANEL, boxCoat, gabion, pearl, portal, rust, scales, setts, slate } from './heroArea15Art.ts';
import { ARCH, BOX, CATS, CHEVRON, DRIVE, EARS, FOLK, HOUSE, LAMPS, ORIGIN, PALMS, PORTAL, SIDE_DOORS, SIGN, SLEEPER, TAIL, TALL, WALK, YARD } from './heroArea15Plan.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { SANS, SCRIPT, Sheet, fill, shop, type } from './placeKit.ts';
import { clearSolid, raiseDistrict, roofFloor } from './rowKit.ts';
import { slantSolid } from './slantSolid.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const RED = 0xff2a1e;
type P = [number, number];
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const at = (s: number, out: number): P => [...atFront(s, out)] as P;
/** A place in the front's terms, in world metres, `y` up. */
const v = (s: number, y: number, out: number): V => [at(s, out)[0], y, at(s, out)[1]];
/** The same in the district's own numbers. */
const p3 = (s: number, y: number, out: number): THREE.Vector3 => new THREE.Vector3(X(at(s, out)[0]), y, Z(at(s, out)[1]));
/** How far the front turns from due south: what stands square to it is turned by this. */
const YAW = Math.atan2(OUT[0], OUT[1]);

const sheets = new WeakMap<DistrictBuilder, Sheet>();
function boards(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, true)));
  return s;
}
/** A block along the front (its long side beside it), or straight out from it. */
const block = (f: Faces, s: number, out: number, half: number, thick: number, y0: number, y1: number, tile = 4, turned = false): void => {
  const [x, z] = at(s, out);
  const [ux, uz] = turned ? OUT : ALONG;
  f.bar(x, z, ux, uz, half, thick, y0, y1, tile);
};
const blockSolid = (b: DistrictBuilder, s: number, out: number, half: number, thick: number, y1: number, turned = false, y0 = 0): void => {
  const [x, z] = at(s, out);
  const [ux, uz] = turned ? OUT : ALONG;
  slantSolid(b, X(x), Z(z), ux, uz, half, thick, y1, y0);
};

// ---------------------------------------------------------------- the house

function* house(b: DistrictBuilder, glow: Glow): Generator<string> {
  const ring = HOUSE.map((p): P => [...p]);
  const [front, plain, roof, cap] = Array.from({ length: 4 }, () => new Faces(O));
  // the front, west to east, open at the way in; then round by the east and the north, where the trucks come
  const gap = 2.9;
  const line = (s0: number, s1: number): P[] => [at(s0, 0), at(s1, 0)];
  const [west, east] = [ring[0], ring[ring.length - 1]];
  const end = (q: P): number => (q[0] - DOOR.x) * ALONG[0] + (q[1] - DOOR.z) * ALONG[1];
  const [a, e] = [end(west), end(east)];
  front.band([west, at(-gap, 0)], 0, TALL, PANEL, TALL);
  front.band([at(gap, 0), east], 0, TALL, PANEL, TALL);
  front.band(line(-gap, gap), 3.9, TALL, PANEL, TALL, { from: 3.9 / TALL });
  front.band(ring.slice(0, 5), 0, TALL, PANEL, TALL, { flip: true });
  front.band(ring.slice(10), 0, TALL, PANEL, TALL, { flip: true });
  plain.band(ring.slice(4, 11), 0, TALL, 12, TALL, { flip: true });
  yield 'walls';
  roof.deck(ring, TALL - 0.7, 8);
  roof.band([...ring, ring[0]], TALL - 0.7, TALL, 8, 8);
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > 1) cap.bar((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / l, (q[1] - p[1]) / l, l / 2 + 0.1, 0.18, TALL - 0.02, TALL + 0.14, 4);
  }
  yield 'roof';
  // machines on the roof, in rows
  const units = new Faces(O);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    if ((i * 5 + j * 3) % 7 === 0) continue;
    const [x, z] = at(-31 + i * 12.6 - 3.6 * (i % 2), -12 - j * 15.4);
    const [w, d, h] = [1.4 + (j % 3) * 0.5, 1 + (i % 2) * 0.4, 1.3 + ((i + j) % 3) * 0.35];
    units.bar(x, z, ALONG[0], ALONG[1], w, d, TALL - 0.7, TALL - 0.7 + h, 4);
    slantSolid(b, X(x), Z(z), ALONG[0], ALONG[1], w, d, TALL - 0.7 + h, TALL - 0.7);
  }
  front.mesh(b, slate(b));
  plain.mesh(b, dockWall(b, { base: '#41484e', joint: '#22272b', tall: TALL }));
  tint(b, roof, 0x9a9a98);
  tint(b, cap, 0x23282c);
  tint(b, units, 0xb8bbbb);
  yield 'machines';
  // solid: all of it, but for the strip behind the doors' wall, which has finer steps
  clearSolid(b, ring, O, 0, TALL - 0.75, [], 1);
  roofFloor(b, ring, O, TALL - 0.7);
  clearSolid(b, [at(a + 0.5, 0), at(-gap - 6, 0), at(-gap - 6, -1.4), at(a + 0.5, -1.4)], O, 0, TALL, [], 0.5);
  clearSolid(b, [at(-gap - 6, 0), at(gap + 6, 0), at(gap + 6, -1.4), at(-gap - 6, -1.4)], O, 0, TALL, [], 0.35);
  clearSolid(b, [at(gap + 6, 0), at(e - 0.5, 0), at(e - 0.5, -1.4), at(gap + 6, -1.4)], O, 0, TALL, [], 0.5);
  yield 'solid house';
  // its name, large, and where on the globe it is
  const [w0, w1] = [v(-33.4, 6.7, 0.1), v(31, 9, 0.1)];
  words(boards(b), O, 'AREA15', w0, ALONG[0], ALONG[1], 3.1, { color: '#f4f6f7', px: 150 });
  words(boards(b), O, "36°07'55\"N 115°10'55\"W", w1, ALONG[0], ALONG[1], 1.05, { color: '#e6eaec' });
  // two doors that are not the way in
  const [leaf, frame] = [new Faces(O), new Faces(O)];
  for (const s of SIDE_DOORS) {
    block(leaf, s, 0.03, 1.5, 0.06, 0, 3.3);
    for (const k of [-1.55, 0, 1.55]) block(frame, s + k, 0.1, 0.06, 0.06, 0, 3.4);
    block(frame, s, 0.1, 1.62, 0.06, 3.3, 3.42);
    words(boards(b), O, 'WRONG DOOR', v(s, 3.58, 0.08), ALONG[0], ALONG[1], 0.24, { color: '#e6eaec' });
    glow.point(p3(s, 2.4, 1).x, 2.4, p3(s, 2.4, 1).z, new THREE.Color(0x6a3cff));
  }
  tint(b, leaf, 0x2a2440);
  tint(b, frame, 0x15181b);
  yield 'names';
}

// ---------------------------------------------------------------- the white portal

function* entrance(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { foot, top, h, deep } = PORTAL;
  const [white, inner, light, leaf, frame, red] = Array.from({ length: 6 }, () => new Faces(O));
  // its face: a tall tapered slab with a round bite out of the foot
  const lift = Math.asin(ARCH.y / ARCH.r);
  const arc = Array.from({ length: 23 }, (_, i) => {
    const t = Math.PI + lift - ((Math.PI + 2 * lift) * i) / 22;
    return [Math.cos(t) * ARCH.r, ARCH.y + Math.sin(t) * ARCH.r] as P;
  });
  arc[0][1] = arc[22][1] = 0;
  const shape: P[] = [[-foot, 0], ...arc, [foot, 0], [top, h], [-top, h]];
  const flat = shape.map(([s, y]) => new THREE.Vector2(s, y));
  for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const q = t.map((i) => flat[i]);
    if ((q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x) < 0) q.reverse();
    white.tri(v(q[0].x, q[0].y, deep), v(q[1].x, q[1].y, deep), v(q[2].x, q[2].y, deep), ...(q.map((c) => [c.x / 8, c.y / 8]) as [P, P, P]));
  }
  white.quad(v(foot, 0, deep), v(foot, 0, -0.1), v(top, h, -0.1), v(top, h, deep), 0, 0.2, 0, 1.6);
  white.quad(v(-foot, 0, -0.1), v(-foot, 0, deep), v(-top, h, deep), v(-top, h, -0.1), 0, 0.2, 0, 1.6);
  white.quad(v(-top, h, deep), v(top, h, deep), v(top, h, -1.2), v(-top, h, -1.2), 0, 0.7, 0, 0.3);
  white.quad(v(top, TALL, -1.2), v(-top, TALL, -1.2), v(-top, h, -1.2), v(top, h, -1.2), 0, 0.7, 0, 0.2);
  for (const s of [-1, 1]) {
    const [p, q] = [v(s * (top + 0.02), TALL, 0), v(s * (top + 0.02), TALL, -1.2)];
    const [r, t] = [v(s * top, h, -1.2), v(s * top, h, 0)];
    if (s > 0) white.quad(p, q, r, t, 0, 0.2, 0, 0.2);
    else white.quad(q, p, t, r, 0, 0.2, 0, 0.2);
  }
  // the round way in: its lining, and behind it the wall with the doors
  for (let i = 1; i < arc.length; i++) {
    const [p, q] = [arc[i - 1], arc[i]];
    inner.quad(v(p[0], p[1], deep), v(p[0], p[1], 0), v(q[0], q[1], 0), v(q[0], q[1], deep));
  }
  const { half, h: high } = DOOR;
  const back: P[] = [...arc.map((q): P => [q[0], q[1]]), [half, 0], [half, high], [-half, high], [-half, 0]];
  const flat2 = back.map(([s, y]) => new THREE.Vector2(s, y));
  for (const t of THREE.ShapeUtils.triangulateShape(flat2, [])) {
    const q = t.map((i) => flat2[i]);
    if ((q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x) < 0) q.reverse();
    inner.tri(v(q[0].x, q[0].y, 0.02), v(q[1].x, q[1].y, 0.02), v(q[2].x, q[2].y, 0.02));
  }
  // two leaves, shut until the Spine is there (its boxes take them away)
  for (const s of [-1, 1]) {
    block(leaf, (s * half) / 2, -0.06, half / 2 - 0.02, 0.04, 0.01, high - 0.02);
    block(frame, s * 0.22, 0, 0.03, 0.05, 0.9, 1.5);
  }
  for (const s of [-half - 0.05, half + 0.05]) block(frame, s, 0.1, 0.06, 0.08, 0, high);
  block(frame, 0, 0.1, half + 0.11, 0.08, high, high + 0.12);
  yield 'portal';
  // the bent strip of light, in a raised frame
  const { foot: cf, y: y0, tip, wide } = CHEVRON;
  const leg = (f: Faces, s: number, inset: number, out: number, w: number): void => {
    const run = Math.hypot(cf, tip - y0);
    const across = (w * run) / (tip - y0);
    const [f0, t0] = [cf - inset, tip - (inset * (tip - y0)) / cf];
    const q = [v(s * f0, y0, out), v(s * (f0 - across), y0, out), v(0, t0 - (across * (tip - y0)) / cf, out), v(0, t0, out)] as const;
    if (s > 0) f.quad(q[1], q[0], q[3], q[2]);
    else f.quad(q[0], q[1], q[2], q[3]);
  };
  const ridge = (inset: number, face: number): void => {
    // the frame's own sides, so that it stands off the slab
    for (const s of [-1, 1]) {
      const [f0, t0] = [cf - inset, tip - (inset * (tip - y0)) / cf];
      const q = [v(s * f0, y0, deep), v(s * f0, y0, deep + 0.3), v(0, t0, deep + 0.3), v(0, t0, deep)] as const;
      if (s * face > 0) white.quad(q[1], q[0], q[3], q[2]);
      else white.quad(q[0], q[1], q[2], q[3]);
    }
  };
  for (const s of [-1, 1]) {
    leg(white, s, 0, deep + 0.3, wide * 0.3);
    leg(white, s, wide * 0.75, deep + 0.3, wide * 0.3);
    leg(light, s, wide * 0.2, deep + 0.22, wide * 0.62);
  }
  ridge(0, 1);
  ridge(wide * 1.12, -1);
  for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) {
    const k = i / 6;
    const q = p3(s * (cf - 0.3) * (1 - k), y0 + (tip - y0) * k, deep + 0.5);
    glow.point(q.x, q.y, q.z, new THREE.Color(RED));
  }
  yield 'light';
  // two cats in red, sitting, each on its block
  const cats = new Pile();
  for (const [s, out] of CATS) {
    block(red, s, out, 0.62, 0.62, 0, 0.95);
    blockSolid(b, s, out, 0.62, 0.62, 2.6);
    const c = p3(s, 0.95, out);
    const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0): void => {
      g.rotateX(rx);
      g.rotateZ(rz);
      g.translate(x, y, z);
      g.rotateY(YAW);
      cats.add(g, c.x, c.y, c.z);
    };
    put(new THREE.SphereGeometry(0.42, 10, 8).scale(1, 1.35, 1.05), 0, 0.5, -0.06);
    put(new THREE.SphereGeometry(0.28, 10, 8).scale(1, 1.3, 0.9), 0, 0.92, 0.12);
    put(new THREE.SphereGeometry(0.31, 10, 8).scale(1.05, 0.92, 0.95), 0, 1.42, 0.16);
    put(new THREE.SphereGeometry(0.12, 8, 6), 0, 1.34, 0.42);
    for (const k of [-1, 1]) {
      put(new THREE.ConeGeometry(0.13, 0.3, 4), k * 0.19, 1.74, 0.12, 0, -k * 0.16);
      put(new THREE.CylinderGeometry(0.09, 0.1, 0.72, 7), k * 0.15, 0.36, 0.36);
      put(new THREE.SphereGeometry(0.13, 7, 5).scale(1, 0.6, 1.4), k * 0.15, 0.07, 0.45);
    }
    for (let i = 0; i < 7; i++) put(new THREE.SphereGeometry(0.1 - i * 0.006, 6, 5), 0.4 + Math.sin(i * 0.5) * 0.14, 0.1 + i * 0.04, -0.3 + i * 0.13);
  }
  tint(b, cats, 0xd41f1a);
  tint(b, red, 0xc01a16);
  white.mesh(b, portal(b));
  tint(b, inner, 'under');
  tint(b, leaf, 0x8d979d);
  tint(b, frame, 0x23282c);
  light.mesh(b, redLight(b));
  // solid: the slab on both sides of the way in, and over it
  clearSolid(b, [at(-foot, 0), at(-ARCH.r + 0.1, 0), at(-ARCH.r + 0.1, deep), at(-foot, deep)], O, 0, 4, [], 0.35);
  clearSolid(b, [at(ARCH.r - 0.1, 0), at(foot, 0), at(foot, deep), at(ARCH.r - 0.1, deep)], O, 0, 4, [], 0.35);
  clearSolid(b, [at(-5, 0), at(5, 0), at(5, deep), at(-5, deep)], O, 4, h, [], 0.5);
  const q = p3(0, 3.6, 0.7);
  glow.point(q.x, q.y, q.z, new THREE.Color(0xfff0dc));
  yield 'solid portal';
}

const kept = new WeakMap<DistrictBuilder, THREE.MeshStandardMaterial>();
/** The strip's own red: pink by day, and it lights the portal at night. */
function redLight(b: DistrictBuilder): THREE.MeshStandardMaterial {
  let m = kept.get(b);
  if (!m) {
    m = b.res.material(new THREE.MeshStandardMaterial({ color: 0xff5a50, emissive: RED, roughness: 0.4 }));
    b.nightMaterials.push({ mat: m, day: 0.55, night: 2.6 });
    kept.set(b, m);
  }
  return m;
}

// ---------------------------------------------------------------- the walk, the drive and the walled yard

function* yard(b: DistrictBuilder): Generator<string> {
  const [walk, drive, paint, curb, path, floor, stones, coping, beds] = Array.from({ length: 9 }, () => new Faces(O));
  walk.deck([at(-41.6, 0), at(-41.6, WALK), at(42, WALK), at(42, 0)], 0.012, 6);
  drive.deck([at(-41.6, WALK), at(-41.6, DRIVE), at(42, DRIVE), at(42, WALK)], 0.008, 8);
  curb.deck([at(-41.6, WALK - 0.16), at(-41.6, WALK + 0.02), at(42, WALK + 0.02), at(42, WALK - 0.16)], 0.018, 4);
  for (let i = 0; i < 9; i++) paint.deck([at(-2.6 + i * 0.65, WALK + 0.6), at(-2.6 + i * 0.65, DRIVE - 0.2), at(-2.3 + i * 0.65, DRIVE - 0.2), at(-2.3 + i * 0.65, WALK + 0.6)], 0.02, 4);
  const { south, north, wall, neck, gate } = YARD;
  // paved from wall to wall; the way in from the south is plain concrete
  floor.deck([at(north.s0, north.out0), at(north.s0, north.out1), at(south.s0, south.out0), at(south.s0, south.out1), at(south.s1, south.out1), at(south.s1, south.out0), at(north.s1, north.out1), at(north.s1, north.out0)], 0.03, 4);
  path.deck([at(neck.s0, south.out1 - neck.deep), at(neck.s0, south.out1 + 1.2), at(neck.s1, south.out1 + 1.2), at(neck.s1, south.out1 - neck.deep)], 0.036, 4);
  path.deck([at(gate.s0, DRIVE), at(gate.s0, north.out0 + 0.4), at(gate.s1, north.out0 + 0.4), at(gate.s1, DRIVE)], 0.034, 4);
  for (const [s0, s1, o0, o1] of [[south.s0 - 1, south.s0, south.out0, south.out1], [south.s1, south.s1 + 1, south.out0, south.out1], [north.s0 - 1, north.s0, north.out0, north.out1], [north.s1, north.s1 + 1, north.out0, north.out1]]) beds.deck([at(s0, o0), at(s0, o1), at(s1, o1), at(s1, o0)], 0.028, 3);
  yield 'ground';
  // walls of stones in wire, a steel lip on top
  const run = (s0: number, o0: number, s1: number, o1: number): void => {
    const turned = s0 === s1;
    const half = (turned ? Math.abs(o1 - o0) : Math.abs(s1 - s0)) / 2 + (turned ? 0 : wall.thick);
    const [s, out] = [(s0 + s1) / 2, (o0 + o1) / 2];
    block(stones, s, out, half, wall.thick, 0, wall.h, 2, turned);
    block(coping, s, out, half + 0.03, wall.thick + 0.03, wall.h, wall.h + 0.04, 4, turned);
    blockSolid(b, s, out, half, wall.thick, wall.h, turned);
  };
  run(south.s0, south.out0, south.s0, south.out1);
  run(south.s1, south.out0, south.s1, south.out1);
  run(north.s0, north.out0, north.s0, north.out1);
  run(north.s1, north.out0, north.s1, north.out1);
  run(south.s0, south.out1, neck.s0, south.out1);
  run(neck.s1, south.out1, south.s1, south.out1);
  run(neck.s0, south.out1 - neck.deep, neck.s0, south.out1);
  run(neck.s1, south.out1 - neck.deep, neck.s1, south.out1);
  run(south.s0, south.out0, north.s0, north.out1);
  run(north.s1, north.out1, south.s1, south.out0);
  run(north.s0, north.out0, gate.s0, north.out0);
  run(gate.s1, north.out0, north.s1, north.out0);
  walk.mesh(b, forecourt(b, '#9f9d98', '#83817c'), true);
  tint(b, drive, 0x55585b);
  tint(b, paint, 0xe8e8e4);
  tint(b, curb, 0xb3261c);
  tint(b, path, 0xa6a49f);
  tint(b, beds, 0xa58a6c);
  floor.mesh(b, setts(b), true);
  stones.mesh(b, gabion(b));
  tint(b, coping, 0x4a4138);
  yield 'yard';
}

// ---------------------------------------------------------------- what stands in the yard

function* art(b: DistrictBuilder, glow: Glow): Generator<string> {
  // two ears of glass to walk under: shards along the outline of a cat's head
  const glass = new Faces(O);
  const outline: P[] = [[-2.9, 0], [-3.3, 1.5], [-3.2, 3], [-2.9, 4.6], [-2.5, 6.1], [-1.5, 5], [-0.6, 4.5], [0.6, 4.5], [1.5, 5], [2.5, 6.1], [2.9, 4.6], [3.2, 3], [3.3, 1.5], [2.9, 0]];
  let n = 0;
  const shard = (c: V, d: readonly [number, number, number], len: number, r: number): void => {
    // a three-sided spike from c along d (s, y, out)
    const [ds, dy, dn] = d;
    const side = Math.abs(dy) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cross = (a: readonly number[], q: readonly number[]): number[] => [a[1] * q[2] - a[2] * q[1], a[2] * q[0] - a[0] * q[2], a[0] * q[1] - a[1] * q[0]];
    const u = cross(d, side);
    const ul = Math.hypot(...u) || 1;
    const w = cross(d, u.map((k) => k / ul));
    const base = [0, 1, 2].map((i) => {
      const a = i * 2.094 + n;
      return [0, 1, 2].map((k) => c[k] + ((u[k] / ul) * Math.cos(a) + w[k] * Math.sin(a)) * r) as unknown as V;
    });
    const tip: V = [c[0] + ds * len, c[1] + dy * len, c[2] + dn * len];
    const q = (n % 9) / 9;
    for (let i = 0; i < 3; i++) glass.tri(base[i], base[(i + 1) % 3], tip, [q, 0], [q + 0.3, 0.1], [q + 0.15, 1]);
    n++;
  };
  for (let i = 1; i < outline.length; i++) {
    const [p, q] = [outline[i - 1], outline[i]];
    const m = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.55);
    for (let j = 0; j < m; j++) {
      const [s, y] = [p[0] + ((q[0] - p[0]) * (j + 0.5)) / m, p[1] + ((q[1] - p[1]) * (j + 0.5)) / m];
      const c = v(EARS.s + s, Math.max(0.25, y), EARS.out);
      const l = Math.hypot(s, y - 2.4) || 1;
      const [os, oy] = [s / l, (y - 2.4) / l];
      for (const k of [-1, 0, 1]) {
        const dir: [number, number, number] = [os * 0.8 * ALONG[0] + OUT[0] * k * 0.75, oy * 0.8 + 0.12, os * 0.8 * ALONG[1] + OUT[1] * k * 0.75];
        const dl = Math.hypot(...dir);
        shard(c, [dir[0] / dl, dir[1] / dl, dir[2] / dl], (k ? 0.75 : 1.15) + ((i * 7 + j * 5) % 4) * 0.12, 0.34);
      }
      // and back into itself, so that it is closed from beneath
      shard(c, [-os * ALONG[0], -oy, -os * ALONG[1]], 0.42, 0.36);
    }
    yield 'ears';
  }
  glass.mesh(b, pearl(b));
  for (const s of [-1, 1]) {
    blockSolid(b, EARS.s + s * 3.1, EARS.out, 0.45, 0.45, 4);
    const q = p3(EARS.s + s * 2.4, 4.6, EARS.out);
    glow.point(q.x, q.y, q.z, new THREE.Color(s < 0 ? 0xff9ad8 : 0x8fe8ff));
  }
  // the steel box: a window in its side, somebody in it who sells
  const { s, out0, out1, half, h, window: win } = BOX;
  const [coat, dark, trim] = [new Faces(O), new Faces(O), new Faces(O)];
  const mid = (win[0] + win[1]) / 2;
  const [sill, head] = [1.05, 2.3];
  const side = (o0: number, o1: number, y0: number, y1: number): void => {
    const u = (o: number): number => (o - out0) / (out1 - out0);
    coat.quad(v(s + half, y0, o1), v(s + half, y0, o0), v(s + half, y1, o0), v(s + half, y1, o1), u(o1), u(o0), y0 / h, y1 / h);
  };
  side(out0, win[0], 0.12, h);
  side(win[1], out1, 0.12, h);
  side(win[0], win[1], 0.12, sill);
  side(win[0], win[1], head, h);
  coat.quad(v(s - half, 0.12, out0), v(s - half, 0.12, out1), v(s - half, h, out1), v(s - half, h, out0));
  coat.quad(v(s - half, 0.12, out1), v(s + half, 0.12, out1), v(s + half, h, out1), v(s - half, h, out1), 0, 0.27);
  coat.quad(v(s + half, 0.12, out0), v(s - half, 0.12, out0), v(s - half, h, out0), v(s + half, h, out0), 0, 0.27);
  dark.deck([at(s - half, out0), at(s - half, out1), at(s + half, out1), at(s + half, out0)], h, 4);
  // inside the window: back, ends, a lit ceiling and the floor he stands on
  dark.quad(v(s - half + 0.1, 0.3, win[1]), v(s - half + 0.1, 0.3, win[0]), v(s - half + 0.1, head, win[0]), v(s - half + 0.1, head, win[1]));
  dark.quad(v(s - half, 0.3, win[0]), v(s + half, 0.3, win[0]), v(s + half, head, win[0]), v(s - half, head, win[0]));
  dark.quad(v(s + half, 0.3, win[1]), v(s - half, 0.3, win[1]), v(s - half, head, win[1]), v(s + half, head, win[1]));
  dark.deck([at(s - half, win[0]), at(s - half, win[1]), at(s + half, win[1]), at(s + half, win[0])], 0.3, 4);
  const lamp = new Faces(O);
  lamp.deck([at(s - half, win[0]), at(s - half, win[1]), at(s + half, win[1]), at(s + half, win[0])], head - 0.01, 4, true);
  tint(b, lamp, 'lamp');
  block(trim, s + half + 0.16, mid, (win[1] - win[0]) / 2 + 0.1, 0.3, sill - 0.06, sill, 4, true);
  block(trim, s + half + 0.42, mid, (win[1] - win[0]) / 2 + 0.2, 0.44, head + 0.06, head + 0.12, 4, true);
  blockSolid(b, s, (out0 + out1) / 2, (out1 - out0) / 2, half, h, true);
  blockSolid(b, s + half + 0.16, mid, (win[1] - win[0]) / 2 + 0.1, 0.3, sill, true);
  const board = boards(b).cell(440, 70, (g, w, hh, night) => {
    fill(g, night ? '#1a0a28' : '#2a1238', 0, 0, w, hh);
    type(g, 'BOXED LUNCH', w / 2, hh * 0.4, w * 0.9, hh * 0.52, { font: SANS, color: night ? '#ffd070' : '#ffe2a0' });
    type(g, 'THE BOX IS NOT INCLUDED', w / 2, hh * 0.8, w * 0.8, hh * 0.2, { font: SANS, color: '#f4ece0' });
  });
  const q = (o: number, y: number): V => {
    const [x, z] = at(s + half + 0.03, o);
    return [X(x), y, Z(z)];
  };
  boards(b).quad(board, q(win[1] - 0.6, h - 0.02), q(win[0] + 0.6, h - 0.02), q(win[0] + 0.6, head + 0.12), q(win[1] - 0.6, head + 0.12));
  const seller = at(s + 0.15, mid + 0.5);
  standers(b, 'area15-box', [{ x: X(seller[0]), y: 0.3, z: Z(seller[1]), yaw: YAW + Math.PI / 2, pose: 'free' }]);
  const spot = at(s + half + 1.15, mid);
  shop(b, O, spot[0], spot[1], 'Boxed Lunch (AREA15)', 'a lunch in a box, a drink that glows', 'a15-box');
  const lampAt = p3(s + half + 0.4, 2.2, mid);
  glow.point(lampAt.x, lampAt.y, lampAt.z, new THREE.Color(0xffd9a0));
  coat.mesh(b, boxCoat(b));
  tint(b, dark, 0x3a2a44);
  tint(b, trim, 0xc9ccce);
  yield 'box';
  yield* rusty(b, glow);
}

/** What is made of rusted steel: the sign at the wall, and the big cat asleep on the paving; and the tail that comes up out of it. */
function* rusty(b: DistrictBuilder, glow: Glow): Generator<string> {
  const steel = new Faces(O);
  // the sign: the old roadside shape with a fin and a star, cut from plate, leaning on its feet
  const yaw = -0.42;
  const [c, sn] = [Math.cos(yaw), Math.sin(yaw)];
  const w = SIGN.wide / 2;
  const put = (x: number, y: number, d: number): V => {
    // x to the reader's right, d toward the reader, leaned back a little
    const lean = 0.1;
    const dd = d - y * lean;
    return v(SIGN.s + x * c + dd * sn, y, SIGN.out - x * sn + dd * c);
  };
  const slab = (ring: P[], t: number, d: number): void => {
    const flat = ring.map(([x, y]) => new THREE.Vector2(x, y));
    for (const t3 of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const m = t3.map((i) => flat[i]);
      if ((m[1].x - m[0].x) * (m[2].y - m[0].y) - (m[1].y - m[0].y) * (m[2].x - m[0].x) < 0) m.reverse();
      const uv = m.map((k) => [k.x / 3, k.y / 3]) as [P, P, P];
      steel.tri(put(m[0].x, m[0].y, d + t), put(m[1].x, m[1].y, d + t), put(m[2].x, m[2].y, d + t), ...uv);
      steel.tri(put(m[2].x, m[2].y, d - t), put(m[1].x, m[1].y, d - t), put(m[0].x, m[0].y, d - t), uv[2], uv[1], uv[0]);
    }
    let area = 0;
    ring.forEach(([x, y], i) => (area += x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y));
    for (let i = 0; i < ring.length; i++) {
      let [p, q] = [ring[i], ring[(i + 1) % ring.length]];
      if (area < 0) [p, q] = [q, p];
      steel.quad(put(p[0], p[1], d + t), put(p[0], p[1], d - t), put(q[0], q[1], d - t), put(q[0], q[1], d + t), 0, 0.2, 0, 0.5);
    }
  };
  slab([[-w, 1.7], [-w * 0.86, 0.95], [-w * 0.1, 0.35], [w * 0.62, 0.62], [w, 1.9], [w * 0.86, 2.5], [0, 2.9], [-w * 0.8, 2.45]], 0.2, 0);
  slab([[-w * 0.92, 2.2], [-w * 0.98, 5.4], [-w * 0.84, 5.4], [w * 0.1, 2.6]], 0.14, -0.06);
  for (const x of [-w * 0.5, w * 0.4]) slab([[x - 0.06, 0], [x + 0.06, 0], [x + 0.06, 0.8], [x - 0.06, 0.8]], 0.06, 0);
  const letters = 'WELCOME';
  const disc = (x: number, y: number, r: number, d: number): void => slab(Array.from({ length: 14 }, (_, i): P => [x + Math.cos((i / 14) * Math.PI * 2) * r, y + Math.sin((i / 14) * Math.PI * 2) * r]), 0.12, d);
  for (let i = 0; i < 7; i++) disc(-1.75 + i * 0.6, 2.62 + Math.sin((i / 6) * Math.PI) * 0.34, 0.29, 0.16);
  const star = Array.from({ length: 16 }, (_, i): P => {
    const r = i % 2 ? 0.2 : i % 4 ? 0.75 : 1.15;
    return [-w * 0.62 + Math.cos((i / 16) * Math.PI * 2) * r, 3.7 + Math.sin((i / 16) * Math.PI * 2) * r];
  });
  slab(star, 0.05, 0.3);
  steel.mesh(b, rust(b));
  const sheet = boards(b);
  const face = (cell: ReturnType<Sheet['cell']>, x: number, y: number, ww: number, hh: number, d: number): void => {
    const k = (dx: number, dy: number): V => {
      const p = put(x + dx, y + dy, d);
      return [X(p[0]), p[1], Z(p[2])];
    };
    sheet.quad(cell, k(-ww / 2, hh / 2), k(ww / 2, hh / 2), k(ww / 2, -hh / 2), k(-ww / 2, -hh / 2));
  };
  [...letters].forEach((ch, i) => face(sheet.cell(44, 44, (g, cw, chh) => {
    g.clearRect(0, 0, cw, chh);
    type(g, ch, cw / 2, chh / 2, cw * 0.8, chh * 0.8, { font: SANS, color: '#1c0f08' });
  }), -1.75 + i * 0.6, 2.62 + Math.sin((i / 6) * Math.PI) * 0.34, 0.5, 0.5, 0.3));
  face(sheet.cell(420, 210, (g, cw, ch, night) => {
    g.clearRect(0, 0, cw, ch);
    const ink = night ? '#ffd9a0' : '#f1ece2';
    type(g, 'to Fabulous', cw / 2, ch * 0.2, cw * 0.7, ch * 0.3, { font: SCRIPT, color: '#1c0f08' });
    type(g, 'AREA15', cw / 2, ch * 0.56, cw * 0.86, ch * 0.36, { font: SANS, color: ink });
    type(g, 'NEVADA', cw / 2, ch * 0.88, cw * 0.4, ch * 0.16, { font: SANS, color: ink });
  }), 0.05, 1.55, 3.6, 1.8, 0.22);
  const f = put(0, 1.4, 1.2);
  glow.point(X(f[0]), 1.2, Z(f[2]), new THREE.Color(0xffc890));
  {
    const [x, z] = at(SIGN.s, SIGN.out);
    const [ux, uz] = [ALONG[0] * c - OUT[0] * sn, ALONG[1] * c - OUT[1] * sn];
    slantSolid(b, X(x), Z(z), ux, uz, w, 0.3, 5.2);
  }
  yield 'sign';
  // the big cat asleep on its side, made of tanks and barrels
  const drums = new Pile();
  const base = p3(SLEEPER.s, 0, SLEEPER.out);
  const part = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): void => {
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    g.rotateY(YAW);
    drums.add(g, base.x, base.y, base.z);
  };
  const tank = (r: number, l: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, l, 14);
  // the body lies along `out` (z), its head to the south
  part(tank(0.95, 3), 0, 0.95, -0.4, Math.PI / 2);
  part(new THREE.SphereGeometry(0.95, 12, 8), 0, 0.95, 1.1);
  part(new THREE.SphereGeometry(1.05, 12, 8), 0, 1.02, -2);
  for (let i = 0; i < 4; i++) part(new THREE.TorusGeometry(0.98, 0.06, 5, 20), 0, 0.95, -1.5 + i * 0.75);
  part(new THREE.SphereGeometry(0.84, 14, 10).scale(1.12, 0.86, 0.82), 0.1, 0.74, 2.5);
  for (const k of [-1, 1]) {
    part(new THREE.ConeGeometry(0.36, 0.72, 4), 0.1 + k * 0.56, 1.5, 2.4, 0, Math.PI / 4, -k * 0.3);
    part(new THREE.SphereGeometry(0.2, 8, 6).scale(1.1, 0.8, 0.8), 0.1 + k * 0.15, 0.5, 3.12); // the cheeks, whiskers of wire, an eye shut
    for (const t of [-0.16, 0, 0.16]) part(tank(0.012, 0.8), 0.1 + k * 0.62, 0.5 + t * 0.7, 3.14, 0, 0, Math.PI / 2 + k * t);
    part(new THREE.TorusGeometry(0.17, 0.035, 5, 10, Math.PI), 0.1 + k * 0.38, 0.9, 3.05, 0.25, k * 0.35, Math.PI);
  }
  part(new THREE.ConeGeometry(0.08, 0.1, 3), 0.1, 0.64, 3.24, Math.PI);
  for (const [x, z, l, ry] of [[0.95, 1.7, 2, 0.5], [1.1, 0.9, 1.8, 0.2], [1.15, -1.6, 2, -0.2], [0.95, -2.4, 1.9, -0.55]] as const) {
    part(tank(0.24, l), x + Math.cos(ry) * (l / 2) * 0.6, 0.26, z + Math.sin(ry) * (l / 2), 0, -ry, Math.PI / 2);
    part(new THREE.SphereGeometry(0.31, 8, 6), x + Math.cos(ry) * l * 0.82, 0.3, z + Math.sin(ry) * l);
  }
  for (let i = 0; i < 11; i++) part(tank(0.17 - i * 0.008, 0.42), -0.3 - Math.sin(i * 0.33) * 1.5, 0.22, -3 - Math.sin(i * 0.3) * 0.75 + i * 0.05, 0, i * 0.3, Math.PI / 2);
  drums.mesh(b, rust(b), true);
  blockSolid(b, SLEEPER.s, SLEEPER.out, 3.2, 1, 1.9, true);
  blockSolid(b, SLEEPER.s + 1.7, SLEEPER.out - 0.2, 2.8, 0.9, 0.5, true);
  yield 'sleeper';
  // a striped tail that dives in and out of the ground
  const hide = new Pile();
  for (let i = 1; i < TAIL.length; i++) {
    const [p, q] = [TAIL[i - 1], TAIL[i]];
    const high = [3.6, 2.6, 1.6][i - 1];
    const pts = Array.from({ length: 9 }, (_, k) => {
      const t = k / 8;
      return p3(p[0] + (q[0] - p[0]) * t, Math.sin(t * Math.PI) * high - 0.25, p[1] + (q[1] - p[1]) * t);
    });
    const r = [0.42, 0.34, 0.24][i - 1];
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, r, 9);
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * 1, uv.getX(k) * high * 1.2);
    hide.add(g);
    for (const e of [p, q]) blockSolid(b, e[0], e[1] + (e === p ? -0.2 : 0.2), r + 0.12, r + 0.12, 1.4);
  }
  hide.mesh(b, scales(b), true);
  const t = p3(6.2, 2.6, 71.6);
  glow.point(t.x, t.y, t.z, new THREE.Color(0xff7ab0));
  yield 'tail';
}

/** Palms, lamps, and who has come. */
function* grounds(b: DistrictBuilder, glow: Glow): Generator<string> {
  const leaves = new Foliage();
  for (const [i, [s, out, h]] of PALMS.entries()) {
    const q = p3(s, 0, out);
    leaves.palm(q.x, 0, q.z, h, i * 7 + 2);
    b.collider(q.x - 0.24, q.x + 0.24, q.z - 0.24, q.z + 0.24, 0, 5, true);
    if (i % 4 === 3) yield 'palms';
  }
  const green = leaves.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  const [post, head] = [new Pile(), new Pile()];
  for (const [s, out] of LAMPS) {
    const q = p3(s, 0, out);
    post.add(new THREE.CylinderGeometry(0.07, 0.1, 6.6, 8), q.x, 3.3, q.z);
    post.add(new THREE.CylinderGeometry(0.42, 0.34, 0.1, 14), q.x, 6.65, q.z);
    head.add(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14), q.x, 6.58, q.z);
    b.collider(q.x - 0.12, q.x + 0.12, q.z - 0.12, q.z + 0.12, 0, 6.6, true);
    glow.point(q.x, 6.4, q.z, new THREE.Color(0xffe2b8));
  }
  tint(b, post, 0x24282b);
  tint(b, head, 'lamp');
  standers(b, 'area15-yard', FOLK.map(([s, out, yaw, pose]) => {
    const q = p3(s, 0, out);
    return { x: q.x, y: 0.02, z: q.z, yaw: YAW + yaw, pose };
  }));
  yield 'folk';
  yield* boards(b).build(0.14, 1, { roughness: 0.5, alphaTest: 0.4 });
  yield 'grounds';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-area15',
    zone: 'AREA15',
    origin: ORIGIN,
    site: { x0: -856, x1: -740, z0: -2006, z1: -1788 },
    seenFrom: 480,
    paving: null,
    estimate: { vertices: 30000, geometryMB: 1.6, canvasMB: 16 },
    pieces: [house, entrance, yard, art, grounds],
  });
}
