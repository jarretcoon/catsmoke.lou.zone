// Seeded random numbers for district builds (streaming PR 2; plan section 0.2 rule 2).
//
// A district is a pure function of (id, data version, seed): no Math.random and no clock, so two clients, two runs and the
// sampled-tile check (which builds a tile twice and compares the geometry) all get the same district. A build function draws its random
// numbers from `ctx.rand`, which is `districtRng(id, version, seed)`. The numbers are the same on every machine: the hash and the
// generator use only integer arithmetic (`Math.imul` and shifts).
//
// Rules for everything under src/streaming/*: plain data and pure functions, no Math.random, no clock, no import, erasable TypeScript only.

/** A 32-bit number for a string (FNV-1a), the same on every machine. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The generator (mulberry32): numbers in [0, 1) from a 32-bit seed. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The seed of one district build: the same (id, version, seed) always gives the same number. */
export function districtSeed(id: string, version: number, seed: number): number {
  return hashString(`${id}|${version}|${seed}`);
}

/** The random numbers a district's build function draws from. */
export function districtRng(id: string, version: number, seed: number): () => number {
  return makeRng(districtSeed(id, version, seed));
}
