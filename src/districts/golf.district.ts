// The golf courses beside the Strip, built after photos on OpenStreetMap's own fairways, greens, tees and bunkers: Bali Hai with its white crushed
// rock, palms and black stones by the Welcome sign, the Wynn's under its pines, and the short holes of the Las Vegas Golf Center: islands of turf in bare
// desert (its range and its clubhouse: heroGolfCenter.district.ts). Lou can walk all of it and take a cart. Where everything stands is
// worked out by scripts/golf.mjs into data/street/golf.json; who else must leave the ground alone: golfCourses.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { addFlat, lin, part, type Parts, type Ring } from '../world/buildingGen.ts';
import { boulder } from '../world/gardenKit.ts';
import { GROUND_NIGHT } from '../world/groundGlow.ts';
import { Kit, vcMat } from '../world/interiorKit.ts';
import { palmPieces } from '../world/props.ts';
import { cartModel, parkVehicles } from '../world/parkedRigs.ts';
import { APRON_TILE_M, GRASS_TILE_M, GRAVEL_TILE_M, MOWN_TILE_M, SAND_TILE_M, golfCovers } from '../world/stripGround.ts';
import { FORECOURT, clubhouse } from './golfClub.ts';
import { COURSES, type Course } from '../world/golfCourses.ts';
import { farPalm, grove, pampas, type GroveKind, type GroveTree, type NearPart } from './groves.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { LEAVES, PINES, leafTree, leafage, pine } from './heroWynnTrees.ts';
import { clearing } from './laneClear.ts';
import { GROUND_Y } from './s1Frontage.ts';
import { adopt } from './s1Welcome.ts';
import { standers } from './standers.ts';
import GOLF from '../../data/street/golf.json';

interface Piece {
  o: [number, number][];
  h?: [number, number][][];
  /** The way it runs: the mower goes along it. */
  a?: number;
}
type Layout = Record<'fairway' | 'green' | 'tee' | 'bunker' | 'rough' | 'rock', Piece[]> & {
  id: string;
  paths: [number, number][][];
  trees: [kind: number, x: number, z: number, h: number][];
  stones: [x: number, z: number, size: number, yaw: number][];
  pins: [number, number][];
  carts: [x: number, z: number, yaw: number][];
  players: [x: number, z: number, yaw: number][];
};
const LAYOUT = GOLF as unknown as Layout[];

/** What the two look like: grass by how short it is cut, the ground between the holes, sand, stones. */
const LOOK = {
  'bali-hai': { turf: 0xb9cf9a, fairway: 0x6f9a3e, tee: 0x7ba646, green: 0x8fbb58, lip: 0x587c34, rock: 0xd9cfbd, sand: 0xece3d2, path: 0xa58f80, stone: 0x3b3634, plume: 0xe9dcc0, dirt: 0, flag: 0xf2d22e },
  wynn: { turf: 0xa3bd88, fairway: 0x5f8f3c, tee: 0x6b9b43, green: 0x80b052, lip: 0x4c7230, rock: 0xb9a98c, sand: 0xe9e0d0, path: 0xc3b8a8, stone: 0x8d7f70, plume: 0xd9cba8, dirt: 0, flag: 0xb3202a },
  'las-vegas': { turf: 0x9db985, fairway: 0x648f42, tee: 0x74a04a, green: 0x86b25a, lip: 0x4f7634, rock: 0xcdb497, sand: 0xece2d4, path: 0xc4bcb0, stone: 0xb49c86, plume: 0xdccaa0, dirt: 0xd0b294, flag: 0xf4f2ee },
} as const;

/** An outline with its corners cut twice: the map's points are a few metres apart, and a mower leaves none. */
function round(r: Ring, times = 2): Ring {
  for (let k = 0; k < times; k++) r = r.flatMap((p, i): Ring => {
    const q = r[(i + 1) % r.length];
    return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]];
  });
  return r;
}

/** The outline pushed `d` metres outward. */
function wider(r: Ring, d: number): Ring {
  const turn = Math.sign(r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0)) || 1;
  return r.map((p, i): [number, number] => {
    const [a, b] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]];
    const [x, z] = [b[1] - a[1], a[0] - b[0]];
    const l = Math.hypot(x, z) || 1;
    return [p[0] + ((x * d) / l) * turn, p[1] + ((z * d) / l) * turn];
  });
}

function* ground(b: DistrictBuilder, c: Course, l: Layout, ox: number, oz: number): Generator<string> {
  const look = LOOK[c.id];
  const m = yield* golfCovers(b.res);
  const local = (r: readonly (readonly [number, number])[]): Ring => r.map(([x, z]): [number, number] => [x - ox, z - oz]);
  /** `u`, `v`: the picture lies along (sin a, cos a), one repeat every `tile` metres. */
  const along = (a: number, tile: number) => (x: number, z: number): [number, number] => [((x + ox) * Math.cos(a) - (z + oz) * Math.sin(a)) / tile, ((x + ox) * Math.sin(a) + (z + oz) * Math.cos(a)) / tile];
  const parts: Parts = new Map();
  const lay = (key: string, list: readonly Piece[], color: number, tile: number, smooth = true, grow = 0): void => {
    for (const p of list) {
      const o = smooth ? round(local(p.o)) : local(p.o);
      addFlat(part(parts, key), grow ? wider(o, grow) : o, (p.h ?? []).map((h) => (smooth ? round(local(h)) : local(h))), GROUND_Y, lin(color), along(p.a ?? 0, tile));
    }
  };
  if (look.dirt) lay('dirt', [{ o: c.ring as [number, number][] }], look.dirt, SAND_TILE_M * 2, false);
  else lay('turf', [{ o: c.ring as [number, number][] }], look.turf, GRASS_TILE_M, false);
  lay('turf', l.rough, look.turf, GRASS_TILE_M);
  yield 'turf';
  lay('rock', l.rock, look.rock, GRAVEL_TILE_M);
  lay('mown', l.fairway, look.fairway, MOWN_TILE_M);
  yield 'fairways';
  for (const p of l.paths) {
    const r = local(p);
    // a ribbon eight feet wide
    const left: Ring = [];
    const right: Ring = [];
    r.forEach((q, i) => {
      const [a, e] = [r[Math.max(0, i - 1)], r[Math.min(r.length - 1, i + 1)]];
      const len = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
      const [nx, nz] = [((e[1] - a[1]) / len) * 1.22, ((a[0] - e[0]) / len) * 1.22];
      left.push([q[0] + nx, q[1] + nz]);
      right.push([q[0] - nx, q[1] - nz]);
    });
    for (let i = 1; i < r.length; i++) addFlat(part(parts, 'path'), [left[i - 1], left[i], right[i], right[i - 1]], [], GROUND_Y, lin(look.path), along(0, APRON_TILE_M));
  }
  if (c.id === 'bali-hai') lay('path', [{ o: FORECOURT }], 0xb7a792, APRON_TILE_M, false);
  // a collar of longer grass round each green, the green cut twice as fine
  lay('short', l.green, look.lip, MOWN_TILE_M, true, 1.6);
  lay('short', l.tee, look.tee, MOWN_TILE_M / 2);
  lay('short', l.green, look.green, MOWN_TILE_M / 3);
  // the turned-down edge of a bunker, then its sand
  lay('short', l.bunker, look.lip, MOWN_TILE_M, true, 0.45);
  lay('sand', l.bunker, look.sand, SAND_TILE_M);
  yield 'greens';
  const order: [string, THREE.MeshStandardMaterial, number][] = [['dirt', m.sand, 2.02], ['turf', m.turf, 2.05], ['rock', m.stone, 2.15], ['mown', m.mown, 2.3], ['path', m.path, 2.6], ['short', m.mown, 2.7], ['sand', m.sand, 2.85]];
  for (const [key, mat, at] of order) {
    const p = parts.get(key);
    if (!p?.idx.length) continue;
    const g = b.res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3));
    g.setIndex(p.idx);
    const me = new THREE.Mesh(g, mat);
    me.name = `golf/${key}`;
    me.renderOrder = at;
    me.receiveShadow = true;
    b.add(me);
    yield 'ground';
  }
  for (const mat of Object.values(m)) b.nightGlow(mat, 0, GROUND_NIGHT);
}

const [FAN, DATE, LEAF, PINE, SHRUB] = [0, 1, 2, 4, 7];

/** One tree of leaf sprays, one unit high, its paint divided by what the grove tints it with. */
function sprays(needles: boolean, seed: number): THREE.BufferGeometry {
  const H = 9;
  const f = new Foliage();
  for (const [k, tall] of [[0, 1.06], [0.31, 0.97]] as const) {
    if (needles) f.pine(0, 0, 0, H * tall, seed + k);
    else f.broadleaf(0, 0, 0, H * tall, seed + k);
  }
  const g = f.geometry().scale(1 / H, 1 / H, 1 / H);
  const list = (needles ? PINES : LEAVES).map((c) => new THREE.Color(c));
  const mean = (['r', 'g', 'b'] as const).map((p) => list.reduce((s, c) => s + c[p], 0) / list.length);
  const col = g.getAttribute('color') as THREE.BufferAttribute;
  const [r, u, l] = needles ? [1.3, 1.2, 0.95] : [0.72, 0.76, 0.7];
  for (let i = 0; i < col.count; i++) col.setXYZ(i, (col.getX(i) / mean[0]) * r, (col.getY(i) / mean[1]) * u, (col.getZ(i) / mean[2]) * l);
  g.computeBoundingSphere();
  return g;
}

/** A pine from afar, one unit high: seven ragged skirts of branches on a trunk. */
function farPine(seed: number): THREE.BufferGeometry {
  const [pos, nor, uv, col]: number[][] = [[], [], [], []];
  const put = (x: number, y: number, z: number, n: readonly [number, number, number], u: number, v: number, c: number, c2 = c, c3 = c): void => {
    pos.push(x, y, z);
    nor.push(...n);
    uv.push(u, v);
    col.push(c, c2, c3);
  };
  for (let i = 0; i < 4; i++) {
    const [a, e] = [(i * Math.PI) / 2, ((i + 1) * Math.PI) / 2];
    const n = [Math.cos(a + 0.78), 0, Math.sin(a + 0.78)] as const;
    for (const [q, y] of [[a, 0], [a, 0.3], [e, 0], [e, 0], [a, 0.3], [e, 0.3]] as const) put(Math.cos(q) * 0.022, y, Math.sin(q) * 0.022, n, 0.5, 0.5, 0.85, 0.5, 0.45);
  }
  const TIERS = 7;
  for (let t = 0; t < TIERS; t++) {
    const s = t / (TIERS - 1);
    const [y, r, tall] = [0.13 + s * 0.7, 0.225 * (1 - s) ** 0.85 + 0.035, 0.24 - s * 0.07];
    const N = 9;
    const rim = Array.from({ length: N }, (_, i) => {
      const [a, wild] = [(i / N) * 6.2832 + t * 0.7 + seed, Math.sin(i * 12.9 + t * 7.7 + seed * 3.1)];
      const out = r * (0.86 + wild * 0.24);
      return [Math.cos(a) * out, y - 0.02 + wild * 0.018, Math.sin(a) * out] as const;
    });
    rim.forEach((p, i) => {
      const q = rim[(i + 1) % N];
      const m = Math.hypot(p[0] + q[0], p[2] + q[2]) || 1;
      const n = [((p[0] + q[0]) / m) * 0.8, 0.6, ((p[2] + q[2]) / m) * 0.8] as const;
      const c = 0.62 + ((i * 5 + t * 3) % 4) * 0.09;
      put(p[0], p[1], p[2], n, i / N, 0, c * 0.86);
      put(0, y + tall, 0, n, (i + 0.5) / N, 1, c * 1.2);
      put(q[0], q[1], q[2], n, (i + 1) / N, 0, c * 0.86);
    });
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.computeBoundingSphere();
  return g;
}

function* woods(b: DistrictBuilder, c: Course, l: Layout, ox: number, oz: number): Generator<string> {
  const plain = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  const leaves = b.res.material(new THREE.MeshStandardMaterial({ map: leafage(b), vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  yield 'leaves';
  const kinds: GroveKind[] = [];
  /** Three sizes of each palm; a tree takes the nearest and is stretched the rest of the way. */
  const palms = (kind: 'fan' | 'date', sizes: readonly number[], far: THREE.BufferGeometry): { at: number; h: number }[] => sizes.map((h, i) => {
    // (the kit's shapes belong to everybody: these are copies)
    const near = palmPieces(h, false, i * 3 + 1, kind).map((p, n): NearPart => ({ geo: p.geo.clone(), mat: p.mat, matrix: p.matrix.clone(), cast: p.cast, ...(kind === 'date' && n < 2 ? { tint: n ? [1.25, 1.15, 0.8] : [2.3, 1.75, 1.35] } : {}) }));
    if (kind === 'date') {
      // the course's date palms are old and full: a second crown between the fronds of the first, standing higher
      const c = near[1];
      near.push({ ...c, geo: c.geo.clone(), matrix: c.matrix!.clone().multiply(new THREE.Matrix4().makeRotationY(0.37)).multiply(new THREE.Matrix4().makeScale(0.86, 1.5, 0.86)) });
    }
    kinds.push({ near, far: { geo: i ? far.clone() : far, mat: plain } });
    return { at: kinds.length - 1, h };
  });
  const used = new Set(l.trees.map((t) => t[0]));
  const of = new Map<number, { at: number; h: number }[]>();
  if (used.has(DATE)) of.set(DATE, palms('date', [7, 9, 11], farPalm(0x6b5540, 0.036, 0.36, 0.13, 17, 0x5d7a3a)));
  yield 'date palms';
  if (used.has(FAN)) of.set(FAN, palms('fan', [11, 13.5, 16], farPalm(0x7a6a55, 0.014, 0.125, 0.05, 15, 0x5f8340)));
  yield 'fan palms';
  for (const [kind, shape] of [[LEAF, leafTree], [PINE, pine]] as const) {
    if (!used.has(kind)) continue;
    of.set(kind, [1, 4, 6].map((seed) => {
      // near by: sprays of leaves round a small dark heart, as on the Wynn's hill; from afar the clumps
      const slim = new THREE.Matrix4().makeScale(kind === PINE ? 0.3 : 0.5, 0.84, kind === PINE ? 0.3 : 0.5);
      kinds.push({ near: [{ geo: shape(seed, false), mat: leaves, matrix: slim, cast: false, tint: kind === PINE ? [0.1, 0.16, 0.06] : [0.2, 0.28, 0.08] }, { geo: sprays(kind === PINE, seed), mat: foliageMaterial(b), cast: true }], far: { geo: kind === PINE ? farPine(seed) : shape(seed, false), mat: leaves } });
      return { at: kinds.length - 1, h: 1 };
    }));
    yield 'trees';
  }
  kinds.push({ near: [{ geo: pampas(3, 0x7f9650, LOOK[c.id].plume), mat: plain, cast: false }], far: null });
  const tuft = kinds.length - 1;
  const trees: GroveTree[] = [];
  l.trees.forEach(([kind, wx, wz, h], i) => {
    const [x, z] = [wx - ox, wz - oz];
    const yaw = ((i * 2.399963) % 6.28318);
    const stir = ((i * 7919) % 100) / 100;
    if (kind === SHRUB) {
      trees.push({ kind: tuft, x, y: 0, z, yaw, near: [h, h * 1.05, h], far: [1, 1, 1] });
      return;
    }
    const sizes = of.get(kind)!;
    if (kind === FAN || kind === DATE) {
      const v = sizes.reduce((p, q) => (Math.abs(q.h - h) < Math.abs(p.h - h) ? q : p));
      trees.push({ kind: v.at, x, y: 0, z, yaw, near: [h / v.h, h / v.h, h / v.h], far: [h, h, h] });
    } else {
      const wide = h * (0.75 + stir * 0.35);
      const list = kind === PINE ? PINES : LEAVES;
      trees.push({ kind: sizes[i % sizes.length].at, x, y: 0, z, yaw, near: [wide, h, wide], far: [wide, h, wide], tint: list[(i * 5) % list.length] });
    }
    const r = kind === DATE ? 0.35 : 0.28;
    b.collider(x - r, x + r, z - r, z + r, 0, h, true);
  });
  grove(b, kinds, trees, 105);
  yield 'groves';
  // stones along the water
  const rock = b.res.material(new THREE.MeshStandardMaterial({ color: LOOK[c.id].stone, roughness: 0.92, flatShading: true }));
  const shapes = [1, 2, 3].map((s): GroveKind => ({ near: [{ geo: boulder(s, 1, 0.8, 0.85), mat: rock, cast: true }], far: null }));
  grove(b, shapes, l.stones.map(([x, z, size, yaw], i): GroveTree => {
    if (size > 0.7) b.collider(x - ox - size * 0.4, x - ox + size * 0.4, z - oz - size * 0.4, z - oz + size * 0.4, 0, size * 0.5, false);
    return { kind: i % 3, x: x - ox, y: -0.06, z: z - oz, yaw, near: [size, size, size], far: [1, 1, 1] };
  }), 150, 260);
  yield 'stones';
}

function* play(b: DistrictBuilder, l: Layout, ox: number, oz: number, flag: number): Generator<string, void, void> {
  const k = new Kit();
  const white = vcMat(0.6);
  for (const [px, pz] of l.pins) {
    const [x, z] = [px - ox, pz - oz];
    k.cyl(white, 0xf6f4ec, x, 1.15, z, 0.012, 0.015, 2.3, 6);
    k.cyl(white, 0x20241c, x, 0.004, z, 0.055, 0.055, 0.008, 14);
    k.box(white, flag, x + 0.24, 2.12, z, 0.46, 0.3, 0.012);
    b.collider(x - 0.05, x + 0.05, z - 0.05, z + 0.05, 0, 2.3, true);
  }
  // two markers on every tee, a colour for each of a hole's tees
  l.tee.forEach((t, i) => {
    const n = t.o.length;
    const [x, z] = [t.o.reduce((s, p) => s + p[0], 0) / n - ox, t.o.reduce((s, p) => s + p[1], 0) / n - oz];
    const a = t.a ?? 0;
    for (const s of [-1.6, 1.6]) k.add(new THREE.SphereGeometry(0.075, 8, 6), white, [0x1d1d1f, 0x2f62b8, 0xf4f4f0, 0xc9a13a][i % 4], x + Math.cos(a) * s, 0.07, z - Math.sin(a) * s);
  });
  // the players' clubs and balls
  for (const [px, pz, yaw] of l.players) {
    const [x, z] = [px - ox, pz - oz];
    const [cx, cz] = [x + Math.sin(yaw) * 0.42 - Math.cos(yaw) * 0.2, z + Math.cos(yaw) * 0.42 + Math.sin(yaw) * 0.2];
    k.cyl(white, 0xb9bdc2, cx, 0.46, cz, 0.008, 0.008, 0.92, 6);
    k.box(white, 0x33363b, cx + Math.sin(yaw) * 0.04, 0.02, cz + Math.cos(yaw) * 0.04, 0.1, 0.035, 0.05, yaw);
    k.add(new THREE.SphereGeometry(0.022, 8, 6), white, 0xffffff, cx + Math.sin(yaw) * 0.35, 0.022, cz + Math.cos(yaw) * 0.35);
  }
  const g = new THREE.Group();
  adopt(b, k.flush(g));
  b.root.add(g);
  yield 'flags';
  const poses = ['hold', 'free', 'pockets', 'gawk'] as const;
  standers(b, 'golfers', l.players.map(([x, z, yaw], i) => ({ x: x - ox, y: 0, z: z - oz, yaw, pose: poses[(i * 3) % 4] })));
  yield 'golfers';
  for (const roof of [0xf4f1ea, 0x1f5a30]) {
    parkVehicles(b, cartModel({ body: 0xf4f1ea, roof }), l.carts.flatMap(([x, z, yaw], i) => ((i % 3 ? 0xf4f1ea : 0x1f5a30) === roof ? [{ x: x - ox, z: z - oz, yaw: yaw + (i % 2 ? Math.PI : 0) }] : [])));
    yield 'carts';
  }
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = COURSES.map((c) => `golf-${c.id}`);
  if (registry.has(ids[0])) return ids;
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  for (const [i, c] of COURSES.entries()) {
    const l = LAYOUT.find((q) => q.id === c.id)!;
    const [xs, zs] = [c.ring.map((p) => p[0]), c.ring.map((p) => p[1])];
    const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    const origin = { x: Math.round((bounds.minX + bounds.maxX) / 2), z: Math.round((bounds.minZ + bounds.maxZ) / 2) };
    await ensureTerrain(bounds);
    registry.add({
      id: ids[i],
      bounds,
      origin,
      version: 1,
      estimate: { vertices: 60000, geometryMB: 3, canvasMB: 3 },
      *build(b) {
        const [w, d] = [bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ];
        if (c.id === 'las-vegas') b.zone(c.name, -w / 2 + 6, w / 2 - 60, -d / 2 + 10, d / 2 - 8);
        else b.zone(c.name, -w / 2 + 40, w / 2 - 45, -d / 2 + 140, d / 2 - 180);
        yield* ground(b, c, l, origin.x, origin.z);
        yield* woods(b, c, l, origin.x, origin.z);
        yield* play(b, l, origin.x, origin.z, LOOK[c.id].flag);
        if (c.id === 'bali-hai') yield* clubhouse(b, origin.x, origin.z);
      },
    });
  }
  return ids;
}
