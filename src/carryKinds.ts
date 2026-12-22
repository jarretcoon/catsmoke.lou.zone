/**
 * Which little thing Lou holds up for a moment after he buys something he would use (carryProps.ts): a drink, a snack, a shot of milk, a
 * lighter. The pick is by the item's name, so a new menu line gets the right prop with no list to keep; anything he wears, keeps, plays with
 * or cannot hold up (a shirt, a mug on a souvenir shelf, a candy "martini") gets none.
 */
export type CarryKind = 'beerCan' | 'pint' | 'waterBottle' | 'sodaCan' | 'energyCan' | 'coffeeCup' | 'cocktail' | 'chipBag' | 'shotGlass' | 'lighter';

export const CARRY_KINDS: CarryKind[] = ['beerCan', 'pint', 'waterBottle', 'sodaCan', 'energyCan', 'coffeeCup', 'cocktail', 'chipBag', 'shotGlass', 'lighter'];

export interface CarryItem {
  id: string;
  name: string;
}

/** Things whose name sounds like a drink or a snack but are candy, keepsakes, empty cups or games. They get nothing. */
const NOT = /\b(candy|gumm(y|ies)|sour belts|goblet|fish|keychains?|magnets?|mugs?|tumblers?|souvenir|novelty|empty|replica|posters?|pong|chocolates?|refill)\b/i;

/** First match wins, so the specific ones come first ("Yard Daiquiri" is a cocktail, "Half-Yard of Beer" a pint). */
const RULES: Array<[CarryKind, RegExp]> = [
  ['shotGlass', /\bshot glass(es)?\b/i],
  ['lighter', /\blighters?\b/i],
  ['energyCan', /\benergy drinks?\b|\bred bull\b|\bmonster\b|\brockstar\b/i],
  ['coffeeCup', /\b(coffee|latte|cappuccino|espresso|cold brew|americano|mocha|macchiato|frappuccino|puppuccino)\b/i],
  ['waterBottle', /\bwater\b|\bbottled\b/i],
  ['beerCan', /\b24 ?oz\b|\btallboy\b|\bcraft can\b|\bcan flight\b|\b(beer|lager|ipa)\b.*\bcans?\b/i],
  ['cocktail', /\b(cocktail|margarita|daiquiri|hurricane|mojito|martini|mai tai|pina colada|sangria|spritz|old fashioned|negroni|bloody mary|paloma|punch)\b/i],
  ['pint', /\b(beer|ipa|lager|ale|stout|pilsner|pitcher|yard|stein|pint|draft)\b/i],
  ['sodaCan', /\b(soda|cola|coke|pepsi|sprite|lemonade|polar pop|slushie?|icee)\b/i],
  ['chipBag', /\b(chips|jerky|nuts|crackers?|trail mix|cheetos|doritos|pretzels?|peanuts?|snacks?)\b/i],
];

/** The held prop for a bought item, or null when it is something he wears, keeps or does not hold up. */
export function carryKindFor(item: CarryItem): CarryKind | null {
  if (NOT.test(item.name)) return null;
  for (const [kind, re] of RULES) if (re.test(item.name)) return kind;
  return null;
}
