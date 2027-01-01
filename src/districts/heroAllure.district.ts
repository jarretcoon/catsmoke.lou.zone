// Allure Las Vegas, after photographs: cream piers from the foot to the crown, strips of blue glass and stacks of white balconies between them, the bow of
// glass with its drum and hoop; the stone base with its tall windows; the low house beside it with the lobby under a white roof on the drive and the pool on
// top; the leaning sign in its lawn. Flats only: the doors are shut to visitors and the concierge says so. Numbers: heroAllurePlan.ts, paints: heroAllureArt.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import { palmPieces } from '../world/props.ts';
import { Merger } from '../world/southKit.ts';
import * as A from './heroAllureArt.ts';
import { tiles as pavers } from './heroTrumpArt.ts';
import * as L from './heroAllurePlan.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, plate, solid } from './heroChapelKit.ts';
import { front as facade } from './heroChapelsPlan.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt, gravel } from './heroNorthKit.ts';
import { Skin, footprintColliders, roof } from './heroNynyKit.ts';
import { lit, mesh, picture, std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { BED, DATE, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { adopt } from './s1Welcome.ts';
import { standers } from './standers.ts';
import { clockwise, curtain } from './towerGlass.ts';
import { lampGround } from '../world/groundGlow.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = L.ALLURE.origin;
const own = (p: P2): P2 => [p[0] - O.x, p[1] - O.z];
const ringOf = (r: readonly P2[]): P2[] => r.map(own);
const HERE = new Frame(0, 0, 0);
const CREAM = 0xf0e7d8;
const PALE = 0xf7f1e6;
const RAIL = 0xc4ccd2;
const WHITE = 0xf6f6f2;
const BLUE = 0x1f58b8;
const H = L.HIGH;

/** What stands on the ground: the lawn in the drive with the sign, the palms, the beds before the tower. */
function* yard(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  plazaFloor(b, [[1186, -3262], [1266, -3262], [1266, -3213.9], [1205.4, -3213.9], [1205.4, -3222], [1199, -3228], [1186, -3234.5]], { base: '#d3c6b2', joint: '#a99a84', along: [1, 0], slabs: 6, metres: 7.2 }, FLOOR_Y);
  plazaFloor(b, [[1152, -3244], [1182, -3244], [1182, -3233.4], [1172, -3233.4], [1158, -3229], [1152, -3226]], { base: '#c7a892', joint: '#94786a', along: [1, 1], slabs: 6, metres: 5.4 }, FLOOR_Y);
  gravel(b, [L.ISLAND, L.FRONT_BED], O);
  const map = picture(b, 256, 256, A.lawn);
  map.repeat.set(1 / 3, 1 / 3);
  const grass = b.res.geometry(new THREE.ShapeGeometry(new THREE.Shape(ringOf(L.LAWN).map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2));
  mesh(b, grass, lampGround(b, b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.95, ...SITE_PAVING }))), 0, FLOOR_Y - 0.004).castShadow = false;
  yield 'allure ground';
  const green: number[] = [];
  L.PALMS.forEach(([x, z], i) => green.push(DATE, x, z, 8.6 + (i % 3) * 0.7));
  L.PALMS.forEach(([x, z], i) => green.push(SHRUB, x + 1.9, z + 0.7, 0.55 + (i % 2) * 0.2, SHRUB, x - 1.7, z - 0.4, 0.5));
  for (let x = 1208; x < 1262; x += 5.4) green.push(BED, x + 1.2, -3215.2, 1);
  for (let x = 1213; x < 1258; x += 7.4) green.push(SHRUB, x, -3218.2, 0.7);
  for (const [x, z] of [[1177, -3238], [1180, -3246], [1178, -3254]] as const) green.push(LEAF, x, z, 4.6);
  for (let i = 0; i < 6; i++) green.push(HEDGE, 1184.4, -3240 - i * 2.05, 0);
  yield* plant(b, green, O, blocked);

  // ---- the sign: a blade that leans and curves, white in front of blue, the dark plate across it on both sides
  const S = L.SIGN;
  const F = new Frame(...own([S.x, S.z]), S.yaw);
  const blade = (u0: number, u1: number, lift: number): P2[] => {
    const n = 9;
    const bend = (t: number): number => 0.5 * Math.sin(t * Math.PI) - 0.75 * t;
    const side = (u: number, up: number): P2[] => Array.from({ length: n + 1 }, (_, i) => [u + bend(i / n) + (i / n) * (u < 0 ? 0.06 : -0.12), 0.3 + (i / n) * (S.h - 0.3 + up)] as const);
    return [...side(u1, lift), ...side(u0, lift - 0.7).reverse()];
  };
  plate(k.plain, F, blade(-0.92, 0.14, 0), 0.24, WHITE, 0.48);
  plate(k.plain, F, blade(0.14, 0.84, -0.25), 0.2, BLUE, 0.4);
  plate(k.plain, F, blade(0.84, 1.02, -0.8), 0.18, WHITE, 0.36);
  box(k.stone, F, -1.3, 1.4, 0, 0.34, -0.55, 0.55, 0xcfc3ae, false);
  const name = k.art.cell(512, 200, A.plate);
  const turned = 0.1;
  for (const s of [1, -1]) {
    const G = s > 0 ? F : F.at(0, 0, Math.PI);
    const at = (u: number, y: number, v: number): P3 => G.p(-0.1 * s + u * Math.cos(turned) - y * Math.sin(turned) * s, 5.5 + u * Math.sin(turned) * s + y * Math.cos(turned), v);
    k.art.quad(name, at(-2.1, 0.82, 0.42), at(2.1, 0.82, 0.42), at(2.1, -0.82, 0.42), at(-2.1, -0.82, 0.42));
    k.plain.quad(at(2.1, -0.82, 0.4), at(2.1, -0.82, 0), at(2.1, 0.82, 0), at(2.1, 0.82, 0.4), 0x1b1d22);
    k.plain.quad(at(-2.1, -0.82, 0), at(-2.1, -0.82, 0.4), at(-2.1, 0.82, 0.4), at(-2.1, 0.82, 0), 0x1b1d22);
    k.plain.quad(at(-2.1, 0.82, 0.4), at(2.1, 0.82, 0.4), at(2.1, 0.82, 0), at(-2.1, 0.82, 0), 0x2b2e35);
    k.plain.quad(at(-2.1, -0.82, 0), at(2.1, -0.82, 0), at(2.1, -0.82, 0.4), at(-2.1, -0.82, 0.4), 0x1b1d22);
  }
  b.collider(F.x - 0.9, F.x + 0.9, F.z - 0.9, F.z + 0.9, 0, 4.4, true);
  b.light(0xdfe8ff, 9, 12, ...F.p(0, 4.4, 3.2), 0);
  yield 'allure street';
}

/** The one paint of the tower's walls: glass, doors and windows on a sheet. */
const paints = new WeakMap<DistrictBuilder, THREE.Material>();
function wallPaint(b: DistrictBuilder): THREE.Material {
  let m = paints.get(b);
  if (!m) {
    m = curtain(b, {
      day: A.wallDay(b), surface: A.wallSurface, night: A.wallNight(b), rough: 0.9, metal: 0.9, lean: 0.01, sky: [1.1, 0.45], foot: { color: 0x4a3c2a, y: H.podium, reach: 18 }, lamp: 0.95,
    });
    paints.set(b, m);
  }
  return m;
}

/** One kind of wall between two points: `n` keeps the lamps of neighbours apart. */
function bay(f: Faces, p: P2, q: P2, y0: number, y1: number, kind: 'G' | 'B' | 'W', n: number): void {
  const [from, wide] = A.COLS[kind];
  const u = n * 8 + from;
  f.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], 0xffffff, u, u + wide, (y0 - H.podium) / H.floor, (y1 - H.podium) / H.floor);
}

/** A balcony: a slab with cut corners, its white edge, the rail over it. `p` to `q` runs from the right to the left of somebody before it. */
function balcony(f: Faces, p: P2, q: P2, y: number, deep: number): void {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
  const at = (d: number, out: number): P2 => [p[0] + ex * d + ez * out, p[1] + ez * d - ex * out];
  const line = [at(0.06, 0), at(len * 0.2, deep), at(len * 0.8, deep), at(len - 0.06, 0)];
  for (let i = 1; i < 4; i++) {
    const [a, c] = [line[i - 1], line[i]];
    f.quad([c[0], y - 0.26, c[1]], [a[0], y - 0.26, a[1]], [a[0], y + 0.06, a[1]], [c[0], y + 0.06, c[1]], WHITE);
    f.quad([c[0], y + 0.14, c[1]], [a[0], y + 0.14, a[1]], [a[0], y + 1.08, a[1]], [c[0], y + 1.08, c[1]], RAIL);
  }
  const up = (r: readonly P2[], h: number): P3[] => r.map(([x, z]) => [x, h, z] as const);
  f.quad(...(up([line[3], line[2], line[1], line[0]].reverse(), y - 0.26) as [P3, P3, P3, P3]), 0xd9d2c5);
  f.quad(...(up([line[3], line[2], line[1], line[0]], y + 0.06) as [P3, P3, P3, P3]), 0xb9b1a4);
}

/** The tower. */
function* tower(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const glass = new Faces();
  const plain = new Faces();
  const ring = ringOf(L.RING);
  const topOf = (x: number): number => (x > 1208.7 && x < 1241.4 ? H.middle : x > 1202.5 && x < 1250.6 ? H.shoulders : H.ends);
  let n = 0;
  for (const [i, [w, looks]] of L.WALLS.entries()) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    const top = topOf((w[0] + L.WALLS[(i + 1) % L.WALLS.length][0][0]) / 2);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const parts = looks.split(' ').map((s) => [s[0], Number(s.slice(1))] as const);
    const k0 = len / parts.reduce((a, [, m]) => a + m, 0);
    const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const at = (d: number, out = 0): P2 => [p[0] + ex * d + ez * out, p[1] + ez * d - ex * out];
    let d = 0;
    for (const [kind, m] of parts) {
      const [a, c] = [d, d + m * k0];
      d = c;
      n++;
      if (kind === 'P') {
        // a pier stands out from the glass beside it
        plain.prism([at(a, -0.05), at(c, -0.05), at(c, 0.42), at(a, 0.42)], H.podium, top + 0.4, m > 1.1 ? CREAM : PALE);
        continue;
      }
      bay(glass, at(a), at(c), H.podium, top, kind as 'G' | 'B' | 'W', n);
      if (kind !== 'B') continue;
      for (let y = H.podium + H.floor; y < top - 1; y += H.floor) balcony(plain, at(a), at(c), y, m > 4 ? 1.7 : 1.45);
    }
    if (i % 9 === 8) yield `allure walls ${i}`;
  }
  // the walls of the steps, the cornices, the roofs
  const step = (r: readonly P2[], y0: number, y1: number): void => {
    const loop = clockwise(ringOf(r));
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 20) return;
      for (let j = 0; j < 5; j++) {
        const at = (t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        bay(glass, at(j / 5), at((j + 1) / 5), y0, y1, 'W', n++);
      }
    });
  };
  step(L.SHOULDERS, H.ends, H.shoulders);
  step(L.MIDDLE, H.shoulders, H.middle);
  const slate = std(b, { color: 0xa9a49a, roughness: 0.95 });
  for (const [r, y] of [[L.RING, H.ends], [L.SHOULDERS, H.shoulders], [L.MIDDLE, H.middle]] as const) {
    const loop = clockwise(ringOf(r));
    belt(plain, loop, y - 0.5, y + 0.35, 1.15, PALE);
    belt(plain, loop, y + 0.35, y + 1.35, 0.7, CREAM);
    roof(b, loop, y + 0.3, slate);
  }
  footprintColliders(b, ring, 0, H.ends);
  footprintColliders(b, ringOf(L.SHOULDERS), H.ends, H.shoulders, 6);
  footprintColliders(b, ringOf(L.MIDDLE), H.shoulders, H.middle, 6);
  yield 'allure crown';

  // ---- the drum and its hoop
  const D = L.DRUM;
  const [cx, cz] = own([D.x, D.z]);
  const sides = 24;
  const round = (r: number, i: number): P2 => [cx + Math.cos((i / sides) * Math.PI * 2) * r, cz + Math.sin((i / sides) * Math.PI * 2) * r];
  for (let i = 0; i < sides; i++) {
    bay(glass, round(D.r, i), round(D.r, i + 1), H.middle, D.top, 'G', n++);
    // the hoop rises toward the street
    const lift = (j: number): number => D.top + 0.9 + 1.1 * Math.sin((j / sides) * Math.PI * 2);
    const [p, q, m, o] = [round(D.hoop, i), round(D.hoop, i + 1), round(D.hoop - 0.7, i), round(D.hoop - 0.7, i + 1)];
    const [y, z] = [lift(i), lift(i + 1)];
    plain.quad([q[0], z - 0.55, q[1]], [p[0], y - 0.55, p[1]], [p[0], y + 0.55, p[1]], [q[0], z + 0.55, q[1]], WHITE);
    plain.quad([m[0], y - 0.55, m[1]], [o[0], z - 0.55, o[1]], [o[0], z + 0.55, o[1]], [m[0], y + 0.55, m[1]], WHITE);
    plain.quad([q[0], z + 0.55, q[1]], [p[0], y + 0.55, p[1]], [m[0], y + 0.55, m[1]], [o[0], z + 0.55, o[1]], WHITE);
    plain.quad([p[0], y - 0.55, p[1]], [q[0], z - 0.55, q[1]], [o[0], z - 0.55, o[1]], [m[0], y - 0.55, m[1]], WHITE);
    if (i % 3 === 0) {
      const [foot, head] = [round(D.r + 0.05, i), round(D.hoop - 0.35, i)];
      plain.bar([foot[0], D.top - 6, foot[1]], [head[0], y, head[1]], 0.22, WHITE);
    }
    k.lamp.quad([m[0], y - 0.3, m[1]], [o[0], z - 0.3, o[1]], [o[0], z - 0.12, o[1]], [m[0], y - 0.12, m[1]], 0xcfe4ff);
  }
  const drum = Array.from({ length: sides }, (_, i) => round(D.r, i));
  plain.flat(drum, D.top, true, 0xd8d4ca);
  belt(plain, clockwise(drum), D.top - 0.3, D.top + 0.35, 0.3, WHITE);
  footprintColliders(b, drum, H.middle, D.top, 6);

  glass.mesh(b, wallPaint(b));
  plain.mesh(b, washed(b, { roughness: 0.82, vertexColors: true }, 0.17));
  yield 'allure glass';
}

/** The stone base: tall windows between piers, a cornice at its foot and its head, awnings over the windows at the walk. */
function* base(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const stone = new Faces();
  const glass = new Faces();
  const ring = ringOf(L.RING);
  const wide = 0.75;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const at = (d: number, out: number): P2 => [p[0] + ex * d + ez * out, p[1] + ez * d - ex * out];
    if (L.WALLS[i][1] === 'G2.2') {
      // the bow comes down to the ground
      bay(glass, at(0, 0), at(len, 0), 0.5, H.podium, 'G', i);
      stone.wall([at(0, 0.02), at(len, 0.02)], 0, 0.5, { c: PALE, v0: 0, v1: 0.4 });
      k.plain.prism([at(-0.1, 0), at(len + 0.1, 0), at(len + 0.1, 0.35), at(-0.1, 0.35)], 4.6, 5.3, PALE, true);
      return;
    }
    stone.wall([at(-wide * 0.4, wide), at(len + wide * 0.4, wide)], 0, H.podium, { c: PALE, m: 1.6, v0: 0, v1: H.podium / 1.2 });
    const n = Math.floor(len / 4.2);
    for (let j = 0; j < n; j++) {
      const mid = (len * (j + 0.5)) / n;
      bay(glass, at(mid - 1.25, wide + 0.03), at(mid + 1.25, wide + 0.03), 6, 15.8, 'G', i + j);
      bay(glass, at(mid - 1.35, wide + 0.03), at(mid + 1.35, wide + 0.03), 0.7, 3.9, 'G', i * 3 + j);
      for (const s of [-1, 1]) k.plain.prism([at(mid + s * 1.4 - 0.12, wide), at(mid + s * 1.4 + 0.12, wide), at(mid + s * 1.4 + 0.12, wide + 0.16), at(mid + s * 1.4 - 0.12, wide + 0.16)], 5.8, 16, WHITE);
      for (const y of [5.7, 15.9]) k.plain.prism([at(mid - 1.6, wide), at(mid + 1.6, wide), at(mid + 1.6, wide + 0.22), at(mid - 1.6, wide + 0.22)], y, y + 0.24, WHITE, true);
      // an awning
      const [a, c, e, f] = [at(mid - 1.5, wide + 0.02), at(mid + 1.5, wide + 0.02), at(mid + 1.5, wide + 1.2), at(mid - 1.5, wide + 1.2)];
      k.plain.quad([e[0], 3.7, e[1]], [f[0], 3.7, f[1]], [a[0], 4.5, a[1]], [c[0], 4.5, c[1]], BLUE);
      k.plain.quad([e[0], 3.45, e[1]], [f[0], 3.45, f[1]], [f[0], 3.7, f[1]], [e[0], 3.7, e[1]], 0x18479a);
      k.plain.quad([f[0], 3.69, f[1]], [e[0], 3.69, e[1]], [c[0], 4.49, c[1]], [a[0], 4.49, a[1]], 0x163f88);
    }
  });
  const loop = clockwise(ring);
  belt(k.plain, loop, H.podium - 0.9, H.podium - 0.1, 1.35, PALE);
  belt(k.plain, loop, H.podium - 0.1, H.podium + 0.5, 1.05, CREAM);
  belt(k.plain, loop, 4.8, 5.3, 1.05, PALE);
  belt(k.plain, loop, 0, 0.45, 0.95, 0xb8a98f);
  stone.mesh(b, washed(b, { map: slabs(b), roughness: 0.85, vertexColors: true }, 0.3));
  glass.mesh(b, wallPaint(b));
  yield 'allure base';
}
/** Pale stone in courses, 1.6 by 1.2 m a picture. */
function slabs(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 128, 128, (g) => {
    g.fillStyle = '#f4eee2';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(120,104,80,0.4)';
    for (const y of [0, 64]) g.fillRect(0, y, 128, 1.6);
    g.fillRect(0, 0, 1.6, 64);
    g.fillRect(64, 64, 1.6, 64);
  });
}

/** The low house: parking decks behind white bands, the lobby at the round corner, the pool on the roof. */
function* house(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const ring = clockwise(ringOf(L.HOUSE));
  const D = L.DECK;
  const decks = new Skin({ wall: '#ebe4d8', glass: '#3a3b40', trim: '#dcd3c4', pattern: 'deck', bayW: 7, floorH: 3.35, lit: 0.5, light: '#ffe3ae' });
  const isLobby = (p: P2): boolean => p[0] + O.x > 1149 && p[0] + O.x < 1168 && p[1] + O.z > -3244.5;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (isLobby(p) && isLobby(q)) {
      k.plain.wall([p, q], 0, D.rail, { c: CREAM });
      return;
    }
    if (len < 6) k.plain.wall([p, q], 0, D.rail, { c: CREAM });
    else {
      decks.wall(p, q, (q[1] - p[1]) / len, -(q[0] - p[0]) / len, 0, D.roof, undefined, 0);
      k.plain.wall([p, q], D.roof, D.rail, { c: CREAM });
    }
  });
  decks.mesh(b);
  const c = ring.reduce((a, r) => [a[0] + r[0] / ring.length, a[1] + r[1] / ring.length], [0, 0]);
  const inner = ring.map((p): P2 => {
    const l = Math.hypot(p[0] - c[0], p[1] - c[1]);
    return [p[0] - ((p[0] - c[0]) / l) * 0.4, p[1] - ((p[1] - c[1]) / l) * 0.4];
  });
  k.plain.wall([...inner, inner[0]].reverse(), D.roof, D.rail, { c: CREAM });
  k.plain.shelf([...inner, inner[0]], [...ring, ring[0]], D.rail, true, PALE);
  belt(k.plain, ring, D.roof - 0.3, D.roof + 0.1, 0.25, PALE);
  const floor = new Faces();
  floor.flat(ring, D.roof, true, 0xffffff, 2.4);
  const tiles = picture(b, 256, 256, pavers);
  floor.mesh(b, std(b, { map: tiles, color: 0xc9b6a2, roughness: 0.95, vertexColors: true }), false);
  footprintColliders(b, ring, 0, D.roof);
  yield 'allure house';

  // ---- the lobby: a glass wall under a white roof the shape of an eye
  const F = Frame.of(facade(L.LOBBY.left, L.LOBBY.right), O);
  const C = L.LOBBY;
  hangCell(k.art, k.art.cell(900, 420, A.lobby), F, 0, 0.02, 9.4, 4.4, 0.14);
  for (const s of [-1, 1]) box(k.plain, F, s * 4.9 - 0.25, s * 4.9 + 0.25, 0, 5, 0, 0.4, WHITE, false);
  box(k.plain, F, -5.15, 5.15, 4.42, 5, 0, 0.4, WHITE);
  const eye = Array.from({ length: 20 }, (_, i): P2 => {
    const a = (i / 20) * Math.PI * 2;
    return F.g(Math.cos(a) * C.rx, 2.6 + Math.sin(a) * C.ry);
  });
  k.plain.prism(eye, C.under + 0.25, C.top, WHITE, false);
  belt(k.metal, clockwise(eye), C.under + 0.55, C.under + 0.8, 0.06, BLUE);
  k.plain.flat(eye, C.under + 0.25, false, 0xe9e6de);
  for (const [u, v] of [[-4, 1.6], [0, 2.8], [4, 1.6], [-3, 5], [3, 5], [0, 6]]) k.lamp.box(...F.p(u, C.under + 0.23, v), 0.42, 0.05, 0.42, F.yaw, 0xfff0d2);
  for (const s of [-1, 1]) {
    const [x, z] = F.g(s * C.posts[0], C.posts[1]);
    k.plain.post(x, z, 0.32, 0, C.under + 0.3, WHITE, 14);
    k.plain.post(x, z, 0.46, 0, 0.4, 0xb8a98f, 14);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, C.under, true);
  }
  b.light(0xffe2b4, 4.5, 12, ...F.p(0, 3.4, 3.4), 0);
  solid(b, F, -C.rx * 0.8, C.rx * 0.8, 0, 6.4, C.under + 0.25, C.top);
  const [mx, mz] = F.g(...L.CONCIERGE);
  standers(b, 'allure', [{ x: mx, y: 0, z: mz, yaw: F.yaw, pose: 'talk' }]);
  for (const s of [-1, 1]) {
    const [x, z] = F.g(s * 3.9, 1.1);
    k.plain.post(x, z, 0.42, 0, 0.75, 0x2d3440, 12, 0.52);
    k.plain.post(x, z, 0.34, 0.75, 1.5, 0x5d8a3e, 8, 0.05);
    b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 1.4, false);
  }
  let said = 0;
  const [sx, sz] = F.g(L.CONCIERGE[0], L.CONCIERGE[1] + 0.6);
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(sx, 0, sz), radius: 1.8, label: 'Concierge', hint: 'residents only', say: () => LINES[said++ % LINES.length] });
  yield 'allure lobby';

  // ---- the pool deck: water, loungers under blue cloth, a hut with a red roof, palms in tubs
  const P = new Frame(...own([1122, -3245]), 0.075);
  const y = D.roof;
  box(k.plain, P, -11, 11, y, y + 0.3, -5.6, 5.6, 0xe6dccb, false);
  const water = lit(b, { color: 0x2fb4cf, roughness: 0.12, metalness: 0.1, emissive: 0x2496bc }, 0, 0.6);
  mesh(b, new THREE.PlaneGeometry(20.6, 9.8).rotateX(-Math.PI / 2).rotateY(P.yaw), water, P.x, y + 0.32, P.z).castShadow = false;
  for (let i = 0; i < 8; i++) for (const v of [-7.4, 7.4]) box(k.plain, P, -10 + i * 2.7, -9.1 + i * 2.7, y + 0.16, y + 0.4, v - 0.95, v + 0.95, i % 3 ? WHITE : BLUE, false);
  for (const u of [16.5, -17]) {
    for (const [a, c] of [[-2.2, -1.8], [2.2, -1.8], [2.2, 1.8], [-2.2, 1.8]]) k.plain.post(...P.g(u + a, c), 0.12, y, y + 2.5, WHITE, 6);
    const top = P.p(u, y + 3.9, 0);
    const eave = [[-2.7, 2.3], [2.7, 2.3], [2.7, -2.3], [-2.7, -2.3]].map(([a, c]) => P.p(u + a, y + 2.45, c));
    eave.forEach((p, i) => k.plain.tri(p, eave[(i + 1) % 4], top, i % 2 ? 0xa8392c : 0xb9402f));
    k.plain.quad(eave[3], eave[2], eave[1], eave[0], 0xe2d6c4);
  }
  // beds of brick with clipped green round the deck, a walk of darker stone to the lobby's corner
  for (const [u0, u1, v0, v1] of [[-27, -14, -11.6, -10.2], [-9, 9, -11.6, -10.2], [14, 25, -11.6, -10.2], [-26, -14, 10.6, 12], [-9, 9, 10.6, 12], [14, 27, 10.6, 12], [27, 28.4, -6, 6]] as const) {
    box(k.plain, P, u0, u1, y, y + 0.7, v0, v1, 0x9a5b40, false);
    box(k.plain, P, u0 + 0.15, u1 - 0.15, y + 0.7, y + 1.5, v0 + 0.15, v1 - 0.15, 0x4f7f38, false);
  }
  box(k.plain, P, -26, 26, y, y + 0.03, 8.6, 10.2, 0x8f7280, false);
  const mg = new Merger();
  for (const [i, [u, v]] of ([[-13, -6.4], [-13, 6.4], [13, 6.6], [13, -6.4], [-25, 2], [-29, -9]] as const).entries()) {
    const [x, z] = P.g(u, v);
    for (const q of palmPieces(4.6 + (i % 3) * 0.6, false, i + 11, 'date')) mg.add(q.geo.clone().applyMatrix4(q.matrix).translate(x, y, z), q.mat, false);
    box(k.plain, HERE, x - 0.7, x + 0.7, y, y + 0.6, z - 0.7, z + 0.7, 0x8c5a40, false);
  }
  adopt(b, mg.flush(b));
  yield 'allure pool';
  yield* k.finish();
}
const LINES = [
  'Residents only, I am afraid. Do you live here? You do not look like the forty-first floor.',
  'The pool is on the roof of the garage. It is also residents only. You would hate it, it is wet.',
  'Lovely view of the tower from up there. The one with the rides on top.',
  'Deliveries round the back. Cats, well, there is no rule about cats. There is about smoking.',
];

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r);
  return raiseDistrict(tidy, {
    id: L.ALLURE.id,
    zone: L.ALLURE.zone,
    origin: O,
    site: L.ALLURE.site,
    seenFrom: 1000,
    paving: null,
    estimate: { vertices: 45000, geometryMB: 2, canvasMB: 16 },
    pieces: [(b) => yard(b, blocked), tower, base, house],
  });
}
