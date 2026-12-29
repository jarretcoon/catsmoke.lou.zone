// The Wynn's Lake of Dreams on the true-size map: the lake, the falls that are a screen, the lit woods, the night show, the Bar Parasol and its terrace
// (src/world/wynnLake.ts builds them; src/gameplay/insides.ts says where). Open air for the most part, but loaded like an inside: the mountain hides it from
// the Boulevard, as it does in reality. The way in is the hall from the casino (insideWynn.district.ts).
import * as THREE from 'three';
import { WYNN_LAKE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { canvasTex } from '../world/themedKit';
import { lakeBar, lakeFalls, lakeShow, lakeWoods, parasolCarpet } from '../world/wynnLake';
import { leafTree, paintLeafage, pine } from './heroWynnTrees.ts';
import { hall } from './insideNorthKit.ts';
import { mizumi } from './wynnMizumi.ts';

let leafPicture: THREE.CanvasTexture | null = null;
const leaves = (): THREE.CanvasTexture => {
  if (!leafPicture) {
    leafPicture = canvasTex(128, 128, paintLeafage);
    leafPicture.wrapS = leafPicture.wrapT = THREE.RepeatWrapping;
    leafPicture.repeat.set(4, 3);
  }
  return leafPicture;
};

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, WYNN_LAKE, [
    (b) => hall(b, { name: 'Bar Parasol (Wynn Lobby)', x0: 531.4, x1: 567.94, z0: -1284, z1: -1262, h: 7, open: ['west', 'east'], floor: parasolCarpet(), wall: 0xead8b4, ceiling: 0xf6ead0, lamp: 0xffd0a0 }),
    mizumi(551, -1262.4, -1),
    lakeFalls,
    (b) => lakeWoods(b, { near: [pine(1, true), pine(4, true), leafTree(1, true)], far: [pine(1, false), pine(3, false), leafTree(2, false)], leaves: leaves() }),
    lakeBar,
    lakeShow,
  ], { vertices: 123000, geometryMB: 8, canvasMB: 15 });
}
