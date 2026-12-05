import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * The Encore Beach Club's pool bar (northStrip.ts): frozen drinks, a bucket of beers and poolside bites, at day-club prices.
 * Prices are rounded 2026 Strip prices; the effects are cat logic (the towel is a collectible that pays out degen points).
 */

Object.assign(CATALOGS, {
  'ebc-pool-bar': {
    title: 'Encore Beach Club Bar',
    sub: 'Encore Beach Club • Poolside • Frosé • Buckets • Day-club prices',
    greeting: 'Welcome to the pool deck, kitty. Table service is a minimum, the bar is free to lean on.',
    bye: 'Stay hydrated',
    items: [
      drink('ebc-frose', 'Frosé', 'Frozen rosé slush in a sugar-rimmed glass. 🍹 for 3 min.', 22, 180, {}, 'HOUSE'),
      drink('ebc-bucket', 'Bucket of Mexican Beers', 'Five on ice with lime wedges, ordered for the table and finished by one cat. 🍹 for 4 min.', 48, 240),
      drink('ebc-coconut', 'Coconut Water', 'Straight from the coconut, a paper umbrella in it. Sprint +10% for 2 min.', 9, 0, { speed: 1.1, secs: 120, icon: '🥥' }),
      food('ebc-sliders', 'Wagyu Slider Trio', 'Three little burgers on brioche and a cone of truffle fries. Tips ×1.35 for 2 min.', 34, 1.35, 1, 120, '🍔', 'LOU’S PICK'),
      food('ebc-tuna', 'Poke Cones', 'Ahi tuna in a crisp wonton cone, two to a plate. Sprint +15% for 2 min.', 26, 1, 1.15, 120, '🍣'),
      item('ebc-towel', 'Merch', 'Encore Beach Club Towel', 'Striped, oversized and rose-gold stitched. Collectible.', 45, { collect: true, degen: [2, 'Pool Cat'] }),
    ],
  },
});
