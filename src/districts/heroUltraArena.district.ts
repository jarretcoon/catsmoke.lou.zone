// The Michelob Ultra Arena (`?district=heroUltraArena`), after photographs from the air: sand-coloured walls in tall bays with a cornice and lamps at every corner,
// lit posters, the curved gable with the name toward the freeway, the doors on the south, and the neon that lies on the dark roof. Where: ultraArenaPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/frontageCatalogs.ts';
import { words } from './boneyardKit.ts';
import type { Cut } from './boneyardKit.ts';
import { clad, pierced, raised, shade } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, deck, mat, roof } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { SANS, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { FAN, SHRUB, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import * as U from './ultraArenaPlan.ts';

const ME = U.ARENA;
const O = ME.origin;
const SAND = 0xcdb088;
const NAVY = 0x1a2350;
const RED = 0xd8242c;
const BLOCK = "900 #px 'Arial Black', Arial, sans-serif";
const PLAIN = 'bold #px Arial, sans-serif';
const SLANT = "italic bold #px 'Brush Script MT', 'Segoe Script', cursive";

const made = new WeakMap<DistrictBuilder, Faces>();
const plaster = (b: DistrictBuilder): Faces => {
  let f = made.get(b);
  if (!f) made.set(b, (f = new Faces()));
  return f;
};

/** Wall i's frame, left end to right as somebody outside sees it, and its length. */
function side(i: number): [Frame, number] {
  const [a, c] = [U.RING[(i + 1) % U.RING.length], U.RING[i]];
  const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
  return [new Frame(a[0] - O.x, a[1] - O.z, Math.atan2(-dz, dx)), Math.hypot(dx, dz)];
}

/** What is on: nobody real, and all of it sold out. */
const BILLS: readonly { top: string; big: readonly string[]; low: string; from: string; to: string; ink: string }[] = [
  { top: 'ONE NIGHT ONLY', big: ['LOU', 'LIVE'], low: 'THE NINE LIVES TOUR', from: '#2b0f3a', to: '#c2185b', ink: '#ffe9a8' },
  { top: 'SATURDAY', big: ['TITLE', 'FIGHT'], low: '12 ROUNDS OR A NAP', from: '#1a0a08', to: '#b3261e', ink: '#ffffff' },
  { top: 'HOME GAME', big: ['HOOPS', 'NIGHT'], low: 'TIP-OFF 7 PM', from: '#0c1a33', to: '#d9862b', ink: '#ffffff' },
  { top: 'SOLD OUT', big: ['DESERT', 'BASS'], low: 'DOORS 9 PM', from: '#04252c', to: '#12a28f', ink: '#eafff8' },
  { top: 'FAMILY WEEKEND', big: ['MONSTER', 'PURRS'], low: 'EARPLUGS AT THE DOOR', from: '#2a2205', to: '#e0b01c', ink: '#1b1402' },
];
const bill = (n: number): Paint => (g, w, h, dark) => {
  const { top, big, low, from, to, ink } = BILLS[n % BILLS.length];
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, from);
  sky.addColorStop(1, to);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // beams from the stage
  for (let i = 0; i < 7; i++) {
    g.fillStyle = 'rgba(255,255,255,0.09)';
    g.beginPath();
    g.moveTo(w / 2, h * 0.66);
    g.lineTo(w * (i / 6 - 0.12), 0);
    g.lineTo(w * (i / 6 + 0.06), 0);
    g.fill();
  }
  type(g, top, w / 2, h * 0.1, w * 0.8, h * 0.055, { font: SANS, color: ink });
  big.forEach((s, i) => type(g, s, w / 2, h * (0.27 + i * 0.17), w * 0.88, h * 0.15, { font: SANS, color: ink }));
  // the crowd along the foot
  g.fillStyle = dark ? '#050507' : '#0b0b10';
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    g.arc((w * (i + 0.5)) / 26, h * (0.75 + ((i * 7) % 5) * 0.012), w * 0.03, 0, 7);
    g.fill();
  }
  fill(g, dark ? '#050507' : '#0b0b10', 0, h * 0.78, w, h * 0.22);
  type(g, low, w / 2, h * 0.88, w * 0.84, h * 0.06, { font: SANS, color: '#ffffff' });
};
const doors: Paint = (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#fff2d2'], [0.6, '#e2c08a'], [1, '#8f7048']] as const : [[0, '#a9b8c2'], [0.4, '#59656e'], [1, '#33383c']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) fill(g, dark ? '#fffdf0' : '#dfe4e4', w * (0.06 + i * 0.2), h * 0.06, w * 0.08, h * 0.025);
  const bar = dark ? '#5a5146' : '#2c2f33';
  for (let i = 0; i <= 8; i++) fill(g, bar, Math.min(w - 5, (w * i) / 8 - (i ? 2 : 0)), 0, 5, h);
  fill(g, bar, 0, 0, w, 7);
  fill(g, bar, 0, h * 0.3, w, 7);
  fill(g, bar, 0, h - 10, w, 10);
  for (let i = 0; i < 8; i++) fill(g, dark ? '#efe6cc' : '#c9cdd0', (w * (i + (i % 2 ? 0.14 : 0.8))) / 8, h * 0.55, 4, h * 0.2);
};

/** The name in two lines, standing off a wall: the script, the ribbon, the block letters, and ARENA under them. `u`, `y`: the middle of the ribbon. */
function nameOn(k: Kit, F: Frame, u: number, y: number, wide: number): void {
  const high = wide * 0.13;
  const w = wide * 0.44;
  raised(k, F, words('Michelob', SLANT, w, high * 1.25), u - wide * 0.275, y, 0.02, 0.16, NAVY, shade(NAVY, 0.6), k.plain);
  box(k.lamp, F, u - wide * 0.028, u + wide * 0.028, y - high * 0.72, y + high * 0.72, 0.02, 0.14, RED);
  raised(k, F, words('ULTRA', BLOCK, w, high), u + wide * 0.275, y, 0.02, 0.16, NAVY, shade(NAVY, 0.6), k.plain);
  raised(k, F, words('ARENA', PLAIN, wide * 0.42, high * 0.85), u, y - high * 1.35, 0.02, 0.16, NAVY, shade(NAVY, 0.6), k.plain);
}

function* walls(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const q = plaster(b);
  const top = U.WALL_TOP;
  const posters = U.POSTERS.map((_, i) => k.art.cell(250, 330, bill(i)));
  const way = k.art.cell(420, 200, doors);
  for (let i = 0; i < U.RING.length; i++) {
    const [F, len] = side(i);
    const back = U.BACKS.includes(i);
    if (i === U.DOORS) {
      const at = [len * 0.24, len * 0.5, len * 0.76];
      pierced(q, F, 0, len, 0, U.ROOF_Y, at.map((u) => ({ u, w: 8.4, y0: 0, y1: 4.1 })), 0, SAND, 0.5, shade(SAND, 0.72));
      for (const u of at) hangCell(k.art, way, F, u, 0.02, 8.4, 4.08, -0.48);
      // the deep flat roof over them, lit from under, and the name above it
      box(k.plain, F, len * 0.1, len * 0.9, 5, 5.7, 0, 4.2, 0xe6d9c0);
      sheetOf(k.lamp, F, [len * 0.12, 4.99, 0.4], [len * 0.88, 4.99, 0.4], [len * 0.88, 4.99, 3.8], [len * 0.12, 4.99, 3.8], 0xfff0cc);
      for (const t of [0.12, 0.37, 0.63, 0.88]) {
        const [x, z] = F.g(len * t, 3.7);
        k.stone.post(x, z, 0.38, 0, 5, 0xd9c3a0, 14);
        b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 5, true);
      }
      nameOn(k, F, len / 2, 13.6, 17);
      const [x, z] = F.g(len / 2, 1.6);
      b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 3, label: 'Michelob Ultra Arena', hint: 'the box office', catalog: 'ultra-arena' });
      b.light(0xffe6b8, 30, 18, ...F.p(len / 2, 4.4, 3), 0.05);
    } else wall(q, F, 0, 0, len, 0, 0, U.ROOF_Y, SAND);
    // a dark foot (not through the doors), piers, two bands and the cap
    if (i !== U.DOORS) box(k.plain, F, 0, len, 0, 1.1, 0, 0.12, shade(SAND, 0.68));
    const n = Math.max(1, Math.round(len / 13));
    for (let j = 0; j <= n; j++) {
      const u = Math.min(len - 0.6, Math.max(0.6, (len * j) / n));
      if (i === U.DOORS && j > 0 && j < n) continue;
      if ((i === U.NAMED || U.POSTERS.includes(i)) && j > 0 && j < n) continue; // (the panel or the poster hangs there)
      box(q, F, u - 0.6, u + 0.6, 0, 16.6, 0, 0.35, shade(SAND, 0.93));
    }
    box(k.plain, F, -0.1, len + 0.1, 16.6, 17.2, 0, 0.6, shade(SAND, 1.12));
    box(k.plain, F, -0.1, len + 0.1, 8.6, 8.9, 0, 0.22, shade(SAND, 1.08));
    box(q, F, 0, len, U.ROOF_Y, top - 0.4, -0.5, 0, SAND, false);
    box(k.plain, F, -0.1, len + 0.1, top - 0.4, top, -0.6, 0.35, shade(SAND, 1.14));
    if (!back) {
      // an urn with a flame on the corner
      const [x, z] = F.g(0, -0.1);
      k.stone.post(x, z, 0.55, top, top + 0.9, 0xd9c3a0, 10, 0.32);
      k.stone.post(x, z, 0.3, top + 0.9, top + 1.4, 0xd9c3a0, 10, 0.62);
      k.lamp.post(x, z, 0.42, top + 1.4, top + 2.3, 0xffb45a, 8, 0.06);
    }
    const p = U.POSTERS.indexOf(i);
    if (p >= 0) {
      const [u, w, h] = [len / 2, 7.4, 9.8];
      box(k.plain, F, u - w / 2 - 0.35, u + w / 2 + 0.35, 2.4, 2.4 + h + 0.7, 0.02, 0.3, 0xe9dcc4);
      hangCell(k.art, posters[p], F, u, 2.75, w, h, 0.33);
    }
    yield 'arena wall';
  }
  // the gable: steps and a curve up to a crown, two little volutes at its feet
  const [G, len] = side(U.NAMED);
  const mid = len / 2;
  const crown = Array.from({ length: 25 }, (_, j): P2 => {
    const t = (j / 24) * 2 - 1;
    return [mid + t * len * 0.47, top - 0.2 + (U.GABLE_TOP - top) * Math.max(0, Math.cos((t * Math.PI) / 2)) ** 0.8 * (Math.abs(t) > 0.72 ? 0.72 : 1)];
  });
  for (let j = 1; j < crown.length; j++) {
    const [[u0, y0], [u1, y1]] = [crown[j - 1], crown[j]];
    const low = top - 0.4;
    sheetOf(q, G, [u0, low, 0.35], [u1, low, 0.35], [u1, y1, 0.35], [u0, y0, 0.35], SAND);
    sheetOf(q, G, [u1, low, -0.5], [u0, low, -0.5], [u0, y0, -0.5], [u1, y1, -0.5], SAND);
    sheetOf(k.plain, G, [u0, y0, 0.5], [u1, y1, 0.5], [u1, y1, -0.65], [u0, y0, -0.65], shade(SAND, 1.16));
    sheetOf(k.plain, G, [u0, y0 - 0.35, 0.5], [u1, y1 - 0.35, 0.5], [u1, y1, 0.5], [u0, y0, 0.5], shade(SAND, 1.16));
  }
  // the name on a pale panel under it, washed with light
  box(k.plain, G, 0.9, len - 0.9, 9.6, 16.2, 0.02, 0.28, 0xe6d4b4);
  nameOn(k, G.at(0, 0.28), mid, 13.7, len - 2.6);
  b.light(0xffe2b0, 60, 26, ...G.p(mid, 6, 9), 0.05);
}

/** Neon along every edge of a cut-out word that lies on the roof: strips a hand wide. Text up is north. */
function neon(k: Kit, cut: Cut, x: number, z: number, color: number, t = 0.17): void {
  for (const { rings } of cut.parts) for (const r of rings) tube(k, r.map(([u, v]): P2 => [x + u, z - v]), color, t, true);
}
function tube(k: Kit, line: readonly P2[], color: number, t: number, closed: boolean): void {
  const y = U.ROOF_Y + 0.42;
  for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
    const [a, c] = [line[i], line[(i + 1) % line.length]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 0.02) continue;
    const [dx, dz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    const [ex, ez] = [dx * t * 0.7, dz * t * 0.7];
    const at = (p: P2, s: number, e: number): [number, number, number] => [p[0] - dz * t * s + ex * e, y, p[1] + dx * t * s + ez * e];
    k.lamp.quad(at(a, 1, -1), at(c, 1, 1), at(c, -1, 1), at(a, -1, -1), color, 0, 0, 0, 0);
  }
}

function* above(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const local = U.RING.map(([x, z]): Pt => [x - O.x, z - O.z]);
  const c = collector();
  const g = roof(local, U.ROOF_Y);
  c.put(g, deck(b, 0x3d4048));
  c.done(b);
  solidRing(b, local, 0, U.WALL_TOP);
  yield 'arena roof';
  // machines along the edge, clear of the sign
  for (const [i, [x, z]] of local.entries()) {
    const l = Math.hypot(x, z);
    const [px, pz] = [x * (1 - 7 / l), z * (1 - 7 / l)];
    if (i % 2) k.metal.post(px, pz, 0.7, U.ROOF_Y, U.ROOF_Y + 1.5, 0x9a9d9f, 12);
    else box(k.plain, new Frame(px, pz, Math.atan2(-z, x)), -1.4, 1.4, U.ROOF_Y, U.ROOF_Y + 1.8, -1, 1, 0xb9bbba);
  }
  const { x: wx, z: wz, wide, tall, under, low } = U.ROOF_SIGN;
  const [x, z] = [wx - O.x, wz - O.z];
  const [l, r] = [x - wide / 2, x + wide / 2];
  const WHITE = 0xe8f0ff;
  neon(k, words('Michelob', SLANT, wide * 0.41, tall * 0.95), x - wide * 0.262, z - tall * 0.52, WHITE);
  yield 'arena roof script';
  neon(k, words('ULTRA', BLOCK, wide * 0.41, tall * 0.72), x + wide * 0.258, z - tall * 0.52, WHITE);
  neon(k, words('ARENA', PLAIN, under - 2, low * 0.8), x, z + low * 0.55, WHITE);
  const [m0, m1] = [x - wide * 0.045, x + wide * 0.03];
  for (const s of [0, 0.5]) tube(k, [[m0 + s, z - 1.2 - s], [m0 + s, z - tall + 0.2 + s], [m1 - s, z - tall + 0.2 + s], [m1 - s, z - 1.2 - s], [(m0 + m1) / 2, z - 3 - s]], RED, 0.2, true);
  // one line round all of it: the long name and the short one hanging from it
  const [n, s, f, e] = [z - tall - 1, z + 0.6, z + low + 1, under / 2 + 1];
  const corner = (cx: number, cz: number, a: number, way: 1 | -1): P2[] => Array.from({ length: 6 }, (_, j) => {
    const t = ((a + way * j * 18) * Math.PI) / 180;
    return [cx + Math.cos(t) * 1.6, cz + Math.sin(t) * 1.6];
  });
  tube(k, [
    ...corner(l + 1.6, n + 1.6, 180, 1), ...corner(r - 1.6, n + 1.6, 270, 1), ...corner(r - 1.6, s - 1.6, 0, 1),
    [x + e, s], ...corner(x + e - 1.6, f - 1.6, 0, 1), ...corner(x - e + 1.6, f - 1.6, 90, 1), [x - e, s], ...corner(l + 1.6, s - 1.6, 90, 1),
  ], WHITE, 0.24, true);
  yield 'arena roof sign';
}

function* grounds(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { x0, x1, z0, z1 } = U.WALK;
  plazaFloors(b, [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], { base: '#cfc3ae', joint: '#9d917c', along: [1, 0], pattern: 'band' }, FLOOR_Y);
  // three lines of light across the walk
  for (const z of [2743.4, 2745.2, 2747]) sheetOf(k.lamp, new Frame(0, 0, 0), [x0 + 5 - O.x, FLOOR_Y + 0.02, z + 0.06 - O.z], [x1 - 5 - O.x, FLOOR_Y + 0.02, z + 0.06 - O.z], [x1 - 5 - O.x, FLOOR_Y + 0.02, z - 0.06 - O.z], [x0 + 5 - O.x, FLOOR_Y + 0.02, z - 0.06 - O.z], 0xfff4dc);
  for (const [wx, wz] of U.LAMPS) {
    const [x, z] = [wx - O.x, wz - O.z];
    k.plain.post(x, z, 0.26, 0, 0.4, 0xb8a988, 12);
    k.metal.post(x, z, 0.08, 0.4, 4.4, 0x3a3630, 8);
    k.lamp.post(x, z, 0.3, 4.4, 4.95, 0xffe9bd, 12, 0.2);
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 4.4, true);
  }
  yield 'arena walk';
  const green = collector();
  const grass = mat(b, { color: 0x56643a, roughness: 1 }, 0);
  for (const ring of U.GARDEN) {
    const local = ring.map(([x, z]): Pt => [x - O.x, z - O.z]);
    green.put(roof(local, 0.14), grass, false);
    for (let i = 0; i < local.length; i++) {
      const [p, r] = [local[i], local[(i + 1) % local.length]];
      const l = Math.hypot(r[0] - p[0], r[1] - p[1]);
      box(k.plain, new Frame(p[0], p[1], Math.atan2(-(r[1] - p[1]), r[0] - p[0])), 0, l, 0, 0.2, -0.09, 0.09, 0xcfc6b4);
    }
  }
  green.done(b);
  yield* plant(b, [...U.PALMS.flatMap(([x, z], i) => [FAN, x, z, 8.6 + ((i * 5) % 4) * 0.8]), ...U.SHRUBS.flatMap(([x, z], i) => [SHRUB, x, z, 0.8 + ((i * 7) % 5) * 0.12])], O);
  yield 'arena garden';
  clad(b, plaster(b), 'stucco', 0xffd9a0, 0.2);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 900,
    paving: null,
    estimate: { vertices: 40000, geometryMB: 3, canvasMB: 14 },
    pieces: [walls, above, grounds],
  });
}
