// Every footbridge deck on the map, as plan spans: the Strip's footbridges (BRIDGE_SETS, so a new set counts by being there) and the
// Sphere's walkway. No lamp post stands under or beside one, or its head would hang inside it.
import { BRIDGE_SETS, inSpan } from './stripBridges.ts';
import type { Span } from './stripBridges.ts';

/** The walkway from the convention halls' east wall to the Sphere's base wall, as [x, z] (heroSphereYard.ts builds it, this wide). */
export const SPHERE_WALK: ReadonlyArray<readonly [number, number]> = [[754, -806], [773, -805], [795, -808], [811, -812], [835, -808], [845, -800], [862, -777], [891, -741]];
export const SPHERE_WALK_W = 7;

export const DECKS: readonly Span[] = [
  ...BRIDGE_SETS.flatMap((set) => set.decks),
  ...SPHERE_WALK.slice(1).map((b, i): Span => ({ a: [...SPHERE_WALK[i]], b: [...b], w: SPHERE_WALK_W })),
];

/** Under or beside a footbridge deck (a post's head reaches 2.6 m from its foot): no lamp stands there. */
export const nearDeck = (x: number, z: number): boolean => DECKS.some((d) => inSpan(x, z, { ...d, w: d.w + 6 }));
