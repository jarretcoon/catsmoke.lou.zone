// The two floors under the Luxor's galleries on the true-size map: the lobby behind the doors with the temple front, the seated pharaohs and the front desk; the
// casino in the temple, under a low ceiling; and over it, open to the tip of the pyramid, the attractions level: the great obelisk, the stepped temple lit
// blue, the box office and the food court. Metres from the middle of the pyramid's floor (src/gameplay/luxorAtrium.ts).
import * as THREE from 'three';
import { LUXOR_ATRIUM } from '../gameplay/luxorAtrium.ts';
import { CATALOGS } from '../shopCatalogs';
import { viewer, type WorldBuilder } from '../world/builder';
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

const sheet = new SignSheet([1024, 512]);
const EGYPT = '"Papyrus", "Trajan Pro", Georgia, serif';
const SIGN = {
  casino: sheet.text(512, 80, 'CASINO', '#ffd98a', '#241608', EGYPT),
  desk: sheet.text(512, 96, 'LUXOR', '#ffd98a', '#241608', EGYPT, 'HOTEL REGISTRATION'),
  up: sheet.text(384, 72, 'ATTRACTIONS LEVEL', '#ffffff', '#8a1420', 'Arial, sans-serif', 'FOOD COURT, SHOWS, EXHIBITIONS'),
  lifts: sheet.text(384, 72, 'INCLINATORS', '#ffd98a', '#241608', EGYPT, 'TO THE PYRAMID ROOMS'),
  gifts: sheet.text(384, 72, 'LUXOR GIFT SHOP', '#ffd98a', '#241608', EGYPT),
  beam: sheet.text(384, 72, 'SKY BEAM SOUVENIRS', '#0c1430', '#dfe8ff', 'Arial, sans-serif'),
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
export const block = (b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall = true): void => {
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
export function counter(b: WorldBuilder, k: Kit, ppl: PeopleLists, x: number, y: number, z: number, rot: number, w: number, sign: [number, number, number, number], back: number, spot: { catalog: string; label: string; hint: string; kind?: 'bar' | 'store' }, shirt: number, signs: SignSheet = sheet): void {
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
    signs.quad(k, sign, 0, 3.85, 0.62, Math.min(w, 5), (Math.min(w, 5) * sign[3]) / sign[2]);
    const p = k.world(-w / 5, 0, -0.8);
    ppl.standing.push({ x: p.x, y, z: p.z, rot, shirt, vest: 0x1a1a22 });
    const [a, c] = [k.world(-w / 2 + 0.8, 0, 1.1), k.world(w / 2 - 0.8, 0, 1.1)];
    fixtureSpot(b, { ...spot, x: a.x, y, z: a.z, ex: c.x, ez: c.z, radius: 2 });
    // the whole stall is solid
    const [p0, p1] = [k.world(-w / 2 - 0.6, 0, -2.05), k.world(w / 2 + 0.6, 0, 0.45)];
    b.collider(Math.min(p0.x, p1.x), Math.max(p0.x, p1.x), Math.min(p0.z, p1.z), Math.max(p0.z, p1.z), y, y + 4.2, true);
  });
}

/** The solids of a statue drawn by insideLuxorStatues.ts: a pharaoh (his height in metres, 9 as he is modelled), and a ram on his plinth. */
export function pharaohSolid(b: WorldBuilder, x: number, z: number, rot: number, h: number): void {
  const s = h / 9;
  const [ex, ez] = Math.abs(Math.sin(rot)) > 0.5 ? [2.95 * s, 2.15 * s] : [2.15 * s, 2.95 * s];
  block(b, x - ex, x + ex, z - ez, z + ez, 0, h * 0.95);
}
export function ramSolid(b: WorldBuilder, x: number, z: number, rot: number, y = 0): void {
  const along = Math.abs(Math.sin(rot)) > 0.5;
  block(b, x - (along ? 2.42 : 1.07), x + (along ? 2.42 : 1.07), z - (along ? 1.07 : 2.42), z + (along ? 1.07 : 2.42), y, y + 2.6);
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
    pharaohSolid(b, 55.4, s * 10.6, Math.PI / 2, 8.6);
    ramSolid(b, 62.5, s * 6.5, Math.PI / 2);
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

/** From this near the visitors have their full figure; farther off the light one. */
const NEAR = 26;

/**
 * The visitors, in groups of one corner of a floor, so that a group out of view is not drawn at all; and what stands on the attractions level (`deck`), which
 * nobody sees from under it.
 */
export function visitors(b: WorldBuilder, g: THREE.Group, ppl: PeopleLists, deck: THREE.Group): void {
  type Who = PeopleLists['standing'][number];
  const cells = new Map<string, { up: boolean; sit: Who[]; stand: Who[] }>();
  for (const pose of ['sit', 'stand'] as const) for (const p of pose === 'sit' ? ppl.seated : ppl.standing) {
    const up = (p.y ?? 0) >= D - 0.5;
    const key = `${up}|${Math.floor((p.x - OX) / 28)}|${Math.floor((p.z - OZ) / 28)}`;
    let c = cells.get(key);
    if (!c) cells.set(key, (c = { up, sit: [], stand: [] }));
    c[pose].push(p);
  }
  const groups = [...cells.values()].map(({ up, sit, stand }) => {
    const all = [...sit, ...stand];
    const [near, far] = [new THREE.Group(), new THREE.Group()];
    for (const [lod, to] of [[1, near], [2, far]] as const) {
      buildPeople(to, 'sit', sit, lod);
      buildPeople(to, 'stand', stand, lod);
      (up ? deck : g).add(to);
    }
    const mid = new THREE.Vector3(all.reduce((s, p) => s + p.x, 0) / all.length, up ? D : 0, all.reduce((s, p) => s + p.z, 0) / all.length);
    return { near, far, mid, r: NEAR + Math.max(...all.map((p) => Math.hypot(p.x - mid.x, p.z - mid.z))) };
  });
  b.every(() => {
    if (!g.visible) return;
    const c = viewer.cam;
    deck.visible = c.y > D - 0.3 || c.x > OX + EDGE;
    for (const p of groups) {
      p.near.visible = c.distanceToSquared(p.mid) < p.r * p.r;
      p.far.visible = !p.near.visible;
    }
  });
}
