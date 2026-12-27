// Topgolf's field in numbers: the targets, the clubs, and where a ball comes down. The field in the city (districts/heroTopgolf.district.ts) and the game
// Lou plays there (golfRange.ts) both read this, so a ball he hits at the blue target would lie on the blue target. Yards, as golf counts them:
// `out` from the bays, `across` to the right of the middle one. No pictures and no page, so the tests read it too.

export interface Target {
  readonly name: string;
  readonly color: number;
  readonly out: number;
  readonly across: number;
  readonly r: number;
  /** What a ball anywhere on it is worth; the middle of it doubles that. */
  readonly points: number;
}

export const TARGETS: readonly Target[] = [
  { name: 'red', color: 0xff3a2c, out: 25, across: -16, r: 3.2, points: 4 },
  { name: 'red', color: 0xff3a2c, out: 27, across: -1, r: 3.2, points: 4 },
  { name: 'red', color: 0xff3a2c, out: 25, across: 15, r: 3.2, points: 4 },
  { name: 'yellow', color: 0xffd21f, out: 47, across: 20, r: 7.2, points: 8 },
  { name: 'yellow', color: 0xffd21f, out: 53, across: -20, r: 6, points: 8 },
  { name: 'green', color: 0x35d15a, out: 88, across: -17, r: 7, points: 12 },
  { name: 'green', color: 0x35d15a, out: 92, across: 17, r: 7, points: 12 },
  { name: 'brown', color: 0xc98242, out: 121, across: -4, r: 7.4, points: 16 },
  { name: 'blue', color: 0x2f7dff, out: 151, across: 9, r: 7.6, points: 20 },
  { name: 'white', color: 0xf4f6ff, out: 182, across: -1, r: 8, points: 24 },
];
/** The ditch at the far end, in front of the last net: hard to reach, and worth it. */
export const TRENCH = { from: 193, to: 197, half: 14, points: 30 } as const;
/** How much of a target's radius counts as its middle. */
export const MIDDLE = 0.36;

export interface Club {
  readonly id: 'wedge' | 'iron' | 'driver';
  readonly name: string;
  /** Yards with nothing held back. */
  readonly max: number;
  /** How high the ball goes, as a share of how far. */
  readonly loft: number;
  /** How far off the line a crooked swing goes: degrees at the end of the needle's swing. */
  readonly wild: number;
}
export const CLUBS: readonly Club[] = [
  { id: 'wedge', name: 'Wedge', max: 64, loft: 0.42, wild: 34 },
  { id: 'iron', name: 'Iron', max: 134, loft: 0.27, wild: 20 },
  { id: 'driver', name: 'Driver', max: 206, loft: 0.17, wild: 14 },
];

export interface Shot {
  readonly out: number;
  readonly across: number;
  /** The top of its flight, yards. */
  readonly top: number;
  /** Seconds in the air. */
  readonly time: number;
}

/** Where a ball comes down: `aim` -1 (left) to 1, `power` 0 to 1, and `luck` -1 to 1, which no golfer is without. */
export function hit(club: Club, aim: number, power: number, luck = 0): Shot {
  const carry = club.max * (0.3 + 0.7 * Math.max(0, Math.min(1, power))) * (1 + luck * 0.015);
  const angle = (Math.max(-1, Math.min(1, aim)) * club.wild * Math.PI) / 180 + luck * 0.006;
  return { out: Math.cos(angle) * carry, across: Math.sin(angle) * carry, top: carry * club.loft, time: 1.1 + carry / 95 };
}

/** What a ball at that place is worth, and what it lies on. */
export function worth(out: number, across: number): { points: number; on: string | null; middle: boolean } {
  for (const t of TARGETS) {
    const d = Math.hypot(out - t.out, across - t.across);
    if (d <= t.r) return { points: d <= t.r * MIDDLE ? t.points * 2 : t.points, on: t.name, middle: d <= t.r * MIDDLE };
  }
  if (out >= TRENCH.from && out <= TRENCH.to && Math.abs(across) <= TRENCH.half) return { points: TRENCH.points, on: 'trench', middle: false };
  return { points: 0, on: null, middle: false };
}

/** What ten balls cost, and what a card of points wins back. */
export const FEE = 20;
export const BALLS = 10;
export const PRIZES: readonly { readonly from: number; readonly cash: number; readonly degen: number; readonly name: string }[] = [
  { from: 150, cash: 120, degen: 150, name: 'Tour Cat' },
  { from: 100, cash: 60, degen: 80, name: 'Club Champion' },
  { from: 60, cash: 25, degen: 40, name: 'Weekend Golfer' },
  { from: 30, cash: 10, degen: 15, name: 'Beginner' },
];
export const prizeFor = (points: number): (typeof PRIZES)[number] | null => PRIZES.find((p) => points >= p.from) ?? null;
