// The inside of Treasure Island on the true-size map: the old map's casino with the Breeze Bar and the box office, behind the straight piece of front beside
// Sirens' Cove, and the way in: the wooden bridge over the cove (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { TREASURE_ISLAND } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { Kit } from '../world/grandInteriors';
import { basic, mat, neonSign } from '../world/props';
import { buildTIWalkIn } from '../world/tiInterior';
import { alcove, doorway, hall, kickTo } from './insideNorthKit.ts';

/**
 * The wooden bridge over the cove, from the Boulevard's sidewalk straight to the doors, the way people have always walked in here. (Old map numbers: the
 * cove is x -62 to -17 on this line.) Its planks are in scripts/real-map-draw.mjs too, so they are dry.
 */
function boardwalk(b: WorldBuilder): void {
  const [x0, x1, z0, z1, top] = [-62.8, -16.8, -376, -372, 0.42];
  const k = new Kit();
  const dark = mat(0x5a3a20, 0.85);
  const planks = [mat(0x8a6238, 0.85), mat(0x7a5430, 0.88), mat(0x96703f, 0.82)];
  const rope = mat(0xcbb083, 0.9);
  const lamp = basic(0xffd890);
  for (let x = x0 + 0.25, i = 0; x < x1; x += 0.5, i++) k.box(planks[(i * 7) % 3], x, top - 0.05, -374, 0.47, 0.1, z1 - z0);
  b.collider(x0, x1, z0, z1, 0, top);
  for (const z of [z0 + 0.1, z1 - 0.1]) {
    k.box(dark, (x0 + x1) / 2, top - 0.22, z, x1 - x0, 0.26, 0.2);
    const n = 11;
    const gap = (x1 - x0 - 0.4) / n;
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.2 + gap * i;
      k.cyl(dark, x, 0, z, 0.1, 0.12, top + 1.05, 7);
      if (i % 3 === 1) k.at(lamp, new THREE.SphereGeometry(0.13, 8, 6), x, top + 1.2, z);
      if (i === n) break;
      // two sagging ropes from post to post
      for (const y of [0.55, 0.98]) {
        const line = new THREE.CatmullRomCurve3([new THREE.Vector3(x, top + y, z), new THREE.Vector3(x + gap / 2, top + y - 0.14, z), new THREE.Vector3(x + gap, top + y, z)]);
        k.at(rope, new THREE.TubeGeometry(line, 6, 0.03, 5), 0, 0, 0);
      }
    }
    b.collider(x0, x1, z - 0.1, z + 0.1, 0, top + 1.05, true);
    // the two masts of the gate at the street's end
    k.cyl(dark, x1 - 0.2, 0, z, 0.13, 0.18, 5.4, 8);
  }
  k.box(dark, x1 - 0.2, 4.9, -374, 0.16, 0.16, z1 - z0 + 0.9);
  k.flush(b.root, true);
  const sign = neonSign('TREASURE ISLAND', '#7a2a18', '#ffdf9a', 3.9, 0.85, 'CASINO  •  THIS WAY', 0.12);
  sign.rotation.y = Math.PI / 2;
  sign.position.set(x1 - 0.1, 4.2, -374);
  b.root.add(sign);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const deck = mat(0x9a744c, 0.6);
  return insideDistrict(registry, TREASURE_ISLAND, [
    buildTIWalkIn,
    (b) => hall(b, { name: 'Treasure Island Lobby • The way in', x0: -73, x1: -63.2, z0: -377.2, z1: -370.8, h: 5, open: ['west', 'east'], floor: deck, wall: 0xe2c49a, ceiling: 0xf0dcb8 }),
    (b) => doorway(b, { side: 'east', at: -63.2, mid: -374, width: 5.6, h: 4.4, trim: 0x8a5a30, sign: { text: 'TREASURE ISLAND', w: 6, bg: '#7a2a18', fg: '#ffdf9a' } }),
    (b) => alcove(b, { name: 'Treasure Island Casino • The palm room', side: 'north', at: -391, mid: -86, width: 6, floor: deck, wall: 0xe2c49a, ceiling: 0xf0dcb8, flowers: 0xf07a2a }),
    boardwalk,
    kickTo(-13.8, -373),
  ], { vertices: 100000, geometryMB: 8, canvasMB: 30 });
}
