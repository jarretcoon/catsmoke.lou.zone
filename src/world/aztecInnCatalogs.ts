import { CATALOGS } from '../shopCatalogs';
import { drink, food, item, keep } from './smallCasinoCatalogs';

/* The menus of the Aztec Inn: the bar with the poker screens in its top, the Thai kitchen, the breakfast counter, the sunglasses under the blue tent. The
 * breakfast costs what the neon says. */

Object.assign(CATALOGS, {
  'az-bar': {
    title: 'The Aztec Inn Bar',
    sub: 'Poker in the bar top • open round the clock',
    greeting: 'Playing, or just sitting by the machine?',
    bye: 'Watch the step',
    items: [
      drink('azb-draft', 'Draft Beer', 'Cold glass, no questions. 🍹 for 60 s.', 3, 60, {}, 'LOU’S PICK'),
      drink('azb-michelada', 'Michelada', 'Beer, lime, tomato and a salted whisker. 🍹 for 90 s.', 6, 90),
      drink('azb-sunrise', 'Aztec Sunrise', 'The colour of the front wall at six in the morning. 🍹 for 2 min.', 8, 120, {}, 'HOUSE'),
      drink('azb-tequila', 'Shot of Tequila', 'He bats the lime off the bar. 🍹 for 2 min.', 7, 120),
      drink('azb-coffee', 'Bar Coffee', 'It has been on since the last shift. 🍹 for 20 s.', 2, 20),
      item('azb-pack', 'Smokes', 'Pack From Behind the Bar', '+20 smokes, next to the lighters.', 13, { smokes: 20 }),
    ],
  },
  'az-thai': {
    title: 'Thai Food',
    sub: 'The kitchen hatch in the back of the Aztec Inn',
    greeting: 'Mild, medium, hot, or the one we eat?',
    bye: 'Number on the table, please',
    items: [
      food('azt-padthai', 'Pad Thai With Shrimp', 'The shrimp go first, the noodles stay on his chin. Tips ×1.3 for 4 min.', 11, 1.3, 1, 240, '🍜', 'LOU’S PICK'),
      food('azt-larb', 'Larb', 'Minced chicken, lime, a lot of chili. Sprint +30% for 60 s.', 10, 1, 1.3, 60, '🌶️'),
      food('azt-tomyum', 'Tom Yum Soup', 'His nose runs. He asks for more. Tips ×1.2 for 3 min.', 9, 1.2, 1, 180, '🍲'),
      food('azt-pho', 'A Bowl of Pho', 'As the red neon promises. Tips ×1.25 for 3 min.', 11, 1.25, 1, 180, '🍲'),
      food('azt-rice', 'Mango Sticky Rice', 'It is. Tips ×1.15 for 3 min.', 7, 1.15, 1, 180, '🥭'),
      drink('azt-tea', 'Thai Iced Tea', 'Orange, sweet, gone. 🍹 for 40 s.', 4, 40),
    ],
  },
  'az-breakfast': {
    title: 'Breakfast, $5',
    sub: 'All day and all night • it says so in red',
    greeting: 'Eggs how?',
    bye: 'Coffee is on the corner of the counter',
    items: [
      food('azk-special', 'The Five-Dollar Breakfast', 'Two eggs, bacon, hash browns, toast. The bacon is his. Tips ×1.25 for 4 min.', 5, 1.25, 1, 240, '🍳', 'AS SEEN IN NEON'),
      food('azk-steak', 'Steak and Eggs', 'Bigger than his head. Tips ×1.35 for 4 min.', 12, 1.35, 1, 240, '🥩'),
      food('azk-pancakes', 'Three Pancakes', 'He sits on the top one until it cools. Tips ×1.15 for 3 min.', 6, 1.15, 1, 180, '🥞'),
      food('azk-hash', 'Side of Hash Browns', 'Crisp outside, loud inside. Tips ×1.1 for 2 min.', 3, 1.1, 1, 120, '🥔'),
      drink('azk-milk', 'Glass of Milk', 'She brings a saucer without being asked. 🍹 for 15 s.', 2, 15),
    ],
  },
  'az-shades': {
    title: 'Sunglasses',
    sub: 'Under the blue tent on the Boulevard',
    greeting: 'Two for ten! For you, two for ten.',
    bye: 'You look like money, boss',
    items: [
      item('azs-shades', 'Eyewear', 'Two Pairs of Sunglasses', 'Wearable • +1 Swag. He wears one, the other falls in half.', 10, { wear: 'cheap-shades' }, 'TWO FOR TEN'),
      keep('azs-case', 'A Case With a Gecko on It', 'It fits one paw.', 4),
      keep('azs-cap', 'Cap That Says LAS VEGAS', 'The A is upside down.', 8),
      keep('azs-magnet', 'Strat Tower Magnet', 'The tower is across the street. The magnet is cheaper.', 5),
    ],
  },
});
