import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { ShopAtlas, text } from './frontAtlas';
import { aq, FrontCluster, storefront, type FrontShop } from './frontKit';
import { tileUV, vcMat, type Kit } from './interiorKit';
import { canvasTex, uvTo } from './themedKit';
import './frontageCatalogs';
import './northBCatalogs';

/*
 * Strip frontage, the Casino Royale block, Five Guys and Harrah's Strip row (north-b, slice 2).
 *
 * Casino Royale (x 20, z -223..-189) is the Strip's pastel row of Victorian "painted ladies", after the
 * street photos in reference/casino-royale: south to north, the McDonald's under its golden arches, the
 * casino under a copper pagoda roof and the big scalloped CASINO ROYALE sign with a copper-domed turret
 * at its north corner, Chipotle, the pink gabled house with Outback Steakhouse, the blue tower with the
 * tall CASINO ROYALE blade sign over the Best Western Plus lobby, and at the north end the Walgreens with
 * Denny's upstairs behind a red steel portal and the grey stone pylon with the giant fork.
 * Five Guys sits on the plaza against the building's north wall.
 * Harrah's Strip row (z -187.5..-166): Starbucks, Ruth's Chris Steak House, the Oyster Bar and the
 * Fulton Street Food Hall, where the old made-up "Pharmacy & Liquor" and souvenir shops were.
 */

const A = new ShopAtlas('frontCasinoRoyale', 2048, 3072);
const M = () => vcMat(0.8);
const MET = () => vcMat(0.45, 0.5);

// ------------------------------------------------------------------ signs
const sg = (name: string, o: Parameters<ShopAtlas['sign']>[1]) => A.sign(name, o);
sg('cr:mcd', { text: "McDonald's", sub: 'OPEN 24 HOURS', style: 'block', fg: '#ffc72c', bg: '#c8102e', look: 'panel', border: '#ffc72c', w: 512, h: 128 });
sg('cr:door', { text: 'CASINO ROYALE', sub: 'HOTEL & CASINO', style: 'serif', fg: '#fff0d0', bg: '#4a0a3a', look: 'neon', border: '#ff4fb8', w: 768, h: 128 });
sg('cr:chipotle', { text: 'CHIPOTLE', sub: 'MEXICAN GRILL', style: 'sans', fg: '#ffffff', bg: '#4a1c10', look: 'channel', border: '#c8362a', w: 512, h: 128 });
sg('cr:outback', { text: 'OUTBACK', sub: 'STEAKHOUSE', style: 'block', fg: '#ff5a3a', bg: '#3a0a10', look: 'neon', border: '#ffcf4a', w: 512, h: 128 });
sg('cr:bw', { text: 'BEST WESTERN PLUS', sub: 'CASINO ROYALE HOTEL', style: 'sans', fg: '#ffffff', bg: '#12306a', look: 'panel', border: '#ffffff', w: 768, h: 128 });
sg('cr:walgreens', { text: 'Walgreens', sub: 'PHARMACY • OPEN 24 HOURS', style: 'script', fg: '#e31837', bg: '#ffffff', look: 'panel', border: '#e31837', w: 768, h: 128 });
sg('cr:fiveguys', { text: 'FIVE GUYS', sub: 'BURGERS and FRIES', style: 'block', fg: '#ffffff', bg: '#c8102e', look: 'panel', border: '#ffffff', w: 512, h: 128 });
sg('cr:starbucks', { text: 'STARBUCKS', sub: 'COFFEE', style: 'sans', fg: '#ffffff', bg: '#00704a', look: 'panel', w: 512, h: 128 });
sg('cr:ruths', { text: 'RUTH’S CHRIS', sub: 'STEAK HOUSE', style: 'roman', fg: '#f6e2b0', bg: '#3a0c10', look: 'channel', border: '#c9a24a', w: 768, h: 128 });
sg('cr:oyster', { text: 'OYSTER BAR', sub: 'HARRAH’S • FRESH SEAFOOD', style: 'serif', fg: '#ffffff', bg: '#0f4a6a', look: 'panel', border: '#bfe6f2', w: 512, h: 128 });
sg('cr:fulton', { text: 'FULTON STREET', sub: 'FOOD HALL • HARRAH’S', style: 'slab', fg: '#ffe0a0', bg: '#2a1a10', look: 'panel', border: '#ffe0a0', w: 512, h: 128 });
sg('cr:dennys', { text: "Denny's", style: 'block', fg: '#c8102e', bg: '#ffd23a', look: 'panel', w: 256, h: 128 });
sg('cr:big', { text: 'CASINO ROYALE', sub: 'HOTEL  •  CASINO', style: 'serif', fg: '#fff3c8', bg: '#10404a', look: 'neon', border: '#ff4fb8', w: 1024, h: 256 });
// the tall double-sided blade over the lobby: CASINO / ROYALE stacked, blue-to-violet with magenta edges
A.reg('cr:royale-v', 256, 768, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1f8ae6');
  g.addColorStop(0.5, '#5a46d0');
  g.addColorStop(1, '#8a2ab0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ff3fb4';
  ctx.fillRect(0, 0, 14, h);
  ctx.fillRect(w - 14, 0, 14, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 20, w - 48, h - 40);
  const word = (s: string, y0: number) => {
    for (let i = 0; i < s.length; i++) text(ctx, s[i], w / 2, y0 + i * 56, 'serif', 56, 130, '#fffbe8');
  };
  word('CASINO', 70);
  ctx.fillStyle = '#ffd86b';
  ctx.beginPath();
  ctx.moveTo(w / 2, 372);
  ctx.lineTo(w / 2 + 20, 392);
  ctx.lineTo(w / 2, 412);
  ctx.lineTo(w / 2 - 20, 392);
  ctx.closePath();
  ctx.fill();
  word('ROYALE', 440);
});

// ------------------------------------------------------------------ clapboard
let sidingMat: THREE.MeshStandardMaterial | null = null;
/** Painted clapboard (grey scale, tinted by vertex colour): a board every 0.3 m, a shadow line under each. */
function siding(): THREE.MeshStandardMaterial {
  if (sidingMat) return sidingMat;
  const tex = canvasTex(
    128,
    256,
    (ctx, w, h) => {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const y = (i * h) / n;
        const g = ctx.createLinearGradient(0, y, 0, y + h / n);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.82, '#e6e6e6');
        g.addColorStop(1, '#a8a8a8');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, w, h / n);
        ctx.fillStyle = '#7a7a7a';
        ctx.fillRect(0, y + h / n - 2, w, 2);
      }
    },
    true
  );
  sidingMat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.85 });
  return sidingMat;
}
let roofMat: THREE.MeshStandardMaterial | null = null;
const roof = (): THREE.MeshStandardMaterial => (roofMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }));
let bulbMat: THREE.MeshStandardMaterial | null = null;
function bulbs(b: WorldBuilder): THREE.MeshStandardMaterial {
  if (!bulbMat) {
    bulbMat = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffd890, emissiveIntensity: 0, roughness: 0.4 });
    b.nightGlow(bulbMat, 0.04, 1.7);
  }
  return bulbMat;
}

// ------------------------------------------------------------------ geometry helpers (world axes)
const WALL = 19.88; // the clapboard plane (the block's own wall is at x 20)
const TOP = 10; // the roof of the block
const UPPER = 5.4; // the first floor's ceiling = the storefronts' top

/** Clapboard wall facing the Strip, z0 < z1, y0 → y1. */
function wallW(k: Kit, z0: number, z1: number, y0: number, y1: number, color: number, x = WALL): void {
  const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0);
  tileUV(g, (z1 - z0) / 2.4, (y1 - y0) / 2.4);
  k.add(g, siding(), color, x, (y0 + y1) / 2, (z0 + z1) / 2, -Math.PI / 2);
}

/** Double-hung window with white frame, sill and a bracketed head (lit by night via the atlas). */
function sash(k: Kit, WM: THREE.Material, z: number, y: number, w = 1.2, h = 1.7, x = 19.82): void {
  aq(k, A, WM, 'win:upper', x - 0.02, y, z, w, h, -Math.PI / 2);
  const t = 0xf8f2e8;
  for (const s of [-1, 1]) k.box(M(), t, x, y, z + s * (w / 2 + 0.06), 0.12, h + 0.3, 0.12);
  k.box(M(), t, x, y + h / 2 + 0.16, z, 0.18, 0.2, w + 0.55);
  k.box(M(), t, x - 0.06, y - h / 2 - 0.08, z, 0.26, 0.12, w + 0.45);
  k.box(M(), t, x - 0.03, y, z, 0.05, h, 0.05);
  k.box(M(), t, x - 0.03, y + 0.1, z, 0.05, 0.05, w);
  for (const s of [-1, 1]) k.box(M(), t, x - 0.1, y + h / 2 - 0.02, z + s * (w / 2 + 0.12), 0.12, 0.26, 0.12);
}

/** A string of bulbs from (x0,y0,z0) to (x1,y1,z1). */
function bulbRow(k: Kit, b: WorldBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, step = 0.6): void {
  const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
  const n = Math.max(1, Math.round(len / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    k.add(new THREE.OctahedronGeometry(0.07, 0), bulbs(b), 0xffe6a8, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t);
  }
}

/** A small atlas-mapped pane (window) at a world position, facing ry. */
function pane(k: Kit, WM: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number, ry: number): void {
  uvTo(g, A.rect('win:upper'), [A.W, A.H]);
  k.add(g, WM, 0xffffff, x, y, z, ry);
}

function tri(a: number[], bb: number[], c: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...bb, ...c], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([a[2] / 2.4, a[1] / 2.4, bb[2] / 2.4, bb[1] / 2.4, c[2] / 2.4, c[1] / 2.4], 2));
  g.setIndex([0, 1, 2]);
  g.computeVertexNormals();
  return g;
}
function quadG(a: number[], bb: number[], c: number[], d: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...bb, ...c, ...d], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

/**
 * A gabled roof whose ridge runs back from the Strip (along x): two slate slopes, a clapboard gable end
 * in front with white barge boards, a ridge cap and a round lit attic window.
 */
function gable(k: Kit, WM: THREE.Material, zc: number, hw: number, y0: number, rise: number, x0: number, x1: number, sideColor: number, slate: number): void {
  const ov = 0.35;
  const p = (x: number, y: number, z: number) => [x, y, z];
  const ry = y0 + rise;
  const slopeL = quadG(p(x0 - ov, y0 - 0.1, zc - hw - ov), p(x1, y0 - 0.1, zc - hw - ov), p(x1, ry, zc), p(x0 - ov, ry, zc));
  const slopeR = quadG(p(x0 - ov, y0 - 0.1, zc + hw + ov), p(x1, y0 - 0.1, zc + hw + ov), p(x1, ry, zc), p(x0 - ov, ry, zc));
  k.add(slopeL, roof(), slate);
  k.add(slopeR, roof(), slate - 0x0a0a0a);
  // the clapboard gable end, a hair behind the barge boards
  const gx = x0 + 0.05;
  k.add(tri(p(gx, y0, zc - hw), p(gx, y0, zc + hw), p(gx, ry - 0.1, zc)), siding(), sideColor);
  const a = Math.atan2(rise, hw + ov);
  const L = Math.hypot(hw + ov, rise);
  for (const s of [-1, 1]) k.box(M(), 0xf8f2e8, x0 - ov, y0 - 0.1 + rise / 2, zc + (s * (hw + ov)) / 2, 0.14, 0.26, L, 0, s < 0 ? -a : a);
  k.box(M(), 0xf8f2e8, x0 - ov, y0 - 0.15, zc, 0.2, 0.22, (hw + ov) * 2);
  k.box(M(), 0x3a3a42, (x0 + x1) / 2 - ov / 2, ry + 0.04, zc, x1 - x0 + ov, 0.14, 0.24);
  // round attic window under the apex
  const wy = y0 + rise * 0.38;
  pane(k, WM, new THREE.CircleGeometry(0.42, 16), gx - 0.03, wy, zc, -Math.PI / 2);
  k.add(new THREE.TorusGeometry(0.46, 0.05, 6, 16), M(), 0xf8f2e8, gx - 0.04, wy, zc, -Math.PI / 2);
  // a gold finial on the barge peak
  k.add(new THREE.ConeGeometry(0.1, 0.5, 6), MET(), 0xd9a93e, x0 - ov, ry + 0.3, zc);
}

/** A square pyramid roof (flat faces) over a w × d footprint. */
function pyramid(k: Kit, color: number, x: number, zc: number, hwX: number, hwZ: number, y0: number, h: number): void {
  const g = new THREE.ConeGeometry(1, h, 4, 1, false).toNonIndexed();
  g.rotateY(Math.PI / 4);
  g.scale(hwX * Math.SQRT2, 1, hwZ * Math.SQRT2);
  g.computeVertexNormals();
  k.add(g, M(), color, x, y0 + h / 2, zc);
}
/** A square frustum (pagoda tier): half-widths hwB → hwT over `h`. */
function frustum(k: Kit, color: number, x: number, zc: number, hwB: number, hwT: number, y0: number, h: number): void {
  const g = new THREE.CylinderGeometry(hwT * Math.SQRT2, hwB * Math.SQRT2, h, 4, 1, false).toNonIndexed();
  g.rotateY(Math.PI / 4);
  g.computeVertexNormals();
  k.add(g, vcMat(0.55, 0.35), color, x, y0 + h / 2, zc);
}

// ------------------------------------------------------------------ the ground floors
const GH = 3.9;
const bay = (id: string, z0: number, z1: number, o: Partial<FrontShop> & Pick<FrontShop, 'sign' | 'win' | 'wall' | 'trim'>): FrontShop => ({ id, side: 'E', xf: 19.9, z0, z1, d: 0.6, h: 5.4, groundH: GH, signH: 0.85, style: 'stucco', noCollider: true, ...o });

const ROYALE: FrontShop[] = [
  bay('mcdonalds-royale', -194.6, -189.4, { sign: 'cr:mcd', win: 'diner', wall: 0xd98a4e, trim: 0xf8f0e0, pool: 0xffc050, shop: { kind: 'store', catalog: 'mcdonalds-royale', label: 'McDonald’s (Casino Royale)', hint: 'fries, always' } }),
  bay('casino-royale', -201.4, -194.8, { sign: 'cr:door', win: 'casino', wall: 0x5a1a30, trim: 0xe9c46a, signH: 0.9, pool: 0xff7ac8, shop: { kind: 'store', catalog: 'casino-royale', label: 'Casino Royale', hint: 'a pull on the penny slots, a jumbo margarita' }, doorAt: -198.1 }),
  bay('chipotle', -204.8, -201.6, { sign: 'cr:chipotle', win: 'diner', wall: 0xe0b46a, trim: 0xb0302a, pool: 0xffa070, awning: 'awn:brown', shop: { kind: 'store', catalog: 'chipotle', label: 'Chipotle', hint: 'a bowl, hold the cat' } }),
  bay('outback', -210.6, -205.2, { sign: 'cr:outback', win: 'bar', wall: 0xe48fb4, trim: 0xfaf4ee, pool: 0xff8a7a, awning: 'awn:red', shop: { kind: 'store', catalog: 'outback', label: 'Outback Steakhouse', hint: 'Bloomin’ Onion, no rules' } }),
  bay('best-western-lobby', -215.6, -210.8, { sign: 'cr:bw', win: 'lobby', wall: 0x6b8fd0, trim: 0xf4efe6, pool: 0xa8c8ff, shop: { kind: 'store', catalog: 'best-western-royale', label: 'Best Western Plus Casino Royale', hint: 'the front desk: free waffle, free coffee' } }),
  bay('walgreens-royale', -222.4, -215.8, { sign: 'cr:walgreens', win: 'pharmacy', wall: 0xe6e2da, trim: 0xe31837, softSign: true, pool: 0xffe0e0, shop: { kind: 'store', catalog: 'walgreens-polo', label: 'Walgreens (Casino Royale)', hint: 'pharmacy, open 24 hours' } }),
  // Five Guys on the plaza, against the block's north wall
  { id: 'five-guys', side: 'E', xf: 19.7, z0: -229.4, z1: -223.2, d: 5, h: 5.4, wall: 0xf2efe8, trim: 0xc8102e, sign: 'cr:fiveguys', signH: 0.85, groundH: GH, win: 'diner', style: 'stucco', pool: 0xff9080, shop: { kind: 'store', catalog: 'five-guys', label: 'Five Guys', hint: 'burgers and fries, peanuts on the floor' } },
];

const hb = (id: string, z0: number, z1: number, o: Partial<FrontShop> & Pick<FrontShop, 'sign' | 'win' | 'wall' | 'trim'>): FrontShop => ({ id, side: 'E', xf: 19.7, z0, z1, d: 8, h: 8, groundH: 4.2, signH: 0.9, style: 'stucco', ...o });
const HARRAHS_ROW: FrontShop[] = [
  hb('starbucks-harrahs', -187.5, -182.6, { sign: 'cr:starbucks', win: 'cafe', wall: 0x1f4a3c, trim: 0x00704a, awning: 'awn:green', pool: 0xb8ffd8, shop: { kind: 'store', catalog: 'starbucks-harrahs', label: 'Starbucks (Harrah’s)', hint: 'cold brew (sprint)' } }),
  hb('ruths-chris', -182.6, -176, { sign: 'cr:ruths', win: 'lux', wall: 0x4a1218, trim: 0xc9a24a, pool: 0xffc890, shop: { kind: 'store', catalog: 'ruths-chris', label: 'Ruth’s Chris Steak House', hint: 'a steak on a 500° plate' } }),
  hb('oyster-bar', -176, -171, { sign: 'cr:oyster', win: 'bar', wall: 0x14506a, trim: 0xbfe6f2, pool: 0xb0e8ff, shop: { kind: 'store', catalog: 'oyster-bar', label: 'Oyster Bar (Harrah’s)', hint: 'the pan roast' } }),
  hb('fulton-street', -171, -166.1, { sign: 'cr:fulton', win: 'diner', wall: 0x3a2a1e, trim: 0xe8c27a, awning: 'awn:brown', pool: 0xffd890, shop: { kind: 'store', catalog: 'fulton-street', label: 'Fulton Street Food Hall', hint: 'eight kitchens' } }),
];

// ------------------------------------------------------------------ the villas above them
function villas(b: WorldBuilder, k: Kit): void {
  const WM = A.winMat(b);
  const SM = A.signMat(b);
  const cream = 0xf8f2e8;
  const corner = (z: number, y0 = UPPER, y1 = TOP) => k.box(M(), cream, 19.8, (y0 + y1) / 2, z, 0.2, y1 - y0, 0.2);
  const cornice = (z0: number, z1: number, y = TOP - 0.15) => {
    k.box(M(), cream, 19.55, y, (z0 + z1) / 2, 0.7, 0.3, z1 - z0);
    for (let z = z0 + 0.5; z < z1 - 0.2; z += 0.9) k.box(M(), cream, 19.68, y - 0.28, z, 0.2, 0.28, 0.16);
  };
  const band = (z0: number, z1: number) => k.box(M(), cream, 19.78, UPPER + 0.15, (z0 + z1) / 2, 0.26, 0.3, z1 - z0);

  // ---- 1. McDonald's: orange clapboard, a green hip roof, the golden arches
  wallW(k, -194.6, -189.4, UPPER, TOP, 0xe0a060);
  band(-194.6, -189.4);
  sash(k, WM, -193.2, 7.7);
  sash(k, WM, -190.8, 7.7);
  cornice(-194.8, -189.2);
  pyramid(k, 0x2f6a60, 22.4, -192, 3.0, 3.0, TOP, 1.8);

  // ---- 2. the casino and Chipotle: golden peach, the pagoda, the big sign
  wallW(k, -205, -194.8, UPPER, TOP, 0xedc27a);
  band(-205, -194.8);
  cornice(-205, -194.6);
  sash(k, WM, -204.0, 7.9);
  sash(k, WM, -195.6, 7.9, 1.0, 1.5);
  const cz = -198.4;
  const copper = 0xb8683a;
  frustum(k, copper, 22.6, cz, 3.7, 2.7, TOP, 1.1);
  frustum(k, 0xc47840, 22.6, cz, 2.7, 1.9, TOP + 1.1, 1.3);
  frustum(k, 0xcf8850, 22.6, cz, 1.9, 0.5, TOP + 2.4, 1.5);
  k.add(new THREE.ConeGeometry(0.12, 1.1, 6), MET(), 0xd9a93e, 22.6, TOP + 4.45, cz);
  // the Best Western Plus sign on the pagoda's front slope
  aq(k, A, SM, 'cr:bw', 20.05, TOP + 1.65, cz, 3.9, 0.65, -Math.PI / 2);
  k.box(MET(), 0x101822, 20.1, TOP + 1.65, cz, 0.08, 0.75, 4.0);
  // CASINO ROYALE: the big sign on the upper floor, framed in gold with a bulb border
  aq(k, A, SM, 'cr:big', 19.7, 7.55, -198.1, 6.4, 1.6, -Math.PI / 2);
  k.box(MET(), 0xc9a24a, 19.76, 7.55, -198.1, 0.06, 1.82, 6.62);
  k.box(M(), 0x1a1a1e, 19.8, 7.55, -198.1, 0.04, 1.7, 6.5);
  bulbRow(k, b, 19.66, 8.52, -201.3, 19.66, 8.52, -194.9, 0.5);
  bulbRow(k, b, 19.66, 6.58, -201.3, 19.66, 6.58, -194.9, 0.5);
  // the copper-domed turret at the casino's north corner
  const tz = -205.4;
  k.cyl(M(), 0xf0e6c8, 20.5, (UPPER + TOP + 0.4) / 2, tz, 1.55, 1.55, TOP + 0.4 - UPPER, 18);
  k.cyl(MET(), 0xd9a93e, 20.5, UPPER + 0.1, tz, 1.7, 1.7, 0.22, 18);
  k.cyl(MET(), 0xd9a93e, 20.5, TOP + 0.4, tz, 1.75, 1.75, 0.22, 18);
  for (let i = -2; i <= 2; i++) {
    const a = Math.PI + (i * Math.PI) / 7; // the street-facing half (−x)
    const px = 20.5 + Math.cos(a) * 1.57;
    const pz = tz + Math.sin(a) * 1.57;
    pane(k, WM, new THREE.PlaneGeometry(0.5, 1.2), px, 7.7, pz, Math.PI / 2 - a);
  }
  const prof: Array<[number, number]> = [
    [1.6, 0],
    [1.95, 0.7],
    [1.9, 1.5],
    [1.35, 2.3],
    [0.6, 3.0],
    [0.14, 3.6],
    [0.05, 4.3],
  ];
  k.add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 22), vcMat(0.4, 0.55), copper, 20.5, TOP + 0.4, tz);
  k.add(new THREE.SphereGeometry(0.2, 8, 6), MET(), 0xd9a93e, 20.5, TOP + 0.4 + 4.35, tz);
  for (const [rr, yy] of [[1.9, 1.05], [1.55, 1.95], [0.85, 2.75]] as const) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      k.add(new THREE.OctahedronGeometry(0.07, 0), bulbs(b), 0xffe6a8, 20.5 + Math.cos(a) * rr, TOP + 0.4 + yy, tz + Math.sin(a) * rr);
    }
  }

  // ---- 3. the pink house with Outback Steakhouse
  wallW(k, -210.6, -205.6, UPPER, TOP, 0xe8a0c0);
  band(-210.6, -205.6);
  sash(k, WM, -209.3, 7.7);
  sash(k, WM, -207.0, 7.7);
  cornice(-210.8, -205.4);
  gable(k, WM, -208.1, 2.7, TOP, 4.0, 19.75, 29, 0xe8a0c0, 0x3d3d48);
  // OUTBACK in red neon on the gable, and a vertical OUTBACK blade at the edge
  aq(k, A, SM, 'cr:outback', 19.6, 8.9, -208.1, 3.2, 0.8, -Math.PI / 2);

  // ---- 4. the blue tower over the Best Western Plus lobby
  const bz0 = -215.6;
  const bz1 = -210.8;
  const bzc = (bz0 + bz1) / 2;
  wallW(k, bz0, bz1, UPPER, 14.6, 0x7fa6e0);
  band(bz0, bz1);
  k.box(M(), 0x7fa6e0, 22.5, 12.3, bzc, 5.2, 4.6, bz1 - bz0 - 0.1);
  corner(bz0, UPPER, 14.6);
  corner(bz1, UPPER, 14.6);
  sash(k, WM, bzc - 1.1, 7.7);
  sash(k, WM, bzc + 1.1, 7.7);
  sash(k, WM, bzc - 1.0, 11.8, 1.1, 1.6);
  sash(k, WM, bzc + 1.0, 11.8, 1.1, 1.6);
  k.box(M(), cream, 19.62, 10.05, bzc, 0.5, 0.26, bz1 - bz0 + 0.2);
  for (let z = bz0 + 0.5; z < bz1; z += 0.9) k.box(M(), cream, 19.72, 9.8, z, 0.2, 0.26, 0.16);
  k.box(M(), cream, 19.62, 14.45, bzc, 0.6, 0.3, bz1 - bz0 + 0.4);
  pyramid(k, 0x4a4a58, 22.5, bzc, 3.2, 3.0, 14.6, 4.2);
  k.add(new THREE.ConeGeometry(0.1, 0.8, 6), MET(), 0xd9a93e, 22.5, 14.6 + 4.2 + 0.4, bzc);
  // the tall blade: CASINO / ROYALE stacked, readable up and down the Strip
  const BX = 18.7;
  const BZ = bz1 + 0.35;
  k.box(MET(), 0x14141c, BX, 8.8, BZ, 1.9, 6.4, 0.22);
  k.box(MET(), 0xd9a93e, BX, 11.95, BZ, 1.9, 0.14, 0.26);
  aq(k, A, SM, 'cr:royale-v', BX, 8.8, BZ + 0.12, 1.7, 5.1);
  aq(k, A, SM, 'cr:royale-v', BX, 8.8, BZ - 0.12, 1.7, 5.1, Math.PI);
  k.box(MET(), 0x14141c, (BX + 20) / 2, 11.6, BZ, 1.3, 0.12, 0.12);
  for (let y = 6.0; y <= 11.5; y += 0.55) for (const s of [-1, 1]) k.add(new THREE.OctahedronGeometry(0.06, 0), bulbs(b), 0xffe6a8, BX + s * 0.9, y, BZ);

  // ---- 5. Walgreens and Denny's: the 2014 block behind the red steel portal
  wallW(k, -222.4, -215.8, UPPER, TOP, 0xe0dacc);
  band(-222.4, -215.8);
  cornice(-222.6, -215.6);
  sash(k, WM, -220.2, 7.7, 1.5, 1.7);
  sash(k, WM, -217.8, 7.7, 1.5, 1.7);
  const red = 0xc8102e;
  for (const z of [-222.1, -216.1]) k.box(MET(), red, 19.5, (UPPER + TOP) / 2, z, 0.5, TOP - UPPER, 0.5);
  k.box(MET(), red, 19.5, TOP - 0.9, -219.1, 0.5, 0.5, 6.5);
  // the stone pylon with the giant silver fork and the tilted yellow Denny's sign
  const px = 18.4;
  const pz = -221.8;
  const pH = TOP + 1.6;
  // coursed stone: a dark plinth, then alternating warm-grey courses (the odd ones a hair wider so each joint throws a shadow line)
  k.box(M(), 0x6e6a62, px, 0.25, pz, 1.55, 0.5, 1.55);
  for (let i = 0, y = 0.5; y < pH - 0.1; i++, y += 0.7) {
    const hh = Math.min(0.7, pH - y);
    const w = i % 2 ? 1.34 : 1.26;
    k.box(M(), i % 2 ? 0xa89c88 : 0x948a78, px, y + hh / 2, pz, w, hh - 0.03, w);
  }
  k.box(M(), 0x6e6a62, px, pH + 0.1, pz, 1.55, 0.22, 1.55);
  k.box(MET(), 0xd8dde2, px - 0.75, (TOP - 3) / 2 + 1, pz, 0.2, TOP - 3, 0.5);
  k.box(MET(), 0xd8dde2, px - 0.75, TOP - 1.6, pz, 0.2, 0.9, 1.1);
  for (const t of [-0.45, -0.15, 0.15, 0.45]) k.box(MET(), 0xd8dde2, px - 0.75, TOP - 0.4, pz + t, 0.16, 1.6, 0.12);
  k.box(M(), 0x8a8a88, px, TOP + 2.4, pz, 1.2, 1.9, 3.3);
  aq(k, A, SM, 'cr:dennys', px - 0.62, TOP + 2.4, pz, 3.0, 1.5, -Math.PI / 2);
  aq(k, A, SM, 'cr:dennys', px + 0.62, TOP + 2.4, pz, 3.0, 1.5, Math.PI / 2);
  b.collider(px - 0.65, px + 0.65, pz - 0.65, pz + 0.65, 0, pH, true);

  // ---- the eave bulbs along the whole block
  bulbRow(k, b, 19.18, TOP - 0.05, -222.4, 19.18, TOP - 0.05, -189.4, 0.7);
  for (const z of [-194.6, -205.6, -210.6, -222.4]) corner(z);
}

/** The golden arches over the McDonald's: two parabolic tubes that glow at night. */
function goldenArches(b: WorldBuilder): void {
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc72c, emissive: 0xffb000, emissiveIntensity: 0.1, roughness: 0.35, metalness: 0.4 });
  b.nightGlow(gold, 0.1, 0.9);
  const mz = -192;
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push(new THREE.Vector3(19.5, TOP + 1.8 + 0.2 + 3.6 * (1 - Math.pow((t - 0.5) * 2, 2)), mz + s * 1.35 + (t - 0.5) * 2.6));
    }
    b.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.3, 8), gold));
  }
}

export function buildFrontageCasinoRoyaleHarrahs(b: WorldBuilder): void {
  const c = new FrontCluster(21, -200, 300);
  for (const s of [...ROYALE, ...HARRAHS_ROW]) storefront(b, c.k, A, s, c.pools);
  villas(b, c.k);
  goldenArches(b);
  c.flush(b);
}
