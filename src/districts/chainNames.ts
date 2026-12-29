// Which chain a building of the map belongs to, by the name or brand the map gives it. Plain data: scripts/chain-places.mjs finds the buildings with it, and
// chains.district.ts builds them (chainLooks.ts says how each one looks).

/** The chain's key, what the map calls it, and the biggest building (m²) that is all its own: a name on a larger one belongs to one shop of a row. */
export const CHAIN_NAMES: readonly (readonly [key: string, name: RegExp, most: number])[] = [
  ['mcdonalds', /^mcdonald.?s$/i, 900],
  ['dennys', /^denny.?s$/i, 900],
  ['ihop', /^ihop$/i, 900],
  ['carlsjr', /^carl.?s jr\.?$/i, 900],
  ['wendys', /^wendy.?s$/i, 900],
  ['jackbox', /^jack in the box$/i, 900],
  ['tacobell', /^taco bell$/i, 900],
  ['deltaco', /^del taco$/i, 900],
  ['chickfila', /^chick-fil-a$/i, 900],
  ['chipotle', /^chipotle/i, 500],
  ['panda', /^panda express$/i, 500],
  ['panera', /^panera/i, 1000],
  ['outback', /^outback/i, 900],
  ['dairyqueen', /^dairy queen$/i, 500],
  ['dunkin', /^dunkin/i, 500],
  ['dutchbros', /^dutch bros/i, 400],
  ['starbucks', /^starbucks/i, 500],
  ['subway', /^subway$/i, 500],
  ['robertos', /^roberto.?s/i, 500],
  ['dominos', /^domino.?s$/i, 500],
  ['jerseymikes', /^jersey mike/i, 400],
  ['capriottis', /^capriotti/i, 400],
  ['walgreens', /^walgreens$/i, 2000],
  ['cvs', /^cvs/i, 1600],
  ['seveneleven', /^7-eleven$/i, 600],
  ['ampm', /^(ampm|am\/pm)$/i, 500],
  ['circlek', /^circle k$/i, 500],
  ['rebel', /^rebel$/i, 500],
  ['terribles', /^terrible.?s$/i, 900],
  ['arco', /^arco$/i, 500],
  ['dollartree', /^dollar tree$/i, 1200],
];
export const chainOf = (name: string, m2: number): string | null => CHAIN_NAMES.find(([, re, most]) => re.test(name.trim()) && m2 <= most)?.[0] ?? null;
