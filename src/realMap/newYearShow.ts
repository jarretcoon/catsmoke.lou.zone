/**
 * New Year's Eve on the Strip, "America's Party": when it is, and what goes up. After the real one of 2026 ("Lucky Sevens", Fireworks by Grucci): eight minutes from midnight, from nine
 * rooftops at once, south to north MGM Grand, ARIA, Planet Hollywood, Caesars Palace, Treasure Island, The Venetian, Resorts World, Fontainebleau and The STRAT, in blue and silver, with the
 * three shapes that were new that year (the Bowtie Ring, the Saturate Ring, the Double Ring), and a finale in every colour. Downtown the Plaza sends up its own. The Boulevard is closed to cars from
 * Russell Road to Sahara Avenue from the early evening until about two.
 * Nothing here draws (world/fireworks.ts does) or knows about the page, so the tests run it.
 */

export interface Site {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
}
/** The roofs, south to north; the Plaza downtown is the last. */
export const SITES: readonly Site[] = [
  { id: 'mgm', name: 'MGM Grand', x: 300, y: 90, z: 1322 },
  { id: 'aria', name: 'ARIA', x: -353, y: 183, z: 843 },
  { id: 'planet', name: 'Planet Hollywood', x: 330, y: 134, z: 560 },
  { id: 'caesars', name: 'Caesars Palace', x: -383, y: 125, z: -204 },
  { id: 'ti', name: 'Treasure Island', x: 75, y: 113, z: -1086 },
  { id: 'venetian', name: 'The Venetian', x: 378, y: 146, z: -689 },
  { id: 'resorts', name: 'Resorts World', x: 573, y: 214, z: -2182 },
  { id: 'fontainebleau', name: 'Fontainebleau', x: 1167, y: 230, z: -2559 },
  { id: 'strat', name: 'The STRAT', x: 1545, y: 266, z: -3607 },
  { id: 'plaza', name: 'Plaza', x: 2224, y: 78, z: -6325 },
];

/**
 * Where to look from here to see the most of it: `x`, `z` the direction (length 1), `up` how far over the horizon (radians, never so far that he himself drops out of the picture). From most of the Boulevard every roof is off to
 * one side of whatever he happens to be looking at, but several stand behind one another up or down the street. `half`: half the width of the picture (radians). Null when all
 * of it is too far off to turn for.
 */
export function bestView(x: number, y: number, z: number, half = 0.75): { x: number; z: number; up: number } | null {
  const seen = SITES.map((s) => {
    const d = Math.hypot(s.x - x, s.z - z);
    return { a: Math.atan2(s.x - x, z - s.z), up: Math.atan2(s.y + 135 - y, d), size: Math.min(0.35, 95 / Math.max(d, 1)) };
  }).filter((s) => s.size > 0.02);
  let best: { a: number; up: number; sum: number } | null = null;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    let [sum, up] = [0, 0];
    for (const s of seen) {
      const off = Math.abs(Math.atan2(Math.sin(s.a - a), Math.cos(s.a - a)));
      const w = s.size * Math.min(1, Math.max(0, (half - off) / (half * 0.4)));
      sum += w;
      up += w * s.up;
    }
    if (sum > 0 && (!best || sum > best.sum)) best = { a, up: up / sum, sum };
  }
  return best && { x: Math.sin(best.a), z: -Math.cos(best.a), up: Math.min(0.42, best.up) };
}

/** How a shell's stars fly: the rows of the shape table in world/fireworks.ts. */
export const SHAPES = ['comet', 'peony', 'chrysanthemum', 'willow', 'ring', 'doubleRing', 'saturateRing', 'bowtieRing', 'palm', 'salute', 'seven', 'cat', 'heart'] as const;
export type Shape = (typeof SHAPES)[number];
export const COLORS = { silver: 0, blue: 1, ice: 2, gold: 3, red: 4, green: 5, violet: 6, pink: 7, orange: 8, white: 9 } as const;
export type ColorName = keyof typeof COLORS;

export interface Shell {
  /** Seconds into the show at which it leaves the roof. */
  t: number;
  site: number;
  shape: Shape;
  a: ColorName;
  b: ColorName;
  /** Metres over the roof at which it opens, and how far beside it. */
  up: number;
  dx: number;
  dz: number;
  /** How wide it opens (the radius), metres, and for how long it burns. */
  r: number;
  life: number;
  /** Its stars blink. */
  strobe: boolean;
}
/** Seconds from the roof to where it opens. */
export const riseTime = (up: number): number => 0.9 + up / 110;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BLUES: readonly ColorName[] = ['blue', 'silver', 'ice', 'white'];
const ALL: readonly ColorName[] = ['red', 'gold', 'green', 'violet', 'pink', 'orange', 'blue', 'silver'];

type Say = (t: number, site: number, shape: Shape, a: ColorName, b: ColorName, o?: Partial<Pick<Shell, 'up' | 'r' | 'life' | 'strobe' | 'dx' | 'dz'>>) => void;
interface Part {
  secs: number;
  play(at: number, secs: number, say: Say, R: () => number): void;
}
const EVERY = SITES.map((_, i) => i);
const pick = <T>(R: () => number, l: readonly T[]): T => l[Math.floor(R() * l.length) % l.length];

/** All together, one beat after the other. */
const together = (gap: number, shapes: readonly Shape[], colors: readonly ColorName[], extra: { up?: number; r?: number; strobe?: boolean } = {}): Part['play'] => (at, secs, say, R) => {
  for (let t = 0, k = 0; t < secs - 1; t += gap, k++) {
    const a = colors[k % colors.length], b = colors[(k + 1) % colors.length], s = shapes[k % shapes.length];
    for (const i of EVERY) say(at + t, i, s, a, b, { ...(extra.up ? { up: extra.up + (k % 3) * 22 } : {}), ...(extra.r ? { r: extra.r } : {}), strobe: extra.strobe });
    // a smaller one on either side a moment later, and a fan of comets under them
    for (const i of EVERY) for (const side of [-1, 1]) say(at + t + 0.35, i, shapes[(k + 1) % shapes.length], b, a, { up: 92 + (k % 2) * 26, r: 50, dx: side * 118, life: 2.4 });
    if (k % 2 === 0) for (const i of EVERY) for (const dx of [-88, -44, 0, 44, 88]) say(at + t + 0.7 + Math.abs(dx) * 0.003, i, 'comet', a, b, { up: 74 - Math.abs(dx) * 0.2, dx: dx * 1.4 });
    if (k % 2) for (const i of EVERY) say(at + t + gap / 2, i, 'comet', b, a, { up: 60 + R() * 30, dx: (R() - 0.5) * 60 });
  }
};
/** It runs up the Strip from the south and back again. */
const chase = (gap: number, step: number, shapes: readonly Shape[], colors: readonly ColorName[]): Part['play'] => (at, secs, say, R) => {
  for (let t = 0, k = 0; t < secs - step * EVERY.length; t += gap, k++) for (const i of EVERY) say(at + t + step * (k % 2 ? EVERY.length - 1 - i : i), i, shapes[k % shapes.length], colors[(k + i) % colors.length], pick(R, colors));
};
/** Every roof for itself. */
const free = (often: number, shapes: readonly Shape[], colors: readonly ColorName[], strobe = 0): Part['play'] => (at, secs, say, R) => {
  const rate = often * 1.55;
  for (const i of EVERY) for (let t = R() * 1.5; t < secs; t += (0.55 + R() * 0.9) / rate) say(at + t, i, pick(R, shapes), pick(R, colors), pick(R, colors), { strobe: R() < strobe });
};

const OPENING: Part = { secs: 30, play: together(3.2, ['peony', 'chrysanthemum'], ['silver', 'blue'], { up: 120, r: 95 }) };
const RINGS: Part = { secs: 42, play: together(3.4, ['ring', 'doubleRing', 'saturateRing', 'bowtieRing'], ['blue', 'silver', 'ice'], { up: 135, r: 82 }) };
const SEVENS: Part = { secs: 32, play: (at, secs, say, R) => {
  // three sevens side by side, as on the reels
  for (let t = 0, k = 0; t < secs - 4; t += 5.2, k++) for (const i of EVERY) for (const [n, dx] of [[0, -95], [1, 0], [2, 95]] as const) say(at + t + n * 0.55, i, 'seven', k % 2 ? 'gold' : 'red', 'silver', { up: 130, r: 52, dx, life: 3.6 });
  free(0.35, ['palm'], ['gold', 'silver'])(at, secs, say, R);
} };
const FINALE: Part = { secs: 48, play: (at, secs, say, R) => {
  free(1.5, ['peony', 'chrysanthemum', 'palm', 'doubleRing', 'saturateRing'], ALL, 0.35)(at, secs - 6, say, R);
  for (const i of EVERY) for (let t = secs * 0.35; t < secs - 1; t += 0.45 + R() * 0.35) say(at + t, i, 'salute', 'white', 'silver', { up: 90 + R() * 110, dx: (R() - 0.5) * 150, r: 34, life: 0.9 });
  for (const i of EVERY) for (const dx of [-70, 0, 70]) say(at + secs - 5, i, 'willow', 'gold', 'silver', { up: 170, r: 120, dx, life: 6.5 });
} };
/** Lou's: a cat's head and hearts, once. */
const LOU: Part = { secs: 16, play: (at, secs, say) => {
  for (let k = 0; k < 2; k++) for (const i of EVERY) say(at + k * 6, i, 'cat', k ? 'silver' : 'orange', 'white', { up: 140, r: 66, life: 4.2 });
  for (let t = 3; t < secs - 3; t += 3) for (const i of EVERY) for (const dx of [-80, 80]) say(at + t, i, 'heart', 'red', 'pink', { up: 95, r: 34, dx, life: 3 });
} };

const FULL: readonly Part[] = [
  OPENING,
  { secs: 40, play: chase(3.6, 0.32, ['peony', 'palm'], BLUES) },
  RINGS,
  { secs: 46, play: free(0.8, ['willow', 'chrysanthemum'], ['silver', 'gold', 'ice']) },
  SEVENS,
  { secs: 44, play: free(1.1, ['peony', 'saturateRing'], BLUES, 0.8) },
  { secs: 38, play: chase(2.6, 0.2, ['chrysanthemum', 'doubleRing', 'palm'], ['violet', 'blue', 'pink', 'silver']) },
  LOU,
  { secs: 48, play: free(1, ['palm', 'willow', 'ring'], ['gold', 'orange', 'silver']) },
  { secs: 40, play: together(2.6, ['bowtieRing', 'peony', 'saturateRing'], ['ice', 'blue', 'silver', 'violet'], { up: 130, r: 84, strobe: true }) },
  { secs: 56, play: free(1.25, ['peony', 'chrysanthemum', 'doubleRing', 'heart'], ALL, 0.3) },
  FINALE,
];
/** What he can send up himself any night of the year. */
const SHORT: readonly Part[] = [{ ...OPENING, secs: 16 }, { ...RINGS, secs: 24 }, { ...SEVENS, secs: 16 }, LOU, { ...FINALE, secs: 34 }];

export interface Show {
  secs: number;
  shells: readonly Shell[];
}
const DEFAULTS: Readonly<Record<Shape, { up: number; r: number; life: number }>> = {
  comet: { up: 80, r: 4, life: 0 }, peony: { up: 140, r: 82, life: 2.7 }, chrysanthemum: { up: 150, r: 92, life: 3.4 }, willow: { up: 165, r: 96, life: 5.6 }, ring: { up: 140, r: 76, life: 2.8 },
  doubleRing: { up: 145, r: 82, life: 3 }, saturateRing: { up: 145, r: 80, life: 3 }, bowtieRing: { up: 145, r: 84, life: 3.2 }, palm: { up: 130, r: 88, life: 3.6 }, salute: { up: 130, r: 30, life: 0.8 },
  seven: { up: 130, r: 52, life: 3.6 }, cat: { up: 140, r: 66, life: 4.2 }, heart: { up: 110, r: 40, life: 3 },
};

/** Everything opens this much wider than its number says. */
const BIG = 1.28;
function make(parts: readonly Part[], seed: number): Show {
  const R = rng(seed), shells: Shell[] = [];
  let at = 0;
  for (const p of parts) {
    p.play(at, p.secs, (t, site, shape, a, b, o = {}) => {
      const d = DEFAULTS[shape];
      shells.push({ t, site, shape, a, b, up: (o.up ?? d.up) * (0.92 + R() * 0.18), dx: (o.dx ?? 0) + (R() - 0.5) * 46, dz: (o.dz ?? 0) + (R() - 0.5) * 46, r: BIG * (o.r ?? d.r * (0.88 + R() * 0.24)), life: o.life ?? d.life, strobe: o.strobe ?? false });
    }, R);
    at += p.secs;
  }
  return { secs: at, shells: shells.sort((p, q) => p.t - q.t) };
}
export const fullShow = (year: number): Show => make(FULL, year * 7777);
export const shortShow = (seed: number): Show => make(SHORT, seed);
