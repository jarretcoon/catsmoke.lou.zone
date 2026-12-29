// A Metro car at the side of the road with a radar gun: how fast is too fast, and what it costs. Numbers only.
export const MPH = 2.23694;
/** Miles an hour over the limit that nobody looks away from. */
const LEEWAY = 11;
/** The sign at the side of a road whose cars do `v` metres a second. */
export const limitOf = (v: number): number => Math.max(25, Math.round((v * MPH) / 5) * 5);
export const tooFast = (v: number, road: number): boolean => v * MPH > limitOf(road) + LEEWAY;
/** The fine in dollars. */
export const fineFor = (mph: number, limit: number): number => Math.min(1000, 205 + 10 * Math.max(0, Math.round(mph - limit - 10)));
