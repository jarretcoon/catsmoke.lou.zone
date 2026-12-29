// Where a footbridge goes on through a building: the way over its deck and up its stair is cut out of the building (src/gameplay/openings.ts) while the
// corner's own district (streetBridges.district.ts) is loaded. From further off the building stands whole.
import type { Inside } from '../gameplay/openings.ts';
import type { Space } from '../gameplay/carve.ts';
import { bridgeId, DECK_TOP, frameOf, HARMON, slicesOf } from './stripBridges.ts';
import type { Flight, Span } from './stripBridges.ts';

/** Room to walk under, and what stays each side for the bridge's own parapet (metres). */
const ROOM = 3;
const SIDE = 0.25;

function overDeck(d: Span, short: number): Space[] {
  const { ux, uz } = frameOf(d);
  const inner: Span = { a: [d.a[0] + ux * short, d.a[1] + uz * short], b: d.b, w: d.w - 2 * SIDE };
  return slicesOf(inner).map(([x0, x1, z0, z1]) => ({ x0, x1, z0, z1, y0: DECK_TOP + 0.03, y1: DECK_TOP + ROOM }));
}

function overStair(f: Flight): Space[] {
  const s: Span = { a: f.from, b: f.to, w: f.width - 2 * SIDE };
  const { ux, uz, len } = frameOf(s);
  /** How high the stair is at a corner of the slice. */
  const step = (x: number, z: number) => (DECK_TOP * Math.max(0, Math.min(len, (x - f.from[0]) * ux + (z - f.from[1]) * uz))) / len;
  return slicesOf(s).map(([x0, x1, z0, z1]) => {
    const at = [step(x0, z0), step(x1, z0), step(x0, z1), step(x1, z1)];
    return { x0, x1, z0, z1, y0: Math.max(...at) + 0.05, y1: Math.min(...at) + ROOM };
  });
}

/** Harmon Avenue: the walkway in from the west crosses the front of the museum building (way/1421481100) and the roof before it (way/1422113647). */
export const BRIDGE_OPENINGS: readonly Inside[] = [
  { id: bridgeId(HARMON), rooms: [...overDeck(HARMON.decks[2], 0), ...overDeck(HARMON.decks[3], 0.4), ...overStair(HARMON.flights[4])] },
];
