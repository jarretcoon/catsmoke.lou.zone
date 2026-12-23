// The word on the [F] button and key hint, by what F does where Lou is. The spot says it (a shop, a bar, a game), not the words of the prompt: "M&M'S
// World: cups from the Wall of Chocolate" has no "shop" in it and was called Gamble.
import type { ShopSpot } from './world/builder.ts';

export interface Use {
  label: string;
  icon: string;
}

const SHOP: Use = { label: 'Shop', icon: '🛍️' };
const EAT: Use = { label: 'Eat', icon: '🍔' };
const DRINK: Use = { label: 'Drink', icon: '🍹' };
const GAMBLE: Use = { label: 'Gamble', icon: '🎰' };

/** Said of a place that sells food: its name or its what-they-sell line. */
const FOOD =
  /\b(food|burgers?|pizzas?|slices?|tacos?|burritos?|ramen|noodles|sushi|dumplings|steaks?|ribeye|steakhouse|wings|fries|pancakes|breakfast|brunch|buffet|kitchen|diner|grill|deli|sandwich(es)?|pretzels?|hot dogs?|donuts?|bakery|pastr(y|ies)|cafe|café|coffee|espresso|gelato|ice cream|crepes?|dinner|lunch|bbq|chicken|lobster|oysters?|pasta|restaurant)\b/i;

/** `shop` or `game`: what pickInteract found in reach. */
export function useOf(shop: Pick<ShopSpot, 'kind' | 'label' | 'hint' | 'gaming'> | null, game: unknown): Use | null {
  if (!shop) return game ? GAMBLE : null;
  if (shop.gaming) return GAMBLE;
  if (shop.kind === 'vip-host') return { label: 'VIP', icon: '🥂' };
  if (shop.kind === 'bar') return DRINK;
  if (shop.kind === 'bowling') return { label: 'Bowl', icon: '🎳' };
  return shop.kind === 'store' && FOOD.test(`${shop.label} ${shop.hint ?? ''}`) ? EAT : SHOP;
}

/** The same for a prompt that no spot gives (a mission, a burger place, a yard drink). */
export function useOfPrompt(p: string): Use {
  if (/VIP Host/.test(p)) return { label: 'VIP', icon: '🥂' };
  if (/mission/i.test(p)) return { label: 'Mission', icon: '⭐' };
  if (/yard drink/i.test(p)) return DRINK;
  if (/ABC|boutique|swag|shop/i.test(p)) return SHOP;
  if (/order|grab|claim|table|In-N-Out|Whataburger/i.test(p)) return EAT;
  return GAMBLE;
}
