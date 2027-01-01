// Turnberry Towers, after photographs from the air: two white crescents of 45 floors with green glass and balconies all the way up, white fins on their roofs, a
// lobby on the round drive between them, and a pool with its palms under each. Numbers: turnberryTowersPlan.ts; pools, courts and lawns: lostGround.ts, grounds.mjs.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { ROMAN_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import { Frame, Kit, box, hangCell, local, plate } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { LOST_POOLS } from './lostGround.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, FAN, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import * as T from './turnberryTowersPlan.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = T.ORIGIN;
const WHITE = 0xf1efe9;
const TRIM = 0xf8f6f0;

/** The tall windows at the foot, a lobby behind them. */
const tall = (n: number): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#f1d09a' : '#3f6a62', 0, 0, w, h);
  fill(g, dark ? '#bd8b52' : '#2b4b46', 0, h * 0.62, w, h * 0.38);
  if (dark) for (let i = 0; i < 3; i++) fill(g, '#fff2cc', w * (0.16 + i * 0.3), h * (0.2 + ((n + i) % 3) * 0.07), w * 0.06, h * 0.05);
  for (let i = 0; i <= 3; i++) fill(g, '#e9e9e2', (w * i) / 3 - 3, 0, 6, h);
  for (const y of [0.01, 0.34, 0.99]) fill(g, '#e9e9e2', 0, h * y - 3, w, 6);
};
const doors: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ffe0a8' : '#4f7069', 0, 0, w, h);
  fill(g, dark ? '#cd9a5c' : '#355049', 0, h * 0.6, w, h * 0.4);
  for (let i = 0; i <= 6; i++) fill(g, '#d9dcd8', (w * i) / 6 - 3, 0, 6, h);
  for (const y of [0.02, 0.24, 0.98]) fill(g, '#d9dcd8', 0, h * y - 3, w, 6);
  for (const x of [0.47, 0.53, 0.3, 0.7]) fill(g, '#f4f6f2', w * x - 2, h * 0.52, 4, h * 0.18);
};
const frameOf = (p: P2, q: P2): Frame => new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));

const tower = (c: T.Crescent, blocked: Blocked) => function* (b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const ring = local(c.ring, O);
  const o0 = T.flatsOf(c);
  const o = { ...o0, walls: o0.walls.map(([p, s]): readonly [P2, string] => [local([p], O)[0], s]) };
  const [glass, plain] = [new Faces(), new Faces()];
  yield* flats(glass, plain, o);
  yield 'turnberry crescents';
  // the foot: three storeys of tall windows between white piers
  plain.prism(ring, 0, T.FOOT, WHITE);
  belt(plain, ring, T.FOOT - 0.6, T.FOOT, 0.55, TRIM);
  belt(plain, ring, 0, 0.8, 0.14, 0xb9b2a4);
  const lobby = [0, 1, 2].map((n) => k.art.cell(170, 240, tall(n)));
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = frameOf(p, q);
    if (i === c.door) {
      entrance(b, k, F, len, c);
      yield 'turnberry lobby';
      continue;
    }
    if (len < 3) continue;
    const n = Math.max(1, Math.round(len / 4.8));
    for (let j = 0; j < n; j++) hangCell(k.art, lobby[(i + j) % 3], F, (len * (j + 0.5)) / n - len / 2, 0.8, (len / n) * 0.74, 7, 0.05);
  }
  yield 'turnberry crescent foot';
  // the roof: a white parapet with a taller band along the curve, and the fins that stand up from it
  belt(plain, ring, T.TOP - 0.4, T.TOP + 1.3, 0.3, TRIM);
  roof(b, ring, T.TOP + 0.02, std(b, { color: 0xbab7ae, roughness: 0.95 }));
  for (let i = c.curve[0]; i < c.curve[1]; i++) {
    const [p, q] = [ring[i], ring[i + 1]];
    const F = frameOf(p, q);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    box(plain, F, -len / 2, len / 2, T.TOP, T.TOP + 3.4, -0.5, 0.1, WHITE);
    for (const s of i % 2 ? [-1, 1] : [1]) plate(plain, F.at((s * len) / 2 - s * 0.9, 0.5), [[-0.9, T.TOP - 6], [0.9, T.TOP - 6], [0.9, T.CROWN - (s > 0 ? 1.4 : 0)], [-0.9, T.CROWN - (s > 0 ? 0 : 1.4)]], 0, TRIM, 1);
  }
  const mid = ring.reduce((a, p): P2 => [a[0] + p[0] / ring.length, a[1] + p[1] / ring.length], [0, 0] as P2);
  const L = new Frame(mid[0], mid[1], frameOf(ring[3], ring[4]).yaw);
  box(plain, L, -9, 9, T.TOP, T.TOP + 5.2, -4, 4, 0xe2dfd6);
  for (const u of [-6, -2, 2, 6]) box(plain, L, u - 1.1, u + 1.1, T.TOP + 5.2, T.TOP + 6.3, -1.8, 1.8, 0x9da3a3);
  footprintColliders(b, ring, 0, T.TOP, 6);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.8, vertexColors: true }, 0.16));
  yield 'turnberry crescent';
  // palms and hedges along its foot, where no drive runs
  const green: number[] = [];
  for (let i = c.curve[0]; i < c.curve[1]; i++) {
    const [p, q] = [c.ring[i], c.ring[i + 1]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    for (let d = 2.5, n = 0; d < len; d += 4.4, n++) {
      const at = (out: number): P2 => [p[0] + ex * d + ez * out, p[1] + ez * d - ex * out];
      green.push(n % 3 === 1 ? LEAF : FAN, ...at(5.4), n % 3 === 1 ? 6.4 : 9.5 + ((i + n) % 4));
      green.push(n % 2 ? HEDGE : SHRUB, ...at(2.6), n % 2 ? 1 : 0.8);
    }
  }
  yield* plant(b, green, O, blocked, true);
};

/** The doors, a white roof over them on four columns with the tower's name on its edge, and the front desk. */
function entrance(b: DistrictBuilder, k: Kit, F: Frame, len: number, c: T.Crescent): void {
  const w = Math.min(4.6, len / 2 - 0.3);
  hangCell(k.art, k.art.cell(320, 200, doors), F, 0, 0, w * 2 - 0.6, 5.2, 0.08);
  box(k.plain, F, -w, w, 5.5, 6.5, 0, 5, WHITE);
  box(k.plain, F, -w - 0.3, w + 0.3, 6.5, 6.8, 0, 5.3, TRIM);
  for (const u of [-w + 0.5, w - 0.5]) for (const v of [2.2, 4.5]) {
    const [x, z] = F.g(u, v);
    k.plain.post(x, z, 0.34, 0, 5.5, TRIM, 14);
    b.collider(x - 0.34, x + 0.34, z - 0.34, z + 0.34, 0, 5.5, false);
  }
  for (const u of [-2, 2]) box(k.lamp, F, u - 0.24, u + 0.24, 5.42, 5.5, 2.4, 2.9, 0xffe2a4);
  b.light(0xffe2b4, 9, 16, ...F.p(0, 4.6, 3), 0);
  raised(k, F, words(c.name.toUpperCase(), ROMAN_FONT, w * 1.8, 0.5), 0, 5.72, 5.02, 0.08, 0xffe9b8, 0x6e7c78);
  const label = `${c.name} Front Desk`;
  const sells = mallStore('lobby', label);
  const [x, z] = F.g(0, 1.5);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(x, 0, z), radius: 2.4, label });
  const [px, pz] = F.g(2.4, 1);
  standers(b, label, [{ x: px, y: 0, z: pz, yaw: F.yaw, pose: 'talk' }]);
}

/** Round the pools: loungers in two rows, a summer house with a green roof, date palms. */
const gardens = (blocked: Blocked) => function* (b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const green: number[] = [];
  for (const pool of LOST_POOLS) {
    const o = pool.polys[0].o;
    const [cx, cz] = o.reduce((a, p): P2 => [a[0] + p[0] / o.length, a[1] + p[1] / o.length], [0, 0] as P2);
    for (let i = 0; i < o.length; i++) {
      const [p, q] = [o[i], o[(i + 1) % o.length]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = Math.floor(len / 2.3);
      for (let j = 0; j < n; j++) {
        const [mx, mz] = [p[0] + ((q[0] - p[0]) * (j + 0.5)) / n, p[1] + ((q[1] - p[1]) * (j + 0.5)) / n];
        const d = Math.hypot(mx - cx, mz - cz);
        const [x, z] = [mx + ((mx - cx) * 3.4) / d, mz + ((mz - cz) * 3.4) / d];
        if ((i * 3 + j) % 4 === 3 || blocked(x, z, 1.4)) continue;
        const B = new Frame(x - O.x, z - O.z, Math.atan2(cx - x, cz - z));
        box(k.plain, B, -0.36, 0.36, 0.26, 0.36, -1, 0.95, 0xf6f3ea);
        k.plain.quad(B.p(-0.36, 0.36, -0.35), B.p(0.36, 0.36, -0.35), B.p(0.36, 0.86, -1.05), B.p(-0.36, 0.86, -1.05), 0xf6f3ea);
        k.plain.quad(B.p(0.36, 0.36, -0.35), B.p(-0.36, 0.36, -0.35), B.p(-0.36, 0.86, -1.05), B.p(0.36, 0.86, -1.05), 0xe4dfd2);
        for (const [u, v] of [[-0.3, -0.9], [0.3, -0.9], [-0.3, 0.85], [0.3, 0.85]]) box(k.plain, B, u - 0.04, u + 0.04, 0, 0.26, v - 0.04, v + 0.04, 0x8b8f8c, false);
        b.seat({ kind: 'lounger', x: x - O.x, y: 0, z: z - O.z, h: 0.42, yaw: B.yaw });
      }
      const [dx, dz] = [p[0] - cx, p[1] - cz];
      const r = Math.hypot(dx, dz);
      green.push(i % 2 ? DATE : FAN, p[0] + (dx / r) * 7.6, p[1] + (dz / r) * 7.6, i % 2 ? 5.8 : 10.5);
    }
    yield 'turnberry pools';
  }
  for (const [x, z] of T.GAZEBOS) {
    const [gx, gz] = [x - O.x, z - O.z];
    k.plain.post(gx, gz, 4.4, 0, 0.18, 0xd8cfbe, 24);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.39;
      const [px, pz] = [gx + Math.cos(a) * 3.8, gz + Math.sin(a) * 3.8];
      k.plain.post(px, pz, 0.14, 0.18, 2.9, TRIM, 8);
      b.collider(px - 0.15, px + 0.15, pz - 0.15, pz + 0.15, 0, 2.9, false);
    }
    k.plain.post(gx, gz, 4.3, 2.9, 3.2, TRIM, 24);
    k.metal.post(gx, gz, 4.9, 3.2, 5.2, 0x4f948a, 8, 0.25);
    b.light(0xffdca8, 4, 9, gx, 2.6, gz, 0);
  }
  yield* plant(b, green, O, blocked, true);
  yield* k.finish();
};

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [road, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 1);
  return raiseDistrict(tidy, {
    id: 'hero-turnberry-towers', zone: 'Turnberry Towers', origin: O, site: T.SITE, seenFrom: 900, paving: null, estimate: { vertices: 210000, geometryMB: 11, canvasMB: 14 },
    pieces: [...T.CRESCENTS.map((c) => tower(c, blocked)), gardens(blocked)],
  });
}
