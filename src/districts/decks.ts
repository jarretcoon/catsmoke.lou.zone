// Every footbridge deck on the map, as plan spans: the Strip's footbridges (BRIDGE_SETS, so a new set counts by being there) and the
// Sphere's walkway. No lamp post stands under or beside one, or its head would hang inside it.
import { BRIDGE_SETS, inSpan } from './stripBridgePlan.ts';
import type { Span } from './stripBridgePlan.ts';
import { AXIS, HALF, PATH, WALL } from '../world/sphere/bridgePlan.ts';

/** The covered footbridge from the convention halls into the Sphere (heroSphereBridge.ts builds it from the same plan), in world [x, z]. */
const SPHERE_WALK = PATH.map(([x, z]): [number, number] => [AXIS[0] + x, AXIS[1] + z]);

export const DECKS: readonly Span[] = [
  ...BRIDGE_SETS.flatMap((set) => set.decks),
  ...SPHERE_WALK.slice(1).map((b, i): Span => ({ a: SPHERE_WALK[i], b, w: 2 * (HALF + WALL) })),
];

/** Under or beside a footbridge deck (a post's head reaches 2.6 m from its foot): no lamp stands there. */
export const nearDeck = (x: number, z: number): boolean => DECKS.some((d) => inSpan(x, z, { ...d, w: d.w + 6 }));
