// The planting at the resort fronts, built from the plan's quadruples. Palms and the Italian cypress are the game's own (world/props.ts), street
// trees are the Strip's (s1Trees.ts); pines, flower planters and clipped hedges are here. Everything that stands is solid.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { leafBlob } from './leafBlob.ts';
import { cypressTree, palmPieces } from '../world/props.ts';
import { Merger } from '../world/southKit.ts';
import { plantTrees } from './s1Trees.ts';
import type { Tree } from './s1TreeSelect.ts';
import { hillWoods, type HillTree } from './heroWynnTrees.ts';
import { adopt } from './s1Welcome.ts';

export const FAN = 0;
export const DATE = 1;
export const LEAF = 2;
export const CYPRESS = 3;
export const PINE = 4;
export const BED = 5;
export const HEDGE = 6;
export const SHRUB = 7;

/** How many plants go into one merge: keeps each build step short and each mesh local enough to be culled. */
const BATCH = 90;

interface Mats {
  bark: THREE.Material;
  pine: THREE.Material[];
  hedge: THREE.Material[];
  kerb: THREE.Material;
  soil: THREE.Material;
  bloom: THREE.Material[];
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

function materials(b: DistrictBuilder): Mats {
  const leaves = leafTexture(b);
  const std = (color: number, roughness = 0.95) => b.res.material(new THREE.MeshStandardMaterial({ color, roughness, flatShading: true }));
  return {
    bark: std(0x5a3a22),
    pine: [std(0x35603a), std(0x476f38), std(0x55784a)],
    // smooth-lit, unlike the rest: these are the leaf clumps of hedges and shrubs
    hedge: [0x679c4a, 0x80ae58].map((color) => b.res.material(new THREE.MeshStandardMaterial({ color, map: leaves, roughness: 1 }))),
    kerb: std(0xcbbca6, 0.8),
    soil: std(0x35552a),
    bloom: [std(0xd94f7e, 0.7), std(0xe8b23a, 0.7), std(0xf2ede2, 0.7)],
  };
}

/** A pine in two tiers on a short trunk. */
function pineInto(mg: Merger, m: Mats, x: number, z: number, h: number, seed: number): void {
  mg.add(new THREE.CylinderGeometry(0.12, 0.2, h * 0.3, 5, 1, true).translate(x, h * 0.15, z), m.bark);
  const leaf = m.pine[seed % 3];
  mg.add(new THREE.ConeGeometry(h * 0.3, h * 0.6, 7, 1, true).rotateY(seed).translate(x, h * 0.5, z), leaf, true);
  mg.add(new THREE.ConeGeometry(h * 0.22, h * 0.48, 7, 1, true).rotateY(seed * 2).translate(x, h * 0.76, z), leaf, true);
}

/** A low stone planter 3 m long, heaped with leaves and blooms. */
function bedInto(mg: Merger, m: Mats, x: number, z: number, yaw: number, seed: number): void {
  const put = (g: THREE.BufferGeometry, mat: THREE.Material) => mg.add(g.rotateY(yaw).translate(x, 0, z), mat);
  put(new THREE.BoxGeometry(1.3, 0.45, 3).translate(0, 0.225, 0), m.kerb);
  put(new THREE.BoxGeometry(1.1, 0.12, 2.8).translate(0, 0.5, 0), m.soil);
  for (let i = 0; i < 10; i++) {
    const u = ((0.5 + i * 0.7548776662466927) % 1) - 0.5;
    const v = ((0.5 + i * 0.5698402909980532) % 1) - 0.5;
    put(new THREE.OctahedronGeometry(0.2, 0).scale(1, 0.7, 1).translate(u * 0.9, 0.62, v * 2.5), m.bloom[(seed + (i % 4 === 0 ? 1 : 0) + (i % 7 === 3 ? 2 : 0)) % 3]);
  }
}

/** A stretch of hedge, 2.05 m along its heading so that neighbours touch: a low base with three rounded heads. */
function hedgeInto(mg: Merger, m: Mats, x: number, z: number, yaw: number, seed: number): void {
  const put = (g: THREE.BufferGeometry, mat: THREE.Material) => mg.add(g.rotateY(yaw).translate(x, 0, z), mat, true);
  put(new THREE.BoxGeometry(0.6, 0.4, 2.05).translate(0, 0.2, 0), m.hedge[0]);
  for (let i = 0; i < 3; i++) {
    const r = 0.34 + (((seed >> i) & 3) * 0.04);
    put(leafBlob(seed + i).scale(r * 1.1, r * 0.85, r * 1.15).rotateY(seed + i).translate(0, 0.45, (i - 1) * 0.68), m.hedge[(seed + i) % 2]);
  }
}

/** A clump of garden shrubs about `r` across, the green layer under the palms and pines. */
function shrubInto(mg: Merger, m: Mats, x: number, z: number, r: number, seed: number): void {
  for (let i = 0; i < 3; i++) {
    const a = seed + i * 2.1;
    const k = i === 0 ? 1 : 0.7;
    mg.add(leafBlob(seed + i).scale(r * k, r * k * 0.85, r * k).rotateY(a).translate(x + (i && Math.cos(a) * r * 0.8), r * k * 0.6, z + (i && Math.sin(a) * r * 0.8)), m.hedge[(seed + i) % 2]);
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
    if (!inLane(plan[i], plan[i + 1], plan[i + 2], plan[i + 3], blocked)) items.push([plan[i], plan[i + 1] - origin.x, plan[i + 2] - origin.z, plan[i + 3]]);
  }
  // north to south, so that each batch is a short stretch of the front
  items.sort((p, q) => p[2] - q[2] || p[1] - q[1]);
  if (woods) {
    const tall = items.filter(([kind]) => kind === PINE || kind === LEAF);
    // the row along each sidewalk, west and south: the first trees within a few metres' walk
    const near = ([, x, z]: readonly number[]): boolean => !tall.some(([, px, pz]) => Math.abs(pz - z) < 4 && px < x - 4) || !tall.some(([, px, pz]) => Math.abs(px - x) < 4 && pz > z + 4);
    hillWoods(b, tall.map(([kind, x, z, h]): HillTree => ({ x, y: 0, z, h, near: near([kind, x, z]), leafy: kind === LEAF, wide: kind === LEAF ? 1.1 : 0.75 })));
    for (const [, x, z, h] of tall) b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, h, true);
    yield 'woods';
    items.splice(0, items.length, ...items.filter((t) => !tall.includes(t)));
  }
  for (let start = 0; start < items.length; start += BATCH) {
    const mg = new Merger();
    const trees: Tree[] = [];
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
      } else if (kind === LEAF) {
        trees.push({ x, z, palm: false, h: size, seed });
      } else if (kind === CYPRESS) {
        for (const c of cypressTree(size).children as THREE.Mesh[]) mg.add(c.geometry.clone().translate(x, 0, z), c.material as THREE.Material, true);
        trunk(0.55, size);
      } else if (kind === PINE) {
        pineInto(mg, m, x, z, size, seed);
        trunk(0.3, size);
      } else {
        const sin = Math.abs(Math.sin(size));
        const cos = Math.abs(Math.cos(size));
        const [w, len, h] = kind === BED ? [1.3, 3, 0.55] : [0.7, 2.05, 0.75];
        const hx = (w * cos + len * sin) / 2;
        const hz = (w * sin + len * cos) / 2;
        b.collider(x - hx, x + hx, z - hz, z + hz, 0, h, false);
        if (kind === BED) bedInto(mg, m, x, z, size, seed);
        else hedgeInto(mg, m, x, z, size, seed);
      }
    }
    adopt(b, mg.flush(b));
    plantTrees(b, trees);
    yield `planted ${Math.min(items.length, start + BATCH)} of ${items.length}`;
  }
}
