// Which districts the check builds (streaming PR 2; REBUILD-PLAN item 6, plan section 0.2 rule 2).
//
// The sampled-tile check builds a handful of districts, twice each, and compares the geometry (see districtBuilder.ts `geometryHash`): the
// golden set every time, the districts whose data changed in this PR, and a seeded sample of the rest. A nightly run uses a different
// seed and sweeps more; it does not block a merge. With no tiles registered, only this sampler and the harness exist.
//
// The pick is a pure function of (the ids, how many, the seed): the same inputs name the same districts on every machine.
//
// Rules for everything under src/streaming/*: plain data and pure functions, no Math.random, no clock, erasable TypeScript only.

import { hashString, makeRng } from './rng.ts';

/**
 * The ids to check: every golden id that exists, every changed id that exists, then up to `count` more drawn from the rest by `seed`.
 * Returned sorted, with no duplicates. `count` is how many of the REST to draw (0 draws none).
 */
export function sampleDistricts(ids: ReadonlyArray<string>, opts: { count: number; seed: string; golden?: ReadonlyArray<string>; changed?: ReadonlyArray<string> }): string[] {
  const all = [...new Set(ids)].sort();
  const have = new Set(all);
  const picked = new Set<string>();
  for (const id of opts.golden ?? []) if (have.has(id)) picked.add(id);
  for (const id of opts.changed ?? []) if (have.has(id)) picked.add(id);
  const rest = all.filter((id) => !picked.has(id));
  const rnd = makeRng(hashString(`sample|${opts.seed}`));
  const want = Math.max(0, Math.min(Math.floor(opts.count), rest.length));
  for (let i = 0; i < want; i++) {
    const j = i + Math.floor(rnd() * (rest.length - i)); // a partial Fisher-Yates shuffle: the first `want` slots are the sample
    const t = rest[i];
    rest[i] = rest[j];
    rest[j] = t;
    picked.add(rest[i]);
  }
  return [...picked].sort();
}
