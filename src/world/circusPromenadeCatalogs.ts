import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * The four shops that fill the Circus Circus Promenade's walls (circusInterior.ts buildPromenade): ten glowing storefronts with
 * a striped awning and a name sign, cycling Carnival Sweets, Big Top Gifts, Clown Alley Arcade and Midway Eats. Each front answers
 * F with its own small menu in the shared shop dialog. Prices are rounded to what a window like this asks; the effects are cat logic.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const gear = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, cat, name, desc, price, { collect: true, ...(degen ? { degen } : {}) });
const wear = (id: string, cat: string, name: string, desc: string, price: number, key: string, tag?: string) => item(id, cat, name, desc, price, { wear: key }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, desc, price, { buzz });

export interface PromenadeShop {
  id: string;
  label: string;
  hint: string;
}

const DEFS: Array<PromenadeShop & { sub: string; greeting: string; bye: string; items: AbcItem[] }> = [
  {
    id: 'cp-sweets',
    label: 'Carnival Sweets',
    hint: 'cotton candy, caramel apples, candy necklaces',
    sub: 'Circus Circus Promenade • a pink cloud on every stick',
    greeting: 'Step right up! Everything here is sugar and a stick. Lou has already smelled the caramel.',
    bye: 'Sweet dreams',
    items: [
      food('cp-sweets-floss', 'Cotton Candy', 'A pink cloud on a stick. Tips ×1.2, sprint +5% for 2 min.', 6, 1.2, 1.05, 120, '🍭', 'FRESH'),
      food('cp-sweets-apple', 'Caramel Apple', 'Dipped twice and rolled in nuts. Tips ×1.25 for 2 min.', 8, 1.25, 1, 120, '🍎'),
      gear('cp-sweets-necklace', 'Candy', 'Candy Necklace', 'Wear it, then eat it, then wear nothing. Collectible.', 4),
    ],
  },
  {
    id: 'cp-gifts',
    label: 'Big Top Gifts',
    hint: 'plush clowns, snow globes, a ringmaster’s hat',
    sub: 'Circus Circus Promenade • plush clowns, snow globes and a very tall hat',
    greeting: 'Welcome to the big top! Every plush is hand-fluffed. Lou has tested several for softness.',
    bye: 'Come back, come back',
    items: [
      gear('cp-gifts-plush', 'Plush', 'Clown Plush', 'Round, red-nosed and nearly Lou-sized. Collectible.', 22, [4, 'Plush Pal']),
      gear('cp-gifts-globe', 'Souvenirs', 'Big Top Snow Globe', 'A tiny tent, a tiny storm. Collectible.', 18),
      wear('cp-gifts-hat', 'Hats', 'Ringmaster Top Hat', 'Wearable • +3 Swag. Tall, black and a little dramatic.', 60, 'top-hat'),
    ],
  },
  {
    id: 'cp-arcade',
    label: 'Clown Alley Arcade',
    hint: 'tokens, prize tickets, claw-machine plush',
    sub: 'Circus Circus Promenade • flashing lights, a wall of prizes and a lot of tokens',
    greeting: 'Tokens! Tickets! Lou has his eye on the claw machine. The claw has its eye on Lou.',
    bye: 'Play again soon',
    items: [
      gear('cp-arcade-tokens', 'Arcade', 'Handful of Tokens', 'Brass tokens, still warm. They do not buy anything outside. Collectible.', 5),
      gear('cp-arcade-tickets', 'Arcade', 'Prize Ticket Strip', 'A very long strip of tickets for a very small prize. Collectible.', 3, [3, 'Ticket Master']),
      gear('cp-arcade-claw', 'Arcade', 'Claw-Machine Plush', 'He won it. The claw let go, which is rare. Collectible.', 12),
    ],
  },
  {
    id: 'cp-eats',
    label: 'Midway Eats',
    hint: 'corn dogs, funnel cake, frozen lemonade',
    sub: 'Circus Circus Promenade • corn dogs, funnel cake and a very cold lemonade',
    greeting: 'Hot, fried and on a stick, that is the whole menu. Lou will have the corn dog, no stick.',
    bye: 'Enjoy the midway',
    items: [
      food('cp-eats-corndog', 'Corn Dog', 'Golden, hot and on a stick. Tips ×1.3 for 2.5 min.', 7, 1.3, 1, 150, '🌭'),
      food('cp-eats-funnel', 'Funnel Cake', 'A tangle of fried batter under a lot of sugar. Sprint +10% for 90 s.', 9, 1, 1.1, 90, '🥞'),
      drink('cp-eats-lemonade', 'Frozen Lemonade', 'Sharp, icy and the size of a head. 🍹 for 45 s.', 6, 45),
    ],
  },
];

/** The shops in the order the storefronts cycle (circusInterior.ts: candy, gifts, arcade, food). */
export const PROMENADE_SHOPS: PromenadeShop[] = DEFS.map((d) => ({ id: d.id, label: d.label, hint: d.hint }));

for (const d of DEFS) CATALOGS[d.id] = { title: d.label, sub: d.sub, greeting: d.greeting, bye: d.bye, items: d.items };
