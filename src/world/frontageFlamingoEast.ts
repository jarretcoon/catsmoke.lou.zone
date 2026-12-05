import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { lifeSpots } from './lifeSpots';
import { ShopAtlas } from './frontAtlas';
import { aq, FrontCluster, storefront, type FrontShop } from './frontKit';
import { glowMat, vcMat, type Kit } from './interiorKit';
import './frontageCatalogs';
import './flamingoCatalogs';

/*
 * The Flamingo's Strip frontage (north-b, slice 5): the walk-up counters along the cream podium.
 *
 * North to south, in their real order (map-audit POIs): Starbucks at the north corner, then between the two
 * entrances Coltan Electronics, Cortadito Coffee House, Havana 1957, Pan Asian Express, Bonanno's New York
 * Pizzeria, a second Starbucks and La Subs & Salads; south of the drum canopy the X Burlesque marquee and
 * Flamingo Wine & Spirits at the Vanderpump seam. Each bay is a shallow shopfront against the podium skin
 * (reference/flamingo): it keeps the pink neon bands and the "Flamingo" script above it.
 */

const A = new ShopAtlas('frontFlamingo', 2048, 2048);

const sg = (name: string, o: Parameters<ShopAtlas['sign']>[1]) => A.sign(name, o);
sg('fl:starbucks', { text: 'STARBUCKS', sub: 'COFFEE', style: 'sans', fg: '#ffffff', bg: '#00704a', look: 'panel', w: 512, h: 128 });
sg('fl:coltan', { text: 'COLTAN', sub: 'ELECTRONICS', style: 'block', fg: '#9fdcff', bg: '#0a1220', look: 'neon', border: '#2f8fff', w: 512, h: 192 });
sg('fl:cortadito', { text: 'Cortadito', sub: 'COFFEE HOUSE', style: 'script', fg: '#ffe9c0', bg: '#4a2412', look: 'panel', border: '#e8a040', w: 512, h: 192 });
sg('fl:havana', { text: 'HAVANA 1957', sub: 'CUBAN KITCHEN • MOJITO BAR', style: 'slab', fg: '#fff0d0', bg: '#0f5a55', look: 'panel', border: '#e8c050', w: 768, h: 160 });
sg('fl:pan', { text: 'PAN ASIAN EXPRESS', sub: 'WOK • NOODLES • RICE', style: 'block', fg: '#ffd23a', bg: '#8a1010', look: 'panel', border: '#ffd23a', w: 768, h: 160 });
sg('fl:bonanno', { text: "BONANNO'S", sub: 'NEW YORK PIZZERIA', style: 'slab', fg: '#ffffff', bg: '#1f5a2a', look: 'panel', border: '#c8202a', w: 768, h: 160 });
sg('fl:lasubs', { text: 'LA SUBS & SALADS', sub: 'FRESH • HOT • COLD', style: 'block', fg: '#fff4b0', bg: '#2f6a2a', look: 'panel', border: '#f2d04a', w: 768, h: 160 });
sg('fl:wine', { text: 'WINE & SPIRITS', sub: 'FLAMINGO • COLD DRINKS TO-GO', style: 'sans', fg: '#ffd6ec', bg: '#2a0a24', look: 'neon', border: '#ff4fb0', w: 512, h: 192 });
sg('fl:xb', { text: 'X BURLESQUE', sub: 'FLAMINGO SHOWROOM', style: 'block', fg: '#ffd0ea', bg: '#14040f', look: 'neon', border: '#ff2f9a', w: 512, h: 256 });
sg('fl:box', { text: 'BOX OFFICE', sub: 'TONIGHT 8 PM', style: 'sans', fg: '#ffffff', bg: '#1a0a18', look: 'neon', border: '#ff4fb0', w: 512, h: 192 });

const MET = () => vcMat(0.45, 0.5);

const XF = 23.8; // the bays' street face, a little proud of the podium skin (25.25)
const D = 1.4;
const H = 5.0; // under the podium's pink neon band
const GH = 3.4;

type Bay = Partial<FrontShop> & Pick<FrontShop, 'id' | 'z0' | 'z1' | 'wall' | 'trim' | 'sign' | 'win'>;
const bay = (o: Bay): FrontShop => ({ side: 'E', xf: XF, d: D, h: H, groundH: GH, signH: 0.62, style: 'modern', ...o });

const FRONTS: FrontShop[] = [
  // north corner, beside the promenade mouth
  bay({ id: 'starbucks-flamingo-n', z0: -93.8, z1: -88.8, wall: 0x2a2622, trim: 0x00704a, sign: 'fl:starbucks', signH: 0.6, win: 'cafe', awning: 'awn:green', pool: 0xb8ffd8, shop: { kind: 'store', catalog: 'starbucks-linq', label: 'Starbucks (Flamingo North)', hint: 'cold brew (sprint)' } }),
  // between the entrances, north to south
  bay({ id: 'coltan-electronics', z0: -80.7, z1: -77.8, wall: 0x101820, trim: 0x2f8fff, sign: 'fl:coltan', signH: 0.7, win: 'shop', pool: 0x6fb4ff, shop: { kind: 'store', catalog: 'coltan-electronics', label: 'Coltan Electronics', hint: 'a charger, a case, some earbuds' } }),
  bay({ id: 'cortadito', z0: -77.8, z1: -74.2, wall: 0x7a4026, trim: 0xf2e2c0, sign: 'fl:cortadito', signH: 0.72, win: 'cafe', style: 'brick', awning: 'awn:orange', pool: 0xffc890, shop: { kind: 'store', catalog: 'cortadito', label: 'Cortadito Coffee House', hint: 'a Cuban coffee in forty seconds' } }),
  bay({ id: 'havana-1957', z0: -74.2, z1: -69.2, wall: 0x1f8f88, trim: 0xf4efe6, sign: 'fl:havana', signH: 0.7, win: 'bar', style: 'stucco', awning: 'awn:red', pool: 0xffd8a0, shop: { kind: 'store', catalog: 'havana-1957', label: 'Havana 1957', hint: 'a mojito and a Cubano' } }),
  bay({ id: 'pan-asian-express', z0: -69.2, z1: -65.0, wall: 0x6a1010, trim: 0xf2c230, sign: 'fl:pan', signH: 0.64, win: 'diner', pool: 0xffc060, shop: { kind: 'store', catalog: 'pan-asian-express', label: 'Pan Asian Express', hint: 'orange chicken in a box' } }),
  bay({ id: 'bonannos', z0: -65.0, z1: -60.4, wall: 0x8a3226, trim: 0xf4efe6, sign: 'fl:bonanno', signH: 0.66, win: 'pizza', style: 'brick', awning: 'awn:red', pool: 0xffb878, shop: { kind: 'store', catalog: 'bonannos-pizzeria', label: 'Bonanno’s New York Pizzeria', hint: 'a foot-long slice' } }),
  bay({ id: 'starbucks-flamingo', z0: -60.4, z1: -56.8, wall: 0x2a2622, trim: 0x00704a, sign: 'fl:starbucks', signH: 0.55, win: 'cafe', awning: 'awn:green', pool: 0xb8ffd8, shop: { kind: 'store', catalog: 'starbucks-linq', label: 'Starbucks (Flamingo)', hint: 'cold brew (sprint)' } }),
  bay({ id: 'la-subs-salads', z0: -56.8, z1: -53.4, wall: 0x2f6a2a, trim: 0xf2d04a, sign: 'fl:lasubs', signH: 0.64, win: 'cafe', style: 'stucco', pool: 0xd8ff98, shop: { kind: 'store', catalog: 'la-subs-salads', label: 'La Subs & Salads', hint: 'a footlong Italian' } }),
  // south of the drum canopy: the theatre's box office and the Wine & Spirits at the Vanderpump seam
  bay({ id: 'x-burlesque-box', z0: -40.4, z1: -37.4, wall: 0x14040f, trim: 0xff2f9a, sign: 'fl:box', signH: 0.7, win: 'bar', pool: 0xff6ab8, shop: { kind: 'store', catalog: 'x-burlesque', label: 'X Burlesque Box Office', hint: 'two tickets and a free drink' } }),
  bay({ id: 'flamingo-wine-spirits', z0: -37.4, z1: -34.1, d: 1.7, wall: 0x3a1230, trim: 0xff4fb0, sign: 'fl:wine', signH: 0.78, win: 'bar', style: 'glass', pool: 0xff7ac8, shop: { kind: 'store', catalog: 'flamingo-wine-spirits', label: 'Flamingo Wine & Spirits', hint: 'a frozen daiquiri to go' } }),
];

/** The X Burlesque marquee on the podium above its box office: a black cabinet with the neon sign and a ring of bulbs. */
function xMarquee(b: WorldBuilder, k: Kit): void {
  const SM = A.signMat(b);
  const zc = -38.9;
  const w = 3.0;
  const x = 24.85;
  const y = 7.0;
  k.box(MET(), 0x0c0408, x, y, zc, 0.5, 2.5, w);
  k.box(MET(), 0xff2f9a, x - 0.26, y, zc, 0.04, 2.6, w + 0.12);
  aq(k, A, SM, 'fl:xb', x - 0.3, y, zc, 2.5, 1.25, -Math.PI / 2);
  for (let i = 0; i < 9; i++) {
    const z = zc - w / 2 + 0.2 + (i * (w - 0.4)) / 8;
    for (const dy of [-1.17, 1.17]) k.add(new THREE.BoxGeometry(0.08, 0.08, 0.1), glowMat(), 0xffe8a0, x - 0.3, y + dy, z, 0, 0, 0);
  }
  // a pair of fins down the sides, so it reads as a theatre marquee and not a poster
  for (const s of [-1, 1]) k.box(MET(), 0xff2f9a, x - 0.18, y, zc + s * (w / 2 + 0.05), 0.4, 2.5, 0.1);
}

export function buildFrontageFlamingoEast(b: WorldBuilder): void {
  // the box office's line (crowdLife.ts): a few people along the front of the marquee, facing the window
  lifeSpots.showLines.push({ x: 22.6, y: 0, z: -38.9, yaw: Math.PI / 2, dx: 0, dz: -1, n: 4 });
  const c = new FrontCluster(24, -64, 110);
  for (const s of FRONTS) storefront(b, c.k, A, s, c.pools);
  xMarquee(b, c.k);
  c.flush(b);
}
