/**
 * "Describe my surroundings": the game's 3D scene in words, for people who can't see it (and anyone who wants a quick
 * summary). Press Y in the game, or choose it in Settings > Keys & display (which also works on touch and a controller).
 * The text is read out by the status line it lands in (a polite live region) and is shown on screen too.
 *
 * Pure text building; main.ts gathers what is around Lou and calls this.
 */
export interface Surroundings {
  /** The zone name and time of day, e.g. "Welcome Sign Parking Lot, Mojave Day". */
  place: string;
  /** What Lou is doing right now, as a phrase ("sitting on the bench", "driving a car at 20 mph"), or '' when walking. */
  doing: string;
  /** Things within reach, each a short phrase: "ABC Stores to shop at", "a bench to sit on". */
  inReach: string[];
  /** People: tourists within about 40 feet, the nearest one's distance in feet (when there is one), and any street act. */
  tourists: number;
  nearestTouristFeet: number | null;
  act: string | null;
  /** Guards chasing Lou, and the heat meter (0 to 100) when any are. */
  chasing: number;
  heat: number;
  /** The next goal (the HUD's line), cash and cigarettes in the stash. */
  goal: string;
  cash: number;
  stash: number;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function describeSurroundings(s: Surroundings): string {
  const parts: string[] = [];
  parts.push(`You are at ${s.place}${s.doing ? `, ${s.doing}` : ''}.`);
  parts.push(s.inReach.length ? `Within reach: ${s.inReach.join('; ')}.` : 'Nothing to use within reach.');
  const people: string[] = [];
  if (s.tourists > 0) people.push(`${plural(s.tourists, 'tourist', 'tourists')} nearby${s.nearestTouristFeet !== null ? `, the closest ${s.nearestTouristFeet} feet away` : ''}`);
  if (s.act) people.push(`a street act: ${s.act}`);
  if (people.length) parts.push(`Around you: ${people.join('; ')}.`);
  parts.push(s.chasing > 0 ? `${plural(s.chasing, 'guard is', 'guards are')} chasing you. Heat ${s.heat} percent.` : 'No guards are chasing you.');
  parts.push(`You have $${s.cash.toLocaleString('en-US')} and ${plural(s.stash, 'cigarette', 'cigarettes')} in the stash.`);
  if (s.goal) parts.push(s.goal.replace(/\s+/g, ' ').trim().replace(/[.!]*$/, '.'));
  return parts.join(' ');
}
