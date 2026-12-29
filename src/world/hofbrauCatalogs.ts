import { CATALOGS } from '../shopCatalogs';
import { drink, food, item, keep } from './smallCasinoCatalogs';

/* The menus of the Hofbräuhaus: the bar and the kitchen in the beer hall, the hut in the garden, the shop by the door. Prices rounded from its own cards. */
Object.assign(CATALOGS, {
  'hb-bar': {
    title: 'Hofbräuhaus Bar',
    sub: 'Brewed in Munich, poured on Paradise Road',
    greeting: 'Grüß Gott. One litre or one litre?',
    bye: 'Prost',
    items: [
      drink('hbb-original', 'Hofbräu Original, the Litre', 'Heavier than his head. 🍹 for 3 min.', 22, 180, {}, 'LOU’S PICK'),
      drink('hbb-dunkel', 'Dunkel, Half a Litre', 'Dark, and tastes of bread crust. 🍹 for 2 min.', 13, 120),
      drink('hbb-weizen', 'Hefeweizen', 'A tall glass with a cloud in it. 🍹 for 2 min.', 13, 120),
      drink('hbb-radler', 'Radler', 'Half beer, half lemonade, for somebody who drives. 🍹 for 60 s.', 12, 60),
      drink('hbb-schnapps', 'Cherry Schnapps', 'It comes with a paddle on the tray. Nobody explains the paddle. 🍹 for 2 min.', 9, 120),
      drink('hbb-water', 'Mineral Water', 'With more bubbles than he asked for. 🍹 for 15 s.', 4, 15),
    ],
  },
  'hb-kitchen': {
    title: 'The Kitchen',
    sub: 'Schnitzel, sausage, dumplings',
    greeting: 'Pretzels are out of the oven now.',
    bye: 'Guten Appetit',
    items: [
      food('hbk-pretzel', 'Giant Pretzel', 'Bigger than he is, with sweet mustard. Tips ×1.2 for 3 min.', 14, 1.2, 1, 180, '🥨', 'BAKED HERE'),
      food('hbk-schnitzel', 'Wiener Schnitzel', 'It hangs over both sides of the plate. Tips ×1.3 for 4 min.', 29, 1.3, 1, 240, '🍽️'),
      food('hbk-wurst', 'Sausage Platter', 'Four kinds on a bed of kraut. Faster for 3 min.', 26, 1, 1.15, 180, '🌭'),
      food('hbk-knuckle', 'Pork Knuckle', 'Crackling he can hear from the garden. Tips ×1.3 for 4 min.', 31, 1.3, 1, 240, '🍖'),
      food('hbk-strudel', 'Apple Strudel', 'Warm, in vanilla sauce. Faster for 2 min.', 12, 1, 1.12, 120, '🥧'),
    ],
  },
  'hb-garden': {
    title: 'The Garden Hut',
    sub: 'Under trees that never lose a leaf',
    greeting: 'It is always half past eight in here.',
    bye: 'Mind the fountain',
    items: [
      drink('hbg-original', 'Hofbräu Original, the Litre', 'Carried five at a time. 🍹 for 3 min.', 22, 180),
      drink('hbg-radler', 'Radler', 'For the thirsty and the careful. 🍹 for 60 s.', 12, 60),
      food('hbg-pretzel', 'Small Pretzel', 'He can get his head through it. Tips ×1.1 for 2 min.', 7, 1.1, 1, 120, '🥨'),
      food('hbg-obatzda', 'Obatzda', 'Cheese, butter, beer and paprika, for bread. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🧀'),
    ],
  },
  'hb-shop': {
    title: 'Hofbräuhaus Shop',
    sub: 'Steins, hats, hearts of gingerbread',
    greeting: 'The steins are real. Please hold them by the handle.',
    bye: 'Auf Wiedersehen',
    items: [
      keep('hbs-stein', 'The Litre Stein', 'Grey stoneware, blue crown.', 32, [6, 'Stein Lifter']),
      keep('hbs-hat', 'Hat with a Feather', 'Green felt. He carries it. The feather he has already chewed.', 38),
      keep('hbs-heart', 'Gingerbread Heart', 'Says ICH LIEB DICH in sugar. Not for eating, says the sugar.', 12),
      item('hbs-mustard', 'Food', 'Sweet Mustard, the Jar', 'For the next pretzel. Tips ×1.1 for 2 min.', 8, { tip: 1.1, speed: 1, secs: 120, icon: '🍯' }),
    ],
  },
});
