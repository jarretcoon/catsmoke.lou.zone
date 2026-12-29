// The map's buildings that heroInns.district.ts builds by hand (townHousesPlan.ts, innsPlan.ts), so that nothing else draws them.
import type { Inn } from './innPlan.ts';
import { CHAIN_HOTELS } from './innsPlan.ts';
import { SOUTH_HOTELS } from './innsSouthPlan.ts';
import { JUSTICE } from './justicePlan.ts';
import { TOWN_HOUSES } from './townHousesPlan.ts';

export const ALL_INNS: readonly Inn[] = [...TOWN_HOUSES, ...JUSTICE, ...CHAIN_HOTELS, ...SOUTH_HOTELS];
export const INN_IDS: readonly string[] = ALL_INNS.flatMap((m) => m.ids);
export const innId = (m: Inn): string => `inn-${m.key}`;
