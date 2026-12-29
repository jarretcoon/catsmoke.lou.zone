// Hero district chunks (streaming PR 5b; plan section 9 row 5): a hand-built district is a file `src/districts/<name>.district.ts` that vite makes a lazy
// chunk of, downloaded only when something asks for it, so the initial JavaScript does not grow with the number of districts (about 25 to 35 of them
// at 0.1 to 0.15 MB each). This is the part that does not need vite: given the importers (`import.meta.glob` makes them, heroChunks.ts), it finds a
// district file by name, imports it once, and has it register its districts.
//
// What a district file exports:
//
//     export function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> | string[];
//
// `register` loads whatever data its districts need (an `import()` of a data chunk, say) and then `registry.add`s them, so by the time the loader looks
// at them their builds are synchronous. It answers with the ids it added. It is called once per file per session, however often it is asked for.
//
// Names: the file name without `.district.ts` (`s1Boulevard.district.ts` is `s1Boulevard`). `find` takes the name in any case, or a prefix of it when
// that prefix names only one file (`s1` finds `s1Boulevard` until a second `s1...` file makes it ambiguous: then the full name is needed).
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except sibling
// modules, erasable TypeScript only.

import type { DistrictRegistry } from './registry.ts';

/** What a district file exports. */
export interface HeroModule<Ctx> {
  register(registry: DistrictRegistry<Ctx>): Promise<string[]> | string[];
}

/** The importers as `import.meta.glob` makes them: the path of each district file, and a function that imports it. */
export type HeroImporters<Ctx> = Record<string, () => Promise<HeroModule<Ctx>>>;

export interface HeroLoader {
  /** The names of the district files there are, sorted. */
  names(): string[];
  /** The one name `query` means (any case; or a prefix that names only one file), or null when it names none or several. */
  find(query: string): string | null;
  /** Imports the file and has it register its districts, once; answers with their ids (one frozen list, shared by every caller). Rejects on an unknown name or a file that cannot register; asking again after a failure tries again. */
  load(query: string): Promise<readonly string[]>;
  /** Starts downloading every file at once, registering nothing: `load` then finds them there. One that fails is left for `load` to report. */
  fetchAll(): void;
  /** The names whose districts are registered, in the order they finished. */
  loaded(): string[];
}

/** `../districts/s1Boulevard.district.ts` -> `s1Boulevard`; null when the path is not a district file. */
export function heroName(path: string): string | null {
  const m = /([^/\\]+)\.district\.[cm]?[jt]s$/.exec(path);
  return m ? m[1] : null;
}

export function createHeroLoader<Ctx>(importers: HeroImporters<Ctx>, registry: DistrictRegistry<Ctx>): HeroLoader {
  const byName = new Map<string, () => Promise<HeroModule<Ctx>>>();
  for (const [path, importer] of Object.entries(importers)) {
    const name = heroName(path);
    if (name === null) throw new Error(`heroLoader: "${path}" is not a district file (src/districts/<name>.district.ts)`);
    if (byName.has(name)) throw new Error(`heroLoader: two district files are named ${name}`);
    byName.set(name, importer);
  }
  const names = [...byName.keys()].sort();
  const lower = new Map(names.map((n) => [n.toLowerCase(), n]));
  const started = new Map<string, Promise<readonly string[]>>();
  const done: string[] = [];

  const find = (query: string): string | null => {
    const q = query.toLowerCase();
    const exact = lower.get(q);
    if (exact !== undefined) return exact;
    if (q === '') return null;
    const hits = names.filter((n) => n.toLowerCase().startsWith(q));
    return hits.length === 1 ? hits[0] : null;
  };

  return {
    names: () => [...names],
    find,
    load(query) {
      const name = find(query);
      if (name === null) return Promise.reject(new Error(`heroLoader: no district file is called "${query}" (${names.length === 0 ? 'there are none' : names.join(', ')})`));
      const have = started.get(name);
      if (have) return have;
      const importer = byName.get(name) as () => Promise<HeroModule<Ctx>>;
      const p = importer()
        .then((mod) => {
          if (!mod || typeof mod.register !== 'function') throw new Error(`heroLoader: ${name}.district.ts does not export register(registry)`);
          return mod.register(registry);
        })
        .then((ids) => {
          done.push(name);
          return Object.freeze([...ids]);
        });
      started.set(name, p);
      p.catch(() => {
        if (started.get(name) === p) started.delete(name); // a failure is not remembered: asking again tries again
      });
      return p;
    },
    fetchAll() {
      for (const importer of byName.values()) importer().catch(() => {});
    },
    loaded: () => [...done],
  };
}
