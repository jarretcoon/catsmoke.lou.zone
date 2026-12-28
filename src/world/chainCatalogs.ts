import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import './deanMartinCatalogs';
import './frontageCatalogs';
import './realShopCatalogs';
import './showcaseStores';
import './tiVillageCatalogs';

/*
 * Menus of the chain restaurants, coffee places and corner stores of the side streets that no other shop of the game has (districts/chains.district.ts).
 * Same dialog and economy as every other shop.
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const LAST = (secs: number): string => (secs % 60 ? `${secs} s` : `${secs / 60} min`);
const food = (id: string, name: string, desc: string, price: number, tip: number, secs: number, icon: string, tag?: string) => item(id, 'Food', name, `${desc} Tips ×${tip} for ${LAST(secs)}.`, price, { tip, speed: 1, secs, icon }, tag);
const quick = (id: string, name: string, desc: string, price: number, speed: number, secs: number, icon: string, tag?: string) => item(id, 'Coffee', name, `${desc} Sprint +${Math.round((speed - 1) * 100)}% for ${LAST(secs)}.`, price, { tip: 1, speed, secs, icon }, tag);
const drink = (id: string, name: string, desc: string, price: number, buzz: number) => item(id, 'Drinks', name, `${desc} 🍹 for ${LAST(buzz)}.`, price, { buzz });
const keep = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Gifts', name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) });
const cat = (title: string, sub: string, greeting: string, bye: string, items: AbcItem[]): ShopCatalog => ({ title, sub, greeting, bye, items });
const PICK = 'LOU’S PICK';

const MORE: Record<string, ShopCatalog> = {
  'chain-wendys': cat('Wendy’s', 'Square burgers, the red braids over the door', 'Small, medium or Biggie?', 'Come back soon', [
    food('cwe-single', 'Single with Cheese', 'The corners stick out. Lou starts there.', 7, 1.2, 120, '🍔'),
    food('cwe-chili', 'Cup of Chili', 'Warm enough to sit next to.', 4, 1.15, 120, '🌶️'),
    food('cwe-frosty', 'Chocolate Shake with a Spoon', 'Fries go in it. Nobody can say why it works.', 3, 1.25, 180, '🍦', PICK),
  ]),
  'chain-jack': cat('Jack in the Box', 'Open 24 hours, the clown with the pointy hat', 'What can I get started?', 'Stay weird', [
    food('cjb-tacos', 'Two Tacos', 'Ninety-nine cents of courage, in one bag.', 2, 1.2, 180, '🌮', PICK),
    food('cjb-jumbo', 'Big One with Everything', 'It leans. Lou leans with it.', 7, 1.2, 120, '🍔'),
    food('cjb-curly', 'Curly Fries', 'He chases them before he eats them.', 4, 1.15, 120, '🍟'),
    keep('cjb-ball', 'Antenna Ball', 'A round head in a pointy hat. Lou has no antenna.', 3),
  ]),
  'chain-tacobell': cat('Taco Bell', 'Crunchy, soft, and crunchy inside of soft', 'Mild, hot or fire?', 'Live a little', [
    food('ctb-crunch', 'Crunchy Taco', 'Loud. He looks around after every bite.', 2, 1.15, 120, '🌮'),
    food('ctb-wrap', 'Six-Sided Wrap', 'Folded like a present, eaten like one.', 6, 1.25, 120, '🌯', PICK),
    drink('ctb-blast', 'Teal Soda', 'A color no plant has ever had.', 3, 60),
    keep('ctb-sauce', 'Forty Packets of Sauce', 'Each one says something. None of it helps.', 1, [10, 'Sauce Hoarder']),
  ]),
  'chain-deltaco': cat('Del Taco', 'Tacos and burgers, fresh grated cheese', 'Red or green?', 'See you, amigo', [
    food('cdt-taco', 'Taco with Grated Cheese', 'They grate it here. He watched.', 2, 1.15, 120, '🌮'),
    food('cdt-fries', 'Chili Cheddar Fries', 'A fork is given. A fork is ignored.', 5, 1.25, 180, '🍟', PICK),
    food('cdt-burger', 'Double Cheeseburger', 'For whoever came to a taco place for a burger.', 6, 1.2, 120, '🍔'),
  ]),
  'chain-chickfila': cat('Chick-fil-A', 'Chicken, pickles, closed on Sundays', 'How may we serve you, sir?', 'My pleasure', [
    food('ccf-sandwich', 'Chicken Sandwich', 'Two pickles. Lou moves them to the side, politely.', 6, 1.25, 120, '🐔', PICK),
    food('ccf-waffle', 'Waffle Fries', 'Little windows to look at the Strip through.', 4, 1.15, 120, '🍟'),
    drink('ccf-lemonade', 'Lemonade', 'Real lemons. His whole face says so.', 4, 60),
    keep('ccf-cow', 'Tiny Cow with a Sign', 'The spelling is not its strong side.', 9),
  ]),
  'chain-chipotle': cat('Chipotle', 'Burritos, bowls, the good foil', 'Is guac extra okay?', 'Napkins are over there', [
    food('ccp-burrito', 'Burrito', 'Weighs as much as he does. He respects it.', 11, 1.3, 180, '🌯', PICK),
    food('ccp-chips', 'Chips and Guac', 'It is extra. He nodded anyway.', 6, 1.15, 120, '🥑'),
    keep('ccp-foil', 'Ball of Foil', 'The best toy in the state of Nevada.', 1),
  ]),
  'chain-panda': cat('Panda Express', 'Three from the steam table, one cookie', 'Two sides or one?', 'Read your fortune', [
    food('cpe-orange', 'Orange Chicken', 'Everybody orders it. Everybody is right.', 9, 1.25, 180, '🍗', PICK),
    food('cpe-noodle', 'Box of Noodles', 'One at a time, from one end.', 6, 1.15, 120, '🍜'),
    keep('cpe-fortune', 'Fortune', '“A cat will ask you for money.”', 1, [10, 'Told You So']),
  ]),
  'chain-panera': cat('Panera Bread', 'Soup, sandwiches and a warm oven', 'For here, by the fireplace?', 'Take a baguette', [
    food('cpb-bowl', 'Soup in a Bread Bowl', 'He ate the bowl. That was the idea.', 9, 1.25, 180, '🥣', PICK),
    food('cpb-roll', 'Cinnamon Roll', 'Unrolled across the whole table.', 5, 1.15, 120, '🥐'),
    quick('cpb-coffee', 'Bottomless Coffee', 'He checked. There is a bottom.', 3, 1.15, 120, '☕'),
  ]),
  'chain-outback': cat('Outback Steakhouse', 'Steaks, onions, boomerangs on the wall', 'G’day. One, and quiet?', 'Hooroo', [
    food('cob-onion', 'Onion That Bloomed', 'It looks like a flower and it is gone.', 13, 1.25, 180, '🧅', PICK),
    food('cob-steak', 'Sirloin, Rare', 'He asked for it rarer.', 26, 1.4, 240, '🥩'),
    drink('cob-beer', 'Tall Cold One', 'Served in a glass with ice on the outside.', 9, 120),
  ]),
  'chain-dq': cat('Dairy Queen', 'Cones, dips and cups turned upside down', 'Dipped?', 'Mind the brain freeze', [
    food('cdq-cup', 'Cookie Cup, Upside Down', 'She turned it over. Nothing fell. Lou applauded.', 5, 1.25, 180, '🍨', PICK),
    food('cdq-cone', 'Dipped Cone', 'The curl on top is the law.', 4, 1.15, 120, '🍦'),
    food('cdq-dog', 'Chili Dog', 'He was told it is only a name.', 4, 1.15, 120, '🌭'),
  ]),
  'chain-dunkin': cat('Dunkin’', 'Coffee, donuts, orange and pink', 'Box or bag?', 'Keep running', [
    food('cdk-glazed', 'Glazed Donut', 'He wears it for a minute first.', 2, 1.15, 120, '🍩'),
    food('cdk-dozen', 'A Dozen, One Bitten', 'Eleven now. It was like that.', 14, 1.3, 240, '🍩', PICK),
    quick('cdk-iced', 'Iced Coffee, Large', 'In December. In the desert. Fine.', 4, 1.2, 180, '🧋'),
  ]),
  'chain-dutch': cat('Dutch Bros. Coffee', 'A blue windmill, loud music, very kind people', 'What are you up to today?!', 'You have the BEST day', [
    quick('cdb-rebel', 'Blue Energy Something', 'He can hear the neon now.', 6, 1.35, 180, '⚡', PICK),
    quick('cdb-breve', 'Golden Coffee with Cream', 'Mostly cream. Exactly right.', 6, 1.2, 180, '☕'),
    keep('cdb-sticker', 'Sticker of the Month', 'On the lamp post before he left the lot.', 1),
  ]),
  'chain-robertos': cat('Roberto’s Taco Shop', 'Las Vegas, all day and all night', '¿Qué le damos, gato?', 'Buenas noches', [
    food('crb-fries', 'Carne Asada Fries', 'The town runs on these after two.', 12, 1.35, 240, '🍟', PICK),
    food('crb-rolled', 'Rolled Tacos, Five', 'Under a small hill of cheese.', 7, 1.2, 120, '🌮'),
    food('crb-burrito', 'Breakfast Burrito', 'Sold at midnight without a question.', 8, 1.2, 180, '🌯'),
    drink('crb-horchata', 'Horchata', 'Milk that went to a party.', 3, 60),
  ]),
  'chain-dominos': cat('Domino’s', 'Pizza, to carry or to be carried', 'Name for the order?', 'Fifteen minutes', [
    food('cdo-large', 'Large with Extra Anchovies', 'The other people in line stepped back.', 15, 1.35, 240, '🍕', PICK),
    food('cdo-knots', 'Garlic Knots', 'He untied two of them.', 7, 1.15, 120, '🧄'),
    keep('cdo-box', 'The Empty Box', 'He fits. So it stays.', 1, [10, 'If It Fits']),
  ]),
  'chain-mikes': cat('Jersey Mike’s Subs', 'Sliced while he watches', 'Mike’s way?', 'Tell them Mike sent you', [
    food('cjm-thirteen', 'Number Thirteen', 'Four hams, and he counted.', 11, 1.3, 180, '🥪', PICK),
    food('cjm-tuna', 'Tuna, Mike’s Way', 'Onions, lettuce, oil. He took the tuna.', 10, 1.25, 180, '🐟'),
    keep('cjm-surf', 'Tiny Surfboard', 'From a place with an ocean.', 8),
  ]),
  'chain-capriottis': cat('Capriotti’s Sandwich Shop', 'Turkey roasted overnight', 'Small, medium, or two feet?', 'Gobble gobble', [
    food('cca-turkey', 'Thanksgiving on a Roll', 'Turkey, stuffing, cranberry. No relatives.', 13, 1.35, 240, '🦃', PICK),
    food('cca-steak', 'Cheese Steak', 'He held it with both paws.', 13, 1.25, 180, '🥪'),
  ]),
  'chain-circlek': cat('Circle K', 'Open all night, the hot dogs keep turning', 'Find everything?', 'Drive safe', [
    item('cck-pack', 'Smokes', 'Pack of Smokes', 'Twenty, and the clerk did not look up.', 12, { smokes: 20 }),
    food('cck-dog', 'Roller Hot Dog', 'It has been turning since Tuesday.', 2, 1.15, 120, '🌭'),
    drink('cck-froster', 'Frozen Red', 'It comes in one flavor: red.', 2, 60),
    keep('cck-scratch', 'Scratch Ticket', 'He scratched the counter first.', 5, [10, 'Not a Winner']),
  ]),
  'chain-rebel': cat('Rebel', 'Gas, ice, video poker by the window', 'Pump number?', 'Good luck on the machine', [
    item('crr-pack', 'Smokes', 'Pack of Smokes', 'Twenty, from under a sign that says no.', 11, { smokes: 20 }),
    food('crr-jerky', 'Bag of Jerky', 'As long as he keeps chewing, he is busy.', 8, 1.2, 180, '🥓', PICK),
    drink('crr-ice', 'Fountain Drink, Bucket Size', 'He could swim in it.', 2, 60),
  ]),
  'chain-terribles': cat('Terrible’s', 'The best bad guy in the West', 'Howdy, bad guy', 'Don’t be a stranger', [
    item('cte-pack', 'Smokes', 'Pack of Smokes', 'Twenty. The cowboy approves.', 11, { smokes: 20 }),
    food('cte-nachos', 'Gas Station Nachos', 'The cheese comes out of a wall.', 4, 1.2, 180, '🧀', PICK),
    keep('cte-hat', 'Black Hat, Size Cat', 'He is trouble now.', 15, [25, 'Terrible Cat']),
    drink('cte-soda', 'Cherry Soda', 'Forty-four ounces of it.', 2, 60),
  ]),
  'chain-dollar': cat('Dollar Tree', 'Almost everything is about a dollar', 'Bag?', 'Bye now', [
    keep('cdl-glasses', 'Party Sunglasses', 'Shaped like the wrong year.', 1),
    keep('cdl-flamingo', 'Lawn Flamingo', 'The lawn is not included.', 1, [10, 'Yard Art']),
    food('cdl-candy', 'Bag of Mystery Candy', 'The label has worn off. So did the fear.', 1, 1.15, 180, '🍬', PICK),
    keep('cdl-balloon', 'One Balloon', 'He let it go. He watched it for an hour.', 1),
  ]),
};
Object.assign(CATALOGS, MORE);
