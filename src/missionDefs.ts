// The missions as plain data (no three.js, no DOM): what each one is, who gives it, where, and its steps. Pure so scripts/unit.mjs can pin the ids
// and step counts (a saved mission survives the move to the real-size Strip only if its id exists and its step is still inside it: src/saveMigrate.ts)
// and the legs between its places. The manager that runs them is in missions.ts, which re-exports everything here.
import type { Vector3 } from 'three';
import type { GameState } from './state';

export type MissionEvent =
  | 'tip'
  | 'abc-buy'
  | 'smoke'
  | 'blackjack-win'
  | 'casino-win'
  | 'wanted-escaped'
  | 'car-stolen'
  | 'ride'
  | 'burger-eaten'
  | 'table-won'
  | 'vape-trick'
  | 'knockdown'
  | 'photo-sign'
  | 'slots-spin';

export interface MissionCtx {
  state: GameState;
  catPos: Vector3;
  driving: boolean;
  stars: number;
  cigLit: boolean;
}

export interface Step {
  text: string;
  target?: [number, number, number];
  /** How near the target counts (m). Default 9. */
  within?: number;
  event?: MissionEvent;
  /** Count events (or sum `amount`) until this is reached. */
  need?: number;
  sum?: boolean;
  filter?: (data: Record<string, unknown>, ctx: MissionCtx) => boolean;
  check?: (ctx: MissionCtx) => boolean;
  requireDriving?: boolean;
  timeLimit?: number;
}

export interface MissionDef {
  id: string;
  title: string;
  giver: string;
  at: [number, number];
  intro: string;
  outro: string;
  steps: Step[];
  reward: { cash: number; points: number };
  after?: string;
  /** Height of the floating marker (default 3.2 m); lower it where it would cover a sign. */
  markerY?: number;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'welcome',
    title: 'Welcome to Fabulous Las Vegas',
    giver: 'Elvis (Welcome sign photo line)',
    at: [1.55, 911.8],
    markerY: 1.9, // below the sign face, so it never covers "Fabulous"
    intro: '“Well hey there, little fella. 3:47 in the morning and you’ve got two cigarettes and no money? Kid, you’re gonna fit right in. Get your picture at the sign, then catch the Deuce up the Strip — the real hustle is at the Bellagio fountains.”',
    outro: '“Now you’re in Vegas, baby. Go find the Elvis at the fountains. Tell him the King sent ya.”',
    steps: [
      { text: 'Pose for a photo at the Welcome sign [B]', event: 'photo-sign' },
      { text: 'Take THE DEUCE north (wait at a gold stop, [G]) — or run it', target: [-15, 0, 60] },
    ],
    reward: { cash: 20, points: 200 },
  },
  {
    id: 'first-hustle',
    title: "Lou's First Hustle",
    giver: 'Elvis (Bellagio Fountains)',
    at: [-14.6, 57.5],
    intro: '“Well thank you, kitty. New in town? Rule one: Vegas runs on cash. Hustle up $30, grab smokes at the ABC in the Miracle Mile, then light one under the Eiffel Tower like a classy cat.”',
    outro: '“Now THAT’s a Vegas cat. Thank you… thank you very much.”',
    steps: [
      { text: 'Hustle $30 in tips from tourists [B]', event: 'tip', need: 30, sum: true },
      { text: 'Buy smokes at ABC Stores (Miracle Mile, east side)', target: [30, 0, 158], event: 'abc-buy' },
      { text: 'Light up under the Eiffel Tower [E]', target: [32, 0, 77], event: 'smoke', filter: (_d, c) => Math.hypot(c.catPos.x - 32, c.catPos.z - 77) < 9 },
    ],
    reward: { cash: 60, points: 300 },
    after: 'welcome',
  },
  {
    id: 'double-double',
    title: 'Double-Double Trouble',
    giver: 'Hungry tourist (BLVD steps)',
    at: [18.4, 309],
    intro: '“Bro. The new In-N-Out on the BLVD roof is the biggest one in Vegas. The line is insane and people are FIGHTING for tables. Get a Double-Double and actually finish it. I believe in you, cat.”',
    outro: '“You ate the whole thing at a table? In THAT crowd? Legend.”',
    steps: [
      { text: 'Get up to the BLVD rooftop (grand stairs or the glass elevator)', target: [40, 0, 262] },
      { text: 'Order, grab your number, win a table and finish your burger', event: 'burger-eaten', filter: (d) => d.kind === 'innout' },
    ],
    reward: { cash: 80, points: 500 },
  },
  {
    id: 'whataburger-pity',
    title: 'Whataburger Pity Visit',
    giver: 'Whataburger cashier (across the street)',
    at: [-23, 296],
    intro: '“Hi. Hello. Welcome. You’re… our first customer since Tuesday. Everybody goes to the In-N-Out across the street. Could you just… eat something here? Anything? Please?”',
    outro: '“You finished it! Corporate is going to frame this receipt.”',
    steps: [{ text: 'Eat at Whataburger (it has tables. all of them.)', event: 'burger-eaten', filter: (d) => d.kind === 'whataburger' }],
    reward: { cash: 25, points: 150 },
  },
  {
    id: 'table-wars',
    title: 'Table Wars',
    giver: 'In-N-Out manager (LINQ Promenade)',
    at: [96, -110.5],
    intro: '“Look, I can’t officially endorse table combat. Unofficially? Win three tables during the rush and lunch is on me.”',
    outro: '“Three tables. I’ve never seen anything like it. Please never come back during the lunch rush.”',
    steps: [{ text: 'Claim 3 In-N-Out tables (any location) [F]', event: 'table-won', need: 3 }],
    reward: { cash: 150, points: 900 },
    after: 'double-double',
  },
  {
    id: 'slots-a-fun',
    title: 'Slots-A-Fun Forever',
    giver: 'Elvis (Circus Circus)',
    at: [-16.5, -698],
    intro: '“This is where the real degens play, son. $2 beer, coin slots, Lucky the Clown watching over us… well, he’s dark now. Play five spins for the old clown.”',
    outro: '“Lucky would be proud. If his electrics weren’t fried.”',
    steps: [{ text: 'Spin the slots at Slots-A-Fun 5 times', event: 'slots-spin', need: 5, filter: (d) => String(d.casino).includes('Slots') }],
    reward: { cash: 75, points: 600 },
  },
  {
    id: 'card-sharp',
    title: 'Card Sharp',
    giver: 'Showgirl (Caesars corner)',
    at: [-15.2, -27],
    intro: '“Honey, the house always wins… unless the house is distracted by a cat. Win two hands of blackjack and I’ll split my tips with you.”',
    outro: '“Two hands! The pit boss is still looking for your paws under the table.”',
    steps: [{ text: 'Win 2 hands of blackjack (Bellagio, Caesars, Paris, Flamingo, Cosmo)', event: 'blackjack-win', need: 2 }],
    reward: { cash: 120, points: 400 },
  },
  {
    id: 'smoke-screen',
    title: 'Smoke Screen',
    giver: 'Card slapper (The Vanderpump)',
    at: [15.6, -27.5],
    intro: '*slap slap* “Animal Control’s been asking about a fat brown tabby. Show ’em you can vanish. Get some heat, then hide in a big vape cloud — hold [E] — till they give up.”',
    outro: '“Gone like a free buffet. Respect.”',
    steps: [
      { text: 'Get 2★ of Animal Control heat (pounce [C], steal, jack a car…)', check: (c) => c.stars >= 2 },
      { text: 'Lose them. Big vape clouds [hold E] hide you', event: 'wanted-escaped' },
    ],
    reward: { cash: 150, points: 600 },
    after: 'first-hustle',
  },
  {
    id: 'grand-theft-uber',
    title: 'Grand Theft Uber',
    giver: 'Elvis (Planet Hollywood)',
    at: [17.4, 137],
    intro: '“My ride bailed and my show at the High Roller starts in ninety seconds. Borrow us a car, kitty. Don’t ask whose.”',
    outro: '“You drove THROUGH the Promenade?! …I’ve never been prouder.”',
    steps: [
      { text: 'Jack a car stopped at a light [G]', event: 'car-stolen' },
      { text: 'Drive to the High Roller before time runs out', target: [150, 0, -104], requireDriving: true, timeLimit: 95 },
    ],
    reward: { cash: 200, points: 800 },
    after: 'first-hustle',
  },
  {
    id: 'high-roller-smoke',
    title: 'Smoking Section: 550 Feet',
    giver: 'Card slapper (LINQ Promenade)',
    at: [16.8, -114.5],
    intro: '“Bet you can’t ride the whole High Roller loop with a lit cig. They have smoke detectors up there. Probably.”',
    outro: '“Full loop, still lit. You absolute legend.”',
    steps: [{ text: 'Ride the High Roller with a lit cigarette', event: 'ride', filter: (d, c) => d.kind === 'highroller' && c.cigLit }],
    reward: { cash: 100, points: 500 },
  },
  {
    id: 'vape-god',
    title: 'Cloud Chaser of the Canal',
    giver: 'Showgirl (The Venetian)',
    at: [16.8, -259],
    intro: '“The gondola tourists want a show. You need the Neon Vape Mod from ABC Stores, then four vape tricks — keys 1 to 4, the Trick button on a phone, R3 and the D-pad on a controller — and make it look effortless, darling.”',
    outro: '“A tornado, a ghost AND O-rings? You’re booked through New Year’s.”',
    steps: [
      { text: 'Get the Neon Vape Mod at any ABC Stores (Miracle Mile is on the east side)', check: (c) => c.state.hasVapeMod },
      { text: 'Pull off 4 vape tricks (in vape mode: keys 1–4 · Trick button · R3 + D-pad)', event: 'vape-trick', need: 4 },
    ],
    reward: { cash: 120, points: 600 },
  },
  {
    id: 'the-whale',
    title: 'The Whale',
    giver: 'VIP Host (Cosmopolitan)',
    at: [-47.5, 186],
    intro: '“Mr. Lou. Our VIP lounge is for whales. Get on the list, then win $300 at a high-limit table and we’ll comp your cigars forever.”',
    outro: '“Sir, your cigars are comped for life. Please stop sitting on the dealer.”',
    steps: [
      { text: 'Get into the VIP lounge (win $500 total or 5 Swag)', check: (c) => c.state.vip },
      { text: 'Win $300 at the VIP tables', event: 'casino-win', need: 300, sum: true, filter: (d) => d.vip === true },
    ],
    reward: { cash: 500, points: 2000 },
    after: 'card-sharp',
  },
];

/** How many steps each mission has, by id: what `migrateToReal` needs to know whether a saved mission still fits (src/saveMigrate.ts). */
export const MISSION_STEPS: Record<string, number> = Object.fromEntries(MISSIONS.map((m) => [m.id, m.steps.length]));
