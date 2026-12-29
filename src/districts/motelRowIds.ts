// The map's buildings that motelRow.district.ts builds by hand (motelRowPlan.ts), so that nothing else draws them.
import { MOTELS } from './motelRowPlan.ts';
import type { Motel } from './motelRowPlan.ts';
import { TOWN_MOTELS } from './motelTownPlan.ts';

/** The Boulevard's, and those of Fremont Street and the rest of the town. */
export const ALL_MOTELS: readonly Motel[] = [...MOTELS, ...TOWN_MOTELS];
export const MOTEL_IDS: readonly string[] = ALL_MOTELS.flatMap((m) => m.ids);
