// The Veer Towers and the Waldorf Astoria's tower behind the Shops at Crystals, a district each, after photographs: two towers of yellow and clear glass that
// lean towards each other, blades of metal round every floor; and the hotel's folded tower, blue windows between bronze ribs, with the sky bar's dark band.
// Numbers: cityTowersPlan.ts.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { BLOCK_FONT, words } from './boneyardKit.ts';
import { ROOF, VEER, WALDORF } from './cityTowersPlan.ts';
import { raised, shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise, curtain, glazed, shine } from './towerGlass.ts';

/** The wall between two corners of an outline: a frame at its middle that looks out of it, and its length. */
function side(ring: readonly P2[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}

// ---- the Veer Towers

/** What each pane is: yellow, clear or smoked, in pairs of panes that hold for a few floors and then change places. */
const COLS = 20;
const checks = (rand: () => number): number[] => {
  const cells = new Array<number>(COLS * VEER.floors).fill(0);
  for (let i = 0; i < COLS; i += 2) {
    let kind = rand() < 0.5 ? 0 : 1;
    for (let j = Math.floor(rand() * -4); j < VEER.floors;) {
      const run = 2 + Math.floor(rand() * 4);
      for (let q = Math.max(0, j); q < Math.min(VEER.floors, j + run); q++) for (const s of [0, 1]) cells[q * COLS + i + s] = kind;
      j += run;
      kind = kind ? 0 : rand() < 0.72 ? 1 : 2;
    }
  }
  return cells;
};
const veerGlass = (b: DistrictBuilder): THREE.Material => {
  const cells = checks(() => b.rand());
  const each = (fn: (kind: number, i: number, j: number) => void): void => cells.forEach((k, n) => fn(k, n % COLS, Math.floor(n / COLS)));
  return curtain(b, {
    day: { cols: COLS, rows: VEER.floors, w: 640, h: 1024, paint(g, pw, ph) {
      each((k, i, j) => {
        const v = Math.floor(b.rand() * 14);
        const [x, y] = [i * pw, j * ph];
        fill(g, k === 0 ? `rgb(${222 + v},${164 + v},${14 + v})` : k === 1 ? `rgb(${98 + v * 2},${122 + v * 2},${128 + v * 2})` : `rgb(${58 + v},${64 + v},${70 + v})`, x, y, pw, ph);
        if (k === 1) {
          // a room behind it: the white of a column or a blind, the dark under the ceiling
          fill(g, 'rgba(20,30,34,0.55)', x, y, pw, ph * 0.3);
          if ((i + j * 3) % 4 < 2) fill(g, 'rgba(226,234,228,0.75)', x + pw * (0.2 + (i % 3) * 0.2), y + ph * 0.12, pw * 0.26, ph * 0.88);
        }
        if (k === 0) fill(g, 'rgba(255,226,120,0.22)', x, y, pw, ph * 0.45);
      });
      for (let i = 0; i <= COLS; i++) fill(g, '#2b3032', i * pw - 1, 0, 2, 1024);
      for (let j = 0; j <= VEER.floors; j++) { fill(g, '#2b3032', 0, j * ph - 1.5, 640, 3); fill(g, 'rgba(43,48,50,0.55)', 0, (j + 0.5) * ph, 640, 1); }
    } },
    surface: { cols: COLS, rows: VEER.floors, w: 320, h: 512, paint(g, pw, ph) {
      each((k, i, j) => fill(g, k ? shine(0.3, 0.9) : shine(0.55, 0.42), i * pw, j * ph, pw, ph));
    } },
    night: { cols: COLS, rows: VEER.floors, w: 320, h: 512, paint(g, pw, ph) {
      fill(g, '#03060a', 0, 0, 320, 512);
      each((k, i, j) => {
        const lit = b.rand();
        if (k === 0) fill(g, lit < 0.2 ? '#c98a1c' : lit < 0.5 ? '#4c3408' : '#241803', i * pw + 1, j * ph + 1, pw - 2, ph - 2);
        else if (lit < 0.3) fill(g, lit < 0.2 ? '#ffd894' : '#dfe8f4', i * pw + 1, j * ph + 1, pw - 2, ph - 2);
      });
    } },
    rough: 0.6, metal: 0.8, lean: 0.01, sky: [1.1, 0.5], foot: { color: 0x3a3010, y: VEER.lobby, reach: 26 }, lamp: 0.85,
  });
};
/** Tall panes of pale green glass, a round column behind every other one, a mezzanine. */
const hall: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#5c5a44'], [1, '#d8c494']] as const : [[0, '#6f9190'], [0.55, '#8fb0a6'], [1, '#50706a']] as const) s.addColorStop(t, c);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { const x = w * (0.05 + i / 6); const c = g.createLinearGradient(x, 0, x + w * 0.05, 0); c.addColorStop(0, dark ? '#a89468' : '#7c9a90'); c.addColorStop(0.4, dark ? '#fff0c8' : '#d2ded4'); c.addColorStop(1, dark ? '#8a7850' : '#6a8880'); g.fillStyle = c; g.fillRect(x, 0, w * 0.05, h); }
  fill(g, dark ? '#4a4434' : '#4c625e', 0, h * 0.62, w, h * 0.03);
  for (let i = 0; i <= 12; i++) fill(g, '#29302f', (w * i) / 12 - 1.5, 0, 3, h);
  for (let j = 0; j <= 5; j++) fill(g, '#29302f', 0, (h * j) / 5 - 1.5, w, 3);
};
const doors: Paint = (g, w, h, dark) => {
  fill(g, '#22282a', 0, 0, w, h);
  for (let i = 0; i < 4; i++) { fill(g, dark ? '#e8cf9a' : '#7f9c98', w * (0.03 + i * 0.245), h * 0.04, w * 0.215, h * 0.96); fill(g, dark ? '#a88a58' : '#5f7a76', w * (0.03 + i * 0.245), h * 0.62, w * 0.215, h * 0.38); fill(g, '#d8dcd8', w * (i % 2 ? 0.055 : 0.21) + w * (i * 0.245), h * 0.45, 4, h * 0.2); }
};

function* veer(b: DistrictBuilder, k: Kit, glass: Faces, clear: Faces, one: { ring: readonly (readonly [number, number])[]; lean: number }): Generator<string> {
  const ring = clockwise(local(one.ring, VEER.origin));
  const at = (F: Frame, u: number, y: number, v: number): P3 => { const p = F.p(u, y, v); return [p[0] + one.lean * y, p[1], p[2]]; };
  const lobby = k.art.cell(560, 280, hall);
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    const [r, panes] = [l / 2, Math.max(1, Math.round(l / 1.42))];
    glass.quad(at(F, -r, VEER.lobby, 0), at(F, r, VEER.lobby, 0), at(F, r, ROOF, 0), at(F, -r, ROOF, 0), 0xffffff, i * 7, i * 7 + panes, 0, VEER.floors);
    const n = Math.max(1, Math.round(l / 28));
    for (let q = 0; q < n; q++) { const [a, c] = [-r + (l * q) / n, -r + (l * (q + 1)) / n]; k.art.quad(lobby, at(F, a, VEER.lobby, 0), at(F, c, VEER.lobby, 0), at(F, c, 0, 0), at(F, a, 0, 0)); }
    // the screen on top: glass one looks through, posts, and the sky behind
    for (const s of [1, -1]) clear.quad(at(F, -r * s, ROOF, 0), at(F, r * s, ROOF, 0), at(F, r * s, VEER.top, 0), at(F, -r * s, VEER.top, 0), i % 2 ? 0xd8b050 : 0xc2d4d4);
    for (let q = 0; q <= Math.round(l / 2.9); q++) { const u = -r + (l * q) / Math.max(1, Math.round(l / 2.9)); k.metal.bar(at(F, u, ROOF, -0.1), at(F, u, VEER.top, -0.1), 0.14, 0x4a4f50); }
    k.metal.bar(at(F, -r, VEER.top, 0), at(F, r, VEER.top, 0), 0.3, 0xb8b4a6);
    // blades: two to a floor, close together over the screen, out past the corners; the side that looks up the Boulevard has none
    if (F.yaw > 2.2 || F.yaw < -2.2) continue;
    const blade = (y: number, deep: number, c: number): void => {
      const e = r + deep * 0.8;
      k.metal.quad(at(F, -e, y - 0.1, deep), at(F, e, y - 0.1, deep), at(F, r, y + 0.08, 0.02), at(F, -r, y + 0.08, 0.02), c);
      k.metal.quad(at(F, r, y, 0.02), at(F, -r, y, 0.02), at(F, -e, y - 0.18, deep), at(F, e, y - 0.18, deep), shade(c, 0.45));
      k.metal.quad(at(F, -e, y - 0.18, deep), at(F, e, y - 0.18, deep), at(F, e, y - 0.1, deep), at(F, -e, y - 0.1, deep), c);
    };
    for (let q = 0; q <= VEER.floors * 2; q++) blade(VEER.lobby + (q * VEER.floor) / 2, q % 2 ? 0.45 : 0.7, 0xa8a69a);
    for (let y = ROOF + 0.7; y < VEER.top; y += 0.72) blade(y, 0.4, 0xc4c0b2);
  }
  yield 'veer walls';
  const up = (y: number): P2[] => ring.map(([x, z]) => [x + one.lean * y, z] as const);
  roof(b, up(ROOF), ROOF, std(b, { color: 0x6b6a62, roughness: 0.95 }));
  const [mx, mz] = up(ROOF).reduce(([x, z], p) => [x + p[0] / ring.length, z + p[1] / ring.length], [0, 0]);
  k.plain.box(mx, ROOF + 2.4, mz, 11, 4.8, 15, 0.1, 0x9a978c);
  // it leans, so it is solid slice by slice
  const slices = [0, 5, 12, VEER.lobby, 40, 60, 80, 100, ROOF];
  for (let i = 0; i + 1 < slices.length; i++) footprintColliders(b, up((slices[i] + slices[i + 1]) / 2), slices[i], slices[i + 1], 6);
  yield 'veer solid';
}
function* towers(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [glass, clear] = [new Faces(), new Faces()];
  yield* veer(b, k, glass, clear, VEER.east);
  yield* veer(b, k, glass, clear, VEER.west);
  glass.mesh(b, veerGlass(b));
  yield 'veer glass';
  clear.mesh(b, std(b, { roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.32, vertexColors: true, depthWrite: false }), false);
  // the way in, at the south end of the east tower: doors, the name over them, somebody who has the keys
  const ring = clockwise(local(VEER.east.ring, VEER.origin));
  const i = ring.reduce((best, _p, n) => (Math.abs(side(ring, n)[0].yaw) < Math.abs(side(ring, best)[0].yaw) && side(ring, n)[1] > 9 ? n : best), 0);
  const [S, l] = side(ring, i);
  const D = S.at(l / 2 - 5, 0);
  box(k.metal, D, -4, 4, 3.5, 3.8, 0, 1.6, 0x3a3f40);
  hangCell(k.art, k.art.cell(200, 90, doors), D, 0, 0.05, 7, 3.4, 0.4);
  for (const s of [-1, 1]) box(k.metal, D, s * 3.6 - 0.1, s * 3.6 + 0.1, 0, 3.5, 0, 0.42, 0x3a3f40);
  raised(k, D, words('veer', "500 90px 'Century Gothic', Futura, 'Segoe UI', sans-serif", 2.6, 0.8), 0, 4.3, 1.4, 0.1, 0xf4f2ea, 0x8a8c88);
  const sells = mallStore('front', 'Veer Towers');
  const [x, z] = D.g(0, 1.7);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(x, 0, z), radius: 2.4, label: 'Veer Towers' });
  const [px, pz] = D.g(2.4, 1);
  standers(b, 'veer-door', [{ x: px, y: 0, z: pz, yaw: D.yaw, pose: 'talk' }]);
  yield* k.finish();
}

// ---- the Waldorf Astoria

const RIBS = 24;
const waldorfGlass = (b: DistrictBuilder): THREE.Material => {
  // the bronze ribs stand on every other joint, and step aside by one every few floors
  const ribs: { i: number; j0: number; j1: number; c: string }[] = [];
  for (let i = 0; i < RIBS; i += 2) for (let j = -Math.floor(b.rand() * 7), s = 0; j < RIBS; s++) { const run = 5 + Math.floor(b.rand() * 6); ribs.push({ i: i + (s % 2), j0: Math.max(0, j), j1: Math.min(RIBS, j + run), c: ['#d8c094', '#c4a878', '#e4d0a8'][Math.floor(b.rand() * 3)] }); j += run; }
  return curtain(b, {
    day: { cols: RIBS, rows: RIBS, w: 768, h: 768, paint(g, pw, ph) {
      for (let j = 0; j < RIBS; j++) for (let i = 0; i < RIBS; i++) {
        const v = Math.round(b.rand() * 22);
        fill(g, `rgb(${112 + v},${140 + v},${176 + v})`, i * pw, j * ph, pw, ph);
        if (b.rand() < 0.2) fill(g, 'rgba(230,236,232,0.4)', i * pw, j * ph, pw, ph * (0.15 + b.rand() * 0.4)); // a blind half down
        fill(g, `rgb(${196 + v},${204 + v},${186 + v})`, i * pw, (j + 0.52) * ph, pw, ph * 0.48);
      }
      for (let i = 0; i <= RIBS; i++) fill(g, 'rgba(120,134,140,0.7)', i * pw - 0.75, 0, 1.5, 768);
      for (let j = 0; j <= RIBS; j++) { fill(g, 'rgba(120,134,140,0.7)', 0, j * ph - 0.75, 768, 1.5); fill(g, 'rgba(120,134,140,0.5)', 0, (j + 0.52) * ph, 768, 1); }
      for (const r of ribs) fill(g, r.c, r.i * pw + pw * 0.02, r.j0 * ph, pw * 0.62, (r.j1 - r.j0) * ph);
    } },
    surface: { cols: RIBS, rows: RIBS, w: 384, h: 384, paint(g, pw, ph) {
      for (let j = 0; j < RIBS; j++) { fill(g, shine(0.3, 0.8), 0, j * ph, 384, ph * 0.52); fill(g, shine(0.55, 0.2), 0, (j + 0.52) * ph, 384, ph * 0.48); }
      for (const r of ribs) fill(g, shine(0.6, 0.3), r.i * pw, r.j0 * ph, pw * 0.66, (r.j1 - r.j0) * ph);
    } },
    night: { cols: RIBS * 2, rows: RIBS * 2, w: 768, h: 768, paint(g, pw, ph) {
      fill(g, '#02050a', 0, 0, 768, 768);
      for (let j = 0; j < RIBS * 2; j++) for (let i = 0; i < RIBS * 2; i += 2) if (b.rand() < 0.17) { g.globalAlpha = 0.45 + b.rand() * 0.55; fill(g, b.rand() < 0.8 ? '#ffd596' : '#e4ecff', i * pw + 1, j * ph + 1, pw * 2 - 2, ph * 0.58); g.globalAlpha = 1; }
    } },
    rough: 0.55, metal: 0.8, lean: 0.008, sky: [1.1, 0.5], foot: { color: 0x3a2c18, y: 0, reach: 30 }, lamp: 0.9,
  });
};

function* waldorf(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [W, ring] = [WALDORF, clockwise(local(WALDORF.ring, WALDORF.origin))];
  const glass = new Faces();
  glazed(glass, ring, 0, W.top, { pane: 1.35, floor: W.floor, base: 0 });
  glass.mesh(b, waldorfGlass(b));
  roof(b, ring, W.top - 1.6, std(b, { color: 0x8b96a2, roughness: 0.9 }));
  // the wall behind the parapet, and the plant on the roof
  const back = [...ring].reverse();
  const inner = new Faces();
  inner.wall([...back, back[0]], W.top - 1.6, W.top, { c: 0x9aa4a8 });
  inner.box(-22, W.top + 1, -14, 16, 6, 14, 0.35, 0x9aa4a8);
  inner.box(14, W.top + 0.6, 24, 16, 5, 10, 0.35, 0x9aa4a8);
  inner.mesh(b, std(b, { roughness: 0.8, vertexColors: true }));
  footprintColliders(b, ring, 0, W.top, 8);
  yield 'waldorf glass';
  /** The wall whose middle is nearest a point of the world. */
  const near = (x: number, z: number): [Frame, number] => {
    let best = 0;
    const far = (n: number): number => { const F = side(ring, n)[0]; return Math.hypot(F.x + W.origin.x - x, F.z + W.origin.z - z); };
    for (let n = 1; n < ring.length; n++) if (far(n) < far(best)) best = n;
    return side(ring, best);
  };
  const [front, lf] = near(-131.2, 962.8); // the east wing's long front, up the Boulevard; its corner by the Boulevard is at the viewer's left
  const [north, ln] = near(-171.1, 929);
  // the sky bar: tall dark glass with people and lamps behind it, from the end wall round the notched corner and two thirds along the front
  const bar = k.art.cell(900, 150, (g, w, h, dark) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    for (const [q, c] of dark ? [[0, '#4a3018'], [0.6, '#c98a48'], [1, '#6a4020']] as const : [[0, '#1a2630'], [0.55, '#4a5c6e'], [1, '#26323c']] as const) s.addColorStop(q, c);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = ((i * 37) % 100) * 0.01 * w; if (dark) { fill(g, '#ffe2a8', x, h * (0.12 + ((i * 7) % 4) * 0.07), 5, 7); } fill(g, dark ? '#2a1a10' : '#141c24', x + 14, h * 0.72, 9, h * 0.28); }
    for (let i = 0; i <= 15; i++) fill(g, dark ? '#2a2018' : '#0f161c', (w * i) / 15 - 1.5, 0, 3, h);
  });
  const band = (F: Frame, u0: number, u1: number): void => {
    const n = Math.max(1, Math.round((u1 - u0) / 30));
    for (let i = 0; i < n; i++) hangCell(k.art, bar, F, u0 + ((i + 0.5) * (u1 - u0)) / n, W.bar[0], (u1 - u0) / n, W.bar[1] - W.bar[0], 0.1);
    for (const y of W.bar) box(k.plain, F, u0 - 0.2, u1 + 0.2, y - 0.16, y + 0.16, 0, 0.3, 0x23262a);
    box(k.lamp, F, u0 - 0.2, u1 + 0.2, W.bar[1] - 0.3, W.bar[1] - 0.2, 0.1, 0.34, 0xfff0d0);
  };
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    const [x, z] = [F.x + W.origin.x, F.z + W.origin.z];
    if (Math.hypot(F.x - front.x, F.z - front.z) < 0.1) band(F, -l / 2, l / 2 - l * 0.32);
    else if (x > -117 && z < 990) band(F, -l / 2, l / 2);
  }
  box(k.plain, north, -ln * 0.05, ln / 2 + 0.05, W.recess[0], W.recess[1], 0, 0.1, 0xb8986a, false);
  box(k.plain, north, -ln * 0.05, ln / 2 + 0.05, W.recess[1], W.recess[1] + 0.5, 0, 0.5, 0x4a3a28);
  yield 'waldorf band';
  // the name at the top, where the Boulevard sees it from the north and from the south
  const [south, ls] = near(-116.8, 995);
  raised(k, front, words('WALDORF ASTORIA', BLOCK_FONT, 22, 2.3), -lf / 2 + 15, W.top - 5, 0.4, 0.3, 0xffffff, 0xd6dade);
  raised(k, south, words('WALDORF ASTORIA', BLOCK_FONT, Math.min(15, ls - 2), 1.7), 0, W.top - 5, 0.4, 0.3, 0xffffff, 0xd6dade);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  const ids: string[] = [];
  for (const [t, vertices, canvasMB, pieces] of [[VEER, 16000, 16, [towers]], [WALDORF, 6000, 14, [waldorf]]] as const) {
    ids.push(...await raiseDistrict(tidy, { id: t.id, zone: t.zone, origin: t.origin, site: t.site, seenFrom: 900, paving: null, estimate: { vertices, geometryMB: vertices / 18000, canvasMB }, pieces: [...pieces] }));
  }
  return ids;
}
