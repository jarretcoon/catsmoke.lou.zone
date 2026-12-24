import type { WorldBuilder } from './builder';
import { FrontCluster2, glowText, sg, sgPaint, text, type NFront } from './northFront';
import './fashionShowCatalogs';

/*
 * The Fashion Show's Strip-level restaurant row (north-a): the mall's Strip face (x = −50) carries eight
 * restaurants either side of the glass atrium under The Cloud, and the mall's Sands Ave / Spring Mountain
 * face (z = −420) carries the cigar shop and two quick stops. Each is a data row with its own sign, window
 * dressing, awning and menu (fashionShowCatalogs.ts), built by northFront.ts into a few merged meshes.
 */

const SIGN = {
  camper: sgPaint('fs:camper', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#23402a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f0c24a';
    ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    // a little tent
    ctx.fillStyle = '#f0c24a';
    ctx.beginPath();
    ctx.moveTo(56, 28);
    ctx.lineTo(92, 92);
    ctx.lineTo(20, 92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#23402a';
    ctx.beginPath();
    ctx.moveTo(56, 52);
    ctx.lineTo(70, 92);
    ctx.lineTo(42, 92);
    ctx.closePath();
    ctx.fill();
    text(ctx, 'HAPPY CAMPER', w * 0.58, h * 0.44, 'slab', h * 0.34, w * 0.7, '#f4e9c8');
    text(ctx, 'COCKTAIL BAR  •  FIRE PIT', w * 0.58, h * 0.8, 'sans', h * 0.14, w * 0.66, '#f0c24a');
  }),
  segundo: sg('fs:segundo', 'EL SEGUNDO SOL', { sub: 'COCINA MEXICANA • CANTINA', style: 'slab', fg: '#ffe45e', bg: '#b9301c', look: 'panel', border: '#ffe45e', w: 512, h: 128 }),
  maggianos: sg('fs:maggianos', "Maggiano's", { sub: 'LITTLE ITALY', style: 'serif', fg: '#f6efe0', bg: '#7d1a1a', look: 'panel', border: '#d8b868', w: 512, h: 128 }),
  grille: sg('fs:grille', 'THE CAPITAL GRILLE', { sub: 'FINE STEAKS • WINE', style: 'serif', fg: '#e6d6a2', bg: '#0f2a1b', look: 'panel', border: '#b89a52', w: 512, h: 128 }),
  benihana: sgPaint('fs:benihana', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c4161c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    glowText(ctx, 'BENIHANA', w / 2, h * 0.44, 'block', h * 0.42, w * 0.82, '#ffffff', '#7a0a10');
    text(ctx, 'JAPANESE STEAKHOUSE  •  TEPPANYAKI', w / 2, h * 0.8, 'sans', h * 0.14, w * 0.8, '#ffe6d0');
  }),
  gaucho: sg('fs:gaucho', 'CALPAO GAUCHO', { sub: 'BRAZILIAN STEAKHOUSE', style: 'slab', fg: '#fff3d0', bg: '#1f5b34', look: 'panel', border: '#f2c230', w: 512, h: 128 }),
  ra: sg('fs:ra', 'RA', { sub: 'SUSHI BAR & RESTAURANT', style: 'sans', fg: '#ff4a52', bg: '#0b0b0e', look: 'neon', border: '#ff4a52', w: 512, h: 128 }),
  bbq: sg('fs:bbq', 'BOULEVARD BARBEQUE', { sub: '& WINGS • SMOKED ON SITE', style: 'slab', fg: '#ffd34e', bg: '#4a1a0c', look: 'panel', border: '#e8a030', w: 512, h: 128 }),
  davidoff: sg('fs:davidoff', 'DAVIDOFF', { sub: 'OF GENEVA • CIGARS SINCE 1911', style: 'serif', fg: '#e0c98c', bg: '#140c07', look: 'panel', border: '#9a7a3a', w: 512, h: 128 }),
  dunkin: sgPaint('fs:dunkin', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e0106c';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#ff6a00';
    ctx.fillRect(0, 0, w, 12);
    glowText(ctx, "DUNKIN'", w / 2, h * 0.42, 'block', h * 0.5, w * 0.7, '#ff6a00', '#e0106c');
    text(ctx, 'AMERICA RUNS ON DUNKIN’', w / 2, h * 0.78, 'sans', h * 0.12, w * 0.8, '#ffffff');
  }),
  fat: sg('fs:fat', 'Fat Tuesday', { sub: 'FROZEN DAIQUIRIS TO GO', style: 'script', fg: '#ffe45e', bg: '#471a78', look: 'neon', border: '#46e08a', w: 512, h: 128 }),
};

const F = -49.7; // the mall's Strip face (the mall box edge is x = −50)
const Z_S = -420; // the mall's south face
const BASE = { face: 'E' as const, at: F, d: 0.7, h: 6.4, groundH: 4.3, style: 'glass' as const, noCollider: true };
const BASE_S = { face: 'S' as const, at: Z_S + 0.3, d: 0.7, h: 6.4, groundH: 4.3, style: 'glass' as const, noCollider: true };

const FRONTS: NFront[] = [
  // ---- Strip face, south stretch (south → north)
  { ...BASE, id: 'camper', a0: -426.6, a1: -421.2, wall: 0x23402a, trim: 0xf0c24a, sign: SIGN.camper, signH: 1.0, win: 'bar', patio: 1.9, shop: { kind: 'store', catalog: 'fs-happy-camper', label: 'Happy Camper', hint: 'camp cocktails, a fire pit, s’mores' }, pool: 0xffa850 },
  { ...BASE, id: 'segundo', a0: -432, a1: -426.6, wall: 0x7a2418, trim: 0xffe45e, sign: SIGN.segundo, signH: 1.0, win: 'bar', patio: 1.9, awning: 'awn:orange', shop: { kind: 'store', catalog: 'fs-el-segundo-sol', label: 'El Segundo Sol', hint: 'tacos, guacamole, margaritas' }, pool: 0xff9050 },
  { ...BASE, id: 'maggianos', a0: -437.4, a1: -432, wall: 0x4a1414, trim: 0xd8b868, sign: SIGN.maggianos, signH: 1.0, win: 'diner', awning: 'awn:red', shop: { kind: 'store', catalog: 'fs-maggianos', label: "Maggiano's Little Italy", hint: 'family-style Italian' }, pool: 0xffb070 },
  { ...BASE, id: 'grille', a0: -442.8, a1: -437.4, wall: 0x0f2a1b, trim: 0xb89a52, sign: SIGN.grille, signH: 1.0, win: 'lux', awning: 'awn:green', shop: { kind: 'store', catalog: 'fs-capital-grille', label: 'The Capital Grille', hint: 'dry-aged steaks and a deep wine list' }, pool: 0xffc880 },
  { ...BASE, id: 'benihana', a0: -448.2, a1: -442.8, wall: 0x6e0e12, trim: 0xffffff, sign: SIGN.benihana, signH: 1.0, win: 'diner', awning: 'awn:red', shop: { kind: 'store', catalog: 'fs-benihana', label: 'Benihana', hint: 'teppanyaki, the onion volcano' }, pool: 0xff8060 },
  // ---- Strip face, north stretch (north of the glass atrium)
  { ...BASE, id: 'gaucho', a0: -466.8, a1: -462.4, wall: 0x143a22, trim: 0xf2c230, sign: SIGN.gaucho, signH: 0.95, win: 'bar', awning: 'awn:green', shop: { kind: 'store', catalog: 'fs-calpao-gaucho', label: 'Calpao Gaucho', hint: 'Brazilian rodízio, carved at the table' }, pool: 0xffb060 },
  { ...BASE, id: 'ra', a0: -471.2, a1: -466.8, wall: 0x0b0b0e, trim: 0xff4a52, sign: SIGN.ra, signH: 0.95, win: 'lux', awning: 'awn:black', shop: { kind: 'store', catalog: 'fs-ra-sushi', label: 'RA Sushi', hint: 'rolls, edamame, happy hour' }, pool: 0xff6a70 },
  { ...BASE, id: 'bbq', a0: -475.2, a1: -471.2, wall: 0x3a160a, trim: 0xe8a030, sign: SIGN.bbq, signH: 0.95, win: 'pub', patio: 1.6, awning: 'awn:brown', shop: { kind: 'store', catalog: 'fs-boulevard-bbq', label: 'Boulevard Barbeque & Wings', hint: 'brisket, wings, sweet tea' }, pool: 0xffa050 },
  // ---- Sands Ave / Spring Mountain face of the mall (east → west)
  { ...BASE_S, id: 'fat', a0: -60, a1: -53.6, wall: 0x2e1050, trim: 0x46e08a, sign: SIGN.fat, signH: 1.0, win: 'bar', awning: 'awn:pink', shop: { kind: 'store', catalog: 'fs-fat-tuesday', label: 'Fat Tuesday', hint: 'frozen daiquiris to go, a yard cup' }, pool: 0xc070ff },
  { ...BASE_S, id: 'dunkin', a0: -67.2, a1: -60.6, wall: 0xffffff, trim: 0xe0106c, sign: SIGN.dunkin, signH: 1.0, win: 'cafe', awning: 'awn:orange', shop: { kind: 'store', catalog: 'fs-dunkin', label: "Dunkin'", hint: 'iced coffee, donuts, a quick breakfast' }, pool: 0xffa060 },
  { ...BASE_S, id: 'davidoff', a0: -75.6, a1: -67.8, wall: 0x140c07, trim: 0x9a7a3a, sign: SIGN.davidoff, signH: 1.0, win: 'lux', awning: 'awn:black', shop: { kind: 'store', catalog: 'fs-davidoff', label: 'Davidoff of Geneva', hint: 'fine cigars, a walk-in humidor' }, pool: 0xe0b060 },
];

export function buildFashionShowFront(b: WorldBuilder): void {
  const c = new FrontCluster2(-60, -445, 190);
  for (const s of FRONTS) c.add(b, s);
  c.flush(b);
}

/**
 * The same restaurants along the two sides of a way in, for the true-size map (insideFashion.district.ts), where the mall's street front is a curve:
 * six on the north side looking south, five on the south side looking north, between x0 and x1. `gap` is left free on the south side, after the first.
 */
export function buildFashionRow(b: WorldBuilder, x0: number, x1: number, north: number, south: number, gap: readonly [number, number]): void {
  const c = new FrontCluster2((x0 + x1) / 2, (north + south) / 2, 60);
  const row = (fronts: NFront[], face: 'S' | 'N', at: number, from: number, to: number): void => {
    const w = (to - from) / fronts.length;
    fronts.forEach((s, i) => c.add(b, { ...s, face, at, a0: from + w * i, a1: from + w * (i + 1), patio: undefined }));
  };
  row(FRONTS.slice(0, 6), 'S', north, x0, x1);
  row(FRONTS.slice(6, 7), 'N', south, x0, gap[0]);
  row(FRONTS.slice(7), 'N', south, gap[1], x1);
  c.flush(b);
}
