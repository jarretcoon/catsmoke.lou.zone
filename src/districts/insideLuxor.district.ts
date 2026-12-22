// The inside of the Luxor on the true-size map: the old map's atrium (stepped hotel floors, four inclinators, the casino on its floor) in the true pyramid,
// behind the middle doors of the drive under the sphinx (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { LUXOR } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildLuxorAtrium, luxorColliders } from '../world/grandLuxor';
import { CATALOGS } from '../shopCatalogs';
import { Kit, buildPeople, glowMat, vcMat } from '../world/interiorKit';
import type { PeopleLists } from '../world/interiorKit';
import '../world/mandalayPlaceCatalogs';
import { decor } from '../world/usable';
import { cageCatalog, deskCatalog, fixtureSpot } from '../world/walkinFixtures';
import { wayIn } from './insideKit.ts';

/** The old pyramid (southStrip.ts buildLuxor): its middle, half its width and its height. */
const PX = -78;
const PZ = 1724 / 3;
const HALF = 28;
const H = 34;
/** The wall of the drive in the old numbers (x -171 on the map). */
const DRIVE = -30.4;

function shell(b: WorldBuilder): void {
  luxorColliders(b, PX, PZ, HALF, H);
}

function atrium(b: WorldBuilder): void {
  buildLuxorAtrium(b, PX, PZ, HALF, H, 34);
}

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

/** The eight lit fronts round the atrium's ground floor: seven get a counter, someone behind it and something to buy, the eighth is the hotel's lifts. */
function fronts(b: WorldBuilder): void {
  const k = new Kit();
  const people: PeopleLists = { seated: [], standing: [] };
  const R = 21.5;
  const at: ReadonlyArray<readonly [nx: number, nz: number, off: number, shop: { catalog: string; label: string; hint: string } | null]> = [
    [0, 1, -9, { catalog: 'lux-gifts', label: 'Luxor Gift Shop', hint: 'pyramids, ankhs, a mummy cat' }],
    [0, 1, 9, { catalog: 'lux-cafe', label: 'The Pyramid Café', hint: 'eggs, coffee, triangular pie' }],
    [0, -1, -9, { catalog: 'lux-beam', label: 'Sky Beam Souvenirs', hint: 'pocket beams and plush moths' }],
    [0, -1, 9, { catalog: cageCatalog('Luxor'), label: 'Luxor Cashier', hint: 'chips in, chips out' }],
    [1, 0, -9, { catalog: '', label: 'Pyramid Bar', hint: '' }],
    [1, 0, 9, { catalog: 'mp-hussongs', label: 'Hussong’s Cantina', hint: 'margaritas, street tacos' }],
    [-1, 0, -12, { catalog: deskCatalog('Luxor'), label: 'Luxor Registration', hint: 'a map, mints, a Do Not Disturb sign' }],
    [-1, 0, 12, null],
  ];
  for (const [nx, nz, off, shop] of at) {
    const x = PX - nx * R - nz * off;
    const z = PZ - nz * R + nx * off;
    k.at(x, 0, z, Math.atan2(nx, nz), () => {
      if (!shop) {
        // the lifts to the hotel floors: steel doors, shut, over the lit doorway
        for (const u of [-1.05, 1.05]) {
          k.box(vcMat(0.35, 0.8), 0xb9a06a, u, 1.4, 0.3, 1.95, 2.75, 0.06);
          k.box(vcMat(0.6), 0x2a2018, u, 1.4, 0.34, 0.03, 2.7, 0.02);
        }
        k.box(vcMat(0.5), 0x2a2018, 0, 1.25, 0.34, 0.16, 0.3, 0.05);
        k.box(glowMat(), 0xff5a3a, 0, 1.32, 0.37, 0.06, 0.06, 0.02);
        return;
      }
      k.box(vcMat(0.6), 0x5a3a1c, 0, 0.52, 1.5, 3.6, 1.04, 0.6);
      k.box(vcMat(0.3, 0.8), 0xd4a640, 0, 1.07, 1.5, 3.7, 0.06, 0.7);
      k.box(vcMat(0.3, 0.8), 0xd4a640, 0, 0.2, 1.81, 3.5, 0.06, 0.03);
      for (const u of [-1.3, 1.3]) k.cyl(glowMat(), 0xffd9a0, u, 1.32, 1.5, 0.1, 0.1, 0.42, 10);
    });
    if (!shop) {
      decor('door', x + nx * 1.6, z + nz * 1.6, 'the lifts to the hotel floors: steel doors, shut, a red light on the key reader (the inclinators in the corners are the way up)');
      continue;
    }
    const [cx, cz] = [x + nx * 1.5, z + nz * 1.5];
    const [wx, wz] = [Math.abs(nz) * 1.8 + 0.32, Math.abs(nx) * 1.8 + 0.32];
    b.collider(cx - wx, cx + wx, cz - wz, cz + wz, 0, 1.1, true);
    people.standing.push({ x: x + nx * 0.8, z: z + nz * 0.8, rot: Math.atan2(nx, nz), shirt: 0xf4f4f0, vest: 0x1a2a5a });
    const [sx, sz] = [x + nx * 2.5, z + nz * 2.5];
    if (shop.catalog) fixtureSpot(b, { ...shop, x: sx, z: sz, radius: 2.2 });
    else b.shopSpots.push({ kind: 'bar', position: new THREE.Vector3(sx, 0, sz), radius: 2.2, label: shop.label });
  }
  const g = new THREE.Group();
  k.flush(g);
  buildPeople(g, 'stand', people.standing);
  b.add(g);
}

/** From the drive to the old tunnel, and the tunnel's own floor, which was the pavement's. */
function entrance(b: WorldBuilder): void {
  wayIn(b, { side: 'east', at: PZ, width: 6.2, wall: 0xb39669, ceiling: 0xe8dcc0, carpet: ['#141a36', '#c9a04a', '#8a2a1e'], outer: DRIVE, inner: PX + HALF + 4.1, height: 4.4, floorTo: PX + 21.5, name: { text: 'LUXOR', sub: 'CASINO • ATRIUM • INCLINATORS', bg: '#1a1408', fg: '#ffd98a' } });
  b.light(0xffd9a0, 14, 22, -38, 3.8, PZ, 0.9);
  b.zone('Luxor Casino Entrance', PX + HALF + 4.5, DRIVE, PZ - 3.1, PZ + 3.1);
  for (const g of b.crowd.guards) g.kick = [-23, PZ]; // he walks Lou out to the drive
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, LUXOR, [shell, atrium, fronts, entrance], { vertices: 200000, geometryMB: 10, canvasMB: 40 });
}
