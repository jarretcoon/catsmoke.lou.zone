// The edge of the true-size map: where its streets and lots end the city goes on, as it does in the valley. A block wall runs all the way round, a few feet
// behind the last walk, with a strip of gravel, desert plants and palms before it; behind the wall stand three to six rows of houses, back to back and front
// to front on streets of their own. The big streets go on between two such walls and end at a full closure, small ones at a few barricades, the freeways
// under a last bridge. The roads themselves are cityEdgeRoads.district.ts, where everything stands comes from scripts/edge-of-town.mjs (edgeCityPlan.ts).
//
// Nobody can get to the houses, so they are cheap: a district for every square mile, two draw calls each (all that is built of flat faces in one mesh, all
// the houses in another; a third for the palms of the squares close by), and one district that follows the camera with the full shapes: the nearest houses, the pilasters, plants, palms and barricades.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { viewer } from '../world/builder.ts';
import { GRAVEL_M, FENCE, NONE, SOLID_TOP, SOUND, WALL_H, WALL_HALF, edgeCity, lefts, roll, stopSolid } from './edgeCityPlan.ts';
import type { EdgeCity, EdgeFile, P2, Square } from './edgeCityPlan.ts';
import { Faces, K, WALL_PAINT, houseMaterial, houseShape, palmShape, pickOf, putHouse, putPalm, rgb, stoneMaterial } from './edgeKit.ts';
import { registerNear, uNear } from './edgeNear.ts';
import { LID_HALF } from './edgePlan.ts';
import { edgeSigns } from './edgeSigns.ts';

const FILE = import.meta.glob('../../data/street/edge.json', { import: 'default' }) as Record<string, () => Promise<EdgeFile>>;

/** Seen over the roofs from the towers and down the long streets, so from two and a half miles; their houses are a few dots by then. */
const NEAR = { loadM: 4000, keepM: 4600 } as const;
/** The lots lie on the desert floor, the houses' streets on the lots. */
const [PAD_Y, GRAVEL_Y, STREET_Y] = [-0.05, -0.012, 0.03];
const LAMP_M = 46;
/** Squares whose nearest corner is further than this draw their houses without chimneys, coolers and yard walls (and back again a little nearer). */
const LEAN = { from: 800, to: 740 } as const;

type V3 = [number, number, number];
const UP = [0, 1, 0] as const;

/** Every wall of the square, with the gravel at its foot. */
function* walls(f: Faces, s: Square): Generator<string> {
  const rock = [0xb7a084, 0xa88d75, 0xb59b86, 0x9d8a76].map(rgb);
  let n = 0;
  for (const p of s.walls) {
    if (p.kind === NONE) continue;
    if (++n % 400 === 0) yield 'walls';
    const h = WALL_H[p.kind];
    const half = p.kind === FENCE ? 0.02 : p.kind === SOUND ? 0.15 : WALL_HALF;
    const at = (q: P2, m: P2, out: number, y: number): V3 => [q[0] + m[0] * out - s.x, y, q[1] + m[1] * out - s.z];
    const color = p.kind === FENCE ? rgb(0x2f5a43) : p.kind === SOUND ? rgb(pickOf([0xb49a80, 0xa9937f, 0xbda68c], `sound/${p.wall}`)) : rgb(pickOf(WALL_PAINT, p.wall));
    const kind = [K.blocks, K.sound, K.screen][p.kind];
    const [u0, u1] = [p.from, p.from + p.len];
    f.face([at(p.a, p.na, -half, -0.12), at(p.b, p.nb, -half, -0.12), at(p.b, p.nb, -half, h), at(p.a, p.na, -half, h)], [[u0, -0.12], [u1, -0.12], [u1, h], [u0, h]], color, kind);
    f.face([at(p.b, p.nb, half, -0.12), at(p.a, p.na, half, -0.12), at(p.a, p.na, half, h), at(p.b, p.nb, half, h)], [[u1, -0.12], [u0, -0.12], [u0, h], [u1, h]], color, kind);
    if (p.kind === FENCE) continue;
    f.face([at(p.a, p.na, -half, h), at(p.b, p.nb, -half, h), at(p.b, p.nb, half, h), at(p.a, p.na, half, h)], [[u0, 0], [u1, 0], [u1, 0.2], [u0, 0.2]], color.map((c) => c * 1.12), K.plain, UP);
    const g = p.kind === SOUND ? GRAVEL_M * 1.6 : GRAVEL_M;
    f.face([at(p.a, p.na, -half - g, GRAVEL_Y), at(p.b, p.nb, -half - g, GRAVEL_Y), at(p.b, p.nb, -half, GRAVEL_Y), at(p.a, p.na, -half, GRAVEL_Y)], [[u0, 0], [u1, 0], [u1, g], [u0, g]], rock[p.wall % rock.length], K.gravel, UP);
  }
  yield 'walls';
}

/** The houses' own streets with a lamp every 150 ft, and the walls between their back yards. */
function* behind(f: Faces, s: Square): Generator<string> {
  const local = (p: P2, m: P2, out: number, y: number): V3 => [p[0] + m[0] * out - s.x, y, p[1] + m[1] * out - s.z];
  const [pole, glass, yard] = [rgb(0x4c4a46), [1, 0.78, 0.5], rgb(0x9c8a74)];
  const along = (line: P2[], each: (a: P2, b: P2, na: P2, nb: P2, from: number, len: number) => void): void => {
    const off = lefts(line);
    let from = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const len = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
      each(line[i], line[i + 1], off[i], off[i + 1], from, len);
      from += len;
    }
  };
  for (const line of s.lanes) {
    along(line, (a, b, na, nb, from, len) => {
      f.face([local(a, na, -6.1, STREET_Y), local(b, nb, -6.1, STREET_Y), local(b, nb, 6.1, STREET_Y), local(a, na, 6.1, STREET_Y)], [[from, -6.1], [from + len, -6.1], [from + len, 6.1], [from, 6.1]], [1, 1, 1], K.houseStreet, UP);
      for (let k = Math.ceil((from - LAMP_M / 2) / LAMP_M); LAMP_M * (k + 0.5) < from + len; k++) {
        const t = (LAMP_M * (k + 0.5) - from) / len;
        const side = k % 2 ? 1 : -1;
        const m: P2 = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
        const [px, pz] = [a[0] + (b[0] - a[0]) * t - s.x, a[1] + (b[1] - a[1]) * t - s.z];
        const yaw = Math.atan2(m[0], m[1]);
        f.box(px + m[0] * side * 5, 3.7, pz + m[1] * side * 5, 0.14, 7.6, 0.14, pole, K.plain, yaw, '-y+y');
        f.box(px + m[0] * side * 4.1, 7.45, pz + m[1] * side * 4.1, 0.09, 0.09, 1.9, pole, K.plain, yaw, '+z-z');
        f.box(px + m[0] * side * 3.1, 7.4, pz + m[1] * side * 3.1, 0.34, 0.12, 0.62, glass, K.lamp, yaw, 'none');
      }
    });
    yield 'house streets';
  }
  for (const line of s.yards) {
    along(line, (a, b, na, nb, from, len) => {
      const [u0, u1] = [from, from + len];
      f.face([local(a, na, 0, 0), local(b, nb, 0, 0), local(b, nb, 0, 1.8), local(a, na, 0, 1.8)], [[u0, 0], [u1, 0], [u1, 1.8], [u0, 1.8]], yard, K.blocks);
      f.face([local(b, nb, 0, 0), local(a, na, 0, 0), local(a, na, 0, 1.8), local(b, nb, 0, 1.8)], [[u1, 0], [u0, 0], [u0, 1.8], [u1, 1.8]], yard, K.blocks);
    });
  }
  const sand = rgb(0xb09c7c);
  for (const [x0, z0, x1, z1] of s.pads) f.face([[x0 - s.x, PAD_Y, z1 - s.z], [x1 - s.x, PAD_Y, z1 - s.z], [x1 - s.x, PAD_Y, z0 - s.z], [x0 - s.x, PAD_Y, z0 - s.z]], [[x0 - s.x, z1 - s.z], [x1 - s.x, z1 - s.z], [x1 - s.x, z0 - s.z], [x0 - s.x, z0 - s.z]], sand, K.ground, UP);
  yield 'yards';
}

/** How high the last bridges' road is, and the underside of their beams: 17 ft of room. */
const [DECK, BEAM] = [7, 5.3];
/** How far their ramps take to come down (m), and how far the bank across the freeway is past the bridge. */
const [RAMP, BANK] = [118, 31];
/**
 * A freeway leaves the city: a wide street crosses over it on a bridge, between banks of gravel, and behind the bridge in its shade a bank of earth lies
 * across the road, so that no one sees it end. Its concrete rail and barricades are the closure's (edgeCityPlan.ts, stopParts).
 */
function portal(b: DistrictBuilder, f: Faces, s: Square, [x, z, deg, half, ...piers]: number[]): void {
  const a = (deg * Math.PI) / 180;
  const [u, r] = [[Math.sin(a), -Math.cos(a)], [Math.cos(a), Math.sin(a)]];
  /** `on`: metres out of town from the middle of the bridge; `to`: metres to the right. */
  const at = (on: number, to: number, y: number): V3 => [x + u[0] * on + r[0] * to - s.x, y, z + u[1] * on + r[1] * to - s.z];
  const [grey, dark, rock] = [rgb(0xb3a896), rgb(0x8d8478), rgb(0xa8917a)];
  const end = half + 4;
  const far = end + RAMP;
  // the road over it: up one side, across, down the other
  for (const [c0, c1, y0, y1] of [[-far, -end, 0.02, DECK], [-end, end, DECK, DECK], [end, far, DECK, 0.02]]) {
    f.face([at(-LID_HALF, c0, y0), at(-LID_HALF, c1, y1), at(LID_HALF, c1, y1), at(LID_HALF, c0, y0)], [[c0, -LID_HALF], [c1, -LID_HALF], [c1, LID_HALF], [c0, LID_HALF]], [1, 1, 1], K.road, UP);
    for (const e of [-1, 1]) {
      const on = e * LID_HALF;
      // the rail at its edge, both faces and its top
      const [p, q] = e < 0 ? [[c0, y0], [c1, y1]] : [[c1, y1], [c0, y0]];
      f.face([at(on, p[0], p[1]), at(on, q[0], q[1]), at(on, q[0], q[1] + 1), at(on, p[0], p[1] + 1)], [[p[0], 0], [q[0], 0], [q[0], 1], [p[0], 1]], grey, K.concrete);
      f.face([at(on - e * 0.25, q[0], q[1]), at(on - e * 0.25, p[0], p[1]), at(on - e * 0.25, p[0], p[1] + 1), at(on - e * 0.25, q[0], q[1] + 1)], [[q[0], 0], [p[0], 0], [p[0], 1], [q[0], 1]], grey, K.concrete);
      f.face([at(on, p[0], p[1] + 1), at(on, q[0], q[1] + 1), at(on - e * 0.25, q[0], q[1] + 1), at(on - e * 0.25, p[0], p[1] + 1)], [[p[0], 0], [q[0], 0], [q[0], 0.25], [p[0], 0.25]], grey, K.plain);
      if (y0 === y1) f.face([at(on, p[0], BEAM), at(on, q[0], BEAM), at(on, q[0], DECK), at(on, p[0], DECK)], [[p[0], 0], [q[0], 0], [q[0], DECK - BEAM], [p[0], DECK - BEAM]], grey, K.concrete);
      else {
        // the bank the ramp lies on, and round its corner under the bridge
        const foot = (h: number): number => e * (LID_HALF + h);
        f.face([at(foot(p[1]), p[0], -0.05), at(foot(q[1]), q[0], -0.05), at(on, q[0], q[1]), at(on, p[0], p[1])], [[p[0], 0], [q[0], 0], [q[0], 9], [p[0], 9]], rock, K.gravel);
        const side = c0 < 0 ? -1 : 1;
        const corner = [at(foot(DECK), side * end, -0.05), at(on, side * half, -0.05), at(on, side * end, DECK)];
        f.face(e * side < 0 ? corner.reverse() : corner, [[0, 0], [4, 0], [2, 9]], rock, K.gravel);
      }
    }
  }
  f.face([at(-LID_HALF, end, BEAM), at(-LID_HALF, -end, BEAM), at(LID_HALF, -end, BEAM), at(LID_HALF, end, BEAM)], [[end, 0], [-end, 0], [-end, 40], [end, 40]], dark.map((c) => c * 0.6), K.concrete, [0, -1, 0]);
  for (const e of [-1, 1]) {
    const slope = [at(-LID_HALF, e * half, -0.05), at(LID_HALF, e * half, -0.05), at(LID_HALF, e * end, BEAM), at(-LID_HALF, e * end, BEAM)];
    f.face(e > 0 ? slope.reverse() : slope, [[-LID_HALF, 0], [LID_HALF, 0], [LID_HALF, 6.6], [-LID_HALF, 6.6]], dark, K.concrete);
    b.raised.push({ floors: [], walls: [...world(-LID_HALF - DECK, e * end), ...world(BANK, e * half), 0.3, 0, SOLID_TOP, 0, SOLID_TOP] });
  }
  function world(on: number, to: number): number[] { return [x + u[0] * on + r[0] * to, z + u[1] * on + r[1] * to]; }
  const turned = Math.atan2(r[0], r[1]);
  for (const c of piers) {
    for (const on of [-15, -5, 5, 15]) { const p = at(on, c, 0); f.turned(p[0], p[2], 10, [[-0.1, 0.55, grey, K.concrete], [BEAM - 0.9, 0.55, grey, K.concrete]], false); }
    const p = at(0, c, BEAM - 0.45);
    f.box(p[0], p[1], p[2], LID_HALF * 1.9, 0.9, 1.3, grey, K.concrete, turned, '+y');
    b.raised.push({ floors: [], walls: [...world(-15.4, c), ...world(15.4, c), 0.55, 0, BEAM, 0, BEAM] });
  }
  // the bank of earth across the road
  const [w, top] = [half + 9, 6.4];
  f.face([at(BANK, -w, -0.05), at(BANK, w, -0.05), at(BANK + 13, w, top), at(BANK + 13, -w, top)], [[-w, 0], [w, 0], [w, 14], [-w, 14]], rgb(0x94795a), K.dirt);
  f.face([at(BANK + 13, -w, top), at(BANK + 13, w, top), at(BANK + 34, w, top), at(BANK + 34, -w, top)], [[-w, 14], [w, 14], [w, 35], [-w, 35]], rgb(0x9c8262), K.dirt, UP);
  f.face([at(BANK + 34, -w, top), at(BANK + 34, w, top), at(BANK + 46, w, -0.05), at(BANK + 46, -w, -0.05)], [[-w, 35], [w, 35], [w, 48], [-w, 48]], rgb(0x94795a), K.dirt);
  b.raised.push({ floors: [], walls: [...world(BANK + 2.4, -w), ...world(BANK + 2.4, w), 1.4, 0, SOLID_TOP, 0, SOLID_TOP] });
}

/** A freight car on its track: a boxcar or a tank car, on two trucks. */
function freight(b: DistrictBuilder, f: Faces, s: Square, [x, z, deg, h]: number[], n: number): void {
  const yaw = Math.PI / 2 - (deg * Math.PI) / 180;
  const [c, q] = [Math.cos(yaw), -Math.sin(yaw)];
  const at = (on: number, to: number): [number, number] => [x + c * on - q * to - s.x, z + q * on + c * to - s.z];
  const y = h + 0.18; // (the top of the rail)
  const black = rgb(0x26231f);
  for (const on of [-5.4, 5.4]) {
    const [px, pz] = at(on, 0);
    f.box(px, y + 0.5, pz, 2.6, 0.72, 2.1, black, K.plain, yaw, 'none');
  }
  const [px, pz] = at(0, 0);
  f.box(px, y + 1.05, pz, 15.6, 0.34, 2.5, black, K.plain, yaw, 'none');
  if (roll(n, 5) < 0.3) {
    const paint = rgb(pickOf([0x23211f, 0xc9c4b8, 0x5b5f63], `tank/${n}`));
    const SIDES = 10;
    const point = (on: number, i: number, k: number): V3 => {
      const a = (i / SIDES) * Math.PI * 2;
      const [wx, wz] = at(on, Math.cos(a) * 1.45 * k);
      return [wx, y + 2.75 + Math.sin(a) * 1.45 * k, wz];
    };
    for (let i = 0; i < SIDES; i++) f.face([point(-7.4, i, 1), point(-7.4, i + 1, 1), point(7.4, i + 1, 1), point(7.4, i, 1)], [[0, i * 0.9], [0, i * 0.9 + 0.9], [14.8, i * 0.9 + 0.9], [14.8, i * 0.9]], paint, K.plain);
    for (const e of [-1, 1]) {
      const cap = Array.from({ length: SIDES }, (_, i): V3 => point(e * 7.4, i, 1));
      f.face(e > 0 ? cap.reverse() : cap, cap.map((p) => [p[0], p[1]] as [number, number]), paint, K.plain);
    }
    f.box(px, y + 4.35, pz, 1.4, 0.5, 1.2, paint, K.plain, yaw);
  } else {
    const paint = rgb(pickOf([0x7a3324, 0x5e2f22, 0x6d6a63, 0x2f4a66, 0x8a6a2c, 0x4a4f45], `box/${n}`));
    f.box(px, y + 2.75, pz, 15.2, 3.1, 2.95, paint, K.ribs, yaw, 'none');
  }
  const [ex, ez] = [Math.cos(yaw), -Math.sin(yaw)];
  b.raised.push({ floors: [], walls: [x - ex * 8.7, z - ez * 8.7, x + ex * 8.7, z + ez * 8.7, 1.45, h, h + 4.4, h, h + 4.4] });
}

function* build(b: DistrictBuilder, s: Square): Generator<string, void, void> {
  const f = new Faces();
  yield* walls(f, s);
  yield* behind(f, s);
  for (const p of s.portals) portal(b, f, s, p);
  s.trains.forEach((t, i) => freight(b, f, s, t, i + s.i * 100 + s.j));
  yield 'bridges and trains';
  const solid: number[] = [];
  for (const p of s.walls) if (p.kind !== NONE) solid.push(p.a[0], p.a[1], p.b[0], p.b[1], WALL_HALF + 0.12, 0, SOLID_TOP, 0, SOLID_TOP);
  for (const q of s.stops) solid.push(...stopSolid(q));
  for (const p of s.palms) solid.push(p.x, p.z, p.x, p.z, 0.22, 0, 6, 0, 6);
  b.raised.push({ floors: [], walls: solid });
  yield 'solids';
  const stone = b.nightGlow(b.res.material(stoneMaterial(edgeSigns(b))), 0, 1);
  const m = new THREE.Mesh(b.res.geometry(f.geometry()), stone);
  m.name = 'edge/walls';
  m.receiveShadow = true;
  m.userData.soft = true; // (what is solid of it is in `raised`: nothing has to be looked for)
  b.add(m);
  yield 'walls laid';
  const n = s.houses.length + s.palms.length;
  if (!n) return;
  const [g, lean] = [b.res.geometry(houseShape(false)), b.res.geometry(houseShape(false, true))];
  const [look, stucco] = [new Float32Array(n * 4), new Float32Array(n * 3)];
  const paint = b.nightGlow(b.res.material(houseMaterial(false, uNear)), 0, 1);
  const mesh = new THREE.InstancedMesh(g, paint, n);
  const at = mesh.instanceMatrix.array as Float32Array;
  for (let i = 0; i < s.houses.length; i++) {
    putHouse(s.houses[i], i, s.x, s.z, at, look, stucco);
    if (i % 600 === 599) yield 'houses';
  }
  s.palms.forEach((p, i) => putPalm(p, s.houses.length + i, s.x, s.z, at, look));
  const [looks, stuccos] = [new THREE.InstancedBufferAttribute(look, 4), new THREE.InstancedBufferAttribute(stucco, 3)];
  for (const q of [g, lean]) {
    q.setAttribute('aHouse', looks);
    q.setAttribute('aStucco', stuccos);
    q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), 26);
  }
  // (its own bounds: three would leave out the second storeys, and a palm is moved off the middle of its shape)
  const [minX, maxX, minZ, maxZ] = boundsOf(s);
  const round = new THREE.Sphere(new THREE.Vector3((minX + maxX) / 2 - s.x, 6, (minZ + maxZ) / 2 - s.z), Math.hypot(maxX - minX, maxZ - minZ) / 2 + 24);
  mesh.name = 'edge/houses';
  mesh.receiveShadow = true;
  b.add(mesh);
  yield 'houses';
  // the palms along the walls are the houses' own shape with only its palm shown. Close by, where the shape has all its parts, they are drawn by themselves
  let palms: THREE.InstancedMesh | null = null;
  if (s.palms.length) {
    const h = s.houses.length;
    const own = b.res.geometry(palmShape());
    own.setAttribute('aHouse', new THREE.InstancedBufferAttribute(look.slice(h * 4), 4));
    own.setAttribute('aStucco', new THREE.InstancedBufferAttribute(stucco.slice(h * 3), 3));
    own.boundingSphere = g.boundingSphere!.clone();
    palms = new THREE.InstancedMesh(own, paint, s.palms.length);
    palms.instanceMatrix.array.set(at.subarray(h * 16));
    palms.name = 'edge/palms';
    b.add(palms);
  }
  let close: boolean | null = null;
  const choose = (): void => {
    const off = Math.hypot(Math.max(minX - viewer.cam.x, 0, viewer.cam.x - maxX), Math.max(minZ - viewer.cam.z, 0, viewer.cam.z - maxZ));
    const now = off < (close === false ? LEAN.to : LEAN.from);
    if (now === close) return;
    close = now;
    mesh.geometry = now ? g : lean;
    mesh.count = now ? s.houses.length : n;
    mesh.visible = mesh.count > 0;
    // (a sphere each: whoever culls them works out the one round what is shown, and writes it over what is there)
    mesh.boundingSphere = round.clone();
    if (palms) {
      palms.visible = now;
      palms.boundingSphere = round.clone();
    }
  };
  choose();
  b.every(choose);
  yield 'palms';
}

const boundsMade = new Map<Square, number[]>();
function boundsOf(s: Square): number[] {
  const had = boundsMade.get(s);
  if (had) return had;
  const out = [Infinity, -Infinity, Infinity, -Infinity];
  const take = (x: number, z: number, m: number): void => {
    out[0] = Math.min(out[0], x - m);
    out[1] = Math.max(out[1], x + m);
    out[2] = Math.min(out[2], z - m);
    out[3] = Math.max(out[3], z + m);
  };
  for (const h of s.houses) take(h.x, h.z, 17);
  for (const p of s.palms) take(p.x, p.z, 3);
  for (const w of s.walls) for (const p of [w.a, w.b]) take(p[0], p[1], 3);
  for (const [x0, z0, x1, z1] of s.pads) { take(x0, z0, 0); take(x1, z1, 0); }
  for (const p of s.portals) take(p[0], p[1], p[3] + 130);
  boundsMade.set(s, out);
  return out;
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const file = await Object.values(FILE)[0]();
  const city: EdgeCity = edgeCity(file);
  const ids: string[] = [];
  for (const s of city.squares) {
    ids.push(s.id);
    if (registry.has(s.id)) continue;
    const [minX, maxX, minZ, maxZ] = boundsOf(s);
    registry.add({
      id: s.id,
      bounds: { minX, maxX, minZ, maxZ },
      origin: { x: s.x, z: s.z },
      version: 1,
      near: NEAR,
      estimate: { vertices: 12000 + s.houses.length * 6, geometryMB: 1, canvasMB: 0 },
      build: (b) => build(b, s),
    });
  }
  ids.push(registerNear(registry, city));
  return ids;
}
