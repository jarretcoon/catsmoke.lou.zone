import type { WorldBuilder } from './builder';
import { buildMidStripBack } from './midStripBack';
import { buildMidStripBellagio } from './midStripBellagio';
import { buildMidStripCosmo } from './midStripCosmo';
import { buildMidStripDirectories } from './midStripDirectories';
import { buildMidStripPH } from './midStripPH';
import { buildMidStripService } from './midStripService';
import { buildMidStripPHFlank } from './midStripPHFlank';

/*
 * The middle of the Strip, Flamingo → Tropicana: the shops and restaurants a visitor expects, built as
 * fronts on the walls that were blank (midStripFront.ts is the shopfront engine, midStripCatalogs.ts the
 * menus). One block per file; this is the only line frontageShops.ts needs.
 */
export function buildMidStrip(b: WorldBuilder): void {
  buildMidStripPH(b);
  buildMidStripBellagio(b);
  buildMidStripCosmo(b);
  buildMidStripDirectories(b);
  buildMidStripBack(b);
  buildMidStripService(b);
  buildMidStripPHFlank(b);
}
