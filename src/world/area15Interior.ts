import * as THREE from 'three';
import { askewPassage } from './askewPassage';
import type { WorldBuilder } from './builder';
import { diningTable } from './diningKit';
import { Kit, catDistance, glassMat, glowMat, vcMat } from './interiorKit';
import type { GateBox } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { mat } from './props';
import { lazyInterior } from './themedKit';
import { cable, floorRect, gateOf, pottedTree } from './walkinKit';
import { COLD, DOOR, FREEZER, MART, PASSAGE, SPINE, TO_MART } from '../realMap/area15Facts.ts';
import './area15Catalogs';

/*
 * AREA15 inside, made for the true-size map from pictures of it: the Spine, one tall black hall under strips of violet light, with a painted wall that glows,
 * a bar round the foot of a great maple whose leaves are lamps, lanterns to stand at, and noodles. In the real house a surreal grocery lies off it, and here
 * too, but this one, Maybe Mart, its goods and all the things that stand about are the game's own. World metres; where the rooms are is said in
 * realMap/area15Facts.ts.
 */
const INK = 0x120e1c;
const STEEL = 0x1c1a28;
const VIOLET = 0x7a4cff;
const PINK = 0xff4fb0;
const AQUA = 0x3fe0e8;
const AMBER = 0xffa030;
const TEAL = 0x0fa396;
const CORAL = 0xff6a4d;
const TAG = 0xffc928;
/** The tree stands here, and the bar round it. */
const TREE = { x: -793.4, z: -1902.4, w: 9, d: 5.4 } as const;
const FISH = { x: -809.4, z: -1903.6 } as const;
const BAR: BarLook = { top: 0x2a2030, front: 0x1c1626, trim: 0x2c2238, stool: 0x3a2a5c, glow: AMBER, bartender: [0x17181c, 0x4a2aa0] };

type Gap = { side: 'west' | 'east' | 'north' | 'south'; at: number; half: number; h: number };
/** Four walls that stand inside the outline, 0.4 m thick, with the ways through them. */
function walls(b: WorldBuilder, r: { x0: number; x1: number; z0: number; z1: number; h: number }, m: THREE.Material, skip: readonly Gap['side'][], gaps: readonly Gap[]): void {
  for (const side of ['west', 'east', 'north', 'south'] as const) {
    if (skip.includes(side)) continue;
    const alongX = side === 'north' || side === 'south';
    const line = side === 'west' ? r.x0 + 0.2 : side === 'east' ? r.x1 - 0.2 : side === 'north' ? r.z0 + 0.2 : r.z1 - 0.2;
    const put = (a: number, e: number, y0: number, y1: number): void => {
      if (e - a < 0.02) return;
      if (alongX) b.box((a + e) / 2, y0, line, e - a, y1 - y0, 0.4, m, true);
      else b.box(line, y0, (a + e) / 2, 0.4, y1 - y0, e - a, m, true);
    };
    const [from, to] = alongX ? [r.x0, r.x1] : [r.z0, r.z1];
    let at = from;
    for (const g of gaps.filter((q) => q.side === side).sort((p, q) => p.at - q.at)) {
      put(at, g.at - g.half, 0, r.h);
      put(g.at - g.half, g.at + g.half, g.h, r.h);
      at = g.at + g.half;
    }
    put(at, to, 0, r.h);
  }
}
const lid = (b: WorldBuilder, r: { x0: number; x1: number; z0: number; z1: number; h: number }, m: THREE.Material): THREE.Mesh => b.box((r.x0 + r.x1) / 2, r.h, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.25, r.z1 - r.z0, m);

/** Ground concrete with the cracks and the shine left in it. */
const concrete = (): THREE.MeshStandardMaterial =>
  carpet('area15-floor', '#2a2636', (ctx, S) => {
    for (let i = 0; i < 240; i++) {
      const [x, y, r] = [(i * 173) % S, (i * 283) % S, 10 + ((i * 29) % 46)];
      ctx.fillStyle = i % 2 ? 'rgba(92,84,120,0.09)' : 'rgba(12,10,20,0.12)';
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r, r * 0.55, i, 0, 7);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(10,8,16,0.7)';
    ctx.fillRect(0, 0, S, 2);
    ctx.fillRect(0, 0, 2, S);
  });

const tiles = (): THREE.MeshStandardMaterial =>
  carpet('area15-tiles', '#e9efe9', (ctx, S) => {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      ctx.fillStyle = (i + j) % 2 ? '#bfe0da' : (i * 3 + j) % 5 ? '#eef2ec' : '#e4eae4';
      ctx.fillRect((i * S) / 8 + 1, (j * S) / 8 + 1, S / 8 - 2, S / 8 - 2);
    }
  });

const hue = (h: number, s: number, l: number): number => new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l).getHex();

// ---------------------------------------------------------------- the shells

export function buildArea15Doors(b: WorldBuilder): void {
  askewPassage(b, DOOR, PASSAGE, { wall: mat(INK, 0.8), floor: mat(0x2a2636, 0.5), ceiling: mat(0x0a0812, 0.9) });
  const k = new Kit();
  for (const [x, s] of [[PASSAGE.x0, 1], [PASSAGE.x1, -1]] as const) for (let i = 0; i < 6; i++) k.box(glowMat(), hue(0.7 + i * 0.05, 0.9, 0.6), x + s * 0.03, PASSAGE.h / 2, PASSAGE.z0 + 0.4 + i * 0.66, 0.04, PASSAGE.h - 0.3, 0.06);
  k.flush(b.root);
  b.zone('AREA15 • Doors', PASSAGE.x0, PASSAGE.x1, PASSAGE.z0, DOOR.z);
}

export function buildArea15Shells(b: WorldBuilder): void {
  const dark = mat(INK, 0.85);
  const black = mat(0x08070d, 0.95);
  walls(b, SPINE, dark, [], [{ side: 'south', at: (PASSAGE.x0 + PASSAGE.x1) / 2, half: (PASSAGE.x1 - PASSAGE.x0) / 2, h: PASSAGE.h }, { side: 'north', at: TO_MART.x, half: TO_MART.half, h: TO_MART.h }]);
  lid(b, SPINE, black);
  const k = new Kit();
  floorRect(k, concrete(), SPINE.x0, SPINE.x1, SPINE.z0, SPINE.z1, 0.028, 6);
  // Maybe Mart: its front wall is the Spine's
  walls(b, MART, mat(0xdff0ea, 0.8), ['south'], [{ side: 'north', at: FREEZER.x, half: FREEZER.half, h: FREEZER.h }]);
  lid(b, MART, mat(0xe8efec, 0.9, 0, { emissive: 0xd8e6e4, emissiveIntensity: 0.34 })); // (white tiles: only the floor's light would reach them)
  floorRect(k, tiles(), MART.x0, MART.x1, MART.z0, MART.z1, 0.028, 4, 0xc4ccc8);
  // (seen from in here the Spine's wall is the grocery's)
  for (const [a, e, y] of [[MART.x0 + 0.4, TO_MART.x - TO_MART.half, 0], [TO_MART.x + TO_MART.half, MART.x1 - 0.4, 0], [TO_MART.x - TO_MART.half, TO_MART.x + TO_MART.half, TO_MART.h]]) k.box(vcMat(0.8), 0xdff0ea, (a + e) / 2, (y + MART.h) / 2, MART.z1 - 0.03, e - a, MART.h - y, 0.06);
  // behind the freezer
  walls(b, COLD, black, ['south'], []);
  lid(b, COLD, black);
  floorRect(k, vcMat(0.4), COLD.x0, COLD.x1, COLD.z0, COLD.z1, 0.03, 4, 0xcfe0f4);
  k.flush(b.root);
  b.light(VIOLET, 60, 34, -809, 7.2, -1899, 1);
  b.light(0x4a60ff, 46, 30, -828, 6.6, -1908, 1);
  b.light(0xffc070, 34, 22, TREE.x, 3.4, TREE.z + 4.4, 1);
  b.light(PINK, 40, 26, -790, 6.4, -1888, 1);
  b.light(0xf2fff8, 17, 30, -826.6, 4.2, -1929, 1);
  b.light(0xf2fff8, 17, 30, -812.4, 4.2, -1937, 1);
  b.light(0x9ac8ff, 16, 14, (COLD.x0 + COLD.x1) / 2, 2.6, -1951, 1);
  b.zone('AREA15 • The Spine', SPINE.x0, SPINE.x1, SPINE.z0, SPINE.z1);
  b.zone('Maybe Mart', MART.x0, MART.x1, MART.z0, MART.z1);
  b.zone('Freezer 4', COLD.x0, COLD.x1, COLD.z0, COLD.z1);
}

const spineGate = (): GateBox => gateOf(SPINE.x0, SPINE.x1, SPINE.z0, SPINE.z1, SPINE.h, [{ side: 'south', at: (PASSAGE.x0 + PASSAGE.x1) / 2, width: 3.6 }, { side: 'north', at: TO_MART.x, width: TO_MART.half * 2 }]);
const martGate = (): GateBox => gateOf(MART.x0, MART.x1, COLD.z0, MART.z1, MART.h, [{ side: 'south', at: TO_MART.x, width: TO_MART.half * 2 }]);

// ---------------------------------------------------------------- the Spine

export function buildArea15Spine(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = SPINE;
  // (the bar, its bottles and its guests are a step of the building by themselves)
  const bar = new Fitout(b, 'AREA15', [64, 64]);
  bar.bar(TREE.x, TREE.z, TREE.w, TREE.d, BAR, 'a15-tree', 'The Tree Bar (AREA15)', 'a drink that changes colour, bark', 41);
  bar.finish('area15-bar', spineGate());
  const f = new Fitout(b, 'AREA15', [1024, 1024]);
  f.food(x1 - 0.5, -1890.4, -Math.PI / 2, 8, 4.2, 0x1a1426, { text: 'MIDNIGHT NOODLES', fg: '#ffb0e0', bg: '#1a1030', sub: 'OPEN AT NOON' }, 'a15-noodles', 'Midnight Noodles', 'squid ink noodles, two buns, broth', PINK, [0x2a2230, 0xf0e4d0], { shirt: 0x17181c, vest: 0xff4fb0 });
  for (const [i, [x, z]] of ([[-787.4, -1886.6], [-787.4, -1890.4], [-787.4, -1894.2], [-791.8, -1885.4]] as const).entries()) diningTable(f, x, z, 0x2c2440, 0x5a2a8a, i % 2 === 0, true);
  // lanterns to stand at, cut like leaves
  const lanterns: [number, number, number][] = [[-801.2, -1896.4, AMBER], [-800.8, -1908.8, AMBER], [-786, -1909.4, AMBER], [-794, -1910.6, AMBER], [-816.6, -1888.4, PINK], [-822.4, -1894.6, AQUA], [-828, -1886.6, AMBER]];
  for (const [i, [x, z, c]] of lanterns.entries()) f.solid(x - 0.44, x + 0.44, z - 0.44, z + 0.44, 1.12, (k, ppl) => {
    k.cyl(glowMat(), c, x, 0.54, z, 0.4, 0.24, 1.06, 9);
    for (let j = 0; j < 3; j++) for (let q = 0; q < 9; q++) {
      const a = ((q + (j % 2) / 2) / 9) * Math.PI * 2;
      const r = 0.27 + j * 0.055;
      for (const s of [-1, 1]) k.box(vcMat(0.6), 0x14101c, x + Math.cos(a) * r, 0.2 + j * 0.34, z + Math.sin(a) * r, 0.05, 0.42, 0.035, -a + s * 0.5);
    }
    k.cyl(vcMat(0.3), 0x1c1626, x, 1.09, z, 0.47, 0.43, 0.05, 9);
    if (i % 2 === 0) for (const s of [-1, 1]) ppl.standing.push({ x: x + s * 0.78, z: z + 0.1 * s, rot: (-s * Math.PI) / 2, shirt: [0x3ab8c8, 0xd86aa8, 0xf2f2f2, 0xe8a02a][(i + (s > 0 ? 1 : 0)) % 4] });
  });
  // wedges of old timber to sit against, in pairs
  for (const [x, z, rot] of [[-827.6, -1899.4, Math.PI / 2], [-827.6, -1904.4, Math.PI / 2], [-804.6, -1917.6, 0], [-799.4, -1917.6, 0]] as const) {
    f.sofa(x, z, rot, 3, 0x4a2f6e, 0x2a2620, x < -820 ? [0.6] : []);
    const [bx, bz] = [x - Math.sin(rot) * 1.05, z - Math.cos(rot) * 1.05];
    f.solid(bx - (rot ? 0.5 : 1.7), bx + (rot ? 0.5 : 1.7), bz - (rot ? 1.7 : 0.5), bz + (rot ? 1.7 : 0.5), 1.5, (k) => {
      const g = new THREE.CylinderGeometry(0.1, 1.5, 2.3, 5, 1);
      g.scale(1.35, 1, 0.42);
      g.rotateY(rot);
      k.add(g, vcMat(0.8), 0x7a4a2c, bx, 1.1, bz);
      for (let i = 0; i < 4; i++) k.box(glowMat(), hue(0.72 + i * 0.05, 0.9, 0.55), bx + Math.sin(rot) * 0.56, 0.25 + i * 0.16, bz + Math.cos(rot) * 0.56, 2 - i * 0.36, 0.03, 0.03, rot);
    });
  }
  // the fish on its low black stage
  f.solid(FISH.x - 4.9, FISH.x + 4.9, FISH.z - 1.6, FISH.z + 1.6, 0.22, (k) => {
    k.box(vcMat(0.4), 0x0c0a12, FISH.x, 0.11, FISH.z, 9.8, 0.22, 3.2);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.box(glowMat(), 0xe8ecff, FISH.x - 4.2 + i * 1.4, 0.235, FISH.z + s * 1.42 + (i % 2) * s * -0.16, 1.42, 0.02, 0.05, (i % 2 ? 1 : -1) * 0.1 * s);
  });
  for (const x of [FISH.x - 1.9, FISH.x + 1.5]) b.collider(x - 0.12, x + 0.12, FISH.z - 0.12, FISH.z + 0.12, 0, 2.2, true);

  // ---- signs and paint
  const mural = f.sheet.add(768, 264, (ctx, w, hh) => {
    ctx.fillStyle = '#1b1036';
    ctx.fillRect(0, 0, w, hh);
    const c = ['#ff4b3a', '#18c07a', '#ffb52e', '#2a62ff', '#ff5fb4', '#14d0d8', '#ff7a24', '#f6f0e2'];
    const n = 88;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) {
      const [x, y, q] = [i * n - 12, j * n, (i * 5 + j * 3) % 4];
      const [cx, cy] = [x + (q === 1 || q === 2 ? n : 0), y + (q > 1 ? n : 0)];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, n, n);
      ctx.clip();
      const kind = (i * 7 + j * 11) % 5;
      if (kind < 3) for (let k = 4; k > 0; k--) {
        ctx.fillStyle = c[(i + j * 2 + k * 3) % 8];
        ctx.beginPath();
        ctx.arc(cx, cy, (n * k) / 4, 0, 7);
        ctx.fill();
      } else if (kind === 3) for (let k = 0; k < 4; k++) {
        ctx.fillStyle = c[(i + j + k * 2) % 8];
        ctx.fillRect(x + (k * n) / 4, y, n / 4, n);
      } else {
        ctx.fillStyle = c[(i * 2 + j) % 8];
        ctx.beginPath();
        ctx.arc(x + n / 2, y + n / 2, n * 0.42, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#1b1036';
        ctx.beginPath();
        ctx.ellipse(x + n / 2, y + n / 2, n * 0.09, n * 0.34, 0, 0, 7); // a cat's eye
        ctx.fill();
      }
      ctx.restore();
    }
  });
  const name = f.sheet.text(420, 96, 'AREA15', '#f2f4ff', '#120e1c', 'Arial, sans-serif');
  const plaque = f.sheet.text(384, 56, 'THE ONE THAT GOT AWAY', '#dfe6ff', '#0c0a12', 'Arial, sans-serif', 'CHROME  •  26 FEET  •  PLEASE DO NOT LICK');
  const mart = [f.sheet.add(300, 100, (ctx, w, hh) => sign(ctx, w, hh, 'MAYBE', '#10c4b2')), f.sheet.add(260, 100, (ctx, w, hh) => sign(ctx, w, hh, 'MART', '#ff6a4d'))];
  const cents = f.sheet.text(220, 110, '99¢', '#d8382a', '#ffc928', '"Arial Black", Impact, sans-serif', 'OR NEAREST OFFER');
  const noodles = f.sheet.add(300, 200, neonBowl);
  const ads = ADS.map((a) => f.sheet.add(250, 190, (ctx, w, hh) => poster(ctx, w, hh, a)));
  f.draw((k, _p, sheet) => {
    sheet.quad(k, mural, x0 + 0.44, 4.3, -1901, 21.8, 7.5, Math.PI / 2, 0xb8b0d0);
    sheet.quad(k, noodles, x1 - 0.44, 6.5, -1890.4, 4.8, 3.2, -Math.PI / 2);
    // a rack of light down the rest of that wall
    for (let i = 0; i < 16; i++) k.box(glowMat(), hue(0.93 - i * 0.022, 0.9, 0.5), x1 - 0.43, 1.6 + ((i * 5) % 7) * 0.42 + 1.6, -1897.6 - i * 1.1, 0.04, 2.2 + ((i * 3) % 5) * 0.55, 0.09);
    sheet.quad(k, name, -796, 6.2, z1 - 0.44, 9.6, 2.2, Math.PI);
    sheet.quad(k, plaque, FISH.x, 0.62, FISH.z + 1.72, 2.6, 0.38, 0);
    for (const s of [-1.2, 1.2]) k.cyl(vcMat(0.4, 0.6), STEEL, FISH.x + s, 0.3, FISH.z + 1.68, 0.02, 0.02, 0.6, 5);
    // roof steel and the strips of light, which lie across it at a slant
    for (let x = x0 + 4; x < x1; x += 7.2) k.box(vcMat(0.7, 0.3), STEEL, x, h - 0.7, (z0 + z1) / 2, 0.18, 0.36, z1 - z0 - 0.8);
    for (let z = z0 + 4; z < z1; z += 8.2) k.box(vcMat(0.7, 0.3), STEEL, (x0 + x1) / 2, h - 0.4, z, x1 - x0 - 0.8, 0.22, 0.14);
    for (let i = 0; i < 12; i++) {
      const [x, z, a] = [x0 + 5 + ((i * 17) % 46), z0 + 5 + ((i * 11) % 33), i % 2 ? 0.5 : -0.62];
      const len = Math.min(7.5, 2 * Math.min(x - x0, x1 - x) - 1.4);
      k.box(vcMat(0.6), 0x0c0a12, x, h - 1.02, z, len + 0.2, 0.1, 0.26, a);
      k.box(glowMat(), [VIOLET, 0x9a6cff, 0x5a50ff][i % 3], x, h - 1.08, z, len, 0.05, 0.14, a);
    }
    for (const [x, z, d] of [[-812, -1916, 0.55], [-790, -1914, 0.4]] as const) {
      const pipe = new THREE.CylinderGeometry(d, d, 40, 12, 1, true);
      pipe.rotateZ(Math.PI / 2);
      k.add(pipe, vcMat(0.5, 0.4), 0x24202e, -809, h - 1.5 + d * 0.2, z + (x < -800 ? 0 : 1.6));
    }
    // light thrown on the floor in rings, as if through water
    for (const [x, z, n, c] of [[-819, -1905, 7, 0x4a2a9a], [-803.4, -1887.6, 6, 0x8a2a78], [-800, -1914.4, 5, 0x7a4a1c], [-829.6, -1914, 6, 0x1f5a8a]] as const) for (let i = 1; i <= n; i++) {
      const g = new THREE.RingGeometry(i * 0.42, i * 0.42 + 0.17, 28, 1, i * 0.9, Math.PI * 1.7);
      g.rotateX(-Math.PI / 2);
      k.add(g, glowMat(), c, x, 0.034 + i * 0.0004, z);
    }
    // jellyfish made of light
    for (const [x, y, z, c, r] of [[-824, 6.1, -1913, AQUA, 0.95], [-817.6, 7, -1892.4, PINK, 0.8], [-804, 6.4, -1909, 0x9a7cff, 0.9], [-829, 6.8, -1889, 0x6ab0ff, 0.7], [-786.6, 6.9, -1916, AQUA, 0.75]] as const) {
      const dome = new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.scale(1, 0.72, 1);
      k.add(dome, glowMat(), c, x, y, z);
      const rim = new THREE.TorusGeometry(r * 0.98, 0.05, 5, 22);
      rim.rotateX(Math.PI / 2);
      k.add(rim, glowMat(), 0xffffff, x, y, z);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        const l = 1 + ((i * 7) % 5) * 0.28;
        k.box(glowMat(), c, x + Math.cos(a) * r * 0.72, y - l / 2, z + Math.sin(a) * r * 0.72, 0.035, l, 0.035);
      }
      cable(k, x, y + r * 0.7, h - 0.1, z);
    }
    martFront(k, sheet, mart, cents, ads);
    // the trunk and its limbs, over the shelf of bottles
    const bark = vcMat(0.9);
    k.cyl(bark, 0x4a3424, TREE.x, 3, TREE.z, 0.34, 0.62, 1.7, 9);
    for (const [ax, az, len, rise] of LIMBS) {
      const g = new THREE.CylinderGeometry(0.07, 0.24, len, 6);
      g.translate(0, len / 2, 0);
      g.rotateZ(-rise);
      g.rotateY(Math.atan2(-az, ax));
      k.add(g, bark, 0x4a3424, TREE.x, 3.6, TREE.z);
    }
    for (const [x, z, t] of [[-834.4, -1918.6, 2.6], [-783.8, -1919.6, 2.6], [-783.8, -1882.6, 2.4]] as const) pottedTree(k, x, z, t, 0x2c2238);
  });
  for (const [x, z] of [[-834.4, -1918.6], [-783.8, -1919.6], [-783.8, -1882.6]]) b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 1.2, true);
  b.crowd.tourists.push(
    { pts: [[-806.4, -1884], [-806.4, -1896], [-801.6, -1912], [-806.4, -1896]], prop: 'camera' },
    { pts: [[-813, -1885], [-821, -1898], [-820, -1919], [-821, -1898]], prop: 'bag' },
    { pts: [[-784.6, -1899], [-784.6, -1912.4], [-799.6, -1913], [-784.6, -1912.4]], prop: 'yard-drink' },
  );
  b.pickup(TREE.x + 3.6, 1.14, TREE.z + 2.4, 3, 'Tree Bar Pack', true);
  f.finish('area15-spine', spineGate());
  living(b);
}

/** Free letters with an edge, for the grocery's name. */
function sign(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, color: string): void {
  ctx.fillStyle = '#120e1c';
  ctx.fillRect(0, 0, w, h);
  let px = h * 0.86;
  ctx.font = `900 ${px}px "Arial Black", Impact, sans-serif`;
  px *= Math.min(1, (w * 0.94) / ctx.measureText(text).width);
  ctx.font = `900 ${px}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = px * 0.09;
  ctx.strokeStyle = '#f6f0e2';
  ctx.strokeText(text, w / 2, h / 2 + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2 + 2);
}

/** A bowl, steam and two chopsticks, bent from neon. */
function neonBowl(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#120e1c';
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = 'round';
  const tube = (color: string, path: () => void): void => {
    for (const [px, c, a] of [[16, color, 0.18], [8, color, 0.9], [3, '#ffffff', 0.9]] as const) {
      ctx.globalAlpha = a;
      ctx.strokeStyle = c;
      ctx.lineWidth = px;
      ctx.beginPath();
      path();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  tube('#ff4fb0', () => {
    ctx.moveTo(56, 104);
    ctx.lineTo(244, 104);
    ctx.bezierCurveTo(240, 150, 200, 178, 150, 178);
    ctx.bezierCurveTo(100, 178, 60, 150, 56, 104);
  });
  tube('#ffb030', () => {
    ctx.moveTo(176, 96);
    ctx.lineTo(262, 22);
    ctx.moveTo(196, 96);
    ctx.lineTo(276, 38);
  });
  for (const [i, x] of [88, 120, 152].entries()) tube('#3fe0e8', () => {
    ctx.moveTo(x, 88);
    ctx.bezierCurveTo(x - 16, 72, x + 16, 58, x, 40 - i * 6);
  });
}

interface Ad {
  readonly say: readonly string[];
  readonly bg: string;
  readonly fg: string;
  readonly burst: string;
}
const ADS: readonly Ad[] = [
  { say: ['NEXT WEEK’S', 'TUNA'], bg: '#0fa396', fg: '#fff6da', burst: 'CAUGHT THURSDAY' },
  { say: ['DECAF', 'GRAVITY'], bg: '#ff6a4d', fg: '#fff6da', burst: 'FALLS SLOWER' },
  { say: ['LEFT SOCKS', '12 FOR 11'], bg: '#4a2f9e', fg: '#ffe27a', burst: 'RIGHTS SOON' },
  { say: ['BOX,', 'EMPTY'], bg: '#f2b13c', fg: '#2a1238', burst: 'STILL IN BOX' },
];
function poster(ctx: CanvasRenderingContext2D, w: number, h: number, a: Ad): void {
  ctx.fillStyle = a.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.arc(w / 2, h / 2, w, i * 0.698, i * 0.698 + 0.349);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = a.fg;
  a.say.forEach((t, i) => {
    let px = 58;
    ctx.font = `900 ${px}px "Arial Black", Impact, sans-serif`;
    px *= Math.min(1, (w * 0.86) / ctx.measureText(t).width);
    ctx.font = `900 ${px}px "Arial Black", Impact, sans-serif`;
    ctx.fillText(t, w / 2, h * (0.26 + i * 0.32));
  });
  ctx.fillStyle = '#f6f0e2';
  ctx.fillRect(w * 0.08, h * 0.79, w * 0.84, h * 0.15);
  ctx.fillStyle = '#2a1238';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(a.burst, w / 2, h * 0.87);
}

type Sheet = Fitout['sheet'];
type Px = ReturnType<Sheet['add']>;
/** The grocery's front on the Spine: a price tag as high as a house, the way in cut out of its foot, posters on both sides and its name in lights. */
function martFront(k: Kit, sheet: Sheet, mart: readonly Px[], cents: Px, ads: readonly Px[]): void {
  const z = SPINE.z0 + 0.4;
  const { x, half, h } = TO_MART;
  const paint = vcMat(0.45);
  for (const s of [-1, 1]) {
    k.box(paint, TAG, x + s * (half + 0.75), h / 2, z + 0.3, 1.5, h, 0.6);
    k.box(glowMat(), 0xffe9a0, x + s * (half + 0.03), h / 2, z + 0.62, 0.07, h, 0.05);
  }
  // the tag's head, its two corners cut
  const wide = half + 1.5;
  const head = new THREE.Shape([[-wide, h], [wide, h], [wide, 5.9], [1.5, 8.1], [-1.5, 8.1], [-wide, 5.9]].map(([u, y]) => new THREE.Vector2(u, y)));
  k.add(new THREE.ExtrudeGeometry(head, { depth: 0.6, bevelEnabled: false }), paint, TAG, x, 0, z);
  k.box(glowMat(), 0xffe9a0, x, h - 0.03, z + 0.62, half * 2, 0.07, 0.05);
  const hole = new THREE.TorusGeometry(0.5, 0.16, 8, 22);
  k.add(hole, vcMat(0.3, 0.7), 0xd8dade, x, 7.2, z + 0.62);
  const dot = new THREE.CircleGeometry(0.42, 20);
  k.add(dot, vcMat(0.9), INK, x, 7.2, z + 0.605);
  const cord = new THREE.TorusGeometry(1.5, 0.05, 5, 20, Math.PI);
  k.add(cord, vcMat(0.8), 0xf6f0e2, x + 1.5, 7.2, z + 0.7);
  sheet.quad(k, cents, x, 5, z + 0.63, 3.4, 1.7, 0);
  sheet.quad(k, mart[0], -811.6, 5.5, z + 0.12, 5.4, 1.8, 0);
  sheet.quad(k, mart[1], -806, 5.5, z + 0.12, 4.7, 1.8, 0);
  // a shelf of light under the name, and the posters in their frames
  for (const [a, e] of [[-834.8, -824.4], [-815.6, -802.8]]) {
    k.box(paint, TAG, (a + e) / 2, 4.1, z + 0.18, e - a, 0.28, 0.36);
    k.box(paint, TAG, (a + e) / 2, 0.62, z + 0.18, e - a, 0.28, 0.36);
    const n = Math.round((e - a) / 3.2);
    for (let i = 0; i < n; i++) sheet.quad(k, ads[(i + (a < -820 ? 0 : 2)) % 4], a + ((i + 0.5) * (e - a)) / n, 2.36, z + 0.06, (e - a) / n - 0.24, 3, 0, 0xe0dce8);
  }
}

/** The tree's limbs: which way, how long, how far from upright. */
const LIMBS: readonly (readonly [number, number, number, number])[] = [[1, 0.2, 3.6, 0.95], [-1, 0.35, 3.6, 0.95], [0.5, 0.9, 2.9, 0.8], [-0.5, 0.95, 2.9, 0.85], [0.6, -0.8, 3, 0.85], [-0.6, -0.85, 3, 0.8], [0.15, 0.1, 3, 0.1], [0.9, -0.3, 3.8, 0.7], [-0.9, -0.2, 3.7, 0.65]];
/** Clouds of leaves: across, up, back, how big, which lamp they hang on. */
const CLOUDS: readonly (readonly [number, number, number, number, number])[] = [
  [0, 7.3, 0, 1.5, 0], [1.7, 6.9, 0.5, 1.5, 1], [-1.7, 6.9, -0.4, 1.5, 2], [0.4, 6.6, 1.7, 1.4, 3], [-0.5, 6.5, -1.7, 1.4, 4], [3.2, 6, 0.3, 1.45, 2], [-3.2, 6, 0.4, 1.45, 0], [2.2, 5.8, 1.7, 1.3, 4], [-2.2, 5.7, 1.7, 1.3, 1],
  [2.2, 5.8, -1.6, 1.3, 3], [-2.3, 5.8, -1.6, 1.3, 3], [4.2, 5.2, 0.9, 1.1, 0], [-4.2, 5.2, -0.5, 1.1, 4], [0, 5.5, 2.5, 1.1, 2], [0, 5.5, -2.4, 1.1, 1], [4, 5.1, -1, 1, 1], [-4, 5.1, 1.2, 1, 3],
];

/** What moves out there: the leaves change colour, and the fish answers. */
function living(b: WorldBuilder): void {
  let wag = 0;
  let said = 0;
  const LINES = ['It is chrome. It tastes like chrome. He checked.', 'The tail moves. He leaves without turning his back on it.', 'He counts the ribs. Twenty-two. He would have left fewer.', 'He says something to it, low, in fish.'];
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(FISH.x, 0, FISH.z + 2.6), radius: 1.9, label: 'The One That Got Away', hint: 'do not lick', say: () => {
    wag = 4;
    return LINES[said++ % LINES.length];
  } });
  lazyInterior(b, 'interior:area15-living', spineGate(), (group) => {
    // leaves: a hundred odd to a cloud, five lamps between them all
    const lamps = Array.from({ length: 5 }, () => new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    const pos: number[][] = lamps.map(() => []);
    let s = 77;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    const [p, u, v] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const [cx, cy, cz, size, lamp] of CLOUDS) for (let i = 0; i < 130; i++) {
      p.set(r() - 0.5, (r() - 0.5) * 0.75, r() - 0.5).normalize().multiplyScalar(size * (0.72 + r() * 0.42));
      p.y *= 0.72;
      u.set(r() - 0.5, (r() - 0.5) * 0.5, r() - 0.5).normalize();
      v.set(p.x, p.y - 0.9, p.z).normalize();
      const l = 0.2 + r() * 0.16;
      const at = (a: number, c: number): number[] => [TREE.x + cx + p.x + u.x * a * l + v.x * c * l, cy + p.y + u.y * a * l + v.y * c * l, TREE.z + cz + p.z + u.z * a * l + v.z * c * l];
      // three points and a stalk
      pos[lamp].push(...at(0, 1.5), ...at(-0.32, 0.4), ...at(0.32, 0.4), ...at(-1, 0.75), ...at(-0.1, -0.1), ...at(-0.3, 0.55), ...at(1, 0.75), ...at(0.3, 0.55), ...at(0.1, -0.1), ...at(0, -0.4), ...at(0.32, 0.45), ...at(-0.32, 0.45));
    }
    pos.forEach((q, i) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      group.add(new THREE.Mesh(g, lamps[i]));
    });
    // the fish, nose to the west: bones of chrome
    const bones = new Kit();
    const chrome = vcMat(0.18, 0.92);
    const back = (t: number): number => 2 + Math.sin(t * Math.PI) * 0.42;
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      const x = FISH.x - 2.5 + t * 5;
      const y = back(t);
      const big = Math.sin(Math.min(1, t * 1.15 + 0.18) * Math.PI) * 1.05 + 0.18;
      const v2 = new THREE.CylinderGeometry(0.1 + big * 0.05, 0.1 + big * 0.05, 0.17, 9);
      v2.rotateZ(Math.PI / 2);
      bones.add(v2, chrome, 0xdfe6ff, x, y, FISH.z);
      for (const side of [-1, 1]) {
        const rib = new THREE.TorusGeometry(big, 0.035, 5, 12, Math.PI * 0.62);
        rib.rotateY(Math.PI / 2);
        rib.scale(1, 1, side * 0.72);
        rib.rotateX(Math.PI);
        bones.add(rib, chrome, 0xcfd8f4, x + 0.05, y - big * 0.02, FISH.z);
      }
      bones.box(chrome, 0xdfe6ff, x, y + 0.24 + big * 0.2, FISH.z, 0.05, 0.36 + big * 0.42, 0.05);
      if (i % 2 === 0) bones.box(glowMat(), 0x58c8ff, x, y, FISH.z, 0.05, 0.3 + big * 0.06, 0.3 + big * 0.06);
    }
    // the head: two plates, a jaw with teeth, an eye like a headlamp
    const skull = new THREE.SphereGeometry(0.95, 14, 10);
    skull.scale(1.25, 0.86, 0.62);
    bones.add(skull, chrome, 0xe8edff, FISH.x - 3.3, back(0) + 0.05, FISH.z);
    for (const side of [-1, 1]) {
      const eye = new THREE.TorusGeometry(0.25, 0.07, 6, 18);
      bones.add(eye, chrome, 0xffffff, FISH.x - 3.6, back(0) + 0.24, FISH.z + side * 0.53, side < 0 ? Math.PI : 0);
      const pupil = new THREE.CircleGeometry(0.2, 16);
      bones.add(pupil, glowMat(), 0x9ae8ff, FISH.x - 3.6, back(0) + 0.24, FISH.z + side * 0.56, side < 0 ? Math.PI : 0);
    }
    for (let i = 0; i < 9; i++) bones.cyl(chrome, 0xffffff, FISH.x - 4.45 + i * 0.13, back(0) - 0.52 - i * 0.012, FISH.z + (i % 2 ? 0.12 : -0.12), 0.012, 0.045, 0.2, 5);
    const jaw = new THREE.SphereGeometry(0.62, 10, 6);
    jaw.scale(1.3, 0.24, 0.6);
    bones.add(jaw, chrome, 0xd4dcf6, FISH.x - 3.95, back(0) - 0.74, FISH.z);
    for (const x of [FISH.x - 1.9, FISH.x + 1.5]) bones.cyl(vcMat(0.4, 0.6), STEEL, x, 1.05, FISH.z, 0.06, 0.09, 1.7, 8);
    bones.flush(group);
    const fin = new Kit();
    for (let i = 0; i < 11; i++) {
      const a = (i / 10 - 0.5) * 1.9;
      const len = 1.1 + Math.abs(a) * 0.55;
      const ray = new THREE.BoxGeometry(len, 0.07, 0.05);
      ray.translate(len / 2, 0, 0);
      ray.rotateZ(a);
      fin.add(ray, chrome, 0xdfe6ff, 0, 0, 0);
      if (i % 2) fin.box(glowMat(), PINK, Math.cos(a) * len, Math.sin(a) * len, 0, 0.12, 0.12, 0.06);
    }
    const tail = new THREE.Group();
    tail.position.set(FISH.x + 2.6, back(1), FISH.z);
    fin.flush(tail);
    group.add(tail);
    return [(t, dt) => {
      lamps.forEach((m, i) => m.color.setHSL((t * 0.02 + i * 0.13 + Math.sin(t * 0.11 + i) * 0.05) % 1, 0.85, 0.52 + Math.sin(t * 0.7 + i * 1.7) * 0.05));
      wag = Math.max(0, wag - dt);
      tail.rotation.y = Math.sin(t * 9) * 0.5 * Math.min(1, wag);
    }];
  });
}

// ---------------------------------------------------------------- Maybe Mart

const GOODS = [['MEOW', '#ff6a4d'], ['FOG', '#cfe4ec'], ['TUNA?', '#0fa396'], ['SOCKS L', '#4a2f9e'], ['CLAPS', '#f2b13c'], ['MONDAY', '#3a3f4a'], ['GRAVITY', '#e2487a'], ['SHADOW', '#17181c'], ['BOX', '#b98a54'], ['MAYBE', '#ffc928']] as const;
/** Four shelves of it, a picture two metres and a half wide. */
function shelves(ctx: CanvasRenderingContext2D, w: number, h: number, from: number, cold: boolean): void {
  ctx.fillStyle = cold ? '#d8f0ff' : '#f3f5ee';
  ctx.fillRect(0, 0, w, h);
  const row = h / 4;
  let n = from;
  for (let j = 0; j < 4; j++) {
    let x = 6;
    while (x < w - 24) {
      const [text, color] = GOODS[(n * 7 + j * 3) % 10];
      const bw = 34 + ((n * 13) % 4) * 11;
      const bh = row * (0.52 + ((n * 5) % 4) * 0.09);
      const y = (j + 1) * row - 9 - bh;
      const copies = 1 + (n % 3 === 0 ? 1 : 0);
      for (let c = 0; c < copies && x + bw < w - 4; c++) {
        ctx.fillStyle = color;
        if (n % 4 === 1) {
          ctx.beginPath();
          ctx.ellipse(x + bw / 2, y + 5, bw / 2, 5, 0, 0, 7);
          ctx.fill();
        }
        ctx.fillRect(x, y + 4, bw, bh - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(x + 3, y + bh * 0.34, bw - 6, bh * 0.34);
        ctx.fillStyle = '#17181c';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let px = 15;
        ctx.font = `900 ${px}px Arial, sans-serif`;
        px *= Math.min(1, (bw - 9) / ctx.measureText(text).width);
        ctx.font = `900 ${px}px Arial, sans-serif`;
        ctx.fillText(text, x + bw / 2, y + bh * 0.52);
        x += bw + 2;
      }
      x += 4;
      n++;
    }
    ctx.fillStyle = cold ? '#8ab8d0' : '#0fa396';
    ctx.fillRect(0, (j + 1) * row - 9, w, 9);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) ctx.fillRect(12 + i * (w / 9), (j + 1) * row - 8, 24, 7);
  }
}

/** The cans' stand, and the till. */
const CANS = { x: -820, z: -1933.6 } as const;
const TILL = { x: -811.4, z: -1925.4 } as const;

export function buildArea15Mart(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = MART;
  const f = new Fitout(b, 'Maybe Mart', [1024, 1024]);
  const dry = [0, 5].map((n) => f.sheet.add(430, 300, (ctx, w, hh) => shelves(ctx, w, hh, n, false)));
  const cold = f.sheet.add(160, 300, (ctx, w, hh) => shelves(ctx, w, hh, 3, true));
  // the long shelves, two on either side of the way to the freezers
  const [a, e] = [z0 + 4.2, z1 - 8.4];
  for (const [i, x] of [-830.4, -826.2, -813.6, -809.6].entries()) f.solid(x - 0.55, x + 0.55, a, e, 2.15, (k, _p, sheet) => {
    k.box(vcMat(0.5), 0xf3f5ee, x, 0.1, (a + e) / 2, 1.1, 0.2, e - a);
    k.box(vcMat(0.5), TEAL, x, 2.1, (a + e) / 2, 1.1, 0.12, e - a + 0.04);
    k.box(vcMat(0.6), 0xe2e8e2, x, 1.1, (a + e) / 2, 0.9, 1.9, e - a - 0.02);
    const n = Math.round((e - a) / 2.6);
    for (let q = 0; q < n; q++) for (const s of [-1, 1]) sheet.quad(k, dry[(q + i) % 2], x + s * 0.47, 1.13, a + ((q + 0.5) * (e - a)) / n, (e - a) / n, 1.84, (s * Math.PI) / 2, 0xf0f0ee);
    for (const s of [-1, 1]) k.box(vcMat(0.5), CORAL, x, 1.08, (a + e) / 2 + s * ((e - a) / 2 + 0.03), 1.1, 2.1, 0.06);
  });
  const aisles = [['AISLE 1', 'THINGS'], ['AISLE 2', 'OTHER THINGS'], ['AISLE 3', 'TUESDAYS'], ['AISLE 4', 'REGRETS, CHIPS']].map(([t, s]) => f.sheet.text(230, 84, t, '#f6f0e2', '#0f8a7e', '"Arial Black", Impact, sans-serif', s));
  const lane = f.sheet.text(220, 60, 'LANE 1', '#17181c', '#ffc928', '"Arial Black", Impact, sans-serif', 'YES');
  const never = f.sheet.text(220, 60, 'LANE 2', '#f6f0e2', '#7a2018', '"Arial Black", Impact, sans-serif', 'OPENED ONCE. NOT AGAIN');
  const looking = f.sheet.text(700, 40, 'ALL FREEZERS ARE FOR LOOKING AT. EXCEPT ONE', '#0f3a4a', '#d8f0ff', 'Arial, sans-serif');
  const price = f.sheet.text(200, 60, 'PRICE CHECK', '#d8382a', '#f6f0e2', '"Arial Black", Impact, sans-serif', 'STAND STILL');
  const claps = f.sheet.text(300, 60, 'CANNED APPLAUSE', '#2a1238', '#f2b13c', '"Arial Black", Impact, sans-serif', 'SHAKE WELL');
  const digits = Array.from({ length: 24 }, (_, i) => f.sheet.text(40, 34, String(i + 1), '#0f3a4a', '#d8f0ff', 'Arial, sans-serif'));
  // the tills: a counter with a belt; one is open
  for (const [i, x] of [TILL.x, TILL.x + 3.4].entries()) f.solid(x - 0.45, x + 0.45, TILL.z - 1.7, TILL.z + 1.7, 1, (k, ppl, sheet) => {
    k.box(vcMat(0.5), i ? 0x9aa6a2 : TEAL, x, 0.46, TILL.z, 0.9, 0.92, 3.4);
    k.box(vcMat(0.5), 0x24282b, x, 0.95, TILL.z - 0.4, 0.62, 0.05, 2.3);
    k.box(vcMat(0.4), 0x24282b, x, 1.12, TILL.z + 1.2, 0.42, 0.34, 0.4);
    k.box(glowMat(), i ? 0x5a1a14 : 0x9affd0, x - 0.215, 1.2, TILL.z + 1.2, 0.01, 0.16, 0.28);
    k.cyl(vcMat(0.4, 0.6), 0xb8bec2, x, 1.7, TILL.z + 1.55, 0.025, 0.025, 1.6, 6);
    sheet.quad(k, i ? never : lane, x, 2.5, TILL.z + 1.58, 1.3, 0.36, 0, i ? 0x9a9a9a : 0xffffff);
    sheet.quad(k, i ? never : lane, x, 2.5, TILL.z + 1.52, 1.3, 0.36, Math.PI, i ? 0x9a9a9a : 0xffffff);
    if (!i) {
      ppl.standing.push({ x: x + 0.95, z: TILL.z + 0.7, rot: -Math.PI / 2, shirt: TEAL, vest: CORAL });
      for (const [q, c] of [CORAL, 0x4a2f9e, TAG].entries()) k.box(vcMat(0.6), c, x, 1.08, TILL.z - 1.2 + q * 0.42, 0.22, 0.22 + q * 0.05, 0.2);
    } else k.box(vcMat(0.5), 0xd8382a, x - 0.9, 0.8, TILL.z - 1.6, 0.9, 0.08, 0.04);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'a15-maybe', position: new THREE.Vector3(TILL.x - 1.2, 0, TILL.z - 0.9), end: new THREE.Vector3(TILL.x - 1.2, 0, TILL.z + 1.1), radius: 1.5, label: 'Maybe Mart', hint: 'next week’s tuna, left socks, a box' });
  // the machine that says what things cost
  const PRICES = ['ONE CAT, USED. $4.99.', 'ONE CAT. PRICE WENT UP WHILE WE LOOKED. $6.', 'ONE CAT, PLUS SMOKE. TOBACCO TAX APPLIES. $11.45.', 'TWO FOR ONE. PLEASE BRING THE OTHER ONE.', 'ITEM NOT FOR SALE. ITEM LOOKED PLEASED.'];
  let scans = 0;
  let flash = 0;
  f.solid(-824.9, -824.3, -1927.3, -1926.7, 1.5, (k, _p, sheet) => {
    k.cyl(vcMat(0.4, 0.6), 0xb8bec2, -824.6, 0.6, -1927, 0.05, 0.16, 1.2, 8);
    k.box(vcMat(0.4), 0xf6f0e2, -824.6, 1.42, -1927, 0.24, 0.5, 0.72);
    sheet.quad(k, price, -824.47, 1.5, -1927, 0.68, 0.22, Math.PI / 2);
  });
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(-823.6, 0, -1927), radius: 1.2, label: 'Price Check', hint: 'find out what he costs', say: () => {
    flash = 0.6;
    return PRICES[scans++ % PRICES.length];
  } });
  // a pyramid of cans at the head of the middle way
  let shake = 0;
  let clapped = 0;
  const CLAPS = ['Somebody claps. He bows.', 'A whole room claps, from inside a can. He looks for the room.', 'Slow clap. He takes it anyway.', 'One cough, then nothing. He puts that can at the back.'];
  f.solid(CANS.x - 0.85, CANS.x + 0.85, CANS.z - 0.85, CANS.z + 0.85, 1.3, (k, _p, sheet) => {
    k.box(vcMat(0.5), CORAL, CANS.x, 0.2, CANS.z, 1.7, 0.4, 1.7);
    for (const [ry, dx, dz] of [[0, 0, 0.86], [Math.PI, 0, -0.86], [Math.PI / 2, 0.86, 0], [-Math.PI / 2, -0.86, 0]]) sheet.quad(k, claps, CANS.x + dx, 0.2, CANS.z + dz, 1.6, 0.32, ry);
  });
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(CANS.x, 0, CANS.z + 1.6), radius: 1.5, label: 'Canned Applause', hint: 'shake one', say: () => {
    shake = 2.4;
    return CLAPS[clapped++ % CLAPS.length];
  } });

  // ---- the freezers along the back wall; the fourth from the end is something else
  const step = FREEZER.half * 2;
  const all = Array.from({ length: 30 }, (_, i) => FREEZER.x + (i - 15) * step).filter((x) => x - step / 2 > x0 + 0.45 && x + step / 2 < x1 - 0.45);
  const mine = all.findIndex((x) => Math.abs(x - FREEZER.x) < 0.01);
  const front = z0 + 1.25;
  // (one box of solid on each side of it)
  b.collider(all[0] - step / 2, FREEZER.x - step / 2, z0 + 0.3, front, 0, 2.6, true);
  b.collider(FREEZER.x + step / 2, all[all.length - 1] + step / 2, z0 + 0.3, front, 0, 2.6, true);
  f.draw((k, _p, sheet) => {
    const [l, r] = [all[0] - step / 2, all[all.length - 1] + step / 2];
    k.box(vcMat(0.5), 0xf3f5ee, (l + r) / 2, 2.62, (z0 + 0.4 + front) / 2, r - l, 0.7, front - z0 - 0.4);
    sheet.quad(k, looking, (l + r) / 2, 2.72, front + 0.012, 11, 0.5, 0);
    for (const [i, x] of all.entries()) {
      // numbered from the east end; number 4 is not where it should be
      sheet.quad(k, digits[i === mine ? 3 : all.length - 1 - i + (all.length - 1 - i < 3 || i < mine ? 0 : 1)], x, 2.4, front + 0.012, 0.24, 0.2, 0);
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.5), 0xb8c4c8, x + (s * step) / 2, 1.14, front - 0.02, 0.05, 2.28, 0.06);
      if (i === mine) continue;
      k.box(vcMat(0.5), 0xdfe8ea, x, 0.1, (z0 + 0.4 + front) / 2, step, 0.2, front - z0 - 0.4);
      sheet.quad(k, cold, x, 1.22, front - 0.2, step - 0.06, 2.04, 0, 0xe4f4ff);
      k.box(glassMat(), 0xffffff, x, 1.22, front - 0.01, step - 0.08, 2.04, 0.02);
    }
    // the hollow one: its cheeks and its lid, white with frost
    for (const s of [-1, 1]) k.box(vcMat(0.7), 0xeaf4fb, FREEZER.x + s * (FREEZER.half - 0.03), 1.14, (z0 - 0.2 + front) / 2, 0.04, 2.28, front - z0 + 0.2);
    k.box(glowMat(), 0xbfe6ff, FREEZER.x, FREEZER.h - 0.02, (z0 - 0.2 + front) / 2, step, 0.03, front - z0 + 0.2);
    // lamps in rows, aisle signs, a stripe round the walls
    for (let z = z0 + 3; z < z1 - 1; z += 4.2) for (const x of [-830, -823.4, -816.6, -810]) {
      k.box(vcMat(0.5), 0xf6f8f6, x, h - 0.06, z, 1.6, 0.1, 0.5);
      k.box(glowMat(), 0xf4fffb, x, h - 0.12, z, 1.5, 0.03, 0.36);
    }
    for (const [i, x] of [-832.2, -828.3, -811.6, -807.7].entries()) {
      for (const [ry, dz] of [[0, 0.03], [Math.PI, -0.03]]) sheet.quad(k, aisles[i], x, 3.5, e + 0.4 + dz, 1.9, 0.7, ry);
      for (const s of [-0.8, 0.8]) cable(k, x + s, 3.85, h - 0.05, e + 0.4);
    }
    for (const x of [x0 + 0.42, x1 - 0.42]) for (const [y, c] of [[3.1, TEAL], [3.4, TAG], [3.7, CORAL]]) k.box(vcMat(0.6), c, x, y, (z0 + z1) / 2, 0.03, 0.2, z1 - z0 - 0.8);
    // baskets by the door
    for (let i = 0; i < 6; i++) k.box(vcMat(0.6), i % 2 ? CORAL : TEAL, -826.6, 0.14 + i * 0.13, -1924, 0.62, 0.11, 0.42);
  });
  b.collider(-826.95, -826.25, -1924.25, -1923.75, 0, 0.9, true);
  b.crowd.tourists.push({ pts: [[-818.4, -1924.6], [-818, -1942], [-822, -1942], [-822, -1930]], prop: 'bag' }, { pts: [[-832.2, -1942.6], [-832.2, -1929], [-828.3, -1929], [-828.3, -1942.6]], prop: 'none' });
  f.finish('area15-mart', martGate());
  cold4(b, () => shake, (dt) => (shake = Math.max(0, shake - dt)), () => flash, (dt) => (flash = Math.max(0, flash - dt)));
}

/** The fourth freezer: a door that opens on a hallway, a small room of snow with a moon in it, and the cans that shake. */
function cold4(b: WorldBuilder, shake: () => number, shaken: (dt: number) => void, flash: () => number, flashed: (dt: number) => void): void {
  const { x, half, h } = FREEZER;
  const front = MART.z0 + 1.25;
  let open = 0;
  let want = 0;
  let tried = 0;
  const stop = b.collider(x - half, x + half, front - 0.06, front + 0.02, 0, h, true);
  const room: GateBox = { minX: COLD.x0, maxX: COLD.x1, minZ: COLD.z0, maxZ: front + 0.8, height: COLD.h, doors: [] };
  const LINES = ['The door swings open. It is not a freezer. It is a hallway with a draught.', 'It is still a hallway.', 'Cold air, and somebody humming. It is the moon.'];
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(x, 0, front + 0.9), radius: 1.4, label: 'Freezer 4', hint: 'it is warmer than the others', say: () => {
    const first = want === 0;
    want = 1;
    return first ? LINES[0] : LINES[1 + (tried++ % 2)];
  } });
  // it falls shut behind nobody: only when he has gone well away
  b.every((dt) => {
    if (want && catDistance(room) > 9) want = 0;
    open += Math.sign(want - open) * Math.min(Math.abs(want - open), dt * 1.6);
    const shut = open < 0.35;
    stop.minY = shut ? 0 : -10000;
    stop.topY = shut ? h : -10000;
  });
  const HUM = ['It hums. He hums back.', 'He asks it for a light. It has been giving him one all night.', 'Up close it is about the size of a pizza. He does not say so.'];
  let hums = 0;
  const [mx, mz] = [(COLD.x0 + COLD.x1) / 2 + 2.2, COLD.z0 + 1.5];
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(mx, 0, mz + 1.4), radius: 1.5, label: 'The moon', hint: 'it is awake', say: () => HUM[hums++ % HUM.length] });
  const trees = [[-821, -1953.2, 2.5], [-819.4, -1952.4, 1.9], [-820.9, -1950.4, 2.2], [-817.2, -1953.4, 2.8], [-813, -1949, 2.3], [-812.9, -1947.4, 1.7], [-814.4, -1953.5, 2.1]] as const;
  for (const [tx, tz] of trees) b.collider(tx - 0.3, tx + 0.3, tz - 0.3, tz + 0.3, 0, 1.4, true);
  b.collider(-820.9, -819.5, -1947.9, -1947.4, 0, 0.45, true);
  b.seat({ kind: 'bench', x: -820.2, y: 0, z: -1947.65, h: 0.47, yaw: Math.PI, furniture: true, reach: 1.5 });
  b.pickup(-812.7, 0.05, -1951.6, 5, 'Frozen Pack', true);
  lazyInterior(b, 'interior:area15-freezer', martGate(), (group) => {
    const k = new Kit();
    // the way through, and the room: snow, bare white trees, stars
    k.box(vcMat(0.8), 0xeaf4fb, x, 0.035, MART.z0 + 0.5, half * 2, 0.02, 1.9);
    for (const [i, [tx, tz, t]] of trees.entries()) {
      k.cyl(vcMat(0.7), 0xe8f2fa, tx, t / 2, tz, 0.03, 0.09, t, 6);
      for (let q = 0; q < 7; q++) {
        const g = new THREE.CylinderGeometry(0.008, 0.03, 0.75, 4);
        g.translate(0, 0.37, 0);
        g.rotateZ(0.8);
        g.rotateY(q * 2.4 + i);
        k.add(g, vcMat(0.7), 0xe8f2fa, tx, t * (0.4 + q * 0.085), tz);
      }
      const heap = new THREE.SphereGeometry(0.5, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      heap.scale(1, 0.3, 1);
      k.add(heap, vcMat(0.9), 0xf4faff, tx, 0.02, tz);
    }
    let s = 5;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 120; i++) {
      const [u, y] = [r(), 0.9 + r() * (COLD.h - 1)];
      const side = i % 4;
      const d = 0.015 + r() * 0.02;
      if (side < 2) k.box(glowMat(), 0xe8f2ff, side ? COLD.x0 + 0.42 : COLD.x1 - 0.42, y, COLD.z0 + 0.6 + u * 7.4, 0.01, d, d);
      else k.box(glowMat(), 0xe8f2ff, COLD.x0 + 0.6 + u * 9, side === 2 ? y : COLD.h - 0.02, side === 2 ? COLD.z0 + 0.42 : COLD.z0 + 0.6 + r() * 7.4, d, side === 2 ? d : 0.01, side === 2 ? 0.01 : d);
    }
    k.box(vcMat(0.8), 0xcfdfec, -820.2, 0.22, -1947.65, 1.4, 0.44, 0.5);
    const ball = new THREE.SphereGeometry(0.62, 22, 14);
    k.add(ball, glowMat(), 0xf4f0d8, mx, 1.9, mz);
    for (const [dx, dy, q] of [[0.2, 0.2, 0.13], [-0.24, 0.02, 0.17], [0.08, -0.26, 0.1]]) k.add(new THREE.CircleGeometry(q, 12), glowMat(), 0xd8d2b4, mx + dx, 1.9 + dy, mz + Math.sqrt(0.62 ** 2 - dx * dx - dy * dy) + 0.012);
    k.flush(group);
    const d = new Kit();
    d.box(vcMat(0.4, 0.5), 0xb8c4c8, half, 1.14, 0, half * 2 - 0.02, 2.2, 0.05);
    d.box(glowMat(), 0xd8f0ff, half, 1.2, 0.03, half * 2 - 0.2, 1.9, 0.012);
    d.box(vcMat(0.3, 0.7), 0x5a666c, half * 2 - 0.12, 1.1, 0.06, 0.04, 0.5, 0.05);
    for (let i = 0; i < 26; i++) d.box(glowMat(), 0xffffff, 0.16 + ((i * 37) % 95) / 100, 0.35 + ((i * 53) % 170) / 100, 0.038, 0.05, 0.02, 0.004, i);
    const door = new THREE.Group();
    door.position.set(x - half, 0, front - 0.02);
    d.flush(door);
    group.add(door);
    // the cans, one on another
    const cans: THREE.Group[] = [];
    for (let row = 0; row < 4; row++) for (let i = 0; i < (4 - row) ** 2; i++) {
      const n = 4 - row;
      const c = new Kit();
      c.cyl(vcMat(0.4), 0xf2b13c, 0, 0.11, 0, 0.1, 0.1, 0.2, 10);
      c.cyl(vcMat(0.3, 0.8), 0xd8dade, 0, 0.215, 0, 0.1, 0.1, 0.015, 10);
      c.box(vcMat(0.5), 0x2a1238, 0, 0.11, 0.098, 0.13, 0.08, 0.012);
      const g = new THREE.Group();
      g.position.set(CANS.x + ((i % n) - (n - 1) / 2) * 0.34, 0.4 + row * 0.225, CANS.z + (Math.floor(i / n) - (n - 1) / 2) * 0.34);
      c.flush(g);
      group.add(g);
      cans.push(g);
    }
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.05), new THREE.MeshBasicMaterial({ color: 0x5a1414 }));
    lamp.position.set(-824.46, 1.28, -1927);
    lamp.rotation.y = Math.PI / 2;
    group.add(lamp);
    return [(t, dt) => {
      door.rotation.y = -open * 1.9;
      const q = Math.min(1, shake());
      cans.forEach((g, i) => (g.rotation.z = Math.sin(t * 31 + i * 1.9) * 0.16 * q));
      shaken(dt);
      (lamp.material as THREE.MeshBasicMaterial).color.setHex(flash() > 0 ? 0xff3a20 : 0x5a1414);
      flashed(dt);
    }];
  });
}
