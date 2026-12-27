import type { AbcItem } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';

/* What Allegiant Stadium sells: the team store under the north steps, the counters on the concourse, the bar at the foot of the torch (districts/stadiumHalls.ts). Same dialog and economy as every other shop. */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);
const keep = (id: string, cat: string, name: string, desc: string, price: number, degen?: [number, string], tag?: string) => item(id, cat, name, `${desc} Collectible.`, price, { collect: true, ...(degen ? { degen } : {}) }, tag);

Object.assign(CATALOGS, {
  'stadium-store': {
    title: 'Team Store',
    sub: 'Allegiant Stadium • silver, black, and that is the whole rack',
    greeting: 'We have extra small. We have it for you.',
    bye: 'Wear it Sunday',
    items: [
      keep('sts-paw', 'To wave', 'Foam Paw', 'Bigger than he is. It points up, whatever the score.', 20, [8, 'Number One Fan'], 'LOU’S PICK'),
      keep('sts-cap', 'To wear', 'Black Cap', 'Holes for ears are his own work.', 38),
      keep('sts-jersey', 'To wear', 'Very Small Jersey', 'Number 00. On the back it says CAT.', 95, [15, 'Game Day Cat']),
      keep('sts-towel', 'To wave', 'Rally Towel', 'For waving, or for a nap in the third quarter.', 15),
      keep('sts-ball', 'To chase', 'Mini Football', 'Fits under any couch, and will.', 25),
      keep('sts-turf', 'To chew', 'Square Inch of Turf', 'In a glass box with a certificate. He would like the lid off.', 30),
    ],
  },
  'stadium-grill': {
    title: 'Fourth and Short Rib',
    sub: 'Main concourse • the line moves in both directions',
    greeting: 'Next! Down here? Oh. Next!',
    bye: 'Napkins are by the column',
    items: [
      food('stg-dog', 'Grill', 'Stadium Hot Dog', 'Boiled, then grilled, then forgiven. Tips ×1.2 for 3 min.', 14, 1.2, 1, 180, '🌭'),
      food('stg-nachos', 'Grill', 'Nachos in a Helmet', 'The helmet is his now. Tips ×1.3 for 3 min.', 17, 1.3, 1, 180, '🧀', 'LOU’S PICK'),
      food('stg-rib', 'Grill', 'Short Rib on a Bun', 'It fell off the bone and then off the counter. Tips ×1.35 for 4 min.', 21, 1.35, 1, 240, '🍖'),
      food('stg-pretzel', 'Grill', 'Pretzel the Size of Lou', 'He slept in the middle hole for a while. Tips ×1.15 for 3 min.', 12, 1.15, 1, 180, '🥨'),
      food('stg-peanuts', 'Grill', 'Bag of Peanuts', 'Shells go on the floor. It is allowed here. Sprint +8% for 2 min.', 9, 1, 1.08, 120, '🥜'),
    ],
  },
  'stadium-beer': {
    title: 'Two Minute Warning',
    sub: 'Main concourse • two a person, one a cat',
    greeting: 'ID? Whiskers count.',
    bye: 'Last call is when I say it is',
    items: [
      food('stb-tall', 'Cold', 'Tall Can', 'Twenty-five ounces. He needs both arms and a wall. Tips ×1.25 for 3 min.', 18, 1.25, 1, 180, '🍺', 'HOUSE'),
      food('stb-draft', 'Cold', 'Draft Beer', 'Poured from the bottom up. He watched it three times. Tips ×1.2 for 3 min.', 16, 1.2, 1, 180, '🍻'),
      food('stb-frozen', 'Cold', 'Frozen Black and Silver', 'Tastes of lime and of regret in the morning. Tips ×1.35 for 3 min.', 22, 1.35, 1, 180, '🍹'),
      food('stb-seltzer', 'Cold', 'Hard Seltzer', 'Somebody whispered a mango over it. Tips ×1.15 for 2 min.', 15, 1.15, 1, 120, '🥫'),
      food('stb-water', 'Cold', 'Bottled Water', 'Eight dollars, and they keep the cap. Sprint +10% for 2 min.', 8, 1, 1.1, 120, '💧'),
    ],
  },
  'stadium-tacos': {
    title: 'Blitz Tacos',
    sub: 'Main concourse • three to an order, all of them loaded',
    greeting: 'Fish? For you, always fish.',
    bye: 'Lick the paper',
    items: [
      food('stt-fish', 'Tacos', 'Fish Tacos', 'He ate the fish and left the tacos. Tips ×1.35 for 4 min.', 16, 1.35, 1, 240, '🐟', 'LOU’S PICK'),
      food('stt-asada', 'Tacos', 'Carne Asada Tacos', 'Smoke, lime, and a run on the outside. Tips ×1.3 for 3 min.', 17, 1.3, 1, 180, '🌮'),
      food('stt-elote', 'Sides', 'Elote', 'Corn on a stick. The stick lasted longer. Tips ×1.15 for 3 min.', 11, 1.15, 1, 180, '🌽'),
      food('stt-quesa', 'Sides', 'Quesadilla', 'Folded once, gone twice. Tips ×1.2 for 3 min.', 15, 1.2, 1, 180, '🫓'),
      food('stt-horchata', 'Cold', 'Horchata', 'Rice milk with cinnamon on his nose. Sprint +12% for 2 min.', 9, 1, 1.12, 120, '🥛'),
    ],
  },
  'stadium-pizza': {
    title: 'Offside Slice',
    sub: 'Main concourse • sold by the slice, dropped by the slice',
    greeting: 'Careful, it is hotter than the seats at noon.',
    bye: 'Fold it, do not wear it',
    items: [
      food('stz-cheese', 'Slices', 'Cheese Slice', 'It hung over the plate on three sides. Tips ×1.2 for 3 min.', 12, 1.2, 1, 180, '🍕'),
      food('stz-pep', 'Slices', 'Pepperoni Slice', 'He took them off one by one, in order. Tips ×1.25 for 3 min.', 13, 1.25, 1, 180, '🍕', 'LOU’S PICK'),
      food('stz-pie', 'Whole', 'Whole Pie', 'Eight slices, one cat, no witnesses. Tips ×1.5 for 5 min.', 42, 1.5, 1, 300, '🫓'),
      food('stz-knots', 'Sides', 'Garlic Knots', 'Nobody sat next to him after. Tips ×1.1 for 3 min.', 9, 1.1, 1, 180, '🧄'),
      food('stz-lemonade', 'Cold', 'Frozen Lemonade', 'A headache with a straw in it. Sprint +12% for 2 min.', 10, 1, 1.12, 120, '🍋'),
    ],
  },
  'stadium-smokes': {
    title: 'Halftime Smokes',
    sub: 'Main concourse • light them outside, says a very small sign',
    greeting: 'The usual? Everybody has a usual.',
    bye: 'South gate, past the grass',
    items: [
      item('stk-pack', 'Smokes', 'Pack of Cigarettes', '+20 smokes, at stadium prices.', 19, { smokes: 20 }),
      item('stk-menthol', 'Smokes', 'Pack of Menthols', '+20 smokes. Cool as the third row in December.', 19, { smokes: 20 }),
      item('stk-carton', 'Smokes', 'Season Carton', '+200 smokes. One for every play he slept through.', 160, { smokes: 200 }, 'BEST VALUE'),
      item('stk-cigar', 'Smokes', 'Victory Cigar', 'You buy it before you know. +5 smokes.', 25, { smokes: 5, degen: [10, 'Lit It Early'] }, 'LOU’S PICK'),
      keep('stk-lighter', 'Lighters', 'Silver Lighter', 'Engraved with a torch. Works one time in three.', 8),
    ],
  },
  'stadium-torch': {
    title: 'The Torch Bar',
    sub: 'The club level • ninety feet of fire over the ice machine',
    greeting: 'Seat is yours. The torch is not a scratching post.',
    bye: 'Best window in the valley',
    items: [
      food('sth-old', 'Cocktails', 'Smoked Old Fashioned', 'They light a plank under it. He asked for the plank. Tips ×1.45 for 4 min.', 24, 1.45, 1, 240, '🥃', 'LOU’S PICK'),
      food('sth-silver', 'Cocktails', 'Silver Fizz', 'Gin, egg white, a mustache. Tips ×1.35 for 4 min.', 22, 1.35, 1, 240, '🍸'),
      food('sth-black', 'Cocktails', 'Black Velvet', 'Stout with champagne on top. It cannot decide either. Tips ×1.4 for 4 min.', 23, 1.4, 1, 240, '🥂'),
      food('sth-coffee', 'Hot', 'Late Drive Coffee', 'For cats who are here until the fourth quarter. Sprint +20% for 3 min.', 9, 1, 1.2, 180, '☕'),
      food('sth-shrimp', 'Plates', 'Shrimp Cocktail', 'Six shrimp in a glass. The glass came back empty before the plate landed. Tips ×1.4 for 4 min.', 26, 1.4, 1, 240, '🦐'),
      keep('sth-swizzle', 'Gifts', 'Torch Swizzle Stick', 'Metal, bent at the top, warm to the touch.', 6),
    ],
  },
});
