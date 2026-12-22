/**
 * The first [G] of a run used to hitch (a frame of 150 to 250 ms in the two seconds after it, measured by car_ab.mjs on the Windows desktop):
 * the car Lou takes is rebuilt as the full car, its cabin opens, and the first time any of that is drawn the GPU has to link shader
 * programs it had not seen (the brake, reversing and beam lights of a car he drives; the cabin's materials), and the first steal also
 * cuts the car out of the baked street, which computes the bounds of every mesh in the scene. All of it is cheap the second time, so this
 * does it once, early and in small pieces, while the title screen is up (desktop only, a phone has no spare memory for it):
 *  1. the open, turning-wheel bodies of the few kinds of car standing nearest to where Lou starts are built (the shared geometry cache), and
 *     the programs of those bodies and of the drive lights are linked in the background (`warmShaders`: asked for ready, never waited on);
 *  2. the bounds the carve reads are computed a few milliseconds at a time, and the big baked meshes under the nearest parked cars get the
 *     grid of triangles that lets a carve read the cells under the car instead of every triangle (carveGrid.ts).
 *  3. then every other program of the world that the opening view did not need (a tower far up the Boulevard that comes into the picture when
 *     the camera swings behind the car: 300 ms of linking on the press, found by profiling it) is linked the same way.
 * The result is the same game; nothing here is drawn, added to the scene or kept (the stand-in bodies are thrown away).
 * Not in the PR check's build: it pins the random stream and every object made here draws from it, and a headless check gains nothing from it.
 */
import * as THREE from 'three';
import { bakeGroup } from './meshBake';
import { warmShaders, wholeWorldPicks } from './loading';
import { carveWarmSteps, farCars } from './world/carPool';
import { buildCar, canOpenCar, hasTurningWheels } from './world/vehicles';
import type { CarKind } from './world/props';

export interface WarmCar {
  kind: CarKind;
  color: number;
  x: number;
  z: number;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** The kinds of the cars nearest to `from` (nearest first, at most `max`), skipping a kind a steal does not rebuild. */
export function nearestKinds(cars: WarmCar[], from: { x: number; z: number }, max: number): WarmCar[] {
  const out: WarmCar[] = [];
  const seen = new Set<CarKind>();
  for (const c of [...cars].sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))) {
    if (seen.has(c.kind) || (!canOpenCar(c.kind) && !hasTurningWheels(c.kind))) continue;
    seen.add(c.kind);
    out.push(c);
    if (out.length >= max) break;
  }
  return out;
}

/** Compute the bounding box of every plain mesh in the scene that has none (what a steal's carve reads), `budget` ms at a time. */
async function warmBounds(scene: THREE.Object3D, budget: number): Promise<number> {
  const todo = new Set<THREE.BufferGeometry>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || !m.geometry) return;
    if (m.geometry.attributes.position && !m.geometry.boundingBox) todo.add(m.geometry);
  });
  let t0 = performance.now();
  let n = 0;
  for (const g of todo) {
    g.computeBoundingBox();
    n++;
    if (performance.now() - t0 > budget) {
      await sleep(0);
      t0 = performance.now();
    }
  }
  return n;
}

export interface CarEnterWarm {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  /** Where the draws go (the composer's target, or null for the screen): the programs must match it. */
  target: THREE.WebGLRenderTarget | null;
  /** Where Lou will stand when the run starts. */
  from: { x: number; z: number };
  /** Every car he could take now, full or far. */
  cars: () => WarmCar[];
  /** The materials of the lights on a car he drives (DriveLights.warmMeshes). */
  lights: () => THREE.Object3D[];
}

/** The bodies a steal builds and the programs they and the drive lights need: built, then linked in the background (asked for ready, never waited on by the game). */
async function warmPrograms(o: CarEnterWarm): Promise<void> {
  const stand = new THREE.Group();
  const cars = nearestKinds(o.cars(), o.from, 3);
  // no car in sight yet (a saved game far from traffic): the two bodies most of the street is made of
  const picks: WarmCar[] = cars.length ? cars : [{ kind: 'sedan', color: 0xb0b4bc, x: 0, z: 0 }, { kind: 'suv', color: 0x2a2f3a, x: 0, z: 0 }];
  for (const c of picks) {
    // the very bodies a steal builds (carPool.ts openUpCar), so the same geometry cache entries and programs
    const built = buildCar(c.kind, c.color, canOpenCar(c.kind), hasTurningWheels(c.kind));
    bakeGroup(built.group);
    stand.add(built.group);
    await sleep(20);
  }
  for (const l of o.lights()) stand.add(l);
  await warmShaders(o.renderer, stand, o.camera, o.target, o.scene, undefined, 2);
  stand.traverse((m) => {
    const g = (m as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if ((m as THREE.Mesh).isMesh && g) g.dispose();
  });
}

/** Every other program the world is going to want that the opening view did not draw: one object per program, linked in the background a few at a time. */
async function warmWorldPrograms(o: CarEnterWarm): Promise<void> {
  await warmShaders(o.renderer, wholeWorldPicks(o.scene, o.camera), o.camera, o.target, o.scene, undefined, 6);
}

/** The carve's side: bounds of every plain mesh, then the grids under the nearest parked cars. */
async function warmCarve(o: CarEnterWarm): Promise<void> {
  await warmBounds(o.scene, 3);
  const spots = farCars
    .filter((f) => f.parked && !f.taken && Math.hypot(f.x - o.from.x, f.z - o.from.z) < 80)
    .sort((a, b) => Math.hypot(a.x - o.from.x, a.z - o.from.z) - Math.hypot(b.x - o.from.x, b.z - o.from.z))
    .slice(0, 4)
    .map((f) => ({ x: f.x, z: f.z, reach: f.halfLen + 1.5 }));
  let t0 = performance.now();
  for (const _ of carveWarmSteps(spots)) {
    if (performance.now() - t0 > 3) {
      await sleep(0);
      t0 = performance.now();
    }
  }
}

/** Warm the first steal. Resolves when done; a failure only costs the hitch it was there to save. The two sides run side by side: the GPU links while the page computes. */
export async function warmCarEnter(o: CarEnterWarm): Promise<void> {
  try {
    await Promise.all([warmPrograms(o).then(() => warmWorldPrograms(o)), warmCarve(o)]);
  } catch (e) {
    console.warn('Car warm-up skipped:', e);
  }
}
