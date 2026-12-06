import type { WorldBuilder } from './builder';
import { ShopAtlas, type SignSpec } from './frontAtlas';
import { aq, FrontCluster } from './frontKit';
import { glowMat, vcMat } from './interiorKit';
import { registerSigns, shopFront, type SFront } from './midStripFront';
import './midStripCatalogs';
import './crystalsCatalogs';
import { fixtureSpot } from './walkinFixtures';

/*
 * The Cosmopolitan's Strip face (z 161..204) and the tenant boards of The Shops at Crystals.
 *
 * The Cosmopolitan's podium wall (casinos.ts) is a black slab with grey pilasters, an 8 m entrance at z 182 and
 * the LED band above it (westSigns.ts). Its ground-floor tenants on the Strip side get real fronts here: Eggslut,
 * Milk Bar and Momofuku north of the doors, Starbucks south of the Harmon stairs; the restaurants on the upper
 * levels (Scarpetta, The Henry, Beauty & Essex, The Barbershop, Jaleo, China Poblano, Zuma, Amaya, STK, Block 16;
 * LPM closed in March 2026 and its plate is gone) are named on a row of lit plates between the shop signs and the LED
 * band, so every name reads from the sidewalk by day and glows after dark. Their menus are at the host stand inside
 * the doors (cosmoDining.ts), the way up to them not being modeled. The stretch z 185..199 holds the Harmon stairs and is left alone.
 *
 * Crystals' Strip face is two small glass bands and the glass entry; the watch houses and ready-to-wear brands
 * that live inside (Alexander McQueen, Audemars Piguet, Canada Goose, Golden Goose, Hublot, Moncler, Richard
 * Mille, Vacheron Constantin, Zegna) are listed on two lit tenant directories flanking the entry, the way the
 * mall's own entrances list them. The shops open off the mall's atrium, which the game does not model, so each board
 * answers F: the tenant list as one tab per shop (crystalsCatalogs.ts), The Shops at Crystals, 3720 S Las Vegas Blvd.
 */

const A = new ShopAtlas('midCosmo', 2048, 2048);

const sg = (text: string, fg: string, bg: string, style: SignSpec['style'], o: Partial<SignSpec> = {}): SignSpec => ({ text, fg, bg, style, look: 'panel', w: 512, h: 128, ...o });

const PLANE = 22.9; // |x| of the shopfronts: just proud of the pilasters (their faces are at x -23.0)
const east = { facing: 'east' as const, plane: PLANE, d: 0.6, h: 5.2, groundH: 3.2 }; // 5.2: the restaurant plates stand above, up to the LED band at y 6.45

const FRONTS: SFront[] = [
  { id: 'eggslut', ...east, a0: 161.6, a1: 166.6, wall: 0x16161a, trim: 0xf4c430, sign: sg('EGGSLUT', '#1a1a1a', '#f4c430', 'block', { border: '#1a1a1a' }), signH: 1.0, win: 'diner', style: 'glass', shop: { kind: 'store', catalog: 'eggslut', label: 'Eggslut (Cosmopolitan)', hint: 'The Slut, an egg in a jar' } },
  { id: 'milkbar', ...east, a0: 166.6, a1: 171.4, wall: 0x2a1a26, trim: 0xff9ec7, sign: sg('MILK BAR', '#ffffff', '#d4478a', 'sans', { sub: 'CEREAL MILK • COOKIES • CAKE' }), signH: 1.0, win: 'sweets', style: 'glass', shop: { kind: 'store', catalog: 'milk-bar', label: 'Milk Bar (Cosmopolitan)', hint: 'cereal milk soft serve' } },
  { id: 'momofuku', ...east, a0: 171.4, a1: 177.4, wall: 0x16161a, trim: 0xe8501a, sign: sg('momofuku', '#ff8a4a', '#1f1410', 'sans', { sub: 'NOODLE BAR' }), signH: 1.0, win: 'bar', style: 'glass', shop: { kind: 'store', catalog: 'momofuku', label: 'Momofuku (Cosmopolitan)', hint: 'pork buns, ramen, fried chicken' } },
  { id: 'sbuxcosmo', ...east, a0: 199.2, a1: 203.6, wall: 0x2a2620, trim: 0x00704a, sign: sg('STARBUCKS', '#ffffff', '#00704a', 'sans', { sub: 'COFFEE' }), signH: 1.0, win: 'cafe', style: 'glass', shop: { kind: 'store', catalog: 'starbucks-linq', label: 'Starbucks (Cosmopolitan)', hint: 'cold brew (sprint)' } },
];

registerSigns(A, FRONTS);

// ---- the upper-level restaurants: one lit plate each, between the shop signs and the LED band
interface Plate {
  name: string;
  fg: string;
}
const NORTH_PLATES: Plate[] = [
  { name: 'SCARPETTA', fg: '#f6dfa6' },
  { name: 'THE HENRY', fg: '#ffd9b0' },
  { name: 'BEAUTY & ESSEX', fg: '#ff9ed2' },
  { name: 'THE BARBERSHOP', fg: '#ffffff' },
  { name: 'JALEO', fg: '#ff8a5a' },
  { name: 'CHINA POBLANO', fg: '#ff6a6a' },
  { name: 'ZUMA', fg: '#e8eef4' },
  { name: 'AMAYA', fg: '#ffd27a' },
];
const SOUTH_PLATES: Plate[] = [
  { name: 'BLOCK 16', fg: '#9be8b0' },
  { name: 'STK', fg: '#ff5a5a' },
];
const plateId = (p: Plate): string => `pl:${p.name}`;
const PLATE_W = 384;
const PLATE_H = 236;
/** A lit restaurant plate: the name in neon on a dark violet panel, on two lines when it is long. */
function paintPlate(p: Plate): (ctx: CanvasRenderingContext2D, w: number, h: number) => void {
  return (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#150a24');
    g.addColorStop(1, '#0a0412');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(190,140,255,0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    const words = p.name.split(' ');
    let lines = [p.name];
    if (words.length > 1 && p.name.length > 7) {
      let best = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' ');
        const c = words.slice(i).join(' ');
        const m = Math.max(a.length, c.length);
        if (m < best) {
          best = m;
          lines = [a, c];
        }
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const face = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
    let size = lines.length > 1 ? 92 : 104;
    for (;;) {
      ctx.font = `700 ${size}px ${face}`;
      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      if (widest <= w * 0.86 || size < 24) break;
      size -= 2;
    }
    const lh = size * 1.08;
    const y0 = h / 2 - ((lines.length - 1) * lh) / 2;
    for (let i = 0; i < lines.length; i++) {
      ctx.shadowColor = p.fg;
      ctx.shadowBlur = 18;
      ctx.fillStyle = p.fg;
      ctx.fillText(lines[i], w / 2, y0 + i * lh, w * 0.9);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillText(lines[i], w / 2, y0 + i * lh, w * 0.9);
    }
  };
}
for (const p of [...NORTH_PLATES, ...SOUTH_PLATES]) A.reg(plateId(p), PLATE_W, PLATE_H, paintPlate(p));

// ---- Crystals' tenant directories
const DIR_A = ['ALEXANDER McQUEEN', 'AUDEMARS PIGUET', 'CANADA GOOSE', 'GOLDEN GOOSE', 'HUBLOT'];
const DIR_B = ['MONCLER', 'RICHARD MILLE', 'VACHERON CONSTANTIN', 'VAN CLEEF & ARPELS', 'ZEGNA'];
const DIR_W = 320;
const DIR_H = 640;
function paintDirectory(names: string[]): (ctx: CanvasRenderingContext2D, w: number, h: number) => void {
  return (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1c2028');
    g.addColorStop(1, '#0c0e12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c9a24a';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c9a24a';
    ctx.font = '500 26px Georgia, serif';
    ctx.fillText('THE SHOPS AT', w / 2, 66, w - 60);
    ctx.fillStyle = '#e8ecf0';
    ctx.font = '600 58px Georgia, serif';
    ctx.fillText('CRYSTALS', w / 2, 126, w - 40);
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(w * 0.18, 168, w * 0.64, 3);
    ctx.fillStyle = '#9ca7b4';
    ctx.font = '500 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText('NOW OPEN INSIDE', w / 2, 204, w - 60);
    const top = 258;
    const step = (h - top - 70) / names.length;
    ctx.fillStyle = '#f2ece0';
    for (let i = 0; i < names.length; i++) {
      const long = names[i].length > 15;
      ctx.font = `${long ? '500 29px' : '500 36px'} Georgia, serif`;
      ctx.fillText(names[i], w / 2, top + step * (i + 0.5), w - 44);
      if (i < names.length - 1) {
        ctx.fillStyle = 'rgba(201,162,74,0.55)';
        ctx.fillRect(w * 0.3, top + step * (i + 1) - 1, w * 0.4, 2);
        ctx.fillStyle = '#f2ece0';
      }
    }
    ctx.fillStyle = '#6f7a88';
    ctx.font = '500 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('CITYCENTER • LAS VEGAS', w / 2, h - 42, w - 60);
  };
}
A.reg('dir:a', DIR_W, DIR_H, paintDirectory(DIR_A));
A.reg('dir:b', DIR_W, DIR_H, paintDirectory(DIR_B));

/** A row of plates along the wall, centred on each (z, name). */
function plates(c: FrontCluster, b: WorldBuilder, z0: number, z1: number, list: Plate[]): void {
  const k = c.k;
  const SM = A.signMat(b);
  const dark = vcMat(0.7);
  const n = list.length;
  const step = (z1 - z0) / n;
  const pw = Math.min(step - 0.1, 1.7);
  const ph = (pw * PLATE_H) / PLATE_W;
  for (let i = 0; i < n; i++) {
    const zc = z0 + step * (i + 0.5);
    k.at(-PLANE, 0, zc, Math.PI / 2, () => {
      k.box(dark, 0x0b0614, 0, 5.82, 0.16, pw + 0.08, ph + 0.08, 0.12); // proud of the pilasters (faces at x -23.0)
      aq(k, A, SM, plateId(list[i]), 0, 5.82, 0.225, pw, ph);
    });
  }
}

/** A freestanding lit tenant directory: black frame, the list on its Strip face; F opens the tenants' menu (`catalog`). */
function directory(c: FrontCluster, b: WorldBuilder, region: string, x: number, z: number, catalog: string, hint: string): void {
  const k = c.k;
  const SM = A.signMat(b);
  const steel = vcMat(0.45, 0.5);
  const black = vcMat(0.7);
  const W = 1.6;
  const H = (W * DIR_H) / DIR_W;
  k.at(x, 0, z, Math.PI / 2, () => {
    k.box(steel, 0x2a2e36, 0, 0.18, 0, W + 0.5, 0.36, 0.7); // plinth
    k.box(black, 0x111317, 0, 0.36 + H / 2 + 0.06, 0, W + 0.18, H + 0.12, 0.3); // frame
    aq(k, A, SM, region, 0, 0.42 + H / 2, 0.155, W, H);
    aq(k, A, SM, region, 0, 0.42 + H / 2, -0.155, W, H, Math.PI);
    k.box(glowMat(), 0xffe6b0, 0, H + 0.5, 0.0, W + 0.18, 0.05, 0.3); // lit cap
  });
  b.collider(x - 0.4, x + 0.4, z - W / 2 - 0.25, z + W / 2 + 0.25, 0, H + 0.5, true);
  fixtureSpot(b, { catalog, label: 'The Shops at Crystals', hint, x, z, radius: 2.6 });
}

export function buildMidStripCosmo(b: WorldBuilder): void {
  const c = new FrontCluster(-26, 182, 110);
  for (const s of FRONTS) shopFront(b, c.k, A, s, c.pools);
  plates(c, b, 161.6, 177.4, NORTH_PLATES);
  plates(c, b, 199.2, 203.6, SOUTH_PLATES);
  c.flush(b);

  const d = new FrontCluster(-19, 239, 110);
  directory(d, b, 'dir:a', -18.7, 234.3, 'crystals-board-a', 'McQueen, Audemars Piguet, Canada Goose, Golden Goose, Hublot');
  directory(d, b, 'dir:b', -18.7, 243.2, 'crystals-board-b', 'Moncler, Richard Mille, Vacheron, Van Cleef, Zegna');
  d.flush(b);
}
