import type { WorldBuilder } from './builder';
import { buildFrontageFlamingoSpring } from './frontageFlamingoSpring';
import { buildFrontageHarmonFlamingo } from './frontageHarmonFlamingo';
import { buildFrontageTropHarmon } from './frontageTropHarmon';
import { buildMidStrip } from './midStrip';
import { buildFrontageNorthB } from './frontageNorthB';
import { buildShowcaseCourt } from './showcaseCourt';
import { buildHarmonUpstairs } from './harmonUpstairs';

/*
 * The real shops and restaurants on the Strip sidewalk (build 5, map-audit section 3), area by area:
 *  1. Tropicana Ave → Harmon Ave (frontageTropHarmon.ts)
 *  2. Harmon Ave → Flamingo Rd (frontageHarmonFlamingo.ts)
 *  3. Flamingo Rd → Spring Mountain Rd (frontageFlamingoSpring.ts)
 * Each area has its own sign/window atlas (frontAtlas.ts) and builds its storefronts with the shared
 * frontage kit (frontKit.ts); the working ones open their menus from frontageCatalogs.ts.
 */
export function buildFrontageShops(b: WorldBuilder): void {
  buildFrontageTropHarmon(b);
  buildFrontageHarmonFlamingo(b);
  buildFrontageFlamingoSpring(b);
  buildMidStrip(b);
  buildFrontageNorthB(b); // Palazzo → Flamingo, east side, and the Caesars Strip side (north-b)
  buildShowcaseCourt(b); // the Showcase Mall's tenants on the Showcase block and ABC Stores' back wall (south-20)
  buildHarmonUpstairs(b); // Rainforest Cafe, Bubba Gump, Sugar Factory and Nacho Daddy: host stands under their Harmon Corner signs (south-22)
}
