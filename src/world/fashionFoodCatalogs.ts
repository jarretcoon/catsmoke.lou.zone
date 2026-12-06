import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus for the six counters of the Fashion Show food-court island (fashionMallFood.ts): the Habit Burger Grill, Popeyes, Wok To Walk,
 * Suki Hana, Yogurtland and Zoi's Mediterranean. All six are on the official directory (fslv.com) as "Level 3, in Food Court"; the game's
 * mall has one level, so they stand on the ground floor. Prices are rounded 2026 mall prices (Zoi's gyro and steak pitas are the
 * delivery-menu prices); the effects are cat logic: food pays tips, drinks give a short sprint, the wrappers are collectibles.
 */

const gear = (id: string, name: string, desc: string, price: number, degen?: [number, string]) => item(id, 'Merch', name, desc, price, { collect: true, ...(degen ? { degen } : {}) }, price === 0 ? 'FREE' : undefined);
const cold = (id: string, name: string, desc: string, price: number, icon: string) => drink(id, name, desc, price, 0, { speed: 1.1, secs: 90, icon });

Object.assign(CATALOGS, {
  'fm2-habit': {
    title: 'The Habit Burger Grill',
    sub: 'Fashion Show food court, Level 3 • Flame-grilled charburgers • Sweet potato fries • Shakes',
    greeting: 'Hi! Everything comes off the open flame. Lou can smell the char from the escalator.',
    bye: 'Enjoy the char',
    items: [
      food('hb-char', 'Charburger', 'Flame-grilled, one patty, a lot of char. Tips ×1.3 for 2 min.', 8, 1.3, 1, 120, '🍔', 'FLAME-GRILLED'),
      food('hb-double', 'Double Cheese Charburger', 'Two patties and the cheese melted in on purpose. Tips ×1.4 for 2 min.', 12, 1.4, 1, 120, '🍔'),
      food('hb-fries', 'Sweet Potato Fries', 'Orange, crisp and gone before the tray lands. Sprint +10% for 90 s.', 5, 1.15, 1.1, 90, '🍟'),
      cold('hb-shake', 'Chocolate Shake', 'Thick enough to stand a straw in. Sprint +10% for 90 s.', 6, '🥤'),
      gear('hb-wrapper', 'Charburger Wrapper', 'Greasy, folded into a tiny hat. Collectible.', 0, [2, 'Wrapper Cat']),
    ],
  },
  'fm2-popeyes': {
    title: 'Popeyes',
    sub: 'Fashion Show food court, Level 3 • Louisiana kitchen • The chicken sandwich • Red beans & rice',
    greeting: 'Welcome to Popeyes! The sandwich is the sandwich. Lou has heard about the sandwich.',
    bye: 'Laissez les bons temps rouler',
    items: [
      food('pp-sandwich', 'Spicy Chicken Sandwich', 'Crunchy, pickles on top, a brioche bun. The one everyone queued for. Tips ×1.35 for 2 min.', 6, 1.35, 1, 120, '🍗', 'THE SANDWICH'),
      food('pp-tenders', 'Three-Piece Tenders', 'Hand-battered, with a cup of the sauce Lou pretends not to love. Tips ×1.3 for 2 min.', 8, 1.3, 1, 120, '🍗'),
      food('pp-beans', 'Red Beans & Rice', 'A small scoop of slow comfort. Sprint +10% for 90 s.', 4, 1.1, 1.1, 90, '🍚'),
      food('pp-biscuit', 'Buttermilk Biscuit', 'Warm, flaky, one bite from falling apart. Tips ×1.2 for 90 s.', 2, 1.2, 1, 90, '🥐'),
      gear('pp-sauce', 'Bayou Buffalo Sauce Packet', 'A red packet with a very serious label. Collectible.', 0, [2, 'Sauce Boss']),
    ],
  },
  'fm2-woktowalk': {
    title: 'Wok To Walk',
    sub: 'Fashion Show food court, Level 3 • Fresh-wok noodles in a box • Pick your sauce',
    greeting: 'Noodles, sauce, protein, vegetables: four choices, one box. The wok is already smoking.',
    bye: 'Eat it walking',
    items: [
      food('ww-teriyaki', 'Teriyaki Chicken Noodle Box', 'Egg noodles tossed in the wok with sweet teriyaki. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🥡', 'WOK FRESH'),
      food('ww-padthai', 'Pad Thai Box', 'Rice noodles, peanuts and a wedge of lime. Tips ×1.3 for 2 min.', 13, 1.3, 1, 120, '🥡'),
      food('ww-shrimp', 'Garlic Shrimp Box', 'A handful of shrimp and a lot of garlic. Tips ×1.4 for 2 min.', 15, 1.4, 1, 120, '🍤'),
      cold('ww-tea', 'Iced Thai Tea', 'Orange, sweet and creamy. Sprint +10% for 90 s.', 5, '🧋'),
      gear('ww-chopsticks', 'Paper-Wrapped Chopsticks', 'Snapped apart, never used. Collectible.', 0, [2, 'Chopstick Cat']),
    ],
  },
  'fm2-sukihana': {
    title: 'Suki Hana',
    sub: 'Fashion Show food court, Level 3 • Japanese fast food • Sushi • Tempura • Teriyaki',
    greeting: 'Irasshaimase! Fresh and light today, as usual. The salmon is looking at Lou.',
    bye: 'Arigato',
    items: [
      food('sh-roll', 'California Roll Combo', 'Eight pieces of roll and a little pile of ginger. Tips ×1.3 for 2 min.', 11, 1.3, 1, 120, '🍣', 'FRESH'),
      food('sh-teriyaki', 'Chicken Teriyaki Bowl', 'Grilled chicken over rice with a glossy sauce. Tips ×1.3 for 2 min.', 11, 1.3, 1, 120, '🍱'),
      food('sh-tempura', 'Shrimp Tempura', 'Three crisp shrimp and a dipping sauce. Tips ×1.35 for 2 min.', 10, 1.35, 1, 120, '🍤'),
      cold('sh-miso', 'Miso Soup', 'Warm and salty with a few cubes of tofu. Sprint +10% for 90 s.', 3, '🍵'),
      gear('sh-soy', 'Fish-Shaped Soy Sauce Bottle', 'The tiny red cap is the best part. Collectible.', 1, [2, 'Soy Cat']),
    ],
  },
  'fm2-yogurtland': {
    title: 'Yogurtland',
    sub: 'Fashion Show food court, Level 3 • Self-serve frozen yogurt • Priced by the ounce • Toppings bar',
    greeting: 'Grab a cup, pull the handles, top it however you like. We weigh it at the end.',
    bye: 'Sweet day',
    items: [
      cold('yl-tart', 'Original Tart Cup', 'The cold, tangy one. Brain freeze not included. Sprint +10% for 90 s.', 6, '🍦'),
      cold('yl-cake', 'Cake Batter with Mochi', 'Sprinkles on top, a chewy mochi at the bottom. Sprint +10% for 90 s.', 7, '🍨'),
      food('yl-boba', 'Strawberry Boba Cup', 'Strawberry yogurt and popping boba. Tips ×1.2 for 90 s.', 8, 1.2, 1, 90, '🍓'),
      gear('yl-spoon', 'Little Pink Spoon', 'A tiny spoon, kept for no reason. Collectible.', 0, [2, 'Spoon Cat']),
    ],
  },
  'fm2-zois': {
    title: 'Zoi’s Mediterranean',
    sub: 'Fashion Show food court, Level 3 • Gyro and steak pitas • Chicken shawarma • Greek fries',
    greeting: 'Yia sou! The gyro comes with tzatziki and paprika. The cat gets the paprika.',
    bye: 'Efharisto',
    items: [
      food('zo-gyro', 'Gyro Pita', 'Beef and lamb, tzatziki, tomato and onion, finished with paprika. Tips ×1.35 for 2 min.', 17, 1.35, 1, 120, '🥙', 'HOUSE GYRO'),
      food('zo-steak', 'Steak & Feta Pita', 'Sliced steak, crumbly feta and a squeeze of lemon. Tips ×1.4 for 2 min.', 19, 1.4, 1, 120, '🥙'),
      food('zo-shawarma', 'Chicken Shawarma Pita', 'Spit-roasted chicken with garlic sauce and pickles. Tips ×1.3 for 2 min.', 16, 1.3, 1, 120, '🥙'),
      food('zo-fries', 'Greek Fries', 'Fries under feta and oregano. Sprint +10% for 90 s.', 9, 1.15, 1.1, 90, '🍟'),
      gear('zo-eye', 'Evil Eye Charm', 'A blue glass eye that watches the other eyes. Collectible.', 4, [3, 'Eye Cat']),
    ],
  },
});
