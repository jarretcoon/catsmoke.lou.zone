// The inside of the MGM Grand on the true-size map: the old map's Lion Rotunda and casino floor behind the Strip wall, south of the tall sign
// (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { MGM_GRAND } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildMGMRotunda, MGM } from '../world/mgmInterior';
import { basic, mat, mesh, neonSign } from '../world/props';
import { makePaverTexture } from '../world/textures';
import { buildMgmCasino } from '../world/southStrip';
import { wayIn } from './insideKit.ts';

function casino(b: WorldBuilder): void {
  // no south door here: on the old map it led to Tropicana Avenue, a wall away; the true building goes on there
  buildMgmCasino(b, { indoors: true, extraEntrances: [], bare: ['north', 'south', 'west', 'east'] });
}

function rotunda(b: WorldBuilder): void {
  buildMGMRotunda(b, mat(0x1f5a3e, 0.6, 0.15));
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 40.75, inner: 43.4, at: MGM.door, width: 6.4, mouth: MGM.stripDoorW, height: 4.6, wall: 0x1f5a3e, ceiling: 0xf0e6c8, carpet: ['#0f3a26', '#d9ae4a', '#3a9a6a'], name: { text: 'MGM GRAND', sub: 'CASINO', bg: '#05200f', fg: '#ffe9a0' } });
  // the forecourt, where the bushes stood
  const paver = new THREE.MeshStandardMaterial({ map: makePaverTexture('#cfc6b4', '#aea38e'), roughness: 0.9 });
  paver.map!.repeat.set(2.4, 1.6);
  b.floor(35.8, MGM.door, 9.6, 6.4, paver, 0.036);
  // the door stands in a recess: a lit canopy reaches out of it past the corner, with the name on all three sides, so it is seen from the Boulevard
  const [far, near, half] = [29.6, 40.7, 3.4];
  const green = mat(0x0f3a26, 0.6);
  const gold = mat(0xd9ae4a, 0.3, 0.85);
  b.box((far + near) / 2, 4.75, MGM.door, near - far, 1.3, half * 2, green, false);
  for (const y of [4.72, 5.95]) b.add(mesh(new THREE.BoxGeometry(near - far + 0.2, 0.14, half * 2 + 0.2), gold, (far + near) / 2, y + 0.05, MGM.door));
  const glow = basic(0xfff1d0);
  for (let x = far + 1; x < near; x += 1.8) for (const u of [-2, 0, 2]) b.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), glow, x, 4.7, MGM.door + u));
  b.add(neonSign('MGM GRAND', '#0f3a26', '#ffe08a', 6, 1.05, undefined, 0.08), far - 0.06, 5.4, MGM.door, -Math.PI / 2);
  for (const s of [-1, 1]) b.add(neonSign('MGM GRAND', '#0f3a26', '#ffe08a', 8, 1.05, 'CASINO ENTRANCE', 0.08), (far + near) / 2 - 0.6, 5.4, MGM.door + s * (half + 0.06), s > 0 ? 0 : Math.PI);
  for (const s of [-1, 1]) {
    b.add(mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.7, 10), gold, far + 0.5, 2.35, MGM.door + s * (half - 0.35)));
    b.collider(far + 0.3, far + 0.7, MGM.door + s * (half - 0.35) - 0.2, MGM.door + s * (half - 0.35) + 0.2, 0, 4.7, true);
  }
  b.light(0xfff0c8, 12, 16, 41.8, 4, MGM.door, 0.9);
  for (const g of b.crowd.guards) g.kick = [34, MGM.door]; // he walks Lou out to the Strip side
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, MGM_GRAND, [casino, rotunda, door], { vertices: 180000, geometryMB: 9, canvasMB: 60 });
}
