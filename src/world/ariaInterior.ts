import * as THREE from 'three';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot, pokerCatalog } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import type { CasinoSpec } from './casinos';
import { GUEST_SHIRTS, Kit, buildPeople, glassMat, glowMat, kitSeat, vcMat, type PeopleLists } from './interiorKit';
import { canvasTex, lazyInterior, mapLit, prng } from './themedKit';
import { SignSheet, cable, floorRect, gateOf, islandBar, lightPool, paintMarble, pottedPalm } from './walkinKit';
import './walkinCatalogs3';
import { sofaSeats } from './seats';

/*
 * ARIA, walk-in (build 6). The empty court under the crescent tower (x -104..-62, z 256..304) is the casino now:
 * - one grand door on the court side (east, z 280) onto a long bronze-and-walnut hall;
 * - the registration desk runs along the north wall under Maya Lin's Silver River, a 27 m ribbon of reclaimed
 *   silver, with the Aria Express tram sign at the east end (to Park MGM and Bellagio);
 * - the hall ends at Bardot Brasserie's striped awning; pits and slots line both sides;
 * - the south band: the Poker Room (the Ivey Room's glass cube in the corner), a High Limit salon under a
 *   skylight and the Race & Sports Book under its wall of screens.
 * ARIA is the quiet, modern one: graphite glass outside, warm walnut and bronze in, thin white lettering.
 */

export const ARIA = { CX0: -104, CX1: -62, CZ0: 256, CZ1: 304, H: 12 };
const { CX0, CX1, CZ0, CZ1, H: CH } = ARIA;
const CY = 8.0;
const ix0 = CX0 + 0.6;
const ix1 = CX1 - 0.6;
const iz0 = CZ0 + 0.6;
const iz1 = CZ1 - 0.6;
const DOOR_Z = 280;
const DOOR_W = 8;

type Rect = [number, number, number, number];
const LOBBY: Rect = [ix0, ix1, iz0, 269];
const SPINE: Rect = [ix0, ix1, 277, 283];
const SPORTS: Rect = [-80, ix1, 291, iz1];
const HIGH: Rect = [-91, -80, 291, iz1];
const POKER: Rect = [ix0, -91, 291, iz1];
const BARDOT: Rect = [ix0, ix0 + 6.5, 272, 288];
const BAR = { x: -70, z: 273.2, r: 2.2 };
const DESK = { x0: -98, x1: -70, z: 261 };

type Table = { game: 'blackjack' | 'roulette' | 'craps'; x: number; z: number; rot?: number; label: string; vipOnly?: boolean };
const TABLES: Table[] = [
  { game: 'blackjack', x: -97, z: 273.4, label: 'Aria Blackjack' },
  { game: 'roulette', x: -91, z: 273.4, label: 'Aria Roulette' },
  { game: 'craps', x: -84.5, z: 273.4, label: 'Aria Craps' },
  { game: 'blackjack', x: -97, z: 287, label: 'Aria Blackjack' },
  { game: 'blackjack', x: -91.5, z: 287, label: 'Aria Blackjack' },
  { game: 'roulette', x: -85.5, z: 287, label: 'Aria Roulette' },
  { game: 'blackjack', x: -87.5, z: 297.4, label: 'Aria High-Limit Blackjack', vipOnly: true },
  { game: 'roulette', x: -83.4, z: 297.4, label: 'Aria High-Limit Roulette', vipOnly: true },
];

// ---------------------------------------------------------------- textures
function lobbyStone(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    paintMarble(ctx, w, h, '#e6dfd2', '#b8aa90', 71, 10);
    ctx.strokeStyle = 'rgba(150,120,70,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }, true);
}
function bronzeScreen(kind: number): (ctx: CanvasRenderingContext2D, w: number, h: number) => void {
  return (ctx, w, h) => {
    ctx.fillStyle = '#0a0e14';
    ctx.fillRect(0, 0, w, h);
    if (kind === 0) {
      ctx.fillStyle = '#1f5a2c';
      ctx.fillRect(8, 14, w - 16, h - 40);
      ctx.strokeStyle = '#e8f0e0';
      ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(8 + ((w - 16) * i) / 6, 14);
        ctx.lineTo(8 + ((w - 16) * i) / 6, h - 26);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffc600';
      ctx.fillRect(0, h - 24, w, 24);
      ctx.fillStyle = '#10141c';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText('NFL  •  SUNDAY  •  14-10  Q3 8:42', 10, h - 8);
    } else if (kind === 1) {
      ctx.fillStyle = '#12306a';
      ctx.fillRect(8, 14, w - 16, h - 40);
      ctx.fillStyle = '#e8903a';
      ctx.beginPath();
      ctx.arc(w / 2, (h - 12) / 2, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f4ecd8';
      ctx.lineWidth = 2;
      ctx.strokeRect(w / 2 - 70, 24, 140, h - 66);
      ctx.fillStyle = '#ffc600';
      ctx.fillRect(0, h - 24, w, 24);
      ctx.fillStyle = '#10141c';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText('NBA  •  LIVE  •  96-92  Q4 2:10', 10, h - 8);
    } else {
      ctx.fillStyle = '#10141c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffc600';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.fillText('RACE & SPORTS BOOK', 10, 24);
      ctx.fillStyle = '#e8e8f0';
      ctx.font = '13px monospace';
      const rows = ['CHI  -3.5   O/U 44', 'KC   +3.5   -110', 'LAL  -1.5   O/U 218', 'BOS  +1.5   -110', 'SF   -6     O/U 47', 'DAL  +6     -115', 'DEL MAR  R5  7F', 'SANTA ANITA R3  6F'];
      rows.forEach((r, i) => ctx.fillText(r, 10, 48 + i * 15));
    }
  };
}

/** A bar stool; Lou can sit on it ([G]), looking toward `face` (the table or bar it is drawn at). */
function stool(k: Kit, x: number, z: number, seat: number, face: [number, number]): void {
  k.cyl(vcMat(0.3, 0.7), 0xb08a5a, x, 0.3, z, 0.03, 0.03, 0.6, 5);
  k.cyl(vcMat(0.5), seat, x, 0.62, z, 0.2, 0.2, 0.08, 10);
  kitSeat(k, 'stool', x, z, 0.66, face);
}
/** A bronze drum pendant: a glowing disc in a bronze rim on one cable. */
function drumLamp(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  cable(k, x, y + 0.2, z, cy, 0xb08a5a);
  k.cyl(vcMat(0.3, 0.8), 0xb08a5a, x, y, z, r, r, 0.22, 24);
  k.cyl(glowMat(), 0xffd8a0, x, y - 0.12, z, r * 0.86, r * 0.86, 0.04, 24);
}
function sofa(k: Kit, x: number, z: number, ry: number, len: number, upholstery: number): void {
  k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.7), upholstery, 0, 0.3, 0, len, 0.45, 0.9);
    k.box(vcMat(0.7), upholstery, 0, 0.62, -0.38, len, 0.5, 0.18);
    for (const sx of [-1, 1]) k.box(vcMat(0.7), upholstery, (sx * (len - 0.2)) / 2, 0.45, 0, 0.2, 0.55, 0.9);
    k.box(vcMat(0.3, 0.8), 0xb08a5a, 0, 0.05, 0, len - 0.2, 0.06, 0.7);
  });
}

// ---------------------------------------------------------------- build
/** The poker room's felt tables in a 2 x 2 grid (the fourth place is the Ivey Room's glass cube): drawn below, each one an F spot. */
const POKER_AT: Array<[number, number]> = [
  [-99.6, 294.2],
  [-95.4, 294.2],
  [-99.6, 298.8],
  [-95.4, 298.8],
];

export function buildAriaWalkIn(b: WorldBuilder, o: Partial<CasinoSpec> = {}): void {
  buildCasinoFloor(b, {
    id: 'aria',
    casinoName: 'Aria',
    minX: CX0,
    maxX: CX1,
    minZ: CZ0,
    maxZ: CZ1,
    height: CH,
    entrance: { side: 'east', at: DOOR_Z, width: DOOR_W },
    interior: {
      ceiling: 'tray',
      ceil: 0x7a5636,
      ceilingY: CY,
      chandeliers: false,
      bar: false,
      columns: false,
      cashier: false,
      atm: false,
      // hand-placed: the cage on the east wall between the door and the Sports Book, the ATM on the west wall by the lobby
      wallFixtures: [
        { kind: 'cage', side: 'east', u: 288.2, w: 5 },
        { kind: 'atm', side: 'west', u: 270.5 },
      ],
      sportsbook: false,
      highLimit: false,
      fill: 0.9,
      trim: 0xb08a5a,
      cove: 0xffb860,
      wainscot: 0x3a2618,
      upperWall: 0x4a3626,
      seat: 0x6a3a22,
      slotThemes: [1, 3, 0, 6, 2],
      paths: [SPINE],
      keepOut: [LOBBY, SPORTS, HIGH, POKER, BARDOT, [BAR.x - 3, BAR.x + 3, BAR.z - 3, BAR.z + 3]],
    },
    carpet: ['#2a1a12', '#8a5a2a', '#c8a050'],
    wall: 0x2a2e36,
    ceiling: 0x1c1410,
    ceilingGlow: 0x8a5a20,
    light: 0xffd8a8,
    // both sides of the wide walk in from the doors; 10 ft stay open between the players
    slots: { accent: '#ffb860', topper: 0xffb860, rows: [
        { x: -86.6, z: 277.2, count: 7, along: 'x', facing: 0 },
        { x: -77.4, z: 277.2, count: 7, along: 'x', facing: 0 },
        { x: -86.6, z: 282.8, count: 7, along: 'x', facing: Math.PI },
        { x: -77.4, z: 282.8, count: 7, along: 'x', facing: Math.PI },
      ] },
    slotLabel: 'Aria Slots',
    tables: TABLES,
    felt: 0x2a3a2a,
    guard: { kick: [-52, DOOR_Z] },
    pickups: [
      { x: -66.4, y: 1.2, z: 265.6, amount: 5, label: 'Aria Lobby Welcome Gift!' },
      { x: -98.4, y: 1.2, z: 294.8, amount: 6, label: 'Poker Room Chip Stack' },
    ],
    tourists: [
      { pts: [[-52, DOOR_Z], [-70, 280], [-84, 280], [-98, 280]], prop: 'camera' },
      { pts: [[-52, 278], [-66, 266], [-84, 265]], prop: 'bag' },
    ],
    ...o,
  });
  b.zone('Aria Lobby', LOBBY[0], LOBBY[1], LOBBY[2], LOBBY[3]);
  b.zone('Aria Casino', ix0, ix1, 269, 291);
  b.zone('Aria Poker Room', POKER[0], POKER[1], POKER[2], POKER[3]);
  b.zone('Aria High Limit Salon', HIGH[0], HIGH[1], HIGH[2], HIGH[3]);
  b.zone('Aria Race & Sports Book', SPORTS[0], SPORTS[1], SPORTS[2], SPORTS[3]);
  b.zone('Bardot Brasserie (Aria)', BARDOT[0], BARDOT[1], BARDOT[2], BARDOT[3]);

  // the court face: the Aria name over the grand door and amber wall-wash fins either side
  {
    const k = new Kit();
    const ds = new SignSheet([512, 128]);
    const sOut = ds.add(512, 100, (ctx, w, h) => {
      ctx.fillStyle = '#101216';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f4f4f6';
      ctx.font = `200 ${Math.round(h * 0.86)}px "Avenir Next", "Segoe UI Light", "Helvetica Neue", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Aria', w / 2, h * 0.52);
    });
    const fx = CX1 + 0.62;
    k.box(vcMat(0.4, 0.5), 0x101216, fx, 9.7, DOOR_Z, 0.12, 1.5, 7.4);
    ds.quad(k, sOut, fx + 0.08, 9.7, DOOR_Z, 7.0, 1.37, Math.PI / 2);
    for (const z0 of [260, 266, 272, 288, 294, 300]) k.box(glowMat(), 0xffb860, fx + 0.04, 5.0, z0 + 1, 0.06, 7.0, 0.22);
    const g = new THREE.Group();
    k.flush(g);
    b.add(g);
  }

  // colliders and shop spots
  b.collider(DESK.x0, DESK.x1, DESK.z - 0.8, DESK.z + 0.8, 0, 1.15, true);
  b.collider(BAR.x - BAR.r - 0.3, BAR.x + BAR.r + 0.3, BAR.z - BAR.r - 0.3, BAR.z + BAR.r + 0.3, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 'aria-lobby-bar', position: new THREE.Vector3(BAR.x, 0, BAR.z + BAR.r + 2.1), radius: 2.4, label: 'Lobby Bar', hint: 'an oval bar under the bronze drums' });
  b.shopSpots.push({ kind: 'store', catalog: 'aria-bardot', position: new THREE.Vector3(ix0 + 8.3, 0, 280), radius: 2.4, label: 'Bardot Brasserie', hint: 'a French brasserie off the casino floor' });
  fixtureSpot(b, { catalog: deskCatalog('Aria'), label: 'Aria Front Desk', hint: 'a map, mints, a Do Not Disturb sign', x: -97, z: DESK.z, ex: -71, ez: DESK.z, radius: 2.4 });
  POKER_AT.forEach(([x, z], i) => {
    // the Ivey Room's glass cube stands at the third place: one private game, the same buy-in (so the sign over it is not a lie)
    const ivey = i === 2;
    fixtureSpot(b, { catalog: pokerCatalog('Aria'), label: ivey ? 'The Ivey Room (private game)' : `Aria Poker Table ${i < 2 ? i + 1 : 3}`, hint: ivey ? 'a glass cube, one seat open' : 'a private game, buy in for a hand', x, z, radius: 2.4, gaming: true });
  });
  b.shopSpots.push({ kind: 'store', catalog: 'aria-sports', position: new THREE.Vector3(-71.5, 0, 289.6), radius: 2.4, label: 'Sports Book Window', hint: 'bet slips, wings and a pennant' });
  b.shopSpots.push({ kind: 'store', catalog: 'aria-gift', position: new THREE.Vector3(-65.6, 0, 266.4), radius: 2.2, label: 'Aria Gift Shop', hint: 'quiet things in graphite and bronze' });
  b.collider(-81, -80.4, 291.4, iz1 - 0.2, 0, 3, true); // the High Limit glass wall, east side
  b.collider(-91.6, -91, 291.4, iz1 - 0.2, 0, 3, true); // ... west side (the room opens onto the casino at z 291)

  // the lobby sofas and the High Limit one are seats (registered here, not in the lazy dressing below, so pruneSeats sees them; 0.52 = cushion top)
  sofaSeats(b, -90, 265.8, 0, 2.8, 0.52, [-0.7]);
  sofaSeats(b, -80, 265.8, 0, 2.8, 0.52, [0]);
  sofaSeats(b, -85.5, 302.6, Math.PI, 5.2, 0.52);

  // ---- dressing (lazy, door-gated)
  const sheet = new SignSheet([1024, 2048]);
  const lt = '"Avenir Next", "Segoe UI Light", "Helvetica Neue", Arial, sans-serif';
  const sAria = sheet.add(512, 110, (ctx, w, h) => {
    ctx.fillStyle = '#101216';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f4f6';
    ctx.font = `200 ${Math.round(h * 0.86)}px ${lt}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Aria', w / 2, h * 0.52);
  });
  const sReg = sheet.text(512, 70, 'REGISTRATION', '#f0e4cc', '#1a1410', lt, undefined, '#b08a5a');
  const sSky = sheet.text(384, 70, 'SKY SUITES', '#f0e4cc', '#1a1410', lt, undefined, '#b08a5a');
  const sTram = sheet.text(640, 120, 'ARIA EXPRESS TRAM  ▸', '#ffffff', '#12161e', 'Arial, sans-serif', 'PARK MGM  •  BELLAGIO', '#6aa8ff');
  const sRiver = sheet.text(384, 90, 'Silver River', '#e8ecf0', '#14161a', 'Georgia, serif', 'Maya Lin • reclaimed silver • 87 ft', '#8a929c');
  const sBardot = sheet.add(640, 150, (ctx, w, h) => {
    ctx.fillStyle = '#12180f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f0dca0';
    ctx.font = 'bold 76px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BARDOT', w / 2, 62);
    ctx.font = '28px Georgia, serif';
    ctx.fillText('BRASSERIE  •  MICHAEL MINA', w / 2, 118);
  });
  const sPoker = sheet.text(512, 90, 'POKER ROOM', '#f0e4cc', '#1a1410', lt, 'PRIVATE GAME TONIGHT', '#b08a5a');
  const sIvey = sheet.text(384, 70, 'THE IVEY ROOM', '#f0e4cc', '#10120e', 'Georgia, serif', undefined, '#d4af37');
  const sHigh = sheet.text(512, 90, 'HIGH LIMIT SALON', '#f0e4cc', '#1a1410', lt, 'BY INVITATION', '#b08a5a');
  const sSports = sheet.text(640, 110, 'RACE & SPORTS BOOK', '#ffc600', '#10141c', 'Arial, sans-serif', 'ARIA • LAS VEGAS', '#8a929c');
  const sBar = sheet.text(384, 80, 'LOBBY BAR', '#f0e4cc', '#1a1410', lt, undefined, '#b08a5a');
  const sWay = sheet.text(640, 100, 'BARDOT  •  JAVIER’S  •  CATCH  •  CARBONE', '#f0e4cc', '#14100c', lt, undefined, '#b08a5a');
  const sWay2 = sheet.text(512, 90, 'SPORTS BOOK  •  HIGH LIMIT', '#f0e4cc', '#14100c', lt, 'POKER ROOM: PRIVATE GAME', '#b08a5a');
  const sGift = sheet.text(384, 70, 'ARIA GIFT SHOP', '#f0e4cc', '#1a1410', lt, undefined, '#b08a5a');
  const screens = [0, 1, 2, 0, 1].map((kd) => sheet.add(256, 144, bronzeScreen(kd)));
  const gate = gateOf(CX0, CX1, CZ0, CZ1, CH, [{ side: 'east', at: DOOR_Z, width: DOOR_W }]);
  lazyInterior(b, 'interior:aria-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(313);
    const TOP = CY + 0.55;
    const brass = vcMat(0.25, 0.85);
    const wood = vcMat(0.6, 0.1);

    // ---- floors: pale stone in the lobby, bronze runners along the spine
    floorRect(k, mapLit(lobbyStone(), 0.35), LOBBY[0], LOBBY[1], LOBBY[2], LOBBY[3], 0.04, 4);
    k.box(glowMat(), 0xb08a5a, (ix0 + ix1) / 2, 0.06, 269.04, ix1 - ix0, 0.02, 0.07);
    k.box(glowMat(), 0xb08a5a, (SPORTS[0] + SPORTS[1]) / 2, 0.05, 291.04, SPORTS[1] - SPORTS[0], 0.02, 0.07);

    // ---- bronze drum pendants down the hall, a ring over the lobby bar
    for (const x of [-98, -90, -82, -74, -66]) drumLamp(k, x, CY - 1.25, 280, 1.3, TOP);
    for (const x of [-96, -86, -76]) drumLamp(k, x, CY - 1.25, 264, 1.0, TOP);
    drumLamp(k, BAR.x, CY - 1.4, BAR.z, 2.1, TOP);
    lightPool(k, BAR.x, BAR.z, 4.0, 0x5a3a18);

    // ---- registration: a long walnut desk under Maya Lin's Silver River
    const dx = (DESK.x0 + DESK.x1) / 2;
    const dw = DESK.x1 - DESK.x0;
    k.box(wood, 0x4a3020, dx, 0.55, DESK.z, dw, 1.1, 1.4);
    looksUsable('desk', dx, DESK.z + 1.8); // the registration desk: Lou stands on the guest side
    k.box(vcMat(0.25, 0.8), 0xb08a5a, dx, 1.13, DESK.z, dw + 0.1, 0.06, 1.55);
    k.box(glowMat(), 0xffb860, dx, 0.12, DESK.z + 0.72, dw - 0.4, 0.05, 0.03);
    for (let x = DESK.x0 + 1.6; x < DESK.x1 - 1; x += 3.4) {
      k.box(vcMat(0.4), 0x12141a, x, 1.55, DESK.z - 0.25, 0.7, 0.45, 0.04); // monitors
      ppl.standing.push({ x, z: DESK.z - 1.5, rot: 0, shirt: 0x14161c, vest: 0xb08a5a });
    }
    for (const gx of [-94.4, -88.2, -81.4, -75.6]) ppl.standing.push({ x: gx, z: DESK.z + 2.0, rot: Math.PI, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
    k.box(vcMat(0.7), 0x2e2218, dx + 0.5, 3.4, iz0 + 0.45, 31, 6.6, 0.1); // walnut backing, clear of the wall piers
    // the Silver River: a rippling ribbon of silver, 27 m
    {
      const pts: Array<[number, number]> = [];
      for (let x = -97; x <= -70.01; x += 0.5) pts.push([x, 4.1 + 0.9 * Math.sin((x + 97) * 0.42) + 0.45 * Math.sin((x + 97) * 0.97 + 1)]);
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, y1 - y0);
        const th = Math.atan2(y1 - y0, x1 - x0);
        k.box(vcMat(0.08, 1), 0xe4e8ee, (x0 + x1) / 2, (y0 + y1) / 2, iz0 + 0.62, len + 0.04, 0.3 + 0.12 * Math.sin(i * 0.6), 0.05, 0, 0, th);
        k.box(vcMat(0.08, 1), 0xc4cad2, (x0 + x1) / 2, (y0 + y1) / 2 - 0.6, iz0 + 0.62, len + 0.04, 0.12, 0.04, 0, 0, th);
      }
      for (let i = 0; i < 4; i++) k.box(glowMat(), 0xfff0d8, -92 + i * 7.5, 6.6, iz0 + 1.2, 0.5, 0.06, 0.5);
    }
    sheet.quad(k, sAria, -84, 7.4, iz0 + 0.52, 3.8, 0.8, 0);
    sheet.quad(k, sRiver, -72.6, 2.5, iz0 + 0.52, 2.2, 0.52, 0);
    for (const [px, pw, pr] of [[-84, 1.8, sReg], [-94.6, 1.5, sSky]] as Array<[number, number, typeof sReg]>) {
      k.box(vcMat(0.4, 0.5), 0x1a1410, px, 1.4, DESK.z + 0.5, pw + 0.1, 0.4, 0.04);
      sheet.quad(k, pr, px, 1.4, DESK.z + 0.53, pw, 0.34, 0);
    }

    // ---- lobby seating, palms, the tram sign, the gift shop
    sofa(k, -90, 265.8, 0, 2.8, 0xc8bca8);
    sofa(k, -80, 265.8, 0, 2.8, 0xc8bca8);
    ppl.seated.push({ x: -90.7, y: 0.3, z: 265.8, rot: 0, shirt: GUEST_SHIRTS[2] }, { x: -80.0, y: 0.3, z: 265.8, rot: 0, shirt: GUEST_SHIRTS[6] });
    for (const [x, z] of [[-99.6, 266], [-74.6, 266.6], [-102.2, 258.6]]) pottedPalm(k, x, z, 3.2, 0x6a4a2a);
    k.box(vcMat(0.4, 0.5), 0x12161e, ix1 - 0.62, 4.2, 266.6, 0.1, 0.9, 3.4);
    sheet.quad(k, sTram, ix1 - 0.68, 4.2, 266.6, 3.2, 0.6, -Math.PI / 2);
    k.box(wood, 0x4a3020, -65.6, 0.55, 262.6, 1.2, 1.1, 3.4); // a small gift counter
    k.box(vcMat(0.25, 0.8), 0xb08a5a, -65.6, 1.13, 262.6, 1.3, 0.05, 3.5);
    k.box(vcMat(0.4, 0.5), 0x1a1410, ix1 - 0.62, 3.0, 262.4, 0.1, 0.5, 2.6);
    sheet.quad(k, sGift, ix1 - 0.68, 3.0, 262.4, 2.4, 0.42, -Math.PI / 2);
    ppl.standing.push({ x: -64.2, z: 262.6, rot: -Math.PI / 2, shirt: 0x14161c, vest: 0xb08a5a });

    // ---- the Lobby Bar: an oval-feeling round bar under the big drum
    islandBar(k, BAR.x, BAR.z, BAR.r * 2, BAR.r * 2, { top: 0x1a1410, front: 0x6a4428, trim: 0xb08a5a, stool: 0x8a5a2a, glow: 0xffb860, bartender: [0xf4f4f0, 0x14161c] }, ppl, 314, true);
    k.box(vcMat(0.4, 0.5), 0x1a1410, BAR.x, 3.4, BAR.z + BAR.r + 0.6, 3.4, 0.5, 0.06);
    sheet.quad(k, sBar, BAR.x, 3.4, BAR.z + BAR.r + 0.64, 3.2, 0.46, 0);
    sheet.quad(k, sBar, BAR.x, 3.4, BAR.z + BAR.r + 0.56, 3.2, 0.46, Math.PI);
    for (const sx of [-1.4, 1.4]) cable(k, BAR.x + sx, 3.65, BAR.z + BAR.r + 0.6, TOP);

    // ---- the hall's far end: Bardot Brasserie under its striped awning
    {
      const x0 = ix0;
      const wx = x0 + 0.5;
      k.box(vcMat(0.6), 0x2a3a24, wx, 1.2, 280, 0.3, 2.4, 15.6); // dark green wainscot
      for (let i = 0; i < 22; i++) k.box(vcMat(0.6), i % 2 ? 0x8a1a1a : 0xe8dcc0, wx + 0.55, 4.55, 272.4 + i * 0.7 + 0.35, 1.1, 0.07, 0.7, 0, 0, -0.32); // striped awning, sloping out and down
      for (const z of [274.6, 280, 285.4]) {
        k.box(vcMat(0.4), 0x2a3a24, wx + 0.02, 2.4, z, 0.1, 2.6, 3.0);
        k.box(glowMat(), 0xffd890, wx + 0.1, 2.4, z, 0.04, 2.2, 2.6); // arched windows, warm
        k.cyl(glowMat(), 0xffd890, wx + 0.1, 3.7, z, 1.3, 1.3, 0.04, 14, 0, 0, Math.PI / 2);
      }
      k.box(vcMat(0.4, 0.5), 0x12180f, wx + 0.26, 5.6, 280, 0.1, 1.5, 6.9);
      sheet.quad(k, sBardot, wx + 0.33, 5.6, 280, 6.6, 1.44, Math.PI / 2);
      for (const [tz, i] of [[275.4, 0], [284.6, 1]] as Array<[number, number]>) {
        k.cyl(vcMat(0.4), 0x2a1a10, ix0 + 3.4, 0.7, tz, 0.5, 0.5, 0.05, 14);
        k.cyl(vcMat(0.3, 0.6), 0x2a2a2a, ix0 + 3.4, 0.35, tz, 0.04, 0.04, 0.7, 5);
        ppl.seated.push({ x: ix0 + 4.3, y: 0.15, z: tz, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[(i * 4 + 3) % GUEST_SHIRTS.length] });
        stool(k, ix0 + 4.3, tz, 0x8a1a1a, [ix0 + 3.4, tz]);
        stool(k, ix0 + 2.5, tz, 0x8a1a1a, [ix0 + 3.4, tz]);
      }
      for (const z of [277.2, 282.8]) ppl.standing.push({ x: ix0 + 1.6, z, rot: Math.PI / 2, shirt: 0xf4f4f0, vest: 0x14161c });
    }
    // wayfinding over the spine
    k.box(vcMat(0.4, 0.5), 0x14100c, ix0 + 0.5, 6.3, 280, 0.1, 0.8, 7.0);
    sheet.quad(k, sWay, ix0 + 0.56, 6.3, 280, 6.8, 0.72, Math.PI / 2);
    k.box(vcMat(0.4, 0.5), 0x14100c, -80.6, 6.6, 291.2, 5.4, 0.8, 0.08);
    sheet.quad(k, sWay2, -80.6, 6.6, 291.25, 5.2, 0.74, 0);
    sheet.quad(k, sWay2, -80.6, 6.6, 291.15, 5.2, 0.74, Math.PI);
    for (const sx of [-2.4, 2.4]) cable(k, -80.6 + sx, 7.0, 291.2, TOP);

    // ---- the south band: Poker Room, High Limit salon, Race & Sports Book
    {
      // poker: felt tables in a grid, the Ivey Room's glass cube in the corner
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const px = POKER_AT[r * 2 + c][0];
          const pz = POKER_AT[r * 2 + c][1];
          if (r === 1 && c === 0) continue; // the Ivey Room's cube is there
          k.cyl(vcMat(0.7), 0x2a3a2a, px, 0.78, pz, 1.15, 1.15, 0.12, 18);
          k.cyl(vcMat(0.3, 0.8), 0x4a3020, px, 0.78, pz, 1.25, 1.25, 0.1, 18);
          k.cyl(vcMat(0.5), 0x2a2a2a, px, 0.38, pz, 0.14, 0.14, 0.76, 6);
          for (let i = 0; i < 6; i++) {
            if (rnd() < 0.3) continue;
            const a = (i / 6) * Math.PI * 2 + 0.3;
            const sx = px + Math.cos(a) * 1.55;
            const sz = pz + Math.sin(a) * 1.55;
            stool(k, sx, sz, 0x3a2a1e, [px, pz]);
            ppl.seated.push({ x: sx, y: 0.15, z: sz, rot: Math.atan2(px - sx, pz - sz), shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
          }
        }
      }
      k.box(glassMat(), 0xffffff, -100.6, 1.6, 297.8, 5.6, 3.2, 0.06);
      k.box(glassMat(), 0xffffff, -97.8, 1.6, 300.6, 0.06, 3.2, 5.6);
      k.box(vcMat(0.3, 0.8), 0xb08a5a, -100.6, 3.23, 297.8, 5.7, 0.06, 0.12);
      k.box(vcMat(0.3, 0.8), 0xb08a5a, -97.8, 3.23, 300.6, 0.12, 0.06, 5.7);
      k.cyl(vcMat(0.7), 0x2a3a2a, -101.2, 0.78, 300.6, 1.15, 1.15, 0.12, 18);
      k.cyl(vcMat(0.3, 0.8), 0x4a3020, -101.2, 0.78, 300.6, 1.25, 1.25, 0.1, 18);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        stool(k, -101.2 + Math.cos(a) * 1.5, 300.6 + Math.sin(a) * 1.5, 0x3a2a1e, [-101.2, 300.6]);
        if (i % 2 === 0) ppl.seated.push({ x: -101.2 + Math.cos(a) * 1.5, y: 0.15, z: 300.6 + Math.sin(a) * 1.5, rot: Math.atan2(-Math.cos(a), -Math.sin(a)), shirt: GUEST_SHIRTS[(i * 3 + 1) % GUEST_SHIRTS.length] });
      }
      k.box(vcMat(0.4, 0.5), 0x10120e, -100.6, 3.55, 297.8, 2.6, 0.5, 0.08);
      sheet.quad(k, sIvey, -100.6, 3.55, 297.74, 2.4, 0.44, Math.PI);
      k.box(vcMat(0.4, 0.5), 0x14100c, -95.2, 5.4, 291.2, 4.4, 0.8, 0.08);
      sheet.quad(k, sPoker, -95.2, 5.4, 291.25, 4.2, 0.76, 0);
      sheet.quad(k, sPoker, -95.2, 5.4, 291.15, 4.2, 0.76, Math.PI);
      for (const sx of [-1.8, 1.8]) cable(k, -95.2 + sx, 5.8, 291.2, TOP);

      // high limit: glass walls (the glass is just its frame), a skylight over the salon, plush seating
      for (const x of [-91, -80]) k.box(vcMat(0.3, 0.8), 0xb08a5a, x, 1.5, 291.2, 0.1, 3.0, 0.1);
      k.box(vcMat(0.3, 0.8), 0xb08a5a, -85.5, 3.0, 291.2, 11, 0.1, 0.1);
      k.box(glowMat(), 0xfff6dc, -85.5, CY + 0.42, 297.4, 9, 0.06, 9); // skylight
      k.box(vcMat(0.7), 0x2a2018, -85.5, 3.45, 291.2, 4.8, 0.7, 0.06);
      sheet.quad(k, sHigh, -85.5, 3.45, 291.25, 4.6, 0.66, 0);
      sheet.quad(k, sHigh, -85.5, 3.45, 291.15, 4.6, 0.66, Math.PI);
      for (const [x, z] of [[-90.2, 301.8], [-80.8, 301.8]]) pottedPalm(k, x, z, 2.6, 0x6a4a2a);
      ppl.standing.push({ x: -85.5, z: 292.4, rot: Math.PI, shirt: 0x14161c, vest: 0xb08a5a });
      sofa(k, -85.5, 302.6, Math.PI, 5.2, 0x3a2a1e);

      // sports book: a wall of screens on the south wall, rows of recliners, the betting window
      k.box(vcMat(0.7), 0x14161c, -71.2, 4.7, iz1 - 0.5, 17.2, 4.4, 0.1); // the screen wall, clear of the piers
      screens.forEach((sr, i) => {
        const sx = -78.2 + i * 3.35;
        k.box(vcMat(0.4), 0x0a0a0c, sx, 4.4, iz1 - 0.58, 3.2, 1.9, 0.06);
        sheet.quad(k, sr, sx, 4.4, iz1 - 0.63, 3.0, 1.7, Math.PI);
      });
      sheet.quad(k, sSports, -71.2, 6.3, iz1 - 0.58, 5.2, 0.86, Math.PI);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
          const sx = -77.4 + c * 2.1;
          const sz = 296 + r * 2.1;
          k.box(vcMat(0.7), 0x3a2a1e, sx, 0.32, sz, 0.8, 0.5, 0.8);
          k.box(vcMat(0.7), 0x3a2a1e, sx, 0.75, sz - 0.36, 0.8, 0.6, 0.12);
          if (rnd() < 0.55) ppl.seated.push({ x: sx, y: 0.3, z: sz, rot: Math.PI, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
        }
      }
      k.box(wood, 0x4a3020, -71.5, 0.55, 291.7, 6.4, 1.1, 0.9);
      k.box(vcMat(0.25, 0.8), 0xb08a5a, -71.5, 1.13, 291.7, 6.5, 0.05, 1.0);
      ppl.standing.push({ x: -73.5, z: 290.4, rot: 0, shirt: GUEST_SHIRTS[4] }, { x: -69.8, z: 290.4, rot: 0, shirt: GUEST_SHIRTS[9] });
    }
    void brass;

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
