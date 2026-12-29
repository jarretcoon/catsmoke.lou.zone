// What stands on the walls and round the houses of a small place: belts, piers, letters, flat roofs over the ways in, low walls and fences, its parked cars, its
// plants and the people before its door. For the old motels (motelRow.district.ts) and the hotels (heroInns.district.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { SANS_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { Faces } from './hallKit.ts';
import { Frame, Kit, box, fence, local, lowWall, paced, solid } from './heroChapelKit.ts';
import { std } from './heroParisKit.ts';
import type { Lanes } from './laneClear.ts';
import { asphalt } from './motelRowArt.ts';
import type { Canopy, Letters, P } from './motelRowPlan.ts';
import { DATE, FAN, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { boards } from './roadsideKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { standers } from './standers.ts';

export interface Grounds {
  readonly key: string;
  readonly at: { readonly x: number; readonly z: number };
  /** Its houses' outlines, walked with their outside on the right. */
  readonly blocks: readonly { readonly ring: readonly P[] }[];
  readonly letters?: readonly Letters[];
  /** Belts: block, side, foot, top, how far out, colour, and from and to along the side if not all of it. */
  readonly bands?: readonly (readonly [number, number, number, number, number, number, number?, number?])[];
  /** Piers: block, side, metres along it to the first, the step to the next, how many, width, foot, top, how far out, colour. */
  readonly piers?: readonly (readonly [number, number, number, number, number, number, number, number, number, number])[];
  readonly canopies?: readonly Canopy[];
  /** Low walls and iron fences: the line, the height, the colour. */
  readonly lows?: readonly (readonly [readonly P[], number, number])[];
  readonly fences?: readonly (readonly [readonly P[], number, number])[];
  readonly hedges?: readonly (readonly P[])[];
  /** Tall cactus: x, z, height. */
  readonly cacti?: readonly (readonly [number, number, number])[];
  /** Asphalt of its own, and grass. */
  readonly yards?: readonly (readonly P[])[];
  readonly lawns?: readonly (readonly P[])[];
  /** Rows of parked cars: the first one's place, the step to the next, how many, the way they look. */
  readonly cars?: readonly (readonly [number, number, number, number, number, number])[];
  readonly palms?: readonly (readonly [number, number, number])[];
  readonly dates?: readonly (readonly [number, number, number])[];
  readonly shrubs?: readonly (readonly [number, number, number])[];
  /** Trees with leaves: x, z, height. */
  readonly leafy?: readonly (readonly [number, number, number])[];
  readonly folk?: readonly (readonly [number, number, number])[];
}

const COLORS = [0xe8e8e4, 0x1c1e22, 0x8d9298, 0x7c1f24, 0x24406e, 0xb9b2a0, 0x3a4a3c, 0xc9ccd0];

/** A side of a block: its corners, its length, a front whose u runs along it from its first corner. */
export function sideOf(bl: { readonly ring: readonly P[] }, i: number, o: { x: number; z: number }): { a: P; c: P; l: number; F: Frame } {
  const [a, c] = [bl.ring[i], bl.ring[(i + 1) % bl.ring.length]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return { a, c, l, F: new Frame(a[0] - o.x, a[1] - o.z, Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l)) };
}
/** What stands off its walls: belts, piers, letters, roofs over the ways in, low walls, fences, cactus. */
export function* trim(b: DistrictBuilder, k: Kit, m: Grounds): Generator<string> {
  const O = m.at;
  for (const [n, i, y0, y1, out, c, s0, s1] of m.bands ?? []) {
    const { l, F } = sideOf(m.blocks[n], i, O);
    const [u0, u1] = [s0 ?? -out, s1 ?? l + out];
    box(k.plain, F, u0, u1, y0, y1, -0.05, out, c);
    if (out > 0.5 && y0 < 12) solid(b, F, u0, u1, 0, out, y0, y1);
  }
  for (const [n, i, s0, step, count, w, y0, y1, out, c] of m.piers ?? []) {
    const { F } = sideOf(m.blocks[n], i, O);
    for (let j = 0; j < count; j++) {
      const u = s0 + j * step;
      box(k.plain, F, u - w / 2, u + w / 2, y0, y1, -0.05, out, c);
      if (y0 < 1 && out > 0.15) solid(b, F, u - w / 2, u + w / 2, 0, out, y0, y1);
    }
  }
  for (const q of m.letters ?? []) {
    const { F } = sideOf(m.blocks[q.on[0]], q.on[1], O);
    if (q.rim !== undefined) for (const [p, r] of [[0.08, 0.05], [-0.08, 0.05], [0.08, -0.05], [-0.08, -0.05]]) raised(k, F, words(q.text, q.font ?? SANS_FONT, q.w, q.h), q.on[2] + p, q.on[3] + r, (q.out ?? 0) + 0.02, 0.05, q.rim, q.rim, k.lamp);
    raised(k, F, words(q.text, q.font ?? SANS_FONT, q.w, q.h), q.on[2], q.on[3], (q.out ?? 0) + 0.02, 0.09, q.c, new THREE.Color(q.c).multiplyScalar(0.55).getHex(), q.dead ? k.plain : k.lamp);
  }
  yield 'motel letters';
  for (const q of m.canopies ?? []) {
    const { F } = sideOf(m.blocks[q.on[0]], q.on[1], O);
    const [u0, u1] = [q.on[2], q.on[3]];
    box(k.plain, F, u0, u1, q.y, q.y + q.thick, 0, q.out, q.c);
    solid(b, F, u0, u1, 0, q.out, q.y, q.y + q.thick);
    box(k.lamp, F, (u0 + u1) / 2 - 0.4, (u0 + u1) / 2 + 0.4, q.y - 0.05, q.y, q.out / 2 - 0.2, q.out / 2 + 0.2, 0xffe8c0);
    if (q.posts !== undefined) for (const u of [u0 + 0.2, u1 - 0.2]) {
      box(k.plain, F, u - 0.12, u + 0.12, 0, q.y, q.out - 0.36, q.out - 0.12, q.posts);
      solid(b, F, u - 0.14, u + 0.14, q.out - 0.38, q.out - 0.1, 0, q.y);
    }
  }
  for (const [line, h, c] of m.lows ?? []) lowWall(b, k.plain, local(line, O), 0.24, () => h, c);
  for (const [line, h, c] of m.fences ?? []) fence(b, k.metal, local(line, O), { h, c, gap: 0.15 });
  for (const [x, z, h] of m.cacti ?? []) {
    k.plain.post(x - O.x, z - O.z, 0.13, 0, h, 0x4f7a4c, 7);
    k.plain.post(x - O.x, z - O.z, 0.13, h, h + 0.12, 0x5d8a58, 7, 0.05);
    b.collider(x - O.x - 0.14, x - O.x + 0.14, z - O.z - 0.14, z - O.z + 0.14, 0, h, true);
  }
  yield 'motel fences';
}

export function* yard(b: DistrictBuilder, m: Grounds, road: Lanes): Generator<string> {
  const O = m.at;
  const k = Kit.of(b, 'block');
  const [paved, lawn] = [new Faces(O), new Faces(O)];
  for (const r of m.yards ?? []) paved.deck(r, 0.02, 4);
  for (const r of m.lawns ?? []) lawn.deck(r, 0.03, 4);
  paved.mesh(b, asphalt(b), false);
  lawn.mesh(b, std(b, { color: 0x4c7a30, roughness: 1 }), false);
  const R = makeRng(hashString(`${m.key} cars`));
  const cars: LotCar[] = [];
  for (const [x, z, dx, dz, n, yaw] of m.cars ?? []) for (let i = 0; i <= n; i++) {
    const [cx, cz] = [x + dx * i, z + dz * i];
    // the line between two places, then the car
    const F = new Frame(cx - dx / 2 - O.x, cz - dz / 2 - O.z, yaw);
    if (!road.blocks(cx - dx / 2, cz - dz / 2, 2.3)) box(k.plain, F, -0.06, 0.06, 0.022, 0.034, -2.3, 2.3, 0xd9d6cc, false);
    if (i === n || R() > 0.62 || road.blocks(cx, cz, 2.4)) continue;
    cars.push({ x: cx - O.x + (R() - 0.5) * 0.2, z: cz - O.z, yaw: yaw + (R() < 0.25 ? Math.PI : 0), kind: R() < 0.55 ? 0 : R() < 0.7 ? 1 : 3, color: COLORS[Math.floor(R() * COLORS.length)] });
  }
  plantLotCars(b, cars);
  yield 'motel cars';
  const green: number[] = [];
  for (const [x, z, h] of m.palms ?? []) green.push(FAN, x, z, h);
  for (const [x, z, h] of m.dates ?? []) green.push(DATE, x, z, h);
  for (const [x, z, h] of m.leafy ?? []) green.push(LEAF, x, z, h);
  for (const [x, z, s] of m.shrubs ?? []) green.push(SHRUB, x, z, s);
  for (const line of m.hedges ?? []) for (let i = 1; i < line.length; i++) {
    const way = paced([line[i - 1], line[i]], 1.9);
    const [dx, dz] = [line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]];
    for (let j = 1; j < way.length; j++) green.push(HEDGE, (way[j - 1][0] + way[j][0]) / 2, (way[j - 1][1] + way[j][1]) / 2, Math.atan2(dx, dz));
  }
  if (green.length) yield* plant(b, green, O, (x, z, r) => road.blocks(x, z, r));
  const POSES = ['phone', 'talk', 'pockets', 'sip', 'free'] as const;
  standers(b, 'motel', (m.folk ?? []).filter(([x, z]) => !road.blocks(x, z, 0.5)).map(([x, z, yaw], i) => ({ x: x - O.x, y: 0, z: z - O.z, yaw, pose: POSES[(i + hashString(m.key)) % POSES.length] })));
  yield 'motel people';
  yield* k.finish();
  yield* boards(b).build(0.1, 0.9, { roughness: 0.5, alphaTest: 0.4, side: THREE.DoubleSide });
}
