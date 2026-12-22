// The street of the true-size Boulevard, for Lou: people who can be begged from, posed for and stolen from, street acts, packs left on ash urns, benches, and
// bins and newspaper boxes to knock over. A district for each 110 m of it, loaded only near him. (The many walkers of the road districts are drawn as one batch;
// Lou can stop those too: src/world/walkerLife.ts. These are the ones with something in their hand.)
//
// Where everything stands is worked out from the map's sidewalks by scripts/street-spots.mjs into data/street/spots.json. Only the Welcome sign's is by hand.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { PerformerKind, TouristProp } from '../npcs';
import { ashUrn, bakedProp, bench, newsRack, trashCan } from '../world/props';
import SPOTS from '../../data/street/spots.json';

interface Spot {
  x: number;
  z: number;
  y: number;
  /** The way it faces: 0 = south. */
  yaw: number;
}
interface Stretch {
  id: string;
  routes: { y: number; pts: [number, number][] }[];
  urns: Spot[];
  bins: Spot[];
  racks: Spot[];
  benches: Spot[];
  acts: (Spot & { kind: PerformerKind })[];
}

/** They are drawn out to 110 m (npcs.ts), so that is as near as they are needed. */
const NEAR = { loadM: 110, keepM: 150 };
const CARRY: readonly TouristProp[] = ['camera', 'cig', 'yard-drink', 'cig', 'bag', 'camera', 'none', 'cig'];
const PACKS = ['Ash Urn Stash', 'Forgotten Pack', 'Bus-Stop Smokes', 'Half a Pack, Still Warm'] as const;

/** The Welcome sign (its foot at (-8, 3644), on the median): its regulars, the photo line and the pack at its foot, as on the old map. */
const SIGN = { x: -8, z: 3644, y: 0.2 };

function* buildStretch(b: DistrictBuilder, s: Stretch): Generator<string> {
  const lx = (x: number): number => x - b.frame.x;
  const lz = (z: number): number => z - b.frame.z;
  const n = Number(s.id.slice(7));
  s.routes.forEach((r, i) => b.crowd.tourists.push({ pts: r.pts, prop: CARRY[(n * 3 + i) % CARRY.length], y: r.y }));
  for (const a of s.acts) b.crowd.performers.push({ kind: a.kind, x: a.x, z: a.z, y: a.y, facing: a.yaw });
  s.urns.forEach((u, i) => {
    b.prop(bakedProp(ashUrn()), lx(u.x), lz(u.z), 0.24, 0.85, 'urn', 0, u.y);
    b.pickup(lx(u.x), u.y + 0.9, lz(u.z), 2 + ((n + i) % 3), PACKS[(n + i) % PACKS.length], false);
  });
  yield 'people and packs';
  for (const u of s.bins) b.prop(bakedProp(trashCan()), lx(u.x), lz(u.z), 0.34, 1, 'trash', 0, u.y);
  for (const u of s.racks) b.prop(bakedProp(newsRack([0xd8352b, 0x2c6bd1])), lx(u.x), lz(u.z), 0.55, 1.15, 'newsrack', u.yaw, u.y);
  for (const u of s.benches) {
    b.add(bench(), lx(u.x), u.y, lz(u.z), u.yaw);
    b.seat({ kind: 'bench', x: lx(u.x), y: u.y, z: lz(u.z), h: 0.49, yaw: u.yaw });
  }
  yield 'things';
}

function* buildSign(b: DistrictBuilder): Generator<string> {
  const { x, z, y } = SIGN;
  b.crowd.performers.push({ kind: 'elvis', x: x - 1.05, z: z + 2, y, facing: 0 }, { kind: 'showgirl', x: x + 0.95, z: z + 1.8, y, facing: 0 });
  (['camera', 'camera', 'yard-drink', 'cig', 'bag'] as const).forEach((prop, i) => {
    const qx = x - 0.85 + (i % 2) * 0.14;
    const qz = z + 4.2 + i * 0.8;
    b.crowd.tourists.push({ pts: [[qx, qz], [qx, qz + 0.25]], prop, y });
  });
  b.pickup(x + 1.3 - b.frame.x, y + 0.95, z + 1.2 - b.frame.z, 3, 'Welcome Sign Selfie Pack', false);
  yield 'sign';
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const estimate = { vertices: 60000, geometryMB: 4, canvasMB: 1 };
  const ids: string[] = [];
  const add = (id: string, xs: number[], zs: number[], build: (b: DistrictBuilder) => Generator<string>): void => {
    ids.push(id);
    if (registry.has(id)) return;
    const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    registry.add({ id, bounds, origin: { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 }, near: NEAR, estimate, build });
  };
  add('street-sign', [SIGN.x - 3, SIGN.x + 3], [SIGN.z, SIGN.z + 9], buildSign);
  for (const s of SPOTS as unknown as Stretch[]) {
    const at = [...s.routes.flatMap((r) => r.pts), ...[...s.urns, ...s.bins, ...s.racks, ...s.benches, ...s.acts].map((u) => [u.x, u.z])];
    add(s.id, at.map((p) => p[0]), at.map((p) => p[1]), (b) => buildStretch(b, s));
  }
  return ids;
}
