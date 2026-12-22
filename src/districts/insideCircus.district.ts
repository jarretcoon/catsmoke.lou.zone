// The inside of Circus Circus on the true-size map: the old map's big top (casino below, Midway above, the show in the middle) under the big striped tent, with
// a way in through its round wall beside the porte-cochère (src/gameplay/insides.ts says where). Loaded only near it. The Adventuredome is insideAdventuredome.district.ts.
import * as THREE from 'three';
import { CIRCUS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { bigTopLight, buildBigTopInterior } from '../world/circusInterior';
import type { WorldBuilder } from '../world/builder';
import { mat, mesh } from '../world/props';
import { canvasTex } from '../world/themedKit';
import { doorway, hall, kickTo } from './insideNorthKit.ts';

/** The striped canvas round the big top's floor. The furnished inside is drawn only from 40 m off, and the way in is long: this is what shows till then. */
function canvas(b: WorldBuilder): void {
  const stripes = new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(256, 16, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#e9c9d4' : '#a81f55';
      g.fillRect((i * w) / 8, 0, w / 8, h);
    }
  }, true) });
  const gap = Math.asin(4.4 / 18.4);
  const round = new THREE.CylinderGeometry(18.4, 18.4, 14.6, 48, 1, true, Math.PI / 2 + gap, Math.PI * 2 - gap * 2);
  const uv = round.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 8);
  b.add(mesh(round, stripes), -54, 7.3, -767);
}

/** The last step out through the tent's round wall, which stands further out to the south; beside it the way in is closed. */
function porch(b: WorldBuilder): void {
  const pink = mat(0xe85a9a, 0.8);
  b.box(-21.3, 0, -764.3, 0.2, 6, 3, pink, true);
  for (const z of [-771.1, -765.9]) b.box(-21.05, 0, z, 0.7, 6, 0.2, pink, true);
  b.add(mesh(new THREE.BoxGeometry(0.7, 0.1, 5.4), mat(0xe8d6c0, 0.3)), -21.05, -0.01, -768.5);
  b.add(mesh(new THREE.BoxGeometry(0.7, 1.5, 5.4), pink), -21.05, 5.35, -768.5);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, CIRCUS, [
    (b) => buildBigTopInterior(b, { cx: -54, cz: -767, R: 18, wallH: 10, coneH: 12, doorW: 8 }),
    (b) => bigTopLight(b, -54, -767),
    canvas,
    (b) => hall(b, { name: 'Circus Circus Lobby • The way in', x0: -36.4, x1: -21.4, z0: -771.2, z1: -762.8, h: 6, open: ['west', 'east'], floor: mat(0xe8d6c0, 0.3), wall: 0xe85a9a, ceiling: 0xfbf4f6, columns: 6, lamp: 0xffe0c0 }),
    porch,
    (b) => doorway(b, { side: 'east', at: -20.7, mid: -768.5, width: 5, h: 4.6, trim: 0xe8237a, sign: { text: 'CIRCUS CIRCUS', sub: 'CASINO  •  MIDWAY', w: 5.6, bg: '#7a1c45', fg: '#fff3d0' } }),
    kickTo(-19.6, -769.5),
  ], { vertices: 160000, geometryMB: 11, canvasMB: 34 });
}
