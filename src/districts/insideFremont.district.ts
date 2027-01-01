// The ABC Store at 23 Fremont Street and the first two casinos of the street to walk into (their rows are in src/gameplay/insides.ts): the Golden Nugget, gold and cream with the shark
// tank at the back, and Binion's, low, red and wooden, with a million dollars of play money in a case. Each loads only near its own door.
import * as THREE from 'three';
import { ABC_FREMONT, BINIONS, GOLDEN_NUGGET } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildCasinoFloor } from '../world/casinos';
import { basic, mat, mesh, neonSign } from '../world/props';
import { abcStoreReal } from './abcStoreReal.ts';
import { wayIn } from './insideKit.ts';
import { moreFloor } from './moreFloor.ts';
import { NUGGET_HALL } from './moreFloorPlan.ts';

/** Walkers go round 3.5 m off the walls, so that the machine rows along them keep their room. */
const round = (hw: number, hd: number): Array<[number, number]> => [[3.5 - hw, 3.5 - hd], [hw - 3.5, 3.5 - hd], [hw - 3.5, hd - 3.5], [3.5 - hw, hd - 3.5]];

function nugget(b: WorldBuilder): void {
  const [hw, hd] = [17, 16];
  buildCasinoFloor(b, {
    id: 'golden-nugget', casinoName: 'Golden Nugget', minX: -hw, maxX: hw, minZ: -hd, maxZ: hd, height: 7.8,
    entrance: { side: 'north', at: 13, width: 6 },
    extraEntrances: [{ ...NUGGET_HALL.way, inner: true }],
    indoors: true, bare: ['north', 'south', 'west', 'east'],
    carpet: ['#7a5a1c', '#e8c872', '#f4ead0'], wall: 0xeaddbb, ceiling: 0xf6eed8, ceilingGlow: 0x5a4a2a, light: 0xffdf9a, felt: 0x1f6a3c,
    slotLabel: 'Golden Nugget slots',
    slots: { accent: '#ffd870', topper: 0xffc83a, rows: [-1, 1].map((s) => ({ x: s * 0.36, z: -1, count: 7, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tables: [
      { game: 'roulette', x: -8, z: -6, label: 'Golden Nugget Roulette' },
      { game: 'blackjack', x: -8, z: 6, label: 'Golden Nugget Blackjack' },
      { game: 'blackjack', x: 8, z: -5, label: 'Golden Nugget Blackjack, by the door' },
      { game: 'craps', x: 8, z: 5, rot: Math.PI / 2, label: 'Golden Nugget Craps' },
    ],
    pickups: [],
    tourists: [{ pts: round(hw, hd), prop: 'yard-drink' }, { pts: [[-12.5, 10], [12.5, 10]], prop: 'camera' }],
    interior: { ceilingY: 6.2, trim: 0xd8ab3c, cove: 0xffd678, columnWrap: 0xf0e4c4, wainscot: 0xc9a050, upperWall: 0xf2e8cc, seat: 0x8a6a2a, sportsbook: false, highLimit: false, keepOut: [[-8, 8, 12.5, 16], [10, 16, -16, -8]] },
  });
  moreFloor(b, {
    ...NUGGET_HALL, id: 'golden-nugget-floor', casinoName: 'Golden Nugget', slotLabel: 'Golden Nugget slots',
    carpet: ['#7a5a1c', '#e8c872', '#f4ead0'], wall: 0xeaddbb, ceiling: 0xf6eed8, ceilingGlow: 0x5a4a2a, light: 0xffdf9a, felt: 0x1f6a3c,
    slots: { accent: '#ffd870', topper: 0xffc83a, rows: [] },
    pit: { x: -37.2, z: 1, along: 'z', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'craps', 'roulette', 'blackjack'] },
    interior: { ceilingY: 6.8, trim: 0xd8ab3c, cove: 0xffd678, columnWrap: 0xf0e4c4, wainscot: 0xc9a050, upperWall: 0xf2e8cc, seat: 0x8a6a2a },
    sign: { text: 'MAIN FLOOR', sub: 'tables  •  slots  •  race and sports', bg: '#2a1c08', fg: '#ffd870' },
  });
  // the shark tank against the back wall, the slide's tube through the middle of it
  const gold = mat(0xd8ab3c, 0.3, 0.85);
  const water = new THREE.MeshStandardMaterial({ color: 0x2aa8d8, emissive: 0x1a78b8, emissiveIntensity: 0.7, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false });
  b.box(0, 0, 14.9, 14.4, 0.9, 1.7, gold, true);
  b.box(0, 3.9, 14.9, 14.4, 0.35, 1.7, gold, true);
  for (const x of [-7.1, 0, 7.1]) b.box(x, 0.9, 14.9, 0.2, 3, 1.6, gold, true);
  b.box(0, 0.9, 15.72, 14.2, 3, 0.06, basic(0x0a4a7a), false);
  b.add(mesh(new THREE.BoxGeometry(14.2, 3, 1.4), water, 0, 2.4, 14.9));
  const shark = mat(0x8a98a6, 0.45, 0.3);
  const belly = mat(0xe4e8ea, 0.5);
  for (const [x, y, z, way, size] of [[-4.6, 2.9, 15.1, 1, 1.15], [-1.9, 1.7, 14.7, -1, 0.8], [3.4, 2.4, 15.2, -1, 1.3], [5.5, 1.5, 14.6, 1, 0.65]] as const) {
    const part = (g: THREE.BufferGeometry, m: THREE.Material, dx: number, dy: number, turn = 0): void => {
      const o = mesh(g, m, x + way * dx * size, y + dy * size, z);
      o.rotation.z = way * turn;
      o.scale.setScalar(size);
      b.add(o);
    };
    part(new THREE.SphereGeometry(1, 14, 8).scale(1, 0.26, 0.2), shark, 0, 0);
    part(new THREE.SphereGeometry(1, 12, 6).scale(0.8, 0.15, 0.17), belly, 0.05, -0.12);
    part(new THREE.ConeGeometry(0.2, 0.46, 4).scale(1, 1, 0.3), shark, -0.05, 0.38, 0.45);
    part(new THREE.ConeGeometry(0.3, 0.55, 4).scale(1, 1, 0.22), shark, -1.12, 0.12, 0.6);
    part(new THREE.ConeGeometry(0.13, 0.42, 4).scale(1, 1, 0.3), shark, 0.2, -0.3, 2.3);
    part(new THREE.SphereGeometry(0.045, 6, 4).scale(1, 1, 5), mat(0x101418, 0.3), 0.74, 0.06);
  }
  b.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 6.4, 14, 1, true).rotateZ(Math.PI / 2 - 0.34), new THREE.MeshStandardMaterial({ color: 0xffd870, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }), 0, 2.5, 14.55));
  const name = neonSign('THE TANK', '#2a1c08', '#ffd870', 6, 0.9, 'sharks behind glass', 0.1);
  name.position.set(0, 4.9, 14.1);
  name.rotation.y = Math.PI;
  b.add(name);
  wayIn(b, { side: 'north', outer: -21.6, inner: -hd, at: 13, width: 5.5, mouth: 6, height: 4.7, wall: 0xe4d4ac, ceiling: 0xf6eed8, carpet: ['#7a5a1c', '#e8c872', '#f4ead0'], name: { text: 'GOLDEN NUGGET', sub: 'casino', bg: '#2a1c08', fg: '#ffd870' } });
  b.light(0xffdf9a, 12, 16, 13, 4, -18, 0.9);
}

function binions(b: WorldBuilder): void {
  const [hw, hd] = [16, 12.5];
  buildCasinoFloor(b, {
    id: 'binions', casinoName: "Binion's", minX: -hw, maxX: hw, minZ: -hd, maxZ: hd, height: 5.2,
    entrance: { side: 'south', at: -11, width: 6 },
    indoors: true, bare: ['north', 'south', 'west', 'east'],
    carpet: ['#4a0c0c', '#b8862c', '#1c0806'], wall: 0x5a1c16, ceiling: 0x3a1c12, ceilingGlow: 0x4a2410, light: 0xffb868, felt: 0x176034,
    slotLabel: "Binion's slots",
    slots: { accent: '#ff5a3a', topper: 0xff4a2a, rows: [-1, 1].map((s) => ({ x: 2 + s * 0.36, z: 0, count: 6, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tables: [
      { game: 'blackjack', x: -6, z: -3, label: "Binion's Blackjack" },
      { game: 'roulette', x: 9, z: 3, label: "Binion's Roulette" },
      { game: 'craps', x: 9, z: -4, label: "Binion's Craps" },
    ],
    pickups: [],
    tourists: [{ pts: round(hw, hd), prop: 'cig' }],
    interior: { cashier: true, ceilingY: 3.9, trim: 0x8a5a24, cove: 0xffa850, columnWrap: 0x5a3018, wainscot: 0x4a2610, upperWall: 0x7a1a14, seat: 0x7a1a14, sportsbook: false, highLimit: false, keepOut: [[-3, 3, -12.5, -9.5], [-14, -8, 4, 12.5]] },
  });
  // the million dollar display: bundles of the house's own play money in a lit case, in a brass horseshoe
  const wood = mat(0x4a2610, 0.5, 0.1);
  const brass = mat(0xc89a34, 0.3, 0.85);
  const note = mat(0x5a9a5a, 0.7, 0, { emissive: 0x2a5a2a, emissiveIntensity: 0.35 });
  const band = mat(0xf0e8c8, 0.6);
  b.box(0, 0, -11.6, 4.6, 0.9, 1.3, wood, true);
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 9 - row * 2; i++) {
      const x = (i - (8 - row * 2) / 2) * 0.46;
      b.box(x, 0.92 + row * 0.17, -11.6, 0.4, 0.15, 0.62, note, false);
      b.box(x, 0.92 + row * 0.17, -11.6, 0.1, 0.162, 0.64, band, false);
    }
  }
  b.add(mesh(new THREE.BoxGeometry(4.4, 1, 1.1), new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false }), 0, 1.42, -11.6));
  b.add(mesh(new THREE.TorusGeometry(1.25, 0.14, 8, 28, Math.PI * 1.45).rotateZ(-Math.PI * 0.225), brass, 0, 3.05, -11.85));
  const card = neonSign('$1,000,000', '#1c0806', '#ffd870', 3.4, 0.75, 'play money, for show only', 0.08);
  card.position.set(0, 2.35, -11.75);
  b.add(card);
  wayIn(b, { side: 'south', outer: 18.8, inner: hd, at: -11, width: 5.5, mouth: 6, height: 4.7, wall: 0x5a1c16, ceiling: 0x3a1c12, carpet: ['#4a0c0c', '#b8862c', '#1c0806'], name: { text: "BINION'S", sub: 'gambling hall', bg: '#3a0806', fg: '#ffd870' } });
  b.light(0xffb868, 12, 16, -11, 4, 15, 0.9);
}

function abcLobby(b: WorldBuilder): void {
  wayIn(b, { side: 'north', outer: -11.9, inner: -7.1, at: 0, width: 4, height: 3.35, wall: 0xf0ede6, carpet: ['#b8b2a6', '#c9c2b4', '#a8a296'], name: { text: 'ABC STORES', sub: '23 Fremont Street', bg: '#f4f2ec', fg: '#c81e1e' } });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, ABC_FREMONT, [(b) => abcStoreReal(b, 0, 0, Math.PI, { label: 'ABC Stores (Fremont Street)', w: 12, d: 14 }), abcLobby], { vertices: 30000, geometryMB: 2, canvasMB: 14 }),
    ...insideDistrict(registry, GOLDEN_NUGGET, [nugget], { vertices: 178000, geometryMB: 11, canvasMB: 60 }),
    ...insideDistrict(registry, BINIONS, [binions], { vertices: 50000, geometryMB: 3, canvasMB: 60 }),
  ];
}
