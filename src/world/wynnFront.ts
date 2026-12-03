import type { WorldBuilder } from './builder';
import { FrontCluster2, glowText, sg, sgPaint, text, type NFront } from './northFront';
import './wynnFrontCatalogs';

/*
 * Wynn Plaza and the Encore wall (north-a). Seven boutiques line the north edge of the Wynn entrance plaza,
 * facing south toward the porte-cochère: Chanel, Gucci, Hermès, Rolex, Watches of Switzerland, Tiffany & Co.
 * and Urth Caffé. Six venue entrances open onto the Strip from the Encore's west wall: Mizumi, Casa Playa,
 * Cipriani, Pisces, Parasol Down and Wazuzu. Both rows are data rows for northFront.ts with their own
 * signs, glass, awnings and menus (wynnFrontCatalogs.ts); the casino doors and the Encore lettering stay
 * where encoreInterior.ts and northStrip.ts put them.
 */

const SIGN = {
  chanel: sg('wy:chanel', 'CHANEL', { style: 'thin', fg: '#ffffff', bg: '#0b0b0b', look: 'channel', border: '#ffffff', w: 512, h: 128 }),
  gucci: sg('wy:gucci', 'GUCCI', { style: 'serif', fg: '#e8d49a', bg: '#10281c', look: 'panel', border: '#b8984a', w: 512, h: 128 }),
  hermes: sgPaint('wy:hermes', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e8701d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fff2e0';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    glowText(ctx, 'HERMÈS', w / 2, h * 0.46, 'serif', h * 0.46, w * 0.7, '#ffffff', '#a04a10');
    text(ctx, 'PARIS', w / 2, h * 0.82, 'serif', h * 0.14, w * 0.3, '#fff2e0');
  }),
  rolex: sg('wy:rolex', 'ROLEX', { style: 'serif', fg: '#e6c660', bg: '#00583a', look: 'panel', border: '#e6c660', w: 512, h: 128 }),
  wos: sg('wy:wos', 'WATCHES OF SWITZERLAND', { sub: 'OMEGA • TUDOR • BREITLING', style: 'serif', fg: '#e8dcc0', bg: '#0f1d3f', look: 'panel', border: '#b0985a', w: 512, h: 128 }),
  tiffany: sg('wy:tiffany', 'TIFFANY & CO.', { style: 'serif', fg: '#ffffff', bg: '#6fd0c8', look: 'panel', border: '#ffffff', w: 512, h: 128 }),
  urth: sg('wy:urth', 'URTH CAFFÉ', { sub: 'ORGANIC COFFEE & TEA', style: 'slab', fg: '#f4ead2', bg: '#4a2e1a', look: 'panel', border: '#d8b878', w: 512, h: 128 }),
  mizumi: sg('wy:mizumi', 'MIZUMI', { sub: 'JAPANESE RESTAURANT • WYNN', style: 'thin', fg: '#ff5a5a', bg: '#0b0b10', look: 'neon', border: '#ff5a5a', w: 512, h: 128 }),
  casa: sg('wy:casa', 'CASA PLAYA', { sub: 'MEXICAN COASTAL KITCHEN', style: 'slab', fg: '#fff2d8', bg: '#1d7d82', look: 'panel', border: '#f08a5a', w: 512, h: 128 }),
  cipriani: sg('wy:cipriani', 'CIPRIANI', { sub: 'ITALIAN • WYNN LAS VEGAS', style: 'serif', fg: '#e6d296', bg: '#14100c', look: 'panel', border: '#b89a56', w: 512, h: 128 }),
  pisces: sg('wy:pisces', 'PISCES', { sub: 'SEAFOOD • RAW BAR', style: 'sans', fg: '#a8e6ff', bg: '#0a2a44', look: 'neon', border: '#6ac8f0', w: 512, h: 128 }),
  parasol: sg('wy:parasol', 'Parasol Down', { sub: 'BAR & LOUNGE', style: 'script', fg: '#ffe0b0', bg: '#4a0e1a', look: 'neon', border: '#d8a850', w: 512, h: 128 }),
  wazuzu: sg('wy:wazuzu', 'WAZUZU', { sub: 'ASIAN BISTRO • ENCORE', style: 'sans', fg: '#ffd36a', bg: '#4a0a10', look: 'neon', border: '#ff4a4a', w: 512, h: 128 }),
};

// the plaza row: bodies north of the plaza's edge (z −490), shop faces looking south at z = −489.9
const ROW_Z = -489.9;
const ROW = { face: 'S' as const, at: ROW_Z, d: 5.2, h: 6.6, groundH: 4.4, style: 'glass' as const };
// the Encore wall: bodies hug the wall's Strip face (x = 26), fronts look west onto the sidewalk
const WALL = { face: 'W' as const, at: 25.4, d: 0.6, h: 6.6, groundH: 4.4, style: 'glass' as const, noCollider: true };

const FRONTS: NFront[] = [
  { ...ROW, id: 'chanel', a0: 26.7, a1: 30.5, wall: 0x0b0b0b, trim: 0xe8e8e8, sign: SIGN.chanel, signH: 0.95, win: 'lux', shop: { kind: 'store', catalog: 'wp-chanel', label: 'CHANEL', hint: 'N°5, quilted flaps, red lips' }, pool: 0xfff0e0 },
  { ...ROW, id: 'gucci', a0: 30.5, a1: 34.3, wall: 0x10281c, trim: 0xb8984a, sign: SIGN.gucci, signH: 0.95, win: 'lux', shop: { kind: 'store', catalog: 'wp-gucci', label: 'GUCCI', hint: 'GG belts, loafers, jungle silk' }, pool: 0xffe8b0 },
  { ...ROW, id: 'hermes', a0: 34.3, a1: 38.1, wall: 0x8a3a0c, trim: 0xe8701d, sign: SIGN.hermes, signH: 0.95, win: 'lux', awning: 'awn:orange', shop: { kind: 'store', catalog: 'wp-hermes', label: 'HERMÈS', hint: 'Carré scarves, H belts, the orange box' }, pool: 0xffa860 },
  { ...ROW, id: 'rolex', a0: 38.1, a1: 41.9, wall: 0x00402a, trim: 0xe6c660, sign: SIGN.rolex, signH: 0.95, win: 'jewelry', shop: { kind: 'store', catalog: 'wp-rolex', label: 'ROLEX', hint: 'Submariner, Datejust, the waitlist' }, pool: 0xf0e6a0 },
  { ...ROW, id: 'wos', a0: 41.9, a1: 45.7, wall: 0x0a1530, trim: 0xb0985a, sign: SIGN.wos, signH: 0.95, win: 'jewelry', shop: { kind: 'store', catalog: 'wp-wos', label: 'Watches of Switzerland', hint: 'Omega, TAG Heuer, Tudor' }, pool: 0xf0e0b0 },
  { ...ROW, id: 'tiffany', a0: 45.7, a1: 49.6, wall: 0x3a9a92, trim: 0xffffff, sign: SIGN.tiffany, signH: 0.95, win: 'jewelry', shop: { kind: 'store', catalog: 'wp-tiffany', label: 'Tiffany & Co.', hint: 'the little blue box' }, pool: 0xc8f0ee },
  { ...ROW, id: 'urth', a0: 22.8, a1: 26.7, wall: 0x2e1a0e, trim: 0xd8b878, sign: SIGN.urth, signH: 0.95, win: 'cafe', awning: 'awn:brown', patio: 1.6, shop: { kind: 'store', catalog: 'wp-urth', label: 'Urth Caffé', hint: 'Spanish latte, almond croissant' }, pool: 0xffc890 },
  // ---- the Encore's west wall, south → north (the casino doors sit at z −510)
  { ...WALL, id: 'mizumi', a0: -506, a1: -501.2, wall: 0x0b0b10, trim: 0xff5a5a, sign: SIGN.mizumi, signH: 0.95, win: 'lux', awning: 'awn:black', shop: { kind: 'store', catalog: 'ec-mizumi', label: 'Mizumi', hint: 'omakase, teppan, a waterfall view' }, pool: 0xff7a70 },
  { ...WALL, id: 'casa', a0: -519.4, a1: -514.2, wall: 0x145a5e, trim: 0xf08a5a, sign: SIGN.casa, signH: 0.95, win: 'bar', awning: 'awn:orange', patio: 1.8, shop: { kind: 'store', catalog: 'ec-casa-playa', label: 'Casa Playa', hint: 'ceviche, tableside guacamole' }, pool: 0xff9a60 },
  { ...WALL, id: 'cipriani', a0: -525.2, a1: -520, wall: 0x14100c, trim: 0xb89a56, sign: SIGN.cipriani, signH: 0.95, win: 'diner', awning: 'awn:black', patio: 1.8, shop: { kind: 'store', catalog: 'ec-cipriani', label: 'Cipriani', hint: 'a Bellini and the carpaccio' }, pool: 0xffc880 },
  { ...WALL, id: 'pisces', a0: -531, a1: -525.8, wall: 0x0a2a44, trim: 0x6ac8f0, sign: SIGN.pisces, signH: 0.95, win: 'bar', awning: 'awn:navy', shop: { kind: 'store', catalog: 'ec-pisces', label: 'Pisces', hint: 'oysters, lobster roll, spritz' }, pool: 0x7acaf0 },
  { ...WALL, id: 'parasoldown', a0: -536.8, a1: -531.6, wall: 0x3a0a14, trim: 0xd8a850, sign: SIGN.parasol, signH: 0.95, win: 'bar', awning: 'awn:red', shop: { kind: 'store', catalog: 'ec-parasol-down', label: 'Parasol Down', hint: 'negroni, champagne, truffle fries' }, pool: 0xffa860 },
  { ...WALL, id: 'wazuzu', a0: -542.6, a1: -537.4, wall: 0x3a0a0e, trim: 0xff4a4a, sign: SIGN.wazuzu, signH: 0.95, win: 'lux', awning: 'awn:red', shop: { kind: 'store', catalog: 'ec-wazuzu', label: 'Wazuzu', hint: 'wok noodles, dumplings, lychee martini' }, pool: 0xff6a50 },
];

export function buildWynnFront(b: WorldBuilder): void {
  const c = new FrontCluster2(40, -515, 200);
  for (const s of FRONTS) c.add(b, s);
  c.flush(b);
}
