import * as THREE from 'three';
import { INDOOR_ZONE, viewer, type PlatformBox, type WorldBuilder } from './builder';
import { birdGeometry, critterMaterial, critterTime, quadGeometry } from './critterKit';
import { lifeSpots } from './lifeSpots';
import { CROSSWALKS } from './strip';
import { rng } from './textures';
import { ABOVE_POOLS } from './drawOrder.ts';

/**
 * The animals out of doors, as two instanced bodies (critterKit.ts: a bird and a four-legged animal, posed in the shader) and
 * one set of shadow blobs, about three draw calls whatever the count. Each lives where its kind really does:
 *  - pigeons on the paving round benches and the fountains and pools, with grackles and a few sparrows at the water's edge;
 *  - a stray dog on each of two stretches of sidewalk, friendly: it trots up to Lou and sits, and gives chase if he sprints;
 *  - a few cats on the benches, who arch and run if Lou comes close;
 *  - on the vacant lots: jackrabbits (dusk and night, mostly), lizards doing push-ups, roadrunners by day, coyotes after dark and ravens.
 * Birds take off from Lou, a run, a pounce, a car, a noise, a person walking up or the dog, circle, and land again somewhere
 * quiet, and the flock goes with the first one. Nothing stands frozen: every animal idles (pecks, looks, wags, sniffs) or
 * moves. Only animals within about 80 m of the camera are simulated.
 */

const PIGEON = 0;
const GRACKLE = 1;
const SPARROW = 2;
const RAVEN = 3;
const ROADRUNNER = 4;
const DOG = 5;
const CAT = 6;
const RABBIT = 7;
const COYOTE = 8;
const LIZARD = 9;

interface Species {
  name: string;
  quad: boolean;
  /** iShape.w for the four-legged body */
  shape: number;
  size: [number, number, number];
  /** shadow blob width (m) */
  blob: number;
  coats: Array<[number, number]>;
  tail: number;
  walk: number;
  run: number;
  /** metres walked per radian of the gait phase */
  stride: number;
  /** how close Lou can come before it moves: still, walking, sprinting, pouncing (m) */
  flee: [number, number, number, number];
  /** how much of the population is out by day / at night (0-1) */
  day: number;
  night: number;
  /** cruise speed in the air (0: does not fly), the cruising heights and the wing beat (rad/s) */
  fly: number;
  alt: [number, number];
  wing: number;
  rad: number;
}

const SPECIES: Species[] = [
  { name: 'pigeon', quad: false, shape: 0, size: [1, 1, 1], blob: 0.3, coats: [[0x8e939c, 0x3f6a5c], [0x8e939c, 0x6a4a80], [0x5a5b62, 0x3a5a50], [0xcfcdc6, 0x8a8a90], [0x8a5e48, 0x4a5a4a]], tail: 1, walk: 0.55, run: 2.2, stride: 0.07, flee: [1.3, 2.6, 6, 9], day: 1, night: 0.45, fly: 8.5, alt: [3.5, 7], wing: 26, rad: 0.12 },
  { name: 'grackle', quad: false, shape: 0, size: [1.3, 1.4, 1.45], blob: 0.4, coats: [[0x1d2030, 0x2b3a68], [0x25262e, 0x3a2f55]], tail: 2.3, walk: 0.8, run: 2.6, stride: 0.09, flee: [2, 3.2, 7, 9], day: 1, night: 0.5, fly: 8, alt: [4, 8], wing: 22, rad: 0.14 },
  { name: 'sparrow', quad: false, shape: 0, size: [0.55, 0.55, 0.55], blob: 0.18, coats: [[0x8a6a4a, 0xb8a888], [0x7a6a58, 0xc0b8a8]], tail: 1, walk: 0.5, run: 2, stride: 0.05, flee: [2, 3.5, 7, 10], day: 1, night: 0.12, fly: 7, alt: [3, 6], wing: 34, rad: 0.08 },
  { name: 'raven', quad: false, shape: 0, size: [2, 2.1, 2.3], blob: 0.7, coats: [[0x15151a, 0x20202a]], tail: 1.2, walk: 0.9, run: 3, stride: 0.12, flee: [4, 6, 9, 12], day: 1, night: 0.3, fly: 9.5, alt: [8, 16], wing: 13, rad: 0.2 },
  { name: 'roadrunner', quad: false, shape: 0, size: [0.9, 1.5, 1.9], blob: 0.5, coats: [[0x7c6a4e, 0xd6cab0]], tail: 3.4, walk: 1.4, run: 5.5, stride: 0.1, flee: [3.5, 5.5, 9, 11], day: 1, night: 0, fly: 0, alt: [0, 0], wing: 0, rad: 0.15 },
  { name: 'dog', quad: true, shape: 0, size: [0.82, 0.82, 0.82], blob: 0.9, coats: [[0xb98a54, 0xe9d9b6], [0xc97a35, 0xf4ecdc], [0x2a2420, 0xb4743c], [0xf1ece2, 0xe2d9c6]], tail: 1, walk: 1.15, run: 5.2, stride: 0.17, flee: [0, 0, 0, 0], day: 1, night: 0.85, fly: 0, alt: [0, 0], wing: 0, rad: 0.32 },
  { name: 'cat', quad: true, shape: 1, size: [0.5, 0.5, 0.5], blob: 0.55, coats: [[0xc7782d, 0xf0d9b2], [0x6c6c74, 0xc9c9cd], [0x1b1b20, 0x2b2b32], [0xe9e1d2, 0xb26b2e]], tail: 1, walk: 0.8, run: 4.4, stride: 0.1, flee: [2.4, 4, 7.5, 9], day: 0.6, night: 1, fly: 0, alt: [0, 0], wing: 0, rad: 0.18 },
  { name: 'jackrabbit', quad: true, shape: 2, size: [0.5, 0.5, 0.5], blob: 0.5, coats: [[0xa08a68, 0xe2d6be], [0x9a8468, 0xdad0b8]], tail: 1, walk: 1, run: 7, stride: 0.11, flee: [5, 7, 11, 13], day: 0.5, night: 1, fly: 0, alt: [0, 0], wing: 0, rad: 0.16 },
  { name: 'coyote', quad: true, shape: 3, size: [0.92, 0.92, 0.92], blob: 0.9, coats: [[0x9a8464, 0xd9c9a8], [0x8a7a62, 0xcfc1a5]], tail: 1, walk: 1.1, run: 6.2, stride: 0.17, flee: [14, 16, 20, 22], day: 0, night: 1, fly: 0, alt: [0, 0], wing: 0, rad: 0.32 },
  { name: 'lizard', quad: true, shape: 4, size: [0.2, 0.2, 0.2], blob: 0.22, coats: [[0x9a8858, 0xcdb888], [0x8a7c58, 0xbfae82]], tail: 1, walk: 0.5, run: 2.4, stride: 0.05, flee: [1.8, 2.8, 6, 8], day: 1, night: 0, fly: 0, alt: [0, 0], wing: 0, rad: 0.08 },
];

/** The four dogs on the Strip (the coat index picks the breed, and the pose shader shapes it): a mixed tan one with flop ears, a short-legged long corgi, a big black-and-tan shepherd, a small white terrier. Size multiplies the species' own. */
const DOG_BREED_SIZE: Array<[number, number, number]> = [[1, 1, 1], [1, 1, 1.08], [1.17, 1.17, 1.17], [0.72, 0.72, 0.72]];

// what an animal is doing
const M_IDLE = 0;
const M_WANDER = 1;
const M_FLEE = 2;
const M_FLY = 3;
const M_SOAR = 4;
const M_APPROACH = 5;
const M_CHASE = 6;
const M_LEAVE = 7;
const M_HIDDEN = 8;

// the bird shader's states, and the four-legged one's
const B_PECK = 0;
const B_WALK = 1;
const B_FLAP = 2;
const B_GLIDE = 3;
const B_DRINK = 5;
const Q_STAND = 0;
const Q_SIT = 1;
const Q_LIE = 2;
const Q_SNIFF = 3;
const Q_WALK = 4;
const Q_RUN = 5;
const Q_HOP = 6;
const Q_ALERT = 7;
const Q_PUSH = 8;

interface Critter {
  sp: number;
  x: number;
  z: number;
  gy: number;
  h: number;
  yaw: number;
  pitch: number;
  bank: number;
  sc: number;
  mode: number;
  /** what the shader shows */
  st: number;
  /** the idle pose when standing about */
  pose: number;
  t: number;
  ph: number;
  tx: number;
  tz: number;
  hx: number;
  hz: number;
  /** the rectangle it keeps to on the ground */
  bx0: number;
  bx1: number;
  bz0: number;
  bz1: number;
  appear: number;
  rank: number;
  seed: number;
  col: number;
  stuck: number;
  react: number;
  startle: number;
  thx: number;
  thz: number;
  hmax: number;
  cx: number;
  cz: number;
  sr: number;
  sa: number;
  sdir: number;
  flapT: number;
  flapping: boolean;
  /** which list of landing places it uses (0 plazas and water, 1 lots) */
  pool: number;
  water: boolean;
  wx: number;
  wz: number;
  cool: number;
  face: boolean;
  zig: number;
  lastSeen: number;
  vh: number;
  turn: number;
  /** dev hooks: not frightened; show this shader state whatever it is doing */
  calm: boolean;
  force: number;
}

const critters: Critter[] = [];
const birds: Critter[] = [];
const quads: Critter[] = [];
const dogs: Critter[] = [];
const landing: Array<Array<{ x: number; z: number }>> = [[], []];

// the frame's facts about Lou, the car and the noises
const F = { t: 0, dt: 0, night: 0, camX: 0, camY: 0, camZ: 0, lx: 0, ly: 0, lz: 0, lSpeed: 0, pounce: false, carOn: false, cx: 0, cz: 0, cSpeed: 0 };
const TH = { x: 0, z: 0 };
const WALKER = { x: 0, z: 0 };

const wrap = (a: number): number => a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2));
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

// ---- the ground: what they cannot walk into (benches, planters, walls, the furniture of the street) and what they stand on
const CELL = 6;
const GX = 420;
const GZ = 1150;
const solid = new Map<number, PlatformBox[]>();
const low = new Map<number, PlatformBox[]>();
let gridBuilt = false;
const cellKey = (ix: number, iz: number): number => ix * 1024 + iz;
function buildGrid(b: WorldBuilder): void {
  gridBuilt = true;
  for (const bx of b.colliders) {
    if (bx.ramp || bx.minY > 0.9 || bx.topY < 0.04) continue;
    if (bx.maxX < -GX || bx.minX > GX || bx.maxZ < -GZ || bx.minZ > GZ) continue;
    const map = bx.topY >= 0.45 ? solid : low;
    const ix0 = Math.floor((Math.max(bx.minX, -GX) + GX) / CELL);
    const ix1 = Math.floor((Math.min(bx.maxX, GX) + GX) / CELL);
    const iz0 = Math.floor((Math.max(bx.minZ, -GZ) + GZ) / CELL);
    const iz1 = Math.floor((Math.min(bx.maxZ, GZ) + GZ) / CELL);
    for (let ix = ix0; ix <= ix1; ix++)
      for (let iz = iz0; iz <= iz1; iz++) {
        const k = cellKey(ix, iz);
        const l = map.get(k);
        if (l) l.push(bx);
        else map.set(k, [bx]);
      }
  }
}
function blockedAt(x: number, z: number, r: number): boolean {
  const ix0 = Math.floor((x - r + GX) / CELL);
  const ix1 = Math.floor((x + r + GX) / CELL);
  const iz0 = Math.floor((z - r + GZ) / CELL);
  const iz1 = Math.floor((z + r + GZ) / CELL);
  for (let ix = ix0; ix <= ix1; ix++)
    for (let iz = iz0; iz <= iz1; iz++) {
      const l = solid.get(cellKey(ix, iz));
      if (!l) continue;
      for (const bx of l) if (x > bx.minX - r && x < bx.maxX + r && z > bx.minZ - r && z < bx.maxZ + r) return true;
    }
  return false;
}
function groundAt(x: number, z: number): number {
  const l = low.get(cellKey(Math.floor((x + GX) / CELL), Math.floor((z + GZ) / CELL)));
  let g = 0.01;
  if (l) for (const bx of l) if (x >= bx.minX && x <= bx.maxX && z >= bx.minZ && z <= bx.maxZ && bx.topY > g && bx.topY < 0.45) g = bx.topY;
  return g;
}

/** Keep an animal on the Boulevard's sidewalks (not in the traffic lanes) when it lives within a plaza's width of the curb. */
function keepOffRoad(c: { x: number; bx0: number; bx1: number }): void {
  if (Math.abs(c.x) > 26) return;
  if (c.x >= 0) {
    c.bx0 = Math.max(c.bx0, 12.3);
    c.bx1 = Math.max(c.bx1, c.bx0 + 0.5);
  } else {
    c.bx1 = Math.min(c.bx1, -12.3);
    c.bx0 = Math.min(c.bx0, c.bx1 - 0.5);
  }
}

export function buildStreetAnimals(b: WorldBuilder): void {
  let stream = rng(5150);
  const R = (): number => stream();
  const rnd = (a: number, c: number): number => a + (c - a) * R();
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(R() * a.length) % a.length];

  // ---- the meshes: one bird, one four-legged animal, the shadow blobs
  const BIRD_MAX = 150;
  const QUAD_MAX = 48;
  const instAttr = (g: THREE.BufferGeometry, name: string, size: number, cap: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  };
  interface Body {
    mesh: THREE.InstancedMesh;
    colA: THREE.InstancedBufferAttribute;
    colB: THREE.InstancedBufferAttribute;
    anim: THREE.InstancedBufferAttribute;
    shape: THREE.InstancedBufferAttribute;
    cap: number;
  }
  const body = (g: THREE.BufferGeometry, kind: 'bird' | 'quad', cap: number): Body => {
    const colA = instAttr(g, 'iColA', 3, cap);
    const colB = instAttr(g, 'iColB', 3, cap);
    const anim = instAttr(g, 'iAnim', 4, cap);
    const shape = instAttr(g, 'iShape', 4, cap);
    const mesh = new THREE.InstancedMesh(g, critterMaterial(kind), cap);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.visible = false;
    mesh.renderOrder = ABOVE_POOLS;
    b.scene.add(mesh);
    return { mesh, colA, colB, anim, shape, cap };
  };
  const birdBody = body(birdGeometry(), 'bird', BIRD_MAX);
  const quadBody = body(quadGeometry(), 'quad', QUAD_MAX);
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(0,0,0,0.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), BIRD_MAX + QUAD_MAX);
  blobs.frustumCulled = false;
  blobs.castShadow = false;
  blobs.receiveShadow = false;
  blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  blobs.count = 0;
  blobs.visible = false;
  b.scene.add(blobs);

  const tmpC = new THREE.Color();
  const tmpV = new THREE.Vector3();
  const tmpS = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
  const tmpM = new THREE.Matrix4();

  // ---- making the animals
  const make = (spI: number, x: number, z: number, bounds: [number, number, number, number], opt: { col?: number; pool?: number; hx?: number; hz?: number } = {}): Critter | null => {
    const sp = SPECIES[spI];
    const bounded = (v: number, lo: number, hi: number): number => clamp(v, lo, hi);
    const px = bounded(x, bounds[0], bounds[1]);
    const pz = bounded(z, bounds[2], bounds[3]);
    if (blockedAt(px, pz, sp.rad)) return null;
    const c: Critter = {
      sp: spI,
      x: px,
      z: pz,
      gy: groundAt(px, pz),
      h: 0,
      yaw: R() * Math.PI * 2,
      pitch: 0,
      bank: 0,
      sc: rnd(0.93, 1.1),
      mode: M_IDLE,
      st: 0,
      pose: 0,
      t: rnd(0.2, 4),
      ph: R() * 6,
      tx: px,
      tz: pz,
      hx: opt.hx ?? px,
      hz: opt.hz ?? pz,
      bx0: bounds[0],
      bx1: bounds[1],
      bz0: bounds[2],
      bz1: bounds[3],
      appear: 1,
      rank: R(),
      seed: R(),
      col: opt.col ?? Math.floor(R() * sp.coats.length),
      stuck: 0,
      react: R() * 0.4,
      startle: 0,
      thx: 0,
      thz: 0,
      hmax: 5,
      cx: 0,
      cz: 0,
      sr: 8,
      sa: 0,
      sdir: 1,
      flapT: 0,
      flapping: false,
      pool: opt.pool ?? 0,
      water: false,
      wx: 0,
      wz: 0,
      cool: 0,
      face: false,
      zig: 0,
      lastSeen: -99,
      vh: 0,
      turn: 0,
      calm: false,
      force: -1,
    };
    keepOffRoad(c);
    c.x = clamp(c.x, c.bx0, c.bx1);
    critters.push(c);
    (sp.quad ? quads : birds).push(c);
    if (spI === DOG) dogs.push(c);
    return c;
  };
  const boxBounds = (cx: number, cz: number, r: number): [number, number, number, number] => [cx - r, cx + r, cz - r, cz + r];

  // ---- setting them up, once the whole world is there (the first frame)
  let ready = false;
  const setup = (): void => {
    ready = true;
    buildGrid(b);
    const outdoors = (x: number, z: number): boolean => !INDOOR_ZONE.test(b.zoneAt(x, z));
    const birdsLeft = (): number => BIRD_MAX - birds.length;

    // pigeons (and a sparrow or two) on the paving round the benches
    const benches = lifeSpots.benches.filter((s) => outdoors(s.x, s.z));
    const taken: Array<{ x: number; z: number }> = [];
    const spread = (x: number, z: number, d: number): boolean => taken.every((p) => Math.hypot(p.x - x, p.z - z) > d);
    for (const bn of benches) {
      if (birdsLeft() < 60 || R() > 0.4 || !spread(bn.x, bn.z, 14)) continue;
      taken.push(bn);
      const n = 2 + Math.floor(R() * 4);
      const col = Math.floor(R() * 3);
      for (let i = 0; i < n; i++) {
        const a = R() * Math.PI * 2;
        const d = rnd(1.4, 4.2);
        const x = bn.x + Math.sin(a) * d;
        const z = bn.z + Math.cos(a) * d;
        const c = make(i === n - 1 && R() < 0.4 ? SPARROW : PIGEON, x, z, boxBounds(bn.x, bn.z, 5), { col: R() < 0.7 ? col : undefined, hx: bn.x, hz: bn.z });
        if (c) landing[0].push({ x, z });
      }
    }
    // the water's edge: pigeons, grackles and sparrows at a fountain, a pond, a pool (not the rooftop ones nor those indoors)
    for (const w of b.waterZones) {
      if (birdsLeft() < 14 || w.y > 2 || INDOOR_ZONE.test(w.name) || /indoors|Rooftop|Wall Fountain|Waterfall/i.test(w.name)) continue;
      const cx = (w.minX + w.maxX) / 2;
      const cz = (w.minZ + w.maxZ) / 2;
      if (!outdoors(cx, cz) && !outdoors(w.minX - 2, cz)) continue;
      const area = (w.maxX - w.minX) * (w.maxZ - w.minZ);
      const spots = Math.min(5, 1 + Math.floor(area / 500));
      for (let k = 0; k < spots; k++) {
        // a point on the rim: one of the four sides, then a little way out from it
        const side = Math.floor(R() * 4);
        const off = rnd(0.7, 1.7);
        const u = R();
        const x = side < 2 ? lerp(w.minX, w.maxX, u) : side === 2 ? w.minX - off : w.maxX + off;
        const z = side < 2 ? (side === 0 ? w.minZ - off : w.maxZ + off) : lerp(w.minZ, w.maxZ, u);
        if (blockedAt(x, z, 0.5) || !outdoors(x, z)) continue;
        const n = 1 + Math.floor(R() * 3);
        for (let i = 0; i < n && birdsLeft() > 4; i++) {
          const r = R();
          const spI = r < 0.55 ? PIGEON : r < 0.82 ? GRACKLE : SPARROW;
          const px = x + (R() - 0.5) * 2;
          const pz = z + (R() - 0.5) * 2;
          const c = make(spI, px, pz, boxBounds(x, z, 3.5), { hx: x, hz: z });
          if (!c) continue;
          c.water = true;
          c.wx = cx;
          c.wz = cz;
          c.yaw = Math.atan2(cx - px, cz - pz) + (R() - 0.5) * 1.2;
          if (i === 0) landing[0].push({ x: px, z: pz });
        }
      }
    }

    // a stray dog on each of two stretches of sidewalk (between the cross streets), the cats on benches
    const gapAround = (z: number): [number, number] => {
      let lo = -1000;
      let hi = 960;
      for (const c of cuts) {
        if (c <= z && c + 17 > lo) lo = c + 17;
        if (c > z && c - 17 < hi) hi = c - 17;
      }
      return [lo, hi];
    };
    for (const [side, zc] of [[1, 110], [-1, -285]] as const) {
      const [lo, hi] = gapAround(zc);
      const z0 = Math.max(lo, zc - 70);
      const z1 = Math.min(hi, zc + 70);
      const band: [number, number, number, number] = [Math.min(side * 13.2, side * 18.6), Math.max(side * 13.2, side * 18.6), z0, z1];
      for (let k = 0; k < 6; k++) {
        const c = make(DOG, side * rnd(14, 17.5), zc + rnd(-10, 10), band, { col: side > 0 ? 0 : 2 });
        if (c) {
          c.sc = 1;
          break;
        }
      }
    }
    let cats = 0;
    for (const bn of benches) {
      if (cats >= 6 || R() > 0.3 || !spread(bn.x, bn.z, 22)) continue;
      const a = Math.atan2(Math.cos(bn.yaw), -Math.sin(bn.yaw)) + (R() < 0.5 ? 0 : Math.PI);
      const x = bn.x + Math.sin(a) * 1.5;
      const z = bn.z + Math.cos(a) * 1.5;
      const c = make(CAT, x, z, boxBounds(bn.x, bn.z, 9), { hx: x, hz: z });
      if (!c) continue;
      taken.push(bn);
      cats++;
      c.pose = pick([Q_SIT, Q_SIT, Q_LIE, Q_STAND]);
    }

    // the vacant lots: rabbits, lizards on the edges, coyotes, ravens, roadrunners
    const lots = b.zones.filter((z) => /vacant|Wet 'n Wild|Diamond Lot|Sahara east lots|Festival/i.test(z.name) && z.area >= 900 && Math.abs(z.minX) < 400);
    lots.sort((a, c) => c.area - a.area);
    // the same few of each kind at the north end (Sahara), in the middle and at the south end
    const quota = [0, 1, 2].map(() => ({ ravens: 0, runners: 0, coyotes: 0 }));
    lots.forEach((lot) => {
      const q = quota[(lot.maxZ < -500 ? 0 : lot.minZ > 300 ? 2 : 1)];
      const m = 2.2;
      const bnd: [number, number, number, number] = [lot.minX + m, lot.maxX - m, lot.minZ + m, lot.maxZ - m];
      if (bnd[1] - bnd[0] < 6 || bnd[3] - bnd[2] < 6) return;
      const at = (): [number, number] => [rnd(bnd[0], bnd[1]), rnd(bnd[2], bnd[3])];
      const place = (spI: number, near?: [number, number], pool = 1): Critter | null => {
        for (let k = 0; k < 10; k++) {
          const [x, z] = near ? [near[0] + (R() - 0.5) * 6, near[1] + (R() - 0.5) * 6] : at();
          const c = make(spI, x, z, bnd, { pool });
          if (c) return c;
        }
        return null;
      };
      const nRabbit = Math.min(4, 1 + Math.floor(lot.area / 3500));
      for (let i = 0; i < nRabbit; i++) place(RABBIT);
      for (let i = 0; i < Math.min(3, 1 + Math.floor(lot.area / 5000)); i++) {
        // lizards sit along the edge, on the low wall or the kerb
        const e = R() < 0.5 ? bnd[0] + 0.3 : bnd[1] - 0.3;
        const c = make(LIZARD, e, rnd(bnd[2], bnd[3]), bnd, { pool: 1 });
        if (c) c.pose = pick([Q_STAND, Q_PUSH, Q_PUSH]);
      }
      if (lot.area >= 2500 && q.ravens < 4 && birdsLeft() > 3) {
        const n = 2;
        const base = at();
        for (let i = 0; i < n; i++) if (place(RAVEN, base)) q.ravens++;
        landing[1].push({ x: base[0], z: base[1] });
      }
      if (lot.area >= 4000 && q.runners < 1 && place(ROADRUNNER)) q.runners++;
      if (lot.area >= 5000 && q.coyotes < 2 && place(COYOTE)) q.coyotes++;
      for (let i = 0; i < 3; i++) landing[1].push({ x: rnd(bnd[0], bnd[1]), z: rnd(bnd[2], bnd[3]) });
    });
    // two more strays, a stretch further along each side, so the Strip has four kinds of dog (after everything else, so the rest is placed as before)
    for (const [side, zc, col] of [[1, 160, 1], [-1, -335, 3]] as const) {
      const [lo, hi] = gapAround(zc);
      const z0 = Math.max(lo, zc - 40);
      const z1 = Math.min(hi, zc + 40);
      if (z1 - z0 < 8) continue;
      const band: [number, number, number, number] = [Math.min(side * 13.2, side * 18.6), Math.max(side * 13.2, side * 18.6), z0, z1];
      for (let k = 0; k < 6; k++) {
        const c = make(DOG, side * rnd(14, 17.5), rnd(z0, z1), band, { col });
        if (c) {
          c.sc = 1;
          break;
        }
      }
    }
    // every four-legged animal starts in a pose of its own kind
    for (const c of critters) if (SPECIES[c.sp].quad && c.pose === 0) idleFor(c, SPECIES[c.sp]);
  };

  /** where a cross street cuts the sidewalk (z of the crosswalks, Flamingo, Tropicana, Sahara) */
  const cuts = CROSSWALKS.map((c) => c.z).concat([0, 442.7, -936]).sort((a, c) => a - c);

  // ---- what frightens them
  const threatened = (c: Critter, sp: Species): boolean => {
    if (c.calm) return false;
    if (Math.abs(c.gy + c.h - F.ly) < 3.5) {
      const d = Math.hypot(c.x - F.lx, c.z - F.lz);
      const r = F.pounce ? sp.flee[3] : F.lSpeed > 5 ? sp.flee[2] : F.lSpeed > 1.2 ? sp.flee[1] : sp.flee[0];
      if (d < r) {
        TH.x = F.lx;
        TH.z = F.lz;
        return true;
      }
    }
    if (F.carOn && F.cSpeed > 1.5 && Math.hypot(c.x - F.cx, c.z - F.cz) < 5 + F.cSpeed * 0.5) {
      TH.x = F.cx;
      TH.z = F.cz;
      return true;
    }
    if (c.sp !== DOG && sp.flee[0] > 0) {
      for (const d of dogs) {
        if (d.mode === M_HIDDEN || Math.abs(d.x - c.x) > 5 || Math.abs(d.z - c.z) > 5) continue;
        if (Math.hypot(d.x - c.x, d.z - c.z) < (d.mode === M_CHASE || d.mode === M_APPROACH ? 4.5 : 2.4) && sp.flee[0] < 6) {
          TH.x = d.x;
          TH.z = d.z;
          return true;
        }
      }
    }
    if (c.sp === DOG) return false;
    for (const n of viewer.noises) {
      if (Math.hypot(n.x - c.x, n.z - c.z) < (n.kind === 'thump' ? 14 : 26) && sp.flee[0] < 10) {
        TH.x = n.x;
        TH.z = n.z;
        return true;
      }
    }
    // somebody walking up (asked three times a second at most)
    c.react -= F.dt;
    if (c.react <= 0) {
      c.react = 0.3 + R() * 0.2;
      if (sp.flee[0] < 10 && viewer.life.walkerNear(c.x, c.z, Math.max(1.5, sp.flee[0]), WALKER)) {
        TH.x = WALKER.x;
        TH.z = WALKER.z;
        return true;
      }
    }
    return false;
  };

  // ---- walking about on the ground
  const moveTo = (c: Critter, sp: Species, nx: number, nz: number): boolean => {
    const x = clamp(nx, c.bx0, c.bx1);
    const z = clamp(nz, c.bz0, c.bz1);
    if (blockedAt(c.x, c.z, sp.rad) || !blockedAt(x, z, sp.rad)) {
      c.x = x;
      c.z = z;
    } else if (!blockedAt(x, c.z, sp.rad)) c.x = x;
    else if (!blockedAt(c.x, z, sp.rad)) c.z = z;
    else return false;
    return true;
  };
  /** One step toward (tx, tz) at `speed`, turning as it goes; the distance still to go. */
  const walkTo = (c: Critter, sp: Species, tx: number, tz: number, speed: number, turn = 5): number => {
    const dt = F.dt;
    const dx = tx - c.x;
    const dz = tz - c.z;
    const d = Math.hypot(dx, dz);
    const diff = wrap(Math.atan2(dx, dz) - c.yaw);
    c.yaw += clamp(diff, -turn * dt, turn * dt);
    const step = Math.min(d, speed * Math.max(0.1, 1 - Math.abs(diff) / 1.4) * dt);
    if (moveTo(c, sp, c.x + Math.sin(c.yaw) * step, c.z + Math.cos(c.yaw) * step)) {
      c.ph += step / sp.stride;
      c.stuck = 0;
    } else c.stuck += dt;
    c.gy = groundAt(c.x, c.z);
    return d - step;
  };
  /** A place to run to, away from (tx, tz), inside the animal's own ground. */
  const fleeFrom = (c: Critter, sp: Species, tx: number, tz: number, dist: number): void => {
    let best = -1e9;
    let bx = c.x;
    let bz = c.z;
    const base = Math.atan2(c.x - tx, c.z - tz);
    for (const off of [0, 0.5, -0.5, 1.1, -1.1, 1.9, -1.9]) {
      const a = base + off + (R() - 0.5) * 0.3;
      const x = clamp(c.x + Math.sin(a) * dist, c.bx0, c.bx1);
      const z = clamp(c.z + Math.cos(a) * dist, c.bz0, c.bz1);
      const score = Math.hypot(x - tx, z - tz) - (blockedAt(x, z, sp.rad) ? 100 : 0) - Math.abs(off) * 0.6;
      if (score > best) {
        best = score;
        bx = x;
        bz = z;
      }
    }
    c.tx = bx;
    c.tz = bz;
    c.thx = tx;
    c.thz = tz;
    c.mode = M_FLEE;
    c.t = 6;
    c.zig = 0.4;
  };

  // ---- flying
  const takeoff = (c: Critter, sp: Species, tx: number, tz: number, cascade: boolean): void => {
    let ax = c.x - tx;
    let az = c.z - tz;
    const l = Math.hypot(ax, az);
    if (l < 0.01) {
      ax = Math.sin(c.yaw);
      az = Math.cos(c.yaw);
    } else {
      ax /= l;
      az /= l;
    }
    const th = Math.atan2(ax, az) + (R() - 0.5) * 1.1;
    c.sdir = R() < 0.5 ? -1 : 1;
    c.sr = rnd(6, 13);
    c.sa = c.sdir > 0 ? th - Math.PI / 2 : th + Math.PI / 2;
    c.cx = c.x - Math.sin(c.sa) * c.sr;
    c.cz = c.z - Math.cos(c.sa) * c.sr;
    c.hmax = lerp(sp.alt[0], sp.alt[1], R());
    c.t = rnd(3.5, 8.5);
    c.mode = M_SOAR;
    c.h = Math.max(c.h, 0.04);
    c.flapT = 1.2;
    c.flapping = true;
    if (!cascade) return;
    for (const o of birds) {
      if (o === c || (o.mode !== M_IDLE && o.mode !== M_WANDER) || o.pool !== c.pool || SPECIES[o.sp].fly === 0) continue;
      if (Math.abs(o.x - c.x) > 7 || Math.abs(o.z - c.z) > 7 || R() > 0.7) continue;
      o.startle = 0.05 + R() * 0.35;
      o.thx = tx;
      o.thz = tz;
    }
  };
  /** Somewhere quiet to come down: one of the landing places near the circle, away from Lou and anyone walking. */
  const chooseLanding = (c: Critter): boolean => {
    const list = landing[c.pool];
    const onWalk = c.pool === 0 && Math.abs(c.cx) < 26;
    for (let k = 0; k < 10; k++) {
      let p: { x: number; z: number };
      if (k < 5 && list.length) {
        p = list[Math.floor(R() * list.length)];
        if (Math.hypot(p.x - c.cx, p.z - c.cz) > 45) continue;
      } else if (k < 9 && onWalk) {
        // anywhere along the sidewalk, clear of the cross streets
        p = { x: Math.sign(c.cx || 1) * rnd(13.4, 18.4), z: c.cz + rnd(-30, 30) };
        if (cuts.some((z) => Math.abs(z - p.z) < 16)) continue;
      } else p = { x: c.hx, z: c.hz };
      if (Math.hypot(p.x - F.lx, p.z - F.lz) < 9 || (F.carOn && Math.hypot(p.x - F.cx, p.z - F.cz) < 12)) continue;
      if (viewer.life.walkerNear(p.x, p.z, 2.5)) continue;
      c.tx = p.x + (R() - 0.5) * 1.5;
      c.tz = p.z + (R() - 0.5) * 1.5;
      if (blockedAt(c.tx, c.tz, 0.2)) continue;
      return true;
    }
    return false;
  };
  const stepFlight = (c: Critter, sp: Species): void => {
    const dt = F.dt;
    const v = sp.fly * (0.9 + 0.2 * c.seed);
    const h0 = c.h;
    const yaw0 = c.yaw;
    if (c.mode === M_SOAR) {
      c.sa += (c.sdir * v * dt) / c.sr;
      c.x = c.cx + Math.sin(c.sa) * c.sr;
      c.z = c.cz + Math.cos(c.sa) * c.sr;
      c.yaw = Math.atan2(c.sdir * Math.cos(c.sa), -c.sdir * Math.sin(c.sa));
      c.h += clamp(c.hmax - c.h, -2.5 * dt, 3.4 * dt);
      c.t -= dt;
      if (c.t <= 0) {
        if (chooseLanding(c)) c.mode = M_FLY;
        else c.t = 2.5;
      }
    } else if (c.mode === M_FLY) {
      const dx = c.tx - c.x;
      const dz = c.tz - c.z;
      const d = Math.hypot(dx, dz);
      const diff = wrap(Math.atan2(dx, dz) - c.yaw);
      c.yaw += clamp(diff, -3.2 * dt, 3.2 * dt);
      const sv = v * clamp(d / 7, 0.3, 1);
      const step = Math.min(d, sv * dt);
      c.x += Math.sin(c.yaw) * step;
      c.z += Math.cos(c.yaw) * step;
      const hT = d > 7 ? c.hmax : clamp((d - 0.3) * 0.55, 0, c.hmax);
      c.h += clamp(hT - c.h, -3.4 * dt, 3.4 * dt);
      if (d < 0.35 && c.h < 0.1) {
        c.h = 0;
        c.mode = M_IDLE;
        c.t = rnd(0.6, 2);
        c.gy = groundAt(c.x, c.z);
        c.hx = c.x;
        c.hz = c.z;
        c.bx0 = c.x - 4;
        c.bx1 = c.x + 4;
        keepOffRoad(c);
        c.bz0 = c.z - 4;
        c.bz1 = c.z + 4;
        c.flapT = 0.5;
        c.flapping = true;
        c.pitch = 0;
        c.bank = 0;
        return;
      }
      c.t -= dt;
      if (c.t < -30) {
        // never found its way down: give up and land where it is
        c.h = 0;
        c.mode = M_IDLE;
      }
    } else {
      // leaving for good: straight on, climbing
      c.x += Math.sin(c.yaw) * v * dt;
      c.z += Math.cos(c.yaw) * v * dt;
      c.h += clamp(c.hmax - c.h, -2 * dt, 3 * dt);
      c.t -= dt;
      if (c.t <= 0) {
        c.mode = M_HIDDEN;
        c.appear = 0;
      }
    }
    // wings: a few beats, then a glide
    c.flapT -= dt;
    if (c.flapT <= 0) {
      c.flapping = !c.flapping;
      c.flapT = c.flapping ? rnd(0.7, 1.4) : rnd(0.5, 1.4);
    }
    const climbing = c.h - h0 > 1.2 * dt || c.h < 0.6;
    const flap = climbing || c.flapping || c.sp === SPARROW;
    c.st = flap ? B_FLAP : B_GLIDE;
    c.ph += sp.wing * dt * (c.sp === SPARROW ? 1 : 0.9 + 0.2 * c.seed);
    const dh = (c.h - h0) / Math.max(dt, 1e-4);
    c.pitch = clamp(Math.atan2(dh, v), -0.5, 0.65);
    const turnRate = wrap(c.yaw - yaw0) / Math.max(dt, 1e-4);
    c.bank = lerp(c.bank, clamp(-turnRate * 0.3, -0.7, 0.7), Math.min(1, dt * 6));
  };

  // ---- an animal's idle: what it does when nothing is bothering it
  const idleFor = (c: Critter, sp: Species): void => {
    c.mode = M_IDLE;
    c.face = false;
    switch (c.sp) {
      case DOG:
        c.pose = pick([Q_STAND, Q_SIT, Q_LIE, Q_SNIFF, Q_STAND]);
        c.t = rnd(3, 9);
        break;
      case CAT:
        c.pose = pick([Q_SIT, Q_SIT, Q_LIE, Q_STAND, Q_SNIFF]);
        c.t = rnd(4, 12);
        break;
      case RABBIT:
        c.pose = pick([Q_SIT, Q_SIT, Q_ALERT, Q_SNIFF]);
        c.t = rnd(2, 7);
        break;
      case COYOTE:
        c.pose = pick([Q_STAND, Q_ALERT, Q_SNIFF]);
        c.t = rnd(2, 6);
        break;
      case LIZARD:
        c.pose = pick([Q_STAND, Q_PUSH, Q_PUSH]);
        c.t = rnd(1.5, 5);
        break;
      default:
        c.pose = c.water && R() < 0.35 ? B_DRINK : B_PECK;
        if (c.pose === B_DRINK) c.yaw = Math.atan2(c.wx - c.x, c.wz - c.z);
        c.t = c.pose === B_DRINK ? rnd(2, 5) : rnd(1.2, 5);
    }
    void sp;
  };
  /** Where to wander to next, and how fast. */
  const wanderFrom = (c: Critter, sp: Species): void => {
    let reach = 3;
    switch (c.sp) {
      case DOG:
        reach = rnd(5, 22);
        break;
      case CAT:
        reach = rnd(2, 6);
        break;
      case RABBIT:
        reach = rnd(2.5, 9);
        break;
      case COYOTE:
        reach = rnd(8, 25);
        break;
      case LIZARD:
        reach = rnd(0.5, 1.8);
        break;
      case RAVEN:
      case ROADRUNNER:
        reach = rnd(3, 12);
        break;
      default:
        reach = rnd(0.8, 3.2);
    }
    for (let k = 0; k < 6; k++) {
      const a = k === 0 && c.sp === DOG ? (R() < 0.5 ? 0 : Math.PI) : R() * Math.PI * 2;
      const x = clamp(c.x + Math.sin(a) * reach, c.bx0, c.bx1);
      const z = clamp(c.z + Math.cos(a) * reach, c.bz0, c.bz1);
      if (Math.hypot(x - c.x, z - c.z) < 0.4 || blockedAt(x, z, sp.rad)) continue;
      c.tx = x;
      c.tz = z;
      c.mode = M_WANDER;
      c.t = 20;
      return;
    }
    idleFor(c, sp);
  };

  // ---- the stray dog: sits by Lou, chases him if he sprints, trots about otherwise
  const dogMind = (c: Critter, sp: Species): boolean => {
    c.cool -= F.dt;
    const inBand = F.lx > c.bx0 - 3 && F.lx < c.bx1 + 3 && F.lz > c.bz0 - 6 && F.lz < c.bz1 + 6 && Math.abs(F.ly - c.gy) < 2 && !F.carOn;
    const dl = Math.hypot(F.lx - c.x, F.lz - c.z);
    if (c.mode === M_CHASE) {
      c.t -= F.dt;
      const d = walkTo(c, sp, clamp(F.lx, c.bx0, c.bx1), clamp(F.lz, c.bz0, c.bz1), sp.run, 7);
      if (d < 1.1) c.t -= F.dt * 2;
      if (c.t <= 0 || !inBand) {
        c.cool = 12;
        idleFor(c, sp);
        c.pose = Q_STAND;
        c.t = 3;
      }
      return true;
    }
    if (inBand && F.lSpeed > 5.5 && dl < 14 && c.cool <= 0) {
      c.mode = M_CHASE;
      c.t = 6;
      return true;
    }
    if (c.mode === M_APPROACH) {
      if (!inBand || dl > 18 || F.lSpeed > 4) {
        idleFor(c, sp);
        return true;
      }
      // each dog sits at its own angle round Lou (by breed), so two that come together do not sit in each other
      const kk = 1.7 / Math.max(dl, 1.7);
      const off = ((c.col % 4) - 1.5) * 0.5;
      const ax = (c.x - F.lx) * kk;
      const az = (c.z - F.lz) * kk;
      const d = walkTo(c, sp, F.lx + ax * Math.cos(off) - az * Math.sin(off), F.lz + ax * Math.sin(off) + az * Math.cos(off), dl > 6 ? sp.run * 0.6 : sp.walk * 1.3, 6);
      if (dl < 2.4 || d < 0.3) {
        c.mode = M_IDLE;
        c.pose = Q_SIT;
        c.face = true;
        c.t = rnd(6, 12);
      }
      return true;
    }
    if ((c.mode === M_IDLE || c.mode === M_WANDER) && inBand && F.lSpeed < 3.5 && dl < 15 && dl > 2.6 && c.cool <= 0 && R() < F.dt * 0.8) {
      c.mode = M_APPROACH;
      return true;
    }
    if (c.mode === M_IDLE && c.face) {
      if (dl > 9 || !inBand || F.lSpeed > 4) c.face = false;
      else {
        c.yaw += clamp(wrap(Math.atan2(F.lx - c.x, F.lz - c.z) - c.yaw), -4 * F.dt, 4 * F.dt);
        c.t = Math.max(c.t, 0.5);
      }
    }
    return false;
  };

  // ---- one animal, one frame
  const step = (c: Critter): void => {
    const sp = SPECIES[c.sp];
    const dt = F.dt;
    if (c.mode === M_FLY || c.mode === M_SOAR || c.mode === M_LEAVE) {
      stepFlight(c, sp);
      return;
    }
    const quad = sp.quad;
    // the dog's own minding comes first
    if (c.sp === DOG && dogMind(c, sp)) {
      c.st = c.mode === M_CHASE ? Q_RUN : c.mode === M_APPROACH ? Q_WALK : c.pose;
      return;
    }
    // a delayed take-off (the flock goes with the first)
    if (c.startle > 0) {
      c.startle -= dt;
      if (c.startle <= 0) takeoff(c, sp, c.thx, c.thz, false);
      c.st = B_PECK;
      return;
    }
    if (c.mode !== M_FLEE && threatened(c, sp)) {
      if (sp.fly > 0) {
        takeoff(c, sp, TH.x, TH.z, true);
        return;
      }
      fleeFrom(c, sp, TH.x, TH.z, quad ? rnd(8, 16) : rnd(7, 14));
      if (c.sp === CAT) c.pose = Q_ALERT;
    }
    if (c.mode === M_FLEE) {
      c.zig -= dt;
      if (c.zig <= 0 && c.sp === RABBIT) {
        // a jackrabbit zigzags
        c.zig = 0.45;
        const a = Math.atan2(c.tx - c.x, c.tz - c.z) + (R() - 0.5) * 1.6;
        const d = 5;
        c.tx = clamp(c.x + Math.sin(a) * d, c.bx0, c.bx1);
        c.tz = clamp(c.z + Math.cos(a) * d, c.bz0, c.bz1);
      }
      const d = walkTo(c, sp, c.tx, c.tz, sp.run, 9);
      c.t -= dt;
      const away = Math.hypot(c.x - c.thx, c.z - c.thz);
      if (d < 0.4 || c.t <= 0 || c.stuck > 0.5 || away > sp.flee[3] + 5) {
        idleFor(c, sp);
        c.pose = c.sp === RABBIT || c.sp === COYOTE || c.sp === CAT ? Q_ALERT : c.pose;
        c.t = rnd(2, 4);
      }
      c.st = quad ? (c.sp === RABBIT ? Q_HOP : Q_RUN) : B_WALK;
    } else if (c.mode === M_WANDER) {
      const fast = c.sp === LIZARD || c.sp === ROADRUNNER;
      const speed = fast ? sp.run : sp.walk;
      const d = walkTo(c, sp, c.tx, c.tz, speed, 4);
      c.t -= dt;
      if (d < 0.25 || c.t <= 0 || c.stuck > 0.6) idleFor(c, sp);
      c.st = quad ? (c.sp === RABBIT ? Q_HOP : fast ? Q_RUN : Q_WALK) : B_WALK;
    } else {
      // standing about
      c.t -= dt;
      if (c.mode === M_IDLE && c.t <= 0) {
        const r = R();
        if (c.sp === PIGEON && r < 0.03) takeoff(c, sp, c.x + (R() - 0.5), c.z + (R() - 0.5), true);
        else if (r < (quad ? 0.65 : 0.5) || (c.sp === CAT && r < 0.75)) wanderFrom(c, sp);
        else idleFor(c, sp);
      }
      c.st = c.pose;
    }
    if (c.force >= 0) return;
    // a rabbit's hop is an arc; the others stay on the ground
    if (c.sp === RABBIT && (c.st === Q_HOP)) {
      const s = Math.sin(c.ph);
      c.h = Math.max(0, s) * 0.2;
      c.pitch = Math.cos(c.ph) * 0.3 * (s > 0 ? 1 : 0);
    } else {
      c.h = 0;
      c.pitch = 0;
    }
  };

  // ---- each frame
  let frame = 0;
  // The PR check puts everything back to how it was built before every view (`__game.resetSim`): no animals yet, the random stream at its start,
  // so the next frame sets them out again exactly as the first one did.
  b.onReset(() => () => {
    stream = rng(5150);
    critters.length = 0;
    birds.length = 0;
    quads.length = 0;
    dogs.length = 0;
    landing[0].length = 0;
    landing[1].length = 0;
    ready = false;
    frame = 0;
  });
  b.every((dt, t, night) => {
    const cam = viewer.cam;
    // not drawn (nor kept up) while the camera is indoors or high above the city
    const on = Math.abs(cam.x) < 330 && cam.y < 160 && !INDOOR_ZONE.test(viewer.zone);
    if (!on) {
      birdBody.mesh.visible = quadBody.mesh.visible = blobs.visible = false;
      return;
    }
    if (!ready) setup();
    critterTime.value = t;
    frame++;
    F.t = t;
    F.dt = Math.min(dt, 0.1);
    F.night = night;
    F.camX = cam.x;
    F.camY = cam.y;
    F.camZ = cam.z;
    F.lx = viewer.cat.x;
    F.ly = viewer.cat.y;
    F.lz = viewer.cat.z;
    F.lSpeed = Math.hypot(viewer.catVel.x, viewer.catVel.z);
    F.pounce = viewer.pounce;
    F.carOn = viewer.car.on;
    F.cx = viewer.car.x;
    F.cz = viewer.car.z;
    F.cSpeed = Math.abs(viewer.car.speed);
    const ACT2 = 80 * 80;
    let nb = 0;
    let nq = 0;
    let nBlob = 0;
    for (const c of critters) {
      const sp = SPECIES[c.sp];
      const dx = c.x - cam.x;
      const dz = c.z - cam.z;
      const d2 = dx * dx + dz * dz;
      const near = d2 < ACT2;
      if (near) {
        // after a while out of range it starts afresh: whatever it was doing, it is on the ground at home
        if (t - c.lastSeen > 3) {
          if (c.mode === M_FLY || c.mode === M_SOAR || c.mode === M_LEAVE || c.mode === M_FLEE || c.mode === M_CHASE || c.mode === M_APPROACH) {
            c.x = c.hx;
            c.z = c.hz;
            c.h = 0;
            c.gy = groundAt(c.x, c.z);
            idleFor(c, sp);
          }
          const pres = sp.day + (sp.night - sp.day) * night;
          c.appear = c.rank < pres ? 1 : 0;
          c.mode = c.appear > 0 ? (c.mode === M_HIDDEN ? M_IDLE : c.mode) : M_HIDDEN;
        }
        c.lastSeen = t;
        // out in the day, out at night (the birds leave and arrive on the wing, the others slip in and out when they are far)
        const pres = sp.day + (sp.night - sp.day) * night;
        const want = c.rank < pres;
        const far = d2 > 30 * 30;
        if (want && c.mode === M_HIDDEN && far) {
          c.mode = M_IDLE;
          c.appear = 0.01;
          if (sp.fly > 0 && R() < 0.8) {
            // arrives from the air
            const a = R() * Math.PI * 2;
            c.x = c.hx + Math.sin(a) * 40;
            c.z = c.hz + Math.cos(a) * 40;
            c.h = rnd(5, 9);
            c.hmax = c.h;
            c.tx = c.hx;
            c.tz = c.hz;
            c.yaw = Math.atan2(c.hx - c.x, c.hz - c.z);
            c.mode = M_FLY;
            c.appear = 1;
            c.t = 0;
          }
        } else if (!want && c.mode !== M_HIDDEN && far) {
          if (sp.fly > 0 && (c.mode === M_IDLE || c.mode === M_WANDER)) {
            c.mode = M_LEAVE;
            c.hmax = rnd(10, 16);
            c.t = rnd(5, 8);
            c.yaw = R() * Math.PI * 2;
            c.h = Math.max(c.h, 0.05);
            c.flapT = 1;
            c.flapping = true;
          } else if (c.mode !== M_LEAVE && c.mode !== M_FLY && c.mode !== M_SOAR) c.appear = Math.max(0, c.appear - F.dt * 1.5);
        }
        if (want && c.mode !== M_HIDDEN && c.appear < 1 && c.mode !== M_LEAVE) c.appear = Math.min(1, c.appear + F.dt * 1.5);
        if (c.appear <= 0 && c.mode !== M_LEAVE && c.mode !== M_FLY && c.mode !== M_SOAR) c.mode = M_HIDDEN;
        if (c.mode !== M_HIDDEN) step(c);
      }
      if (c.mode === M_HIDDEN || c.appear <= 0.01 || d2 > 95 * 95) continue;
      // ---- draw it
      const body = sp.quad ? quadBody : birdBody;
      let i: number;
      if (sp.quad) {
        if (nq >= QUAD_MAX) continue;
        i = nq++;
      } else {
        if (nb >= BIRD_MAX) continue;
        i = nb++;
      }
      const s = c.sc * c.appear;
      tmpV.set(c.x, c.gy + c.h, c.z);
      tmpE.set(-c.pitch, c.yaw, c.bank, 'YXZ');
      tmpQ.setFromEuler(tmpE);
      const bz = c.sp === DOG ? DOG_BREED_SIZE[c.col % DOG_BREED_SIZE.length] : [1, 1, 1];
      tmpS.set(sp.size[0] * bz[0] * s, sp.size[1] * bz[1] * s, sp.size[2] * bz[2] * s);
      tmpM.compose(tmpV, tmpQ, tmpS);
      body.mesh.setMatrixAt(i, tmpM);
      const coat = sp.coats[c.col % sp.coats.length];
      tmpC.setHex(coat[0]);
      body.colA.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
      tmpC.setHex(coat[1]);
      body.colB.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
      body.anim.setXYZW(i, c.ph, c.sp === DOG ? c.col % DOG_BREED_SIZE.length : 0, c.force >= 0 ? c.force : c.st, c.seed * 97.31);
      // the variation of the shape: tail (or ears) and snout a little different for each
      body.shape.setXYZW(i, sp.quad ? 0.9 + 0.2 * c.seed : sp.tail * (0.92 + 0.16 * c.seed), 0.9 + 0.2 * ((c.seed * 7.3) % 1), 0.9 + 0.2 * ((c.seed * 13.7) % 1), sp.shape);
      // its shadow on the ground (smaller the higher it is)
      const bs = sp.blob * c.appear * clamp(1 - c.h / 9, 0, 1) * (sp.quad ? 1 : 1.1);
      if (bs > 0.02) {
        tmpV.set(c.x, c.gy + 0.025, c.z);
        tmpE.set(0, c.yaw, 0, 'YXZ');
        tmpQ.setFromEuler(tmpE);
        tmpS.set(bs * (sp.quad ? 0.9 : 1), 1, bs * (sp.quad ? 1.5 : 1.3));
        tmpM.compose(tmpV, tmpQ, tmpS);
        blobs.setMatrixAt(nBlob++, tmpM);
      }
    }
    for (const [bd, n] of [[birdBody, nb], [quadBody, nq]] as const) {
      bd.mesh.count = n;
      bd.mesh.visible = n > 0;
      bd.mesh.instanceMatrix.needsUpdate = true;
      bd.colA.needsUpdate = true;
      bd.colB.needsUpdate = true;
      bd.anim.needsUpdate = true;
      bd.shape.needsUpdate = true;
    }
    blobs.count = nBlob;
    blobs.visible = nBlob > 0;
    blobs.instanceMatrix.needsUpdate = true;
    void frame;
  });

  // dev hooks (the dev server and the PR-check build): find, scare and inspect the animals
  if (import.meta.env.DEV || import.meta.env.MODE === 'check') {
    const info = (c: Critter, i: number) => ({ i, sp: SPECIES[c.sp].name, x: +c.x.toFixed(2), y: +(c.gy + c.h).toFixed(2), z: +c.z.toFixed(2), mode: c.mode, st: c.st, appear: +c.appear.toFixed(2), h: +c.h.toFixed(2) });
    (window as unknown as { __streetAnimals: unknown }).__streetAnimals = {
      /** counts by kind, and how many are in the world */
      count: () => ({ total: critters.length, birds: birds.length, quads: quads.length, drawn: [birdBody.mesh.count, quadBody.mesh.count], bySpecies: SPECIES.map((s, k) => [s.name, critters.filter((c) => c.sp === k).length]) }),
      /** the frame's facts about Lou, the car and the clock */
      frame: () => ({ ...F }),
      dogs: () => dogs.map((c) => ({ x: c.x, z: c.z, gy: c.gy, mode: c.mode, cool: c.cool, bounds: [c.bx0, c.bx1, c.bz0, c.bz1] })),
      /** everything drawn within `r` m of (x, z) */
      near: (x: number, z: number, r = 12) => critters.map(info).filter((o) => o.appear > 0.5 && Math.hypot(o.x - x, o.z - z) < r),
      /** the animals of one kind, e.g. 'dog', 'cat', 'jackrabbit', 'coyote' */
      of: (name: string) => critters.map(info).filter((o) => o.sp === name),
      /** bring one animal (the `i`th of that kind) in front of the camera, in a fixed shader state, to look at it: where it is not frightened and does not wander */
      lab: (name: string, st: number, i = 0, opt: { ph?: number; h?: number; pitch?: number; bank?: number; ahead?: number; yaw?: number; side?: number } = {}) => {
        const c = critters.filter((o) => SPECIES[o.sp].name === name)[i];
        c.calm = true;
        c.force = st;
        c.rank = -1;
        c.mode = M_IDLE;
        c.t = 1e9;
        c.startle = 0;
        c.bx0 = -1e4;
        c.bx1 = 1e4;
        c.bz0 = -1e4;
        c.bz1 = 1e4;
        c.x = viewer.cat.x + (viewer.cam.x - viewer.cat.x) * (opt.ahead ?? 0.55);
        c.z = viewer.cat.z + (viewer.cam.z - viewer.cat.z) * (opt.ahead ?? 0.55);
        const dl = Math.hypot(viewer.cam.x - viewer.cat.x, viewer.cam.z - viewer.cat.z) || 1;
        c.x += ((viewer.cam.z - viewer.cat.z) / dl) * (opt.side ?? 0);
        c.z -= ((viewer.cam.x - viewer.cat.x) / dl) * (opt.side ?? 0);
        c.gy = groundAt(c.x, c.z);
        c.yaw = Math.atan2(viewer.cam.x - viewer.cat.x, viewer.cam.z - viewer.cat.z) + Math.PI / 2 + (opt.yaw ?? 0);
        c.ph = opt.ph ?? 0;
        c.h = opt.h ?? 0;
        c.pitch = opt.pitch ?? 0;
        c.bank = opt.bank ?? 0;
        c.lastSeen = F.t;
        c.appear = 1;
        return info(c, i);
      },
      /** frighten every bird within `r` m of (x, z) as if something were there */
      scare: (x: number, z: number, r = 20) => {
        let n = 0;
        for (const c of birds) {
          if (Math.hypot(c.x - x, c.z - z) > r || SPECIES[c.sp].fly === 0 || (c.mode !== M_IDLE && c.mode !== M_WANDER)) continue;
          takeoff(c, SPECIES[c.sp], x, z, true);
          n++;
        }
        return n;
      },
    };
  }
}
