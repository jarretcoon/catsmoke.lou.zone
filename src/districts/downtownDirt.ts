// The bare ground downtown that the map has nothing drawn on: the rail yard, the banks of the freeways, the empty lots between the houses. The outlines are
// where the US Geological Survey's public aerial photographs show sand and the map shows neither a building, a car park, a park nor a street (worked out in
// 4 m squares, so they are only that sharp). World metres, outer ring first, then holes. Without them it was all the paving under the whole of downtown.
import RINGS from '../../data/street/downtown-dirt.json' with { type: 'json' };
import type { Area } from '../world/buildingGen.ts';

type Ring = [number, number][];
export const DOWNTOWN_DIRT: readonly Area[] = (RINGS as unknown as Ring[][]).map(([o, ...h], i) => ({ id: `added/dirt-${i}`, k: 'dirt', cls: 'bare', tags: {}, polys: [{ o, h }] }));
