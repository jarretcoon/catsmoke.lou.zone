// The Wynn's convention center and the pavilion on its lawn, after photographs. Numbers: wynnConventionPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { inRing } from './airportPlan.ts';
import { ROMAN_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, plate, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill } from './placeKit.ts';
import { BED, DATE, FAN, HEDGE, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';
import { WYNN_CONVENTION as W } from './wynnConventionPlan.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = W.origin;
const [TERRA, CREAM, WHITE, RED, ZINC, STONE] = [0xc77a50, 0xf0dcbc, 0xf7f3ea, 0xc4203a, 0x2f3338, 0xdccfb8];
/** The frame of the wall from `p` to `q` (clockwise round its house, metres from the origin), and its length. */
function wallOf(p: P2, q: P2): [Frame, number] {
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}
const circle = (x: number, z: number, r: number, n: number): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r] as const);

/** A striped awning over the bay `u0`..`u1`: it slopes from `y1` at the wall out to `y0`, a scalloped edge below. */
function awning(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, stripes: number, plain = false): void {
  const w = (u1 - u0) / stripes;
  for (let i = 0; i < stripes; i++) {
    const [a, c, m] = [u0 + w * i, u0 + w * (i + 1), u0 + w * (i + 0.5)];
    const col = plain ? (i === 0 || i === stripes - 1 ? WHITE : RED) : i % 2 ? WHITE : RED;
    // it hollows a little, as cloth does
    const [ym, vm] = [(y0 + y1) / 2 - 0.12 * (y1 - y0), (v0 + v1) / 2 - 0.1 * (v1 - v0)];
    f.quad(F.p(a, ym, vm), F.p(c, ym, vm), F.p(c, y1, v0), F.p(a, y1, v0), col);
    f.quad(F.p(a, y0, v1), F.p(c, y0, v1), F.p(c, ym, vm), F.p(a, ym, vm), col);
    f.quad(F.p(c, y0, v1 - 0.02), F.p(a, y0, v1 - 0.02), F.p(a, y1, v0 - 0.02), F.p(c, y1, v0 - 0.02), plain ? 0x8d1a2c : 0xb9a79c);
    f.tri(F.p(a, y0, v1), F.p(m, y0 - 0.45, v1), F.p(c, y0, v1), col);
    f.tri(F.p(c, y0, v1 - 0.01), F.p(m, y0 - 0.45, v1 - 0.01), F.p(a, y0, v1 - 0.01), col);
  }
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) {
    const [p, q, r] = [F.p(u, y0, v1), F.p(u, y1, v0), F.p(u, y0, v0)];
    if (s < 0) f.tri(r, p, q, RED); else f.tri(p, r, q, RED);
    if (s < 0) f.tri(p, r, q, 0x8d1a2c); else f.tri(r, p, q, 0x8d1a2c);
  }
}
/** A long dark dome with a flat top over the oblong `u0`..`u1`, `v0`..`v1`. */
function dome(f: Faces, F: Frame, u0: number, u1: number, v0: number, v1: number, y: number, h: number): void {
  const at = (t: number): [number, number, number, number, number] => { const i = (1 - Math.cos((t * Math.PI) / 2)) * 2.9; return [u0 + i, u1 - i, v0 + i, v1 - i, y + Math.sin((t * Math.PI) / 2) * h]; };
  const n = 5;
  for (let i = 0; i < n; i++) {
    const [a, c] = [at(i / n), at((i + 1) / n)];
    const ring = (s: typeof a): [number, number][] => [[s[0], s[3]], [s[1], s[3]], [s[1], s[2]], [s[0], s[2]]];
    const [lo, hi] = [ring(a), ring(c)];
    for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; f.quad(F.p(lo[j][0], a[4], lo[j][1]), F.p(lo[k][0], a[4], lo[k][1]), F.p(hi[k][0], c[4], hi[k][1]), F.p(hi[j][0], c[4], hi[j][1]), i % 2 ? 0x363b41 : ZINC); }
  }
  const e = at(1);
  f.quad(F.p(e[0], e[4], e[3]), F.p(e[1], e[4], e[3]), F.p(e[1], e[4], e[2]), F.p(e[0], e[4], e[2]), 0x4a5057);
}

const panes = (k: Kit, w: number, h: number, bars: number, warm = '#f0c98c') => k.art.cell(w, h, (g, W0, H0, dark) => {
  fill(g, dark ? warm : '#33434c', 0, 0, W0, H0);
  if (dark) { fill(g, '#fff0cc', W0 * 0.2, H0 * 0.1, W0 * 0.08, H0 * 0.05); fill(g, '#fff0cc', W0 * 0.68, H0 * 0.1, W0 * 0.08, H0 * 0.05); }
  fill(g, dark ? '#8a5f3a' : '#1f2a31', 0, H0 * 0.78, W0, H0 * 0.22);
  for (let i = 0; i <= bars; i++) fill(g, '#f2ece0', (W0 * i) / bars - 3, 0, 6, H0);
  for (const y of [0.005, 0.28, 0.97]) fill(g, '#f2ece0', 0, H0 * y, W0, 6);
});

function* house(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const [body, hall, link] = [local(W.body, O), local(W.hall, O), local(W.link, O)];
  f.prism(body, 0, W.top, TERRA, false, 0xe9e4da);
  belt(f, body, 0, 1.1, 0.1, STONE);
  belt(f, body, W.eave - 0.5, W.top + 0.5, 0.3, WHITE);
  footprintColliders(b, body, 0, W.top);
  f.prism(hall, W.top, W.hallTop, TERRA, false, 0xf1eee7);
  belt(f, hall, W.hallTop - 0.9, W.hallTop + 0.5, 0.25, WHITE);
  footprintColliders(b, hall, W.top, W.hallTop);
  // the sun panels on the hall, rows with a walk between
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) {
    const [x, z] = [841 + i * 31.6 - O.x, -903.4 - (j + 1) * 15 - O.z];
    f.flat([[x, z], [x + 28.6, z], [x + 28.6, z + 12.4], [x, z + 12.4]], W.hallTop + 0.55, true, j % 2 ? 0x5c6670 : 0x646e78);
  }
  for (const [x, z, w, d, h] of [[846, -996, 12, 9, 6.2], [872, -996, 6, 4, 2.2], [900, -994, 7, 4, 2.4], [926, -950, 5, 7, 2.2], [944, -968, 6, 9, 3.4], [962, -896, 14, 10, 3]] as const) f.box(x - O.x, W.top + h / 2, z - O.z, w, h, d, 0.05, x === 846 ? TERRA : 0xe2ddd2);
  yield 'wynn convention halls';
  // the loading docks on the lane behind
  const [N] = wallOf(body[11], body[12]);
  const door = k.art.cell(120, 100, (g, w, h) => { fill(g, '#b9b4a8', 0, 0, w, h); for (let y = 0; y < h; y += 9) fill(g, '#a39e92', 0, y, w, 2); });
  for (let u = -33; u <= 33; u += 11) hangCell(k.art, door, N, u, 0.05, 5, 4.6, 0.16);
  // the wing to the hotel, awnings over tall windows
  f.prism(link, 0, W.linkTop, CREAM, false, 0xe9e4da);
  belt(f, link, 0, 0.9, 0.1, STONE);
  belt(f, link, W.linkTop - 0.8, W.linkTop + 0.5, 0.28, WHITE);
  footprintColliders(b, link, 0, W.linkTop);
  const [L, long] = wallOf(link[0], link[1]);
  const tall = panes(k, 150, 190, 3);
  for (let i = 0; i < 6; i++) {
    const u = -long / 2 + (long / 6) * (i + 0.5);
    if (u < -long / 2 + 5) { box(f, L, u - 3.4, u + 3.4, 0.9, W.linkTop - 0.9, 0, 0.12, TERRA); continue; } // the round hall covers this end
    hangCell(k.art, tall, L, u, 0.9, 6, 7.4, 0.06);
    awning(f, L, u - 3.3, u + 3.3, 6, 8.8, 0.05, 1.7, 9);
    for (const s of [-1, 1]) box(f, L, u + s * 3.7 - 0.3, u + s * 3.7 + 0.3, 0, W.linkTop - 0.8, 0, 0.3, WHITE);
  }
  f.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.16));
  yield 'wynn convention wing';
}

function* veranda(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const [p, q] = local(W.face, O);
  const [F, l] = wallOf(p, q);
  const D = -W.deep;
  // floors, roof edge and the rail between the columns
  box(f, F, -l / 2, l / 2, W.deck - 0.6, W.deck, D, 0.25, WHITE);
  box(f, F, -l / 2, l / 2, W.eave, W.top, D, 0.35, WHITE);
  box(f, F, -l / 2 - 0.2, l / 2 + 0.2, W.top, W.top + 0.35, D, 0.6, WHITE);
  box(f, F, -l / 2, l / 2, W.deck + 1, W.deck + 1.1, -0.12, 0.04, WHITE);
  box(f, F, -l / 2, l / 2, W.deck + 0.12, W.deck + 0.2, -0.1, 0.02, WHITE);
  for (let u = -l / 2 + 0.6; u < l / 2; u += 0.8) f.quad(F.p(u - 0.06, W.deck + 0.1, 0), F.p(u + 0.06, W.deck + 0.1, 0), F.p(u + 0.06, W.deck + 1, 0), F.p(u - 0.06, W.deck + 1, 0), WHITE);
  const [wide, broad] = [panes(k, 230, 130, 5), panes(k, 300, 130, 6)];
  // the wall frame's u runs west: the bays are told from the east
  let u = -l / 2;
  const posts = new Set<number>([-l / 2 + 0.45]);
  for (const [sort, w] of W.bays) {
    const [a, c, m] = [u, u + w, u + w / 2];
    u = c;
    posts.add(Math.min(c, l / 2 - 0.45));
    const big = sort === 'd';
    for (const y of [0.1, W.deck + 0.05]) hangCell(k.art, big ? broad : wide, F, m, y, w - 1.2, y > 1 ? 5.6 : 4.8, D + 0.14);
    box(k.lamp, F, m - 0.3, m + 0.3, W.deck - 0.7, W.deck - 0.61, D / 2 - 0.3, D / 2 + 0.3, 0xffe9bf);
    box(k.lamp, F, m - 0.3, m + 0.3, W.eave - 0.1, W.eave - 0.01, D / 2 - 0.3, D / 2 + 0.3, 0xffe9bf);
    if (!big) {
      awning(f, F, a + 0.7, c - 0.7, 8.9, 12, 0.36, 2.3, 9);
      if (w < 8) awning(f, F, a + 0.7, c - 0.7, 3.5, 5.1, 0.26, 1.7, 9);
      continue;
    }
    // a pavilion: it stands forward, a dome on top and a deep red awning with white ends
    for (const s of [a, c]) for (const t of [-0.55, 0.55]) { box(f, F, s + t - 0.38, s + t + 0.38, 0, W.eave, 0.3, 1.15, WHITE); box(f, F, s + t - 0.5, s + t + 0.5, 0, 0.9, 0.2, 1.3, STONE); solid(b, F, s + t - 0.5, s + t + 0.5, 0.2, 1.3, 0, W.eave); }
    box(f, F, a - 1.1, c + 1.1, W.deck - 0.7, W.deck + 0.1, 0.2, 1.25, WHITE);
    box(f, F, a - 1.2, c + 1.2, W.eave - 0.2, W.top + 1.1, -9, 1.3, CREAM);
    box(f, F, a - 1.5, c + 1.5, W.top + 1.1, W.top + 1.6, -9.3, 1.7, WHITE);
    awning(f, F, a + 1.2, c - 1.2, 7.9, 11.9, 1.2, 4, 11, true);
    // white swags on the red
    for (let i = 0; i < 4; i++) { const s = a + 2.6 + ((w - 5.2) / 3) * i; plate(f, new Frame(...F.g(s, 4.03), F.yaw), [[-0.55, 7.95], [0.55, 7.95], [0.2, 8.5], [-0.2, 8.5]], 0, WHITE); }
    dome(f, F, a - 0.9, c + 0.9, -8.7, 1.1, W.top + 1.6, 3.5);
    box(f, F, a + 3, c - 3, W.top + 5, W.top + 5.4, -5.2, -2.4, 0x4a5057);
    yield 'wynn convention dome';
  }
  for (const s of posts) { box(f, F, s - 0.42, s + 0.42, 0, W.eave, -0.8, 0.05, WHITE); box(f, F, s - 0.55, s + 0.55, 0, 0.8, -0.92, 0.18, STONE); solid(b, F, s - 0.5, s + 0.5, -0.9, 0.15, 0, W.eave); }
  // the east end: four bays of awnings on both floors, then plain wall
  const [bN, bE] = [local(W.body, O)[1], local(W.body, O)[2]];
  const [E, e] = wallOf(bN, bE);
  for (let i = 0; i < 6; i++) {
    const m = e / 2 - 4.3 - i * 8.2;
    for (const y of [0.4, W.deck + 0.3]) hangCell(k.art, wide, E, m, y, 6.4, 4.7, 0.14);
    if (i < 4) { awning(f, E, m - 3.5, m + 3.5, 8.8, 11.6, 0.06, 1.8, 9); awning(f, E, m - 3.5, m + 3.5, 3.6, 5.2, 0.06, 1.5, 9); }
    box(f, E, m - 4.5, m - 3.7, 0, W.eave - 0.5, 0, 0.35, WHITE);
  }
  box(f, E, -e / 2, e / 2, W.deck - 0.4, W.deck, 0, 0.3, WHITE);
  yield 'wynn convention veranda';
  // the way in, under the middle dome
  const D0 = new Frame(...F.g(-l / 2 + 7.05 + 13 + 4 * 9.6 + 6.5, D), F.yaw);
  hangCell(k.art, k.art.cell(260, 130, (g, w, h, dark) => {
    fill(g, dark ? '#ffdf9f' : '#4a5a60', 0, 0, w, h);
    fill(g, dark ? '#a4713f' : '#26323a', 0, h * 0.8, w, h * 0.2);
    for (let i = 0; i <= 6; i++) fill(g, '#b48a3c', (w * i) / 6 - 3, 0, 6, h);
    for (const y of [0.01, 0.2, 0.96]) fill(g, '#b48a3c', 0, h * y, w, 6);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) fill(g, '#e9c46a', (w * (i * 2 + 1)) / 6 + s * 9 - 2, h * 0.45, 4, h * 0.2);
  }), D0, 0, 0.05, 8, 4.2, 0.2);
  raised(k, D0, words('WYNN CONVENTION CENTER', ROMAN_FONT, 10.6, 0.85), 0, W.top + 0.2, W.deep + 1.31, 0.1, 0x9c6f2a, 0x6d4c1c);
  const desk = mallStore('badges', 'Wynn Convention Center');
  const [x, z] = D0.g(0, 1.5);
  if (desk) b.shopSpots.push({ ...desk, position: b.toWorld(x, 0, z), radius: 2.4, label: 'Wynn Convention Center' });
  const folk = ([[-3.6, 1.1, 0.2], [3.4, 1.3, -0.3], [-26, 2.6, 0.4], [-27.2, 2.9, 2.2], [21, 2.6, 0.6], [44, 2.4, 0]] as const).map(([s, v, turn]) => { const g = D0.g(s, v); return { x: g[0], y: 0, z: g[1], yaw: F.yaw + turn, pose: 'talk' as const }; });
  standers(b, W.id, folk);
  for (const s of [-46, 0, 46]) b.light(0xffd9a0, 8, 20, ...D0.p(s, 4.4, 2.6), 0);
  f.mesh(b, washed(b, { roughness: 0.85, vertexColors: true }, 0.18));
}

/** The older halls: terracotta under a white cornice, tall windows on the garden and awnings on the fairway side, sun panels on the roof. */
function* oldHalls(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const ring = local(W.old, O);
  const H = W.oldTop;
  f.prism(ring, 0, H, TERRA, false, 0xeeeae1);
  belt(f, ring, 0, 1, 0.1, STONE);
  belt(f, ring, H - 1, H + 0.6, 0.3, WHITE);
  belt(f, ring, 5.7, 6.1, 0.14, WHITE);
  footprintColliders(b, ring, 0, H);
  yield 'wynn old halls';
  const pane = panes(k, 110, 130, 3);
  const dock = k.art.cell(110, 100, (g, w, h) => { fill(g, '#b9b4a8', 0, 0, w, h); for (let y = 0; y < h; y += 9) fill(g, '#a39e92', 0, y, w, 2); });
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = wallOf(ring[i], ring[(i + 1) % ring.length]);
    if (l < 6) continue;
    const [nx, nz] = [Math.sin(F.yaw), Math.cos(F.yaw)];
    const lane = nz > 0.4 && F.z + O.z > -1000; // the backs, on the lane to Sands Avenue
    const n = Math.floor(l / 7.6) || 1;
    for (let j = 0; j < n; j++) {
      const u = -l / 2 + (l / n) * (j + 0.5);
      if (lane) { if (j % 2 === 0) hangCell(k.art, dock, F, u, 0.05, 4.4, 4.2, 0.16); continue; }
      for (const y of [1.1, 6.3]) hangCell(k.art, pane, F, u, y, 4.4, y > 2 ? 3.7 : 4.2, 0.08);
      if (nx > 0.35) awning(f, F, u - 2.5, u + 2.5, 8.7, 10.2, 0.1, 1.5, 7);
      box(f, F, u - l / n / 2 - 0.28, u - l / n / 2 + 0.28, 1, H - 1, 0, 0.2, WHITE, false);
    }
    if (i % 12 === 11) yield 'wynn old halls windows';
  }
  // sun panels in rows, wherever a whole row fits on the roof
  const rim = ring.map(([x, z]): [number, number] => [x, z]);
  const R = new Frame(690 - O.x, -1080 - O.z, 0.285);
  for (let u = -190; u < 200; u += 32) for (let v = -390; v < 190; v += 15) {
    const [a, c] = [u + 28, v + 11];
    if ([[u - 3, v - 3], [a + 3, v - 3], [a + 3, c + 3], [u - 3, c + 3], [(u + a) / 2, v - 3], [(u + a) / 2, c + 3]].some(([p, q]) => !inRing(...R.g(p, q), rim))) continue;
    f.flat([R.g(u, v), R.g(a, v), R.g(a, c), R.g(u, c)], H + 0.55, true, (u + v) % 2 ? 0x5c6670 : 0x66707a);
  }
  f.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.16));
  yield 'wynn old halls roof';
}

function* round(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const { r, top } = W.drum;
  const [x, z] = [W.drum.x - O.x, W.drum.z - O.z];
  f.post(x, z, r, 0, top, CREAM, 24);
  for (const [y0, y1, o, c] of [[0, 1, 0.15, STONE], [6, 6.7, 0.25, WHITE], [top - 1.1, top + 0.4, 0.45, WHITE]] as const) f.post(x, z, r + o, y0, y1, c, 24);
  footprintColliders(b, circle(x, z, r, 20), 0, top);
  const pane = panes(k, 90, 150, 2);
  for (let i = 0; i < 12; i++) {
    const F = new Frame(x + Math.sin((i / 12) * Math.PI * 2) * r, z + Math.cos((i / 12) * Math.PI * 2) * r, (i / 12) * Math.PI * 2);
    hangCell(k.art, pane, F, 0, 1.2, 3, 4.6, 0.12);
    hangCell(k.art, pane, F, 0, 7.4, 3, 4.6, 0.12);
    awning(f, F, -1.8, 1.8, 4, 5.8, 0.1, 1.4, 7);
    awning(f, F, -1.8, 1.8, 10.2, 12.3, 0.1, 1.5, 7);
  }
  // the dome: ribs, and a white ball on its lantern
  let last: P2 = [r + 0.1, top + 0.4];
  for (let i = 1; i <= 7; i++) { const t = (i / 7) * (Math.PI / 2); const next: P2 = [Math.max(1.1, (r + 0.1) * Math.cos(t)), top + 0.4 + Math.sin(t) * 6.4]; f.post(x, z, last[0], last[1], next[1], i % 2 ? ZINC : 0x353a40, 24, next[0]); for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2; f.bar([x + Math.cos(a) * last[0], last[1], z + Math.sin(a) * last[0]], [x + Math.cos(a) * next[0], next[1], z + Math.sin(a) * next[0]], 0.14, 0x565d64); } last = next; }
  f.post(x, z, 1.1, last[1], last[1] + 1, WHITE, 12);
  for (const [a, c, y] of [[0.3, 0.8, 0], [0.8, 0.95, 0.45], [0.95, 0.7, 0.95], [0.7, 0.15, 1.45]] as const) k.lamp.post(x, z, a, last[1] + 1 + y, last[1] + 1.5 + y, 0xfffaf0, 12, c);
  f.mesh(b, washed(b, { roughness: 0.7, vertexColors: true }, 0.18));
  yield 'wynn convention round hall';
}

function* pavilion(b: DistrictBuilder, k: Kit): Generator<string> {
  const P = W.pavilion;
  const [x, z] = [P.x - O.x, P.z - O.z];
  const f = new Faces();
  // the floor: pale stone, a darker ring and a star of joints
  f.flat(circle(x, z, P.r - 0.6, 56), 0.05, true, 0x9d8f78);
  // (rings of two stones, a joint between every pair of slabs)
  for (const [r, c] of [[P.r - 1.4, 0xd2c2a4], [P.r - 5.2, 0xc3ad88], [P.r - 5.7, 0xd2c2a4], [P.r - 10.4, 0xc3ad88], [P.r - 10.9, 0xd2c2a4]] as const) f.flat(circle(x, z, r, 56), 0.07 + (P.r - r) * 0.0012, true, c);
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const at = (r: number, s: number): [number, number, number] => [x + Math.cos(a) * r - Math.sin(a) * s, 0.092, z + Math.sin(a) * r + Math.cos(a) * s];
    f.quad(at(9.1, 0.03), at(P.r - 1.5, 0.03), at(P.r - 1.5, -0.03), at(9.1, -0.03), 0x9c8c70);
  }
  f.flat(circle(x, z, 9.2, 40), 0.1, true, 0x9a6d42);
  f.flat(circle(x, z, 8.7, 40), 0.11, true, 0xdccbab);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; f.tri([x + Math.cos(a) * 8.5, 0.12, z + Math.sin(a) * 8.5], [x + Math.cos(a + 0.2) * 3.9, 0.12, z + Math.sin(a + 0.2) * 3.9], [x + Math.cos(a - 0.2) * 3.9, 0.12, z + Math.sin(a - 0.2) * 3.9], i % 2 ? 0xa8323f : 0xb98f62); f.tri([x + Math.cos(a) * 8.5, 0.12, z + Math.sin(a) * 8.5], [x + Math.cos(a - 0.2) * 3.9, 0.12, z + Math.sin(a - 0.2) * 3.9], [x + Math.cos(a + 0.2) * 3.9, 0.12, z + Math.sin(a + 0.2) * 3.9], i % 2 ? 0xa8323f : 0xb98f62); }
  // pairs of columns, arches between them
  const step = (Math.PI * 2) / P.pairs;
  const R = P.r - 1.8;
  for (let i = 0; i < P.pairs; i++) {
    const a = step * i;
    const C = new Frame(x + Math.sin(a) * R, z + Math.cos(a) * R, a);
    for (const u of [-0.95, 0.95]) {
      box(f, C, u - 0.42, u + 0.42, 0, P.spring, -0.42, 0.42, WHITE);
      box(f, C, u - 0.56, u + 0.56, 0, 1, -0.56, 0.56, WHITE);
      box(f, C, u - 0.54, u + 0.54, P.spring - 0.5, P.spring, -0.54, 0.54, WHITE);
      solid(b, C, u - 0.56, u + 0.56, -0.56, 0.56, 0, P.spring);
    }
    // the arch from this pair to the next: a tan wall with its opening cut out
    const m = a + step / 2;
    const w = 2 * R * Math.sin(step / 2);
    const F = new Frame(x + Math.sin(m) * R * Math.cos(step / 2), z + Math.cos(m) * R * Math.cos(step / 2), m);
    const h = w / 2 - 1.5;
    const opening = Array.from({ length: 11 }, (_, j): P2 => { const t = Math.PI * (1 - j / 10); return [Math.cos(t) * h, P.spring - 1.7 + Math.sin(t) * 1.9]; });
    plate(f, F, [[w / 2, P.spring - 1.7], [w / 2, P.eave - 0.9], [-w / 2, P.eave - 0.9], [-w / 2, P.spring - 1.7], ...opening], 0.3, 0xe3ad6e, 0.6, WHITE);
    box(k.lamp, C, -0.16, 0.16, 3, 3.7, 0.5, 0.72, 0xffe2ac);
    if (i % 5 === 4) yield 'pavilion arches';
  }
  f.post(x, z, P.r, P.eave - 0.9, P.eave - 0.2, WHITE, 56, P.r + 0.5);
  f.post(x, z, P.r + 0.6, P.eave - 0.2, P.eave, WHITE, 56);
  f.flat(circle(x, z, P.r - 0.2, 56), P.eave - 0.88, false, 0xf4ead8);
  // the roof in two tiers, white ribs, a glowing ball on top
  const lift = 3.9;
  f.post(x, z, P.r + 0.5, P.eave, P.eave + lift, 0x605c59, 56, 10.6);
  f.post(x, z, 11.6, P.eave + lift - 0.1, P.eave + lift + 0.5, WHITE, 40);
  f.post(x, z, 11.4, P.eave + lift + 0.5, P.top - 0.4, 0x56524f, 40, 1);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const at = (r: number, y: number): [number, number, number] => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    f.bar(at(P.r + 0.4, P.eave + 0.06), at(10.7, P.eave + lift + 0.06), 0.16, 0xd9d6cf);
    f.bar(at(11.3, P.eave + lift + 0.56), at(1, P.top - 0.34), 0.13, 0xd9d6cf);
    for (const s of [0, 0.5]) { const t = a + (s / 28) * Math.PI * 2; k.lamp.box(x + Math.cos(t) * (P.r + 0.62), P.eave - 0.02, z + Math.sin(t) * (P.r + 0.62), 0.16, 0.16, 0.16, -t, 0xfff2cf); }
  }
  f.post(x, z, 1, P.top - 0.4, P.top + 0.2, WHITE, 14);
  for (const [a, c, y] of [[0.35, 1.05, 0], [1.05, 1.25, 0.6], [1.25, 0.95, 1.25], [0.95, 0.2, 1.9]] as const) k.lamp.post(x, z, a, P.top + 0.2 + y, P.top + 0.86 + y, 0xfff6e4, 14, c);
  yield 'pavilion roof';
  // a party: the bar in the middle, high tables round it, lights overhead
  const bar = new Frame(x, z, 0);
  for (const s of [0, 1, 2, 3]) { const B = new Frame(x, z, (s * Math.PI) / 2); box(f, B, -2.6, 2.6, 0.08, 1.05, 2.1, 2.6, RED); box(f, B, -2.75, 2.75, 1.05, 1.14, 2, 2.75, 0xf4efe4); }
  solid(b, bar, -2.7, 2.7, -2.7, 2.7, 0, 1.14);
  for (let i = 0; i < 10; i++) f.box(x - 1 + (i % 5) * 0.5, 1.6, z - 0.25 + Math.floor(i / 5) * 0.5, 0.1, 0.34, 0.1, 0, [0x2d6b3a, 0x8f5a1c, 0xd8d2c0, 0x6d1f2f, 0x2d6b3a][i % 5]);
  f.box(x, 1.36, z, 2.8, 0.1, 1.2, 0, 0xcaa15c); f.box(x, 0.7, z, 2.6, 1.3, 1, 0, 0x5d4128);
  const BAR = { top: 0xf2f0ea, vest: 0x17181c } as const;
  const folk: Stander[] = [{ x: x + 0.3, y: 0.07, z: z + 1.4, yaw: 0, pose: 'free', look: BAR }, { x: x - 0.4, y: 0.07, z: z - 1.4, yaw: Math.PI, pose: 'free', look: BAR }]; // two behind the bar
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const [tx, tz] = [x + Math.cos(a) * 14, z + Math.sin(a) * 14];
    f.post(tx, tz, 0.34, 0.08, 1.02, 0xfaf7f0, 12, 0.42); f.post(tx, tz, 0.5, 1.02, 1.08, 0xfaf7f0, 14);
    b.collider(tx - 0.4, tx + 0.4, tz - 0.4, tz + 0.4, 0, 1.08);
    k.lamp.post(tx, tz, 0.06, 1.08, 1.24, 0xffd890, 8);
    if (i % 2) folk.push({ x: tx + 0.95, y: 0.07, z: tz, yaw: -Math.PI / 2, pose: 'talk' }, { x: tx - 0.95, y: 0.07, z: tz + 0.2, yaw: Math.PI / 2, pose: 'talk' });
  }
  standers(b, `${W.id}-party`, folk);
  b.shopSpots.push({ kind: 'bar', position: b.toWorld(x, 0, z + 3.5), radius: 2.4, label: 'The Pavilion Bar', hint: 'somebody’s wedding, and an open bar' });
  for (const s of [0, 1, 2]) { const a = (s / 3) * Math.PI * 2; b.light(0xffdca6, 14, 26, x + Math.cos(a) * 10, 6, z + Math.sin(a) * 10, 0.1); }
  f.mesh(b, washed(b, { roughness: 0.8, vertexColors: true }, 0.2));
  yield 'pavilion party';
}

function* garden(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const [p, q] = local(W.face, O);
  const [F, l] = wallOf(p, q);
  const list: number[] = [];
  const put = (kind: number, x: number, z: number, size: number): void => { list.push(kind, x + O.x, z + O.z, size); };
  for (let i = 0; i < 15; i++) { const [x, z] = F.g(-l / 2 + 3 + i * 8.9, 6.4 + (i % 2) * 0.8); put(DATE, x, z, 8.4 + (i % 3) * 0.7); const [hx, hz] = F.g(-l / 2 + 7.4 + i * 8.9, 5.8); if (i !== 7 && i !== 6) put(HEDGE, hx, hz, 0.8); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; put(i % 2 ? FAN : DATE, W.pavilion.x - O.x + Math.cos(a) * 33, W.pavilion.z - O.z + Math.sin(a) * 33, 8 + (i % 3)); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; if (i % 13 < 2) continue; put(i % 3 ? SHRUB : HEDGE, W.pavilion.x - O.x + Math.cos(a) * 28.6, W.pavilion.z - O.z + Math.sin(a) * 28.6, 0.8); }
  for (const [x, z, s] of [[846, -1030, 1.4], [851, -1033, 1.2], [843, -1036, 1.2]] as const) put(BED, x - O.x, z - O.z, s);
  yield* plant(b, list, O, blocked);
}

function* wynn(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  yield* house(b, k);
  yield* oldHalls(b, k);
  yield* veranda(b, k);
  yield* round(b, k);
  yield* pavilion(b, k);
  roof(b, circle(W.drum.x - O.x, W.drum.z - O.z, 0.4, 6), W.drum.top + 6.9, std(b, { color: WHITE }));
  yield* garden(b, blocked);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.9);
  return raiseDistrict(tidy, { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 800, paving: null, estimate: { vertices: 121000, geometryMB: 6, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => wynn(b, blocked)] });
}
