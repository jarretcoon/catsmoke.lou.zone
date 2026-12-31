// Where a car gets washed and where it gets fixed, of the blocks that are loaded (world metres). The valley's blocks put theirs here (metro/carCare.ts); the game drives through
// (carCareGame.ts).

export interface WashSpot {
  id: string;
  name: string;
  /** The middle of the tunnel, the way a car goes through it (0 is south), half its length, half its width. */
  x: number;
  z: number;
  yaw: number;
  half: number;
  wide: number;
  /** The standing brushes, along the tunnel and across it, and how far they reach. */
  brushes: readonly (readonly [along: number, across: number, r: number])[];
  /** Somebody is in it: brushes, foam and water go. */
  on: boolean;
}

export interface FixSpot {
  id: string;
  name: string;
  /** The middle of the open bay, and the way a car stands in it. */
  x: number;
  z: number;
  yaw: number;
  r: number;
  /** After dark it buys cars and does not ask whose they are. */
  buys?: boolean;
}

export const washes = new Set<readonly WashSpot[]>();
export const fixers = new Set<readonly FixSpot[]>();

/** A row of gas pumps: its middle, the way it runs (a unit vector), half its length. A car fills up on either side of it. */
export interface PumpRow {
  name: string;
  x: number;
  z: number;
  dx: number;
  dz: number;
  half: number;
}
export const pumpRows = new Set<readonly PumpRow[]>();

/** A place in a tunnel's own numbers: how far along it, how far to the side. */
export function inTunnel(s: { x: number; z: number; yaw: number }, x: number, z: number): [along: number, across: number] {
  const [dx, dz, si, co] = [x - s.x, z - s.z, Math.sin(s.yaw), Math.cos(s.yaw)];
  return [dx * si + dz * co, dx * co - dz * si];
}
