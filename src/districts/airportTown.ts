// The town round the airport on the true-size map (airport.district.ts): every mapped building east of the Strip's blocks and outside the fence, the
// hotels on Paradise Road, the offices and the rental counters, on their outlines with their mapped heights (the same generic walls as downtown's).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { addBuilding, addGround, elongation, footprintBoxes, hash32, lookOf, polyArea, rng } from '../world/buildingGen.ts';
import type { Area, AreaPoly, Parts } from '../world/buildingGen.ts';
import { UNDERSIDE_GLOW, createFrontageMaterials, frontageMeshes } from '../world/buildingKit.ts';
import { heightOf } from '../world/realBuildings.ts';
import { GROUND_NIGHT } from '../world/groundGlow.ts';
import { deckColor } from '../world/stripGround.ts';
import { nameSignMesh } from '../world/nameSignsPaint.ts';
import { bareGround, inRing, yardsOf } from './airportPlan.ts';
import type { Box, Pt } from './airportPlan.ts';
import { buildBeds } from './airportBeds.ts';
import { atHandHome } from './handHomes.ts';
import type { Lanes } from './laneClear.ts';
import { NAMES_GLOW, hangNames, surroundings } from './streetNames.ts';
import type { Named } from './streetNames.ts';
import { lettering, signs, edges } from './airportSignature.ts';
import { blockKit } from './airportTerminals.ts';
import type { Passage } from './airportTerminals.ts';

/** A building no public road runs through (one that does would stand in the road). */
export const clearOfRoads = (a: Area, pass: Passage): boolean =>
  !a.polys.some((p) => p.o.some(([x, z], i) => {
    const [u, v] = p.o[(i + 1) % p.o.length];
    const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 3));
    return Array.from({ length: n }, (_, k) => pass(x + ((u - x) * k) / n, z + ((v - z) * k) / n, -0.5)).some(Boolean);
  }));

/** Between the buildings out there the map has bare desert: the lots round the big ones and the planting round the houses. */
function* buildYards(b: DistrictBuilder, list: readonly Area[], origin: Pt, all: readonly Area[], box: Box, road: Pick<Lanes, 'blocks' | 'paved'>): Generator<string, void, void> {
  const near = all.flatMap((a) => a.polys.map((p) => p.o as Pt[])).filter((r) => r.some(([x, z]) => x > box.x0 - 40 && x < box.x1 + 40 && z > box.z0 - 40 && z < box.z1 + 40));
  const taken = (x: number, z: number, r: number): boolean => road.blocks(x, z, r) || road.paved(x, z, r) || atHandHome(x, z, r) || near.some((o) => inRing(x, z, o));
  const { pads, plants } = yardsOf(list.map((a) => ({ ring: a.polys[0].o as Pt[], size: a.polys.reduce((s, p) => s + polyArea(p), 0), house: a.cls === 'house' })), taken);
  yield 'yards';
  if (pads.length) {
    const parts: Parts = new Map();
    // (under the roads and under the car parks the map has: it only fills what neither covers)
    for (const o of pads) addGround(parts, { id: '', k: 'parking', cls: '', tags: {}, polys: [{ o, h: [] }] } as unknown as Area, origin, { layer: 1, color: 0x87837b }, -0.035);
    const mats = createFrontageMaterials(b.res);
    for (const m of frontageMeshes(parts, mats, b.res)) b.add(m);
    for (const m of mats.lamps) b.nightGlow(m, 0, GROUND_NIGHT);
    yield 'lots';
  }
  yield* buildBeds(b, plants, origin);
}

/** `all` is every building near the airport (one can stand before another's sign). */
export function* buildTown(b: DistrictBuilder, list: readonly Area[], origin: Pt, all: readonly Area[], box: Box, road: Pick<Lanes, 'blocks' | 'paved'>): Generator<string, void, void> {
  const parts: Parts = new Map();
  const boxes: { poly: AreaPoly; top: number }[] = [];
  const posts: [number, number][] = [];
  const hotels: { a: Area; top: number }[] = [];
  const named: Named[] = [];
  let n = 0;
  for (const a of list) {
    if (++n % 12 === 0) yield 'buildings';
    const rnd = rng(hash32(a.id));
    const base = lookOf(a, a.polys.reduce((s, p) => s + polyArea(p), 0), elongation(a.polys[0].o), rnd);
    const look = { ...base, height: heightOf(a.tags) ?? base.height, roof: base.name === 'house' ? base.roof : deckColor(undefined, a.id), gear: 0 };
    posts.push(...addBuilding(parts, a, origin, look, rnd));
    if (!look.canopy) for (const p of a.polys) boxes.push({ poly: { o: p.o.map(([x, z]): Pt => [x - origin[0], z - origin[1]]), h: p.h.map((r) => r.map(([x, z]): Pt => [x - origin[0], z - origin[1]])) }, top: look.height });
    if (a.tags.name && a.tags.tourism === 'hotel') hotels.push({ a, top: look.height });
    else if (a.tags.name) named.push({ a, look });
  }
  yield 'buildings';
  const names = nameSignMesh(yield* hangNames(b, parts, named, origin, surroundings(all, box, origin, road, () => false)), b.res);
  if (names) {
    b.add(names.mesh);
    b.nightGlow(names.material, 0, NAMES_GLOW);
  }
  yield 'names';
  const mats = createFrontageMaterials(b.res);
  for (const m of frontageMeshes(parts, mats, b.res)) b.add(m);
  for (const m of mats.glowing) b.nightGlow(m, 0, (m as THREE.MeshStandardMaterial).map ? 1.15 : UNDERSIDE_GLOW);
  for (const m of mats.lamps) b.nightGlow(m, 0, GROUND_NIGHT);
  yield 'building meshes';
  if (list.some((a) => bareGround(...(a.polys[0].o[0] as Pt)))) yield* buildYards(b, list, origin, all, box, road);
  // a hotel's name, high on its longest wall
  const k = blockKit(b, origin);
  signs(k, hotels.flatMap(({ a, top }) => {
    const e = edges(a.polys[0].o as Pt[]).sort((p, q) => q.len - p.len)[0];
    if (!e || e.len < 10) return [];
    const name = a.tags.name!.replace(/ (Las Vegas|by Hilton|by Marriott)\b/g, '');
    const w = Math.min(e.len - 2, name.length * 1.1);
    return [lettering(name, [(e.a[0] + e.c[0]) / 2 + e.n[0] * 0.4, (e.a[1] + e.c[1]) / 2 + e.n[1] * 0.4], e.n, Math.max(2.5, top - 2), w, Math.min(1.6, (w / name.length) * 1.6))];
  }));
  for (const { poly, top } of boxes) for (const [x0, x1, z0, z1] of footprintBoxes(poly)) b.collider(x0, x1, z0, z1, 0, top, true);
  for (const [x, z] of posts) b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 3, true);
}
