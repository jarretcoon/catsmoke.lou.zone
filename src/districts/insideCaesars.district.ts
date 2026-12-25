// The inside of Caesars Palace on the true-size map: the old map's casino floor with the rotunda, behind the real front door at the back of the curved
// porte-cochere, and the Forum Shops' Roman street behind the mall's Strip front (src/gameplay/insides.ts says where). Loaded only near them.
import * as THREE from 'three';
import { CAESARS, FORUM_SHOPS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { forumEntrance } from '../world/caesarsFront';
import { buildForumAtlantis } from '../world/forumAtlantis';
import { buildCaesarsCasinoDressing } from '../world/grandCaesars';
import { column, gold, Kit, marbleWhite, statue } from '../world/grandInteriors';
import { basic, mat, neonSign } from '../world/props';
import { buildCaesarsCasino, buildForumBoutique } from '../world/westSide';
import { forumHall, forumLobby } from './insideForum.ts';
import { kickTo } from './insideNorthKit.ts';

/**
 * The covered drive in front of the doors. The real building's two lanes run through here behind its curved arcade: the arcade opens in the middle, and the
 * drive gets a ceiling, walls between the lanes' mouths, columns, lamps and two Caesars either side of the doors. The road itself stays the street map's.
 */
function drive(b: WorldBuilder): void {
  const X0 = -56.4; // the casino's old front wall
  const X1 = -39.6; // the arcade
  const Z0 = -59;
  const Z1 = -45;
  const H = 5.4;
  const cz = (Z0 + Z1) / 2;
  const stone = mat(0xe6dfd3, 0.65);
  const gilt = gold();
  const k = new Kit();
  b.box((X0 + X1) / 2, H, cz, X1 - X0, 0.25, Z1 - Z0, mat(0xf3ecdd, 0.85, 0, { emissive: 0xfff0d8, emissiveIntensity: 0.2 }));
  // between the lanes' mouths (x -54.9 to -50.6 and -47.9 to -43.7), and over them
  for (const z of [Z0 + 0.15, Z1 - 0.15]) {
    for (const [x0, x1] of [[X0, -55.1], [-50.4, -48.1], [-43.5, X1]]) b.box((x0 + x1) / 2, 0, z, x1 - x0, H, 0.3, stone, true);
    k.box(stone, (X0 + X1) / 2, (4.6 + H) / 2, z, X1 - X0, H - 4.6, 0.3);
    k.box(gilt, (X0 + X1) / 2, 4.66, z, X1 - X0, 0.12, 0.42);
  }
  // the arcade's opening: a beam and four columns
  k.box(stone, X1 - 0.35, H - 0.2, cz, 1.1, 1.0, Z1 - Z0 + 0.6);
  for (const u of [-6.6, -2.6, 2.6, 6.6]) {
    column(k, X1 - 0.35, cz + u, H - 0.6, 0.42, marbleWhite(), gilt);
    b.collider(X1 - 0.85, X1 + 0.15, cz + u - 0.5, cz + u + 0.5, 0, H, true);
  }
  const lamp = basic(0xfff1d6);
  for (const x of [-52.7, -49.2, -45.8, -42]) for (const u of [-4.5, 0, 4.5]) k.box(lamp, x, H - 0.03, cz + u, 0.9, 0.05, 0.9);
  // either side of the doors
  for (const s of [-1, 1]) {
    statue(k, marbleWhite(), X0 + 0.75, 1.2, cz + s * 5.9, 2.2, Math.PI / 2, s > 0 ? 1 : 0, mat(0x8a7a64, 0.5));
    b.collider(X0, X0 + 1.4, cz + s * 5.9 - 0.7, cz + s * 5.9 + 0.7, 0, 3.4, true);
  }
  k.flush(b.root);
  b.add(neonSign('CAESARS PALACE', '#e6dfce', '#a5201c', 7.6, 0.85, undefined, 0.1), X1 + 0.3, H - 0.18, cz, Math.PI / 2);
  b.light(0xffe6bc, 18, 24, -47.5, H - 0.7, cz, 0.9);
  b.zone('Caesars Palace • The front doors', X0, X1, Z0, Z1);
}

/** What the mall's lobby needs here: the fronts either side of its doors belong to the real building. */
const entrance = (b: WorldBuilder): void => {
  forumEntrance(b, -26, -150, 10.5, null);
  for (const s of [-1, 1]) for (const off of [3.7, 5.3]) b.collider(-25.4, -24, -150 + s * off - 0.7, -150 + s * off + 0.7, 0, 10.3, true);
};

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, CAESARS, [(b) => buildCaesarsCasino(b, { indoors: true, bare: ['north', 'south', 'west', 'east'] }), buildCaesarsCasinoDressing, drive, kickTo(-37, -52)], { vertices: 120000, geometryMB: 8, canvasMB: 40 }),
    ...insideDistrict(registry, FORUM_SHOPS, [forumLobby, entrance, buildForumBoutique, forumHall, buildForumAtlantis], { vertices: 285000, geometryMB: 14, canvasMB: 38 }),
  ];
}
