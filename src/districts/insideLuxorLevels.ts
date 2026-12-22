// The two floors under the Luxor's galleries on the true-size map: the lobby behind the doors with the temple front, the seated pharaohs and the front desk; the
// casino in the temple, under a low ceiling; and over it, open to the tip of the pyramid, the attractions level: the great obelisk, the stepped temple lit
// blue, the box office and the food court. Metres from the middle of the pyramid's floor (src/gameplay/luxorAtrium.ts).
import * as THREE from 'three';
import { LUXOR_ATRIUM } from '../gameplay/luxorAtrium.ts';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from '../world/builder';
import { stairs } from '../world/buildings';
import { buildCasinoFloor } from '../world/casinos';
import { hieroglyphTexture } from '../world/grandTextures';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, kitSeat, vcMat } from '../world/interiorKit';
import type { PeopleLists } from '../world/interiorKit';
import { mat } from '../world/props';
import { makePaverTexture } from '../world/textures';
import { decor, looksUsable } from '../world/usable';
import { boxOfficeCatalog, deskCatalog, fixtureSpot, wallBarCatalog } from '../world/walkinFixtures';
import { SignSheet, pottedPalm } from '../world/walkinKit';

const { x: OX, z: OZ, deck: D, half: HALF } = LUXOR_ATRIUM;
/** The deck's edge over the lobby, which is also the temple front of the casino; the casino's other walls. */
const EDGE = 50;
const CASINO = { x0: -22, x1: EDGE - 0.6, z: 34 } as const;
const STONE = 0xd9c49c;
const STONE_DARK = 0xb39a72;
const GILT = 0xd4a640;
const BLUE = 0x3a6aff;

const sheet = new SignSheet([1024, 1024]);
const EGYPT = '"Papyrus", "Trajan Pro", Georgia, serif';
const SIGN = {
  casino: sheet.text(512, 80, 'CASINO', '#ffd98a', '#241608', EGYPT),
  desk: sheet.text(512, 96, 'LUXOR', '#ffd98a', '#241608', EGYPT, 'HOTEL REGISTRATION'),
  box: sheet.text(512, 80, 'BOX OFFICE', '#ffffff', '#101a3a', 'Arial, sans-serif', 'SHOWS AND EXHIBITIONS'),
  showroom: sheet.text(512, 96, 'ATRIUM SHOWROOM', '#dfe8ff', '#0c1430', EGYPT),
  shut: sheet.text(384, 96, 'DOORS CLOSED', '#ffd98a', '#241608', EGYPT, 'TICKETS AT THE BOX OFFICE BELOW'),
  titanic: sheet.text(512, 96, 'TITANIC', '#e8f2ff', '#04060c', 'Georgia, serif', 'THE ARTIFACT EXHIBITION'),
  up: sheet.text(384, 72, 'ATTRACTIONS LEVEL', '#ffffff', '#8a1420', 'Arial, sans-serif', 'FOOD COURT, SHOWS, EXHIBITIONS'),
  lifts: sheet.text(384, 72, 'INCLINATORS', '#ffd98a', '#241608', EGYPT, 'TO THE PYRAMID ROOMS'),
  food: sheet.text(384, 72, 'FOOD COURT', '#241608', '#ffd23a', 'Arial, sans-serif'),
  gifts: sheet.text(384, 72, 'LUXOR GIFT SHOP', '#ffd98a', '#241608', EGYPT),
  beam: sheet.text(384, 72, 'SKY BEAM SOUVENIRS', '#0c1430', '#dfe8ff', 'Arial, sans-serif'),
  cafe: sheet.text(384, 72, 'THE PYRAMID CAFÉ', '#ffffff', '#7a3a14', EGYPT),
  cantina: sheet.text(384, 72, 'HUSSONG’S CANTINA', '#ffffff', '#14603a', 'Georgia, serif'),
  johnny: sheet.text(384, 72, 'JOHNNY ROCKETS', '#ffffff', '#c8141e', 'Arial, sans-serif', 'THE ORIGINAL HAMBURGER'),
  nathans: sheet.text(384, 72, 'NATHAN’S FAMOUS', '#1a6a2a', '#ffe14a', 'Georgia, serif', 'FRANKFURTERS SINCE 1916'),
  bonanno: sheet.text(384, 72, 'BONANNO’S', '#ffffff', '#14502a', 'Georgia, serif', 'NEW YORK PIZZERIA'),
  subs: sheet.text(384, 72, 'L.A. SUBS', '#ffffff', '#1a4aa8', 'Arial, sans-serif'),
};

CATALOGS['lux-johnny'] ??= {
  title: 'Johnny Rockets',
  sub: 'Burgers, fries, shakes',
  greeting: 'Counter or booth? Counter, you say. Paws off the jukebox.',
  bye: 'Shake it easy',
  items: [
    { id: 'lux-jr-burger', cat: 'Grill', name: 'The Original', desc: 'Tips ×1.3 for 2 min.', price: 14, fx: { tip: 1.3, secs: 120, icon: '🍔' } },
    { id: 'lux-jr-fries', cat: 'Grill', name: 'American Fries', desc: 'Tips ×1.15 for 90 s.', price: 6, fx: { tip: 1.15, secs: 90, icon: '🍟' } },
    { id: 'lux-jr-shake', cat: 'Fountain', name: 'Vanilla Shake', desc: 'A little faster for 90 s.', price: 9, fx: { speed: 1.12, secs: 90, icon: '🥤' } },
  ],
};
CATALOGS['lux-nathans'] ??= {
  title: 'Nathan’s Famous',
  sub: 'Hot dogs and crinkle-cut fries',
  greeting: 'One with everything, for the gentleman in stripes?',
  bye: 'See you on the Fourth of July',
  items: [
    { id: 'lux-na-dog', cat: 'Hot dogs', name: 'Famous Hot Dog', desc: 'Tips ×1.25 for 2 min.', price: 9, fx: { tip: 1.25, secs: 120, icon: '🌭' } },
    { id: 'lux-na-fries', cat: 'Hot dogs', name: 'Crinkle-Cut Fries', desc: 'Tips ×1.15 for 90 s.', price: 6, fx: { tip: 1.15, secs: 90, icon: '🍟' } },
    { id: 'lux-na-lemonade', cat: 'Drinks', name: 'Lemonade', desc: 'A little faster for 60 s.', price: 5, fx: { speed: 1.1, secs: 60, icon: '🍋' } },
  ],
};
CATALOGS['lux-bonanno'] ??= {
  title: 'Bonanno’s New York Pizzeria',
  sub: 'By the slice, by the pie',
  greeting: 'Slice is hot. Mind the whiskers.',
  bye: 'Fold it, do not cut it',
  items: [
    { id: 'lux-bo-slice', cat: 'Pizza', name: 'Cheese Slice', desc: 'Tips ×1.25 for 2 min.', price: 9, fx: { tip: 1.25, secs: 120, icon: '🍕' } },
    { id: 'lux-bo-knots', cat: 'Pizza', name: 'Garlic Knots', desc: 'Nobody will pet him, but tips ×1.15 for 90 s.', price: 7, fx: { tip: 1.15, secs: 90, icon: '🧄' } },
    { id: 'lux-bo-soda', cat: 'Drinks', name: 'Fountain Soda', desc: 'A little faster for 60 s.', price: 4, fx: { speed: 1.1, secs: 60, icon: '🥤' } },
  ],
};
CATALOGS['lux-subs'] ??= {
  title: 'L.A. Subs',
  sub: 'Cold cuts, warm bread',
  greeting: 'Tuna? I had a feeling.',
  bye: 'Hold it with both paws',
  items: [
    { id: 'lux-la-tuna', cat: 'Subs', name: 'Tuna Sub', desc: 'His whole day is made. Tips ×1.35 for 2 min.', price: 13, fx: { tip: 1.35, secs: 120, icon: '🐟' } },
    { id: 'lux-la-turkey', cat: 'Subs', name: 'Turkey Sub', desc: 'Tips ×1.25 for 2 min.', price: 12, fx: { tip: 1.25, secs: 120, icon: '🥪' } },
    { id: 'lux-la-tea', cat: 'Drinks', name: 'Iced Tea', desc: 'A little faster for 60 s.', price: 4, fx: { speed: 1.1, secs: 60, icon: '🧊' } },
  ],
};

/** Solids, in metres from the middle. */
const block = (b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall = true): void => {
  b.collider(OX + x0, OX + x1, OZ + z0, OZ + z1, y0, y1, wall);
};

/** What the two floors are made of for his paws: the walls round them, the mass of the building beside the casino, and the deck. */
export function levels(b: WorldBuilder): void {
  const [out, top] = [HALF + 1, LUXOR_ATRIUM.first - 0.4];
  block(b, HALF, out, -out, -3.1, 0, top);
  block(b, HALF, out, 3.1, out, 0, top);
  block(b, HALF, out, -3.1, 3.1, 4.4, top);
  for (const s of [-1, 1]) block(b, -out, out, Math.min(s * HALF, s * out), Math.max(s * HALF, s * out), 0, top);
  block(b, -out, -HALF, -out, out, 0, top);
  // under the deck
  block(b, -HALF, CASINO.x0 - 0.1, -HALF, HALF, 0, D, false);
  block(b, CASINO.x1 - 0.1, EDGE + 0.05, -HALF, HALF, D - 0.7, D, false);
  for (const s of [-1, 1]) block(b, CASINO.x0 - 0.1, EDGE, Math.min(s * (CASINO.z + 0.1), s * HALF), Math.max(s * (CASINO.z + 0.1), s * HALF), 0, D, false);
  // the rail along the deck's edge, open where the stairs arrive
  for (const [z0, z1] of [[-HALF, -46], [-40, 40], [46, HALF]]) block(b, EDGE - 0.25, EDGE + 0.05, z0, z1, D, D + 1.1);

  // the stairs up from the lobby, either side of the temple front, and their landings
  const step = mat(0x8a7452, 0.85);
  for (const s of [-1, 1] as const) {
    // (they touch the deck's mass: in a gap between the two he would be inside both, and be thrown out at the far end of the deck)
    stairs(b, OX + 53.3, OZ + s * 23, s > 0 ? '+z' : '-z', 6.6, D, 17, step);
    const [z0, z1] = [Math.min(s * 40, s * 46), Math.max(s * 40, s * 46)];
    b.box(OX + 53.3, 0, OZ + s * 43, 6.6, D, 6, step);
    block(b, 56.6, 56.8, z0, z1, D, D + 1.1);
    block(b, 50, 56.8, s > 0 ? z1 : z0 - 0.2, s > 0 ? z1 + 0.2 : z0, D, D + 1.1);
    // the walls that go up with them
    for (let i = 0; i < 6; i++) {
      const [a, c] = [23 + (i * 17) / 6, 23 + ((i + 1) * 17) / 6];
      block(b, 56.6, 56.8, Math.min(s * a, s * c), Math.max(s * a, s * c), 0, ((i + 1) * D) / 6 + 0.9);
    }
  }
}

/** The casino itself: the common floor of every casino in the game, in the Luxor's colours, under the deck. */
export function casino(b: WorldBuilder): void {
  const { x0, x1, z } = CASINO;
  const at = (x: number, u: number, count: number, along: 'x' | 'z', facing: number): { x: number; z: number; count: number; along: 'x' | 'z'; facing: number } => ({ x: OX + x, z: OZ + u, count, along, facing });
  buildCasinoFloor(b, {
    id: 'luxor',
    casinoName: 'Luxor',
    minX: OX + x0,
    maxX: OX + x1,
    minZ: OZ - z,
    maxZ: OZ + z,
    height: D - 0.8,
    entrance: { side: 'east', at: OZ, width: 12 },
    extraEntrances: [{ side: 'east', at: OZ - 17, width: 4 }, { side: 'east', at: OZ + 17, width: 4 }],
    bare: ['east', 'west', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'tray',
      ceilingY: 5.2,
      trim: GILT,
      cove: 0xffb866,
      columnWrap: 0xc8ab78,
      wainscot: 0x6a4a2a,
      upperWall: 0xa8895c,
      seat: 0x7a2a1a,
      slotThemes: [4, 5, 6, 0, 1, 7],
      paths: [[OX + 20, OX + x1, OZ - 3, OZ + 3]],
      keepOut: [[OX - 6, OX + 10, OZ - 8, OZ + 8]],
      bar: false,
      fill: 0.9,
    },
    carpet: ['#3a1420', '#c9803a', '#2a3a8a'],
    wall: 0xb39669,
    ceiling: 0x3a2c1c,
    light: 0xffc98a,
    slots: { accent: '#e8c35a', topper: 0xffb030, rows: [
      at(30, -9, 8, 'x', 0), at(30, -10.2, 8, 'x', Math.PI), at(30, 9, 8, 'x', Math.PI), at(30, 10.2, 8, 'x', 0),
      at(-13, -5.5, 6, 'z', Math.PI / 2), at(-13, 5.5, 6, 'z', Math.PI / 2),
    ] },
    slotLabel: 'Luxor Pharaoh’s Fortune Slots',
    felt: 0x14305a,
    tables: [
      { game: 'roulette', x: OX + 14, z: OZ - 20, label: 'Luxor Roulette' },
      { game: 'blackjack', x: OX + 6, z: OZ - 20, label: 'Luxor Blackjack' },
      { game: 'blackjack', x: OX - 2, z: OZ - 20, label: 'Luxor Blackjack' },
      { game: 'craps', x: OX + 14, z: OZ + 20, label: 'Luxor Craps' },
      { game: 'blackjack', x: OX + 6, z: OZ + 20, label: 'Luxor Blackjack (Nile Pit)' },
      { game: 'roulette', x: OX - 2, z: OZ + 20, label: 'Luxor Roulette (Nile Pit)' },
    ],
    guard: { kick: [-23, OZ] }, // he walks Lou out to the drive
    pickups: [
      { x: OX + 20, z: OZ - 26, amount: 5, label: 'Luxor Blackjack Pack!' },
      { x: OX - 17, z: OZ, amount: 4, label: 'Behind the Sphinx Slots Pack' },
    ],
    tourists: [
      { pts: [[OX + 70, OZ], [OX + 24, OZ], [OX + 24, OZ - 14.5], [OX - 8, OZ - 14.5], [OX - 8, OZ + 14.5], [OX + 24, OZ + 14.5]], prop: 'camera' },
      { pts: [[OX + 67.2, OZ - 60], [OX + 67.2, OZ + 60]], prop: 'bag' },
      { pts: [[OX + 69, OZ + 50], [OX + 69, OZ - 50]], prop: 'camera' },
    ],
  });
}

/** A counter with somebody behind it, its name over it and a lit back wall: `rot` is the way it looks, `y` its floor. */
function counter(b: WorldBuilder, k: Kit, ppl: PeopleLists, x: number, y: number, z: number, rot: number, w: number, sign: [number, number, number, number], back: number, spot: { catalog: string; label: string; hint: string; kind?: 'bar' | 'store' }, shirt: number): void {
  k.at(OX + x, y, OZ + z, rot, () => {
    k.box(vcMat(0.8), STONE, 0, 2.1, -1.9, w + 1.2, 4.2, 0.3);
    k.box(vcMat(0.8), back, 0, 1.5, -1.7, w, 2.6, 0.1);
    k.box(glowMat(), 0xffe2b0, 0, 2.84, -1.6, w, 0.08, 0.1);
    for (const s of [-1, 1]) k.box(vcMat(0.8), STONE, s * (w / 2 + 0.35), 2.1, -0.7, 0.5, 4.2, 2.6);
    k.box(vcMat(0.8), STONE, 0, 3.85, -0.4, w + 1.2, 0.75, 2);
    k.box(vcMat(0.5), back, 0, 0.52, 0, w - 0.4, 1.04, 0.7);
    k.box(vcMat(0.25, 0.3), 0x2a2018, 0, 1.08, 0.02, w - 0.2, 0.07, 0.86);
    k.box(glowMat(), 0xffc070, 0, 0.08, 0.37, w - 0.5, 0.05, 0.03);
    // three lit pictures of what there is, on the back wall
    for (let i = 0; i < 3; i++) k.box(glowMat(), [0xffb45a, 0xfff0d0, 0xff7a4a][i], (i - 1) * (w / 3.2), 2.05, -1.62, w / 4, 0.8, 0.04);
    sheet.quad(k, sign, 0, 3.85, 0.62, Math.min(w, 5), (Math.min(w, 5) * sign[3]) / sign[2]);
    const p = k.world(-w / 5, 0, -0.8);
    ppl.standing.push({ x: p.x, y, z: p.z, rot, shirt, vest: 0x1a1a22 });
    const [a, c] = [k.world(-w / 2 + 0.8, 0, 1.1), k.world(w / 2 - 0.8, 0, 1.1)];
    fixtureSpot(b, { ...spot, x: a.x, y, z: a.z, ex: c.x, ez: c.z, radius: 2 });
    // the whole stall is solid
    const [p0, p1] = [k.world(-w / 2 - 0.6, 0, -2.05), k.world(w / 2 + 0.6, 0, 0.45)];
    b.collider(Math.min(p0.x, p1.x), Math.max(p0.x, p1.x), Math.min(p0.z, p1.z), Math.max(p0.z, p1.z), y, y + 4.2, true);
  });
}

/** A pharaoh on his throne, `h` metres high, looking along `rot`. */
function pharaoh(b: WorldBuilder, k: Kit, x: number, z: number, rot: number, h: number): void {
  const s = h / 9;
  k.at(OX + x, 0, OZ + z, rot, () => {
    const p = (m: number, u: number, y: number, v: number, w: number, hh: number, d: number, tilt = 0): void => k.box(vcMat(0.85), m, u * s, y * s, v * s, w * s, hh * s, d * s, 0, tilt);
    p(STONE_DARK, 0, 0.6, 0, 4, 1.2, 5.6);
    p(STONE, 0, 2.6, -1.4, 3.2, 2.8, 2.4); // the throne
    p(STONE, 0, 4.6, -2.3, 3, 4.4, 0.7);
    for (const u of [-0.62, 0.62]) {
      p(STONE, u, 3.6, 0.5, 0.95, 0.95, 2.6); // thighs
      p(STONE, u, 2.3, 1.7, 0.8, 2.4, 0.85); // shins
      p(STONE, u, 1.35, 2.15, 0.8, 0.3, 1.5); // feet
      p(STONE, u * 1.95, 5.4, -0.75, 0.62, 2.1, 0.7, -0.12); // upper arms
      p(STONE, u * 1.5, 4.25, 0.4, 0.55, 0.5, 2.1); // forearms on the knees
      p(0x3a5a9a, u * 1.15, 6.75, -0.35, 0.5, 1.5, 0.4); // the lappets of the headcloth
    }
    p(STONE, 0, 5.1, -0.95, 1.9, 2.5, 1.2);
    p(STONE, 0, 6.2, -0.95, 2.5, 0.7, 1.2); // shoulders
    k.add(new THREE.SphereGeometry(0.62 * s, 14, 10).scale(0.92, 1.15, 0.95), vcMat(0.8), STONE, 0, 7.45 * s, -0.6 * s);
    k.add(new THREE.SphereGeometry(0.95 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.12, 0.95, 0.8), vcMat(0.6), GILT, 0, 7.5 * s, -0.95 * s);
    p(GILT, 0, 6.7, -0.05, 0.24, 0.8, 0.24); // the beard
    p(GILT, 0, 8.25, -0.15, 0.2, 0.5, 0.3); // the cobra on the brow
    for (const u of [-0.24, 0.24]) p(0x1a1410, u, 7.55, -0.03, 0.22, 0.1, 0.06);
  });
  const [ex, ez] = Math.abs(Math.sin(rot)) > 0.5 ? [2.8 * s, 2 * s] : [2 * s, 2.8 * s];
  block(b, x - ex, x + ex, z - ez, z + ez, 0, h * 0.95);
}

/** A ram-headed sphinx lying on a plinth with a line of light round it. */
function ram(b: WorldBuilder, k: Kit, x: number, z: number, rot: number, y = 0): void {
  k.at(OX + x, y, OZ + z, rot, () => {
    k.box(vcMat(0.85), STONE_DARK, 0, 0.5, 0, 1.9, 1, 4.6);
    k.box(glowMat(), 0xfff0d0, 0, 1.02, 0, 1.96, 0.05, 4.66);
    k.add(new THREE.CapsuleGeometry(0.62, 2.1, 5, 12).rotateX(Math.PI / 2), vcMat(0.85), STONE, 0, 1.72, -0.5);
    for (const u of [-0.5, 0.5]) {
      k.box(vcMat(0.85), STONE, u, 1.2, 1.35, 0.42, 0.36, 1.9);
      k.add(new THREE.SphereGeometry(0.52, 10, 8), vcMat(0.85), STONE, u * 1.1, 1.5, -1.4);
      k.add(new THREE.TorusGeometry(0.27, 0.1, 7, 14, 4.6).rotateY(Math.PI / 2), vcMat(0.8), STONE_DARK, u * 0.86, 2.62, 1.05);
    }
    k.cyl(vcMat(0.85), STONE, 0, 2.15, 0.7, 0.42, 0.6, 1.1, 10, 0, 0.35);
    k.add(new THREE.SphereGeometry(0.4, 12, 9).scale(0.85, 0.95, 1.1), vcMat(0.85), STONE, 0, 2.68, 1.05);
    k.box(vcMat(0.85), STONE, 0, 2.52, 1.5, 0.42, 0.4, 0.65, 0, 0.18);
  });
  const along = Math.abs(Math.sin(rot)) > 0.5;
  block(b, x - (along ? 2.4 : 1), x + (along ? 2.4 : 1), z - (along ? 1 : 2.4), z + (along ? 1 : 2.4), y, y + 2.4);
}

/**
 * The open side of the way up, like the real one's: a stone wall below, over it a band of frosted panels lit red from behind between two steel rails, and a
 * black handrail; round the landing it goes on level. `s` is the side of the lobby.
 */
function climbSide(k: Kit, s: 1 | -1): void {
  const X = 56.92;
  /** A strip along the climb and the landing between two heights over the steps, `d` thick, its outer face at `x`. */
  const strip = (m: THREE.Material, color: number, lo: number, hi: number, x: number, d: number): void => {
    const line: [number, number][] = [[22.9, 0], [40, D], [46.2, D]];
    const at = (z: number, y: number): THREE.Vector2 => new THREE.Vector2(s * z, Math.max(0, y));
    const shape = new THREE.Shape([...line.map(([z, y]) => at(z, y + lo)), ...line.reverse().map(([z, y]) => at(z, y + hi))]);
    k.add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).rotateY(-Math.PI / 2), m, color, OX + x, 0, OZ);
  };
  const steel = vcMat(0.3, 0.8);
  const wall = new THREE.Shape([[22.9, 0], [46.2, 0], [46.2, D + 0.14], [40, D + 0.14], [22.9, 0.14]].map(([z, y]) => new THREE.Vector2(s * z, y)));
  k.add(new THREE.ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: false }).rotateY(-Math.PI / 2), vcMat(0.85), STONE, OX + X, 0, OZ);
  strip(steel, 0xb8bcc4, 0.14, 0.21, X + 0.04, 0.3);
  strip(glowMat(), 0x8a1a1e, 0.21, 0.32, X, 0.1);
  strip(glowMat(), 0xd8504a, 0.32, 0.72, X, 0.1);
  strip(glowMat(), 0x8a1a1e, 0.72, 0.83, X, 0.1);
  strip(steel, 0xb8bcc4, 0.83, 0.9, X + 0.04, 0.3);
  strip(vcMat(0.6), 0x101014, 0.96, 1.05, X + 0.02, 0.12);
  // the joints between the panels, with the posts that carry the handrail
  for (let i = 0; i <= 16; i++) {
    const z = 23 + i * 1.44;
    const y = Math.min(D, ((z - 22.9) / 17.1) * D);
    k.box(steel, 0x8a8e96, OX + X + 0.01, y + 0.58, OZ + s * z, 0.05, 0.82, 0.05);
  }
  // the end of the landing: the same band, level
  for (const [m, color, y, h, t] of [[steel, 0xb8bcc4, 0.17, 0.07, 0.3], [glowMat(), 0xd8504a, 0.52, 0.62, 0.1], [steel, 0xb8bcc4, 0.865, 0.07, 0.3], [vcMat(0.6), 0x101014, 1.0, 0.09, 0.12]] as const) k.box(m, color, OX + 53.4, D + y, OZ + s * 46.1, 6.9, h, t);
  // and a handrail on the temple's side
  const [from, to] = [new THREE.Vector3(OX + 50.35, 0.95, OZ + s * 23), new THREE.Vector3(OX + 50.35, D + 0.95, OZ + s * 40)];
  k.add(new THREE.CylinderGeometry(0.045, 0.045, from.distanceTo(to), 8).rotateX(Math.PI / 2), vcMat(0.3, 0.85), GILT, OX + 50.35, D / 2 + 0.95, OZ + s * 31.5, 0, -s * Math.atan2(D, 17));
}

/** The lobby, open to the galleries: the temple front of the casino, the statues before it, the front desk and two shops along the pyramid's foot. */
export function drawLobby(b: WorldBuilder, k: Kit, ppl: PeopleLists): void {
  const glyph = hieroglyphTexture().clone();
  glyph.needsUpdate = true;
  const carved = new THREE.MeshStandardMaterial({ map: glyph, roughness: 0.85, emissiveMap: glyph, emissive: 0xffb870, emissiveIntensity: 0.12 });
  /** A carved wall facing `rot`, its picture 5 m wide and 3.5 m high. */
  const wall = (x: number, z: number, rot: number, w: number, y0: number, y1: number): void => {
    const g = new THREE.PlaneGeometry(w, y1 - y0);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 5, (uv.getY(i) * (y1 - y0)) / 3.5);
    k.add(g, carved, 0xffffff, OX + x, (y0 + y1) / 2, OZ + z, rot);
  };
  const top = LUXOR_ATRIUM.first - 0.4;
  // the walls at the pyramid's foot, with the way in from the drive
  for (const s of [-1, 1]) {
    wall(HALF, s * ((HALF + 3.1) / 2), -Math.PI / 2, HALF - 3.1, 0, top);
    wall((EDGE + HALF) / 2, s * HALF, s > 0 ? Math.PI : 0, HALF - EDGE, 0, top);
  }
  wall(HALF, 0, -Math.PI / 2, 6.2, 4.4, top);
  // the temple front: carved stone with three doorways, a rolled cornice, a line of blue light and columns like bundles of papyrus
  for (const [z0, z1] of [[-HALF, -46.1], [-39.9, -19], [-15, -6], [6, 15], [19, 39.9], [46.1, HALF]]) wall(EDGE + 0.02, (z0 + z1) / 2, Math.PI / 2, z1 - z0, 0, D);
  for (const [z, w] of [[-17, 4], [0, 12], [17, 4]]) wall(EDGE + 0.02, z, Math.PI / 2, w, 4.2, D);
  for (const s of [-1, 1]) wall(EDGE + 0.02, s * 43, Math.PI / 2, 6.2, 0, D);
  for (const [a, c] of [[-HALF, -46], [-40, 40], [46, HALF]]) {
    const [mid, len] = [(a + c) / 2, c - a];
    k.box(vcMat(0.8), STONE, OX + EDGE + 0.35, D - 0.45, OZ + mid, 0.9, 0.7, len);
    k.box(glowMat(), BLUE, OX + EDGE + 0.5, D - 0.86, OZ + mid, 0.5, 0.06, len);
    k.box(vcMat(0.8), STONE, OX + EDGE - 0.1, D + 0.5, OZ + mid, 0.3, 1.0, len);
    k.box(vcMat(0.3, 0.8), GILT, OX + EDGE - 0.1, D + 1.05, OZ + mid, 0.36, 0.08, len);
  }
  for (const z of [-20.5, -13.5, -7.6, 7.6, 13.5, 20.5]) {
    const x = EDGE + 1.7;
    k.cyl(vcMat(0.85), STONE_DARK, OX + x, 0.15, OZ + z, 1.0, 1.05, 0.3, 16);
    k.cyl(vcMat(0.85), STONE, OX + x, 2.6, OZ + z, 0.62, 0.78, 4.7, 14);
    for (const [y, c] of [[1.0, 0x2a4f9e], [3.9, 0x9a3a22], [4.25, 0x2a4f9e]]) k.cyl(vcMat(0.7), c, OX + x, y, OZ + z, 0.8 - y * 0.035, 0.8 - y * 0.035, 0.24, 14);
    k.cyl(vcMat(0.8), 0xc9a86a, OX + x, 5.4, OZ + z, 1.05, 0.62, 1.1, 14);
    k.box(vcMat(0.8), STONE, OX + x, 6.05, OZ + z, 1.5, 0.3, 1.5);
    block(b, x - 0.75, x + 0.75, z - 0.75, z + 0.75, 0, D - 0.4);
  }
  sheet.quad(k, SIGN.casino, OX + EDGE + 0.09, 5.35, OZ, 7, 1.1, Math.PI / 2);
  for (const s of [-1, 1] as const) {
    pharaoh(b, k, 55.4, s * 10.6, Math.PI / 2, 8.6);
    ram(b, k, 62.5, s * 6.5, Math.PI / 2);
    // palms in stone troughs down the middle of the lobby
    for (const z of [17, 27, 37]) {
      pottedPalm(k, OX + 61.5, OZ + s * z, 5.2 + (z % 3), STONE_DARK);
      block(b, 61, 62, s * z - 0.5, s * z + 0.5, 0, 3);
    }
    climbSide(k, s);
    sheet.quad(k, SIGN.up, OX + 56.9, 4.4, OZ + s * 41, 4.6, 0.86, Math.PI / 2);
    sheet.quad(k, SIGN.lifts, OX + HALF - 0.08, 4.6, OZ + s * 66, 4.6, 0.86, -Math.PI / 2);
  }
  // the front desk: a long counter along the pyramid's foot, carved stone behind it
  for (const [i, z] of [-19, -28, -37].entries()) counter(b, k, ppl, 73.8, 0, z, -Math.PI / 2, 8, SIGN.desk, 0x5a3a1c, { catalog: deskCatalog('Luxor'), label: `Luxor Registration ${i + 1}`, hint: 'a map, mints, a Do Not Disturb sign' }, 0xf4f4f0);
  counter(b, k, ppl, 73.8, 0, 19, -Math.PI / 2, 8, SIGN.gifts, 0x4a2a14, { catalog: 'lux-gifts', label: 'Luxor Gift Shop', hint: 'pyramids, ankhs, a mummy cat' }, 0x2a4f9e);
  counter(b, k, ppl, 73.8, 0, 30, -Math.PI / 2, 8, SIGN.beam, 0x14204a, { catalog: 'lux-beam', label: 'Sky Beam Souvenirs', hint: 'pocket beams and plush moths' }, 0x1a1a22);
  // benches between the palms
  for (const s of [-1, 1]) for (const z of [22, 32]) {
    k.at(OX + 61.5, 0, OZ + s * z, Math.PI / 2, () => {
      k.box(vcMat(0.8), STONE_DARK, 0, 0.22, 0, 3, 0.44, 0.9);
      k.box(vcMat(0.8), 0x7a2a1a, 0, 0.48, 0, 2.9, 0.08, 0.8);
    });
    block(b, 61.05, 61.95, s * z - 1.5, s * z + 1.5, 0, 0.45, false);
    for (const u of [-0.8, 0.8]) b.seat({ kind: 'bench', x: OX + 61.5, y: 0, z: OZ + s * z + u, h: 0.5, yaw: Math.PI / 2, furniture: true, reach: 1.7 });
  }
  // guests with their bags, waiting at the desk
  for (const [i, z] of [-18, -21, -27.5, -36, -38.5].entries()) ppl.standing.push({ x: OX + 71.6 - (i % 2) * 0.5, z: OZ + z, rot: Math.PI / 2, shirt: GUEST_SHIRTS[i * 2] });
  for (const [x, z, r] of [[66, -48, 0.4], [66.9, -47.4, -2.4], [65, 44, 1.9], [59.5, 3.4, -1.2], [60, -3.8, -1.7]]) ppl.standing.push({ x: OX + x, z: OZ + z, rot: r, shirt: GUEST_SHIRTS[Math.abs(Math.round(z)) % GUEST_SHIRTS.length] });
}

/** The attractions level: a dark plaza under the galleries with the obelisk, the stepped temple, a small skyline, the box office and the food court. */
export function drawDeck(b: WorldBuilder, k: Kit, ppl: PeopleLists): void {
  const tiles = makePaverTexture('#4a3f36', '#2e2724');
  const floor = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.55 });
  const plane = new THREE.PlaneGeometry(EDGE + HALF, HALF * 2).rotateX(-Math.PI / 2);
  const uv = plane.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (EDGE + HALF)) / 3, (uv.getY(i) * HALF * 2) / 3);
  k.add(plane, floor, 0xffffff, OX + (EDGE - HALF) / 2, D + 0.02, OZ);
  // the walls under the lowest gallery
  for (const [x, z, r, w] of [[-HALF, 0, Math.PI / 2, HALF * 2], [(EDGE - HALF) / 2, -HALF, 0, EDGE + HALF], [(EDGE - HALF) / 2, HALF, Math.PI, EDGE + HALF]]) k.quad(vcMat(0.9), 0x6a5638, OX + x, D + 1.3, OZ + z, w, 2.6, r);

  k.at(OX, D, OZ, 0, () => {
    // ---- the obelisk
    k.box(vcMat(0.85), STONE_DARK, 8, 0.6, 0, 6, 1.2, 6);
    k.box(glowMat(), 0xffe2b0, 8, 1.24, 0, 6.1, 0.06, 6.1);
    k.add(new THREE.CylinderGeometry(1.35 * Math.SQRT2, 1.9 * Math.SQRT2, 19, 4, 1).rotateY(Math.PI / 4), vcMat(0.85), STONE, 8, 10.7, 0);
    k.add(new THREE.ConeGeometry(1.35 * Math.SQRT2, 2.6, 4).rotateY(Math.PI / 4), vcMat(0.35, 0.7), GILT, 8, 21.5, 0);
    for (let i = 0; i < 9; i++) for (const r of [0, 1, 2, 3]) {
      k.at(8, 3 + i * 1.8, 0, (r * Math.PI) / 2, () => {
        const out = 1.9 - (1.8 + i * 1.8) * 0.029 + 0.02;
        k.box(vcMat(0.8), STONE_DARK, 0, 0, out, 1.1, 0.1, 0.05, 0, -0.03);
        k.box(vcMat(0.8), STONE_DARK, ((i % 3) - 1) * 0.35, 0.7, out - 0.02, 0.24 + (i % 2) * 0.3, 0.7, 0.05, 0, -0.03);
      });
    }
    // ---- the stepped temple: four stages, blue light under every edge, a stair up the middle
    for (let i = 0; i < 4; i++) {
      const [x0, x1, hz, y] = [-69 + i * 1.5, -40 - i * 5, 25 - i * 4.5, i * 2.4];
      k.box(vcMat(0.88), i % 2 ? 0x9a8a72 : 0x8a7a64, (x0 + x1) / 2, y + 1.2, 0, x1 - x0, 2.4, hz * 2);
      k.box(vcMat(0.85), 0xb8a888, (x0 + x1) / 2, y + 2.28, 0, x1 - x0 + 0.5, 0.26, hz * 2 + 0.5);
      k.box(glowMat(), BLUE, (x0 + x1) / 2, y + 2.1, 0, x1 - x0 + 0.34, 0.07, hz * 2 + 0.34);
      for (let z = -hz + 2; z < hz - 1; z += 4.2) if (Math.abs(z) > 4.4) k.box(glowMat(), 0x8fb0ff, x1 + 0.05, y + 0.7, z, 0.06, 0.8, 0.5);
    }
    k.box(vcMat(0.88), 0xa89878, -61.5, 9.6 + 1.9, 0, 7, 3.8, 13);
    k.box(vcMat(0.85), 0xc8b898, -61.5, 9.6 + 3.9, 0, 7.8, 0.4, 13.8);
    k.box(glowMat(), BLUE, -61.5, 9.6 + 3.62, 0, 7.5, 0.08, 13.5);
    // its doors are shut and say so: bronze leaves with their bars across, a notice on each pair and a rope before them
    for (const z of [-4.2, 0, 4.2]) {
      k.box(vcMat(0.8), STONE, -57.94, 9.6 + 1.42, z, 0.12, 2.84, 2.7);
      for (const u of [-1, 1]) {
        k.box(vcMat(0.45, 0.6), 0x8a5a2a, -57.86, 9.6 + 1.3, z + u * 0.59, 0.1, 2.6, 1.14);
        for (const y of [0.62, 1.95]) k.box(vcMat(0.5, 0.6), 0x6a421c, -57.8, 9.6 + y, z + u * 0.59, 0.03, 0.95, 0.84);
        k.cyl(vcMat(0.25, 0.9), GILT, -57.74, 9.6 + 1.25, z + u * 0.16, 0.025, 0.025, 0.7, 8);
      }
      k.box(vcMat(0.25, 0.9), GILT, -57.7, 9.6 + 1.25, z, 0.05, 0.09, 1.1);
      sheet.quad(k, SIGN.shut, -57.68, 9.6 + 1.78, z, 1.9, 0.48, Math.PI / 2);
    }
    for (let z = -6; z <= 6; z += 2) {
      k.cyl(vcMat(0.3, 0.85), GILT, -57.1, 9.6 + 0.02, z, 0.16, 0.18, 0.04, 14);
      k.cyl(vcMat(0.3, 0.85), GILT, -57.1, 9.6 + 0.48, z, 0.03, 0.03, 0.94, 8);
      if (z < 6) for (let i = 0; i < 6; i++) {
        const sag = (t: number): number => 0.86 - Math.sin(t * Math.PI) * 0.2;
        const [y0, y1] = [sag(i / 6), sag((i + 1) / 6)];
        k.box(vcMat(0.8), 0x8a1420, -57.1, 9.6 + (y0 + y1) / 2, z + ((i + 0.5) * 2) / 6, 0.05, 0.05, 0.36, 0, Math.atan2(y0 - y1, 1 / 3));
      }
    }
    block(b, -57.2, -57, -6.1, 6.1, D + 9.6, D + 10.6);
    sheet.quad(k, SIGN.showroom, -57.9, 9.6 + 3.15, 0, 6, 1.12, Math.PI / 2);
    // ---- a small skyline along the north wall, and the black front of the Titanic hall at its west end
    const towers: ReadonlyArray<readonly [x: number, w: number, h: number, color: number, lit: number]> = [
      [-24, 9, 8, 0x8a4a34, 0xffd28a], [-14.5, 8, 14, 0xb8a078, 0xffe2a8], [-6, 7, 9.5, 0x6a4a5a, 0xffc070], [1.5, 7, 17, 0xc2ae88, 0xffe2a8], [9, 7, 8, 0x9a5a3a, 0xffd28a], [17, 8, 12, 0x7a6a5a, 0xffe2a8], [26, 9, 7.5, 0x8a3a30, 0xffc070],
    ];
    for (const [x, w, h, color, lit] of towers) {
      k.box(vcMat(0.88), color, x, h / 2, -68.5, w, h, 9);
      k.box(vcMat(0.8), STONE, x, h + 0.2, -68.5, w + 0.5, 0.4, 9.5);
      k.box(vcMat(0.8), STONE, x, 3.6, -64, w + 0.1, 0.24, 0.4);
      for (let y = 4.4; y < h - 1; y += 2.3) for (let u = -w / 2 + 1.1; u < w / 2 - 0.6; u += 1.65) {
        k.box((Math.round(x + u * 3 + y) & 3) === 0 ? vcMat(0.5) : glowMat(), (Math.round(x + u * 3 + y) & 3) === 0 ? 0x201a18 : lit, x + u, y + 0.6, -63.97, 0.8, 1.3, 0.05);
      }
      if (h > 13) for (const [i, s] of [0.75, 0.5, 0.25].entries()) k.box(vcMat(0.85), STONE, x, h + 0.9 + i * 1.3, -68.5, w * s, 1.4, 9 * s);
      block(b, x - w / 2, x + w / 2, -73, -64, D, D + h);
    }
    k.box(vcMat(0.6), 0x08090c, -40, 4, -66.5, 18, 8, 13);
    sheet.quad(k, SIGN.titanic, -40, 6, -59.95, 13, 2.44);
    k.box(glowMat(), 0x9fc4ff, -40, 4.5, -59.95, 16, 0.07, 0.06);
    // the ship itself, painted in light on the black front
    k.add(new THREE.BoxGeometry(11, 0.7, 0.04), glowMat(), 0x24344a, -40, 2.7, -59.96);
    k.add(new THREE.BoxGeometry(8, 0.35, 0.05), glowMat(), 0xd8e4f4, -40, 3.2, -59.96);
    for (const u of [-2.4, -0.8, 0.8, 2.4]) k.box(glowMat(), 0xe8a24a, -40 + u, 3.75, -59.96, 0.36, 0.75, 0.05);
    for (let u = -5; u <= 5; u += 0.5) k.box(glowMat(), 0xffe6a8, -40 + u, 2.76, -59.93, 0.16, 0.12, 0.03);
    block(b, -49, -31, -73, -60, D, D + 8);
    // ---- the food court: a round tiled court with a tent in the middle, yellow parasols and tables
    const [cx, cz] = [14, 42];
    k.add(new THREE.CircleGeometry(15.5, 40).rotateX(-Math.PI / 2), vcMat(0.6), 0xb8a68c, cx, 0.035, cz);
    k.add(new THREE.RingGeometry(14.6, 15.5, 40).rotateX(-Math.PI / 2), vcMat(0.6), 0x8a2a1e, cx, 0.045, cz);
    k.add(new THREE.RingGeometry(4.6, 5.1, 32).rotateX(-Math.PI / 2), vcMat(0.6), 0x8a2a1e, cx, 0.045, cz);
    k.cyl(vcMat(0.4, 0.6), GILT, cx, 2.6, cz, 0.12, 0.16, 5.2, 10);
    k.add(new THREE.ConeGeometry(4.4, 2.1, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xffb84a, emissive: 0xff9a2a, emissiveIntensity: 0.45, roughness: 0.8, side: THREE.DoubleSide }), 0xffffff, cx, 4.6, cz);
    k.box(vcMat(0.6), 0x7a3a1a, cx, 0.5, cz, 1.6, 1, 1.6);
    block(b, cx - 0.8, cx + 0.8, cz - 0.8, cz + 0.8, D, D + 5);
  });
  // ---- the garden across from it: palms in round beds, and the avenue of rams that leads to the obelisk
  for (const [x, z] of [[2, -47], [14, -52], [26, -47], [31, -35], [-3, -35], [-20, 34], [-20, -34], [34, 14], [34, -14]] as const) {
    k.at(OX + x, D, OZ + z, 0, () => {
      k.cyl(vcMat(0.85), STONE_DARK, 0, 0.3, 0, 2, 2.1, 0.6, 20);
      k.cyl(glowMat(), 0xffd9a0, 0, 0.62, 0, 2.03, 2.03, 0.04, 20);
      k.cyl(vcMat(0.95), 0x2c4a24, 0, 0.63, 0, 1.8, 1.9, 0.08, 18);
      for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(0.42, 7, 5), vcMat(0.95), i % 2 ? 0x3a6a30 : 0x2f5a2a, Math.cos(i * 0.9) * 1.25, 0.8, Math.sin(i * 0.9) * 1.25);
      pottedPalm(k, 0, 0, 5 + ((x + 40) % 3) * 0.6, STONE_DARK);
    });
    block(b, x - 1.9, x + 1.9, z - 1.9, z + 1.9, D, D + 0.85);
  }
  for (const s of [-1, 1]) for (const x of [18, 25, 32]) ram(b, k, x, s * 5.5, s > 0 ? Math.PI : 0, D);
  for (const [x, z] of [[8, -40], [20, -40]] as const) {
    k.at(OX + x, D, OZ + z, 0, () => {
      k.box(vcMat(0.8), STONE_DARK, 0, 0.22, 0, 3, 0.44, 0.9);
      k.box(vcMat(0.8), 0x7a2a1a, 0, 0.48, 0, 2.9, 0.08, 0.8);
    });
    block(b, x - 1.5, x + 1.5, z - 0.45, z + 0.45, D, D + 0.45, false);
    for (const u of [-0.8, 0.8]) b.seat({ kind: 'bench', x: OX + x + u, y: D, z: OZ + z, h: 0.5, yaw: 0, furniture: true, reach: 1.7 });
  }
  const [cx, cz] = [14, 42];
  for (let i = 0; i < 14; i++) {
    const inner = i < 5;
    const a = inner ? (i / 5) * Math.PI * 2 + 0.3 : ((i - 5) / 9) * Math.PI * 2;
    const [x, z] = [cx + Math.cos(a) * (inner ? 6.6 : 11.6), cz + Math.sin(a) * (inner ? 6.6 : 11.6)];
    k.at(OX + x, D, OZ + z, a, () => {
      k.cyl(vcMat(0.4), 0xefe6d4, 0, 0.74, 0, 0.55, 0.55, 0.05, 18);
      k.cyl(vcMat(0.4, 0.6), 0x6a6a70, 0, 0.36, 0, 0.05, 0.22, 0.72, 10);
      if (!inner) {
        k.cyl(vcMat(0.4, 0.6), 0xd8d8dc, 0, 1.6, 0, 0.03, 0.03, 1.7, 6);
        k.add(new THREE.ConeGeometry(1.35, 0.55, 8, 1), vcMat(0.7), 0xf2c21e, 0, 2.55, 0);
        k.box(glowMat(), 0xffe6a8, 0, 2.3, 0, 0.16, 0.1, 0.16);
      }
      for (let c = 0; c < 4; c++) {
        const ca = (c * Math.PI) / 2 + Math.PI / 4;
        const [ux, uz] = [Math.sin(ca) * 0.98, Math.cos(ca) * 0.98];
        k.at(ux, 0, uz, ca + Math.PI, () => {
          k.box(vcMat(0.5), 0xd0561e, 0, 0.45, 0, 0.42, 0.05, 0.42);
          k.box(vcMat(0.5), 0xd0561e, 0, 0.74, -0.2, 0.42, 0.5, 0.05);
          for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) k.cyl(vcMat(0.4, 0.6), 0x6a6a70, lx, 0.22, lz, 0.015, 0.015, 0.44, 5);
          if ((i * 5 + c * 3) % 4 === 1) {
            const p = k.world(0, 0, 0.02);
            ppl.seated.push({ x: p.x, y: D - 0.02, z: p.z, rot: k.worldRot(0), shirt: GUEST_SHIRTS[(i + c * 4) % GUEST_SHIRTS.length] });
          } else kitSeat(k, 'chair', 0, 0, 0.48, 0);
        });
      }
    });
    block(b, x - 0.4, x + 0.4, z - 0.4, z + 0.4, D, D + 0.76, true);
  }
  // the stalls: six along the south wall, the box office at the temple's foot
  const stall = (x: number, z: number, rot: number, w: number, sign: [number, number, number, number], back: number, spot: Parameters<typeof counter>[10], shirt: number): void => counter(b, k, ppl, x, D, z, rot, w, sign, back, spot, shirt);
  stall(-26, 71.5, Math.PI, 7, SIGN.cafe, 0x6a3214, { catalog: 'lux-cafe', label: 'The Pyramid Café', hint: 'eggs, coffee, triangular pie' }, 0xf4f4f0);
  stall(-15, 71.5, Math.PI, 7, SIGN.cantina, 0x14402a, { catalog: 'mp-hussongs', label: 'Hussong’s Cantina', hint: 'margaritas, street tacos' }, 0xffffff);
  stall(-1, 71.5, Math.PI, 7, SIGN.johnny, 0x8a1018, { catalog: 'lux-johnny', label: 'Johnny Rockets', hint: 'burgers, fries, a vanilla shake' }, 0xffffff);
  stall(9, 71.5, Math.PI, 7, SIGN.nathans, 0x1a5a26, { catalog: 'lux-nathans', label: 'Nathan’s Famous', hint: 'hot dogs, crinkle-cut fries, lemonade' }, 0xffe14a);
  stall(19, 71.5, Math.PI, 7, SIGN.bonanno, 0x7a1a14, { catalog: 'lux-bonanno', label: 'Bonanno’s Pizzeria', hint: 'a slice, garlic knots' }, 0xffffff);
  stall(29, 71.5, Math.PI, 7, SIGN.subs, 0x143a7a, { catalog: 'lux-subs', label: 'L.A. Subs', hint: 'tuna, turkey, iced tea' }, 0x1a4aa8);
  const box = boxOfficeCatalog('luxor-box-office', 'Luxor Box Office', 'Shows and exhibitions under the pyramid', ['Carrot Top Ticket', 'Front row, prop trunk side. Collectible.', 65], [
    { id: 'luxor-box-titanic', cat: 'Tickets', name: 'Titanic Exhibition Ticket', desc: 'Boarding pass included. Collectible.', price: 36, fx: { collect: true, degen: [5, 'Third Class, First Cat'] } },
  ]);
  for (const s of [-1, 1]) stall(-37.4, s * 14, Math.PI / 2, 9, SIGN.box, 0x14204a, { catalog: box, label: `Luxor Box Office ${s > 0 ? 'South' : 'North'}`, hint: 'Carrot Top, the Titanic exhibition' }, 0x101a3a);
  sheet.quad(k, SIGN.food, OX + EDGE - 0.3, D + 0.55, OZ + 30, 4, 0.75, -Math.PI / 2);
  decor('door', OX - 56.4, OZ, 'the closed doors of the showroom at the top of the temple stairs: the shows sell their tickets at the box office');
  decor('door', OX - 40, OZ - 58.4, 'the black front of the Titanic hall: a lit picture of the ship on a closed wall; tickets are sold at the box office');

  // people under the galleries
  for (const [x, z, r] of [[14, -6, -0.7], [13, -5.2, 2.4], [2, 5, 1.2], [-22, 8, -1.6], [-23, 9.2, -1.4], [-31, -13, -1.57], [-31.4, -15.5, -1.57], [-31, 14, -1.57], [-36, -56, Math.PI], [-42, -55.6, Math.PI], [-38.8, -56.6, 3], [0, 67.2, 0], [1.2, 67, 0.1], [9, 67.3, 0], [20, 67.2, 0], [47.8, -20, 1.57], [47.8, -21.2, 1.5], [47.9, 12, 1.57], [30, -40, 0.5], [31, -39, -2.6], [-10, 60, 0.3]]) {
    ppl.standing.push({ x: OX + x, y: D, z: OZ + z, rot: r, shirt: GUEST_SHIRTS[Math.abs(Math.round(x * 3 + z)) % GUEST_SHIRTS.length] });
  }
}

/** The stepped temple is a climb: its stages are solid and the stair goes all the way to the shrine. */
export function temple(b: WorldBuilder): void {
  for (let i = 0; i < 4; i++) block(b, -69 + i * 1.5, -40 - i * 5, -(25 - i * 4.5), 25 - i * 4.5, D + i * 2.4, D + (i + 1) * 2.4, false);
  block(b, -65, -58, -6.5, 6.5, D + 9.6, D + 13.5);
  const stone = mat(0xa8987c, 0.88);
  for (let i = 0; i < 4; i++) stairs(b, OX - 35.8 - i * 5, OZ, '-x', 7, 2.4, 4.2, stone, D + i * 2.4);
  looksUsable('escalator', OX - 35, OZ, { to: [OX - 56.6, OZ], y: D, toY: D + 9.6 });
  b.pickup(OX - 56.6, D + 10.1, OZ + 4, 6, 'Top of the Temple Pack', true);
  b.pickup(OX + 11.9, D + 0.45, OZ - 2, 3, 'Obelisk Offering Pack', true);
}

/** The pyramid bar in the middle of the casino, under a hanging pyramid of glass. */
export function bar(b: WorldBuilder, k: Kit, ppl: PeopleLists): void {
  const [x, z] = [2, 0];
  k.at(OX + x, 0, OZ + z, 0, () => {
    for (let i = 0; i < 4; i++) k.at(0, 0, 0, (i * Math.PI) / 2, () => {
      k.box(vcMat(0.5), 0x1a1a26, 0, 0.53, 4, 8.6, 1.06, 0.6);
      k.box(vcMat(0.2, 0.3), 0x2a2018, 0, 1.1, 4.05, 9, 0.07, 0.95);
      k.box(glowMat(), 0xffb040, 0, 0.1, 4.32, 8.4, 0.05, 0.03);
      for (let u = -3.2; u <= 3.2; u += 1.28) {
        k.cyl(vcMat(0.3, 0.8), 0x8a8e96, u, 0.4, 5.1, 0.035, 0.05, 0.8, 8);
        k.cyl(vcMat(0.6), 0x7a2a1a, u, 0.82, 5.1, 0.22, 0.2, 0.1, 12);
        if ((Math.round(u * 10) + i * 7) % 5 === 0) {
          const p = k.world(u, 0.15, 5.05);
          ppl.seated.push({ x: p.x, y: 0.15, z: p.z, rot: k.worldRot(Math.PI), shirt: GUEST_SHIRTS[(i * 3 + Math.round(u + 4)) % GUEST_SHIRTS.length] });
        } else kitSeat(k, 'stool', u, 5.1, 0.87, [u, 4]);
      }
      const p = k.world(1.2, 0, 2.6);
      ppl.standing.push({ x: p.x, z: p.z, rot: k.worldRot(0), shirt: 0x101010, vest: 0x8a5a1a });
    });
    // the bottles stand in a stepped pyramid in the middle
    for (let i = 0; i < 4; i++) {
      k.box(vcMat(0.4), 0x3a2614, 0, 0.45 + i * 0.5, 0, 3.4 - i * 0.8, 0.5, 3.4 - i * 0.8);
      k.box(glowMat(), 0xffc060, 0, 0.71 + i * 0.5, 0, 3.44 - i * 0.8, 0.03, 3.44 - i * 0.8);
      const e = 1.55 - i * 0.4;
      for (let u = -e; u <= e; u += 0.22) for (const s of [-1, 1]) {
        const c = [0x3aa85a, 0xc8783a, 0xe8d8a8, 0x6ab8e8, 0xc8203a][Math.abs(Math.round(u * 9 + i + s)) % 5];
        k.cyl(glowMat(), c, u, 0.86 + i * 0.5, s * e, 0.03, 0.045, 0.28, 6);
        k.cyl(glowMat(), c, s * e, 0.86 + i * 0.5, u, 0.03, 0.045, 0.28, 6);
      }
    }
  });
  block(b, x - 4.4, x + 4.4, z - 4.4, z + 4.4, 0, 1.12);
  b.shopSpots.push({ kind: 'bar', catalog: wallBarCatalog('Luxor'), position: new THREE.Vector3(OX + x + 5.4, 0, OZ - 3.6), end: new THREE.Vector3(OX + x + 5.4, 0, OZ + 3.6), radius: 2.2, label: 'Luxor Pyramid Bar', hint: 'a draft, a whiskey, a yard drink' });
}

/** Everything that is only drawn, and the people. */
export function flushLevels(g: THREE.Group, k: Kit, ppl: PeopleLists): void {
  k.flush(g);
  buildPeople(g, 'sit', ppl.seated);
  buildPeople(g, 'stand', ppl.standing);
}
