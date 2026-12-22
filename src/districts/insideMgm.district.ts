// The inside of the MGM Grand on the true-size map: the old map's Lion Rotunda and casino floor behind the Strip wall, south of the tall sign
// (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { MGM_GRAND } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildMGMRotunda, MGM } from '../world/mgmInterior';
import { mat } from '../world/props';
import { makePaverTexture } from '../world/textures';
import { buildMgmCasino } from '../world/southStrip';
import { canopy, wayIn } from './insideKit.ts';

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
  canopy(b, { side: 'west', outer: 40.7, at: MGM.door, reach: 11.1, width: 6.8, bottom: 4.75, name: 'MGM GRAND', sub: 'CASINO ENTRANCE', bg: '#0f3a26', fg: '#ffe08a', body: 0x0f3a26 });
  b.light(0xfff0c8, 12, 16, 41.8, 4, MGM.door, 0.9);
  for (const g of b.crowd.guards) g.kick = [34, MGM.door]; // he walks Lou out to the Strip side
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, MGM_GRAND, [casino, rotunda, door], { vertices: 180000, geometryMB: 9, canvasMB: 60 });
}
