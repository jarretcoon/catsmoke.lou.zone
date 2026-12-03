import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the Mandalay Place shop row and the House of Blues walk-up bar (mandalayPlaceFront.ts). They open
 * in the shared shop dialog like the other Strip shops, so they pay out through the same economy.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'mp-hob': {
    title: 'House of Blues',
    sub: 'Restaurant & bar • music hall • Mandalay Bay',
    greeting: 'Come on in, the band is warming up. Hungry, thirsty, or both?',
    bye: 'Keep the blues alive',
    items: [
      drink('hob-bourbon', 'Bourbon Flight', 'Three pours and a story. 🍹 for 2 min and Swag points for the blues.', 22, 120, { degen: [8, 'Blues Cat'] }),
      drink('hob-tea', 'Delta Sweet Tea', 'Sweet enough to hum. 🍹 for 45 s.', 8, 45),
      food('hob-chicken', 'Fried Chicken & Cornbread', 'The house plate. Tips ×1.3 for 2.5 min.', 24, 1.3, 1, 150, '🍗'),
      food('hob-hush', 'Hush Puppies', 'Cat-sized, golden, a little faster on the way out for 90 s.', 12, 1.0, 1.1, 90, '🧆'),
    ],
  },
  'mp-libertine': {
    title: 'Libertine Social',
    sub: 'Gastropub • cocktails • Mandalay Place',
    greeting: 'Shared plates and stirred drinks. Take a stool.',
    bye: 'Cheers',
    items: [
      drink('lib-oldfashioned', 'Smoked Old Fashioned', 'Smoke under a glass dome, a lot like Lou. 🍹 for 2 min.', 19, 120, { degen: [6, 'Smoke Show'] }),
      drink('lib-spritz', 'Garden Spritz', '🍹 for 60 s.', 15, 60),
      food('lib-mac', 'Truffle Mac & Cheese', 'Tips ×1.25 for 2 min.', 21, 1.25, 1, 120, '🧀'),
      food('lib-fries', 'Duck Fat Fries', 'A little faster for 90 s.', 13, 1.0, 1.1, 90, '🍟'),
    ],
  },
  'mp-burger-bar': {
    title: 'Burger Bar',
    sub: 'Burgers • sliders • shakes • Mandalay Place',
    greeting: 'Build your own, or let us surprise you.',
    bye: 'Napkins are free',
    items: [
      food('bb-sliders', 'Slider Trio', 'Three tiny burgers. Tips ×1.3 for 2.5 min.', 22, 1.3, 1, 150, '🍔'),
      food('bb-fries', 'Truffle Parmesan Fries', 'A little faster for 90 s.', 14, 1.0, 1.1, 90, '🍟'),
      drink('bb-shake', 'Vanilla Bean Shake', '🍹 for 45 s. Brain freeze not included.', 12, 45),
      drink('bb-beer', 'Draft Lager', '🍹 for 90 s.', 9, 90),
    ],
  },
  'mp-hussongs': {
    title: 'Hussong’s Cantina',
    sub: 'Margaritas • tacos • mariachi • Mandalay Place',
    greeting: '¡Bienvenido! The margaritas are cold and so is the floor.',
    bye: 'Salud',
    items: [
      drink('hc-marg', 'Original Margarita', 'On the rocks, salt on the rim. 🍹 for 2 min.', 16, 120),
      drink('hc-shot', 'Tequila Shot', 'One. 🍹 for 60 s and Swag points for the grimace.', 10, 60, { degen: [5, 'Cantina Cat'] }),
      food('hc-tacos', 'Street Tacos', 'Tips ×1.25 for 2 min.', 15, 1.25, 1, 120, '🌮'),
      food('hc-chips', 'Chips & Salsa', 'A little faster for 75 s.', 8, 1.0, 1.1, 75, '🥣'),
    ],
  },
  'mp-gifts': {
    title: 'Mandalay Place Gifts',
    sub: 'Souvenirs • tees • snacks • the skybridge shop',
    greeting: 'Souvenirs for every cat on the bridge.',
    bye: 'Come back soon',
    items: [
      item('mpg-plush', 'Souvenirs', 'Hammerhead Plush', 'The shark from the reef, small enough to carry. Collectible.', 22, { collect: true, degen: [8, 'Souvenir Hoarder'] }),
      item('mpg-globe', 'Souvenirs', 'Skybridge Snow Globe', 'A tiny bridge over a tiny road, and it snows. Collectible.', 18, { collect: true }),
      item('mpg-magnet', 'Souvenirs', 'Strip Fridge Magnet', 'Every fridge needs a pyramid. Collectible.', 6, { collect: true }),
      item('mpg-nuts', 'Snacks', 'Honey Roasted Nuts', 'A sprint for 2 min.', 7, { speed: 1.12, secs: 120, icon: '🥜' }),
    ],
  },
});
