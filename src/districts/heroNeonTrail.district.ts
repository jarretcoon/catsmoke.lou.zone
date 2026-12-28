// Fifteen restored neon signs on the median of Las Vegas Boulevard, from Sahara to Washington, as the city and the Neon Museum put them up again. Each can be
// read with F, and who has read them all has finished the trail (src/neonTrail.ts). Where they stand: neonTrailPlan.ts; what they look like: neonTrailSigns.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Yard } from './boneyardKit.ts';
import { Frame } from './heroChapelKit.ts';
import { clearing } from './laneClear.ts';
import { PARTS, READ, TRAIL } from './neonTrailPlan.ts';
import type { TrailSign } from './neonTrailPlan.ts';
import { RAISE } from './neonTrailSigns.ts';
import { Sheet } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

function* stretch(b: DistrictBuilder, signs: readonly TrailSign[], o: { x: number; z: number }): Generator<string> {
  const y = new Yard(b, true);
  const art = new Sheet(b, 1024, true);
  for (const s of signs) {
    const F = new Frame(s.x - o.x, s.z - o.z, s.yaw);
    const [raise, light] = RAISE[s.id];
    raise({ y, art, F, wide: s.wide });
    b.shopSpots.push({ kind: 'talk', sign: s.id, position: b.toWorld(F.x, 0, F.z), radius: READ, label: s.name, hint: 'read the old sign', say: () => `${s.name}. ${s.says}` });
    for (const v of [2.4, -2.4]) b.light(light, 2.2, 15, ...F.p(0, 4.6, v), 0);
    yield `neon ${s.id}`;
  }
  yield* y.finish();
  yield* art.build(0, 0.8, { side: THREE.DoubleSide, roughness: 0.55 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  const ids: string[] = [];
  for (const p of PARTS) {
    const signs = p.signs.map((id) => TRAIL.find((s) => s.id === id)!);
    const [xs, zs] = [signs.map((s) => s.x), signs.map((s) => s.z)];
    const site = { x0: Math.min(...xs) - 6, x1: Math.max(...xs) + 6, z0: Math.min(...zs) - 6, z1: Math.max(...zs) + 6 };
    const origin = { x: Math.round((site.x0 + site.x1) / 2), z: Math.round((site.z0 + site.z1) / 2) };
    // (a long thin stretch of road is no place of its own: it takes no name from the blocks beside it)
    ids.push(...await raiseDistrict(tidy, { id: p.id, zone: null, origin, site, seenFrom: 200, near: LOW_NEAR, paving: null, estimate: { vertices: signs.length * 11000, geometryMB: signs.length * 0.7, canvasMB: 10 }, pieces: [(b) => stretch(b, signs, origin)] }));
  }
  return ids;
}
