import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { canvasTex, mapLit } from './themedKit';
import { cable, floorRect, gateOf, paintFlower, pottedTree } from './walkinKit';

/*
 * The Vanderpump Hotel (the Cromwell until 2026), made for the true-size map from pictures of its 2026 floor: a nearly black room. Black beams in steps with
 * small warm lamps between them, square black columns with panels of gold filigree, black bells hung with crystal over the tables, dusty lilac felt, dark
 * flowered carpet, burgundy and black velvet chairs, and little olive trees.
 * Numbers count from the doors on the Boulevard: x east into the building, z south.
 */
export const VP = { x0: 10, x1: 48, z0: -29, z1: 2, h: 8, door: -0.9 } as const;
const CY = 5.6;
const LILAC = 0x8f7ba6;
const GOLD = 0xc99a3c;
const BLACK = 0x0d0b0d;
const WINE = 0x5a1026;

const BAR: BarLook = { top: 0x4a3a42, front: 0x3a2630, trim: GOLD, stool: WINE, glow: 0xffc878, bartender: [0x141414, 0x141414] };

const flowers = () =>
  carpet('vanderpump', '#2c2032', (ctx, S, wrap) => {
    const petals = ['#7a3a5a', '#8f6f9a', '#a8804a', '#5a2a48'];
    const spots: Array<[number, number, number]> = [[90, 100, 62], [330, 70, 50], [220, 250, 70], [440, 270, 58], [80, 390, 54], [330, 440, 64]];
    ctx.strokeStyle = '#3f3a2a';
    ctx.lineWidth = 6;
    for (const [i, [x, y, r]] of spots.entries()) {
      wrap(x, y, 150, (px, py) => {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.bezierCurveTo(px + 60, py + 30, px + 70, py + 90, px + 130, py + 100);
        ctx.stroke();
      });
      wrap(x, y, r * 1.2, (px, py) => paintFlower(ctx, px, py, r, petals[i % 4], '#caa35a', i, 6, '#2a1424'));
    }
    for (let i = 0; i < 40; i++) wrap((i * 197) % S, (i * 331) % S, 14, (px, py) => {
      ctx.fillStyle = i % 2 ? '#3a4a30' : '#4a3a52';
      ctx.beginPath();
      ctx.ellipse(px, py, 11, 4.5, i, 0, Math.PI * 2);
      ctx.fill();
    });
  });

let _filigree: THREE.MeshStandardMaterial | null = null;
/** Gold scrollwork on black: the panels of the columns and of the bar's canopy. */
const filigree = (): THREE.MeshStandardMaterial =>
  (_filigree ??= mapLit(
    canvasTex(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#0c0a0b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d6a548';
      ctx.lineWidth = 7;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.lineWidth = 4;
      for (let row = 0; row < 4; row++) for (const s of [-1, 1]) {
        const y = 70 + row * 124;
        for (const r of [44, 28, 13]) {
          ctx.beginPath();
          ctx.arc(w / 2 + s * 50, y, r, s > 0 ? Math.PI * 0.9 : Math.PI * 1.6, s > 0 ? Math.PI * 2.5 : Math.PI * 3.2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(w / 2, y - 60);
        ctx.quadraticCurveTo(w / 2 + s * 34, y, w / 2, y + 60);
        ctx.stroke();
      }
    }),
    0.35,
    0.4,
  ));

/** A black bell with a gold lip and strings of crystal under it. */
function bell(k: Kit, x: number, z: number, r: number): void {
  const y = CY - 1.55;
  cable(k, x, y + r * 0.95, z, CY, 0x2a2420);
  const pts = [[0.12, 0.95], [0.3, 0.86], [0.46, 0.6], [0.62, 0.28], [1, 0]].map(([a, h]) => new THREE.Vector2(a * r, h * r));
  k.add(new THREE.LatheGeometry(pts.reverse(), 22), vcMat(0.35, 0.3), 0x100d10, x, y, z);
  const lip = new THREE.TorusGeometry(r, 0.022, 5, 26);
  lip.rotateX(Math.PI / 2);
  k.add(lip, vcMat(0.3, 0.85), GOLD, x, y, z);
  const under = new THREE.CircleGeometry(r * 0.94, 22);
  under.rotateX(Math.PI / 2);
  k.add(under, glowMat(), 0xffd9a0, x, y + 0.05, z);
  for (const [n, rr, len] of [[16, 0.86, 0.34], [10, 0.5, 0.52]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    k.cyl(glowMat(), 0xfff1dc, x + Math.cos(a) * r * rr, y - len / 2, z + Math.sin(a) * r * rr, 0.012, 0.026, len, 4);
  }
}

export function buildVanderpump(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h, door } = VP;
  const f = new Fitout(b, 'Vanderpump');
  // columns first: the floor kit keeps its machines clear of what is solid already
  const cols: Array<[number, number]> = [[14.5, -4.6], [26, -4.6], [38, -4.6], [26, -18.5], [38, -24], [14.5, -18.5]];
  for (const [x, z] of cols) {
    f.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, h, (k) => {
      k.box(vcMat(0.4, 0.2), BLACK, x, CY / 2, z, 0.96, CY, 0.96);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        k.quad(filigree(), 0xffffff, x + Math.sin(a) * 0.485, 2.35, z + Math.cos(a) * 0.485, 0.8, 3.1, a);
      }
      k.box(vcMat(0.3, 0.8), GOLD, x, 0.09, z, 1.04, 0.18, 1.04);
      k.box(vcMat(0.3, 0.8), GOLD, x, CY - 0.5, z, 1.06, 0.1, 1.06);
      k.box(glowMat(), 0xffc070, x, CY - 0.4, z, 1.0, 0.05, 1.0);
    });
  }
  f.bar(20.5, -11.2, 9, 4, BAR, 'vp-lobby-bar', 'The Lobby Bar', 'rosé, martinis, a very good stool', 71);
  f.draw((k) => {
    // the canopy over the bar: a black frame with filigree round it
    k.box(vcMat(0.4, 0.2), BLACK, 20.5, 3.5, -11.2, 9.4, 0.12, 4.4);
    k.box(glowMat(), 0xffdca8, 20.5, 3.43, -11.2, 8.6, 0.02, 1.6); // (its lit underside)
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(9.4, 0.8);
      const uv = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
      k.add(g, filigree(), 0xffffff, 20.5, 3.9, -11.2 + s * 2.2, s > 0 ? 0 : Math.PI);
      k.box(glowMat(), 0xffc070, 20.5, 3.42, -11.2 + s * 1.9, 9, 0.03, 0.06);
    }
    for (const [x, z] of [[16.2, -9.4], [24.8, -9.4], [16.2, -13], [24.8, -13]]) k.box(vcMat(0.3, 0.8), GOLD, x, 2.4, z, 0.07, 2.3, 0.07);
  });
  // the lounge in the north-west corner: velvet round low tables, its counter in the wall behind
  f.food(17, z0 + 0.62, 0, 7, 3.6, 0x171216, { text: 'THE LOUNGE', fg: '#e8c878', bg: '#120d12', family: 'Georgia, serif' }, 'vp-lounge', 'The Lounge', 'low light, velvet, small burgers', 0xffb870, [0xa8582a, 0xe8c878], { shirt: 0x171216, vest: 0x6a1a34 });
  for (const [i, [x, z]] of ([[13.8, -24], [19.8, -24]] as Array<[number, number]>).entries()) {
    f.lowTable(x, z, 0x1a1518, GOLD);
    f.chair(x - 1.35, z, Math.PI / 2, i ? 0x141014 : WINE, GOLD);
    f.chair(x + 1.35, z, -Math.PI / 2, i ? 0x141014 : WINE, GOLD, i === 0);
  }
  f.sofa(16.8, -21, Math.PI, 3.2, WINE, GOLD, [-0.8]);
  for (const [x, z] of [[11.4, -21.2], [23.4, -27.6], [11.4, 1], [33.2, 0.9]] as Array<[number, number]>) f.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1.5, (k) => pottedTree(k, x, z, 2.4, 0x1c181a, 0x6f8060));
  f.desk(41, 0.2, Math.PI, 7, { body: 0x171216, top: 0x2a2226, line: 0xffc070, back: 0x120e12, shirt: 0x161416, vest: 0x161416 }, { text: 'VANDERPUMP', sub: 'HOTEL REGISTRATION', fg: '#e8c878', bg: '#120d12' });

  buildCasinoFloor(b, {
    id: 'vanderpump',
    casinoName: 'Vanderpump',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'west', at: door, width: 5 },
    bare: ['west', 'east', 'north', 'south'],
    interior: {
      ceiling: 'tray',
      ceilingY: CY,
      trim: GOLD,
      cove: 0xffb060,
      wainscot: 0x2a1f27,
      upperWall: 0x57404c,
      seat: 0x221a20,
      slotThemes: [1, 3, 6, 0, 2],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.85,
      wallFixtures: [
        { kind: 'sportsbook', side: 'east', u: -13, w: 10 },
        { kind: 'cage', side: 'north', u: 33, w: 6 },
        { kind: 'atm', side: 'north', u: 39.5 },
      ],
      paths: [[x0 + 0.6, x1 - 2, -3.4, -1.2], [27, 30, z0 + 1, -3]],
      keepOut: [[14, 27, -15.6, -6.8], [x0, 24.5, z0, -19.6], [36, 46, -2.6, z1]],
    },
    carpet: ['#17101a', '#7a3a5a', '#a8804a'],
    wall: 0x4a3742,
    ceiling: 0x261d22,
    light: 0xffcf9c,
    slots: { accent: '#c99a3c', topper: GOLD, rows: [
      { x: 31.6, z: -21, count: 6, along: 'z', facing: -Math.PI / 2 },
      { x: 32.7, z: -21, count: 6, along: 'z', facing: Math.PI / 2 },
    ] },
    slotLabel: 'Vanderpump Slots',
    tables: [
      { game: 'blackjack', x: 33.2, z: -8.4, label: 'Vanderpump Blackjack' },
      { game: 'roulette', x: 39.2, z: -8.4, label: 'Vanderpump Roulette' },
      { game: 'craps', x: 33.6, z: -13.4, label: 'Vanderpump Craps' },
      { game: 'blackjack', x: 39.4, z: -13.4, label: 'Vanderpump Blackjack' },
      { game: 'blackjack', x: 42.6, z: -23.6, label: 'Vanderpump Blackjack (High Limit)', vipOnly: true },
    ],
    felt: LILAC,
    guard: { kick: [-6, door] },
    pickups: [{ x: 41, y: 1.35, z: 0.2, amount: 4, label: 'Front Desk Pack' }],
    tourists: [
      { pts: [[4, door], [28.5, -2.2], [28.5, -16], [28.5, -2.2]], prop: 'bag' },
      { pts: [[28.5, -26], [28.5, -2.4], [44, -2.4], [28.5, -2.4]], prop: 'yard-drink' },
    ],
  });

  const monogram = f.sheet.add(128, 128, (ctx, w, hh) => {
    ctx.fillStyle = '#17121a';
    ctx.fillRect(0, 0, w, hh);
    ctx.strokeStyle = '#d6a548';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w / 2, hh / 2, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8c878';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('V', w / 2, hh / 2 + 5);
  });
  f.draw((k, _p, sheet) => {
    floorRect(k, flowers(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 3.4);
    // the ceiling: black beams across the room, each in two steps, a line of small lamps beside every one
    for (let x = x0 + 2.6; x < x1 - 1; x += 3.8) {
      k.box(vcMat(0.6), 0x0b090b, x, CY - 0.14, (z0 + z1) / 2, 0.9, 0.3, z1 - z0 - 1.3);
      k.box(vcMat(0.6), 0x16110f, x, CY - 0.34, (z0 + z1) / 2, 0.5, 0.16, z1 - z0 - 1.3);
      for (let z = z0 + 2.4; z < z1 - 1; z += 2.9) k.can(x + 1.9, CY - 0.05, z, 0.1, 0xffd7a0);
    }
    for (const [x, z] of [[33.2, -8.4], [39.2, -8.4], [33.6, -13.4], [39.4, -13.4], [42.6, -23.6]] as Array<[number, number]>) bell(k, x, z, 0.95);
    for (const [x, z] of [[13.8, -24], [19.8, -24], [28.5, -2.2], [16.5, -2.2]] as Array<[number, number]>) bell(k, x, z, 0.72);
    sheet.quad(k, monogram, x1 - 0.72, 3.3, -3.4, 1.9, 1.9, -Math.PI / 2);
    sheet.quad(k, monogram, 28.5, 3.4, z0 + 0.74, 1.9, 1.9, 0);
  });
  // warm light over the bar and over the tables: a dark room, but one can read the cards
  b.light(0xffc890, 30, 20, 20.5, 3.1, -7.6, 0.9);
  b.light(0xffc890, 34, 24, 36.4, 4, -10.8, 0.9);
  b.zone('Vanderpump Hotel Lobby', 35, x1, -2.6, z1);
  b.zone('Vanderpump Casino Lounge', x0, 24.5, z0, -19.8);
  f.finish('vanderpump', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: door, width: 5 }]));
}
