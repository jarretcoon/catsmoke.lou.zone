// The map's buildings that motelRow.district.ts builds by hand (motelRowPlan.ts), so that nothing else draws them.
import { BAY_MOTELS } from './motelBayPlan.ts';
import { MOTELS } from './motelRowPlan.ts';
import type { Motel } from './motelRowPlan.ts';
import { STRIP_MOTELS } from './motelStripPlan.ts';
import { TOWN_MOTELS } from './motelTownPlan.ts';

/** The Boulevard's, and those of Fremont Street and the rest of the town, and those a block or two off the Strip. */
export const ALL_MOTELS: readonly Motel[] = [...MOTELS, ...TOWN_MOTELS, ...STRIP_MOTELS, ...BAY_MOTELS];
export const MOTEL_IDS: readonly string[] = ALL_MOTELS.flatMap((m) => m.ids);
