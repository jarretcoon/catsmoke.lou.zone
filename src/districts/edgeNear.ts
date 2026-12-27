// What is drawn in full of the city past the border: the houses within 250 yards of the camera, the walls' pilasters, the plants and palms at their foot,
// the barricades. There are 26,000 pilasters round the city and never more than a few hundred in reach, so one set of meshes follows the camera and is
// filled again from lists sorted by hundred-metre squares whenever it has moved a few steps. One district for all of it, whatever the camera is near.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { viewer } from '../world/builder.ts';
import { addDesertPlant } from '../world/desertPlants.ts';
import type { Parts } from '../world/buildingGen.ts';
import { palmPieces } from '../world/props.ts';
import { AHEAD, BOARD, DIRT, DRUM, RAIL, SIGN, roll, stopParts } from './edgeCityPlan.ts';
import type { EdgeCity, House } from './edgeCityPlan.ts';
import { Faces, K, WALL_PAINT, edgeClock, houseMaterial, houseShadow, houseShape, pickOf, putHouse, rgb, stoneMaterial } from './edgeKit.ts';
import { AHEAD_UV, CLOSED_UV, edgeSigns } from './edgeSigns.ts';

/** Houses are drawn in full within this many metres, and their simple shape beyond (0: this district is not there). */
export const uNear = { value: 0 };
const REACH = { house: 230, pier: 260, plant: 150, palm: 250, stop: 460 } as const;
/** How far the camera goes before the lists are looked through again, and how much further out they are filled for it. */
const STEP_M = 12;
const CELL = 100;
const ID = 'edge-near';

/** Things filed by where they are. */
class Filed<T extends { x: number; z: number }> {
  private readonly cells = new Map<number, T[]>();
  add(t: T): void {
    const k = Math.floor(t.x / CELL) * 65536 + Math.floor(t.z / CELL);
    const l = this.cells.get(k);
    if (l) l.push(t);
    else this.cells.set(k, [t]);
  }
  /** Calls `each` for those within `r` of a point, the nearest squares not first: order does not matter here. */
  near(x: number, z: number, r: number, each: (t: T) => void): void {
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      for (const t of this.cells.get(i * 65536 + j) ?? []) if ((t.x - x) ** 2 + (t.z - z) ** 2 < r * r) each(t);
    }
  }
}

// ---------------------------------------------------------------- shapes

/** A pilaster: a square column of block, a hand proud of the wall either side, with a cap. */
function pierShape(): THREE.BufferGeometry {
  const f = new Faces();
  const one = [1, 1, 1];
  // (its picture begins four feet along, clear of the band the shader paints for the pilasters far away)
  const h = 2.02;
  const w = 0.42;
  const c = w / 2;
  const sides: [[number, number], [number, number]][] = [[[-c, c], [c, c]], [[c, c], [c, -c]], [[c, -c], [-c, -c]], [[-c, -c], [-c, c]]];
  sides.forEach(([a, b], i) => f.face([[a[0], -0.12, a[1]], [b[0], -0.12, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], [[1.22 + (i % 2) * 0.2, -0.12], [1.22 + (i % 2) * 0.2 + w, -0.12], [1.22 + (i % 2) * 0.2 + w, 1.82], [1.22 + (i % 2) * 0.2, 1.82]], one, K.blocks));
  f.box(0, h + 0.045, 0, 0.54, 0.09, 0.54, [1.12, 1.12, 1.12], K.plain, 0, 'none');
  return f.geometry();
}

/** Every piece of a closure in one shape; an instance shows the piece its number names (edgeCityPlan.ts). They face +z. */
function closureShape(): THREE.BufferGeometry {
  const f = new Faces();
  const [white, orange, rubber, conc, steel, dirt] = [rgb(0xd9d6cd), rgb(0xe85f10), rgb(0x17171a), rgb(0xb7b0a2), rgb(0x8b8f92), rgb(0x8a6f50)];
  // a Type III barricade: three 8 ft boards with red and white stripes on two uprights, 5 ft high
  f.group = BOARD;
  for (const y of [0.55, 0.98, 1.41]) {
    f.face([[-1.22, y - 0.1, 0.03], [1.22, y - 0.1, 0.03], [1.22, y + 0.1, 0.03], [-1.22, y + 0.1, 0.03]], [[-1.22, 0], [1.22, 0], [1.22, 0.2], [-1.22, 0.2]], white, K.stripes);
    f.face([[1.22, y - 0.1, -0.03], [-1.22, y - 0.1, -0.03], [-1.22, y + 0.1, -0.03], [1.22, y + 0.1, -0.03]], [[1.22, 0], [-1.22, 0], [-1.22, 0.2], [1.22, 0.2]], white, K.plain);
    f.face([[-1.22, y + 0.1, 0.03], [1.22, y + 0.1, 0.03], [1.22, y + 0.1, -0.03], [-1.22, y + 0.1, -0.03]], [[0, 0], [1, 0], [1, 1], [0, 1]], white, K.plain);
  }
  for (const x of [-0.85, 0.85]) {
    f.box(x, 0.8, -0.06, 0.06, 1.5, 0.06, white);
    f.box(x, 0.05, -0.02, 0.07, 0.08, 1.3, white, K.plain, 0, 'none');
    // the lamp at its top
    f.box(x, 1.6, -0.02, 0.05, 0.1, 0.05, rubber);
    f.turned(x, -0.02, 8, [[1.63, 0.09, orange, K.blink], [1.8, 0.09, orange, K.blink]]);
  }
  // sandbags on the feet
  for (const x of [-0.85, 0.85]) f.box(x, 0.16, 0.36, 0.42, 0.14, 0.26, rgb(0xb59f7a), K.plain, 0.12);
  // ROAD CLOSED, 5 ft by 3, over the boards
  f.group = SIGN;
  {
    const [u0, v0, u1, v1] = CLOSED_UV;
    f.face([[-0.76, 1.3, 0.09], [0.76, 1.3, 0.09], [0.76, 2.24, 0.09], [-0.76, 2.24, 0.09]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], white, K.sign);
    f.face([[0.76, 1.3, 0.08], [-0.76, 1.3, 0.08], [-0.76, 2.24, 0.08], [0.76, 2.24, 0.08]], [[0, 0], [1, 0], [1, 1], [0, 1]], steel, K.plain);
    for (const x of [-0.45, 0.45]) f.box(x, 1.1, 0.05, 0.05, 2.2, 0.04, steel);
  }
  // a drum: orange, with two white bands and two orange ones that shine, on a ring of rubber, a lamp on its lid
  f.group = DRUM;
  f.turned(0, 0, 12, [[-0.02, 0.4, rubber, K.plain], [0.07, 0.36, rubber, K.plain], [0.1, 0.29, orange, K.shiny], [0.34, 0.285, white, K.shiny], [0.49, 0.28, orange, K.shiny], [0.6, 0.275, white, K.shiny], [0.75, 0.27, orange, K.shiny], [0.94, 0.255, orange, K.shiny], [0.98, 0.2, orange, K.shiny]]);
  f.box(0, 1.02, 0, 0.3, 0.05, 0.06, rubber);
  f.turned(0, 0, 8, [[1.05, 0.095, orange, K.blink], [1.24, 0.095, orange, K.blink]]);
  // a length of concrete rail, 20 ft: a wide foot, a slope, a narrow top
  f.group = RAIL;
  {
    const L = 3.02;
    const side: [number, number][] = [[0.3, -0.02], [0.3, 0.08], [0.17, 0.33], [0.08, 0.82]];
    for (const e of [-1, 1]) for (let i = 0; i + 1 < side.length; i++) {
      const [[d0, y0], [d1, y1]] = [side[i], side[i + 1]];
      const c: [number, number, number][] = [[-L * e, y0, d0 * e], [L * e, y0, d0 * e], [L * e, y1, d1 * e], [-L * e, y1, d1 * e]];
      f.face(c, [[0.4, y0 * 1.7 + 0.2], [6.4, y0 * 1.7 + 0.2], [6.4, y1 * 1.7 + 0.2], [0.4, y1 * 1.7 + 0.2]], conc, K.concrete);
    }
    f.face([[-L, 0.82, 0.08], [L, 0.82, 0.08], [L, 0.82, -0.08], [-L, 0.82, -0.08]], [[0.4, 0.3], [6.4, 0.3], [6.4, 0.5], [0.4, 0.5]], conc, K.concrete);
    for (const e of [-1, 1]) {
      const out: [number, number, number][] = [...side.map(([d, y]): [number, number, number] => [L * e, y, d]), ...[...side].reverse().map(([d, y]): [number, number, number] => [L * e, y, -d])];
      f.face(e > 0 ? out.reverse().reverse() : [...out].reverse(), out.map((p) => [p[2] + 1, p[1]] as [number, number]), conc.map((c) => c * 0.8), K.plain, [e, 0, 0]);
    }
    // a reflector on every length
    for (const x of [-1.8, 1.8]) f.box(x, 0.62, 0.13, 0.16, 0.1, 0.05, orange, K.shiny, 0, 'none');
  }
  // ROAD CLOSED AHEAD: an orange diamond, 4 ft, on a stand
  f.group = AHEAD;
  {
    const [u0, v0, u1, v1] = AHEAD_UV;
    const [m, y] = [0.86, 1.55];
    f.face([[0, y - m, 0.04], [m, y, 0.04], [0, y + m, 0.04], [-m, y, 0.04]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], white, K.sign);
    f.face([[0, y - m, 0.02], [-m, y, 0.02], [0, y + m, 0.02], [m, y, 0.02]], [[0, 0], [1, 0], [1, 1], [0, 1]], steel, K.plain);
    f.box(0, 0.65, -0.02, 0.05, 1.3, 0.05, steel);
    for (const e of [0.7, -0.7]) f.box(0, 0.06, 0, 1.5, 0.06, 0.06, steel, K.plain, e, 'none');
  }
  // what came out of the hole
  f.group = DIRT;
  {
    const [N, M] = [11, 4];
    const at = (i: number, j: number): [number, number, number] => {
      const t = j / M;
      const a = ((i % N) / N) * Math.PI * 2;
      const q = 2.9 * (1 - t) * (0.8 + roll((i % N) * 7 + j, 60) * 0.4);
      return j === M ? [0.2, 1.5, -0.1] : [Math.cos(a) * q, j ? 1.5 * Math.pow(t, 0.9) * (0.85 + roll((i % N) * 7 + j, 61) * 0.3) : -0.06, Math.sin(a) * q];
    };
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const c = j === M - 1 ? [at(i + 1, j), at(i, j), at(i, M)] : [at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1)];
      f.face(c, c.map((p) => [p[0] + p[2] * 0.4, p[1] + p[2]] as [number, number]), dirt, K.dirt);
    }
  }
  return f.geometry();
}

/** Desert plants three feet across, their colours in them (world/desertPlants.ts), all in one shape: an instance shows the one its number names. */
function plantShape(seeds: readonly number[]): THREE.BufferGeometry {
  const [pos, nrm, col, kind, idx]: number[][] = [[], [], [], [], []];
  seeds.forEach((seed, k) => {
    const parts: Parts = new Map();
    addDesertPlant(parts, 'p', 0, 0, 0, 1, seed);
    const p = parts.get('p')!;
    const from = pos.length / 3;
    for (const v of p.pos) pos.push(v);
    for (const v of p.nrm) nrm.push(v);
    for (const v of p.col) col.push(v);
    for (const i of p.idx) idx.push(from + i);
    for (let i = 0; i < p.pos.length / 3; i++) kind.push(k);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex(idx);
  return g;
}

/** Their leaves; the four plants that an instance is not are folded into its foot. */
function plantMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kind;\nattribute float aKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (abs(kind - aKind) > 0.5) transformed = vec3(0.0);');
  };
  m.customProgramCacheKey = () => 'edge-plant-1';
  return m;
}
/** Seeds that grow into three different bushes, two agaves and a tuft of grass. */
const PLANTS = ((): number[] => {
  const out: number[] = [];
  const kinds: Record<string, number> = { shrub: 3, other: 2 };
  for (let s = 1; out.length < 5 && s < 400; s++) {
    const parts: Parts = new Map();
    addDesertPlant(parts, 'p', 0, 0, 0, 1, s);
    const kind = parts.get('p')!.pos.length / 3 > 60 ? 'shrub' : 'other';
    if (kinds[kind]-- > 0) out.push(s);
  }
  return out;
})();

// ---------------------------------------------------------------- the meshes that follow

interface Part { mesh: THREE.InstancedMesh; matrix?: THREE.Matrix4 }

function* build(b: DistrictBuilder, city: EdgeCity): Generator<string, void, void> {
  // everything hangs from a group that is moved to the camera's own quarter mile, so that no number in the shaders is large
  const group = new THREE.Group();
  group.name = 'edge/near';
  b.add(group);
  const make = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast: boolean, name: string): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(g, m, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.name = name;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.visible = false;
    group.add(mesh);
    return mesh;
  };
  const added = (g: THREE.BufferGeometry, name: string, n: number, size: number): Float32Array => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a.array as Float32Array;
  };

  // houses
  const HOUSES = 520;
  const houseGeo = b.res.geometry(houseShape(true));
  const [look, stucco] = [added(houseGeo, 'aHouse', HOUSES, 4), added(houseGeo, 'aStucco', HOUSES, 3)];
  const houses = make(houseGeo, b.nightGlow(b.res.material(houseMaterial(true, uNear)), 0, 1), HOUSES, true, 'edge/house');
  houses.customDepthMaterial = b.res.material(houseShadow());
  const byHouse = new Filed<House>();
  for (const h of city.houses) byHouse.add(h);
  yield 'full houses';

  // walls' pilasters, and the closures
  const stone = b.nightGlow(b.res.material(stoneMaterial(edgeSigns(b))), 0, 1);
  const PIERS = 900;
  const pierGeo = b.res.geometry(pierShape());
  const pierPaint = added(pierGeo, 'aPaint', PIERS, 4);
  const piers = make(pierGeo, stone, PIERS, true, 'edge/pilaster');
  const byPier = new Filed<EdgeCity['piers'][number]>();
  for (const p of city.piers) byPier.add(p);
  const wallColors = WALL_PAINT.map(rgb);
  const wallColor = (wall: number): [number, number, number] => wallColors[WALL_PAINT.indexOf(pickOf(WALL_PAINT, wall))];
  yield 'pilasters';

  const PARTS = 420;
  const partGeo = b.res.geometry(closureShape());
  const partPaint = added(partGeo, 'aPaint', PARTS, 4);
  const parts = make(partGeo, stone, PARTS, true, 'edge/closure');
  const byPart = new Filed<ReturnType<typeof stopParts>[number]>();
  city.stops.forEach((s, i) => { for (const p of stopParts(s, i + 1)) byPart.add(p); });
  yield 'closures';

  // plants
  const PLANT_CAP = 700;
  const plantGeo = b.res.geometry(plantShape(PLANTS));
  const plantKind = added(plantGeo, 'aKind', PLANT_CAP, 1);
  const plants = make(plantGeo, b.res.material(plantMaterial()), PLANT_CAP, false, 'edge/plant');
  const byPlant = new Filed<EdgeCity['plants'][number]>();
  for (const p of city.plants) byPlant.add(p);
  yield 'plants';

  // the game's own palm: a trunk, a crown, a skirt of dead fronds. One shape for all, each turned its own way, tall or short, thin or full
  const PALM_CAP = 260;
  const palms: Part[] = palmPieces(10, false, 3).map((p) => ({ mesh: make(b.res.shared(p.geo), b.res.shared(p.mat) as THREE.Material, PALM_CAP, p.cast, 'edge/palm'), matrix: p.matrix }));
  const byPalm = new Filed<EdgeCity['palms'][number]>();
  for (const p of city.palms) byPalm.add(p);
  yield 'palms';

  const eye = new THREE.Vector3(Infinity, 0, 0);
  const m = new THREE.Matrix4();
  const full = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const size = new THREE.Vector3();
  const done = (mesh: THREE.InstancedMesh, count: number, reach: number, x: number, z: number): void => {
    mesh.count = count;
    mesh.visible = count > 0;
    if (!count) return;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, count * 16);
    mesh.instanceMatrix.needsUpdate = true;
    for (const name of ['aHouse', 'aStucco', 'aPaint', 'aKind']) {
      const a = mesh.geometry.getAttribute(name) as THREE.InstancedBufferAttribute | undefined;
      if (!a) continue;
      a.clearUpdateRanges();
      a.addUpdateRange(0, count * a.itemSize);
      a.needsUpdate = true;
    }
    (mesh.boundingSphere ??= new THREE.Sphere()).set(pos.set(x, 5, z), reach + 24);
  };
  const place = (mesh: THREE.InstancedMesh, i: number, x: number, z: number, yaw: number, s: number, after?: THREE.Matrix4, wide = s): void => {
    m.compose(pos.set(x, 0, z), spin.setFromAxisAngle(up, yaw), size.set(wide, s, wide));
    mesh.setMatrixAt(i, after ? full.multiplyMatrices(m, after) : m);
  };
  const choose = (): void => {
    eye.copy(viewer.cam);
    const [ox, oz] = [Math.round(eye.x / 400) * 400, Math.round(eye.z / 400) * 400];
    const o = b.frame;
    group.position.set(ox - o.x, 0, oz - o.z);
    group.updateMatrixWorld(true);
    const [x, z] = [eye.x - ox, eye.z - oz];
    let n = 0;
    byHouse.near(eye.x, eye.z, REACH.house + STEP_M + 2, (h) => { if (n < HOUSES) putHouse(h, n++, ox, oz, houses.instanceMatrix.array as Float32Array, look, stucco); });
    done(houses, n, REACH.house, x, z);
    n = 0;
    byPier.near(eye.x, eye.z, REACH.pier, (p) => {
      if (n >= PIERS) return;
      place(piers, n, p.x - ox, p.z - oz, p.yaw, 1);
      pierPaint.set(wallColor(p.wall), n * 4);
      n++;
    });
    done(piers, n, REACH.pier, x, z);
    n = 0;
    byPart.near(eye.x, eye.z, REACH.stop, (p) => {
      if (n >= PARTS) return;
      place(parts, n, p.x - ox, p.z - oz, p.yaw, p.size);
      partPaint.set([1, 1, 1, p.what + 256 * (Math.floor(Math.abs(p.x * 3.7 + p.z * 1.3)) % 4096)], n * 4);
      n++;
    });
    done(parts, n, REACH.stop, x, z);
    n = 0;
    byPlant.near(eye.x, eye.z, REACH.plant, (p) => {
      if (n >= PLANT_CAP) return;
      place(plants, n, p.x - ox, p.z - oz, (p.seed % 628) / 100, p.r * (0.85 + (p.seed % 7) * 0.06));
      plantKind[n++] = p.seed % PLANTS.length;
    });
    done(plants, n, REACH.plant, x, z);
    n = 0;
    byPalm.near(eye.x, eye.z, REACH.palm, (p) => {
      if (n >= PALM_CAP) return;
      for (const part of palms) place(part.mesh, n, p.x - ox, p.z - oz, (p.seed % 628) / 100, p.h / 10, part.matrix, (p.h / 10) * (0.88 + (p.seed % 9) * 0.035));
      n++;
    });
    for (const part of palms) done(part.mesh, n, REACH.palm, x, z);
  };
  choose();
  uNear.value = REACH.house;
  b.res.onDispose(() => { uNear.value = 0; });
  b.every((_dt, t) => {
    edgeClock.uEgTime.value = t % 3600;
    if (Math.hypot(viewer.cam.x - eye.x, viewer.cam.z - eye.z) > STEP_M) choose();
  });
  yield 'placed';
}

/** Registers it: there all the time while the map is, since its reach goes with the camera. */
export function registerNear(registry: DistrictRegistry<DistrictBuilder>, city: EdgeCity): string {
  if (registry.has(ID)) return ID;
  const xs = city.squares.flatMap((s) => [s.x - 800, s.x + 800]);
  const zs = city.squares.flatMap((s) => [s.z - 800, s.z + 800]);
  const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  registry.add({
    id: ID,
    bounds,
    origin: { x: Math.round((bounds.minX + bounds.maxX) / 2), z: Math.round((bounds.minZ + bounds.maxZ) / 2) },
    version: 1,
    near: { loadM: 500, keepM: 1000 },
    estimate: { vertices: 30000, geometryMB: 2, canvasMB: 1 },
    build: (b) => build(b, city),
  });
  return ID;
}
