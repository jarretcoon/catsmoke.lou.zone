import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { Kit, glowMat, vcMat } from './interiorKit';
import { idlers, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { deskRow, drum, lace, ringLamps, tileSkirt, vault, vestibule, wayBoard, windows, type Vault } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { ceilRect, floorRect, gateOf, pottedPalm } from './walkinKit';
import { BOOK, CASINO, DOOR, LOBBY, TO_BOOK, TO_CASINO } from '../realMap/southPointFacts.ts';
import './southPointCatalogs';

/*
 * South Point: a crimson and purple carpet with golden damask on it, and down the middle of the floor one long vault, lit yellow from its ledges, with dark
 * louvres in its coves, pierced arches across and wrought lamps under it; blue tables in two rows with an aisle between them; columns of green stone; bars
 * under roofs of clay tiles; the book with its two walls of screens on the north side; and before it all a hall of cream stone with a compass in the floor.
 */
const NAME = 'South Point';
const CREAM = 0xf0dfba;
const STONE = 0xe9dcc0;
const WOOD = 0x5a2f1c;
const GREEN = 0x16322a;
const GOLD = 0xc99a48;
const RED = 0xb01f2c;
const TILE = 0xb8623c;
const TILE_DARK = 0x8a4028;
const LAMP = 0xffe9bf;
const BAR: BarLook = { top: 0x2a1a14, front: 0x6a3a22, trim: GOLD, stool: RED, glow: 0xffc880, bartender: [0x17181c, 0x7a1518] };

/** The middle of the vault and of the aisle. */
const MID = TO_CASINO.z;
const VAULT: Vault = { x0: CASINO.x0 + 0.6, x1: CASINO.x1 - 0.6, z: MID, half: 10.2, y: 4.72, r: 3.3, low: 0xffdf94, high: 0xc99a52, flat: 0xe6c078, beam: 0xd8a95a, louvre: 0x3a2114, bay: 6.1 };
/** The ceiling beside it. */
const SIDE_Y = 4.7;

/** Crimson into purple, golden damask in a diamond, and dotted lines from one to the next. */
const damask = (): THREE.MeshStandardMaterial =>
  carpet('south-point-floor', '#9c1a30', (ctx, S, wrap) => {
    let s = 41;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const c = ['#7d1a4c', '#5c1f5a', '#b3202f', '#8a1636', '#c02a34'][i % 5];
      const [x, y, q, a] = [r() * S, r() * S, 10 + r() * 26, r() * 3.14];
      wrap(x, y, q, (px, py) => {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(px, py, q, q * 0.42, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
    // the dotted lines of the diamond
    ctx.fillStyle = '#e2c78a';
    for (let i = 0; i < 40; i++) for (const d of [1, -1]) {
      const u = (i + 0.5) / 40;
      wrap(u * S, (d > 0 ? u : 1 - u) * S, 4, (px, py) => {
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    // a medallion: leaves that curl out of a stem, thrown over left and right and up and down
    const leaf = (len: number, wide: number, at: number, out: number, c: string): void => {
      for (const [fx, fy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        ctx.save();
        ctx.scale(fx, fy);
        ctx.translate(out, at);
        ctx.rotate(-0.55 + at * 0.004);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(len * 0.3, -wide, len * 0.8, -wide * 0.9, len, wide * 0.3);
        ctx.bezierCurveTo(len * 0.8, wide * 0.1, len * 0.4, wide * 0.7, 0, 0);
        ctx.fill();
        ctx.strokeStyle = c;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(len * 0.9, wide * 0.1, wide * 0.55, -0.6, 3.6);
        ctx.stroke();
        ctx.restore();
      }
    };
    for (const [x, y] of [[0, 0], [S / 2, S / 2]] as const) wrap(x, y, 118, (px, py) => {
      ctx.save();
      ctx.translate(px, py);
      for (const [grow, c] of [[1.06, '#6a3a24'], [1, '#d3ae63'], [0.8, '#ecdcae']] as const) {
        ctx.save();
        ctx.scale(grow, grow);
        leaf(66, 20, 8, 6, c);
        leaf(54, 17, 38, 4, c);
        leaf(38, 14, 66, 2, c);
        leaf(24, 10, 90, 0, c);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#9c1a30';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  });

const marble = (): THREE.MeshStandardMaterial =>
  carpet('south-point-stone', '#e4d6ba', (ctx, S) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const q = S / 4;
      ctx.fillStyle = ['#e9dcc2', '#dfcfae', '#e5d8bc', '#d9c6a2'][(i * 3 + j * 5) % 4];
      ctx.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3);
      ctx.strokeStyle = 'rgba(150,120,80,0.35)';
      ctx.lineWidth = 1.4;
      for (let v = 0; v < 3; v++) {
        ctx.beginPath();
        const y = j * q + ((v * 37 + i * 23) % (q - 12)) + 6;
        ctx.moveTo(i * q + 3, y);
        ctx.bezierCurveTo(i * q + q * 0.3, y + 14, i * q + q * 0.6, y - 16, (i + 1) * q - 3, y + 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a2a22';
      ctx.save();
      ctx.translate(i * q, j * q);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }
  }, 0.55);

/** The lace of the pierced arches and of the screens over the bars: iron scrolls on lit cream. */
function scrolls(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.fillStyle = '#ecc887';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#2c1a10';
  g.lineWidth = w / 26;
  for (let i = 0; i < 2; i++) for (const s of [0, 1]) {
    const [x, y] = [(i + 0.5) * (w / 2), h / 2];
    g.beginPath();
    g.arc(x, y + (s ? h * 0.22 : -h * 0.22), w * 0.13, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(x + (s ? 1 : -1) * w * 0.25, y, w * 0.2, s ? 2 : -1.1, s ? 4.3 : 1.1);
    g.stroke();
  }
  g.beginPath();
  for (const [a, c] of [[0, 0], [w, 0]] as const) {
    g.moveTo(a, c);
    g.lineTo(w - a, h);
  }
  g.stroke();
  g.lineWidth = w / 14;
  g.strokeRect(0, 0, w, h);
}

/** A horse at a run and its rider, in one colour. */
function runner(g: CanvasRenderingContext2D, x: number, y: number, q: number, ink: string): void {
  g.save();
  g.translate(x, y);
  g.scale(q, q);
  g.fillStyle = ink;
  g.strokeStyle = ink;
  g.lineCap = 'round';
  g.beginPath();
  g.ellipse(0, 0, 34, 13, -0.08, 0, Math.PI * 2);
  g.fill();
  const line = (w: number, ...p: number[]): void => {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  };
  line(13, 26, -5, 46, -26);
  line(9, 46, -26, 60, -20);
  line(4, 45, -30, 46, -38);
  line(6, 24, 6, 44, 14, 58, 6);
  line(5, 20, 8, 34, 24, 46, 28);
  line(7, -26, 4, -44, 16, -60, 12);
  line(5, -20, 8, -30, 26, -46, 32);
  line(4, -33, -6, -54, -12, -68, -4);
  // the rider, low over the neck
  line(8, 2, -14, 16, -28);
  line(4, 4, -12, 12, -2, 4, 6);
  g.beginPath();
  g.arc(22, -33, 5.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// ---------------------------------------------------------------- the hall behind the doors

export function buildSouthPointLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  roomShell(b, {
    name: 'South Point Casino Lobby', ...LOBBY, open: ['west'],
    openings: [{ side: 'east', at: DOOR.z, width: DOOR.half * 2, h: DOOR.h }],
    floor: marble(), tile: 6, wall: CREAM, base: WOOD, baseH: 1.1, trim: GOLD, ceiling: 0xe2c48a, cans: 0, lamp: 0xffe2b0, power: 18,
  });
  const f = new Fitout(b, NAME, [1024, 1024]);
  f.desk((x0 + x1) / 2, z1 - 1.9, Math.PI, 11, { body: WOOD, top: 0x1f3a30, line: 0xffd090, back: 0x8a4a2c, shirt: 0xf4f4f0, vest: 0x7a1518 }, { text: 'REGISTRATION', sub: 'HOTEL  •  ARENA GUESTS  •  THE CLUB', fg: '#ffe9bf', bg: '#4a2416', family: 'Georgia, serif' });
  f.shop(-181.6, z0 + 0.46, 0, 7, 3.7, WOOD, { text: 'THE TACK ROOM', fg: '#ffe2a8', bg: '#3a1c10', family: 'Georgia, serif' }, 'spt-gift', 'The Tack Room (South Point)', 'a very small hat, a horseshoe, jerky');
  f.food(-171.4, z0 + 0.46, 0, 6.4, 3.7, WOOD, { text: 'CORNER COFFEE', fg: '#ffe2a8', bg: '#3a1c10', family: 'Georgia, serif', sub: 'OPEN WHEN THE BINGO IS' }, 'spt-coffee', 'The Corner Coffee Cart', 'a large drip, a cinnamon roll', 0xffd9a0, [0xc98a4a, 0xe8d0a0], { shirt: 0x2a2018, vest: 0x7a1518 });
  for (const [x, z] of [[-168.2, 11486.4], [-168.2, 11497.2], [-184.6, 11499], [-176.6, 11482.8]] as const) f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 1.2, (k) => pottedPalm(k, x, z, 3.2, 0x8a4a2c));
  // the compass: its south point is the long red one
  const [cx, cz] = [-177, MID];
  const rose = f.sheet.add(500, 500, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#e4d6ba';
    g.fillRect(0, 0, w, w);
    const ring = (r: number, col: string): void => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.fill();
    };
    ring(c * 0.98, '#5a2f1c');
    ring(c * 0.92, '#e9dcc0');
    ring(c * 0.74, '#1f3a30');
    ring(c * 0.7, '#efe2c6');
    g.fillStyle = '#5a2f1c';
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      g.save();
      g.translate(c + Math.cos(a) * c * 0.83, c + Math.sin(a) * c * 0.83);
      g.rotate(a);
      g.fillRect(-(i % 6 ? 6 : 14), -1.5, i % 6 ? 12 : 28, 3);
      g.restore();
    }
    for (const [n, len, dark, light] of [[4, 0.52, '#8a6a34', '#c99a48'], [4, 0.68, '#1f3a30', '#3f6a58']] as const) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (len < 0.6 ? Math.PI / 4 : 0);
      const south = len > 0.6 && i === 1;
      for (const s of [1, -1]) {
        g.fillStyle = south ? (s > 0 ? '#8a1518' : '#c4242e') : s > 0 ? dark : light;
        g.beginPath();
        g.moveTo(c, c);
        g.lineTo(c + Math.cos(a + s * 0.42) * c * 0.17, c + Math.sin(a + s * 0.42) * c * 0.17);
        const l = south ? 0.9 : len;
        g.lineTo(c + Math.cos(a) * c * l, c + Math.sin(a) * c * l);
        g.fill();
      }
    }
    ring(c * 0.06, '#c99a48');
  });
  // what hangs beside the desk: the arena's horses
  const art = [0, 1].map((n) => f.sheet.add(250, 170, (g, w, hh) => {
    const sky = g.createLinearGradient(0, 0, 0, hh);
    sky.addColorStop(0, n ? '#f0b060' : '#e6cf9c');
    sky.addColorStop(1, n ? '#c4502c' : '#b98a52');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = n ? '#6a2a1c' : '#8a5a34';
    g.beginPath();
    g.moveTo(0, hh * 0.62);
    for (let i = 0; i <= 10; i++) g.lineTo((i * w) / 10, hh * (0.62 - ((i * 7 + n * 3) % 5) * 0.035));
    g.lineTo(w, hh);
    g.lineTo(0, hh);
    g.fill();
    runner(g, w * (n ? 0.4 : 0.55), hh * 0.68, 1, '#24140e');
    if (n) runner(g, w * 0.78, hh * 0.62, 0.7, '#3a2014');
  }));
  const casino = f.sheet.text(512, 80, 'CASINO', '#ffe9bf', '#7a1518', 'Georgia, serif');
  wayBoard(f, -181, 4.35, MID, Math.PI / 2, 4.6, ['←  RACE & SPORTS BOOK', 'TABLES  •  OYSTER COUNTER', 'HOTEL DESK  →'], h - 0.4, { wood: WOOD, fg: '#ffe2a8', bg: '#4a1c14' });
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, x1, { wall: STONE, frame: GOLD, mat: 0x5a1f22 });
    const g = new THREE.PlaneGeometry(7.6, 7.6).rotateX(-Math.PI / 2);
    const { size } = sheet;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (rose[0] + uv.getX(i) * rose[2]) / size[0], 1 - (rose[1] + (1 - uv.getY(i)) * rose[3]) / size[1]);
    k.add(g, sheet.lit(0.4), 0xffffff, cx, 0.036, cz);
    // a coffered ceiling of wood with a lit dish over the compass
    for (let i = 1; i < 6; i++) k.box(vcMat(0.6), WOOD, x0 + (i * (x1 - x0)) / 6, h - 0.16, (z0 + z1) / 2, 0.34, 0.32, z1 - z0 - 0.8);
    for (let i = 1; i < 6; i++) k.box(vcMat(0.6), WOOD, (x0 + x1) / 2, h - 0.17, z0 + (i * (z1 - z0)) / 6, x1 - x0 - 0.8, 0.3, 0.34);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) k.can(x0 + ((i + 0.5) * (x1 - x0)) / 6, h - 0.02, z0 + ((j + 0.5) * (z1 - z0)) / 6, 0.16, 0xffe6bc);
    ringLamps(k, cx, h - 1.75, cz, 1.7, 12, h - 0.3, 0x4a2f1a, LAMP);
    for (const [i, z] of [11487.2, 11496.5].entries()) {
      k.box(vcMat(0.4, 0.5), GOLD, x1 - 0.45, 2.7, z, 0.08, 1.9, 2.72);
      sheet.quad(k, art[i], x1 - 0.5, 2.7, z, 2.5, 1.7, -Math.PI / 2, 0xffffff, true);
      k.box(glowMat(), 0xffe6bc, x1 - 0.6, 3.76, z, 0.1, 0.05, 0.8);
    }
    k.box(vcMat(0.5), WOOD, x0 + 0.06, 4.95, MID, 0.16, 0.98, 6.2);
    sheet.quad(k, casino, x0 + 0.16, 4.95, MID, 5.6, 0.86, Math.PI / 2);
  });
  f.sofa(-184.9, 11486.4, Math.PI / 2, 3, 0x7a2a22, 0x2a1a12, [0.7]);
  f.sofa(-168.1, 11500.2, -Math.PI / 2, 2.4, 0x7a2a22, 0x2a1a12);
  idlers(f, [[-174.6, 11497.4, 0.2, 0x2a5ad8], [-180.2, 11484.8, 2.6, 0xe8a02a], [-179.4, 11497.7, 0.1, 0xf2f2f2]]);
  f.finish('south-point-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: DOOR.z, width: DOOR.half * 2 }, { side: 'west', at: MID, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

/** The tables: two rows along the aisle, their players toward it, and behind the dealers a second row that looks the other way. */
const AISLE = [-204.4, -210.8, -217.2, -223.6, -230, -236.4];
const BEHIND = [-207.6, -220.4, -233.2];
const BARS = { tile: { x: -248.6, z: 11474.6, w: 15, d: 4.4 }, rail: { x: -200.2, z: 11509.3, w: 13, d: 4.4 } } as const;

export function buildSouthPointCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 4);
  const iron = f.sheet.add(128, 128, scrolls);
  const T = BARS.tile;
  const R = BARS.rail;
  f.bar(T.x, T.z, T.w, T.d, BAR, 'spt-tile', 'The Tile Roof Bar (South Point)', 'a cheap lager, rye and ginger, a glass of milk', 31);
  f.bar(R.x, R.z, R.w, R.d, BAR, 'spt-rail', 'The Rail Bar (South Point)', 'a julep, a shot and a beer', 32);
  // (it looks at the pit, which is north of it)
  b.shopSpots.push({ kind: 'bar', catalog: 'spt-rail', position: new THREE.Vector3(R.x - R.w / 2 + 0.8, 0, R.z - R.d / 2 - 1.3), end: new THREE.Vector3(R.x + R.w / 2 - 0.8, 0, R.z - R.d / 2 - 1.3), radius: 1.9, label: 'The Rail Bar (South Point)', hint: 'a julep, a shot and a beer' });
  f.food(x0 + 1.06, 11483.4, Math.PI / 2, 8.6, 3.7, WOOD, { text: 'OYSTER COUNTER', fg: '#ffe2a8', bg: '#16322a', family: 'Georgia, serif', sub: 'PAN ROASTS  •  CHOWDER  •  HALF SHELL' }, 'spt-oyster', 'The Oyster Counter (South Point)', 'a pan roast, half a dozen, chowder', 0xffd9a0, [0xd8d2c4, 0xc4502c], { shirt: 0xf4f4f0, vest: 0x16322a });

  buildCasinoFloor(b, {
    id: 'southpoint',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'east', at: MID, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: TO_BOOK.x, width: TO_BOOK.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: GOLD, cove: 0xffc070, wainscot: WOOD, upperWall: CREAM, seat: RED, slotThemes: [2, 0, 7, 4, 1, 6],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.62,
      wallFixtures: [{ kind: 'cage', side: 'south', u: -233, w: 11 }, { kind: 'atm', side: 'south', u: -223.4 }],
      paths: [[x0 + 2.6, x1 - 0.6, MID - 2.4, MID + 2.4], [TO_BOOK.x - 4, TO_BOOK.x + 4, z0 + 0.6, 11482], [x0 + 2.4, x0 + 5.6, z0 + 0.6, z1 - 0.6], [-242.6, -239.6, z0 + 0.6, z1 - 0.6], [-199.4, -195.4, 11478, 11505]],
      keepOut: [[T.x - T.w / 2 - 2.6, T.x + T.w / 2 + 2.6, T.z - T.d / 2 - 2.6, T.z + T.d / 2 + 2.8], [R.x - R.w / 2 - 2.6, R.x + R.w / 2 + 2.6, R.z - R.d / 2 - 2.8, R.z + R.d / 2 + 2.6]],
    },
    carpet: ['#9c1a30', '#5c1f5a', '#d3ae63'],
    carpetMap: { map: damask().map!.clone(), metres: 5.2 },
    wall: 0xdcc394,
    ceiling: 0xb8b2c0,
    light: 0xffd9a0,
    lamp: 34,
    slots: { accent: '#ff3a3a', topper: 0xff4a30, rows: [
      { x: -190.6, z: 11479.4, count: 5, along: 'z', facing: -Math.PI / 2 },
      { x: -190.6, z: 11504.4, count: 5, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'South Point Slots',
    tables: [
      ...AISLE.flatMap((x, i) => [
        { game: i === 2 ? 'roulette' : 'blackjack', x, z: MID - 5, rot: 0, label: `South Point ${i === 2 ? 'Roulette' : 'Blackjack'}` } as const,
        { game: i === 3 ? 'roulette' : 'blackjack', x, z: MID + 5, rot: Math.PI, label: `South Point ${i === 3 ? 'Roulette' : 'Blackjack'}` } as const,
      ]),
      ...BEHIND.flatMap((x, i) => [
        { game: i === 1 ? 'craps' : 'blackjack', x, z: MID - 7.9, rot: Math.PI, label: `South Point ${i === 1 ? 'Craps' : 'Blackjack'}` } as const,
        { game: i === 1 ? 'craps' : 'blackjack', x, z: MID + 7.9, rot: 0, label: `South Point ${i === 1 ? 'Craps' : 'Blackjack'}` } as const,
      ]),
    ],
    felt: 0x1f5fc8,
    guard: { kick: [-158.6, DOOR.z] },
    pickups: [{ x: T.x + 4.6, y: 1.35, z: T.z + T.d / 2 - 0.4, amount: 5, label: 'Tile Roof Bar Pack' }],
    tourists: [
      { pts: [[-196, MID], [-240, MID + 0.8], [-240, 11505], [-240, MID - 0.8]], prop: 'yard-drink' },
      { pts: [[-214, 11472], [-214, 11480], [-197.4, 11481], [-197.4, 11503], [-197.4, 11481]], prop: 'cig' },
    ],
  });

  // the camera stays under the low ceiling beside the vault
  const [n0, s1] = [MID - VAULT.half, MID + VAULT.half];
  b.collider(x0, x1, z0, n0, SIDE_Y, SIDE_Y + 0.4);
  b.collider(x0, x1, s1, z1, SIDE_Y, SIDE_Y + 0.4);
  f.draw((k) => vault(k, VAULT));
  f.draw((k, _p, sheet) => {
    for (const x of [-196.6, -214.9, -239.3]) lace(k, sheet, iron, VAULT, x, 1.05, 0x3a2114);
    for (let i = 0; i < 6; i++) ringLamps(k, -200.6 - i * 9.2, VAULT.y + 0.55, MID, 1.25, 10, VAULT.y + VAULT.r, 0x6a4a22, LAMP);
  });
  f.draw((k) => {
    // white tiles beside it, their lamps, and beams that cross them
    for (const [a, c] of [[z0 + 0.6, n0], [s1, z1 - 0.6]] as const) {
      ceilRect(k, vcMat(0.95), x0 + 0.6, x1 - 0.6, a, c, SIDE_Y, 4, 0xd6cfd6);
      for (let x = x0 + 3; x < x1 - 1; x += 6.1) k.box(vcMat(0.8), 0xe9dcc2, x, SIDE_Y - 0.12, (a + c) / 2, 0.55, 0.26, c - a);
      for (let x = x0 + 6; x < x1 - 1; x += 3.05) for (let z = a + 1.6; z < c - 0.6; z += 3.3) k.can(x, SIDE_Y - 0.01, z, 0.13, 0xfff0d2);
    }
    // the ends of the vault: a wall with a wreath of light
    for (const [x, rot] of [[x0 + 0.62, Math.PI / 2], [x1 - 0.62, -Math.PI / 2]] as const) k.at(x, 0, MID, rot, () => {
      const g = new THREE.CircleGeometry(1, 28, 0, Math.PI);
      g.scale(VAULT.half, VAULT.r, 1);
      k.add(g, vcMat(0.8), 0xe6c078, 0, VAULT.y, 0);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        k.box(glowMat(), LAMP, Math.cos(a) * 1.15, VAULT.y + 1.55 + Math.sin(a) * 1.15, 0.05, 0.1, 0.1, 0.05);
      }
    });
    // dado and cornice round the walls
    for (const [x, z, w, rot] of [[(x0 + x1) / 2, z1 - 0.6, x1 - x0 - 1.2, Math.PI], [x0 + 0.6, (z0 + z1) / 2, z1 - z0 - 1.2, Math.PI / 2], [(x0 + TO_BOOK.x - TO_BOOK.half) / 2, z0 + 0.6, TO_BOOK.x - TO_BOOK.half - x0, 0], [(x1 + TO_BOOK.x + TO_BOOK.half) / 2, z0 + 0.6, x1 - TO_BOOK.x - TO_BOOK.half, 0]] as const) k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.6), WOOD, 0, 0.55, 0.03, w, 1.1, 0.06);
      k.box(vcMat(0.35, 0.7), GOLD, 0, 1.13, 0.05, w, 0.06, 0.1);
      k.box(vcMat(0.6), 0xe9dcc2, 0, SIDE_Y - 0.2, 0.12, w, 0.4, 0.24);
      k.box(glowMat(), 0xffd9a0, 0, SIDE_Y - 0.43, 0.2, w, 0.04, 0.06);
    });
  });
  // green columns where the vault comes down
  for (const x of [-196.6, -207.6 - 6.4, -226.8, -239.4, -254.6]) for (const z of [n0 - 0.15, s1 + 0.15]) drum(f, x, z, SIDE_Y - 0.24, 0.42, { shaft: GREEN, stone: STONE });
  // the roofs of clay tiles, on posts at the bars' corners, with the sets in their fascia
  for (const [n, B] of [T, R].entries()) {
    const [w, d] = [B.w + 1.2, B.d + 1.2];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.collider(B.x + sx * (B.w / 2 - 0.1) - 0.14, B.x + sx * (B.w / 2 - 0.1) + 0.14, B.z + sz * (B.d / 2 - 0.1) - 0.14, B.z + sz * (B.d / 2 - 0.1) + 0.14, 0, 3, true);
    f.draw((k, _p, sheet) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(vcMat(0.6), WOOD, B.x + sx * (B.w / 2 - 0.1), 1.9, B.z + sz * (B.d / 2 - 0.1), 0.26, 2.2, 0.26);
      k.box(vcMat(0.7), CREAM, B.x, 3.3, B.z, w - 0.3, 0.9, d - 0.3);
      k.box(vcMat(0.6), WOOD, B.x, 2.86, B.z, w, 0.14, d);
      k.box(glowMat(), 0xffc880, B.x, 2.78, B.z, w - 0.8, 0.02, d - 0.8);
      tileSkirt(k, B.x, B.z, w + 0.9, d + 0.9, 3.78, 1.5, 0.72, TILE, TILE_DARK);
      for (const s of [0, Math.PI]) k.at(B.x, 0, B.z, s, () => {
        const m = Math.floor((B.w - 1) / 2.6);
        for (let i = 0; i < m; i++) {
          const u = (i - (m - 1) / 2) * 2.6;
          if (i % 3 === 1) {
            sheet.quad(k, iron, u, 3.33, d / 2 - 0.14, 0.8, 0.8, 0, 0xffffff, true);
            continue;
          }
          tv(k, sheet, px[(i + n) % 4], u, 3.33, d / 2 - 0.1, 1.36, 0);
        }
      });
    });
  }
  wayBoard(f, TO_BOOK.x, 4.05, 11480.6, 0, 4.2, ['RACE & SPORTS BOOK', 'POST TIME DELI'], SIDE_Y, { wood: WOOD, fg: '#ffe2a8', bg: '#4a1c14' });
  wayBoard(f, -241, 3.9, 11504.4, 0, 3.8, ['CASHIER', 'OYSTER COUNTER'], SIDE_Y, { wood: WOOD, fg: '#ffe2a8', bg: '#4a1c14' });
  f.finish('south-point', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: MID, width: TO_CASINO.half * 2 }, { side: 'north', at: TO_BOOK.x, width: TO_BOOK.half * 2 }]));
}

// ---------------------------------------------------------------- the book

export function buildSouthPointBook(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = BOOK;
  roomShell(b, { name: 'South Point Casino • Race & Sports Book', ...BOOK, open: ['south'], floor: damask(), tile: 5.2, wall: 0xd8bf90, base: WOOD, baseH: 1.2, trim: GOLD, ceiling: 0x3a2a26, cans: 3.2, can: 0xffe2b0, lamp: 0xffdcae, power: 16 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  // two walls of screens: a race on one, a game on the other, and the odds between them
  const race = f.sheet.add(500, 210, (g, w, hh) => {
    const turf = g.createLinearGradient(0, 0, 0, hh);
    turf.addColorStop(0, '#8ec0e8');
    turf.addColorStop(0.36, '#d8e8f0');
    turf.addColorStop(0.37, '#2f7a3a');
    turf.addColorStop(0.6, '#3f9048');
    turf.addColorStop(0.61, '#b98a5a');
    turf.addColorStop(1, '#a5764a');
    g.fillStyle = turf;
    g.fillRect(0, 0, w, hh);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, hh * 0.58);
    g.lineTo(w, hh * 0.58);
    for (let x = 10; x < w; x += 36) {
      g.moveTo(x, hh * 0.58);
      g.lineTo(x, hh * 0.66);
    }
    g.stroke();
    ['#2a1a14', '#4a2a18', '#1a1a1e', '#6a4028', '#3a241a'].forEach((c, i) => runner(g, 70 + i * 88 + (i % 2) * 14, hh * (0.72 + (i % 3) * 0.045), 0.66, c));
    g.fillStyle = 'rgba(10,14,30,0.8)';
    g.fillRect(12, 10, 190, 34);
    g.fillStyle = '#ffd23a';
    g.font = 'bold 20px Arial, sans-serif';
    g.textBaseline = 'middle';
    g.fillText('RACE 6   1 1/16 MILES', 22, 28, 172);
  });
  const odds = f.sheet.add(500, 210, (g, w, hh) => {
    g.fillStyle = '#0a1226';
    g.fillRect(0, 0, w, hh);
    g.textBaseline = 'middle';
    g.font = 'bold 15px "Courier New", monospace';
    const teams = ['COYOTES', 'BIGHORNS', 'DUST DEVILS', 'JACKRABBITS', 'ROADRUNNERS', 'TORTOISES', 'STINGERS', 'MINERS', 'SAGE HENS', 'BURROS'];
    for (let i = 0; i < 10; i++) for (const c of [0, 1]) {
      const y = 34 + i * 17.6;
      const x = 14 + c * 246;
      g.fillStyle = '#6f86b8';
      g.fillText(`${301 + i + c * 50}`, x, y);
      g.fillStyle = '#f4f4f4';
      g.fillText(teams[(i + c * 3) % 10], x + 40, y, 100);
      g.fillStyle = i % 2 ? '#ffb03a' : '#5af08a';
      g.fillText(`${i % 2 ? '-' : '+'}${((i * 7 + c * 5) % 9) + 1.5}`, x + 146, y);
      g.fillStyle = '#ffd23a';
      g.fillText(`${41 + ((i * 5 + c * 3) % 14)}`, x + 196, y);
    }
    g.fillStyle = '#7a1518';
    g.fillRect(0, 0, w, 22);
    g.fillStyle = '#ffe9bf';
    g.font = 'bold 15px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('TONIGHT’S LINES', w / 2, 12);
  });
  const name = f.sheet.text(512, 80, 'RACE & SPORTS BOOK', '#ffe9bf', '#4a1c14', 'Georgia, serif');
  windows(f, x1 - 0.46, 11456, -Math.PI / 2, 12, { wood: WOOD, top: 0x1f3a30, trim: GOLD, glow: LAMP, shirt: 0xf4f4f0, vest: 0x7a1518 }, { text: 'WRITERS’ WINDOWS', sub: 'PLACE BETS  •  CASH TICKETS', fg: '#ffe9bf', bg: '#4a1c14' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 4);
  f.food(x0 + 0.46, 11456, Math.PI / 2, 9, 3.8, WOOD, { text: 'POST TIME DELI', fg: '#ffe2a8', bg: '#7a1518', family: 'Georgia, serif', sub: 'HOT DOGS  •  PASTRAMI  •  PICKLES' }, 'spt-deli', 'The Post Time Deli (South Point)', 'a two dollar dog, pastrami, a tuna melt', 0xffd9a0, [0xb8442a, 0xd8a05a], { shirt: 0xf4f4f0, vest: 0x2a2018 });
  const look = { wood: WOOD, top: 0x8a5230, cloth: 0x7a1c26, glow: 0xffd9a0 };
  for (const [j, z] of [11452.2, 11455.2, 11458.2, 11461.2].entries()) for (const [c, x] of [-220.3, -207.7].entries()) deskRow(f, x, z, 7, false, look, (i) => (i * 3 + j * 5 + c * 2) % 4 === 0);
  f.draw((k, _p, sheet) => {
    const back = z0 + 0.46;
    k.box(vcMat(0.6), 0x24160f, (x0 + x1) / 2, 3.7, back, x1 - x0 - 1, 4.7, 0.08);
    for (const [x, p] of [[-222, race], [-206, odds]] as const) {
      k.box(vcMat(0.4), 0x101014, x, 3.95, back + 0.1, 9.9, 4.2, 0.12);
      sheet.quad(k, p, x, 3.95, back + 0.17, 9.6, 4);
    }
    for (const [i, x] of [-230, -214, -198].entries()) for (const [j, y] of [5.1, 3.9, 2.7].entries()) tv(k, sheet, px[(i + j * 2) % 5], x, y, back + 0.12, 1.9, 0);
    k.box(vcMat(0.35, 0.7), GOLD, (x0 + x1) / 2, 1.42, back + 0.05, x1 - x0 - 1, 0.07, 0.08);
    // the name over the way in, seen from the floor
    k.box(vcMat(0.6), WOOD, TO_BOOK.x, 4.8, z1 - 0.1, 8, 1.1, 0.2);
    sheet.quad(k, name, TO_BOOK.x, 4.8, z1 - 0.22, 6.4, 1, Math.PI);
    floorRect(k, vcMat(0.95), TO_BOOK.x - 5.6, TO_BOOK.x + 5.6, z1 - 0.2, CASINO.z0 + 0.7, 0.034, 4, 0x4a1622);
    for (const x of [-226.3, -214, -201.7]) ringLamps(k, x, h - 1.35, 11458, 1, 8, h, 0x6a4a22, LAMP);
  });
  idlers(f, [[-201.6, 11452, Math.PI / 2, 0x2a5a8a], [-201.8, 11458.4, Math.PI / 2, 0xd83a3a], [-226.8, 11464.8, Math.PI, 0x5a6a3a]]);
  f.finish('south-point-book', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_BOOK.x, width: TO_BOOK.half * 2 }]));
}
