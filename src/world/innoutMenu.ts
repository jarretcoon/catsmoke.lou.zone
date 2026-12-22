// What In-N-Out sells on the real-size map: one list for the board on the wall and for the counter, so the two cannot differ.
//
// Las Vegas prices of 2026 before tax, in cents. The Double-Double and the fries are what the Las Vegas stores were reported to charge; the others are
// estimates from the usual steps between the items (a combo is the burger, the fries and a medium drink). The till adds the county's sales tax and takes whole dollars.

export interface MenuItem {
  name: string;
  /** What Lou pays, in whole dollars. */
  price: number;
  minutes: number;
  tipBoost: number;
  speedBoost: number;
  blurb: string;
  /** The price on the board, before tax. */
  cents?: number;
  /** What is on the tray (mealShape.ts). */
  meal?: Meal;
  /** Not on the board, but they make it. */
  offBoard?: true;
}

export interface Meal {
  /** How many patties; none: no burger. */
  burger?: number;
  fries?: true;
  cup?: 'soda' | 'shake' | 'water';
}

const SALES_TAX = 0.08375;
/** What the till takes for a board price: with tax, in whole dollars (only the water is free). */
export const withTax = (cents: number): number => (cents ? Math.max(1, Math.round((cents * (1 + SALES_TAX)) / 100)) : 0);
export const dollars = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

const HAMBURGER = 405;
const CHEESEBURGER = 455;
const DOUBLE = 655;
const FRIES = 270;
export const DRINKS: ReadonlyArray<readonly [size: string, cents: number]> = [
  ['SM', 225],
  ['MED', 240],
  ['LG', 260],
  ['X-LG', 280],
];
const MEDIUM = DRINKS[1][1];

const item = (name: string, cents: number, blurb: string, meal: Meal, [minutes, tipBoost, speedBoost]: readonly [number, number, number], offBoard?: true): MenuItem => ({
  name,
  cents,
  price: withTax(cents),
  blurb,
  meal,
  minutes,
  tipBoost,
  speedBoost,
  ...(offBoard ? { offBoard } : {}),
});

/** The combos, 1 to 3, as they are numbered on the board. */
export const COMBOS: readonly MenuItem[] = [
  item('#1 Double-Double, fries, drink', DOUBLE + FRIES + MEDIUM, 'The order. You know the order.', { burger: 2, fries: true, cup: 'soda' }, [3, 1.5, 1.15]),
  item('#2 Cheeseburger, fries, drink', CHEESEBURGER + FRIES + MEDIUM, 'One patty, one slice, the works.', { burger: 1, fries: true, cup: 'soda' }, [3, 1.4, 1.12]),
  item('#3 Hamburger, fries, drink', HAMBURGER + FRIES + MEDIUM, 'No cheese. Suspicious, but fine.', { burger: 1, fries: true, cup: 'soda' }, [3, 1.35, 1.12]),
];

/** The rest of the board. */
export const BOARD: readonly MenuItem[] = [
  item('Double-Double', DOUBLE, 'Double meat, double cheese.', { burger: 2 }, [2, 1.25, 1.1]),
  item('Cheeseburger', CHEESEBURGER, 'One patty, one slice.', { burger: 1 }, [2, 1.2, 1.08]),
  item('Hamburger', HAMBURGER, 'Meat, lettuce, tomato, spread.', { burger: 1 }, [2, 1.15, 1.08]),
  item('French Fries', FRIES, 'Cut in the store. Eat them now, not later.', { fries: true }, [1, 1.1, 1.05]),
  item('Shake', 335, 'Chocolate, strawberry or vanilla.', { cup: 'shake' }, [2, 1.1, 1.12]),
  item('Medium drink', MEDIUM, 'The cup with the palm trees.', { cup: 'soda' }, [1, 1.05, 1.08]),
];

/** What regulars know to ask for. */
export const OFF_BOARD: readonly MenuItem[] = [
  item('Double-Double, Animal Style', DOUBLE, 'Mustard-grilled, extra spread, grilled onions.', { burger: 2 }, [3, 1.35, 1.12], true),
  item('Fries, Animal Style', 535, 'Cheese, spread, grilled onions. Needs a fork. Lou has no fork.', { fries: true }, [2, 1.25, 1.08], true),
  item('Cheeseburger, Protein Style', CHEESEBURGER, 'Lettuce instead of a bun.', { burger: 1 }, [2, 1.2, 1.12], true),
  item('Flying Dutchman', 575, 'Two patties, two slices, nothing else. Lou respects it.', { burger: 2 }, [2, 1.2, 1.25], true),
  item('Grilled Cheese', 385, 'Everything but the meat.', { burger: 1 }, [2, 1.12, 1.05], true),
  item('3x3', 825, 'Three patties, three slices.', { burger: 3 }, [3, 1.4, 1.1], true),
  item('4x4', 1025, 'As tall as they will build it.', { burger: 4 }, [3, 1.5, 1.05], true),
  item('Neapolitan Shake', 335, 'All three flavors at once.', { cup: 'shake' }, [2, 1.15, 1.12], true),
];

/** For a cat with nothing: what the counter gives away. */
export const WATER: MenuItem = item('Cup of water', 0, 'Free. Always was.', { cup: 'water' }, [1, 1, 1.05]);

export const INNOUT_MENU: readonly MenuItem[] = [...COMBOS, ...BOARD, ...OFF_BOARD, WATER];
