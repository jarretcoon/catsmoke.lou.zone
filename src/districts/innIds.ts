// The map's buildings that heroInns.district.ts builds by hand (townHousesPlan.ts, innsPlan.ts and the other plans below), so that nothing else draws them.
import type { Inn } from './innPlan.ts';
import { CHAIN_HOTELS } from './innsPlan.ts';
import { STRIP_PLACES } from './innsStripPlan.ts';
import { PARADISE_PLACES } from './innsParadisePlan.ts';
import { PARK_PLACES } from './innsParkPlan.ts';
import { SOUTH_HOTELS } from './innsSouthPlan.ts';
import { JUSTICE } from './justicePlan.ts';
import { SMALL_PLACES } from './smallStripPlan.ts';
import { TOWN_HOUSES } from './townHousesPlan.ts';
import { TOWN_PLACES } from './innsTownPlan.ts';

export const ALL_INNS: readonly Inn[] = [...TOWN_HOUSES, ...JUSTICE, ...CHAIN_HOTELS, ...SOUTH_HOTELS, ...STRIP_PLACES, ...SMALL_PLACES, ...PARK_PLACES, ...PARADISE_PLACES, ...TOWN_PLACES];
export const INN_IDS: readonly string[] = ALL_INNS.flatMap((m) => m.ids);
export const innId = (m: Inn): string => `inn-${m.key}`;
