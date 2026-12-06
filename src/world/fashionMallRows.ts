import type { WorldBuilder } from './builder';
import type { Kit, PeopleLists } from './interiorKit';
import { shopIsland } from './fashionMallIsland';
import { foodIsland } from './fashionMallFood';
import { eastWall } from './fashionMallEast';

/*
 * The shop groups added to the Fashion Show mall after its first sixteen tenants (north-a): the second food court's six counters on an island,
 * then the shops on the east wall and a long shop island (each from the mall's official directory, fslv.com). The mall calls this once with its
 * builder (their F spots and colliders go up with the shell) and then calls the function it returns inside its own lazy interior build, with that
 * build's kit and people lists, so every group's geometry joins the mall's meshes and costs no draw-call groups of its own (fashionShowMall.ts).
 * A new group is one file that exports such a function and one line in each list below.
 */

export type MallDressing = (k: Kit, ppl: PeopleLists) => void;

export function fashionMallRows(b: WorldBuilder): MallDressing {
  const rows: MallDressing[] = [
    shopIsland(b),
    foodIsland(b),
    eastWall(b),
  ];
  return (k, ppl) => {
    for (const row of rows) row(k, ppl);
  };
}
