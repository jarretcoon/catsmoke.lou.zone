import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { askewPassage } from './askewPassage';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { fixtureSpot } from './walkinFixtures';
import { bottles, pendant, planks, screen } from './roadsideInterior';
import { mat } from './props';
import { ceilRect, gateOf, pottedTree } from './walkinKit';
import { DOOR, LOUNGE, PASSAGE, YARD_DOOR, YARD_PASSAGE } from '../realMap/goldSpikeFacts.ts';
import './smallCasinoCatalogs';

/*
 * The Gold Spike inside: the old casino floor with the machines gone. Reddish boards, a ceiling of pressed tin with beams of wood, purple and green light, a
 * bar lit in blue under a row of screens, pool tables, foosball, a wall of old arcade games, sofas round a tree, benches at the dance floor, the pink
 * wall with the boy in the helmet, and the machine that sells it does not say what. World metres (realMap/goldSpikeFacts.ts).
 */
const INK = 0x17161b;
const PINK = 0xe8406a;
const VIOLET = 0x8a4aff;
const GREEN = 0x3aff9a;
const BLUE = 0x3a7aff;
const WOOD = 0x7a4a2a;
const BAR: BarLook = { top: 0x1a1a20, front: 0x141a34, trim: 0x2a2e3a, stool: 0xc85a1c, glow: BLUE, bartender: [0x141418, 0x141418] };

const tin = (): THREE.MeshStandardMaterial => {
  const m = carpet('spike-tin', '#8a8480', (ctx, S) => {
    const n = 4;
    for (let i = 0; i < n * n; i++) {
      const [x, y, s] = [((i % n) * S) / n, (Math.floor(i / n) * S) / n, S / n];
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 6, y + 6, s - 12, s - 12);
      ctx.strokeStyle = 'rgba(20,16,20,0.45)';
      ctx.strokeRect(x + 10, y + 10, s - 20, s - 20);
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s / 2, s * 0.24, 0, Math.PI * 2);
      ctx.moveTo(x + s * 0.2, y + s * 0.2);
      ctx.lineTo(x + s * 0.8, y + s * 0.8);
      ctx.moveTo(x + s * 0.8, y + s * 0.2);
      ctx.lineTo(x + s * 0.2, y + s * 0.8);
      ctx.stroke();
    }
  });
  m.emissiveMap = m.map;
  m.emissive.set(0x5a3a5a);
  m.emissiveIntensity = 0.5;
  return m;
};

export const SPIKE_LOOK = { floor: (): THREE.MeshStandardMaterial => planks('spike-boards', '#3a1a14', ['#8a4430', '#7a3a28', '#985038', '#844030']), wall: 0x2a2430, ceiling: 0x4a4048, lamp: 0xffc890 };

export function buildSpikeDoors(b: WorldBuilder): void {
  const dark = { wall: mat(0x2a2430, 0.7), floor: mat(0x5a4a40, 0.8), ceiling: mat(0x8a5a6a, 0.8, 0, { emissive: 0xff5a8a, emissiveIntensity: 0.35 }) };
  askewPassage(b, DOOR, { ...PASSAGE, z0: LOUNGE.z1 }, dark);
  askewPassage(b, YARD_DOOR, { ...YARD_PASSAGE, z0: LOUNGE.z0 }, dark);
}

/** A game to stand at: a tall case with a lit head, a screen, a shelf with a stick and buttons. Its face looks along +x. */
function cabinet(k: Kit, x: number, z: number, color: number, seed: number): void {
  k.box(vcMat(0.5), INK, x, 0.95, z, 0.72, 1.9, 0.7);
  for (const s of [-0.36, 0.36]) k.box(vcMat(0.5), color, x + 0.02, 0.95, z + s, 0.78, 1.9, 0.03);
  k.box(glowMat(), color, x + 0.37, 1.76, z, 0.03, 0.22, 0.62);
  k.box(glowMat(), [0x1a2a6a, 0x2a0a4a, 0x0a3a2a][seed % 3], x + 0.35, 1.36, z, 0.03, 0.44, 0.56, 0, 0, 0.16);
  for (let i = 0; i < 6; i++) k.box(glowMat(), [0xffe05a, 0xff5a5a, 0x5affea, 0xffffff][(i + seed) % 4], x + 0.375, 1.24 + ((i * 7 + seed) % 5) * 0.06, z - 0.2 + ((i * 5 + seed * 3) % 9) * 0.05, 0.02, 0.04, 0.05);
  k.box(vcMat(0.5), INK, x + 0.46, 1.02, z, 0.28, 0.06, 0.66);
  k.cyl(vcMat(0.4), 0xd8342a, x + 0.48, 1.12, z - 0.18, 0.03, 0.02, 0.12, 6);
  for (const u of [0.04, 0.12, 0.2]) k.cyl(glowMat(), [0xffe05a, 0x5affea, 0xff5a5a][Math.round(u * 12) % 3], x + 0.48, 1.06, z + u, 0.025, 0.025, 0.02, 6);
}

export function buildSpikeLounge(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOUNGE;
  const f = new Fitout(b, 'The Lounge at the Gold Spike', [1024, 512]);
  const [bx, bz] = [2888.6, -6227.6];
  f.bar(bx, bz, 10, 3, BAR, 'gs-bar', 'The Lounge Bar (Gold Spike)', 'the golden spike, a slice, a can', 73);
  const game = (label: string, hint: string, x: number, z: number, radius: number, ez?: number): void => fixtureSpot(b, { catalog: 'gs-games', label, hint, x, z, radius, ...(ez === undefined ? {} : { ex: x, ez }) });
  // the wall of old games, on the 4th Street side
  const games = [0xe8342a, 0x3a7aff, 0xffc02a, 0x3ad08a, 0xb04aff, 0xff7a2a, 0x2ac8d8];
  f.solid(x0 + 0.4, x0 + 1.15, -6230.2, -6224.4, 1.9, (k) => games.forEach((c, i) => cabinet(k, x0 + 0.78, -6229.8 + i * 0.82, c, i)));
  game('The Arcade Wall', 'a quarter, a dragon, three lives', x0 + 1.9, -6229.4, 1.5, -6225.2);
  // two pool tables
  for (const [i, z] of [-6229.4, -6225.4].entries()) {
    f.solid(2880.3 - 1.35, 2880.3 + 1.35, z - 0.75, z + 0.75, 0.86, (k) => {
      k.box(vcMat(0.5), WOOD, 2880.3, 0.7, z, 2.7, 0.24, 1.5);
      k.box(vcMat(0.9), i ? 0x8a1c2a : 0x1c6a48, 2880.3, 0.83, z, 2.4, 0.03, 1.2);
      for (const [w, d, x, q] of [[2.7, 0.13, 0, 0.7], [2.7, 0.13, 0, -0.7], [0.13, 1.5, 1.3, 0], [0.13, 1.5, -1.3, 0]]) k.box(vcMat(0.4), 0x5a3018, 2880.3 + x, 0.85, z + q, w, 0.09, d);
      for (const s of [-1.05, 1.05]) for (const t of [-0.5, 0.5]) k.box(vcMat(0.5), 0x4a2814, 2880.3 + s, 0.3, z + t, 0.18, 0.6, 0.18);
      for (const s of [-1.2, 0, 1.2]) for (const t of [-0.6, 0.6]) k.cyl(vcMat(0.8), INK, 2880.3 + s, 0.852, z + t, 0.07, 0.07, 0.012, 10);
      const c = [0xf4f0e4, 0xffc02a, 0x2a5ae0, 0xd8342a, 0x7a3aa0, 0xff7a2a, 0x1c8a4a, 0x16161a];
      for (let q = 0; q < 8; q++) {
        const g = new THREE.SphereGeometry(0.036, 8, 6);
        k.add(g, vcMat(0.2), c[q], 2880.3 - 0.9 + ((q * 13 + i * 5) % 11) * 0.18, 0.88, z - 0.42 + ((q * 7 + i * 3) % 8) * 0.12);
      }
      k.cyl(vcMat(0.4), 0xc8a060, 2880.5, 0.93, z + 0.1, 0.012, 0.018, 1.4, 6, 0, 0, Math.PI / 2 - 0.05);
    });
    game(`Pool Table ${i + 1}`, 'five dollars says he cannot', 2880.3, z + (i ? 1.4 : -1.35), 1.7);
  }
  // foosball: two teams on rods
  f.solid(2900.2 - 0.7, 2900.2 + 0.7, -6217.4 - 0.4, -6217.4 + 0.4, 0.92, (k) => {
    k.box(vcMat(0.5), INK, 2900.2, 0.78, -6217.4, 1.4, 0.28, 0.76);
    k.box(vcMat(0.9), 0x2a7a4a, 2900.2, 0.86, -6217.4, 1.24, 0.02, 0.62);
    for (const s of [-0.6, 0.6]) for (const t of [-0.3, 0.3]) k.box(vcMat(0.5), INK, 2900.2 + s, 0.34, -6217.4 + t, 0.1, 0.68, 0.1);
    for (let q = 0; q < 8; q++) {
      const x = 2900.2 - 0.53 + q * 0.151;
      k.cyl(vcMat(0.3, 0.8), 0xc8ccd0, x, 0.98, -6217.4, 0.01, 0.01, 1.2, 5, 0, Math.PI / 2);
      for (const u of [-0.18, 0, 0.18]) k.box(vcMat(0.5), q % 2 ? 0xd8342a : 0x2a5ae0, x, 0.94, -6217.4 + u, 0.03, 0.12, 0.04);
      k.cyl(vcMat(0.6), INK, x, 0.98, -6217.4 + (q % 2 ? 0.62 : -0.62), 0.022, 0.022, 0.1, 6, 0, Math.PI / 2);
    }
  });
  game('Foosball', 'he guards the goal by sleeping in it', 2900.2, -6216.3, 1.5);
  // sofas round the tree, chairs, low tables
  f.solid(2900.6 - 0.5, 2900.6 + 0.5, -6223.4 - 0.5, -6223.4 + 0.5, 1, (k) => pottedTree(k, 2900.6, -6223.4, 3.1, 0x4a4448, 0x5a7a4a));
  f.sofa(2902.6, -6226.4, -Math.PI / 2, 2.4, 0x6a665a, 0x2a2622, [0.5]);
  f.lowTable(2900.8, -6226.4, WOOD, INK);
  f.chair(2899.2, -6226.2, Math.PI / 2, 0xb03a8a, 0x2a2622, true);
  f.sofa(2902.6, -6220.6, -Math.PI / 2, 2.4, 0x3a3640, 0x2a2622);
  f.lowTable(2900.8, -6220.6, WOOD, INK);
  f.chair(2899.2, -6220.8, Math.PI / 2, 0xb03a8a, 0x2a2622);
  // black benches round the floor, the DJ's boxes at the wall on Ogden's side
  for (const [x, z, rot] of [[2883.4, -6219.4, Math.PI / 2], [2883.4, -6216.6, Math.PI / 2], [2894.8, -6219.4, -Math.PI / 2], [2894.8, -6216.6, -Math.PI / 2]] as const) f.sofa(x, z, rot, 2.2, INK, INK, z === -6219.4 && rot > 0 ? [-0.4] : []);
  f.solid(2887, 2891.2, z1 - 1.5, z1 - 0.5, 1.15, (k) => {
    k.box(vcMat(0.5), INK, 2889.1, 0.55, z1 - 1, 4.2, 1.1, 0.9);
    k.box(glowMat(), VIOLET, 2889.1, 0.9, z1 - 1.46, 4, 0.05, 0.02);
    k.box(glowMat(), PINK, 2889.1, 0.3, z1 - 1.46, 4, 0.05, 0.02);
    for (const s of [-0.7, 0.7]) k.cyl(vcMat(0.3, 0.6), 0x3a3c44, 2889.1 + s, 1.13, z1 - 1, 0.24, 0.24, 0.04, 16);
    k.box(vcMat(0.4), 0x5a5e66, 2889.1, 1.14, z1 - 1, 0.4, 0.06, 0.5);
  });
  for (const x of [2885.8, 2892.4]) f.solid(x - 0.45, x + 0.45, z1 - 1.4, z1 - 0.5, 2.4, (k) => {
    k.box(vcMat(0.7), INK, x, 1.2, z1 - 0.95, 0.86, 2.4, 0.86);
    for (const y of [0.55, 1.4]) k.cyl(vcMat(0.6), 0x34343c, x, y, z1 - 1.39, 0.34, 0.34, 0.03, 16, 0, Math.PI / 2);
    k.cyl(vcMat(0.6), 0x34343c, x, 2.1, z1 - 1.39, 0.16, 0.16, 0.03, 12, 0, Math.PI / 2);
  });
  // the machine that does not say what it sells
  f.solid(2901, 2902.2, z0 + 0.4, z0 + 1.25, 2, (k) => {
    k.box(vcMat(0.4), VIOLET, 2901.6, 1, z0 + 0.82, 1.1, 2, 0.8);
    k.box(glowMat(), 0xffe8ff, 2901.44, 1.2, z0 + 1.23, 0.66, 1.3, 0.02);
    for (let i = 0; i < 12; i++) k.box(vcMat(0.8), 0x8a6a48, 2901.24 + (i % 3) * 0.2, 0.72 + Math.floor(i / 3) * 0.32, z0 + 1.25, 0.15, 0.2, 0.03);
    k.box(vcMat(0.4), INK, 2901.98, 1.2, z0 + 1.23, 0.22, 0.5, 0.03);
    k.box(vcMat(0.4), INK, 2901.44, 0.28, z0 + 1.23, 0.6, 0.2, 0.03);
  });
  fixtureSpot(b, { catalog: 'gs-vend', label: 'Mystery Machine (Gold Spike)', hint: 'five dollars, no clues', x: 2901.6, z: z0 + 2, radius: 1.5 });
  const wall = f.sheet.add(620, 250, (ctx, w, hh) => {
    ctx.fillStyle = '#e8406a';
    ctx.fillRect(0, 0, w, hh);
    for (const [c, y, r] of [['#ff6a4a', 210, 190], ['#c82a5a', 250, 130], ['#6a2a8a', 270, 90]] as const) for (let i = 0; i < 5; i++) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(60 + i * 140 + (r % 50), y, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(30,14,40,0.9)';
    ctx.beginPath();
    ctx.roundRect(26, 26, 250, 108, 16);
    ctx.fill();
    ctx.fillStyle = '#ffd45a';
    ctx.font = '900 50px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOLD', 151, 58, 220);
    ctx.fillText('SPIKE', 151, 106, 220);
    // the boy in the green helmet, two fingers up
    const at = (x: number, y: number, r: number, c: string, ry = r): void => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    at(430, 236, 74, '#f4f0ea', 50);
    at(430, 134, 66, '#f8d0b0', 60);
    ctx.fillStyle = '#3a9a5a';
    ctx.beginPath();
    ctx.ellipse(430, 112, 76, 70, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(354, 106, 152, 14);
    for (const x of [402, 458]) {
      at(x, 106, 25, '#2a2a34');
      at(x, 106, 19, '#ffc84a');
      at(x - 5, 100, 6, '#fff6d8');
      at(x, 142, 7, '#1c1620', 10);
    }
    ctx.strokeStyle = '#1c1620';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(430, 158, 18, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.strokeStyle = '#f8d0b0';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(530, 178);
    ctx.lineTo(516, 112);
    ctx.moveTo(536, 178);
    ctx.lineTo(556, 114);
    ctx.stroke();
    at(534, 190, 24, '#f8d0b0');
  });
  const names = [
    f.sheet.text(520, 84, 'THE YARD', '#ffd45a', '#17161b', '"Arial Black", Impact, sans-serif', 'GAMES  •  STAGE  •  ONE LARGE SNAKE'),
    f.sheet.text(520, 84, 'PLAY SOMETHING', '#5affea', '#1a0a3a', '"Arial Black", Impact, sans-serif', 'THE HIGH SCORE IS OLDER THAN HE IS'),
    f.sheet.text(520, 84, 'OGDEN AVENUE', '#ffd45a', '#17161b', '"Arial Black", Impact, sans-serif', 'TAXIS, PIZZA, HOME'),
  ];
  f.draw((k, _p, sheet) => {
    ceilRect(k, tin(), x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4, h - 0.03, 4);
    for (const z of [-6229, -6222.2, -6215.6]) k.box(vcMat(0.6), WOOD, (x0 + x1) / 2, h - 0.2, z, x1 - x0 - 0.8, 0.36, 0.34);
    sheet.quad(k, wall, x1 - 0.42, 2.05, -6216.8, 6.8, 2.74, -Math.PI / 2);
    k.box(vcMat(0.8), PINK, x1 - 0.41, 2.05, -6216.8, 0.02, 3.6, 7);
    sheet.quad(k, names[0], YARD_DOOR.x, 3.3, z0 + 0.43, 3.4, 0.55, 0);
    sheet.quad(k, names[1], x0 + 0.43, 3, -6227.3, 4.6, 0.74, Math.PI / 2);
    sheet.quad(k, names[2], DOOR.x, 3.3, z1 - 0.43, 3.4, 0.55, Math.PI);
    // the bar's head: screens on both sides, shelves of bottles in blue
    k.box(vcMat(0.5), INK, bx, 3.7, bz, 9.6, 0.24, 1.8);
    for (const s of [-4.5, 4.5]) k.box(vcMat(0.5), INK, bx + s, (3.8 + h) / 2, bz, 0.12, h - 3.8, 0.12);
    k.box(glowMat(), BLUE, bx, 3.56, bz + 0.92, 9.6, 0.05, 0.03);
    k.box(glowMat(), BLUE, bx, 3.56, bz - 0.92, 9.6, 0.05, 0.03);
    for (const [q, u] of [-3.4, -1.15, 1.15, 3.4].entries()) for (const [d, ry] of [[0.95, 0], [-0.95, Math.PI]] as const) screen(k, bx + u, 3.02, bz + d, 1.6, ry, q + (ry ? 2 : 0));
    // bottles and a light board on the wall behind it
    bottles(k, bx, 1, z0 + 0.44, 9, 5, 0, BLUE, 9);
    k.box(vcMat(0.5), INK, bx, 0.48, z0 + 0.66, 9.4, 0.96, 0.5);
    // lamps over the pool tables, coloured light over the floor
    for (const z of [-6229.4, -6225.4]) for (const u of [-0.7, 0.7]) pendant(k, 2880.3 + u, 2.3, z, h, 0.24, 0xffe0a0, z < -6227 ? 0x1c5a3a : 0x7a1c2a);
    for (const [i, [x, z]] of [[2885, -6220.6], [2889, -6220.6], [2893, -6220.6], [2885, -6217], [2889, -6217.4], [2893, -6217]].entries()) {
      k.cyl(vcMat(0.4), INK, x, h - 0.42, z, 0.12, 0.16, 0.34, 10, 0, 0.4);
      k.cyl(glowMat(), [PINK, VIOLET, GREEN, BLUE, PINK, GREEN][i], x, h - 0.6, z + 0.05, 0.13, 0.13, 0.03, 10, 0, 0.4);
    }
    k.cyl(vcMat(0.4), INK, 2889, h - 0.4, -6219, 0.01, 0.01, 0.6, 4);
    const ball = new THREE.IcosahedronGeometry(0.34, 1);
    k.add(ball, vcMat(0.08, 0.95), 0xe8ecf2, 2889, h - 0.98, -6219);
    for (let i = 0; i < 26; i++) k.box(glowMat(), [PINK, VIOLET, GREEN, BLUE, 0xffffff][i % 5], 2885 + ((i * 37) % 80) / 10, 0.034, -6221 + ((i * 53) % 60) / 10, 0.16, 0.004, 0.16, i);
    // strips of colour where the walls meet the ceiling
    for (const [x, z, w, d, c] of [[(x0 + x1) / 2, z0 + 0.46, x1 - x0 - 1, 0.05, VIOLET], [(x0 + x1) / 2, z1 - 0.46, x1 - x0 - 1, 0.05, PINK], [x0 + 0.46, (z0 + z1) / 2, 0.05, z1 - z0 - 1, GREEN]] as const) k.box(glowMat(), c, x, h - 0.3, z, w, 0.06, d);
  });
  f.finish('gold-spike', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DOOR.x, width: PASSAGE.x1 - PASSAGE.x0 }, { side: 'north', at: YARD_DOOR.x, width: YARD_PASSAGE.x1 - YARD_PASSAGE.x0 }]));
}
