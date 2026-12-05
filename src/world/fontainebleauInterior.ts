import * as THREE from 'three';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, vcMat, type PeopleLists } from './interiorKit';
import { canvasTex, lazyInterior, mapLit, prng } from './themedKit';
import { SignSheet, cable, floorRect, gateOf, islandBar, lightPool, paintMarble, pile, pottedTree } from './walkinKit';
import './walkinCatalogs2';
import './walkinCatalogsDoors';
import { sofaSeats } from './seats';

/*
 * Fontainebleau Las Vegas, walk-in (build 6). The resort (opened December 2023) is mid-century modern
 * with the Miami Beach hotel's bow tie as its mark: a monolithic glowing bow tie over the front desk,
 * bow-tie inlays in black-and-white marble, royal-blue carpet, brass, cream and cool white light.
 * - In under the porte-cochère on the Strip side (the doors that stood behind the valet stand), or
 *   through the LIV door at the north end (red velvet, ropes, a queue and bouncers).
 * - The lobby at the south end: the front desk under the bow tie, Chez Bon Bon (open all night),
 *   mid-century sofas and a sputnik chandelier.
 * - The casino: blue bow-tie carpet, The Tavern's round bar, tables, slot banks, Don's Prime's portal.
 * The white block that used to stand here (northStrip.ts) is the casino now, same footprint and height.
 */

export const FB = { CX0: 30.6, CX1: 45.4, CZ0: -791.4, CZ1: -738.6, H: 12 };
const { CX0, CX1, CZ0, CZ1, H: CH } = FB;
const CY = 7.4; // the casino's own ceiling
const ix0 = CX0 + 0.6;
const ix1 = CX1 - 0.6;
const iz0 = CZ0 + 0.6;
const iz1 = CZ1 - 0.6;
const MAIN_Z = -765; // under the porte-cochère
const LIV_Z = -785.5;

type Rect = [number, number, number, number];
const SPINE: Rect = [35.4, 38.6, iz0, iz1];
const DOOR_PATH: Rect = [ix0, 35.4, MAIN_Z - 3.5, MAIN_Z + 3.5];
const LIV_PATH: Rect = [ix0, 35.4, LIV_Z - 2.4, LIV_Z + 2.4];
const LOBBY: Rect = [ix0, ix1, -750.5, iz1];
const LIV: Rect = [ix0, ix1, iz0, -779.5];
const BAR = { x: 41.8, z: -764.6, w: 3.6 };

type Table = { game: 'blackjack' | 'roulette' | 'craps'; x: number; z: number; rot?: number; label: string; vipOnly?: boolean };
const TABLES: Table[] = [
  { game: 'blackjack', x: 41.9, z: -772.6, label: 'Fontainebleau Blackjack' },
  { game: 'blackjack', x: 41.9, z: -776.4, label: 'Fontainebleau Blackjack (High Limit)', vipOnly: true },
  { game: 'roulette', x: 41.9, z: -756.4, label: 'Fontainebleau Roulette' },
  { game: 'craps', x: 41.9, z: -752.2, label: 'Fontainebleau Craps' },
];

// ---------------------------------------------------------------- textures
function bowtiePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number): void {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h / 2);
  ctx.lineTo(cx, cy - h * 0.1);
  ctx.lineTo(cx + w / 2, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.lineTo(cx, cy + h * 0.1);
  ctx.lineTo(cx - w / 2, cy + h / 2);
  ctx.closePath();
}

let _carpet: THREE.CanvasTexture | null = null;
/** Royal-blue carpet with a staggered bow-tie lattice and fine cream lines (tile = 4 m). */
function bleuCarpet(): THREE.CanvasTexture {
  return (_carpet ??= canvasTex(
    512,
    512,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0f2d66');
      g.addColorStop(0.5, '#173c80');
      g.addColorStop(1, '#0f2d66');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const cx = col * 64 + (row % 2 ? 32 : 0) + 16;
          const cy = row * 64 + 32;
          ctx.fillStyle = (row + col) % 3 === 0 ? '#3a74d0' : '#2a5cb0';
          ctx.globalAlpha = 0.8;
          bowtiePath(ctx, cx, cy, 36, 22);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#e8d8a8';
          ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
        }
      }
      ctx.strokeStyle = 'rgba(232,216,168,0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * 64);
        ctx.lineTo(w, i * 64);
        ctx.stroke();
      }
      pile(ctx, w, h, 301);
    },
    true
  ));
}

let _marble: THREE.CanvasTexture | null = null;
/** White marble with a black bow-tie inlay and a brass keyline per 2 m tile. */
function bowtieMarble(): THREE.CanvasTexture {
  return (_marble ??= canvasTex(
    512,
    512,
    (ctx, w, h) => {
      paintMarble(ctx, w, h, '#f2efe8', '#c8c2b6', 302, 10);
      ctx.fillStyle = '#16161a';
      bowtiePath(ctx, w / 2, h / 2, w * 0.56, h * 0.34);
      ctx.fill();
      ctx.strokeStyle = '#c9a24a';
      ctx.lineWidth = 5;
      bowtiePath(ctx, w / 2, h / 2, w * 0.62, h * 0.4);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    },
    true
  ));
}

let _curtain: THREE.CanvasTexture | null = null;
/** Deep red velvet drape (LIV's foyer wall): vertical folds with a sheen. */
function velvet(): THREE.CanvasTexture {
  return (_curtain ??= canvasTex(256, 64, (ctx, w, h) => {
    for (let x = 0; x < w; x++) {
      const f = 0.55 + 0.45 * Math.sin((x / w) * Math.PI * 14);
      ctx.fillStyle = `rgb(${Math.round(70 + 90 * f)},${Math.round(6 + 14 * f)},${Math.round(14 + 20 * f)})`;
      ctx.fillRect(x, 0, 1, h);
    }
  }, true));
}

// ---------------------------------------------------------------- pieces
/** The monolithic bow tie: two glowing wedges meeting at a knot, on a dark plinth frame. Faces local +z. */
function monolith(k: Kit, w: number, h: number): void {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(-w / 2, h / 2);
  shape.lineTo(-w * 0.06, h * 0.12);
  shape.lineTo(w * 0.06, h * 0.12);
  shape.lineTo(w / 2, h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(w * 0.06, -h * 0.12);
  shape.lineTo(-w * 0.06, -h * 0.12);
  shape.closePath();
  const body = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false });
  body.translate(0, 0, -0.18);
  k.add(body, glowMat(), 0xdceaff, 0, 0, 0.2);
  const back = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false });
  back.scale(1.06, 1.12, 1);
  back.translate(0, 0, -0.2);
  k.add(back, vcMat(0.4, 0.5), 0x0c1424, 0, 0, 0);
  k.box(vcMat(0.3, 0.8), 0xc9a24a, 0, 0, 0.4, w * 0.12, h * 0.22, 0.08);
}

/** A mid-century sputnik chandelier: brass hub, radial arms and glowing globes. */
function sputnik(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  cable(k, x, y + 0.4, z, cy, 0xc9a24a);
  k.add(new THREE.SphereGeometry(0.28, 12, 8), vcMat(0.25, 0.85), 0xc9a24a, x, y, z);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const tilt = i % 2 ? 0.45 : -0.15; // elevation of the arm above horizontal
    const len = r * (i % 2 ? 0.8 : 1);
    const ex = x + Math.cos(a) * len * Math.cos(tilt);
    const ez = z + Math.sin(a) * len * Math.cos(tilt);
    const ey = y + Math.sin(tilt) * len;
    k.cyl(vcMat(0.3, 0.85), 0xc9a24a, (x + ex) / 2, (y + ey) / 2, (z + ez) / 2, 0.018, 0.018, len, 4, Math.PI / 2 - a, Math.PI / 2 - tilt, 0);
    k.add(new THREE.SphereGeometry(0.15, 8, 6), glowMat(), i % 3 === 0 ? 0xffe0a0 : 0xe8f2ff, ex, ey, ez);
  }
}

/** A mid-century sofa: low cream seat, blue cushions, brass legs, facing local +z. */
function sofa(k: Kit, x: number, z: number, ry: number, w: number, fabric: number, ppl: PeopleLists, sit: number): void {
  k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.8), fabric, 0, 0.32, 0, w, 0.34, 0.9);
    k.box(vcMat(0.8), fabric, 0, 0.62, -0.38, w, 0.5, 0.18);
    for (const s of [-1, 1]) k.box(vcMat(0.8), fabric, s * (w / 2 - 0.1), 0.5, 0, 0.2, 0.34, 0.9);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.cyl(vcMat(0.3, 0.85), 0xc9a24a, s * (w / 2 - 0.15), 0.08, t * 0.32, 0.03, 0.02, 0.16, 5);
    for (let i = 0; i < Math.floor(w / 0.9); i++) k.box(vcMat(0.8), 0x1f4a9a, -w / 2 + 0.55 + i * 0.9, 0.62, -0.1, 0.5, 0.36, 0.14, 0, -0.25);
  });
  if (sit > 0) {
    const sx = Math.sin(ry);
    const cx = Math.cos(ry);
    for (let i = 0; i < sit; i++) {
      const u = (i - (sit - 1) / 2) * 0.9;
      ppl.seated.push({ x: x + cx * u + sx * 0.05, y: 0.3, z: z - sx * u + cx * 0.05, rot: ry, shirt: GUEST_SHIRTS[(i * 3 + Math.round(x)) % GUEST_SHIRTS.length] });
    }
  }
}

// ---------------------------------------------------------------- build
export function buildFontainebleauWalkIn(b: WorldBuilder): void {
  buildCasinoFloor(b, {
    id: 'fontainebleau',
    casinoName: 'Fontainebleau',
    minX: CX0,
    maxX: CX1,
    minZ: CZ0,
    maxZ: CZ1,
    height: CH,
    entrance: { side: 'west', at: MAIN_Z, width: 7 },
    extraEntrances: [{ side: 'west', at: LIV_Z, width: 4.8 }],
    bare: ['west', 'east', 'north', 'south'],
    interior: {
      ceiling: 'tray',
      ceilingY: CY,
      chandeliers: false,
      bar: false,
      columns: false,
      cashier: true,
      sportsbook: false,
      highLimit: false,
      fill: 0.9,
      trim: 0xc9a24a,
      cove: 0x7ab8ff,
      wainscot: 0x0f2d66,
      upperWall: 0xf0ece2,
      seat: 0x1f4a9a,
      slotThemes: [3, 0, 7, 2, 6, 1],
      paths: [SPINE, DOOR_PATH, LIV_PATH],
      keepOut: [LOBBY, LIV],
    },
    carpet: ['#0f2d66', '#3a74d0', '#e8d8a8'],
    wall: 0xf2f1ee,
    ceiling: 0xf4f2ee,
    ceilingGlow: 0x2a4a7a,
    light: 0xcfe2ff,
    slots: { accent: '#7ab8ff', topper: 0x4a90ff, rows: [
        { x: 33.4, z: -775.0, count: 7, along: 'z', facing: Math.PI / 2 },
        { x: 33.4, z: -756.0, count: 8, along: 'z', facing: Math.PI / 2 },
        { x: 43.9, z: -780.6, count: 3, along: 'x', facing: Math.PI },
      ],
    },
    slotLabel: 'Fontainebleau Slots',
    tables: TABLES,
    felt: 0x0f4a8a,
    guard: { kick: [24, MAIN_Z] },
    pickups: [
      { x: 43.6, y: 1.35, z: -745.2, amount: 4, label: 'Bow Tie Front Desk Tip Pack' },
      { x: 43.9, y: 1.5, z: -783.2, amount: 5, label: 'LIV Velvet Rope Pack!' },
    ],
    tourists: [
      { pts: [[24, MAIN_Z], [37, MAIN_Z], [37, -748], [37, -770]], prop: 'bag' },
      { pts: [[24, -787], [33, LIV_Z], [37, -781], [37, -758]], prop: 'yard-drink' },
    ],
  });
  b.zone('Fontainebleau Hotel Lobby', LOBBY[0], LOBBY[1], LOBBY[2], LOBBY[3]);
  b.zone('LIV (Fontainebleau)', LIV[0], LIV[1], LIV[2], LIV[3]);
  b.zone('The Tavern (Fontainebleau)', BAR.x - 3, BAR.x + 3, BAR.z - 3, BAR.z + 3);

  // front desk along the east wall of the lobby, Chez Bon Bon's counter along the south wall
  b.collider(42.3, 44.1, -749.4, -740.6, 0, 1.2, true);
  fixtureSpot(b, { catalog: deskCatalog('Fontainebleau'), label: 'Fontainebleau Front Desk', hint: 'a map, mints, a Do Not Disturb sign', x: 43.2, z: -748.4, ex: 43.2, ez: -741.6, radius: 2.4 });
  b.collider(ix0 + 2.5, ix0 + 9.5, iz1 - 1.5, iz1 - 0.6, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 'fb-chez-bon-bon', position: new THREE.Vector3(ix0 + 6, 0, iz1 - 3.0), radius: 2.2, label: 'Chez Bon Bon', hint: 'macarons, coffee, open all night' });
  b.shopSpots.push({ kind: 'store', catalog: 'fb-tavern', position: new THREE.Vector3(BAR.x, 0, BAR.z + BAR.w / 2 + 1.9), radius: 2.4, label: 'The Tavern', hint: 'cocktails on the casino floor' });
  // The Tavern: a ring bar with a back-bar tower
  b.collider(BAR.x - BAR.w / 2 - 0.3, BAR.x + BAR.w / 2 + 0.3, BAR.z - BAR.w / 2 - 0.3, BAR.z + BAR.w / 2 + 0.3, 0, 1.15, true);
  // Don's Prime: the host stand at the portal
  b.collider(42.6, 44.0, -772.2 - 3.4, -772.2 - 2.2, 0, 1.2, true);
  // LIV's door: the bouncer's podium in the foyer answers like the Zouk door
  b.shopSpots.push({ kind: 'store', catalog: 'fb-liv', position: new THREE.Vector3(ix0 + 1.0, 0, LIV_Z + 0.4), radius: 4.2, label: 'LIV Nightclub (door)', hint: 'the red rope, the bouncer, a wristband' });
  b.shopSpots.push({ kind: 'store', catalog: 'fb-dons-prime', position: new THREE.Vector3(41.2, 0, -780.6), radius: 2.0, label: "Don's Prime (host stand)", hint: 'a steak, a tip, a table by the window' });
  // sofas in the lobby
  b.collider(ix0 + 0.8, ix0 + 2.3, -748.8, -743.2, 0, 0.9, true);
  b.collider(36.0, 38.2, -748, -745, 0, 0.5);
  sofaSeats(b, ix0 + 1.5, -746, Math.PI / 2, 5.4, 0.49, [-0.9, 0, 0.9]); // the lobby sofas are seats (three guests on the first)
  sofaSeats(b, 33.5, -741.6, Math.PI, 3.2, 0.49);

  // ---- dressing (lazy, door-gated) ----
  const sheet = new SignSheet([1024, 768]);
  const sDesk = sheet.text(512, 100, 'FONTAINEBLEAU', '#f2eee4', '#0c1a33', 'Georgia, "Times New Roman", serif', 'LAS VEGAS • REGISTRATION', '#c9a24a');
  const sDon = sheet.text(512, 110, "DON'S PRIME", '#f2d890', '#1a0e08', 'Georgia, serif', 'STEAKHOUSE', '#c9a24a');
  const sLiv = sheet.add(512, 140, (ctx, w, h) => {
    ctx.fillStyle = '#0a0006';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f0e6';
    ctx.shadowColor = '#ff4060';
    ctx.shadowBlur = 24;
    ctx.font = '300 112px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIV', w / 2, h / 2 + 4);
  });
  const sBon = sheet.text(512, 90, 'CHEZ BON BON', '#fff4ee', '#e86a9a', '"Arial Black", Impact, sans-serif', 'PATISSERIE • OPEN 24 HOURS', '#fff4ee');
  const sTavern = sheet.text(384, 80, 'THE TAVERN', '#e8f2ff', '#0c1a33', 'Georgia, serif', 'FONTAINEBLEAU', '#c9a24a');
  const sWay = sheet.text(512, 70, '← LIV • CASINO →', '#e8f2ff', '#0c1a33', '"Arial Black", Impact, sans-serif');
  const gate = gateOf(CX0, CX1, CZ0, CZ1, CH, [
    { side: 'west', at: MAIN_Z, width: 7 },
    { side: 'west', at: LIV_Z, width: 4.8 },
  ]);
  lazyInterior(b, 'interior:fontainebleau-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(305);
    floorRect(k, mapLit(bleuCarpet(), 0.92), ix0, ix1, iz0, iz1, 0.036, 4);
    const marble = mapLit(bowtieMarble(), 0.18);
    for (const r of [SPINE, DOOR_PATH, LIV_PATH]) floorRect(k, marble, r[0], r[1], r[2], r[3], 0.042, 2);
    floorRect(k, marble, LOBBY[0], LOBBY[1], LOBBY[2], LOBBY[3], 0.046, 2);
    floorRect(k, mapLit(velvet(), 0.9), LIV[0], LIV[1], LIV[2], LIV[3], 0.046, 6, 0x6a1020);
    // blue LED lines down the spine
    for (const x of [SPINE[0], SPINE[1]]) k.box(glowMat(), 0x7ab8ff, x, 0.05, (SPINE[2] + SPINE[3]) / 2, 0.05, 0.02, SPINE[3] - SPINE[2]);

    // sputnik chandeliers down the spine and over the Tavern
    for (let z = iz0 + 6; z < LOBBY[2] - 2; z += 9) if (Math.abs(z - MAIN_Z) > 2) sputnik(k, 37, CY - 1.7, z, 1.5, CY - 0.3);
    sputnik(k, BAR.x, CY - 1.9, BAR.z, 1.8, CY - 0.3);
    lightPool(k, BAR.x, BAR.z, 3.2, 0x14305a);

    // ---- the lobby: front desk under the monolithic bow tie ----
    k.at(ix1 - 0.4, 5.6, -745.8, -Math.PI / 2, () => monolith(k, 7.6, 3.0));
    // desk body: white counter, brass base, blue light line, three clerks
    k.box(vcMat(0.4), 0xf4f1ea, 43.2, 0.58, -745, 1.6, 1.16, 8.8);
    looksUsable('desk', 41.4, -745); // the front desk, guest side (west)
    k.box(vcMat(0.2, 0.3), 0x16161a, 43.2, 1.19, -745, 1.8, 0.06, 9.0);
    k.box(glowMat(), 0x7ab8ff, 42.38, 0.1, -745, 0.03, 0.06, 8.6);
    k.box(vcMat(0.3, 0.8), 0xc9a24a, 42.4, 0.6, -745, 0.04, 1.0, 8.6);
    for (const z of [-747.8, -745, -742.2]) ppl.standing.push({ x: 44.3, z, rot: -Math.PI / 2, shirt: 0xf4f4f0, vest: 0x0c1a33 });
    sheet.quad(k, sDesk, ix1 - 0.2, 3.0, -745.8, 4.0, 0.78, -Math.PI / 2); // between the wall piers at -748.3 and -743.3
    // guests at the desk
    ppl.standing.push({ x: 41.3, z: -746.6, rot: Math.PI / 2, shirt: GUEST_SHIRTS[2] }, { x: 41.4, z: -743.4, rot: Math.PI / 2, shirt: GUEST_SHIRTS[5] });
    // Chez Bon Bon: a pink-lit patisserie counter along the south wall
    {
      const x0 = ix0 + 2.5;
      const x1 = ix0 + 9.5;
      k.box(vcMat(0.4), 0xf7e6ea, (x0 + x1) / 2, 0.55, iz1 - 1.05, x1 - x0, 1.1, 0.9);
      k.box(vcMat(0.2, 0.3), 0xe86a9a, (x0 + x1) / 2, 1.12, iz1 - 1.05, x1 - x0 + 0.1, 0.05, 1.05);
      k.box(glowMat(), 0xffe0ea, (x0 + x1) / 2, 0.85, iz1 - 1.3, x1 - x0 - 0.4, 0.36, 0.5); // lit cake case
      for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.55) k.cyl(glowMat(), [0xf6b0c8, 0xf8e08a, 0xb8e0b0, 0xe8a070][Math.floor(rnd() * 4)], x, 1.0, iz1 - 1.3, 0.12, 0.12, 0.1, 8);
      k.box(vcMat(0.8), 0xf7e6ea, (x0 + x1) / 2, 3.0, iz1 - 0.06, x1 - x0, 5.6, 0.06);
      sheet.quad(k, sBon, (x0 + x1) / 2, 3.7, iz1 - 0.12, 4.6, 0.8, Math.PI);
      ppl.standing.push({ x: x0 + 1.6, z: iz1 - 0.55, rot: Math.PI, shirt: 0xf4f4f0, vest: 0xe86a9a }, { x: x1 - 1.6, z: iz1 - 0.55, rot: Math.PI, shirt: 0xf4f4f0, vest: 0xe86a9a });
    }
    // sofas + low tables + plants
    sofa(k, ix0 + 1.5, -746, Math.PI / 2, 5.4, 0xe8e2d4, ppl, 3);
    sofa(k, 33.5, -741.6, Math.PI, 3.2, 0xe8e2d4, ppl, 0);
    k.cyl(vcMat(0.25, 0.1), 0xf4f1ea, 36.9, 0.3, -746.5, 0.8, 0.8, 0.6, 20); // a round marble coffee table with a brass top
    k.cyl(vcMat(0.3, 0.8), 0xc9a24a, 36.9, 0.62, -746.5, 0.84, 0.84, 0.04, 20);
    pottedTree(k, ix0 + 0.5, -750.0, 2.6, 0xf0ece2, 0x2e6a32);
    pottedTree(k, ix1 - 0.6, -750.0, 2.6, 0xf0ece2, 0x2e6a32);
    pottedTree(k, ix1 - 0.6, iz1 - 0.6, 2.6, 0xf0ece2, 0x2e6a32);
    // wayfinding over the spine
    k.box(vcMat(0.4, 0.5), 0x0c1a33, 37, 5.1, -758, 3.8, 0.8, 0.08);
    sheet.quad(k, sWay, 37, 5.1, -757.95, 3.7, 0.7, 0);
    sheet.quad(k, sWay, 37, 5.1, -758.05, 3.7, 0.7, Math.PI);
    cable(k, 36.2, 5.5, -758, CY, 0x0c1a33);
    cable(k, 37.8, 5.5, -758, CY, 0x0c1a33);

    // ---- The Tavern: a round bar with a lit crown ----
    islandBar(k, BAR.x, BAR.z, BAR.w, BAR.w, { top: 0x16161a, front: 0xf2eee4, trim: 0x0f2d66, stool: 0x1f4a9a, glow: 0x7ab8ff, bartender: [0xf4f4f0, 0x0c1a33] }, ppl, 306, true);
    sheet.quad(k, sTavern, BAR.x, 4.4, BAR.z - 0.9, 2.4, 0.5, 0);
    sheet.quad(k, sTavern, BAR.x, 4.4, BAR.z - 0.9, 2.4, 0.5, Math.PI);

    // ---- Don's Prime: a walnut portal in the east wall ----
    {
      const z = -772.2 - 2.8;
      k.at(ix1, 0, z, -Math.PI / 2, () => {
        k.box(vcMat(0.5), 0x3a2012, 0, 2.4, 0.1, 4.6, 4.8, 0.2);
        k.box(vcMat(0.3, 0.7), 0xc9a24a, 0, 4.9, 0.2, 4.8, 0.14, 0.12);
        k.box(glowMat(), 0xffd890, 0, 2.2, 0.21, 2.6, 3.6, 0.02); // warm glow through the doors
        for (const s of [-1, 1]) k.box(vcMat(0.4, 0.4), 0x1a0e08, s * 1.35, 2.2, 0.22, 0.12, 3.7, 0.08);
        sheet.quad(k, sDon, 0, 5.5, 0.28, 3.8, 0.84);
        k.cyl(glowMat(), 0xffd890, 1.9, 1.6, 0.5, 0.1, 0.1, 0.3, 8);
      });
      ppl.standing.push({ x: 43.4, z: z + 0.6, rot: -Math.PI / 2, shirt: 0x16161a, vest: 0x3a2012 });
    }

    // ---- LIV: red velvet foyer, ropes, a queue and the bouncers ----
    {
      k.box(mapLit(velvet(), 0.9), 0x8a2030, ix1 - 0.15, 3.0, (LIV[2] + LIV[3]) / 2, 0.2, 6.0, LIV[3] - LIV[2]);
      sheet.quad(k, sLiv, ix1 - 0.3, 4.2, LIV_Z + 0.6, 4.2, 1.15, -Math.PI / 2);
      // red uplights up the velvet, and a cove line along the foyer, so the rope line reads at night
      for (let z = iz0 + 1.4; z < LIV[3] - 0.6; z += 2.2) k.box(glowMat(), 0xff3a5a, ix1 - 0.3, 2.2, z, 0.05, 3.4, 0.14);
      k.box(glowMat(), 0xff4a6a, 38.1, CY - 0.1, (LIV[2] + LIV[3]) / 2, 0.1, 0.06, LIV[3] - LIV[2] - 1);
      for (const x of [ix0 + 1.6, 36.4]) k.box(glowMat(), 0xff5a7a, x, 0.06, (LIV[2] + LIV[3]) / 2, 0.06, 0.02, LIV[3] - LIV[2]);
      // disco ball over the foyer
      k.add(new THREE.SphereGeometry(0.55, 14, 10), vcMat(0.12, 0.9), 0xe8e8f0, 38, CY - 1.3, -785);
      cable(k, 38, CY - 0.75, -785, CY, 0x8a8a90);
      lightPool(k, 38, -785, 2.6, 0x3a0a1a);
      // rope line down the north end: stanchions every 1.6 m
      for (let z = iz0 + 1.2; z < LIV[3] - 0.8; z += 1.7) {
        for (const x of [40.4, 43.6]) k.cyl(vcMat(0.25, 0.85), 0xc9a24a, x, 0.5, z, 0.03, 0.05, 1.0, 5);
        k.box(vcMat(0.7), 0x8a0a1a, 40.4, 0.85, z + 0.85, 0.03, 0.04, 1.6);
        k.box(vcMat(0.7), 0x8a0a1a, 43.6, 0.85, z + 0.85, 0.03, 0.04, 1.6);
      }
      for (let i = 0; i < 9; i++) ppl.standing.push({ x: 41.2 + (i % 2) * 0.7 + rnd() * 0.4, z: iz0 + 1.6 + i * 1.0, rot: 0, shirt: [0x1a1a1a, 0xc8203a, 0xf2f2f2, 0x3a2a8a, 0xd86aa8][i % 5] });
      ppl.standing.push({ x: 39.8, z: LIV[3] - 0.9, rot: Math.PI / 2, shirt: 0x0a0a0a, vest: 0x0a0a0a }, { x: 39.8, z: iz0 + 0.8, rot: Math.PI / 2, shirt: 0x0a0a0a, vest: 0x0a0a0a });
      // a bouncer's podium and clipboard glow at the door
      k.box(vcMat(0.4), 0x16161a, ix0 + 2.4, 0.55, LIV_Z + 1.9, 0.7, 1.1, 0.5);
      k.box(glowMat(), 0xffe8c0, ix0 + 2.4, 1.14, LIV_Z + 1.9, 0.4, 0.02, 0.3);
      ppl.standing.push({ x: ix0 + 2.4, z: LIV_Z + 2.6, rot: Math.PI, shirt: 0x0a0a0a, vest: 0x0a0a0a });
    }

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
