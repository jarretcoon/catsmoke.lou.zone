// What [F] does where Lou stands, for the key bar and the touch button (src/hud.ts). main.ts knows it from the spot itself, so nothing is guessed from the
// words of the prompt ("Blackjack Table" is no meal, and a bar is no slot machine).

export type UseKind = 'shop' | 'order' | 'drink' | 'play' | 'bowl' | 'golf' | 'talk' | 'vip' | 'eat' | 'mission' | 'bail' | 'gamble' | 'fix' | 'sit' | 'up';

export const USE_LABELS: Readonly<Record<UseKind, readonly [label: string, icon: string]>> = {
  shop: ['Shop', '🛍️'],
  order: ['Order', '🍔'],
  drink: ['Drink', '🍹'],
  play: ['Play', '🃏'],
  bowl: ['Bowl', '🎳'],
  golf: ['Golf', '⛳'],
  talk: ['Talk', '💬'],
  vip: ['VIP', '🥂'],
  eat: ['Eat', '🍔'],
  mission: ['Mission', '⭐'],
  bail: ['Bail', '🚓'],
  gamble: ['Gamble', '🎰'],
  fix: ['Body shop', '🔧'],
  sit: ['Sit', '🪑'],
  up: ['Get up', '🪑'],
};

interface Sold {
  readonly fx?: { readonly buzz?: number; readonly tip?: number; readonly speed?: number; readonly collect?: boolean; readonly wear?: string };
}

/** A shop spot's kind; `items` are what its menu sells (a counter that mostly sells food and drinks takes orders). */
export function useOfShop(shop: { readonly kind: string; readonly gaming?: boolean }, items: readonly Sold[] = []): UseKind {
  if (shop.gaming) return 'play';
  if (shop.kind === 'bar') return 'drink';
  if (shop.kind === 'bowling') return 'bowl';
  if (shop.kind === 'golf') return 'golf';
  if (shop.kind === 'talk') return 'talk';
  if (shop.kind === 'vip-host') return 'vip';
  const drinks = items.filter(({ fx }) => fx?.buzz).length;
  const food = items.filter(({ fx }) => fx && !fx.buzz && !fx.collect && !fx.wear && (fx.tip || fx.speed)).length;
  if (food + drinks <= items.length / 2) return 'shop';
  return food ? 'order' : 'drink';
}
