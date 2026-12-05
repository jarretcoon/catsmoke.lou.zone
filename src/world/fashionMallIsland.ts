import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, type Kit, vcMat, type PeopleLists } from './interiorKit';
import { prng, type Px } from './themedKit';
import { SignSheet, lightPool, storefront } from './walkinKit';
import './fashionIslandCatalogs';

/*
 * The Fashion Show mall's shop island (north-a17): ten more shops from the official directory (fslv.com), five back to back on each face of one
 * long row in the open south half of the concourse, east of the food island (fashionMallFood.ts): Drybar, Hammer Made, Hollister, Lip Lab By Bite
 * and Shiekh on the north face; Soma Intimates, Steve Madden, The Goldsmith, True Religion and Tuscany Jewelers on the south face. The row is a
 * thin partition with a storefront (the same one the south wall's tenants use) on each side, a canopy over both aisles and a pillar at each end.
 * Each door answers F with the shop's menu (fashionIslandCatalogs.ts). The directory puts them on Levels 1 and 2; the game's mall is one floor.
 * The partition's collider goes up with the mall's shell; the dressing is drawn by the mall's own lazy interior build (shopIsland returns the function that
 * does it), so it adds no draw-call groups of its own beyond one sign sheet.
 */

const X0 = -78.4; // the row's west end: a 4.8 m cross aisle from the food island (ends at x −83.2)
const ZC = -437; // the partition's centre line, the food island's too
const PITCH = 4.4;
const COUNT = 5;
const H = 4.6;

interface Tenant {
  name: string;
  sub?: string;
  fg: string;
  bg: string;
  frame: number;
  glass?: number;
  font: string;
  catalog: string;
  label: string;
  hint: string;
}

const SERIF = 'Georgia, serif';
const SANS = 'Arial, sans-serif';
/** Customers on the north face (they look south: rot 0 in the local frame turned π), west to east. */
const NORTH_FACE: Tenant[] = [
  { name: 'DRYBAR', sub: 'BLOWOUT BAR', fg: '#1a1a1a', bg: '#f6d230', frame: 0xc8a010, font: SANS, catalog: 'fm4-drybar', label: 'Drybar', hint: 'a blowout, dry shampoo, a round brush' },
  { name: 'HAMMER MADE', sub: 'MEN’S CLOTHING', fg: '#e8e4dc', bg: '#1a1a22', frame: 0x2a2a34, font: SERIF, catalog: 'fm4-hammermade', label: 'Hammer Made', hint: 'a dress shirt, a blazer, a bow tie' },
  { name: 'HOLLISTER', fg: '#ffffff', bg: '#2a6aa8', frame: 0x1c4a78, glass: 0xf4f8ff, font: SANS, catalog: 'fm4-hollister', label: 'Hollister', hint: 'a seagull tee, ripped jeans, a hoodie' },
  { name: 'LIP LAB', sub: 'CUSTOM LIP COLOR BY BITE', fg: '#ffffff', bg: '#d8408a', frame: 0xa02a68, font: SANS, catalog: 'fm4-liplab', label: 'Lip Lab By Bite', hint: 'custom lip gloss, lipstick, a cheek stick' },
  { name: 'SHIEKH', sub: 'SNEAKERS • STREETWEAR', fg: '#ffffff', bg: '#111111', frame: 0x2a2a2a, font: 'Impact, "Arial Black", sans-serif', catalog: 'fm4-shiekh', label: 'Shiekh', hint: 'retro runners, slides, wraparound shades' },
];
const SOUTH_FACE: Tenant[] = [
  { name: 'SOMA', sub: 'INTIMATES', fg: '#f8f0f0', bg: '#9a5a78', frame: 0x6a3a52, font: SERIF, catalog: 'fm4-soma', label: 'Soma Intimates', hint: 'pajamas, a plush robe, slippers' },
  { name: 'STEVE MADDEN', fg: '#ffffff', bg: '#14141a', frame: 0x24242c, font: SANS, catalog: 'fm4-stevemadden', label: 'Steve Madden', hint: 'platform sneakers, boots, a mini bag' },
  { name: 'THE GOLDSMITH', sub: 'CUSTOM GOLD • GRILLS', fg: '#e8d090', bg: '#14100a', frame: 0x2a2014, glass: 0xffe8c0, font: SERIF, catalog: 'fm4-goldsmith', label: 'The Goldsmith', hint: 'a custom grill, a Cuban chain, an iced collar' },
  { name: 'TRUE RELIGION', fg: '#ffffff', bg: '#1a2a4a', frame: 0x14203a, font: SANS, catalog: 'fm4-truereligion', label: 'True Religion', hint: 'horseshoe denim, a logo tee, a hoodie' },
  { name: 'TUSCANY JEWELERS', sub: 'ITALIAN GOLD • DIAMONDS', fg: '#f4e6c0', bg: '#4a1a1a', frame: 0x3a1010, font: SERIF, catalog: 'fm4-tuscany', label: 'Tuscany Jewelers', hint: 'an Italian gold chain, a ring, silver' },
];

/** Returns the dressing: call it inside the mall's own lazy interior build, with that build's kit and people lists. */
export function shopIsland(b: WorldBuilder): (k: Kit, ppl: PeopleLists) => void {
  const len = PITCH * COUNT;
  const x1 = X0 + len;
  b.collider(X0 - 0.2, x1 + 0.2, ZC - 0.4, ZC + 0.4, 0, H, true);

  const sheet = new SignSheet([1024, 560]);
  const px = Math.round((PITCH - 0.1 - 0.8) * 130); // the sign quad is (w − 0.8) × 0.8 m
  const sN = NORTH_FACE.map((t) => sheet.text(px, 104, t.name, t.fg, t.bg, t.font, t.sub));
  const sS = SOUTH_FACE.map((t) => sheet.text(px, 104, t.name, t.fg, t.bg, t.font, t.sub));

  return (k, ppl) => {
    const rnd = prng(717);
    const faces: Array<[Tenant[], Px[], number, number]> = [[NORTH_FACE, sN, Math.PI, -1], [SOUTH_FACE, sS, 0, 1]];
    for (const [tenants, signs, rot, side] of faces) {
      tenants.forEach((t, i) => {
        const x = X0 + PITCH * (i + 0.5);
        storefront(k, sheet, signs[i], x, ZC, rot, PITCH - 0.1, H, t.frame, t.glass, undefined, { b, catalog: t.catalog, label: t.label, hint: t.hint });
        lightPool(k, x, ZC + side * 1.7, 2.0, 0x3a2812);
        if (rnd() < 0.6) ppl.standing.push({ x: x + (rnd() - 0.5) * 1.6, z: ZC + side * (2.6 + rnd() * 1.2), rot: side < 0 ? 0 : Math.PI, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
      });
    }
    // a canopy over both aisles, a pillar at each end
    const cx = X0 + len / 2;
    k.box(vcMat(0.6), 0xcfc5b2, cx, 4.8, ZC, len + 0.6, 0.2, 3.8);
    k.box(vcMat(0.6), 0xb89a5a, cx, 4.66, ZC, len + 0.5, 0.08, 3.7);
    for (const e of [X0 - 0.05, x1 + 0.05]) k.box(vcMat(0.6), 0xd8cfc0, e, H / 2, ZC, 0.5, H, 0.8);
  };
}
