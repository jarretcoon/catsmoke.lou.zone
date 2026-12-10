// What `?farring=` says (streaming PR 10). Its own file with no import, so that main.ts can read the flag without pulling the far ring's cell
// selection (and the pack format it reads) into the first download: with the flag off, none of the ring's code is fetched or run.
// Rules for everything under src/streaming/*: plain data and pure functions, no clock, no import, erasable TypeScript only.

/** 'ghost' (the seeded stand-in skyline, src/streaming/farRing.ts) or null (no far ring: nothing loads, nothing runs, nothing changes). */
export function parseFarRingFlag(search: string): 'ghost' | null {
  const v = new URLSearchParams(search).get('farring');
  return v === 'ghost' ? 'ghost' : null;
}
