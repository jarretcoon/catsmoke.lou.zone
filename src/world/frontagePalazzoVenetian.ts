import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WorldBuilder } from './builder';
import { glowText, ShopAtlas, text, type FrontInterior } from './frontAtlas';
import { aq, FrontCluster, storefront, type FrontShop } from './frontKit';
import { glowMat, vcMat } from './interiorKit';
import { releaseAfterUpload } from './textureKeep';
import './frontageCatalogs';
import './northBCatalogs';

/*
 * Strip frontage, the Palazzo and the Venetian (north-b, slice 1; map-audit section 3, z -394..-226).
 * Every name sits where OpenStreetMap puts it, compressed to the game's scale:
 *  - The Palazzo's arcade (x 21, z -390..-310): its twelve arched windows are the Shoppes at the Palazzo
 *    on the Strip: Grimaldi's, Carnevino, Morels, WAKUDA, Stuart Weitzman, Jimmy Choo, St. Croix,
 *    Bellusso (the doors, with the iron gate and fountains in front of them), Valiant Paris, Cuadra,
 *    Miznon and the corner Walgreens. Each window gets its own painted interior and a gilt name on the glass.
 *  - The Venetian's arcade (x 43.3, z -300..-252): the Doge's Palace colonnade lined with Zio Gelato,
 *    Black Tap, Spirits & Spice, Imagine Exhibitions (Da Vinci), Fat Tuesday, and, across the doors,
 *    The Coffee Bean & Tea Leaf, Città delle Luci, Starbucks, Venetzia and Tumi, with a Grand Canal
 *    Shoppes directory for what is inside (Buddy V's, Rockhouse, Animazing Gallery, Gol Art, Laterra Gems, with
 *    CHICA, Juliet and Noodle Asia on the casino level). The directory lists only what is open (checked 2026-12-05):
 *    the Bourbon Room closed in 2016, Carlo's Bakery is shut until spring, Vegas Royalty is at Miracle Mile and
 *    Marshall Rousso is not in the mall's own directory.
 *  - The campanile's LED wrap: four faces of slides scrolling round the brick shaft.
 */

const A = new ShopAtlas('frontPalazzoVenetian', 2048, 3072);
const M = () => vcMat(0.8);
const MET = () => vcMat(0.45, 0.5);

// ------------------------------------------------------------------ signs
const gold = '#e8cf8a';
const palazzoSigns: Array<[string, Parameters<ShopAtlas['sign']>[1]]> = [
  ['pz:grimaldis', { text: "GRIMALDI'S", sub: 'COAL BRICK-OVEN PIZZERIA', style: 'serif', fg: '#f6e2b0', bg: '#7a1c1c', look: 'panel', border: '#f6e2b0', w: 768, h: 128 }],
  ['pz:carnevino', { text: 'CARNEVINO', sub: 'ITALIAN STEAKHOUSE', style: 'roman', fg: gold, bg: '#14100e', look: 'channel', border: '#8a6a2a', w: 768, h: 128 }],
  ['pz:morels', { text: 'MORELS', sub: 'FRENCH STEAKHOUSE & BISTRO', style: 'deco', fg: '#f2e6c8', bg: '#16301f', look: 'channel', border: gold, w: 768, h: 128 }],
  ['pz:wakuda', { text: 'WAKUDA', sub: 'TETSUYA WAKUDA', style: 'thin', fg: '#ffffff', bg: '#0a0a0e', look: 'channel', border: '#c8a24a', w: 768, h: 128 }],
  ['pz:stuart', { text: 'STUART WEITZMAN', style: 'thin', fg: '#ffffff', bg: '#101010', look: 'channel', border: '#b8b8b8', w: 768, h: 128 }],
  ['pz:jimmychoo', { text: 'JIMMY CHOO', style: 'deco', fg: '#ecd890', bg: '#0c0c0c', look: 'channel', border: '#ecd890', w: 768, h: 128 }],
  ['pz:stcroix', { text: 'ST. CROIX', sub: 'COLLECTIONS', style: 'roman', fg: '#ffffff', bg: '#13394a', look: 'channel', border: '#7ac8e0', w: 768, h: 128 }],
  ['pz:bellusso', { text: 'BELLUSSO', sub: 'FINE JEWELRY • WATCHES', style: 'roman', fg: gold, bg: '#1a1020', look: 'channel', border: gold, w: 768, h: 128 }],
  ['pz:valiant', { text: 'VALIANT PARIS', style: 'thin', fg: '#f6e6ee', bg: '#2a1020', look: 'channel', border: '#d890b0', w: 768, h: 128 }],
  ['pz:cuadra', { text: 'CUADRA', sub: 'BOOTS • LEATHER', style: 'slab', fg: '#f4d9a0', bg: '#3a2214', look: 'panel', border: '#f4d9a0', w: 768, h: 128 }],
  ['pz:miznon', { text: 'MIZNON', sub: 'PITA • CAULIFLOWER', style: 'block', fg: '#ffffff', bg: '#1c5aa8', look: 'panel', border: '#ffffff', w: 768, h: 128 }],
  ['pz:walgreens', { text: 'Walgreens', sub: 'PHARMACY • OPEN 24 HOURS', style: 'script', fg: '#e31837', bg: '#ffffff', look: 'panel', border: '#e31837', w: 768, h: 128 }],
  ['pz:gate', { text: 'THE SHOPPES AT THE PALAZZO', style: 'deco', fg: gold, bg: '#1a120a', look: 'channel', border: gold, w: 1024, h: 128 }],
];
const venetianSigns: Array<[string, Parameters<ShopAtlas['sign']>[1]]> = [
  ['vn:coffeebean', { text: 'COFFEE BEAN', sub: '& TEA LEAF', style: 'serif', fg: '#f4ead0', bg: '#4a2a18', look: 'panel', border: '#f4ead0', w: 512, h: 128 }],
  ['vn:citta', { text: 'CITTÀ DELLE LUCI', sub: 'MURANO GLASS', style: 'roman', fg: gold, bg: '#1a1630', look: 'channel', border: gold, w: 512, h: 128 }],
  ['vn:starbucks', { text: 'STARBUCKS', sub: 'COFFEE', style: 'sans', fg: '#ffffff', bg: '#00704a', look: 'panel', w: 768, h: 128 }],
  ['vn:venetzia', { text: 'VENETZIA', sub: 'FINE JEWELRY', style: 'roman', fg: gold, bg: '#1a1020', look: 'channel', border: gold, w: 512, h: 128 }],
  ['vn:tumi', { text: 'TUMI', style: 'sans', fg: '#ffffff', bg: '#111114', look: 'channel', w: 512, h: 128 }],
  ['vn:fattuesday', { text: 'FAT TUESDAY', sub: 'FROZEN DAIQUIRIS', style: 'block', fg: '#7aff5a', bg: '#4a1a7a', look: 'neon', border: '#ff4fd8', w: 512, h: 128 }],
  ['vn:imagine', { text: 'IMAGINE EXHIBITIONS', sub: 'DA VINCI • THE EXHIBITION', style: 'serif', fg: '#e8d6b0', bg: '#1c1410', look: 'channel', border: '#c9a24a', w: 512, h: 128 }],
  ['vn:spirits', { text: 'SPIRITS & SPICE', style: 'slab', fg: '#ffe0a0', bg: '#3a1a0c', look: 'panel', border: '#ffe0a0', w: 512, h: 128 }],
  ['vn:blacktap', { text: 'BLACK TAP', sub: 'CRAFT BURGERS & BEER', style: 'block', fg: '#ffffff', bg: '#0a0a0a', look: 'neon', border: '#ffd23a', w: 768, h: 128 }],
  ['vn:zio', { text: 'Zio Gelato', sub: 'ARTISAN GELATO', style: 'script', fg: '#ffffff', bg: '#1c8a6a', look: 'panel', border: '#ffffff', w: 512, h: 128 }],
];
for (const [n, s] of [...palazzoSigns, ...venetianSigns]) A.sign(n, s);

/** The Grand Canal Shoppes directory: a tall double-sided board for the shops and restaurants inside. */
A.reg('vn:directory', 512, 768, (ctx, w, h) => {
  ctx.fillStyle = '#1a1208';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  text(ctx, 'GRAND CANAL', w / 2, 80, 'deco', 66, w * 0.82, '#f2d68a');
  text(ctx, 'SHOPPES', w / 2, 146, 'deco', 66, w * 0.82, '#f2d68a');
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(w * 0.12, 190, w * 0.76, 4);
  const rows: Array<[string, string]> = [
    ['LEVEL ONE', ''],
    ['ROCKHOUSE BAR', ''],
    ['CHICA • JULIET COCKTAIL ROOM', ''],
    ['NOODLE ASIA', ''],
    ['TAO • LAVO • MIZNON', ''],
    ['LEVEL TWO', ''],
    ["BUDDY V'S RISTORANTE", ''],
    ['ANIMAZING GALLERY • GOL ART', ''],
    ['LATERRA GEMS • CLUB TATTOO', ''],
    ['MADAME TUSSAUDS', ''],
    ['GONDOLA RIDES • ST. MARK’S SQUARE', ''],
  ];
  let y = 232;
  for (const [t] of rows) {
    const head = t.startsWith('LEVEL');
    text(ctx, t, w / 2, y, head ? 'sans' : 'serif', head ? 24 : 24, w * 0.86, head ? '#c9a24a' : '#f4ead0');
    y += head ? 36 : 33;
  }
  text(ctx, '↑  THE VENETIAN  •  THIS WAY  ↑', w / 2, h - 52, 'sans', 24, w * 0.8, '#c9a24a');
});

// the Campanile's LED wrap: four slides, each 512 px of a 2048 px loop, drawn with a faint LED grid
function ledWrapTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 512;
  const draw = (cv: HTMLCanvasElement): void => {
    const ctx = cv.getContext('2d')!;
    const slides: Array<[string, string, string, string]> = [
      ['THE VENETIAN', 'RESORT • LAS VEGAS', '#7a1020', '#f2d68a'],
      ['GONDOLA RIDES', 'THE GRAND CANAL', '#0b4a7a', '#ffffff'],
      ['GRAND CANAL', 'SHOPPES • DINING', '#2a1a5a', '#ffd86b'],
      ['SPHERE', 'NEXT DOOR • TONIGHT', '#050a1c', '#6ad8ff'],
    ];
    slides.forEach(([t, sub, bg, fg], i) => {
      const x0 = i * 512;
      const g = ctx.createLinearGradient(x0, 0, x0, 512);
      g.addColorStop(0, bg);
      g.addColorStop(1, '#05030a');
      ctx.fillStyle = g;
      ctx.fillRect(x0, 0, 512, 512);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, 0, 512, 512);
      ctx.clip();
      const words = t.split(' ');
      glowText(ctx, words[0], x0 + 256, 190, 'deco', 108, 440, fg, fg);
      if (words[1]) glowText(ctx, words[1], x0 + 256, 300, 'deco', 96, 440, fg, fg);
      text(ctx, sub, x0 + 256, 420, 'sans', 34, 450, '#ffffff');
      ctx.strokeStyle = fg;
      ctx.lineWidth = 6;
      ctx.strokeRect(x0 + 12, 12, 488, 488);
      ctx.restore();
    });
    // the LED grid
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    for (let y = 0; y < 512; y += 4) ctx.fillRect(0, y, 2048, 1);
    for (let x = 0; x < 2048; x += 4) ctx.fillRect(x, 0, 1, 512);
  };
  draw(c);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return releaseAfterUpload(t, draw, 'campanile LED wrap');
}

// ------------------------------------------------------------------ the Palazzo's arcade (stripFronts.palazzoFront)
const PZ = { x: 21, z0: -390, z1: -310, door: -340 };

interface Bay {
  i: number;
  id: string;
  sign: string;
  win: FrontInterior;
  name: string;
  /** Door-side tint for the sidewalk light pool at night. */
  pool: number;
  shop?: { catalog: string; hint: string };
}
const BAYS: Bay[] = [
  { i: 0, id: 'grimaldis', sign: 'pz:grimaldis', win: 'pizza', name: "Grimaldi's Pizzeria", pool: 0xff9a60, shop: { catalog: 'grimaldis', hint: 'coal-fired pies, a cannoli' } },
  { i: 1, id: 'carnevino', sign: 'pz:carnevino', win: 'diner', name: 'Carnevino Italian Steakhouse', pool: 0xffc890, shop: { catalog: 'carnevino', hint: 'a 60-day dry-aged ribeye' } },
  { i: 2, id: 'morels', sign: 'pz:morels', win: 'cafe', name: 'Morels French Steakhouse & Bistro', pool: 0xffd8a0, shop: { catalog: 'morels', hint: 'steak frites, French onion soup' } },
  { i: 3, id: 'wakuda', sign: 'pz:wakuda', win: 'lux', name: 'WAKUDA', pool: 0xffc890, shop: { catalog: 'wakuda', hint: 'the tuna pizza, wagyu skewers' } },
  { i: 4, id: 'stuart', sign: 'pz:stuart', win: 'lux', name: 'Stuart Weitzman', pool: 0xfff0d8, shop: { catalog: 'stuart-weitzman', hint: 'Italian shoes and boots' } },
  { i: 5, id: 'jimmychoo', sign: 'pz:jimmychoo', win: 'lux', name: 'Jimmy Choo', pool: 0xfff0d8, shop: { catalog: 'jimmy-choo', hint: 'glitter heels, tiny bags' } },
  { i: 6, id: 'stcroix', sign: 'pz:stcroix', win: 'jewelry', name: 'St. Croix Collections', pool: 0xc8f0ff, shop: { catalog: 'st-croix', hint: 'island gold, shell boxes' } },
  { i: 7, id: 'bellusso', sign: 'pz:bellusso', win: 'jewelry', name: 'Bellusso', pool: 0xffe0b0, shop: { catalog: 'bellusso', hint: 'fine jewelry and watches' } },
  { i: 9, id: 'valiant', sign: 'pz:valiant', win: 'apparel', name: 'Valiant Paris', pool: 0xffd0e0, shop: { catalog: 'valiant-paris', hint: 'sequin couture' } },
  { i: 10, id: 'cuadra', sign: 'pz:cuadra', win: 'hats', name: 'Cuadra', pool: 0xffc080, shop: { catalog: 'cuadra', hint: 'cowboy boots, a rhinestone hat' } },
  { i: 11, id: 'miznon', sign: 'pz:miznon', win: 'cafe', name: 'Miznon', pool: 0xa8d0ff, shop: { catalog: 'miznon', hint: 'pita, whole roasted cauliflower' } },
  { i: 12, id: 'walgreens', sign: 'pz:walgreens', win: 'pharmacy', name: 'Walgreens (24 hours)', pool: 0xffffff, shop: { catalog: 'walgreens-polo', hint: 'smokes, energy drinks, hangover kit' } },
];

/** Arch-topped pane (the shape of the palazzoFront windows), UVs 0..1 over the whole pane. */
function archGeo(w: number, y0: number, y1: number): THREE.ShapeGeometry {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, y1 - y0);
  s.absarc(0, y1 - y0, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  const g = new THREE.ShapeGeometry(s, 10);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const top = y1 - y0 + r;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / top);
  g.translate(0, y0, 0);
  return g;
}

function palazzoBays(b: WorldBuilder, c: FrontCluster): void {
  const k = c.k;
  const len = PZ.z1 - PZ.z0;
  const nb = Math.round(len / 6);
  const bw = len / nb;
  const SM = A.signMat(b);
  const WM = A.winMat(b);
  const brass = MET();
  for (const bay of BAYS) {
    const zc = PZ.z0 + (bay.i + 0.5) * bw;
    const w = bw * 0.66;
    // the painted interior in the arch (0.05 m proud of the old generic pane at x 20.96)
    const r = A.rect(`win:${bay.win}`);
    const g = archGeo(w - 0.04, 0.75, 3.6);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const u0 = r[0] / A.W;
    const du = r[2] / A.W;
    const v0 = 1 - (r[1] + r[3]) / A.H;
    const dv = r[3] / A.H;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
    k.at(PZ.x - 0.09, 0, zc, -Math.PI / 2, () => {
      k.add(g, WM, 0xd8d8d8, 0, 0, 0);
      // a gilt frame round the glass, the name across the transom
      k.box(brass, 0x8a6a2a, 0, 0.78, 0.01, w, 0.07, 0.05);
      aq(k, A, SM, bay.sign, 0, 4.05, 0.02, Math.min(3.6, w - 0.4), (Math.min(3.6, w - 0.4) * 128) / 768);
      k.box(brass, 0x1a120a, 0, 4.05, 0.0, Math.min(3.6, w - 0.4) + 0.16, (Math.min(3.6, w - 0.4) * 128) / 768 + 0.14, 0.03);
    });
    c.pools.add(PZ.x - 2.6, zc, bw * 0.9, 4.6, bay.pool);
    if (bay.shop) b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(PZ.x - 2.2, 0, zc), radius: 2.8, label: bay.name, catalog: bay.shop.catalog, hint: bay.shop.hint });
    b.zone(bay.name, PZ.x - 3.5, PZ.x + 3, zc - bw / 2, zc + bw / 2);
  }
}

/** The iron gate over the Palazzo's doors, two fountains, lanterns on stone piers. */
function palazzoGate(b: WorldBuilder, c: FrontCluster): void {
  const k = c.k;
  const GX = 17.1;
  const half = 4.5;
  const iron = MET();
  const stone = M();
  const SM = A.signMat(b);
  k.at(GX, 0, PZ.door, -Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      k.box(stone, 0xd8c8a0, s * half, 0.45, 0, 0.9, 0.9, 0.9);
      k.box(stone, 0xe8dcc0, s * half, 1.9, 0, 0.62, 3.0, 0.62);
      k.box(stone, 0xd8c8a0, s * half, 3.5, 0, 0.82, 0.22, 0.82);
      k.add(new THREE.ConeGeometry(0.38, 0.5, 4), stone, 0xc8a24a, s * half, 3.86, 0, Math.PI / 4);
      k.add(new THREE.SphereGeometry(0.2, 8, 6), glowMat(), 0xffe0a0, s * half, 4.3, 0);
      k.box(iron, 0x2a2018, s * half, 4.12, 0, 0.05, 0.28, 0.05);
    }
    // the arch: a half-ellipse of iron, a second one inside it, vertical bars and scrolls between
    const arc = (r: number, tube: number) => {
      const t = new THREE.TorusGeometry(r, tube, 6, 28, Math.PI);
      t.scale(1, 0.46, 1);
      return t;
    };
    k.add(arc(half, 0.07), iron, 0x2a2018, 0, 3.2, 0);
    k.add(arc(half - 0.35, 0.035), iron, 0xc8a24a, 0, 3.2, 0);
    k.box(iron, 0x2a2018, 0, 3.2, 0, half * 2, 0.1, 0.1);
    for (let x = -half + 0.55; x < half - 0.3; x += 0.5) {
      const hh = 0.46 * Math.sqrt(Math.max(0, half * half - x * x)) - 0.05;
      if (hh > 0.2) k.box(iron, 0x2a2018, x, 3.2 + hh / 2, 0, 0.035, hh, 0.035);
    }
    for (const s of [-1, 1]) {
      k.add(new THREE.TorusGeometry(0.42, 0.03, 5, 14), iron, 0xc8a24a, s * (half * 0.45), 3.75, 0);
      k.add(new THREE.TorusGeometry(0.3, 0.03, 5, 12), iron, 0xc8a24a, s * (half * 0.72), 3.55, 0);
    }
    k.box(iron, 0x1a120a, 0, 4.75, 0.0, 3.1, 0.62, 0.05);
    aq(k, A, SM, 'pz:gate', 0, 4.75, 0.04, 2.96, (2.96 * 128) / 1024);
    k.add(new THREE.SphereGeometry(0.18, 8, 6), glowMat(), 0xffe0a0, 0, 5.4, 0);
    // a pair of lanterns hung from the crown
    for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.14, 8, 6), glowMat(), 0xffd890, s * 1.8, 3.6, 0.02);
  });
  b.collider(GX - 0.45, GX + 0.45, PZ.door - half - 0.45, PZ.door - half + 0.45, 0, 4.2, true);
  b.collider(GX - 0.45, GX + 0.45, PZ.door + half - 0.45, PZ.door + half + 0.45, 0, 4.2, true);

  // two round fountains either side of the doors
  const water = new THREE.MeshStandardMaterial({ color: 0x2a8aa0, roughness: 0.08, metalness: 0.4, emissive: 0x0a3a4a, emissiveIntensity: 0.3 });
  b.nightGlow(water, 0.25, 0.9);
  const spray = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.55, depthWrite: false });
  const jets: THREE.Mesh[] = [];
  const FX = 18.7;
  for (const s of [-1, 1]) {
    const fz = PZ.door + s * 6.2;
    k.cyl(stone, 0xd8c8a0, FX, 0.3, fz, 1.45, 1.55, 0.6, 24);
    k.cyl(stone, 0xe8dcc0, FX, 0.63, fz, 1.55, 1.55, 0.06, 24);
    k.cyl(stone, 0xd8c8a0, FX, 0.75, fz, 0.32, 0.4, 1.3, 12);
    k.cyl(stone, 0xe8dcc0, FX, 1.45, fz, 0.7, 0.28, 0.2, 14);
    k.add(new THREE.CircleGeometry(1.42, 24).rotateX(-Math.PI / 2), water, 0xffffff, FX, 0.57, fz);
    k.add(new THREE.CircleGeometry(1.2, 20).rotateX(-Math.PI / 2), glowMat(), 0x3ab8e8, FX, 0.585, fz);
    // the jet and the six streams falling back into the bowl, one mesh that breathes
    const parts: THREE.BufferGeometry[] = [new THREE.ConeGeometry(0.09, 1.5, 8).translate(0, 0.75, 0)];
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      const st = new THREE.CylinderGeometry(0.03, 0.03, 1.0, 5).translate(0, 0.5, 0);
      st.rotateZ(0.9);
      st.rotateY(ang);
      st.translate(0, 0.9, 0);
      parts.push(st);
    }
    for (const g of parts) for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n);
    const jet = new THREE.Mesh(mergeGeometries(parts, false), spray);
    jet.position.set(FX, 1.55, fz);
    jet.userData.dynamic = true;
    b.root.add(jet);
    jets.push(jet);
    b.collider(FX - 1.55, FX + 1.55, fz - 1.55, fz + 1.55, 0, 0.7, true);
  }
  b.every((_dt, t) => {
    jets.forEach((j, i) => {
      j.scale.y = 0.92 + Math.sin(t * 3.1 + i * 1.7) * 0.1;
    });
  });
}

// ------------------------------------------------------------------ the Venetian's arcade (Doge's Palace colonnade)
const AX = 43.3; // just proud of the palace wall (x 43.4) and its engaged columns
const AG = 4.0;
const AH = 5.5;
const col = (k: number, south: boolean) => (south ? -272.8 + 3.4 * k : -300 + 3.4 * k);
const arcShop = (id: string, z0: number, z1: number, o: Partial<FrontShop> & Pick<FrontShop, 'sign' | 'win' | 'wall' | 'trim'>): FrontShop => ({ id, side: 'E', xf: AX, z0, z1, d: 0.6, h: AH, groundH: AG, style: 'stone', noCollider: true, ...o });

const ARCADE: FrontShop[] = [
  // south wing, south → north
  arcShop('tumi', -255.8, -252.4, { sign: 'vn:tumi', win: 'shop', wall: 0x14141a, trim: 0x9a9aa2, signH: 0.75, pool: 0xdde0ff, shop: { kind: 'store', catalog: 'tumi', label: 'Tumi (Venetian)', hint: 'luggage a cat can sleep in' } }),
  arcShop('venetzia', -259.2, -255.8, { sign: 'vn:venetzia', win: 'jewelry', wall: 0x1a1020, trim: 0xc9a24a, signH: 0.75, pool: 0xffe0b0, shop: { kind: 'store', catalog: 'venetzia', label: 'Venetzia Fine Jewelry', hint: 'shell cameos, gold chains' } }),
  arcShop('starbucks-venetian', -266, -259.2, { sign: 'vn:starbucks', win: 'cafe', wall: 0x2a2622, trim: 0x00704a, signH: 0.85, awning: 'awn:green', pool: 0xb8ffd8, shop: { kind: 'store', catalog: 'starbucks-linq', label: 'Starbucks (Venetian)', hint: 'cold brew (sprint)' } }),
  arcShop('citta', -269.4, -266, { sign: 'vn:citta', win: 'lux', wall: 0x1a1630, trim: 0xc9a24a, signH: 0.85, pool: 0xffd8a0, shop: { kind: 'store', catalog: 'citta-luci', label: 'Città delle Luci (Murano glass)', hint: 'glass gondolas, Carnevale masks' } }),
  arcShop('coffeebean', -272.8, -269.4, { sign: 'vn:coffeebean', win: 'cafe', wall: 0x3a2214, trim: 0xe8d6b0, signH: 0.85, pool: 0xffd890, shop: { kind: 'store', catalog: 'coffee-bean', label: 'The Coffee Bean & Tea Leaf', hint: 'Ice Blended®, cold brew' } }),
  // north wing, south → north
  arcShop('fattuesday', -283, -279.6, { sign: 'vn:fattuesday', win: 'bar', wall: 0x3a1a5a, trim: 0x7aff5a, signH: 0.85, pool: 0xc890ff, shop: { kind: 'store', catalog: 'fat-tuesday', label: 'Fat Tuesday (Venetian)', hint: 'frozen daiquiris to go' } }),
  arcShop('imagine', -286.4, -283, { sign: 'vn:imagine', win: 'lobby', wall: 0x1c1410, trim: 0xc9a24a, signH: 0.85, pool: 0xffe0b0, shop: { kind: 'store', catalog: 'imagine-davinci', label: 'Imagine Exhibitions • Da Vinci', hint: 'the Da Vinci exhibition' } }),
  arcShop('spirits', -289.8, -286.4, { sign: 'vn:spirits', win: 'bar', wall: 0x3a1a0c, trim: 0xffe0a0, signH: 0.8, pool: 0xffc070, shop: { kind: 'store', catalog: 'spirits-spice', label: 'Spirits & Spice', hint: 'cocktails to go' } }),
  arcShop('blacktap', -296.6, -289.8, { sign: 'vn:blacktap', win: 'diner', wall: 0x0a0a0a, trim: 0xffd23a, signH: 0.95, awning: 'awn:black', pool: 0xffe090, shop: { kind: 'store', catalog: 'black-tap', label: 'Black Tap Craft Burgers & Beer', hint: 'a Crazy Shake with a whole cake on top' } }),
  arcShop('zio', -300, -296.6, { sign: 'vn:zio', win: 'sweets', wall: 0x1c8a6a, trim: 0xffffff, signH: 0.85, pool: 0xb0ffe0, shop: { kind: 'store', catalog: 'zio-gelato', label: 'Zio Gelato', hint: 'pistachio gelato (sprint)' } }),
];

function venetianArcade(b: WorldBuilder, c: FrontCluster): void {
  for (const s of ARCADE) storefront(b, c.k, A, s, c.pools);
  const k = c.k;
  // lanterns at each column head under the loggia slab
  const cols = [...Array.from({ length: 7 }, (_, i) => col(i, false)), ...Array.from({ length: 7 }, (_, i) => col(i, true))];
  for (const z of cols) {
    k.add(new THREE.SphereGeometry(0.11, 8, 6), glowMat(), 0xffd9a0, AX - 0.55, 5.3, z);
    k.box(MET(), 0x2a2018, AX - 0.55, 5.55, z, 0.04, 0.4, 0.04);
  }
  // the directory on its stone posts beside the front doors
  const DX = 38.6;
  const DZ = -282.4;
  const SM = A.signMat(b);
  k.at(DX, 0, DZ, -Math.PI / 2, () => {
    for (const s of [-1, 1]) k.box(M(), 0xd8c8a0, s * 0.95, 1.1, 0, 0.22, 2.2, 0.3);
    k.box(MET(), 0x1a1208, 0, 2.15, 0, 2.2, 3.4, 0.14);
    k.add(new THREE.BoxGeometry(2.5, 0.18, 0.4), M(), 0xe8dcc0, 0, 3.9, 0);
    aq(k, A, SM, 'vn:directory', 0, 2.15, 0.09, 2.0, 3.0);
    aq(k, A, SM, 'vn:directory', 0, 2.15, -0.09, 2.0, 3.0, Math.PI);
  });
  b.collider(DX - 0.25, DX + 0.25, DZ - 1.25, DZ + 1.25, 0, 3.9, true);
  b.zone('Grand Canal Shoppes (the Venetian)', 36, 44.5, -300, -252);
}

// ------------------------------------------------------------------ the campanile's LED wrap
function campanileLed(b: WorldBuilder): void {
  const CX = 30;
  const CZ = -238;
  const tex = ledWrapTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.4 });
  b.nightGlow(mat, 0.55, 1.35);
  const wrapH = 4.4;
  const wrapY = 11.5;
  const off = 2.4;
  // west (toward the Strip), south, east, north: the order the loop runs round the shaft as seen from outside
  const faces: Array<{ ry: number; dx: number; dz: number }> = [
    { ry: -Math.PI / 2, dx: -off, dz: 0 },
    { ry: 0, dx: 0, dz: off },
    { ry: Math.PI / 2, dx: off, dz: 0 },
    { ry: Math.PI, dx: 0, dz: -off },
  ];
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.7 });
  faces.forEach((f, i) => {
    const g = new THREE.PlaneGeometry(4.5, wrapH);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) * 0.25);
    const m = new THREE.Mesh(g, mat);
    m.position.set(CX + f.dx, wrapY, CZ + f.dz);
    m.rotation.y = f.ry;
    m.userData.dynamic = true;
    b.root.add(m);
    const bz = new THREE.Mesh(new THREE.BoxGeometry(4.7, wrapH + 0.3, 0.12), brass);
    bz.position.set(CX + (f.dx * (off - 0.08)) / off, wrapY, CZ + (f.dz * (off - 0.08)) / off);
    bz.rotation.y = f.ry;
    b.root.add(bz);
  });
  // the loop scrolls slowly round the shaft
  b.every((dt) => {
    tex.offset.x = (tex.offset.x + dt * 0.03) % 1;
  });
}

export function buildFrontagePalazzoVenetian(b: WorldBuilder): void {
  const palazzo = new FrontCluster(21, -350, 300);
  const venetian = new FrontCluster(40, -276, 300);
  palazzoBays(b, palazzo);
  palazzoGate(b, palazzo);
  venetianArcade(b, venetian);
  campanileLed(b);
  for (const c of [palazzo, venetian]) c.flush(b);
}
