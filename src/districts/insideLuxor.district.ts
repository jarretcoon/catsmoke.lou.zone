// The inside of the Luxor on the true-size map: the whole pyramid, hollow, as it is. From the middle doors of the drive under the sphinx through the lobby
// (insideLuxorLevels.ts) into the casino, up to the attractions level, and up the corners by inclinator to the top gallery (insideLuxorPyramid.ts). Loaded only
// near it.
import * as THREE from 'three';
import { LUXOR } from '../gameplay/insides.ts';
import { LUXOR_ATRIUM } from '../gameplay/luxorAtrium.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { gated } from '../world/grandInteriors';
import { CATALOGS } from '../shopCatalogs';
import { Kit } from '../world/interiorKit';
import type { PeopleLists } from '../world/interiorKit';
import '../world/mandalayPlaceCatalogs';
import { makePaverTexture } from '../world/textures';
import { wayIn } from './insideKit.ts';
import { drawDeck, temple } from './insideLuxorDeck.ts';
import { bar, casino, drawLobby, levels, visitors } from './insideLuxorLevels.ts';
import { STATUES, stand } from './insideLuxorStatues.ts';
import { TOP, drawPyramid, inclinators, solidPyramid } from './insideLuxorPyramid.ts';

const { x: OX, z: OZ, half: HALF, deck: DECK } = LUXOR_ATRIUM;
/** The deck's edge over the lobby. */
const EDGE = 50;
/** The wall of the drive in the old numbers (x -171 on the map). */
const DRIVE = -30.4;

CATALOGS['lux-gifts'] ??= {
  title: 'Luxor Gift Shop',
  sub: 'Souvenirs • gold paint • a very old joke about mummies',
  greeting: 'Everything is a pyramid if you stack it.',
  bye: 'Walk like one of us',
  items: [
    { id: 'lux-pyramid', cat: 'Souvenirs', name: 'Desk Pyramid', desc: 'Black glass, about the size of a cat. Collectible.', price: 24, fx: { collect: true, degen: [8, 'Pharaoh of Clutter'] } },
    { id: 'lux-ankh', cat: 'Souvenirs', name: 'Ankh Keychain', desc: 'Opens nothing. Looks important. Collectible.', price: 9, fx: { collect: true } },
    { id: 'lux-mummy', cat: 'Souvenirs', name: 'Mummy Cat Figure', desc: 'A distant relative. Collectible.', price: 18, fx: { collect: true } },
    { id: 'lux-water', cat: 'Snacks', name: 'Bottled Water', desc: 'From the Nile, says nobody. A little faster for 60 s.', price: 6, fx: { speed: 1.1, secs: 60, icon: '💧' } },
  ],
};
CATALOGS['lux-cafe'] ??= {
  title: 'The Pyramid Café',
  sub: 'Breakfast all day • coffee • pie',
  greeting: 'Sit anywhere the sun is not.',
  bye: 'Tell the sphinx we said hello',
  items: [
    { id: 'lux-eggs', cat: 'Café', name: 'Two Eggs Any Style', desc: 'Tips ×1.25 for 2 min.', price: 17, fx: { tip: 1.25, secs: 120, icon: '🍳' } },
    { id: 'lux-coffee', cat: 'Café', name: 'Bottomless Coffee', desc: 'A sprint for 2 min.', price: 5, fx: { speed: 1.15, secs: 120, icon: '☕' } },
    { id: 'lux-pie', cat: 'Café', name: 'Slice of Pie', desc: 'Triangular, of course. Tips ×1.15 for 90 s.', price: 9, fx: { tip: 1.15, secs: 90, icon: '🥧' } },
  ],
};
CATALOGS['lux-beam'] ??= {
  title: 'Sky Beam Souvenirs',
  sub: 'The brightest light on Earth, in small sizes',
  greeting: 'Thirty-nine lamps. We sell one at a time.',
  bye: 'Mind the moths',
  items: [
    { id: 'lux-torch', cat: 'Souvenirs', name: 'Pocket Sky Beam', desc: 'A flashlight with ambitions. Collectible.', price: 15, fx: { collect: true } },
    { id: 'lux-moth', cat: 'Souvenirs', name: 'Plush Moth', desc: 'It found the light. Collectible.', price: 12, fx: { collect: true, degen: [5, 'Moth Friend'] } },
    { id: 'lux-card', cat: 'Souvenirs', name: 'Night Postcard', desc: 'The beam from space, more or less. Collectible.', price: 3, fx: { collect: true } },
  ],
};

/** All that is only drawn, shown while the camera is in the pyramid or in the way in. */
function atrium(b: WorldBuilder): void {
  const g = new THREE.Group();
  const [k, up, deck] = [new Kit(), new Kit(), new THREE.Group()];
  const people: PeopleLists = { seated: [], standing: [] };
  drawPyramid(k);
  drawLobby(b, k, people);
  drawDeck(b, up, people, deck);
  bar(b, k, people);
  k.flush(g);
  up.flush(deck);
  g.add(deck);
  visitors(b, g, people, deck);
  // the statues before the casino's front
  stand(g, STATUES.ram, [-1, 1].map((s) => [OX + 62.5, 0, OZ + s * 6.5, Math.PI / 2] as const));
  stand(g, STATUES.pharaoh, [-1, 1].map((s) => [OX + 55.4, 0, OZ + s * 10.6, Math.PI / 2, 8.6 / 9] as const));
  inclinators(b, g);
  gated(b, g, OX - HALF, DRIVE + 2, OZ - HALF, OZ + HALF, 3);
  solidPyramid(b);
  temple(b);
}

/** The way in from the drive, the lobby's floor and the lamps. */
function entrance(b: WorldBuilder): void {
  const stone = new THREE.MeshStandardMaterial({ map: makePaverTexture('#cdb68e', '#b59c74'), roughness: 0.4 });
  stone.map!.repeat.set((HALF - EDGE) / 3, (HALF * 2) / 3);
  b.floor(OX + (HALF + EDGE) / 2, OZ, HALF - EDGE, HALF * 2, stone, 0.02);
  wayIn(b, { side: 'east', at: OZ, width: 6.2, wall: 0xb39669, ceiling: 0xe8dcc0, carpet: ['#141a36', '#c9a04a', '#8a2a1e'], outer: DRIVE, inner: OX + HALF, height: 4.4, floorTo: OX + EDGE + 0.6, name: { text: 'LUXOR', sub: 'HOTEL AND CASINO', bg: '#1a1408', fg: '#ffd98a' } });
  b.light(0xffd9a0, 14, 22, -38, 3.8, OZ, 0.9);
  b.light(0xffd9a0, 12, 20, -54, 3.8, OZ, 0.9);
  for (const z of [-45, 0, 45]) b.light(0xffd2a0, 40, 52, OX + 64, 11, OZ + z, 0.9);
  for (const [x, z] of [[14, 42], [10, -40], [-32, 0]]) b.light(0xffc890, 46, 60, OX + x, DECK + 11, OZ + z, 0.9);
  b.light(0x5a86ff, 30, 34, OX - 44, DECK + 9, OZ, 0.9);
  b.light(0xffc890, 60, 90, OX, 48, OZ, 0.9);
  b.light(0xffdca8, 14, 26, OX, TOP + 2.4, OZ, 0.9);
  b.zone('Luxor Casino Entrance', OX + HALF, DRIVE, OZ - 3.1, OZ + 3.1);
  b.zone('Luxor Lobby', OX + EDGE, OX + HALF, OZ - HALF, OZ + HALF);
  b.zone('Luxor Atrium', OX - HALF, OX + EDGE, OZ - HALF, OZ + HALF);
  // room service left it on the top floor
  b.pickup(OX + 4, TOP + 0.5, OZ + LUXOR_ATRIUM.railing(TOP) + 1.4, 6, 'Top-Floor Corridor Pack (room service left it)', true);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, LUXOR, [levels, casino, atrium, entrance], { vertices: 150000, geometryMB: 9, canvasMB: 48 });
}
