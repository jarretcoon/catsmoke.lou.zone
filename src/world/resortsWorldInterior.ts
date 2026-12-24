import * as THREE from 'three';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, vcMat, type PeopleLists } from './interiorKit';
import { canvasTex, lazyInterior, mapGlow, mapLit, prng } from './themedKit';
import { SignSheet, cable, floorRect, gateOf, islandBar, lightPool, paintMarble, pile, pottedPalm } from './walkinKit';
import './walkinCatalogs2';
import { sofaSeats } from './seats';

/*
 * Resorts World Las Vegas, walk-in (build 6). The old solid podium behind the LED wall is a hall now:
 * - two doors on the Strip side under the porte-cochere canopies (south z -597, north z -659);
 * - the Hilton / Conrad / Crockfords lobby at the south end: the front desk under a lit lotus, the red lotus
 *   being the resort's mark; copper, black glass and a crimson LED cove ceiling;
 * - the casino floor in the middle: black-and-copper carpet, RedTail (the social gaming bar), Zouk's black
 *   door and its queue, tables and slot banks;
 * - Famous Foods Street Eats at the north end (Zouk Group's 24,000 sq ft hawker hall): sixteen stalls, a
 *   16-seat round center bar, the ten-foot Lucky Cat made of gold coins, the tea-bag mural, red lanterns
 *   and neon, and the Here Kitty Kitty Vice Den hidden behind a cat door.
 */

export const RW = { CX0: -65.4, CX1: -30.6, CZ0: -667.4, CZ1: -588.6, H: 22 };
const { CX0, CX1, CZ0, CZ1, H: CH } = RW;
const CY = 8.6;
const ix0 = CX0 + 0.6;
const ix1 = CX1 - 0.6;
const iz0 = CZ0 + 0.6;
const iz1 = CZ1 - 0.6;
const DOOR_S = -597;
const DOOR_N = -659;

type Rect = [number, number, number, number];
const LOBBY: Rect = [ix0, ix1, -606, iz1];
const FOOD: Rect = [ix0, ix1, iz0, -644];
const PATH_EW: Rect = [ix0 + 2.2, ix1, DOOR_S - 3, DOOR_S + 3];
const SPINE: Rect = [-49, -45, -644, DOOR_S - 3];
const PATH_N: Rect = [-49, ix1, DOOR_N - 3, DOOR_N + 3];
const BAR = { x: -47.5, z: -654.5, r: 2.6 };
const REDTAIL = { x: -61.6, z: -615 };
const ZOUK_Z = -629;

type Table = { game: 'blackjack' | 'roulette' | 'craps'; x: number; z: number; rot?: number; label: string; vipOnly?: boolean };
const TABLES: Table[] = [
  { game: 'blackjack', x: -39.5, z: -613.4, label: 'Resorts World Blackjack' },
  { game: 'blackjack', x: -39.5, z: -619.4, label: 'Resorts World Blackjack' },
  { game: 'roulette', x: -39.5, z: -625.6, label: 'Resorts World Roulette' },
  { game: 'craps', x: -39.5, z: -632.4, label: 'Resorts World Craps' },
  { game: 'blackjack', x: -55.2, z: -637.6, label: 'Crockfords Blackjack (High Limit)', vipOnly: true },
];

// ---------------------------------------------------------------- textures
let _carpet: THREE.CanvasTexture | null = null;
/** Charcoal carpet with copper and crimson lotus-petal waves (tile = 4 m). */
function lotusCarpet(): THREE.CanvasTexture {
  return (_carpet ??= canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#3a2428';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const cx = col * 64 + (row % 2 ? 32 : 0);
          const cy = row * 64 + 40;
          for (let p = 0; p < 5; p++) {
            const a = -Math.PI / 2 + (p - 2) * 0.5;
            ctx.save();
            ctx.translate(cx, cy + 16);
            ctx.rotate(a + Math.PI / 2);
            ctx.fillStyle = p === 2 ? '#b02a32' : '#6a2024';
            ctx.beginPath();
            ctx.ellipse(0, -14, 5, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = '#b87333';
          ctx.fillRect(cx - 1.5, cy + 12, 3, 3);
        }
      }
      ctx.strokeStyle = 'rgba(184,115,51,0.30)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * 64);
        ctx.lineTo(w, i * 64);
        ctx.stroke();
      }
      pile(ctx, w, h, 411);
    },
    true
  ));
}

let _black: THREE.CanvasTexture | null = null;
/** Polished black stone with copper veins. */
function blackStone(): THREE.CanvasTexture {
  return (_black ??= canvasTex(
    512,
    512,
    (ctx, w, h) => {
      paintMarble(ctx, w, h, '#6a5648', '#c9843c', 412, 9);
      ctx.strokeStyle = '#b87333';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    },
    true
  ));
}

let _hawker: THREE.CanvasTexture | null = null;
/** Hawker-hall floor: red and cream terrazzo tiles, 0.5 m. */
function hawkerTile(): THREE.CanvasTexture {
  return (_hawker ??= canvasTex(
    256,
    256,
    (ctx, w, h) => {
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 ? '#8f2a22' : '#d9c8a6';
          ctx.fillRect(x * 32, y * 32, 32, 32);
        }
      }
      pile(ctx, w, h, 413, 2400);
      ctx.strokeStyle = 'rgba(40,20,10,0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 32, 0);
        ctx.lineTo(i * 32, h);
        ctx.moveTo(0, i * 32);
        ctx.lineTo(w, i * 32);
        ctx.stroke();
      }
    },
    true
  ));
}

let _tea: THREE.CanvasTexture | null = null;
/** The tea-bag mural: eight tones of brown in a rolling landscape of squares. */
function teaMural(): THREE.CanvasTexture {
  return (_tea ??= canvasTex(512, 128, (ctx, w, h) => {
    const tones = ['#f1e2c2', '#e2c898', '#cfa970', '#b88a52', '#9a6c38', '#7a4f26', '#583618', '#3a210c'];
    const cell = 8;
    for (let y = 0; y < h / cell; y++) {
      for (let x = 0; x < w / cell; x++) {
        const hill = Math.sin(x * 0.11) * 0.5 + Math.sin(x * 0.047 + 1.3) * 0.7;
        const ridge = (y / (h / cell)) * 1.6 - 0.2 + hill * 0.18;
        const sun = Math.hypot(x - 380 / cell, y - 38 / cell) < 7 ? 1 : 0;
        const t = sun ? 0 : Math.max(0, Math.min(7, Math.floor(ridge * 7 + Math.sin(x * 0.7 + y) * 0.4)));
        ctx.fillStyle = tones[t];
        ctx.fillRect(x * cell, y * cell, cell - 1, cell - 1);
      }
    }
  }));
}

// ---------------------------------------------------------------- pieces
/** A red paper lantern hung on a cord from the ceiling (the food hall's ceiling is thick with them). */
function lantern(k: Kit, x: number, y: number, z: number, r: number, color: number, cy: number): void {
  cable(k, x, y + r + 0.05, z, cy, 0x2a1a16);
  const g = new THREE.SphereGeometry(r, 10, 8);
  g.scale(1, 0.82, 1);
  k.add(g, glowMat(), color, x, y, z);
  k.cyl(vcMat(0.3, 0.8), 0xd4a640, x, y + r * 0.8, z, r * 0.4, r * 0.4, 0.06, 8);
  k.cyl(vcMat(0.3, 0.8), 0xd4a640, x, y - r * 0.8, z, r * 0.25, r * 0.25, 0.06, 8);
}

/** A copper lotus pendant: a ring of petals around a lit core, hung over the casino. */
function lotusLamp(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  cable(k, x, y + 0.35, z, cy, 0xb87333);
  k.add(new THREE.SphereGeometry(r * 0.28, 12, 8), glowMat(), 0xffb890, x, y, z);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const g = new THREE.SphereGeometry(r * 0.5, 8, 6);
    g.scale(0.38, 1.0, 0.16);
    const px = x + Math.cos(a) * r * 0.42;
    const pz = z + Math.sin(a) * r * 0.42;
    k.add(g, vcMat(0.3, 0.8), 0xb87333, px, y + 0.1, pz, -a + Math.PI / 2, 0, 0.5);
  }
}

/** One hawker stall: back wall, lit bowl shelf, counter, striped awning, a lantern and the cook. Faces local +z. */
function stall(k: Kit, sheet: SignSheet, sign: [number, number, number, number], x: number, z: number, ry: number, w: number, awning: number, ppl: PeopleLists): void {
  k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.8), 0x3a2a24, 0, 1.8, -0.05, w, 3.6, 0.1); // back wall of the stall
    k.box(glowMat(), 0xffd890, 0, 1.55, 0.06, w - 0.5, 0.45, 0.04); // lit shelf of bowls
    k.box(vcMat(0.6), 0x2a1a14, 0, 0.45, 0.95, w, 0.9, 0.8);
    k.box(vcMat(0.3, 0.5), 0xd8d0c0, 0, 0.93, 0.95, w + 0.1, 0.05, 0.9);
    for (let i = 0; i < 6; i++) k.box(vcMat(0.8), i % 2 ? 0xf4ecd8 : awning, -w / 2 + (i + 0.5) * (w / 6), 2.78, 0.75, w / 6, 0.05, 1.4, 0, 0.35); // striped awning, tilted forward
    sheet.quad(k, sign, 0, 3.3, 0.06, w - 0.2, 0.75, 0);
    k.box(glowMat(), 0xff2a6a, 0, 3.74, 0.06, w - 0.1, 0.04, 0.04); // neon along the stall top
    lantern(k, -w / 2 + 0.4, 2.35, 1.2, 0.2, 0xff3a24, 2.75);
  });
  const sn = Math.sin(ry);
  const cs = Math.cos(ry);
  ppl.standing.push({ x: x + sn * 0.32, z: z + cs * 0.32, rot: ry, shirt: 0xf4f4f0, vest: awning === 0xc02828 ? 0x16161a : 0x3a2a24 });
}

/** The ten-foot Lucky Cat, made of gold coins: a seated body, a big head, one raised paw. */
function luckyCat(k: Kit, x: number, z: number, ry: number): void {
  const gold = vcMat(0.22, 0.9);
  k.at(x, 0, z, ry, () => {
    k.cyl(vcMat(0.4, 0.5), 0x2a1a14, 0, 0.18, 0, 1.3, 1.4, 0.36, 18); // plinth
    const body = new THREE.SphereGeometry(1, 16, 12);
    body.scale(0.95, 1.2, 0.8);
    k.add(body, gold, 0xffd04a, 0, 1.55, 0);
    const head = new THREE.SphereGeometry(0.78, 16, 12);
    head.scale(1.12, 0.92, 0.9);
    k.add(head, gold, 0xffdc60, 0, 3.15, 0.05);
    for (const s of [-1, 1]) {
      k.add(new THREE.ConeGeometry(0.28, 0.5, 4), gold, 0xf0c444, s * 0.55, 3.85, 0, 0, 0, s * -0.25);
      k.add(new THREE.CylinderGeometry(0.22, 0.26, 1.3, 8), gold, 0xe8b838, s * 0.95, 1.3, 0.35, 0, -0.25); // forearms
    }
    k.add(new THREE.CylinderGeometry(0.2, 0.26, 1.2, 8), gold, 0xe8b838, 1.05, 2.5, 0.2, 0, 0, -0.4); // the raised paw
    k.cyl(glowMat(), 0xb01020, 0, 2.35, 0.78, 0.3, 0.3, 0.12, 12, 0, Math.PI / 2); // red collar bell
    k.box(glowMat(), 0x201008, -0.3, 3.2, 0.82, 0.1, 0.16, 0.05);
    k.box(glowMat(), 0x201008, 0.3, 3.2, 0.82, 0.1, 0.16, 0.05);
  });
}

/** A lounge sofa in red velvet with copper legs, facing local +z. */
function sofa(k: Kit, x: number, z: number, ry: number, w: number, fabric: number, ppl: PeopleLists, sit: number): void {
  k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.8), fabric, 0, 0.32, 0, w, 0.34, 0.9);
    k.box(vcMat(0.8), fabric, 0, 0.62, -0.38, w, 0.5, 0.18);
    for (const s of [-1, 1]) k.box(vcMat(0.8), fabric, s * (w / 2 - 0.1), 0.5, 0, 0.2, 0.34, 0.9);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.cyl(vcMat(0.3, 0.85), 0xb87333, s * (w / 2 - 0.15), 0.08, t * 0.32, 0.03, 0.02, 0.16, 5);
    for (let i = 0; i < Math.floor(w / 0.9); i++) k.box(vcMat(0.8), 0x1b1214, -w / 2 + 0.55 + i * 0.9, 0.62, -0.1, 0.5, 0.36, 0.14, 0, -0.25);
  });
  const sx = Math.sin(ry);
  const cx = Math.cos(ry);
  for (let i = 0; i < sit; i++) {
    const u = (i - (sit - 1) / 2) * 0.9;
    ppl.seated.push({ x: x + cx * u + sx * 0.05, y: 0.3, z: z - sx * u + cx * 0.05, rot: ry, shirt: GUEST_SHIRTS[(i * 3 + Math.round(x)) % GUEST_SHIRTS.length] });
  }
}

// ---------------------------------------------------------------- build
export function buildResortsWorldWalkIn(b: WorldBuilder): void {
  buildCasinoFloor(b, {
    id: 'resorts-world',
    casinoName: 'Resorts World',
    minX: CX0,
    maxX: CX1,
    minZ: CZ0,
    maxZ: CZ1,
    height: CH,
    entrance: { side: 'east', at: DOOR_S, width: 6 },
    extraEntrances: [{ side: 'east', at: DOOR_N, width: 6 }],
    bare: ['east', 'west', 'north', 'south'],
    interior: {
      ceiling: 'tray',
      ceil: 0x8a5442,
      ceilingY: CY,
      chandeliers: false,
      bar: false,
      columns: false,
      cashier: false,
      atm: false,
      // hand-placed on the west wall: the cage in the long free run between Zouk and the lobby, the ATM at the north end
      wallFixtures: [
        { kind: 'cage', side: 'west', u: -621.4, w: 4.6 },
        { kind: 'atm', side: 'west', u: -642 },
      ],
      sportsbook: false,
      highLimit: false,
      fill: 1,
      trim: 0xb87333,
      cove: 0xff3a4a,
      wainscot: 0x5a2420,
      upperWall: 0x7a3830,
      seat: 0x8a1a22,
      slotThemes: [0, 5, 1, 6, 7, 2],
      paths: [PATH_EW, SPINE, PATH_N],
      keepOut: [LOBBY, FOOD, [ix0, ix0 + 6, REDTAIL.z - 3.5, REDTAIL.z + 3.5], [ix0, ix0 + 3.5, ZOUK_Z - 4.5, ZOUK_Z + 4.5]],
    },
    carpet: ['#1b1214', '#8a1a22', '#b87333'],
    wall: 0x4a1612,
    ceiling: 0x140a0a,
    ceilingGlow: 0x8a2028,
    light: 0xffc8b0,
    slots: {
      accent: '#ff4a4a',
      topper: 0xff3a4a,
      rows: [
        { x: -63.4, z: -636, count: 5, along: 'z', facing: Math.PI / 2 },
        { x: -63.4, z: -609.6, count: 4, along: 'z', facing: Math.PI / 2 },
        { x: -56, z: -622, count: 8, along: 'z', facing: -Math.PI / 2 },
        { x: -52.6, z: -622, count: 8, along: 'z', facing: Math.PI / 2 },
      ],
    },
    slotLabel: 'Resorts World Slots',
    tables: TABLES,
    felt: 0x5a0f18,
    guard: { kick: [-24, DOOR_S] },
    pickups: [
      { x: -35.6, y: 1.3, z: -648, amount: 6, label: 'Lucky Cat Coin Pack!' },
      { x: -62.4, y: 1.3, z: -666.2, amount: 4, label: 'Hawker Stall Tip Jar' },
    ],
    tourists: [
      { pts: [[-24, DOOR_S], [-40, DOOR_S], [-47, -610], [-47, -640]], prop: 'camera' },
      { pts: [[-24, DOOR_N], [-40, DOOR_N], [-47, -648], [-56, -648]], prop: 'yard-drink' },
    ],
  });
  b.zone('Resorts World Hotel Lobby', LOBBY[0], LOBBY[1], LOBBY[2], LOBBY[3]);
  b.zone('Famous Foods Street Eats (Resorts World)', FOOD[0], FOOD[1], FOOD[2], FOOD[3]);
  b.zone('RedTail (Resorts World)', REDTAIL.x - 4, REDTAIL.x + 4, REDTAIL.z - 3, REDTAIL.z + 3);
  b.zone('Zouk Nightclub (Resorts World)', ix0, ix0 + 6, ZOUK_Z - 5, ZOUK_Z + 5);

  // front desk along the west wall, under the lotus; the lobby lounge
  b.collider(ix0 + 1.2, ix0 + 3.1, DOOR_S - 5, DOOR_S + 5, 0, 1.2, true);
  fixtureSpot(b, { catalog: deskCatalog('Resorts World'), label: 'Resorts World Front Desk', hint: 'a map, mints, a Do Not Disturb sign', x: ix0 + 2.15, z: DOOR_S - 4, ex: ix0 + 2.15, ez: DOOR_S + 4, radius: 2.4 });
  // the Lotus Gift Shop: a counter along the south wall of the lobby
  b.collider(-61, -53, iz1 - 1.6, iz1 - 0.6, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 'rw-lotus-shop', position: new THREE.Vector3(-57, 0, iz1 - 3.2), radius: 2.2, label: 'Lotus Gift Shop', hint: 'robes, pins and a lucky cat' });
  b.collider(-60.6, -55.4, -605.4, -603.6, 0, 0.9, true); // lobby sofas
  b.collider(-40.6, -35.4, -605.4, -603.6, 0, 0.9, true);
  sofaSeats(b, -58, -604.5, 0, 5.2, 0.49, [-0.9, 0, 0.9]); // the lounge sofas are seats (three guests on the first, two on the second)
  sofaSeats(b, -38, -604.5, 0, 5.2, 0.49, [-0.45, 0.45]);
  // RedTail: a long bar against the west wall
  b.collider(ix0 + 1.0, ix0 + 3.0, REDTAIL.z - 2.9, REDTAIL.z + 2.9, 0, 1.15, true);
  b.collider(ix0 + 3.1, ix0 + 3.5, ZOUK_Z - 3.2, ZOUK_Z + 3.2, 0, 1.0, true); // Zouk's velvet rope
  b.shopSpots.push({ kind: 'store', catalog: 'rw-redtail', position: new THREE.Vector3(ix0 + 4.6, 0, REDTAIL.z), radius: 2.2, label: 'RedTail', hint: 'the social gaming bar' });
  // Zouk: the black door and the rope
  b.shopSpots.push({ kind: 'store', catalog: 'rw-zouk', position: new THREE.Vector3(ix0 + 4.2, 0, ZOUK_Z), radius: 2.2, label: 'Zouk Nightclub (door)', hint: 'the line, the bouncer, a wristband' });
  // Famous Foods: stalls along the west and north walls, the center bar, the cat
  b.collider(ix0 + 0.3, ix0 + 1.8, -665.4, -645, 0, 1.2, true);
  b.collider(-61.6, -41.6, iz0 + 0.3, iz0 + 1.8, 0, 1.2, true);
  b.collider(BAR.x - BAR.r - 0.3, BAR.x + BAR.r + 0.3, BAR.z - BAR.r - 0.3, BAR.z + BAR.r + 0.3, 0, 1.15, true);
  b.collider(-37.3, -34.3, -648.7, -645.7, 0, 3.2, true); // the Lucky Cat
  for (const x of [-50.4, -43.6]) b.collider(x - 0.3, x + 0.3, -644.9, -644.3, 0, 5, true); // the arch pillars
  b.shopSpots.push({ kind: 'store', catalog: 'rw-hawker', position: new THREE.Vector3(ix0 + 4.2, 0, -655), radius: 2.3, label: 'Hawker Stalls (Asian)', hint: 'chicken rice, claypot, prata, dumplings, boba' });
  b.shopSpots.push({ kind: 'store', catalog: 'rw-western-stalls', position: new THREE.Vector3(-56, 0, iz0 + 4.4), radius: 2.3, label: 'Street Eats Stalls (US)', hint: 'Streetbird, yakitori, mozz bar, BBQ, nori' });
  b.shopSpots.push({ kind: 'store', catalog: 'rw-center-bar', position: new THREE.Vector3(BAR.x, 0, BAR.z + BAR.r + 2.3), radius: 2.4, label: 'Famous Foods Center Bar', hint: '16 stools, a self-pour beer wall' });
  b.shopSpots.push({ kind: 'store', catalog: 'rw-kitty-den', position: new THREE.Vector3(-36.4, 0, iz0 + 3.6), radius: 2.0, label: 'Here Kitty Kitty Vice Den', hint: 'the speakeasy behind the cat door' });
  // communal tables
  for (const [x, z] of [[-58, -650.5], [-58, -660], [-39.8, -651.4], [-39.8, -662]]) b.collider(x - 2.3, x + 2.3, z - 0.7, z + 0.7, 0, 0.8);

  // ---- dressing (lazy, door-gated) ----
  const sheet = new SignSheet([1024, 2048]);
  const sLobby = sheet.text(640, 100, 'RESORTS WORLD', '#fff2e8', '#1a0a0a', '"Helvetica Neue", Arial, sans-serif', 'LAS VEGAS • HILTON • CONRAD • CROCKFORDS', '#b87333');
  const sFamous = sheet.add(768, 150, (ctx, w, h) => {
    ctx.fillStyle = '#0a0606';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ff2a4a';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ffe0d0';
    ctx.font = 'bold 70px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FAMOUS FOODS', w / 2, 52);
    ctx.shadowColor = '#40e0ff';
    ctx.fillStyle = '#c8f4ff';
    ctx.font = 'bold 42px "Arial Black", Impact, sans-serif';
    ctx.fillText('STREET EATS • 16 STALLS', w / 2, 112);
  });
  const sRed = sheet.add(512, 130, (ctx, w, h) => {
    ctx.fillStyle = '#12060a';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ff2a2a';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ff6a5a';
    ctx.font = 'bold 84px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REDTAIL', w / 2, h / 2);
  });
  const sZouk = sheet.add(512, 150, (ctx, w, h) => {
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffffff';
    ctx.font = '300 112px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ZOUK', w / 2, h / 2 - 6);
  });
  const sLotus = sheet.text(512, 90, 'LOTUS GIFT SHOP', '#fff2e8', '#8a1a22', '"Helvetica Neue", Arial, sans-serif', 'ROBES • PINS • LUCKY CATS', '#e8c890');
  const sCrock = sheet.text(512, 100, 'CROCKFORDS', '#f2d890', '#12060a', 'Georgia, "Times New Roman", serif', 'HIGH LIMIT SALON', '#b87333');
  const sKitty = sheet.add(384, 120, (ctx, w, h) => {
    ctx.fillStyle = '#0a0a10';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ff40c8';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ff7ad8';
    ctx.font = 'bold 31px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HERE KITTY KITTY', w / 2, 44);
    ctx.fillStyle = '#9ad8ff';
    ctx.shadowColor = '#40a0ff';
    ctx.font = 'bold 32px "Arial Black", Impact, sans-serif';
    ctx.fillText('VICE DEN', w / 2, 90);
  });
  const stallNames: Array<[string, string, string, number]> = [
    ['BOON TONG KEE', 'HAINANESE CHICKEN RICE', '#fff4e0', 0xc02828],
    ['GEYLANG CLAYPOT RICE', 'MICHELIN PLATE', '#ffe8c0', 0x287a48],
    ['SPRINGLEAF PRATA', 'ROTI CANAI • TEH TARIK', '#fff0d0', 0xd8a028],
    ['AH CHUN DUMPLING', 'SHANDONG • BIB GOURMAND', '#ffe8e0', 0xc02828],
    ['TEN SUNS BRAISED BEEF', 'BANGKOK OLD TOWN', '#fff0d8', 0x2848a8],
    ['TIGER SUGAR', 'BLACK SUGAR BOBA MILK', '#ffe8c8', 0xd8a028],
    ['STREETBIRD', 'MARCUS SAMUELSSON', '#fff0e0', 0xc02828],
    ['KURU KURU PA', 'YAKITORI • YAKI ONIGIRI', '#ffe0e8', 0xd82868],
    ['MOZZ BAR', 'JAMES TREES', '#f4fff0', 0x287a48],
    ['BLOOD BROTHERS BBQ', 'TEXAS • HOUSTON', '#ffe8d0', 0x8a4a28],
    ['NORI BAR', 'HANDROLLS • SASHIMI', '#e8f4ff', 0x2848a8],
    ['MAMAK', 'SNACKS • KEEPSAKES', '#fff4e0', 0xd8a028],
  ];
  const stallSigns = stallNames.map(([name, sub, fg, c]) => ({ r: sheet.text(384, 80, name, fg, '#' + c.toString(16).padStart(6, '0'), '"Arial Black", Impact, sans-serif', sub, '#fff4d8'), awning: c }));
  const gate = gateOf(CX0, CX1, CZ0, CZ1, CH, [
    { side: 'east', at: DOOR_S, width: 6 },
    { side: 'east', at: DOOR_N, width: 6 },
  ]);
  lazyInterior(b, 'interior:resorts-world-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(407);
    const TOP = CY + 0.55; // cables end inside the ceiling
    const brass = vcMat(0.25, 0.85);

    // ---- floors: lotus carpet everywhere, black stone in the lobby and down the spine, hawker tile in the food hall
    floorRect(k, mapLit(lotusCarpet(), 0.92), ix0, ix1, iz0, iz1, 0.036, 4);
    const stone = mapLit(blackStone(), 0.16);
    floorRect(k, stone, LOBBY[0], LOBBY[1], LOBBY[2], LOBBY[3], 0.046, 3);
    floorRect(k, stone, SPINE[0], SPINE[1], SPINE[2], SPINE[3], 0.042, 3);
    floorRect(k, mapLit(hawkerTile(), 0.55), FOOD[0], FOOD[1], FOOD[2], FOOD[3], 0.046, 4);
    for (const x of [SPINE[0], SPINE[1]]) k.box(glowMat(), 0xff6a3a, x, 0.05, (SPINE[2] + LOBBY[2]) / 2, 0.05, 0.02, LOBBY[2] - SPINE[2]); // copper LED lines down the spine
    lightPool(k, -47, DOOR_S, 4.4, 0x4a1010);

    // ---- lotus pendants over the lobby and down the casino spine
    lotusLamp(k, -47, CY - 2.7, DOOR_S, 2.6, TOP);
    for (let z = -640; z < LOBBY[2] - 3; z += 8) lotusLamp(k, -47, CY - 2.3, z, 1.3, TOP);
    lotusLamp(k, -39.5, CY - 2.3, -622, 1.2, TOP);
    lotusLamp(k, -56, CY - 2.3, -630, 1.2, TOP);

    // ---- the lobby: the front desk under a lit red lotus on a black glass wall
    k.at(ix0 + 0.3, 0, DOOR_S, Math.PI / 2, () => {
      k.box(vcMat(0.3, 0.4), 0x0a0606, 0, 4.55, 0.04, 9.8, 5.9, 0.08);
      k.box(glowMat(), 0xff3a4a, 0, 1.64, 0.1, 9.8, 0.05, 0.03);
      k.box(glowMat(), 0xff3a4a, 0, 7.5, 0.1, 9.8, 0.05, 0.03);
      const petal = (th: number, len: number, w: number, color: number, glow: boolean, z: number): void => {
        const g = new THREE.SphereGeometry(1, 12, 8);
        g.scale(w, len * 0.5, 0.05);
        k.add(g, glow ? glowMat() : vcMat(0.3, 0.75), color, Math.sin(th) * len * 0.5, 2.0 + Math.cos(th) * len * 0.5, z, 0, 0, -th);
      };
      for (let i = 0; i < 9; i++) petal(((i - 4) / 4) * 1.35, 4.1, 0.5, i % 2 ? 0xb87333 : 0xc9843c, false, 0.1);
      for (let i = 0; i < 7; i++) petal(((i - 3) / 3) * 1.1, 3.1, 0.46, 0xc02a34, true, 0.14);
      for (let i = 0; i < 5; i++) petal(((i - 2) / 2) * 0.7, 2.1, 0.4, 0xff6a4a, true, 0.18);
      k.add(new THREE.SphereGeometry(0.28, 12, 8), glowMat(), 0xffe0a0, 0, 2.05, 0.2);
    });
    sheet.quad(k, sLobby, ix0 + 0.5, 7.9, DOOR_S, 4.6, 0.72, Math.PI / 2);
    k.box(vcMat(0.25, 0.3), 0x16120f, ix0 + 2.15, 0.58, DOOR_S, 1.7, 1.16, 10);
    looksUsable('desk', ix0 + 4.0, DOOR_S); // the front desk, guest side (east)
    k.box(vcMat(0.3, 0.8), 0xb87333, ix0 + 2.15, 1.19, DOOR_S, 1.9, 0.06, 10.2);
    k.box(glowMat(), 0xff3a4a, ix0 + 3.02, 0.12, DOOR_S, 0.03, 0.06, 9.6);
    for (const z of [-600.2, -597, -593.8]) ppl.standing.push({ x: ix0 + 0.85, z, rot: Math.PI / 2, shirt: 0xf4f4f0, vest: 0x8a1a22 });
    ppl.standing.push({ x: ix0 + 4.1, z: -598.6, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[1] }, { x: ix0 + 4.3, z: -595.2, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[7] });
    // lounge sofas on the north side of the lobby, and plants by the door
    sofa(k, -58, -604.5, 0, 5.2, 0x7a1a24, ppl, 3);
    sofa(k, -38, -604.5, 0, 5.2, 0x7a1a24, ppl, 2);
    for (const [x, z] of [[-62.4, iz1 - 0.9], [ix1 - 0.8, iz1 - 0.9], [ix1 - 0.8, -603.6], [-62.4, -603.8]]) pottedPalm(k, x, z, 3.2, 0x2a1614);
    // the Lotus Gift Shop along the south wall
    {
      const x0 = -61;
      const x1 = -53;
      const mx = (x0 + x1) / 2;
      k.box(vcMat(0.4), 0x2a1614, mx, 0.55, iz1 - 1.1, x1 - x0, 1.1, 1.0);
      k.box(vcMat(0.3, 0.8), 0xb87333, mx, 1.12, iz1 - 1.1, x1 - x0 + 0.1, 0.05, 1.1);
      for (const y of [1.7, 2.4, 3.1]) {
        k.box(vcMat(0.6), 0x1a0e0e, mx, y, iz1 - 0.2, x1 - x0, 0.05, 0.34);
        for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.5) k.box(vcMat(0.7), [0xc02a34, 0xf4ecd8, 0xb87333, 0x1a1a1e, 0xd8a028][Math.floor(rnd() * 5)], x, y + 0.2, iz1 - 0.2, 0.3, 0.3 + rnd() * 0.1, 0.22);
      }
      k.box(vcMat(0.4, 0.5), 0x12060a, mx, 4.6, iz1 - 0.45, 4.4, 0.9, 0.08);
      sheet.quad(k, sLotus, mx, 4.6, iz1 - 0.5, 4.2, 0.74, Math.PI);
      ppl.standing.push({ x: mx, z: iz1 - 0.35, rot: Math.PI, shirt: 0xf4f4f0, vest: 0x8a1a22 });
    }

    // ---- RedTail: the social gaming bar against the west wall
    {
      const z0 = REDTAIL.z;
      const L = 5.6;
      k.box(vcMat(0.25, 0.3), 0x16120f, ix0 + 2.0, 0.57, z0, 1.8, 1.14, L);
      k.box(vcMat(0.3, 0.8), 0xb87333, ix0 + 2.0, 1.17, z0, 2.0, 0.06, L + 0.1);
      k.box(glowMat(), 0xff2a2a, ix0 + 2.92, 0.12, z0, 0.03, 0.06, L - 0.3);
      for (const y of [1.5, 2.2, 2.9]) {
        k.box(glowMat(), 0xff7a5a, ix0 + 0.12, y, z0, 0.04, 0.04, L - 0.4);
        for (let z = z0 - L / 2 + 0.4; z < z0 + L / 2 - 0.2; z += 0.36) k.cyl(vcMat(0.2, 0.1), [0x7a1a1a, 0x2a5a2a, 0xb87333, 0x1a2a5a][Math.floor(rnd() * 4)], ix0 + 0.32, y + 0.14, z, 0.05, 0.05, 0.24, 6);
      }
      k.box(vcMat(0.4, 0.5), 0x12060a, ix0 + 0.35, 4.4, z0, 0.1, 1.0, 3.8);
      sheet.quad(k, sRed, ix0 + 0.5, 4.4, z0, 3.2, 0.81, Math.PI / 2);
      for (let i = 0; i < 5; i++) {
        const z = z0 - 2.2 + i * 1.1;
        k.cyl(brass, 0x8a8a90, ix0 + 3.55, 0.3, z, 0.03, 0.03, 0.6, 5);
        k.cyl(vcMat(0.5), 0x8a1a22, ix0 + 3.55, 0.62, z, 0.2, 0.2, 0.08, 10);
        if (i % 2 === 0) ppl.seated.push({ x: ix0 + 3.55, y: 0.15, z, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[(i * 3 + 2) % GUEST_SHIRTS.length] });
      }
      for (const z of [z0 - 1.2, z0 + 1.2]) ppl.standing.push({ x: ix0 + 0.85, z, rot: Math.PI / 2, shirt: 0x16161a, vest: 0x8a1a22 });
    }

    // ---- Zouk: a black portal in the west wall, the rope and the queue
    {
      const z0 = ZOUK_Z;
      k.at(ix0 + 0.35, 0, z0, Math.PI / 2, () => {
        k.box(vcMat(0.3, 0.4), 0x050505, 0, 2.9, 0.05, 6.4, 5.8, 0.1);
        for (const s of [-1, 1]) k.box(glowMat(), 0xffffff, s * 3.1, 2.9, 0.12, 0.06, 5.6, 0.04);
        k.box(glowMat(), 0xffffff, 0, 5.74, 0.12, 6.2, 0.06, 0.04);
        k.box(vcMat(0.3, 0.5), 0x120a0e, 0, 1.6, 0.12, 3.2, 3.2, 0.06);
        k.box(glowMat(), 0x6a1a8a, 0, 1.6, 0.16, 2.8, 3.0, 0.02);
        sheet.quad(k, sZouk, 0, 4.6, 0.14, 2.8, 0.82, 0);
      });
      for (let z = z0 - 3.0; z <= z0 + 3.01; z += 1.0) k.cyl(brass, 0xc9a24a, ix0 + 3.3, 0.5, z, 0.03, 0.05, 1.0, 5);
      k.box(vcMat(0.7), 0x8a0a1a, ix0 + 3.3, 0.85, z0, 0.03, 0.04, 6.2);
      lightPool(k, ix0 + 1.8, z0, 3.4, 0x40104a);
      for (let i = 0; i < 6; i++) ppl.standing.push({ x: ix0 + 2.0 + rnd() * 0.6, z: z0 - 2.4 + i * 0.95, rot: -Math.PI / 2, shirt: [0x1a1a1a, 0xc8203a, 0xf2f2f2, 0x3a2a8a, 0xd86aa8, 0x2a9a5a][i % 6] });
      for (const z of [z0 - 3.5, z0 + 3.5]) ppl.standing.push({ x: ix0 + 1.0, z, rot: Math.PI / 2, shirt: 0x0a0a0a, vest: 0x0a0a0a });
    }
    // Crockfords high-limit sign over the salon table
    k.box(vcMat(0.4, 0.5), 0x12060a, -55.2, 5.1, -637.6, 3.4, 0.8, 0.08);
    sheet.quad(k, sCrock, -55.2, 5.1, -637.55, 3.3, 0.7, 0);
    sheet.quad(k, sCrock, -55.2, 5.1, -637.65, 3.3, 0.7, Math.PI);
    for (const x of [-56.4, -54.0]) cable(k, x, 5.5, -637.6, TOP, 0x8a5a2a);

    // ---- Famous Foods Street Eats: stalls along the west and north walls
    for (let i = 0; i < 6; i++) stall(k, sheet, stallSigns[i].r, ix0 + 0.4, -663.75 + i * 3.3, Math.PI / 2, 3.2, stallSigns[i].awning, ppl);
    for (let i = 0; i < 6; i++) stall(k, sheet, stallSigns[6 + i].r, -59.85 + i * 3.3, iz0 + 0.4, 0, 3.2, stallSigns[6 + i].awning, ppl);
    // the tea-bag mural runs along the north wall above the stalls
    k.box(mapGlow(teaMural()), 0xc8b8a0, (ix0 + ix1) / 2, 6.0, iz0 + 0.45, ix1 - ix0 - 1, 4.2, 0.06);
    // the arch over the spine
    for (const x of [-50.4, -43.6]) {
      k.box(vcMat(0.5), 0x2a1614, x, 2.6, -644.6, 0.5, 5.2, 0.5);
      k.box(vcMat(0.3, 0.8), 0xb87333, x, 5.3, -644.6, 0.62, 0.1, 0.62);
    }
    k.box(vcMat(0.4, 0.5), 0x0a0606, -47, 6.0, -644.6, 7.6, 1.5, 0.3);
    k.box(glowMat(), 0xff3a4a, -47, 5.2, -644.6, 7.4, 0.05, 0.34);
    sheet.quad(k, sFamous, -47, 6.0, -644.42, 6.6, 1.29, 0);
    sheet.quad(k, sFamous, -47, 6.0, -644.78, 6.6, 1.29, Math.PI);
    // the round center bar, a neon ring above it
    islandBar(k, BAR.x, BAR.z, BAR.r * 2, BAR.r * 2, { top: 0x16120f, front: 0x8a1a22, trim: 0xb87333, stool: 0xc02828, glow: 0xff3a4a, bartender: [0xf4f4f0, 0x8a1a22] }, ppl, 408, true);
    k.add(new THREE.TorusGeometry(2.9, 0.05, 6, 40), glowMat(), 0xff3a4a, BAR.x, CY - 1.5, BAR.z, 0, Math.PI / 2);
    for (let a = 0; a < 4; a++) cable(k, BAR.x + Math.cos(a * 1.571 + 0.785) * 2.9, CY - 1.5, BAR.z + Math.sin(a * 1.571 + 0.785) * 2.9, TOP, 0x2a1a16);
    // communal tables with diners
    for (const [tx, tz] of [[-58, -650.5], [-58, -660], [-39.8, -651.4], [-39.8, -662]]) {
      k.box(vcMat(0.6), 0x6a4a2a, tx, 0.74, tz, 4.4, 0.08, 1.2);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.6), 0x4a3220, tx, 0.43, tz + s * 1.0, 4.4, 0.06, 0.34);
        for (const lx of [-1.9, 1.9]) k.box(vcMat(0.6), 0x2a1a14, tx + lx, 0.2, tz + s * 1.0, 0.1, 0.4, 0.3);
        for (let i = 0; i < 3; i++) if (rnd() < 0.8) ppl.seated.push({ x: tx - 1.4 + i * 1.4, y: 0.12, z: tz + s * 1.05, rot: s > 0 ? Math.PI : 0, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
      }
      for (let i = 0; i < 6; i++) k.cyl(vcMat(0.5), [0xf4ecd8, 0xc02828, 0x2848a8, 0xd8a028][i % 4], tx - 1.8 + i * 0.7, 0.82, tz + (i % 2 ? 0.25 : -0.25), 0.12, 0.08, 0.1, 8);
    }
    // the Lucky Cat, made of gold coins, welcoming the casino side
    luckyCat(k, -35.8, -647.2, -1.1);
    lightPool(k, -35.8, -647.2, 3.4, 0x4a3a0a);
    // Here Kitty Kitty Vice Den: a cat door in the north wall with a neon cat head
    k.at(-36.4, 0, iz0 + 0.45, 0, () => {
      k.box(vcMat(0.7), 0x14080c, 0, 1.7, 0.05, 2.6, 3.4, 0.1);
      k.box(vcMat(0.5), 0x2a1018, 0, 1.3, 0.12, 1.5, 2.6, 0.06);
      k.add(new THREE.TorusGeometry(0.5, 0.035, 6, 24), glowMat(), 0xff40c8, 0, 2.15, 0.17);
      for (const s of [-1, 1]) {
        k.add(new THREE.ConeGeometry(0.17, 0.36, 3), glowMat(), 0xff40c8, s * 0.36, 2.72, 0.17, 0, 0, s * -0.4);
        k.box(glowMat(), 0xff9ae0, s * 0.18, 2.2, 0.18, 0.07, 0.12, 0.03);
        for (const t of [-1, 0, 1]) k.box(glowMat(), 0xff9ae0, s * 0.62, 2.0 + t * 0.07, 0.18, 0.36, 0.015, 0.02, 0, 0, s * t * 0.18);
      }
      sheet.quad(k, sKitty, 0, 3.95, 0.12, 3.2, 1.0, 0);
    });
    ppl.standing.push({ x: -34.4, z: iz0 + 2.0, rot: Math.PI, shirt: 0x0a0a0a, vest: 0x0a0a0a });
    // red lanterns hang thick over the whole hall
    for (let x = -63; x < ix1 - 0.5; x += 3.4) {
      for (let z = -665; z < FOOD[3] - 0.5; z += 3.4) {
        const lx = x + (rnd() - 0.5) * 1.6;
        const lz = z + (rnd() - 0.5) * 1.6;
        if (Math.hypot(lx - BAR.x, lz - BAR.z) < 3.1) continue;
        lantern(k, lx, CY - 1.3 - rnd() * 2.1, lz, 0.3 + rnd() * 0.1, [0xff3a24, 0xff3a24, 0xd82020, 0xffa030][Math.floor(rnd() * 4)], TOP);
      }
    }

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
