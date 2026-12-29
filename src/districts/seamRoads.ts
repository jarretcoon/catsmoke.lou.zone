// Where the hand-built map meets the valley round it (src/metro/). Both read the same streets along the border, so that lanes, curbs, heights and cars run on over it:
// data/street/seam.json holds those within reach of a hand-built tile that the hand-built map's own downloads do not have (scripts/metro-map.mjs writes it).
import type { Chunk } from '../world/roadGen.ts';

const FILE = import.meta.glob('../../data/street/seam.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
export const seamRoads = (): Promise<Chunk> => Object.values(FILE)[0]();
