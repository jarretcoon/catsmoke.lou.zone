// The map's buildings that motelRow.district.ts builds by hand (motelRowPlan.ts), so that nothing else draws them.
import { MOTELS } from './motelRowPlan.ts';

export const MOTEL_IDS: readonly string[] = MOTELS.flatMap((m) => m.ids);
