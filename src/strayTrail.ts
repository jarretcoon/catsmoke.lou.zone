// The other cats in town (src/gameplay/straysPlan.ts has them): which of them Lou has met. No imports: goals.ts and the checks use it too.

/** How many there are to meet (checks/unit/strays.test.mjs holds this and the plan equal). */
export const STRAY_CATS = 12;

/** Notes that he met a cat. `fresh`: for the first time. `n`: how many he knows now. */
export function meetStray(stats: { straysMet: string[] }, id: string): { fresh: boolean; n: number } {
  const fresh = !stats.straysMet.includes(id);
  if (fresh) stats.straysMet.push(id);
  return { fresh, n: stats.straysMet.length };
}
