import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { chandelier, glowMat, vcMat } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { canvasTex, mapGlow } from './themedKit';
import { ceilRect, floorRect, gateOf } from './walkinKit';

/*
 * Casino Royale (the Best Western Plus between Harrah's and the Venetian), made for the true-size map from pictures of its floor: a low old-school room under
 * bronze mirror tiles, strips of bulbs, round crystal chandeliers, purple soffits with a red neon edge, one long marble bar with a padded edge and a row of
 * televisions, live tables at the back, and counters to eat at along the south wall.
 * Numbers count from the doors on the Boulevard: x east into the building, z south.
 */
export const CR = { x0: 13, x1: 48, z0: -18, z1: 14, h: 7.2, door: 0 } as const;
const CY = 4.6;
const BRASS = 0xd0a040;
const PURPLE = 0x5a2a86;
const BAR: BarLook = { top: 0xb99a72, front: 0x8a6a4c, trim: 0x6a4a2c, stool: 0xc8a878, glow: 0xffc878, bartender: [0xf4f4f0, 0x141418] };

const swirls = () =>
  carpet('casino-royale', '#4a1420', (ctx, S, wrap) => {
    for (let i = 0; i < 9; i++) wrap((i * 211 + 60) % S, (i * 137 + 80) % S, 90, (x, y) => {
      for (const [r, c, w] of [[62, '#c8902a', 9], [42, '#6a3a98', 9], [22, '#d8a84a', 8]] as Array<[number, string, number]>) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.arc(x, y, r, i, i + Math.PI * 1.45);
        ctx.stroke();
      }
    });
    for (let i = 0; i < 26; i++) wrap((i * 89) % S, (i * 233) % S, 8, (x, y) => {
      ctx.fillStyle = i % 2 ? '#d8a84a' : '#8a4ab8';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  });

let _mirror: THREE.MeshBasicMaterial | null = null;
/** Bronze mirror tiles: every tile shows a smear of the lights of the floor under it. */
const mirror = (): THREE.MeshBasicMaterial =>
  (_mirror ??= mapGlow(
    canvasTex(512, 512, (ctx, w, h) => {
      const n = 4;
      const s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const g = ctx.createLinearGradient(i * s, j * s, (i + 1) * s, (j + 1) * s);
        const t = (i * 7 + j * 5) % 4;
        g.addColorStop(0, ['#4a3420', '#3a2818', '#54391f', '#2e2116'][t]);
        g.addColorStop(0.45 + t * 0.08, ['#8a6236', '#6e4c2a', '#7c5a34', '#5c4226'][t]);
        g.addColorStop(1, '#2c1e12');
        ctx.fillStyle = g;
        ctx.fillRect(i * s, j * s, s, s);
        for (let q = 0; q < 5; q++) {
          ctx.fillStyle = ['rgba(255,190,90,.5)', 'rgba(255,90,90,.34)', 'rgba(120,150,255,.3)', 'rgba(255,240,200,.5)'][(i + j * 3 + q) % 4];
          ctx.beginPath();
          ctx.ellipse(i * s + 16 + ((q * 53 + i * 31) % (s - 32)), j * s + 14 + ((q * 37 + j * 47) % (s - 28)), 9, 3, q, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#c8963c';
        ctx.lineWidth = 5;
        ctx.strokeRect(i * s, j * s, s, s);
      }
    }, true),
  ));

export function buildCasinoRoyale(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h, door } = CR;
  const f = new Fitout(b, 'Casino Royale', [1024, 640]);
  const cols: Array<[number, number]> = [[16.5, -4.4], [32.5, -4.4], [32.5, 4.2], [16.5, 4.2]];
  for (const [x, z] of cols) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, h, (k) => {
    k.box(vcMat(0.12, 0.75), 0x8a6a48, x, CY / 2, z, 0.76, CY, 0.76); // mirror-clad, brass corners
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(vcMat(0.3, 0.8), BRASS, x + sx * 0.38, CY / 2, z + sz * 0.38, 0.06, CY, 0.06);
  });
  f.bar(24.4, -8.6, 13, 3.8, BAR, 'cr-bar', 'The Long Bar (Casino Royale)', 'cheap beer, video poker, the game on', 72);
  const poker = f.sheet.add(256, 128, (ctx, w, hh) => {
    ctx.fillStyle = '#0a1a5a';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#f2d23a';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('ROYAL FLUSH 4000', w / 2, 26);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12 + i * 48, 44, 40, 66);
      ctx.fillStyle = i % 2 ? '#c81e28' : '#141414';
      ctx.font = 'bold 30px Georgia';
      ctx.fillText('10JQKA'.replace('10', 'T')[i], 32 + i * 48, 86);
    }
  });
  const game = f.sheet.add(256, 144, (ctx, w, hh) => {
    ctx.fillStyle = '#2a7a34';
    ctx.fillRect(0, 0, w, hh);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(20 + i * 44, 0);
      ctx.lineTo(8 + i * 48, hh);
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? '#c8202a' : '#1a3a8a';
      ctx.fillRect(36 + ((i * 61) % 180), 34 + ((i * 37) % 80), 8, 12);
    }
    ctx.fillStyle = '#101014';
    ctx.fillRect(0, hh - 20, w, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Arial';
    ctx.fillText('4TH  7:12     HOME 21   AWAY 17', 12, hh - 6);
  });
  const live = f.sheet.text(512, 90, 'LIVE GAMING IN BACK', '#ffe08a', '#3a0a14', '"Arial Black", Impact, sans-serif', 'BLACKJACK  •  ROULETTE  •  CRAPS', '#d0a040');
  const name = f.sheet.text(512, 90, 'CASINO ROYALE', '#ffd23a', '#7a0f1a', 'Georgia, serif', 'CENTER STRIP', '#ffd23a');
  f.draw((k, _p, sheet) => {
    // poker screens let into the counter, a padded edge, televisions in a row over the back bar
    for (let x = 18.8; x < 30.4; x += 1.15) for (const s of [-1, 1]) {
      const z = -8.6 + s * 1.62;
      k.box(vcMat(0.3, 0.4), 0x1a1a1e, x, 1.2, z, 0.5, 0.1, 0.42);
      const g = new THREE.PlaneGeometry(0.44, 0.3);
      g.rotateX(-Math.PI / 2 + 0.25);
      if (s < 0) g.rotateY(Math.PI);
      const uv = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (poker[0] + uv.getX(i) * poker[2]) / sheet.size[0], 1 - (poker[1] + (1 - uv.getY(i)) * poker[3]) / sheet.size[1]);
      k.add(g, sheet.glow(), 0xffffff, x, 1.27, z);
    }
    for (const s of [-1, 1]) k.box(vcMat(0.8), 0xc8a878, 24.4, 1.06, -8.6 + s * 2.02, 13.2, 0.16, 0.12);
    k.box(vcMat(0.5, 0.2), 0x2a1c14, 24.4, 3.4, -8.6, 11.4, 1.1, 0.5);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) sheet.quad(k, game, 19.7 + i * 1.88, 3.4, -8.6 + s * 0.28, 1.6, 0.9, s > 0 ? 0 : Math.PI);
    sheet.quad(k, live, 33.6, 3.45, 0.12, 4.6, 0.81, -Math.PI / 2);
    sheet.quad(k, live, 33.7, 3.45, 0.12, 4.6, 0.81, Math.PI / 2);
    k.box(vcMat(0.4, 0.3), 0x2a0a12, 33.65, 3.45, 0.12, 0.07, 0.95, 4.8);
    for (const z of [-1.8, 2]) k.cyl(vcMat(0.3, 0.8), BRASS, 33.65, 4.25, z, 0.025, 0.025, 0.7, 5);
    sheet.quad(k, name, x1 - 0.72, 3.3, 0, 5.4, 0.95, -Math.PI / 2);
  });
  f.food(20, z1 - 0.62, Math.PI, 7, 3.9, 0x8a1e22, { text: 'DINER', fg: '#fff2c8', bg: '#b01c22', sub: 'BREAKFAST ANY TIME' }, 'cr-diner', 'The Diner Counter', 'pancakes, eggs, coffee', 0xffe8c0, [0xd89a4a, 0xf4dca0], { shirt: 0xf4efe6, vest: 0xb01c22 });
  f.food(28.2, z1 - 0.62, Math.PI, 7, 3.9, 0x2a6a34, { text: 'SUBS', fg: '#fff07a', bg: '#1f6a34', sub: 'MADE TO ORDER' }, 'cr-subs', 'Sandwiches', 'tuna, turkey, a warm cookie', 0xf2f7d8, [0xc8904a, 0x7fae4a], { shirt: 0xfff07a, vest: 0x1f6a34 });
  f.food(36.4, z1 - 0.62, Math.PI, 7, 3.9, 0xc8641e, { text: 'HOT DOGS', fg: '#ffffff', bg: '#c84a1e', sub: 'STEAMED  •  GRILLED  •  LOADED' }, 'cr-dogs', 'Hot Dogs', 'mustard, chili, a pretzel', 0xffe0a8, [0xc8643a, 0xe8a02a], { shirt: 0xf4efe6, vest: 0xc84a1e });
  for (const x of [20, 28.2, 36.4]) {
    f.lowTable(x + 2.4, 10.4, 0xd8c8a8, 0x4a4a50);
    f.chair(x + 1.1, 10.4, Math.PI / 2, 0xa81e28, 0x8a8a90, x === 28.2);
    f.chair(x + 3.7, 10.4, -Math.PI / 2, 0xa81e28, 0x8a8a90);
  }

  buildCasinoFloor(b, {
    id: 'casino-royale',
    casinoName: 'Casino Royale',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'west', at: door, width: 6 },
    bare: ['west', 'east', 'north', 'south'],
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      trim: BRASS,
      cove: 0xff3a3a,
      wainscot: 0x3a1a10,
      upperWall: PURPLE,
      seat: 0x2a2a30,
      slotThemes: [0, 7, 5, 2, 6],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 1,
      wallFixtures: [
        { kind: 'cage', side: 'north', u: 41, w: 7 },
        { kind: 'atm', side: 'north', u: 33.6 },
      ],
      paths: [[x0 + 0.6, x1 - 1, -2, 2]],
      keepOut: [[17, 32, -12.6, -4.4], [16, 41, 9.2, z1]],
    },
    carpet: ['#4a1420', '#c8902a', '#6a3a98'],
    wall: 0x5a3a6a,
    ceiling: 0x2a1c12,
    light: 0xffc878,
    slots: { accent: '#ffcc33', topper: 0xffcc33, rows: [
      { x: 24, z: -15.8, count: 11, along: 'x', facing: 0 },
      { x: 24.6, z: 6.4, count: 9, along: 'x', facing: Math.PI },
    ] },
    slotLabel: 'Casino Royale Slots',
    tables: [
      { game: 'blackjack', x: 38.4, z: -10.8, label: 'Casino Royale Blackjack' },
      { game: 'blackjack', x: 43.8, z: -10.8, label: 'Casino Royale Blackjack' },
      { game: 'roulette', x: 38.4, z: -5.4, label: 'Casino Royale Roulette' },
      { game: 'craps', x: 44, z: -5.4, label: 'Casino Royale Craps' },
      { game: 'blackjack', x: 42.6, z: 5.6, label: 'Casino Royale Blackjack' },
    ],
    felt: 0x1a6a3a,
    guard: { kick: [-6, door] },
    pickups: [{ x: 31.2, y: 1.32, z: -10.3, amount: 5, label: 'Long Bar Pack' }],
    tourists: [
      { pts: [[4, 0], [34.8, 0], [34.8, 8], [34.8, 0]], prop: 'yard-drink' },
      { pts: [[46, 0], [15, 0], [34.8, 0]], prop: 'cig' },
    ],
  });

  f.draw((k) => {
    floorRect(k, swirls(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, 0.037, 3);
    ceilRect(k, mirror(), x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, CY - 0.06, 4.8);
    // strips of bulbs across the mirrors, and the purple soffit with its red line round the tables
    for (let z = z0 + 3; z < z1 - 1; z += 4.8) {
      k.box(vcMat(0.3, 0.8), BRASS, (x0 + x1) / 2, CY - 0.12, z, x1 - x0 - 1.4, 0.07, 0.16);
      for (let x = x0 + 1.4; x < x1 - 1; x += 0.8) k.box(glowMat(), 0xffe2a0, x, CY - 0.19, z, 0.1, 0.09, 0.1);
    }
    for (const [sx0, sx1, sz0, sz1] of [[35.4, 47, -13.6, -13], [35.4, 47, -3.2, -2.6], [35.4, 36, -13.6, -2.6], [46.4, 47, -13.6, -2.6]]) {
      k.box(vcMat(0.7), PURPLE, (sx0 + sx1) / 2, CY - 0.42, (sz0 + sz1) / 2, sx1 - sx0, 0.66, sz1 - sz0);
      k.box(glowMat(), 0xff2a3a, (sx0 + sx1) / 2, CY - 0.78, (sz0 + sz1) / 2, sx1 - sx0 + 0.04, 0.05, sz1 - sz0 + 0.04);
    }
    const look = { trim: BRASS } as Parameters<typeof chandelier>[5];
    for (const [x, z] of [[19, 0], [27.5, 0], [41.2, -8]] as Array<[number, number]>) chandelier(k, x, CY + 0.55, z, 0.85, look);
  });
  b.zone('Casino Royale Food Court (Casino)', 16, 41, 9, z1);
  f.finish('casino-royale', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: door, width: 6 }]));
}
