// More of the shops in the Boulevard's walls (shopfrontsPlan.ts): Treasure Island, the Palazzo's north arcade, Wynn and Encore, the Convention Center blocks, Sahara
// Avenue, Bellagio, the Cosmopolitan and Crystals, the Harmon to Tropicana blocks, Mandalay Bay and the road south. Places from the map data where it has them.
import type { Street } from './shopfrontsPlan.ts';

const JEWELS = ['#e8d8a8', '#c8f0ff', '#f0c8d8', '#ffffff', '#d8b84a'];
const SNACKS = ['#d8382a', '#2a6ab8', '#f2c230', '#2f8a4a', '#f4efe6'];

export const MORE_STREETS: readonly Street[] = [
  {
    id: 'hero-shopfronts-ti',
    zone: 'Treasure Island Village',
    origin: { x: 215, z: -1060 },
    site: { x0: 160, x1: 275, z0: -1160, z1: -975 },
    walls: [
      {
        left: [175.3, -986.9],
        right: [180.4, -997.5],
        fronts: [
          { label: 'Sirens’ Cove Margarita Bar', catalog: 'tv-margarita-sirens', hint: 'frozen margaritas by the water', sign: 'SIRENS’ COVE', sub: 'MARGARITA BAR', font: 'slab', w: 5, wall: '#0b5a5a', ink: '#8af0e4', board: '#083f42', awning: ['#1f8f88', '#f4efe6'], goods: 'counter', paint: ['#58e8d8', '#f0f8a0', '#ff9ec0'], room: '#a8fff0' },
          { label: 'Jolly Roger Margarita Bar', catalog: 'tv-margarita-jolly', hint: 'pirate margaritas and rum runners', sign: 'JOLLY ROGER', sub: 'MARGARITA BAR', font: 'slab', w: 5, wall: '#2a0e22', ink: '#ff8ab0', board: '#1c0816', awning: ['#c83a6a', '#2a0e22'], goods: 'counter', paint: ['#ff5a8a', '#f2c230', '#58e8d8'], room: '#ffb0c8' },
        ],
      },
      {
        left: [180.4, -997.5],
        right: [186.4, -1007],
        fronts: [{ label: 'Señor Frog’s', catalog: 'tv-senor-frogs', hint: 'yard-long margaritas on the terrace', sign: 'SEÑOR FROG’S', sub: 'FUN  •  FOOD  •  DRINKS', font: 'heavy', w: 10, tall: 3.4, wall: '#c8661a', ink: '#ffffff', board: '#1e8a3a', awning: ['#e87a1c', '#f4efe6'], goods: 'tables', paint: ['#1e8a3a', '#f2c230', '#e84a2a'], room: '#ffd890' }],
      },
      {
        left: [186.4, -1007],
        right: [192.4, -1017.8],
        fronts: [{ label: 'Gilley’s Saloon', catalog: 'tv-gilleys', hint: 'brisket, boots, a mechanical bull', sign: 'GILLEY’S', sub: 'SALOON, DANCE HALL & BAR-B-QUE', font: 'slab', w: 10, tall: 3.4, wall: '#4a1a10', ink: '#ffc860', board: '#2e0f08', awning: ['#6a3018', '#6a3018'], goods: 'tables', paint: ['#8a4a1a', '#c8a23a', '#a8281c'], room: '#ffb868' }],
      },
      {
        left: [255.1, -1125.9],
        right: [258.1, -1136.5],
        fronts: [{ label: 'CVS pharmacy (Treasure Island)', catalog: 'tv-cvs', hint: 'water, sunscreen, chargers', sign: 'CVS pharmacy', font: 'sans', w: 9.4, tall: 3.4, wall: '#f4f0ea', ink: '#cc0000', board: '#ffffff', goods: 'shelves', paint: SNACKS, room: '#f4fbff' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-palazzo-north',
    zone: 'The Palazzo Shops',
    origin: { x: 312, z: -1112 },
    site: { x0: 290, x1: 334, z0: -1142, z1: -1084 },
    walls: [
      {
        left: [322.1, -1130],
        right: [302.8, -1094.2],
        fronts: [
          { label: 'St. Croix Collections', catalog: 'st-croix', hint: 'knit shirts and a cashmere scarf', sign: 'ST. CROIX', sub: 'COLLECTIONS', font: 'serif', w: 5.4, wall: '#1a2230', ink: '#f0e6d0', board: '#101620', goods: 'clothes', paint: ['#2a4a7a', '#7a1f2a', '#c8b89a', '#1f3a2c'], room: '#fff0d8' },
          { label: 'Bellusso', catalog: 'bellusso', hint: 'a watch, a ring, a very long look', sign: 'BELLUSSO', sub: 'JEWELERS', font: 'serif', w: 5.2, wall: '#1c1c20', ink: '#e8c87a', board: '#101012', goods: 'shelves', paint: JEWELS, room: '#fff4d8' },
          { label: 'Valiant Paris', catalog: 'valiant-paris', hint: 'scarves and leather', sign: 'VALIANT', sub: 'PARIS', font: 'serif', w: 5.2, wall: '#e8e2d8', ink: '#1a1a1a', board: '#f6f2ea', goods: 'clothes', paint: ['#1a1a1a', '#c8a27a', '#f4efe6', '#7a1f2a'], room: '#fff8ec' },
          { label: 'Cuadra', catalog: 'cuadra', hint: 'exotic boots from León', sign: 'CUADRA', sub: 'BOOTS & LEATHER', font: 'slab', w: 5.4, wall: '#3a2214', ink: '#f4d8a0', board: '#28160c', goods: 'shoes', paint: ['#6a3a1c', '#a8683a', '#1c1410', '#c8a27a'], room: '#ffe0b0' },
          { label: 'Miznon', catalog: 'miznon', hint: 'a whole roasted cauliflower, a warm pita', sign: 'miznon', font: 'script', w: 5.6, wall: '#f0ece2', ink: '#1c1c1c', board: '#ffd23a', awning: ['#ffd23a', '#ffffff'], goods: 'counter', paint: ['#2f8a4a', '#d8382a', '#f0e0b0'], room: '#fff2c8' },
          { label: 'Imagine Exhibitions • Da Vinci', catalog: 'imagine-davinci', hint: 'flying machines and a gift shop', sign: 'DA VINCI', sub: 'THE EXHIBITION', font: 'serif', w: 6.2, wall: '#5a4326', ink: '#f8e8c0', board: '#3a2a16', goods: 'shelves', paint: ['#c8a86a', '#8a6a3a', '#f0e0c0'], room: '#ffe4b0' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-wynn',
    zone: 'Wynn Plaza Shops',
    origin: { x: 486, z: -1460 },
    site: { x0: 462, x1: 506, z0: -1488, z1: -1434 },
    walls: [
      {
        left: [493, -1474.4],
        right: [476.7, -1442.6],
        fronts: [
          { label: 'Cipriani', catalog: 'ec-cipriani', hint: 'a Bellini and the carpaccio', sign: 'Cipriani', sub: 'LAS VEGAS', font: 'serif', w: 8.4, tall: 3.5, wall: '#14100c', ink: '#e8c87a', board: '#0c0906', awning: ['#141414', '#141414'], goods: 'tables', paint: ['#b89a56', '#f4efe6', '#5a3a22'], room: '#ffe0a8' },
          { label: 'Urth Caffé', catalog: 'wp-urth', hint: 'Spanish latte, almond croissant', sign: 'URTH CAFFÉ', sub: 'ORGANIC COFFEE & TEA', font: 'serif', w: 7.4, tall: 3.5, wall: '#2e1a0e', ink: '#f0d8a0', board: '#3a5a2a', awning: ['#5a3a1e', '#e8dcc0'], goods: 'counter', paint: ['#c88a3a', '#f0d8a0', '#4a8a3a'], room: '#ffd8a0' },
          { label: 'Watches of Switzerland', catalog: 'wp-wos', hint: 'Omega, TAG Heuer, Tudor', sign: 'WATCHES', sub: 'OF SWITZERLAND', font: 'serif', w: 7, tall: 3.5, wall: '#0a1530', ink: '#d8c08a', board: '#060e22', goods: 'shelves', paint: JEWELS, room: '#fff4e0' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-encore',
    zone: 'Encore Restaurants',
    origin: { x: 566, z: -1614 },
    site: { x0: 542, x1: 590, z0: -1646, z1: -1584 },
    walls: [
      {
        left: [576.8, -1634.7],
        right: [563.3, -1608],
        fronts: [
          { label: 'Encore Beach Club Bar', catalog: 'ebc-pool-bar', hint: 'frosé, a bucket of beers, wagyu sliders', sign: 'ENCORE BEACH CLUB', sub: 'DAY CLUB  •  WALK-UP BAR', font: 'heavy', w: 12, tall: 3.5, wall: '#f0e8dc', ink: '#ffffff', board: '#c8281f', awning: ['#c8281f', '#ffffff'], goods: 'counter', paint: ['#ff9ec0', '#58c8e8', '#f2c230'], room: '#fff0d0' },
          { label: 'Pisces', catalog: 'ec-pisces', hint: 'oysters, lobster roll, spritz', sign: 'PISCES', sub: 'SEAFOOD BAR', font: 'serif', w: 7, tall: 3.5, wall: '#0a2a44', ink: '#a8e0ff', board: '#071e32', awning: ['#143a5a', '#143a5a'], goods: 'tables', paint: ['#6ac8f0', '#f4efe6', '#e8a08a'], room: '#c8ecff' },
        ],
      },
      {
        left: [563.3, -1608],
        right: [554.9, -1593.5],
        fronts: [
          { label: 'Casa Playa', catalog: 'ec-casa-playa', hint: 'ceviche, tableside guacamole', sign: 'CASA PLAYA', sub: 'COASTAL MEXICAN', font: 'slab', w: 7.4, tall: 3.5, wall: '#145a5e', ink: '#ffd0a8', board: '#0e4246', awning: ['#e87a4a', '#f8e8d8'], goods: 'tables', paint: ['#f08a5a', '#f2c230', '#2f8a4a'], room: '#ffc890' },
          { label: 'Wazuzu', catalog: 'ec-wazuzu', hint: 'wok noodles, dumplings, lychee martini', sign: 'WAZUZU', sub: 'PAN-ASIAN', font: 'heavy', w: 7.2, tall: 3.5, wall: '#3a0a0e', ink: '#ff8a6a', board: '#260609', goods: 'tables', paint: ['#ff4a4a', '#e8c87a', '#1c1c1c'], room: '#ff9a78' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-gordo',
    zone: 'Tacos El Gordo Corner',
    origin: { x: 726, z: -1913 },
    site: { x0: 706, x1: 744, z0: -1936, z1: -1890 },
    walls: [
      {
        left: [736, -1929.2],
        right: [718.6, -1897.5],
        fronts: [{ label: 'Tacos El Gordo', catalog: 'cv-tacos-el-gordo', hint: 'adobada, asada, mulitas: the line moves', sign: 'TACOS EL GORDO', sub: 'DE TIJUANA B.C.', font: 'heavy', w: 15, tall: 3.3, wall: '#b40e28', ink: '#ffd23a', board: '#8a0a1e', awning: ['#ffd23a', '#b40e28'], goods: 'counter', paint: ['#d8382a', '#f2c230', '#2f8a4a'], room: '#fff0c8' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-convention',
    zone: 'Convention Center Lodgings',
    origin: { x: 1031, z: -1982 },
    site: { x0: 1012, x1: 1050, z0: -1996, z1: -1968 },
    walls: [
      {
        left: [1043.1, -1974.9],
        right: [1019.4, -1975.4],
        fronts: [{ label: 'Siegel Suites', catalog: 'cv-siegel-suites', hint: 'weekly rates, key at the desk', sign: 'SIEGEL SUITES', sub: 'WEEKLY  •  FLEXIBLE STAY', font: 'heavy', w: 9, wall: '#2a4a7a', ink: '#ffd23a', board: '#1c345a', awning: ['#2a4a7a', '#2a4a7a'], goods: 'counter', paint: ['#ffd23a', '#2a4a7a', '#f4efe6'], room: '#fff0d8' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-livbeach',
    zone: 'LIV Beach',
    origin: { x: 1036, z: -2472 },
    site: { x0: 1018, x1: 1050, z0: -2488, z1: -2458 },
    walls: [
      {
        left: [1041.4, -2477.6],
        right: [1035.8, -2467],
        fronts: [{ label: 'LIV Beach tickets', catalog: 'liv-beach-window', hint: 'a daybed, a cabana, a frozen margarita', sign: 'LIV BEACH', sub: 'TICKETS & DAYBEDS', font: 'heavy', w: 9, tall: 3.4, wall: '#f4f2ee', ink: '#ffffff', board: '#0a5a9a', awning: ['#0a7ac8', '#ffffff'], goods: 'counter', paint: ['#58c8e8', '#ff9ec0', '#f2c230'], room: '#e0f6ff' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-sahara',
    zone: 'Sahara Restaurants',
    origin: { x: 1382, z: -3122 },
    site: { x0: 1350, x1: 1412, z0: -3164, z1: -3078 },
    walls: [
      {
        left: [1401, -3157.6],
        right: [1362.9, -3087.2],
        fronts: [
          { label: 'Bazaar Meat by José Andrés', catalog: 'bazaar-meat', hint: 'jamón carved at the door, wood-fired steak', sign: 'BAZAAR MEAT', sub: 'BY JOSÉ ANDRÉS', font: 'serif', w: 10, tall: 3.6, wall: '#1a1210', ink: '#f0d0a0', board: '#120c0a', awning: ['#6a4424', '#6a4424'], goods: 'tables', paint: ['#8a1c14', '#c8a27a', '#3a2214'], room: '#ffb878' },
          { label: "Chickie's & Pete's Crab House", catalog: 'chickies-pete', hint: 'crabfries, steamed crabs, the game', sign: "CHICKIE'S & PETE'S", sub: 'CRAB HOUSE & SPORTS BAR', font: 'heavy', w: 11, tall: 3.6, wall: '#1a2a4a', ink: '#ffffff', board: '#d6202a', awning: ['#d6202a', '#ffffff'], goods: 'tables', paint: ['#d6202a', '#f2c230', '#1a2a4a'], room: '#ffe4b0' },
          { label: 'Beers & Bets', catalog: 'beers-bets', hint: 'draft towers, wings, the game', sign: 'BEERS & BETS', font: 'slab', w: 9, tall: 3.6, wall: '#141418', ink: '#ffb020', board: '#0c0c10', goods: 'tables', paint: ['#ffb020', '#8a4a1a', '#2a6ab8'], room: '#ffcf80' },
          { label: '800° Woodfired Kitchen', catalog: '800-degrees', hint: 'Neapolitan pizza in ninety seconds', sign: '800°', sub: 'WOODFIRED KITCHEN', font: 'heavy', w: 8.4, tall: 3.6, wall: '#241410', ink: '#ff7a3a', board: '#180c08', awning: ['#e8501a', '#241410'], goods: 'counter', paint: ['#ff5a2a', '#f4e0b0', '#2f8a4a'], room: '#ffb070' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-bonanza',
    zone: 'Bonanza Gift Shop',
    origin: { x: 1350, z: -3245 },
    site: { x0: 1304, x1: 1400, z0: -3276, z1: -3212 },
    walls: [
      {
        left: [1375, -3267.2],
        right: [1394, -3265.9],
        fronts: [{ label: 'Bonanza Gift Shop', catalog: 'bonanza', hint: '99¢ souvenirs, T-shirts, cowboy hats, casino dice', sign: 'BONANZA GIFTS', sub: 'WORLD’S LARGEST GIFT SHOP', font: 'slab', w: 16, tall: 3.2, wall: '#f0e2c0', ink: '#ffd23a', board: '#b4121b', awning: ['#b4121b', '#ffd23a'], goods: 'racks', paint: SNACKS, room: '#fff4d0' }],
      },
      {
        left: [1312, -3217.3],
        right: [1314.8, -3253.1],
        fronts: [
          { label: 'Trinket Corner', catalog: 'do-trinkets', hint: 'magnets, snow globes and shot glasses', sign: 'TRINKETS', sub: 'MAGNETS  •  SHOT GLASSES', font: 'heavy', w: 7, tall: 3, wall: '#1a7a78', ink: '#ffffff', board: '#0f5a58', awning: ['#1a9a96', '#ffffff'], goods: 'shelves', paint: SNACKS, room: '#fff4d0' },
          { label: 'Slot Parlor', catalog: 'do-slots', hint: 'a window of machines, a bucket of quarters', sign: 'SLOTS', sub: 'LOOSEST ON THE BLOCK', font: 'heavy', w: 8, tall: 3, wall: '#5a0f18', ink: '#ffd23a', board: '#a8121e', awning: ['#a8121e', '#ffd23a'], goods: 'shelves', paint: ['#ffd23a', '#58c8e8', '#ff5a8a', '#58e858'], room: '#ffd080' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-circlek',
    zone: 'Circle K',
    origin: { x: 1402, z: -3358 },
    site: { x0: 1392, x1: 1418, z0: -3372, z1: -3344 },
    walls: [
      {
        left: [1401, -3348.7],
        right: [1401.9, -3367],
        fronts: [{ label: 'Circle K', catalog: 'circle-k-stupak', hint: 'smokes, Polar Pop, hot dogs', sign: 'CIRCLE K', font: 'heavy', w: 12, wall: '#e8e2d8', ink: '#ffffff', board: '#d8202a', awning: ['#d8202a', '#e87a1c'], goods: 'shelves', paint: SNACKS, room: '#f4fbff' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-bellagio',
    zone: 'Bellagio Restaurants',
    origin: { x: -152, z: 128 },
    site: { x0: -170, x1: -134, z0: 112, z1: 144 },
    walls: [
      {
        left: [-161, 131],
        right: [-144, 120],
        fronts: [{ label: 'Carbone Riviera (Bellagio)', catalog: 'carbone-riviera', hint: 'the spicy rigatoni', sign: 'CARBONE', sub: 'RIVIERA', font: 'serif', w: 13, tall: 3.6, wall: '#5a1a14', ink: '#fff4e0', board: '#8a1a1a', awning: ['#8a1a1a', '#f4e8d0'], goods: 'tables', paint: ['#8a1a1a', '#e8d8b8', '#1f4a30'], room: '#ffd098' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-cosmo',
    zone: 'Cosmopolitan Block',
    origin: { x: -62, z: 545 },
    site: { x0: -76, x1: -50, z0: 518, z1: 568 },
    walls: [
      {
        left: [-65.25, 561],
        right: [-65, 528],
        fronts: [
          { label: 'Eggslut (Cosmopolitan)', catalog: 'eggslut', hint: 'The Slut, an egg in a jar', sign: 'EGGSLUT', font: 'heavy', w: 7.4, wall: '#16161a', ink: '#1a1a1a', board: '#f4c430', goods: 'counter', paint: ['#f4c430', '#ffffff', '#c88a3a'], room: '#fff0c0' },
          { label: 'Milk Bar (Cosmopolitan)', catalog: 'milk-bar', hint: 'cereal milk soft serve', sign: 'milk bar', sub: 'CEREAL MILK  •  COOKIES  •  CAKE', font: 'script', w: 7.4, wall: '#2a1a26', ink: '#ffffff', board: '#d4478a', awning: ['#ff9ec7', '#ffffff'], goods: 'counter', paint: ['#ff9ec7', '#f4efe6', '#f2c230'], room: '#ffe0f0' },
          { label: 'Momofuku (Cosmopolitan)', catalog: 'momofuku', hint: 'pork buns, ramen, fried chicken', sign: 'momofuku', sub: 'NOODLE BAR', font: 'sans', w: 8.4, wall: '#16161a', ink: '#ff8a4a', board: '#1f1410', goods: 'tables', paint: ['#e8501a', '#f4efe6', '#3a2214'], room: '#ffc080' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-crystals',
    zone: 'The Shops at Crystals',
    origin: { x: -63, z: 845 },
    site: { x0: -76, x1: -48, z0: 832, z1: 858 },
    walls: [
      {
        left: [-63.6, 851],
        right: [-62.7, 839],
        fronts: [{ label: 'The Shops at Crystals', catalog: 'crystals-board-a', hint: 'McQueen, Audemars Piguet, Canada Goose, Golden Goose, Hublot', sign: 'CRYSTALS', sub: 'THE SHOPS AT CITYCENTER', font: 'sans', w: 11, tall: 3.8, wall: '#c8ccd4', ink: '#ffffff', board: '#2a3040', goods: 'clothes', paint: ['#1a1a1a', '#c8b89a', '#f4efe6', '#7a1f2a'], room: '#f4f8ff' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-harmon',
    zone: 'Harmon Corner',
    origin: { x: 122, z: 830 },
    site: { x0: 100, x1: 150, z0: 728, z1: 922 },
    walls: [
      {
        left: [112, 734.1],
        right: [132, 734],
        fronts: [{ label: 'Nacho Daddy', catalog: 'harmon-nacho-daddy', hint: 'gourmet nachos and a Strip-sized margarita', sign: 'NACHO DADDY', sub: 'GOURMET NACHOS  •  SCORPION SHOTS', font: 'heavy', w: 11, tall: 3.4, wall: '#2a1410', ink: '#ffb03a', board: '#a8281c', awning: ['#ff9a40', '#2a1410'], goods: 'tables', paint: ['#f2c230', '#2f8a4a', '#d8382a'], room: '#ffc070' }],
      },
      {
        left: [122.85, 899],
        right: [122.5, 916],
        fronts: [{ label: 'Polo Towers (Hilton Vacation Club)', catalog: 'polo-towers', hint: 'the lobby, and a very long owner update', sign: 'POLO TOWERS', sub: 'HILTON VACATION CLUB', font: 'serif', w: 11, tall: 3.4, wall: '#6a5a48', ink: '#f0d890', board: '#1a2a4a', awning: ['#1a2a4a', '#1a2a4a'], goods: 'counter', paint: ['#c8a24a', '#f4efe6', '#1a2a4a'], room: '#ffe8c0' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-waldorf',
    zone: 'Waldorf Astoria',
    origin: { x: -124, z: 962 },
    site: { x0: -140, x1: -108, z0: 948, z1: 974 },
    walls: [
      {
        left: [-114.7, 966.8],
        right: [-134, 962.1],
        fronts: [{ label: 'Waldorf Astoria Las Vegas', catalog: 'waldorf-astoria', hint: 'the Waldorf Salad, champagne in a coupe', sign: 'WALDORF ASTORIA', sub: 'LAS VEGAS', font: 'serif', w: 12, tall: 3.5, wall: '#d8ccb4', ink: '#f0d890', board: '#2a2620', awning: ['#2a2620', '#2a2620'], goods: 'tables', paint: ['#8a6a3a', '#f4efe6', '#c8a24a'], room: '#ffe4b8' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-hersheys',
    zone: "Hershey's Chocolate World",
    origin: { x: -66, z: 1476 },
    site: { x0: -78, x1: -54, z0: 1462, z1: 1490 },
    walls: [
      {
        left: [-67.1, 1485.5],
        right: [-67.1, 1466.5],
        fronts: [{ label: "HERSHEY'S CHOCOLATE WORLD", catalog: 'hersheys', hint: 'Reese’s, Kisses, a chocolate Statue of Liberty', sign: "HERSHEY'S", sub: 'CHOCOLATE WORLD', font: 'heavy', w: 15, tall: 3.6, wall: '#d6cdb8', ink: '#f2e8da', board: '#4a2416', awning: ['#4a2416', '#f2c96a'], goods: 'shelves', paint: ['#4a2416', '#e87a1c', '#d8d8e0', '#f2c230', '#b4121b'], room: '#ffe4b0' }],
      },
    ],
  },
  {
    id: 'hero-shopfronts-mandalay',
    zone: 'Mandalay Bay Restaurants',
    origin: { x: -136, z: 2656 },
    site: { x0: -156, x1: -84, z0: 2630, z1: 2684 },
    walls: [
      {
        left: [-148.9, 2678],
        right: [-143.4, 2668.7],
        fronts: [
          { label: 'Mandalay Place Gifts', catalog: 'mp-gifts', hint: 'shark plush, a skybridge snow globe', sign: 'MANDALAY GIFTS', font: 'serif', w: 7, wall: '#244e72', ink: '#ffd23a', board: '#16344e', awning: ['#244e72', '#ffffff'], goods: 'shelves', paint: SNACKS, room: '#fff4d8' },
        ],
      },
      {
        left: [-121, 2638.1],
        right: [-88, 2658.2],
        fronts: [
          { label: 'Veranda', catalog: 'mb-veranda', hint: 'breakfast, lunch, dinner', sign: 'VERANDA', sub: 'FOUR SEASONS', font: 'serif', w: 8.4, wall: '#e8dcc0', ink: '#2f5a3a', board: '#f6eed8', awning: ['#2f5a3a', '#f6eed8'], goods: 'tables', paint: ['#2f5a3a', '#e8a08a', '#f4efe6'], room: '#fff0c8' },
          { label: 'Charlie Palmer Steak', catalog: 'mb-charlie-palmer', hint: 'filet, ribeye, wedge salad', sign: 'CHARLIE PALMER', sub: 'STEAK', font: 'serif', w: 9, wall: '#2a1a14', ink: '#f0d0a0', board: '#1a100c', goods: 'tables', paint: ['#8a1c14', '#c8a27a', '#f4efe6'], room: '#ffc890' },
          { label: 'RM Seafood', catalog: 'mb-rm-seafood', hint: 'oysters, lobster roll, chowder', sign: 'rm seafood', sub: 'RICK MOONEN', font: 'sans', w: 9, wall: '#0c3a4e', ink: '#d0f0ff', board: '#082a3a', awning: ['#1a5a78', '#d0f0ff'], goods: 'tables', paint: ['#6ac8f0', '#e8a08a', '#f4efe6'], room: '#c8ecff' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-south-mall',
    zone: 'South Strip Mall',
    origin: { x: 40, z: 2738 },
    site: { x0: 18, x1: 46, z0: 2696, z1: 2780 },
    walls: [
      {
        left: [32.3, 2701.9],
        right: [32.1, 2773.4],
        fronts: [
          { label: 'Panda Express', catalog: 'fm-panda', hint: 'orange chicken by the pound', sign: 'PANDA EXPRESS', sub: 'CHINESE KITCHEN', font: 'heavy', w: 11, wall: '#8a1414', ink: '#ffffff', board: '#c8201c', goods: 'counter', paint: ['#e87a1c', '#f2c230', '#2f8a4a'], room: '#ffe8b8' },
          { label: 'Subway', catalog: 'street-subway', hint: 'a footlong, cut in half', sign: 'SUBWAY', font: 'heavy', w: 10, wall: '#0a6a3c', ink: '#ffd23a', board: '#0a5a32', awning: ['#0a6a3c', '#ffd23a'], goods: 'counter', paint: ['#2f8a4a', '#d8382a', '#f2c230'], room: '#fff4d0' },
          { label: 'JF Bakery', catalog: 'street-bakery', hint: 'warm bread and a box of pastries', sign: 'JF Bakery', sub: 'BREAD  •  PASTRIES  •  COFFEE', font: 'script', w: 10, wall: '#5a3420', ink: '#fff0d0', board: '#3e2214', awning: ['#8a5a34', '#fff0d0'], goods: 'counter', paint: ['#c88a3a', '#f0d8a0', '#8a4a1a'], room: '#ffd8a0' },
          { label: 'McDonald’s', catalog: 'mcdonalds-trop', hint: 'fries, always hot', sign: 'McDonald’s', font: 'sans', w: 15, tall: 3.4, wall: '#3a2a20', ink: '#ffc72c', board: '#b3141f', goods: 'counter', paint: ['#ffc72c', '#b3141f', '#f4efe6'], room: '#fff0c0' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-green-valley',
    zone: 'Green Valley Grocery',
    origin: { x: 77, z: 2821 },
    site: { x0: 66, x1: 84, z0: 2812, z1: 2830 },
    walls: [
      {
        left: [78.9, 2817.2],
        right: [78.9, 2824.5],
        fronts: [
          { label: 'Green Valley Grocery', catalog: 'street-corner', hint: 'cold drinks, chips and smokes', sign: 'GREEN VALLEY', sub: 'GROCERY', font: 'heavy', w: 6.8, tall: 3, wall: '#e8e2d6', ink: '#ffffff', board: '#0f6a3a', awning: ['#0f6a3a', '#ffffff'], goods: 'shelves', paint: SNACKS, room: '#f4fbff' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-welcome',
    zone: 'Shops by the Welcome Sign',
    origin: { x: 80, z: 3545 },
    site: { x0: 54, x1: 106, z0: 3516, z1: 3580 },
    walls: [
      {
        left: [68.46, 3523.3],
        right: [68.52, 3531.6],
        fronts: [
          { label: 'Harley-Davidson', catalog: 'street-harley', hint: 'the tee that says Las Vegas', sign: 'HARLEY SHOP', sub: 'TEES  •  PINS  •  LEATHER', font: 'heavy', w: 8, tall: 3, wall: '#17181c', ink: '#ff7a1a', board: '#0c0c0e', goods: 'clothes', paint: ['#17181c', '#ff7a1a', '#f4efe6', '#6a3a1c'], room: '#ffd8a0' },
        ],
      },
      {
        left: [73.85, 3545],
        right: [74, 3569],
        fronts: [
          { label: 'South Strip Coffee', catalog: 'do-coffee', hint: 'drip coffee, a muffin and an iced latte', sign: 'COFFEE', sub: 'SOUTH STRIP', font: 'slab', w: 7, wall: '#3a2214', ink: '#fff0d8', board: '#2f6a4a', awning: ['#2f6a4a', '#f4efe6'], goods: 'counter', paint: ['#8a4a1a', '#f0d8a0', '#f4efe6'], room: '#ffd8a0' },
          { label: 'Recharge Zone', catalog: 'rz-store', hint: 'ice, coffee, cold beer, snacks, smokes', sign: 'RECHARGE ZONE', sub: 'ICE  •  COLD BEER  •  SNACKS', font: 'heavy', w: 12, wall: '#1c3f7a', ink: '#ffffff', board: '#16305e', awning: ['#1c3f7a', '#ffffff'], goods: 'shelves', paint: SNACKS, room: '#f4fbff' },
        ],
      },
      {
        left: [76, 3569.5],
        right: [100, 3569.35],
        fronts: [
          { label: 'Strip Wedding Chapel', catalog: 'do-chapel', hint: 'a drive-up chapel, an Elvis and a very small bouquet', sign: 'Wedding Chapel', sub: 'WALK-INS WELCOME  •  ELVIS ON STAFF', font: 'script', w: 9, wall: '#f8f0ee', ink: '#ffffff', board: '#d8488a', awning: ['#ff9ec7', '#ffffff'], goods: 'tables', paint: ['#ffffff', '#ff9ec7', '#e8c87a'], room: '#ffe4f0' },
        ],
      },
    ],
  },
  {
    id: 'hero-shopfronts-russell',
    zone: 'South Boulevard Gas & Burgers',
    origin: { x: -74, z: 4510 },
    site: { x0: -112, x1: -38, z0: 4470, z1: 4552 },
    walls: [
      {
        left: [-49.2, 4493.1],
        right: [-50.7, 4480],
        fronts: [{ label: 'Jack in the Box', catalog: 'jack-in-the-box-trop', hint: 'two tacos and curly fries', sign: 'Jack in the Box', font: 'heavy', w: 11, wall: '#d9cdb8', ink: '#ffffff', board: '#d4121f', awning: ['#d4121f', '#ffffff'], goods: 'counter', paint: ['#d4121f', '#f2c230', '#f4efe6'], room: '#fff4d8' }],
      },
      {
        left: [-92.8, 4541.3],
        right: [-103.3, 4541.3],
        fronts: [{ label: 'Chevron ExtraMile', catalog: 'chevron-extramile', hint: 'coffee, jerky, a fountain soda', sign: 'ExtraMile', sub: 'CHEVRON', font: 'heavy', w: 9, wall: '#ebe6dc', ink: '#ffffff', board: '#0054a4', awning: ['#0054a4', '#d8202a'], goods: 'shelves', paint: SNACKS, room: '#f4fbff' }],
      },
    ],
  },
];
