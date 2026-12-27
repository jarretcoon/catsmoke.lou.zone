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

export interface Stand {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly scale: number;
  readonly paint: number;
}
/** A solid part in the aircraft's own metres: x0, x1, z0, z1, bottom, top. */
type Part = readonly [number, number, number, number, number, number];
const LINER: readonly Part[] = [
  ...[2, -6, -14, -22, -30].map((z): Part => [-1.9, 1.9, z - 4, z + 2, 0, 5.4]),
  ...[1, -1].flatMap((s): Part[] => [[s * 4.9 - 1.1, s * 4.9 + 1.1, -11.6, -7.6, 0.6, 2.9], [s * 9 - 2.4, s * 9 + 2.4, -17.5, -12.5, 2.4, 3.3], [s * 14 - 2.6, s * 14 + 2.6, -20, -16, 2.9, 3.9]]),
];
const JET: readonly Part[] = [[-1.2, 1.2, -9.6, 8.4, 0, 3.3], [-8.3, 8.3, -3.4, 0.4, 1, 1.9]];
const HELI: readonly Part[] = [[-1.25, 1.25, -2.2, 3, 0, 3.4], [-0.4, 0.4, -7.9, -2.2, 1.2, 3.9]];

const UP = new THREE.Vector3(0, 1, 0);
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

const PARTS: Readonly<Record<AircraftKind, readonly Part[]>> = { liner: LINER, jet: JET, heli: HELI };
/** The boxes round an aircraft that stands at (x, z): x0, x1, z0, z1, bottom, top. */
export function boxesAt(kind: AircraftKind, x0: number, z0: number, yaw: number, scale: number): Array<[number, number, number, number, number, number]> {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  return PARTS[kind].map(([a, b, d, e, y0, y1]) => {
    const at = [[a, d], [b, d], [b, e], [a, e]].map(([x, z]) => [x0 + (x * c + z * n) * scale, z0 + (z * c - x * n) * scale]);
    const [xs, zs] = [at.map((p) => p[0]), at.map((p) => p[1])];
    return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), y0 * scale, y1 * scale];
  });
}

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
export function parkLiners(b: DistrictBuilder, origin: Pt, list: readonly Stand[]): void {
  const m = b.res.material(airlinerMaterial());
  LIVERIES.forEach((_, paint) => stand(b, origin, 'liner', list.filter((s) => s.paint === paint), [{ g: airlinerGeometry(paint), m }], () => paint));
}
