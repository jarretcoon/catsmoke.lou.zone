// The aircraft that stand at the airport and can be taken (world/parkedAircraft.ts): drawn as copies, solid as boxes, and gone from their stand once Lou has one.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import type { PlatformBox } from '../world/builder';
import { parkAircraft } from '../world/parkedAircraft.ts';
import type { AircraftKind } from '../world/parkedAircraft.ts';
import { FLEETS, bizJetGeometry, helicopterGeometry, helicopterLetters, helicopterNames } from './airportAircraft.ts';
import { LIVERIES, airlinerGeometry, airlinerMaterial } from './airliner.ts';
import type { Pt } from './airportPlan.ts';
import { boxesAt } from './parkedBoxes.ts';

export interface Stand {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly scale: number;
  readonly paint: number;
}
const UP = new THREE.Vector3(0, 1, 0);
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

/** Puts `list` on the ground: one copy each of every mesh in `drawn`, the boxes, and the entry for [G]. */
function stand(b: DistrictBuilder, origin: Pt, kind: AircraftKind, list: readonly Stand[], drawn: readonly { g: THREE.BufferGeometry; m: THREE.Material; tints?: readonly number[]; shadow?: boolean }[], paintOf: (s: Stand) => number): void {
  if (!list.length) return;
  const meshes = drawn.map(({ g, m, tints, shadow = true }) => {
    const mesh = new THREE.InstancedMesh(b.res.geometry(g), m, list.length);
    const q = new THREE.Quaternion();
    list.forEach((s, i) => {
      mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(s.x - origin[0], 0, s.z - origin[1]), q.setFromAxisAngle(UP, s.yaw), new THREE.Vector3(s.scale, s.scale, s.scale)));
      if (tints) mesh.setColorAt(i, new THREE.Color(tints[i]));
    });
    mesh.computeBoundingSphere();
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    mesh.renderOrder = ABOVE_POOLS;
    mesh.name = `airport/${kind}s`;
    b.add(mesh);
    return mesh;
  });
  parkAircraft(
    b,
    list.map((s, i) => {
      const boxes: PlatformBox[] = boxesAt(kind, s.x - origin[0], s.z - origin[1], s.yaw, s.scale).map((q) => b.collider(...q, true));
      const at = b.toWorld(s.x - origin[0], 0, s.z - origin[1]);
      return {
        kind, x: at.x, z: at.z, yaw: s.yaw, scale: s.scale, paint: paintOf(s),
        hide: () => {
          for (const mesh of meshes) {
            mesh.setMatrixAt(i, NOWHERE);
            mesh.instanceMatrix.needsUpdate = true;
          }
          for (const box of boxes) {
            box.minX = box.maxX = box.minZ = box.maxZ = 1e6;
            box.minY = -2000;
            box.topY = -1000;
          }
        },
      };
    })
  );
}

export const aircraftPaint = (): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.3 });
/** What is written on a helicopter of this fleet. */
export function fleetPicture(fleet: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  [c.width, c.height] = [512, 256];
  helicopterNames(c.getContext('2d')!, c.width, c.height, FLEETS[fleet]);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const JET_TRIMS = [0x1f2f52, 0x8c1f24, 0xb0883a, 0x2f3338] as const;

/** Helicopters of one fleet on their pads. */
export function parkHelicopters(b: DistrictBuilder, origin: Pt, list: readonly Stand[], fleet: number): void {
  if (!list.length) return;
  const names = b.res.material(new THREE.MeshStandardMaterial({ map: b.res.texture(fleetPicture(fleet)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.4 }));
  stand(b, origin, 'heli', list, [{ g: helicopterGeometry(FLEETS[fleet]), m: b.res.material(aircraftPaint()) }, { g: helicopterLetters(), m: names, shadow: false }], () => fleet);
}
export function parkJets(b: DistrictBuilder, origin: Pt, list: readonly Stand[]): void {
  const jet = bizJetGeometry();
  const paint = b.res.material(aircraftPaint());
  stand(b, origin, 'jet', list, [{ g: jet.body, m: paint }, { g: jet.fixed, m: paint }, { g: jet.accent, m: b.res.material(aircraftPaint()), tints: list.map((s) => JET_TRIMS[s.paint % 4]) }], (s) => JET_TRIMS[s.paint % 4]);
}
export function* parkLiners(b: DistrictBuilder, origin: Pt, list: readonly Stand[]): Generator<string, void, void> {
  if (!list.length) return;
  const m = b.res.material(airlinerMaterial());
  yield 'airliner names';
  for (const paint of LIVERIES.keys()) {
    const here = list.filter((s) => s.paint === paint);
    if (!here.length) continue;
    stand(b, origin, 'liner', here, [{ g: airlinerGeometry(paint), m }], () => paint);
    yield 'airliners';
  }
}
