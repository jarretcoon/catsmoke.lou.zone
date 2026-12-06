import type { WorldBuilder } from './builder';
import { ShopAtlas } from './frontAtlas';
import { FrontCluster, storefront, type FrontShop } from './frontKit';
import './showcaseCatalogs';

/*
 * The Showcase Mall's tenants as working shops, on the real Showcase site. OpenStreetMap puts the Showcase building
 * (3785 S Las Vegas Blvd, way 27897909) on the east side of the Boulevard between Walgreens and the MGM Grand, with the
 * retail rows that carry Olive Garden, BrewDog, Burlington, Hard Rock Cafe and Outback just north of M&M'S World; in the
 * game that is the Showcase block (block A, x 46..68, z 344..375, southStrip.ts) behind the ABC Stores walk-in, beside
 * M&M'S World. OSM's order north to south is Olive Garden, BrewDog, Burlington, Hard Rock, Outback, then Marshalls,
 * Skechers, the food court and Aerie; the notes folder has the OSM table (south-20-12-05/osm/showcase-site.md).
 * The directory board on the Strip (midStripDirectories.ts) lists the same names; Adidas (moved to the BLVD, 3747)
 * and UA Showcase 8 (closed 2018) are off it.
 *
 *  - East face of the block (x 68, facing the lot and Audrie St side): Olive Garden, BrewDog, Burlington, Hard Rock Cafe
 *    and Outback Steakhouse, north to south, the four restaurants with a patio on the lot.
 *  - West face of the block (x 46, facing the walkway behind ABC Stores): Marshalls, Skechers and Aerie.
 *  - The food court counters on ABC Stores' east wall (x 40.5, facing the same walkway, z 350..372): Del Taco, Popeyes,
 *    Sbarro, Raising Cane's, Happy Lemon (#205) and Rock N' Potato (#207).
 * The walkway between ABC Stores and the block (x 40.7..46) stays 3.5 m clear and opens onto the lot at its north end.
 * Every front has an F spot and a menu; the fronts are skins on existing walls (no new collider but the patio rails).
 * Real positions inside the mall are not known to the game yet; a real-scale rebuild re-lays it.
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
const BLOCK_E = 68; // the block's east wall
const BLOCK_W = 46; // its west wall
const ABC_E = 40.7; // ABC Stores' east wall (x 40.3..40.7)
const BIG = { d: 1.2, h: 9.2, groundH: 4.6, signH: 1.3, noCollider: true };
const COUNTER = { d: 0.6, h: 4.9, groundH: 3.5, signH: 0.9, noCollider: true, style: 'modern' as const };
const EAST = { side: 'W' as const, xf: -(BLOCK_E + BIG.d) }; // front plane x 69.2, facing +x
const WEST = { side: 'E' as const, xf: BLOCK_W - BIG.d }; // front plane x 44.8, facing -x
const ABC_WALL = { side: 'W' as const, xf: -(ABC_E + COUNTER.d) }; // front plane x 41.3, facing +x

const FRONTS: FrontShop[] = [
  // ---- the block's east face, north to south (OSM order); the four restaurants have a patio on the lot
  { id: 'sc-olivegarden', ...EAST, z0: 344, z1: 350, ...BIG, wall: 0xd8c8a0, trim: 0x3a5a2a, sign: 'sc:olivegarden', win: 'diner', style: 'stucco', patio: 2.2, shop: { kind: 'store', catalog: 'showcase-olive-garden', label: 'Olive Garden (Showcase Mall)', hint: 'breadsticks, soup and alfredo' } },
  { id: 'sc-brewdog', ...EAST, z0: 350, z1: 355.8, ...BIG, wall: 0x22252a, trim: 0xffd400, sign: 'sc:brewdog', win: 'pub', style: 'modern', patio: 2.2, shop: { kind: 'bar', catalog: 'showcase-brewdog', label: 'BrewDog (Showcase Mall)', hint: 'Punk IPA and a smash burger' } },
  { id: 'sc-burlington', ...EAST, z0: 355.8, z1: 361.8, ...BIG, wall: 0xd8d4cc, trim: 0x14306a, sign: 'sc:burlington', win: 'apparel', style: 'stucco', shop: { kind: 'store', catalog: 'showcase-burlington', label: 'Burlington (Showcase Mall)', hint: 'brand names for less' } },
  { id: 'sc-hardrock', ...EAST, z0: 361.8, z1: 368.2, ...BIG, wall: 0x26211e, trim: 0xc8202a, sign: 'sc:hardrock', win: 'bar', style: 'modern', patio: 2.2, shop: { kind: 'store', catalog: 'showcase-hard-rock', label: 'Hard Rock Cafe (Showcase Mall)', hint: 'a Legendary burger and the rock shop' } },
  { id: 'sc-outback', ...EAST, z0: 368.2, z1: 375, ...BIG, wall: 0x5a2a1a, trim: 0xffe2a0, sign: 'sc:outback', win: 'diner', style: 'modern', patio: 2.2, shop: { kind: 'store', catalog: 'showcase-outback', label: 'Outback Steakhouse (Showcase Mall)', hint: 'a Bloomin’ Onion and a sirloin' } },
  // ---- the block's west face (the walkway behind ABC Stores, facing west), north to south
  { id: 'sc-marshalls', ...WEST, z0: 344, z1: 355, ...BIG, wall: 0xe4dcd0, trim: 0xb4121b, sign: 'sc:marshalls', win: 'apparel', style: 'stucco', shop: { kind: 'store', catalog: 'showcase-marshalls', label: 'Marshalls (Showcase Mall)', hint: 'a treasure hunt, for less' } },
  { id: 'sc-skechers', ...WEST, z0: 355, z1: 365, ...BIG, wall: 0x1a1a1e, trim: 0xe0e0e6, sign: 'sc:skechers', win: 'sneakers', style: 'glass', shop: { kind: 'store', catalog: 'showcase-skechers', label: 'Skechers (Showcase Mall)', hint: 'memory foam and slip-ins' } },
  { id: 'sc-aerie', ...WEST, z0: 365, z1: 375, ...BIG, wall: 0xf0dcdc, trim: 0xc89aa4, sign: 'sc:aerie', win: 'apparel', style: 'modern', softSign: true, shop: { kind: 'store', catalog: 'showcase-aerie', label: 'Aerie (Showcase Mall)', hint: 'loungewear and leggings' } },
  // ---- the food court counters on ABC Stores' east wall (facing east into the walkway), north to south
  { id: 'sc-deltaco', ...ABC_WALL, z0: 350, z1: 353.7, ...COUNTER, wall: 0x2a2622, trim: 0x1f7a3a, sign: 'sc:deltaco', win: 'diner', awning: 'awn:green', shop: { kind: 'store', catalog: 'showcase-del-taco', label: 'Del Taco (Showcase Mall)', hint: 'tacos, an Epic Burrito, crinkle fries' } },
  { id: 'sc-popeyes', ...ABC_WALL, z0: 353.7, z1: 357.4, ...COUNTER, wall: 0x2a2622, trim: 0xf26a1b, sign: 'sc:popeyes', win: 'chicken', awning: 'awn:orange', shop: { kind: 'store', catalog: 'showcase-popeyes', label: 'Popeyes (Showcase Mall)', hint: 'the chicken sandwich and a biscuit' } },
  { id: 'sc-sbarro', ...ABC_WALL, z0: 357.4, z1: 361, ...COUNTER, wall: 0x2a2622, trim: 0xc8202a, sign: 'sc:sbarro', win: 'pizza', awning: 'awn:red', shop: { kind: 'store', catalog: 'showcase-sbarro', label: 'Sbarro (Showcase Mall)', hint: 'a New York slice' } },
  { id: 'sc-canes', ...ABC_WALL, z0: 361, z1: 364.8, ...COUNTER, wall: 0x2a2622, trim: 0xc8202a, sign: 'sc:canes', win: 'chicken', awning: 'awn:black', shop: { kind: 'store', catalog: 'showcase-canes', label: 'Raising Cane’s (Showcase Mall)', hint: 'chicken fingers and one sauce' } },
  { id: 'sc-happylemon', ...ABC_WALL, z0: 364.8, z1: 368.4, ...COUNTER, wall: 0x2a2622, trim: 0xffd400, sign: 'sc:happylemon', win: 'froyo', awning: 'awn:yellow', shop: { kind: 'store', catalog: 'showcase-happy-lemon', label: 'Happy Lemon (Showcase Mall #205)', hint: 'rock salt & cheese tea' } },
  { id: 'sc-rocknpotato', ...ABC_WALL, z0: 368.4, z1: 372, ...COUNTER, wall: 0x2a2622, trim: 0xffcc33, sign: 'sc:rocknpotato', win: 'bar', awning: 'awn:brown', shop: { kind: 'store', catalog: 'showcase-rock-n-potato', label: 'Rock N’ Potato (Showcase Mall #207)', hint: 'loaded baked potatoes' } },
];

/** Called from frontageShops.ts with the other frontage areas. */
export function buildShowcaseCourt(b: WorldBuilder): void {
  // one block of fronts, flushed to a handful of meshes and shown within ~230 m
  const c = new FrontCluster(56, 360, 230);
  for (const s of FRONTS) storefront(b, c.k, A, s, c.pools);
  c.flush(b);
}
