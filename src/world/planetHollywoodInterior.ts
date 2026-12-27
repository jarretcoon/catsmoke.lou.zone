import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import type { CasinoSpec } from './casinos';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, kitDoor, kitSeat, vcMat, type PeopleLists } from './interiorKit';
import { canvasTex, lazyInterior, mapLit, prng } from './themedKit';
import { SignSheet, cable, floorRect, gateOf, islandBar, lightPool, pile } from './walkinKit';
import { fixtureSpotLocal } from './walkinFixtures';
import { storeShop } from './storefrontCatalogs';
import './walkinCatalogsPH';

/*
 * Planet Hollywood, walk-in (build 6). The north podium block (x 21..62, z 116..144) is the casino floor now:
 * - one Strip door beside the marquee legs, between P.F. Chang's and the walk to the ABC Store (z 141.95); the
 *   Miracle Mile LED board is cut above it (phBoard.ts); the south block and the Strip face tenants are untouched;
 * - "Hollywood Boulevard": a Walk of Fame corridor along the south wall with memorabilia cases, to the Heart Bar
 *   plaza and a red carpet to PH Live's gold portal on the east wall;
 * - along the north wall: Purple Zebra (self-serve daiquiris, zebra stripes), Glass Bar (the rock 'n' roll
 *   hideaway) and Ringer (the sports bar under a wall of screens); the Heart Bar is a round bar under a lit heart.
 */

export const PH = { CX0: 21.6, CX1: 61.4, CZ0: 116.6, CZ1: 143.4, H: 14 };
const { CX0, CX1, CZ0, CZ1, H: CH } = PH;
const CY = 8.2;
const ix0 = CX0 + 0.6;
const ix1 = CX1 - 0.6;
const iz0 = CZ0 + 0.6;
const iz1 = CZ1 - 0.6;
const DOOR_Z = 141.95;
const DOOR_W = 2.6;
const BAR = { x: 41.5, z: 129.5, r: 2.6 };
const LIVE_Z = 129.5;

type Rect = [number, number, number, number];
const BLVD: Rect = [ix0, ix1, 138.6, iz1];
const PLAZA: Rect = [36.5, 46.5, 124.4, 134.6];
const CROSS: Rect = [39.2, 43.8, 134.6, 138.6];
const PATH_E: Rect = [46.5, 55.8, LIVE_Z - 2.3, LIVE_Z + 2.3];
const ZEBRA: Rect = [ix0, 33.4, iz0, 125.2];
const GLASS: Rect = [34.4, 45.4, iz0, 125.2];
const RINGER: Rect = [47, 58.4, iz0, 125.2];
const LIVE: Rect = [55.8, ix1, 124.8, 134.2];

type Table = { game: 'blackjack' | 'roulette' | 'craps'; x: number; z: number; rot?: number; label: string; vipOnly?: boolean };
const TABLES: Table[] = [
  { game: 'blackjack', x: 27.0, z: 129.0, label: 'Planet Hollywood Blackjack' },
  { game: 'blackjack', x: 27.0, z: 133.4, label: 'Planet Hollywood Blackjack' },
  { game: 'roulette', x: 32.2, z: 131.2, label: 'Planet Hollywood Roulette' },
  { game: 'craps', x: 50.6, z: 135.4, label: 'Planet Hollywood Craps' },
  { game: 'blackjack', x: 54.4, z: 136.6, label: 'Planet Hollywood Blackjack' },
];

// ---------------------------------------------------------------- textures
let _carpet: THREE.CanvasTexture | null = null;
/** Black carpet with gold stars and thin magenta film-strip bands (tile = 4 m). */
export function starCarpet(): THREE.CanvasTexture {
  return (_carpet ??= canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#1a1022';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const cx = col * 64 + (row % 2 ? 32 : 0) + 16;
          const cy = row * 64 + 32;
          const r = (col + row) % 3 === 0 ? 11 : 6;
          ctx.fillStyle = (col + row) % 3 === 0 ? '#d4af37' : '#8a2a7a';
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const rr = i % 2 ? r * 0.45 : r;
            ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(255,60,160,0.35)';
      for (let i = 0; i <= 8; i += 4) ctx.fillRect(0, i * 64 - 2, w, 4);
      pile(ctx, w, h, 511);
    },
    true
  ));
}

let _fame: THREE.CanvasTexture | null = null;
/** The Walk of Fame: charcoal terrazzo with pink brass-rimmed star plaques (tile = 3 m, a 2 x 2 set). */
function walkOfFame(): THREE.CanvasTexture {
  return (_fame ??= canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#2a2630';
      ctx.fillRect(0, 0, w, h);
      pile(ctx, w, h, 512, 5200);
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 2; i++) {
          const x = i * 256 + 28;
          const y = j * 256 + 28;
          ctx.fillStyle = '#16121c';
          ctx.fillRect(x, y, 200, 200);
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 5;
          ctx.strokeRect(x, y, 200, 200);
          const cx = x + 100;
          const cy = y + 96;
          ctx.fillStyle = '#e86aa8';
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let s = 0; s < 10; s++) {
            const a = -Math.PI / 2 + (s * Math.PI) / 5;
            const rr = s % 2 ? 36 : 82;
            ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#d4af37';
          ctx.beginPath();
          ctx.arc(cx, cy + 6, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    true
  ));
}

let _red: THREE.CanvasTexture | null = null;
/** Red carpet with a gold edge line (tile = 3 m). */
function redCarpet(): THREE.CanvasTexture {
  return (_red ??= canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#9a1428';
      ctx.fillRect(0, 0, w, h);
      pile(ctx, w, h, 513, 3000);
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, w - 12, h - 12);
    },
    true
  ));
}

let _zebra: THREE.CanvasTexture | null = null;
/** Black and violet zebra stripes. */
function zebraTex(): THREE.CanvasTexture {
  return (_zebra ??= canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#9a3ae0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#120818';
    for (let x = -h; x < w; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 20, h);
      ctx.lineTo(x + 40, 0);
      ctx.lineTo(x + 18, 0);
      ctx.closePath();
      ctx.fill();
    }
  }));
}

// ---------------------------------------------------------------- pieces
/** A heart extruded from a bezier outline: front faces local +z. */
function heartGeometry(s: number): THREE.BufferGeometry {
  const h = new THREE.Shape();
  h.moveTo(0, -1);
  h.bezierCurveTo(-0.25, -0.75, -1.1, -0.25, -1.1, 0.35);
  h.bezierCurveTo(-1.1, 0.95, -0.45, 1.15, 0, 0.7);
  h.bezierCurveTo(0.45, 1.15, 1.1, 0.95, 1.1, 0.35);
  h.bezierCurveTo(1.1, -0.25, 0.25, -0.75, 0, -1);
  const g = new THREE.ExtrudeGeometry(h, { depth: 0.3, bevelEnabled: false, curveSegments: 12 });
  g.translate(0, 0, -0.15);
  g.scale(s, s, 1);
  return g;
}

/** A gold film-reel chandelier: a ring of lit sprocket holes on a hub. */
function reelLamp(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  cable(k, x, y + 0.2, z, cy, 0xd4af37);
  const ring = new THREE.TorusGeometry(r, 0.08, 6, 28);
  ring.rotateX(Math.PI / 2);
  k.add(ring, vcMat(0.25, 0.85), 0xd4af37, x, y, z);
  k.cyl(vcMat(0.3, 0.8), 0xd4af37, x, y, z, 0.16, 0.16, 0.2, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.cyl(glowMat(), 0xfff0c0, x + Math.cos(a) * r * 0.62, y, z + Math.sin(a) * r * 0.62, r * 0.2, r * 0.2, 0.14, 10);
    k.box(vcMat(0.3, 0.8), 0xd4af37, x + Math.cos(a + 0.52) * r * 0.5, y, z + Math.sin(a + 0.52) * r * 0.5, r * 0.5, 0.05, 0.05, -a - 0.52);
  }
  k.add(new THREE.SphereGeometry(0.2, 8, 6), glowMat(), 0xfff0c0, x, y - 0.18, z);
}

/** A bar stool: pole, copper rim and a coloured seat. */
function stool(k: Kit, x: number, z: number, seat: number, face: [number, number]): void {
  k.cyl(vcMat(0.3, 0.7), 0x8a8a90, x, 0.3, z, 0.03, 0.03, 0.6, 5);
  k.cyl(vcMat(0.5), seat, x, 0.62, z, 0.2, 0.2, 0.08, 10);
  kitSeat(k, 'stool', x, z, 0.66, face); // Lou can sit on it ([G]), looking at the bar
}

/** A glass display case with a prop inside: 0 Oscar, 1 clapperboard, 2 top hat and cane, 3 film reel. */
function memoCase(k: Kit, x: number, z: number, ry: number, prop: number): void {
  k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.4), 0x16101c, 0, 0.5, 0, 2.4, 1.0, 0.8);
    k.box(glowMat(), 0xe8c8ff, 0, 1.1, 0, 2.2, 0.03, 0.6);
    for (const sx of [-1.18, 1.18]) for (const sz of [-0.38, 0.38]) k.box(vcMat(0.3, 0.8), 0xd4af37, sx, 1.65, sz, 0.05, 1.1, 0.05); // the glass is just its frame
    k.box(vcMat(0.3, 0.8), 0xd4af37, 0, 2.25, 0, 2.5, 0.06, 0.9);
    if (prop === 0) {
      k.cyl(vcMat(0.2, 0.9), 0xe8c030, 0, 1.45, 0, 0.08, 0.12, 0.7, 8);
      k.add(new THREE.SphereGeometry(0.1, 8, 6), vcMat(0.2, 0.9), 0xe8c030, 0, 1.88, 0);
      k.cyl(vcMat(0.3, 0.5), 0x16101c, 0, 1.15, 0, 0.2, 0.22, 0.1, 10);
    } else if (prop === 1) {
      k.box(vcMat(0.5), 0x1a1a1e, 0, 1.4, 0, 0.9, 0.55, 0.06);
      for (let i = 0; i < 5; i++) k.box(vcMat(0.5), i % 2 ? 0x1a1a1e : 0xf4f4f0, -0.38 + i * 0.19, 1.75, 0.03, 0.09, 0.14, 0.04, 0, 0, 0.5);
    } else if (prop === 2) {
      k.cyl(vcMat(0.4), 0x16161a, -0.3, 1.52, 0, 0.2, 0.22, 0.4, 14);
      k.cyl(vcMat(0.4), 0x16161a, -0.3, 1.32, 0, 0.36, 0.36, 0.03, 14);
      k.cyl(vcMat(0.3, 0.8), 0xd4af37, 0.4, 1.55, 0, 0.012, 0.012, 0.9, 5, 0, 0, 0.1);
    } else {
      const reel = new THREE.TorusGeometry(0.3, 0.06, 6, 18);
      k.add(reel, vcMat(0.3, 0.6), 0x8a8a90, -0.35, 1.5, 0);
      k.add(reel, vcMat(0.3, 0.6), 0x8a8a90, 0.35, 1.5, 0);
      k.box(vcMat(0.6), 0x16161a, 0, 1.28, 0, 1.0, 0.05, 0.03);
    }
  });
}

// ---------------------------------------------------------------- build
/** `way`: the true-size map's floor goes on through the south wall (src/districts/moreFloor.ts). */
export function buildPlanetHollywoodWalkIn(b: WorldBuilder, o: Partial<CasinoSpec> = {}, way?: { side: 'north' | 'south' | 'east' | 'west'; at: number; width: number }): void {
  buildCasinoFloor(b, {
    id: 'planet-hollywood',
    casinoName: 'Planet Hollywood',
    minX: CX0,
    maxX: CX1,
    minZ: CZ0,
    maxZ: CZ1,
    height: CH,
    entrance: { side: 'west', at: DOOR_Z, width: DOOR_W },
    ...(way && { extraEntrances: [{ ...way, inner: true }] }),
    bare: ['west', 'east', 'north', 'south'],
    interior: {
      ceiling: 'deco',
      ceilingY: CY,
      chandeliers: false,
      bar: false,
      columns: false,
      cashier: true,
      sportsbook: false,
      highLimit: false,
      fill: 1,
      trim: 0xd4af37,
      cove: 0xff4aa8,
      wainscot: 0x2a1236,
      upperWall: 0x4a2a5a,
      seat: 0x8a1a5a,
      slotThemes: [4, 0, 3, 5, 2, 7],
      paths: [BLVD, CROSS, PATH_E],
      keepOut: [PLAZA, ZEBRA, GLASS, RINGER, LIVE],
    },
    carpet: ['#1a1022', '#d4af37', '#8a2a7a'],
    wall: 0x24242c,
    ceiling: 0x1a1022,
    ceilingGlow: 0x5a2070,
    light: 0xffd0f0,
    // two islands between the tables and the Heart Bar
    slots: { accent: '#ff4aa8', topper: 0xff4aa8, rows: [
        { x: 33.6, z: 135.84, count: 5, along: 'x', facing: Math.PI },
        { x: 33.6, z: 136.56, count: 5, along: 'x', facing: 0 },
        { x: 33.2, z: 126.64, count: 4, along: 'x', facing: Math.PI },
        { x: 33.2, z: 127.36, count: 4, along: 'x', facing: 0 },
      ] },
    slotLabel: 'Planet Hollywood Slots',
    tables: TABLES,
    felt: 0x4a1060,
    guard: { kick: [14, DOOR_Z] },
    pickups: [
      { x: 31.2, y: 1.2, z: 140.4, amount: 5, label: 'Walk of Fame Star Pack!' },
      { x: 52.6, y: 1.3, z: 123.2, amount: 4, label: 'Ringer Wing Basket Tip' },
    ],
    tourists: [
      { pts: [[14, DOOR_Z], [30, 140.6], [41, 136.4], [52, 129.5]], prop: 'camera' },
      { pts: [[14, 139], [28, 140.4], [36, 137.4], [30, 128]], prop: 'yard-drink' },
    ],
    ...o,
  });
  b.zone('Hollywood Boulevard (Planet Hollywood)', BLVD[0], BLVD[1], BLVD[2], BLVD[3]);
  b.zone('Heart Bar (Planet Hollywood)', PLAZA[0], PLAZA[1], PLAZA[2], PLAZA[3]);
  b.zone('Purple Zebra (Planet Hollywood)', ZEBRA[0], ZEBRA[1], ZEBRA[2], ZEBRA[3]);
  b.zone('Glass Bar (Planet Hollywood)', GLASS[0], GLASS[1], GLASS[2], GLASS[3]);
  b.zone('Ringer (Planet Hollywood)', RINGER[0], RINGER[1], RINGER[2], RINGER[3]);
  b.zone('PH Live (Planet Hollywood)', LIVE[0], LIVE[1], LIVE[2], LIVE[3]);

  // the Strip door: a gold frame with a pink neon edge and the name over it, under the LED board's cut (phBoard.ts)
  {
    const k = new Kit();
    const ds = new SignSheet([512, 256]);
    const sDoor = ds.text(512, 120, 'PLANET HOLLYWOOD', '#ffffff', '#0e0818', '"Helvetica Neue", Arial, sans-serif', 'CASINO • MIRACLE MILE', '#ff4aa8');
    const gold = vcMat(0.25, 0.85);
    const fx = CX0 - 0.8;
    for (const z of [DOOR_Z - DOOR_W / 2 - 0.12, DOOR_Z + DOOR_W / 2 + 0.12]) k.box(gold, 0xd4af37, fx, 2.4, z, 0.3, 4.8, 0.24);
    k.box(gold, 0xd4af37, fx, 4.05, DOOR_Z, 0.3, 0.2, DOOR_W + 0.5);
    k.box(glowMat(), 0xff4aa8, fx - 0.16, 3.82, DOOR_Z, 0.04, 0.06, DOOR_W);
    k.box(vcMat(0.4, 0.5), 0x0e0818, fx - 0.1, 4.45, DOOR_Z, 0.1, 0.62, DOOR_W + 0.5);
    ds.quad(k, sDoor, fx - 0.16, 4.45, DOOR_Z, DOOR_W + 0.3, 0.6, -Math.PI / 2);
    const g = new THREE.Group();
    k.flush(g);
    b.add(g);
  }

  // colliders and shop spots
  b.collider(BAR.x - BAR.r - 0.3, BAR.x + BAR.r + 0.3, BAR.z - BAR.r - 0.3, BAR.z + BAR.r + 0.3, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 'ph-heart-bar', position: new THREE.Vector3(BAR.x, 0, BAR.z + BAR.r + 2.3), radius: 2.4, label: 'Heart Bar', hint: 'the round bar under the big red heart' });
  b.collider(23, 32, 120.2, 121.3, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 'ph-purple-zebra', position: new THREE.Vector3(27.5, 0, 123.6), radius: 2.2, label: 'Purple Zebra', hint: 'self-serve daiquiris, 20 flavors (🍹)' });
  b.collider(35.2, 44.6, 120.2, 121.3, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 'ph-glass-bar', position: new THREE.Vector3(39.9, 0, 123.6), radius: 2.2, label: 'Glass Bar', hint: 'rock ’n’ roll hideaway, blue cocktails' });
  b.collider(48.2, 57.6, 120.2, 121.3, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 'ph-ringer', position: new THREE.Vector3(52.9, 0, 123.6), radius: 2.3, label: 'Ringer', hint: 'wings, pizza and sliders under the screens' });
  b.shopSpots.push({ kind: 'store', catalog: 'ph-live-box', position: new THREE.Vector3(53.6, 0, LIVE_Z), radius: 2.2, label: 'PH Live Box Office', hint: 'tickets, a poster, a gold ticket' });
  for (const x of [26.5, 31.5, 36, 47.5, 52.5]) b.collider(x - 1.25, x + 1.25, 141.8, 142.8, 0, 1.1, true); // memorabilia cases along the south wall

  // ---- dressing (lazy, door-gated) ----
  const sheet = new SignSheet([1024, 2048]);
  const sName = sheet.text(640, 100, 'planet hollywood', '#ffffff', '#0e0818', '"Helvetica Neue", Arial, sans-serif', 'LAS VEGAS • MIRACLE MILE', '#ff4aa8');
  const sBlvd = sheet.text(512, 80, 'HOLLYWOOD BOULEVARD', '#f0d890', '#120818', 'Georgia, "Times New Roman", serif', undefined, '#d4af37');
  const sHeart = sheet.add(384, 100, (ctx, w, h) => {
    ctx.fillStyle = '#12060c';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ff2a5a';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ff6a8a';
    ctx.font = 'bold 56px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HEART BAR', w / 2, h / 2);
  });
  const sZebra = sheet.add(512, 130, (ctx, w, h) => {
    ctx.fillStyle = '#12081c';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#b04aff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#d8a0ff';
    ctx.font = 'bold 50px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PURPLE ZEBRA', w / 2, 50);
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 8;
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('SELF-SERVE DAIQUIRIS • 20 FLAVORS', w / 2, 102);
  });
  const sGlass = sheet.add(512, 130, (ctx, w, h) => {
    ctx.fillStyle = '#04101c';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#40a8ff';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#a8dcff';
    ctx.font = 'bold 78px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GLASS BAR', w / 2, 50);
    ctx.fillStyle = '#ff8ad8';
    ctx.shadowColor = '#ff40c8';
    ctx.font = 'bold 28px "Arial Black", Impact, sans-serif';
    ctx.fillText('ROCK ’N’ ROLL HIDEAWAY', w / 2, 104);
  });
  const sRinger = sheet.text(512, 110, 'RINGER', '#ffffff', '#101418', '"Arial Black", Impact, sans-serif', 'WINGS • PIZZA • SLIDERS', '#ffc600');
  const sLive = sheet.add(768, 190, (ctx, w, h) => {
    ctx.fillStyle = '#10081a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.shadowColor = '#ff4aa8';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#fff0f8';
    ctx.font = 'bold 120px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PH LIVE', w / 2, 82);
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText('7,000 SEATS • RESIDENCIES • MIRACLE MILE', w / 2, 156);
  });
  // the PH Live stage seen through the portal: curtains either side, a spotlit centre
  const sStage = sheet.add(512, 384, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2a0a3a');
    bg.addColorStop(1, '#0c0414');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const sp = ctx.createRadialGradient(w / 2, h * 0.9, 10, w / 2, h * 0.9, h * 0.95);
    sp.addColorStop(0, 'rgba(255,190,240,0.95)');
    sp.addColorStop(0.45, 'rgba(255,74,168,0.55)');
    sp.addColorStop(1, 'rgba(255,74,168,0)');
    ctx.fillStyle = sp;
    ctx.fillRect(0, 0, w, h);
    for (const side of [0, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = side ? w - 22 - i * 20 : 22 + i * 20 - 20;
        ctx.fillStyle = i % 2 ? '#7a0a22' : '#a0122e';
        ctx.fillRect(x, 0, 20, h);
      }
    }
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 0, w, 12);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(w / 2 - 6 + (i - 4) * 4, 0);
      ctx.lineTo(w / 2 + (i - 4) * 46 + 14, h);
      ctx.lineTo(w / 2 + (i - 4) * 46 - 14, h);
      ctx.fill();
    }
  });
  const sMemo = sheet.text(512, 80, 'HOLLYWOOD MEMORABILIA', '#f0d890', '#120818', 'Georgia, serif', undefined, '#d4af37');
  const poster = (t: string, sub: string, c1: string, c2: string) =>
    sheet.add(256, 384, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.arc(w / 2, 130, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 34px "Arial Black", Impact, sans-serif';
      const words = t.split(' ');
      words.forEach((wd, i) => ctx.fillText(wd, w / 2, 250 + i * 40));
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(sub, w / 2, 350);
    });
  const posters = [
    poster('BACKSTREET BOYS', 'PH LIVE', '#7a2ad0', '#1a0a3a'),
    poster('FANTASY', 'SEXIEST SHOW IN VEGAS', '#e0207a', '#3a0a24'),
    poster('V THEATER', 'MAGIC • COMEDY', '#2a6ae0', '#0a1a3a'),
    poster('PH LIVE', 'ON SALE NOW', '#e0a020', '#3a2008'),
  ];
  const gate = gateOf(CX0, CX1, CZ0, CZ1, CH, [{ side: 'west', at: DOOR_Z, width: DOOR_W }, ...(way ? [way] : [])]);
  lazyInterior(b, 'interior:planet-hollywood-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(509);
    const TOP = CY + 0.55;
    const brass = vcMat(0.25, 0.85);
    const BZ = (BLVD[2] + BLVD[3]) / 2;

    // ---- floors
    floorRect(k, mapLit(starCarpet(), 0.92), ix0, ix1, iz0, iz1, 0.036, 4);
    floorRect(k, mapLit(walkOfFame(), 0.35), BLVD[0], BLVD[1], BLVD[2], BLVD[3], 0.046, 3);
    floorRect(k, mapLit(walkOfFame(), 0.35), CROSS[0], CROSS[1], CROSS[2], CROSS[3], 0.046, 3);
    floorRect(k, mapLit(walkOfFame(), 0.35), PLAZA[0], PLAZA[1], PLAZA[2], PLAZA[3], 0.046, 3);
    floorRect(k, mapLit(redCarpet(), 0.9), PATH_E[0], PATH_E[1], PATH_E[2], PATH_E[3], 0.05, 3);
    k.add(new THREE.RingGeometry(BAR.r + 3.3, BAR.r + 3.6, 40).rotateX(-Math.PI / 2), glowMat(), 0xff4aa8, BAR.x, 0.056, BAR.z);
    for (const z of [BLVD[2] + 0.02, BLVD[3] - 0.02]) k.box(glowMat(), 0xff4aa8, (BLVD[0] + BLVD[1]) / 2, 0.06, z, BLVD[1] - BLVD[0], 0.02, 0.05); // pink neon ribbons along the boulevard

    // ---- chandeliers: gold film reels down the boulevard and over the casino
    for (const x of [27, 33, 50, 56]) reelLamp(k, x, CY - 1.6, 140.2, 1.2, TOP);
    reelLamp(k, BAR.x, CY - 1.9, BAR.z, 2.3, TOP);
    for (const [x, z] of [[28, 128], [34, 133], [49, 130], [47, 136]]) reelLamp(k, x, CY - 1.5, z, 1.1, TOP);
    lightPool(k, BAR.x, BAR.z, 4.2, 0x501040);

    // ---- the entrance wall: the name over the door, the boulevard sign
    k.box(vcMat(0.4, 0.5), 0x0e0818, ix0 + 0.44, 6.0, 139.4, 0.1, 0.9, 4.8);
    sheet.quad(k, sName, ix0 + 0.5, 6.0, 139.4, 4.4, 0.69, Math.PI / 2);
    k.box(vcMat(0.4, 0.5), 0x0e0818, ix0 + 0.44, 4.9, 139.4, 0.1, 0.62, 3.4);
    sheet.quad(k, sBlvd, ix0 + 0.5, 4.9, 139.4, 3.2, 0.5, Math.PI / 2);
    // memorabilia: five cases along the boulevard's south wall, a sign over them
    [0, 1, 2, 3, 0].forEach((p, i) => memoCase(k, [26.5, 31.5, 36, 47.5, 52.5][i], 142.3, Math.PI, p));
    for (const cx of [31, 50]) {
      k.box(vcMat(0.4, 0.5), 0x120818, cx, 3.8, iz1 - 0.3, 5.8, 0.8, 0.08);
      sheet.quad(k, sMemo, cx, 3.8, iz1 - 0.36, 5.6, 0.6, Math.PI);
    }
    ppl.standing.push({ x: 29.0, z: 140.0, rot: Math.PI, shirt: GUEST_SHIRTS[3] }, { x: 38.0, z: 141.0, rot: Math.PI, shirt: GUEST_SHIRTS[8] }, { x: 49.5, z: 140.2, rot: Math.PI, shirt: GUEST_SHIRTS[1] });

    // ---- the Heart Bar: a round bar under a big lit red heart
    islandBar(k, BAR.x, BAR.z, BAR.r * 2, BAR.r * 2, { top: 0x16101c, front: 0x8a1a3a, trim: 0xd4af37, stool: 0xc41e5a, glow: 0xff4aa8, bartender: [0xf4f4f0, 0x16101c] }, ppl, 510, true);
    for (const ry of [0, Math.PI / 2]) k.add(heartGeometry(1.45), glowMat(), 0xff2a5a, BAR.x, CY - 2.6, BAR.z, ry); // two crossed hearts: one faces the boulevard, one the Live portal
    for (const dz of [-1.0, 1.0]) cable(k, BAR.x, CY - 1.1, BAR.z + dz, TOP, 0x8a8a90);
    sheet.quad(k, sHeart, BAR.x - 0.9, 3.2, BAR.z, 1.9, 0.5, -Math.PI / 2);
    sheet.quad(k, sHeart, BAR.x + 0.9, 3.2, BAR.z, 1.9, 0.5, Math.PI / 2);

    // ---- Purple Zebra: a zebra-striped counter on the north wall, frozen drink machines behind it
    {
      const x0 = 23;
      const x1 = 32;
      const mx = (x0 + x1) / 2;
      k.box(mapLit(zebraTex(), 0.5), 0xffffff, mx, 0.55, 120.75, x1 - x0, 1.1, 1.0);
      k.box(vcMat(0.3, 0.8), 0xd8a0ff, mx, 1.12, 120.75, x1 - x0 + 0.1, 0.05, 1.1);
      k.box(vcMat(0.7), 0x2a1038, mx, 1.6, iz0 + 0.12, x1 - x0, 3.2, 0.1);
      for (let x = x0 + 0.7; x < x1 - 0.3; x += 0.9) {
        const c = [0xff4ab0, 0x40d8ff, 0xb4ff40, 0xffc030, 0xb04aff][Math.floor(rnd() * 5)];
        k.box(vcMat(0.3, 0.3), 0x16101c, x, 1.35, iz0 + 0.55, 0.7, 0.9, 0.5);
        k.cyl(glowMat(), c, x, 1.55, iz0 + 0.82, 0.24, 0.24, 0.5, 10);
        k.cyl(vcMat(0.3), 0xe8e8f0, x, 1.0, iz0 + 0.82, 0.06, 0.06, 0.2, 6);
      }
      k.box(vcMat(0.4, 0.5), 0x12081c, mx, 4.4, iz0 + 0.3, 4.2, 0.9, 0.08);
      sheet.quad(k, sZebra, mx, 4.4, iz0 + 0.36, 4.0, 1.0, 0);
      for (const x of [mx - 2, mx + 2]) ppl.standing.push({ x, z: 119.2, rot: 0, shirt: 0x2a1038, vest: 0xb04aff });
      for (let i = 0; i < 5; i++) {
        stool(k, x0 + 0.9 + i * 1.7, 122.1, 0x9a3ae0, [x0 + 0.9 + i * 1.7, 120.75]);
        if (i % 2 === 1) ppl.seated.push({ x: x0 + 0.9 + i * 1.7, y: 0.15, z: 122.1, rot: Math.PI, shirt: GUEST_SHIRTS[(i * 2 + 1) % GUEST_SHIRTS.length] });
      }
    }

    // ---- Glass Bar: a blue-lit glass back bar, guitars on the wall
    {
      const x0 = 35.2;
      const x1 = 44.6;
      const mx = (x0 + x1) / 2;
      k.box(vcMat(0.25, 0.3), 0x0c1420, mx, 0.55, 120.75, x1 - x0, 1.1, 1.0);
      k.box(vcMat(0.3, 0.8), 0xa8dcff, mx, 1.12, 120.75, x1 - x0 + 0.1, 0.05, 1.1);
      k.box(glowMat(), 0x40a8ff, mx, 0.1, 121.28, x1 - x0 - 0.3, 0.06, 0.03);
      k.box(glowMat(), 0x4aa8ff, mx, 2.2, iz0 + 0.1, x1 - x0, 2.6, 0.06);
      for (const y of [1.5, 2.2, 2.9]) {
        k.box(vcMat(0.1, 0.1), 0xe8f4ff, mx, y, iz0 + 0.3, x1 - x0 - 0.4, 0.04, 0.3);
        for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.38) k.cyl(vcMat(0.15, 0.1), [0xa8dcff, 0xff8ad8, 0xf4ecd8][Math.floor(rnd() * 3)], x, y + 0.14, iz0 + 0.3, 0.05, 0.05, 0.24, 6);
      }
      for (let i = 0; i < 4; i++) {
        const gx = x0 + 1.4 + i * 2.2;
        k.box(vcMat(0.4), [0xc41e3a, 0x2a6ae0, 0xe8c030, 0x16161a][i], gx, 4.4, iz0 + 0.15, 0.5, 0.7, 0.08, 0, 0, 0.3);
        k.box(vcMat(0.5), 0x4a3220, gx + 0.3, 5.0, iz0 + 0.15, 0.08, 0.7, 0.05, 0, 0, 0.3);
      }
      k.box(vcMat(0.4, 0.5), 0x04101c, mx, 6.2, iz0 + 0.3, 4.2, 0.9, 0.08);
      sheet.quad(k, sGlass, mx, 6.2, iz0 + 0.36, 4.0, 1.0, 0);
      for (const x of [mx - 2.5, mx + 2.5]) ppl.standing.push({ x, z: 119.2, rot: 0, shirt: 0x16161a, vest: 0x2a6ae0 });
      for (let i = 0; i < 5; i++) {
        stool(k, x0 + 0.9 + i * 1.9, 122.1, 0x2a6ae0, [x0 + 0.9 + i * 1.9, 120.75]);
        if (i % 2 === 0) ppl.seated.push({ x: x0 + 0.9 + i * 1.9, y: 0.15, z: 122.1, rot: Math.PI, shirt: GUEST_SHIRTS[(i * 3 + 5) % GUEST_SHIRTS.length] });
      }
    }

    // ---- Ringer: the sports bar under a wall of screens
    {
      const x0 = 48.2;
      const x1 = 57.6;
      const mx = (x0 + x1) / 2;
      k.box(vcMat(0.25, 0.3), 0x14181c, mx, 0.55, 120.75, x1 - x0, 1.1, 1.0);
      k.box(vcMat(0.3, 0.7), 0x8a8a90, mx, 1.12, 120.75, x1 - x0 + 0.1, 0.05, 1.1);
      k.box(glowMat(), 0xffc600, mx, 0.1, 121.28, x1 - x0 - 0.3, 0.06, 0.03);
      for (let i = 0; i < 4; i++) {
        const sx = x0 + 1.2 + i * 2.35;
        k.box(vcMat(0.4), 0x0a0a0c, sx, 4.2, iz0 + 0.12, 2.2, 1.3, 0.08);
        k.box(glowMat(), [0x2a8a3a, 0x2a6ae0, 0xd88a2a, 0x8a2ad0][i], sx, 4.2, iz0 + 0.17, 2.0, 1.1, 0.02);
        k.box(glowMat(), 0xf4f4f0, sx, 4.2, iz0 + 0.19, 2.0, 0.03, 0.01);
      }
      k.box(vcMat(0.4, 0.5), 0x101418, mx, 6.0, iz0 + 0.3, 4.2, 1.0, 0.08);
      sheet.quad(k, sRinger, mx, 6.0, iz0 + 0.36, 4.0, 0.86, 0);
      for (const x of [mx - 3, mx + 3]) ppl.standing.push({ x, z: 119.2, rot: 0, shirt: 0x16161a, vest: 0xffc600 });
      for (let i = 0; i < 5; i++) {
        stool(k, x0 + 0.9 + i * 1.9, 122.1, 0xffc600, [x0 + 0.9 + i * 1.9, 120.75]);
        if (i % 2 === 1) ppl.seated.push({ x: x0 + 0.9 + i * 1.9, y: 0.15, z: 122.1, rot: Math.PI, shirt: GUEST_SHIRTS[(i * 4) % GUEST_SHIRTS.length] });
      }
      for (const [tx, tz] of [[49.6, 123.8], [55.2, 123.8]]) {
        k.cyl(vcMat(0.4), 0x14181c, tx, 1.05, tz, 0.5, 0.5, 0.05, 14);
        k.cyl(vcMat(0.3, 0.6), 0x8a8a90, tx, 0.52, tz, 0.05, 0.05, 1.04, 6);
        ppl.standing.push({ x: tx - 0.7, z: tz, rot: Math.PI / 2, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] }, { x: tx + 0.7, z: tz, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
      }
    }

    // ---- PH Live: a gold portal in the east wall, posters either side
    k.at(ix1 - 0.3, 0, LIVE_Z, -Math.PI / 2, () => {
      kitDoor(k, 0, 0.05); // the portal
      const live = storeShop(b, 'ph-live'); // F at the portal: the box office's menu, a metre out from the gold frame
      fixtureSpotLocal(b, k, { catalog: live.catalog, label: live.label, hint: live.hint, lx: 0, lz: 1.0, radius: 2.1 });
      k.box(vcMat(0.3, 0.4), 0x0a0612, 0, 3.2, 0.05, 8.6, 6.4, 0.1);
      for (const s of [-1, 1]) k.box(vcMat(0.3, 0.8), 0xd4af37, s * 4.3, 3.2, 0.12, 0.28, 6.4, 0.2);
      k.box(vcMat(0.3, 0.8), 0xd4af37, 0, 6.5, 0.12, 8.9, 0.3, 0.22);
      sheet.quad(k, sStage, 0, 3.0, 0.1, 6.6, 4.6, 0, 0xffffff, true);
      sheet.quad(k, sLive, 0, 7.5, 0.1, 6.4, 1.58, 0);
      [-1, 1].forEach((s, i) => {
        k.box(vcMat(0.4), 0xd4af37, s * 6.1, 2.7, 0.12, 1.5, 2.2, 0.06);
        sheet.quad(k, posters[i], s * 6.1, 2.7, 0.16, 1.4, 2.1, 0);
      });
    });
    for (let i = 0; i < 6; i++) ppl.standing.push({ x: 55.2 + (i % 2) * 0.7, z: LIVE_Z - 2.4 + i * 0.95, rot: Math.PI / 2, shirt: GUEST_SHIRTS[(i * 5 + 3) % GUEST_SHIRTS.length] });
    for (const z of [LIVE_Z - 3.3, LIVE_Z + 3.3]) k.cyl(brass, 0xd4af37, 56.6, 0.5, z, 0.03, 0.05, 1.0, 5);
    k.box(vcMat(0.7), 0x8a0a1a, 56.6, 0.85, LIVE_Z, 0.03, 0.04, 6.6);
    ppl.standing.push({ x: 57.6, z: LIVE_Z - 3.8, rot: Math.PI / 2, shirt: 0x0a0a0a, vest: 0x0a0a0a });
    void BZ;

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
