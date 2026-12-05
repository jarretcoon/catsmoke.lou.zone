import * as THREE from 'three';
import { looksUsable } from './usable';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, vcMat, type PeopleLists } from './interiorKit';
import { mat } from './props';
import { canvasTex, lazyInterior, mapGlow, mapLit, prng } from './themedKit';
import { SignSheet, ceilRect, floorRect, hallShell, lightPool, pottedPalm, storefront, type Door } from './walkinKit';
import { storeShop } from './storefrontCatalogs';
import './fashionMallCatalogs';
import { fashionMallRows } from './fashionMallRows';

/*
 * The Fashion Show mall, walk-in (north-a). Until now the mall was one solid white box behind the restaurant
 * row. It is now a real one-level mall: in through the glass atrium doors on the Strip face (z −455), a wide
 * concourse running west under a light-coved ceiling with a long skylight, sixteen tenants down the north and
 * south walls (Zara, H&M, Sephora, Nike, Apple, Lululemon, … Coach, Kate Spade), the three department stores'
 * entrances on the west wall (Neiman Marcus, Saks Fifth Avenue, Nordstrom), four cart kiosks, planters, benches,
 * and a food court of six counters (Panda Express, Sbarro, Cinnabon, Auntie Anne's, Charley's, Jamba) with tables
 * and people eating. Every tenant is a working shop: the eight on the south wall (Zara, H&M, Sephora, Nike, Apple, Lululemon,
 * Uniqlo, Aritzia), the four on the north wall (Michael Kors, Coach, Kate Spade, Swarovski), all four cart kiosks and all six food
 * counters. Only the five department-store portals on the west wall are still painted (they wait for the anchors' own interiors).
 * More shops from the mall's directory (a second food court, east-wall shops, a shop island: fashionMallRows.ts) join the same build.
 * The shell goes up with the street (walls, roof, colliders); the dressing is built lazily when the cat
 * is near the door and drawn only while she is inside (themedKit.ts lazyInterior).
 */

const HALF_PI = Math.PI / 2;
// shell centre-lines: the outer faces are x −104…−50 and z −475.3…−420, as the old solid box was
const SH = { x0: -103.4, x1: -50.6, z0: -474.7, z1: -420.6, h: 13 };
const IX0 = SH.x0 + 0.6;
const IX1 = SH.x1 - 0.6;
const IZ0 = SH.z0 + 0.6;
const IZ1 = SH.z1 - 0.6;
const CEIL = 9.6;
const DOOR_Z = -455;
const DOOR_W = 8;
const RING = [0xe8d8c0, 0xcdbf9f];

interface Tenant {
  name: string;
  sub?: string;
  fg: string;
  bg: string;
  frame: number;
  glass?: number;
  font?: string;
  catalog?: string;
  hint?: string;
}

const SOUTH: Tenant[] = [
  { name: 'ZARA', fg: '#ffffff', bg: '#111111', frame: 0x1a1a1c, font: '"Arial Narrow", Arial, sans-serif', catalog: 'fm-zara', hint: 'a jacket, a scarf, a mini perfume' },
  { name: 'H&M', fg: '#ffffff', bg: '#d0161f', frame: 0xb00f18, glass: 0xfff4e8, font: 'Arial, sans-serif', catalog: 'fm-hm', hint: 'a hoodie, a dad cap, socks' },
  { name: 'SEPHORA', fg: '#ffffff', bg: '#000000', frame: 0x16161a, font: 'Arial, sans-serif', catalog: 'fm-sephora', hint: 'testers, mini perfumes, face masks' },
  { name: 'NIKE', fg: '#ffffff', bg: '#101010', frame: 0x2a2a2e, glass: 0xf4f4ff, font: 'Impact, "Arial Black", sans-serif', catalog: 'fm-nike', hint: 'runners, socks, a water bottle' },
  { name: 'APPLE', fg: '#e8e8ec', bg: '#1d1d20', frame: 0xc8c8cc, glass: 0xffffff, font: 'Arial, sans-serif', catalog: 'fm-apple', hint: 'cases, cables, earbuds' },
  { name: 'LULULEMON', fg: '#ffffff', bg: '#c8102e', frame: 0xa00c22, font: 'Arial, sans-serif', catalog: 'fm-lululemon', hint: 'leggings, a belt bag, a water bottle' },
  { name: 'UNIQLO', fg: '#ffffff', bg: '#ee1c25', frame: 0xc8141c, font: 'Arial, sans-serif', catalog: 'fm-uniqlo', hint: 'a tee, a fleece, Heattech socks' },
  { name: 'ARITZIA', fg: '#e8dcc8', bg: '#2a2622', frame: 0x4a4038, font: 'Georgia, serif', catalog: 'fm-aritzia', hint: 'sweatpants, a blazer, a tote' },
];
const NORTH_W: Tenant[] = [
  { name: 'MICHAEL KORS', fg: '#f4e6c0', bg: '#181410', frame: 0x2a2418, font: 'Georgia, serif', catalog: 'fm-kors', hint: 'a tote, a gold watch, a wallet' },
];
const NORTH_E: Tenant[] = [
  { name: 'COACH', fg: '#f6e6c4', bg: '#6a3a1e', frame: 0x4a2814, font: 'Georgia, serif', catalog: 'fm-coach', hint: 'a Tabby bag, a card case, gloves' },
  { name: 'KATE SPADE', fg: '#ffffff', bg: '#e8368f', frame: 0xc02a76, font: 'Georgia, serif', catalog: 'fm-kate-spade', hint: 'a polka-dot tote, a coin purse, flats' },
  { name: 'SWAROVSKI', sub: 'CRYSTAL', fg: '#ffffff', bg: '#101820', frame: 0x1c2832, font: 'Georgia, serif', catalog: 'fm-swarovski', hint: 'a crystal swan, a bracelet, a hair clip' },
];
const COUNTERS: Array<{ name: string; sub: string; fg: string; bg: string; wall: number; catalog?: string; hint?: string }> = [
  { name: 'PANDA EXPRESS', sub: 'ORANGE CHICKEN • CHOW MEIN', fg: '#ffffff', bg: '#c8102e', wall: 0xc8102e, catalog: 'fm-panda', hint: 'orange chicken bowl' },
  { name: 'SBARRO', sub: 'NEW YORK PIZZA', fg: '#ffffff', bg: '#1e6a2e', wall: 0xd8301e, catalog: 'fm-sbarro', hint: 'a pepperoni slice' },
  { name: 'CINNABON', sub: 'WARM CINNAMON ROLLS', fg: '#ffffff', bg: '#1c4a9a', wall: 0xe8e0d0, catalog: 'fm-cinnabon', hint: 'a classic roll' },
  { name: 'AUNTIE ANNE’S', sub: 'HAND-ROLLED PRETZELS', fg: '#fff2c8', bg: '#7a1a1a', wall: 0xf2d090, catalog: 'fm-aunties', hint: 'an original pretzel' },
  { name: 'CHARLEY’S', sub: 'PHILLY STEAKS', fg: '#fff0d0', bg: '#1a1a1e', wall: 0xc8a060, catalog: 'fm-charleys', hint: 'a cheesesteak, fries' },
  { name: 'JAMBA', sub: 'SMOOTHIES & JUICE', fg: '#ffffff', bg: '#e8681a', wall: 0xf4a030, catalog: 'fm-jamba', hint: 'a strawberry smoothie' },
];
const CW = 4.4; // food-court counter width
const CX0 = IX0 + 6.4; // the counters' west edge
/** The north wall's tenants, west to east. The door's x is the one number its storefront and its shop spot both come from. */
const NORTH: Array<Tenant & { x: number }> = [
  ...NORTH_W.map((t, i) => ({ ...t, x: IX0 + 3.2 + i * 6.4 })),
  ...NORTH_E.map((t, i) => ({ ...t, x: CX0 + CW * COUNTERS.length + 3.2 + i * 6.4 })),
];
// the five anchors' west-wall portals, at the centres of their slices (fashionShowAnchors.ts), south to north
// (each portal answers F with its store's own small menu: storefrontCatalogs.ts)
const ANCHORS: Array<{ z: number; name: string; fg: string; bg: string; frame: number; shop?: string; closed?: string }> = [
  { z: -425.85, name: 'NEIMAN MARCUS', fg: '#f0e4cc', bg: '#1c1916', frame: 0x2a2620, shop: 'fashion-neiman' },
  // Saks closed here in May 2026 (a WARN notice, Review-Journal and Las Vegas Sun) and is not on the mall's directory: a dark front, no shop behind it
  { z: -436.85, name: 'SAKS FIFTH AVENUE', fg: '#ffffff', bg: '#101010', frame: 0x1c1c1e, closed: 'Saks Fifth Avenue closed at Fashion Show in May 2026 (not on the mall directory): a dark front, nobody goes in' },
  { z: -447.9, name: 'NORDSTROM', fg: '#ffffff', bg: '#0e0e10', frame: 0x34383e, shop: 'fashion-nordstrom' },
  { z: -459, name: 'MACY’S', fg: '#ffffff', bg: '#c8102e', frame: 0x8a0c20, shop: 'fashion-macys' },
  { z: -469.85, name: 'DILLARD’S', fg: '#f0e4c4', bg: '#16382e', frame: 0x1c2e28, shop: 'fashion-dillards' },
];
const KIOSKS: Array<{ x: number; z: number; name: string; col: number; catalog?: string; hint?: string }> = [
  { x: -61, z: -451.8, name: 'SUNGLASS HUT', col: 0xf2c230, catalog: 'fm-sunglass', hint: 'aviators, wayfarers, a lens cloth' },
  { x: -73, z: -458.2, name: 'PHONE CASES', col: 0x2a9ad8, catalog: 'fm-phone', hint: 'cases, protectors, cables' },
  { x: -86, z: -451.8, name: 'MALL GIFTS', col: 0xd8503a, catalog: 'fm-gifts', hint: 'magnets, mugs, a snow globe' },
  { x: -97, z: -458.2, name: 'WATCH REPAIR', col: 0x8a6a3a, catalog: 'fm-watch', hint: 'a battery, a band, a dress watch' },
];

function tileTex(): THREE.CanvasTexture {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      for (let y = 0; y < 2; y++) {
        for (let x = 0; x < 2; x++) {
          ctx.fillStyle = (x + y) % 2 ? '#e6dcc8' : '#eee6d4';
          ctx.fillRect((x * w) / 2, (y * h) / 2, w / 2, h / 2);
        }
      }
      ctx.strokeStyle = 'rgba(150,135,110,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, w, h);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    },
    true
  );
}

function ceilTex(): THREE.CanvasTexture {
  return canvasTex(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#f2efe8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(190,184,170,0.7)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    },
    true
  );
}

/** A food-court counter against the north wall: a lit back panel, the menu board, a glass-front counter. */
function counter(k: Kit, sheet: SignSheet, sign: [number, number, number, number], x: number, w: number, c: (typeof COUNTERS)[number]): void {
  const z = IZ0;
  k.box(vcMat(0.7), c.wall, x, 2.2, z + 0.15, w - 0.1, 4.4, 0.3);
  k.box(glowMat(), 0xfff2d8, x, 1.9, z + 0.34, w - 0.7, 1.4, 0.03);
  for (let i = 0; i < 3; i++) k.box(vcMat(0.6), 0xe8d8c0, x - (w - 1.4) / 3 + (i * (w - 1.4)) / 3, 1.5, z + 0.5, 0.7, 0.5, 0.4);
  k.box(vcMat(0.55), 0x2a2a30, x, 0.55, z + 1.55, w - 0.3, 1.1, 1.0);
  k.box(vcMat(0.5, 0.4), 0xd8d8dc, x, 1.13, z + 1.55, w - 0.3, 0.06, 1.1);
  k.box(vcMat(0.3, 0.2), 0xffffff, x, 1.6, z + 2.05, w - 0.3, 0.9, 0.03);
  sheet.quad(k, sign, x, 3.8, z + 0.4, Math.min(w - 0.3, 4.0), 0.95, 0);
  k.box(vcMat(0.6), c.wall, x, 3.8, z + 0.36, Math.min(w - 0.1, 4.2), 1.05, 0.05);
}

export function buildFashionMall(b: WorldBuilder): void {
  const doors: Door[] = [{ side: 'east', at: DOOR_Z, width: DOOR_W, h: 5 }];
  const gate = hallShell(b, { ...SH, wall: mat(0xe8e5df, 0.55, 0.1), doors, t: 1.2 });
  b.zone('Fashion Show mall', SH.x0 - 0.6, SH.x1 + 0.6, SH.z0 - 0.6, SH.z1 + 0.6);
  b.zone('Fashion Show food court', -97, -69, -474.7, -460);
  b.crowd.tourists.push({ pts: [[-54, DOOR_Z + 1.5], [-98, DOOR_Z + 1.5]], prop: 'bag' }, { pts: [[-98, DOOR_Z - 1.8], [-58, DOOR_Z - 1.8]], prop: 'none' });

  // ---- working shops: their counters and floor spots are part of the shell (they cost nothing from the street)
  const title = (n: string): string => n.split(' ').map((w) => (w.includes('&') ? w : w[0] + w.slice(1).toLowerCase())).join(' ');
  const spot = (catalog: string, x: number, z: number, label: string, hint: string): void => {
    b.shopSpots.push({ kind: 'store', catalog, position: new THREE.Vector3(x, 0, z), radius: 2.5, label, hint });
  };
  const tw = (IX1 - IX0) / SOUTH.length;
  SOUTH.forEach((t, i) => {
    if (t.catalog) spot(t.catalog, IX0 + tw * (i + 0.5), IZ1 - 2.2, title(t.name), t.hint ?? '');
  });
  // the north wall's tenants: the spot stands 2.2 m in from the tenant's door, as the south wall's do
  NORTH.forEach((t) => {
    if (t.catalog) spot(t.catalog, t.x, IZ0 + 2.2, title(t.name), t.hint ?? '');
  });
  const cw = CW;
  const cx0 = CX0;
  COUNTERS.forEach((c, i) => {
    const x = cx0 + cw * (i + 0.5);
    b.collider(x - cw / 2 + 0.05, x + cw / 2 - 0.05, IZ0, IZ0 + 2.2, 0, 1.2, true);
    if (c.catalog) spot(c.catalog, x, IZ0 + 3.4, title(c.name), c.hint ?? '');
  });
  for (const kk of KIOSKS) {
    b.collider(kk.x - 1.3, kk.x + 1.3, kk.z - 0.8, kk.z + 0.8, 0, 1.2, true);
    if (kk.catalog) spot(kk.catalog, kk.x, kk.z + (kk.z < DOOR_Z ? -1.8 : 1.8), title(kk.name), kk.hint ?? '');
  }

  // more shops from the directory (the second food court on an island, then east-wall shops and a shop island): their F spots and colliders go up now, their fronts join the build below
  const dressRows = fashionMallRows(b);

  // ---- dressing (lazy, door-gated)
  const sheet = new SignSheet([2048, 1536]);
  const sSouth = SOUTH.map((t) => sheet.text(512, 110, t.name, t.fg, t.bg, t.font, t.sub));
  const sNorth = NORTH.map((t) => sheet.text(512, 110, t.name, t.fg, t.bg, t.font, t.sub));
  const sCounter = COUNTERS.map((c) => sheet.text(512, 130, c.name, c.fg, c.bg, 'Arial, sans-serif', c.sub, '#ffffff'));
  const sAnchor = ANCHORS.map((a) => sheet.text(512, 110, a.name, a.fg, a.bg, 'Georgia, serif', undefined, '#c8a860'));
  const sKiosk = KIOSKS.map((kk) => sheet.text(256, 60, kk.name, '#ffffff', '#' + kk.col.toString(16).padStart(6, '0'), 'Arial, sans-serif'));
  const sWelcome = sheet.text(768, 140, 'FASHION SHOW', '#f4e6c0', '#14110e', 'Georgia, serif', 'THE MALL • LAS VEGAS', '#c8a860');
  const sDir = sheet.text(384, 160, 'DIRECTORY', '#ffffff', '#1a3a5a', 'Arial, sans-serif', 'FOOD COURT ← • ANCHORS ←', '#ffffff');

  lazyInterior(b, 'interior:fashion-mall', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(404);

    // floor, with a darker runner down the concourse, and the ceiling with its light coves and long skylight
    floorRect(k, mapLit(tileTex(), 0.28, 0.05), IX0, IX1, IZ0, IZ1, 0.03, 4);
    k.box(vcMat(0.35), RING[1], (IX0 + IX1) / 2, 0.045, DOOR_Z, IX1 - IX0 - 2, 0.01, 5.2);
    k.box(vcMat(0.35), 0xb89a5a, (IX0 + IX1) / 2, 0.05, DOOR_Z - 2.7, IX1 - IX0 - 2, 0.012, 0.18);
    k.box(vcMat(0.35), 0xb89a5a, (IX0 + IX1) / 2, 0.05, DOOR_Z + 2.7, IX1 - IX0 - 2, 0.012, 0.18);
    ceilRect(k, mapGlow(ceilTex()), IX0, IX1, IZ0, IZ1, CEIL, 4);
    for (let x = IX0 + 3; x < IX1 - 1; x += 6) {
      k.box(glowMat(), 0xfff4dc, x, CEIL - 0.06, IZ1 - 1.6, 3.4, 0.08, 0.6);
      k.box(glowMat(), 0xfff4dc, x, CEIL - 0.06, IZ0 + 7.2, 3.4, 0.08, 0.6);
    }
    for (let x = IX1 - 5; x > IX0 + 2; x -= 4) k.box(glowMat(), 0xfff8ea, x, CEIL - 0.04, DOOR_Z, 2.4, 0.06, 7);
    k.box(glowMat(), 0xfff8ea, -84, CEIL - 0.03, DOOR_Z, 14, 0.06, 15);
    // cornice bands round the walls hide the shell's plain white above the shopfronts
    const cor = vcMat(0.6);
    k.box(cor, 0xcfc5b2, (IX0 + IX1) / 2, 8.4, IZ1 - 0.2, IX1 - IX0, 2.4, 0.4);
    k.box(cor, 0xcfc5b2, (IX0 + IX1) / 2, 8.4, IZ0 + 0.2, IX1 - IX0, 2.4, 0.4);
    k.box(cor, 0xcfc5b2, IX0 + 0.2, 8.4, (IZ0 + IZ1) / 2, 0.4, 2.4, IZ1 - IZ0);
    k.box(cor, 0xcfc5b2, IX1 - 0.2, 8.4, (IZ0 + IZ1) / 2, 0.4, 2.4, IZ1 - IZ0);
    k.box(vcMat(0.6), 0xb89a5a, (IX0 + IX1) / 2, 7.15, IZ1 - 0.2, IX1 - IX0, 0.1, 0.45);
    k.box(vcMat(0.6), 0xb89a5a, (IX0 + IX1) / 2, 7.15, IZ0 + 0.2, IX1 - IX0, 0.1, 0.45);

    // tenants: the south wall (facing north) and the north wall either side of the food court
    SOUTH.forEach((t, i) => storefront(k, sheet, sSouth[i], IX0 + tw * (i + 0.5), IZ1, Math.PI, tw - 0.25, 6.4, t.frame, t.glass));
    NORTH.forEach((t, i) => storefront(k, sheet, sNorth[i], t.x, IZ0, 0, 6.2, 6.4, t.frame, t.glass));
    COUNTERS.forEach((c, i) => counter(k, sheet, sCounter[i], cx0 + cw * (i + 0.5), cw, c));
    // the department stores' west-wall entrances: tall dark portals with a gilt name
    ANCHORS.forEach((a, i) => storefront(k, sheet, sAnchor[i], IX0, a.z, HALF_PI, 9, 6.4, a.frame, 0xe8dcc0, 0x2a2420, a.shop ? storeShop(b, a.shop) : undefined, a.closed));
    // the mall's own name over the atrium doors, and a directory by them
    sheet.quad(k, sWelcome, IX1 - 0.12, 6.9, DOOR_Z, 6.4, 1.2, -HALF_PI);
    k.box(vcMat(0.5), 0x3a3a40, IX1 - 1.4, 0.8, DOOR_Z + 6.2, 0.12, 1.6, 2.0);
    sheet.quad(k, sDir, IX1 - 1.46, 1.55, DOOR_Z + 6.2, 1.8, 0.75, -HALF_PI);

    // cart kiosks
    for (let i = 0; i < KIOSKS.length; i++) {
      const kk = KIOSKS[i];
      looksUsable('kiosk', kk.x, kk.z + (kk.z < DOOR_Z ? -1.9 : 1.9)); // a mall cart kiosk, aisle side
      k.box(vcMat(0.6), 0xd8d2c4, kk.x, 0.55, kk.z, 2.4, 1.1, 1.2);
      k.box(vcMat(0.4), kk.col, kk.x, 1.12, kk.z, 2.5, 0.08, 1.3);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(vcMat(0.4, 0.6), 0x2a2a30, kk.x + sx * 1.15, 1.9, kk.z + sz * 0.55, 0.06, 1.6, 0.06);
      k.box(vcMat(0.6), kk.col, kk.x, 2.78, kk.z, 2.8, 0.12, 1.8);
      for (const s of [-1, 1]) sheet.quad(k, sKiosk[i], kk.x, 2.52, kk.z + s * 0.93, 2.2, 0.5, s > 0 ? 0 : Math.PI);
      for (let j = 0; j < 5; j++) k.box(vcMat(0.5), j % 2 ? 0xf4f0e8 : 0x303036, kk.x - 0.9 + j * 0.45, 1.3, kk.z, 0.3, 0.28, 0.4);
      ppl.standing.push({ x: kk.x + 0.7, z: kk.z + (kk.z < DOOR_Z ? 1.4 : -1.4), rot: kk.z < DOOR_Z ? Math.PI : 0, shirt: GUEST_SHIRTS[(i * 3) % GUEST_SHIRTS.length] });
    }

    // food court tables: round tops on a pedestal with four chairs, eaters in a third of them
    const tz0 = IZ0 + 6.4;
    let seat = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        const x = cx0 + 3.2 + col * 4.4;
        const z = tz0 + row * 3.6;
        k.cyl(vcMat(0.4), 0xd8d2c4, x, 0.74, z, 0.55, 0.55, 0.05, 14);
        k.cyl(vcMat(0.4, 0.5), 0x2a2a30, x, 0.38, z, 0.06, 0.1, 0.72, 8);
        b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, 0.8, true);
        for (const [cx, cz] of [[-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8]] as const) {
          k.box(vcMat(0.6), (row + col) % 2 ? 0xd8503a : 0x2a6ad8, x + cx, 0.45, z + cz, 0.42, 0.06, 0.42);
          k.box(vcMat(0.6), 0x2a2a30, x + cx, 0.22, z + cz, 0.06, 0.44, 0.06);
        }
        if (++seat % 3 !== 0) ppl.seated.push({ x: x + 0.8, y: 0.15, z, rot: HALF_PI, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
        if (seat % 4 === 0) ppl.seated.push({ x: x - 0.8, y: 0.15, z, rot: -HALF_PI, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
      }
    }
    // planters with palms and a few benches off the walking line
    for (const [x, z] of [[-66, -446], [-80, -464], [-92, -447], [-58, -463], [-100, -447], [-72, -443]] as const) {
      pottedPalm(k, x, z, 3.2, 0x8a6a4a);
      k.box(vcMat(0.7), 0x9a8a72, x, 0.2, z, 1.4, 0.4, 1.4);
    }
    for (const [x, z, ry] of [[-57, -448.2, 0], [-70, -447, 0], [-90, -448, 0], [-64, -462.6, Math.PI]] as const) {
      b.seat({ kind: 'bench', x, y: 0, z, h: 0.46, yaw: ry });
      k.at(x, 0, z, ry, () => {
        k.box(vcMat(0.6), 0x4a3a2a, 0, 0.42, 0, 2.0, 0.08, 0.55);
        k.box(vcMat(0.6), 0x4a3a2a, 0, 0.75, -0.25, 2.0, 0.5, 0.06);
        for (const sx of [-0.85, 0.85]) k.box(vcMat(0.4, 0.6), 0x2a2a30, sx, 0.2, 0, 0.08, 0.4, 0.5);
      });
    }
    // shoppers along the concourse and in front of the tenants
    for (let i = 0; i < 44; i++) {
      const south = i % 4 === 0;
      const x = IX0 + 3 + rnd() * (IX1 - IX0 - 6);
      const z = south ? IZ1 - 3.2 - rnd() * 1.4 : i % 5 === 1 ? IZ0 + 26 + rnd() * 6 : DOOR_Z - 3.6 + rnd() * 7.2;
      ppl.standing.push({ x, z, rot: rnd() * Math.PI * 2, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
    }
    dressRows(k, ppl);
    // light on the floor under the skylight and at each counter and entrance
    lightPool(k, -84, DOOR_Z, 7.5, 0x2a2418);
    lightPool(k, IX1 - 3, DOOR_Z, 4.5, 0x2a2418);
    for (let i = 0; i < COUNTERS.length; i++) lightPool(k, cx0 + cw * (i + 0.5), IZ0 + 3.2, 2.2, 0x3a2812);
    const flushed = k.flush(group);
    for (const m of flushed) m.receiveShadow = false;
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });

  b.light(0xfff0dc, 22, 46, -77, 8.4, DOOR_Z, 0.8);
  b.light(0xffe6c8, 14, 30, -60, 8.0, -440, 0.8);
}
