/** When it is New Year's Eve in Las Vegas (newYearShow.ts has the show). Small on purpose: the page asks it every second. */

/** The clock on the wall in Las Vegas, wherever the player is. */
export interface VegasClock {
  y: number;
  m: number;
  d: number;
  /** Seconds since midnight. */
  s: number;
}
const FORMAT = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
export function vegasClock(ms: number): VegasClock {
  const p: Record<string, number> = {};
  for (const { type, value } of FORMAT.formatToParts(ms)) if (type !== 'literal') p[type] = Number(value);
  return { y: p.year, m: p.month, d: p.day, s: p.hour * 3600 + p.minute * 60 + p.second };
}

const HOUR = 3600;
/** The Boulevard is the people's: from 5:30 PM on the 31st until 2 AM. */
export function stripClosed(ms: number): boolean {
  const c = vegasClock(ms);
  return (c.m === 12 && c.d === 31 && c.s >= 17.5 * HOUR) || (c.m === 1 && c.d === 1 && c.s < 2 * HOUR);
}
/** Seconds since midnight struck (below 0: until it does), or null when it is not that night. */
export function sinceMidnight(ms: number): number | null {
  const c = vegasClock(ms);
  if (c.m === 12 && c.d === 31) return c.s - 24 * HOUR;
  if (c.m === 1 && c.d === 1) return c.s;
  return null;
}
/** The year that begins. */
export const newYear = (ms: number): number => {
  const c = vegasClock(ms);
  return c.m === 1 && c.d < 8 ? c.y : c.y + 1;
};

/** The tests' own build looks at the city of an ordinary day, whatever the date is when they run (on December 31st at 8 PM they found barriers in every lane). */
const BY_DATE = import.meta.env?.MODE !== 'check';
/** Is the Boulevard closed to cars in this visit? `?party=on` says so on any day, `?party=off` on none. */
export function partyStreet(search: string, ms = Date.now()): boolean {
  const asked = new URLSearchParams(search).get('party');
  return asked === 'on' || (asked !== 'off' && BY_DATE && stripClosed(ms));
}
/** The closed stretch, from Russell Road north to Sahara Avenue. */
export const CLOSED_Z: readonly [number, number] = [-2970, 3206];
