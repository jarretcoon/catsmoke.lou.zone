// The planting at the resort fronts, built from the plan's quadruples. Palms are the game's own (world/props.ts), street
// trees are the Strip's (s1Trees.ts), pines are foliage.ts; flower planters, clipped hedges and the Italian cypresses are here. Everything that stands is solid.
import { underRail } from '../realMap/railLines.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { blooms, type Mound } from '../world/flowerBed.ts';
import { grove, type GroveTree } from './groves.ts';
import { cypressBody, cypressRadius, cypressTaper, leafBlob, leafCoat, soft } from './leafBlob.ts';
import { palmPieces } from '../world/props.ts';
import { Merger } from '../world/southKit.ts';
import { plantTrees } from './s1Trees.ts';
import type { Tree } from './s1TreeSelect.ts';
import { hillWoods, type HillTree } from './heroWynnTrees.ts';
import { adopt } from './s1Welcome.ts';
import { BRIDGE_SETS, bridgeKeepOut } from './stripBridges.ts';

export const FAN = 0;
export const DATE = 1;
export const LEAF = 2;
export const CYPRESS = 3;
export const PINE = 4;
export const BED = 5;
export const HEDGE = 6;
export const SHRUB = 7;
/** What grows in a pot or tub that the place itself draws, POT_RIM high: size = how high the leaves stand over the rim. Round up to 1.3 m, above that a small clipped tree. */
export const POTTED = 8;
export const POT_RIM = 0.7;

/** How many plants go into one merge: keeps each build step short and each mesh local enough to be culled. */
const BATCH = 90;

/** The two greens of hedges and shrubs. */
const GREENS = [0x679c4a, 0x80ae58] as const;
const CYPRESS_GREEN = 0x3f7340;
/** How near, in metres, a clump shows single leaves, and how many clumps at most do. */
const LEAFY_M = 34;
const LEAFY = 150;

interface Mats {
  /** Every clump that is planted: those beside the viewer get their leaves (leafCoat). */
  clumps: GroveTree[];
  hedge: THREE.Material[];
  cypress: THREE.Material;
  bark: THREE.Material;
  kerb: THREE.Material;
  soil: THREE.Material;
  bloom: THREE.Material;
}

/** Small leaves, light and dark, to break up the flat faces of a clump seen from a step away. */
function leafTexture(b: DistrictBuilder): THREE.Texture {
  const canvas = b.res.canvas(128, 128);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#b4bcaa';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 520; i++) {
    g.fillStyle = ['#ffffff', '#e4ecd4', '#8f9a82', '#6e7a64'][i % 4];
    g.beginPath();
    g.ellipse(b.rand() * 128, b.rand() * 128, 4.5, 2.2, b.rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

/** Bark mulch: chips of a few browns, every way round, with the dark between them. */
function mulchTexture(b: DistrictBuilder): THREE.Texture {
  const canvas = b.res.canvas(128, 128);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#4c3a2c';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const [x, y] = [b.rand() * 128, b.rand() * 128];
    g.fillStyle = ['#a07a5a', '#7a5a42', '#8c6a4e', '#5e4634', '#b8906c'][i % 5];
    for (const [dx, dy] of [[0, 0], [128, 0], [0, 128], [-128, 0], [0, -128]]) {
      if (x + dx < -8 || x + dx > 136 || y + dy < -8 || y + dy > 136) continue;
      g.save();
      g.translate(x + dx, y + dy);
      g.rotate(i * 2.4);
      g.fillRect(-4 - (i % 3), -1.3, 8 + (i % 3) * 2, 2.6);
      g.restore();
    }
  }
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function materials(b: DistrictBuilder): Mats {
  const leaves = leafTexture(b);
  const std = (color: number, roughness = 0.95) => b.res.material(new THREE.MeshStandardMaterial({ color, roughness, flatShading: true }));
  return {
    // smooth-lit, unlike the rest: these are the leaf clumps of hedges and shrubs
    clumps: [],
    hedge: GREENS.map((color) => b.res.material(soft(new THREE.MeshStandardMaterial({ color, map: leaves, roughness: 1 })))),
    cypress: b.res.material(new THREE.MeshStandardMaterial({ color: CYPRESS_GREEN, map: leaves, roughness: 1 })),
    bark: std(0x5b4632),
    kerb: b.res.material(new THREE.MeshStandardMaterial({ color: 0xcbbca6, roughness: 0.8 })),
    soil: b.res.material(new THREE.MeshStandardMaterial({ map: mulchTexture(b), color: 0xb9a898, roughness: 1 })),
    bloom: b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })),
  };
}

/** Notes a clump's leaves: half as wide as `size` says, its middle at (x, y, z). */
const coat = (m: Mats, x: number, y: number, z: number, yaw: number, size: readonly [number, number, number], seed: number): void => {
  m.clumps.push({ kind: seed % 2, x, y, z, yaw, near: size, far: size, tint: GREENS[seed % 2] });
};

/** The leaves in a planter: five clumps in a row that run into each other. */
const MOUNDS: readonly Mound[] = [-0.92, -0.46, 0, 0.46, 0.92].map((z, i) => ({ y: 0.46, z, rx: 0.51, ry: i % 2 ? 0.34 : 0.28, rz: 0.42 }));

/** A low stone planter 3 m long, heaped with leaves and blooms. */
function bedInto(mg: Merger, flowers: THREE.BufferGeometry[], m: Mats, x: number, z: number, yaw: number, seed: number): void {
  const put = (g: THREE.BufferGeometry, mat: THREE.Material) => mg.add(g.rotateY(yaw).translate(x, 0, z), mat);
  put(new THREE.BoxGeometry(1.3, 0.45, 3).translate(0, 0.225, 0), m.kerb);
  put(new THREE.BoxGeometry(1.1, 0.12, 2.8).translate(0, 0.4, 0), m.soil);
  for (const [i, o] of MOUNDS.entries()) {
    put(leafBlob(seed + i).scale(o.rx, o.ry, o.rz).translate(0, o.y, o.z), m.hedge[(seed + i) % 2]);
    coat(m, x + Math.sin(yaw) * o.z, o.y, z + Math.cos(yaw) * o.z, yaw, [o.rx, o.ry, o.rz], seed + i);
  }
  flowers.push(blooms(MOUNDS, 2.6, 64, seed).rotateY(yaw).translate(x, 0, z));
}

/** A stretch of hedge, 2.05 m along its heading so that neighbours touch: a low base with three rounded heads. */
function hedgeInto(mg: Merger, m: Mats, x: number, z: number, yaw: number, seed: number): void {
  const put = (g: THREE.BufferGeometry, mat: THREE.Material) => mg.add(g.rotateY(yaw).translate(x, 0, z), mat, true);
  put(new THREE.BoxGeometry(0.6, 0.4, 2.05).translate(0, 0.2, 0), m.hedge[0]);
  for (let i = 0; i < 3; i++) {
    const r = 0.34 + (((seed >> i) & 3) * 0.04);
    put(leafBlob(seed + i).scale(r * 1.1, r * 0.85, r * 1.15).rotateY(seed + i).translate(0, 0.45, (i - 1) * 0.68), m.hedge[(seed + i) % 2]);
    // the heads' leaves, and more down the sides of the base
    const [cx, cz] = [x + Math.sin(yaw) * (i - 1) * 0.68, z + Math.cos(yaw) * (i - 1) * 0.68];
    coat(m, cx, 0.4, cz, yaw, [r * 1.15, r * 1.05, 0.44], seed + i);
    coat(m, cx, 0.12, cz, yaw + 0.4, [0.36, 0.3, 0.42], seed);
  }
}

/** The bed a clump of shrubs stands in, one metre across half of it: a stone edge as high as a hand, and mulch heaped a little toward the middle. */
const EDGE = [[1, 0], [0.99, 0.115], [0.9, 0.125], [0.88, 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
const MULCH = [[0.9, 0.07], [0.02, 0.17]].map(([r, y]) => new THREE.Vector2(r, y));
/** Turned once round and laid with its picture by the metre, not wound round the middle. */
function turned(profile: readonly THREE.Vector2[], rx: number, rz: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile as THREE.Vector2[], 14).scale(rx, 1, rz);
  const [at, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) * 1.6, at.getZ(i) * 1.6);
  return g;
}

/** A clump of garden shrubs about `r` across, the green layer under the palms and pines. */
function shrubInto(mg: Merger, m: Mats, x: number, z: number, r: number, seed: number): void {
  // (it stands in the sidewalk or in a lawn: a bed of its own)
  for (const [profile, mat] of [[EDGE, m.kerb], [MULCH, m.soil]] as const) mg.add(turned(profile, r * 1.35, r * 1.25).rotateY(seed).translate(x, 0, z), mat);
  for (let i = 0; i < 3; i++) {
    const a = seed + i * 2.1;
    const k = i === 0 ? 1 : 0.7;
    coat(m, x + (i && Math.cos(a) * r * 0.8), r * k * 0.6, z + (i && Math.sin(a) * r * 0.8), a, [r * k, r * k * 0.85, r * k], seed + i);
    mg.add(leafBlob(seed + i).scale(r * k, r * k * 0.85, r * k).rotateY(a).translate(x + (i && Math.cos(a) * r * 0.8), r * k * 0.6, z + (i && Math.sin(a) * r * 0.8)), m.hedge[(seed + i) % 2]);
  }
}

/** The leaves of a pot, and the bark they come out of: clumps that run into each other, so that nothing of it is a ball. */
function pottedInto(mg: Merger, m: Mats, x: number, z: number, h: number, seed: number): void {
  mg.add(new THREE.CircleGeometry(0.4, 12).rotateX(-Math.PI / 2).translate(x, POT_RIM + 0.012, z), m.soil);
  const clumps: (readonly [out: number, turn: number, y: number, r: number])[] = h > 1.3
    ? [0, 1, 2, 3, 4].map((i) => [i % 2 ? 0.05 : 0.02, i * 2.4, h * (0.16 + i * 0.175), h * 0.235 * (1 - i * 0.15)] as const)
    : [[0, 0, h * 0.44, h * 0.44], [h * 0.27, 0.4, h * 0.36, h * 0.31], [h * 0.25, 2.5, h * 0.42, h * 0.33], [h * 0.28, 4.4, h * 0.3, h * 0.29], [h * 0.1, 1.7, h * 0.76, h * 0.25]];
  for (const [i, [out, turn, y, r]] of clumps.entries()) {
    const [cx, cy, cz] = [x + Math.cos(seed + turn) * out, POT_RIM + y, z + Math.sin(seed + turn) * out];
    mg.add(leafBlob(seed + i).scale(r, r * 0.92, r).rotateY(seed + turn).translate(cx, cy, cz), m.hedge[(seed + i) % 2], true);
    coat(m, cx, cy, cz, seed + turn, [r, r * 0.95, r], seed + i);
  }
}

/** Whether what would be planted at (x, z) reaches a lane: a trunk, a clump, or either end of a bed or a hedge. */
function inLane(kind: number, x: number, z: number, size: number, blocked: (x: number, z: number, radius: number) => boolean): boolean {
  if (kind === BED || kind === HEDGE) {
    const [w, len] = kind === BED ? [1.3, 3] : [0.7, 2.05];
    const [ax, az] = [(Math.sin(size) * (len - w)) / 2, (Math.cos(size) * (len - w)) / 2];
    return [-1, 0, 1].some((k) => blocked(x + ax * k, z + az * k, w / 2 + 0.15));
  }
  return blocked(x, z, kind === SHRUB ? size * 0.7 : kind === CYPRESS ? 0.55 : 0.4);
}

/** Plants one resort's `plan` (world metres) into the district at `origin`, but nothing where `blocked` says a traffic lane is.
 *  `woods`: its pines and street trees are the ones that grow on the Wynn's hill. */
export function* plant(b: DistrictBuilder, plan: readonly number[], origin: { x: number; z: number }, blocked: (x: number, z: number, radius: number) => boolean = () => false, woods = false): Generator<string> {
  const m = materials(b);
  const items: [number, number, number, number][] = [];
  for (let i = 0; i < plan.length; i += 4) {
    if (plan[i] <= 4 && underRail(plan[i + 1], plan[i + 2], plan[i + 3], 1)) continue; // the tram runs there
    if (!inLane(plan[i], plan[i + 1], plan[i + 2], plan[i + 3], blocked)) items.push([plan[i], plan[i + 1] - origin.x, plan[i + 2] - origin.z, plan[i + 3]]);
  }
  // north to south, so that each batch is a short stretch of the front
  items.sort((p, q) => p[2] - q[2] || p[1] - q[1]);
  if (woods) {
    const tall = items.filter(([kind]) => kind === PINE || kind === LEAF);
    // a big wood has its boughs only in the row along each sidewalk, west and south: the first trees within a few metres' walk
    const near = ([, x, z]: readonly number[]): boolean => tall.length <= 400 || !tall.some(([, px, pz]) => Math.abs(pz - z) < 4 && px < x - 4) || !tall.some(([, px, pz]) => Math.abs(px - x) < 4 && pz > z + 4);
    // boughs reach wider than the clumps do: beside a footbridge a tree keeps to its clumps, or people would walk through its leaves
    const bridges = BRIDGE_SETS.flatMap((set) => bridgeKeepOut(set, origin.x, origin.z));
    const byBridge = (x: number, z: number, r: number): boolean => bridges.some((q) => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r);
    hillWoods(b, tall.map(([kind, x, z, h]): HillTree => ({ x, y: 0, z, h, near: near([kind, x, z]) && !byBridge(x, z, h * 0.42), leafy: kind === LEAF, wide: kind === LEAF ? 1.1 : 0.75 })));
    for (const [, x, z, h] of tall) b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, h, true);
    yield 'woods';
    items.splice(0, items.length, ...items.filter((t) => !tall.includes(t)));
  }
  for (let start = 0; start < items.length; start += BATCH) {
    const mg = new Merger();
    const flowers: THREE.BufferGeometry[] = []; // (not the merger's: it drops the colors)
    const trees: Tree[] = [];
    const pines = new Foliage();
    for (const [kind, x, z, size] of items.slice(start, start + BATCH)) {
      const seed = Math.abs(Math.round((x + origin.x) * 7 + (z + origin.z) * 13)) % 997;
      const trunk = (r: number, h: number) => b.collider(x - r, x + r, z - r, z + r, 0, h, true);
      if (kind === FAN || kind === DATE) {
        for (const p of palmPieces(size, false, seed, kind === FAN ? 'fan' : 'date')) {
          mg.add(p.geo.clone().applyMatrix4(p.matrix).translate(x, 0, z), p.mat, p.cast);
        }
        trunk(kind === FAN ? 0.3 : 0.4, size);
      } else if (kind === SHRUB) {
        b.collider(x - size * 0.7, x + size * 0.7, z - size * 0.7, z + size * 0.7, 0, size * 0.9, false);
        shrubInto(mg, m, x, z, size, seed);
      } else if (kind === POTTED) {
        pottedInto(mg, m, x, z, size, seed); // (the pot is solid: the place's own)
      } else if (kind === LEAF) {
        trees.push({ x, z, palm: false, h: size, seed });
      } else if (kind === CYPRESS) {
        const foot = 0.55;
        const tall = size - foot;
        // (the picture repeats 3 by 2 to one of its own: the body's runs in metres)
        const body = cypressBody(tall, seed);
        const uv = body.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 2);
        mg.add(body.rotateY(seed).translate(x, foot, z), m.cypress, true);
        mg.add(new THREE.CylinderGeometry(0.1, 0.15, foot + 0.3, 6).translate(x, (foot + 0.3) / 2, z), m.bark);
        // its sprays, as far up as is ever seen from close by
        const step = 0.95;
        for (let y = 0.5, i = 0; y < Math.min(tall - 0.5, 5.4); y += step, i++) {
          const r = cypressRadius(tall) * cypressTaper(y / tall) * 1.02;
          m.clumps.push({ kind: i % 2, x, y: foot + y, z, yaw: seed + i * 1.7, near: [r, step * 0.78, r], far: [r, step * 0.78, r], tint: 0x5d9657 });
        }
        trunk(0.55, size);
      } else if (kind === PINE) {
        pines.pine(x, 0, z, size, seed);
        trunk(0.3, size);
      } else {
        const sin = Math.abs(Math.sin(size));
        const cos = Math.abs(Math.cos(size));
        const [w, len, h] = kind === BED ? [1.3, 3, 0.55] : [0.7, 2.05, 0.75];
        const hx = (w * cos + len * sin) / 2;
        const hz = (w * sin + len * cos) / 2;
        b.collider(x - hx, x + hx, z - hz, z + hz, 0, h, false);
        if (kind === BED) bedInto(mg, flowers, m, x, z, size, seed);
        else hedgeInto(mg, m, x, z, size, seed);
      }
    }
    adopt(b, yield* mg.flushing(b));
    if (flowers.length) {
      const mesh = new THREE.Mesh(b.res.geometry(mergeGeometries(flowers)), m.bloom);
      for (const g of flowers) g.dispose();
      mesh.receiveShadow = true;
      b.add(mesh);
    }
    yield* plantTrees(b, trees);
    if (pines.corners) {
      const mesh = pines.mesh(foliageMaterial(b))!;
      b.res.geometry(mesh.geometry);
      b.add(mesh);
    }
    yield `planted ${Math.min(items.length, start + BATCH)} of ${items.length}`;
  }
  if (m.clumps.length) {
    const leaf = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
    grove(b, [1, 2].map((s) => ({ near: [{ geo: leafCoat(s), mat: leaf, cast: false }], far: null })), m.clumps, LEAFY_M, LEAFY);
    yield 'leaves';
  }
}
