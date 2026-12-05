import type { WorldBuilder } from './builder';
import { ShopAtlas } from './frontAtlas';
import { FrontCluster, storefront, type FrontShop } from './frontKit';
import './showcaseCatalogs';

/*
 * The Showcase Mall court: the tenants the Strip's directory board lists for the Showcase Mall (3785 S Las Vegas Blvd,
 * midStripDirectories.ts) as working shops, in the big paved lot behind Walgreens and the Polo Towers (the paving
 * between x 28 and the MGM Grand Garden Arena, z 306..344; ABC Stores' walk-in and block A close its south end).
 * Checked against the tenants' own sites 12-05; Adidas (no longer there) is off the board.
 *
 *  - Six food counters skinned on the rear wall of the Polo Towers / Walgreens (x 27.7, facing east), north to south:
 *    Del Taco, Popeyes, Sbarro, Raising Cane's, Happy Lemon (#205) and Rock N' Potato (#207).
 *  - One freestanding two-sided block in the middle of the plaza (x 44..54, z 307.5..341.5, two 5 m halves back to back):
 *    on the west face Burlington, Marshalls, Skechers and Aerie (the promenade side); on the east face BrewDog, Hard Rock
 *    Cafe, Olive Garden and Outback Steakhouse, each with a patio on the plaza.
 * The aisles stay open: the promenade (x 29..44) between the counters and the block, the plaza east of the patios, and
 * both ends of the block (z 305..307.5 and z 341.5..344). Real positions inside the mall are not known to the game yet,
 * so this is the court on today's map, in absolute metres; a real-scale rebuild re-lays it.
 */

const A = new ShopAtlas('showcaseCourt', 2048, 2048);

A.sign('sc:deltaco', { text: 'Del Taco', sub: 'TACOS • BURRITOS', style: 'block', fg: '#fff3d0', bg: '#1f7a3a', look: 'panel', border: '#e33a2a', w: 512, h: 128 });
A.sign('sc:popeyes', { text: 'POPEYES', sub: 'LOUISIANA KITCHEN', style: 'block', fg: '#ffffff', bg: '#f26a1b', look: 'panel', w: 512, h: 128 });
A.sign('sc:sbarro', { text: 'SBARRO', sub: 'NEW YORK PIZZA', style: 'serif', fg: '#ffffff', bg: '#c8202a', look: 'panel', w: 512, h: 128 });
A.sign('sc:canes', { text: "RAISING CANE'S", sub: 'CHICKEN FINGERS', style: 'block', fg: '#c8202a', bg: '#ffffff', look: 'panel', border: '#c8202a', w: 640, h: 128 });
A.sign('sc:happylemon', { text: 'HAPPY LEMON', sub: 'TEA • CHEESE FOAM', style: 'sans', fg: '#1f1f1f', bg: '#ffd400', look: 'panel', w: 512, h: 128 });
A.sign('sc:rocknpotato', { text: "ROCK N' POTATO", sub: 'LOADED POTATOES', style: 'block', fg: '#ffcc33', bg: '#16100c', look: 'neon', border: '#ff3a3a', w: 640, h: 128 });
A.sign('sc:burlington', { text: 'BURLINGTON', sub: 'BRAND NAMES FOR LESS', style: 'sans', fg: '#ffffff', bg: '#14306a', look: 'panel', w: 768, h: 160 });
A.sign('sc:marshalls', { text: 'Marshalls', sub: 'BRAND NAMES FOR LESS', style: 'sans', fg: '#b4121b', bg: '#ffffff', look: 'panel', border: '#b4121b', w: 768, h: 160 });
A.sign('sc:skechers', { text: 'SKECHERS', sub: 'COMFORT FOOTWEAR', style: 'sans', fg: '#ffffff', bg: '#0a0a0a', look: 'channel', w: 768, h: 160 });
A.sign('sc:aerie', { text: 'aerie', sub: 'LOUNGEWEAR • LEGGINGS', style: 'thin', fg: '#2a2a2a', bg: '#f6d7de', look: 'panel', w: 768, h: 160 });
A.sign('sc:brewdog', { text: 'BREWDOG', sub: 'CRAFT BEER BAR', style: 'block', fg: '#ffd400', bg: '#0a0a0a', look: 'neon', w: 768, h: 160 });
A.sign('sc:hardrock', { text: 'HARD ROCK CAFE', sub: 'LAS VEGAS • ROCK SHOP', style: 'slab', fg: '#f0c030', bg: '#1b1b1b', look: 'channel', border: '#c8202a', w: 768, h: 160 });
A.sign('sc:olivegarden', { text: 'Olive Garden', sub: 'ITALIAN RESTAURANT', style: 'script', fg: '#fff3d8', bg: '#3a5a2a', look: 'panel', w: 768, h: 160 });
A.sign('sc:outback', { text: 'OUTBACK', sub: 'STEAKHOUSE', style: 'slab', fg: '#ffe2a0', bg: '#4a1d10', look: 'channel', w: 768, h: 160 });

// ------------------------------------------------------------------ the fronts
const BACK_X = 27.7; // the rear wall of the Polo Towers and Walgreens (their fronts are x 19.7 + 8 deep)
const BLOCK_X0 = 44; // the block's west face
const BLOCK_X1 = 54; // its east face
const COUNTER = { d: 0.6, h: 4.9, groundH: 3.5, signH: 0.9, noCollider: true, style: 'modern' as const };
const HALF = { d: 5, h: 9.6, groundH: 4.6, signH: 1.3 };

const FRONTS: FrontShop[] = [
  // ---- food counters on the rear wall of the Polo Towers / Walgreens (facing east), north → south
  { id: 'sc-deltaco', side: 'W', xf: -BACK_X, z0: 307.5, z1: 313.5, ...COUNTER, wall: 0x2a2622, trim: 0x1f7a3a, sign: 'sc:deltaco', win: 'diner', awning: 'awn:green', shop: { kind: 'store', catalog: 'showcase-del-taco', label: 'Del Taco (Showcase Mall)', hint: 'tacos, an Epic Burrito, crinkle fries' } },
  { id: 'sc-popeyes', side: 'W', xf: -BACK_X, z0: 313.5, z1: 319.5, ...COUNTER, wall: 0x2a2622, trim: 0xf26a1b, sign: 'sc:popeyes', win: 'chicken', awning: 'awn:orange', shop: { kind: 'store', catalog: 'showcase-popeyes', label: 'Popeyes (Showcase Mall)', hint: 'the chicken sandwich and a biscuit' } },
  { id: 'sc-sbarro', side: 'W', xf: -BACK_X, z0: 319.5, z1: 325.5, ...COUNTER, wall: 0x2a2622, trim: 0xc8202a, sign: 'sc:sbarro', win: 'pizza', awning: 'awn:red', shop: { kind: 'store', catalog: 'showcase-sbarro', label: 'Sbarro (Showcase Mall)', hint: 'a New York slice' } },
  { id: 'sc-canes', side: 'W', xf: -BACK_X, z0: 325.5, z1: 332, ...COUNTER, wall: 0x2a2622, trim: 0xc8202a, sign: 'sc:canes', win: 'chicken', awning: 'awn:black', shop: { kind: 'store', catalog: 'showcase-canes', label: 'Raising Cane’s (Showcase Mall)', hint: 'chicken fingers and one sauce' } },
  { id: 'sc-happylemon', side: 'W', xf: -BACK_X, z0: 332, z1: 337, ...COUNTER, wall: 0x2a2622, trim: 0xffd400, sign: 'sc:happylemon', win: 'froyo', awning: 'awn:yellow', shop: { kind: 'store', catalog: 'showcase-happy-lemon', label: 'Happy Lemon (Showcase Mall #205)', hint: 'rock salt & cheese tea' } },
  { id: 'sc-rocknpotato', side: 'W', xf: -BACK_X, z0: 337, z1: 342.5, ...COUNTER, wall: 0x2a2622, trim: 0xffcc33, sign: 'sc:rocknpotato', win: 'bar', awning: 'awn:brown', shop: { kind: 'store', catalog: 'showcase-rock-n-potato', label: 'Rock N’ Potato (Showcase Mall #207)', hint: 'loaded baked potatoes' } },
  // ---- the block's west face (the promenade side, facing west), north → south
  { id: 'sc-burlington', side: 'E', xf: BLOCK_X0, z0: 307.5, z1: 316.5, ...HALF, wall: 0xd8d4cc, trim: 0x14306a, sign: 'sc:burlington', win: 'apparel', style: 'stucco', shop: { kind: 'store', catalog: 'showcase-burlington', label: 'Burlington (Showcase Mall)', hint: 'brand names for less' } },
  { id: 'sc-marshalls', side: 'E', xf: BLOCK_X0, z0: 316.5, z1: 325.5, ...HALF, wall: 0xe4dcd0, trim: 0xb4121b, sign: 'sc:marshalls', win: 'apparel', style: 'stucco', shop: { kind: 'store', catalog: 'showcase-marshalls', label: 'Marshalls (Showcase Mall)', hint: 'a treasure hunt, for less' } },
  { id: 'sc-skechers', side: 'E', xf: BLOCK_X0, z0: 325.5, z1: 333.5, ...HALF, wall: 0x1a1a1e, trim: 0xe0e0e6, sign: 'sc:skechers', win: 'sneakers', style: 'glass', shop: { kind: 'store', catalog: 'showcase-skechers', label: 'Skechers (Showcase Mall)', hint: 'memory foam and slip-ins' } },
  { id: 'sc-aerie', side: 'E', xf: BLOCK_X0, z0: 333.5, z1: 341.5, ...HALF, wall: 0xf0dcdc, trim: 0xc89aa4, sign: 'sc:aerie', win: 'apparel', style: 'modern', softSign: true, shop: { kind: 'store', catalog: 'showcase-aerie', label: 'Aerie (Showcase Mall)', hint: 'loungewear and leggings' } },
  // ---- the block's east face (the plaza side, facing east, patios), north → south
  { id: 'sc-brewdog', side: 'W', xf: -BLOCK_X1, z0: 307.5, z1: 316, ...HALF, wall: 0x22252a, trim: 0xffd400, sign: 'sc:brewdog', win: 'pub', style: 'modern', patio: 2.6, shop: { kind: 'bar', catalog: 'showcase-brewdog', label: 'BrewDog (Showcase Mall)', hint: 'Punk IPA and a smash burger' } },
  { id: 'sc-hardrock', side: 'W', xf: -BLOCK_X1, z0: 316, z1: 325, ...HALF, wall: 0x26211e, trim: 0xc8202a, sign: 'sc:hardrock', win: 'bar', style: 'modern', patio: 2.6, shop: { kind: 'store', catalog: 'showcase-hard-rock', label: 'Hard Rock Cafe (Showcase Mall)', hint: 'a Legendary burger and the rock shop' } },
  { id: 'sc-olivegarden', side: 'W', xf: -BLOCK_X1, z0: 325, z1: 333.5, ...HALF, wall: 0xd8c8a0, trim: 0x3a5a2a, sign: 'sc:olivegarden', win: 'diner', style: 'stucco', patio: 2.6, shop: { kind: 'store', catalog: 'showcase-olive-garden', label: 'Olive Garden (Showcase Mall)', hint: 'breadsticks, soup and alfredo' } },
  { id: 'sc-outback', side: 'W', xf: -BLOCK_X1, z0: 333.5, z1: 341.5, ...HALF, wall: 0x5a2a1a, trim: 0xffe2a0, sign: 'sc:outback', win: 'diner', style: 'modern', patio: 2.6, shop: { kind: 'store', catalog: 'showcase-outback', label: 'Outback Steakhouse (Showcase Mall)', hint: 'a Bloomin’ Onion and a sirloin' } },
];

/** Called from frontageShops.ts with the other frontage areas. */
export function buildShowcaseCourt(b: WorldBuilder): void {
  // one block of fronts, flushed to a handful of meshes and shown within ~230 m
  const c = new FrontCluster(40, 325, 230);
  for (const s of FRONTS) storefront(b, c.k, A, s, c.pools);
  c.flush(b);
}
