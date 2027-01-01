// The vacant lots, banks and lawns between the buildings that no map has (scripts/bare-ground.mjs: data/street/bare-ground.json). Like the strips by the sidewalks (verges.ts) they lie
// under everything else a tile lays, and a little way under what they end at.
import FILE from '../../data/street/bare-ground.json' with { type: 'json' };
import type { Ring } from '../world/buildingGen.ts';
import type { Verge } from './verges.ts';

const points = (r: readonly number[]): Ring => Array.from({ length: r.length / 2 }, (_, i): [number, number] => [r[2 * i] / 10, r[2 * i + 1] / 10]);
const of = (cls: 'desert' | 'lawn', all: readonly { rings: number[][]; spots: number[] }[]): Verge[] => all.map(({ rings: [o, ...h], spots }, i) => (
  { id: `bare/${cls}-${i}`, k: 'verge', cls, tags: {}, line: [], spots: points(spots), polys: [{ o: points(o), h: h.map(points) }] }));
export const BARE_GROUND: readonly Verge[] = [...of('desert', FILE.sand), ...of('lawn', FILE.lawn)];
