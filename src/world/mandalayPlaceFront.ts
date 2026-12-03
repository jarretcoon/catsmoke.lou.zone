import type { WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { FrontCluster2, glowText, sg, sgPaint, text, type NFront } from './northFront';
import { neonSign } from './props';
import { signBoard } from './westKit';
import './mandalayPlaceCatalogs';

/*
 * Real fronts for Mandalay Bay's two famous ground-level addresses (storefront engine: northFront.ts):
 * - Mandalay Place: a four-shop row along the casino's north wall, facing the plaza by the Mandalay Bay gate
 *   (Libertine Social, Burger Bar, Hussong's Cantina and a gift shop), under one MANDALAY PLACE board; the
 *   skybridge to Luxor (mandalaySkybridge.ts) lands on the plaza right in front of it.
 * - House of Blues: the rust-and-tin juke-joint front on the casino's west wall, with its sun-face sign, a
 *   corrugated porch roof, a patio with string lights and a walk-up bar. The venue itself is the walk-in
 *   one inside the casino (mandalayInterior.ts); this is the street face of it.
 */

const SIGN = {
  libertine: sg('mp:libertine', 'LIBERTINE SOCIAL', { sub: 'GASTROPUB • COCKTAILS • LATE', style: 'serif', fg: '#f2d28a', bg: '#1c1210', look: 'panel', border: '#d8a83a', w: 512, h: 128 }),
  burger: sg('mp:burger', 'BURGER BAR', { sub: 'SLIDERS • SHAKES • FRIES', style: 'block', fg: '#fff4d0', bg: '#a8201a', look: 'panel', border: '#ffd23a', w: 512, h: 128 }),
  hussongs: sg('mp:hussongs', 'HUSSONG’S CANTINA', { sub: 'MARGARITAS • TACOS • MARIACHI', style: 'slab', fg: '#fff0b8', bg: '#1d5a3a', look: 'panel', border: '#f4c21a', w: 512, h: 128 }),
  gifts: sg('mp:gifts', 'MANDALAY PLACE GIFTS', { sub: 'SHARK PLUSH • TEES • SNACKS', style: 'sans', fg: '#ffffff', bg: '#1d4f7a', look: 'panel', border: '#ffd23a', w: 512, h: 128 }),
  hob: sgPaint('mp:hob', 768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4a1010';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8b02a';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // the sun with a face and rays, the House of Blues mark
    const cx = 110;
    const cy = h * 0.5;
    ctx.fillStyle = '#f2b72a';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a - 0.1) * 58, cy + Math.sin(a - 0.1) * 58);
      ctx.lineTo(cx + Math.cos(a) * 94, cy + Math.sin(a) * 94);
      ctx.lineTo(cx + Math.cos(a + 0.1) * 58, cy + Math.sin(a + 0.1) * 58);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd24a';
    ctx.fill();
    ctx.fillStyle = '#4a1010';
    for (const dx of [-20, 20]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 10, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#4a1010';
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 26, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    glowText(ctx, 'HOUSE OF BLUES', w * 0.6, h * 0.4, 'block', h * 0.34, w * 0.64, '#fff2c8', '#c8281a');
    text(ctx, 'RESTAURANT & BAR • MUSIC HALL', w * 0.6, h * 0.76, 'block', h * 0.11, w * 0.62, '#ffd24a');
  }),
  hobBlade: sgPaint('mp:hob-blade', 160, 384, (ctx, w, h) => {
    ctx.fillStyle = '#e8b02a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4a1010';
    ctx.fillRect(10, 10, w - 20, h - 20);
    glowText(ctx, 'HOUSE', w / 2, h * 0.2, 'block', h * 0.15, w * 0.8, '#fff2c8', '#c8281a');
    glowText(ctx, 'OF', w / 2, h * 0.36, 'block', h * 0.1, w * 0.5, '#ffd24a', '#c8281a');
    glowText(ctx, 'BLUES', w / 2, h * 0.52, 'block', h * 0.15, w * 0.8, '#fff2c8', '#c8281a');
    text(ctx, 'LIVE MUSIC', w / 2, h * 0.7, 'block', h * 0.07, w * 0.8, '#ffd24a');
    text(ctx, 'NIGHTLY', w / 2, h * 0.79, 'block', h * 0.07, w * 0.8, '#ffd24a');
    text(ctx, 'FOUNDATION', w / 2, h * 0.9, 'block', h * 0.05, w * 0.8, '#e8b02a');
    text(ctx, 'ROOM', w / 2, h * 0.95, 'block', h * 0.05, w * 0.8, '#e8b02a');
  }),
};

// ---- Mandalay Place: the casino's north wall (z 648), shops face north onto the plaza
const MP = { face: 'N' as const, at: 647.3, d: 0.7, h: 5.8, groundH: 3.9 };

const FRONTS: NFront[] = [
  // the north-door canopy takes x -79.5 … -71; the row starts east of it. Local x grows toward -x on an N face, a0 < a1 are world x.
  { ...MP, id: 'mp-libertine', a0: -69.8, a1: -63.8, wall: 0x2a1a14, trim: 0xd8a83a, sign: SIGN.libertine, signH: 1.0, win: 'pub', style: 'stucco', awning: 'awn:black', patio: 2.0, shop: { kind: 'bar', catalog: 'mp-libertine', label: 'Libertine Social', hint: 'smoked old fashioneds, shared plates' }, pool: 0xffc890 },
  { ...MP, id: 'mp-burger', a0: -63.6, a1: -57.6, wall: 0x9a1c14, trim: 0xf4e8c8, sign: SIGN.burger, signH: 1.0, win: 'diner', style: 'stucco', awning: 'awn:red', shop: { kind: 'store', catalog: 'mp-burger-bar', label: 'Burger Bar', hint: 'sliders, truffle fries, a thick shake' }, pool: 0xffb070 },
  { ...MP, id: 'mp-hussongs', a0: -57.4, a1: -51.4, wall: 0x1b5a36, trim: 0xf4c21a, sign: SIGN.hussongs, signH: 1.0, win: 'bar', style: 'stucco', awning: 'awn:green', patio: 2.0, shop: { kind: 'bar', catalog: 'mp-hussongs', label: 'Hussong’s Cantina', hint: 'margaritas, tacos, the mariachi band' }, pool: 0xffe0a0 },
  { ...MP, id: 'mp-gifts', a0: -51.2, a1: -47.0, wall: 0x244e72, trim: 0xffd23a, sign: SIGN.gifts, signH: 0.9, win: 'plush', style: 'stucco', awning: 'awn:navy', shop: { kind: 'store', catalog: 'mp-gifts', label: 'Mandalay Place Gifts', hint: 'shark plush, a skybridge snow globe' }, pool: 0xd8e8ff },
  // ---- House of Blues: the casino's west wall (x -84), the front looks west onto the plaza
  { id: 'hob', face: 'W', at: -84.9, a0: 649.3, a1: 659.3, d: 0.9, h: 8.6, groundH: 4.4, wall: 0x6a3418, trim: 0xe8b02a, sign: SIGN.hob, signH: 1.8, win: 'bar', style: 'stucco', blade: SIGN.hobBlade, patio: 3.4, doorAt: 654.3, shop: { kind: 'bar', catalog: 'mp-hob', label: 'House of Blues', hint: 'bourbon, fried chicken, the band is warming up' }, pool: 0xffa860 },
];

export function buildMandalayPlaceFront(b: WorldBuilder): void {
  const c = new FrontCluster2(-66, 650, 170);
  for (const s of FRONTS) c.add(b, s);
  c.flush(b);

  // ---- one MANDALAY PLACE board over the whole row, on the casino wall above the shop signs
  signBoard(b, 'MANDALAY PLACE', '#10141c', '#f4e9cf', 13, 1.3, -58.4, 7.9, 647.12, Math.PI, 'SHOPS • DINING • SKYBRIDGE TO LUXOR', 0.16);

  // ---- House of Blues: the corrugated tin porch roof over the patio, posts, string of bulbs, a marquee
  const k = new Kit();
  const tin = vcMat(0.6, 0.35);
  const wood = vcMat(0.9);
  const z0 = 649.6;
  const z1 = 659.0;
  const zm = (z0 + z1) / 2;
  // roof sloping down away from the wall (+rz lowers the -x side)
  k.box(tin, 0x8a4a2a, -86.9, 4.55, zm, 4.2, 0.1, z1 - z0 + 0.6, 0, 0, 0.1);
  for (let z = z0; z <= z1 + 0.01; z += 0.9) k.box(tin, 0x6a3418, -86.9, 4.62, z, 4.2, 0.07, 0.12, 0, 0, 0.1);
  for (const z of [z0 + 0.3, zm - 2.0, zm + 2.0, z1 - 0.3]) {
    k.cyl(wood, 0x3a2412, -88.6, 2.1, z, 0.1, 0.12, 4.2, 8);
    k.box(wood, 0x3a2412, -86.9, 4.3, z, 4.0, 0.14, 0.14, 0, 0, 0.1);
  }
  // a rusty rail of bulbs along the roof's lip
  for (let z = z0; z <= z1 + 0.01; z += 0.75) k.box(vcMat(0.4), 0xfff0c8, -88.9, 4.2, z, 0.12, 0.12, 0.12);
  const meshes = k.flush(b.root);
  for (const m of meshes) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  b.add(neonSign('LIVE TONIGHT', '#10141c', '#ff6a3a', 3.4, 0.62, 'THE BLUES NEVER STOPS', 0.08), -88.9, 3.65, zm, -Math.PI / 2);
}
