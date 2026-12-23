// Warm pools of light on the ground under lamps, for night only (look check 12-09: the Boulevard's lamps lit nothing, the road and median were black).
// One merged mesh of additive discs with a radial gradient that is black by day: the road's own colour shows through at noon, and at night the
// builder's night materials bring up the warm emissive pool. No light objects (the world keeps a small pool of those), so every lamp of a district has its pool.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { POOL_ORDER } from '../world/drawOrder.ts';

export interface PoolOptions {
  /** Disc radius in metres (a 9 to 12 m cobra-head lamp lights about 14 m round). */
  radius: number;
  /** Night brightness of the pool (0.55 is the parking-lot setting). */
  glow: number;
  /** Lift above the given height, so a disc clears kerbs (0.15 m) and the planted median. */
  lift: number;
  /** The falloff from the middle (0) to the rim (1) as [distance, grey 0..255]; unset = the lots' tight pool. */
  stops?: readonly (readonly [number, number])[];
  /** The light's colour; unset = the lots' sodium orange. */
  color?: number;
}

const LOT_STOPS: readonly (readonly [number, number])[] = [[0, 255], [0.55, 90], [1, 0]];

/**
 * The street's pools: wide and soft, so lanes under lamps about 115 ft apart are lit all the way and never far brighter in one place
 * than another, with a soft swell under each lamp. A warm white: real night asphalt on the Boulevard is dark grey, and a faint sodium orange
 * added to it came out brown. The tight orange pool (13 m, 0.6) left half the lane black and painted bright tan patches under the lamps.
 */
export const ROAD_POOL: PoolOptions = { radius: 25, glow: 0.05, lift: 0.22, color: 0xffe9d2, stops: [[0, 255], [0.3, 180], [0.8, 95], [1, 0]] };

export const poolStops = (opt: PoolOptions): readonly (readonly [number, number])[] => opt.stops ?? LOT_STOPS;

/** `pts` are district-local [x, groundY, z]. Returns the number of discs made. */
export function plantLightPools(b: DistrictBuilder, pts: readonly (readonly [number, number, number])[], opt: PoolOptions): number {
  if (!pts.length) return 0;
  const canvas = b.res.canvas(128, 128);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, grey] of poolStops(opt)) grad.addColorStop(at, `rgb(${grey},${grey},${grey})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  // black base colour: by day the additive disc adds nothing; at night only the emissive gradient adds the warm pool. No specular and no environment reflection:
  // a plain standard material still adds a pale sky reflection when seen from above (the blue-grey discs the look check found on every lot by day).
  // And no fog: fog mixes the output towards the fog colour, which an additive disc then ADDS, so every disc showed as a milky white ellipse by day in the aerials (second look check).
  const pool = b.res.material(
    new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: opt.color ?? 0xffc27a, emissiveMap: map, emissiveIntensity: 0, transparent: false, blending: THREE.AdditiveBlending, depthWrite: false, roughness: 1, metalness: 0, specularIntensity: 0, envMapIntensity: 0, fog: false }),
  );
  b.nightGlow(pool, 0, opt.glow);
  const discs: THREE.BufferGeometry[] = [];
  for (const [x, y, z] of pts) {
    const d = new THREE.CircleGeometry(opt.radius, 20);
    d.rotateX(-Math.PI / 2);
    d.translate(x, y + opt.lift, z);
    discs.push(d);
  }
  const merged = mergeGeometries(discs, false);
  for (const d of discs) d.dispose();
  if (!merged) return 0;
  const m = new THREE.Mesh(b.res.geometry(merged), pool);
  m.renderOrder = POOL_ORDER; // in the opaque pass (drawOrder.ts), still added onto what is under it
  b.add(m);
  return pts.length;
}
