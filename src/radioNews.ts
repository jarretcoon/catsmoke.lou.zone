// What the news station on a car's radio says (radio.ts): what Lou has been up to, told by people who were not there, and the rest of the day's nothing. Pure: it reads the save's own counts.
import type { GameStats } from './state';

export interface NewsDesk {
  stats: GameStats;
  /** His home, and what is parked under his name. */
  homes: number;
  cars: number;
  stars: number;
  /** Where he is now, in words. */
  place: string;
  night: boolean;
  weather: string;
  /** Their own helicopter is over him now. */
  sky: boolean;
  /** Minutes to the new year, when it is that night; otherwise null. */
  toMidnight: number | null;
}
type Counted = { [K in keyof GameStats]: GameStats[K] extends number ? K : never }[keyof GameStats];

/** One story a count: told once, the next time it has gone up. `n`: how many it is now, `more`: how many since the last story. */
const STORIES: ReadonlyArray<readonly [Counted, (n: number, more: number) => string]> = [
  ['busted', (n) => `Animal Control says it has the cat. It has said so ${n === 1 ? 'before, about other cats' : `${n} times now`}.`],
  ['wantedEscapes', () => 'Police have called off a chase. The suspect is described as brown, striped and "extremely smug".'],
  ['carsStolen', (n, more) => (more > 3 ? `${more} cars were stolen in the last few minutes. Witnesses blame one driver, and could not see him over the steering wheel.` : 'A car was taken from its owner today. "He just looked at me," she said. "So I got out."')],
  ['knockdowns', (_, more) => (more > 8 ? `${more} tourists have been knocked over. All of them are fine, and all of them are telling everyone.` : 'A tourist was knocked over by a car driven by a cat. He has asked for a photo.')],
  ['propsSmashed', () => 'The county would like its trash cans, newspaper boxes and cones back in one piece.'],
  ['lives', (n) => `Doctors at the pet hospital say the patient is stable, rude, and down to ${Math.max(1, 9 - (n % 9))} lives.`],
  ['blackjackWins', () => 'A casino has changed its rules about paws on the table.'],
  ['casinoSteals', () => 'Security on the Boulevard is looking for a pack of cigarettes, and for whoever is smoking it.'],
  ['cabFares', (n) => `A cab company says its best driver this week has ${n} fare${n === 1 ? '' : 's'}, no license and a tail.`],
  ['deliveries', () => 'DoorCat says the bite marks are "a packaging issue".'],
  ['ordersEaten', () => 'A family in the valley is still waiting for its dinner. The driver says it was cold anyway.'],
  ['filmed', (_, more) => (more > 6 ? `A video of a cat in Las Vegas has been seen ${more + 1} million times. Half of the comments say it is fake.` : 'If you have filmed a cat today, call the station. We already have two hundred, but call.')],
  ['burgersEaten', (n) => `In-N-Out has served one customer ${n} burger${n === 1 ? '' : 's'}. He did not take off his collar.`],
  ['photoOps', () => 'Visitors are paying to have their picture taken with a cat. The mayor calls it "tourism".'],
  ['cloudsCheered', () => 'The haze over the Strip this evening is not weather. It is mango.'],
  ['vapeTricks', () => 'Air traffic control reports a perfect smoke ring at four thousand feet.'],
  ['highRollerRides', () => 'The High Roller asks riders not to smoke in the cabin. It is looking at one of them.'],
  ['seatsTaken', () => 'A bench on the Boulevard has been occupied. Nobody has the heart to move him.'],
];

/** The rest of the day. */
const FILLER: readonly string[] = [
  'It is dry. It was dry yesterday. More on this story as it develops.',
  'A man who says he has a system is on his way to the cash machine.',
  'The escalator at the pedestrian bridge is out of order. It is a staircase now.',
  'A bachelor party of eleven has been found. It started as twelve.',
  'Experts say the best time to leave a casino was an hour ago.',
  'The line for the brunch buffet has reached the line for the other brunch buffet.',
  'Two Elvises have married a third. The ceremony was performed by a fourth.',
  'A resort has raised its resort fee, to pay for the sign that explains the resort fee.',
  'Somebody has left a very small shoe on the fountain wall. It has been there since Tuesday.',
  'Traffic on Interstate 15 is slow in both directions, and nobody knows why. It is never anything.',
  'A pigeon has been walking through the food court like it owns the place. It may.',
  'The desert would like its golf balls to stay on the golf course.',
  'Lost: one voice. Last heard at a pool party. Reward.',
  'Tonight\'s winning numbers were somebody else\'s.',
];

const NOW: ReadonlyArray<(d: NewsDesk) => string | null> = [
  (d) => (d.sky ? `Sky 970 is over ${d.place} right now. Our pilot can see the cat. The cat can see our pilot.` : null),
  (d) => (d.stars >= 4 ? `We are hearing sirens near ${d.place}. Stay inside. Or go out, it is a free country.` : d.stars > 0 ? `Police want a word with a driver near ${d.place}. He is hard to miss: he is a cat.` : null),
  (d) => (d.toMidnight === null ? null : d.toMidnight > 60 ? `It is New Year's Eve. The Boulevard is closed to cars, and the fireworks go up in about ${Math.round(d.toMidnight / 60)} hours.` : d.toMidnight > 1 ? `${Math.round(d.toMidnight)} minutes to midnight. Find a spot, and somebody to kiss.` : 'Happy New Year, Las Vegas!'),
  (d) => (/storm|rain/i.test(d.weather) ? 'It is raining. In Las Vegas. Slow down, all of you, nobody here has done this before.' : /wind|dust/i.test(d.weather) ? 'There is a wind advisory. Hold on to your hat, your umbrella and your toupee.' : null),
  (d) => (d.homes > 0 ? 'House prices are up. A cat was among this month\'s buyers, and he has already complained about the birds.' : null),
  (d) => (d.cars > 2 ? `One resident now has ${d.cars} cars in his name. He cannot reach the pedals of any of them.` : null),
  (d) => (d.night ? 'It is night, and the Strip can be seen from space. Space has asked us to turn it down.' : 'The sun is out. Bring water. Bring more water than that.'),
];

export class Newsroom {
  private told: Partial<Record<Counted, number>> = {};
  private last: string[] = [];

  /** Starts from here: what he did before he turned it on is old news. */
  begin(stats: GameStats): void {
    for (const [k] of STORIES) this.told[k] ??= stats[k];
  }

  /** The next thing they say. Fresh stories about Lou first; `rand` 0..1. */
  next(d: NewsDesk, rand: () => number = Math.random): string {
    this.begin(d.stats);
    const fresh = STORIES.filter(([k]) => d.stats[k] > (this.told[k] ?? 0));
    if (fresh.length) {
      const [k, say] = fresh[Math.floor(rand() * fresh.length)];
      const line = say(d.stats[k], d.stats[k] - (this.told[k] ?? 0));
      this.told[k] = d.stats[k];
      return this.keep(line);
    }
    const now = NOW.flatMap((f) => f(d) ?? []);
    const rest = [...now, ...FILLER].filter((l) => !this.last.includes(l));
    // what is going on now comes up more often than its share
    const from = now.some((l) => rest.includes(l)) && rand() < 0.4 ? now.filter((l) => rest.includes(l)) : rest;
    return this.keep(from[Math.floor(rand() * from.length)] ?? FILLER[0]);
  }

  private keep(line: string): string {
    this.last = [line, ...this.last].slice(0, 8);
    return line;
  }
}
