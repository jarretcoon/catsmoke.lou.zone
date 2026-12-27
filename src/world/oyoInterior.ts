import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { diningTable as table } from './diningKit';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { bottles, lining, pendant, planks, screen, troffers } from './roadsideInterior';
import { ceilRect, floorRect, gateOf, pottedPalm } from './walkinKit';
import { CASINO, DOOR, LOBBY, STEAK, STEAK_DOOR, TAJ, TAJ_DOOR, TO_CASINO, TO_STEAK } from '../realMap/oyoFacts.ts';
import './smallCasinoCatalogs';

/*
 * The OYO Las Vegas inside, from pictures of its rooms: a rust-red carpet with thin gold loops, a low ceiling of white boards with a tray of dark wood in
 * it, yellow light round the tray, lamps with flags of amber glass; Steak 'n Shake open to the floor under its big lettered band, red chairs at a black
 * counter; the lobby behind the drive with the desk and the shop; and the Indian kitchen in the glass pavilion out front. World metres
 * (realMap/oyoFacts.ts).
 */
const RED = 0xc4201b;
const INK = 0x16171a;
const WOOD = 0x3a2016;
const AMBER = 0xff9a3a;
const CY = 5.3;
const BAR: BarLook = { top: 0x1a1412, front: 0x5a2a1a, trim: 0xb0b4b8, stool: 0x22262e, glow: 0xffc060, bartender: [0x17181c, 0x7a1518] };

const loops = (): THREE.MeshStandardMaterial =>
  carpet('oyo-loops', '#5c1712', (ctx, S, wrap) => {
    const patch = ['rgba(150,52,20,0.55)', 'rgba(92,20,30,0.6)', 'rgba(176,70,24,0.4)', 'rgba(60,14,18,0.6)'];
    for (let i = 0; i < 16; i++) wrap((i * 197) % S, (i * 131) % S, 120, (x, y) => {
      ctx.fillStyle = patch[i % 4];
      ctx.beginPath();
      ctx.ellipse(x, y, 62 + ((i * 13) % 5) * 9, 34 + ((i * 7) % 4) * 8, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    });
    for (let i = 0; i < 26; i++) wrap((i * 211 + 40) % S, (i * 157 + 90) % S, 80, (x, y) => {
      ctx.strokeStyle = i % 3 ? 'rgba(214,158,70,0.75)' : 'rgba(232,120,50,0.7)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(x, y, 20 + ((i * 17) % 6) * 8, 14 + ((i * 11) % 5) * 7, i * 1.1, 0, Math.PI * 2);
      ctx.stroke();
    });
  });
const whiteBoards = (): THREE.MeshStandardMaterial => {
  const m = planks('oyo-boards', '#a8a6ac', ['#efeef2', '#e6e5ea', '#f4f3f6', '#e9e8ee']);
  // (nothing on the floor lights a ceiling: it has a little of its own)
  m.emissiveMap = m.map;
  m.emissive.set(0xb8b4bc);
  m.emissiveIntensity = 0.45;
  return m;
};
const terrazzo = (): THREE.MeshStandardMaterial =>
  carpet('oyo-terrazzo', '#c9ccd2', (ctx, S) => {
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = ['#8f949c', '#eef0f3', '#6e737b', '#b4b9c1', '#d8b0a4'][i % 5];
      const r = 1.5 + ((i * 7) % 5);
      ctx.fillRect((i * 263) % S, (i * 179) % S, r, r);
    }
  });

/** A lamp of three white cups with flags of amber glass hung round them. */
function flags(k: Kit, x: number, z: number, top: number): void {
  k.box(vcMat(0.4), 0x2a2622, x, top - 0.03, z, 0.7, 0.05, 0.7);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    const [lx, lz, y] = [x + Math.cos(a) * 0.2, z + Math.sin(a) * 0.2, top - 1.15 - i * 0.1];
    k.cyl(vcMat(0.6), 0x2a2620, lx, (y + top) / 2, lz, 0.008, 0.008, top - y, 4);
    k.cyl(glowMat(), 0xfff4e0, lx, y - 0.14, lz, 0.05, 0.09, 0.28, 10);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    const [lx, lz, y] = [x + Math.cos(a) * 0.52, z + Math.sin(a) * 0.52, top - 0.8 - ((i * 5) % 4) * 0.14];
    k.cyl(vcMat(0.6), 0x2a2620, lx, (y + 0.25 + top) / 2, lz, 0.006, 0.006, top - y - 0.25, 4);
    k.box(glowMat(), [AMBER, 0xf0782a, 0xffb050][i % 3], lx, y, lz, 0.26, 0.5, 0.02, a + 0.6, 0.12, i % 2 ? 0.16 : -0.14);
  }
}

// ---------------------------------------------------------------- the ways in

export function buildOyoDoors(b: WorldBuilder): void {
  lining(b, DOOR, LOBBY.z0 + 0.4 - DOOR.z, WOOD, 0xb9a58c);
  lining(b, STEAK_DOOR, STEAK.z0 + 0.4 - STEAK_DOOR.z, INK, 0xc9ccd2);
  lining(b, TAJ_DOOR, TAJ_DOOR.x - (TAJ.x1 - 0.4), WOOD, 0x8a5a3a);
}

// ---------------------------------------------------------------- the lobby

export const OYO_LOBBY_LOOK = { floor: (): THREE.MeshStandardMaterial => planks('oyo-tile', '#8a7a68', ['#c9b79e', '#bfae96', '#d2c1a8', '#c4b39a']), wall: 0xe9e4da, ceiling: 0xf0eee8, lamp: 0xffe6c4 };

export function buildOyoLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  const f = new Fitout(b, 'OYO Las Vegas', [1024, 512]);
  // (the casino's own wall ends short of the lobby's corner)
  f.desk(x0 + 2, 1622, Math.PI / 2, 9, { body: 0x2a2d34, top: 0xe9e4da, line: 0xff4a3a, back: RED, shirt: 0xf4f0e8, vest: 0xc4201b }, { text: 'OYO', sub: 'CHECK IN  •  CHECK OUT  •  SAME BOTH WAYS', fg: '#ffffff', bg: '#c4201b', family: '"Arial Black", Impact, sans-serif' });
  f.shop(x1 - 0.42, 1623, -Math.PI / 2, 8, 3.8, 0x2a2d34, { text: 'GIFT SHOP', fg: '#ffffff', bg: '#c4201b', sub: 'SUNSCREEN  •  SOCKS  •  OLD OWLS' }, 'oyo-shop', 'OYO Gift Shop', 'a magnet, cold water, an owl nobody wanted');
  for (const [x, z, c] of [[439.6, 1618.6, 0x2a4a7a], [439.6, 1626, 0xc87a1c]] as const) {
    f.sofa(x - 1.7, z, Math.PI / 2, 2.4, c, 0x2a2620, c === 0x2a4a7a ? [0.4] : []);
    f.sofa(x + 1.7, z, -Math.PI / 2, 2.4, 0x3a3d44, 0x2a2620);
    f.lowTable(x, z, 0x3a2016, 0x8a8f94);
  }
  for (const [x, z] of [[434, 1614.4], [462, 1614.4], [434, 1629.4], [457.4, 1629.4]] as const) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, (k) => pottedPalm(k, x, z, 2.5, 0x2a2d34));
  const way = f.sheet.text(700, 96, 'CASINO', '#ffe2a8', '#3a1410', '"Arial Black", Impact, sans-serif', 'BAR  •  STEAK ’N SHAKE  •  TABLES');
  const out = f.sheet.text(512, 80, 'TAJ PALACE', '#ffffff', '#7a2a14', 'Georgia, serif', 'OUT THE DOOR, ACROSS THE DRIVE');
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.5), WOOD, TO_CASINO.x, h - 0.5, z1 - 0.66, 11, 0.95, 0.1);
    sheet.quad(k, way, TO_CASINO.x, h - 0.5, z1 - 0.72, 6.2, 0.85, Math.PI);
    sheet.quad(k, out, 456.4, 2.9, z0 + 0.43, 3.6, 0.56, 0);
    floorRect(k, loops(), TO_CASINO.x - TO_CASINO.half + 0.3, TO_CASINO.x + TO_CASINO.half - 0.3, z1 - 4.4, z1, 0.036, 5);
    floorRect(k, loops(), 437, 442.4, 1616.2, 1628.4, 0.036, 5);
    // a tray of dark wood with yellow light round it, two lamps of flags
    k.box(vcMat(0.6), WOOD, 447.8, h - 0.04, 1621.4, 6, 0.05, 13);
    for (const s of [-1, 1]) {
      k.box(glowMat(), 0xffc860, 447.8 + s * 3.06, h - 0.07, 1621.4, 0.09, 0.06, 13.2);
      k.box(glowMat(), 0xffc860, 447.8, h - 0.07, 1621.4 + s * 6.56, 6.2, 0.06, 0.09);
    }
    flags(k, 445.6, 1618, h - 0.07); // (beside the way in, so that nothing hangs before the word over it)
    flags(k, 450, 1624.8, h - 0.07);
    // pictures of the building's four names
    for (const [i, c] of [0x4a6a8a, 0x8a3a5a, 0xd8742c, RED].entries()) {
      k.box(vcMat(0.5), INK, 452.4 + i * 1.7, 1.9, z0 + 0.43, 1.2, 0.9, 0.05);
      k.box(vcMat(0.6), c, 452.4 + i * 1.7, 1.9, z0 + 0.465, 1.06, 0.76, 0.02);
      k.box(vcMat(0.6), 0xf4efe6, 452.4 + i * 1.7, 1.78, z0 + 0.48, 0.5, 0.42, 0.02);
    }
  });
  f.finish('oyo-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: DOOR.x, width: DOOR.half * 2 }, { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the casino floor

export function buildOyoCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, 'OYO Las Vegas', [1024, 1024]);
  const [bx, bz] = [466, 1640.4];
  f.bar(bx, bz, 11, 3.2, BAR, 'oyo-bar', 'The Casino Bar (OYO)', 'a tall draft, six wings out of habit', 41);
  const band = f.sheet.add(1000, 150, (ctx, w, hh) => {
    ctx.fillStyle = '#17181b';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 92px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STEAK ’N SHAKE', w / 2, 52, w * 0.9);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(190,196,204,0.9)';
    for (let x = 6; x < w; x += 9) for (let y = 12; y < 96; y += 9) ctx.fillRect(x, y, 2, 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#dfe6ec';
    ctx.fillRect(0, 106, w, 44);
    ctx.fillStyle = '#3a4048';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText('STEAKBURGERS   FRIES   MILKSHAKES   STEAKBURGERS   FRIES', w / 2, 129, w * 0.96);
  });
  buildCasinoFloor(b, {
    id: 'oyo',
    casinoName: 'OYO Las Vegas',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: TO_STEAK.x, width: TO_STEAK.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      ceil: 0xd8d4d8,
      trim: 0xb0b4b8,
      cove: 0xffc860,
      wainscot: WOOD,
      upperWall: 0x6a3a28,
      seat: 0x20242c,
      slotThemes: [0, 5, 2, 6, 1],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.85,
      wallFixtures: [
        { kind: 'sportsbook', side: 'west', u: 1640, w: 11 },
        { kind: 'cage', side: 'south', u: 480, w: 9 },
        { kind: 'atm', side: 'south', u: 488.4 },
      ],
      paths: [[445.2, 450.4, z0 + 1, z1 - 0.8], [477, 481.8, z0 + 1, z1 - 0.8], [x0 + 0.8, x1 - 0.8, 1648.6, 1651.6]],
      keepOut: [[bx - 7.4, bx + 7.4, bz - 4, bz + 5.4], [451.6, 476, 1652.4, 1665], [472, 487, z0, 1635], [x0, 443.6, 1633, 1647.4]],
    },
    carpet: ['#5c1712', '#c8842c', '#8a3a1c'],
    wall: 0x5a3226,
    ceiling: 0xd8d4d8,
    light: 0xffd8a8,
    slots: { accent: '#ff5a3c', topper: RED, rows: [
      { x: 483.4, z: 1641, count: 8, along: 'x', facing: Math.PI },
      { x: 483.4, z: 1642.1, count: 8, along: 'x', facing: 0 },
    ] },
    slotLabel: 'OYO Slots',
    tables: [
      { game: 'blackjack', x: 454.6, z: 1655.4, label: 'OYO Blackjack' },
      { game: 'blackjack', x: 460.4, z: 1655.4, label: 'OYO Blackjack' },
      { game: 'roulette', x: 466.6, z: 1655.4, label: 'OYO Roulette' },
      { game: 'craps', x: 472.8, z: 1655.6, label: 'OYO Craps' },
      { game: 'blackjack', x: 454.6, z: 1661.4, label: 'OYO Blackjack' },
      { game: 'roulette', x: 460.4, z: 1661.4, label: 'OYO Roulette' },
      { game: 'blackjack', x: 466.6, z: 1661.4, label: 'OYO Blackjack' },
    ],
    felt: 0x1c3a5a,
    guard: { kick: [DOOR.x, DOOR.z - 2] },
    pickups: [{ x: bx + 4.4, y: 1.3, z: bz + 1.3, amount: 5, label: 'Casino Bar Pack' }],
    tourists: [
      { pts: [[447.8, 1666], [447.8, 1650], [488, 1650], [447.8, 1650]], prop: 'yard-drink' },
      { pts: [[446.4, 1633], [446.4, 1667]], prop: 'cig' },
      { pts: [[479.4, 1633.6], [479.4, 1665]], prop: 'bag' },
    ],
  });
  f.draw((k, _p, sheet) => {
    floorRect(k, loops(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 5);
    ceilRect(k, whiteBoards(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, CY - 0.14, 4);
    // trays of dark wood in it, each with a line of yellow light round it and its lamps of flags
    for (const [cx, cz, w, d] of [[463.6, 1658.4, 23, 9.6], [447.8, 1642, 4.6, 15], [bx, bz, 13, 5], [485, 1658.4, 9, 9.6]] as const) {
      k.box(vcMat(0.6), WOOD, cx, CY - 0.18, cz, w, 0.05, d);
      for (const s of [-1, 1]) {
        k.box(glowMat(), 0xffc860, cx + s * (w / 2 + 0.05), CY - 0.2, cz, 0.1, 0.07, d + 0.2);
        k.box(glowMat(), 0xffc860, cx, CY - 0.2, cz + s * (d / 2 + 0.05), w + 0.2, 0.07, 0.1);
      }
      const n = Math.max(1, Math.round(w / 6));
      for (let i = 0; i < n; i++) if (cz !== bz) flags(k, cx - w / 2 + ((i + 0.5) * w) / n, cz, CY - 0.2);
    }
    troffers(k, x0 + 3, x1 - 3, 1666, 1668, CY - 0.16, 6, 0xffe9c8, 0.5, 0.5);
    for (let x = 453; x < 492; x += 4.6) for (const z of [1634.4, 1650]) k.cyl(glowMat(), 0xfff0d8, x, CY - 0.16, z, 0.16, 0.16, 0.03, 12);
    // Steak 'n Shake's lettered band over its opening
    const face = z0 + 0.62;
    k.box(vcMat(0.5), INK, TO_STEAK.x, 4.36, face + 0.2, 13, 1.7, 0.4);
    sheet.quad(k, band, TO_STEAK.x, 4.32, face + 0.42, 12.2, 1.62, 0);
    for (const s of [-1, 1]) k.box(vcMat(0.5), RED, TO_STEAK.x + s * (TO_STEAK.half + 0.45), 1.76, face + 0.2, 0.9, 3.5, 0.44);
    // screens round the head of the bar
    for (const s of [-1, 0, 1]) {
      screen(k, bx + s * 3.4, 3.4, bz + 1.0, 1.5, 0, s + 3);
      screen(k, bx + s * 3.4, 3.4, bz - 1.0, 1.5, Math.PI, s + 5);
    }
    k.box(vcMat(0.5), WOOD, bx, 4.0, bz, 10.4, 0.3, 2.2);
    for (const s of [-4.8, 4.8]) for (const t of [-0.9, 0.9]) k.box(vcMat(0.4, 0.6), 0xb0b4b8, bx + s, (4 + CY) / 2, bz + t, 0.05, CY - 4, 0.05);
  });
  f.finish('oyo', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'north', at: TO_STEAK.x, width: TO_STEAK.half * 2 }]));
}

// ---------------------------------------------------------------- Steak 'n Shake

export const OYO_STEAK_LOOK = { floor: terrazzo, wall: 0xf0eee8, ceiling: 0x24262a, lamp: 0xffe6c4 };

export function buildOyoSteak(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = STEAK;
  const f = new Fitout(b, 'OYO Las Vegas', [1024, 512]);
  // the black counter with its red chairs, its cooks behind it
  f.bar(485.4, 1623.4, 11, 2.6, { top: 0x101114, front: 0x1a1b1e, trim: 0xd8dade, stool: RED, glow: 0xfff0e0, bartender: [0xf4f0e8, 0x16171a] }, 'oyo-steak', 'Steak ’n Shake', 'a steakburger, a shake, a chair that spins', 7);
  let i = 0;
  for (const x of [467.6, 471.4, 475.6]) for (const z of [1624.4, 1628.2]) table(f, x, z, 0xe9e6e0, i % 2 ? RED : INK, i++ % 3 === 0);
  const menu = f.sheet.add(640, 128, (ctx, w, hh) => {
    ctx.fillStyle = '#101114';
    ctx.fillRect(0, 0, w, hh);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [q, s] of ['STEAKBURGERS', 'FRIES', 'SHAKES'].entries()) {
      ctx.fillStyle = '#f4efe6';
      ctx.fillRect(12 + q * 210, 12, 196, hh - 24);
      ctx.fillStyle = '#c4201b';
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillText(s, 110 + q * 210, 34, 180);
      ctx.fillStyle = '#2a2a2a';
      for (let j = 0; j < 4; j++) ctx.fillRect(36 + q * 210, 54 + j * 14, 148 - ((j * 29) % 50), 4);
    }
  });
  const icons = f.sheet.add(256, 128, (ctx) => {
    ctx.fillStyle = '#c4201b';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(64, 60, 36, Math.PI, 0);
    ctx.closePath();
    ctx.moveTo(28, 74);
    ctx.lineTo(100, 74);
    ctx.moveTo(28, 88);
    ctx.lineTo(100, 88);
    ctx.moveTo(166, 46);
    ctx.lineTo(176, 104);
    ctx.lineTo(208, 104);
    ctx.lineTo(218, 46);
    ctx.closePath();
    ctx.moveTo(170, 40);
    ctx.arc(192, 42, 22, Math.PI, 0);
    ctx.stroke();
  });
  f.draw((k, _p, sheet) => {
    // the kitchen's wall: white tile, the menu in lights, a hood
    k.box(vcMat(0.3), 0xf7f7f5, 485.4, 1.6, z0 + 0.5, 14, 3.2, 0.16);
    for (let x = 479; x < 492; x += 0.5) k.box(vcMat(0.3), 0xdadad6, x, 1.6, z0 + 0.585, 0.02, 3.2, 0.01);
    k.box(vcMat(0.3, 0.7), 0xc8ccd0, 485.4, 2.5, z0 + 0.95, 6, 0.5, 0.8);
    k.box(vcMat(0.3, 0.7), 0x9aa0a4, 485.4, 0.46, z0 + 0.86, 9, 0.92, 0.6);
    for (let q = 0; q < 7; q++) k.box(glowMat(), 0xff6a2a, 482.4 + q, 0.94, z0 + 0.86, 0.5, 0.02, 0.36);
    k.box(vcMat(0.5), INK, 485.4, 3.9, z0 + 0.62, 9.4, 1.5, 0.16);
    sheet.quad(k, menu, 485.4, 3.9, z0 + 0.71, 7.2, 1.44, 0);
    // red pillars with the burger and the shake in white neon
    for (const x of [478.4, 492]) {
      k.box(vcMat(0.4), RED, x, h / 2, 1622.2, 1.1, h, 1.1);
      sheet.quad(k, icons, x, 2.2, 1622.76, 1.06, 0.53, 0);
    }
    // the long west wall: photographs in black and white between red strips
    for (let z = 1621; z < 1630; z += 2.4) {
      k.box(vcMat(0.6), INK, x0 + 0.44, 2, z, 0.06, 1.5, 2);
      k.box(vcMat(0.6), [0xb4b8bc, 0x8a8f94, 0xd0d4d8][Math.round(z) % 3], x0 + 0.48, 2, z, 0.02, 1.34, 1.84);
      k.box(vcMat(0.6), 0x5a5f64, x0 + 0.5, 1.7, z - 0.3, 0.02, 0.6, 0.7);
      k.box(vcMat(0.5), RED, x0 + 0.44, h / 2, z + 1.2, 0.06, h, 0.24);
    }
    for (const [x, z] of [[467.6, 1624.4], [471.4, 1624.4], [475.6, 1624.4], [467.6, 1628.2], [471.4, 1628.2], [475.6, 1628.2]] as const) pendant(k, x, 2.7, z, h, 0.2, 0xffedd0, 0xf4efe6);
    for (let x = 481; x < 491; x += 1.9) k.cyl(glowMat(), 0xfff4e0, x, 3.1, 1624.8, 0.07, 0.07, 0.5, 10);
    // the bare ceiling's pipes
    for (let q = 0; q < 6; q++) k.cyl(vcMat(0.4, 0.5), q % 2 ? 0x5a5f64 : 0x34373c, (x0 + x1) / 2, h - 0.25, z0 + 1.6 + q * 1.8, 0.09 + (q % 3) * 0.05, 0.09 + (q % 3) * 0.05, x1 - x0 - 1, 8, 0, 0, Math.PI / 2);
    screen(k, 478.4, 3.4, 1622.8, 1.1, 0, 1);
    screen(k, 492, 3.4, 1622.8, 1.1, 0, 2);
  });
  // (the pillars are solid too)
  for (const x of [478.4, 492]) f.solid(x - 0.55, x + 0.55, 1621.65, 1622.75, h);
  f.finish('oyo-steak', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_STEAK.x, width: TO_STEAK.half * 2 }, { side: 'north', at: STEAK_DOOR.x, width: STEAK_DOOR.half * 2 }]));
}

// ---------------------------------------------------------------- the Indian kitchen

export const OYO_TAJ_LOOK = { floor: (): THREE.MeshStandardMaterial => planks('oyo-taj-floor', '#3a2014', ['#7a4a2c', '#6c4026', '#875434', '#734628']), wall: 0xc8622a, ceiling: 0x3a2016, lamp: 0xffb870 };

export function buildOyoTaj(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = TAJ;
  const f = new Fitout(b, 'Taj Palace', [1024, 512]);
  const mid = (z0 + z1) / 2;
  f.food(x0 + 0.42, mid, Math.PI / 2, 5.6, 3.7, 0x7a2a14, { text: 'taj palace', fg: '#ffffff', bg: '#7a2a14', family: 'Georgia, serif', sub: 'INDIAN KITCHEN & BAR' }, 'oyo-taj', 'Taj Palace', 'butter chicken, warm naan, a mango lassi', 0xffc890, [0xd8742c, 0xe8b04a], { shirt: 0xf4efe6, vest: 0x7a2a14 });
  let i = 0;
  for (const x of [444.2, 448, 451.8]) for (const z of [z0 + 1.35, z1 - 1.35]) table(f, x, z, [0xf0c040, 0xb5302c][i % 2], 0x5a2a1a, i++ % 3 !== 1, true);
  bottlesBar(f, x1, z0);
  const art = f.sheet.add(256, 256, (ctx, w, hh) => {
    ctx.fillStyle = '#5a1420';
    ctx.fillRect(0, 0, w, hh);
    ctx.strokeStyle = '#e8b04a';
    for (let r = 14; r < 118; r += 13) {
      ctx.lineWidth = r % 2 ? 3 : 2;
      ctx.beginPath();
      const n = 8 + (r % 3) * 4;
      for (let q = 0; q <= n * 8; q++) {
        const a = (q / (n * 8)) * Math.PI * 2;
        const d = r + Math.sin(a * n) * 5;
        ctx[q ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * d, hh / 2 + Math.sin(a) * d);
      }
      ctx.stroke();
    }
  });
  f.draw((k, _p, sheet) => {
    for (const [z, ry] of [[z0 + 0.44, 0], [z1 - 0.44, Math.PI]] as const) for (let x = 442.6; x < 455; x += 3.1) {
      // tall windows with orange cloth beside them
      k.box(vcMat(0.4), 0x2a1d16, x, 1.7, z, 2, 2.9, 0.05);
      k.box(vcMat(0.2, 0.3), 0x7f9aa6, x, 1.7, z + (ry ? -0.03 : 0.03), 1.84, 2.74, 0.02);
      k.box(vcMat(0.4), 0x2a1d16, x, 1.7, z + (ry ? -0.05 : 0.05), 0.06, 2.8, 0.03);
      for (const s of [-1, 1]) for (let q = 0; q < 4; q++) k.box(vcMat(0.8), q % 2 ? 0xe8842c : 0xc8601c, x + s * (0.76 + q * 0.09), 1.75, z + (ry ? -1 : 1) * (0.1 + (q % 2) * 0.03), 0.1, 3, 0.05);
    }
    for (const x of [444.2, 448, 451.8]) for (const z of [z0 + 1.35, z1 - 1.35]) pendant(k, x, 2.6, z, h, 0.22, 0xffc070, 0xb08a3a);
    sheet.quad(k, art, x1 - 0.42, 3, z1 - 1.5, 1.6, 1.6, -Math.PI / 2);
    for (let x = x0 + 1.4; x < x1 - 0.6; x += 1.5) k.box(vcMat(0.6), 0x5a3420, x, h - 0.12, mid, 0.14, 0.22, z1 - z0 - 0.8);
  });
  f.finish('oyo-taj', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TAJ_DOOR.z, width: TAJ_DOOR.half * 2 }]));
}

/** The bar's shelves in the pavilion's corner. */
function bottlesBar(f: Fitout, x1: number, z0: number): void {
  f.solid(x1 - 3.2, x1 - 0.5, z0 + 0.4, z0 + 0.9, 1.1, (k) => {
    k.box(vcMat(0.5), 0x5a2a1a, x1 - 1.85, 0.55, z0 + 0.66, 2.7, 1.1, 0.46);
    k.box(vcMat(0.25), 0x1a1412, x1 - 1.85, 1.12, z0 + 0.66, 2.8, 0.05, 0.54);
    bottles(k, x1 - 1.85, 1.5, z0 + 0.45, 2.6, 3, 0, 0xffb060, 3);
  });
}
