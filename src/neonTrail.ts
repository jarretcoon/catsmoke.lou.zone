// The neon trail (src/districts/neonTrailPlan.ts has the signs): which of the fifteen old signs on the Boulevard Lou has read. No imports: goals.ts and the
// tests use it too.

/** How many there are to find (checks/unit/neontrail.test.mjs holds this and the plan equal). */
export const NEON_SIGNS = 15;
/** What somebody walking past gives him for his photo under a sign he had not been to. */
export const NEON_TIP = 5;

/** Notes that he read a sign. `fresh`: it is one he had not read before. `line`: how far along he is, for the toast. */
export function readSign(stats: { signsFound: string[] }, id: string): { fresh: boolean; line: string } {
  const fresh = !stats.signsFound.includes(id);
  if (fresh) stats.signsFound.push(id);
  const n = stats.signsFound.length;
  if (!fresh) return { fresh, line: '' };
  return { fresh, line: n >= NEON_SIGNS ? `That is all ${NEON_SIGNS} old signs.` : `Old neon signs read: ${n} of ${NEON_SIGNS}.` };
}
