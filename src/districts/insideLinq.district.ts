// The insides of The LINQ Promenade on the true-size map: the hotel's casino and Brooklyn Bowl, moved behind their real doors (src/gameplay/insides.ts says
// where). Each is loaded only near it; until then its front has shut doors (heroLinqShops.ts).
import * as THREE from 'three';
import { BROOKLYN_BOWL, LINQ_CASINO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { bowlShell, brooklynBowlInterior } from '../world/brooklynBowlInterior';
import type { WorldBuilder } from '../world/builder';
import { Kit, vcMat } from '../world/interiorKit';
import { buildLinqWalkIn } from '../world/linqInterior';
import { basic, mat, mesh } from '../world/props';
import { linqCeiling, planks } from './insideMidStrip.ts';

/** Dark metal round an opening cut into a shop front, and a mat of light on its underside. Old map numbers; `out` is the way to the street in z. */
function frame(b: WorldBuilder, x0: number, x1: number, z: number, out: number, h: number, glow: number): void {
  const dark = mat(0x16161a, 0.45, 0.5);
  const depth = 0.75;
  const mid = z + out * 0.3;
  for (const x of [x0 + 0.07, x1 - 0.07]) b.add(mesh(new THREE.BoxGeometry(0.14, h, depth), dark, x, h / 2, mid));
  b.add(mesh(new THREE.BoxGeometry(x1 - x0, 0.16, depth), dark, (x0 + x1) / 2, h - 0.08, mid));
  b.add(mesh(new THREE.BoxGeometry(x1 - x0 - 0.4, 0.03, 0.12), basic(glow), (x0 + x1) / 2, h - 0.17, mid));
  b.add(mesh(new THREE.BoxGeometry(x1 - x0, 0.03, depth + 0.5), mat(0x2a2a30, 0.8), (x0 + x1) / 2, 0.03, mid));
}

/** The casino's roof, in the row's own colour. */
function casinoRoof(b: WorldBuilder): void {
  const stucco = mat(0xc9bfae, 0.9);
  const top = mat(0xa89a80, 0.95);
  const [x0, x1, z0, z1] = [26.8, 56.8, -138.9, -117.1];
  b.box((x0 + x1) / 2, 9.92, (z0 + z1) / 2, x1 - x0, 0.16, z1 - z0, top);
  for (const x of [x0, x1]) b.box(x, 8.9, (z0 + z1) / 2, 0.12, 1.1, z1 - z0, stucco);
  for (const z of [z0, z1]) b.box((x0 + x1) / 2, 8.9, z, x1 - x0, 1.1, 0.12, stucco);
}

function bowl(b: WorldBuilder): void {
  const k = new Kit();
  bowlShell(b, k, vcMat(0.8));
  const g = new THREE.Group();
  k.flush(g);
  b.add(g);
  b.zone('Brooklyn Bowl', 114, 124, -97, -88.15); // its name on the screen, and the band (sound/places.ts)
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, LINQ_CASINO, [(b) => buildLinqWalkIn(b, { map: planks(), metres: 2.6 }), (b) => linqCeiling(b, 6.2, [27.6, 56, -138, -117.8]), casinoRoof, (b) => frame(b, 28.4, 33, -111.5, 1, 3.95, 0xd090ff)], { vertices: 260000, geometryMB: 12, canvasMB: 40 }),
    ...insideDistrict(registry, BROOKLYN_BOWL, [bowl, brooklynBowlInterior, (b) => frame(b, 117.4, 119.8, -97, -1, 3.95, 0xff4a5a)], { vertices: 75000, geometryMB: 4, canvasMB: 8 }),
  ];
}
