// What the houses of src/districts/townHousesPlan.ts sell that have a counter of their own (the hotels have a front desk's menu: mallCatalogs.ts).
import { CATALOGS } from '../shopCatalogs';
import { drink, food, item, keep } from './smallCasinoCatalogs';

Object.assign(CATALOGS, {
  'carson-kitchen': {
    title: 'Carson Kitchen', sub: 'John E. Carson Building • 124 South 6th', greeting: 'A stool at the counter? Up you get', bye: 'Lick the plate. Everybody does',
    items: [
      food('ck-skins', 'Crispy Chicken Skins', 'With smoked honey. He would like the rest of the chicken too. Tips ×1.5 for 110 s.', 12, 1.5, 1, 110, '🍗', 'LOU’S PICK'),
      food('ck-eggs', 'Deviled Eggs', 'Three of them, with caviar on. Tips ×1.4 for 90 s.', 11, 1.4, 1, 90, '🥚'),
      food('ck-burger', 'Butter Burger', 'Exactly what it says. Tips ×1.6 for 100 s.', 17, 1.6, 1, 100, '🍔'),
      drink('ck-highball', 'House Highball', 'Tall, cold, on a paper mat. 🍹 for 80 s.', 13, 80),
      keep('ck-napkin', 'Linen Napkin', 'It was going to the laundry anyway.', 6),
    ],
  },
  bunkhouse: {
    title: 'Bunkhouse Saloon', sub: '124 South 11th • live music, video poker', greeting: 'Band is on at nine. Or ten', bye: 'Mind the wagon wheel',
    items: [
      drink('bh-can', 'Tall Can', 'Out of a tub of ice. 🍹 for 45 s.', 5, 45, {}, 'LOU’S PICK'),
      drink('bh-whiskey', 'Bunkhouse Whiskey', 'Two fingers. Lou has no fingers, so: two paws. 🍹 for 90 s.', 10, 90),
      food('bh-tots', 'Basket of Tots', 'Shared with the band, not by choice. Tips ×1.3 for 80 s.', 7, 1.3, 1, 80, '🥔'),
      keep('bh-shirt', 'Bunkhouse Band Shirt', 'Every band that played here in one very small print.', 28, [22, 'I Was at the Bunkhouse']),
      item('bh-pack', 'Smokes', 'Pack From the Bar', '+20 smokes. The yard is that way.', 12, { smokes: 20 }),
    ],
  },
  justice: {
    title: 'Regional Justice Center', sub: '200 Lewis Avenue • lobby stand', greeting: 'Everything out of your pockets, please. Oh. No pockets', bye: 'Court is adjourned. So is lunch',
    items: [
      food('jc-coffee', 'Courthouse Coffee', 'It has been on the plate since the first case. Tips ×1.3 for 90 s.', 4, 1.3, 1, 90, '☕'),
      food('jc-pretzel', 'Recess Pretzel', 'Ten minutes, the judge said. Tips ×1.4 for 80 s.', 6, 1.4, 1, 80, '🥨', 'LOU’S PICK'),
      keep('jc-sticker', 'VISITOR Sticker', 'With the date and a drawing of a cat, because the machine asked for a photo.', 3),
      keep('jc-copy', 'Certified Copy', 'Of a blank page. Stamped twice.', 10, [22, 'Friend of the Court']),
    ],
  },
  'mgm-conference': {
    title: 'MGM Grand Conference Center', sub: 'Koval Lane • registration desk', greeting: 'Badge? No badge. Name, then', bye: 'Your next session is in the other building',
    items: [
      keep('mc-badge', 'Conference Badge', 'It says ATTENDEE and, under that, CAT. Every door opens a little faster.', 25, [22, 'Keynote Speaker, Probably']),
      food('mc-coffee', 'Break Coffee', 'Out of a silver urn, between 10:15 and 10:30 only. Tips ×1.3 for 90 s.', 5, 1.3, 1, 90, '☕'),
      food('mc-danish', 'The Last Danish', 'Four hundred people saw it. One of them was fast. Tips ×1.5 for 90 s.', 6, 1.5, 1, 90, '🥐', 'LOU’S PICK'),
      keep('mc-tote', 'Tote Bag', 'There is another tote bag inside.', 8),
    ],
  },
  'caesars-studios': {
    title: 'Caesars Entertainment Studios', sub: 'Audience desk', greeting: 'Studio audience? Stand on the tape', bye: 'Clap when the light says so',
    items: [
      keep('cs-seat', 'Seat in the Audience', 'Third row. The camera likes him.', 20, [22, 'As Seen on TV']),
      keep('cs-card', 'Cue Card', 'It says APPLAUSE. He would settle for treats.', 7),
      keep('cs-tape', 'Roll of Floor Tape', 'Pink. Every mark on the floor is his now.', 5),
      food('cs-craft', 'Craft Table Plate', 'Turkey, mostly. Tips ×1.4 for 90 s.', 9, 1.4, 1, 90, '🦃', 'LOU’S PICK'),
    ],
  },
  'ocha-thai': {
    title: 'Ocha Thai', sub: '1201 South Las Vegas Boulevard', greeting: 'How spicy? One to ten', bye: 'Next time, a six',
    items: [
      food('oc-pad', 'Pad Thai With Shrimp', 'He gets the shrimp. The noodles get him. Tips ×1.5 for 100 s.', 14, 1.5, 1, 100, '🍜', 'LOU’S PICK'),
      food('oc-soup', 'Tom Yum Soup', 'Level four. His whiskers curl. Tips ×1.4 for 90 s.', 11, 1.4, 1, 90, '🍲'),
      drink('oc-tea', 'Thai Iced Tea', 'The same orange as the evening. 🍹 for 40 s.', 5, 40, {}),
      keep('oc-spoon', 'Soup Spoon', 'White, deep, a good bed for a very small cat.', 6),
    ],
  },
  'viva-chapel': {
    title: 'Viva Las Vegas Wedding Chapel', sub: '1205 South Las Vegas Boulevard • walk-ins welcome', greeting: 'Which theme? We have all of them', bye: 'You may now pet the cat',
    items: [
      keep('vv-vows', 'Vows by Elvis', 'He sings them. It takes longer.', 60, [30, 'Blessed by the King']),
      keep('vv-veil', 'Very Small Veil', 'It stays on for almost a minute.', 18),
      keep('vv-photo', 'Strip of Four Photographs', 'In three of them he is looking elsewhere.', 12),
      keep('vv-rose', 'Rose From the Garden', 'Silk. It has been to four hundred weddings.', 6),
    ],
  },
  'corner-superstore': {
    title: 'Superstore', sub: '1141 South Las Vegas Boulevard', greeting: 'Just the postcards again?', bye: 'Mind the step',
    items: [
      keep('cu-card', 'Postcard of the Boulevard', 'He is on it, bottom left, if you know where to look.', 2),
      keep('cu-shades', 'Sunglasses', 'Sized for a person. He wears one lens.', 14, [14, 'Too Cool for Fremont']),
      keep('cu-cells', 'Four Batteries', 'AA. For the remote.', 7),
      food('cu-mints', 'Tin of Mints', 'Tips ×1.2 for 60 s.', 3, 1.2, 1, 60, '🍬', 'LOU’S PICK'),
    ],
  },
  'siegel-convention': {
    title: 'Siegel Select', sub: '220 Convention Center Drive • extended stay', greeting: 'By the week or by the nap?', bye: 'Same time next week',
    items: [
      keep('sgl-key', 'Weekly Key', 'Good for seven days. He plans to sleep six.', 24, [14, 'Extended Stay']),
      drink('sgl-pop', 'Can From the Lobby Machine', 'Orange, like the pillar. 🍹 for 40 s.', 3, 40, {}),
      food('sgl-noodle', 'Cup of Noodles', 'Ready in three minutes. He gave it one. Tips ×1.25 for 90 s.', 3, 1.25, 1, 90, '🍜', 'LOU’S PICK'),
      keep('sgl-map', 'Map to the Convention Center', 'Four hundred steps for a person. Nine hundred for him.', 2),
    ],
  },
  'alexis-park': {
    title: 'Alexis Park Resort', sub: '375 East Harmon Avenue • all suites, no casino', greeting: 'No slot machines. Is that all right?', bye: 'Mind the peacocks. There are none',
    items: [
      keep('alx-key', 'Villa Key', 'Two floors, one fireplace, three pools outside.', 45, [18, 'Villa Life']),
      food('alx-club', 'Club Sandwich by the Pool', 'He takes the bacon and leaves the club. Tips ×1.5 for 2 min.', 16, 1.5, 1, 120, '🥪', 'LOU’S PICK'),
      drink('alx-wine', 'House White, Six Dollars', 'Happy hour, every night. 🍹 for 75 s.', 6, 75, {}),
      keep('alx-fan', 'Paper Fan', 'The shape from the sign. It moves; he hunts it.', 8),
    ],
  },
  elysian: {
    title: 'Elysian', sub: 'Hughes Center • lobby coffee bar', greeting: 'Are you a resident, or a resident’s cat?', bye: 'The gym is on two',
    items: [
      drink('ely-latte', 'Lobby Latte', 'A leaf on top, like the sign. Sprint feels easy. 🍹 for 45 s.', 5, 45, {}, 'LOU’S PICK'),
      food('ely-bar', 'Granola Bar', 'From the bowl by the gym. Tips ×1.2 for 80 s.', 3, 1.2, 1, 80, '🥣'),
      keep('ely-fob', 'Key Fob', 'Opens the pool, the gym and one very surprised neighbour.', 25, [16, 'Resident']),
      keep('ely-ball', 'Tennis Ball', 'Bright green. There is no court. Nobody can explain it.', 4),
    ],
  },
  'courtyard-convention': {
    title: 'Courtyard by Marriott', sub: '3275 Paradise Road • the Bistro in the lobby', greeting: 'Here for the convention, or for the courtyard?', bye: 'The pool is through there',
    items: [
      drink('cyc-coffee', 'Bistro Coffee', 'Sprint feels easy. 🍹 for 45 s.', 4, 45, {}, 'LOU’S PICK'),
      food('cyc-turkey', 'Turkey Sandwich', 'He opens it, takes the turkey, closes it. Tips ×1.4 for 2 min.', 13, 1.4, 1, 120, '🥪'),
      keep('cyc-key', 'Key Card', 'Second floor, garden side. He asked for the garden side.', 38, [16, 'Garden View']),
      keep('cyc-badge', 'Lost Convention Badge', 'It says Gary, Regional Sales. He wears it well.', 4),
    ],
  },
  'residence-convention': {
    title: 'Residence Inn', sub: '3225 Paradise Road • suites with a fireplace', greeting: 'Staying a week? A month?', bye: 'Breakfast is at half past six',
    items: [
      keep('ric-key', 'Suite Key', 'A kitchen, a fireplace, a stair of its own. He lives by the fireplace.', 42, [18, 'In Residence']),
      food('ric-waffle', 'Breakfast Waffle', 'He gets the corner with the syrup. Tips ×1.4 for 2 min.', 8, 1.4, 1, 120, '🧇', 'LOU’S PICK'),
      keep('ric-log', 'Fireplace Log', 'Burns for three hours. So does he.', 6),
      drink('ric-juice', 'Little Orange Juice', 'Gone in one lap. 🍹 for 35 s.', 3, 35, {}),
    ],
  },
  'hilton-karen': {
    title: 'Hilton Grand Vacations', sub: '455 Karen Avenue', greeting: 'Do you have ninety minutes for a tour?', bye: 'We will call you',
    items: [
      keep('hgk-tour', 'Seat on the Tour', 'Ninety minutes. He slept for eighty eight and got the gift.', 5, [20, 'Survived the Tour']),
      keep('hgk-week', 'One Fifty-Second of a Suite', 'The third week of February, for ever.', 190, [40, 'Part Owner']),
      food('hgk-cookies', 'Sales Office Cookies', 'Take two. They want you to. Tips ×1.25 for 90 s.', 2, 1.25, 1, 90, '🍪', 'LOU’S PICK'),
      keep('hgk-towel', 'Pool Towel', 'Blue and white. Still warm.', 9),
    ],
  },
  'desert-rose': {
    title: 'Desert Rose Resort', sub: '5051 Duke Ellington Way', greeting: 'Wine hour is at five. It is always nearly five', bye: 'Smell the roses',
    items: [
      keep('dsr-key', 'Villa Key', 'Three rooms, one balcony, no slot machines.', 40, [18, 'Desert Rose']),
      drink('dsr-red', 'Glass of House Red', 'Free at five. It is a quarter to. 🍹 for 75 s.', 6, 75, {}, 'LOU’S PICK'),
      food('dsr-plate', 'Cheese Plate', 'He looks after the cheese. You may have the plate. Tips ×1.5 for 2 min.', 12, 1.5, 1, 120, '🧀'),
      keep('dsr-rose', 'A Red Rose', 'From the wall by the drive. Nobody saw.', 3),
    ],
  },
  'towneplace-stadium': {
    title: 'TownePlace Suites', sub: '4920 Dean Martin Drive • across the freeway from the Strip', greeting: 'Here for the game?', bye: 'Go team',
    items: [
      keep('tpl-key', 'Suite Key', 'With a stove. He has plans.', 36, [15, 'Home Team']),
      food('tpl-dog', 'Hot Dog off the Patio Grill', 'Guests cook, he supervises. Tips ×1.4 for 2 min.', 6, 1.4, 1, 120, '🌭', 'LOU’S PICK'),
      drink('tpl-lemon', 'Pitcher of Lemonade', 'For the table. He is the table. 🍹 for 60 s.', 7, 60, {}),
      keep('tpl-foam', 'Foam Finger', 'Silver and black. Bigger than the cat.', 14),
    ],
  },
  'staybridge-stadium': {
    title: 'Staybridge Suites', sub: '5735 Dean Martin Drive', greeting: 'The evening social starts at five', bye: 'Take a cookie with you',
    items: [
      keep('sts-key', 'Studio Key', 'Fourth floor, a balcony over the freeway. He counts trucks.', 37, [15, 'Long Stay']),
      food('sts-social', 'Plate From the Social', 'Meatballs. Seven went out, two arrived. Tips ×1.45 for 2 min.', 7, 1.45, 1, 120, '🍽️', 'LOU’S PICK'),
      drink('sts-tea', 'Iced Tea', 'No sugar, two ice cubes, one paw. 🍹 for 45 s.', 3, 45, {}),
      keep('sts-cards', 'Deck of Cards', 'From the shelf with the board games. The queen is missing.', 5),
    ],
  },
  'cabana-suites': {
    title: 'El Cortez Cabana Suites', sub: 'Ogden Avenue • across from the El Cortez', greeting: 'Green tile, pink neon, clean towels', bye: 'The casino is right across the street',
    items: [
      keep('cbs-key', 'Cabana Key', 'Third floor, the balcony behind the palm. He can climb down.', 39, [16, 'Cabana Cat']),
      keep('cbs-robe', 'Pink Robe', 'It drags behind him like a train.', 19),
      drink('cbs-fizz', 'Lobby Fizz', 'Gin, lime, one small umbrella. 🍹 for 60 s.', 9, 60, {}, 'LOU’S PICK'),
      item('cbs-pack', 'Smokes', 'Pack From the Night Desk', '+20 smokes. She slides it over without a word.', 12, { smokes: 20 }),
    ],
  },
  'the-venue': {
    title: 'The Venue', sub: '750 Fremont Street • show tonight', greeting: 'Stamp on the paw, or on the ear?', bye: 'Coat check closes at two',
    items: [
      drink('vnu-tall', 'Tall Pour at the Loggia', 'You drink it over the street. 🍹 for 70 s.', 12, 70, {}, 'LOU’S PICK'),
      drink('vnu-water', 'Water, Six Dollars', 'It is water. 🍹 for 30 s.', 6, 30, {}),
      food('vnu-slider', 'Three Sliders', 'He takes the middle ones out and leaves the bread. Tips ×1.4 for 2 min.', 13, 1.4, 1, 120, '🍔'),
      keep('vnu-pass', 'All Access Pass', 'On a string. Nobody asks a cat for one anyway.', 45, [20, 'All Access']),
    ],
  },
  'eleventh-street-records': {
    title: '11th Street Records', sub: '1023 Fremont Street • new, used and loud', greeting: 'Paws off the sleeves, please', bye: 'Side B is better',
    items: [
      keep('esr-lp', 'Lounge Record, Used', 'One scratch. It is not from him.', 8, [8, 'Crate Digger']),
      keep('esr-first', 'First Pressing', 'Songs for Smoking Cats, volume one. Sealed.', 60, [24, 'First Pressing']),
      keep('esr-45', 'A 45 With No Label', 'Nobody knows what is on it. Somebody hums it anyway.', 3),
      item('esr-booth', 'An Hour in the', 'Listening Booth', '+18 smokes. The ashtray is by the headphones.', 10, { smokes: 18 }, 'LOU’S PICK'),
    ],
  },
  'element-symphony-park': {
    title: 'Element • AC Hotel', sub: 'Symphony Park • 330 South Grand Central', greeting: 'Left for one hotel, right for the other', bye: 'The concert hall is across the lawn',
    items: [
      keep('els-key', 'Key to Either Hotel', 'Nobody at the desk is sure which. It opens a door.', 41, [18, 'Guest of Both']),
      drink('els-gin', 'Gin and Tonic, Spanish Style', 'In a glass as big as his head. 🍹 for 70 s.', 12, 70, {}, 'LOU’S PICK'),
      food('els-tapas', 'Three Small Plates', 'He asked for one large one. Tips ×1.5 for 2 min.', 14, 1.5, 1, 120, '🍤'),
      keep('els-program', 'Concert Program', 'From the hall across the park. Second movement, he slept.', 6),
    ],
  },
  renaissance: {
    title: 'Renaissance Las Vegas', sub: '3400 Paradise Road • next to the convention center', greeting: 'Badge? Keynote? Coffee?', bye: 'Hall C is that way. So is everybody',
    items: [
      keep('rnl-badge', 'Exhibitor Badge', 'It says LOU, and under that, CAT. Every door opens.', 45, [20, 'Keynote Speaker']),
      drink('rnl-coffee', 'Convention Coffee', 'Gallons of it, since five. 🍹 for 45 s.', 6, 45, {}, 'LOU’S PICK'),
      food('rnl-box', 'Boxed Lunch', 'Turkey, an apple, a cookie. He leaves the apple. Tips ×1.4 for 2 min.', 15, 1.4, 1, 120, '🥪'),
      keep('rnl-tote', 'Free Tote Bag', 'Free at the booth. Here it costs money.', 5),
    ],
  },
  'blair-house': {
    title: 'Blair House Suites', sub: '344 East Desert Inn Road', greeting: 'Weekly, monthly, or until it blows over?', bye: 'The ice machine is on two',
    items: [
      keep('blh-month', 'A Month, Paid Up', 'A sofa, a stove, a balcony with one chair. His chair.', 120, [28, 'Monthly Resident']),
      keep('blh-pan', 'Pan From the Kitchenette', 'It has seen eggs. Only eggs.', 7),
      food('blh-eggs', 'Eggs at Midnight', 'He cooked them himself. Do not ask how. Tips ×1.4 for 2 min.', 4, 1.4, 1, 120, '🍳', 'LOU’S PICK'),
      item('blh-porch', 'An Hour on the', 'Balcony', '+16 smokes. The towers light up one by one.', 8, { smokes: 16 }),
    ],
  },
  'grand-desert': {
    title: 'Wyndham Grand Desert', sub: 'East Harmon Avenue • two pools, one waterfall', greeting: 'Checking in, or just wet?', bye: 'Towels go in the bin by the gate',
    items: [
      drink('gds-blend', 'Blended Thing, Blue', 'From the bar at the pool. His tongue stays blue. 🍹 for 70 s.', 11, 70, {}, 'LOU’S PICK'),
      food('gds-tacos', 'Poolside Tacos', 'Three. Fish. He does not share. Tips ×1.5 for 2 min.', 12, 1.5, 1, 120, '🌮'),
      keep('gds-towel', 'Pool Towel', 'Property of the resort. It says so four times.', 15),
      keep('gds-week', 'A Week in February', 'One seventh of a sofa, for life. He signed with a claw.', 99, [26, 'Owner, Week Six']),
    ],
  },
  'desert-blue': {
    title: 'Wyndham Desert Blue', sub: 'West Twain Avenue • the tower that bends', greeting: 'City side or mountain side?', bye: 'The blue lights stay on till four',
    items: [
      keep('dbl-key', 'Key to the Glass Floors', 'Up where the wall turns blue. He sees the whole Strip.', 49, [18, 'High Roller, Low Cat']),
      drink('dbl-spritz', 'Blue Hour Spritz', 'It matches the building. 🍹 for 65 s.', 12, 65, {}, 'LOU’S PICK'),
      food('dbl-flat', 'Flatbread by the Fire Pit', 'Thin, hot, gone. Tips ×1.45 for 2 min.', 13, 1.45, 1, 120, '🍕'),
      item('dbl-pack', 'Smokes', 'Pack From the Lobby Shop', '+20 smokes. Next to the sunscreen and the tiny bottles.', 13, { smokes: 20 }),
    ],
  },
  marriage: {
    title: 'Marriage License Bureau', sub: '201 East Clark • open till midnight', greeting: 'Both of you here? Good. Names, please', bye: 'Congratulations! The chapels are that way',
    items: [
      keep('ml-license', 'Marriage License', 'Good for one year, anywhere in Nevada. The chapel is extra.', 102, [22, 'Licensed to Wed']),
      keep('ml-pen', 'The Pen', 'Everybody signs with it. Nobody gives it back.', 5),
      keep('ml-rings', 'Two Practice Rings', 'Brass. Until the real ones come.', 12),
      item('ml-calm', 'Something for the', 'Nerves', '+15 smokes. Outside, please, both of you.', 9, { smokes: 15 }),
    ],
  },
});
