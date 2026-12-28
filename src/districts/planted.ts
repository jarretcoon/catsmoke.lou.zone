// The planted ground round the city's apartment houses, between their drives, their pools and their car parks, and its trees: the map has none of it.
// Worked out by scripts/grounds.mjs; laid with the map's own lawns by whichever district lays the ground there.
import type { Area } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import GROUNDS from '../../data/street/grounds.json' with { type: 'json' };

type Ring = [number, number][];
export const PLANTED: readonly Area[] = (GROUNDS.lawns as unknown as [string, Ring, Ring[]][]).map(([name, o, h]) => ({ id: `added/${name}`, k: 'grass', cls: 'grass', tags: {}, polys: [{ o, h }] }));
/** Every third one a palm. */
const TREES = (GROUNDS.trees as unknown as [number, number][]).map(([x, z], i): [number, number, number, number] => [x, z, i % 3 ? 0 : 1, 0]);

export const plantedChunk = (): AreaChunk => ({ areas: [...PLANTED], trees: TREES.map((t) => [...t]) });
