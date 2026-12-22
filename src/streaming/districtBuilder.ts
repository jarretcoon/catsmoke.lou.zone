// The builder a streamed district's build function draws into (streaming PR 2; plan section 5 "the builder", section 0.2).
//
// `DistrictBuilder extends WorldBuilder`, so every existing `(b: WorldBuilder) => void` build function (a casino, a street, a kit) runs
// into a district unchanged. What differs is where things go:
//
//   - The district has its own group (`mount`, named `district:<id>`) that sits at the district's origin. Everything a build function
//     adds through `b.add`, `b.box`, `b.floor` or `b.scene.add` lands inside it, in LOCAL coordinates (metres from the origin), so a
//     district 20 miles out keeps millimetre precision in float32 (address.ts). `b.scene` is a stand-in scene that is a child of the
//     mount, so the 76 world-file `b.scene.add(...)` calls need no change and unload removes them.
//   - What the REST of the game reads is in WORLD coordinates: colliders, zones, map features, light anchors, gambling and shop
//     spots, water zones, restaurants. The builder's methods (`collider`, `box`, `zone`, `feature`, `building`, `light`, `spot`) take
//     LOCAL numbers and store world ones. A build function that pushes into one of those arrays by hand must use `b.toWorld(...)`.
//     A district at origin (0, 0, 0) (every hero district today) has local = world, so nothing changes for it.
//   - Lights are world objects: a district's point light is added to the real scene at its world position when the district finishes
//     (not into the mount), or only recorded when the light pool is on (the pool lends real lights, lightPool.ts).
//   - Not supported yet, and refused by name instead of silently half-working: `prop`, `pickup`, `seat`, `onReset`, and the arrays
//     `props`, `cigPickups`, `seats`, `resetters`, `prebuild`, `crowd` (their ids and their lists are built once for the whole world today;
//     each comes with the first district that needs it, with stable entity ids). `every` IS supported: the updater is removed on unload.
//   - Randomness is `b.rand` (rng.ts), seeded from (id, version, seed). A build function that calls Math.random or reads the clock
//     builds a different district each time, which the sampled-tile check (streaming.ts `purity`) catches.
//
// Plain three.js, so node cannot import it: the browser check (scripts/streaming-probe.mjs) exercises it.

import * as THREE from 'three';
import { lods } from './weld.ts';
import { WorldBuilder } from '../world/builder';
import type { PlatformBox } from '../world/builder';
import type { MapFeature } from '../minimap';
import type { DistrictFrame } from './address.ts';
import type { DistrictDef, ResidentCost } from './registry.ts';
import { districtRng } from './rng.ts';
import { entityId } from './entityState.ts';
import { createResourceScope } from './resources.ts';
import type { ResourceScope } from './resources.ts';
import { terrainActive } from './terrainState.ts';
import * as R from '../world/realScale.ts';
import { drapedFloorGeometry } from '../world/drapedFloor.ts';

/** The WorldBuilder lists a district's records are merged into the world's from (and taken out of again on unload). */
export const MERGED_LISTS = [
  'colliders',
  'vipColliders',
  'gamblingSpots',
  'shopSpots',
  'zones',
  'mapFeatures',
  'staticMarkers',
  'nightMaterials',
  'lights',
  'rideables',
  'updaters',
  'waterZones',
  'restaurants',
] as const;
export type MergedList = (typeof MERGED_LISTS)[number];

/** Lists a district may not use yet (see the header): finishing a district that filled one of them fails with the name. */
const REFUSED_LISTS = ['props', 'cigPickups', 'seats', 'resetters', 'prebuild'] as const;

const no = (what: string): never => {
  throw new Error(`districtBuilder: ${what} is not supported in a streamed district yet (it comes with the first district that needs it)`);
};

/** A scene to hand the world files as `b.scene`: it lives inside the district's mount, with the real scene's fog for the two files that read it. */
function standIn(real: THREE.Scene): THREE.Scene {
  const s = new THREE.Scene();
  s.name = 'district-scene';
  s.fog = real.fog;
  return s;
}

export class DistrictBuilder extends WorldBuilder {
  readonly def: DistrictDef<DistrictBuilder>;
  readonly frame: DistrictFrame;
  /** Seeded from (id, version, seed): the only source of randomness a build function may use. */
  readonly rand: () => number;
  /** Everything the district made that unload must free (resources.ts). */
  readonly res: ResourceScope;
  /** The group that sits at the district's origin; the host adds it to the world when the build finishes. */
  readonly mount = new THREE.Group();
  /** World-space objects (lights and their targets) the host adds to the real scene on finish and takes out on unload. */
  readonly worldObjects: THREE.Object3D[] = [];
  /** The ids handed out by `entity()`, so a second claim of the same thing is refused. */
  private readonly claimed = new Set<string>();
  private readonly real: THREE.Scene;

  constructor(real: THREE.Scene, def: DistrictDef<DistrictBuilder>, pooledLights: boolean) {
    super(standIn(real), false);
    this.real = real;
    this.def = def;
    this.frame = def.frame;
    this.rand = districtRng(def.id, def.version, def.seed);
    this.res = createResourceScope();
    this.pooledLights = pooledLights;
    this.mount.name = `district:${def.id}`;
    this.mount.position.set(def.frame.x, def.frame.y, def.frame.z);
    this.mount.add(this.root, this.scene);
    this.root.name = 'district-root';
  }

  // ---- coordinates ----------------------------------------------------------------------------------------------------------

  /** World metres for a local point (written to `out` when given). Use it when pushing into a world-space list by hand. */
  toWorld(x: number, y: number, z: number, out?: THREE.Vector3): THREE.Vector3 {
    return (out ?? new THREE.Vector3()).set(x + this.frame.x, y + this.frame.y, z + this.frame.z);
  }

  /**
   * The district's floor. Flat quad as the world builder makes it, unless a ground is plugged in (`?terrain=`, groundFlag.ts): then a grid that follows the
   * ground (world/drapedFloor.ts), `y` below it. Local numbers in, as for every method here; the ground is asked in world coordinates.
   */
  override floor(x: number, z: number, w: number, d: number, material: THREE.Material, y = 0.02): THREE.Mesh {
    if (!terrainActive()) return super.floor(x, z, w, d, material, y);
    const f = this.frame;
    const m = new THREE.Mesh(drapedFloorGeometry(w, d, (lx, lz) => R.y(f.x + x + lx, f.z + z + lz) - f.y, y), material);
    m.position.set(x, 0, z);
    m.receiveShadow = true;
    this.root.add(m);
    return m;
  }

  // ---- stable ids -----------------------------------------------------------------------------------------------------------

  /** The id of a thing in this district (`way:123456`); the same thing always gets the same id, and a second claim of it throws. */
  entity(kind: string, key: string | number): string {
    const id = entityId(kind, key);
    if (this.claimed.has(id)) throw new Error(`districtBuilder: ${this.def.id} made ${id} twice (an entity id names one thing)`);
    this.claimed.add(id);
    return id;
  }

  // ---- registry methods: local numbers in, world numbers stored ------------------------------------------------------------

  override collider(minX: number, maxX: number, minZ: number, maxZ: number, minY: number, topY: number, isWall = false): PlatformBox {
    const f = this.frame;
    return super.collider(minX + f.x, maxX + f.x, minZ + f.z, maxZ + f.z, minY + f.y, topY + f.y, isWall);
  }

  override zone(name: string, minX: number, maxX: number, minZ: number, maxZ: number): void {
    const f = this.frame;
    super.zone(name, minX + f.x, maxX + f.x, minZ + f.z, maxZ + f.z);
  }

  override feature(m: MapFeature): void {
    super.feature({ ...m, x: m.x + this.frame.x, z: m.z + this.frame.z });
  }

  override building(x: number, z: number, w: number, d: number, color: string, label?: string): void {
    super.building(x + this.frame.x, z + this.frame.z, w, d, color, label);
  }

  override light(color: number, intensity: number, distance: number, x: number, y: number, z: number, dayScale = 1): THREE.PointLight {
    const l = new THREE.PointLight(color, intensity, distance, 1.3);
    this.toWorld(x, y, z, l.position);
    if (!this.pooledLights) this.worldObjects.push(l);
    this.lights.push({ light: l, day: intensity * dayScale, night: intensity });
    return l;
  }

  override spot(color: number, intensity: number, distance: number, from: THREE.Vector3, to: THREE.Vector3, angle: number, penumbra = 0.6, dayScale = 1): THREE.SpotLight {
    const l = new THREE.SpotLight(color, intensity, distance, angle, penumbra, 1.3);
    this.toWorld(from.x, from.y, from.z, l.position);
    this.toWorld(to.x, to.y, to.z, l.target.position);
    this.worldObjects.push(l, l.target);
    this.lights.push({ light: l, day: intensity * dayScale, night: intensity });
    return l;
  }

  // ---- refused for now ------------------------------------------------------------------------------------------------------

  override prop(): THREE.Object3D {
    return no('prop (a knockable street prop)');
  }

  override pickup(): void {
    no('pickup (a cigarette pack)');
  }

  override seat(): void {
    no('seat');
  }

  override onReset(): void {
    no('onReset (a district keeps its changes as deltas, entityState.ts)');
  }

  /** Throws if the build filled a list that districts may not use yet. The host calls this when the build finishes. */
  assertSupported(): void {
    for (const k of REFUSED_LISTS) if ((this[k] as unknown[]).length > 0) no(`the ${k} list`);
    const c = this.crowd;
    if (c.tourists.length || c.performers.length || c.guards.length) no('the crowd list');
  }

  // ---- what it costs --------------------------------------------------------------------------------------------------------

  /** What the finished district really costs resident: vertices, geometry megabytes, canvas megabytes. */
  measure(): ResidentCost {
    let vertices = 0;
    let bytes = 0;
    const seen = new Set<THREE.BufferGeometry>();
    this.mount.traverse((o) => {
      // a district with two sizes is counted at its far one: the near one's small parts are there only while somebody is near
      const g = lods.get(o)?.far ?? ((o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined);
      if (!g || seen.has(g) || o.userData.farBatch || o.userData.small) return; // (a far batch is a second copy: it does not count against the loader's cap)
      seen.add(g);
      vertices += g.attributes.position?.count ?? 0;
      for (const k in g.attributes) bytes += (g.attributes[k] as THREE.BufferAttribute).array.byteLength;
      if (g.index) bytes += g.index.array.byteLength;
    });
    return { vertices, geometryMB: bytes / 1048576, canvasMB: this.res.stats().canvasMB };
  }

  /** The real scene lights and their targets are added to (the host uses it). */
  get hostScene(): THREE.Scene {
    return this.real;
  }

  /** Every geometry under the mount that the district owns (not marked shared): what unload disposes. */
  ownedGeometries(): THREE.BufferGeometry[] {
    const out = new Set<THREE.BufferGeometry>();
    this.mount.traverse((o) => {
      const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (g && !this.res.isShared(g)) out.add(g);
    });
    return [...out];
  }

  /** Materials under the mount that were NOT made through `res` and not marked shared (the churn check expects none: they would leak a program). */
  untrackedMaterials(): THREE.Material[] {
    const out = new Set<THREE.Material>();
    this.mount.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m) return;
      for (const x of Array.isArray(m) ? m : [m]) if (!this.res.owns(x) && !this.res.isShared(x)) out.add(x);
    });
    return [...out];
  }
}
