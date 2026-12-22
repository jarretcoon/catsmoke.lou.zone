// Where the old map's builders say things into a list that belongs to the whole game (what looks usable, the stools, the walk-in boxes), and are being run at a
// new place (src/gameplay/placed.ts), the list has to hold the new place. `placed.ts` sets the frame while such a builder or one of its updaters runs; the
// lists ask for it here. With no frame set (the old map, always) the numbers go in as they are.
// Pure: no import, erasable TypeScript only (node reads it in the unit tests).

export interface MovedFrame {
  /** What the entries are filed under, so that they all leave together (`drop...(owner)`). */
  readonly owner: object;
  /** Old map metres to where the thing stands now. */
  at(x: number, z: number): [x: number, z: number];
  /** Added to a height, and to a turn about the vertical. */
  readonly y: number;
  readonly yaw: number;
}

/** The same owner, for something that already has its new numbers. */
export const placedFrame = (owner: object): MovedFrame => ({ owner, at: (x, z) => [x, z], y: 0, yaw: 0 });

let current: MovedFrame | null = null;

export const movedFrame = (): MovedFrame | null => current;

/** Runs `fn` with `f` as the frame, and puts back the one before it. */
export function withMovedFrame<T>(f: MovedFrame | null, fn: () => T): T {
  const before = current;
  current = f;
  try {
    return fn();
  } finally {
    current = before;
  }
}
