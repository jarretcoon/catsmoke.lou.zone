// Draws the desert between the houses, the lots and the streets of the valley (scrubPlan.ts says where each plant is): whole shrubs, dry grass and stones round the camera, and out to three
// hundred yards a dome of leaves for each, six draws for half a mile square. Nothing of it is solid.
import * as THREE from 'three';
import { desertLeaves } from '../districts/desertLeaves.ts';
import { onHandGround } from '../districts/handGround.ts';
import type { Lanes } from '../districts/laneClear.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictInput } from '../streaming/registry.ts';
import { viewer } from '../world/builder.ts';
import type { Parts } from '../world/buildingGen.ts';
import { addDesertPlant, shrubColor } from '../world/desertPlants.ts';
import { CELL_M, TILE_M, areasOf, homesOf } from './cells.ts';
import type { CellFile } from './cells.ts';
import { CREOSOTE, GRASS, NUMBERS, STONE, bareOf, scrubIn } from './scrubPlan.ts';
import type { Bare } from './scrubPlan.ts';
import { keptGround } from './valleyIds.ts';

/** Whole plants this near the camera, domes out to there; over the last metres they sink into the ground, so none is seen to come or go. */
const [FULL_M, FAR_M, SINK_M] = [70, 290, 60];
const NEAR = { loadM: FAR_M + 40, keepM: FAR_M + 200 } as const;
/** The camera has gone this far before they are chosen again. */
const STEP = 9;
/** At most so many of a square at once: whole ones of one kind, and domes. */
const [MOST_FULL, MOST_FAR] = [500, 5000];
const GROUND_Y = -0.03;
/** The plants of world/desertPlants.ts that stand for the three kinds. */
const SEEDS = [1, 2, 10] as const;
const [STRAW, ROCK] = [0xa39c62, 0xa58e70];

let shapes: { full: THREE.BufferGeometry[]; far: THREE.BufferGeometry } | null = null;
function shapesOf(): { full: THREE.BufferGeometry[]; far: THREE.BufferGeometry } {
  if (shapes) return shapes;
  const full = SEEDS.map((seed) => {
    const parts: Parts = new Map();
    addDesertPlant(parts, 'one', 0, 0, 0, 1, seed);
    const p = parts.get('one')!;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3));
    g.setIndex(p.idx);
    return g;
  });
  // a stone: a lump with flat faces, sunk by a third
  const rock = new THREE.IcosahedronGeometry(1, 0).toNonIndexed();
  rock.scale(1, 0.62, 0.8).translate(0, 0.22, 0);
  rock.deleteAttribute('uv');
  rock.computeVertexNormals();
  rock.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(rock.attributes.position.count * 3).fill(1), 3));
  full.push(rock);
  // from afar: six sides and a top, dark at the foot
  const [pos, nrm, col, idx]: number[][] = [[], [], [], []];
  for (const [y, w, c] of [[-0.05, 0.62, 0.42], [0.5, 0.86, 0.8]]) for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + y;
    pos.push(Math.cos(a) * w, y, Math.sin(a) * w);
    nrm.push(Math.cos(a) * 0.7, 0.7, Math.sin(a) * 0.7);
    col.push(c, c, c);
  }
  pos.push(0, 1, 0);
  nrm.push(0, 1, 0);
  col.push(1, 1, 1);
  for (let k = 0; k < 6; k++) { const n = (k + 1) % 6; idx.push(k, k + 6, n, n, k + 6, n + 6, k + 6, 12, n + 6); }
  const far = new THREE.BufferGeometry();
  far.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  far.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  far.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  far.setIndex(idx);
  return (shapes = { full, far });
}

/** What a dome is coloured, by kind: a shrub's own green with the dust and the dry wood that show between its leaves. */
const DUST = new THREE.Color(0x857a5c);
const COLORS = [...[0, 1].map((k) => new THREE.Color(shrubColor(SEEDS[k])!).lerp(DUST, 0.5)), new THREE.Color(STRAW), new THREE.Color(ROCK)];

export function plantScrub(b: DistrictBuilder, plants: readonly number[], ox: number, oz: number): void {
  const n = plants.length / NUMBERS;
  if (!n) return;
  const { full, far } = shapesOf();
  const mat = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) counts[plants[i * NUMBERS + 3]]++;
  const mesh = (g: THREE.BufferGeometry, most: number, name: string): THREE.InstancedMesh => {
    // (a copy: a square that goes takes its buffers with it)
    const m = new THREE.InstancedMesh(b.res.geometry(g.clone()), mat, Math.max(1, most));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, most) * 3), 3).setUsage(THREE.DynamicDrawUsage);
    m.name = name;
    m.count = 0;
    m.visible = false;
    m.receiveShadow = true;
    m.userData.soft = true;
    b.add(m);
    return m;
  };
  const whole = full.map((g, k) => mesh(g, Math.min(MOST_FULL, counts[k]), 'metro/scrub'));
  const domes = mesh(far, Math.min(MOST_FAR, n), 'metro/scrub far');
  const all = [...whole, domes];
  const eye = new THREE.Vector3(Infinity, 0, 0);
  const put = (m: THREE.InstancedMesh, i: number, size: number, own: boolean): void => {
    const o = i * NUMBERS, kind = plants[o + 3], light = plants[o + 5];
    const e = m.instanceMatrix.array as Float32Array, at = m.count * 16, [c, s] = [Math.cos(plants[o + 4]) * size, Math.sin(plants[o + 4]) * size];
    e[at] = c; e[at + 1] = 0; e[at + 2] = -s; e[at + 3] = 0;
    e[at + 4] = 0; e[at + 5] = size * (kind === CREOSOTE ? 1.15 : 0.95); e[at + 6] = 0; e[at + 7] = 0;
    e[at + 8] = s; e[at + 9] = 0; e[at + 10] = c; e[at + 11] = 0;
    e[at + 12] = plants[o] - ox; e[at + 13] = GROUND_Y; e[at + 14] = plants[o + 1] - oz; e[at + 15] = 1;
    // (a whole plant has its colours in its shape)
    const q = COLORS[kind], t = m.instanceColor!.array as Float32Array, w = own && kind !== STONE;
    t[m.count * 3] = w ? light : q.r * light;
    t[m.count * 3 + 1] = w ? light : q.g * light;
    t[m.count * 3 + 2] = w ? light : q.b * light;
    m.count++;
  };
  const choose = (): void => {
    eye.copy(viewer.cam);
    for (const m of all) m.count = 0;
    const high = eye.y * eye.y;
    if (high < FAR_M * FAR_M) for (let i = 0; i < n; i++) {
      const o = i * NUMBERS, d2 = (plants[o] - eye.x) ** 2 + (plants[o + 1] - eye.z) ** 2 + high;
      if (d2 >= FAR_M * FAR_M) continue;
      const kind = plants[o + 3], r = plants[o + 2];
      if (d2 < FULL_M * FULL_M) { if (whole[kind].count < whole[kind].instanceMatrix.count) { put(whole[kind], i, r, true); continue; } }
      if (kind === STONE || (kind === GRASS && d2 > 150 * 150) || domes.count >= domes.instanceMatrix.count) continue;
      put(domes, i, r * Math.min(1, (FAR_M - Math.sqrt(d2)) / SINK_M), false);
    }
    for (const m of all) {
      m.visible = m.count > 0;
      if (!m.count) continue;
      for (const [a, size] of [[m.instanceMatrix, 16], [m.instanceColor!, 3]] as const) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, m.count * size);
        a.needsUpdate = true;
      }
      (m.boundingSphere ??= new THREE.Sphere()).set(new THREE.Vector3(eye.x - ox, 0, eye.z - oz), m === domes ? FAR_M + 2 : FULL_M + 2);
    }
  };
  choose();
  b.every(() => { if (Math.hypot(viewer.cam.x - eye.x, viewer.cam.y - eye.y, viewer.cam.z - eye.z) > STEP) choose(); });
  // the leaves on those at his feet
  desertLeaves(b, Array.from({ length: n }, (_, i) => i * NUMBERS).filter((o) => plants[o + 3] <= CREOSOTE).map((o) => ({ x: plants[o] - ox, y: GROUND_Y, z: plants[o + 1] - oz, r: plants[o + 2], seed: SEEDS[plants[o + 3]] })));
}

/** The scrub of a file's sixteen squares. */
export function scrubRows(file: CellFile, road: Lanes): DistrictInput<DistrictBuilder>[] {
  let bare: Bare | null = null;
  const ground = (): Bare => (bare ??= bareOf(areasOf(file), homesOf(file), (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, r), (x, z) => keptGround(x, z) || onHandGround(x, z)));
  const [ci, cj] = file.cell;
  const per = CELL_M / TILE_M;
  return Array.from({ length: per * per }, (_, k) => {
    const [i, j] = [ci * per + (k % per), cj * per + Math.floor(k / per)];
    const box = { x0: i * TILE_M, x1: (i + 1) * TILE_M, z0: j * TILE_M, z1: (j + 1) * TILE_M };
    const [ox, oz] = [box.x0 + TILE_M / 2, box.z0 + TILE_M / 2];
    return {
      id: `metro-scrub-${i}_${j}`,
      bounds: { minX: box.x0, maxX: box.x1, minZ: box.z0, maxZ: box.z1 },
      origin: { x: ox, z: oz },
      version: 1,
      near: NEAR,
      estimate: { vertices: 40000, geometryMB: 0.6, canvasMB: 0 },
      *build(b: DistrictBuilder) {
        yield* road.ready(box.x0, box.x1, box.z0, box.z1);
        const test = ground();
        yield 'what is bare';
        const plants = yield* scrubIn(box, test);
        yield 'scrub';
        plantScrub(b, plants, ox, oz);
      },
    };
  });
}
