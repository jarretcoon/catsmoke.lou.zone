// Where Category 10 stands in the Flamingo's north corner, and where its doors are. Nothing is imported, so that rooms, checks and the phone's map can read it.
//
// The street door is a real opening in the front (heroCategory10.ts builds nothing across it but two shut leaves). A room behind it takes the leaves and
// the Flamingo's solids away through its own box (src/gameplay/insides.ts).
/** The shape of an edge as mandalayHeroKit.ts has it, written out: the game’s first file reads this one, and it must lead to no road data. */
interface Edge {
  p: [number, number];
  q: [number, number];
  /** Outward. */
  n: [number, number];
  len: number;
  /** Metres round the ring to `p`. */
  at: number;
}

export type Pt = readonly [number, number];

/** The street door, world metres: the middle of the opening on the wall's line, the way out (a unit vector), and the opening's size. Floor at the walk's height. */
export const CATEGORY10_DOOR = { x: 4.9, z: -265.31, out: [-0.612, -0.791], width: 3.4, height: 3, floor: 0 } as const;
/** The Hurricane Bar's window on the Promenade: its middle, facing north. */
export const HURRICANE_BAR = { x: 17, z: -277.6, width: 6 } as const;

// The Flamingo's outline here (OpenStreetMap way/116761428): south end of the front, the corner, the inner corner, and the corner on the Promenade
export const SOUTH: Pt = [0.65, -227.17];
export const CORNER: Pt = [0.62, -261.99];
export const INNER: Pt = [8.89, -268.4];
export const WALK: Pt = [8.89, -277.49];
/** Where the Promenade's own shop fronts begin. */
export const EAST: Pt = [34, -277.68];

const near = (a: Pt, c: Pt): boolean => Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.6;

/**
 * What the Flamingo still builds of one of its walls (district numbers, `at` = its origin): nothing where this front stands, and the north wall only
 * from the first shop on.
 */
export function besideCategory10(e: Edge, at: { x: number; z: number }): Edge | null {
  const [p, q] = [e.p, e.q].map(([x, z]): Pt => [x + at.x, z + at.z]);
  const on = (a: Pt, c: Pt): boolean => (near(p, a) && near(q, c)) || (near(p, c) && near(q, a));
  if (on(SOUTH, CORNER) || on(CORNER, INNER)) return null;
  if (Math.abs(p[1] + 277.6) < 0.3 && Math.abs(q[1] + 277.6) < 0.3 && Math.min(p[0], q[0]) < 9) {
    const cut = (v: Pt): [number, number] => [Math.max(v[0], EAST[0]) - at.x, v[1] - at.z];
    return { ...e, p: cut(p), q: cut(q), len: Math.abs(q[0] - p[0]) - (EAST[0] - WALK[0]) };
  }
  return e;
}
