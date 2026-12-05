import * as THREE from 'three';
import type { AbcItem, ShopCatalog } from '../abcShop';
import { CATALOGS } from '../shopCatalogs';
import type { ShopKind, ShopSpot } from './builder';

/*
 * Things that looked usable and did not answer (the finish-the-game census, U2/U4/U5): cashier cages, ATMs,
 * sportsbook windows, casino wall bars, hotel front desks, box offices, valet stands and the Circus Midway booths.
 * Each gets one spot and a small menu in the shared shop dialog. Catalogs are built per venue name here so the
 * dialog carries the right name (the shop dialog titles itself from the catalog).
 */

const item = (id: string, cat: string, name: string, desc: string, price: number, fx: AbcItem['fx'], tag?: string): AbcItem => ({ id, cat, name, desc, price, fx, tag });
const drink = (id: string, cat: string, name: string, desc: string, price: number, buzz: number, extra: AbcItem['fx'] = {}, tag?: string) => item(id, cat, name, desc, price, { buzz, ...extra }, tag);
const food = (id: string, cat: string, name: string, desc: string, price: number, tip: number, speed: number, secs: number, icon: string, tag?: string) => item(id, cat, name, desc, price, { tip, speed, secs, icon }, tag);

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
function reg(id: string, c: ShopCatalog): string {
  if (!CATALOGS[id]) CATALOGS[id] = c;
  return id;
}

/** One spot for a fixture: a point, or (with ex/ez) the segment along a counter. */
export function fixtureSpot(
  b: { shopSpots: ShopSpot[] },
  s: { kind?: ShopKind; catalog: string; label: string; hint?: string; x: number; y?: number; z: number; radius: number; ex?: number; ez?: number; gaming?: boolean }
): void {
  const y = s.y ?? 0;
  b.shopSpots.push({
    kind: s.kind ?? 'store',
    catalog: s.catalog,
    position: new THREE.Vector3(s.x, y, s.z),
    end: s.ex === undefined || s.ez === undefined ? undefined : new THREE.Vector3(s.ex, y, s.ez),
    radius: s.radius,
    label: s.label,
    hint: s.hint,
    gaming: s.gaming,
  });
}

/**
 * The same spot, authored in the fixture's own frame: lx/lz (and lex/lez) are metres in the local frame of `k` (the counter,
 * table or door the fixture hangs on, inside a `k.at(...)`), not world metres. The one conversion to world happens here, so
 * re-fitting a building (moving, turning or scaling the frame) carries its spots with it.
 */
export function fixtureSpotLocal(
  b: { shopSpots: ShopSpot[] },
  k: { world(x: number, y: number, z: number): { x: number; z: number } },
  s: { kind?: ShopKind; catalog: string; label: string; hint?: string; lx: number; lz: number; lex?: number; lez?: number; radius: number; gaming?: boolean }
): void {
  const a = k.world(s.lx, 0, s.lz);
  const e = s.lex === undefined || s.lez === undefined ? undefined : k.world(s.lex, 0, s.lez);
  fixtureSpot(b, { kind: s.kind, catalog: s.catalog, label: s.label, hint: s.hint, x: a.x, z: a.z, ex: e?.x, ez: e?.z, radius: s.radius, gaming: s.gaming });
}

// ---------------------------------------------------------------- casino fixtures
export function cageCatalog(name: string): string {
  return reg(`cage-${slug(name)}`, {
    title: `${name} Cashier's Cage`,
    sub: 'Chips in, chips out • a window with a bell',
    greeting: '“Cash or chips, hon? The cat gets a Players Club card.”',
    bye: 'Good luck',
    items: [
      item('cage-card', 'Cage', 'Players Club Card', 'Swipe it at any table and the pit boss writes your name down. Collectible.', 0, { collect: true, degen: [3, 'Card Carrying'] }),
      item('cage-rack', 'Cage', 'Souvenir Chip Rack', 'Twenty clay chips that are worth nothing at all. Collectible.', 12, { collect: true, degen: [4, 'Souvenir Hoarder'] }),
      item('cage-quarters', 'Cage', 'Roll of Quarters', 'It smells like a hundred hands. Lou keeps it for luck. Collectible.', 10, { collect: true }),
      drink('cage-water', 'Comps', 'Comp Water', 'The cage keeps a bottle for a thirsty cat. 🍹 for 30 s.', 2, 30),
    ],
  });
}

export function atmCatalog(name: string): string {
  return reg(`atm-${slug(name)}`, {
    title: `${name} ATM`,
    sub: 'Surcharge $7.50 • the machine has seen it all',
    greeting: 'Insert card. Lou has no card. The machine waits anyway.',
    bye: 'Take your receipt',
    items: [
      item('atm-statement', 'ATM', 'Mini Statement', 'Balance: $0.00 and a small frowning face. Collectible.', 0, { collect: true }),
      item('atm-advance', 'ATM', 'Cash Advance (fee $7)', 'Pay the fee, hope the machine feels generous. About one in three dispenses $20.', 7, {
        gamble: { chance: 0.3, win: 20, winMsg: 'The ATM whirs and spits out $20. Lou pockets it.', loseMsg: 'DECLINED. “Please see the cashier, kitty.” The fee is gone.' },
      }),
    ],
  });
}

export function sportsbookCatalog(name: string): string {
  return reg(`sports-${slug(name)}`, {
    title: `${name} Sportsbook Window`,
    sub: 'Odds on the wall, slips at the window',
    greeting: 'Who do you like tonight?',
    bye: 'Good luck',
    items: [
      item('sb-slip', 'Keepsakes', 'Betting Slip', 'Four legs, all of them close. Collectible.', 5, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('sb-parlay', 'Keepsakes', 'Parlay Card (3 teams)', 'Pay a small fee, three teams must all win. Roughly one in ten pays $40.', 5, {
        gamble: { chance: 0.1, win: 40, winMsg: 'ALL THREE HIT! The window pays $40 and the whole book groans.', loseMsg: 'The second team fumbled in the fourth quarter. Slip torn.' },
      }),
      food('sb-wings', 'Food', 'Lounge Wings (half dozen)', 'Buffalo, celery. Tips ×1.2 for 2 min.', 13, 1.2, 1, 120, '🍗'),
      drink('sb-ipa', 'Drinks', 'Pint of IPA', 'Cold, a little citrus. 🍹 for 90 s.', 10, 90),
    ],
  });
}

/** A poker table in a poker room: sit in for a hand (the odds are on the house, like every table in town). */
export function pokerCatalog(name: string): string {
  return reg(`poker-${slug(name)}`, {
    title: `${name} Poker Table`,
    sub: 'A private game • felt, chips and a dealer who has seen it all',
    greeting: '“Seat open, kitty. Buy in or watch the hand.”',
    bye: 'Good luck',
    items: [
      item('poker-cut', 'Table', 'Cut for High Card', 'A $5 side bet on one card. About one in two doubles it.', 5, {
        gamble: { chance: 0.45, win: 10, winMsg: 'Lou cuts a king. The dealer slides over $10.', loseMsg: 'Lou cuts a three. The dealer takes the $5 without looking up.' },
      }),
      item('poker-buyin', 'Table', 'Buy In ($20)', 'Sit in for a hand. Roughly one in three takes the pot of $50.', 20, {
        gamble: { chance: 0.35, win: 50, winMsg: 'A pair of aces. Lou drags the $50 pot across the felt.', loseMsg: 'Lou folds the river and the pot goes to a man in a visor.' },
      }),
      item('poker-satellite', 'Table', 'Tournament Satellite ($50)', 'Fifty buys a seat in the satellite. About one in ten wins the $400 seat.', 50, {
        gamble: { chance: 0.1, win: 400, winMsg: 'LOU WINS THE SATELLITE! The room claps, and the floor man brings $400.', loseMsg: 'Lou is out on the bubble. The dealer pats the table twice.' },
      }),
      item('poker-chip', 'Table', 'Souvenir Poker Chip', 'A single clay chip with a cat scratched in it. Collectible.', 3, { collect: true }),
    ],
  });
}

export function wallBarCatalog(name: string): string {
  return reg(`wallbar-${slug(name)}`, {
    title: `${name} Casino Bar`,
    sub: 'A bar top with video poker built in • stools all along',
    greeting: 'What are you having? The poker pays a free one now and then.',
    bye: 'Cheers',
    items: [
      drink('wb-draft', 'Drinks', 'Draft Beer', 'Cold, in a plastic cup with a lid. 🍹 for 90 s.', 8, 90),
      drink('wb-whiskey', 'Drinks', 'Well Whiskey, Neat', 'Short glass, no questions. 🍹 for 2 min.', 10, 120),
      drink('wb-yard', 'Drinks', 'Yard Drink', 'The tall souvenir cup. 🍹 for 5 min and tips +50%.', 12, 300, {}, 'HOUSE'),
      food('wb-pretzel', 'Food', 'Bar Pretzel', 'Warm, with beer cheese. Tips ×1.1 for 90 s.', 9, 1.1, 1, 90, '🥨'),
    ],
  });
}

// ---------------------------------------------------------------- desks, box offices, valets
export function deskCatalog(name: string, sub = 'Registration • keys, maps and mints', title = `${name} Front Desk`): string {
  return reg(`desk-${slug(name)}`, {
    title,
    sub,
    greeting: '“Checking in? ...Is the cat on the reservation?”',
    bye: 'Enjoy your stay',
    items: [
      item('desk-map', 'Desk', 'Resort Map', 'Every pool, every elevator, no cat-friendly route. Collectible.', 0, { collect: true }),
      food('desk-mints', 'Desk', 'Welcome Mints', 'A bowl of them by the bell. Tips ×1.1 for 60 s.', 2, 1.1, 1, 60, '🍬'),
      item('desk-dnd', 'Desk', 'Do Not Disturb Sign', 'Lou hangs it on every door. Collectible.', 3, { collect: true, degen: [3, 'Do Not Disturb'] }),
      item('desk-tag', 'Desk', 'Luggage Tag', 'It says LOU and nothing else. Collectible.', 4, { collect: true }),
    ],
  });
}

export function boxOfficeCatalog(id: string, title: string, sub: string, ticket: [string, string, number], extra: AbcItem[] = []): string {
  return reg(id, {
    title,
    sub,
    greeting: 'One for tonight? The cat is free if it stays in the bag.',
    bye: 'Enjoy the show',
    items: [
      item(`${id}-ticket`, 'Tickets', ticket[0], ticket[1], ticket[2], { collect: true, degen: [8, 'Front Row Feline'] }, 'TONIGHT'),
      item(`${id}-poster`, 'Merch', 'Show Poster', 'Signed by nobody in particular. Collectible.', 20, { collect: true, degen: [3, 'Poster Child'] }),
      ...extra,
    ],
  });
}

export function valetCatalog(name: string): string {
  return reg(`valet-${slug(name)}`, {
    title: `${name} Valet`,
    sub: 'Keys on hooks • a ticket for every car',
    greeting: '“Welcome. Is the car with the cat?”',
    bye: 'Safe travels',
    items: [
      item('valet-ticket', 'Valet', 'Valet Claim Ticket', 'No car attached. Lou keeps the stub. Collectible.', 0, { collect: true }),
      food('valet-mints', 'Valet', 'Stand Mints', 'Cool, in a little silver cup. Tips ×1.1 for 60 s.', 1, 1.1, 1, 60, '🍬'),
    ],
  });
}

// ---------------------------------------------------------------- Circus Circus Midway
type Game = { title: string; sub: string; play: string; desc: string; win: string; lose: string };
const GAMES: Record<string, Game> = {
  ring: { title: 'Ring Toss', sub: 'Three rings, one bottle neck', play: 'Three Rings', desc: 'Pay a little, toss three rings. About one in four pays $10.', win: 'RINGER! The barker slides you $10 and a wink.', lose: 'Bounced off the neck. The barker grins.' },
  darts: { title: 'Balloon Darts', sub: 'Pop one, win one', play: 'Five Darts', desc: 'Pay a little, pop a balloon. About one in four pays $10.', win: 'POP! The barker hands over $10.', lose: 'The balloons are a little too happy.' },
  bottles: { title: 'Milk Bottle Toss', sub: 'Three bottles, one ball', play: 'Three Balls', desc: 'Pay a little, knock the stack. About one in five pays $12.', win: 'Down they go! $12 across the counter.', lose: 'The bottom bottle is lead. It always is.' },
  skee: { title: 'Skee-Ball', sub: 'Roll for the top ring', play: 'A Roll of Nine', desc: 'Pay a little, nine balls. About one in four pays $10.', win: 'Top ring! The tickets turn into $10.', lose: 'Every ball finds the gutter.' },
  claw: { title: 'Claw Machine', sub: 'The claw is optimistic', play: 'Three Grabs', desc: 'Pay a little, grab a plush. About one in six pays $12.', win: 'A grab that holds! $12 from the till.', lose: 'The claw lets go at the very top.' },
  water: { title: 'Water Race', sub: 'Aim for the clown mouth', play: 'One Race', desc: 'Pay a little, squirt first. About one in four pays $10.', win: 'First across the line! $10.', lose: 'The clown drowned the wrong cat.' },
  prizes: { title: 'Prize Counter', sub: 'Tickets in, plush out', play: 'A Lucky Envelope', desc: 'Pay a little, open an envelope. About one in four pays $10.', win: 'A ten-dollar winner inside!', lose: 'It was a coupon for a coupon.' },
  candy: { title: 'Candy Floss Stand', sub: 'Pink, blue and sticky', play: 'Cotton Candy', desc: 'Sprint +10% for 90 s.', win: '', lose: '' },
  arcade: { title: 'Arcade', sub: 'Tokens, lights, a few too many noises', play: 'Token Pack', desc: 'Pay a little, play a few. About one in five pays $10.', win: 'Jackpot lights! The cabinet spits out $10.', lose: 'The cabinet ate the tokens and played a tune.' },
};

export const boothTitle = (kind: string): string => (GAMES[kind] ?? GAMES.prizes).title;

export function boothCatalog(kind: string): string {
  const g = GAMES[kind] ?? GAMES.prizes;
  const items: AbcItem[] = [];
  if (kind === 'candy') items.push(food('mid-floss', 'Treats', 'Cotton Candy', g.desc, 6, 1, 1.1, 90, '🍭'));
  else {
    items.push(
      item(`mid-play-${kind}`, 'Play', g.play, g.desc, kind === 'bottles' ? 5 : 4, { gamble: { chance: kind === 'bottles' ? 0.2 : kind === 'claw' ? 0.16 : 0.25, win: kind === 'bottles' || kind === 'claw' ? 12 : 10, winMsg: g.win, loseMsg: g.lose } })
    );
  }
  items.push(
    item('mid-plush', 'Prizes', 'Prize Tabby Plush', 'A stuffed tabby, very serious. Collectible.', 12, { collect: true, degen: [4, 'Midway Regular'] }, 'POPULAR'),
    item('mid-giant', 'Prizes', 'Giant Hanging Tabby', 'The one that hangs on top of the booth. Collectible.', 30, { collect: true, degen: [6, 'Midway Regular'] })
  );
  return reg(`midway-${kind}`, { title: `Midway: ${g.title}`, sub: `Circus Circus Midway • ${g.sub}`, greeting: '“Step right up! Everybody wins something, almost.”', bye: 'Come back, kitty', items });
}

export function cartCatalog(pop: boolean): string {
  return reg(pop ? 'midway-popcorn' : 'midway-floss', {
    title: pop ? 'Popcorn Cart' : 'Cotton Candy Cart',
    sub: 'Circus Circus Midway • warm and sweet',
    greeting: pop ? '“Fresh popcorn! Extra butter for the cat.”' : '“Pink or blue? Spun while you wait.”',
    bye: 'Enjoy',
    items: pop
      ? [
          food('cart-pop', 'Treats', 'Bag of Popcorn', 'Buttered, in a striped bag. Tips ×1.15 for 90 s.', 6, 1.15, 1, 90, '🍿', 'FRESH'),
          food('cart-pop-big', 'Treats', 'Big Bucket', 'Two hands, no napkin. Tips ×1.25 for 2 min.', 11, 1.25, 1, 120, '🍿'),
          drink('cart-soda', 'Treats', 'Fountain Soda', 'Cold, in a cup the size of a bucket. 🍹 for 60 s.', 5, 60),
        ]
      : [
          food('cart-floss', 'Treats', 'Cotton Candy', 'Pink and blue, spun to order. Sprint +10% for 90 s.', 7, 1, 1.1, 90, '🍭', 'FRESH'),
          food('cart-apple', 'Treats', 'Candy Apple', 'Red, shiny and hard to chew. Tips ×1.15 for 90 s.', 8, 1.15, 1, 90, '🍎'),
          item('cart-balloon', 'Keepsakes', 'Balloon Animal', 'A twisted tabby, it will not last the night. Collectible.', 6, { collect: true }),
        ],
  });
}

// ---------------------------------------------------------------- places with a counter of their own
export function airportCheckInCatalog(): string {
  return reg('airport-check-in', {
    title: 'Harry Reid Check-In',
    sub: 'Bag drop • boarding passes • a very long line',
    greeting: '“Passport? ...Is the cat a carry-on?”',
    bye: 'Safe flight',
    items: [
      item('air-pass', 'Counter', 'Boarding Pass (Gate C 18)', 'Seat 14C, an aisle, one cat. Collectible.', 0, { collect: true }),
      item('air-tag', 'Counter', 'Luggage Tag', 'It says LOU and nothing else. Collectible.', 4, { collect: true }),
      item('air-pillow', 'Counter', 'Neck Pillow', 'A tiny one. It stays on for the whole flight. Collectible.', 14, { collect: true, degen: [3, 'Frequent Flyer'] }),
      food('air-pretzel', 'Counter', 'Gate Pretzel', 'Salty, warm, sold out in the terminal by noon. Tips ×1.1 for 90 s.', 6, 1.1, 1, 90, '🥨'),
    ],
  });
}

export function sphereStoreCatalog(): string {
  return reg('sphere-store', {
    title: 'The Sphere Store',
    sub: 'The Sphere • light-up everything',
    greeting: 'Wristband, plush or a snow globe of the dome?',
    bye: 'See you inside',
    items: [
      item('sph-band', 'Merch', 'Light-Up Wristband', 'It pulses with the show. Collectible.', 15, { collect: true, degen: [4, 'Souvenir Hoarder'] }, 'LOU’S PICK'),
      item('sph-globe', 'Merch', 'Dome Snow Globe', 'A tiny Sphere and a tiny Strip in the water. Collectible.', 28, { collect: true, degen: [5, 'Souvenir Hoarder'] }),
      item('sph-cap', 'Merch', 'Sphere Cap', 'Wearable • +1 Swag. Black, with a very small dome.', 30, { wear: 'trucker-hat' }),
      drink('sph-water', 'Merch', 'Dome-Shaped Water', 'A bottle shaped like the Sphere. 🍹 for 30 s.', 6, 30),
    ],
  });
}

export function eventParkingCatalog(): string {
  return reg('event-parking', {
    title: 'Diamond Lot Event Parking',
    sub: 'Event entrance • West Hall • attendants in hi-vis',
    greeting: '“Event parking? Pass on the dash, please.”',
    bye: 'Follow the cones',
    items: [
      item('evp-pass', 'Parking', 'Event Parking Pass', 'Lot D, flat rate, valid until the cones move. Collectible.', 15, { collect: true }),
      item('evp-vest', 'Parking', 'Hi-Vis Vest', 'Orange and, for a cat, tent-sized. Collectible.', 12, { collect: true }),
      drink('evp-water', 'Parking', 'Bottle of Water', 'Cold, from the attendant’s cooler. 🍹 for 30 s.', 3, 30),
    ],
  });
}
