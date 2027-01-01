// The houses of the valley, half a mile square at a time, from data/metro (cells.ts): where they really stand, as big as they really are, turned to their own streets. Two districts
// for a square: one with all its houses in one draw call, for as far as houses can be told apart, and one that is there only while somebody is among them, with the full shapes within
// 250 yards of the camera, what is solid, and the cars in the driveways.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictInput } from '../streaming/registry.ts';
import { viewer } from '../world/builder.ts';
import { plantLotCars } from '../districts/s2LotCars.ts';
import { COLORS } from '../districts/s2LotCarSelect.ts';
import type { LotCar } from '../districts/s2LotCarSelect.ts';
import { TILE_M, homesOf } from './cells.ts';
import { keptGround } from './valleyIds.ts';
import type { CellFile, Home } from './cells.ts';
import { HOUSE_PARTS, houseMaterial, houseShadow, houseShape, putHouse, roll } from './houseKit.ts';
import type { HouseBuffers } from './houseKit.ts';
import { drivewayOf, yardWalls } from './houseSolids.ts';

/** From further off than this the painted valley shows them. */
const FAR = { loadM: 2600, keepM: 3100 } as const;
const YARDS = { loadM: 320, keepM: 480 } as const;
/** Within this many metres of the camera a house is drawn in full. */
const FULL_M = 230;
/** The camera has gone this far before the nearest are chosen again. */
const STEP_M = 12;
/** A square whose nearest corner is further than this draws its houses without chimneys, coolers, trees and yard walls (and back again a little nearer). */
const LEAN = { from: 700, to: 640 } as const;
/** At most this many full houses of a square at once: a quarter-mile circle of the closest-built tracts. */
const CAP = 560;

interface Block { id: string; i: number; j: number; homes: Home[] }
/** Where a square's near district says how far its houses are drawn in full (0: it is not there), for the material of the far one. */
const nearOf = new Map<string, { value: number }>();
const nearUniform = (id: string): { value: number } => {
  let u = nearOf.get(id);
  if (!u) nearOf.set(id, (u = { value: 0 }));
  return u;
};
/** The shapes are made once; every mesh has a copy of its own (a copy that is thrown away takes its buffers with it). */
const shapes = new Map<string, THREE.BufferGeometry>();
const shapeOf = (kind: 'full' | 'simple' | 'lean'): THREE.BufferGeometry => {
  let g = shapes.get(kind);
  if (!g) shapes.set(kind, (g = houseShape(kind === 'full', kind === 'lean')));
  return g.clone();
};
const middle = (t: Block): [number, number] => [(t.i + 0.5) * TILE_M, (t.j + 0.5) * TILE_M];
const buffers = (n: number): HouseBuffers => Object.fromEntries(Object.entries(HOUSE_PARTS).map(([k, size]) => [k, new Float32Array(n * size)])) as unknown as HouseBuffers;

function* far(b: DistrictBuilder, t: Block): Generator<string, void, void> {
  const [cx, cz] = middle(t);
  const n = t.homes.length;
  const [simple, lean] = [b.res.geometry(shapeOf('simple')), b.res.geometry(shapeOf('lean'))];
  yield 'shapes';
  const mesh = new THREE.InstancedMesh(simple, b.nightGlow(b.res.material(houseMaterial(false, nearUniform(t.id))), 0, 1), n);
  const to = buffers(n);
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let k = 0; k < n; k++) {
    const h = t.homes[k];
    putHouse(h, k, cx, cz, mesh.instanceMatrix.array as Float32Array, to);
    box.minX = Math.min(box.minX, h.x);
    box.maxX = Math.max(box.maxX, h.x);
    box.minZ = Math.min(box.minZ, h.z);
    box.maxZ = Math.max(box.maxZ, h.z);
    if (k % 500 === 499) yield 'houses';
  }
  for (const [name, size] of Object.entries(HOUSE_PARTS)) {
    const a = new THREE.InstancedBufferAttribute(to[name as keyof HouseBuffers], size);
    for (const g of [simple, lean]) g.setAttribute(name, a);
  }
  // (their own bounds: three would leave out the second storeys and how far a lot reaches)
  const round = new THREE.Sphere(new THREE.Vector3((box.minX + box.maxX) / 2 - cx, 5, (box.minZ + box.maxZ) / 2 - cz), Math.hypot(box.maxX - box.minX, box.maxZ - box.minZ) / 2 + 40);
  simple.boundingSphere = round.clone();
  lean.boundingSphere = round.clone();
  mesh.name = 'metro/houses';
  mesh.receiveShadow = true;
  mesh.userData.soft = true; // (what is solid of them is the near district's)
  b.add(mesh);
  let close: boolean | null = null;
  const choose = (): void => {
    const { x, z } = viewer.cam;
    const off = Math.hypot(Math.max(box.minX - x, 0, x - box.maxX), Math.max(box.minZ - z, 0, z - box.maxZ), Math.max(0, viewer.cam.y - 60));
    const now = off < (close === false ? LEAN.to : LEAN.from);
    if (now === close) return;
    close = now;
    mesh.geometry = now ? simple : lean;
    mesh.boundingSphere = round.clone();
  };
  choose();
  b.every(choose);
  yield 'placed';
}

function* near(b: DistrictBuilder, t: Block): Generator<string, void, void> {
  const [cx, cz] = middle(t);
  // what stops Lou and a car
  let walls: number[] = [];
  for (let k = 0; k < t.homes.length; k++) {
    yardWalls(t.homes[k], walls);
    if (k % 250 !== 249) continue;
    b.raised.push({ floors: [], walls });
    walls = [];
    yield 'yard walls';
  }
  b.raised.push({ floors: [], walls });
  const cars: LotCar[] = [];
  for (const h of t.homes) {
    const d = drivewayOf(h);
    if (!d || roll(h.seed, 30) > 0.42) continue;
    const kind = roll(h.seed, 31);
    cars.push({ x: d.x - cx, z: d.z - cz, yaw: d.yaw, kind: kind < 0.4 ? 0 : kind < 0.8 ? 1 : 3, color: COLORS[Math.floor(roll(h.seed, 32) * COLORS.length)] });
  }
  plantLotCars(b, cars);
  yield 'cars in the driveways';

  const g = b.res.geometry(shapeOf('full'));
  const to = buffers(CAP);
  const added = Object.entries(HOUSE_PARTS).map(([name, size]) => {
    const a = new THREE.InstancedBufferAttribute(to[name as keyof HouseBuffers], size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  });
  const uNear = nearUniform(t.id);
  const mesh = new THREE.InstancedMesh(g, b.nightGlow(b.res.material(houseMaterial(true, uNear)), 0, 1), CAP);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.customDepthMaterial = b.res.material(houseShadow());
  mesh.name = 'metro/houses near';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.soft = true;
  mesh.count = 0;
  b.add(mesh);
  yield 'full houses';
  const eye = new THREE.Vector3(Infinity, 0, 0);
  const choose = (): void => {
    eye.copy(viewer.cam);
    const at = mesh.instanceMatrix.array as Float32Array;
    const r2 = (FULL_M + STEP_M + 12) ** 2;
    let n = 0;
    for (const h of t.homes) if (n < CAP && (h.x - eye.x) ** 2 + (h.z - eye.z) ** 2 + eye.y ** 2 < r2) putHouse(h, n++, cx, cz, at, to);
    mesh.count = n;
    mesh.visible = n > 0;
    if (!n) return;
    for (const [a, size] of [[mesh.instanceMatrix, 16], ...added.map((q) => [q, q.itemSize])] as [THREE.InstancedBufferAttribute, number][]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * size);
      a.needsUpdate = true;
    }
    (mesh.boundingSphere ??= new THREE.Sphere()).set(new THREE.Vector3(eye.x - cx, 5, eye.z - cz), FULL_M + 50);
  };
  choose();
  uNear.value = FULL_M;
  b.res.onDispose(() => { uNear.value = 0; });
  b.every(() => { if (Math.hypot(viewer.cam.x - eye.x, viewer.cam.y - eye.y, viewer.cam.z - eye.z) > STEP_M) choose(); });
  yield 'placed';
}

/** Houses by the squares they stand in. */
export function blocksOf(homes: readonly Home[], name = 'metro-homes'): Block[] {
  const out = new Map<string, Block>();
  for (const h of homes) {
    const [i, j] = [Math.floor(h.x / TILE_M), Math.floor(h.z / TILE_M)];
    const id = `${name}-${i}_${j}`;
    const t = out.get(id);
    if (t) t.homes.push(h);
    else out.set(id, { id, i, j, homes: [h] });
  }
  return [...out.values()];
}
/** A file's houses. */
export const homeRows = (file: CellFile): DistrictInput<DistrictBuilder>[] => houseRows(homesOf(file).filter((h) => !keptGround(h.x, h.z)));
export function houseRows(homes: readonly Home[], name?: string, seen: { readonly loadM: number; readonly keepM: number } = FAR): DistrictInput<DistrictBuilder>[] {
  return blocksOf(homes, name).flatMap((t) => {
    const [x, z] = middle(t);
    const row = {
      bounds: { minX: t.i * TILE_M, maxX: (t.i + 1) * TILE_M, minZ: t.j * TILE_M, maxZ: (t.j + 1) * TILE_M },
      origin: { x, z },
      version: 1,
      estimate: { vertices: 6000, geometryMB: 0.4, canvasMB: 0 },
    };
    return [
      { ...row, id: t.id, near: seen, build: (b: DistrictBuilder) => far(b, t) },
      { ...row, id: `${t.id}-yards`, near: YARDS, build: (b: DistrictBuilder) => near(b, t) },
    ];
  });
}
