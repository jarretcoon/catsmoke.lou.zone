// Keeping a district build off the world's random stream (streaming PR 2; plan section 0.2 rule 2).
//
// Every three.js object draws four numbers from Math.random for its uuid, and the game (and the PR check) pin that stream: the world
// build and the sim read it in a fixed order, so a district built in the middle of a frame would move every random number after it.
// A district's own numbers come from `ctx.rand` (rng.ts) and nothing else; this runs a build step with three.js's uuid draws sent to a
// private counter instead, so loading a district never touches the shared stream. THIS FILE IS THE ONE PLACE under src/streaming
// that names Math.random: it replaces it for the length of one call, it never reads it.
//
// The purity check (streaming.ts) passes a real entropy source instead of the counter, so a build function that DOES call Math.random
// for its layout builds a different district each time and the geometry hashes differ.
//
// Plain TypeScript, no import, erasable syntax only.

/** A generator of numbers in [0, 1) that is a counter underneath: the same on every machine, never read for layout. */
export function counterRandom(seed = 0): () => number {
  let n = seed >>> 0;
  return () => (n = (n + 0x9e3779b1) >>> 0) / 4294967296;
}

/** Runs `fn` with Math.random replaced by `source`, and puts the real one back even if `fn` throws. */
export function withRandom<T>(source: () => number, fn: () => T): T {
  const real = Math.random;
  Math.random = source;
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}
