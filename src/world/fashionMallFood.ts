import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, type Kit, glowMat, vcMat, type PeopleLists } from './interiorKit';
import { prng, type Px } from './themedKit';
import { looksUsable } from './usable';
import { SignSheet, lightPool } from './walkinKit';
import './fashionFoodCatalogs';

/*
 * The Fashion Show food-court island (north-a15): six more counters the mall's directory lists (Habit Burger, Popeyes, Wok To Walk,
 * Suki Hana, Yogurtland, Zoi's Mediterranean), built as one block in the open south half of the concourse, three counters back to back
 * on each face, a roof slab over the kitchens, and tables and people on both sides. Every counter answers F with its own menu
 * (fashionFoodCatalogs.ts). The directory puts them on Level 3; the game's mall is one floor, so they stand here, beside the real food
 * court's six counters (fashionShowMall.ts) which keep the north wall.
 * The block's collider and F spots go up with the mall's shell (foodIsland); its dressing is added to the mall's own lazily built interior (dress), so it costs
 * no extra draw calls of its own beyond one sign sheet.
 */

const HALF_PI = Math.PI / 2;
// the mall's inner faces and gate, as fashionShowMall.ts has them (shell centre-lines x −103.4…−50.6, z −474.7…−420.6, walls 0.6 in)
const IX0 = -102.8;
const IZ0 = -474.1;
const CW = 4.4; // a counter's width, as the north wall's food counters
const X0 = IX0 + 6.4; // the island's west edge: lines up with the north food court
const ZC = -437; // the island's centre line (the shared back wall)
const DEPTH = 2.05; // from the centre line to the glass
const SPOT = 3.4; // the F spot stands this far from the centre line, as the north counters' do (2.5 m reach)

interface Unit {
  name: string;
  sub: string;
  fg: string;
  bg: string;
  wall: number;
  /** the three little trays on the shelf */
  shelf: [number, number, number];
  trim: number;
  catalog: string;
  hint: string;
  label: string;
}

/** Customers on the north face (they look south, rot 0), then the south face (rot π). West to east. */
const NORTH_FACE: Unit[] = [
  { name: 'HABIT BURGER', sub: 'FLAME-GRILLED CHARBURGERS', fg: '#ffffff', bg: '#e0561b', wall: 0x3a2a22, shelf: [0xd8a050, 0xc87a2a, 0x8a4a22], trim: 0xe0561b, catalog: 'fm2-habit', hint: 'a charburger, sweet potato fries', label: 'The Habit Burger Grill' },
  { name: 'POPEYES', sub: 'LOUISIANA KITCHEN', fg: '#ffffff', bg: '#ee6a1c', wall: 0x0f4c81, shelf: [0xe8b060, 0xd8883a, 0xf4e0b0], trim: 0xee6a1c, catalog: 'fm2-popeyes', hint: 'the spicy chicken sandwich, tenders', label: 'Popeyes' },
  { name: 'WOK TO WALK', sub: 'NOODLES IN A BOX', fg: '#ffffff', bg: '#c8201e', wall: 0x1c1c1e, shelf: [0xe8e0d0, 0xc8201e, 0xe8e0d0], trim: 0xc8201e, catalog: 'fm2-woktowalk', hint: 'a noodle box, pick your sauce', label: 'Wok To Walk' },
];
const SOUTH_FACE: Unit[] = [
  { name: 'SUKI HANA', sub: 'SUSHI • TEMPURA • TERIYAKI', fg: '#f6e8d8', bg: '#8a1a2a', wall: 0x2a1a1a, shelf: [0xf4f0e8, 0xe8603a, 0x3a5a3a], trim: 0x8a1a2a, catalog: 'fm2-sukihana', hint: 'a sushi combo, shrimp tempura', label: 'Suki Hana' },
  { name: 'YOGURTLAND', sub: 'SELF-SERVE FROZEN YOGURT', fg: '#ffffff', bg: '#e8408a', wall: 0xf4a8c8, shelf: [0xf8e0ec, 0xc8f0e8, 0xf8d8a0], trim: 0xe8408a, catalog: 'fm2-yogurtland', hint: 'a cup of frozen yogurt, toppings', label: 'Yogurtland' },
  { name: 'ZOI’S', sub: 'MEDITERRANEAN', fg: '#ffffff', bg: '#1c4a9a', wall: 0xe8e4d8, shelf: [0xe8d8b0, 0x8ab04a, 0xc87a4a], trim: 0x1c4a9a, catalog: 'fm2-zois', hint: 'a gyro pita, steak and feta pita', label: 'Zoi’s Mediterranean' },
];

/** One counter in its own frame: its half of the shared back wall at z 0…0.3, the aisle toward +z (the north wall's counters, turned round). */
function counterUnit(k: Kit, sheet: SignSheet, sign: Px, x: number, rot: number, u: Unit): void {
  k.at(x, 0, ZC, rot, () => {
    const w = CW;
    k.box(vcMat(0.7), u.wall, 0, 2.2, 0.15, w - 0.1, 4.4, 0.3);
    k.box(glowMat(), 0xfff2d8, 0, 1.9, 0.34, w - 0.7, 1.4, 0.03);
    for (let i = 0; i < 3; i++) k.box(vcMat(0.6), u.shelf[i], -(w - 1.4) / 3 + (i * (w - 1.4)) / 3, 1.5, 0.5, 0.7, 0.5, 0.4);
    k.box(vcMat(0.55), 0x2a2a30, 0, 0.55, 1.55, w - 0.3, 1.1, 1.0);
    k.box(vcMat(0.5, 0.4), 0xd8d8dc, 0, 1.13, 1.55, w - 0.3, 0.06, 1.1);
    k.box(vcMat(0.4), u.trim, 0, 1.0, 2.07, w - 0.3, 0.07, 0.04);
    k.box(vcMat(0.3, 0.2), 0xffffff, 0, 1.6, 2.05, w - 0.3, 0.9, 0.03);
    sheet.quad(k, sign, 0, 3.8, 0.4, 3.9, 1.06, 0);
    k.box(vcMat(0.6), u.wall, 0, 3.8, 0.36, 4.2, 1.2, 0.05);
  });
}

/** A round table with four chairs (the seats the eaters use are at x ± 0.8). */
function table(k: Kit, b: WorldBuilder, x: number, z: number, tone: number): void {
  k.cyl(vcMat(0.4), 0xd8d2c4, x, 0.74, z, 0.55, 0.55, 0.05, 14);
  k.cyl(vcMat(0.4, 0.5), 0x2a2a30, x, 0.38, z, 0.06, 0.1, 0.72, 8);
  b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, 0.8, true);
  for (const [cx, cz] of [[-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8]] as const) {
    k.box(vcMat(0.6), tone, x + cx, 0.45, z + cz, 0.42, 0.06, 0.42);
    k.box(vcMat(0.6), 0x2a2a30, x + cx, 0.22, z + cz, 0.06, 0.44, 0.06);
  }
}

/**
 * The food-court island: its collider and F spots now (they cost nothing from the street). Returns the dressing: call it inside the mall's own
 * lazy interior build, with that build's kit and people lists.
 */
export function foodIsland(b: WorldBuilder): (k: Kit, ppl: PeopleLists) => void {
  const len = CW * 3;
  const x1 = X0 + len;
  b.collider(X0 - 0.2, x1 + 0.2, ZC - DEPTH - 0.05, ZC + DEPTH + 0.05, 0, 4.6, true);
  const faces: Array<[Unit[], number]> = [[NORTH_FACE, -1], [SOUTH_FACE, 1]];
  for (const [units, side] of faces) {
    units.forEach((u, i) => {
      const x = X0 + CW * (i + 0.5);
      b.shopSpots.push({ kind: 'store', catalog: u.catalog, position: new THREE.Vector3(x, 0, ZC + side * SPOT), radius: 2.5, label: u.label, hint: u.hint });
      looksUsable('kiosk', x, ZC + side * SPOT);
    });
  }

  const sheet = new SignSheet([1024, 576]);
  const sN = NORTH_FACE.map((u) => sheet.text(480, 130, u.name, u.fg, u.bg, 'Arial, sans-serif', u.sub, '#ffffff'));
  const sS = SOUTH_FACE.map((u) => sheet.text(480, 130, u.name, u.fg, u.bg, 'Arial, sans-serif', u.sub, '#ffffff'));
  const sPlaque = sheet.text(480, 130, 'FOOD COURT', '#f4e6c0', '#14110e', 'Georgia, serif', 'EAT HERE • FASHION SHOW', '#c8a860');

  return (k, ppl) => {
    const rnd = prng(515);
    const shirt = (): number => GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)];
    NORTH_FACE.forEach((u, i) => counterUnit(k, sheet, sN[i], X0 + CW * (i + 0.5), Math.PI, u));
    SOUTH_FACE.forEach((u, i) => counterUnit(k, sheet, sS[i], X0 + CW * (i + 0.5), 0, u));
    // the roof slab over the kitchens, the two end caps, and the name plaque on each end
    const cx = X0 + len / 2;
    k.box(vcMat(0.6), 0xcfc5b2, cx, 4.5, ZC, len + 0.6, 0.2, DEPTH * 2 + 0.4);
    k.box(vcMat(0.6), 0xb89a5a, cx, 4.36, ZC, len + 0.5, 0.08, DEPTH * 2 + 0.3);
    for (const s of [-1, 1]) {
      const ex = s < 0 ? X0 - 0.1 : x1 + 0.1;
      k.box(vcMat(0.6), 0xd8cfc0, ex, 2.2, ZC, 0.2, 4.4, DEPTH * 2);
      sheet.quad(k, sPlaque, ex + s * 0.11, 3.0, ZC, 3.2, 0.87, s < 0 ? -HALF_PI : HALF_PI);
    }
    // lit floor at each counter
    for (let i = 0; i < 3; i++) {
      lightPool(k, X0 + CW * (i + 0.5), ZC - SPOT + 0.2, 2.2, 0x3a2812);
      lightPool(k, X0 + CW * (i + 0.5), ZC + SPOT - 0.2, 2.2, 0x3a2812);
    }
    // tables on both sides, eaters in most of them, and a few people waiting at the counters
    const tones = [0xd8503a, 0x2a6ad8, 0x2a9a5a];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const tx = X0 + CW * (i + 0.5) + (side < 0 ? -0.4 : 0.4);
        const tz = ZC + side * (SPOT + 3.6);
        table(k, b, tx, tz, tones[(i + (side < 0 ? 0 : 1)) % 3]);
        if (rnd() < 0.75) ppl.seated.push({ x: tx + 0.8, y: 0.15, z: tz, rot: HALF_PI, shirt: shirt() });
        if (rnd() < 0.5) ppl.seated.push({ x: tx - 0.8, y: 0.15, z: tz, rot: -HALF_PI, shirt: shirt() });
      }
      for (let i = 0; i < 3; i++) {
        if (rnd() < 0.67) ppl.standing.push({ x: X0 + CW * (i + 0.5) + (rnd() - 0.5) * 2, z: ZC + side * (SPOT + 1.1), rot: side < 0 ? 0 : Math.PI, shirt: shirt() });
      }
    }
  };
}
