import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/*
 * Menus for the third batch of walk-ins (build 6): Aria, Park MGM, the LINQ hotel. Same shared shop dialog as
 * walkinCatalogs.ts: buzz, timed food buffs, wearables, collectibles and degen points.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, 'Drinks', name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, desc, price, { tip, speed, secs, icon }, tag);

Object.assign(CATALOGS, {
  'aria-lobby-bar': {
    title: 'Lobby Bar',
    sub: 'An oval bar under the bronze drums • Aria',
    greeting: 'Take the quiet seat by the river.',
    bye: 'Rest well',
    items: [
      drink('ab-old', 'Smoked Old Fashioned', 'Bourbon, a bronze-colored cube, orange smoke. 🍹 for 2 min.', 20, 120, { degen: [5, 'Five-Star Feline'] }),
      drink('ab-spritz', 'Desert Spritz', 'Bitter orange, prosecco, a long twist. 🍹 for 90 s.', 17, 90),
      drink('ab-tonic', 'Cucumber Tonic (no booze)', 'Cold, clean, a little tart. 🍹 for 45 s.', 10, 45),
      food('ab-marcona', 'Marcona Almonds', 'Warm, with sea salt. Tips ×1.1 for 90 s.', 9, 1.1, 1, 90, '🥜'),
    ],
  },
  'aria-bardot': {
    title: 'Bardot Brasserie',
    sub: 'A Parisian brasserie off the casino floor • Aria',
    greeting: 'Bonsoir. A table, or the bar?',
    bye: 'Merci',
    items: [
      food('bd-frites', 'Steak Frites', 'Hanger steak, thin fries, a pot of béarnaise. Tips ×1.3 for 2 min.', 28, 1.3, 1, 120, '🥩', 'POPULAR'),
      food('bd-onion', 'French Onion Soup', 'Gruyère crust. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🧅'),
      food('bd-croque', 'Croque Madame', 'Ham, cheese, an egg on top. A little faster for 90 s.', 17, 1.1, 1.08, 90, '🥪'),
      drink('bd-kir', 'Kir Royale', 'Champagne and cassis. 🍹 for 2 min.', 18, 120),
      item('bd-beret', 'Wearables', 'Bardot Beret', 'Wearable • +1 Swag. Black wool, very French.', 24, { wear: 'fedora' }),
    ],
  },
  'aria-sports': {
    title: 'Sports Book Window',
    sub: 'Race & Sports Book • Aria',
    greeting: 'Who do you like today?',
    bye: 'Good luck',
    items: [
      food('sp-nachos', 'Stadium Nachos', 'Chips, queso, jalapeños. Tips ×1.2 for 2 min.', 14, 1.2, 1, 120, '🧀'),
      food('sp-wings', 'Wings (half dozen)', 'Buffalo, with celery. Tips ×1.2 for 2 min.', 12, 1.2, 1, 120, '🍗'),
      drink('sp-beer', 'Pint of Lager', 'Cold, in a plastic cup. 🍹 for 90 s.', 9, 90),
      item('sp-slip', 'Keepsakes', 'Winning Bet Slip', 'Framed, a little smug. Collectible.', 6, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('sp-hat', 'Wearables', 'Book Pennant Cap', 'Wearable • +1 Swag. Home team, probably.', 18, { wear: 'trucker-hat' }),
    ],
  },
  'aria-gift': {
    title: 'Aria Gift Shop',
    sub: 'Quiet things in graphite and bronze • Aria',
    greeting: 'Something small for the room?',
    bye: 'Enjoy your stay',
    items: [
      item('ag-river', 'Keepsakes', 'Silver River Pin', 'A rippling silver ribbon, 1 inch. Collectible.', 14, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('ag-shades', 'Wearables', 'Graphite Shades', 'Wearable • +1 Swag. Quiet and expensive.', 38, { wear: 'aviators' }),
      drink('ag-water', 'Mineral Water', 'Cold, in a bronze-labelled bottle. 🍹 for 30 s.', 6, 30),
    ],
  },
  'pmgm-library': {
    title: 'The Library',
    sub: 'Books to the ceiling, a fire, a quiet bar • Park MGM',
    greeting: 'Take the leather chair by the fire.',
    bye: 'Read well',
    items: [
      drink('pl-manhattan', 'Library Manhattan', 'Rye, sweet vermouth, a brandied cherry. 🍹 for 2 min.', 19, 120, { degen: [5, 'Five-Star Feline'] }),
      drink('pl-hot', 'Hot Toddy', 'Whiskey, honey, lemon, a cinnamon stick. 🍹 for 90 s.', 14, 90),
      drink('pl-tea', 'Earl Grey (no booze)', 'A pot, a little pitcher of milk. 🍹 for 45 s.', 8, 45),
      food('pl-cheese', 'Cheese and Charcuterie', 'A slate of three of each. Tips ×1.2 for 2 min.', 24, 1.2, 1, 120, '🧀'),
      item('pl-bookmark', 'Keepsakes', 'Brass Bookmark', 'Embossed with a tiny tree. Collectible.', 9, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
    ],
  },
  'pmgm-bavette': {
    title: 'Bavette’s Steakhouse & Bar',
    sub: 'Chicago, in red leather and brass • Park MGM',
    greeting: 'Right this way. Booth or bar?',
    bye: 'Thanks for coming in',
    items: [
      food('pb-ribeye', 'Dry-Aged Ribeye', 'Bone-in, with a side of creamed spinach. Tips ×1.4 for 2 min.', 62, 1.4, 1, 120, '🥩', 'POPULAR'),
      food('pb-wedge', 'Wedge Salad', 'Iceberg, bacon, blue cheese. Tips ×1.1 for 90 s.', 16, 1.1, 1, 90, '🥬'),
      food('pb-potato', 'Twice-Baked Potato', 'Cheddar and chives. A little faster for 90 s.', 14, 1.1, 1.08, 90, '🥔'),
      drink('pb-martini', 'Dirty Martini', 'Three olives, very cold. 🍹 for 2 min.', 19, 120),
      item('pb-match', 'Keepsakes', 'Book of Matches', 'Red, with a gold B. (Unlit, thank you.) Collectible.', 4, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
    ],
  },
  'pmgm-sports': {
    title: 'BetMGM Sportsbook & Bar',
    sub: 'The sports book, dressed as a bar • Park MGM',
    greeting: 'Who are you rooting for?',
    bye: 'Go team',
    items: [
      food('ps-wings', 'Wings (a dozen)', 'Buffalo and ranch. Tips ×1.2 for 2 min.', 17, 1.2, 1, 120, '🍗'),
      food('ps-burger', 'Bar Burger', 'Double patty, a toothpick flag. Tips ×1.2 for 2 min.', 15, 1.2, 1, 120, '🍔'),
      drink('ps-ipa', 'Local IPA', 'Pint, cold, a little citrus. 🍹 for 90 s.', 10, 90),
      item('ps-ticket', 'Keepsakes', 'Parlay Ticket', 'Eleven legs, ten of them wrong. Collectible.', 5, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('ps-cap', 'Wearables', 'Park MGM Ball Cap', 'Wearable • +1 Swag. Green, with a small gold tree.', 22, { wear: 'trucker-hat' }),
    ],
  },
  'pmgm-dolby': {
    title: 'Dolby Live Box Office',
    sub: '5,200 seats, sound by the people who do the movies • Park MGM',
    greeting: 'Tonight’s show is nearly sold out.',
    bye: 'Enjoy the show',
    items: [
      item('pd-ticket', 'Keepsakes', 'Show Ticket Stub', 'Row Q, seat 12. Collectible.', 12, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('pd-poster', 'Keepsakes', 'Residency Poster', 'Rolled, with a rubber band. Collectible.', 24, { collect: true, degen: [8, 'Souvenir Hoarder'] }),
      item('pd-shades', 'Wearables', 'Front-Row Shades', 'Wearable • +1 Swag. Dark, with a faint blue shimmer.', 34, { wear: 'cheap-shades' }),
      drink('pd-cola', 'Souvenir Cup (cola)', 'Refills only until the opener. 🍹 for 30 s.', 7, 30),
    ],
  },
  'linq-bar': {
    title: 'The LINQ Bar',
    sub: 'A hexagon island in violet light • The LINQ Hotel + Experience',
    greeting: 'Pick a color, any color.',
    bye: 'Stay linked',
    items: [
      drink('lb-hex', 'The Hexagon', 'Vodka, blue curaçao, a lilac foam. 🍹 for 2 min.', 18, 120, { degen: [5, 'Five-Star Feline'] }),
      drink('lb-spritz', 'Violet Spritz', 'Elderflower, prosecco, a long twist. 🍹 for 90 s.', 16, 90),
      drink('lb-lager', 'Pint of Lager', 'Cold, in a hex-printed cup. 🍹 for 90 s.', 9, 90),
      food('lb-pretzel', 'Soft Pretzel', 'Warm, with beer cheese. Tips ×1.1 for 90 s.', 10, 1.1, 1, 90, '🥨'),
    ],
  },
  'linq-sports': {
    title: 'Caesars Sportsbook Window',
    sub: 'A lounge with 50 screens and two Fan Caves • The LINQ',
    greeting: 'Who do you like tonight?',
    bye: 'Good luck',
    items: [
      food('ls-nachos', 'Lounge Nachos', 'Chips, queso, pickled jalapeños. Tips ×1.2 for 2 min.', 15, 1.2, 1, 120, '🧀'),
      food('ls-wings', 'Wings (half dozen)', 'Buffalo, celery. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🍗'),
      drink('ls-ipa', 'Pint of IPA', 'Cold, a little citrus. 🍹 for 90 s.', 10, 90),
      item('ls-slip', 'Keepsakes', 'Fan Cave Betting Slip', 'Four legs, all of them close. Collectible.', 5, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('ls-cap', 'Wearables', 'Sportsbook Cap', 'Wearable • +1 Swag. Violet, with a small crown.', 20, { wear: 'trucker-hat' }),
    ],
  },
  'linq-gift': {
    title: 'The LINQ Shop',
    sub: 'Hexagons, zipline pins and cold water • The LINQ',
    greeting: 'Something to remember the Promenade by?',
    bye: 'See you outside',
    items: [
      item('lg-pin', 'Keepsakes', 'Fly LINQ Zipline Pin', 'A tiny rider on a wire. Collectible.', 12, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('lg-shades', 'Wearables', 'Hex Shades', 'Wearable • +1 Swag. Violet lenses, a little much.', 26, { wear: 'cheap-shades' }),
      item('lg-chain', 'Wearables', 'Hex Pendant Chain', 'Wearable • +1 Swag. A gold-tone hexagon.', 32, { wear: 'gold-chain' }),
      drink('lg-water', 'Bottled Water', 'Cold, hex-labelled. 🍹 for 30 s.', 5, 30),
    ],
  },
});
