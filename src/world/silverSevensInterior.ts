import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { diningTable } from './diningKit';
import { Kit, glassMat, glowMat, vcMat } from './interiorKit';
import { booth, idlers, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { mat } from './props';
import { sevensLogo } from './silverSevensLogo';
import { ceilRect, drumPendant, floorRect, gateOf, pottedPalm } from './walkinKit';
import { CAFE, CASINO, DOOR, PASSAGE, TO_CAFE, TO_NORTH, TO_WEST, WEST_DOOR, WEST_PASSAGE } from '../realMap/silverSevensFacts.ts';
import './silverSevensCatalogs';

/*
 * Silver Sevens on Paradise Road, a locals' house: a pressed cream ceiling with round amber drums under it, a carpet all rings of orange, red and yellow, cream
 * walls edged in near black, columns of stone blocks; the old neon that says welcome over the machines on an orange wall; the sports bar with its number 7
 * stools; the book along the east side; the front desk beside the west doors; the Sterling Spoon Café behind.
 */
const NAME = 'Silver Sevens';
const CREAM = 0xeadcc0;
const COAL = 0x2b2320;
const STONE = 0xcdbb9c;
const AMBER = 0xffc05a;
const RED = 0xb81c22;

const seeded = (s: number) => (): number => (s = (s * 16807) % 2147483647) / 2147483647;

/** Rings through rings, some with a rail track in them, on near black. */
const rings = (): THREE.MeshStandardMaterial =>
  carpet('sevens-floor', '#221a22', (ctx, S, wrap) => {
    const r = seeded(777);
    for (let i = 0; i < 34; i++) {
      const [x, y, q, squash, turn] = [((i % 6) + r()) * (S / 6), (Math.floor(i / 6) + r()) * (S / 6), 46 + r() * 44, 0.62 + r() * 0.3, r() * 3];
      wrap(x, y, q * 1.15, (px, py) => {
        const [c, d] = [['#c8541c', '#ff9a34'], ['#a81e1c', '#e8502a'], ['#c89a2a', '#ffd95a'], ['#6a5a5e', '#a89a94']][i % 4 === 3 && i % 8 !== 3 ? 0 : i % 4];
        ctx.strokeStyle = c;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.ellipse(px, py, q, q * squash, turn, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = d;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(px, py, q + 4, (q + 4) * squash, turn, 0, Math.PI * 2);
        ctx.stroke();
        if (i % 3) return;
        ctx.setLineDash([3, 5]);
        ctx.strokeStyle = 'rgba(20,14,16,0.7)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(px, py, q - 1, (q - 1) * squash, turn, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }
  });

/** Pressed tin, painted cream: squares with a flower in each. */
const tin = (): THREE.MeshStandardMaterial =>
  carpet('sevens-tin', '#e8dcbe', (ctx, S) => {
    const n = 4;
    const q = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const [x, y] = [i * q, j * q];
      ctx.fillStyle = 'rgba(120,96,60,0.5)';
      ctx.fillRect(x, y, q, 5);
      ctx.fillRect(x, y, 5, q);
      ctx.fillStyle = 'rgba(255,252,240,0.8)';
      ctx.fillRect(x + 5, y + 5, q - 5, 4);
      ctx.fillRect(x + 5, y + 5, 4, q - 5);
      for (const [ring, a] of [[0.36, 0.35], [0.24, 0.3], [0.08, 0.45]] as const) {
        ctx.strokeStyle = `rgba(130,104,66,${a})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let k = 0; k <= 48; k++) {
          const t = (k / 48) * Math.PI * 2;
          const d = q * ring * (1 + 0.2 * Math.cos(t * 4));
          ctx[k ? 'lineTo' : 'moveTo'](x + q / 2 + Math.cos(t) * d, y + q / 2 + Math.sin(t) * d);
        }
        ctx.stroke();
      }
    }
  });

/** The short ways from the slanted doors into rooms that stand square: two walls, a floor and a ceiling that all end at the slant. */
export function buildSevensDoors(b: WorldBuilder): void {
  const wall = mat(CREAM, 0.85);
  const floor = rings();
  const ceiling = mat(0xf0e4ca, 0.9, 0, { emissive: 0xffe0b0, emissiveIntensity: 0.3 });
  const flat = (p: readonly (readonly [number, number])[], y: number, m: THREE.Material, up: boolean): void => {
    const g = new THREE.BufferGeometry();
    const [a, c, d, e] = p.map(([x, z]) => new THREE.Vector3(x, y, z));
    const tri = [a, c, d, a, d, e];
    const n = new THREE.Vector3().subVectors(c, a).cross(new THREE.Vector3().subVectors(d, a));
    if (n.y > 0 !== up) tri.reverse();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap((v) => [v.x, v.y, v.z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tri.flatMap((v) => [v.x / 5, v.z / 5]), 2));
    g.computeVertexNormals();
    b.add(new THREE.Mesh(g, m));
  };
  // north: the slant's z at x
  const nz = (x: number): number => DOOR.z - ((x - DOOR.x) * DOOR.out[0]) / DOOR.out[1];
  const N = PASSAGE;
  for (const [x, s] of [[N.x0, -1], [N.x1, 1]] as const) b.box(x + s * 0.12, 0, (nz(x) + CASINO.z0) / 2, 0.24, N.h, CASINO.z0 - nz(x), wall, true);
  const north = [[N.x0, nz(N.x0)], [N.x1, nz(N.x1)], [N.x1, CASINO.z0 + 0.1], [N.x0, CASINO.z0 + 0.1]] as const;
  flat(north, 0.026, floor, true);
  flat(north, N.h, ceiling, false);
  // west: the slant's x at z
  const wx = (z: number): number => WEST_DOOR.x - ((z - WEST_DOOR.z) * WEST_DOOR.out[1]) / WEST_DOOR.out[0];
  const W = WEST_PASSAGE;
  for (const [z, s] of [[W.z0, -1], [W.z1, 1]] as const) b.box((wx(z) + CASINO.x0) / 2, 0, z + s * 0.12, CASINO.x0 - wx(z), W.h, 0.24, wall, true);
  const west = [[wx(W.z0), W.z0], [CASINO.x0 + 0.1, W.z0], [CASINO.x0 + 0.1, W.z1], [wx(W.z1), W.z1]] as const;
  flat(west, 0.026, floor, true);
  flat(west, W.h, ceiling, false);
}

/** Three leaves of dark wood and small panes, folded back along a passage's wall, and a mat. */
function foldedDoors(k: Kit, x: number, z: number, rot: number): void {
  k.at(x, 0, z, rot, () => {
    for (let n = 0; n < 2; n++) {
      const u = 0.62 + n * 1.16;
      for (const y of [0.12, 0.9, 2.86]) k.box(vcMat(0.6), COAL, u, y, 0, 1.1, y < 0.5 ? 0.24 : 0.1, 0.06);
      for (const d of [-0.5, 0, 0.5]) k.box(vcMat(0.6), COAL, u + d, 1.46, 0, d ? 0.09 : 0.04, 2.9, 0.06);
      for (const y of [1.4, 1.9, 2.38]) k.box(vcMat(0.6), COAL, u, y, 0, 1, 0.03, 0.05);
      k.box(glassMat(), 0xdce8ea, u, 1.86, 0, 0.98, 1.9, 0.015);
      k.box(vcMat(0.3, 0.8), 0xc8ccd0, u + (n ? -0.4 : 0.4), 1.15, 0.06, 0.04, 0.4, 0.04);
    }
  });
}

const BAR: BarLook = { top: 0x15151a, front: 0x1c1a22, trim: 0xb98a48, stool: 0x17171b, glow: 0xffb860, bartender: [0x17181c, 0xb81c22] };

export function buildSevensCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const CY = 4.5;
  const [bx, bz] = [1800.6, 107.4];
  const f = new Fitout(b, NAME, [1024, 1024]);
  f.bar(bx, bz, 12, 4.4, BAR, 'ss-bar', 'The Sports Bar (Silver Sevens)', 'pints and shots for $2.77', 7);
  b.shopSpots.push({ kind: 'bar', catalog: 'ss-bar', position: new THREE.Vector3(bx - 5, 0, bz - 3.5), end: new THREE.Vector3(bx + 5, 0, bz - 3.5), radius: 1.8, label: 'The Sports Bar (Silver Sevens)', hint: 'pints and shots for $2.77' });
  f.desk(x0 + 2.5, 125.4, Math.PI / 2, 6.4, { body: COAL, top: 0xe6dccb, line: 0xffb050, back: 0x7a2a1a, shirt: 0xf4efe6, vest: 0xb81c22 }, { text: 'FRONT DESK', sub: 'SILVER SEVENS HOTEL', fg: '#fff0d8', bg: '#7a1c18', family: 'Georgia, serif' });
  const px = screens(f);
  const seven = f.sheet.add(180, 130, (g, w, hh) => {
    g.fillStyle = '#f6f2ea';
    g.fillRect(0, 0, w, hh);
    sevensLogo(g, w / 2, hh * 0.46, w * 0.84, hh * 0.7, '#c21c22', '#8a9aa8');
    g.fillStyle = '#17171b';
    g.font = 'bold 13px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('HOTEL & CASINO', w / 2, hh * 0.93);
  });
  const jersey = f.sheet.add(60, 80, (g, w, hh) => {
    g.fillStyle = '#131317';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#c21c22';
    g.fillRect(0, hh * 0.74, w, hh * 0.1);
    g.fillStyle = '#e8c890';
    g.fillRect(0, hh * 0.84, w, hh * 0.16);
    g.fillStyle = '#f0ece2';
    g.textAlign = 'center';
    g.font = 'bold 9px Arial, sans-serif';
    g.fillText('LAS VEGAS', w / 2, 14);
    g.font = 'bold 44px Georgia, serif';
    g.fillText('7', w / 2, 54);
  });
  // the welcome in neon: a ring of light round each letter, the name in red tubes, diamonds and arrows round it
  const welcome = f.sheet.add(640, 250, (g, w, hh) => {
    g.fillStyle = '#8a3a14';
    g.fillRect(0, 0, w, hh);
    const r = seeded(21);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 2 ? 'rgba(60,16,4,0.14)' : 'rgba(255,150,60,0.1)';
      g.fillRect(r() * w, r() * hh, 20 + r() * 60, 8 + r() * 24);
    }
    g.fillStyle = '#18305a';
    g.beginPath();
    g.moveTo(40, 150);
    g.quadraticCurveTo(w / 2, 40, w - 40, 150);
    g.lineTo(w - 70, 214);
    g.lineTo(70, 214);
    g.fill();
    g.strokeStyle = '#8affea';
    g.lineWidth = 4;
    g.stroke();
    const t = 'WELCOME';
    for (let i = 0; i < 7; i++) {
      const [x, y] = [w / 2 + (i - 3) * 62, 62 + Math.abs(i - 3) ** 2 * 3.2];
      g.fillStyle = '#4a1c0a';
      g.beginPath();
      g.arc(x, y, 27, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#fff2c8';
      g.lineWidth = 4;
      g.stroke();
      g.fillStyle = '#ffffff';
      g.font = 'bold 34px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t[i], x, y + 2);
    }
    g.fillStyle = '#5a0e0c';
    g.fillRect(62, 112, w - 124, 92);
    g.strokeStyle = '#ffb03a';
    g.lineWidth = 3;
    g.strokeRect(62, 112, w - 124, 92);
    sevensLogo(g, w / 2, 164, w - 160, 74, '#ff5a34', '#e8f4ff', 1);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#ff7a2a', '#ffb03a', '#ff5a34', '#ffb03a', '#ff7a2a'][i];
      g.fillRect(150 - i * 9, 212 + i * 7, w - 300 + i * 18, 4);
    }
    for (const [x, y] of [[30, 40], [w - 30, 40], [64, 76], [w - 64, 76], [24, 110], [w - 24, 110], [100, 30], [w - 100, 30]]) {
      g.fillStyle = (x + y) % 4 ? '#ffce5a' : '#5ad0ff';
      g.beginPath();
      g.moveTo(x, y - 12);
      g.lineTo(x + 8, y);
      g.lineTo(x, y + 12);
      g.lineTo(x - 8, y);
      g.fill();
    }
  });
  const text = (t: string, sub: string, fg = '#fff0d0', bg = '#5a1814') => f.sheet.text(384, 80, t, fg, bg, 'Georgia, serif', sub);
  const [cafe, hotel, happy] = [text('STERLING SPOON CAFÉ', 'OPEN EARLY  •  OPEN LATE'), text('HOTEL', 'FRONT DESK  •  POOL  •  PARADISE ROAD'), text('HAPPY HOUR $2.77', '3PM TO 5PM  •  9PM TO 12AM', '#ffffff', '#b81c22')];

  buildCasinoFloor(b, {
    id: 'silver-sevens',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'north', at: TO_NORTH.x, width: TO_NORTH.half * 2, inner: true },
    extraEntrances: [
      { side: 'west', at: TO_WEST.z, width: TO_WEST.half * 2, inner: true },
      { side: 'south', at: TO_CAFE.x, width: TO_CAFE.half * 2, inner: true },
    ],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', ceilingY: CY, ceil: 0xe8dcbe, trim: COAL, cove: 0xffc070, wainscot: COAL, upperWall: 0xdcc9a4, seat: 0x6a1c20, slotThemes: [7, 2, 5, 0, 4],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.9,
      wallFixtures: [
        { kind: 'sportsbook', side: 'east', u: 99, w: 15 },
        { kind: 'cage', side: 'south', u: 1808.6, w: 9 },
        { kind: 'atm', side: 'west', u: 110.4 },
      ],
      paths: [[1791, 1796.2, 88, 102], [x0 + 1, 1799, 113.6, 118.6], [1799, x1 - 1, 113.4, 116], [1792, 1798, 116, 131], [1782, 1788.4, 119, 131]],
      keepOut: [[bx - 7.6, bx + 7.6, bz - 5, bz + 5.4], [1799, 1817, 116.6, 126.4], [x0, x0 + 4.4, 90, 109]],
    },
    carpet: ['#221a22', '#ff9a34', '#e8502a'],
    wall: 0xd8c49c,
    ceiling: 0xe8dcbe,
    light: 0xffc890,
    slots: { accent: '#ff5a34', topper: 0xff8a2a, rows: [
      // (two rows with a gap between them: their own signs would hide the welcome over them)
      { x: x0 + 1.5, z: 95, count: 4, along: 'z', facing: Math.PI / 2 },
      { x: x0 + 1.5, z: 103, count: 4, along: 'z', facing: Math.PI / 2 },
      { x: 1788.4, z: 97, count: 5, along: 'z', facing: -Math.PI / 2 },
      { x: 1789.5, z: 97, count: 5, along: 'z', facing: Math.PI / 2 },
    ] },
    slotLabel: 'Silver Sevens Slots',
    tables: [
      { game: 'blackjack', x: 1803.2, z: 118.6, label: 'Silver Sevens Blackjack' },
      { game: 'blackjack', x: 1810.4, z: 118.6, label: 'Silver Sevens Blackjack' },
      { game: 'craps', x: 1803.6, z: 124, label: 'Silver Sevens Craps' },
      { game: 'roulette', x: 1811, z: 124, label: 'Silver Sevens Roulette' },
    ],
    felt: 0x1c1c22,
    guard: { kick: [1792.5, 79.2] },
    pickups: [{ x: bx - 4, y: 1.35, z: bz + 2, amount: 7, label: 'Lucky Seven Pack' }],
    tourists: [
      { pts: [[1793.6, 91], [1793.6, 101], [1788, 115], [1793, 116]], prop: 'yard-drink' },
      { pts: [[1786, 116], [1797, 115.6], [1814, 114.6], [1797, 122]], prop: 'cig' },
    ],
  });

  f.draw((k, _p, sheet) => {
    floorRect(k, rings(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 5);
  });
  f.draw((k, _p, sheet) => {
    ceilRect(k, tin(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, CY - 0.14, 3.6);
    // dark beams under the tin, a dark line round the top of the walls
    for (const z of [102.2, 113.2]) k.box(vcMat(0.8), COAL, (x0 + x1) / 2, CY - 0.28, z, x1 - x0 - 1.2, 0.28, 0.42);
    for (const x of [1790.4, 1797.4, 1811]) k.box(vcMat(0.8), COAL, x, CY - 0.27, (z0 + z1) / 2, 0.36, 0.26, z1 - z0 - 1.2);
    for (const z of [z0 + 0.66, z1 - 0.66]) k.box(vcMat(0.8), COAL, (x0 + x1) / 2, CY - 0.4, z, x1 - x0 - 1.2, 0.5, 0.12);
    for (const x of [x0 + 0.66, x1 - 0.66]) k.box(vcMat(0.8), COAL, x, CY - 0.4, (z0 + z1) / 2, 0.12, 0.5, z1 - z0 - 1.2);
    for (let x = x0 + 3; x < x1 - 2; x += 4.4) for (let z = z0 + 3; z < z1 - 2; z += 4.6) k.cyl(glowMat(), 0xfff0d0, x, CY - 0.155, z, 0.1, 0.1, 0.03, 10);
    for (const [x, z] of [[1793.6, 95], [1786.4, 116], [1795, 121.6], [1807, 121.4], [1795, 127.4]] as const) {
      drumPendant(k, x, 3.62, z, 0.95, 0.5, AMBER, COAL, CY);
      k.cyl(vcMat(0.6), COAL, x, 3.35, z, 1, 1, 0.05, 20);
      k.cyl(glowMat(), 0xffd890, x, 3.3, z, 0.9, 0.9, 0.03, 20);
    }
    // the welcome over the machines on the orange wall
    k.box(vcMat(0.9), 0x9a4418, x0 + 0.64, 2.2, 99, 0.08, 4.2, 17.4);
    sheet.quad(k, welcome, x0 + 0.72, 3.2, 99, 5.8, 2.2, Math.PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const [z, y] = [99 + s * (4 + i * 1.5), 3.3 + (i % 2) * 0.35];
      k.box(glowMat(), [0xffb03a, 0x5ad0ff, 0xff5a34][i], x0 + 0.72, y, z, 0.03, 0.42, 0.42, 0, 0, Math.PI / 4);
      k.box(vcMat(0.6), 0x5a1c0a, x0 + 0.74, y, z, 0.03, 0.28, 0.28, 0, 0, Math.PI / 4);
    }
    // the bar's hood: black, screens round it, the name in the middle of each long side
    k.box(vcMat(0.6), 0x141418, bx, 3.72, bz, 13.4, 1.1, 5.6);
    k.box(glowMat(), 0xffb860, bx, 3.155, bz, 12.6, 0.03, 4.8);
    k.box(vcMat(0.4, 0.6), 0xb98a48, bx, 3.2, bz, 13.6, 0.08, 5.8);
    for (const s of [1, -1]) {
      for (const [i, u] of [-5.2, -2.9, 2.9, 5.2].entries()) tv(k, sheet, px[(i + (s > 0 ? 0 : 3)) % 5], bx + u, 3.72, bz + s * 2.88, 1.7, s > 0 ? 0 : Math.PI);
      sheet.quad(k, seven, bx, 3.72, bz + s * 2.86, 1.45, 1.02, s > 0 ? 0 : Math.PI);
      for (let i = 0; i < 2; i++) tv(k, sheet, px[(i + 1) % 5], bx + s * 6.78, 3.72, bz - 1.3 + i * 2.6, 1.6, (s * Math.PI) / 2);
      // number 7 jerseys over the backs of the bar's front
      for (let i = 0; i < 9; i++) sheet.quad(k, jersey, bx - 5 + i * 1.25, 0.62, bz + s * 2.235, 0.44, 0.58, s > 0 ? 0 : Math.PI);
    }
    // signs over the ways out
    const over = (p: typeof cafe, x: number, z: number, rot: number): void => k.at(x, 3.72, z, rot, () => {
      k.box(vcMat(0.6), COAL, 0, 0, -0.06, 4.5, 1, 0.1);
      sheet.quad(k, p, 0, 0, 0, 4.2, 0.86);
    });
    over(cafe, TO_CAFE.x, z1 - 0.78, Math.PI);
    over(hotel, x0 + 0.78, TO_WEST.z, Math.PI / 2);
    over(happy, TO_NORTH.x, z0 + 0.78, 0);
    // round windows over the north doors
    for (const x of [1784.6, 1787.8, 1799.6, 1802.8]) {
      const g = new THREE.TorusGeometry(0.42, 0.09, 8, 24);
      k.add(g, vcMat(0.6), COAL, x, 3.4, z0 + 0.68);
      k.cyl(glowMat(), 0xbfe0ee, x, 3.4, z0 + 0.66, 0.4, 0.4, 0.03, 20, 0, Math.PI / 2);
    }
    // columns of stone blocks with dark caps
    for (const [x, z] of COLUMNS) {
      for (let i = 0; i < 7; i++) k.box(vcMat(0.9), i % 2 ? STONE : 0xd9c8aa, x, 0.3 + i * 0.6, z, 0.96, 0.57, 0.96);
      k.box(vcMat(0.7), COAL, x, 3.4, z, 1.2, 0.3, 1.2);
    }
    for (const s of [-1, 1]) {
      foldedDoors(k, TO_NORTH.x + s * 2.05, 84.9 + (s < 0 ? 0.5 : -0.5), -Math.PI / 2);
      foldedDoors(k, 1775.6 + (s > 0 ? 0.6 : -0.6), TO_WEST.z + s * 2.05, 0);
    }
  });
  for (const [x, z] of COLUMNS) b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, CY, true);
  for (const [x, z] of [[1790.2, 90], [1797, 90]] as const) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.2, (k) => pottedPalm(k, x, z, 2.2, 0xa8552e));
  idlers(f, [[1786.6, 124.4, -1.6, 0x3a6a8a], [1786.7, 126.4, -1.5, 0xc8a03a]]);
  f.finish('silver-sevens', gateOf(x0, x1, z0, z1, h, [
    { side: 'north', at: TO_NORTH.x, width: 4.2 }, { side: 'west', at: TO_WEST.z, width: 4.2 }, { side: 'south', at: TO_CAFE.x, width: 5.2 },
  ]));
}
const COLUMNS = [[1790.4, 113.2], [1811, 113.2], [1790.4, 102.2], [1811, 102.2]] as const;

// ---------------------------------------------------------------- the Sterling Spoon

export function buildSevensCafe(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CAFE;
  const tiles = carpet('sevens-cafe', '#cbb894', (ctx, S, wrap) => {
    const r = seeded(5);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      ctx.fillStyle = ['#d8c6a2', '#c8b288', '#d0bc96', '#c0a87e'][Math.floor(r() * 4)];
      ctx.fillRect((i * S) / 6 + 1.5, (j * S) / 6 + 1.5, S / 6 - 3, S / 6 - 3);
    }
    for (let i = 0; i < 9; i++) {
      const [x, y] = [(Math.floor(i / 3) * S) / 3, ((i % 3) * S) / 3];
      wrap(x, y, 26, (px, py) => {
        ctx.fillStyle = '#7a2a1a';
        ctx.beginPath();
        for (const [k, [a, c]] of [[0, -24], [24, 0], [0, 24], [-24, 0]].entries()) ctx[k ? 'lineTo' : 'moveTo'](px + a, py + c);
        ctx.fill();
      });
    }
  });
  roomShell(b, { name: 'Sterling Spoon Café • Silver Sevens Casino', ...CAFE, open: ['north'], floor: tiles, tile: 4, wall: 0xe6cfa0, base: 0x4a2c1c, baseH: 1.05, trim: COAL, ceiling: 0xf2e8d2, cans: 3, lamp: 0xffdcae, power: 14 });
  const f = new Fitout(b, NAME, [1024, 512]);
  f.food((x0 + x1) / 2, z1 - 0.46, Math.PI, 9.4, 3.6, 0x7a2a1a, { text: 'STERLING SPOON', fg: '#fff0d0', bg: '#5a1814', family: 'Georgia, serif', sub: 'STEAK & EGGS  •  PANCAKES  •  PIE' }, 'ss-cafe', 'Sterling Spoon Café', 'steak and eggs, seven pancakes, bottomless coffee', 0xffe0b0, [0xd8a060, 0xe8c890], { shirt: 0xf4efe6, vest: 0x7a2a1a });
  for (const [i, z] of [135, 138.4, 141.8, 145.2, 148.6].entries()) {
    booth(f, x0 + 2, z, -Math.PI / 2, 0x7a2024, 0xe8dcc4, i % 2 === 0, 0x4a2c1c);
    booth(f, x1 - 2, z, Math.PI / 2, 0x7a2024, 0xe8dcc4, i % 3 === 1, 0x4a2c1c);
  }
  let n = 0;
  for (const [x, z] of [[1795.2, 137], [1795.2, 141], [1795.2, 145], [1795.2, 149]] as const) diningTable(f, x, z, 0xe8dcc4, 0x4a2c1c, n++ % 2 === 0);
  // spoons in frames, and the old days of the corner
  const spoon = [0, 1, 2].map((q) => f.sheet.add(150, 150, (g, w, hh) => {
    g.fillStyle = ['#5a1814', '#2a3a44', '#6a4a1c'][q];
    g.fillRect(0, 0, w, hh);
    for (const [a, c] of [[-0.5, '#dfe4e8'], [0.5, '#b8c0c8']] as const) {
      g.save();
      g.translate(w / 2, hh / 2);
      g.rotate(a);
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(0, -36, 17, 24, 0, 0, Math.PI * 2);
      g.fill();
      g.fillRect(-4, -16, 8, 76);
      g.restore();
    }
  }));
  f.draw((k, _p, sheet) => {
    for (const [i, z] of [135, 138.4, 141.8, 145.2, 148.6].entries()) for (const [x, rot] of [[x0 + 0.44, Math.PI / 2], [x1 - 0.44, -Math.PI / 2]] as const) k.at(x, 2.2, z, rot, () => {
      k.box(vcMat(0.6), COAL, 0, 0, 0, 1.34, 1.34, 0.05);
      sheet.quad(k, spoon[(i + (rot > 0 ? 0 : 1)) % 3], 0, 0, 0.035, 1.2, 1.2);
    });
    for (const z of [137, 141, 145, 149]) {
      drumPendant(k, 1795.2, 2.9, z, 0.42, 0.3, AMBER, COAL, h);
      k.cyl(glowMat(), 0xffd890, 1795.2, 2.76, z, 0.4, 0.4, 0.02, 18);
    }
  });
  idlers(f, [[1794.2, 154.6, 0.2, 0x5a7a4a]]);
  f.finish('silver-sevens-cafe', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_CAFE.x, width: 5.2 }]));
}
