// The inside of Harrah's on the true-size map: the old map's casino with the piano bar and the hotel lobby, behind the bowed Strip front
// (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { HARRAHS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { carnavalTent } from '../world/harrahsFront';
import { buildHarrahsWalkIn } from '../world/harrahsInterior';
import { barCounter, basic, blackjackTable, mat, mesh } from '../world/props';
import { doorway, kickTo } from './insideNorthKit.ts';

/**
 * Carnaval Court, the open-air bar south of the casino: the old map's white tent with its bar, party-pit blackjack, stage and entertainer, set lengthways
 * on the paving between Harrah's south wall and the service drive (20 by 13 m; it was 24 by 21).
 */
function carnavalCourt(b: WorldBuilder): void {
  const [x0, x1, z0, z1] = [53, 73, -109, -96];
  const mid = (z0 + z1) / 2;
  b.floor((x0 + x1) / 2, mid, x1 - x0, z1 - z0, mat(0x8a6f4a, 0.85), 0.03);
  carnavalTent(b, x0, x1, z0, z1, mid);
  b.add(barCounter(10, 0x161616, 0x8a1c1c), 64, 0, -106.4, Math.PI);
  b.collider(59, 69, -107, -105.8, 0, 1.15, true);
  b.shopSpots.push({ kind: 'bar', position: new THREE.Vector3(64, 0, -104.4), radius: 3, label: 'Carnaval Court Bar' });
  b.add(blackjackTable(0x0f4a2a), 58.4, 0, -99.2);
  b.collider(56.4, 60.4, -100.2, -98.2, 0, 1.1);
  b.gamblingSpots.push({ id: 'carnaval-bj', casinoName: "Harrah's", gameType: 'blackjack', position: new THREE.Vector3(58.4, 0, -99.2), label: 'Carnaval Court Party-Pit Blackjack' });
  b.box(69.6, 0, -99, 4.6, 0.5, 4.4, mat(0x222222, 0.5));
  const bulb = basic(0xff8ad8);
  for (let x = x0 + 1; x <= x1 - 0.6; x += 1.9) b.add(mesh(new THREE.SphereGeometry(0.1, 5, 4), bulb, x, 4.6, mid));
  b.pickup(67.6, 1.4, -106.4, 3, 'Carnaval Court Bar Pack', false);
  b.zone('Carnaval Court (Harrah’s)', x0, x1, z0, z1);
  b.crowd.tourists.push({ pts: [[55, -102.8], [71, -103.4]], prop: 'yard-drink' }, { pts: [[63.4, -97.4], [63.4, -103]], prop: 'cig' });
  b.crowd.performers.push({ kind: 'slapper', x: 50.4, z: -106, facing: -Math.PI / 2 });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, HARRAHS, [
    buildHarrahsWalkIn,
    carnavalCourt,
    (b) => doorway(b, { side: 'west', at: 41.8, mid: -153, width: 9.8, h: 4.2, sign: { text: "HARRAH'S", sub: 'CASINO', w: 6.6, bg: '#5a0f1c', fg: '#ffd98a' } }),
    kickTo(36, -153),
  ], { vertices: 80000, geometryMB: 6, canvasMB: 30 });
}
