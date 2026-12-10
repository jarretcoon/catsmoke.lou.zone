// What `?loader=` says (loader step 3b). Its own file with no import, so that main.ts can read the flag without pulling the core-first code into the
// first download: with the flag off, none of it is fetched or run and the load is the one it was.
// Rules for everything under src/streaming/*: plain data and pure functions, no clock, no import, erasable TypeScript only.

/** 'core' (Ready waits for the districts near the start, then the skyline; coreFirst.ts) or null (the loader of today: nothing changes). */
export function parseLoaderFlag(search: string): 'core' | null {
  const v = new URLSearchParams(search).get('loader');
  return v === 'core' ? 'core' : null;
}

/**
 * `?coreat=x,z` (check and dev builds only: main.ts ignores it in the live build): the point the core is computed around, instead of where Lou starts. It does not move
 * Lou. Today no streamed district is near the real start (the monolith is), so this is how the core path is exercised on the real S1 and S2 files.
 */
export function parseCoreAt(search: string): { x: number; z: number } | null {
  const v = new URLSearchParams(search).get('coreat');
  if (v === null) return null;
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(v);
  return m ? { x: Number(m[1]), z: Number(m[2]) } : null;
}
