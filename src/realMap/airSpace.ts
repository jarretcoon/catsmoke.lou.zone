// What a car that flies has to know about the air it is in: flying.ts (it finds the walls and roofs for the aircraft) fills this in on the real-size map, and
// driving.ts takes the Roadster up only when it is there.
import type { Craft, Solid } from './flyModel.ts';

export interface AirSpace {
  /** What stands round it, the drawn buildings too, read on ahead of where it is going. `lou`: he is in it, so nothing has to hold him up any more. */
  near(c: Craft, lou: boolean): readonly Solid[];
  floor(x: number, z: number, top: number): number;
  /** He, or the car he is in, stands on something up there: it is solid under him until he is down on the street again. */
  aloft(): void;
  /** Fire and smoke, `big` metres of it. */
  blast(x: number, y: number, z: number, big: number, vx: number, vz: number): void;
}
/** `want`: he is in a car that flies, so flying.ts (which is only fetched when it is needed) is to come. */
export const sky: { space: AirSpace | null; want: boolean } = { space: null, want: false };
