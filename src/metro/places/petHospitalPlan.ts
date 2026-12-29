// Where the Paradise Pet Hospital stands. Everything else about it is in realMap/vetFacts.ts, which the first page reads too.
import { VET_AT } from '../../realMap/vetFacts.ts';

export const PET_HOSPITAL = { origin: { x: VET_AT[0], z: VET_AT[1] } } as const;
