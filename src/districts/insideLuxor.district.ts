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
import { GUEST_SHIRTS, Kit, buildPeople, buildSlots, glowMat, slotBankSpots, vcMat } from '../world/interiorKit';
import type { PeopleLists, SlotPlacement } from '../world/interiorKit';
import { R as ART } from '../world/interiorAtlas.ts';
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

/** The rest of the casino floor: islands of machines wherever the atrium is open, and people at the tables. */
function gamingFloor(b: WorldBuilder): void {
  const k = new Kit();
  const slots: SlotPlacement[] = [];
  const people: PeopleLists = { seated: [], standing: [] };
  let seed = 4217;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shirt = (): number => GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)];

  // what an island has to stay clear of: [x0, x1, z0, z1]
  const taken: Array<[number, number, number, number]> = [[PX + 4, PX + HALF, PZ - 3.4, PZ + 3.4]]; // the way in from the doors
  const round = (x: number, z: number, r: number): void => void taken.push([x - r, x + r, z - r, z + r]);
  for (const c of b.colliders) if (c.minY < 2.4 && c.topY > 0.15 && c.maxX - c.minX < 40 && c.maxZ - c.minZ < 40) taken.push([c.minX - 0.9, c.maxX + 0.9, c.minZ - 0.9, c.maxZ + 0.9]);
  for (const s of b.shopSpots) round(s.position.x, s.position.z, s.radius + 0.6);
  for (const s of b.gamblingSpots) round(s.position.x, s.position.z, s.gameType === 'slots' ? 1 : 3);
  for (const p of b.cigPickups) round(p.position.x, p.position.z, 1.2);
  const at = new THREE.Vector3();
  for (const r of b.rideables) {
    r.boardPoint(at);
    round(at.x, at.z, 2.8);
  }
  for (const route of [...b.crowd.tourists, ...b.crowd.guards]) {
    route.pts.forEach(([ax, az], i) => {
      const [bx, bz] = route.pts[(i + 1) % route.pts.length];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
      for (let j = 0; j <= n; j++) round(ax + ((bx - ax) * j) / n, az + ((bz - az) * j) / n, 0.9);
    });
  }

  const themes = [1, 3, 0, 5, 2, 4];
  const accents = [0xe8c35a, 0x3a7aff, 0xff9a3a];
  let n = 0;
  for (const [COUNT, turned] of [[4, false], [4, true], [3, false], [3, true], [2, false], [2, true]] as const) { // machines a side, and which way the island runs
    const L = COUNT * 0.95;
    const [hx, hz] = turned ? [1.7, L / 2 + 0.5] : [L / 2 + 0.5, 1.7];
    for (let z = PZ - 18; z <= PZ + 18; z += 0.5) for (let x = PX - 18; x <= PX + 18; x += 0.5) {
      const box = [x - hx, x + hx, z - hz, z + hz] as const;
      if (taken.some((q) => q[0] < box[1] && q[1] > box[0] && q[2] < box[3] && q[3] > box[2])) continue;
      taken.push([box[0] - 0.6, box[1] + 0.6, box[2] - 0.6, box[3] + 0.6]);
      const theme = themes[n % themes.length];
      const accent = accents[n % accents.length];
      for (let i = 0; i < COUNT; i++) {
        for (const side of [1, -1]) {
          const u = (i - (COUNT - 1) / 2) * 0.95;
          const rot = (side > 0 ? 0 : Math.PI) + (turned ? Math.PI / 2 : 0);
          const [nx, nz] = [Math.round(Math.sin(rot)), Math.round(Math.cos(rot))];
          const sx = x + (turned ? 0 : u) + nx * 0.36;
          const sz = z + (turned ? u : 0) + nz * 0.36;
          const played = rnd() < 0.36;
          slots.push({ x: sx, z: sz, rot, theme, style: 'video', accent, played });
          if (played) people.seated.push({ x: sx + nx * 0.86, z: sz + nz * 0.86, rot: rot + Math.PI, shirt: shirt() });
        }
      }
      k.at(x, 0, z, turned ? Math.PI / 2 : 0, () => {
        for (const s of [-1, 1]) k.box(vcMat(0.35, 0.6), 0x16161c, s * (L / 2 + 0.08), 1.1, 0, 0.16, 2.2, 0.8);
        k.box(glowMat(), accent, 0, 0.05, 0, L, 0.04, 0.78);
        k.cyl(vcMat(0.3, 0.8), 0xd4a640, 0, 2.6, 0, 0.04, 0.04, 0.8, 6);
        const w = Math.min(2.2, L - 0.4);
        k.sign([ART.bankSign[0] + theme * 256, ART.bankSign[1], ART.bankSign[2], ART.bankSign[3]], 0, 3.35, 0, w, w * 0.42, 0, 0x0a0a0e);
      });
      const [cx, cz] = turned ? [0.72, L / 2 + 0.15] : [L / 2 + 0.15, 0.72];
      b.collider(x - cx, x + cx, z - cz, z + cz, 0, 2, true);
      n++;
    }
  }

  // a dealer and a few players at each table
  for (const s of b.gamblingSpots) {
    if (s.gameType === 'slots') continue;
    const { x, z } = s.position;
    const craps = s.gameType === 'craps';
    people.standing.push({ x, z: z - 1.45, rot: 0, shirt: 0xf4f4f0, vest: 0x1a2a5a });
    for (const u of craps ? [-1.7, -0.6, 0.9, 1.8] : [-1.1, 0.2, 1.2]) people.standing.push({ x: x + u, z: z + (craps ? 1.55 : 1.75), rot: Math.PI, shirt: shirt() });
  }

  const g = new THREE.Group();
  k.flush(g);
  buildSlots(g, slots, 0x6a1a1a);
  buildPeople(g, 'sit', people.seated);
  buildPeople(g, 'stand', people.standing);
  slotBankSpots(b.gamblingSpots, 'Luxor', 'Luxor Slots', 'luxor-floor', slots);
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
  return insideDistrict(registry, LUXOR, [shell, atrium, fronts, gamingFloor, entrance], { vertices: 50000, geometryMB: 3, canvasMB: 40 });
}
