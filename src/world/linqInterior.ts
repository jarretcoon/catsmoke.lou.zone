import * as THREE from 'three';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { GUEST_SHIRTS, Kit, buildPeople, glassMat, glowMat, vcMat, type PeopleLists } from './interiorKit';
import { canvasTex, lazyInterior, mapLit, prng } from './themedKit';
import { SignSheet, cable, floorRect, gateOf, islandBar, lightPool } from './walkinKit';
import './walkinCatalogs3';

/*
 * THE LINQ HOTEL + EXPERIENCE, walk-in (build 6). The casino is the ground floor of the LINQ tower (x 27.6..56,
 * z -138..-118); the tower above is lifted to y 9 in eastSide.ts. The real casino door is "The LINQ casino doors" on
 * the Promenade (the first north-side bay, x 27.5..33), so that is the way in: a short covered walk north from the
 * Promenade to the casino wall. Look: "far from your average casino", the hexagon everywhere (carpet, wall tiles,
 * pendant lamps), violet and magenta light, white gloss.
 * - NW: the front desk under the THE LINQ hex wall;  centre: the round LINQ Bar under a cluster of hex lamps;
 * - NE: Caesars Sportsbook, a lounge (tiered seating, a wall of screens, a betting window, two glass Fan Caves);
 * - SE: the High Limit room behind glass;  south wall: Chayo's casino-side window with the mechanical bull.
 */

export const LINQ_HOTEL = { CX0: 27.6, CX1: 56, CZ0: -138, CZ1: -118, H: 9 };
const { CX0, CX1, CZ0, CZ1, H: CH } = LINQ_HOTEL;
const CY = 6.2;
const ix0 = CX0 + 0.6;
const ix1 = CX1 - 0.6;
const iz0 = CZ0 + 0.6;
const iz1 = CZ1 - 0.6;
const DOOR_X = 30.7;
const DOOR_W = 4.2;
/** The covered walk from the Promenade (z -111.5) to the casino wall. */
const WALK = { x0: 28.4, x1: 33, z0: -117.4, z1: -111.5 };

type Rect = [number, number, number, number];
const ENTRY: Rect = [28.6, 33.4, -130, iz1];
const AISLE: Rect = [28.6, ix1, -124.6, -121.8];
const DESK: Rect = [29, 40.6, iz0, -133.2];
const BAR = { x: 41.6, z: -129.4, r: 2.4 };
const SPORTS: Rect = [44.6, ix1, iz0, -128.2];
const HIGH: Rect = [49.6, ix1, -125.8, iz1];
const CHAYO: Rect = [38, 46.4, -122.4, iz1];

type Table = { game: 'blackjack' | 'roulette' | 'craps'; x: number; z: number; rot?: number; label: string };
const TABLES: Table[] = [
  { game: 'blackjack', x: 34.4, z: -130.8, label: 'LINQ Blackjack' },
  { game: 'blackjack', x: 34.4, z: -127.0, label: 'LINQ Blackjack' },
  { game: 'roulette', x: 47.4, z: -126.0, label: 'LINQ Roulette' },
];

// ---------------------------------------------------------------- textures
function hexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
let _carpet: THREE.CanvasTexture | null = null;
/** The LINQ carpet: deep violet hexagons outlined in lilac, a few cells lit magenta or teal (tile = 3.2 m). */
function hexCarpet(): THREE.CanvasTexture {
  return (_carpet ??= canvasTex(256, 222, (ctx, w, h) => {
    ctx.fillStyle = '#150c28';
    ctx.fillRect(0, 0, w, h);
    const r = 64 / Math.sqrt(3);
    const dy = r * 1.5;
    let seed = 17;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let row = -1; row <= 5; row++)
      for (let col = -1; col <= 4; col++) {
        const cx = col * 64 + (row & 1 ? 32 : 0);
        const cy = row * dy;
        const q = rnd();
        ctx.fillStyle = q < 0.14 ? 'rgba(232,58,168,0.34)' : q < 0.26 ? 'rgba(58,216,224,0.22)' : q < 0.55 ? 'rgba(122,77,255,0.16)' : 'rgba(60,36,110,0.18)';
        hexPath(ctx, cx, cy, r - 1.5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(176,140,255,0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
  }, true));
}
function hexWall(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#100820';
  ctx.fillRect(0, 0, w, h);
  const r = 24;
  const dx = r * Math.sqrt(3);
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let row = -1; row < h / (r * 1.5) + 1; row++)
    for (let col = -1; col < w / dx + 1; col++) {
      const cx = col * dx + (row & 1 ? dx / 2 : 0);
      const cy = row * r * 1.5;
      const q = rnd();
      ctx.fillStyle = q < 0.2 ? 'rgba(232,58,168,0.55)' : q < 0.4 ? 'rgba(138,90,255,0.5)' : q < 0.5 ? 'rgba(58,216,224,0.4)' : 'rgba(40,24,80,0.7)';
      hexPath(ctx, cx, cy, r - 2);
      ctx.fill();
    }
  ctx.fillStyle = 'rgba(8,4,16,0.62)';
  ctx.fillRect(w * 0.12, h * 0.28, w * 0.76, h * 0.44);
  ctx.shadowColor = '#e83aa8';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffffff';
  ctx.font = `200 ${Math.round(h * 0.3)}px "Avenir Next", "Segoe UI Light", "Helvetica Neue", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE LINQ', w / 2, h * 0.47);
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#e8c8ff';
  ctx.font = `600 ${Math.round(h * 0.075)}px Arial, sans-serif`;
  ctx.fillText('HOTEL + EXPERIENCE', w / 2, h * 0.64);
}

// ---------------------------------------------------------------- bits
/** A hexagonal pendant lamp on a cable. */
function hexLamp(k: Kit, x: number, y: number, z: number, r: number, color: number, cy: number): void {
  cable(k, x, y + 0.2, z, cy, 0x8a7ab0);
  k.cyl(vcMat(0.3, 0.6), 0xe8e4f4, x, y + 0.1, z, r, r, 0.12, 6);
  k.cyl(glowMat(), color, x, y, z, r * 0.92, r * 0.92, 0.1, 6);
}
function stool(k: Kit, x: number, z: number, seat: number): void {
  k.cyl(vcMat(0.3, 0.7), 0xd8d4e8, x, 0.3, z, 0.03, 0.03, 0.6, 5);
  k.cyl(vcMat(0.5), seat, x, 0.62, z, 0.2, 0.2, 0.08, 6);
}
function lounger(k: Kit, x: number, z: number, ry: number, len: number, col: number): void {
  k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.4), col, 0, 0.3, 0, len, 0.45, 0.9);
    k.box(vcMat(0.4), col, 0, 0.68, -0.4, len, 0.55, 0.16);
    for (const sx of [-1, 1]) k.box(vcMat(0.4), col, (sx * (len - 0.22)) / 2, 0.45, 0, 0.22, 0.5, 0.9);
  });
}

// ---------------------------------------------------------------- build
/** `way`: the true-size map's floor goes on through the west wall (src/districts/moreFloor.ts): no slot row stands there then, and no plinth behind it. */
export function buildLinqWalkIn(b: WorldBuilder, floor?: { map: THREE.Texture; metres: number }, way?: { side: 'north' | 'south' | 'east' | 'west'; at: number; width: number }): void {
  buildCasinoFloor(b, {
    id: 'linq-hotel',
    casinoName: 'The LINQ',
    minX: CX0,
    maxX: CX1,
    minZ: CZ0,
    maxZ: CZ1,
    height: CH,
    entrance: { side: 'south', at: DOOR_X, width: DOOR_W },
    ...(way && { extraEntrances: [{ ...way, inner: true }] }),
    interior: {
      ceiling: 'tray',
      ceilingY: CY,
      chandeliers: false,
      bar: false,
      columns: false,
      cashier: false,
      // hand-placed: the cage on the north wall between the front desk and the Sportsbook
      wallFixtures: [{ kind: 'cage', side: 'north', u: 42.6, w: 3.2 }],
      sportsbook: false,
      highLimit: false,
      fill: 0.9,
      trim: 0xb08aff,
      cove: 0xc060ff,
      wainscot: 0x241440,
      upperWall: 0x1c1030,
      seat: 0x6a3ad8,
      slotThemes: [4, 1, 6, 2, 0],
      paths: [ENTRY, AISLE],
      keepOut: [DESK, [BAR.x - 3.2, BAR.x + 3.2, BAR.z - 3.2, BAR.z + 3.2], SPORTS, HIGH, CHAYO],
    },
    carpet: ['#150c28', '#6a3ad8'],
    wall: 0x1c1030,
    ceiling: 0x120a22,
    ceilingGlow: 0x6a3ad8,
    light: 0xe8d8ff,
    // down the west wall beside the way in, and a short row by Chayo's window
    slots: { accent: '#e83aa8', topper: 0xe83aa8, rows: [
        ...(way ? [] : [{ x: 28.9, z: -125.5, count: 7, along: 'z' as const, facing: Math.PI / 2 }]),
        { x: 35.7, z: -119.3, count: 4, along: 'x', facing: Math.PI },
      ] },
    slotLabel: 'LINQ Slots',
    tables: TABLES,
    felt: 0x3a1a6a,
    guard: { kick: [DOOR_X, -108.6] },
    pickups: [
      { x: 52.6, y: 1.2, z: -135.4, amount: 5, label: 'Fan Cave Snack Stash!' },
      { x: 30.6, y: 1.2, z: -135.6, amount: 4, label: 'Check-In Mint Dish' },
    ],
    tourists: [
      { pts: [[30.7, -108.6], [30.7, -120], [36, -123], [46, -123]], prop: 'yard-drink' },
      { pts: [[32, -109], [32, -119], [31.6, -126]], prop: 'camera' },
    ],
  });
  b.zone('The LINQ Casino', ix0, ix1, iz0, iz1);
  b.zone('LINQ Check-In', DESK[0], DESK[1], DESK[2], DESK[3] + 1.6);
  b.zone('The LINQ Bar', BAR.x - 3.4, BAR.x + 3.4, BAR.z - 3.4, BAR.z + 3.4);
  b.zone('Caesars Sportsbook (LINQ)', SPORTS[0], SPORTS[1], SPORTS[2], SPORTS[3]);
  b.zone('High Limit (LINQ)', HIGH[0], HIGH[1], HIGH[2], HIGH[3]);
  b.zone('LINQ Casino Entrance', WALK.x0 - 0.9, WALK.x1, WALK.z0, WALK.z1);

  // the Promenade doors: a lit portal in the first north-side bay (the old solid box is skipped in linqPromenade.ts)
  {
    const k = new Kit();
    const ds = new SignSheet([512, 256]);
    const sLinq = ds.add(512, 150, (ctx, w, h) => {
      ctx.fillStyle = '#08040f';
      ctx.fillRect(0, 0, w, h);
      ctx.shadowColor = '#e83aa8';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffffff';
      ctx.font = `200 ${Math.round(h * 0.56)}px "Avenir Next", "Segoe UI Light", "Helvetica Neue", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('THE LINQ', w / 2, h * 0.4);
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#e8c8ff';
      ctx.font = `600 ${Math.round(h * 0.15)}px Arial, sans-serif`;
      ctx.fillText('HOTEL + EXPERIENCE  •  CASINO', w / 2, h * 0.82);
    });
    const sDir = ds.text(512, 100, 'CASINO', '#f0e4ff', '#10081e', 'Arial, sans-serif', 'SPORTSBOOK • CHAYO • CHECK-IN', '#c070ff');
    const cx = (WALK.x0 + WALK.x1) / 2;
    const cz = (WALK.z0 + WALK.z1) / 2;
    const zf = WALK.z1;
    // floor, roof with a violet light strip, the lintel with the sign, the upper storeys over the walk
    k.box(vcMat(0.5), 0x140a24, cx, 0.03, cz, WALK.x1 - WALK.x0, 0.06, WALK.z1 - WALK.z0);
    for (const sx of [-1, 1]) k.box(glowMat(), 0xb060ff, cx + sx * (WALK.x1 - WALK.x0 - 0.3) / 2, 0.07, cz, 0.06, 0.02, WALK.z1 - WALK.z0 - 0.4);
    k.box(vcMat(0.6, 0.3), 0x1c1030, cx, 4.7, cz, WALK.x1 - WALK.x0 + 0.1, 0.3, WALK.z1 - WALK.z0 + 0.1);
    k.box(glowMat(), 0xd090ff, cx, 4.52, cz, WALK.x1 - WALK.x0 - 0.8, 0.04, 0.5);
    k.box(vcMat(0.7), 0x2a2a34, cx, 6.35, cz, WALK.x1 - WALK.x0 + 0.1, 3.3, WALK.z1 - WALK.z0 + 0.1);
    k.box(vcMat(0.4, 0.5), 0x08040f, cx, 5.9, zf + 0.12, WALK.x1 - WALK.x0 - 0.4, 2.0, 0.2);
    ds.quad(k, sLinq, cx, 5.9, zf + 0.24, WALK.x1 - WALK.x0 - 0.6, (WALK.x1 - WALK.x0 - 0.6) * (150 / 512), 0);
    k.box(glowMat(), 0xb060ff, cx, 4.84, zf + 0.12, WALK.x1 - WALK.x0, 0.07, 0.07);
    for (const sx of [WALK.x0, WALK.x1]) k.box(glowMat(), 0xb060ff, sx, 2.4, zf + 0.12, 0.07, 4.84, 0.07);
    // the west pier of the bay (the Sweet Sin box is the east wall)
    k.box(vcMat(0.7), 0x2a2a34, (27.5 + WALK.x0) / 2, 4.0, cz, WALK.x0 - 27.5, 8, WALK.z1 - WALK.z0);
    // a directory on the Sweet Sin wall (east side of the walk), facing west
    k.box(vcMat(0.4, 0.5), 0x10081e, WALK.x1 - 0.12, 2.9, cz - 1.0, 0.06, 1.0, 3.8);
    ds.quad(k, sDir, WALK.x1 - 0.16, 2.9, cz - 1.0, 3.6, 0.85, -Math.PI / 2);
    // sconces down the walk
    for (let i = 0; i < 3; i++) {
      const sz = WALK.z0 + 1.2 + i * 1.8;
      k.box(glowMat(), 0xe0b8ff, WALK.x0 + 0.1, 2.5, sz, 0.1, 0.7, 0.22);
    }
    const g = new THREE.Group();
    k.flush(g);
    b.add(g);
    b.collider(27.5, WALK.x0, WALK.z0, WALK.z1, 0, 8, true);
    // plinth under the tower's west edge, between the old tower face and the casino wall (x 22..27.6)
    if (!way) b.collider(22, 27.5, CZ0, CZ1, 0, CH, true);
  }

  // the plinth's skin (x 22..27.5), so the lifted tower sits on a base, not on air
  if (!way) {
    const k = new Kit();
    k.box(vcMat(0.7), 0x2a2a34, 24.75, CH / 2, (CZ0 + CZ1) / 2, 5.5, CH, CZ1 - CZ0);
    const g = new THREE.Group();
    k.flush(g);
    b.add(g);
  }

  // colliders and shop spots
  b.collider(DESK[0], DESK[1], -135.0, -133.2, 0, 1.15, true);
  b.collider(BAR.x - BAR.r - 0.3, BAR.x + BAR.r + 0.3, BAR.z - BAR.r - 0.3, BAR.z + BAR.r + 0.3, 0, 1.15, true);
  b.collider(45.6, 52.4, -133.2, -128.8, 0, 0.9, true); // the sportsbook's tiers
  b.collider(52.6, 53.0, -137, -128.6, 0, 3, true); // the Fan Caves' glass fronts
  b.collider(53.0, ix1, -133.4, -133.0, 0, 3, true);
  b.collider(49.6, 50.0, -125.8, -123.6, 0, 3.2, true); // High Limit glass, west side with a door gap at z -123.6..-121.2
  b.gamblingSpots.push({ id: 'linq-high-limit', casinoName: 'The LINQ', gameType: 'slots', position: new THREE.Vector3(55, 0, -125), end: new THREE.Vector3(55, 0, -119.9), label: 'The LINQ High-Limit Slots', vipOnly: true });
  b.collider(49.6, 50.0, -121.2, iz1 - 0.2, 0, 3.2, true);
  b.collider(49.6, ix1, -126.2, -125.8, 0, 3.2, true);
  b.collider(39.6, 44.6, -120.9, -120.1, 0, 1.15, true); // Chayo's window counter
  b.shopSpots.push({ kind: 'store', catalog: 'linq-bar', position: new THREE.Vector3(BAR.x, 0, BAR.z + BAR.r + 2.1), radius: 2.4, label: 'The LINQ Bar', hint: 'hexagons, neon and a tall cold drink' });
  b.shopSpots.push({ kind: 'store', catalog: 'linq-sports', position: new THREE.Vector3(47.0, 0, -127.2), radius: 2.2, label: 'Caesars Sportsbook Window', hint: 'a lounge, 50 screens, a betting window' });
  fixtureSpot(b, { catalog: deskCatalog('LINQ Hotel'), label: 'LINQ Hotel Front Desk', hint: 'a map, mints, a Do Not Disturb sign', x: 30, z: -134.1, ex: 39.6, ez: -134.1, radius: 2.4 });
  b.shopSpots.push({ kind: 'store', catalog: 'chayo', position: new THREE.Vector3(42.0, 0, -122.9), radius: 2.4, label: 'Chayo (casino side)', hint: 'margaritas, tacos, the mechanical bull' });
  b.shopSpots.push({ kind: 'store', catalog: 'linq-gift', position: new THREE.Vector3(35.4, 0, -121.2), radius: 2.0, label: 'The LINQ Shop', hint: 'Fly LINQ pins, hex shades, a ball cap' });

  // ---- dressing (lazy, door-gated)
  const sheet = new SignSheet([1024, 2048]);
  const sans = 'Arial, sans-serif';
  const sHex = sheet.add(768, 336, hexWall);
  const sBarName = sheet.text(512, 100, 'THE LINQ BAR', '#ffe8ff', '#10081e', sans, undefined, '#e83aa8');
  const sSports = sheet.text(640, 120, 'CAESARS SPORTSBOOK', '#ffffff', '#10081e', sans, 'AT THE LINQ • 50 SCREENS', '#e83aa8');
  const sFan = sheet.text(384, 80, 'FAN CAVE', '#ffffff', '#10081e', sans, undefined, '#3ad8e0');
  const sHigh = sheet.text(512, 100, 'HIGH LIMIT', '#f4e0a8', '#10081e', 'Georgia, serif', 'THE LINQ', '#c8a050');
  const sChayo = sheet.add(512, 190, (ctx, w, h) => {
    ctx.fillStyle = '#1a0c10';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff6a3a';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.shadowColor = '#ff6a3a';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffd0a8';
    ctx.font = 'italic bold 84px "Brush Script MT", "Segoe Script", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Chayo', w * 0.55, 66);
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ff9a6a';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('MEXICAN KITCHEN + TEQUILA BAR', w / 2, 146);
    // a sugar skull
    ctx.fillStyle = '#fff0e0';
    ctx.beginPath();
    ctx.arc(60, 66, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0c10';
    for (const ex of [-12, 12]) {
      ctx.beginPath();
      ctx.arc(60 + ex, 60, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(56, 72, 8, 10);
    ctx.fillStyle = '#e83a7a';
    ctx.beginPath();
    ctx.arc(60 - 12, 60, 4, 0, Math.PI * 2);
    ctx.arc(60 + 12, 60, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  const sWay = sheet.text(640, 100, 'CHECK-IN  ▴  SPORTSBOOK  ▸', '#f0e4ff', '#10081e', sans, 'CHAYO • HIGH LIMIT ▾ • PROMENADE', '#c070ff');
  const sGift = sheet.text(384, 80, 'THE LINQ SHOP', '#ffffff', '#10081e', sans, undefined, '#e83aa8');
  const sLogo = sheet.text(384, 80, 'THE LINQ', '#ffffff', '#10081e', sans, undefined, '#e83aa8');
  const sOdds = sheet.add(512, 288, (ctx, w, h) => {
    ctx.fillStyle = '#06080c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e83aa8';
    ctx.fillRect(0, 0, w, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TODAY • LIVE ODDS', 16, 24);
    const rows = [
      ['DAL @ PHI', '-2.5', '47.5'],
      ['BOS @ DEN', '+3.0', '221'],
      ['LAL @ MIA', '-1.5', '214.5'],
      ['KC @ BUF', '-1.0', '50.5'],
      ['UFC MAIN', '-180', '+150'],
    ];
    rows.forEach((r, i) => {
      const y = 76 + i * 44;
      ctx.fillStyle = i % 2 ? '#10161c' : '#0a0e14';
      ctx.fillRect(0, y - 22, w, 44);
      ctx.fillStyle = '#e8f0f8';
      ctx.fillText(r[0], 16, y);
      ctx.fillStyle = '#ffd34a';
      ctx.fillText(r[1], 280, y);
      ctx.fillStyle = '#3ad8e0';
      ctx.fillText(r[2], 400, y);
    });
  });
  const screenArt = [0, 1, 2, 3].map((i) =>
    sheet.add(256, 144, (ctx, w, h) => {
      ctx.fillStyle = '#080c10';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ['#1f5a2c', '#12306a', '#5a1a2a', '#3a2a6a'][i];
      ctx.fillRect(8, 12, w - 16, h - 38);
      ctx.fillStyle = '#e8f0e0';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(['NFL SUNDAY', 'NBA LIVE', 'UFC • MAIN CARD', 'MLB TONIGHT'][i], w / 2, h / 2 - 6);
      ctx.fillStyle = '#e83aa8';
      ctx.fillRect(0, h - 22, w, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillText(['DAL 24  •  PHI 27  Q4', 'BOS 101  •  DEN 98  Q4', 'MAIN EVENT  •  R3', 'LAD 4  •  SD 3  B8'][i], w / 2, h - 7);
    }),
  );
  const gate = gateOf(CX0, CX1, CZ0, CZ1, CH, [{ side: 'south', at: DOOR_X, width: DOOR_W }, ...(way ? [way] : [])]);
  lazyInterior(b, 'interior:linq-hotel-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(823);
    const TOP = CY + 0.55;
    const gloss = vcMat(0.25, 0.3);
    const steel = vcMat(0.3, 0.8);
    const shirt = () => GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)];

    // ---- the hexagon carpet over the whole floor
    floorRect(k, mapLit(floor?.map ?? hexCarpet(), 0.5), ix0, ix1, iz0, iz1, 0.036, floor?.metres ?? 3.2);

    // ---- hex pendants along the aisle and the entry
    for (const [x, z, c] of [[31, -126.5, 0xe83aa8], [37, -123.2, 0xb060ff], [43.6, -123.2, 0x3ad8e0], [50, -123.2, 0xe83aa8], [31, -121, 0xb060ff]] as Array<[number, number, number]>) if (!floor || z !== -123.2) hexLamp(k, x, CY - 0.9, z, 0.7, c, TOP);

    // ---- the front desk under the THE LINQ hex wall
    const dxm = (DESK[0] + DESK[1]) / 2;
    const dw = DESK[1] - DESK[0];
    k.box(vcMat(0.7), 0x1c1030, dxm, 3.0, iz0 + 0.45, dw, 6.0, 0.1);
    sheet.quad(k, sHex, dxm, 3.2, iz0 + 0.52, dw - 0.2, (dw - 0.2) * (336 / 768), 0);
    k.box(gloss, 0xf0ecf8, dxm, 0.55, -134.1, dw - 0.4, 1.1, 1.0);
    looksUsable('desk', dxm, -132.4); // the front desk, guest side
    k.box(glowMat(), 0xb060ff, dxm, 0.1, -133.55, dw - 0.6, 0.05, 0.03);
    k.box(glowMat(), 0xe83aa8, dxm, 1.12, -133.62, dw - 0.4, 0.03, 0.03);
    for (let x = DESK[0] + 1.6; x < DESK[1] - 1; x += 3.2) {
      k.box(vcMat(0.4), 0x10101a, x, 1.5, -134.1, 0.6, 0.4, 0.04);
      ppl.standing.push({ x, z: -135.7, rot: 0, shirt: 0x1c1030, vest: 0xe83aa8 });
    }
    for (const gx of [32.2, 37.6]) ppl.standing.push({ x: gx, z: -132.2, rot: Math.PI, shirt: shirt() });
    // a rolling luggage cart by the desk
    k.box(steel, 0xd0b878, 41.6, 0.7, -135.6, 0.9, 0.06, 1.5);
    for (const sx of [-0.4, 0.4]) k.box(steel, 0xd0b878, 41.6 + sx, 1.4, -135.6, 0.04, 1.4, 0.04);

    // ---- the LINQ Bar: a hex island under a cluster of hex lamps
    islandBar(k, BAR.x, BAR.z, BAR.r * 2, BAR.r * 2, { top: 0xf0ecf8, front: 0x2a1a4a, trim: 0xb060ff, stool: 0x6a3ad8, glow: 0xb060ff, bartender: [0xf4f4f0, 0x1c1030] }, ppl, 441, true);
    for (const [dx, dz, dy, c] of [[0, 0, 1.55, 0xe83aa8], [1.1, 0.3, 1.9, 0xb060ff], [-1.0, -0.5, 2.15, 0x3ad8e0], [0.5, -1.2, 1.75, 0xb060ff], [-0.6, 1.1, 2.0, 0xe83aa8], [1.2, -0.9, 2.3, 0x3ad8e0]] as Array<[number, number, number, number]>) hexLamp(k, BAR.x + dx, CY - dy, BAR.z + dz, 0.45, c, TOP);
    lightPool(k, BAR.x, BAR.z, 4.2, 0x5a2a9a);
    k.box(vcMat(0.4, 0.5), 0x10081e, BAR.x, 3.6, BAR.z + BAR.r + 0.7, 3.6, 0.55, 0.06);
    sheet.quad(k, sBarName, BAR.x, 3.6, BAR.z + BAR.r + 0.74, 3.4, 0.5, 0);
    sheet.quad(k, sBarName, BAR.x, 3.6, BAR.z + BAR.r + 0.66, 3.4, 0.5, Math.PI);
    for (const sx of [-1.5, 1.5]) cable(k, BAR.x + sx, 3.85, BAR.z + BAR.r + 0.7, TOP);

    // ---- Caesars Sportsbook: a screen wall, tiered lounge seating, a betting window, two glass Fan Caves
    {
      const wx = (SPORTS[0] + SPORTS[1]) / 2;
      k.box(vcMat(0.7), 0x12101a, wx, 3.6, iz0 + 0.45, SPORTS[1] - SPORTS[0], 6.4, 0.1);
      k.box(vcMat(0.4), 0x06060a, 49.4, 3.5, iz0 + 0.53, 5.4, 3.0, 0.06);
      sheet.quad(k, sOdds, 49.4, 3.5, iz0 + 0.58, 5.2, 2.92, 0);
      screenArt.forEach((sr, i) => {
        const sx = i < 2 ? 46.2 : 52.6;
        const sy = i % 2 ? 2.7 : 4.3;
        k.box(vcMat(0.4), 0x06060a, sx, sy, iz0 + 0.53, 2.4, 1.4, 0.06);
        sheet.quad(k, sr, sx, sy, iz0 + 0.58, 2.28, 1.28, 0);
      });
      k.box(vcMat(0.4, 0.5), 0x10081e, 49.4, 5.6, iz0 + 0.55, 5.6, 0.9, 0.08);
      sheet.quad(k, sSports, 49.4, 5.6, iz0 + 0.61, 5.4, 0.84, 0);
      // the tiers: three steps of lounge seating facing the screens
      for (let i = 0; i < 3; i++) {
        const tz = -132.4 + i * 1.3;
        k.box(gloss, 0x2a1a4a, 48.8, 0.12 + i * 0.12, tz, 6.8, 0.24 + i * 0.24, 1.2);
        k.box(glowMat(), 0xb060ff, 48.8, 0.04, tz + 0.62, 6.8, 0.03, 0.03);
        for (let j = 0; j < 4; j++) {
          lounger(k, 46.6 + j * 1.8, tz + 0.1, Math.PI, 1.5, i === 1 ? 0xe83aa8 : 0x6a3ad8);
          if ((i + j) % 2 === 0) ppl.seated.push({ x: 46.6 + j * 1.8, y: 0.3 + i * 0.24, z: tz + 0.1, rot: Math.PI, shirt: shirt() });
          else b.seat({ kind: 'lounger', x: 46.6 + j * 1.8, y: 0.24 * (i + 1), z: tz + 0.1, h: Math.max(0.05, 0.525 - 0.24 * (i + 1)), yaw: Math.PI }); // the empty ones: on the tier, facing the screens
        }
      }
      // the betting window: a counter on the west edge, kiosks beside it
      k.box(gloss, 0xf0ecf8, 45.0, 0.55, -130.6, 0.9, 1.1, 4.0);
      k.box(glowMat(), 0xe83aa8, 45.0, 1.12, -130.6, 0.95, 0.03, 4.04);
      ppl.standing.push({ x: 44.2, z: -131.4, rot: Math.PI / 2, shirt: 0x1c1030, vest: 0xe83aa8 });
      for (let i = 0; i < 3; i++) {
        const kx = 46.4 + i * 1.5;
        k.box(steel, 0xd0d0dc, kx, 0.55, -127.4, 0.4, 1.1, 0.4);
        k.box(glowMat(), 0x3ad8e0, kx, 1.05, -127.62, 0.32, 0.4, 0.03);
      }
      // two Fan Caves on the east wall: glass boxes, a couch, a TV
      for (const [fz, i] of [[-135.6, 0], [-131.4, 1]] as Array<[number, number]>) {
        k.box(glassMat(), 0xffffff, 52.7, 1.6, fz, 0.06, 3.2, 3.6);
        k.box(glassMat(), 0xffffff, 54.0, 1.6, fz + 1.8, 2.6, 3.2, 0.06);
        k.box(glassMat(), 0xffffff, 54.0, 1.6, fz - 1.8, 2.6, 3.2, 0.06);
        k.box(steel, 0xd0d0dc, 52.7, 3.22, fz, 0.1, 0.06, 3.7);
        k.box(vcMat(0.4), 0x06060a, ix1 - 0.1, 2.2, fz, 0.06, 1.3, 2.2);
        sheet.quad(k, screenArt[(i + 2) % 4], ix1 - 0.14, 2.2, fz, 2.08, 1.17, -Math.PI / 2);
        lounger(k, 53.8, fz, Math.PI / 2, 2.4, i ? 0xe83aa8 : 0x3ad8e0);
        k.box(vcMat(0.4, 0.5), 0x10081e, 52.64, 3.6, fz, 0.06, 0.34, 1.7);
        sheet.quad(k, sFan, 52.6, 3.6, fz, 1.6, 0.32, -Math.PI / 2);
        ppl.seated.push({ x: 53.7, y: 0.3, z: fz - 0.5, rot: Math.PI / 2, shirt: shirt() }, { x: 53.7, y: 0.3, z: fz + 0.6, rot: Math.PI / 2, shirt: shirt() });
      }
    }

    // ---- High Limit: glass walls, brass frames, a gold sign, premium slots, armchairs
    {
      k.box(glassMat(), 0xffffff, 49.8, 1.6, -124.7, 0.06, 3.2, 2.2);
      k.box(glassMat(), 0xffffff, 49.8, 1.6, -119.9, 0.06, 3.2, 2.4);
      k.box(glassMat(), 0xffffff, 52.6, 1.6, -126.0, 5.6, 3.2, 0.06);
      k.box(vcMat(0.3, 0.8), 0xc8a050, 49.8, 3.23, -122.2, 0.12, 0.06, 7.0);
      k.box(vcMat(0.3, 0.8), 0xc8a050, 52.6, 3.23, -126.0, 5.7, 0.06, 0.12);
      for (const gz of [-125.8, -123.6, -121.2, -119.0]) k.box(vcMat(0.3, 0.8), 0xc8a050, 49.8, 1.6, gz, 0.1, 3.2, 0.1);
      k.box(vcMat(0.4, 0.5), 0x10081e, 49.8, 3.75, -122.4, 0.08, 0.7, 2.4);
      sheet.quad(k, sHigh, 49.74, 3.75, -122.4, 2.3, 0.62, -Math.PI / 2);
      for (let i = 0; i < 4; i++) {
        const sz = -125.0 + i * 1.7;
        k.box(steel, 0x2a1a4a, 55.0, 0.8, sz, 0.8, 1.6, 0.7);
        k.box(glowMat(), 0xe8c060, 54.62, 1.2, sz, 0.04, 0.5, 0.5);
        lounger(k, 53.7, sz, Math.PI / 2, 0.9, 0x2a1a4a);
        if (i !== 1) b.seat({ kind: 'lounger', x: 53.7, y: 0, z: sz, h: 0.52, yaw: Math.PI / 2 }); // the armchair at sz = -123.3 has a player in it
      }
      lightPool(k, 52.5, -122.4, 3.4, 0x6a4a1a);
      ppl.seated.push({ x: 53.7, y: 0.3, z: -123.3, rot: Math.PI / 2, shirt: 0x1c1030 });
    }

    // ---- Chayo's casino-side window with the mechanical bull
    {
      const cx = (CHAYO[0] + CHAYO[1]) / 2;
      k.box(vcMat(0.7), 0x2a1210, cx, 3.2, iz1 - 0.45, CHAYO[1] - CHAYO[0], 6.4, 0.1);
      k.box(vcMat(0.4, 0.5), 0x1a0c10, cx, 4.5, iz1 - 0.52, 5.6, 2.0, 0.08);
      sheet.quad(k, sChayo, cx, 4.5, iz1 - 0.58, 5.4, 5.4 * (190 / 512), Math.PI);
      k.box(glowMat(), 0xc88a48, cx, 2.0, iz1 - 0.5, 5.4, 1.8, 0.04); // the warm pass-through window
      k.box(steel, 0xc8a050, cx, 2.95, iz1 - 0.54, 5.6, 0.08, 0.06);
      k.box(gloss, 0x6a2a1a, 42, 0.55, -120.5, 4.8, 1.1, 0.8);
      k.box(glowMat(), 0xff6a3a, 42, 1.12, -120.5, 4.9, 0.03, 0.9);
      // the bull: a padded ring, a body, a head with horns
      k.cyl(vcMat(0.7), 0xd8d0c0, 42, 0.1, -123.8, 2.0, 2.0, 0.2, 18);
      k.cyl(vcMat(0.7), 0xc8341a, 42, 0.21, -123.8, 1.6, 1.6, 0.04, 18);
      k.cyl(steel, 0x6a6a72, 42, 0.5, -123.8, 0.12, 0.12, 0.6, 6);
      k.box(vcMat(0.5), 0x6a3a1c, 42, 0.95, -123.8, 1.5, 0.55, 0.6, 0.15);
      k.box(vcMat(0.5), 0x6a3a1c, 42.9, 1.15, -123.7, 0.5, 0.5, 0.5, 0.15);
      for (const sz of [-1, 1]) k.box(vcMat(0.4), 0xf0e8d8, 43.15, 1.45, -123.7 + sz * 0.3, 0.1, 0.1, 0.4, 0, 0, sz * 0.5);
      ppl.seated.push({ x: 42, y: 0.55, z: -123.8, rot: Math.PI / 2, shirt: shirt() });
      for (const [px, pz] of [[40.2, -122.6], [43.8, -122.5], [44.4, -124.6], [39.8, -124.8]]) ppl.standing.push({ x: px, z: pz, rot: px < 42 ? -Math.PI / 2 : Math.PI / 2, shirt: shirt() });
      ppl.standing.push({ x: 42, z: -119.8, rot: Math.PI, shirt: 0x2a1210, vest: 0xff6a3a });
    }

    // ---- the gift kiosk by the entry
    {
      k.box(gloss, 0xf0ecf8, 35.4, 0.55, -119.8, 2.6, 1.1, 0.9);
      k.box(glowMat(), 0xe83aa8, 35.4, 1.12, -119.8, 2.7, 0.03, 1.0);
      k.box(vcMat(0.4, 0.5), 0x10081e, 35.4, 3.0, -119.1, 2.4, 0.5, 0.06);
      sheet.quad(k, sGift, 35.4, 3.0, -119.15, 2.3, 0.46, Math.PI);
      for (const sx of [-1.0, 1.0]) cable(k, 35.4 + sx, 3.25, -119.1, TOP);
      for (let i = 0; i < 5; i++) k.box(vcMat(0.5), [0x6a3ad8, 0xe83aa8, 0x3ad8e0, 0xf0ecf8, 0xb060ff][i], 34.4 + i * 0.5, 1.28, -119.8, 0.3, 0.3, 0.3);
      ppl.standing.push({ x: 35.4, z: -118.9, rot: Math.PI, shirt: 0x1c1030, vest: 0xe83aa8 });
    }

    // ---- wayfinding over the aisle; the LINQ logo over the entry
    k.box(vcMat(0.4, 0.5), 0x10081e, 36.6, 5.1, -123.2, 5.8, 0.9, 0.08);
    sheet.quad(k, sWay, 36.6, 5.1, -123.16, 5.6, 0.86, 0);
    sheet.quad(k, sWay, 36.6, 5.1, -123.24, 5.6, 0.86, Math.PI);
    for (const sx of [-2.5, 2.5]) cable(k, 36.6 + sx, 5.5, -123.2, TOP);
    k.box(vcMat(0.4, 0.5), 0x10081e, 30.7, 4.6, iz1 - 0.3, 4.0, 0.8, 0.6);
    sheet.quad(k, sLogo, 30.7, 4.6, iz1 - 0.62, 3.6, 0.76, Math.PI);

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
