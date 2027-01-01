// The paved ground in front of a landmark's doors. A place with none of its own shows the bare ground of its block there: asphalt, or dirt.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import { makePaverTexture } from '../world/textures.ts';
import { lampGround } from '../world/groundGlow.ts';

export interface PlazaLook {
  /** The slabs and the joints between them. */
  base: string;
  joint: string;
  /** Which way the courses run (any length). */
  along: readonly [number, number];
  /** Slabs across one repeat of the picture, and how many metres that is. */
  slabs?: number;
  metres?: number;
  pattern?: 'grid' | 'running' | 'band';
}

/**
 * Slabs over `ring` (world x and z; draw it on under the buildings and the sidewalks, so that its own edges never show). It lies 1 cm under `y`: under the
 * roads and the walks, and over the block's own ground from any distance.
 */
export function plazaFloor(b: DistrictBuilder, ring: ReadonlyArray<readonly [number, number]>, look: PlazaLook, y = 0): void {
  plazaFloors(b, [ring], look, y);
}

/** The same slabs over several outlines that do not overlap: one picture, one draw. */
export function plazaFloors(b: DistrictBuilder, rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, look: PlazaLook, y = 0): void {
  const { base, joint, along, slabs = 8, metres = 7.2, pattern = 'grid' } = look;
  const o = b.mount.position; // (a district is built round its own origin)
  const map = b.res.texture(makePaverTexture(base, joint, slabs, 512, pattern));
  const m = lampGround(b, b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...SITE_PAVING })));
  const g = b.res.geometry(new THREE.ShapeGeometry(rings.map((ring) => new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x - o.x, o.z - z))))).rotateX(-Math.PI / 2));
  const at = g.attributes.position;
  const uv = g.attributes.uv;
  const len = Math.hypot(along[0], along[1]) * metres;
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) * along[0] + at.getZ(i) * along[1]) / len, (at.getZ(i) * along[0] - at.getX(i) * along[1]) / len);
  const floor = new THREE.Mesh(g, m);
  floor.position.y = y - 0.012;
  floor.receiveShadow = true;
  b.root.add(floor);
}
