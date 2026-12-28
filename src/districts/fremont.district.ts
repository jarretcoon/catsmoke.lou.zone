// The Fremont Street Experience, Main St to 4th St, at true position and size: the pedestrian mall (fremontCanopy.ts), what stands along it
// (fremontFronts.ts), and its crowd, street acts and carts. Casino Center Blvd crosses it (fremontPlan.ts). The buildings behind the fronts are downtown's
// (downtown.district.ts). Built only when somebody is within 900 m.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { plantLife } from '../world/districtLife.ts';
import type { PerformerKind, TouristProp } from '../npcs';
import { buildCanopy, mallFrame } from './fremontCanopy.ts';
import { buildFronts } from './fremontFronts.ts';
import { CROSSING, MALL, mallAt, mallYaw } from './fremontPlan.ts';
import { buildSlotzilla } from './fremontSlotzilla.ts';
import { lanes } from './laneClear.ts';

const ID = 'fremont-mall';
const NEAR = { loadM: 900, keepM: 1200 } as const;

/** The street acts: [kind, s, t]. Each faces the middle of the mall. */
const ACTS: readonly (readonly [PerformerKind, number, number])[] = [
  ['elvis', 48, 5.4], ['showgirl', 50, -5.6], ['showgirl', 52.2, -5.6], ['robot', 92, -5.6], ['drummer', 120, 5.6], ['statue', 154, -5.6],
  ['water', 192, 4], ['slapper', 232, -5.4], ['elvis', 282, 5.6], ['showgirl', 318, -5.6], ['showgirl', 320.2, -5.6], ['drummer', 344, 5.6], ['statue', 378, -5.6],
];
const CARRY: readonly TouristProp[] = ['yard-drink', 'camera', 'cig', 'bag', 'yard-drink', 'camera', 'none', 'cig'];

function* buildMall(b: DistrictBuilder): Generator<string, void, void> {
  const o = { x: b.frame.x, z: b.frame.z };
  const f = mallFrame(o.x, o.z);
  const [mx0, mz0] = mallAt(0, MALL.north);
  const [mx1, mz1] = mallAt(MALL.length, MALL.south);
  b.zone('Fremont Street Experience', Math.min(mx0, mx1) - o.x, Math.max(mx0, mx1) - o.x, Math.min(mz0, mz1) - o.z, Math.max(mz0, mz1) - o.z);
  yield* buildCanopy(b, f);
  yield* buildSlotzilla(b, f);
  yield* buildFronts(b, f, o);

  // a few who can be begged from, posed for and stolen from, and the acts
  for (let i = 0; i < 18; i++) {
    const s = 18 + i * 22.5;
    const t = [-3.4, 0.2, 3.6][i % 3];
    if (s + 12 > CROSSING.s0 && s < CROSSING.s1) continue; // nobody strolls into Casino Center
    b.crowd.tourists.push({ pts: [mallAt(s, t), mallAt(s + 7, t + 0.8), mallAt(s + 12, t - 0.6)], prop: CARRY[i % CARRY.length], y: 0.04 });
  }
  for (const [kind, s, t] of ACTS) {
    const [x, z] = mallAt(s, t);
    b.crowd.performers.push({ kind, x, z, y: 0.04, facing: mallYaw(t > 0 ? -1 : 1) });
  }
  // and the crowd, drawn as one batch: four lines of it, clear of the columns and the carts
  plantLife(b, {
    // (they stop at Casino Center, which has cars on it)
    walkways: [[5, CROSSING.s0 - 1], [CROSSING.s1 + 1, 418]].flatMap(([s0, s1], half) =>
      [-5, -1.8, 1.8, 5].map((t, i) => ({ id: `${ID}/mall#${half * 4 + i}`, kind: 'plaza' as const, points: [...mallAt(s0, t), ...mallAt((s0 + s1) / 2, t + (i % 2 ? 0.6 : -0.6)), ...mallAt(s1, t)], width: 2.6, y: 0.04, density: 13, flow: 0 as const }))),
  });
  yield 'crowd';
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const road = await lanes();
  const corners = [mallAt(-44, -20), mallAt(-44, 20), mallAt(507, -20), mallAt(507, 20)];
  const bounds = { minX: Math.min(...corners.map((c) => c[0])), maxX: Math.max(...corners.map((c) => c[0])), minZ: Math.min(...corners.map((c) => c[1])), maxZ: Math.max(...corners.map((c) => c[1])) };
  registry.add({
    id: ID,
    bounds,
    origin: { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 },
    version: 1,
    near: NEAR,
    estimate: { vertices: 165000, geometryMB: 11, canvasMB: 60 },
    *build(b) {
      yield* buildMall(b);
      yield* road.keepClear(b);
    },
  });
  return [ID];
}
