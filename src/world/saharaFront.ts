import type { WorldBuilder } from './builder';
import { FrontCluster2, glowText, NA, sg, sgPaint, text, type NFront } from './northFront';

/*
 * The SAHARA's street frontage (north-a): the restaurant row along the podium's Sahara Ave face (the
 * Casbar Lounge, Chickie's & Pete's Crab House, Bazaar Meat by José Andrés) and the two Strip-side bars
 * under the lattice (Beers & Bets, 800° Woodfired Kitchen). The big roof lettering and the lobby are in
 * saharaDistrict.ts; these are the doors, glass, awnings and name bands a person walking past sees.
 * The podium's north face is z −917.5 (facing Sahara Ave), its Strip face is x = 27 (facing west).
 */

const S_CASBAR = sg('sa:casbar', 'THE CASBAR', { sub: 'LOUNGE • COCKTAILS', style: 'deco', fg: '#ffb35a', bg: '#150c08', look: 'neon', border: '#e8c08a', w: 512, h: 128 });
const S_CHICKIES = sgPaint('sa:chickies', 768, 160, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#d6202a');
  g.addColorStop(1, '#a8141c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  // the crab: a round red body with claws up, drawn in white outline
  const cx = 92;
  const cy = h * 0.52;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 40, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d6202a';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 32, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 34, cy - 4);
    ctx.quadraticCurveTo(cx + s * 56, cy - 28, cx + s * 40, cy - 46);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 30, cy + 14 + i * 7);
      ctx.lineTo(cx + s * 56, cy + 24 + i * 9);
      ctx.stroke();
    }
  }
  text(ctx, "Chickie's & Pete's", w * 0.6, h * 0.42, 'script', h * 0.5, w * 0.62, '#ffffff', '#6a0a10', 5);
  text(ctx, 'CRAB HOUSE  •  SPORTS BAR', w * 0.6, h * 0.8, 'sans', h * 0.17, w * 0.58, '#ffe6c8');
});
const S_BAZAAR = sg('sa:bazaar', 'BAZAAR MEAT', { sub: 'BY JOSÉ ANDRÉS', style: 'slab', fg: '#f2efe8', bg: '#1a1210', look: 'panel', border: '#e0b070', w: 512, h: 128 });
const S_BEERS = sgPaint('sa:beers', 512, 128, (ctx, w, h) => {
  ctx.fillStyle = '#141418';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffb020';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  glowText(ctx, 'BEERS & BETS', w / 2, h * 0.42, 'block', h * 0.44, w * 0.86, '#ffffff', '#ffb020');
  text(ctx, 'SPORTS BAR • THE STRIP’S NORTH END', w / 2, h * 0.8, 'sans', h * 0.15, w * 0.8, '#ffcf70');
});
const S_800 = sg('sa:800', '800° DEGREES', { sub: 'WOODFIRED KITCHEN', style: 'sans', fg: '#ff5a2a', bg: '#141414', look: 'channel', border: '#ffb090', w: 512, h: 128 });

const Z_PODIUM_N = -917.5;
const FRONTS: NFront[] = [
  // Sahara Ave face, west → east along the sidewalk: the Casbar, Chickie's, Bazaar Meat
  { id: 'casbar', face: 'N', at: Z_PODIUM_N - 0.1, a0: 31, a1: 45, d: 0.4, h: 6.4, groundH: 4.3, wall: 0x1a1410, trim: 0xb88a4a, sign: S_CASBAR, signH: 0.95, win: 'bar', style: 'glass', noCollider: true, awning: 'awn:black', shop: { kind: 'store', catalog: 'casbar', label: 'The Casbar Lounge', hint: 'smoked old fashioned, a jazz trio' }, pool: 0xffb060 },
  { id: 'chickies', face: 'N', at: Z_PODIUM_N - 0.1, a0: 45, a1: 58, d: 0.4, h: 6.4, groundH: 4.3, wall: 0x1a2a4a, trim: 0xd6202a, sign: S_CHICKIES, signH: 1.25, win: 'pub', style: 'glass', noCollider: true, awning: 'awn:red', patio: 2.3, shop: { kind: 'store', catalog: 'chickies-pete', label: "Chickie's & Pete's Crab House", hint: 'crabfries, steamed crabs, the game' }, pool: 0xff7a5a },
  { id: 'bazaar', face: 'N', at: Z_PODIUM_N - 0.1, a0: 58, a1: 72, d: 0.4, h: 6.4, groundH: 4.3, wall: 0x1a1210, trim: 0x6a4424, sign: S_BAZAAR, signH: 1.0, win: 'lux', style: 'glass', noCollider: true, awning: 'awn:brown', shop: { kind: 'store', catalog: 'bazaar-meat', label: 'Bazaar Meat by José Andrés', hint: 'jamón carved at the door, wood-fired steak' }, pool: 0xffa060 },
  // Strip face (facing west under the lattice): Beers & Bets south of the pylon, 800° at the south corner
  { id: 'beers', face: 'W', at: 26.88, a0: -917.3, a1: -909.3, d: 0.4, h: 6.4, groundH: 4.3, wall: 0x141418, trim: 0xffb020, sign: S_BEERS, signH: 0.95, win: 'pub', style: 'glass', noCollider: true, shop: { kind: 'store', catalog: 'beers-bets', label: 'Beers & Bets', hint: 'draft towers, wings, the game' }, pool: 0xffc060 },
  { id: '800', face: 'W', at: 26.88, a0: -893.8, a1: -888.3, d: 0.4, h: 6.0, groundH: 4.3, wall: 0x241410, trim: 0xff5a2a, sign: S_800, signH: 0.95, win: 'pizza', style: 'glass', noCollider: true, shop: { kind: 'store', catalog: '800-degrees', label: '800° Woodfired Kitchen', hint: 'Neapolitan pizza in ninety seconds' }, pool: 0xff8a50 },
];

export function buildSaharaFront(b: WorldBuilder): void {
  void NA;
  const c = new FrontCluster2(50, -910, 240);
  for (const s of FRONTS) c.add(b, s);
  c.flush(b);
}
