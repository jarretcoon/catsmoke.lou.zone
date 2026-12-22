// The Shark Reef Aquarium of Mandalay Bay on the true-size map: the old map's Sunken Temple, in the building where the real one is
// (src/gameplay/insides.ts says where). Loaded only near it. The hall itself is sharkReefInterior.ts; its shell is here, all in the old map's numbers.
import { SHARK_REEF } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { mat, neonSign } from '../world/props';
import { buildSharkReefWalkIn } from '../world/sharkReefInterior';
import { wayIn } from './insideKit.ts';

function shell(b: WorldBuilder): void {
  const dark = mat(0x24343b, 0.9);
  const wall = (x0: number, x1: number, z0: number, z1: number, y0 = 0): void => {
    b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, 7.4 - y0, z1 - z0, dark, true);
  };
  wall(-82, -81.2, 734.2, 752);
  wall(-46.8, -46, 734.2, 752);
  wall(-81.2, -46.8, 751.2, 752);
  wall(-81.2, -67, 734.2, 735);
  wall(-61, -46.8, 734.2, 735);
  wall(-67, -61, 734.2, 735, 4.7);
  b.box(-64, 7.4, 743.1, 36, 0.4, 17.8, dark, false);
  b.floor(-64, 743.1, 34.4, 16.2, mat(0x14303c, 0.35, 0.3), 0.03);
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'north', outer: 732.05, inner: 735, at: -64, width: 6, height: 4.7, wall: 0x2b4048, ceiling: 0x2a5a66, trim: 0xc8a850, carpet: ['#14303c', '#1f8a9a', '#0b2a34'], name: { text: 'SHARK REEF', sub: 'AQUARIUM AT MANDALAY BAY', bg: '#0b2a34', fg: '#e8f6f8' } });
  b.light(0x7fe0f0, 12, 14, -64, 3.8, 733.6, 0.9);
  // the building has no other door on this side: its name stands over this one
  b.add(neonSign('SHARK REEF AQUARIUM', '#0b2a34', '#8fe9f4', 8, 1.2, undefined, 0.1), -64, 5.6, 731.95, Math.PI);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SHARK_REEF, [shell, buildSharkReefWalkIn, door], { vertices: 200000, geometryMB: 10, canvasMB: 40 });
}
