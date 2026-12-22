// The inside of New York-New York on the true-size map: the old map's casino (Times Square, Central Park, Bleecker Street) behind the Boulevard's house fronts
// (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { NYNY } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { mat, mesh, neonSign } from '../world/props';
import { buildNynyCasino } from '../world/southStrip';
import { decor } from '../world/usable';
import { wayIn } from './insideKit.ts';

const DOORS = [
  { side: 'east', at: 400.5, width: 8 },
  { side: 'east', at: 413, width: 6 },
] as const;

function casino(b: WorldBuilder): void {
  // no north door here: on the old map it led to the coaster's station
  buildNynyCasino(b, { indoors: true, extraEntrances: [{ ...DOORS[1] }], bare: ['north', 'south', 'west', 'east'] });
}

function doors(b: WorldBuilder): void {
  const look = { side: 'east', inner: -43.4, wall: 0x4a2a20, ceiling: 0x2a2018 } as const;
  wayIn(b, { ...look, carpet: ['#3a1414', '#d9a63a', '#1a3a6a'], outer: -37.55, at: DOORS[0].at, width: DOORS[0].width, height: 4.1, name: { text: 'NEW YORK-NEW YORK', sub: 'HOTEL & CASINO', bg: '#0b1730', fg: '#ffffff' } });
  wayIn(b, { ...look, carpet: ['#3a1414', '#d9a63a', '#1a3a6a'], outer: -35.4, at: DOORS[1].at, width: DOORS[1].width, height: 3.3 });
  b.light(0xffd9a0, 10, 14, -40.5, 3.4, 400.5, 0.9);
  b.light(0xffd9a0, 10, 14, -39.5, 2.8, 413, 0.9);
  b.zone('New York-New York Casino Entrance', -43.4, -37.6, 396.5, 404.5);
  b.zone('New York-New York Casino Entrance', -43.4, -35.4, 410, 416);
  for (const g of b.crowd.guards) g.kick = [-31, 400.5]; // he walks Lou out to the Boulevard
}

/** The coaster's queue ends at a rolled-down shutter that says so: the ride itself is not on this map yet. */
function coasterGate(b: WorldBuilder): void {
  const z = 377.95;
  const steel = mat(0x8d939b, 0.45, 0.7);
  const slat = mat(0x6a7078, 0.5, 0.7);
  b.box(-53, 0, z, 6.2, 4.3, 0.16, steel, true);
  for (let y = 0.2; y < 4.2; y += 0.26) b.add(mesh(new THREE.BoxGeometry(6.1, 0.05, 0.05), slat, -53, y, z + 0.1));
  b.add(neonSign('OPENS LATER TODAY', '#7a0f1a', '#ffffff', 3.4, 0.8, 'BIG APPLE COASTER', 0.08), -53, 2.1, z + 0.16);
  decor('door', -53, z + 1.5, 'the coaster has not opened yet: a rolled-down shutter with a sign that says so');
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, NYNY, [casino, doors, coasterGate], { vertices: 350000, geometryMB: 16, canvasMB: 60 });
}
