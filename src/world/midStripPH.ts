import type { WorldBuilder } from './builder';
import { boxOfficeCatalog } from './walkinFixtures';
import { ShopAtlas, type SignSpec } from './frontAtlas';
import { FrontCluster } from './frontKit';
import { registerSigns, shopFront, type SFront } from './midStripFront';
import './midStripCatalogs';

/*
 * Planet Hollywood / Miracle Mile / Harmon Corner (south of the Flamingo, east side), the tenants that had
 * a name but no front: Earl of Sandwich on the Strip face, the four quick-service fronts that hang on the
 * Paris Dr flank (Pink's, Chipotle, Chick-fil-A, La Salsa), Harmon Corner's ground floor (Walgreens, Taco
 * Bell Cantina, Fat Tuesday, Cocolini, Pizza d'Italia, Agora, Vegas Ink, Buffalo Wild Wings) and the
 * Miracle Mile's Harmon entrance (Brighton, Ocean One, lululemon, Original Diva, Rock IT, the V box office).
 *
 * Positions from the existing world: the PH block's north flank is at z 116 (x 21..62), the Strip face at
 * x 20.7 (the other PH fronts, frontageHarmonFlamingo.ts), and the Harmon face at z 206 with a 1.6 m
 * sidewalk, so those fronts are shallow: no patios, awnings under a metre.
 */

const A = new ShopAtlas('southPH', 2048, 2048);

const sg = (text: string, fg: string, bg: string, style: SignSpec['style'], o: Partial<SignSpec> = {}): SignSpec => ({ text, fg, bg, style, look: 'panel', w: 512, h: 128, ...o });

const PH_X = 20.7;
const FLANK_Z = 115.7;
const HC_Z = 206.5;

/** Common to the Paris Dr flank fronts. */
const flank = { facing: 'north' as const, plane: FLANK_Z, d: 0.6, h: 5.8, groundH: 4.0 };
/** Common to Harmon Corner and the Miracle Mile (ground floor only: the glass above stays). */
const harmon = { facing: 'south' as const, plane: HC_Z, d: 1.0, h: 5.1, groundH: 3.6, signH: 0.8 };

const FRONTS: SFront[] = [
  // ---- Planet Hollywood's Strip face, between Paris Dr and P.F. Chang's
  { id: 'earl', facing: 'west', plane: PH_X, a0: 116.4, a1: 123.6, d: 0.6, h: 5.2, groundH: 3.6, wall: 0x5a1a22, trim: 0xe8dcc0, sign: sg('Earl of Sandwich', '#f4e8d0', '#7a1f2b', 'serif', { look: 'channel', border: '#d8b050', sub: 'HOT SANDWICHES • SINCE 1762', w: 512, h: 160 }), signH: 1.0, win: 'cafe', style: 'stone', awning: 'awn:red', shop: { kind: 'store', catalog: 'earl-of-sandwich', label: 'Earl of Sandwich (Planet Hollywood)', hint: 'hot sandwiches, the Original 1762' } },
  // ---- Paris Dr flank (faces north)
  { id: 'pinks', ...flank, a0: 22.5, a1: 32, wall: 0xf0e2c8, trim: 0xd8203a, sign: sg("Pink's", '#e8203c', '#fff4e0', 'script', { border: '#e8203c', sub: 'HOT DOGS • HOLLYWOOD SINCE 1939', w: 512, h: 160 }), signH: 1.1, win: 'diner', style: 'stucco', awning: 'awn:red', shop: { kind: 'store', catalog: 'pinks', label: "Pink's Hot Dogs", hint: 'chili dogs since 1939' } },
  { id: 'chipotle', ...flank, a0: 32, a1: 41.5, wall: 0x3a1a10, trim: 0xe8d8b8, sign: sg('CHIPOTLE', '#f4e6c8', '#2a1008', 'block', { look: 'channel', sub: 'MEXICAN GRILL', w: 512, h: 144 }), signH: 1.0, win: 'diner', style: 'modern', shop: { kind: 'store', catalog: 'chipotle', label: 'Chipotle Mexican Grill', hint: 'bowls and burritos' } },
  { id: 'chickfila', ...flank, a0: 41.5, a1: 52, wall: 0xf4f0e8, trim: 0xe51636, sign: sg('Chick-fil-A', '#e51636', '#ffffff', 'script', { w: 512, h: 128 }), softSign: true, signH: 1.0, win: 'diner', style: 'modern', awning: 'awn:red', shop: { kind: 'store', catalog: 'chick-fil-a', label: 'Chick-fil-A', hint: 'my pleasure' } },
  { id: 'lasalsa', ...flank, a0: 52, a1: 61, wall: 0xb8402a, trim: 0xf6d040, sign: sg('LA SALSA', '#ffe9a0', '#a81c1c', 'block', { border: '#f6d040', sub: 'FRESH MEXICAN GRILL', w: 512, h: 144 }), signH: 1.0, win: 'diner', style: 'stucco', awning: 'awn:orange', shop: { kind: 'store', catalog: 'la-salsa', label: 'La Salsa Fresh Mexican Grill', hint: 'tacos and a salsa bar' } },
  // ---- Harmon Corner, ground floor (faces south onto Harmon Ave), west → east
  { id: 'walgreens', ...harmon, a0: 21.4, a1: 29, wall: 0xe8e4dc, trim: 0xe31837, sign: sg('Walgreens', '#e31837', '#ffffff', 'script', { w: 512, h: 128 }), softSign: true, win: 'pharmacy', style: 'modern', shop: { kind: 'store', catalog: 'walgreens-harmon', label: 'Walgreens (Harmon Corner)', hint: 'smokes, snacks, 24 hours' } },
  { id: 'tacobell', ...harmon, a0: 29, a1: 36.5, wall: 0x4a2058, trim: 0xb840e0, sign: sg('TACO BELL', '#ffffff', '#702082', 'block', { border: '#e870ff', sub: 'CANTINA', w: 512, h: 144 }), win: 'bar', style: 'modern', awning: 'awn:black', awnDepth: 1.0, shop: { kind: 'store', catalog: 'taco-bell-cantina', label: 'Taco Bell Cantina', hint: 'crunchwrap, twisted freeze' } },
  { id: 'fattuesday', ...harmon, a0: 36.5, a1: 41, wall: 0x2a0a3a, trim: 0xffd24d, sign: sg('FAT TUESDAY', '#ffd24d', '#3a1050', 'block', { look: 'neon', w: 384, h: 96 }), win: 'bar', style: 'modern', shop: { kind: 'store', catalog: 'fat-tuesday-harmon', label: 'Fat Tuesday (Harmon Corner)', hint: 'frozen daiquiris (🍹)' } },
  { id: 'cocolini', ...harmon, a0: 41, a1: 45.5, wall: 0x3b1f14, trim: 0xf4d6a0, sign: sg('cocolini', '#f4d6a0', '#3b1f14', 'script', { look: 'channel', sub: 'GELATO • CAFFÈ', w: 384, h: 112 }), win: 'cafe', style: 'stucco', awning: 'awn:brown', awnDepth: 1.0, shop: { kind: 'store', catalog: 'cocolini', label: 'Cocolini', hint: 'gelato and espresso' } },
  { id: 'pizzaditalia', ...harmon, a0: 45.5, a1: 50.5, wall: 0xc4201c, trim: 0xf4efe6, sign: sg("PIZZA D'ITALIA", '#ffffff', '#c4201c', 'block', { border: '#128a3a', w: 384, h: 96 }), win: 'pizza', style: 'stucco', awning: 'awn:green', awnDepth: 1.0, shop: { kind: 'store', catalog: 'pizza-ditalia', label: "Pizza d'Italia", hint: 'slices by the foot' } },
  { id: 'agora', ...harmon, a0: 50.5, a1: 54.5, wall: 0xe8e0d0, trim: 0x1a4a8a, sign: sg('AGORA', '#ffffff', '#1a4a8a', 'serif', { look: 'channel', sub: 'MEDITERRANEAN', w: 384, h: 112 }), win: 'diner', style: 'stucco', awning: 'awn:navy', awnDepth: 1.0, shop: { kind: 'store', catalog: 'agora', label: 'Agora Mediterranean', hint: 'gyros and baklava' } },
  { id: 'vegasink', ...harmon, a0: 54.5, a1: 58, wall: 0x141416, trim: 0xd81e2a, sign: sg('VEGAS INK', '#ff3a4a', '#0a0a0c', 'gothic', { look: 'neon', sub: 'TATTOO', w: 384, h: 112 }), win: 'tattoo', style: 'modern', shop: { kind: 'store', catalog: 'vegas-ink', label: 'Vegas Ink Tattoo', hint: 'walk-ins welcome' } },
  { id: 'bww', ...harmon, a0: 58, a1: 61.8, wall: 0x1a1a1c, trim: 0xffc600, sign: sg('BUFFALO WILD WINGS', '#ffc600', '#111111', 'block', { w: 512, h: 112 }), win: 'pub', style: 'modern', shop: { kind: 'store', catalog: 'buffalo-wild-wings', label: 'Buffalo Wild Wings', hint: 'wings, beer, a wall of screens' } },
  // ---- Miracle Mile Shops, the Harmon entrance (x 64..110)
  { id: 'brighton', ...harmon, a0: 64.5, a1: 73, wall: 0xe4dcd0, trim: 0x1a1a1e, sign: sg('BRIGHTON', '#e8e0d0', '#1a1a1e', 'thin', { look: 'channel', sub: 'COLLECTIBLES', w: 512, h: 128 }), win: 'jewelry', style: 'modern', shop: { kind: 'store', catalog: 'brighton', label: 'Brighton Collectibles', hint: 'charms and handbags' } },
  { id: 'oceanone', ...harmon, a0: 73, a1: 83, wall: 0x0b2b44, trim: 0x7fe0ff, sign: sg('OCEAN ONE', '#7fe0ff', '#0b2b44', 'sans', { sub: 'BAR & GRILLE', w: 512, h: 128 }), win: 'bar', style: 'modern', shop: { kind: 'store', catalog: 'ocean-one', label: 'Ocean One Bar & Grille', hint: 'the raw bar over the Strip' } },
  { id: 'lululemon', ...harmon, a0: 83, a1: 90, wall: 0xf0eee8, trim: 0xd31f37, sign: sg('lululemon', '#ffffff', '#d31f37', 'sans', { w: 512, h: 112 }), win: 'apparel', style: 'modern', shop: { kind: 'store', catalog: 'lululemon-mm', label: 'lululemon (Miracle Mile)', hint: 'leggings and a lot of calm' } },
  { id: 'diva', ...harmon, a0: 90, a1: 96, wall: 0x3a0a3a, trim: 0xff6ad0, sign: sg('Original Diva', '#ffd0f0', '#3a0a3a', 'script', { look: 'neon', border: '#ff6ad0', w: 384, h: 112 }), win: 'jewelry', style: 'modern', shop: { kind: 'store', catalog: 'original-diva', label: 'Original Diva', hint: 'bling and showgirl jewellery' } },
  { id: 'rockit', ...harmon, a0: 96, a1: 103.5, wall: 0x6a1a14, trim: 0xf0a020, sign: sg('ROCK IT', '#ffffff', '#d81e2a', 'block', { border: '#f0a020', sub: 'MEXICAN BAR', w: 512, h: 144 }), win: 'bar', style: 'stucco', awning: 'awn:orange', awnDepth: 1.0, shop: { kind: 'store', catalog: 'rock-it', label: 'Rock IT Mexican Bar', hint: 'margaritas by the pitcher' } },
  { id: 'vbox', ...harmon, a0: 103.5, a1: 109.5, wall: 0x1a0f2e, trim: 0xffd56a, sign: sg('V THEATER', '#ffd56a', '#1a0f2e', 'deco', { look: 'channel', border: '#ffd56a', sub: 'BOX OFFICE', w: 384, h: 112 }), win: 'lobby', style: 'modern', label: 'V Theater box office', shop: { kind: 'store', catalog: boxOfficeCatalog('vtheater-box', 'V Theater Box Office', 'Planet Hollywood • the variety show, nightly', ['V Theater Ticket (Variety Show)', 'A seat in the third row, nearest the juggler. Collectible.', 45]), label: 'V Theater Box Office', hint: 'tonight’s seats, a poster' } },
];

registerSigns(A, FRONTS);

export function buildMidStripPH(b: WorldBuilder): void {
  // a shopfront is a few pixels beyond ~130 m: each block only draws while the camera is near
  const flankC = new FrontCluster(42, 119, 125);
  const harmonC = new FrontCluster(66, 207, 140);
  for (const s of FRONTS) {
    const c = s.facing === 'south' ? harmonC : flankC;
    shopFront(b, c.k, A, s, c.pools);
  }
  flankC.flush(b);
  harmonC.flush(b);
}
