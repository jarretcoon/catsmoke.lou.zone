// Mandalay Bay's restaurants on the true-size map: a wide walk on from the casino's west side, as at the real one on the way to the beach, with an open dining
// room behind every sign (the names on Mandalay Bay's own list, December 2026) and the Vinyl Room at its end. Old numbers, like every inside: the walk runs
// along z 662, from the casino's west wall (x -84) to x -158.
import * as THREE from 'three';
import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from '../world/builder';
import { gated } from '../world/grandInteriors';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, kitSeat, vcMat } from '../world/interiorKit';
import type { PeopleLists } from '../world/interiorKit';
import { makePaverTexture } from '../world/textures';
import { fixtureSpot } from '../world/walkinFixtures';
import { SignSheet, pottedPalm } from '../world/walkinKit';

const MID = 662;
const HALF = 5; // the walk is 10 m wide
const DEEP = 13; // a dining room behind its front
const UNIT = 14.6; // front to front
const EAST = -84.6; // the casino's outer wall
const UNITS = 4;
const WEST = EAST - UNITS * UNIT; // where the Vinyl Room begins
const END = WEST - 13;
const HIGH = 6; // the walk's ceiling; the dining rooms' is lower
const LOW = 4.4;
/** The walls round it stand outside of these. */
export const ROW = { x0: END, x1: EAST, z0: MID - HALF - DEEP, z1: MID + HALF + DEEP, high: HIGH } as const;

type Dish = readonly [name: string, desc: string, price: number, fx: AbcItem['fx']];
interface Place {
  id: string;
  name: string;
  sub: string;
  hello: string;
  bye: string;
  menu: readonly Dish[];
  fg: string;
  bg: string;
  font: string;
  /** Walls, the counter's front, the tables' tops and the chairs. */
  wall: number;
  counter: number;
  table: number;
  chair: number;
  lamp: number;
  floor: readonly [string, string];
  /** What hangs over the tables, and what stands against the back wall. */
  hang: 'drum' | 'globe' | 'cone' | 'lantern';
  back: 'fire' | 'bottles' | 'tiles' | 'screens' | 'fish';
}
const tips = (tip: number, secs: number, icon: string): AbcItem['fx'] => ({ tip, secs, icon });
const quick = (speed: number, secs: number, icon: string): AbcItem['fx'] => ({ speed, secs, icon });
const SERIF = 'Georgia, serif';
const SANS = 'Arial, sans-serif';

/** The north side from the casino on, then the south side. */
const PLACES: readonly Place[] = [
  {
    id: 'mb-libertine', name: 'LIBERTINE SOCIAL', sub: 'SHARED PLATES, COCKTAILS', hello: 'Shared plates. He does not have to share.', bye: 'Come back late',
    menu: [['Deviled Eggs', 'Tips ×1.25 for 2 min.', 14, tips(1.25, 120, '🥚')], ['Fish and Chips', 'Tips ×1.35 for 2 min.', 26, tips(1.35, 120, '🐟')], ['Barrel-Aged Cocktail', '🍹 for 90 s.', 19, { buzz: 90 }]],
    fg: '#f2d28a', bg: '#1c1210', font: SERIF, wall: 0x3a2620, counter: 0x5a3018, table: 0x2a1a12, chair: 0x7a3a1a, lamp: 0xffb868, floor: ['#4a3426', '#38261c'], hang: 'globe', back: 'bottles',
  },
  {
    id: 'mb-orla', name: 'ORLA', sub: 'MICHAEL MINA, MEDITERRANEAN', hello: 'The octopus is grilled. So sorry, not raw.', bye: 'Kalinihta',
    menu: [['Grilled Octopus', 'Tips ×1.4 for 2 min.', 29, tips(1.4, 120, '🐙')], ['Whole Branzino', 'Head and all. Tips ×1.5 for 2 min.', 54, tips(1.5, 120, '🐟')], ['Baklava', 'A little faster for 90 s.', 14, quick(1.1, 90, '🍯')]],
    fg: '#ffffff', bg: '#2a6a8a', font: SERIF, wall: 0xe8e0d0, counter: 0x2a6a8a, table: 0xf0ead8, chair: 0x4a8aa8, lamp: 0xffe6c0, floor: ['#d8ccb4', '#c4b698'], hang: 'lantern', back: 'fish',
  },
  {
    id: 'mb-stripsteak', name: 'STRIPSTEAK', sub: 'MICHAEL MINA', hello: 'Rare? A gentleman of taste.', bye: 'Till the next cut',
    menu: [['Petite Filet', 'Tips ×1.5 for 2 min.', 62, tips(1.5, 120, '🥩')], ['Duck Fat Fries', 'Three sauces. Tips ×1.2 for 2 min.', 16, tips(1.2, 120, '🍟')], ['Old Fashioned', '🍹 for 90 s.', 21, { buzz: 90 }]],
    fg: '#ffffff', bg: '#6a1010', font: SANS, wall: 0x2a1c18, counter: 0x4a1210, table: 0x1a1412, chair: 0x6a1a14, lamp: 0xff9a4a, floor: ['#3a2a22', '#2a1e18'], hang: 'drum', back: 'fire',
  },
  {
    id: 'mb-flanker', name: 'FLANKER', sub: 'KITCHEN AND SPORTS BAR', hello: 'Every game is on. Pick a stool.', bye: 'Good game',
    menu: [['Wings', 'Tips ×1.3 for 2 min.', 19, tips(1.3, 120, '🍗')], ['Smash Burger', 'Tips ×1.35 for 2 min.', 22, tips(1.35, 120, '🍔')], ['Draft Beer', '🍺 for 60 s.', 11, { buzz: 60 }]],
    fg: '#ffffff', bg: '#101820', font: SANS, wall: 0x24303a, counter: 0x1a2026, table: 0x6a4a2a, chair: 0x2a2e34, lamp: 0xe8f0ff, floor: ['#5a4a3a', '#4a3c2e'], hang: 'cone', back: 'screens',
  },
  {
    id: 'mb-border', name: 'BORDER GRILL', sub: 'MODERN MEXICAN', hello: 'Two chefs, one cat. Hola.', bye: 'Adiós, gatito',
    menu: [['Baja Fish Tacos', 'Tips ×1.4 for 2 min.', 21, tips(1.4, 120, '🌮')], ['Guacamole and Chips', 'Tips ×1.2 for 2 min.', 15, tips(1.2, 120, '🥑')], ['Margarita', '🍹 for 90 s.', 17, { buzz: 90 }]],
    fg: '#ffffff', bg: '#d8481a', font: SANS, wall: 0xf0b03a, counter: 0xc8401a, table: 0x2a8a8a, chair: 0xd8481a, lamp: 0xffd080, floor: ['#c8784a', '#b0643a'], hang: 'lantern', back: 'tiles',
  },
  {
    id: 'mb-citizens', name: 'CITIZENS', sub: 'KITCHEN AND BAR', hello: 'Comfort food, day and night.', bye: 'Sleep well, citizen',
    menu: [['Fried Chicken Sandwich', 'Tips ×1.35 for 2 min.', 21, tips(1.35, 120, '🍗')], ['Loaded Tots', 'Tips ×1.2 for 2 min.', 13, tips(1.2, 120, '🥔')], ['Milkshake', 'A little faster for 90 s.', 12, quick(1.12, 90, '🥤')]],
    fg: '#f4e6c8', bg: '#1a3a5a', font: SANS, wall: 0xb8a48a, counter: 0x1a3a5a, table: 0x8a6238, chair: 0x1a3a5a, lamp: 0xffdca0, floor: ['#8a7058', '#76604a'], hang: 'cone', back: 'bottles',
  },
  {
    id: 'mb-kumi', name: 'KUMI', sub: 'JAPANESE, KOREAN TWIST', hello: 'The sushi counter is right there. Please breathe.', bye: 'Arigato',
    menu: [['Tuna Nigiri', 'This is the one. Tips ×1.5 for 2 min.', 24, tips(1.5, 120, '🍣')], ['Salmon Roll', 'Tips ×1.4 for 2 min.', 22, tips(1.4, 120, '🍣')], ['Cold Sake', '🍶 for 90 s.', 16, { buzz: 90 }]],
    fg: '#ff4a3a', bg: '#101014', font: SANS, wall: 0x1c1c22, counter: 0xa8865a, table: 0x5a4028, chair: 0x2a2a30, lamp: 0xff7a5a, floor: ['#34302c', '#282522'], hang: 'globe', back: 'fish',
  },
  {
    id: 'mb-noodle', name: 'NOODLE SHOP', sub: 'NOODLES, CONGEE, DIM SUM', hello: 'Slurping is polite here.', bye: 'Mind the string',
    menu: [['Wonton Noodle Soup', 'Tips ×1.3 for 2 min.', 19, tips(1.3, 120, '🍜')], ['Shrimp Dumplings', 'Tips ×1.4 for 2 min.', 14, tips(1.4, 120, '🥟')], ['Jasmine Tea', 'A little faster for 90 s.', 6, quick(1.1, 90, '🍵')]],
    fg: '#ffe08a', bg: '#a8141a', font: SERIF, wall: 0xe0c89a, counter: 0xa8141a, table: 0x6a3a1a, chair: 0x8a1a14, lamp: 0xffc060, floor: ['#b09878', '#9c8464'], hang: 'lantern', back: 'tiles',
  },
];
const VINYL: Pick<Place, 'id' | 'name' | 'sub' | 'hello' | 'bye' | 'menu'> = {
  id: 'mb-vinyl', name: 'VINYL ROOM', sub: 'COCKTAILS, RECORDS', hello: 'Side A is on. No scratching.', bye: 'Flip side next time',
  menu: [['Side A', 'Gin, lemon, honey. 🍹 for 90 s.', 19, { buzz: 90 }], ['Side B', 'Mezcal and smoke. 🍹 for 2 min.', 22, { buzz: 120 }], ['Smoked Olives', 'Tips ×1.15 for 90 s.', 9, tips(1.15, 90, '🫒')]],
};
for (const p of [...PLACES, VINYL]) {
  CATALOGS[p.id] ??= {
    title: p.name.replace(/\w+/g, (w) => w[0] + w.slice(1).toLowerCase()),
    sub: 'Mandalay Bay',
    greeting: p.hello,
    bye: p.bye,
    items: p.menu.map(([name, desc, price, fx], i): AbcItem => ({ id: `${p.id}-${i}`, cat: 'Menu', name, desc, price, fx })),
  };
}

type Px = ReturnType<SignSheet['text']>;
/** A solid box by its corners. */
type Solid = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => void;

/** A table for four or two with its chairs: a guest on some, the others are free to sit on. */
function table(k: Kit, solid: Solid, ppl: PeopleLists, p: Place, x: number, z: number, n: number): void {
  k.at(x, 0, z, 0, () => {
    k.box(vcMat(0.4), p.table, 0, 0.75, 0, 1.15, 0.05, 1.15);
    k.cyl(vcMat(0.4, 0.6), 0x3a3a3e, 0, 0.37, 0, 0.05, 0.28, 0.74, 10);
    k.cyl(glowMat(), p.lamp, 0, 0.83, 0, 0.04, 0.05, 0.1, 8);
    for (const s of [-1, 1]) {
      k.cyl(vcMat(0.3), 0xf6f4ee, s * 0.3, 0.785, 0, 0.14, 0.12, 0.02, 14);
      k.cyl(vcMat(0.1, 0.2), 0xdce8ee, s * 0.3, 0.86, 0.26, 0.035, 0.03, 0.14, 8);
    }
    for (let c = 0; c < 2; c++) {
      const s = c ? 1 : -1;
      k.at(s * 0.95, 0, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2, () => {
        k.box(vcMat(0.7), p.chair, 0, 0.45, 0, 0.46, 0.07, 0.46);
        k.box(vcMat(0.7), p.chair, 0, 0.76, -0.21, 0.46, 0.56, 0.06);
        for (const [u, v] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) k.box(vcMat(0.6), 0x2a2018, u, 0.21, v, 0.04, 0.42, 0.04);
        if ((n * 3 + c) % 5 < 2) {
          const at = k.world(0, 0, 0.02);
          ppl.seated.push({ x: at.x, y: -0.02, z: at.z, rot: k.worldRot(0), shirt: GUEST_SHIRTS[(n * 5 + c * 3) % GUEST_SHIRTS.length] });
        } else kitSeat(k, 'chair', 0, 0, 0.49, 0);
      });
    }
  });
  solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 0.77);
}

function lampOver(k: Kit, p: Place, x: number, z: number): void {
  const y = 2.75;
  k.cyl(vcMat(0.5, 0.5), 0x1a1a1c, x, (y + LOW) / 2, z, 0.012, 0.012, LOW - y, 5);
  if (p.hang === 'drum') k.cyl(glowMat(), p.lamp, x, y, z, 0.42, 0.42, 0.34, 16);
  else if (p.hang === 'globe') k.add(new THREE.SphereGeometry(0.2, 12, 8), glowMat(), p.lamp, x, y, z);
  else if (p.hang === 'cone') {
    k.cyl(vcMat(0.4, 0.5), 0x22262c, x, y + 0.08, z, 0.08, 0.32, 0.28, 14);
    k.cyl(glowMat(), p.lamp, x, y - 0.07, z, 0.26, 0.26, 0.02, 14);
  } else {
    k.cyl(glowMat(), p.lamp, x, y, z, 0.16, 0.16, 0.42, 8);
    for (const u of [-0.22, 0.22]) k.cyl(vcMat(0.4, 0.6), 0x3a2614, x, y + u, z, 0.2, 0.2, 0.05, 8);
  }
}

/** The back wall in the frame of a dining room (z grows away from the walk, the wall is at `d`). */
function backWall(k: Kit, p: Place, d: number, w: number): void {
  const x0 = -w / 2;
  if (p.back === 'bottles') {
    for (const y of [1.5, 2.05, 2.6]) {
      k.box(vcMat(0.5), 0x3a2414, 0, y, d - 0.16, w * 0.6, 0.05, 0.3);
      k.box(glowMat(), p.lamp, 0, y + 0.03, d - 0.05, w * 0.6, 0.02, 0.06);
      for (let u = -w * 0.28, i = 0; u < w * 0.28; u += 0.24, i++) k.cyl(vcMat(0.15, 0.1), [0x3a7a4a, 0x9a5a2a, 0xd8c890, 0x5a8ab8, 0x8a1a2a][i % 5], u, y + 0.17, d - 0.16, 0.03, 0.045, 0.3, 6);
    }
  } else if (p.back === 'fire') {
    k.box(vcMat(0.9), 0x5a4a42, 0, 1.9, d - 0.3, 5, 3.6, 0.5);
    k.box(vcMat(0.9), 0x0c0806, 0, 1.75, d - 0.55, 3.4, 1.1, 0.06);
    for (let u = -1.5, i = 0; u <= 1.5; u += 0.3, i++) k.cyl(glowMat(), i % 2 ? 0xff8a1a : 0xffc040, u, 1.42 + (i % 3) * 0.06, d - 0.6, 0.01, 0.1, 0.42 + (i % 3) * 0.12, 6);
  } else if (p.back === 'tiles') {
    for (let i = 0, u = x0 + 0.5; u < w / 2 - 0.3; u += 0.5) for (const y of [1.45, 1.95, 2.45, 2.95]) k.box(vcMat(0.3), [0x2a8a8a, 0xf0c03a, 0xd8481a, 0xf4ecd8, 0x1a4a8a][(i++ * 7 + Math.round(y * 2)) % 5], u, y, d - 0.04, 0.46, 0.46, 0.04);
  } else if (p.back === 'screens') {
    for (const [i, u] of [-4.2, -1.4, 1.4, 4.2].entries()) {
      k.box(vcMat(0.4), 0x08090b, u, 2.5, d - 0.08, 2.5, 1.45, 0.1);
      k.box(glowMat(), [0x2a7a3a, 0x3a8a44, 0xb0784a, 0x2a7a3a][i], u, 2.5, d - 0.14, 2.36, 1.31, 0.03);
      k.box(glowMat(), 0xe8f0ff, u, 1.98, d - 0.16, 2.2, 0.16, 0.02);
      for (let j = 0; j < 5; j++) k.box(glowMat(), j % 2 ? 0xffffff : 0xd8281a, u - 0.9 + j * 0.42, 2.35 + ((i + j * 2) % 4) * 0.16, d - 0.16, 0.07, 0.14, 0.02);
    }
  } else {
    // a case of fish on ice
    k.box(vcMat(0.5), 0xd8e4ea, 0, 1.25, d - 1.1, w * 0.5, 0.14, 0.6);
    for (let u = -w * 0.23, i = 0; u < w * 0.23; u += 0.42, i++) k.add(new THREE.SphereGeometry(0.17, 8, 6).scale(1.5, 0.35, 0.6), vcMat(0.3, 0.3), [0xf08a6a, 0xb8c4cc, 0xd84a4a][i % 3], u, 1.36, d - 1.1);
    for (let u = x0 + 0.6; u < w / 2 - 0.4; u += 0.9) k.add(new THREE.TorusGeometry(0.36, 0.03, 4, 14, Math.PI), glowMat(), p.lamp, u, 2.2, d - 0.05);
  }
}

/** One restaurant: `s` -1 on the north side of the walk, 1 on the south side; `x` is its middle. */
function restaurant(b: WorldBuilder, k: Kit, sheet: SignSheet, name: Px, ppl: PeopleLists, p: Place, x: number, s: 1 | -1, i: number): void {
  const w = UNIT - 0.4;
  const front = MID + s * HALF;
  const solid: Solid = (x0, x1, z0, z1, y0, y1) => b.collider(x + Math.min(x0, x1), x + Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y0, y1, true);
  const tiles = makePaverTexture(p.floor[0], p.floor[1]);
  tiles.repeat.set(w / 3, DEEP / 3);
  k.at(x, 0, front, s > 0 ? 0 : Math.PI, () => {
    // in this frame z runs from the walk (0) into the room (DEEP)
    k.add(new THREE.PlaneGeometry(w, DEEP).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.55 }), 0xffffff, 0, 0.03, DEEP / 2);
    k.box(vcMat(0.9), p.wall, 0, LOW / 2, DEEP - 0.02, w, LOW, 0.04);
    for (const u of [-1, 1]) {
      k.box(vcMat(0.9), p.wall, u * (w / 2 - 0.02), LOW / 2, DEEP / 2, 0.04, LOW, DEEP);
      k.box(vcMat(0.6), p.counter, u * (w / 2 - 0.06), 0.55, DEEP / 2, 0.06, 1.1, DEEP);
      // the corner pillars of the front
      k.box(vcMat(0.6), p.counter, u * (w / 2 - 0.05), HIGH / 2, 0, 0.5, HIGH, 0.5);
    }
    k.box(vcMat(0.9), 0x2a221c, 0, LOW + 0.02, DEEP / 2, w, 0.04, DEEP);
    // the front: open for its whole width under the sign, a planter either side of the way in
    k.box(vcMat(0.7), p.counter, 0, (HIGH + 3.4) / 2, 0, w, HIGH - 3.4, 0.36);
    k.box(glowMat(), p.lamp, 0, 3.38, -0.1, w, 0.05, 0.12);
    sheet.quad(k, name, 0, 4.7, -0.2, 8.4, 1.58, Math.PI);
    for (const u of [-1, 1]) {
      k.box(vcMat(0.8), 0x3a2c22, u * 4.7, 0.42, 0.1, 4.2, 0.84, 0.5);
      for (let v = 0; v < 9; v++) k.add(new THREE.SphereGeometry(0.24, 6, 5), vcMat(0.9), v % 3 ? 0x2a6a34 : 0x3a8440, u * (2.9 + v * 0.45), 0.96, 0.1);
      solid(u * 2.6, u * 6.8, front - 0.15 * 1, front + 0.35 * s, 0, 1.05);
      solid(u * (w / 2 - 0.3), u * (w / 2 + 0.25), front - 0.25, front + 0.25, 0, HIGH);
    }
    // the kitchen counter at the back, the cook behind it
    k.box(vcMat(0.6), p.counter, 0, 0.52, DEEP - 2.7, w * 0.62, 1.04, 0.7);
    k.box(vcMat(0.25, 0.3), 0xe6e0d6, 0, 1.07, DEEP - 2.7, w * 0.62 + 0.2, 0.06, 0.86);
    k.box(glowMat(), p.lamp, 0, 0.08, DEEP - 3.07, w * 0.6, 0.05, 0.03);
    backWall(k, p, DEEP - 0.05, w);
    for (const u of [-2.2, 1.6]) {
      const at = k.world(u, 0, DEEP - 1.8);
      ppl.standing.push({ x: at.x, z: at.z, rot: k.worldRot(Math.PI), shirt: 0xf6f6f2, vest: u < 0 ? 0xffffff : 0x1a1a1e });
    }
    solid(-w * 0.32, w * 0.32, front + s * (DEEP - 3.1), front + s * DEEP, 0, 1.1);
    for (const u of [-4.9, -1.75, 1.75, 4.9]) for (const v of [2.9, 6.6]) {
      if (Math.abs(u) < 2 && v < 3) continue; // room to walk in
      const at = k.world(u, 0, v);
      lampOver(k, p, u, v);
      tableAt.push([at.x, at.z]);
    }
  });
  for (const [j, [tx, tz]] of tableAt.splice(0).entries()) table(k, (x0, x1, z0, z1, y0, y1) => b.collider(x0, x1, z0, z1, y0, y1, true), ppl, p, tx, tz, i * 6 + j);
  const zc = front + s * (DEEP - 3.7);
  fixtureSpot(b, { kind: 'store', catalog: p.id, label: CATALOGS[p.id].title, hint: p.menu.map((m) => m[0].toLowerCase()).join(', '), x: x - 3, z: zc, ex: x + 3, ez: zc, radius: 1.9 });
}
const tableAt: [number, number][] = [];

/** The Vinyl Room at the end of the walk: a round bar under a great record, and walls of sleeves. */
function vinylRoom(b: WorldBuilder, k: Kit, sheet: SignSheet, name: Px, ppl: PeopleLists): void {
  const [cx, w] = [(WEST + END) / 2, WEST - END];
  const half = HALF + 4;
  k.box(vcMat(0.95), 0x2a1420, END + 0.02, HIGH / 2, MID, 0.04, HIGH, half * 2);
  for (const s of [-1, 1]) {
    k.box(vcMat(0.95), 0x2a1420, cx, HIGH / 2, MID + s * (half - 0.02), w, HIGH, 0.04);
    k.box(vcMat(0.95), 0x2a1420, WEST - 0.02, HIGH / 2, MID + s * (HALF + 2), 0.04, HIGH, 4);
  }
  const tiles = makePaverTexture('#3a1c2a', '#2a141e');
  tiles.repeat.set(w / 3, (half * 2) / 3);
  k.add(new THREE.PlaneGeometry(w, half * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.4 }), 0xffffff, cx, 0.031, MID);
  sheet.quad(k, name, WEST + 0.2, 5.15, MID, 6.4, 1.2, Math.PI / 2);
  k.box(vcMat(0.6), 0x1a0a12, WEST, 5.15, MID, 0.3, 1.7, HALF * 2);
  // sleeves on three walls
  const c = [0xd8481a, 0x2a8a8a, 0xf0c03a, 0x8a2a5a, 0xe8e0d0, 0x2a4a8a, 0x3a8a4a];
  for (let i = 0, z = MID - half + 1; z < MID + half - 0.6; z += 0.8, i++) for (const y of [1.4, 2.2, 3, 3.8]) k.box(vcMat(0.6), c[(i * 3 + Math.round(y * 5)) % 7], END + 0.06, y, z, 0.04, 0.66, 0.66);
  for (const s of [-1, 1]) for (let i = 0, x = END + 1; x < WEST - 0.6; x += 0.8, i++) for (const y of [1.4, 2.2, 3, 3.8]) k.box(vcMat(0.6), c[(i * 5 + Math.round(y * 5) + (s > 0 ? 2 : 0)) % 7], x, y, MID + s * (half - 0.06), 0.66, 0.66, 0.04);
  // the bar, and over it the record
  k.cyl(vcMat(0.4), 0x4a1c2c, cx, 0.53, MID, 2.4, 2.4, 1.06, 28);
  k.cyl(vcMat(0.2, 0.3), 0x18100e, cx, 1.09, MID, 2.65, 2.65, 0.06, 28);
  k.cyl(glowMat(), 0xff7a4a, cx, 0.1, MID, 2.44, 2.44, 0.05, 28);
  k.cyl(vcMat(0.4), 0x2a1018, cx, 1.7, MID, 0.5, 0.9, 1.2, 16);
  for (let i = 0; i < 18; i++) k.cyl(glowMat(), [0x3aa85a, 0xc8783a, 0xe8d8a8, 0x6ab8e8, 0xc8203a][i % 5], cx + Math.cos((i / 18) * Math.PI * 2) * 0.95, 1.27, MID + Math.sin((i / 18) * Math.PI * 2) * 0.95, 0.035, 0.05, 0.3, 6);
  k.cyl(vcMat(0.25, 0.4), 0x0c0c10, cx, 4.6, MID, 2.5, 2.5, 0.08, 40);
  for (const r of [1.2, 1.55, 1.9, 2.25]) k.add(new THREE.TorusGeometry(r, 0.012, 3, 40).rotateX(Math.PI / 2), vcMat(0.2, 0.6), 0x5a5a66, cx, 4.55, MID);
  k.cyl(glowMat(), 0xff9a5a, cx, 4.54, MID, 0.8, 0.8, 0.04, 28);
  b.collider(cx - 2.4, cx + 2.4, MID - 1.7, MID + 1.7, 0, 1.12, true);
  b.collider(cx - 1.7, cx + 1.7, MID - 2.4, MID + 2.4, 0, 1.12, true);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const [x, z] = [cx + Math.cos(a) * 3.15, MID + Math.sin(a) * 3.15];
    k.cyl(vcMat(0.3, 0.8), 0x8a8e96, x, 0.4, z, 0.035, 0.05, 0.8, 8);
    k.cyl(vcMat(0.6), 0x8a2a3a, x, 0.82, z, 0.22, 0.2, 0.1, 12);
    if (i % 4 === 1) ppl.seated.push({ x, y: 0.15, z, rot: Math.atan2(cx - x, MID - z), shirt: GUEST_SHIRTS[(i * 3) % GUEST_SHIRTS.length] });
    else kitSeat(k, 'stool', x, z, 0.87, [cx, MID]);
  }
  ppl.standing.push({ x: cx + 1.5, z: MID + 0.9, rot: Math.PI / 2, shirt: 0x101010, vest: 0x8a2a3a });
  fixtureSpot(b, { kind: 'bar', catalog: VINYL.id, label: 'Vinyl Room', hint: 'Side A, Side B, smoked olives', x: cx + 3.6, z: MID - 2.4, ex: cx + 3.6, ez: MID + 2.4, radius: 1.9 });
}

/** The walls, floors and ceilings that hold him, and the lamps. */
export function rowShell(b: WorldBuilder): void {
  const T = 0.4;
  const solid = (x0: number, x1: number, z0: number, z1: number, y0 = 0, y1 = HIGH): void => void b.collider(x0, x1, z0, z1, y0, y1, true);
  for (const s of [-1, 1]) {
    const [front, back] = [MID + s * HALF, MID + s * (HALF + DEEP)];
    solid(WEST - T, EAST, Math.min(back, back + s * T), Math.max(back, back + s * T));
    for (let i = 0; i <= UNITS; i++) solid(EAST - i * UNIT - 0.2, EAST - i * UNIT + 0.2, Math.min(front, back), Math.max(front, back));
    // the front over the heads: the camera stays out of it
    solid(WEST, EAST, front - 0.18, front + 0.18, 3.4, HIGH);
    const end = MID + s * (HALF + 4);
    solid(END - T, WEST, Math.min(end, end + s * T), Math.max(end, end + s * T));
  }
  solid(END - T, END, MID - HALF - 4, MID + HALF + 4);
  for (const z of [650, 662, 674]) b.light(0xffd8a0, 14, 24, -100, 3.9, z, 0.9);
  for (const z of [650, 662, 674]) b.light(0xffd8a0, 14, 24, -128, 3.9, z, 0.9);
  b.light(0xff9a6a, 12, 18, (WEST + END) / 2, 3.6, MID, 0.9);
  b.zone('Mandalay Bay Restaurant Row', WEST, EAST, ROW.z0, ROW.z1);
  b.zone('Mandalay Bay Vinyl Room', END, WEST, MID - HALF - 4, MID + HALF + 4);
}

/** All that is only drawn, shown while the camera is near. */
export function restaurantRow(b: WorldBuilder): void {
  const g = new THREE.Group();
  const k = new Kit();
  const sheet = new SignSheet([1024, 1024]);
  // every name first: the sheet is painted once, when the first of them is hung
  const names = PLACES.map((p) => sheet.text(512, 96, p.name, p.fg, p.bg, p.font, p.sub));
  const vinyl = sheet.text(512, 96, VINYL.name, '#ffd0a0', '#1a0a12', SANS, VINYL.sub);
  const ppl: PeopleLists = { seated: [], standing: [] };
  // the walk: pale stone with a dark border, palms in pots, a coffered ceiling with a line of light
  const stone = makePaverTexture('#d9cdb2', '#c8b996');
  const len = EAST - WEST;
  stone.repeat.set(len / 3, (HALF * 2) / 3);
  k.add(new THREE.PlaneGeometry(len, HALF * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: stone, roughness: 0.4 }), 0xffffff, (EAST + WEST) / 2, 0.025, MID);
  k.box(vcMat(0.9), 0xe8d8b8, (EAST + END) / 2, HIGH + 0.03, MID, EAST - END, 0.06, (HALF + 4) * 2);
  for (let x = EAST - 3.65; x > WEST; x -= 7.3) {
    k.box(vcMat(0.6), 0x8a5a34, x, HIGH - 0.12, MID, 0.4, 0.24, HALF * 2);
    k.box(glowMat(), 0xffe0a8, x - 3.65, HIGH - 0.02, MID, 3.6, 0.04, 3.6);
  }
  for (const s of [-1, 1]) for (let i = 0; i <= UNITS; i++) {
    const x = Math.min(EAST - 1.2, EAST - i * UNIT);
    pottedPalm(k, x, MID + s * (HALF - 0.9), 3.4, 0x8a5a34);
    b.collider(x - 0.4, x + 0.4, MID + s * (HALF - 0.9) - 0.4, MID + s * (HALF - 0.9) + 0.4, 0, 2.4, true);
  }
  for (const [i, p] of PLACES.entries()) {
    const south = i >= UNITS;
    restaurant(b, k, sheet, names[i], ppl, p, EAST - (i % UNITS + 0.5) * UNIT, south ? 1 : -1, i);
  }
  vinylRoom(b, k, sheet, vinyl, ppl);
  for (const [i, [x, z]] of [[-92, 660.4], [-93.1, 661], [-106, 663.6], [-117, 660.2], [-117.8, 659.4], [-131, 663.8], [-139, 661]].entries()) ppl.standing.push({ x, z, rot: i * 1.3, shirt: GUEST_SHIRTS[(i * 4) % GUEST_SHIRTS.length] });
  k.flush(g);
  buildPeople(g, 'sit', ppl.seated);
  buildPeople(g, 'stand', ppl.standing);
  gated(b, g, ROW.x0, ROW.x1 + 30, ROW.z0, ROW.z1, 4);
}
