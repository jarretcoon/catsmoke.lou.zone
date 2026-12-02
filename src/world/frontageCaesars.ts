import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { ShopAtlas } from './frontAtlas';
import { aq, FrontCluster, storefront, type FrontShop } from './frontKit';
import { glowMat, vcMat, type Kit } from './interiorKit';
import './frontageCatalogs';
import './caesarsCatalogs';

/*
 * Caesars Palace's Strip side (north-b, slice 4).
 *
 * The forecourt: Cafe Americano with its Terraza roof deck on the south lawn, then the colonnade's bays
 * in front of the casino wall: Brioche by Guy Savoy, Cleopatra's Barge and the Race & Sports Book.
 * On the Forum Shops' Strip entrance the plain panels beside the arch get Bucherer 1888 with its TimeDome
 * clock, Baccarat and Casa Fuente (reference/caesars). Hell's Kitchen and the Mojito Hut are already in
 * frontageFlamingoSpring.ts.
 */

const A = new ShopAtlas('frontCaesars', 2048, 2048);
const M = () => vcMat(0.7);
const MET = () => vcMat(0.35, 0.7);
const GOLD = 0xd9a93e;

const sg = (name: string, o: Parameters<ShopAtlas['sign']>[1]) => A.sign(name, o);
sg('cz:americano', { text: 'CAFE AMERICANO', sub: 'ITALIAN COFFEE • GELATO', style: 'slab', fg: '#fff6e0', bg: '#6a1018', look: 'panel', border: '#e8c860', w: 768, h: 160 });
sg('cz:terraza', { text: 'TERRAZA', sub: 'BY CAFE AMERICANO', style: 'block', fg: '#ffe8b0', bg: '#2a0c10', look: 'neon', border: '#e8c860', w: 512, h: 192 });
sg('cz:brioche', { text: 'BRIOCHE', sub: 'BY GUY SAVOY', style: 'slab', fg: '#fff0d0', bg: '#2a1c12', look: 'panel', border: '#d9a93e', w: 512, h: 192 });
sg('cz:barge', { text: 'CLEOPATRA’S BARGE', sub: 'THE FLOATING LOUNGE', style: 'slab', fg: '#ffe9a0', bg: '#0c3a46', look: 'neon', border: '#d9a93e', w: 768, h: 160 });
sg('cz:sports', { text: 'RACE & SPORTS BOOK', sub: 'CAESARS PALACE', style: 'block', fg: '#ffffff', bg: '#0a1a3a', look: 'neon', border: '#d9a93e', w: 768, h: 160 });
sg('cz:bucherer', { text: 'BUCHERER 1888', sub: 'TIMEDOME', style: 'slab', fg: '#f2d890', bg: '#0e2a1e', look: 'panel', border: '#d9a93e', w: 768, h: 160 });
sg('cz:baccarat', { text: 'BACCARAT', sub: 'CRYSTAL', style: 'slab', fg: '#ffffff', bg: '#0c0c10', look: 'panel', border: '#c0c0d0', w: 512, h: 160 });
sg('cz:fuente', { text: 'CASA FUENTE', sub: 'CIGARS', style: 'slab', fg: '#ffe0a0', bg: '#3a1c0c', look: 'panel', border: '#d9a93e', w: 512, h: 160 });
A.reg('cz:clock', 256, 256, (ctx, w, h) => {
  const cx = w / 2;
  const cy = h / 2;
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, w / 2);
  g.addColorStop(0, '#fff4d8');
  g.addColorStop(0.82, '#f2e4bc');
  g.addColorStop(1, '#d9a93e');
  ctx.fillStyle = '#0e2a1e';
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(cx, cy, w / 2 - 6, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#b8862a';
  ctx.stroke();
  ctx.strokeStyle = '#2a2418';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (w / 2 - 24), cy + Math.sin(a) * (w / 2 - 24));
    ctx.lineTo(cx + Math.cos(a) * (w / 2 - (i % 3 === 0 ? 42 : 34)), cy + Math.sin(a) * (w / 2 - (i % 3 === 0 ? 42 : 34)));
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath(); // hour hand near ten
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(-2.62) * 58, cy + Math.sin(-2.62) * 58);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); // minute hand near two
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(-0.52) * 86, cy + Math.sin(-0.52) * 86);
  ctx.stroke();
  ctx.fillStyle = '#b8862a';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2418';
  ctx.font = '700 17px serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUCHERER', cx, cy - 36);
});

type Bay = Partial<FrontShop> & Pick<FrontShop, 'id' | 'z0' | 'z1' | 'wall' | 'trim' | 'sign' | 'win'>;

const FRONTS: FrontShop[] = [
  // the forecourt cafe, with its roof deck over the plaza (Terraza)
  { side: 'W', xf: 45, d: 5.5, h: 8.4, groundH: 4.1, signH: 0.8, style: 'glass', patio: 3.2, topSign: 'cz:terraza', topSignH: 1.0, id: 'cafe-americano', z0: -30, z1: -22, wall: 0xece3cf, trim: 0x8a1426, sign: 'cz:americano', win: 'cafe', pool: 0xffd8a0, shop: { kind: 'store', catalog: 'cafe-americano', label: 'Cafe Americano & Terraza', hint: 'an espresso and a gelato' } } satisfies Bay,
  // the colonnade's bays, flat on the casino wall between the columns
  { side: 'W', xf: 55.9, d: 0.5, h: 6.4, groundH: 4.2, signH: 0.8, style: 'glass', id: 'brioche', z0: -61.9, z1: -57.9, wall: 0x2a1c12, trim: 0xd9a93e, sign: 'cz:brioche', win: 'cafe', pool: 0xffd8a0, shop: { kind: 'store', catalog: 'brioche-guy-savoy', label: 'Brioche by Guy Savoy', hint: 'a warm croissant' } } satisfies Bay,
  { side: 'W', xf: 55.9, d: 0.5, h: 6.4, groundH: 4.2, signH: 0.8, style: 'glass', id: 'cleopatras-barge', z0: -71.2, z1: -66.4, wall: 0x0c3a46, trim: 0xd9a93e, sign: 'cz:barge', win: 'bar', pool: 0x8affea, shop: { kind: 'store', catalog: 'cleopatras-barge', label: 'Cleopatra’s Barge', hint: 'a Queen of the Nile' } } satisfies Bay,
  { side: 'W', xf: 55.9, d: 0.5, h: 6.4, groundH: 4.2, signH: 0.8, style: 'glass', id: 'sports-book', z0: -79.6, z1: -73.2, wall: 0x0a1a3a, trim: 0xd9a93e, sign: 'cz:sports', win: 'bar', pool: 0x7ab0ff, shop: { kind: 'store', catalog: 'caesars-sportsbook', label: 'Caesars Palace Race & Sports Book', hint: 'a parlay ticket' } } satisfies Bay,
];

/** The Terraza on the cafe's roof: a low rail, round tables and cream umbrellas over the plaza. */
function terraza(b: WorldBuilder, k: Kit): void {
  const x0 = -50.5;
  const x1 = -45;
  const z0 = -29.9;
  const z1 = -22.1;
  const y = 8.4;
  const rail = MET();
  k.box(rail, 0xece3cf, (x0 + x1) / 2, y + 0.5, z0, x1 - x0, 0.06, 0.06);
  k.box(rail, 0xece3cf, (x0 + x1) / 2, y + 0.5, z1, x1 - x0, 0.06, 0.06);
  k.box(rail, 0xece3cf, x1, y + 0.5, (z0 + z1) / 2, 0.06, 0.06, z1 - z0);
  for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 6) k.cyl(rail, 0xece3cf, x1, y + 0.25, z, 0.03, 0.03, 0.5, 5);
  for (let i = 0; i < 3; i++) {
    const z = z0 + 1.4 + i * 2.5;
    const x = -47.6;
    k.cyl(M(), 0x6a1018, x, y + 0.37, z, 0.5, 0.5, 0.05, 10);
    k.cyl(M(), 0x6a1018, x, y + 0.2, z, 0.05, 0.05, 0.4, 5);
    k.cyl(M(), 0xece3cf, x, y + 1.15, z, 0.04, 0.04, 2.3, 5);
    k.add(new THREE.ConeGeometry(1.4, 0.55, 10), M(), 0xf4ead0, x, y + 2.35, z);
    for (const s of [-1, 1]) k.cyl(M(), 0x2a2a30, x, y + 0.24, z + s * 0.8, 0.2, 0.2, 0.05, 8);
  }
}

/** The Forum Shops' Strip windows on the plain panels beside the arch (the wall face is at x = -25.5). */
function forumWindows(b: WorldBuilder, k: Kit, c: FrontCluster): void {
  const SM = A.signMat(b);
  const WM = A.winMat(b);
  const X = -25.46;
  const gold = M();
  const pier = (zc: number, w: number, h: number, win: string, sign: string, signW: number, signH: number): void => {
    // a gold-framed display window with its name panel over it, flat on the wall
    k.box(gold, 0x2a2418, X + 0.02, 1.9, zc, 0.06, 3.2, w + 0.3);
    aq(k, A, WM, `win:${win}`, X + 0.07, 1.9, zc, w, h, Math.PI / 2, 0, 0xd8d8d8);
    k.box(gold, GOLD, X + 0.06, 3.7, zc, 0.1, 0.12, w + 0.5);
    k.box(gold, 0x1a1a1e, X + 0.06, 4.28, zc, 0.1, 0.98, signW + 0.3);
    aq(k, A, SM, sign, X + 0.13, 4.28, zc, signW, signH, Math.PI / 2);
    for (const s of [-1, 1]) k.box(gold, GOLD, X + 0.07, 2.0, zc + (s * (w + 0.3)) / 2, 0.12, 3.5, 0.12);
  };
  // Bucherer 1888 at the south side of the arch, under its gold-ringed TimeDome clock
  pier(-159, 4.8, 2.8, 'jewelry', 'cz:bucherer', 4.6, 0.8);
  aq(k, A, SM, 'cz:clock', X + 0.1, 6.9, -159, 3.6, 3.6, Math.PI / 2);
  k.add(new THREE.TorusGeometry(1.88, 0.1, 6, 40), gold, GOLD, X + 0.1, 6.9, -159, Math.PI / 2, 0, 0);
  k.add(new THREE.SphereGeometry(0.34, 10, 8), glowMat(), 0xffe8b0, X + 0.2, 6.9, -159);
  // Baccarat and Casa Fuente on the north side
  pier(-142.8, 2.4, 2.8, 'lux', 'cz:baccarat', 2.3, 0.72);
  pier(-139.6, 2.4, 2.8, 'shop', 'cz:fuente', 2.3, 0.72);
  c.pools.add(-22.6, -159, 5.4, 4.6, 0xffd890);
  c.pools.add(-22.6, -141.2, 5.6, 4.6, 0xffd0a0);
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(-22.4, 0, -159), radius: 2.8, label: 'Bucherer 1888 TimeDome', catalog: 'bucherer', hint: 'a Swiss chronograph' });
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(-22.4, 0, -142.8), radius: 2.2, label: 'Baccarat Crystal', catalog: 'baccarat', hint: 'a crystal flute' });
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(-22.4, 0, -139.6), radius: 2.2, label: 'Casa Fuente', catalog: 'casa-fuente', hint: 'a hand-rolled Churchill' });
  b.zone('Bucherer 1888 TimeDome', -26, -20, -162, -156);
  b.zone('Baccarat • Casa Fuente', -26, -20, -144, -138);
}

export function buildFrontageCaesars(b: WorldBuilder): void {
  const c = new FrontCluster(-40, -52, 100);
  for (const s of FRONTS) storefront(b, c.k, A, s, c.pools);
  terraza(b, c.k);
  c.flush(b);
  const f = new FrontCluster(-25, -150, 70);
  forumWindows(b, f.k, f);
  f.flush(b);
}
