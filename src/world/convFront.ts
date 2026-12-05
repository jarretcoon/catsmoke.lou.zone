import type { WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { FrontCluster2, glowText, sg, sgPaint, text, type NFront } from './northFront';
import { neonSign } from './props';
import './convFrontCatalogs';
import { buildNorthStreetShops } from './northStreetShops';

/*
 * The Convention Center Dr strip row (north-a). The Encore's self-park (x 28…70, z −566…−604) turns a blank
 * striped wall to the Strip; this puts the little street-level businesses of the real block in front of it,
 * south → north: Strip Liquor, Tacos El Gordo (with its trompo counter, the hand-painted pig-and-moustache
 * sign and the line down the sidewalk), Tacos El Pastor, Luna Lounge and the Siegel Suites office, with the
 * Siegel / Rita Suites pylon standing at the corner by Convention Center Dr. The data rows are northFront.ts
 * fronts; the extras (counter, rope line, people in the queue, pylon) are built here.
 */

const HALF_PI = Math.PI / 2;

const SIGN = {
  liquor: sg('cv:liquor', 'STRIP LIQUOR', { sub: 'BEER • WINE • SPIRITS • LOTTERY • OPEN LATE', style: 'block', fg: '#ffffff', bg: '#0b4a2a', look: 'panel', border: '#ffd23a', w: 512, h: 128 }),
  gordo: sgPaint('cv:gordo', 768, 224, (ctx, w, h) => {
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd23a';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // the mascot: a round, mustachioed cook in a toque
    const cx = 112;
    const cy = h * 0.54;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - 52, cy - 104, 104, 54, 14);
    ctx.fill();
    for (const dx of [-38, 0, 38]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 104, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f0c08a';
    ctx.beginPath();
    ctx.arc(cx, cy, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e46a5a';
    for (const dx of [-42, 42]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 12, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1c1210';
    for (const dx of [-24, 24]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 12, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(cx - 22, cy + 22, 26, 11, -0.25, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy + 22, 26, 11, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a2a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy + 30, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    glowText(ctx, 'TACOS EL GORDO', w * 0.6, h * 0.42, 'block', h * 0.4, w * 0.62, '#ffffff', '#5a0a14');
    text(ctx, 'ESTILO TIJUANA • B.C.', w * 0.6, h * 0.78, 'block', h * 0.14, w * 0.58, '#ffe45e');
  }),
  gordoBlade: sgPaint('cv:gordo-blade', 160, 384, (ctx, w, h) => {
    ctx.fillStyle = '#ffd23a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(10, 10, w - 20, h - 20);
    glowText(ctx, 'TACOS', w / 2, h * 0.22, 'block', h * 0.16, w * 0.82, '#ffffff', '#5a0a14');
    text(ctx, 'ADOBADA', w / 2, h * 0.42, 'block', h * 0.07, w * 0.8, '#ffe45e');
    text(ctx, 'ASADA', w / 2, h * 0.52, 'block', h * 0.07, w * 0.8, '#ffe45e');
    text(ctx, 'LENGUA', w / 2, h * 0.62, 'block', h * 0.07, w * 0.8, '#ffe45e');
    text(ctx, 'MULITAS', w / 2, h * 0.72, 'block', h * 0.07, w * 0.8, '#ffe45e');
    glowText(ctx, 'EL GORDO', w / 2, h * 0.88, 'block', h * 0.1, w * 0.84, '#ffffff', '#5a0a14');
  }),
  pastor: sg('cv:pastor', 'TACOS EL PASTOR', { sub: 'AL PASTOR • ASADA • TORTAS • OPEN 3 A.M.', style: 'slab', fg: '#fff4d0', bg: '#1f6a2a', look: 'panel', border: '#e8452a', w: 512, h: 128 }),
  luna: sg('cv:luna', 'LUNA LOUNGE', { sub: 'COLD BEER • VIDEO POKER • KARAOKE', style: 'script', fg: '#c8d4ff', bg: '#0c0c24', look: 'neon', border: '#8a9aff', w: 512, h: 128 }),
  siegel: sg('cv:siegel', 'SIEGEL SUITES', { sub: 'EXTENDED STAY • WEEKLY RATES • OFFICE', style: 'sans', fg: '#ffffff', bg: '#1d4f9a', look: 'panel', border: '#ffd23a', w: 512, h: 128 }),
};

// the bodies hug the garage's Strip wall (x 28); the fronts look west onto the sidewalk
const ROW = { face: 'W' as const, at: 27.0, d: 1.0, h: 5.8, groundH: 3.9 };

const FRONTS: NFront[] = [
  { ...ROW, id: 'liquor', a0: -573.0, a1: -566.6, wall: 0x0b3a22, trim: 0xffd23a, sign: SIGN.liquor, signH: 1.0, win: 'shop', style: 'glass', awning: 'awn:green', shop: { kind: 'store', catalog: 'cv-strip-liquor', label: 'Strip Liquor', hint: 'tallboys, minis, a lottery ticket' }, pool: 0xb8ffc8 },
  { ...ROW, id: 'gordo', a0: -582.6, a1: -573.2, groundH: 3.5, h: 6.0, wall: 0xb40e28, trim: 0xffd23a, sign: SIGN.gordo, signH: 1.8, win: 'chicken', style: 'stucco', blade: SIGN.gordoBlade, doorAt: -575.4, shop: { kind: 'store', catalog: 'cv-tacos-el-gordo', label: 'Tacos El Gordo', hint: 'adobada, asada, mulitas — the line moves' }, pool: 0xffb070 },
  { ...ROW, id: 'pastor', a0: -588.8, a1: -582.8, wall: 0x1b5c26, trim: 0xe8452a, sign: SIGN.pastor, signH: 1.0, win: 'diner', style: 'stucco', awning: 'awn:green', shop: { kind: 'store', catalog: 'cv-tacos-el-pastor', label: 'Tacos El Pastor', hint: 'pineapple off the spit, open late' }, pool: 0xffc890 },
  { ...ROW, id: 'luna', a0: -595.0, a1: -589.0, wall: 0x0a0a1c, trim: 0x8a9aff, sign: SIGN.luna, signH: 1.0, win: 'pub', style: 'stucco', awning: 'awn:navy', shop: { kind: 'bar', catalog: 'cv-luna-lounge', label: 'Luna Lounge', hint: 'dive bar, video poker, karaoke' }, pool: 0x9aa8ff },
  { ...ROW, id: 'siegel', a0: -603.4, a1: -595.2, wall: 0x2a4a7a, trim: 0xffd23a, sign: SIGN.siegel, signH: 1.0, win: 'lobby', style: 'stucco', awning: 'awn:navy', shop: { kind: 'store', catalog: 'cv-siegel-suites', label: 'Siegel Suites', hint: 'weekly rates, key at the desk' }, pool: 0xd8e0ff },
];

export function buildConvFront(b: WorldBuilder): void {
  const c = new FrontCluster2(27, -585, 150);
  for (const s of FRONTS) c.add(b, s);
  c.flush(b);

  const k = new Kit();
  const steel = vcMat(0.35, 0.7);
  const cloth = vcMat(0.85);
  const matte = vcMat(0.7);

  // ---- Tacos El Gordo's counter: a stainless prep counter on the sidewalk with the trompo (the spit of al pastor)
  const gz = -578.2;
  k.box(steel, 0xc6c9ce, 26.4, 0.55, gz, 0.8, 1.1, 6.2);
  k.box(matte, 0x6a1a14, 26.4, 1.12, gz, 0.92, 0.06, 6.3);
  // the trompo: a vertical spit, a tower of marinated pork topped with a pineapple
  k.cyl(steel, 0x9aa0a8, 26.4, 1.55, gz - 2.2, 0.03, 0.03, 0.9, 6);
  k.cyl(matte, 0xb84a1c, 26.4, 1.75, gz - 2.2, 0.17, 0.26, 1.05, 12);
  k.cyl(matte, 0xe8b02a, 26.4, 2.4, gz - 2.2, 0.1, 0.12, 0.26, 10);
  // a flat top, tortillas and bowls of salsa
  k.box(steel, 0x2a2c30, 26.4, 1.17, gz + 0.6, 0.7, 0.06, 1.5);
  for (const [dz, col] of [[-1.1, 0xc8281a], [-0.7, 0x2a7a2a], [-0.3, 0xe8b02a]] as const) k.cyl(matte, col, 26.5, 1.2, gz + 2.1 + dz, 0.12, 0.14, 0.12, 8);
  // red-and-white awning over the counter
  k.box(cloth, 0xc8102e, 26.7, 2.95, gz, 1.5, 0.08, 6.6, 0, 0, 0.18);
  for (let i = -3; i <= 3; i++) k.box(cloth, 0xffffff, 26.7, 2.97, gz + i * 0.9, 1.5, 0.09, 0.45, 0, 0, 0.18);
  for (const dz of [-3.3, 3.3]) k.box(steel, 0x2a2a2e, 26.05, 1.5, gz + dz, 0.07, 3.0, 0.07);

  // ---- the line: stanchions and a rope down the sidewalk, queue running south past Strip Liquor
  const post = vcMat(0.3, 0.8);
  const rope = vcMat(0.7);
  const x = 25.4;
  const z0 = -573.4;
  const z1 = -566.8;
  for (let z = z0; z <= z1 + 0.01; z += 1.65) {
    k.cyl(post, 0xc9ccd2, x, 0.48, z, 0.03, 0.04, 0.96, 8);
    k.cyl(post, 0xc9ccd2, x, 0.02, z, 0.17, 0.17, 0.04, 10);
    if (z + 1.65 <= z1 + 0.01) k.box(rope, 0xc8102e, x, 0.88, z + 0.825, 0.04, 0.06, 1.65);
  }
  // a hand-lettered "line starts here" board
  k.box(matte, 0x1a1a1e, x, 0.65, z0 - 0.6, 0.06, 1.1, 0.9);
  const meshes = k.flush(b.root);
  for (const m of meshes) {
    m.castShadow = false;
    m.receiveShadow = true;
  }
  b.collider(26.0, 26.8, gz - 3.1, gz + 3.1, 0, 1.1, true);
  b.add(neonSign('LINE STARTS HERE', '#1a1a1e', '#ffe45e', 0.85, 0.5, undefined, 0.04), x - 0.04, 0.72, z0 - 0.6, -HALF_PI);

  // ---- the people in it: tourists with a one-step route shuffle forward and back
  const queue: Array<[number, number]> = [
    [26.35, -574.6],
    [26.35, -573.0],
    [26.35, -571.5],
    [26.35, -570.1],
    [26.35, -568.8],
    [26.35, -567.6],
  ];
  const props = ['bag', 'camera', 'none', 'yard-drink', 'none', 'bag'] as const;
  queue.forEach(([qx, qz], i) => b.crowd.tourists.push({ pts: [[qx, qz], [qx, qz + 0.35]], prop: props[i] }));

  // ---- Strip Liquor's OPEN sign in the window
  b.add(neonSign('OPEN', '#0a0a0a', '#ff3a3a', 0.9, 0.4, undefined, 0.04), 26.92, 2.7, -568.4, -HALF_PI);

  // ---- the Siegel / Rita Suites pylon at the corner by Convention Center Dr
  const px = 25.8;
  const pz = -604.5;
  const pk = new Kit();
  pk.box(steel, 0x34363c, px, 4.6, pz, 0.45, 9.2, 0.45);
  pk.box(steel, 0x34363c, px, 9.3, pz, 0.7, 0.18, 4.6);
  const pm = pk.flush(b.root);
  for (const m of pm) m.castShadow = true;
  b.collider(px - 0.3, px + 0.3, pz - 0.3, pz + 0.3, 0, 9.2, true);
  b.add(neonSign('SIEGEL SUITES', '#10306a', '#ffd23a', 4.2, 1.3, 'EXTENDED STAY • WEEKLY', 0.15), px - 0.38, 7.9, pz, -HALF_PI);
  b.add(neonSign('RITA SUITES', '#5a1042', '#ffe0f2', 4.2, 1.1, 'WEEKLY RATES • FREE WI-FI', 0.15), px - 0.38, 6.3, pz, -HALF_PI);
  b.zone('Convention Center Dr row (Tacos El Gordo, Strip Liquor, Luna Lounge)', 19, 28, -604, -566);

  // the Big Bus stop's tickets and the LIV Beach ticket window, farther north on the Strip (northStreetShops.ts)
  buildNorthStreetShops(b);
}
