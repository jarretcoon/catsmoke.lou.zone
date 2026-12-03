import type { WorldBuilder } from './builder';
import { buildAriaWalkIn } from './ariaInterior';
import { buildEncoreWalkIn } from './encoreInterior';
import { buildFontainebleauWalkIn } from './fontainebleauInterior';
import { buildForumAtlantis } from './forumAtlantis';
import { buildHarrahsWalkIn } from './harrahsInterior';
import { buildConservatoryWalkIn } from './bellagioConservatory';
import { buildGalleryWalkIn } from './bellagioGallery';
import { buildLinqWalkIn } from './linqInterior';
import { buildMandalayWalkIn } from './mandalayInterior';
import { buildPalazzoWalkIn } from './palazzoInterior';
import { buildParkMgmWalkIn } from './parkMgmInterior';
import { buildPlanetHollywoodWalkIn } from './planetHollywoodInterior';
import { buildResortsWorldWalkIn } from './resortsWorldInterior';
import { buildSharkReefWalkIn } from './sharkReefInterior';
import { buildMMsWorldWalkIn } from './mmsWorldInterior';
import { buildGardenArena } from './mgmArena';
import { buildTIWalkIn } from './tiInterior';
import { buildWynnWalkIn } from './wynnInterior';

/** Build 5 walk-in casinos, batch 1 (each in its own module; dressing is built lazily near Lou). */
export function buildWalkIns(b: WorldBuilder): void {
  buildWynnWalkIn(b);
  buildEncoreWalkIn(b);
  buildHarrahsWalkIn(b);
  buildPalazzoWalkIn(b);
  buildTIWalkIn(b);
  buildMandalayWalkIn(b);
  buildFontainebleauWalkIn(b);
  buildResortsWorldWalkIn(b);
  buildPlanetHollywoodWalkIn(b);
  buildAriaWalkIn(b);
  buildParkMgmWalkIn(b);
  buildLinqWalkIn(b);
  buildConservatoryWalkIn(b);
  buildGalleryWalkIn(b);
  buildForumAtlantis(b);
  buildSharkReefWalkIn(b);
  buildMMsWorldWalkIn(b);
  buildGardenArena(b);
}
