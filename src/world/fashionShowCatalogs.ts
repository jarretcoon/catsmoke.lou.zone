import { CATALOGS } from '../shopCatalogs';
import { drink, food, item } from './northFrontCatalogs';

/*
 * Menus for the Fashion Show's Strip-level restaurant row (fashionShowFront.ts). Same shop dialog and
 * economy as every other store; prices are rounded 2026 Strip prices, the effects are cat logic.
 */

const SUB = 'Fashion Show Las Vegas • On the Strip';

Object.assign(CATALOGS, {
  'fs-happy-camper': {
    title: 'Happy Camper',
    sub: `${SUB} • Camp-themed cocktail bar • S'mores at the fire`,
    greeting: 'Welcome to camp! Grab a stool by the fire pit. Lou says the s’mores are the whole point.',
    bye: 'Lights out at ten, kitty',
    items: [
      drink('hc-smore-martini', 'S’mores Martini', 'Toasted marshmallow, chocolate, a graham rim. 🍹 for 3 min.', 18, 180, {}, 'HOUSE'),
      drink('hc-camp-mule', 'Campfire Mule', 'Smoked ginger beer in a copper mug. 🍹 for 2 min.', 16, 120),
      food('hc-pretzel', 'Trailhead Pretzel', 'Warm, with beer cheese. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🥨'),
      food('hc-smores', 'Fire Pit S’mores Kit', 'Roast them yourself, Lou will wait. Sprint +15% for 2 min.', 15, 1, 1.15, 120, '🔥'),
    ],
  },
  'fs-el-segundo-sol': {
    title: 'El Segundo Sol',
    sub: `${SUB} • Mexican kitchen & patio • Margaritas`,
    greeting: '¡Bienvenido! The patio has the best view of The Cloud. Chips are on the house.',
    bye: 'Hasta mañana',
    items: [
      drink('es-marg', 'Prickly Pear Margarita', 'Salt rim, a fat wedge of lime. 🍹 for 2 min.', 15, 120, {}, 'FROZEN'),
      food('es-tacos', 'Al Pastor Tacos', 'Charred pineapple, onion, cilantro. Tips ×1.3 for 2 min.', 17, 1.3, 1, 120, '🌮', 'LOU’S PICK'),
      food('es-guac', 'Table-Side Guacamole', 'Mashed at the table. Sprint +15% for 2 min.', 14, 1, 1.15, 120, '🥑'),
      food('es-elote', 'Street Corn', 'Cotija, lime, chili. Tips ×1.15 for 90 s.', 9, 1.15, 1, 90, '🌽'),
    ],
  },
  'fs-maggianos': {
    title: 'Maggiano’s Little Italy',
    sub: `${SUB} • Family-style Italian • Red-sauce classics`,
    greeting: 'Benvenuti! Family style: every plate is meant for a table. Lou is a table of one.',
    bye: 'Mangia, mangia',
    items: [
      food('mg-rigatoni', 'Rigatoni D', 'Spicy sausage, mushrooms, a cream-tomato sauce. Tips ×1.35 for 2 min.', 26, 1.35, 1, 120, '🍝', 'FAMILY STYLE'),
      food('mg-parm', 'Chicken Parmesan', 'A plate-sized cutlet under melted mozzarella. Tips ×1.3 for 2 min.', 29, 1.3, 1, 120, '🍗'),
      food('mg-cake', 'Triple-Layer Chocolate Cake', 'A slice the size of a hat box. Sprint +20% for 90 s.', 14, 1, 1.2, 90, '🍰'),
      drink('mg-chianti', 'Glass of Chianti', 'Dark and dry. 🍹 for 2 min.', 14, 120),
    ],
  },
  'fs-capital-grille': {
    title: 'The Capital Grille',
    sub: `${SUB} • Dry-aged steaks • A wine list as long as the Strip`,
    greeting: 'Good evening. Your table is ready, and the wine cellar is open.',
    bye: 'Thank you for dining with us',
    items: [
      food('cg-steak', 'Dry-Aged Bone-In Ribeye', 'Aged for 30 days and seared hot. Tips ×1.5 for 2 min.', 79, 1.5, 1, 120, '🥩', 'BIG SPENDER'),
      food('cg-lobster', 'Lobster Mac & Cheese', 'Cavatappi, a cream sauce, a whole claw. Tips ×1.35 for 2 min.', 34, 1.35, 1, 120, '🦞'),
      food('cg-brulee', 'Crème Brûlée', 'Cracked at the table. Sprint +15% for 90 s.', 14, 1, 1.15, 90, '🍮'),
      drink('cg-cab', 'Napa Cabernet', 'Poured from a decanter. 🍹 for 3 min.', 26, 180),
    ],
  },
  'fs-benihana': {
    title: 'Benihana',
    sub: `${SUB} • Teppanyaki tables • The onion volcano`,
    greeting: 'Irasshaimase! Take a seat at the grill. Watch your whiskers.',
    bye: 'Arigato',
    items: [
      food('bn-hibachi', 'Hibachi Chicken & Steak', 'Cooked in front of you, with the shrimp toss. Tips ×1.35 for 2 min.', 41, 1.35, 1, 120, '🍱', 'SHOW'),
      food('bn-fried-rice', 'Chef’s Fried Rice', 'The egg-crack, the scramble, the flame. Sprint +15% for 2 min.', 12, 1, 1.15, 120, '🍚'),
      food('bn-onion', 'Onion Soup', 'Clear broth, fried onion, mushroom. Tips ×1.1 for 90 s.', 7, 1.1, 1, 90, '🍲'),
      drink('bn-saketini', 'Saketini', 'Sake, lychee, a splash of soda. 🍹 for 2 min.', 14, 120),
    ],
  },
  'fs-calpao-gaucho': {
    title: 'Calpao Gaucho',
    sub: `${SUB} • Brazilian steakhouse • Fire-roasted rodízio`,
    greeting: 'Bem-vindo! The gauchos are carving. Flip the card to green and say when.',
    bye: 'Até logo',
    items: [
      food('cp-picanha', 'Picanha (All-You-Can-Carve)', 'Carved tableside off a skewer. Tips ×1.45 for 2 min.', 58, 1.45, 1, 120, '🥩', 'RODÍZIO'),
      food('cp-pao', 'Pão de Queijo', 'Warm cheese bread, a basket at a time. Sprint +15% for 2 min.', 9, 1, 1.15, 120, '🧀'),
      food('cp-banana', 'Fried Bananas', 'Cinnamon and brown sugar. Tips ×1.1 for 90 s.', 8, 1.1, 1, 90, '🍌'),
      drink('cp-caipirinha', 'Caipirinha', 'Cachaça, lime and crushed ice. 🍹 for 2 min.', 15, 120),
    ],
  },
  'fs-ra-sushi': {
    title: 'RA Sushi Bar & Restaurant',
    sub: `${SUB} • Sushi, rolls & happy hour • Lounge`,
    greeting: 'Welcome to RA. Happy hour never really ends on the Strip.',
    bye: 'Domo arigato',
    items: [
      food('ra-roll', 'Crunchy Roll', 'Shrimp tempura, eel sauce, a crunch Lou can hear. Tips ×1.3 for 2 min.', 15, 1.3, 1, 120, '🍣', 'LOU’S PICK'),
      food('ra-edamame', 'Salted Edamame', 'Warm, in the pod. Sprint +10% for 90 s.', 7, 1, 1.1, 90, '🫛'),
      food('ra-tuna', 'Spicy Tuna Roll', 'Chili mayo and cucumber. Tips ×1.25 for 2 min.', 14, 1.25, 1, 120, '🍣'),
      drink('ra-lychee', 'Lychee Martini', 'Pale and sweet. 🍹 for 2 min.', 13, 120),
    ],
  },
  'fs-boulevard-bbq': {
    title: 'Boulevard Barbeque & Wings',
    sub: `${SUB} • Smoked on site • Wings by the dozen`,
    greeting: 'Come on in. The brisket has been on since four this morning.',
    bye: 'Y’all come back',
    items: [
      food('bb-brisket', 'Smoked Brisket Plate', 'Twelve hours over hickory. Tips ×1.4 for 2 min.', 24, 1.4, 1, 120, '🍖', 'SMOKED'),
      food('bb-wings', 'Dry-Rub Wings (12)', 'Smoky and a little sticky. Sprint +15% for 2 min.', 17, 1, 1.15, 120, '🍗'),
      food('bb-mac', 'Burnt-End Mac', 'Pasta shells folded around brisket ends. Tips ×1.25 for 2 min.', 13, 1.25, 1, 120, '🧀'),
      drink('bb-tea', 'Sweet Tea', 'The sweetest thing on the Strip. 🍹 for 90 s.', 5, 90),
    ],
  },
  'fs-davidoff': {
    title: 'Davidoff of Geneva',
    sub: `${SUB} • Fine cigars & humidors • Geneva since 1911`,
    greeting: 'Good afternoon. The humidor is walk-in; please mind the cat’s whiskers.',
    bye: 'À bientôt',
    items: [
      item('dv-cigar', 'Smokes', 'Davidoff Nicaragua Robusto', 'A hand-rolled cigar. +6 smokes for the stash (Lou rations them).', 22, { smokes: 6 }, 'HUMIDOR'),
      item('dv-box', 'Smokes', 'Box of Davidoff Cigarillos', '+30 smokes in a hinged cedar box.', 55, { smokes: 30 }),
      item('dv-cutter', 'Accessories', 'Gold Cigar Cutter', 'A guillotine in a velvet pouch. Collectible.', 85, { collect: true, degen: [6, 'Humidor Hound'] }),
      item('dv-lighter', 'Accessories', 'Table Lighter', 'A weighty brass lighter. Collectible.', 60, { collect: true, degen: [4, 'Flame Keeper'] }),
    ],
  },
  'fs-dunkin': {
    title: 'Dunkin’',
    sub: `${SUB} • Coffee, donuts & breakfast sandwiches`,
    greeting: 'What can I get started for you? The line moves fast.',
    bye: 'Have a Dunkin’ day',
    items: [
      drink('dk-iced', 'Iced Coffee (Large)', 'Cold, sweet and loud. Sprint +15% for 2 min.', 5, 0, { speed: 1.15, secs: 120, icon: '🧊' }, 'RUN'),
      food('dk-donut', 'Boston Kreme Donut', 'Chocolate on top, custard in the middle. Tips ×1.15 for 90 s.', 2, 1.15, 1, 90, '🍩'),
      food('dk-wake', 'Wake-Up Wrap', 'Egg and cheese in a tortilla. Sprint +10% for 2 min.', 4, 1, 1.1, 120, '🌯'),
      drink('dk-hot', 'Hot Coffee', 'Black, no sugar, no nonsense. 🍹 for 90 s.', 3, 90),
    ],
  },
  'fs-fat-tuesday': {
    title: 'Fat Tuesday',
    sub: `${SUB} • Frozen daiquiris to go • A yard-long souvenir cup`,
    greeting: 'Laissez les bons temps rouler! Pick a flavor, any flavor, any time.',
    bye: 'Laissez les bons temps rouler',
    items: [
      drink('ft-yard', '190 Octane (Yard Cup)', 'The signature, in a souvenir yard. 🍹 for 4 min.', 18, 240, {}, 'YARD'),
      drink('ft-hurr', 'Frozen Hurricane', 'Rum, passion fruit and a cherry. 🍹 for 3 min.', 13, 180),
      drink('ft-daq', 'Strawberry Daiquiri', 'Brain-freeze strawberry. 🍹 for 2 min.', 10, 120),
      item('ft-beads', 'Merch', 'Mardi Gras Beads', 'Purple, green and gold. Collectible.', 6, { collect: true, degen: [3, 'Bead Collector'] }),
    ],
  },
});
