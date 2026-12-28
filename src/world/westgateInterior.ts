import * as THREE from 'three';
import { askewPassageWest, doorLineX } from './askewPassage';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { ball, limb, racehorse, singer } from './figureKit';
import { GUEST_SHIRTS, Kit, additiveMat, glassMat, glowMat, kitDoor, ropeLine, vcMat } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { mat } from './props';
import { flowerTex, flowerBall, ceilRect, floorRect, gateOf, paintMarble, pottedPalm } from './walkinKit';
import { lazyParts, prng } from './themedKit';
import { TvWall, type Shot } from './tvWall';
import { looksUsable } from './usable';
import { fixtureSpot, sportsbookCatalog } from './walkinFixtures';
import { ARMCHAIRS, BOOK, CASINO, DESKS, DOOR, LOBBY, PASSAGE, SCREEN, STATUE, TO_BOOK, TO_CASINO, atDoor, atScreen } from '../realMap/westgateFacts.ts';
import './westgateCatalogs';

/*
 * The Westgate inside, made for the true-size map from pictures of the rooms: the lobby of cream marble and gold, the bronze singer on his star in the
 * floor and the shut doors of the International Theater behind him; the casino under bronze mirrors hung with strings of crystal, over a navy carpet of
 * golden scrolls, the International Bar in the middle; and the SuperBook, a bow of screens 220 feet long over the betting windows, with rows of brown
 * armchairs and of race desks before it. World metres; where the rooms are: realMap/westgateFacts.ts.
 */
type V = readonly [number, number, number];
const IVORY = 0xf0e4cc;
const GOLD = 0xd2a44c;
const BRASS = 0xb98a3e;
const DARK_WOOD = 0x3a2012;
const NAVY = 0x16203c;
const CY = 6.2;
const SERIF = 'Georgia, "Times New Roman", serif';

const marble = (): THREE.MeshStandardMaterial => carpet('wg-marble', '#efe2c8', (ctx, S) => paintMarble(ctx, S, S, '#efe2c8', '#b9976a', 17, 16), 0.45);
/** Cream stone, a small black square set on its point at every corner. */
const stone = (): THREE.MeshStandardMaterial =>
  carpet('wg-stone', '#e9dcc2', (ctx, S, wrap) => {
    paintMarble(ctx, S, S, '#e9dcc2', '#cdb48c', 5, 18);
    ctx.strokeStyle = 'rgba(120,96,64,0.5)';
    ctx.lineWidth = 2;
    const a = S / 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * a, 0);
      ctx.lineTo(i * a, S);
      ctx.moveTo(0, i * a);
      ctx.lineTo(S, i * a);
      ctx.stroke();
      for (let j = 0; j < 3; j++) wrap(i * a, j * a, 22, (x, y) => {
        ctx.fillStyle = '#17130f';
        ctx.beginPath();
        for (const [dx, dy] of [[0, -17], [17, 0], [0, 17], [-17, 0]]) ctx.lineTo(x + dx, y + dy);
        ctx.closePath();
        ctx.fill();
      });
    }
  }, 0.4);
/** The star in the lobby's floor: a black ring, rays of gold and white. */
const star = (): THREE.MeshStandardMaterial =>
  carpet('wg-star', '#e9dcc2', (ctx, S) => {
    const c = S / 2;
    const disc = (r: number, f: string): void => {
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.arc(c, c, r * c, 0, 7);
      ctx.fill();
    };
    disc(1, '#17130f');
    disc(0.965, '#d9a640');
    disc(0.95, '#17130f');
    disc(0.6, '#efe4cc');
    for (const [n, far, near, f, g, turn] of [[12, 0.8, 0.62, '#f1e7d0', '#e3d3b0', Math.PI / 12], [12, 0.72, 0.4, '#d9a640', '#b9821f', 0], [12, 0.42, 0.3, '#f1e7d0', '#dccba4', Math.PI / 12]] as const) for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + turn;
      for (const s of [-1, 1]) {
        ctx.fillStyle = s > 0 ? f : g;
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.lineTo(c + Math.cos(t + (s * Math.PI) / n) * near * c, c + Math.sin(t + (s * Math.PI) / n) * near * c);
        ctx.lineTo(c + Math.cos(t) * far * c, c + Math.sin(t) * far * c);
        ctx.closePath();
        ctx.fill();
      }
    }
    disc(0.13, '#17130f');
    disc(0.1, '#d9b468');
  }, 0.4);
/** Navy, with scrolls of gold and bronze leaves as wide as a table. */
const scrolls = (): THREE.MeshStandardMaterial =>
  carpet('wg-floor', '#121a34', (ctx, S, wrap) => {
    const r = prng(41);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = ['#1c2850', '#0c1226', '#22305c', '#3a2c26'][i % 4];
      ctx.fillRect(r() * S, r() * S, 2.4, 2.4);
    }
    const leaf = (x: number, y: number, a: number, l: number, f: string): void => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(l * 0.3, -l * 0.42, l * 0.8, -l * 0.3, l, l * 0.06);
      ctx.bezierCurveTo(l * 0.7, -l * 0.02, l * 0.4, l * 0.18, 0, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18,20,40,0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(l * 0.08, -l * 0.02);
      ctx.quadraticCurveTo(l * 0.5, -l * 0.2, l * 0.9, l * 0.02);
      ctx.stroke();
      ctx.restore();
    };
    const scroll = (x: number, y: number, a: number, s: number, dir: 1 | -1): void => {
      const gold = ['#b9822f', '#8f5a22', '#cf9f4c', '#6f4420'];
      let [px, py] = [0, 0];
      for (let i = 0; i <= 46; i++) {
        const t = i / 46;
        const rr = (1 - t) ** 0.8 * 78 * s + 5;
        const b = a + dir * t * 10.4;
        const [qx, qy] = [x + Math.cos(b) * rr, y + Math.sin(b) * rr];
        if (i) {
          ctx.strokeStyle = i % 2 ? '#b9822f' : '#a8742a';
          ctx.lineWidth = (13 - t * 8) * s;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(qx, qy);
          ctx.stroke();
          if (i % 4 === 1 && t < 0.72) for (const o of [0.5, 1.2]) leaf(qx, qy, b + dir * (Math.PI / 2 - o), (70 - t * 40) * s, gold[(i + (o > 1 ? 1 : 0)) % 4]);
        }
        [px, py] = [qx, qy];
      }
      ctx.fillStyle = '#cf9f4c';
      ctx.beginPath();
      ctx.arc(px, py, 9 * s, 0, 7);
      ctx.fill();
    };
    // under the gold a second growth of leaves, grey as slate
    for (let i = 0; i < 26; i++) {
      const [x, y, a, l] = [r() * S, r() * S, r() * 7, 40 + r() * 26];
      wrap(x, y, 70, (px, py) => leaf(px, py, a, l, i % 3 ? '#3a4a72' : '#5a5a62'));
    }
    for (const [x, y, a, s, d] of [[128, 128, 0.4, 1.1, 1], [384, 128, 2.7, 1.1, -1], [128, 384, 3.6, 1.1, -1], [384, 384, 5.8, 1.1, 1], [256, 256, 1.2, 0.6, 1], [0, 0, 4.4, 0.6, -1], [256, 0, 2, 0.5, 1], [0, 256, 0.6, 0.5, -1]] as const) wrap(x, y, 124 * s, (px, py) => scroll(px, py, a, s, d));
  });
/** The SuperBook's floor: almost black blue, clouds of rust and of slate on it as if brushed on. */
const flecks = (): THREE.MeshStandardMaterial =>
  carpet('wg-flecks', '#151a2a', (ctx, S, wrap) => {
    const r = prng(9);
    // each cloud: short strokes side by side, all one way, thinner toward its edge
    for (let i = 0; i < 46; i++) {
      const [x, y, w, h] = [r() * S, r() * S, 34 + r() * 60, 12 + r() * 22];
      const c = ['#8a4420', '#2c3a60', '#a4562a', '#3a4a74', '#0a0e1a', '#6a3218'][i % 6];
      for (let q = 0; q < 34; q++) {
        const [a, d] = [r() * 7, r() ** 0.7];
        const [px, py, l] = [x + Math.cos(a) * w * d, y + Math.sin(a) * h * d, 5 + r() * 12];
        ctx.globalAlpha = 0.75 - d * 0.5;
        ctx.fillStyle = c;
        wrap(px, py, 20, (ax, ay) => ctx.fillRect(ax - l / 2, ay, l, 2.2));
      }
    }
    ctx.globalAlpha = 1;
  });
/** Bronze mirrors in gold bars: what the ceiling shows of the lights below, painted in. */
const mirrors = (): THREE.MeshStandardMaterial =>
  carpet('wg-mirrors', '#2a1c12', (ctx, S) => {
    const r = prng(27);
    const n = 4;
    const a = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const g = ctx.createLinearGradient(i * a, j * a, i * a + a, j * a + a);
      const [p, q] = [r(), r()];
      g.addColorStop(0, `rgb(${70 + p * 46},${48 + p * 34},${30 + p * 20})`);
      g.addColorStop(0.5, `rgb(${118 + q * 50},${86 + q * 36},${54 + q * 20})`);
      g.addColorStop(1, `rgb(${58 + q * 30},${40 + q * 20},${26 + q * 12})`);
      ctx.fillStyle = g;
      ctx.fillRect(i * a, j * a, a, a);
      for (let q2 = 0; q2 < 7; q2++) {
        ctx.fillStyle = ['rgba(255,214,140,0.5)', 'rgba(255,240,210,0.55)', 'rgba(120,150,255,0.28)', 'rgba(255,120,90,0.25)'][q2 % 4];
        ctx.beginPath();
        ctx.ellipse((i + 0.1 + r() * 0.8) * a, (j + 0.1 + r() * 0.8) * a, 2 + r() * 7, 1.5 + r() * 2.5, 0.6, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = '#c89a4c';
      ctx.lineWidth = 5;
      ctx.strokeRect(i * a, j * a, a, a);
    }
  }, 0.3);

/** The singer as posters show him: a head of black hair and its sideburns, glasses or none, a white collar that stands up. */
function king(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string, glasses: boolean, suit: string, words?: [string, string]): void {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h * 0.4, 4, w / 2, h * 0.4, h * 0.6);
  g.addColorStop(0, 'rgba(255,240,200,0.4)');
  g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h * 0.44);
  const u = Math.min(w, h) / 100;
  ctx.scale(u, u);
  const shape = (f: string, pts: readonly number[][]): void => {
    ctx.fillStyle = f;
    ctx.beginPath();
    for (const p of pts) p.length === 2 ? ctx.lineTo(p[0], p[1]) : ctx.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    ctx.closePath();
    ctx.fill();
  };
  // shoulders and the open collar
  shape(suit, [[-40, 62], [-38, 36, -22, 28, -12, 24], [12, 24], [22, 28, 38, 36, 40, 62]]);
  shape('#d8a57e', [[-9, 14], [9, 14], [11, 26], [0, 50], [-11, 26]]);
  shape('#f6f0e2', [[-10, 24], [-24, 6], [-19, 32], [-4, 46]]);
  shape('#f6f0e2', [[10, 24], [24, 6], [19, 32], [4, 46]]);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    ctx.fillStyle = i % 2 ? '#d9b04a' : '#c23b3b';
    ctx.beginPath();
    ctx.arc(s * (14 + i * 4), 42 + i * 4, 1.7, 0, 7);
    ctx.fill();
  }
  // the face, the hair over it
  shape('#e0b088', [[-15, -14], [-16, 6, -9, 20, 0, 21], [9, 20, 16, 6, 15, -14], [10, -28, -10, -28, -15, -14]]);
  shape('#14100e', [[-17, 6], [-20, -20, -16, -34, 2, -36], [20, -37, 22, -18, 17, 6], [12, 4], [13, -10], [6, -20, -4, -14, -12, -12], [-12, 4]]);
  shape('#14100e', [[-10, -20], [-4, -40, 18, -38, 15, -16], [10, -24, 0, -24, -10, -20]]);
  ctx.strokeStyle = '#7a3a2a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, 12);
  ctx.quadraticCurveTo(1, 15, 6, 10);
  ctx.stroke();
  if (glasses) {
    for (const s of [-1, 1]) shape('#b8862c', [[s * 1.5, -7], [s * 14, -8], [s * 13, 3], [s * 4, 3]]);
    for (const s of [-1, 1]) shape('#2a1a10', [[s * 3, -5.6], [s * 12.6, -6.4], [s * 11.8, 1.6], [s * 4.8, 1.8]]);
  } else for (const s of [-1, 1]) {
    ctx.fillStyle = '#1b1512';
    ctx.fillRect(s * 7 - 4, -7.5, 8, 1.8);
    ctx.beginPath();
    ctx.ellipse(s * 7, -3, 2.6, 1.5, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  if (words) {
    ctx.fillStyle = 'rgba(12,8,6,0.82)';
    ctx.fillRect(0, h * 0.8, w, h * 0.2);
    ctx.fillStyle = '#ffe2a0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(h * 0.075)}px ${SERIF}`;
    ctx.fillText(words[0], w / 2, h * 0.86, w * 0.92);
    ctx.fillStyle = '#ffffff';
    ctx.font = `${Math.round(h * 0.052)}px ${SERIF}`;
    ctx.fillText(words[1], w / 2, h * 0.94, w * 0.92);
  }
}

/** A round column of cream marble, gold at its foot and its head. Solid. */
function pillar(f: Fitout, x: number, z: number, h: number, r = 0.42): void {
  f.solid(x - r, x + r, z - r, z + r, h, (k) => {
    k.add(new THREE.CylinderGeometry(r, r, h, 20, 1, true), marble(), 0xffffff, x, h / 2, z);
    for (const [y, tall, a, b] of [[0.12, 0.24, 1.3, 1.36], [0.31, 0.14, 1.12, 1.24], [h - 0.55, 0.3, 1.34, 1.06], [h - 0.3, 0.2, 1.5, 1.4], [h - 0.86, 0.06, 1.1, 1.1]] as const) k.cyl(vcMat(0.28, 0.8), GOLD, x, y, z, r * a, r * b, tall, 20);
  });
}
/** A gold ring moulded into a ceiling. */
function ring(k: Kit, x: number, y: number, z: number, r: number, t: number): void {
  const g = new THREE.TorusGeometry(r, t, 6, 56);
  g.rotateX(Math.PI / 2);
  k.add(g, vcMat(0.3, 0.75), GOLD, x, y, z);
}
/** Strings of crystal hung from (ax, az) to (bx, bz) under a ceiling, one beside the other, a glint every hand's breadth. */
function swoop(k: Kit, ax: number, az: number, bx: number, bz: number, y: number, sag: number, strings = 3): void {
  const len = Math.hypot(bx - ax, bz - az);
  const [nx, nz] = [-(bz - az) / len, (bx - ax) / len];
  const n = Math.round(len / 0.24);
  for (let s = 0; s < strings; s++) for (let i = 0; i <= n; i++) {
    const t = i / n;
    const o = (s - (strings - 1) / 2) * 0.17 * Math.sin(t * Math.PI);
    const d = 0.05 + ((i * 7 + s * 3) % 4) * 0.012;
    k.box(glowMat(), [0xfff3d6, 0xffe0a8, 0xffffff, 0xe8d0a0][(i + s) % 4], ax + (bx - ax) * t + nx * o, y - 4 * t * (1 - t) * (sag + s * 0.12), az + (bz - az) * t + nz * o, d, d * 1.5, d, i);
  }
}

// ---------------------------------------------------------------- the lobby

export function buildWestgateLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  const f = new Fitout(b, 'Westgate', [1024, 1100]);
  // the wall with the doors' passage in it
  const wall = mat(IVORY, 0.7);
  for (const [a, e] of [[z0, PASSAGE.z0], [PASSAGE.z1, z1]]) b.box(x0 + 0.2, 0, (a + e) / 2, 0.4, h, e - a, wall, true);
  b.box(x0 + 0.2, PASSAGE.h, (PASSAGE.z0 + PASSAGE.z1) / 2, 0.4, h - PASSAGE.h, PASSAGE.z1 - PASSAGE.z0, wall, true);

  // ---- the singer on his star
  const [sx, sz] = STATUE;
  const look = Math.atan2(DOOR.x - sx, DOOR.z - sz);
  b.collider(sx - 1.4, sx + 1.4, sz - 1.4, sz + 1.4, 0, 0.3, true);
  b.collider(sx - 0.72, sx + 0.72, sz - 0.72, sz + 0.72, 0, 1, true);
  const bronze = f.sheet.text(360, 130, 'ELVIS PRESLEY', '#ffe2a0', '#4a3016', SERIF, 'JULY 31, 1969  •  636 SHOWS, EVERY ONE SOLD OUT', '#b98a3e');
  f.draw((k) => {
    const disc = new THREE.CircleGeometry(5.4, 56);
    disc.rotateX(-Math.PI / 2);
    k.add(disc, star(), 0xffffff, sx, 0.036, sz);
    k.cyl(vcMat(0.25, 0.2), 0x1a1512, sx, 0.15, sz, 1.5, 1.56, 0.3, 40);
    k.cyl(vcMat(0.3, 0.8), GOLD, sx, 0.29, sz, 1.52, 1.52, 0.03, 40);
    k.cyl(vcMat(0.25, 0.2), 0x2a211b, sx, 0.64, sz, 0.66, 0.74, 0.7, 28);
    k.cyl(vcMat(0.3, 0.8), GOLD, sx, 0.98, sz, 0.7, 0.7, 0.05, 28);
  });
  f.draw((k, _p, sheet) => {
    k.at(sx, 1.0, sz, look, () => singer(k));
    k.at(sx, 0, sz, look, () => {
      k.box(vcMat(0.35, 0.6), 0x4a3016, 0, 0.62, 0.72, 0.98, 0.4, 0.06, 0, -0.12);
      sheet.quad(k, bronze, 0, 0.63, 0.77, 0.92, 0.34, 0);
    });
  });
  const said = [
    'The plate: “He opened here on July 31, 1969, and played this hotel until December 1976: 636 shows, all sold out.” Lou has never sold out of anything.',
    'The plate says they put him up in 1978. He is bronze, he has not moved since, and people still wait for him to.',
  ];
  let turn = 0;
  const [ux, uz] = [Math.sin(look), Math.cos(look)];
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(sx + ux * 2.2, 0, sz + uz * 2.2), radius: 1.7, label: 'The bronze singer', hint: 'read the plate', say: () => said[turn++ % said.length] });

  // ---- the theatre's doors behind him, shut, and what hangs round them
  const tz = z0 + 0.4;
  const dark = f.sheet.text(420, 84, 'NO SHOW TODAY', '#fff2d8', '#7a1420', SERIF, 'THE DOORS OPEN WHEN THE BAND DOES');
  const marquee = f.sheet.text(900, 120, 'INTERNATIONAL THEATER', '#ffe2a0', '#3a0e14', SERIF, undefined, '#d2a44c');
  const photos = ([
    ['#5a1a24', true, '#f4efe2', ['OPENING NIGHT', 'July 31, 1969']], ['#1c2f5a', false, '#f4efe2', ['THE INTERNATIONAL', '30 floors, 1,512 rooms, 1969']], ['#1f4a3c', true, '#20264a', ['TWO SHOWS A NIGHT', 'Seven nights a week, 1970']],
    ['#6a4a1c', false, '#8a1f2a', ['THE LAST ONE', 'December 12, 1976']],
  ] as const).map(([bg, glasses, suit, words]) => f.sheet.add(236, 300, (ctx, w, hh) => king(ctx, w, hh, bg, glasses, suit, [...words] as [string, string])));
  const portrait = f.sheet.add(330, 426, (ctx, w, hh) => king(ctx, w, hh, '#2b4a86', false, '#f6f0e2'));
  const mono = f.sheet.add(128, 128, (ctx, w) => {
    ctx.fillStyle = '#1a1512';
    ctx.fillRect(0, 0, w, w);
    ctx.strokeStyle = '#d2a44c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, 54, 0, 7);
    ctx.stroke();
    ctx.fillStyle = '#e8c878';
    ctx.font = `bold 78px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('W', w / 2, w / 2 + 6);
  });
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.5), 0x3a0e14, sx, 2.3, tz + 0.06, 10.6, 4.6, 0.12);
    k.box(vcMat(0.4), 0x3a0e14, sx, 4.75, tz + 0.5, 10.4, 1.15, 0.9);
    k.box(vcMat(0.3, 0.8), GOLD, sx, 4.14, tz + 0.52, 10.6, 0.1, 1);
    k.box(vcMat(0.3, 0.8), GOLD, sx, 5.36, tz + 0.52, 10.6, 0.1, 1);
    for (let i = 0; i < 34; i++) for (const y of [4.26, 5.24]) ball(k, glowMat(), i % 2 ? 0xffe2a0 : 0xfff6dc, [sx - 5.05 + i * 0.306, y, tz + 0.98], [0.045, 0.045, 0.045], 6);
    sheet.quad(k, marquee, sx, 4.75, tz + 0.97, 7, 0.86, 0);
    for (const [i, dx] of [-3.3, 0, 3.3].entries()) {
      const x = sx + dx;
      for (const s of [-1, 1]) {
        k.box(vcMat(0.45), 0x5a2a18, x + s * 0.62, 1.75, tz + 0.16, 1.2, 3.4, 0.1);
        k.box(vcMat(0.3, 0.75), GOLD, x + s * 0.62, 2.5, tz + 0.22, 0.8, 1.3, 0.02);
        k.box(vcMat(0.45), 0x6e3520, x + s * 0.62, 2.5, tz + 0.235, 0.7, 1.2, 0.02);
        k.box(vcMat(0.3, 0.75), GOLD, x + s * 0.62, 0.85, tz + 0.22, 0.8, 0.9, 0.02);
        k.box(vcMat(0.45), 0x6e3520, x + s * 0.62, 0.85, tz + 0.235, 0.7, 0.8, 0.02);
        k.cyl(vcMat(0.25, 0.85), GOLD, x + s * 0.12, 1.35, tz + 0.28, 0.025, 0.025, 0.7, 8);
      }
      for (const s of [-1, 1]) k.box(vcMat(0.3, 0.75), GOLD, x + s * 1.3, 1.8, tz + 0.18, 0.12, 3.6, 0.14);
      k.box(vcMat(0.3, 0.75), GOLD, x, 3.56, tz + 0.18, 2.72, 0.12, 0.14);
      kitDoor(k, x, tz + 0.2, 0, 1.5, 2, 'the theatre is shut until its next show; a plate on it says so');
      if (i === 1) sheet.quad(k, dark, x, 2.06, tz + 0.26, 1.9, 0.38, 0); // (over the handles)
    }
    ropeLine(k, sx - 5, tz + 1.4, sx + 5, tz + 1.4, GOLD);
  });
  b.collider(sx - 5, sx + 5, tz + 1.3, tz + 1.5, 0, 0.9, true);
  // the portrait on black cloth, a red runner to it, flowers either side
  const px = 1872.4;
  const roses = (): THREE.CanvasTexture => flowerTex(['#c81e2e', '#e8303a', '#a0121e'], '#24542a', 8);
  f.draw((k, _p, sheet) => {
    for (let i = 0; i < 15; i++) k.cyl(vcMat(0.95), i % 2 ? 0x121014 : 0x1c191e, px - 2.1 + i * 0.3, 2.2, tz + 0.12, 0.17, 0.17, 4.4, 8);
    k.box(vcMat(0.3, 0.8), GOLD, px, 4.42, tz + 0.18, 4.6, 0.12, 0.2);
    k.box(vcMat(0.3, 0.8), GOLD, px, 2.45, tz + 0.36, 2.06, 2.6, 0.08);
    sheet.quad(k, portrait, px, 2.45, tz + 0.41, 1.86, 2.4, 0);
    k.box(vcMat(0.95), 0x9a1420, px, 0.045, tz + 2.2, 2.2, 0.02, 4);
    for (const s of [-1, 1]) {
      k.cyl(vcMat(0.6), 0xf2ece0, px + s * 1.75, 0.45, tz + 0.8, 0.2, 0.3, 0.9, 14);
      k.cyl(vcMat(0.6), 0xf2ece0, px + s * 1.75, 1, tz + 0.8, 0.34, 0.16, 0.26, 14);
      flowerBall(k, px + s * 1.75, 1.42, tz + 0.8, 0.42, roses());
    }
    ropeLine(k, px - 1.7, tz + 1.7, px + 1.7, tz + 1.7, GOLD);
  });
  b.collider(px - 2.1, px + 2.1, tz, tz + 1.75, 0, 0.95, true);
  // four photographs along the casino's wall and beside the doors
  const frame = (x: number, z: number, ry: number, cell: (typeof photos)[number]): void => f.draw((k, _p, sheet) => {
    k.at(x, 0, z, ry, () => {
      k.box(vcMat(0.35, 0.75), GOLD, 0, 2.15, 0.05, 1.58, 1.98, 0.08);
      sheet.quad(k, cell, 0, 2.15, 0.1, 1.42, 1.81, 0);
      k.box(glowMat(), 0xffe8c0, 0, 3.3, 0.24, 0.8, 0.04, 0.05);
      k.box(vcMat(0.3, 0.8), GOLD, 0, 3.34, 0.14, 0.86, 0.05, 0.26);
    });
  });
  frame(x1 - 0.1, -2332.4, -Math.PI / 2, photos[0]);
  frame(x1 - 0.1, -2329, -Math.PI / 2, photos[1]);
  frame(x0 + 0.4, -2332.4, Math.PI / 2, photos[2]);
  frame(x0 + 0.4, -2328.4, Math.PI / 2, photos[3]);

  // ---- the front desk, the way on, somewhere to sit
  f.desk(1861.4, z1 - 2.1, Math.PI, 14, { body: 0x6a4424, top: 0x2a211b, line: 0xffd08a, back: 0xe2d0aa, shirt: 0xf4efe6, vest: 0x1c2a4a }, { text: 'WESTGATE', sub: 'REGISTRATION  •  2,956 ROOMS, ALL OF THEM WARM', fg: '#ffe2a0', bg: '#1c2a4a', family: SERIF });
  // the wall behind the desk: gold ribs, and a rack of keys to either side of the name
  f.draw((k) => {
    const back = z1 - 2.1 + 1.36 - 0.05;
    for (let x = 1854.7; x < 1868.2; x += 0.8) if (Math.abs(x - 1861.4) > 2.4) k.box(vcMat(0.3, 0.8), GOLD, x, 1.72, back, 0.05, 3.3, 0.03);
    for (const cx of [1857, 1865.8]) {
      k.box(vcMat(0.45), DARK_WOOD, cx, 2.35, back - 0.06, 3.3, 1.34, 0.12);
      for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) {
        k.box(vcMat(0.6), 0x140c08, cx - 1.485 + i * 0.27, 1.83 + j * 0.26, back - 0.125, 0.22, 0.2, 0.02);
        if ((i * 5 + j * 3) % 7 < 4) k.box(vcMat(0.25, 0.85), GOLD, cx - 1.485 + i * 0.27, 1.8 + j * 0.26, back - 0.145, 0.05, 0.12, 0.02);
      }
    }
  });
  const on = f.sheet.text(760, 92, 'CASINO  •  SUPERBOOK', '#ffe2a0', '#1a1512', SERIF, undefined, '#d2a44c');
  f.draw((k, _p, sheet) => {
    // the casino's wall seen from here: marble, a dado, the name of what is behind
    const mid = TO_CASINO.z;
    for (const [a, e] of [[z0 + 0.4, mid - TO_CASINO.half], [mid + TO_CASINO.half, z1 - 0.4]]) {
      facing(k, marble(), x1 - 0.06, h / 2, (a + e) / 2, e - a, h, -Math.PI / 2, 3);
      k.box(vcMat(0.3, 0.8), GOLD, x1 - 0.09, 1.0, (a + e) / 2, 0.06, 0.1, e - a);
      k.box(vcMat(0.3, 0.8), GOLD, x1 - 0.12, h - 0.35, (a + e) / 2, 0.16, 0.3, e - a);
    }
    facing(k, marble(), x1 - 0.06, (4.2 + h) / 2, mid, TO_CASINO.half * 2, h - 4.2, -Math.PI / 2, 3);
    k.box(vcMat(0.3, 0.8), GOLD, x1 - 0.12, h - 0.35, mid, 0.16, 0.3, TO_CASINO.half * 2);
    for (const s of [-1, 1]) k.box(vcMat(0.3, 0.8), GOLD, x1 - 0.12, 2.1, mid + s * (TO_CASINO.half + 0.08), 0.2, 4.2, 0.16);
    k.box(vcMat(0.3, 0.8), GOLD, x1 - 0.12, 4.28, mid, 0.2, 0.16, TO_CASINO.half * 2 + 0.32);
    k.box(vcMat(0.4), 0x1a1512, x1 - 0.18, 5.35, mid, 0.16, 1, 7.1);
    sheet.quad(k, on, x1 - 0.27, 5.35, mid, 6.8, 0.82, -Math.PI / 2);
    // and marble on the three other walls
    facing(k, marble(), (x0 + x1) / 2, h / 2, z0 + 0.41, x1 - x0 - 0.8, h, 0, 3);
    facing(k, marble(), (x0 + x1) / 2, h / 2, z1 - 0.41, x1 - x0 - 0.8, h, Math.PI, 3);
    for (const [a, e] of [[z0 + 0.4, PASSAGE.z0], [PASSAGE.z1, z1 - 0.4]]) facing(k, marble(), x0 + 0.41, h / 2, (a + e) / 2, e - a, h, Math.PI / 2, 3);
    facing(k, marble(), x0 + 0.41, (PASSAGE.h + h) / 2, (PASSAGE.z0 + PASSAGE.z1) / 2, PASSAGE.z1 - PASSAGE.z0, h - PASSAGE.h, Math.PI / 2, 3);
    sheet.quad(k, mono, x0 + 0.44, 5.7, (PASSAGE.z0 + PASSAGE.z1) / 2, 1.5, 1.5, Math.PI / 2);
  });
  for (const [x, z] of [[1856.6, -2333.2], [1869.2, -2333.2], [1856.6, -2317.4], [1869.2, -2317.4], [1856.6, -2312.6], [1869.2, -2312.6]] as const) pillar(f, x, z, h);
  f.draw((k) => {
    // rings of gold over the star and over the desk, lamps in the inner one
    for (const [x, z, r] of [[sx, sz, 5], [sx, -2315, 4]] as const) {
      const lid = new THREE.CircleGeometry(r, 48);
      lid.rotateX(Math.PI / 2);
      k.add(lid, glowMat(), 0xd8c49c, x, h - 0.075, z);
      ring(k, x, h - 0.08, z, r, 0.12);
      ring(k, x, h - 0.07, z, r * 0.8, 0.06);
      const halo = new THREE.RingGeometry(r * 0.8, r, 48);
      halo.rotateX(Math.PI / 2);
      k.add(halo, glowMat(), 0xffe9c0, x, h - 0.08, z);
    }
    // the chandelier: three hoops of crystal
    for (const [r, y] of [[1.9, 6.4], [1.35, 5.9], [0.8, 5.45]] as const) {
      ring(k, sx, y, sz, r, 0.03);
      const n = Math.round(r * 24);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        k.box(glowMat(), i % 3 ? 0xffe9c0 : 0xffffff, sx + Math.cos(a) * r, y - 0.2 - (i % 2) * 0.05, sz + Math.sin(a) * r, 0.05, 0.36, 0.05, -a);
      }
    }
    k.cyl(vcMat(0.3, 0.8), GOLD, sx, 6.4, sz, 0.04, 0.04, 2, 8);
  });
  f.sofa(x0 + 1.2, -2313.4, Math.PI / 2, 3.4, 0x7a1420, 0x5a3a1c, [0.6]);
  f.lowTable(x0 + 2.6, -2313.4, 0x2a211b, GOLD);
  for (const [x, z, r] of [[1873.6, -2315.4, Math.PI], [1873.6, -2311.6, 0]] as const) f.chair(x, z, r, 0x1c2a4a, 0x5a3a1c, r === 0);
  f.lowTable(1873.6, -2313.5, 0x2a211b, GOLD);
  f.draw((k) => {
    for (const [x, z] of [[x0 + 1.1, -2317.6], [x0 + 1.1, -2325.9], [x1 - 1.1, -2316.8], [x1 - 1.1, -2327.1]] as const) pottedPalm(k, x, z, 2.8, 0xc8a05a);
  });
  for (const [x, z] of [[x0 + 1.1, -2317.6], [x0 + 1.1, -2325.9], [x1 - 1.1, -2316.8], [x1 - 1.1, -2327.1]]) b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 1.2, true);
  // (the passage counts as the lobby: from there it is seen whole)
  f.finish('westgate-lobby', gateOf(PASSAGE.x0, x1, z0, z1, h, [{ side: 'west', at: (PASSAGE.z0 + PASSAGE.z1) / 2, width: PASSAGE.z1 - PASSAGE.z0 }, { side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2 }]));
}
/** An upright sheet of a tiled picture that repeats every `tile` metres. */
function facing(k: Kit, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, ry: number, tile: number): void {
  const p = new THREE.PlaneGeometry(w, h);
  const uv = p.getAttribute('uv') as THREE.BufferAttribute;
  for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * (w / tile), uv.getY(q) * (h / tile));
  p.rotateY(ry);
  k.add(p, m, 0xffffff, x, y, z);
}

// ---------------------------------------------------------------- the casino

export function buildWestgateCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, 'Westgate', [1024, 720]);
  const [inX0, inX1, inZ0, inZ1] = [x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6];
  const [bx, bz, br] = [TO_BOOK.x, -2330, 3.6];
  const BAR: BarLook = { top: 0x2a211b, front: 0x6a4424, trim: GOLD, stool: 0x1c2a4a, glow: 0xffc46a, bartender: [0xf4efe6, 0x1c2a4a] };
  f.bar(bx, bz, br * 2, 0, BAR, 'wg-intl', 'International Bar (Westgate)', 'bourbon and banana, milk on the rocks', 63);
  const pillars: [number, number][] = [[1885, -2326], [1894, -2318], [1906.4, -2318], [1915, -2326], [1894, -2306], [1906.4, -2306], [1894, -2294.6], [1906.4, -2294.6], [1924, -2326]];
  for (const [x, z] of pillars) pillar(f, x, z, CY);

  buildCasinoFloor(b, {
    id: 'westgate',
    casinoName: 'Westgate',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'south', at: TO_BOOK.x, width: TO_BOOK.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      ceil: 0x3a2818,
      trim: GOLD,
      cove: 0xffc46a,
      wainscot: 0x4a2c18,
      upperWall: 0xd9c49a,
      seat: 0x5a1a22,
      slotThemes: [1, 4, 2, 6, 0, 7],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.95,
      wallFixtures: [
        { kind: 'cage', side: 'east', u: -2306, w: 10 },
        { kind: 'atm', side: 'south', u: 1882 },
        { kind: 'atm', side: 'north', u: 1911 },
      ],
      paths: [[inX0, inX1, TO_CASINO.z - 3, TO_CASINO.z + 3], [TO_BOOK.x - 4.6, TO_BOOK.x + 4.6, TO_CASINO.z, inZ1]],
      keepOut: [[1903, x1, TO_CASINO.z + 2, z1], [bx - 5.8, bx + 5.8, bz - 5.8, bz + 5.8], ...pillars.map(([x, z]): [number, number, number, number] => [x - 1, x + 1, z - 1, z + 1])],
    },
    carpet: ['#121a34', '#c99a45', '#8a5526'],
    wall: 0xd9c49a,
    ceiling: 0x3a2818,
    light: 0xffdca8,
    slots: { accent: '#ffce6a', topper: 0xd2a44c, rows: [
      { x: 1886, z: -2313.1, count: 8, along: 'x', facing: Math.PI },
      { x: 1886, z: -2312, count: 8, along: 'x', facing: 0 },
      { x: 1886, z: -2301.6, count: 8, along: 'x', facing: Math.PI },
      { x: 1886, z: -2300.5, count: 8, along: 'x', facing: 0 },
    ] },
    slotLabel: 'Westgate Slots',
    tables: [
      { game: 'blackjack', x: 1910.6, z: -2314.6, label: 'Westgate Blackjack' },
      { game: 'roulette', x: 1918.8, z: -2314.6, label: 'Westgate Roulette' },
      { game: 'craps', x: 1910.6, z: -2308.6, label: 'Westgate Craps' },
      { game: 'blackjack', x: 1918.8, z: -2308.6, label: 'Westgate Blackjack' },
      { game: 'blackjack', x: 1910.6, z: -2302.6, label: 'Westgate Blackjack' },
      { game: 'craps', x: 1918.8, z: -2302.6, label: 'Westgate Craps' },
      { game: 'blackjack', x: 1910.6, z: -2296.6, label: 'Westgate Blackjack' },
      { game: 'roulette', x: 1918.8, z: -2296.6, label: 'Westgate Roulette' },
    ],
    felt: 0x14604a,
    guard: { kick: atDoor(0, 2) as [number, number] },
    pickups: [{ x: bx - 2.6, y: 1.3, z: bz + br + 0.5, amount: 5, label: 'Sold Out Pack' }],
    tourists: [
      { pts: [[1880, -2321], [1898, -2321], [1902.6, -2319], [1902.6, -2286], [1902.6, -2319], [1898, -2321]], prop: 'yard-drink' },
      { pts: [[1879.4, -2323.2], [1893, -2323.2]], prop: 'bag' },
      { pts: [[1897.6, -2316], [1897.6, -2284]], prop: 'cig' },
    ],
  });

  const superbook = f.sheet.add(1000, 170, (ctx, w, hh) => {
    ctx.fillStyle = '#0d0c0e';
    ctx.fillRect(0, 0, w, hh);
    gilt(ctx, 'SUPERBOOK', w / 2, hh / 2 + 4, 132, w * 0.9);
  });
  // the hotel as it was the year it opened, over the far end of the aisle
  const mural = f.sheet.add(620, 250, (ctx, w, hh) => {
    const g = ctx.createLinearGradient(0, 0, 0, hh);
    for (const [t, c] of [[0, '#141a44'], [0.55, '#7a3a5a'], [0.8, '#f0a050'], [1, '#ffd890']] as const) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#5a3450';
    ctx.beginPath();
    for (const [x, y] of [[0, 178], [60, 150], [130, 172], [210, 140], [300, 168], [400, 146], [480, 170], [560, 150], [620, 166], [620, 250], [0, 250]]) ctx.lineTo(x, y);
    ctx.fill();
    // the three wings, white piers between dark windows
    for (const [x, wide, top, lean] of [[150, 190, 62, -10], [340, 150, 50, 8], [306, 44, 44, 0]]) {
      ctx.fillStyle = '#f2e8d4';
      ctx.beginPath();
      for (const [px, py] of [[x, top + (lean < 0 ? 10 : 0)], [x + wide, top + (lean > 0 ? 10 : 0)], [x + wide, 196], [x, 196]]) ctx.lineTo(px, py);
      ctx.fill();
      ctx.fillStyle = '#3a2f4a';
      for (let i = 6; i < wide - 6; i += 9) ctx.fillRect(x + i, top + 18, 4.4, 170 - top + 4);
    }
    ctx.fillStyle = '#2a1c2c';
    ctx.fillRect(0, 196, w, 60);
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(110, 186, 430, 14);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 3 ? '#ffe2a0' : '#ff8a70';
      ctx.fillRect(6 + i * 10.3, 206 + ((i * 7) % 5) * 7, 5, 2);
    }
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `bold 25px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('THE INTERNATIONAL, 1969', w / 2, 33);
  });
  const intl = f.sheet.text(560, 72, 'INTERNATIONAL BAR', '#ffe2a0', '#1c2a4a', SERIF, undefined, '#d2a44c');
  const banks = (['VIVA LAS NAPS', 'BLUE SUEDE PAWS', 'THE KING’S CUSHION', 'HOUND DOG? NO.'] as const).map((t, i) => f.sheet.text(500, 90, t, ['#ffe27a', '#ffffff', '#ffd9a0', '#ffe27a'][i], ['#7a1220', '#1c3f8a', '#4a1f6a', '#0f4a3a'][i], '"Arial Black", Impact, sans-serif', undefined, '#d2a44c'));
  f.draw(() => void scrolls());
  f.draw(() => void mirrors());
  f.draw((k) => {
    floorRect(k, scrolls(), inX0, inX1, inZ0, inZ1, 0.037, 4.4);
    ceilRect(k, mirrors(), inX0, inX1, inZ0, inZ1, CY - 0.12, 6.4);
  });
  f.draw((k, _p, sheet) => {
    // the bar's ring and the gold globe over it
    ring(k, bx, 3.1, bz, 2.86, 0.06);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      k.box(vcMat(0.4), 0x1c2a4a, bx + Math.cos(a) * 2.9, 3.5, bz + Math.sin(a) * 2.9, 0.1, 0.62, 4.1, -a);
      sheet.quad(k, intl, bx + Math.cos(a) * 2.96, 3.5, bz + Math.sin(a) * 2.96, 3.9, 0.5, Math.PI / 2 - a);
      k.cyl(vcMat(0.3, 0.8), GOLD, bx + Math.cos(a) * 2.9, (3.8 + CY) / 2, bz + Math.sin(a) * 2.9, 0.025, 0.025, CY - 3.8, 6);
    }
    for (const [rx, rz] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2], [Math.PI / 4, 0], [-Math.PI / 4, 0]]) {
      const g = new THREE.TorusGeometry(0.95, 0.028, 5, 32);
      g.rotateX(rx);
      g.rotateZ(rz);
      g.rotateX(0.35);
      k.add(g, vcMat(0.25, 0.85), GOLD, bx, 4.75, bz);
    }
    ball(k, vcMat(0.3, 0.3), 0x274a86, [bx, 4.75, bz], [0.86, 0.86, 0.86], 20);
    k.cyl(vcMat(0.3, 0.8), GOLD, bx, 5.95, bz, 0.04, 0.04, 0.6, 6);
  });
  // crystal: strings from over the bar to the walls and down both aisles
  for (let i = 0; i < 8; i++) f.draw((k) => {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    swoop(k, bx + Math.cos(a) * 1.2, bz + Math.sin(a) * 1.2, bx + Math.cos(a) * 7.6, bz + Math.sin(a) * 7.6, CY - 0.16, 0.7);
  });
  for (const [x, z, ex, ez] of [[1878.6, -2322, 1885.4, -2322], [1885.4, -2322, 1892.6, -2322], [1900, -2317, 1900, -2310.6], [1900, -2310.6, 1900, -2304.2], [1900, -2304.2, 1900, -2297.8], [1900, -2297.8, 1900, -2291.4]] as const) f.draw((k) => {
    const [mx, mz] = [(x + ex) / 2, (z + ez) / 2];
    // (the strings run the way the aisle does)
    const across = z === ez;
    for (const s of [-1.5, 0, 1.5]) swoop(k, x + (across ? 0 : s), z + (across ? s : 0), ex + (across ? 0 : s), ez + (across ? s : 0), CY - 0.16, 0.55, 2);
    // a lit bowl in the middle of each
    ring(k, mx, CY - 0.2, mz, 0.9, 0.05);
    const g = new THREE.SphereGeometry(0.86, 18, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    g.scale(1, 0.42, 1);
    k.add(g, glowMat(), 0xffe6b8, mx, CY - 0.18, mz);
  });
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.4), 0x0d0c0e, TO_BOOK.x, 5.15, inZ1 - 0.1, 9.6, 1.7, 0.18);
    for (const y of [4.28, 6.02]) k.box(vcMat(0.3, 0.8), GOLD, TO_BOOK.x, y, inZ1 - 0.12, 9.8, 0.08, 0.24);
    sheet.quad(k, superbook, TO_BOOK.x, 5.15, inZ1 - 0.2, 9.2, 1.56, Math.PI);
    for (const s of [-1, 1]) k.box(vcMat(0.3, 0.8), GOLD, TO_BOOK.x + s * (TO_BOOK.half + 0.1), 2.1, inZ1 - 0.08, 0.2, 4.2, 0.2);
    for (const [i, z] of [-2312.55, -2301.05].entries()) {
      k.box(vcMat(0.4), 0x18121c, 1886, 4.6, z, 4.3, 0.86, 0.12);
      for (const s of [-1, 1]) k.cyl(vcMat(0.3, 0.8), GOLD, 1886 + s * 1.9, (5.03 + CY) / 2, z, 0.02, 0.02, CY - 5.03, 5);
      sheet.quad(k, banks[i * 2], 1886, 4.6, z + 0.07, 4.1, 0.74, 0);
      sheet.quad(k, banks[i * 2 + 1], 1886, 4.6, z - 0.07, 4.1, 0.74, Math.PI);
    }
    // (a lit case, deep enough to stand clear of the wall's posts and their lamps)
    k.box(vcMat(0.3, 0.8), GOLD, inX1 - 0.25, 3.1, TO_CASINO.z, 0.5, 3.1, 7.2);
    sheet.quad(k, mural, inX1 - 0.52, 3.1, TO_CASINO.z, 6.86, 2.77, -Math.PI / 2);
    for (let x = x0 + 4; x < x1 - 2; x += 5) for (let z = z0 + 4; z < z1 - 2; z += 5) k.can(x, CY - 0.135, z, 0.11, 0xffeccb);
  });
  f.finish('westgate', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2 }, { side: 'south', at: TO_BOOK.x, width: TO_BOOK.half * 2 }]));
}
/** Letters of gold: light along the top, dark along the foot. */
function gilt(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, wide: number): void {
  const g = ctx.createLinearGradient(0, y - px / 2, 0, y + px / 2);
  g.addColorStop(0.1, '#fff0c0');
  g.addColorStop(0.5, '#d9a94a');
  g.addColorStop(0.55, '#a87420');
  g.addColorStop(0.9, '#f2cf7a');
  ctx.font = `900 ${px}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = g;
  ctx.fillText(s, x, y, wide);
}

// ---------------------------------------------------------------- the SuperBook

/** A strip along the bow of the wall: from `a0` to `a1` radians, its foot at (`r0`, `y0`) and its head at (`r1`, `y1`), seen from the seats. */
function bow(k: Kit, m: THREE.Material, a0: number, a1: number, r0: number, y0: number, c0: number, r1: number, y1: number, c1: number): void {
  const n = Math.max(2, Math.round(((a1 - a0) * SCREEN.r) / 1.6));
  const [p, c, ix]: [number[], number[], number[]] = [[], [], []];
  const [p0, p1] = [new THREE.Color(c0), new THREE.Color(c1)];
  for (let i = 0; i <= n; i++) {
    const a = a1 + ((a0 - a1) * i) / n; // from the left for who looks at it
    const [s, t] = [Math.sin(a), Math.cos(a)];
    p.push(SCREEN.x + s * r0, y0, SCREEN.z + t * r0, SCREEN.x + s * r1, y1, SCREEN.z + t * r1);
    c.push(p0.r, p0.g, p0.b, p1.r, p1.g, p1.b);
    if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((n + 1) * 4).fill(0), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  k.painted(g, m, 0, 0, 0);
}
const LEATHER = [0x6b3d20, 0x744425, 0x63381c];
/** An armchair of brown leather in a row, its arms shared with the next. */
function armchair(k: Kit, x: number, z: number, a: number, i: number): void {
  const c = LEATHER[i % 3];
  const m = vcMat(0.55);
  k.at(x, 0, z, a, () => {
    k.box(m, 0x2a1a10, 0, 0.1, -0.02, 0.7, 0.2, 0.6);
    k.box(m, c, 0, 0.33, 0.04, 0.62, 0.26, 0.66);
    k.box(m, c, 0, 0.72, -0.34, 0.66, 0.66, 0.2, 0, -0.16);
    for (const s of [-1, 1]) k.box(m, c, s * 0.38, 0.35, 0, 0.16, 0.5, 0.76);
  });
}
/** A place at a race desk: dark wood with a lip, a brass lamp, a black chair with a high back. */
function deskPlace(k: Kit, x: number, z: number, a: number, wide: number): void {
  k.at(x, 0, z, a, () => {
    k.box(vcMat(0.4), DARK_WOOD, 0, 0.74, 0.62, wide, 0.05, 0.62);
    k.box(vcMat(0.45), 0x4a2a18, 0, 0.4, 0.88, wide, 0.72, 0.05);
    k.box(vcMat(0.45), 0x4a2a18, 0, 0.92, 0.91, wide, 0.34, 0.05);
    k.box(vcMat(0.45), DARK_WOOD, wide / 2, 0.56, 0.64, 0.04, 1.06, 0.56);
    k.cyl(vcMat(0.3, 0.8), BRASS, -0.3, 1.24, 0.9, 0.012, 0.012, 0.36, 5);
    k.cyl(vcMat(0.35, 0.7), BRASS, -0.3, 1.4, 0.78, 0.05, 0.13, 0.12, 9);
    k.cyl(glowMat(), 0xffdf9e, -0.3, 1.335, 0.78, 0.1, 0.1, 0.012, 9);
    k.box(glowMat(), 0xc8b088, -0.26, 0.768, 0.62, 0.34, 0.004, 0.26);
    const black = vcMat(0.6);
    k.box(black, 0x17171b, 0, 0.47, 0, 0.5, 0.11, 0.5);
    k.box(black, 0x17171b, 0, 0.92, -0.26, 0.48, 0.8, 0.09, 0, -0.1);
    k.cyl(vcMat(0.35, 0.6), 0x3a3a40, 0, 0.23, 0, 0.035, 0.035, 0.4, 6);
    k.cyl(vcMat(0.35, 0.6), 0x2a2a2e, 0, 0.03, 0, 0.27, 0.3, 0.05, 10);
  });
}

/** A team's sign: its colour cut by a slash, the head of a cat in a helmet, its name. */
function crest(ctx: CanvasRenderingContext2D, w: number, h: number, name: string, a: string, c: string, i: number): void {
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let q = -1; q < 6; q++) {
    ctx.beginPath();
    for (const [x, y] of [[q * 50 + i * 6, h], [q * 50 + 22 + i * 6, h], [q * 50 + 92 + i * 6, 0], [q * 50 + 70 + i * 6, 0]]) ctx.lineTo(x, y);
    ctx.fill();
  }
  const s = i % 2 ? -1 : 1;
  ctx.save();
  ctx.translate(w / 2, 66);
  ctx.scale(s, 1);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(0, 0, 44, Math.PI * 0.75, Math.PI * 2.05);
  ctx.lineTo(30, 14);
  ctx.lineTo(8, 40);
  ctx.lineTo(-28, 42);
  ctx.fill();
  for (const x of [-26, 6]) {
    ctx.beginPath();
    ctx.moveTo(x, -34);
    ctx.lineTo(x + 6, -62);
    ctx.lineTo(x + 24, -38);
    ctx.fill();
  }
  ctx.strokeStyle = c;
  ctx.lineWidth = 5;
  for (const y of [12, 24, 36]) {
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(50 - (y - 12) * 0.4, y);
    ctx.stroke();
  }
  ctx.strokeStyle = a;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-40, -14);
  ctx.quadraticCurveTo(-4, -34, 34, -22);
  ctx.stroke();
  ctx.fillStyle = a;
  ctx.beginPath();
  ctx.arc(-10, 12, 8, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, h - 48, w, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, w / 2, h - 23, w - 20);
}
/** A tall round table and three stools of tan leather with backs, one of them taken now and then. */
function tallTable(b: WorldBuilder, f: Fitout, x: number, z: number, i: number): void {
  f.solid(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 1.08, (k) => {
    k.cyl(vcMat(0.2, 0.2), 0x2a211b, x, 1.06, z, 0.46, 0.46, 0.05, 24);
    k.cyl(vcMat(0.3, 0.8), BRASS, x, 1.03, z, 0.465, 0.465, 0.015, 24);
    k.cyl(vcMat(0.35, 0.6), 0x17171b, x, 0.54, z, 0.045, 0.045, 1, 10);
    k.cyl(vcMat(0.35, 0.6), 0x17171b, x, 0.03, z, 0.3, 0.33, 0.05, 18);
    k.box(vcMat(0.6), 0x101014, x + 0.12, 1.12, z - 0.1, 0.12, 0.09, 0.07, i);
    k.box(glowMat(), 0xd8ccb0, x - 0.14, 1.087, z + 0.08, 0.13, 0.004, 0.2, i * 0.7);
  });
  for (let q = 0; q < 3; q++) {
    const a = i * 0.9 + (q * Math.PI * 2) / 3;
    const [sx, sz, yaw] = [x + Math.sin(a) * 0.78, z + Math.cos(a) * 0.78, a + Math.PI];
    const taken = (i + q) % 4 === 1;
    b.collider(sx - 0.2, sx + 0.2, sz - 0.2, sz + 0.2, 0, 0.72, true);
    if (!taken) b.seat({ kind: 'chair', x: sx, y: 0, z: sz, h: 0.76, yaw, furniture: true, reach: 1.3 });
    f.draw((k, ppl) => {
      k.at(sx, 0, sz, yaw, () => {
        k.box(vcMat(0.6), 0xa86a38, 0, 0.71, 0, 0.42, 0.1, 0.42);
        k.box(vcMat(0.6), 0x9c6032, 0, 0.94, -0.2, 0.42, 0.4, 0.07, 0, -0.12);
        for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) k.cyl(vcMat(0.4), 0x15110f, lx * 1.1, 0.33, lz * 1.1, 0.018, 0.022, 0.66, 5);
        for (const s of [-1, 1]) k.box(vcMat(0.4), 0x15110f, 0, 0.26, s * 0.18, 0.36, 0.025, 0.025);
      });
      if (taken) ppl.seated.push({ x: sx, y: 0.29, z: sz, rot: yaw, shirt: GUEST_SHIRTS[(i * 3 + q) % GUEST_SHIRTS.length] });
    });
  }
}

export function buildWestgateBook(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = BOOK;
  const f = new Fitout(b, 'SuperBook', [1024, 1024]);
  const tv = new TvWall();
  const { r: R, sweep } = SCREEN;
  const TOP = 8.7;
  const [LED0, LED1] = [3.24, 7.5];
  const at = (a: number, d: number, y: number): V => {
    const [x, z] = atScreen(a, d);
    return [x, y, z];
  };

  // ---- the wall of screens: boards of numbers at both ends, six games between them
  const blocks: (readonly [Shot, Shot] | readonly [Shot, Shot][])[] = [
    [['odds', 'odds'], ['lines', 'lines'], ['tote', 'tote'], ['odds', 'lines']], ['football', 'quarterback'], ['hockey', 'studio'], ['race', 'tote'], ['hoops', 'dunk'], ['baseball', 'promo'], ['soccer', 'tennis'],
    [['lines', 'odds'], ['tote', 'tote'], ['odds', 'odds'], ['lines', 'lines']],
  ];
  const each = (sweep * 2) / blocks.length;
  blocks.forEach((shots, i) => {
    const left = sweep - i * each;
    const gap = 0.0006;
    const put = (a0: number, a1: number, y0: number, y1: number, s: Shot, t: Shot, n: number): void => void tv.panel((u, v) => at(a0 + (a1 - a0) * u, 0, y0 + (y1 - y0) * v), n, s, t);
    if (typeof shots[0] === 'string') return put(left - gap, left - each + gap, LED0, LED1, shots[0], shots[1] as Shot, 6);
    (shots as [Shot, Shot][]).forEach(([s, t], q) => {
      const [c, r] = [q % 2, q < 2 ? 1 : 0];
      const mid = (LED0 + LED1) / 2;
      put(left - (c * each) / 2 - gap, left - ((c + 1) * each) / 2 + gap, r ? mid + 0.03 : LED0, r ? LED1 : mid - 0.03, s, t, 3);
    });
  });
  tv.ticker((u, v) => at(sweep - u * sweep * 2, 0.02, 2.74 + v * 0.44), 40, sweep * 2 * R, 0.44, 0);

  // ---- under it the betting windows, a dozen and two; panels of wood to both ends
  const WINDOWS = 14;
  const aw = (WINDOWS * 2.3) / 2 / R;
  const names = f.sheet.add(1000, 110, (ctx, w, hh) => {
    ctx.fillStyle = '#0b0b0d';
    ctx.fillRect(0, 0, w, hh);
    gilt(ctx, 'SUPERBOOK', w / 2, hh / 2 + 4, 116, w * 0.84);
  });
  const mono = f.sheet.add(110, 110, (ctx, w) => {
    ctx.fillStyle = '#0b0b0d';
    ctx.fillRect(0, 0, w, w);
    ctx.strokeStyle = '#d9a94a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, 45, 0, 7);
    ctx.stroke();
    gilt(ctx, 'SB', w / 2, w / 2 + 2, 46, w * 0.7);
  });
  const numbers = Array.from({ length: WINDOWS }, (_, i) => f.sheet.text(60, 44, String(i + 1), '#ffffff', '#0b0b0d', 'Arial, sans-serif'));
  f.draw((k) => {
    const wood = vcMat(0.35);
    bow(k, vcMat(0.6), -sweep, sweep, R + 0.03, 2.56, 0x0b0b0d, R + 0.03, TOP, 0x0b0b0d); // the black behind the screens
    bow(k, wood, -aw, aw, R - 0.04, 0.12, 0x5a3018, R - 0.04, 1.1, 0x7a4524);
    bow(k, vcMat(0.3, 0.8), -aw, aw, R - 0.05, 0, BRASS, R - 0.05, 0.12, BRASS);
    bow(k, vcMat(0.2, 0.3), -aw, aw, R - 0.12, 1.12, 0x1c1a1c, R + 0.7, 1.12, 0x1c1a1c);
    bow(k, vcMat(0.2, 0.3), -aw, aw, R - 0.12, 1.05, 0x2a2628, R - 0.12, 1.12, 0x2a2628);
    for (const [a0, a1] of [[-sweep, -aw], [aw, sweep]]) {
      bow(k, wood, a0, a1, R - 0.04, 0, 0x2c170c, R - 0.04, 2.56, 0x5a3018);
      bow(k, vcMat(0.3, 0.8), a0, a1, R - 0.06, 1.1, BRASS, R - 0.06, 1.16, BRASS);
    }
    bow(k, glowMat(), -sweep, sweep, R - 0.12, 2.56, 0xffc46a, R - 0.12, 2.66, 0xffdfa0);
    bow(k, vcMat(0.4), -sweep, sweep, R - 0.13, 2.66, 0x0b0b0d, R - 0.03, 2.73, 0x0b0b0d);
    bow(k, vcMat(0.3, 0.8), -sweep, sweep, R - 0.06, LED1 + 0.02, GOLD, R - 0.06, LED1 + 0.1, GOLD);
  });
  f.draw((k, _p, sheet) => {
    for (const s of [-2, -1, 0, 1, 2]) {
      const [x, z] = atScreen(s * 0.148, 0.22);
      sheet.quad(k, names, x, 8.14, z, 10.4, 1.12, Math.PI + s * 0.148);
      if (s === 2) break;
      const a = (s + 0.5) * 0.148;
      const [mx, mz] = atScreen(a, 0.2);
      sheet.quad(k, mono, mx, 8.14, mz, 1.04, 1.04, Math.PI + a);
    }
  });
  // the room behind the counter: its back wall in gold light, clerks, a number over every window
  f.draw((k, ppl, sheet) => {
    bow(k, glowMat(), -aw, aw, R + 1.66, 0, 0x4a2c10, R + 1.66, 2.56, 0xe0a650);
    bow(k, vcMat(0.8), -aw, aw, R + 1.7, 2.55, 0x2a1c12, R - 0.12, 2.55, 0x2a1c12); // the underside
    for (let i = 0; i <= WINDOWS; i++) {
      const a = aw - (i * 2 * aw) / WINDOWS;
      const [x, z] = atScreen(a, -0.45);
      k.box(vcMat(0.35), DARK_WOOD, x, 1.85, z, 0.12, 1.42, 0.7, a);
      if (i === WINDOWS) break;
      const m = a - aw / WINDOWS;
      const [wx, wz] = atScreen(m, 0.16);
      sheet.quad(k, numbers[i], wx, 2.4, wz, 0.4, 0.29, Math.PI + m);
      const [cx, cz] = atScreen(m + 0.0062, -0.4);
      k.box(vcMat(0.4), 0x101014, cx, 1.36, cz, 0.5, 0.36, 0.05, m);
      const [gx, gz] = atScreen(m, -0.98);
      if (i % 5 !== 3) ppl.standing.push({ x: gx, z: gz, rot: Math.PI + m, shirt: 0xf4efe6, vest: i % 2 ? 0x5a1a22 : 0x1c2a4a });
    }
  });
  // what is solid of it: a stair of boxes from side to side
  for (let x = SCREEN.x - Math.sin(sweep) * R; x < SCREEN.x + Math.sin(sweep) * R - 0.1; x += 1.5) {
    const e = Math.min(x + 1.5, SCREEN.x + Math.sin(sweep) * R);
    const far = Math.max(Math.abs(x - SCREEN.x), Math.abs(e - SCREEN.x));
    b.collider(x, e, SCREEN.z + Math.sqrt(R * R - far * far) - 0.12, z1 - 0.4, 0, h, true);
  }
  const catalog = sportsbookCatalog('Westgate SuperBook');
  for (const m of [-1, 0, 1]) {
    const [a0, a1] = [(m - 0.46) * aw * 0.667, (m + 0.46) * aw * 0.667];
    const [[ax, az], [cx, cz]] = [atScreen(a0, 1.1), atScreen(a1, 1.1)];
    fixtureSpot(b, { catalog, label: 'Westgate SuperBook', hint: 'a betting slip, a parlay card, wings', x: ax, z: az, ex: cx, ez: cz, radius: 1.8, gaming: false });
    const [ux, uz] = atScreen(m * aw * 0.667, 1.1);
    looksUsable('sportsbook', ux, uz);
  }
  // black panels from the ends of the bow to the side walls
  const [ex, ez] = atScreen(sweep, 0);
  for (const [a, e] of [[x0 + 0.4, 2 * SCREEN.x - ex], [ex, x1 - 0.4]]) {
    b.collider(a, e, ez - 0.12, z1 - 0.4, 0, h, true);
    f.draw((k) => {
      k.box(vcMat(0.6), 0x101013, (a + e) / 2, h / 2, ez + 0.02, e - a, h, 0.24);
      k.box(vcMat(0.35), 0x3a2012, (a + e) / 2, 1.28, ez - 0.12, e - a, 2.56, 0.04);
      k.box(vcMat(0.3, 0.8), BRASS, (a + e) / 2, 2.6, ez - 0.14, e - a, 0.07, 0.06);
    });
    tv.flat((a + e) / 2, 5.4, ez - 0.13, Math.PI, 3, 1.7, 'promo', 'nap');
  }

  // ---- the seats: three rows of armchairs, then three rows of race desks. Aisles in the middle and between the thirds.
  const seats = (d: number, wide: number, put: (k: Kit, x: number, z: number, a: number, i: number) => void, h0: number, guests: (i: number) => boolean): void => {
    const rr = R - d;
    const places: [number, number, number, boolean][] = [];
    const n = Math.floor(27.5 / wide);
    for (let i = -n; i <= n; i++) {
      const s = (i + 0.5) * wide;
      if (Math.abs(s) < 1.5 || Math.abs(Math.abs(s) - 14.4) < 1.15 || Math.abs(s) > 27.5) continue;
      const [x, z] = atScreen(s / rr, d);
      const taken = guests(i + 100);
      places.push([x, z, s / rr, taken]);
      if (!taken) b.seat({ kind: 'chair', x, y: 0, z, h: h0, yaw: s / rr, furniture: true, reach: 1.3 });
    }
    for (let i = 0; i < places.length; i += 11) {
      const part = places.slice(i, i + 11);
      f.draw((k, ppl) => {
        for (const [q, [x, z, a, taken]] of part.entries()) {
          put(k, x, z, a, i + q);
          if (taken) ppl.seated.push({ x: x + Math.sin(a) * 0.04, z: z + Math.cos(a) * 0.04, rot: a, shirt: GUEST_SHIRTS[(i + q * 5) % GUEST_SHIRTS.length] });
        }
      });
      // (a box a place: the row bows, and the way between two of them is only a cat and a half wide)
      const solid = (x: number, z: number, a: number, w: number, z0: number, z1: number, top: number): void => {
        const [cx, cz] = [x + (Math.sin(a) * (z0 + z1)) / 2, z + (Math.cos(a) * (z0 + z1)) / 2];
        b.collider(cx - w / 2, cx + w / 2, cz - (z1 - z0) / 2, cz + (z1 - z0) / 2, 0, top, true);
      };
      for (const [x, z, a] of part) {
        solid(x, z, a, wide > 1.1 ? 0.6 : wide, -0.34, wide > 1.1 ? 0.3 : 0.36, wide > 1.1 ? 0.5 : 0.44);
        if (wide > 1.1) solid(x, z, a, wide, 0.32, 0.92, 0.78);
      }
    }
  };
  ARMCHAIRS.forEach((d, r) => seats(d, 0.94, armchair, 0.46, (i) => (i * 7 + r * 5) % 11 < 2));
  DESKS.forEach((d, r) => seats(d, 1.3, (k, x, z, a) => deskPlace(k, x, z, a, 1.3), 0.53, (i) => (i * 5 + r * 3) % 13 < 2));

  // ---- behind them: the bar, the hot dogs, a horse, the trophy in its glass
  const TAPS: BarLook = { top: 0x1c1a1c, front: 0x6a3a1c, trim: BRASS, stool: 0xb99a72, glow: 0xffb050, bartender: [0x17181c, 0x5a1a22] };
  f.bar(1877.6, -2281.6, 15, 3.4, TAPS, 'wg-taps', 'The SuperBook Bar (Westgate)', 'a tall draft, the parlay, a golf pencil', 71);
  f.food(1920, z0 + 0.5, 0, 9.6, 4.4, 0x6a3a1c, { text: 'OVERTIME DOGS', fg: '#fff6e4', bg: '#8a1420', family: '"Arial Black", Impact, sans-serif', sub: 'NO SPREAD  •  JUST MUSTARD' }, 'wg-dogs', 'Overtime Dogs (SuperBook)', 'the money line dog, over nachos, wings', 0xffe8c0, [0xc8842e, 0xf0d8a0], { shirt: 0xf4efe6, vest: 0x8a1420 });
  const [hx, hz] = [1909.6, -2281];
  f.solid(hx - 1.5, hx + 1.5, hz - 0.62, hz + 0.62, 0.7, (k) => {
    k.box(vcMat(0.3, 0.1), 0x1a1512, hx, 0.34, hz, 3, 0.68, 1.24);
    k.box(vcMat(0.3, 0.8), BRASS, hx, 0.69, hz, 3.06, 0.05, 1.3);
    k.at(hx, 0.71, hz, 0, () => racehorse(k));
  });
  const plate = f.sheet.text(420, 72, 'SEVENTH RACE, LANE FOUR', '#ffe2a0', '#2a1c10', SERIF, 'STILL RUNNING', '#b98a3e');
  const contest = f.sheet.text(420, 72, 'THE LONG SEASON', '#ffe2a0', '#0b0b0d', SERIF, 'EVERY PICK, EVERY WEEK, ONE WINNER');
  const [qx, qz] = [1891, -2283];
  f.solid(qx - 0.75, qx + 0.75, qz - 0.75, qz + 0.75, 2.5, (k, _p, sheet) => {
    sheet.quad(k, plate, hx, 0.36, hz + 0.63, 1.9, 0.33, 0);
    k.box(vcMat(0.35), 0x15131a, qx, 0.45, qz, 1.5, 0.9, 1.5);
    k.box(vcMat(0.3, 0.8), GOLD, qx, 0.92, qz, 1.56, 0.06, 1.56);
    k.box(vcMat(0.3, 0.8), GOLD, qx, 2.5, qz, 1.5, 0.05, 1.5);
    k.box(glassMat(), 0xffffff, qx, 1.71, qz, 1.42, 1.54, 1.42);
    // a golden football on its stand
    k.cyl(vcMat(0.25, 0.85), GOLD, qx, 1.06, qz, 0.1, 0.26, 0.24, 14);
    k.cyl(vcMat(0.25, 0.85), GOLD, qx, 1.3, qz, 0.05, 0.07, 0.3, 10);
    ball(k, vcMat(0.25, 0.85), GOLD, [qx, 1.72, qz], [0.24, 0.38, 0.24], 16);
    k.box(glowMat(), 0xfff0d0, qx, 2.46, qz, 0.9, 0.02, 0.9);
    for (const ry of [0, Math.PI]) sheet.quad(k, contest, qx, 0.48, qz + (ry ? -0.76 : 0.76), 1.36, 0.24, ry);
  });
  // tall round tables with stools between the desks and the way in
  for (const [i, [x, z]] of ([[1884.6, -2275.6], [1889.4, -2276.8], [1911.2, -2276.6], [1916, -2275.6], [1921.4, -2277], [1926.2, -2273.8]] as const).entries()) tallTable(b, f, x, z, i);
  // the teams, big as doors, along the top of the walls
  const crests = ([['STRAYS', '#c8202c', '#f4d36a', 0], ['LAPS', '#4a2a9a', '#ffd23a', 1], ['ALLEY', '#0f6a4a', '#ffffff', 2], ['PORCH', '#b85a12', '#1a1a1e', 3], ['THAW', '#1c4a9a', '#cfe6ff', 4], ['KNIGHT CATS', '#2a2a30', '#d2a44c', 5]] as const).map(([name, a, c, i]) => f.sheet.add(256, 176, (ctx, w, hh) => crest(ctx, w, hh, name, a, c, i)));
  f.draw((k, _p, sheet) => {
    const put = (x: number, z: number, ry: number, i: number): void => {
      k.at(x, 6.35, z, ry, () => {
        k.box(vcMat(0.4), 0x0b0b0d, 0, 0, 0, 3.26, 2.26, 0.06);
        sheet.quad(k, crests[i % 6], 0, 0, 0.05, 3.14, 2.14, 0);
      });
    };
    for (let i = 0; i < 16; i++) put(x0 + 4.5 + i * 4.2, z0 + 0.46, 0, i);
    for (const [i, z] of [-2273.6, -2267.4, -2261.2].entries()) {
      put(x0 + 0.46, z, Math.PI / 2, i + 1);
      put(x1 - 0.46, z, -Math.PI / 2, i + 4);
    }
  });
  // booths along both side walls, screens over them
  for (const [i, z] of [-2273.6, -2267.4, -2261.2].entries()) for (const [x, rot] of [[x0 + 1.15, Math.PI / 2], [x1 - 1.15, -Math.PI / 2]] as const) {
    f.sofa(x, z, rot, 3.6, 0x1c1a20, 0x3a2012, i === 1 ? [0.7] : i === 2 && rot > 0 ? [-0.8, 0.3] : []);
    f.lowTable(x + Math.sin(rot) * 1.45, z, 0x2a1a10, BRASS);
    const s = Math.sign(rot);
    tv.flat(x - s * 0.7, 3.1, z, rot, 2.7, 1.5, (['golf', 'tennis', 'studio'] as const)[i], (['nap', 'soccer', 'baseball'] as const)[i]);
    f.draw((k) => k.box(vcMat(0.4), 0x0b0b0d, x - s * 0.73, 3.1, z, 0.05, 1.62, 2.84));
  }
  for (const [i, x] of [1868.6, 1873.4, 1878.2, 1883, 1887.8].entries()) tv.flat(x, 3.7, z0 + 0.45, 0, 4.4, 2.4, (['football', 'hoops', 'race', 'hockey', 'lines'] as const)[i], (['dunk', 'studio', 'tote', 'golf', 'odds'] as const)[i]);
  f.draw((k) => k.box(vcMat(0.4), 0x0b0b0d, 1878.2, 3.7, z0 + 0.42, 24, 2.7, 0.04));

  // ---- the floor, and the black ceiling with its trusses and round warm lamps
  f.draw((k) => {
    floorRect(k, flecks(), x0 + 0.4, x1 - 0.4, z0 + 0.1, z1 - 0.4, 0.036, 3);
    ceilRect(k, glowMat(), x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4, h - 0.07, 4, 0x08080a);
    for (const [x, ry] of [[x0 + 0.46, 0], [x1 - 0.46, 0]] as const) {
      k.box(vcMat(0.4), DARK_WOOD, x, 0.62, (z0 + z1) / 2, 0.1, 1.24, z1 - z0 - 0.8, ry);
      k.box(vcMat(0.3, 0.8), BRASS, x, 1.27, (z0 + z1) / 2, 0.14, 0.06, z1 - z0 - 0.8, ry);
    }
  });
  f.draw((k) => {
    const steel = 0x1d1d22;
    const beam = (ax: number, az: number, bx: number, bz: number): void => {
      const len = Math.hypot(bx - ax, bz - az);
      const along = az === bz;
      for (const y of [h - 0.22, h - 0.72]) k.box(vcMat(0.5, 0.4), steel, (ax + bx) / 2, y, (az + bz) / 2, along ? len : 0.07, 0.07, along ? 0.07 : len);
      const n = Math.round(len / 1.1);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        k.box(vcMat(0.5, 0.4), steel, ax + (bx - ax) * t, h - 0.47, az + (bz - az) * t, along ? 0.05 : 0.04, 0.68, along ? 0.04 : 0.05, 0, along ? 0 : i % 2 ? 0.8 : -0.8, along ? (i % 2 ? 0.8 : -0.8) : 0);
      }
    };
    for (const z of [-2286, -2278, -2270, -2262]) beam(x0 + 0.5, z, x1 - 0.5, z);
    for (const x of [1870, 1884, 1898, 1912, 1926]) beam(x, z0 + 0.4, x, -2255);
  });
  f.draw((k) => {
    for (const x of [1866, 1874, 1882, 1890, 1898, 1906, 1914, 1922, 1930]) for (const [i, z] of [-2282, -2274, -2266, -2258].entries()) {
      if (i === 3 && Math.abs(x - SCREEN.x) > 25) continue;
      const lamp = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 18, 1, true);
      k.add(lamp, vcMat(0.4, 0.5), 0x24201c, x, h - 1, z);
      const g = new THREE.CircleGeometry(0.4, 18);
      g.rotateX(Math.PI / 2);
      k.add(g, glowMat(), 0xffe2ac, x, h - 1.1, z);
      const halo = new THREE.CircleGeometry(1.05, 18);
      halo.rotateX(Math.PI / 2);
      k.add(halo, additiveMat(), 0x3a2a12, x, h - 1.13, z);
      k.cyl(vcMat(0.4), 0x1a1a1e, x, h - 0.5, z, 0.02, 0.02, 0.8, 5);
    }
  });
  // what falls on the floor from the screens and the windows, and from the lamps over the desks
  b.light(0xffd9b0, 26, 34, SCREEN.x, 3.4, z1 - 8.4, 1);
  for (const s of [-1, 1]) b.light(0xffcf9a, 26, 40, SCREEN.x + s * 19, h - 2.2, -2267, 1);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_BOOK.x, width: TO_BOOK.half * 2 }]);
  f.finish('superbook', gate);
  lazyParts(b, 'interior:superbook-screens', gate, function* (group) {
    yield* tv.build(group);
    return [];
  });
}

// ---------------------------------------------------------------- the way in

/** The passage from the doors: marble, gold and light. */
export function buildWestgateDoors(b: WorldBuilder): void {
  const { x1, z0, z1, h } = PASSAGE;
  askewPassageWest(b, DOOR, PASSAGE, { wall: mat(IVORY, 0.6), floor: mat(0xd9c8a4, 0.4), ceiling: mat(0xf0dcb8, 0.8, 0, { emissive: 0xffd9a0, emissiveIntensity: 0.45 }) });
  const k = new Kit();
  for (const [z, s] of [[z0, 1], [z1, -1]] as const) {
    const out = doorLineX(DOOR, z) + 0.06;
    facing(k, marble(), (out + x1) / 2, h / 2, z + s * 0.02, x1 - out, h - 0.04, s > 0 ? 0 : Math.PI, 3);
    k.box(vcMat(0.3, 0.8), GOLD, (out + x1) / 2, 0.1, z + s * 0.04, x1 - out, 0.2, 0.06);
    k.box(vcMat(0.3, 0.8), GOLD, (out + x1) / 2, h - 0.12, z + s * 0.05, x1 - out, 0.16, 0.08);
    k.box(vcMat(0.3, 0.8), GOLD, x1 - 1.6, 2.1, z + s * 0.06, 0.34, 1.3, 0.06);
    k.box(glowMat(), 0xffe6b8, x1 - 1.6, 2.1, z + s * 0.1, 0.18, 1.1, 0.04);
  }
  floorRect(k, stone(), doorLineX(DOOR, z0) + 0.4, x1, z0 + 0.02, z1 - 0.02, 0.032, 3);
  k.flush(b.root);
  b.light(0xffe0b0, 10, 12, 1848.6, h - 0.6, (z0 + z1) / 2, 0.9);
  b.zone('Westgate Lobby • Doors', PASSAGE.x0, x1, z0, z1);
}
export const WESTGATE_LOBBY_LOOK = { floor: stone, wall: IVORY, ceiling: 0xefe3ca, lamp: 0xffe8c0 };
export const WESTGATE_BOOK_LOOK = { floor: flecks, wall: 0x201a1c, ceiling: 0x101013, lamp: 0xffd2a0 };
