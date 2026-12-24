// Sirens' Cove, in front of Treasure Island: the green lagoon with its two pirate ships (where the map has them), the red Señor Frog's behind one, the rock
// cliff between it and the Strip, the plaster-and-stone village along the casino's wall, and timber posts with rope and lanterns along the sidewalk.
// From photographs of the cove as it has stood since the show closed. World metres in here; the district's origin is taken off in one place.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Kit } from '../world/interiorKit';
import { boulder } from '../world/gardenKit';
import { bullSail, pirateShip } from '../world/pirateShip';
import type { ShipPaint } from '../world/pirateShip';
import { beamGeo } from '../world/southKit';
import { hash32, rng } from '../world/buildingGen.ts';
import { at as place, palms } from './heroLinqKit.ts';
import { adopt } from './s1Welcome.ts';
import { mat, picture, roof, type Ctx, type Edge, type Pt } from './mandalayHeroKit.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

export const LAGOON_ID = 'way/543638178';
/** Stern and tip of the bowsprit of each ship, off the map's two outlines (way/543638185 by the bridge, way/543638206 by the cliff). */
export const SHIPS = [
  { stern: [189.5, -1039.8] as Pt, tip: [178.7, -1062.4] as Pt, beam: 5.4, sails: true },
  { stern: [224.8, -1096.6] as Pt, tip: [203.4, -1087.8] as Pt, beam: 5.2, sails: false },
] as const;
/** The way in: the wooden bridge from the sidewalk and the doors at its end (insideTi.district.ts). */
const BRIDGE = { z: -1067.5, half: 3.4, x: 227 };
const DOOR: Pt = [177.2, -1067.5];
const WATER_Y = 0.09;
/** Where the cliff takes over from Señor Frog's, and the shops on the corner from the cliff. */
const CLIFF_X = 229;
const SHOPS_Z = -1117.2;

export type Front = 'frogs' | 'cliff' | 'shops' | 'village' | 'resort';
/** Which front a wall of the cove's buildings (or of the casino behind it) gets, by its middle. */
export function frontOf(x: number, z: number, casino: boolean): Front {
  if (casino) return x > 164 && z > -1097 && z < -1027 ? 'village' : 'resort';
  if (z < SHOPS_Z) return 'shops';
  if (x > CLIFF_X) return 'cliff';
  return x > 193 ? 'frogs' : 'village';
}

/** The painted walls behind the solid pieces: one picture for a front, day and night. */
export function frontPicture(front: Exclude<Front, 'resort'>): { w: number; h: number; /** Metres one picture is wide. */ wide: number; paint: (night: boolean) => (g: Ctx) => void } {
  if (front === 'frogs')
    return { w: 128, h: 128, wide: 8, paint: (night) => (g) => {
      for (let y = 0; y < 128; y += 4) {
        g.fillStyle = night ? (y % 8 ? '#6a1712' : '#5e130f') : y % 8 ? '#c42a2c' : '#b82427';
        g.fillRect(0, y, 128, 4);
        g.fillStyle = 'rgba(40,0,0,0.35)';
        g.fillRect(0, y + 3, 128, 1);
      }
    } };
  if (front === 'shops')
    return { w: 256, h: 128, wide: 18, paint: (night) => (g) => {
      g.fillStyle = night ? '#2e2624' : '#9c9690';
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = night ? '#4a1d16' : '#b1513c';
      g.fillRect(0, 0, 256, 30);
      for (let x = 0; x < 256; x += 64) {
        g.fillStyle = night ? '#1a1614' : '#7d7772';
        g.fillRect(x, 30, 3, 98);
        for (const [y, h] of [[40, 30], [84, 44]]) {
          g.fillStyle = night ? '#ffdca0' : '#33424e';
          g.fillRect(x + 9, y, 48, h);
          g.fillStyle = night ? '#6a5a40' : '#c8c4bc';
          for (const m of [9, 32, 55]) g.fillRect(x + m, y, 2, h);
          g.fillRect(x + 9, y + h * 0.3, 48, 2);
        }
      }
      g.fillStyle = night ? '#6a5a40' : '#d4cfc6';
      g.fillRect(0, 74, 256, 6);
    } };
  const stone = front === 'cliff';
  return { w: 128, h: 128, wide: 9, paint: (night) => (g) => {
    g.fillStyle = night ? (stone ? '#3a2818' : '#5a4428') : stone ? '#6f5a40' : '#e2b98c';
    g.fillRect(0, 0, 128, 128);
    const r = rng(stone ? 5 : 9);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(90,60,30,0.035)' : 'rgba(255,250,235,0.04)';
      g.beginPath();
      g.ellipse(r() * 128, r() * 128, 4 + r() * 14, 3 + r() * 8, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    if (stone) return;
    g.fillStyle = night ? '#4a1a10' : '#a9503a';
    g.fillRect(0, 0, 128, 7);
    g.fillStyle = night ? '#6a5230' : '#f1e6d0';
    g.fillRect(0, 7, 128, 3);
    g.fillRect(0, 50, 128, 2);
    for (const x of [18, 60, 102]) {
      g.fillStyle = night ? '#6a5230' : '#f1e6d0';
      g.beginPath();
      g.arc(x + 4, 24, 8, Math.PI, 0);
      g.fill();
      g.fillRect(x - 4, 24, 16, 20);
      g.fillStyle = night ? '#ffcf84' : '#3c4a52';
      g.beginPath();
      g.arc(x + 4, 24, 5, Math.PI, 0);
      g.fill();
      g.fillRect(x - 1, 24, 10, 17);
      g.fillStyle = night ? '#3a2a18' : '#5f4632';
      g.fillRect(x + 3, 19, 2, 22);
      g.fillRect(x - 6, 43, 20, 2);
    }
  } };
}

/** Soft waves as a normal map that repeats. */
function waves(b: DistrictBuilder): THREE.CanvasTexture {
  const N = 128;
  const t = picture(b, N, N, (g) => {
    const img = g.createImageData(N, N);
    const T = (Math.PI * 2) / N;
    const trains = [[1, 2, 1, 0.2], [3, -1, 0.7, 1.3], [-2, 4, 0.5, 2.9], [5, 3, 0.36, 4.1], [-6, 5, 0.26, 0.7], [8, -7, 0.18, 5.2]];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let [dx, dy] = [0, 0];
      for (const [kx, ky, a, f] of trains) {
        const c = Math.cos((kx * x + ky * y) * T + f) * a;
        dx += (c * kx) / Math.hypot(kx, ky);
        dy += (c * ky) / Math.hypot(kx, ky);
      }
      const l = Math.hypot(dx * 0.32, dy * 0.32, 1);
      img.data.set([127 + (dx * 0.32 * 127) / l, 127 + (dy * 0.32 * 127) / l, 127 + 127 / l, 255], (y * N + x) * 4);
    }
    g.putImageData(img, 0, 0);
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Rock from a wall: a sheet of boulders-and-ledges standing `out` in front of the line, with an uneven top that falls back behind it. */
function cliff(k: Kit, m: THREE.Material, line: readonly Pt[], ways: readonly Pt[], high: (s: number) => number, reach: (s: number) => number): void {
  const at: { x: number; z: number; nx: number; nz: number; s: number }[] = [];
  let s = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, c] = [line[i], line[i + 1]];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const n = Math.max(1, Math.round(len / 0.6));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n;
      // the way out turns from one wall's to the next's near the corners
      const w = i + 1 < ways.length && t > 0.6 ? (t - 0.6) / 0.8 : i > 0 && t < 0.4 ? -(0.4 - t) / 0.8 : 0;
      const o = ways[w > 0 ? i + 1 : w < 0 ? i - 1 : i];
      const [nx, nz] = [ways[i][0] * (1 - Math.abs(w)) + o[0] * Math.abs(w), ways[i][1] * (1 - Math.abs(w)) + o[1] * Math.abs(w)];
      const l = Math.hypot(nx, nz) || 1;
      at.push({ x: a[0] + (c[0] - a[0]) * t, z: a[1] + (c[1] - a[1]) * t, nx: nx / l, nz: nz / l, s: s + len * t });
    }
    s += len;
  }
  const noise = (u: number, v: number): number => Math.sin(u * 1.1 + Math.sin(v * 1.7) * 1.3) * 0.46 + Math.sin(u * 2.7 - v * 1.9 + 1.4) * 0.28 + Math.sin(u * 5.3 + v * 4.1 + Math.sin(u * 2.2)) * 0.26;
  const ROWS = 20;
  const grid = at.map((p) => {
    const H = high(p.s);
    return Array.from({ length: ROWS + 3 }, (_, j) => {
      const v = Math.min(1, j / ROWS);
      const y = H * v;
      const lump = noise(p.s, y * 0.8) * 0.5 + 0.5;
      const ledge = Math.pow(Math.abs(Math.sin(y * 0.95 + p.s * 0.22)), 0.6);
      let out = 0.12 + reach(p.s) * (0.25 + 0.75 * lump) * (1 - 0.5 * v) * (0.55 + 0.45 * ledge);
      let up = y;
      if (j > ROWS) {
        out = -1.3 * (j - ROWS);
        up = H - 0.45 * (j - ROWS) + lump * 0.4;
      }
      return { v: new THREE.Vector3(p.x + p.nx * out, up, p.z + p.nz * out), dark: (1 - lump) * 0.55 + (1 - ledge) * 0.45 };
    });
  });
  const pos: number[] = [];
  const col: number[] = [];
  const tones = [0xc2a57e, 0xb0906a, 0xcdb592, 0x9f8261].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let i = 0; i + 1 < grid.length; i++) for (let j = 0; j + 1 < grid[i].length; j++) {
    const [p, q, r, t] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
    for (const tri of (i + j) % 2 ? [[p, q, r], [p, r, t]] : [[p, q, t], [q, r, t]]) {
      const shade = 1.12 - 0.72 * ((tri[0].dark + tri[1].dark + tri[2].dark) / 3);
      c.copy(tones[hash32(`rock:${i >> 2}:${j >> 2}`) % 4]).multiplyScalar(shade);
      for (const a of tri) {
        pos.push(a.v.x, a.v.y, a.v.z);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // each face takes its grain from the side it looks to
  const nor = g.getAttribute('normal');
  const uv: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const [ax, az] = [Math.abs(nor.getX(i / 3)), Math.abs(nor.getZ(i / 3))];
    uv.push((ax > az ? pos[i + 2] : pos[i]) / 3.2, pos[i + 1] / 3.2);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  k.painted(g, m, 0, 0, 0);
}

/** A leafy clump. */
function shrub(k: Kit, m: THREE.Material, x: number, y: number, z: number, r: number, seed: number): void {
  const rnd = rng(seed);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.IcosahedronGeometry(r * (0.5 + rnd() * 0.3), 1);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let j = 0; j < p.count; j++) {
      const f = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(j) * 23 + p.getY(j) * 31 + p.getZ(j) * 17 + seed));
      p.setXYZ(j, p.getX(j) * f, p.getY(j) * f * 0.9, p.getZ(j) * f);
    }
    g.computeVertexNormals();
    const a = rnd() * Math.PI * 2;
    k.add(g, m, [0x3f6b2c, 0x4c7a34, 0x35592a, 0x5b8640][Math.floor(rnd() * 4)], x + Math.cos(a) * r * 0.5, y + r * (0.3 + rnd() * 0.5), z + Math.sin(a) * r * 0.5);
  }
}

/** Runs `fn` standing at the middle of a wall: x along it, z out of it. */
const on = (k: Kit, e: Edge, fn: () => void): void => k.at((e.p[0] + e.q[0]) / 2, 0, (e.p[1] + e.q[1]) / 2, Math.atan2(e.n[0], e.n[1]), fn);

/** Señor Frog's wall: red boards, white corners, a glass ground floor in green frames, the scalloped balcony and white windows over it. */
function frogsWall(k: Kit, m: ShipPaint, len: number, H: number): void {
  const [WHITE, GREEN, RED] = [0xf4efe6, 0x2c7a4c, 0xc8292c];
  if (len > 2.4) for (const s of [1, -1]) k.box(m.paint, WHITE, s * (len / 2 - 0.12), H / 2, 0.06, 0.3, H, 0.16);
  k.box(m.paint, WHITE, 0, H - 0.18, 0.1, len, 0.36, 0.3);
  k.box(m.paint, 0x8c7a62, 0, 0.3, 0.12, len, 0.6, 0.3);
  if (len < 2.4) return;
  k.box(m.glass, 0xffffff, 0, 1.95, 0.08, len - 0.7, 2.5, 0.06);
  const bays = Math.max(1, Math.round((len - 0.7) / 1.7));
  for (let i = 0; i <= bays; i++) k.box(m.paint, GREEN, -len / 2 + 0.35 + ((len - 0.7) * i) / bays, 1.95, 0.16, 0.12, 2.6, 0.12);
  for (const y of [0.68, 2.55, 3.22]) k.box(m.paint, GREEN, 0, y, 0.16, len - 0.6, 0.11, 0.12);
  // the balcony, with its scales, and the rail on it
  k.box(m.paint, 0x9e2023, 0, 4, 0.5, len, 1.15, 1);
  k.box(m.paint, WHITE, 0, 3.38, 0.52, len, 0.12, 1.08);
  k.box(m.paint, WHITE, 0, 4.62, 0.52, len, 0.12, 1.08);
  const n = Math.max(2, Math.round(len / 0.62));
  for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) k.add(new THREE.SphereGeometry(0.34, 6, 3, 0, Math.PI), m.paint, row % 2 ? 0xd23a34 : RED, -len / 2 + (len * (i + (row % 2 ? 0.75 : 0.25))) / n, 4.42 - row * 0.34, 0.9);
  const posts = Math.max(2, Math.round(len / 1.5));
  for (let i = 0; i <= posts; i++) k.box(m.paint, RED, -len / 2 + 0.1 + ((len - 0.2) * i) / posts, 5.15, 0.94, 0.07, 1, 0.07);
  for (const y of [5.65, 5.3, 4.95]) k.box(m.paint, RED, 0, y, 0.94, len, 0.05, 0.05);
  const wins = Math.max(1, Math.floor(len / 2.9));
  for (let i = 0; i < wins; i++) {
    const x = ((i + 0.5) / wins - 0.5) * (len - 0.8);
    k.box(m.paint, WHITE, x, 6.25, 0.1, 1.85, 1.75, 0.14);
    k.box(m.glass, 0xffffff, x, 6.25, 0.16, 1.6, 1.5, 0.08);
    k.box(m.paint, WHITE, x, 6.25, 0.22, 0.07, 1.5, 0.05);
    k.box(m.paint, WHITE, x, 6.4, 0.22, 1.6, 0.07, 0.05);
  }
}

/** The big green frog that sits on the roof's edge. */
function frog(k: Kit, m: THREE.Material, x: number, y: number, z: number, ry: number): void {
  k.at(x, y, z, ry, () => {
    const [G, L] = [0x3fae3a, 0xa8d96a];
    const ball = (c: number, r: number, px: number, py: number, pz: number, sx = 1, sy = 1, sz = 1): void => k.add(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz), m, c, px, py, pz);
    ball(G, 0.8, 0, 0.85, 0, 1, 1.05, 0.85);
    ball(L, 0.62, 0, 0.75, 0.28, 0.95, 1.05, 0.75);
    ball(G, 0.72, 0, 1.85, 0.12, 1.25, 0.78, 0.95);
    ball(0x7a1c1c, 0.6, 0, 1.68, 0.3, 1.2, 0.16, 0.95);
    for (const s of [1, -1]) {
      ball(G, 0.3, s * 0.45, 2.42, 0.2);
      ball(0xffffff, 0.23, s * 0.45, 2.46, 0.32);
      ball(0x141414, 0.1, s * 0.43, 2.46, 0.52);
      ball(G, 0.42, s * 0.8, 0.45, 0.25, 0.8, 0.7, 1.3);
      ball(G, 0.3, s * 0.85, 0.12, 0.85, 1, 0.35, 1.4);
      k.add(beamGeo(new THREE.Vector3(s * 0.62, 1.35, 0.1), new THREE.Vector3(s * 1.15, s > 0 ? 2.05 : 0.75, 0.55), 0.16, 7, 0.11), m, G);
      ball(G, 0.19, s * 1.17, s > 0 ? 2.12 : 0.7, 0.58);
    }
  });
}

/** House fronts along a wall: plaster with rubble pillars, shuttered windows, timber balconies and a strip of roof tiles. */
function village(k: Kit, m: ShipPaint, e: Edge, wallH: number, door: Pt): void {
  const [OAK, STONES] = [0x6a4a30, [0xb7a182, 0xa58d6c, 0xc6b293, 0x957e60]];
  const n = Math.max(1, Math.round(e.len / 6.2));
  const w = e.len / n;
  on(k, e, () => {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * w;
      const at = k.world(x, 0, 0);
      if (Math.hypot(at.x - door[0], at.z - door[1]) < w / 2 + 3.6) continue;
      const seed = hash32(`cove:${Math.round(at.x)}:${Math.round(at.z)}`);
      const r = rng(seed);
      const h = Math.min(wallH - 0.8, 7 + (seed % 5) * 0.7);
      const coat = [0xefe3cb, 0xe5cfa6, 0xdcb48c, 0xf2ead8, 0xd9a07c][seed % 5];
      k.box(m.paint, coat, x, h / 2, 0.12, w - 0.1, h, 0.5);
      // the pillar of rubble at its corner
      for (let y = 0; y < h - 0.3; y += 0.42) k.box(m.paint, STONES[Math.floor(r() * 4)], x - w / 2 + 0.36, y + 0.21, 0.24, 0.68 + r() * 0.12, 0.38, 0.62 + r() * 0.08, r() * 0.05);
      // the roof's edge: two courses of round tiles on a timber plate
      k.box(m.paint, OAK, x, h + 0.02, 0.36, w, 0.18, 0.95);
      const tiles = Math.max(4, Math.round(w / 0.34));
      for (let j = 0; j < tiles; j++) k.cyl(m.paint, [0xb5553a, 0xa64a32, 0xc06446][j % 3], x - w / 2 + ((j + 0.5) * w) / tiles, h + 0.42, 0.3, 0.15, 0.17, 1.25, 6, 0, 1.12);
      // the ground floor: a wide arch with a timber grille; over it windows with shutters, or a balcony
      const bay = Math.min(2.6, w - 2);
      if (bay > 1) {
        k.box(m.glass, 0xffffff, x + 0.2, 1.3, 0.36, bay, 2.2, 0.06);
        k.add(new THREE.CylinderGeometry(bay / 2, bay / 2, 0.06, 14, 1, false, -Math.PI / 2, Math.PI), m.glass, 0xffffff, x + 0.2, 2.4, 0.36, 0, -Math.PI / 2);
        k.add(new THREE.TorusGeometry(bay / 2 + 0.08, 0.13, 5, 14, Math.PI), m.paint, STONES[1], x + 0.2, 2.4, 0.4);
        for (const s of [1, -1]) k.box(m.paint, STONES[1], x + 0.2 + s * (bay / 2 + 0.08), 1.2, 0.4, 0.26, 2.4, 0.26);
        for (let j = 1; j < 5; j++) k.box(m.paint, OAK, x + 0.2 - bay / 2 + (bay * j) / 5, 1.55, 0.42, 0.07, 2.7, 0.07);
        k.box(m.paint, OAK, x + 0.2, 1.3, 0.43, bay, 0.09, 0.06);
      }
      const wins = w > 5 ? 2 : 1;
      for (let j = 0; j < wins; j++) {
        const wx = x + 0.2 + (j - (wins - 1) / 2) * 2.3;
        const wy = Math.min(h - 1.4, 5.1);
        k.box(m.glass, 0xffffff, wx, wy, 0.38, 0.9, 1.3, 0.05);
        k.box(m.paint, OAK, wx, wy, 0.42, 0.06, 1.3, 0.04);
        for (const s of [1, -1]) k.box(m.paint, [0x3f6f6a, 0x7a3a2c, 0x4d6a44][seed % 3], wx + s * 0.72, wy, 0.42, 0.44, 1.36, 0.07);
        k.box(m.paint, OAK, wx, wy + 0.76, 0.42, 1.2, 0.14, 0.16);
      }
      if (seed % 2) {
        k.box(m.paint, OAK, x, 3.86, 0.85, w - 1.2, 0.14, 1.1);
        for (let px = -w / 2 + 0.7; px <= w / 2 - 0.6; px += 0.5) k.box(m.paint, OAK, x + px, 4.35, 1.34, 0.06, 0.9, 0.06);
        k.box(m.paint, OAK, x, 4.82, 1.34, w - 1.2, 0.1, 0.1);
        for (const s of [1, -1]) k.add(beamGeo(new THREE.Vector3(s * (w / 2 - 0.9), 3.05, 0.38), new THREE.Vector3(s * (w / 2 - 0.9), 3.8, 1.2), 0.07, 5), m.paint, OAK, x);
      }
      k.box(m.lamp, 0xffffff, x + w / 2 - 0.55, 3, 0.62, 0.2, 0.32, 0.2);
      k.box(m.paint, 0x201a16, x + w / 2 - 0.55, 3.22, 0.55, 0.28, 0.08, 0.34);
    }
  });
}

/** Everything of the cove that is not a plain wall. `walls`: the buildings' walls with their fronts and heights (district metres). */
export function* buildCove(b: DistrictBuilder, origin: { x: number; z: number }, lagoon: readonly Pt[], walls: readonly { e: Edge; front: Front; h: number }[]): Generator<string, void, void> {
  const k = new Kit();
  const world = (fn: () => void): void => k.at(-origin.x, 0, -origin.z, 0, fn);
  const L = (x: number, z: number): Pt => [x - origin.x, z - origin.z];
  const sail = picture(b, 256, 256, (g) => bullSail(g, 256, 256));
  const grain = picture(b, 256, 256, (g) => {
    g.fillStyle = '#e4e0da';
    g.fillRect(0, 0, 256, 256);
    const r = rng(19);
    // blotches, then cracks: drawn again a picture over, so that it repeats without a seam
    const again = (x: number, y: number, draw: (x: number, y: number) => void): void => {
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) if (x + dx > -60 && x + dx < 316 && y + dy > -60 && y + dy < 316) draw(x + dx, y + dy);
    };
    for (let i = 0; i < 420; i++) {
      const [x, y, w, h, a, dark] = [r() * 256, r() * 256, 3 + r() * 20, 2 + r() * 9, r() * 0.8 - 0.4, r() < 0.55];
      g.fillStyle = dark ? `rgba(70,52,34,${(0.05 + r() * 0.12).toFixed(2)})` : `rgba(255,252,244,${(0.08 + r() * 0.16).toFixed(2)})`;
      again(x, y, (px, py) => {
        g.beginPath();
        g.ellipse(px, py, w, h, a, 0, Math.PI * 2);
        g.fill();
      });
    }
    g.lineWidth = 1.6;
    for (let i = 0; i < 34; i++) {
      const [x, y] = [r() * 256, r() * 256];
      const bends = Array.from({ length: 5 }, () => [6 + r() * 12, (r() - 0.35) * 14]);
      g.strokeStyle = `rgba(48,34,22,${(0.25 + r() * 0.35).toFixed(2)})`;
      again(x, y, (px, py) => {
        g.beginPath();
        g.moveTo(px, py);
        for (const [dx, dy] of bends) g.lineTo((px += dx * (i % 3 ? 0.35 : 1)), (py += i % 3 ? Math.abs(dy) + 4 : dy));
        g.stroke();
      });
    }
  });
  const m: ShipPaint & { rock: THREE.Material } = {
    paint: mat(b, { vertexColors: true, roughness: 0.8, emissive: 0x2a1a0c }, 0.55),
    rock: mat(b, { vertexColors: true, map: grain, bumpMap: grain, bumpScale: 2.4, roughness: 0.96, emissive: 0x4a3420 }, 0.32),
    glass: mat(b, { color: 0x34424c, roughness: 0.12, metalness: 0.2, emissive: 0xffc36a }, 0.75),
    lamp: mat(b, { color: 0xffe9c0, roughness: 0.4, emissive: 0xffc870 }, 1.4),
    sail: mat(b, { map: sail, emissiveMap: sail, emissive: 0xffb090, roughness: 0.9, side: THREE.DoubleSide }, 0.4),
  };

  // ---- the lagoon: green, and never still
  const ripple = waves(b);
  const water = mat(b, { color: 0x1c8a78, roughness: 0.14, metalness: 0.05, normalMap: ripple, normalScale: new THREE.Vector2(0.55, 0.55), emissive: 0x0c5a50 }, 0.55);
  const pool = new THREE.Mesh(b.res.geometry(roof(lagoon.map(([x, z]) => L(x, z)), WATER_Y)), water);
  pool.receiveShadow = true;
  b.add(pool);
  yield 'ti lagoon';

  // ---- the ships
  for (const s of SHIPS) {
    const total = Math.hypot(s.tip[0] - s.stern[0], s.tip[1] - s.stern[1]);
    const [dx, dz] = [(s.tip[0] - s.stern[0]) / total, (s.tip[1] - s.stern[1]) / total];
    const sprit = 3.4;
    const length = total - sprit - 1.8;
    const mid = length / 2 + 0.6;
    world(() => k.at(s.stern[0] + dx * mid, WATER_Y, s.stern[1] + dz * mid, Math.atan2(-dz, dx), () => pirateShip(k, { length, beam: s.beam, sprit, sails: s.sails }, m)));
    // solid, in boxes along her keel
    for (let t = 0.8; t < length; t += 1.5) {
      const half = (s.beam / 2) * (t > length * 0.75 ? 0.55 : 0.92);
      const [x, z] = L(s.stern[0] + dx * t, s.stern[1] + dz * t);
      b.collider(x - half, x + half, z - half, z + half, 0, 3.2, true);
    }
    yield 'ti ship';
  }

  // ---- the walls' fronts
  const line: Pt[] = [];
  const ways: Pt[] = [];
  let main: Edge | null = null;
  for (const w of walls) {
    if (w.front === 'village') village(k, m, w.e, w.h, L(DOOR[0], DOOR[1]));
    if (w.front === 'frogs') {
      on(k, w.e, () => frogsWall(k, m, w.e.len, w.h));
      if (!main || w.e.len > main.len) main = w.e;
    }
    yield 'ti fronts';
  }
  // the cliff runs from Señor Frog's corner round to the sidewalk and up the Strip to the shops
  const run: Pt[] = [[229.2, -1103.8], [230.4, -1104.2], [235.8, -1108.1], [242.2, -1103.7], [244.3, -1108.1], [248.9, -1117.1]];
  for (let i = 0; i < run.length; i++) {
    line.push(L(run[i][0], run[i][1]));
    if (i + 1 < run.length) {
      const [ax, az] = run[i], [bx, bz] = run[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      ways.push([-(bz - az) / len, (bx - ax) / len]);
    }
  }
  // (over the water it may lean well out; along the sidewalk, from 15 m on, it keeps to itself)
  cliff(k, m.rock, line, ways, (s) => 10.3 + Math.sin(s * 0.55) * 1.3 + Math.sin(s * 1.9 + 1) * 0.6, (s) => 1.9 - 1.1 * Math.max(0, Math.min(1, (s - 11.5) / 3.5)));
  yield 'ti cliff';

  world(() => {
    // boulders at the cliff's foot and along the sidewalk's edge, scrub on the ledges
    const r = rng(77);
    const stone = (x: number, z: number, w: number): void => {
      const g = boulder(Math.floor(r() * 9000), w, w * (0.45 + r() * 0.3), w * 0.9);
      k.add(g, m.rock, [0xb89c76, 0xa3875f, 0xc7ae88][Math.floor(r() * 3)], x, -0.05, z);
    };
    for (let i = 0; i < 16; i++) stone(229 + r() * 12, -1101 - r() * 2.6 - (i % 3), 0.9 + r() * 1.5);
    for (const [x, y, z, s] of [[231, 10.4, -1107, 1.5], [234.5, 9.6, -1110.4, 1.9], [238.6, 10.2, -1109.4, 1.7], [241.4, 9.2, -1107.4, 1.6], [243.2, 8.8, -1110.6, 1.8], [245.6, 8.6, -1114.6, 1.7], [236.2, 4.6, -1106.3, 1], [240.4, 5.6, -1104, 0.9], [232.6, 6.2, -1104.4, 0.9], [244.4, 5, -1107.2, 0.8]]) shrub(k, m.paint, x, y, z, s, hash32(`shrub:${x}`));

    // the sidewalk's side of the water: posts with rope between them, a lantern on every other one; the bridge's mouth stays open
    const side = lagoon.filter(([x, z]) => x > 190 && (z > -1050 || x > 216));
    const posts: { x: number; z: number; y: number }[] = [];
    for (let i = 0; i + 1 < side.length; i++) {
      const [a, c] = [side[i], side[i + 1]];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len > 24) continue;
      // inward: the lagoon's middle is that way
      const [mx, mz] = [205 - (a[0] + c[0]) / 2, -1068 - (a[1] + c[1]) / 2];
      const [px, pz] = [-(c[1] - a[1]) / len, (c[0] - a[0]) / len];
      const f = Math.sign(px * mx + pz * mz) || 1;
      const at = (t: number, inward: number): Pt => [a[0] + (c[0] - a[0]) * t + px * f * inward, a[1] + (c[1] - a[1]) * t + pz * f * inward];
      const clear = (p: Pt): boolean => Math.abs(p[1] - BRIDGE.z) < BRIDGE.half && p[0] < BRIDGE.x;
      k.add(new THREE.BoxGeometry(len + 0.3, 0.26, 0.42), m.rock, 0xcfc0a4, (a[0] + c[0]) / 2, 0.1, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
      for (let d = 0.4; d < len; d += 1.05) {
        const p = at(d / len, 0.75 + r() * 0.3);
        if (!clear(p)) stone(p[0], p[1], 0.75 + r() * 0.75);
      }
      const n = Math.max(1, Math.round(len / 3.4));
      for (let j = 0; j < n; j++) {
        const p = at(j / n, 0.3);
        if (!clear(p)) posts.push({ x: p[0], z: p[1], y: 1.15 });
      }
    }
    posts.forEach((p, i) => {
      const lantern = i % 2 === 0;
      const h = lantern ? 2.5 : p.y;
      k.cyl(m.paint, 0x5a4230, p.x, h / 2, p.z, 0.1, 0.13, h, 7);
      k.add(new THREE.TorusGeometry(0.13, 0.035, 4, 9), m.paint, 0xb59f74, p.x, 0.95, p.z, 0, Math.PI / 2);
      if (lantern) {
        k.box(m.paint, 0x5a4230, p.x, 2.42, p.z, 0.9, 0.09, 0.09);
        for (const s of [1, -1]) {
          k.cyl(m.lamp, 0xffffff, p.x + s * 0.4, 2.12, p.z, 0.1, 0.08, 0.26, 6);
          k.cyl(m.paint, 0x201a16, p.x + s * 0.4, 2.3, p.z, 0.02, 0.15, 0.12, 6);
        }
      }
      const [x, z] = L(p.x, p.z);
      b.collider(x - 0.13, x + 0.13, z - 0.13, z + 0.13, 0, h, true);
      const q = posts[i + 1];
      if (!q || Math.hypot(q.x - p.x, q.z - p.z) > 4.6) return;
      for (const y of [0.55, 1]) {
        const mid = new THREE.Vector3((p.x + q.x) / 2, y - 0.17, (p.z + q.z) / 2);
        for (const v of [p, q]) k.add(beamGeo(new THREE.Vector3(v.x, y, v.z), mid, 0.03, 4), m.paint, 0xb59f74);
      }
    });
  });
  yield 'ti rope and rocks';

  // ---- Señor Frog's little tower with its shingle hat, the name over the balcony and the frog
  const tower = L(224.6, -1107.6);
  k.box(m.paint, 0xf4efe6, tower[0], 11.2, tower[1], 5.4, 2.4, 5.4);
  for (const [ox, oz, ry] of [[0, 2.72, 0], [2.72, 0, Math.PI / 2], [-2.72, 0, -Math.PI / 2]]) {
    k.box(m.glass, 0xffffff, tower[0] + ox, 11.2, tower[1] + oz, 3.8, 1.3, 0.08, ry);
    for (const s of [-1.9, -0.63, 0.63, 1.9]) k.box(m.paint, 0xc8292c, tower[0] + ox + (oz ? s : 0), 11.2, tower[1] + oz + (ox ? s : 0), 0.12, 1.5, 0.14, ry);
  }
  k.add(new THREE.ConeGeometry(4.5, 2.3, 4, 1, true).rotateY(Math.PI / 4), m.paint, 0x77746f, tower[0], 13.5, tower[1]);
  k.box(m.paint, 0x5f5c58, tower[0], 12.42, tower[1], 6.5, 0.16, 6.5);
  // the long front over the ship
  const front = walls.filter((w) => w.front === 'frogs' && w.e.n[1] > 0.8 && w.e.len > 6).sort((a, c) => c.e.len - a.e.len)[0]?.e ?? main;
  if (front) {
    const [x, z] = [(front.p[0] + front.q[0]) / 2, (front.p[1] + front.q[1]) / 2];
    const turn = Math.atan2(front.n[0], front.n[1]);
    k.at(x, 0, z, turn, () => {
      k.box(m.paint, 0x1f6b43, 0, 8.75, 0.3, 10.4, 2.5, 0.3);
      k.box(m.paint, 0xc8292c, 0, 8.75, 0.42, 9.8, 2, 0.2);
      frog(k, m.paint, 6.6, 9.8, -0.2, 0.25);
    });
    const white = letterFace(b, { color: 0xfaf5ea, glow: 0xfff3da, night: 0.95 });
    const edge = letterFace(b, { color: 0x5a1210, glow: 0x3a0a08, night: 0.4 });
    hang(b, placed(solidWords("Señor Frog's", 'bold #px "Cooper Black", Georgia, serif', 9.2, 1.75, 0.22), x + front.n[0] * 0.56, 8.75, z + front.n[1] * 0.56, turn), white, edge);
  }
  const meshes = k.flush(b.root);
  adopt(b, meshes);
  for (const mesh of meshes) {
    // (the rigging and the fronts are a hundred thousand small corners: their shadow is not worth drawing them twice)
    mesh.castShadow = mesh.material === m.rock || mesh.material === m.sail;
    mesh.receiveShadow = true;
  }
  yield 'ti cove';

  // (one shape in different sizes: every shape more is four more things to draw, and again in the shadows)
  palms(b, 'fan', [8.5], ([[232.4, 9.4, -1109.6], [237, 9.4, -1112.6], [240.4, 9, -1111], [246, 8.2, -1118.6], [216, 9.9, -1108], [210.6, 9.9, -1109.4], [220, 9.9, -1111.5], [205, 9.9, -1117], [186, 7.9, -1102]] as const).map(([x, y, z], i) => place(x - origin.x, y, z - origin.z, i * 1.3, 0.8 + ((i * 5) % 9) * 0.05)), 420);

  // ---- two fans of spray out on the water
  const streak = picture(b, 128, 64, (g) => {
    g.clearRect(0, 0, 128, 64);
    const r = rng(31);
    for (let i = 0; i < 520; i++) {
      g.fillStyle = `rgba(255,255,255,${(0.12 + r() * 0.5).toFixed(2)})`;
      g.fillRect(r() * 128, r() * 64, 0.6 + r() * 0.7, 2 + r() * 6);
    }
  });
  const spray = mat(b, { map: streak, emissiveMap: streak, emissive: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.4, opacity: 0.55 }, 0.3);
  for (const [x, z] of [[202.5, -1052.5], [211.5, -1077]]) {
    const cone = new THREE.CylinderGeometry(2.1, 0.12, 1.9, 22, 1, true);
    const skirt = new THREE.CylinderGeometry(2.1, 2.7, 1.15, 22, 1, true);
    for (const [g, y] of [[cone, 1.05], [skirt, 1.35]] as const) {
      const me = new THREE.Mesh(b.res.geometry(g), spray);
      me.position.set(x - origin.x, y, z - origin.z);
      b.add(me);
    }
  }
  b.every((_dt, t) => {
    ripple.offset.set((t * 0.021) % 1, (t * 0.034) % 1);
    streak.offset.y = -((t * 1.15) % 1);
  });
  b.light(0xffb45e, 40, 44, 236 - origin.x, 5, -1097 - origin.z, 0.1);
  yield 'ti water';
}
