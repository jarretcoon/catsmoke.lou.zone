import type { WorldBuilder } from './builder';
import { buildCaesarsRoofs } from './caesarsRoofs';
import { buildCaesarsTowers } from './caesarsTowers';
import { buildEastBackForum } from './eastBackForum';
import { buildFrontageCaesars } from './frontageCaesars';
import { buildFrontageCasinoRoyaleHarrahs } from './frontageCasinoRoyaleHarrahs';
import { buildFrontageFlamingoEast } from './frontageFlamingoEast';
import { buildFrontageLinq } from './frontageLinq';
import { buildFrontagePalazzoVenetian } from './frontagePalazzoVenetian';

/*
 * The middle-north frontage (north-b): the Palazzo and Venetian, the Casino Royale block and Harrah's,
 * the LINQ's Strip row, the Caesars Strip side and the Flamingo's north frontage. One file per area.
 */
export function buildFrontageNorthB(b: WorldBuilder): void {
  buildFrontagePalazzoVenetian(b);
  buildFrontageCasinoRoyaleHarrahs(b);
  buildFrontageLinq(b);
  buildFrontageFlamingoEast(b);
  buildFrontageCaesars(b);
  buildCaesarsTowers(b);
  buildCaesarsRoofs(b);
  buildEastBackForum(b); // Caesars Forum conference hall behind the LINQ garage (slice 6)
}
